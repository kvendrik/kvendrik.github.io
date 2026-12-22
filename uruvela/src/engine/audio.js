// Sound: looping beds, single sounds placed in the world, and a breath made of filtered air.
import { base } from './assets.js';
const PAD = 0.15,
  clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export class Sound {
  constructor() {
    this.raw = new Map();
    this.buf = new Map();
    this.meta = {};
    this.ctx = null;
    this.volume = 1;
    this.muted = false;
    this.live = new Set();
    this.pos = { x: 0, y: 0, z: 0 };
    this.yaw = 0;
    this.log = [];
  }

  // fetch the compressed files; decoding waits until a scene asks for them
  async fetch(names) {
    this.meta = await (this.metaP ||= fetch(base + 'snd/snd.json').then((r) => r.json()));
    names ||= Object.keys(this.meta);
    const q = names.filter((n) => !this.raw.has(n));
    let i = 0;
    await Promise.all(
      [0, 1, 2, 3].map(async () => {
        while (i < q.length) {
          const n = q[i++];
          for (let k = 0; k < 3; k++)
            try {
              const r = await fetch(`${base}snd/${n}.mp3`);
              if (!r.ok) throw 0;
              this.raw.set(n, await r.arrayBuffer());
              break;
            } catch {
              await new Promise((f) => setTimeout(f, 500 * (k + 1)));
            }
        }
      }),
    );
  }
  // must be called from a click, tap or key
  unlock() {
    if (this.ctx) {
      this.ctx.resume?.();
      return;
    }
    const C = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!C) return;
    try {
      this.ctx = new C({ latencyHint: 'interactive' });
    } catch {
      return;
    }
    const c = this.ctx,
      g = (v) => {
        const n = c.createGain();
        n.gain.value = v;
        return n;
      },
      lim = c.createDynamicsCompressor();
    lim.threshold.value = -9;
    lim.knee.value = 6;
    lim.ratio.value = 10;
    lim.attack.value = 0.004;
    lim.release.value = 0.22;
    this.master = g(this.muted ? 0 : this.volume);
    this.master.connect(lim).connect(c.destination);
    this.world = c.createBiquadFilter();
    this.world.type = 'lowpass';
    this.world.frequency.value = 20000;
    this.world.Q.value = 0.3;
    this.bus = { amb: g(1), fx: g(1), mus: g(1) };
    this.bus.amb.connect(this.world);
    this.bus.fx.connect(this.world);
    this.world.connect(this.master);
    this.bus.mus.connect(this.master);
    this.air();
  }
  mute(b) {
    this.muted = b;
    if (this.ctx) this.master.gain.setTargetAtTime(b ? 0 : this.volume, this.ctx.currentTime, 0.08);
  }
  pause(b) {
    if (this.ctx) b ? this.ctx.suspend() : this.ctx.resume();
  }
  duck(hz, s = 1.5) {
    if (this.ctx) this.world.frequency.setTargetAtTime(hz, this.ctx.currentTime, s / 3);
  }
  level(bus, v, s = 1.5) {
    if (this.ctx) this.bus[bus].gain.setTargetAtTime(v, this.ctx.currentTime, s / 3);
  }

  async prep(names) {
    if (!this.ctx) return;
    await this.fetch(names);
    await Promise.all(names.map((n) => this.decode(n)));
  }
  decode(n) {
    if (this.buf.has(n)) return this.buf.get(n);
    const r = this.raw.get(n),
      p =
        r && this.ctx
          ? this.ctx.decodeAudioData(r.slice(0)).catch(() => null)
          : Promise.resolve(null);
    this.buf.set(n, p);
    p.then((b) => {
      if (b && this.buf.get(n) == p) p.ready = b;
    });
    return p;
  }
  // forget decoded sounds that the coming scene does not need
  keep(names) {
    const k = new Set(names);
    for (const n of this.buf.keys()) if (!k.has(n)) this.buf.delete(n);
  }

  chain(o) {
    // gain -> (place) -> bus
    const c = this.ctx,
      g = c.createGain();
    g.gain.value = 0;
    let last = g,
      pan = null;
    if (o.lp) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = o.lp;
      g.connect(f);
      last = f;
    }
    if (o.at) {
      pan = c.createPanner();
      pan.panningModel = o.hrtf === false ? 'equalpower' : 'HRTF';
      pan.distanceModel = 'inverse';
      pan.refDistance = o.ref || 1.5;
      pan.rolloffFactor = o.roll ?? 1;
      pan.maxDistance = 400;
      last.connect(pan);
      last = pan;
      this.move(pan, o.at);
    } else if (o.bearing != null) {
      pan = c.createStereoPanner();
      last.connect(pan);
      last = pan;
    }
    last.connect(this.bus[o.bus || 'fx']);
    return { g, pan };
  }
  move(p, at) {
    if (p.positionX) {
      p.positionX.value = at.x;
      p.positionY.value = at.y;
      p.positionZ.value = at.z;
    } else p.setPosition(at.x, at.y, at.z);
  }

  // a bed that loops for ever; h.to(level, seconds), h.rate(r), h.stop(seconds)
  loop(n, o = {}) {
    const me = this,
      h = {
        name: n,
        want: 0,
        src: null,
        g: null,
        r: 1,
        t: 0.5,
        dead: false,
        bearing: o.bearing,
        to(v, s = 1.5) {
          h.want = v;
          h.t = s;
          if (h.g) h.g.gain.setTargetAtTime(v, me.ctx.currentTime, Math.max(0.01, s / 3));
          return h;
        },
        rate(r, s = 0.3) {
          h.r = r;
          if (h.src) h.src.playbackRate.setTargetAtTime(r, me.ctx.currentTime, s / 3);
          return h;
        },
        at(p) {
          if (h.pan) me.move(h.pan, p);
          return h;
        },
        stop(s = 1.5) {
          h.to(0, s);
          h.dead = true;
          me.live.delete(h);
          const e = h.src;
          if (e)
            try {
              e.stop(me.ctx.currentTime + s * 1.6);
            } catch {}
        },
      };
    this.live.add(h);
    this.log.push(['loop', n]);
    if (!this.ctx) return h;
    this.fetch([n])
      .then(() => this.decode(n))
      .then((b) => {
        if (!b || h.dead) return;
        const m = this.meta[n] || {},
          s = this.ctx.createBufferSource(),
          { g, pan } = this.chain({ bus: 'amb', ...o });
        s.buffer = b;
        s.loop = true;
        if (m.loop) {
          s.loopStart = PAD;
          s.loopEnd = Math.min(b.duration, PAD + m.len);
        }
        s.playbackRate.value = h.r;
        s.connect(g);
        s.start(0, m.loop ? PAD + Math.random() * m.len * (o.sync ? 0 : 0.9) : 0);
        h.src = s;
        h.g = g;
        h.pan = pan;
        h.to(h.want, h.t);
      });
    return h;
  }
  // one sound; returns a handle with to() and stop()
  play(n, o = {}) {
    const me = this,
      h = {
        name: n,
        v: o.gain ?? 1,
        to(v, s = 1) {
          h.v = v;
          if (h.g) h.g.gain.setTargetAtTime(v, me.ctx.currentTime, s / 3);
          return h;
        },
        stop(s = 0.6) {
          h.dead = true;
          h.to(0, s);
          if (h.src)
            try {
              h.src.stop(me.ctx.currentTime + s * 2);
            } catch {}
        },
      };
    this.log.push(['play', n]);
    if (!this.ctx) return h;
    this.fetch([n])
      .then(() => this.decode(n))
      .then((b) => {
        if (!b || h.dead) return;
        const s = this.ctx.createBufferSource(),
          { g, pan } = this.chain(o),
          t = this.ctx.currentTime + (o.delay || 0);
        s.buffer = b;
        s.playbackRate.value = o.rate || 1;
        s.connect(g);
        g.gain.setValueAtTime(o.fade ? 0 : h.v, t);
        if (o.fade) g.gain.setTargetAtTime(h.v, t, o.fade / 3);
        s.start(t);
        h.src = s;
        h.g = g;
        h.pan = pan;
      });
    return h;
  }
  // his breath: pink air through two moving resonances. v > 0 in, v < 0 out, size = loudness
  air() {
    const c = this.ctx,
      n = c.sampleRate * 4,
      b = c.createBuffer(1, n, c.sampleRate),
      d = b.getChannelData(0);
    let a0 = 0,
      a1 = 0,
      a2 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      a0 = 0.99765 * a0 + w * 0.099046;
      a1 = 0.963 * a1 + w * 0.2965164;
      a2 = 0.57 * a2 + w * 1.0526913;
      d[i] = (a0 + a1 + a2 + w * 0.1848) * 0.12;
    }
    const s = c.createBufferSource();
    s.buffer = b;
    s.loop = true;
    const f = (q, hz) => {
      const x = c.createBiquadFilter();
      x.type = 'bandpass';
      x.Q.value = q;
      x.frequency.value = hz;
      return x;
    };
    this.b1 = f(0.8, 900);
    this.b2 = f(2.2, 2400);
    this.bg = c.createGain();
    this.bg.gain.value = 0;
    this.bh = c.createGain();
    this.bh.gain.value = 0.5;
    s.connect(this.b1).connect(this.bg);
    s.connect(this.b2).connect(this.bh).connect(this.bg);
    this.bg.connect(this.bus.mus);
    s.start();
  }
  breathe(v, fill = 0.5) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime,
      i = v > 0;
    this.bg.gain.setTargetAtTime(clamp(Math.abs(v), 0, 1) * (i ? 0.2 : 0.26), t, 0.09);
    this.b1.frequency.setTargetAtTime(i ? 1150 + 650 * fill : 420 + 420 * fill, t, 0.12);
    this.b2.frequency.setTargetAtTime(i ? 2700 + 900 * fill : 1300 + 500 * fill, t, 0.12);
    this.bh.gain.setTargetAtTime(i ? 0.8 : 0.28, t, 0.12);
  }

  // each frame: where the ears are
  listen(p, yaw, pitch) {
    this.pos = p;
    this.yaw = yaw;
    if (!this.ctx) return;
    const L = this.ctx.listener,
      c = Math.cos(pitch),
      fx = -Math.sin(yaw) * c,
      fy = Math.sin(pitch),
      fz = -Math.cos(yaw) * c,
      ux = Math.sin(yaw) * Math.sin(pitch),
      uy = c,
      uz = Math.cos(yaw) * Math.sin(pitch),
      t = this.ctx.currentTime + 0.03;
    if (L.positionX) {
      const s = (k, v) => L[k].linearRampToValueAtTime(v, t);
      s('positionX', p.x);
      s('positionY', p.y);
      s('positionZ', p.z);
      s('forwardX', fx);
      s('forwardY', fy);
      s('forwardZ', fz);
      s('upX', ux);
      s('upY', uy);
      s('upZ', uz);
    } else {
      L.setPosition(p.x, p.y, p.z);
      L.setOrientation(fx, fy, fz, ux, uy, uz);
    }
    for (const h of this.live)
      if (h.bearing != null && h.pan?.pan)
        h.pan.pan.setTargetAtTime(
          Math.sin(yaw - (h.bearing * Math.PI) / 180) * 0.55,
          this.ctx.currentTime,
          0.08,
        );
  }
}
