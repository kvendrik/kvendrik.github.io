// The night in four acts. Every act is a script that advances one step per frame, so it can be stopped, replayed or tested at any speed.
import * as THREE from 'three';
import { G, post } from './engine/renderer.js';
import { Arm } from './actors/arm.js';
import { SIT } from './actors/body.js';
import { FIRE } from './actors/fire.js';
import { stick, toGeo } from './world/sticks.js';
import { height, pathX, ss } from './world/terrain.js';
import { dirOf } from './world/sky.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z),
  D = Math.PI / 180,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  ease = (t) => t * t * (3 - 2 * t),
  damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
const UP = V(0, 1, 0);
// first light, then colour, then the sun itself over the trees at the fifth and sixth breath
const RISE = (b) => {
  const K = [0, 0.035, 0.1, 0.22, 0.46, 0.82, 1],
    i = Math.min(5, Math.floor(b));
  return lerp(K[i], K[i + 1], clamp(b - i));
};
// green, yellow and brown go quickly; the lace is worth looking at; the end is sudden
const leafLife = (u) => {
  const K = [
    [0, 0],
    [0.24, 1],
    [0.44, 2.1],
    [0.6, 2.55],
    [0.9, 3.25],
    [1, 4.1],
  ];
  let i = 0;
  while (i < K.length - 2 && u > K[i + 1][0]) i++;
  const [a, x] = K[i],
    [b, y] = K[i + 1];
  return lerp(x, y, clamp((u - a) / (b - a)));
};
export const TRUTH = [
  ['Dukkha', 'There is suffering. Nothing held can stay.'],
  ['Samudaya', 'It has a cause. It burns on what you feed it.'],
  ['Nirodha', 'It can end. With no fuel, the fire goes out.'],
  ['Magga', 'There is a path. It was here all along.'],
];
export const PATH = [
  'Right view',
  'Right thinking',
  'Right speech',
  'Right action',
  'Right livelihood',
  'Right diligence',
  'Right mindfulness',
  'Right concentration',
];
const SOUNDS = {
  1: [
    'river',
    'leaves',
    'dusk',
    'flute0',
    'flute1',
    'koel0',
    'koel1',
    'koel2',
    'peacock',
    'step0',
    'step1',
    'step2',
    'step3',
    'step4',
    'step5',
    'crumble0',
    'crumble1',
    'cloth0',
    'cloth2',
    'low0',
    'wings',
    'truth0',
  ],
  2: [
    'river',
    'leaves',
    'night',
    'fire',
    'blaze',
    'storm',
    'whisper',
    'dread0',
    'dread1',
    'dread2',
    'drum',
    'twig0',
    'twig1',
    'twig2',
    'twig3',
    'flare',
    'thunder0',
    'thunder1',
    'thunder2',
    'swell0',
    'swell1',
    'swell2',
    'jackals',
    'cloth1',
    'cloth2',
    'truth1',
  ],
  3: [
    'river',
    'leaves',
    'night',
    'fire',
    'storm',
    'whisper',
    'still0',
    'still1',
    'still2',
    'drink',
    'truth2',
    'earth',
    'cloth0',
    'cloth2',
  ],
  4: [
    'river',
    'leaves',
    'dawn',
    ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [`pad${i}`, `harp${i}`]),
    'step0',
    'step1',
    'step2',
    'step3',
    'step4',
    'step5',
    'song',
    'dawnsong',
    'rooster',
    'low0',
    'low1',
    'snort',
    'splash',
    'wings',
    'koel0',
    'koel2',
    'truth3',
  ],
};

export class Game {
  constructor(o) {
    Object.assign(this, o);
    this.tasks = [];
    this.beds = {};
    this.dt = 0;
    this.rate = 1;
    this.act = 0;
    this.lid = 0;
    this.dark = 0;
    this.focus = [9, 2, 8];
    this.pupil = 1;
    this.wide = 0;
    this.I = { press: 0, hit: 0, yaw: 0, pitch: 0, f: 0, s: 0 };
    this.onEnd = null;
    this.mixT = 0;
    this.seen = {};
    this.sticks = this.bundle();
    this.h = { p: V(0, 0, 0), q: new THREE.Quaternion() };
    this.clock = 0;
  }

  // ---- scripts
  run(gen) {
    const t = {
      gen,
      dead: false,
      stop() {
        if (!t.dead) {
          t.dead = true;
          try {
            gen.return();
          } catch {}
        }
      },
    };
    this.tasks.push(t);
    return t;
  }
  *wait(s) {
    let t = 0;
    while (t < s) {
      yield;
      t += this.dt;
    }
  }
  *over(s, fn, e = ease) {
    let t = 0;
    while (t < s) {
      yield;
      t = Math.min(s, t + this.dt);
      fn(e(t / s), t);
    }
  }
  *until(fn, max = 1e9) {
    let t = 0;
    while (!fn() && t < max) {
      yield;
      t += this.dt;
    }
  }
  go(n) {
    this.next = n;
  }
  stopAll() {
    for (const t of this.tasks) t.stop();
    this.tasks = [];
  }
  start(n) {
    this.stopAll();
    this.act = n;
    const gen = [this.title, this.dukkha, this.samudaya, this.nirodha, this.magga][n].call(this);
    if (n) {
      this.snd.keep([...SOUNDS[n], ...(SOUNDS[n + 1] || [])]);
      this.snd.prep(SOUNDS[n]);
    }
    this.run(gen);
  }
  // the coming act's sounds are decoded ahead of time
  ahead(n) {
    this.snd.prep(SOUNDS[n]);
  }
  update(dt, I) {
    this.dt = dt;
    this.I = I;
    this.clock += dt;
    if (this.next != null) {
      const n = this.next;
      this.next = null;
      this.start(n);
    }
    for (const t of [...this.tasks])
      if (!t.dead) {
        const r = t.gen.next();
        if (r.done) t.dead = true;
      }
    this.tasks = this.tasks.filter((t) => !t.dead);
    this.rig.update(dt, I);
    if (this.act < 2) G.uPathK.value = Math.max(G.uPathK.value, this.rig.z - 0.45);
    const f = post.uFocus.value;
    f.x = Math.exp(
      damp(Math.log(f.x || 9), Math.log(Math.min(this.focus[0], this.gaze())), 3.2, dt),
    );
    f.y = damp(f.y, this.focus[1], 3, dt);
    f.z = this.focus[2];
    // in the dark of his lap his eyes open further
    this.pupil = damp(this.pupil, 1 + this.wide * ss(-42, -62, this.rig.sp / D), 1.1, dt);
    post.uShade.value = damp(post.uShade.value, this.ui.dim, 1.8, dt);
    post.uPulse.value.x = this.lid;
    post.uFade.value.w = this.dark;
    this.snd.listen(this.camera.position, this.rig.sy, this.rig.sp);
  }

  // how far it is to what he looks down at: the ground, or his own hand
  gaze() {
    const e = this.camera.position,
      d = this.camera.getWorldDirection(V()),
      k = ss(0.35, 0.6, -d.y);
    if (!k) return 1e3;
    let near = (k * -d.y) / Math.max(e.y - height(e.x, e.z), 0.2);
    if (this.rig.seated) {
      const h = V(0, 0.07, 0).applyQuaternion(this.h.q).add(this.h.p).sub(e),
        l = h.length();
      near = lerp(near, 1 / l, ss(0.8, 0.94, h.dot(d) / l) * ss(0.5, 0.7, -d.y));
    }
    return 1 / near;
  }

