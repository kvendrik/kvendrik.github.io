// Beyond the clearing: groves, palms, the village over the water, the hills to the north-east, and the river itself.
import * as THREE from 'three';
import { G, lit, depthOnly, quality, CAST } from '../engine/renderer.js';
import { GROUNDMAP, height, fbm, noise, ss, WATER } from './terrain.js';
import CARDS from './cards.json';
const id = (k) => CARDS.findIndex((c) => c.k == k);

export function buildFar(scene, casters, tA, tN) {
  let s = 5;
  const R = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296,
    L = []; // x, z, kind, height
  const put = (x, z, k, h, y) => L.push([x, z, id(k), h, y]);
  const broad = ['jacaranda', 'isl1', 'isl2', 'small', 'jacaranda'],
    pick = (a) => a[Math.floor(R() * a.length)],
    H = {
      jacaranda: [9, 14],
      isl1: [7, 11],
      isl2: [6, 9],
      small: [6, 9.5],
      bush: [1.4, 3.2],
      palmyra1: [13, 18],
      palmyra2: [10, 13],
      date1: [6, 8],
      date2: [8, 10.5],
    };
  const add = (x, z, k) => {
    const [a, b] = H[k];
    put(x, z, k, a + (b - a) * R());
  };
  const bear = (b, d) => [-Math.cos((b * Math.PI) / 180) * d, -Math.sin((b * Math.PI) / 180) * d]; // compass bearing, distance
  // near groves on our own bank, thinning toward the sunset
  for (let i = 0; i < 210; i++) {
    const b = 178 + R() * 184,
      open = Math.abs(b - 286) < 15;
    let d = 44 + 120 * R() ** 1.4;
    if (open) d = 210 + R() * 130;
    const [x, z] = bear(b, d);
    if (z < -24) continue;
    const c = fbm(x * 0.018 + 5, z * 0.018, 3);
    if (c < 0.42 && R() > 0.2) continue;
    add(x, z, R() < 0.12 ? pick(['palmyra1', 'date2', 'palmyra2']) : pick(broad));
    if (R() < 0.8) add(x + (R() - 0.5) * 9, z + (R() - 0.5) * 9, 'bush');
  }
  for (const [b, d, k] of [
    [334, 41, 'isl1'],
    [343, 52, 'jacaranda'],
    [326, 58, 'small'],
    [207, 43, 'jacaranda'],
    [197, 36, 'date2'],
    [195, 38.5, 'date1'],
    [216, 52, 'isl2'],
    [236, 60, 'palmyra1'],
    [240, 63, 'palmyra2'],
    [312, 74, 'palmyra1'],
    [16, 42, 'isl2'],
    [22, 47, 'bush'],
    [164, 40, 'small'],
    [159, 46, 'date1'],
    [170, 52, 'jacaranda'],
  ]) {
    const [x, z] = bear(b, d);
    add(x, z, k);
  }
  // horizon line west
  for (let i = 0; i < 170; i++) {
    const b = 176 + R() * 186,
      d = 330 + R() * 160,
      [x, z] = bear(b, d);
    if (z < -20) continue;
    add(x, z, R() < 0.16 ? 'palmyra1' : pick(broad));
  }
  // the far bank: mango groves and palmyras, with a gap for the village
  for (let i = 0; i < 330; i++) {
    const x = (R() - 0.5) * 430,
      z = -101 - 62 * R() ** 1.2;
    const v = Math.hypot((x + 20) / 26, (z + 122) / 15);
    if (v < 1) continue;
    const c = fbm(x * 0.02 + 2, 4.4, 3);
    if (R() > 0.35 + 1.4 * (c - 0.3) + (z < -120 ? 0.4 : 0)) continue;
    add(x, z, R() < 0.15 ? pick(['palmyra1', 'palmyra2', 'date2', 'date1']) : pick(broad));
    if (R() < 0.5) add(x + (R() - 0.5) * 8, z + 4 + R() * 5, 'bush');
  }
  for (const [x, z, k] of [
    [-34, -112, 'palmyra1'],
    [-37, -114, 'palmyra2'],
    [-30.5, -116, 'palmyra1'],
    [2, -118, 'date2'],
    [5, -115, 'date1'],
    [-8, -140, 'jacaranda'],
    [-24, -142, 'jacaranda'],
    [24, -106, 'isl1'],
    [47, -103, 'palmyra1'],
    [51, -105, 'palmyra1'],
    [-62, -104, 'small'],
  ])
    add(x, z, k);
  for (let i = 0; i < 260; i++) {
    const x = (R() - 0.5) * 900,
      z = -200 - 160 * R();
    add(x, z, R() < 0.14 ? 'palmyra1' : pick(broad));
  }
  const n = L.length,
    a = new Float32Array(n * 4),
    b = new Float32Array(n * 4);
  L.sort((p, q) => Math.hypot(p[0], p[1]) - Math.hypot(q[0], q[1]));
  L.forEach(([x, z, k, h], i) => {
    const c = CARDS[k],
      S =
        c.k == 'bush'
          ? h / 0.48
          : c.k == 'jacaranda'
            ? h / 0.79
            : c.k == 'isl2'
              ? h / 0.8
              : h / 0.98;
    a.set([x, height(x, z) - 0.12, z, S], i * 4);
    b.set([c.u[0], c.u[1], R(), R()], i * 4);
  });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4));
  g.setAttribute('aU', new THREE.InstancedBufferAttribute(b, 4));
  g.instanceCount = n;
  const U = { tA: { value: tA }, tN: { value: tN } },
    V = /* glsl */ `
      in vec4 aP, aU;
      out vec2 vU;
      out vec3 vP, vR, vF;
      out float vK, vH;
      void card() {
        vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0]));
        vR = r;
        vF = vec3(-r.z, 0., r.x);
        vF = vec3(viewMatrix[0][2], 0., viewMatrix[2][2]);
        vF = normalize(vF + 1e-5);
        float fl = aU.w > .5 ? -1. : 1.;
        vec2 q = position.xy;
        vH = q.y;
        float sw = gust(aP.xz) * uWind.z * q.y * q.y * .012 * aP.w * sin(uTime * .8 + aU.z * 30.);
        vP = aP.xyz + r * (q.x * aP.w + sw) + vec3(0, q.y * aP.w, 0);
        float u = q.x * fl + .5;
        vU = aU.xy + vec2(u * .25, (1. - q.y) / 3.);
        vK = aU.z;
        vR *= fl;
        gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
      }
    `;
  const m = new THREE.Mesh(
    g,
    lit({
      uniforms: U,
      defines: { NOSUNSHADOW: 1 },
      side: THREE.DoubleSide,
      vs: V + `void main(){card();}`,
      fs: /* glsl */ `
        in vec2 vU;
        in vec3 vP, vR, vF;
        in float vK, vH;
        uniform sampler2D tA, tN;
        uniform float uClipY;
        void main() {
          if (vP.y < uClipY) discard;
          vec4 c = texture(tA, vU);
          if (c.a < .18 + .55 * ign(gl_FragCoord.xy, uFrame)) discard;
          vec3 q = texture(tN, vU).xyz;
          vec3 t;
          t.xy = q.xy * 2. - 1.;
          t.z = sqrt(max(1. - dot(t.xy, t.xy), .02));
          vec3 n = normalize(vR * t.x + vec3(0, 1, 0) * t.y + vF * t.z);
          vec3 al = pow(c.rgb, vec3(2.2)) * mix(vec3(.80, .86, .80), vec3(1.12, 1.0, .80), vK)
            * .92;
          float lf = q.z;
          float v = mix(.55, 1., smoothstep(0., .55, vH));
          Surf s = Surf(vP, n, n, al, al * vec3(1.35, 1.2, .5) * lf * .62, .8, .03, v,
            mix(.6, 1., smoothstep(0., .3, vH)), .2);
          vec4 k = shade(s, gl_FragCoord.xy);
          k.rgb = fwdFog(k.rgb, vP);
          emit(k, n, 0.);
        }
      `,
    }),
  );
  m.frustumCulled = false;
  m.layers.enable(1);
  scene.add(m);
  const ng = g.clone();
  ng.instanceCount = L.filter((l) => Math.hypot(l[0], l[1]) < 88).length;
  const d = new THREE.Mesh(
    ng,
    depthOnly({
      uniforms: U,
      vs: V + `void main(){card();}`,
      fs: `in vec2 vU;uniform sampler2D tA;void main(){if(textureLod(tA,vU,1.).a<.4)discard;}`,
    }),
  );
  d.frustumCulled = false;
  d.layers.set(CAST.last);
  casters.add(d);
  scene.add(hills());
  scene.add(village(casters));
  return { trees: L };
}

