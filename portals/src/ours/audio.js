// Quiet generative ambience, in three pieces built from the same four elements: a low drone, slow pad chords,
// sparse struck notes through a long dark reverb and an echo, and a breath of air. Plus soft SFX.
//   The Hall   — D aeolian; the drone, modal pads and random distant bells (the original).
//   The Cistern — B minor, inspired by the new level's water: drops falling into the pool, pitched and echoing off the
//                 stone, a felt-piano phrase now and then, the lion heads' water pouring far off, deep slow air.
//   Sunken Shrine — F lydian, the level's shrine: a clay-flute melody, bowed-glass pads that tremble, a slow soft ritual
//                 drum, the brazier's embers ticking, a breathed choir in the air.

const midi = m => 440 * Math.pow(2, (m - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

export const SFX = ['summon', 'throw', 'land', 'through', 'close', 'nope'];
export const LAYERS = ['drone', 'pads', 'bells', 'wind'];
export const PIECES = [
  { id: 'hall', name: 'The Hall', note: 'D aeolian. The drone, slow modal pads, random distant bells, wind. The original.' },
  { id: 'cistern', name: 'The Cistern', note: 'B minor. Drops falling into the pool, pitched and echoing off the stone; a felt-piano phrase now and then; the lion heads pouring far off; deep, slow air.' },
  { id: 'shrine', name: 'Sunken Shrine', note: 'F lydian. A clay-flute melody over bowed-glass pads; a slow, soft ritual drum; the brazier\'s embers ticking; a breathed choir.' }
];

const SCORE = {
  hall: {
    drone: { voices: [[73.42, -7, 'sawtooth', 0.45], [73.42, 7, 'sawtooth', 0.45], [36.71, 0, 'sine', 1.2], [110, 3, 'triangle', 0.22]], lp: 250, q: 0.8, gain: 0.15, lfo: 0.045, sweep: 110, swell: 0.021, swellDepth: 0.06 },
    wind: { f: 420, q: 0.7, gain: 0.014, lfo: 0.06, depth: 0.01, sweep: 160 },
    chords: { seq: [[50, 57, 60, 64, 65], [46, 53, 57, 62, 64], [43, 50, 58, 62, 69], [45, 52, 55, 62, 64]], every: 12, dur: 15, stagger: 0.4,
      pad: { peak: 0.05, attack: 5, release: 6, lp: [650, 1000], voices: [['triangle', -6, 1, 1], ['sine', 5, 1, 1]] } },
    bells: { kind: 'random', notes: [74, 77, 79, 81, 84, 86, 89], first: 4, gap: [5, 12], count: [1, 3], step: [0.5, 1.4],
      strike: { partials: [[1, 1], [2.76, 0.25], [5.4, 0.08]], peak: 0.11, attack: 0.02, decay: 5 } },
    echo: { time: 0.46, fb: 0.42, lp: 2400 }
  },
  cistern: {
    drone: { voices: [[30.87, 0, 'sine', 1.3], [61.74, -5, 'sawtooth', 0.26], [61.74, 6, 'sawtooth', 0.26], [92.5, 0, 'triangle', 0.16]], lp: 170, q: 0.9, gain: 0.16, lfo: 0.028, sweep: 70, swell: 0.016, swellDepth: 0.07 },
    wind: { f: 240, q: 0.6, gain: 0.016, lfo: 0.035, depth: 0.011, sweep: 90, water: { lp: 760, f: 420, gain: 0.03, gurgle: 0.23 } },
    chords: { seq: [[47, 54, 61, 62, 66], [43, 50, 54, 59, 61], [40, 47, 55, 62, 66], [42, 49, 59, 61, 64]], every: 16, dur: 20, stagger: 0.7,
      pad: { peak: 0.058, attack: 7, release: 8, lp: [480, 760], voices: [['triangle', -5, 1, 1], ['sine', 6, 1, 1], ['sine', 0, 0.5, 0.5]] } },
    bells: { kind: 'drops', notes: [78, 81, 83, 85, 86, 88, 90, 93], first: 3, gap: [1.8, 7], double: 0.3, peak: 0.12,
      phrase: { every: [26, 44], phrases: [[66, 64, 62, 59], [59, 62, 61], [71, 69, 66], [62, 61, 57, 54], [54, 59, 62, 61, 59]], step: [0.85, 1.35],
        strike: { partials: [[1, 1], [2, 0.32], [3, 0.1], [4.02, 0.04]], peak: 0.15, attack: 0.006, decay: 3.4, lp: 1900, damp: true } } },
    echo: { time: 0.53, fb: 0.5, lp: 3200 }
  },
  shrine: {
    drone: { voices: [[43.65, 0, 'sine', 1.0], [65.41, 0, 'sine', 0.42], [87.31, -4, 'triangle', 0.22], [87.31, 5, 'triangle', 0.18]], lp: 300, q: 0.7, gain: 0.15, lfo: 0.05, sweep: 80, swell: 0.025, swellDepth: 0.05,
      drum: { f: 58, every: [7, 11], skip: 0.35, gain: 0.5 } },
    wind: { f: 600, q: 0.5, gain: 0.008, lfo: 0.045, depth: 0.006, sweep: 200, choir: { formants: [[720, 9, 1], [1180, 10, 0.6], [2600, 12, 0.2]], gain: 0.04, lfo: 0.031 }, embers: { gain: 0.05 } },
    chords: { seq: [[41, 48, 57, 64, 71], [38, 45, 53, 60, 64], [46, 53, 57, 60, 64], [45, 52, 55, 60, 62]], every: 14, dur: 17, stagger: 0.5,
      pad: { peak: 0.062, attack: 6, release: 7, lp: [900, 1300], voices: [['sine', -3, 1, 1], ['sine', 3, 1, 1], ['sine', 0, 2, 0.22]], trem: [0.18, 0.3, 0.35] } },
    bells: { kind: 'flute', scale: [65, 67, 69, 72, 74, 77, 79, 81], rest: [0, 2, 3, 5, 7], lens: [0.7, 0.9, 1.2, 1.8], first: 8, gap: [10, 19], peak: 0.11 },
    echo: { time: 0.71, fb: 0.38, lp: 2600 }
  }
};

export class Ambience {
  constructor({ volume = 0.5, piece = 'hall' } = {}) { this.ctx = null; this.volume = volume; this.muted = false; this.pieceId = SCORE[piece] ? piece : 'hall'; this.run = null; }

  start() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    try { this.init(); } catch (e) { this.ctx = null; }
  }

  init() {
    const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = C.currentTime;
    this.master = C.createGain();
    this.master.gain.setValueAtTime(0, now);
    this.master.gain.linearRampToValueAtTime(this.volume, now + 7);
    // A low-pass at the very end, open: stepping through a portal closes it for a moment (heard from the other side).
    this.lp = C.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.lp.Q.value = 0.5;
    this.master.connect(this.lp); this.lp.connect(C.destination);

    this.verb = C.createConvolver(); this.impulse(6.5, (b) => { if (this.verb) this.verb.buffer = b; }); // Port (perf): built in idle slices, not in the click that wakes the sound
    const vg = C.createGain(); vg.gain.value = 0.85; this.verb.connect(vg); vg.connect(this.master);

    this.mus = C.createGain(); this.mus.gain.value = 0.22; this.mus.connect(this.master);
    const mv = C.createGain(); mv.gain.value = 0.75; this.mus.connect(mv); mv.connect(this.verb);

    this.layer = {};
    for (const n of LAYERS) { const g = C.createGain(); g.gain.value = 1; g.connect(n === 'wind' ? this.master : this.mus); this.layer[n] = g; }

    this.fx = C.createGain(); this.fx.gain.value = 0.32; this.fx.connect(this.master);
    const fv = C.createGain(); fv.gain.value = 0.5; this.fx.connect(fv); fv.connect(this.verb);

    const len = C.sampleRate * 2, nb = C.createBuffer(1, len, C.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;

    this.begin(this.pieceId, 0);
  }

  // ---- pieces: each runs in its own set of layer gains, so switching crossfades ----

  get piece() { return this.pieceId; }
  setPiece(id) {
    if (!SCORE[id] || id === this.pieceId) return;
    this.pieceId = id;
    if (!this.ctx) return;
    this.end(this.run, 5);
    this.begin(id, 5);
  }

  begin(id, fade) {
    const C = this.ctx, t = C.currentTime, S = SCORE[id];
    const run = { id, alive: true, timers: [], nodes: [], out: {} };
    for (const n of LAYERS) {
      const g = C.createGain();
      g.gain.setValueAtTime(fade ? 0 : 1, t);
      if (fade) g.gain.linearRampToValueAtTime(1, t + fade);
      g.connect(this.layer[n]); run.out[n] = g;
    }
    // echo for the struck notes
    run.echo = C.createGain();
    const dl = C.createDelay(2); dl.delayTime.value = S.echo.time;
    const fb = C.createGain(); fb.gain.value = S.echo.fb;
    const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = S.echo.lp;
    run.echo.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(run.out.bells);
    run.echo.connect(run.out.bells);
    this.run = run;
    this.drone(run, S.drone); this.wind(run, S.wind); this.chords(run, S.chords); this.bells(run, S.bells);
  }

  end(run, fade = 0.5) {
    if (!run) return;
    run.alive = false;
    run.timers.forEach(clearTimeout);
    const C = this.ctx; if (!C) return;
    const t = C.currentTime;
    for (const g of Object.values(run.out)) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); }
    setTimeout(() => {
      for (const n of run.nodes) { try { n.stop(); } catch (e) { /* already stopped */ } }
      for (const g of Object.values(run.out)) g.disconnect();
    }, fade * 1000 + 300);
  }

  later(run, seconds, fn) {
    const id = setTimeout(() => { if (run.alive && this.ctx) fn(); }, seconds * 1000);
    run.timers.push(id);
    if (run.timers.length > 64) run.timers.splice(0, run.timers.length - 64);
  }

  // Port (perf): the same tail, made a slice at a time when the page is idle (at most ~4 ms a go), then handed to `done`.
  // Made in one go it was 15-22 ms inside the click that starts the sound (6.5 s, two channels: ~620k samples). The
  // music fades in over 7 s, so the room is there long before it is heard.
  impulse(sec, done) {
    const C = this.ctx, len = Math.floor(C.sampleRate * sec), b = C.createBuffer(2, len, C.sampleRate);
    const idle = typeof requestIdleCallback === 'function' ? (f) => requestIdleCallback(f, { timeout: 200 }) : (f) => setTimeout(f, 16);
    let ch = 0, i = 0, lp = 0;
    const slice = () => {
      const until = performance.now() + 4;
      let chunks = 0; // and at most 4 chunks (~65k samples) a go, wherever the clock can't be trusted
      while (ch < 2 && performance.now() < until && chunks++ < 4) {
        const d = b.getChannelData(ch), end = Math.min(len, i + 16384);
        for (; i < end; i++) {
          const t = i / len;
          lp += ((Math.random() * 2 - 1) - lp) * (0.3 - 0.24 * t);
          d[i] = lp * 2.2 * Math.pow(1 - t, 2.6);
        }
        if (i >= len) { ch++; i = 0; lp = 0; }
      }
      if (ch < 2) idle(slice); else done(b);
    };
    idle(slice);
  }

  lfo(run, rate, depth, target) {
    const C = this.ctx, l = C.createOscillator(); l.frequency.value = rate;
    const g = C.createGain(); g.gain.value = depth; l.connect(g); g.connect(target); l.start(); run.nodes.push(l);
  }

  drone(run, o) {
    const C = this.ctx;
    const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q;
    const g = C.createGain(); g.gain.value = o.gain; f.connect(g); g.connect(run.out.drone);
    for (const [fr, det, type, a] of o.voices) {
      const v = C.createOscillator(); v.type = type; v.frequency.value = fr; v.detune.value = det;
      const vg = C.createGain(); vg.gain.value = a; v.connect(vg); vg.connect(f); v.start(); run.nodes.push(v);
    }
    this.lfo(run, o.lfo, o.sweep, f.frequency);
    this.lfo(run, o.swell, o.swellDepth, g.gain);
    if (o.drum) {
      // a soft frame drum far off, two beats like a slow heart, now and then
      const go = () => {
        if (Math.random() > o.drum.skip) { const t = this.ctx.currentTime + 0.05; this.drum(run, o.drum, t, 1); this.drum(run, o.drum, t + 0.62, 0.6); }
        this.later(run, rnd(o.drum.every[0], o.drum.every[1]), go);
      };
      this.later(run, 5, go);
    }
  }

  drum(run, o, t, accent) {
    const C = this.ctx, a = o.gain * accent * rnd(0.85, 1);
    const v = C.createOscillator(); v.type = 'sine';
    v.frequency.setValueAtTime(o.f * 1.5, t); v.frequency.exponentialRampToValueAtTime(o.f, t + 0.07);
    const g = C.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    v.connect(g); g.connect(run.out.drone); v.start(t); v.stop(t + 1.2);
    // the skin: a short soft thud of filtered noise
    const s = C.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = rnd(0.8, 1.1);
    const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    const ng = C.createGain(); ng.gain.setValueAtTime(a * 0.5, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    s.connect(f); f.connect(ng); ng.connect(run.out.drone); s.start(t, rnd(0, 1.5)); s.stop(t + 0.2);
  }

  wind(run, o) {
    const C = this.ctx;
    const s = C.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = o.f; f.Q.value = o.q;
    const g = C.createGain(); g.gain.value = o.gain;
    this.lfo(run, o.lfo, o.depth, g.gain);
    this.lfo(run, o.lfo, o.sweep, f.frequency);
    s.connect(f); f.connect(g); g.connect(run.out.wind); s.start(); run.nodes.push(s);
    if (o.choir) {
      // a breathed "ah": narrow formant bands on noise, swelling very slowly
      const cg = C.createGain(); cg.gain.value = o.choir.gain * 0.5;
      this.lfo(run, o.choir.lfo, o.choir.gain * 0.5, cg.gain);
      const src = C.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true; src.playbackRate.value = 0.97;
      for (const [fr, q, a] of o.choir.formants) {
        const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fr; bp.Q.value = q;
        const bg = C.createGain(); bg.gain.value = a; src.connect(bp); bp.connect(bg); bg.connect(cg);
      }
      cg.connect(run.out.wind); src.start(); run.nodes.push(src);
    }
    if (o.water) {
      // the lion heads pouring into the pool, far off: low, soft, gently gurgling
      const w = C.createBufferSource(); w.buffer = this.noiseBuf; w.loop = true; w.playbackRate.value = 0.9;
      const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.water.lp;
      const bp = C.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = o.water.f; bp.gain.value = 6; bp.Q.value = 1.2;
      const wg = C.createGain(); wg.gain.value = o.water.gain;
      this.lfo(run, o.water.gurgle, 120, bp.frequency);
      this.lfo(run, o.water.gurgle * 1.7, o.water.gain * 0.25, wg.gain);
      w.connect(lp); lp.connect(bp); bp.connect(wg);
      if (C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = -0.35; wg.connect(p); p.connect(run.out.wind); } else wg.connect(run.out.wind);
      w.start(); run.nodes.push(w);
    }
    if (o.embers) {
      // the brazier's embers ticking: sparse soft clicks, looped from eight seconds made once
      const sr = C.sampleRate, len = sr * 8, b = C.createBuffer(1, len, sr), d = b.getChannelData(0);
      for (let i = 0; i < len;) {
        const n = Math.floor(sr * 0.002), a = Math.pow(Math.random(), 2.5);
        for (let j = 0; j < n && i + j < len; j++) d[i + j] += (Math.random() * 2 - 1) * a * Math.exp(-j / (n * 0.25));
        i += Math.floor(sr * (Math.random() < 0.15 ? rnd(0.01, 0.05) : rnd(0.08, 0.7)));
      }
      const e = C.createBufferSource(); e.buffer = b; e.loop = true;
      const hp = C.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2600; hp.Q.value = 0.6;
      const eg = C.createGain(); eg.gain.value = o.embers.gain;
      e.connect(hp); hp.connect(eg);
      if (C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = 0.4; eg.connect(p); p.connect(run.out.wind); } else eg.connect(run.out.wind);
      e.start(); run.nodes.push(e);
    }
  }

  chords(run, o) {
    let step = 0;
    const play = () => {
      const ch = o.seq[step++ % o.seq.length], t = this.ctx.currentTime + 0.1;
      ch.forEach((m, i) => this.pad(run, midi(m), t + i * o.stagger, o.dur, o.pad));
      this.later(run, o.every, play);
    };
    play();
  }

  pad(run, fr, t, dur, o) {
    const C = this.ctx;
    const g = C.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.peak, t + o.attack);
    g.gain.setValueAtTime(o.peak, t + dur - o.release); g.gain.linearRampToValueAtTime(0, t + dur);
    const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = rnd(o.lp[0], o.lp[1]); f.Q.value = 0.5;
    for (const [type, det, ratio, amp] of o.voices) {
      const v = C.createOscillator(); v.type = type; v.frequency.value = fr * ratio; v.detune.value = det;
      const vg = C.createGain(); vg.gain.value = amp; v.connect(vg); vg.connect(f);
      v.start(t); v.stop(t + dur + 0.1);
    }
    let last = g;
    if (o.trem) {
      // bowed glass: the note trembles a little
      const tg = C.createGain(); tg.gain.value = 1 - o.trem[2] / 2;
      const l = C.createOscillator(); l.frequency.value = rnd(o.trem[0], o.trem[1]);
      const lg = C.createGain(); lg.gain.value = o.trem[2] / 2; l.connect(lg); lg.connect(tg.gain);
      l.start(t); l.stop(t + dur + 0.1);
      g.connect(tg); last = tg;
    }
    f.connect(g);
    if (C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = rnd(-0.6, 0.6); last.connect(p); p.connect(run.out.pads); }
    else last.connect(run.out.pads);
  }

  bells(run, o) {
    const t0 = () => this.ctx.currentTime + 0.05;
    if (o.kind === 'random') {
      const go = () => {
        let t = t0();
        const n = Math.floor(rnd(o.count[0], o.count[1] + 1));
        for (let i = 0; i < n; i++) { this.strike(run, midi(pick(o.notes)), t, o.strike); t += rnd(o.step[0], o.step[1]); }
        this.later(run, rnd(o.gap[0], o.gap[1]), go);
      };
      this.later(run, o.first, go);
    } else if (o.kind === 'motif') {
      // a phrase now and then, sometimes an octave down, played a little unevenly like a hand on felt keys
      const go = () => {
        let t = t0();
        const ph = pick(o.phrases), down = Math.random() < 0.3 ? -12 : 0;
        ph.forEach((m, i) => {
          const last = i === ph.length - 1;
          this.strike(run, midi(m + down), t, { ...o.strike, peak: o.strike.peak * (last ? 0.75 : rnd(0.85, 1)), decay: o.strike.decay * (last ? 1.6 : 1) });
          t += rnd(o.step[0], o.step[1]) * (i === ph.length - 2 ? 1.4 : 1);
        });
        this.later(run, rnd(o.gap[0], o.gap[1]) + (t - t0()), go);
      };
      this.later(run, o.first, go);
    } else if (o.kind === 'drops') {
      // drops falling into the pool from the vault: a pitched plink that rises as it rings, sometimes two together;
      // now and then a slow felt-piano phrase answers them
      const go = () => {
        const t = t0(), m = pick(o.notes);
        this.drop(run, midi(m), t, o.peak * rnd(0.5, 1));
        if (Math.random() < o.double) this.drop(run, midi(m + pick([-5, -3, 2, 0])), t + rnd(0.12, 0.4), o.peak * rnd(0.3, 0.6));
        this.later(run, rnd(o.gap[0], o.gap[1]), go);
      };
      this.later(run, o.first, go);
      const P = o.phrase;
      const phrase = () => {
        let t = t0();
        const ph = pick(P.phrases), down = Math.random() < 0.3 ? -12 : 0;
        ph.forEach((m, i) => {
          const last = i === ph.length - 1;
          this.strike(run, midi(m + down), t, { ...P.strike, peak: P.strike.peak * (last ? 0.75 : rnd(0.85, 1)), decay: P.strike.decay * (last ? 1.6 : 1) });
          t += rnd(P.step[0], P.step[1]) * (i === ph.length - 2 ? 1.4 : 1);
        });
        this.later(run, rnd(P.every[0], P.every[1]), phrase);
      };
      this.later(run, rnd(12, 18), phrase);
    } else if (o.kind === 'flute') {
      // a clay flute: short phrases that mostly step, breathe between notes and come to rest on a chord tone
      const go = () => {
        let t = t0(), i = 2 + Math.floor(Math.random() * 4);
        const n = 3 + Math.floor(Math.random() * 4);
        for (let k = 0; k < n; k++) {
          const last = k === n - 1;
          if (last && !o.rest.includes(i)) i = o.rest.reduce((a, b) => (Math.abs(b - i) < Math.abs(a - i) ? b : a));
          const dur = last ? rnd(2.4, 3.4) : pick(o.lens);
          this.flute(run, midi(o.scale[i]), t, dur, o.peak * (k === 0 ? 0.8 : rnd(0.85, 1)));
          t += dur + (Math.random() < 0.25 ? rnd(0.3, 0.7) : 0.04);
          const r = Math.random(), mv = r < 0.4 ? 1 : r < 0.8 ? -1 : r < 0.9 ? 2 : -2;
          i = Math.max(0, Math.min(o.scale.length - 1, i + mv));
        }
        this.later(run, (t - t0()) + rnd(o.gap[0], o.gap[1]), go);
      };
      this.later(run, o.first, go);
    } else if (o.kind === 'ostinato') {
      // a five-note cell that repeats, one note changing each time round, with a rest now and then
      let cell = Array.from({ length: o.cell }, () => pick(o.notes));
      const go = () => {
        const cycles = Math.floor(rnd(o.cycles[0], o.cycles[1] + 1));
        let t = t0();
        for (let c = 0; c < cycles; c++) {
          const fade = Math.sin(Math.PI * (c + 0.5) / cycles);
          for (const m of cell) {
            if (Math.random() > o.rest) this.strike(run, midi(m), t, { ...o.strike, peak: o.strike.peak * (0.35 + 0.65 * fade) });
            t += rnd(o.step[0], o.step[1]);
          }
          cell = cell.slice(); cell[Math.floor(Math.random() * cell.length)] = pick(o.notes);
        }
        this.later(run, (t - t0()) + rnd(o.gap[0], o.gap[1]), go);
      };
      this.later(run, o.first, go);
    }
  }

  drop(run, fr, t, peak) {
    const C = this.ctx, v = C.createOscillator(), g = C.createGain(), d = rnd(0.35, 0.8);
    v.type = 'sine';
    v.frequency.setValueAtTime(fr * 0.72, t); v.frequency.exponentialRampToValueAtTime(fr, t + 0.035); v.frequency.exponentialRampToValueAtTime(fr * 1.06, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    v.connect(g); v.start(t); v.stop(t + d + 0.05);
    let out = g;
    if (C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = rnd(-0.7, 0.7); g.connect(p); out = p; }
    out.connect(run.echo);
  }

  flute(run, fr, t, dur, peak) {
    const C = this.ctx, g = C.createGain(), end = t + dur, rel = Math.min(0.5, dur * 0.4);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.09);
    g.gain.setValueAtTime(peak * 0.9, end - rel); g.gain.linearRampToValueAtTime(0, end);
    const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = fr * 4; lp.Q.value = 0.3;
    lp.connect(g);
    for (const [type, det, a] of [['sine', 0, 1], ['triangle', 4, 0.12]]) {
      const v = C.createOscillator(); v.type = type; v.detune.value = det;
      // a breathy scoop up to the note, then a vibrato that blooms on long notes
      v.frequency.setValueAtTime(fr * 0.985, t); v.frequency.exponentialRampToValueAtTime(fr, t + 0.08);
      const vg = C.createGain(); vg.gain.value = a; v.connect(vg); vg.connect(lp);
      if (dur > 1) {
        const vib = C.createOscillator(); vib.frequency.value = rnd(4.4, 5.2);
        const vd = C.createGain(); vd.gain.setValueAtTime(0, t); vd.gain.setValueAtTime(0, t + dur * 0.35); vd.gain.linearRampToValueAtTime(fr * 0.007, end);
        vib.connect(vd); vd.connect(v.frequency); vib.start(t); vib.stop(end + 0.05);
      }
      v.start(t); v.stop(end + 0.05);
    }
    // breath: a puff at the start and a little air all through
    const s = C.createBufferSource(); s.buffer = this.noiseBuf;
    const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fr * 2; bp.Q.value = 1.4;
    const bg = C.createGain(); bg.gain.setValueAtTime(0, t); bg.gain.linearRampToValueAtTime(peak * 0.55, t + 0.03);
    bg.gain.exponentialRampToValueAtTime(peak * 0.1, t + 0.25); bg.gain.setValueAtTime(peak * 0.1, end - rel); bg.gain.linearRampToValueAtTime(0, end);
    s.connect(bp); bp.connect(bg); s.start(t, rnd(0, 1)); s.stop(end + 0.05);
    let out = C.createGain(); g.connect(out); bg.connect(out);
    if (C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = -0.15; out.connect(p); out = p; }
    out.connect(run.echo);
  }

  strike(run, fr, t, o) {
    const C = this.ctx, g = C.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.peak, t + o.attack); g.gain.exponentialRampToValueAtTime(0.0001, t + o.decay);
    for (const [m, a] of o.partials) {
      const v = C.createOscillator(); v.type = 'sine'; v.frequency.value = fr * m;
      // upper partials die sooner, as on a real string or glass
      const vg = C.createGain(); vg.gain.setValueAtTime(a, t); if (o.damp && m > 1.5) vg.gain.exponentialRampToValueAtTime(a * 0.02 + 0.0001, t + o.decay / m);
      v.connect(vg); vg.connect(g); v.start(t); v.stop(t + o.decay + 0.1);
    }
    let out = g;
    if (o.lp) { const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); out = f; }
    if (o.damp && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = rnd(-0.4, 0.4); out.connect(p); out = p; }
    out.connect(run.echo);
  }

  sfx(kind) {
    if (!this.ctx || this.muted) return;
    const C = this.ctx, t = C.currentTime;
    const noise = (dur, f0, f1, q, amp) => {
      const s = C.createBufferSource(); s.buffer = this.noiseBuf;
      const f = C.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = C.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(amp, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.fx); s.start(t); s.stop(t + dur + 0.05);
    };
    const tone = (dur, f0, f1, amp, type = 'sine') => {
      const o = C.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = C.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(amp, t + Math.min(0.06, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + dur + 0.05);
    };
    if (kind === 'summon') { tone(1.2, 330, 660, 0.12); tone(1.4, 495, 990, 0.05); }
    else if (kind === 'throw') noise(0.35, 300, 2200, 1.2, 0.5);
    else if (kind === 'land') { tone(0.45, 140, 48, 0.35); noise(0.25, 900, 200, 0.8, 0.25); }
    else if (kind === 'through') { noise(0.7, 2400, 260, 0.9, 0.45); tone(0.8, 90, 180, 0.15); }
    else if (kind === 'close') tone(0.5, 520, 180, 0.1);
    else if (kind === 'nope') tone(0.18, 200, 150, 0.08, 'triangle');
  }

  // Muffled at once, then opening back out over `seconds`.
  muffle(seconds = 1) {
    if (!this.lp) return;
    const t = this.ctx.currentTime, f = this.lp.frequency;
    f.cancelScheduledValues(t);
    f.setValueAtTime(f.value, t);
    f.exponentialRampToValueAtTime(520, t + 0.07);
    f.setValueAtTime(520, t + 0.15);
    f.exponentialRampToValueAtTime(20000, t + 0.15 + seconds);
  }
  setLayer(name, v) { if (this.layer?.[name]) this.layer[name].gain.setTargetAtTime(v, this.ctx.currentTime, 0.1); }
  setBus(name, v) {
    if (!this.ctx) return;
    if (name === 'master') { this.volume = v; if (!this.muted) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1); }
    else if (name === 'music') this.mus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
    else if (name === 'sfx') this.fx.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
  }
  stop() {
    if (!this.ctx) return;
    this.end(this.run, 0.05); this.run = null;
    this.ctx.close(); this.ctx = null;
  }

  toggleMute() {
    if (!this.ctx) return this.muted;
    this.muted = !this.muted;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(this.muted ? 0 : this.volume, t + 0.8);
    return this.muted;
  }
}