  // ---- sound beds: name -> level. Anything not named fades out.
  mix(want, s = 2, opt = {}) {
    for (const [k, v] of Object.entries(want)) {
      let b = this.beds[k];
      if (!b) {
        if (v <= 0.001) continue;
        b = this.beds[k] = this.snd.loop(k, {
          bus: /^(dread|drum|still)/.test(k) ? 'mus' : 'amb',
          sync: /^(dread|drum|still)/.test(k),
          ...(/^(fire|blaze)$/.test(k)
            ? { at: FIRE.clone().setY(FIRE.y + 0.3), ref: 1.3, hrtf: false }
            : {}),
          ...opt[k],
        });
        b.v = -1;
      }
      if (Math.abs(b.v - v) > 0.004) {
        b.v = v;
        b.to(v, s);
      }
    }
    for (const k of Object.keys(this.beds))
      if (!(k in want)) {
        this.beds[k].stop(s);
        delete this.beds[k];
      }
  }
  every(s) {
    this.mixT += this.dt;
    if (this.mixT < s) return false;
    this.mixT = 0;
    return true;
  }
  foot(k = 1) {
    let i;
    do i = Math.floor(Math.random() * 6);
    while (i == this.lastFoot);
    this.lastFoot = i;
    this.snd.play('step' + i, {
      gain: 0.34 * k * (0.8 + 0.4 * Math.random()),
      rate: 0.92 + 0.16 * Math.random(),
    });
  }