function hills() {
  // a low rocky ridge to the north-east, others far off
  const P = [],
    I = [],
    add = (cx, cz, w, h, ph, seg = 150) => {
      const b = P.length / 3,
        dir = Math.atan2(cz, cx),
        tx = -Math.sin(dir),
        tz = Math.cos(dir);
      for (let j = 0; j < 8; j++)
        for (let i = 0; i <= seg; i++) {
          const u = (i / seg) * 2 - 1,
            e = Math.max(0, 1 - u * u) ** 0.8,
            r =
              (fbm(u * 3.1 + ph, ph, 5) * 0.75 + 0.25 * fbm(u * 14 + ph, ph + 3, 3)) * e * h * 1.35,
            t = j / 7;
          P.push(
            cx +
              tx * u * w +
              Math.cos(dir) * (t - 0.5) * 260 * 0 +
              (fbm(u * 9 + ph, t * 3, 3) - 0.5) * 40,
            r * Math.sin(t * Math.PI * 0.5) - 4,
            cz + tz * u * w - Math.sin(-dir) * t * 120,
          );
        }
      for (let j = 0; j < 7; j++)
        for (let i = 0; i < seg; i++) {
          const a = b + j * (seg + 1) + i;
          I.push(a, a + 1, a + seg + 1, a + 1, a + seg + 2, a + seg + 1);
        }
    };
  add(-640, -1500, 520, 128, 3.1);
  add(260, -2500, 900, 118, 9.4);
  add(-1900, -1500, 700, 150, 17.2);
  add(1700, 900, 700, 70, 27.7);
  add(-1500, 1900, 800, 62, 33.3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  const m = new THREE.Mesh(
    g,
    lit({
      side: THREE.DoubleSide,
      vs: `
        out vec3 vP, vN;
        void main() {
          vP = position;
          vN = normal;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
        }
      `,
      fs: /* glsl */ `
        in vec3 vP, vN;
        void main() {
          vec3 n = normalize(vN);
          if (dot(n, uCam - vP) < 0.) n = -n;
          float a = texture(uNoise, vP.xz * .0021 + vP.y * .004).r,
            b = texture(uNoise, vP.xz * .011 + vP.y * .02).g;
          n = normalize(n + vec3(b - .5, a - .5, .5 - a) * .8);
          vec3 al = mix(vec3(.13, .12, .06), vec3(.27, .21, .15),
            smoothstep(.4, .7, a * .6 + b * .4));
          Surf s = Surf(vP, n, n, al, vec3(0), .95, .02, 1., 1., .1);
          vec4 k = shade(s, gl_FragCoord.xy);
          k.rgb = fwdFog(k.rgb, vP);
          emit(k, n, 0.);
        }
      `,
    }),
  );
  m.frustumCulled = false;
  m.layers.enable(1);
  return m;
}

function village(casters) {
  // round-cornered mud huts under heavy thatch, a cattle rail
  const P = [],
    C = [],
    I = [];
  const quadGrid = (nu, nv, f, col) => {
    const b = P.length / 3;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const p = f(i / nu, j / nv);
        P.push(...p);
        const c = col(i / nu, j / nv, p);
        C.push(...c);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = b + j * (nu + 1) + i;
        I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
      }
  };
  const hut = (x, z, w, d, h, rh, rot) => {
    const y = height(x, z) - 0.1,
      c = Math.cos(rot),
      s = Math.sin(rot),
      se = (a, rx, rz, p) => {
        const ca = Math.cos(a),
          sa = Math.sin(a),
          q = 2 / p;
        return [Math.sign(ca) * Math.abs(ca) ** q * rx, Math.sign(sa) * Math.abs(sa) ** q * rz];
      },
      W = (lx, ly, lz) => [x + lx * c - lz * s, y + ly, z + lx * s + lz * c];
    quadGrid(
      40,
      6,
      (u, v) => {
        const [a, b] = se(u * 6.2832, w / 2, d / 2, 4);
        const n = 1 + 0.03 * noise(u * 20, v * 5 + x);
        return W(a * n, v * h, b * n);
      },
      (u, v) => {
        const door = Math.abs(((u * 4 + 0.5) % 1) - 0.5) < 0.05 && u > 0.7 && u < 0.8 && v < 0.8;
        const k = 0.8 + 0.35 * noise(u * 24 + x, v * 6) - 0.25 * Math.exp(-v * 5);
        return door ? [0.02, 0.016, 0.012] : [0.36 * k, 0.26 * k, 0.17 * k];
      },
    );
    quadGrid(
      48,
      9,
      (u, v) => {
        const t = 1 - v,
          e = 0.55 + 0.2 * noise(u * 60, 3 + x),
          [a, b] = se(
            u * 6.2832,
            (w / 2 + 0.75) * t + (w > d ? (w - d) * 0.42 : 0.0) * v,
            (d / 2 + 0.75) * t + 0.04,
            3,
          );
        return W(
          a,
          h -
            0.32 +
            rh * v ** 0.9 * 1.05 +
            (noise(u * 70, v * 9 + x) - 0.5) * 0.12 -
            (v == 0 ? e * 0.16 : 0),
          b,
        );
      },
      (u, v) => {
        const k = (0.62 + 0.7 * noise(u * 90, v * 4 + z)) * (0.75 + 0.25 * v);
        return [0.3 * k, 0.235 * k, 0.15 * k];
      },
    );
  };
  for (const h of [
    [-21, -121, 7.5, 5, 1.9, 2.5, 0.3],
    [-11.5, -126, 5.2, 4.6, 1.8, 2.3, -0.4],
    [-30, -128, 6, 5, 1.9, 2.4, 0.9],
    [-18, -133, 8, 5, 1.9, 2.6, -0.1],
    [-3, -123, 4.6, 4.2, 1.7, 2.1, 0.2],
    [-39, -124, 5, 4.4, 1.8, 2.2, -0.6],
  ])
    hut(...h);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  const m = new THREE.Mesh(
    g,
    lit({
      side: THREE.DoubleSide,
      vs: `
        in vec3 aC;
        out vec3 vP, vN, vC;
        void main() {
          vP = position;
          vN = normal;
          vC = aC;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
        }
      `,
      fs: `
        in vec3 vP, vN, vC;
        void main() {
          vec3 n = normalize(vN);
          if (dot(n, uCam - vP) < 0.) n = -n;
          Surf s = Surf(vP, n, n, vC, vec3(0), .95, .02, .8, .9, .0);
          vec4 k = shade(s, gl_FragCoord.xy);
          k.rgb = fwdFog(k.rgb, vP);
          emit(k, n, 0.);
        }
      `,
    }),
  );
  m.layers.enable(1);
  m.frustumCulled = false;
  return m;
}

