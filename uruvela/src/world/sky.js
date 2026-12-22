// Time of day: which photographed sky, where the light is, how thick the air is, how the film is graded.
import * as THREE from 'three';
import { G, post } from '../engine/renderer.js';
const D = Math.PI / 180,
  V3 = THREE.Vector3;
// Compass bearing (deg from north, clockwise) and elevation -> world direction (east = -z, north = -x).
export const dirOf = (bearing, el, o = new V3()) =>
  o.set(
    -Math.cos(bearing * D) * Math.cos(el * D),
    Math.sin(el * D),
    -Math.sin(bearing * D) * Math.cos(el * D),
  );
const K = {
  // sky A, sky B, mix | sun bearing, el, colour, disc | ambient bounce | fog | mist | exposure and grade
  sunset: {
    a: 'sunset',
    b: 'dusk',
    mix: 0,
    ga: 0.95,
    gb: 0.16,
    sb: 285,
    se: 7.5,
    sun: [4.6, 2.35, 0.92],
    disc: 60,
    bounce: [0.2, 0.145, 0.085],
    fog: [0.0021, 0.05],
    fs: [1.5, 0.72, 0.26],
    mist: [0, 0, 1.4, 1],
    expo: 0.86,
    grade: [1.12, 0.3, 1.0, 0.35],
    tint: [1.03, 1, 0.95],
    lift: [0.004, 0.003, 0.006, 1],
    wind: 0.42,
    top: [0, 0, 0],
    hor: [0, 0, 0],
    soft: 0.016,
  },
  low: {
    a: 'sunset',
    b: 'dusk',
    mix: 0.35,
    ga: 0.62,
    gb: 0.2,
    sb: 286,
    se: 1.6,
    sun: [2.9, 1.02, 0.24],
    disc: 46,
    bounce: [0.1, 0.062, 0.038],
    fog: [0.0028, 0.05],
    fs: [1.25, 0.46, 0.15],
    mist: [0.004, 0, 1.4, 1],
    expo: 1.02,
    grade: [1.12, 0.3, 1.0, 0.35],
    tint: [1.04, 1, 0.96],
    lift: [0.004, 0.003, 0.007, 1],
    wind: 0.3,
    top: [0, 0, 0],
    hor: [0, 0, 0],
    soft: 0.02,
  },
  dusk: {
    a: 'sunset',
    b: 'dusk',
    mix: 1,
    ga: 0.3,
    gb: 0.17,
    sb: 287,
    se: -3,
    sun: [0, 0, 0],
    disc: 0,
    bounce: [0.02, 0.018, 0.02],
    fog: [0.0036, 0.05],
    fs: [0.1, 0.05, 0.06],
    mist: [0.012, 0, 1.3, 1],
    expo: 1.7,
    grade: [1.0, 0.26, 1.0, 0.25],
    tint: [1, 0.98, 1.02],
    lift: [0.003, 0.004, 0.01, 0.6],
    wind: 0.2,
    top: [0, 0, 0],
    hor: [0, 0, 0],
    soft: 0.02,
  },
  storm: {
    a: 'dusk',
    b: 'dusk',
    mix: 0,
    ga: 0,
    gb: 0,
    sb: 252,
    se: 44,
    sun: [0.0035, 0.0042, 0.0056],
    disc: 0,
    bounce: [0.0004, 0.0004, 0.0005],
    fog: [0.006, 0.05],
    fs: [0, 0, 0],
    mist: [0.05, 0.0, 1.9, 1],
    expo: 9.5,
    grade: [0.92, 0.3, 1.0, 0],
    tint: [1, 0.99, 1],
    lift: [0.004, 0.006, 0.014, 0.3],
    wind: 0.9,
    top: [0.0011, 0.0015, 0.0028],
    hor: [0.003, 0.0036, 0.0052],
    soft: 0.02,
  },
  moon: {
    a: 'dusk',
    b: 'dusk',
    mix: 0,
    ga: 0,
    gb: 0,
    sb: 233,
    se: 11.5,
    sun: [0.03, 0.035, 0.043],
    disc: 0,
    bounce: [0.0014, 0.0015, 0.0016],
    fog: [0.002, 0.05],
    fs: [0, 0, 0],
    mist: [0.016, 0, 1.0, 1],
    expo: 21,
    grade: [0.74, 0.18, 1.0, 0],
    tint: [0.98, 1, 1.03],
    dim: 0.42,
    lift: [0.003, 0.006, 0.016, 0.2],
    wind: 0.12,
    top: [0.00022, 0.00045, 0.0014],
    hor: [0.0011, 0.0017, 0.0032],
    amb: [0.004, 0.0051, 0.0074],
    soft: 0.012,
  },
  first: {
    a: 'dusk',
    b: 'day',
    mix: 0,
    ga: 0.055,
    gb: 0.02,
    sb: 74,
    se: -5,
    sun: [0, 0, 0],
    disc: 0,
    bounce: [0.005, 0.005, 0.006],
    fog: [0.003, 0.05],
    fs: [0.095, 0.04, 0.021],
    mist: [0.035, 0.01, 1.1, 1],
    expo: 4.6,
    grade: [1.07, 0.33, 1.0, 0.2],
    tint: [0.985, 1, 1.02],
    lift: [0.003, 0.005, 0.013, 0.5],
    wind: 0.08,
    top: [0.0005, 0.0008, 0.0022],
    hor: [0.0008, 0.001, 0.002],
    amb: [0, 0.005, 0.014],
    soft: 0.02,
  },
  dawn: {
    a: 'dusk',
    b: 'day',
    mix: 0.45,
    ga: 0.3,
    gb: 0.42,
    sb: 74.5,
    se: 1.2,
    sun: [1.5, 0.62, 0.24],
    disc: 30,
    bounce: [0.06, 0.042, 0.032],
    fog: [0.0036, 0.05],
    fs: [0.8, 0.38, 0.19],
    mist: [0.05, 0.016, 1.1, 1],
    expo: 1.45,
    grade: [1.18, 0.34, 1.0, 0.35],
    tint: [1.02, 1, 0.99],
    lift: [0.003, 0.004, 0.009, 0.9],
    wind: 0.1,
    top: [0, 0, 0],
    hor: [0, 0, 0],
    soft: 0.02,
  },
  morning: {
    a: 'dusk',
    b: 'day',
    mix: 1,
    ga: 0.2,
    gb: 0.92,
    sb: 76,
    se: 8.2,
    sun: [4.4, 2.75, 1.35],
    disc: 60,
    bounce: [0.2, 0.155, 0.1],
    fog: [0.0017, 0.05],
    fs: [0.8, 0.5, 0.25],
    mist: [0.0062, 0.002, 1.0, 1],
    expo: 0.76,
    grade: [1.16, 0.38, 1.0, 0.35],
    tint: [1.02, 1, 0.97],
    lift: [0.003, 0.003, 0.006, 1],
    wind: 0.16,
    top: [0, 0, 0],
    hor: [0, 0, 0],
    soft: 0.015,
  },
};
const none = (v) => (typeof v == 'number' ? 0 : [0, 0, 0]);
const lerp = (a, b, t) =>
  typeof a == 'number'
    ? a + (b - a) * t
    : Array.isArray(a)
      ? a.map((x, i) => x + (b[i] - x) * t)
      : t < 0.5
        ? a
        : b;
