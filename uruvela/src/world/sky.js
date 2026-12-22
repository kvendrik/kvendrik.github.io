// Time of day: which photographed sky, where the light is, how thick the air is, how the film is graded.
import * as THREE from 'three';
import { G, post } from '../engine/renderer.js';
const D = Math.PI / 180, V3 = THREE.Vector3;
// Compass bearing (deg from north, clockwise) and elevation -> world direction (east = -z, north = -x).
export const dirOf = (bearing, el, o = new V3()) => o.set(-Math.cos(bearing * D) * Math.cos(el * D), Math.sin(el * D), -Math.sin(bearing * D) * Math.cos(el * D));
const K = { // sky A, sky B, mix | sun bearing, el, colour, disc | ambient bounce | fog | mist | exposure and grade
  sunset: { a: 'sunset', b: 'dusk', mix: 0, ga: .95, gb: .16, sb: 285, se: 7.5, sun: [4.6, 2.35, .92], disc: 60, bounce: [.20, .145, .085], fog: [.0021, .05], fs: [1.5, .72, .26], mist: [0, 0, 1.4, 1], expo: .86, grade: [1.12, .30, 1.0, .35], tint: [1.03, 1, .95], lift: [.004, .003, .006, 1], wind: .42, top: [0, 0, 0], hor: [0, 0, 0], soft: .016 },
  low: { a: 'sunset', b: 'dusk', mix: .35, ga: .62, gb: .20, sb: 286, se: 1.6, sun: [2.9, 1.02, .24], disc: 46, bounce: [.10, .062, .038], fog: [.0028, .05], fs: [1.25, .46, .15], mist: [.004, 0, 1.4, 1], expo: 1.02, grade: [1.12, .30, 1.0, .35], tint: [1.04, 1, .96], lift: [.004, .003, .007, 1], wind: .3, top: [0, 0, 0], hor: [0, 0, 0], soft: .02 },
  dusk: { a: 'sunset', b: 'dusk', mix: 1, ga: .3, gb: .17, sb: 287, se: -3, sun: [0, 0, 0], disc: 0, bounce: [.02, .018, .02], fog: [.0036, .05], fs: [.1, .05, .06], mist: [.012, 0, 1.3, 1], expo: 1.7, grade: [1.0, .26, 1.0, .25], tint: [1, .98, 1.02], lift: [.003, .004, .010, .6], wind: .2, top: [0, 0, 0], hor: [0, 0, 0], soft: .02 },
  storm: { a: 'dusk', b: 'dusk', mix: 0, ga: 0, gb: 0, sb: 252, se: 44, sun: [.0035, .0042, .0056], disc: 0, bounce: [.0004, .0004, .0005], fog: [.006, .05], fs: [0, 0, 0], mist: [.05, .0, 1.9, 1], expo: 9.5, grade: [.92, .30, 1.0, 0], tint: [1, .99, 1], lift: [.004, .006, .014, .3], wind: .9, top: [.0011, .0015, .0028], hor: [.0030, .0036, .0052], soft: .02 },
  moon: { a: 'dusk', b: 'dusk', mix: 0, ga: 0, gb: 0, sb: 246, se: 11.5, sun: [.030, .035, .043], disc: 0, bounce: [.0014, .0015, .0016], fog: [.0020, .05], fs: [0, 0, 0], mist: [.016, 0, 1.0, 1], expo: 21, grade: [.74, .18, 1.0, 0], tint: [.98, 1, 1.03], lift: [.003, .006, .016, .2], wind: .12, top: [.00022, .00045, .0014], hor: [.0011, .0017, .0032], amb: [.0040, .0051, .0074], soft: .012 },
  first: { a: 'dusk', b: 'day', mix: 0, ga: .055, gb: .02, sb: 74, se: -5, sun: [0, 0, 0], disc: 0, bounce: [.005, .005, .006], fog: [.003, .05], fs: [.095, .040, .021], mist: [.035, .010, 1.1, 1], expo: 4.6, grade: [1.07, .33, 1.0, .2], tint: [.985, 1, 1.02], lift: [.003, .005, .013, .5], wind: .08, top: [.0005, .0008, .0022], hor: [.0008, .001, .002], amb: [0, .005, .014], soft: .02 },
  dawn: { a: 'dusk', b: 'day', mix: .45, ga: .30, gb: .42, sb: 74.5, se: 1.2, sun: [1.5, .62, .24], disc: 30, bounce: [.06, .042, .032], fog: [.0036, .05], fs: [.8, .38, .19], mist: [.05, .016, 1.1, 1], expo: 1.45, grade: [1.18, .34, 1.0, .35], tint: [1.02, 1, .99], lift: [.003, .004, .009, .9], wind: .1, top: [0, 0, 0], hor: [0, 0, 0], soft: .02 },
  morning: { a: 'dusk', b: 'day', mix: 1, ga: .2, gb: .92, sb: 76, se: 8.2, sun: [4.4, 2.75, 1.35], disc: 60, bounce: [.20, .155, .10], fog: [.0017, .05], fs: [.80, .50, .25], mist: [.0062, .002, 1.0, 1], expo: .76, grade: [1.16, .38, 1.0, .35], tint: [1.02, 1, .97], lift: [.003, .003, .006, 1], wind: .16, top: [0, 0, 0], hor: [0, 0, 0], soft: .015 },
};
const lerp = (a, b, t) => typeof a == 'number' ? a + (b - a) * t : Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * t) : t < .5 ? a : b;
export class Sky {
  constructor(meta, tx) { this.meta = meta; this.tx = tx; this.cur = { ...K.sunset }; this.over = {}; this.moon = { b: 258, e: 31, on: 0 }; }
  static keys = K;
  set(k) { this.cur = structuredClone(typeof k == 'string' ? K[k] : k); }
  // Blend two named times of day. Skies cross-fade only where both share a slot, so pick neighbours.
  mix(a, b, t) { const A = K[a], B = K[b], o = {}; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) o[k] = lerp(A[k] ?? [0, 0, 0], B[k] ?? [0, 0, 0], t); if (A.a == B.a && A.b == B.b) { o.a = A.a; o.b = A.b; } else { const s = t < .5 ? A : B; o.a = s.a; o.b = s.b; o.mix = s.mix; o.ga = s.ga * (t < .5 ? 1 - t * 2 : t * 2 - 1); o.gb = s.gb * (t < .5 ? 1 - t * 2 : t * 2 - 1); } this.cur = o; }
  apply(R) {
    const e = Object.assign({}, this.cur, this.over), M = this.meta.skies, sd = dirOf(e.sb, e.se, G.uSunDir.value), azW = Math.atan2(sd.z, sd.x), yaw = k => M[k].sunAz * 2 * Math.PI - azW;
    G.uSkyA.value = this.tx[e.a].img; G.uLowA.value = this.tx[e.a].low; G.uSkyB.value = this.tx[e.b].img; G.uLowB.value = this.tx[e.b].low; const ya = yaw(e.a), yb = yaw(e.b), sh = (k, s) => s ?? 0;
    const ea = e.a == 'sunset' ? THREE.MathUtils.clamp(M.sunset.sunEl - e.se, -7, 2.2) : e.a == 'dusk' ? 0 : 0, eb = 0; G.uSkyPA.value.set(ya, e.ga, ea, 0); G.uSkyPB.value.set(yb, e.gb, eb, 0); G.uSkyMix.value = e.mix; G.uNightTop.value.fromArray(e.top); G.uNightHor.value.fromArray(e.hor);
    const S = G.uSH.value; S.forEach(v => v.set(0, 0, 0)); const add = (k, y, g) => { if (g <= 0) return; const c = M[k].sh, cs = Math.cos(y), sn = Math.sin(y), c2 = Math.cos(2 * y), s2 = Math.sin(2 * y); for (let i = 0; i < 3; i++) { const q = 'xyz'[i], C = j => c[j][i] * g; S[0][q] += C(0); S[1][q] += C(1); S[3][q] += C(3) * cs + C(2) * sn; S[2][q] += C(2) * cs - C(3) * sn; S[4][q] += C(4) * cs + C(5) * sn; S[5][q] += C(5) * cs - C(4) * sn; S[6][q] += C(6); S[7][q] += C(7) * c2 - C(8) * s2; S[8][q] += C(7) * s2 + C(8) * c2; } }; add(e.a, ya, e.ga * (1 - e.mix)); add(e.b, yb, e.gb * e.mix);
    for (let i = 0; i < 3; i++) { const q = 'xyz'[i], n = (e.top[i] * .45 + e.hor[i] * .55) + (e.amb ? e.amb[i] : 0); S[0][q] += n * .5 / .282095; S[1][q] += n * .5 / .488603 * .8; }
    { const q = THREE.MathUtils.smoothstep(e.se, -.9, 1.1); G.uSunCol.value.fromArray(e.sun).multiplyScalar(q); this.up = q; } G.uBounce.value.fromArray(e.bounce); G.uSoft.value = e.soft; G.uFogP.value.set(e.fog[0], e.fog[1], 0, 1); G.uFogSun.value.fromArray(e.fs); post.uMist.value.set(...e.mist); G.uWind.value.z = e.wind;
    post.uExpo.value = e.expo; post.uGrade.value.set(...e.grade); post.uTint.value.set(...e.tint, 0); post.uLift.value.set(...e.lift);
    R.sceneU.uSunDisc.value.x = e.disc; R.sceneU.uMoon.value.set(0, 1, 0, this.moon.on); if (this.moon.on) { const m = dirOf(this.moon.b, this.moon.e); R.sceneU.uMoon.value.set(m.x, m.y, m.z, this.moon.on); }
    this.sunOn = e.sun[0] + e.sun[1] > 1e-5 && sd.y > -.02; return e;
  }
}