  // ---- hands
  // put the right hand's pinch at c in the camera's own space, fingers along f, palm toward n
  handCam(a, b, t, g, k, age = 0) {
    const c = this.camera,
      q = c.quaternion,
      A = this.W.arm,
      mixd = (x, y) => V(lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t));
    A.visible = t > 0.02;
    if (!A.visible) return null;
    A.fingers(g[0], g[1], k, 1);
    const w = (p) => p.applyQuaternion(q),
      sway = 0.0016 + 0.0035 * age,
      T = this.clock,
      n = (f, s) => (Math.sin(T * f + s) + 0.6 * Math.sin(T * f * 2.3 + s * 1.7)) * sway;
    const f = mixd(a.f, b.f),
      nn = mixd(a.n, b.n),
      hq = Arm.frame(w(f), w(nn)),
      C = w(
        mixd(a.c, b.c).add(
          V(
            n(0.9, 1) + age * 0.0009 * Math.sin(T * 31),
            n(1.1, 4) + age * 0.0012 * Math.sin(T * 27 + 1),
            0,
          ),
        ),
      ).add(c.position),
      wr = A.wristFor(C, hq),
      yq = new THREE.Quaternion().setFromAxisAngle(UP, c.rotation.y),
      s = (x, y, z) => V(x, y, z).applyQuaternion(yq).add(c.position);
    A.solve(wr, hq, s(0.2, -0.25, 0.06), s(0.42, -0.75, -0.05));
    A.U.uAge.value = age;
    return C;
  }
  // seated: the hand travels between key poses given from the seat. p, f, n: wrist, fingers, palm; g: grip; e: where the
  // elbow points; b: how far he bends for it; s: how far the shoulder follows on its own
  static SEATED = {
    lap: {
      p: [0.0928, 0.2522, -0.0777],
      f: [-0.935, -0.11, -0.338],
      n: [-0.212, 0.936, 0.281],
      g: 'cup',
      e: [0.45, 0.25, 0.25],
    },
    reach: {
      p: [0.46, 0.21, -0.165],
      f: [0.46, -0.5, -0.72],
      n: [-0.5, -0.82, 0.25],
      g: 'loose',
      e: [0.62, 0.3, 0.2],
      b: [0.02, -0.018, -0.02],
      s: [0.01, -0.012, -0.01],
    },
    grab: {
      p: [0.491, 0.127, -0.191],
      f: [0.5, -0.6, -0.62],
      n: [-0.5, -0.78, 0.35],
      g: 'grip',
      e: [0.66, 0.24, 0.18],
      b: [0.03, -0.03, -0.032],
      s: [0.014, -0.022, -0.014],
    },
    swing: {
      p: [0.31, 0.42, -0.4],
      f: [-0.3, 0.1, -0.95],
      n: [-0.8, -0.56, 0.1],
      g: 'grip',
      e: [0.6, 0.12, 0.1],
      b: [0.004, -0.006, -0.022],
      s: [0, 0, -0.018],
    },
    toss: {
      p: [0.15, 0.43, -0.56],
      f: [-0.16, -0.04, -0.98],
      n: [-0.52, -0.85, 0.12],
      g: 'loose',
      e: [0.5, 0.04, -0.05],
      b: [-0.01, -0.016, -0.055],
      s: [-0.008, -0.008, -0.055],
    },
    knee: {
      p: [0.31, 0.28, -0.34],
      f: [-0.02, -0.1, -0.99],
      n: [-0.12, -0.98, 0.1],
      g: 'drape',
      e: [0.62, 0.24, 0.12],
      s: [0, 0, -0.015],
    },
    earth: {
      p: [0.36, 0.034, -0.5],
      f: [-0.12, -0.34, -0.93],
      n: [-0.05, -0.93, 0.34],
      g: 'flat',
      e: [0.66, 0.3, 0.02],
      s: [0.022, -0.05, -0.066],
    },
  };
  seated(a, b, t) {
    const S = Game.SEATED,
      A = this.W.arm,
      B = this.W.body,
      x = S[a],
      y = S[b] || x,
      no = [0, 0, 0],
      at = (p) => V(...p).add(SIT),
      mid = (k) => V(...(x[k] || no)).lerp(V(...(y[k] || no)), t);
    A.visible = true;
    A.U.uAge.value = 0;
    A.fingers(x.g, y.g, t, 1);
    const q = A.aim(V(...x.f), V(...x.n)).slerp(A.aim(V(...y.f), V(...y.n)), t),
      p = at(x.p).lerp(at(y.p), t),
      l = this.rig.lean;
    p.y += Math.sin(t * Math.PI) * 0.012 + (x == y ? this.rig.breath * 0.002 : 0);
    B.lean.copy(mid('b')).add(V(0.065 * l, -0.1 * l, -0.13 * l));
    const s = B.shoulder.clone().add(SIT).add(B.lean).add(mid('s'));
    s.y += this.rig.breath * 0.003;
    A.solve(p, q, s, mid('e').add(SIT));
    this.h.p.copy(p);
    this.h.q.copy(q);
  }
  bundle() {
    // sticks within reach of the right hand, clear of where it touches the earth
    const g = [];
    for (let i = 0; i < 9; i++) {
      const L = 0.31 + 0.07 * Math.sin(i * 5.1),
        m = this.W.fire.piece(toGeo(stick(L, 0.0075 + 0.0035 * ((i * 0.37) % 1), i + 40))),
        a = -0.45 + 0.16 * Math.sin(i * 2.3),
        x = SIT.x + 0.54 + 0.032 * (i % 4) - 0.02 * Math.floor(i / 4) - 0.05 * Math.sin(a),
        z = SIT.z - 0.1 - 0.012 * i + 0.05 * Math.cos(a);
      this.W.fire.lay(
        m,
        V(x, height(x, z) + 0.014 + 0.017 * Math.floor(i / 4) + 0.004 * (i % 3), z),
        V(Math.sin(a), 0.03 * Math.sin(i), -Math.cos(a)),
      );
      g.push(m);
    }
    this.flying = this.W.fire.piece(toGeo(stick(0.36, 0.0085, 77)));
    this.scene.add(this.flying);
    this.casters.add(this.flying.userData.d);
    this.show(this.flying, false);
    return g;
  }
  show(m, b) {
    m.visible = b;
    m.userData.d.visible = b;
  }

  // ---- who is present
  stage(o = {}) {
    const W = this.W;
    W.body.visible = !!o.body;
    W.arm.visible = W.arm.worn = !!o.body;
    W.leaf.visible = false;
    W.fire.visible = !!o.fire;
    W.fire.on = o.fire ? 1 : 0;
    W.fire.embers = 1;
    W.fire.jig = 0;
    W.fire.straw(o.fire ? 0 : 1);
    this.rig.lean = 0;
    W.fire.mist.material.uniforms.uK.value = 0;
    W.herd.forEach((h) => {
      h.visible = false;
      h.goal = null;
    });
    W.night.U.uK.value = W.night.V.uK.value = W.night.F.uK.value = W.night.M.uK.value = 0;
    this.sky.moon.on = 0;
    this.sky.over = {};
    post.uFlash.value = 0;
    this.rig.shake = 0;
    this.rig.breath = 0;
    this.rate = 1;
    this.wide = 0;
    W.river.U.uRip.value = 1;
    G.uTouch.value.w = -1;
    G.uPalm.value.w = 0;
    W.river.U.uRing.value[0].z = -1;
    G.uPathK.value = 0;
    this.now = null;
    this.show(this.flying, false);
    W.dust.clear();
    W.lotus.open(0);
    W.lotus.visible = !!o.dawn;
    W.smoke.K.value = 0;
    W.birds.visible = false;
    if (o.body) this.seated('lap', 'lap', 0);
    this.snd.breathe(0);
    this.ui.breath(null);
    this.ui.hint(null);
    this.snd.duck(20000, 0.2);
  }
  evening() {
    // the bank at sunset, with a boy, a buffalo and a flute further down
    const { W } = this;
    this.stage();
    G.uPathK.value = -99;
    this.sky.set('sunset');
    W.buffalo.place(24, -35.5, 60, 1).goal = null;
    W.buffalo.speed = 0.8;
    W.boy.place(22.2, -33.8, 110, 1);
    W.birds.fly('evening');
    W.night.M.uK.value = 1;
    this.focus = [14, 1.6, 8];
  }
  breathing() {
    const e = Math.sin(this.clock * 1.35);
    this.rig.breath = e;
    this.W.body.breath = e;
  }

  // ==== title: the river bank at sunset
  *title() {
    this.evening();
    this.rig.stand(-38.4, 176, 5.5);
    this.rig.fov = 50;
    this.lid = 0;
    this.dark = 0;
    this.mix({}, 1.5);
    for (;;) {
      const w = innerWidth / innerHeight;
      this.rig.sy = this.rig.yaw =
        (176 + 11.5 * ss(1.15, 1.7, w) + 1.1 * Math.sin(this.clock * 0.07)) * D;
      this.rig.sp = this.rig.pitch = lerp(-4.5, 6.5, ss(0.7, 1.4, w)) * D;
      yield;
    }
  }

  // ==== I. Hold on to one leaf.
  *dukkha() {
    const { W, ui, rig, snd, sky } = this,
      L = W.leaf;
    if (!this.fromTitle) {
      this.evening();
      rig.stand(-38.4, 176, 5.5);
    }
    this.fromTitle = false;
    rig.fov = 50;
    this.dark = 0;
    this.lid = 0;
    this.mix({ river: 0.34, leaves: 0.13, dusk: 0.22 }, 3.5);
    this.ahead(1);
    const boy = V(22.2, 0.6, -33.8);
    this.run(
      this.calls([
        ['koel0', 5, 9, 120],
        ['koel1', 13, 21, 200],
        ['peacock', 24, 34, 60],
        ['koel2', 30, 24, 150],
        ['low0', 17, 0, 0, V(24, 0.8, -35.5)],
        ['wings', 38, 5, 170],
      ]),
    );
    this.run(
      (function* (g) {
        yield* g.wait(2.6);
        g.flute = snd.play('flute0', { at: boy, ref: 9, gain: 0.62, bus: 'mus' });
      })(this),
    );
    // walk to the tree
    let walking = true,
      moved = 0;
    const walk = this.run(
      (function* (g) {
        yield* g.wait(1.4);
        while (walking) {
          const I = g.I,
            f = Math.max(I.f, I.press ? 1 : 0);
          if (rig.walk(f, I.s, 1, -38.4, -7.4, g.dt)) {
            g.foot(rig.z > -12 ? 1 : 0.8);
            if (rig.z > -13)
              snd.play('crumble' + ((Math.random() * 2) | 0), {
                gain: 0.16,
                rate: 0.9 + 0.2 * Math.random(),
              });
          }
          moved += Math.abs(rig.v) * g.dt;
          if (rig.v > 0.1)
            rig.guide(Math.atan2(rig.x + 0.1, rig.z) / D, 4.5, 0.8, g.dt, g.input.idle);
          yield;
        }
      })(this),
    );
    yield* this.wait(1.2);
    ui.say('Six years you have searched.', 4.4);
    yield* this.wait(6.3);
    ui.say('Tonight you will sit.', 4.4);
    yield* this.until(() => moved > 1.5, 6.2);
    let rest = moved < 1.5 ? 99 : 0;
    this.run(
      (function* (g) {
        while (walking) {
          rest = rig.v > 0.1 ? 0 : rest + g.dt;
          ui.hint(rest > 9 ? 'walk' : null);
          yield;
        }
      })(this),
    );
    yield* this.until(() => rig.z > -9.6);
    this.mix({ river: 0.2, leaves: 0.24, dusk: 0.22 }, 5);
    yield* this.until(() => rig.z > -7.7 || (rig.z > -8.4 && rig.v < 0.1));
    walking = false;
    walk.stop();
    this.flute?.to(0.34, 6);
    this.run(
      (function* () {
        let v = rig.v;
        while (v > 0.01) {
          v *= 0.93;
          rig.walk(v / 1.22, 0, 1, -38.4, -7.0, 0.016);
          yield;
        }
        rig.v = 0;
      })(),
    );

    // the leaf
    let A = 0,
      A0 = 0,
      h = 0,
      pin = 0,
      st = 'none',
      t = 0,
      k = 0,
      held = 0,
      falls = 0,
      life = 0;
    const p = V(0, 0, 0),
      vel = V(0, 0, 0),
      p0 = V(0, 0, 0),
      tip = V(0, -1, 0),
      face = V(0, 0, 1),
      a0 = V(0, 0, 0),
      qF = new THREE.Quaternion(),
      qH = new THREE.Quaternion(),
      M = new THREE.Matrix4();
    const basis = (tp, fc, q) => {
        const y = tp.clone().normalize(),
          z = fc.clone().addScaledVector(y, -fc.dot(y)).normalize(),
          x = y.clone().cross(z);
        return q.setFromRotationMatrix(M.makeBasis(x, y, z));
      },
      put = (q) => {
        L.place(p, UP.clone().applyQuaternion(q), V(0, 0, 1).applyQuaternion(q));
      };
    const REST = { c: [0.16, -0.66, -0.2], f: [-0.1, 0.8, -0.6], n: [-0.8, -0.1, -0.42] },
      HOLD = { c: [-0.005, -0.055, -0.4], f: [-0.3, 0.9, -0.22], n: [-0.8, -0.1, -0.42] },
      OLD = { c: [-0.005, -0.055, -0.4], f: [-0.42, 0.86, -0.2], n: [-0.55, -0.15, -0.75] };
    const spawn = () => {
      falls++;
      st = 'fall';
      t = 0;
      A0 = A;
      life = 0;
      a0.copy(this.camera.position);
      L.visible = true;
      L.U.uFlut.value = 1;
    };
    this.focus = [1.2, 2.2, 9];
    this.ahead(2);
    yield* this.wait(0.5);
    spawn();
    let wait = 0,
      flute1 = false,
      done = 0;
    while (!done) {
      yield;
      const dt = this.dt,
        I = this.I,
        cam = this.camera;
      rig.guide(168, 5.5, 0.9, dt, this.input.idle);
      this.breathing();
      const down = I.press;
      h = damp(h, down && st != 'gone' ? 1 : 0, down ? 4.6 : 3.4, dt);
      if (h < 0.002) h = 0;
      pin = damp(pin, st == 'held' || st == 'dust' ? 1 : 0.0, 9, dt);
      const T = {
          c: OLD.c,
          f: HOLD.f.map((v, i) => lerp(v, OLD.f[i], ease(A))),
          n: HOLD.n.map((v, i) => lerp(v, OLD.n[i], ease(A))),
        },
        C = this.handCam(REST, T, ease(clamp(h)), ['loose', 'pinch'], pin, ease(A));
      // time passes whether or not you hold on; faster when you do
      A = clamp(A + dt / (st == 'held' && k >= 0.6 ? 15.5 : 150));
      if (A < 1 || st == 'held') this.rate = damp(this.rate, st == 'held' ? 2.6 : 1, 1.5, dt);
      if (A < 0.5) sky.mix('sunset', 'low', A * 2);
      else sky.mix('low', 'dusk', ease(clamp(A * 2 - 1)));
      if (st == 'held' && !flute1 && A > 0.12) {
        flute1 = true;
        this.flute?.stop(3);
        this.flute = snd.play('flute1', { at: boy, ref: 9, gain: 0.3, bus: 'mus' });
      }
      if (st == 'fall') {
        t += dt;
        const ey = cam.position.y,
          near = ease(clamp(t / 5)),
          dist = lerp(4.2, 0.78, near),
          y =
            ey +
            lerp(2.35, 0.15, near) -
            Math.max(0, t - 4.2) * 0.27 -
            0.05 * Math.sin(t * 4.6) * (1 - 0.5 * near),
          r = lerp(0.5, 0.1, near),
          w = t * 2.3 + falls,
          yaw = 168 * D;
        p.set(
          a0.x - Math.sin(yaw) * dist + Math.cos(w) * r,
          y,
          a0.z - Math.cos(yaw) * dist + Math.sin(w) * r,
        );
        tip.set(Math.cos(w * 1.3) * 0.8, -0.55 + 0.3 * Math.sin(t * 3), Math.sin(w * 1.3) * 0.8);
        face.set(Math.sin(t * 2.7) * 0.7, 0.8, Math.cos(t * 2.1) * 0.7);
        basis(tip, face, qF);
        put(qF);
        this.focus = [clamp(p.distanceTo(cam.position), 0.5, 5), 2.2, 8];
        if (t > 3.1) ui.hint(A > 0.9 ? null : 'leaf');
        if (h > 0.3 && t > 3.6 && y > ey - 0.72) {
          st = 'held';
          k = 0;
          p0.copy(p);
          ui.hint(null);
          snd.play('crumble0', { gain: 0.13, rate: 1.25 });
          held++;
        } else if (y < height(p.x, p.z) + 0.03) {
          st = 'ground';
          t = 0;
        }
      } else if (st == 'held') {
        k = Math.min(1, k + dt / 0.75);
        const e = ease(k),
          q = cam.quaternion,
          wv = (x, y, z) => V(x, y, z).applyQuaternion(q),
          tp = wv(-0.12, 0.97, -0.1);
        basis(tp, wv(0.12, -0.1, 1), qH);
        if (C) {
          const g = C.clone().addScaledVector(tp.normalize(), 0.058);
          p.lerpVectors(p0, g, e);
        }
        put(qF.clone().slerp(qH, e));
        L.U.uFlut.value = lerp(1, 0.22 + 0.5 * (1 - e), e);
        life = Math.max(life, leafLife((A - A0) / Math.max(0.12, 1 - A0)));
        L.U.uLife.value = life;
        this.focus = [0.46, 3.4, 9];
        if (life > 3.1) W.dust.shed(L.M, dt * 210 * ss(3.1, 3.5, life));
        if (!I.press && A < 0.985) {
          st = 'drop';
          vel.set(0, 0.1, 0);
          t = 0;
          qF.slerp(qH, e);
        }
        if (A >= 1) {
          st = 'gone';
          done = 1;
          L.visible = false;
        }
      } else if (st == 'drop') {
        // let go: it falls as it is
        t += dt;
        vel.y -= dt * 2.2;
        vel.multiplyScalar(1 - dt * 2.3);
        vel.x += Math.sin(t * 6) * dt * 1.4;
        vel.z += Math.cos(t * 5) * dt * 1.0;
        p.addScaledVector(vel, dt);
        qF.multiply(
          new THREE.Quaternion().setFromEuler(new THREE.Euler(dt * 2.4, dt * 3.1, dt * 1.2)),
        );
        put(qF);
        this.focus = [1.2, 2.2, 9];
        if (p.y < height(p.x, p.z) + 0.02) {
          st = 'ground';
          t = 0;
        }
      } else if (st == 'ground') {
        t += dt;
        if (t > 2.6) {
          if (A > 0.97) {
            done = 1;
            L.visible = false;
          } else spawn();
        }
      }
      this.now = { st, A, h, life, held, falls, y: p.y - cam.position.y };
      if (A >= 1 && st != 'held' && st != 'fall' && st != 'drop') done = 1;
      if (this.every(0.4))
        this.mix({ river: 0.2, leaves: 0.24 * (1 - 0.5 * A), dusk: 0.22 + 0.16 * A }, 1.2);
    }
    // what is left: an old hand, and dust
    ui.hint(null);
    snd.play('crumble1', { gain: 0.3, rate: 0.8 });
    L.visible = false;
    let hold = 1,
      relax = false;
    this.run(
      (function* (g) {
        let q = pin;
        while (hold > 0.001) {
          hold = damp(hold, relax ? 0 : 1, 1.6, g.dt);
          q = damp(q, 0.25, 1.3, g.dt);
          g.handCam(
            REST,
            { c: [0, -0.075, -0.41], f: OLD.f, n: OLD.n },
            ease(clamp(Math.min(h, 1) * hold)),
            ['loose', 'pinch'],
            q,
            1,
          );
          yield;
        }
        W.arm.visible = false;
      })(this),
    );
    if (h < 0.5) h = 0;
    this.run(
      this.over(4, () => {
        this.rate = damp(this.rate, 1, 2, this.dt);
      }),
    );
    this.focus = [5, 2, 8];
    yield* this.wait(2.6);
    snd.play('truth0', { gain: 0.42, bus: 'mus' });
    yield* this.wait(0.7);
    ui.truth(...TRUTH[0], 8.2);
    yield* this.wait(3.6);
    relax = true;
    yield* this.wait(6.2);
    // he goes to the seat of grass
    yield* this.over(2.8, (e) => {
      this.lid = e;
    });
    this.dark = 1;
    this.flute?.stop(4);
    this.mix({ river: 0.13, leaves: 0.1, dusk: 0.1, night: 0.15 }, 4);
    for (let i = 0; i < 6; i++) {
      this.foot(1 - i * 0.06);
      yield* this.wait(0.66);
    }
    snd.play('cloth0', { gain: 0.5 });
    yield* this.wait(1.7);
    snd.play('cloth2', { gain: 0.3 });
    yield* this.wait(1.4);
    this.go(2);
  }
  // sounds that come once in a while: [name, after seconds, metres, bearing (deg) | place]
  *calls(list) {
    let t = 0;
    const q = list.map((x) => [...x]).sort((a, b) => a[1] - b[1]);
    while (q.length) {
      while (q.length && t >= q[0][1]) {
        const [n, , m, b, at] = q.shift(),
          d = dirOf(b || 0, 14),
          c = this.camera.position;
        this.snd.play(n, {
          at: at || V(c.x + d.x * m, 3 + m * 0.2, c.z + d.z * m),
          ref: 6,
          gain:
            {
              koel0: 0.3,
              koel1: 0.3,
              koel2: 0.3,
              peacock: 0.34,
              low0: 0.5,
              low1: 0.5,
              jackals: 0.34,
              wings: 0.5,
              rooster: 0.22,
            }[n] ?? 0.3,
        });
      }
      yield;
      t += this.dt;
    }
  }

  // ==== II. Feed the fire.
  *samudaya() {
    const { W, ui, rig, snd, sky } = this,
      F = W.fire,
      mu = F.mist.material.uniforms;
    this.stage({ body: 1, fire: 1 });
    this.dark = 1;
    this.lid = 1;
    rig.sit(0, -9.5);
    rig.fov = 56;
    F.fuel = F.level = 0.42;
    sky.set('storm');
    this.focus = [1.7, 2.6, 8];
    mu.uDread.value = 1;
    W.herd.forEach((x) => (x.visible = false));
    this.sticks.forEach((s) => this.show(s, true));
    this.ahead(2);
    let feeds = 0,
      busy = false,
      S = 0,
      since = 0,
      t = 0,
      flash = 0;
    const wh = ['You are tired.', 'Go home.', 'Who are you to sit here?'],
      at = [
        [17, 30],
        [66, 24],
        [35, 17],
      ];
    const feed = this.run(
      (function* (g) {
        // one press, one stick
        let queue = 0;
        for (;;) {
          if (g.I.hit) queue = Math.min(queue + 1, 2);
          if (!queue) {
            yield;
            g.breathing();
            if (!busy) g.seated('lap', 'lap', 0);
            continue;
          }
          queue--;
          busy = true;
          const n = ++feeds;
          since = 0;
          ui.hint(null);
          const count = () => {
            if (g.I.hit) queue = Math.min(queue + 1, 1);
          };
          const go = function* (a, b, s) {
            yield* g.over(s, (e) => {
              g.seated(a, b, e);
              count();
            });
          };
          snd.play('cloth1', { gain: 0.22 });
          yield* go('lap', 'reach', 0.48);
          yield* go('reach', 'grab', 0.22);
          snd.play('twig' + (feeds % 4), {
            gain: 0.3,
            at: V(SIT.x + 0.5, SIT.y, SIT.z - 0.3),
            ref: 0.8,
          });
          const fl = g.flying;
          g.show(fl, true);
          const inHand = () => {
            const d = V(0, 0, 1).applyQuaternion(g.h.q),
              c = W.arm.contact(V(0, 0, 0));
            g.place(fl, c.clone().addScaledVector(d, -0.15), d);
          };
          yield* g.over(0.42, (e) => {
            g.seated('grab', 'swing', e);
            inHand();
            count();
          });
          yield* g.over(
            0.24,
            (e) => {
              g.seated('swing', 'toss', e);
              inHand();
              count();
            },
            (x) => x * x,
          );
          const p0 = fl.position.clone(),
            d0 = V(0, 0, 1).applyQuaternion(fl.quaternion),
            an = feeds * 2.4,
            d1 = V(Math.cos(an), -0.1, Math.sin(an)),
            p1 = FIRE.clone().add(
              V(-Math.cos(an) * 0.15, 0.1 + 0.008 * (feeds % 6), -Math.sin(an) * 0.15),
            );
          g.run(
            (function* () {
              yield* g.over(
                0.34,
                (e, tt) => {
                  const u = tt / 0.34,
                    p = p0.clone().lerp(p1, u);
                  p.y += 0.13 * Math.sin(u * Math.PI);
                  g.place(fl, p, d0.clone().lerp(d1, u).normalize());
                },
                (x) => x,
              );
              F.feed(0.31);
              g.rest(fl.position, d1);
              g.show(fl, false);
              snd.play('flare', { at: FIRE, ref: 1.3, gain: 0.3 + 0.1 * Math.min(n, 5) });
              snd.play('twig' + ((n + 2) % 4), { at: FIRE, ref: 1.2, gain: 0.34 });
              if (n == 2 || n == 3 || (n >= 5 && n % 2))
                snd.play('swell' + Math.min(n - 2, 2), {
                  gain: 0.26 + 0.05 * Math.min(n, 5),
                  bus: 'mus',
                });
              if (n >= 2 && n <= 4) {
                yield* g.wait(1.1);
                ui.whisper(wh[n - 2], ...at[n - 2]);
              }
            })(),
          );
          yield* g.over(0.75, (e) => {
            g.seated('toss', 'lap', e);
            count();
          });
          g.seated('lap', 'lap', 0);
          busy = false;
        }
      })(this),
    );
    // the night answers the fire
    this.run(
      (function* (g) {
        let next = 7,
          jackal = 14;
        for (;;) {
          const dt = g.dt;
          t += dt;
          since += dt;
          F.fuel = Math.max(0, F.fuel - dt * (0.0125 + 0.01 * F.level));
          S = damp(S, ss(0.5, 1.45, F.level), 1.1, dt);
          F.jig = S * 1.05;
          mu.uK.value = 0.004 + 0.092 * ss(0.03, 0.85, S);
          rig.shake = damp(rig.shake, S * 0.55, 2, dt);
          const gust = 0.5 + 0.5 * Math.sin(t * 0.7) * Math.sin(t * 0.31 + 1);
          sky.over = { wind: 0.22 + S * (0.62 + 0.28 * gust), mist: [0.03 + 0.024 * S, 0, 1.9, 1] };
          next -= dt * (S > 0.3 ? 0.5 + S : 0);
          if (next < 0) {
            next = 6 + Math.random() * 7;
            g.run(g.lightning(S));
          }
          flash = post.uFlash.value;
          if (flash > 0.001)
            sky.over.sun = [0.0035 + 0.035 * flash, 0.0042 + 0.042 * flash, 0.0056 + 0.062 * flash];
          if (t > jackal) {
            jackal = 1e9;
            const d = V(-30, 2, -34);
            snd.play('jackals', { at: d, ref: 9, gain: 0.42, lp: 3200 });
          }
          g.now = { S, feeds, level: F.level, since };
          if (g.every(0.25)) {
            const L = F.level;
            g.mix(
              {
                river: 0.12,
                leaves: 0.1 + 0.16 * S,
                night: 0.16 * (1 - S),
                fire: 0.55 * ss(0.02, 0.5, L),
                blaze: 0.62 * ss(0.55, 1.5, L),
                storm: 0.06 + 0.5 * S,
                whisper: 0.34 * ss(0.22, 0.95, S),
                dread0: 0.34 * ss(0.06, 0.4, S),
                dread1: 0.36 * ss(0.35, 0.7, S),
                dread2: 0.38 * ss(0.65, 1, S),
                drum: 0.44 * ss(0.5, 0.95, S),
              },
              0.8,
            );
          }
          yield;
        }
      })(this),
    );
    yield* this.wait(0.4);
    this.dark = 0;
    yield* this.over(3.2, (e) => {
      this.lid = 1 - e;
    });
    yield* this.wait(1.2);
    if (!feeds) ui.say('The fire is low.', 3.8);
    yield* this.until(() => feeds, 4.6);
    if (!feeds) ui.hint('feed');
    yield* this.until(() => feeds, 26);
    ui.hint(null);
    this.ahead(3);
    // enough, or never at all
    let peak = 0,
      tt = 0;
    yield* this.until(() => {
      tt += this.dt;
      if (F.level > 1.28) peak += this.dt;
      return peak > 2.6 || feeds >= 9 || !feeds || (since > 21 && !busy) || tt > 95;
    });
    yield* this.until(() => !busy, 4);
    ui.hint(null);
    snd.duck(520, 1.2);
    snd.level('mus', 0.55, 1.5);
    snd.play('truth1', { gain: 0.55, bus: 'mus' });
    yield* this.wait(0.8);
    ui.truth(...TRUTH[1], 8.2);
    yield* this.wait(5);
    snd.duck(20000, 5);
    snd.level('mus', 1, 5);
    yield* this.wait(3.6);
    // it stops when you stop
    since = Math.max(since, 0);
    let late = 0,
      hinted = false;
    yield* this.until(() => {
      late += this.dt;
      if (late > 14 && !hinted && since < 6) {
        hinted = true;
        ui.hint('Let it burn out.');
      }
      return since > 6 && !busy;
    }, 90);
    ui.hint(null);
    feed.stop();
    this.seated('lap', 'lap', 0);
    this.carry = { t: S };
    this.go(3);
  }
  place(m, p, dir) {
    m.position.copy(p);
    m.quaternion.setFromUnitVectors(V(0, 0, 1), dir);
    m.userData.d.position.copy(p);
    m.userData.d.quaternion.copy(m.quaternion);
  }
  rest(p, d) {
    // the stick now lies in the fire
    this.fed ||= [];
    let m = this.fed.length < 8 ? this.W.fire.piece(this.flying.geometry) : this.fed.shift();
    this.W.fire.lay(m, p, d);
    this.fed.push(m);
  }
  *lightning(S) {
    const k = 0.35 + 0.65 * S,
      d = 0.5 + Math.random() * 2.2;
    for (const [s, v] of [
      [0.05, 1],
      [0.06, 0.25],
      [0.05, 0.85],
      [0.38, 0],
    ]) {
      const a = post.uFlash.value;
      yield* this.over(
        s,
        (e) => {
          post.uFlash.value = lerp(a, v * k * 0.9, e);
        },
        (x) => x,
      );
    }
    post.uFlash.value = 0;
    yield* this.wait(d);
    this.snd.play('thunder' + Math.floor(Math.random() * 3), {
      gain: 0.34 + 0.34 * S,
      rate: 0.9 + 0.2 * Math.random(),
    });
  }

  // ==== III. Do nothing.
  *nirodha() {
    const { W, ui, rig, snd, sky } = this,
      F = W.fire,
      N = W.night,
      mu = F.mist.material.uniforms,
      cont = this.carry;
    this.carry = null;
    if (!cont) {
      this.stage({ body: 1, fire: 1 });
      rig.sit(0, -12);
      rig.fov = 56;
      F.fuel = F.level = 0.95;
      sky.set('storm');
      this.lid = 1;
      this.dark = 0;
      this.run(
        this.over(2.6, (e) => {
          this.lid = 1 - e;
        }),
      );
      this.sticks.forEach((s) => this.show(s, true));
    }
    this.ahead(3);
    let S = 0,
      t = 0,
      still = 0,
      dawn = 0,
      wind = sky.over.wind ?? 0.8,
      k0 = mu.uK.value,
      sh = rig.shake,
      end = false,
      earth = false,
      drank = false;
    const f0 = F.fuel;
    this.seated('lap', 'lap', 0);
    W.deer.place(1.9, -10.2, 128, 0.8);
    W.deer.t = 1.4;
    W.deer.goal = 1.5;
    W.deer.speed = 1.1;
    sky.moon = { b: 233, e: 11.5, on: 0.9 };
    this.run(
      (function* (g) {
        for (;;) {
          const dt = g.dt;
          t += dt;
          const out = ss(0, 11, t),
            eyes = ss(5, 19, t);
          F.straw(eyes);
          F.fuel = f0 * (1 - out) ** 1.5;
          F.embers = lerp(1, 0.1, ss(9, 34, t));
          F.jig = damp(F.jig, 0.1, 0.5, dt);
          mu.uK.value = k0 * (1 - ss(1, 9, t));
          rig.shake = sh * (1 - ss(0, 6, t));
          post.uFlash.value = damp(post.uFlash.value, 0, 4, dt);
          const quiet = !g.I.press && rig.turn < 4.2 && !earth;
          if (t > 9 && !end) still = clamp(still + dt * (quiet ? 1 / 34 : -1 / 9));
          S = damp(S, still, 1.2, dt);
          if (dawn <= 0) sky.mix('storm', 'moon', eyes);
          else if (dawn < 1) sky.mix('moon', 'first', dawn);
          wind = lerp(0.8, 0.07, ss(0, 13, t));
          sky.over = {
            wind: dawn > 0 ? lerp(0.07, 0.09, dawn) : wind,
            ...(dawn > 0 ? {} : { mist: [lerp(0.05, lerp(0.02, 0.01, S), eyes), 0, 1.4, 1] }),
          };
          W.river.U.uRip.value = lerp(1, 0.06, ease(S));
          N.U.uK.value = 0.17 * eyes * (1 - 0.9 * dawn);
          g.wide = earth ? 0 : 1.3 * eyes;
          N.F.uK.value = 0.05 * ss(0.06, 0.3, S) * (1 - dawn);
          N.F.uNum.value = S;
          N.F.uSync.value = ss(0.45, 0.95, S);
          N.V.uK.value = 0.1 * ss(0.66, 0.98, S) * (1 + dawn * 2.6);
          N.V.uDir.value.copy(dirOf(100, 13 + 2 * dawn));
          W.deer.goal = quiet && S > 0.22 ? 3.95 : 1.5;
          g.breathing();
          g.now = { S, still, dawn, t };
          if (g.every(0.4))
            g.mix(
              {
                river: 0.13 + 0.1 * eyes,
                leaves: 0.09 * (1 - eyes) + 0.03,
                night: 0.26 * eyes * (1 - 0.6 * dawn),
                storm: 0.5 * (1 - ss(0, 8, t)),
                whisper: 0.25 * (1 - ss(0, 3, t)),
                fire: 0.5 * (1 - ss(3, 14, t)),
                still0: 0.62 * ss(0.02, 0.35, S),
                still1: 0.62 * ss(0.32, 0.65, S),
                still2: 0.66 * ss(0.62, 0.95, S),
              },
              1.2,
            );
          yield;
        }
      })(this),
    );
    this.focus = [1.7, 2.6, 8];
    yield* this.until(() => t > 10.5);
    this.focus = [16, 0.9, 8];
    if (still < 0.12) {
      ui.hint('Be still.');
      yield* this.wait(5.5);
      ui.hint(null);
    }
    let nag = 0;
    yield* this.until(() => {
      nag = still < 0.15 ? nag + this.dt : 0;
      if (nag > 16) {
        nag = 0;
        ui.hint('Be still.');
        this.run(
          (function* (g) {
            yield* g.wait(5);
            ui.hint(null);
          })(this),
        );
      }
      if (still > 0.5 && !drank) {
        drank = true;
        snd.play('drink', { at: V(1.9, 0.3, -10.2), ref: 3, gain: 0.4 });
      }
      return still >= 0.995;
    }, 150);
    end = true;
    still = 1;
    yield* this.wait(3.2);
    snd.play('truth2', { gain: 0.42, bus: 'mus' });
    yield* this.wait(0.7);
    ui.truth(...TRUTH[2], 8.2);
    yield* this.wait(11.2);
    // he asks the earth to be his witness
    this.ahead(4);
    let q = 0;
    const c = V();
    ui.hint('earth');
    earth = true;
    while (q < 1) {
      yield;
      const dt = this.dt;
      q = clamp(q + dt * (this.I.press ? 1 / 2.3 : -1 / 1.4));
      if (q > 0.02) rig.guide(-27, -42, 1.3 * q, dt, 9);
      const e = ease(q);
      rig.lean = e;
      if (q < 0.45) this.seated('lap', 'knee', ease(q / 0.45));
      else this.seated('knee', 'earth', ease((q - 0.45) / 0.55));
      if (q > 0.1) ui.hint(null);
      else if (!this.I.press) ui.hint('earth');
      this.focus = q > 0.3 ? [0.85, 2.6, 8] : [16, 0.9, 8];
      // the ground begins to answer before he touches it
      c.copy(this.h.p).add(V(-0.02, 0, -0.13));
      c.y = height(c.x, c.z) + 0.015;
      G.uPalm.value.set(c.x, c.y, c.z, 0.13 * ss(0.5, 1, q) ** 2);
    }
    ui.hint(null);
    snd.play('earth', { gain: 0.62, bus: 'fx' });
    snd.play('cloth2', { gain: 0.15 });
    let w = 0;
    this.run(
      (function* (g) {
        // it goes out from his hand, through grass and leaves, past the deer, to the river
        const R = W.river.U.uRing.value[0];
        while (w < 9.5) {
          w += g.dt;
          G.uPalm.value.w =
            (0.13 + 0.09 * ss(0, 0.16, w)) * (1 - 0.6 * ss(0.3, 1.9, w)) * (1 - ss(3.3, 4.4, w));
          G.uTouch.value.set(
            c.x,
            c.z,
            ss(0, 0.25, w) * (1 - ss(4.6, 8, w)),
            0.05 + 1.15 * w + 0.92 * w * w,
          );
          if (w > 2.9) W.deer.goal = 1.5;
          R.set(0.6, -43.5, w > 6 ? w - 6 : -1, 1.6);
          yield;
        }
        G.uTouch.value.w = -1;
        while (R.z < 12) {
          R.z += g.dt;
          yield;
        }
        R.z = -1;
      })(this),
    );
    this.run(
      (function* (g) {
        while (g.act == 3) {
          if (w > 0.45) rig.guide(3, w < 7 ? -4 : 3, 1.5 * ss(0.45, 1.6, w), g.dt, 9);
          yield;
        }
      })(this),
    );
    yield* this.wait(0.9);
    this.focus = [7, 1.4, 8];
    yield* this.wait(1.6);
    this.run(
      (function* (g) {
        yield* g.over(11, (e) => {
          dawn = e;
        });
      })(this),
    );
    yield* this.wait(1);
    yield* this.over(3, (e) => {
      rig.lean = 1 - e;
      this.seated('earth', 'lap', e);
    });
    this.focus = [14, 1.4, 8];
    yield* this.wait(5.6);
    yield* this.over(3, (e) => {
      this.lid = e;
    });
    this.dark = 1;
    this.mix({ river: 0.16, night: 0.08, still0: 0.2 }, 3);
    snd.play('cloth0', { gain: 0.35 });
    yield* this.wait(2.6);
    this.go(4);
  }

  // ==== IV. Breathe, and the path is there.
  *magga() {
    const { W, ui, rig, snd, sky } = this,
      N = W.night;
    this.stage({ dawn: 1 });
    this.sticks.forEach((s) => this.show(s, true));
    W.body.visible = false;
    W.arm.visible = false;
    rig.stand(-3.9, 2, -3);
    rig.fov = 54;
    this.dark = 1;
    this.lid = 1;
    sky.set('first');
    this.focus = [9, 1.8, 8];
    W.fire.visible = false;
    W.fire.on = 1;
    W.fire.embers = 0;
    W.fire.fuel = W.fire.level = 0;
    this.ahead(4);
    const Z0 = -3.9,
      STEP = 4.18,
      boyAt = V(-3.2, 0, -56),
      C = this.shore;
    W.deer.place(pathX(-18.5) + 2.9, -18.5, 40, 0.8);
    W.deer.goal = 3.95;
    W.deer.t = 3.9;
    W.deer2.place(pathX(-20) + 5.6, -21.5, -30, 0.74);
    W.deer2.goal = null;
    W.deer2.speed = 0.8;
    for (const [k, a] of Object.entries(C)) {
      W[k].place(...a.p);
      if (a.t != null) W[k].goal = a.t;
      if (a.speed) W[k].speed = a.speed;
    }
    boyAt.copy(W.boy.pos).setY(W.boy.pos.y + 1.1);
    W.birds.fly('dawn');
    let lung = 0,
      n = 0,
      full = false,
      frac = 0,
      D8 = 0,
      open = 0,
      smoke = 0,
      pad = null,
      prev = null,
      end = false,
      t = 0,
      idle = 0,
      played = false,
      was = false;
    const z = (i) => Z0 - STEP * i;
    this.now = { n: 0 };
    // the world follows the breath
    this.run(
      (function* (g) {
        for (;;) {
          const dt = g.dt;
          t += dt;
          D8 = damp(D8, end ? 8 : n + frac * 0.9, 1.1, dt);
          const a = D8 / 8;
          g.day = end ? Math.min(1, (g.day || 0) + dt / 13) : 0;
          if (D8 < 6) sky.mix('first', 'dawn', RISE(D8));
          else sky.mix('dawn', 'morning', ease(clamp(0.1 * ss(6, 8, D8) + 0.9 * g.day)));
          const veil = 1 - ss(0, 1.1, D8),
            air = sky.cur.mist;
          sky.over = {
            mist: [air[0] * (1 + 1.9 * veil), air[1] * (1 + 1.4 * veil), air[2], 1],
            fog: [sky.cur.fog[0] * (1 + 3.4 * veil), 0.05],
            wind: D8 < 2 ? lerp(0.3, 0.06, ss(0.9, 2, D8)) : sky.cur.wind,
          };
          N.V.uK.value = 0.3 * (1 - ss(1, 5.2, D8));
          N.V.uDir.value.copy(dirOf(101, 16 + D8));
          N.U.uK.value = 0.0045 * (1 - ss(0, 2, D8));
          N.M.uK.value = end ? 1 : 0;
          W.river.U.uRip.value = 0.3 + 0.2 * (end ? g.day : 0);
          open = damp(open, n >= 5 ? 1 : 0, 0.35, dt);
          W.lotus.open(open);
          smoke = damp(smoke, n >= 4 ? 1 : 0, 0.25, dt);
          W.smoke.K.value = smoke;
          const dz = rig.z + 18.5;
          W.deer.goal = Math.abs(dz) < 6.5 ? 1.5 : 3.95;
          if (g.every(0.4))
            g.mix(
              {
                river: 0.2 + 0.16 * a,
                leaves: 0.05 + 0.06 * a,
                night: 0.12 * (1 - ss(0.5, 3, D8)),
                dawn: 0.34 * ss(1.7, 3.2, D8),
                storm: 0,
              },
              1.6,
            );
          yield;
        }
      })(this),
    );
    this.run(this.dawnCalls(() => n));
    yield* this.wait(0.6);
    this.dark = 0;
    yield* this.over(3.4, (e) => {
      this.lid = 1 - e;
    });
    yield* this.wait(0.8);
    ui.hint('breathe');
    let v = 0;
    // hold: in. release: out. eight times.
    while (n < 8) {
      yield;
      const dt = this.dt,
        inn = this.I.press,
        l0 = lung;
      idle = inn == was ? idle + dt : 0;
      was = inn;
      if (idle > 9) ui.hint('breathe'); // held or waited too long: say it again
      const vin = (1 - lung) * 0.55 + 0.1,
        vout = lung * 0.42 + 0.085;
      lung = clamp(lung + (inn ? vin : -vout) * dt);
      const dl = (lung - l0) / dt;
      rig.breath = lung * 1.8;
      rig.lift = lung * 0.012;
      ui.breath(lung);
      this.snd.breathe(Math.abs(dl) < 0.01 ? 0 : clamp(dl * 2.1, -1, 1), lung);
      if (inn && !pad && lung > 0.05) {
        prev?.to(0, 5);
        pad = snd.play('pad' + n, { gain: 0.1, bus: 'mus', fade: 1.6 });
      }
      if (pad) pad.to(0.1 + 0.2 * lung, 0.5);
      if (lung > 0.62 && !full) {
        full = true;
        ui.factor(PATH[n], 4.6);
        if (n >= 1) ui.hint(null);
      }
      if (full && !inn && !played) {
        played = true;
        snd.play('harp' + n, { gain: 0.26, bus: 'mus' });
      }
      frac = full ? 0.35 + 0.65 * (inn ? 0 : clamp(1 - lung / 0.9)) : lung * 0.56 * 0.62;
      const goal = z(n) - STEP * frac,
        want = clamp((rig.z - goal) * 1.5, 0, 1.05);
      v = damp(v, want, 2.6, dt);
      if (rig.walk(v, 0, -1, Z0, z(n + 1), dt, 1)) this.foot(0.55);
      rig.guide(Math.atan2(rig.x - pathX(rig.z - 5), 5) / D + 1.5, -2.5, 0.7, dt, this.input.idle);
      if (full && lung < 0.16 && !inn) {
        n++;
        this.now = { n };
        full = false;
        played = false;
        prev = pad;
        pad = null;
        frac = 0;
        if (n == 7) snd.play('wings', { gain: 0.3 });
      }
    }
    // the river
    end = true;
    ui.breath(null);
    ui.hint(null);
    this.run(
      (function* (g) {
        let l = lung;
        while (l > 0.002) {
          l = damp(l, 0, 0.8, g.dt);
          rig.lift = l * 0.012;
          rig.breath = l * 1.8;
          yield;
        }
      })(this),
    );
    this.snd.breathe(0);
    prev?.to(0, 7);
    snd.play('song', { at: boyAt, ref: 12, gain: 0.6, bus: 'mus' });
    snd.play('dawnsong', { gain: 0.34, bus: 'mus' });
    let w = v;
    const tail = this.run(
      (function* (g) {
        for (;;) {
          w = damp(w, g.I.f > 0 || g.I.press ? 0.7 : Math.max(0, w - 0.1), 1.4, g.dt);
          if (rig.walk(w, 0, -1, Z0, -39.2, g.dt, 1)) g.foot(0.6);
          if (rig.z > -37.8) rig.guide(13, 3.5, 0.5, g.dt, g.input.idle);
          else rig.guide(12, 5, 0.45, g.dt, g.input.idle);
          yield;
        }
      })(this),
    );
    this.focus = [22, 1.4, 8];
    yield* this.wait(15);
    snd.play('truth3', { gain: 0.3, bus: 'mus' });
    yield* this.wait(0.7);
    ui.truth(...TRUTH[3], 9);
    yield* this.wait(23);
    this.onEnd?.();
    for (;;) yield;
  }
  *dawnCalls(n) {
    const W = this.W,
      p = (h, y) => V(h.pos.x, h.pos.y + y, h.pos.z);
    yield* this.until(() => n() >= 2);
    this.snd.play('koel0', { at: V(-9, 7, 6), ref: 6, gain: 0.3 });
    yield* this.wait(3);
    this.snd.play('rooster', { at: V(-20, 2, -116), ref: 26, gain: 0.5, lp: 4200 });
    yield* this.until(() => n() >= 4);
    this.snd.play('low1', { at: p(W.buffalo, 1), ref: 9, gain: 0.55 });
    yield* this.wait(7);
    this.snd.play('splash', { at: p(W.buffalo, 0), ref: 7, gain: 0.5 });
    yield* this.until(() => n() >= 7);
    this.snd.play('koel2', { at: V(14, 8, -20), ref: 6, gain: 0.3 });
    yield* this.wait(6);
    this.snd.play('snort', { at: p(W.buffalo2, 1), ref: 8, gain: 0.6 });
  }
}