export class Sky {
  constructor(meta, tx) {
    this.meta = meta;
    this.tx = tx;
    this.cur = { ...K.sunset };
    this.over = {};
    this.moon = { b: 258, e: 31, on: 0 };
  }
  static keys = K;
  set(k) {
    this.cur = structuredClone(typeof k == 'string' ? K[k] : k);
  }
  // Blend two named times of day. Skies cross-fade only where both share a slot, so pick neighbours.
  mix(a, b, t) {
    const A = K[a],
      B = K[b],
      o = {};
    for (const k of new Set([...Object.keys(A), ...Object.keys(B)]))
      o[k] = lerp(A[k] ?? none(B[k]), B[k] ?? none(A[k]), t);
    if (A.a == B.a && A.b == B.b) {
      o.a = A.a;
      o.b = A.b;
    } else {
      const s = t < 0.5 ? A : B;
      o.a = s.a;
      o.b = s.b;
      o.mix = s.mix;
      o.ga = s.ga * (t < 0.5 ? 1 - t * 2 : t * 2 - 1);
      o.gb = s.gb * (t < 0.5 ? 1 - t * 2 : t * 2 - 1);
    }
    if (Math.abs(A.sb - B.sb) > 40) {
      // moon in the west, sun in the east: the one fades where it stands before the other comes
      const s = t < 0.64 ? A : B,
        k = t < 0.64 ? 1 - THREE.MathUtils.smoothstep(t, 0.12, 0.64) : (t - 0.64) / 0.36;
      o.sb = s.sb;
      o.se = s.se;
      o.sun = s.sun.map((v) => v * k);
      o.fs = s.fs.map((v) => v * k);
    }
    this.cur = o;
  }
  apply(R) {
    const e = Object.assign({}, this.cur, this.over),
      M = this.meta.skies,
      sd = dirOf(e.sb, e.se, G.uSunDir.value),
      azW = Math.atan2(sd.z, sd.x),
      yaw = (k) => M[k].sunAz * 2 * Math.PI - azW;
    G.uSkyA.value = this.tx[e.a].img;
    G.uLowA.value = this.tx[e.a].low;
    G.uSkyB.value = this.tx[e.b].img;
    G.uLowB.value = this.tx[e.b].low;
    const ya = yaw(e.a),
      yb = yaw(e.b),
      sh = (k, s) => s ?? 0;
    const ea =
        e.a == 'sunset'
          ? THREE.MathUtils.clamp(M.sunset.sunEl - e.se, -7, 2.2)
          : e.a == 'dusk'
            ? 0
            : 0,
      eb = 0;
    G.uSkyPA.value.set(ya, e.ga, ea, 0);
    G.uSkyPB.value.set(yb, e.gb, eb, 0);
    G.uSkyMix.value = e.mix;
    G.uNightTop.value.fromArray(e.top);
    G.uNightHor.value.fromArray(e.hor);
    const S = G.uSH.value;
    S.forEach((v) => v.set(0, 0, 0));
    const add = (k, y, g) => {
      if (g <= 0) return;
      const c = M[k].sh,
        cs = Math.cos(y),
        sn = Math.sin(y),
        c2 = Math.cos(2 * y),
        s2 = Math.sin(2 * y);
      for (let i = 0; i < 3; i++) {
        const q = 'xyz'[i],
          C = (j) => c[j][i] * g;
        S[0][q] += C(0);
        S[1][q] += C(1);
        S[3][q] += C(3) * cs + C(2) * sn;
        S[2][q] += C(2) * cs - C(3) * sn;
        S[4][q] += C(4) * cs + C(5) * sn;
        S[5][q] += C(5) * cs - C(4) * sn;
        S[6][q] += C(6);
        S[7][q] += C(7) * c2 - C(8) * s2;
        S[8][q] += C(7) * s2 + C(8) * c2;
      }
    };
    add(e.a, ya, e.ga * (1 - e.mix));
    add(e.b, yb, e.gb * e.mix);
    for (let i = 0; i < 3; i++) {
      const q = 'xyz'[i],
        n = e.top[i] * 0.45 + e.hor[i] * 0.55 + (e.amb ? e.amb[i] : 0);
      S[0][q] += (n * 0.5) / 0.282095;
      S[1][q] += ((n * 0.5) / 0.488603) * 0.8;
    }
    {
      const q = THREE.MathUtils.smoothstep(e.se, -0.9, 1.1);
      G.uSunCol.value.fromArray(e.sun).multiplyScalar(q);
      this.up = q;
    }
    G.uBounce.value.fromArray(e.bounce);
    G.uSoft.value = e.soft;
    G.uFogP.value.set(e.fog[0], e.fog[1], 0, 1);
    G.uFogSun.value.fromArray(e.fs);
    post.uMist.value.set(...e.mist);
    G.uWind.value.z = e.wind;
    post.uExpo.value = e.expo;
    post.uGrade.value.set(...e.grade);
    post.uTint.value.set(...e.tint, e.dim || 0);
    post.uLift.value.set(...e.lift);
    R.sceneU.uSunDisc.value.x = e.disc;
    R.sceneU.uMoon.value.set(0, 1, 0, this.moon.on);
    if (this.moon.on) {
      const m = dirOf(this.moon.b, this.moon.e);
      R.sceneU.uMoon.value.set(m.x, m.y, m.z, this.moon.on);
    }
    this.sunOn = e.sun[0] + e.sun[1] > 1e-5 && sd.y > -0.02;
    return e;
  }
}