export function buildRiver(scene, refl) {
  const g = new THREE.PlaneGeometry(900, 66, 60, 12);
  g.rotateX(-Math.PI / 2);
  g.translate(0, WATER, -61.5);
  const U = {
    tR: { value: null },
    uRip: { value: 1 },
    uGlit: { value: 1 },
    uRing: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, -1, 0)) },
  };
  const m = new THREE.Mesh(
    g,
    lit({
      uniforms: U,
      vs: `
        out vec3 vP;
        out vec4 vC;
        void main() {
          vP = position;
          vC = projectionMatrix * viewMatrix * vec4(position, 1.);
          gl_Position = vC;
        }
      `,
      fs:
        GROUNDMAP +
        /* glsl */ `
          in vec3 vP;
          in vec4 vC;
          uniform sampler2D tR;
          uniform float uRip, uGlit;
          uniform vec4 uRing[4];
          vec2 rip(vec2 p, float t) {
            vec2 e = vec2(.004, 0.);
            vec2 g = vec2(0);
#define L(S,V,A) {vec2 q=p*S+V*t;float h=texture(uNoise,q).r;g+=A*vec2(texture(uNoise,q+e.xy).r-h,texture(uNoise,q+e.yx).r-h);}
            L(vec2(.055, .13), vec2(.012, .004), 1.3) L(vec2(.13, .31), vec2(.027, -.011),
              .9) L(vec2(.42, .83), vec2(.06, .03), .55) L(vec2(1.3, 2.1), vec2(.13, -.08),
              .28) return g / e.x;
          }
          void main() {
            float ds = distance(vP, uCam);
            vec3 V = normalize(uCam - vP);
            float dep = max(${WATER.toFixed(2)} - gmap(vP.xz).r, 0.);
            if (abs(vP.x) > 79.) dep = .6;
            float cur = texture(uNoise, vP.xz * vec2(.008, .02)).g;
            vec2 r = rip(vP.xz, uTime) * .030 * uRip * (.35 + 1.1 * cur)
              * mix(.35, 1., smoothstep(.0, .25, dep));
            for (int i = 0; i < 4; i++) {
              vec4 k = uRing[i];
              if (k.z < 0.) continue;
              vec2 d = vP.xz - k.xy;
              float l = length(d);
              float f = l - k.z * .55;
              r += d / max(l, .01) * sin(f * 26.) * exp(-f * f * 7.) * .16 * k.w * exp(-k.z * .5);
            }
            vec3 N = normalize(vec3(-r.x, 1., -r.y));
            float nv = sat(dot(N, V));
            float F = .02 + .98 * pow(1. - nv, 5.);
            vec2 su = vC.xy / vC.w * .5 + .5;
            vec2 of = vec2(r.x * 1.0, abs(r.y) * 1.7 + r.y * .4) * min(1., 9. / ds)
              * vec2(.55, 1.4);
            su += vec2(of.x, -of.y);
            vec3 rf = textureLod(tR, clamp(vec2(su.x, 1. - su.y), .002, .998), 0.).rgb;
            vec3 bed = pow(vec3(.66, .58, .46), vec3(2.2)) * exp(-dep * vec3(2.6, 2.0, 2.4) * 1.5),
              deep = vec3(.020, .026, .018);
            vec3 body = (bed * .8 + deep)
              * (shE(vec3(0, 1, 0)) + uSunCol * max(uSunDir.y, 0.) * .8);
            vec3 c = mix(body, rf, F);
            float sh = sunShadow(vP, vec3(0, 1, 0), gl_FragCoord.xy);
            vec3 H = normalize(V + uSunDir);
            float nh = sat(dot(N, H));
            vec2 r2 = rip(vP.xz * 3.1 + 7., uTime * 1.7) * .05 * uRip;
            vec3 N2 = normalize(vec3(-r.x - r2.x, 1., -r.y - r2.y));
            float a = mix(.012, .05, sat(uRip));
            a = a + ds * .0004;
            float nh2 = sat(dot(N2, H));
            float d = a * a / (PI * pow(nh2 * nh2 * (a * a - 1.) + 1., 2.) + 1e-9);
            c += uSunCol * sh * min(d, 900.) * F * .25 * uGlit * step(0., uSunDir.y);
            vec4 fr = uFire;
            if (fr.w > .001) {
              vec3 l = normalize(fr.xyz - vP);
              float q = pow(sat(dot(N2, normalize(V + l))), 260.);
              c += uFireCol * fr.w / (1. + dot(fr.xyz - vP, fr.xyz - vP)) * q * 30. * F;
            }
            float edge = smoothstep(.05, .0, dep);
            c = mix(c, body * .8, edge * .6);
            emit(vec4(c, .0), vec3(0, 1, 0), .18);
          }
        `,
    }),
  );
  m.frustumCulled = false;
  scene.add(m);
  return { mesh: m, U };
}
