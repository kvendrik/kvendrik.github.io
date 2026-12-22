// The west bank of the river: height, ground cover maps, and the layered ground itself.
import * as THREE from 'three';
import { G, lit, quality } from '../engine/renderer.js';
import { part } from '../engine/blocks.js';
export const WATER = -1.1,
  SEAT = new THREE.Vector3(-0.7, 0, -2.05);
const fr = (x) => x - Math.floor(x),
  hsh = (x, y) => {
    let a = fr(x * 0.1031),
      b = fr(y * 0.1031),
      c = a;
    const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
    a += d;
    b += d;
    c += d;
    return fr((a + b) * c);
  };
export function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * f * (f * (f * 6 - 15) + 10),
    v = g * g * g * (g * (g * 6 - 15) + 10),
    a = hsh(i, j),
    b = hsh(i + 1, j),
    c = hsh(i, j + 1),
    d = hsh(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x, y, o = 4) => {
  let a = 0,
    k = 0.5,
    n = 0;
  for (let i = 0; i < o; i++) {
    a += k * noise(x, y);
    n += k;
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.7;
    k *= 0.5;
  }
  return a / n;
};
export const ss = (a, b, x) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
export const pathX = (z) => {
  const t = Math.min(1, Math.max(0, (-z - 3.2) / 36));
  return -0.75 + 3.6 * t + 1.15 * Math.sin(t * 5.2) * Math.sin(t * Math.PI) ** 0.6;
};
export const pathD = (x, z) => {
  const e = 0.2,
    s = (pathX(z + e) - pathX(z - e)) / (2 * e);
  let d = Math.abs(x - pathX(z)) / Math.hypot(1, s);
  if (z > -3.2) d = Math.hypot(d, z + 3.2);
  if (z < -41) d = Math.hypot(d, z + 41);
  return d;
};
export const fordX = (z) => 2.85 + (z + 41) * 0.3; // where the path crosses under the water, toward the village
export function height(x, z) {
  const m = z + (fbm(x * 0.045 + 3, 7.7, 3) - 0.5) * 9 + (fbm(x * 0.3, z * 0.3 + 5, 2) - 0.5) * 1.6,
    m2 = z + (fbm(x * 0.03 + 40, 1.7, 3) - 0.5) * 14,
    r = Math.hypot(x, z);
  const bank = ss(-29, -47, m),
    far = ss(-75, -87, m2),
    bar = ss(0.56, 0.74, fbm(x * 0.035 + 9, z * 0.075 + 3, 3)) * bank * (1 - far);
  let h =
    (fbm(x * 0.16, z * 0.16, 4) - 0.5) * 0.42 * (1 - bank * 0.7) +
    (fbm(x * 1.1 + 5, z * 1.1, 2) - 0.5) * 0.05 +
    0.34 * Math.exp((-r * r) / 46) -
    bank * 1.72 * (1 - far) +
    far * 0.5 +
    bar * 0.62;
  const d = pathD(x, z);
  h -= 0.055 * Math.exp((-d * d) / 0.12) * (1 - bank * 0.6);
  const s = Math.hypot(x - SEAT.x, z - SEAT.z);
  h += (0.3 - h) * (1 - ss(0.7, 2.0, s)) * 0.92;
  if (z < -40 && z > -90) {
    const q = (x - fordX(z)) / (2.3 + 0.5 * noise(z * 0.3, 4));
    h +=
      (WATER - 0.12 - 0.07 * noise(x * 0.8, z * 0.5) - h) *
      Math.exp(-q * q) *
      ss(-40.5, -43, z) *
      (1 - ss(-79, -86, z));
  }
  return h;
}
export const normal = (x, z, e = 0.12) =>
  new THREE.Vector3(
    height(x - e, z) - height(x + e, z),
    2 * e,
    height(x, z - e) - height(x, z + e),
  ).normalize();
export function cover(x, z) {
  // grass, bare path, sand
  const r = Math.hypot(x, z),
    d = pathD(x, z),
    n = fbm(x * 0.22 + 11, z * 0.22, 4),
    h = height(x, z),
    sand = ss(-0.42, -0.8, h + (n - 0.5) * 0.5) * (z < -20 ? 1 : 0),
    w = 0.34 + 0.22 * noise(x * 0.7, z * 0.7);
  const path = 1 - ss(w * 0.55, w * 1.5, d + (fbm(x * 2.3, z * 2.3, 2) - 0.5) * 0.35);
  let g =
    ss(2.8, 9.5, r + (n - 0.5) * 9) *
    (0.3 + 0.7 * ss(0.3, 0.56, n)) *
    (1 - path) *
    (1 - ss(0.15, 0.75, sand));
  const f = Math.hypot(x + 0.7, z + 3.3);
  g *= ss(1.1, 2.4, f);
  return [g, path, sand];
}
const MS = 160,
  MN = 640;
export const MAP = { size: MS, cz: -20 };
export function buildGroundMap() {
  MAP.n = MN;
  MAP.h = new Float32Array(MN * MN);
  MAP.g = new Float32Array(MN * MN);
  const a = new Uint16Array(MN * MN * 4),
    H = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < MN; j++)
    for (let i = 0; i < MN; i++) {
      const x = ((i + 0.5) / MN - 0.5) * MS,
        z = ((j + 0.5) / MN - 0.5) * MS + MAP.cz,
        c = cover(x, z),
        k = (j * MN + i) * 4;
      a[k] = H((MAP.h[k / 4] = height(x, z)));
      a[k + 1] = H((MAP.g[k / 4] = c[0]));
      a[k + 2] = H(c[1]);
      a[k + 3] = H(c[2]);
    }
  const t = new THREE.DataTexture(a, MN, MN, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  G.uGroundMap.value = t;
  return t;
}
export const ground = (x, z, k = 'h') => {
  const c = (v) => Math.min(MN - 1, Math.max(0, Math.floor((v / MS + 0.5) * MN)));
  return MAP[k][c(z - MAP.cz) * MN + c(x)];
}; // quick lookup in the baked map
export const GROUNDMAP = /* glsl */ `
  uniform sampler2D uGroundMap;
  vec4 gmap(vec2 p) {
    return textureLod(uGroundMap, (p - vec2(0., ${MAP.cz.toFixed(1)})) / ${MS.toFixed(1)} + .5, 0.);
  }
  vec3 gnorm(vec2 p) {
    float e = .25;
    return normalize(vec3(gmap(p - vec2(e, 0)).r - gmap(p + vec2(e, 0)).r, 2. * e,
      gmap(p - vec2(0, e)).r - gmap(p + vec2(0, e)).r));
  }
`;
export function buildTerrain(tD, tN) {
  const n = quality.name == 'low' ? 180 : 340,
    P = new Float32Array((n + 1) ** 2 * 3),
    N = new Float32Array(P.length),
    M = 5;
  let k = 0;
  const wx = (u) => 30 * u + 1300 * u ** 7,
    wz = (v) => -19 + 42 * v + 1300 * v ** 7;
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++, k += 3) {
      const x = wx((i / n) * 2 - 1),
        z = wz((j / n) * 2 - 1),
        h = height(x, z),
        q = normal(x, z, Math.max(0.12, Math.hypot(x, z + 19) * 0.02));
      P[k] = x;
      P[k + 1] = h;
      P[k + 2] = z;
      N[k] = q.x;
      N[k + 1] = q.y;
      N[k + 2] = q.z;
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  const m = lit({
    uniforms: { tD: { value: tD }, tN: { value: tN } },
    vs: /* glsl */ `
      out vec3 vP, vN;
      void main() {
        vP = position;
        vN = normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
      }
    `,
    fs:
      GROUNDMAP +
      /* glsl */ `
        in vec3 vP, vN;
        uniform sampler2DArray tD, tN;
        uniform float uClipY, uPathK;
        void lay(int l, vec2 u, float s, out vec3 c, out vec3 n) {
          float a = float(l);
          vec2 p = u / s;
          vec2 q = rot2(.91 + a) * u / (s * 2.63) + .37;
          float k = smoothstep(.36, .64, texture(uNoise, u * .071 + a * .13).r);
          c = mix(pow(texture(tD, vec3(p, a)).rgb, vec3(2.2)),
            pow(texture(tD, vec3(q, a)).rgb, vec3(2.2)), k * .75);
          vec3 x = texture(tN, vec3(p, a)).xyz, y = texture(tN, vec3(q, a)).xyz;
          y.xy = (y.xy - .5) * rot2(-(.91 + a)) + .5;
          n = mix(x, y, k * .75);
        }
        // one print: heel, outer edge, ball, toes. p in metres, y toward the toes, x away from the big toe
        float el(vec2 p, vec2 c, vec2 r) {
          return length((p - c) / r) - 1.;
        }
        vec2 foot(vec2 p) {
          float a = el(p, vec2(0., -.086), vec2(.029, .035)),
            b = el(p, vec2(.002, .048), vec2(.043, .040)),
            c = el(p, vec2(.013, -.02), vec2(.019, .055)),
            s = -log(exp(-6. * a) + exp(-6. * b) + exp(-6. * c)) / 6.,
            d = el(p, vec2(-.030, .108), vec2(.014, .018));
          d = min(d, el(p, vec2(-.008, .113), vec2(.009, .012)));
          d = min(d, el(p, vec2(.010, .108), vec2(.008, .011)));
          d = min(d, el(p, vec2(.026, .099), vec2(.008, .010)));
          d = min(d, el(p, vec2(.039, .087), vec2(.007, .009)));
          return vec2(s, d);
        }
        float pX(float z) {
          float t = clamp((-z - 3.2) / 36., 0., 1.);
          return -.75 + 3.6 * t + 1.15 * sin(t * 5.2) * pow(sin(t * PI) + 1e-5, .6);
        }
        // how deep the ground is pressed (below 0) or pushed up around the edge, as far as he has walked
        float prints(vec2 u) {
          float s = .60, k = floor(-u.y / s);
          vec2 h = vec2(9.);
          for (float i = -1.; i < 2.; i++) {
            float n = k + i, z = -(n + .5) * s;
            if (z > min(uPathK, -4.4) || z < -40.6) continue;
            float sl = (pX(z + .2) - pX(z - .2)) / .4, sd = mod(n, 2.) < .5 ? 1. : -1.,
              r = fract(sin(n * 37.7) * 917.);
            vec2 d = u - vec2(pX(z) + sd * (.085 + .02 * r), z + (r - .5) * .07);
            float a = atan(sl) + sd * .10 + (r - .5) * .14, c = cos(a), q = sin(a);
            d = vec2(c * d.x - q * d.y, q * d.x + c * d.y);
            d.x *= sd;
            h = min(h, foot(d));
          }
          return min(smoothstep(-.30, .12, h.x) - 1., .5 * smoothstep(-.55, .10, h.y) - .5)
            + .12 * exp(-(h.x - .36) * (h.x - .36) * 16.);
        }
        void main() {
          if (vP.y < uClipY) discard;
          vec2 u = vP.xz;
          float ds = distance(vP, uCam);
          vec4 g = gmap(u);
          bool far = max(abs(u.x), abs(u.y + 20.)) > 79.;
          if (far) g = vec4(vP.y, .75, 0., smoothstep(-.35, -.7, vP.y));
          float r = length(u), mac = texture(uNoise, u * .013).g, mic = texture(uNoise, u * .11).r;
          vec3 c0, c1, c2, c3, n0, n1, n2, n3;
          lay(0, u, 2., c0, n0);
          lay(1, u, 2.1, c1, n1);
          lay(2, u, 2., c2, n2);
          lay(3, u, 1.7, c3, n3);
          float lit0 = exp(-r * r / 150.) * smoothstep(.24, .6, mic + .18 * mac) * (1. - g.b * .85)
            * (1. - g.a);
          vec4 w = vec4(lit0 * 1.5, (.42 + .55 * g.b) * (1. - g.a), sat(g.g * 1.3 + .15)
            * (1. - g.b * .9) * (1. - g.a), g.a);
          w = w * (vec4(n0.z, n1.z, n2.z, n3.z) * .9 + .1);
          float mx = max(max(w.x, w.y), max(w.z, w.w));
          w = max(w - mx + .16, 0.);
          w /= w.x + w.y + w.z + w.w;
          vec3 al = c0 * w.x + c1 * w.y + c2 * w.z + c3 * w.w;
          n3.xy = (n3.xy - .5) * .42 + .5;
          vec3 nt = n0 * w.x + n1 * w.y + n2 * w.z + n3 * w.w;
          vec2 nx = (nt.xy * 2. - 1.);
          float hh = nt.z;
          al *= mix(.78, 1.2, mac) * mix(.85, 1.12, mic);
          al = mix(al, al * vec3(1.22, 1.12, .95) + .02, g.b * .55);
          float gd = smoothstep(7., 34., ds) * g.g;
          vec3 gc = mix(vec3(.20, .165, .070), vec3(.105, .120, .036), smoothstep(.35, .7, mac))
            * mix(.75, 1.25, mic);
          al = mix(al, gc * .8, gd * .86);
          vec3 ng = normalize(vN), N = normalize(vec3(ng.x + nx.x * .95, ng.y, ng.z - nx.y * .95));
          float wet = smoothstep(${(WATER + 0.2).toFixed(2)}, ${(WATER + 0.02).toFixed(2)}, vP.y
            + (mic - .5) * .12) * step(u.y, -20.);
          al *= mix(1., .58, wet);
          float ro = mix(.93, .26, wet * .85);
          float low = 0.;
          if (u.y < uPathK + .2 && u.y > -41. && ds < 16. && g.b + g.a > .2) {
            float e = .006, f0 = prints(u);
            if (f0 != 0.) {
              vec2 gf = vec2(prints(u + vec2(e, 0.)), prints(u + vec2(0., e))) - f0;
              float fk = 1. - smoothstep(9., 16., ds);
              low = sat(-f0 * 1.2) * fk;
              vec3 dust = pow(textureLod(tD, vec3(u / 2.1, 1.), 5.).rgb, vec3(2.2));
              al = mix(al, dust * .62, .82 * low) * (1. + .30 * max(f0, 0.) * fk);
              N = normalize(mix(N, ng, .8 * low) - vec3(gf.x, 0., gf.y) * 1.5 * fk);
            }
          }
          float vis = groundVis(vP);
          vec3 tr = gd * gc * vec3(1.05, 1., .6) * 1.15;
          Surf s = Surf(vP, N, ng, al, tr, ro, mix(.03, .035, wet), vis,
            mix(mix(.62, 1., hh), .66, low) * mix(1., .72, g.g * (1. - gd)), .0);
          vec4 c = shade(s, gl_FragCoord.xy);
          c.rgb = fwdFog(c.rgb, vP);
          emit(c, N, 0.);
        }
      `,
  });
  // in squares, so that only what is in view is drawn; the river mirrors the far bank alone
  const all = new THREE.Group(),
    w = n / M / 4;
  for (let q = 0; q < M * 4; q++)
    for (let p = 0; p < M; p++) {
      const I = [],
        B = new THREE.Box3(),
        v = new THREE.Vector3();
      for (let j = q * w; j < (q + 1) * w; j++)
        for (let i = (p * n) / M; i < ((p + 1) * n) / M; i++) {
          const a = j * (n + 1) + i,
            b = a + 1,
            c = a + n + 1,
            d = c + 1;
          I.push(a, c, b, b, c, d);
          for (const e of [a, d]) B.expandByPoint(v.fromArray(P, e * 3));
        }
      const o = new THREE.Mesh(
        part(g, { index: new Uint32Array(I), sphere: B.getBoundingSphere(new THREE.Sphere()) }),
        m,
      );
      if (B.min.z < -52) o.layers.enable(1);
      all.add(o);
    }
  return all;
}
