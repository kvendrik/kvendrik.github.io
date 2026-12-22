// What lies on the ground: tufts of grass, last year's pippala leaves, twigs.
import * as THREE from 'three';
import { G, lit, depthOnly, quality, CAST } from '../engine/renderer.js';
import { GROUNDMAP, height, normal, noise, fbm, pathD, cover, ground, SEAT } from './terrain.js';
import { LEAFUV } from './tree.js';

function strip(seg) {
  const P = [],
    I = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    if (i < seg) P.push(-1, t, 0, 1, t, 0);
    else P.push(0, 1, 0);
  }
  for (let i = 0; i < seg; i++) {
    const a = i * 2;
    if (i < seg - 1) I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    else I.push(a, a + 1, a + 2);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  return g;
}
export function buildGrass(scene) {
  const uK = { value: 1 },
    rings = []; // global growth, 0..1
  const ring = (seg, W, cell, per, r0, r1, wid, tall) => {
    const g = strip(seg),
      blades = Math.round(per * quality.grass),
      at = new THREE.InstancedBufferAttribute(new Float32Array(W * W * 2), 2, false, blades),
      seen = new Map();
    at.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aCell', at);
    g.instanceCount = 0;
    const m = lit({
      side: THREE.DoubleSide,
      defines: { W: W, B: blades },
      uniforms: {
        uCell: { value: cell },
        uRing: { value: new THREE.Vector4(r0, r1, wid / Math.sqrt(quality.grass), tall) },
        uGrow: uK,
      },
      vs:
        GROUNDMAP +
        /* glsl */ `
          in vec2 aCell;
          uniform float uCell, uGrow;
          uniform vec4 uTouch;
          uniform vec4 uRing;
          out vec3 vP, vN, vC;
          out vec2 vT;
          out float vVis;
          uniform sampler2D uGroundVis;
          void main() {
            int b = gl_InstanceID % B;
            vec2 ce = aCell;
            vec4 h = h42(ce * 1.37 + float(b) * vec2(.731, 1.913) + 7.1);
            float K = floor(h.x * 3.);
            vec4 k = h42(ce * 2.11 + K * 13.7 + 3.3);
            vec2 cl = (ce + k.xy) * uCell;
            float a = h.y * 6.2832;
            float rr = pow(h.z, .7) * (.05 + .10 * k.z);
            vec2 od = vec2(cos(a), sin(a)), p = cl + od * rr;
            if (k.w > .62) p = (ce + h.wz) * uCell; // tufts, with loose blades between
            float d = distance(p, uCam.xz);
            vec4 g = gmap(p);
            float f = smoothstep(uRing.x * .82, uRing.x * 1.04 + .001, d + h.w * .9)
              * (1. - smoothstep(uRing.y * .78, uRing.y, d + h.w * uRing.y * .12));
            float dn = g.g * uGrow;
            float on = step(h.w * .92 + .04, dn * 1.25) * f;
            vec2 vd = p - uCam.xz;
            vec4 cp = projectionMatrix * viewMatrix * vec4(p.x, g.r + .2, p.y, 1.);
            if (on < .02 || cp.w < -.6 || abs(cp.x) > cp.w * 1.15 + 1.2) {
              gl_Position = vec4(2, 2, 2, 1);
              return;
            }
            float cn = texture(uNoise, p * .045).r,
              dry = smoothstep(.30, .66, cn + .25 * (k.z - .5) + .12 * (h.x - .5));
            float L = uRing.w * (.55 + .75 * h.w) * (.55 + .9 * k.z) * mix(.55, 1., sat(dn * 1.6))
              * mix(.6, 1., f) * mix(1.18, .92, dry);
            vec2 fw = normalize(od * (.35 + rr * 7.) + (h.xw - .5) * 1.3 + .0001);
            float ln = .25 + .75 * h.z + .25 * k.y;
            float t = position.y;
            float gs = gust(p) * uWind.z;
            vec2 wd = uWind.xy
              * (gs * 1.15 + .10 * uWind.z * sin(uTime * (3. + 3. * h.x) + h.y * 20. + p.x * 2.));
            if (uTouch.w >= 0.) {
              vec2 q = p - uTouch.xy;
              float l = length(q), e = (l - uTouch.w) / (.45 + uTouch.w * .12);
              wd += q / max(l, .05) * exp(-e * e) * uTouch.z * .85;
            }
            vec2 bend = (fw * ln * .62 + wd * .9) * L;
            float t2 = t * t;
            vec3 o = vec3(bend.x * t2, 0., bend.y * t2);
            float bl = length(bend);
            float hy = L * sqrt(max(1. - min(bl * bl / (L * L), .86) * .9, .08));
            o.y = hy * (t - .18 * t2 * min(bl / L, 1.));
            vec3 T = normalize(vec3(2. * bend.x * t, hy * (1. - .36 * t * min(bl / L, 1.)),
              2. * bend.y * t));
            vec2 sd = vec2(-fw.y, fw.x);
            vec2 toC = normalize(uCam.xz - p);
            sd = normalize(mix(sd, vec2(-toC.y, toC.x) * sign(dot(sd, vec2(-toC.y, toC.x)) + .001),
              .35));
            float w = max(uRing.z * (.6 + .7 * h.y), d * .00052) * (1. - t * t * .85);
            vec3 S3 = vec3(sd.x, 0., sd.y);
            vP = vec3(p.x, g.r - .012, p.y) + o + S3 * position.x * w;
            vec3 N = normalize(cross(S3, T));
            vN = normalize(N + S3 * position.x * .55);
            vT = vec2(t, dry);
            vVis = 0.;
            {
              vec2 q = p / 64. + .5;
              vec2 e = abs(q - .5);
              vVis = mix(textureLod(uGroundVis, q, 0.).r, 1., smoothstep(.42, .5, max(e.x, e.y)));
            }
            vec3 gr = mix(vec3(.085, .125, .030), vec3(.13, .155, .045), h.x),
              st = mix(vec3(.36, .27, .125), vec3(.27, .185, .085), h.z);
            vC = mix(gr, st, sat(dry * 1.05 + .35 * smoothstep(.45, 1., t) * k.y));
            vC *= mix(.45, 1., smoothstep(0., .4, t));
            gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
          }
        `,
      fs: /* glsl */ `
        in vec3 vP, vN, vC;
        in vec2 vT;
        in float vVis;
        void main() {
          vec3 n = normalize(vN), V = normalize(uCam - vP);
          if (dot(n, V) < 0.) n = -n;
          vec3 ng = normalize(mix(n, vec3(0, 1, 0), .4));
          vec3 al = vC * (.92 + .16 * h12(floor(vP.xz * 90.)));
          float ao = mix(.30, 1., smoothstep(0., .75, vT.x));
          Surf s = Surf(vP, normalize(mix(n, vec3(0, 1, 0), .32)), ng, al,
            al * mix(vec3(1.25, 1.3, .7), vec3(1.15, .95, .62), vT.y) * 1.05, .62, .035, vVis, ao,
            .25);
          vec4 c = shade(s, gl_FragCoord.xy);
          c.rgb *= mix(.55, 1., smoothstep(0., .5, vT.x));
          c.rgb = fwdFog(c.rgb, vP);
          emit(c, n, .10);
        }
      `,
    });
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    scene.add(o);
    // which squares of ground have grass and are in view
    const info = (i, j) => {
      const k = i * 65536 + j;
      let v = seen.get(k);
      if (!v) {
        let m = 0,
          lo = 9,
          hi = -9;
        for (let a = -1; a < 5; a++)
          for (let b = -1; b < 5; b++) {
            const x = (i + a / 3) * cell,
              z = (j + b / 3) * cell,
              h = ground(x, z);
            m = Math.max(m, ground(x, z, 'g'));
            lo = Math.min(lo, h);
            hi = Math.max(hi, h);
          }
        if (seen.size > 20000) seen.clear();
        seen.set(k, (v = [m > 0.02, (lo + hi) / 2, (hi - lo) / 2]));
      }
      return v;
    };
    const S = new THREE.Sphere();
    rings.push((cam, F) => {
      const ci = Math.floor(cam.x / cell),
        cj = Math.floor(cam.z / cell),
        a = at.array,
        R = cell * 0.72 + 0.25;
      let n = 0;
      for (let j = cj - (W >> 1); j < cj + (W >> 1); j++)
        for (let i = ci - (W >> 1); i < ci + (W >> 1); i++) {
          const x = (i + 0.5) * cell,
            z = (j + 0.5) * cell,
            d = Math.hypot(x - cam.x, z - cam.z);
          if (d > r1 + R || d < r0 * 0.82 - R - 1) continue;
          const v = info(i, j);
          if (!v[0]) continue;
          S.center.set(x, v[1] + tall * 0.5, z);
          S.radius = R + v[2] + tall * 0.7;
          if (!F.intersectsSphere(S)) continue;
          a[n * 2] = i;
          a[n * 2 + 1] = j;
          n++;
        }
      g.instanceCount = n * blades;
      at.needsUpdate = true;
    });
  };
  const q = quality.name;
  ring(q == 'low' ? 3 : 5, 30, 0.55, 64, 0, 7.6, 0.0032, 0.33);
  ring(3, 46, 1.3, 58, 7.2, 28, 0.0058, 0.36);
  ring(2, 44, 4, 76, 26, 84, 0.012, 0.42);
  const F = new THREE.Frustum(),
    M = new THREE.Matrix4();
  return {
    grow: uK,
    update(cam) {
      cam.updateMatrixWorld(true);
      F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      for (const f of rings) f(cam.position, F);
    },
  };
}

export function buildLitter(scene, casters, tx, H) {
  // dead leaves
  let s = 11;
  const R = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296,
    N = Math.round(15000 * quality.litter),
    p = new Float32Array(N * 4),
    q = new Float32Array(N * 4),
    c = new Float32Array(N * 4),
    Q = new THREE.Quaternion(),
    Q2 = new THREE.Quaternion(),
    Y = new THREE.Vector3(0, 0, 1),
    U = new THREE.Vector3();
  let pressed = 0;
  for (let i = 0, t = 0; i < N && t < N * 12; t++) {
    const r = 1.2 + 15 * Math.pow(R(), 1.1),
      a = R() * 6.2832,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r - 1.2,
      cl = fbm(x * 0.7 + 4, z * 0.7, 3),
      pd = pathD(x, z),
      sd = Math.hypot(x - SEAT.x, z - SEAT.z),
      fd = Math.hypot(x + 0.7, z + 3.3);
    if (
      R() > 0.25 + 1.3 * Math.max(0, cl - 0.34) * 2.2 ||
      (pd < 0.28 && R() > 0.2) ||
      (sd < 0.62 && R() > 0.05) ||
      fd < 0.5
    )
      continue;
    const n = normal(x, z),
      tilt = R();
    U.set(n.x + (R() - 0.5) * 0.7 * tilt, n.y, n.z + (R() - 0.5) * 0.7 * tilt).normalize();
    if (R() < 0.4) U.negate();
    Q.setFromUnitVectors(Y, U);
    Q2.setFromAxisAngle(Y, R() * 6.2832);
    Q.multiply(Q2);
    const sz = 0.075 + 0.085 * R(),
      up = 0.006 + 0.02 * tilt * R(),
      form = [R(), R(), R(), R()];
    let lift = up;
    if (Math.hypot(x - SEAT.x - 0.345, z - SEAT.z + 0.62) < 0.21) {
      // here he will touch the earth: these lie flat, or they would cut through his fingers
      Q.setFromUnitVectors(Y, U.set(n.x, n.y, n.z)).multiply(Q2);
      form.splice(0, 3, 0.36 + 0.12 * form[0], 0.33 + 0.1 * form[1], 0.5);
      lift = 0.002 + 0.0013 * pressed++;
    }
    p.set([x, height(x, z) + lift, z, sz], i * 4);
    q.set([Q.x, Q.y, Q.z, Q.w], i * 4);
    c.set(form, i * 4);
    i++;
  }
  // a 7x9 lattice trimmed to the outline
  const half = [
      [0, 0.0],
      [0.13, -0.05],
      [0.375, 0.035],
      [0.478, 0.28],
      [0.378, 0.56],
      [0.168, 0.8],
      [0.049, 0.97],
      [0.019, 1.18],
      [0, 1.46],
    ],
    hw = (y) => {
      let b = 0;
      for (let i = 2; i < half.length - 1; i++)
        if (y >= half[i][1] && y <= half[i + 1][1])
          b =
            half[i][0] +
            ((half[i + 1][0] - half[i][0]) * (y - half[i][1])) / (half[i + 1][1] - half[i][1]);
      return y < 0.035 ? 0.375 * Math.sqrt(Math.max(0, 1 - ((0.035 - y) / 0.09) ** 2)) : b;
    };
  const P = [],
    I = [],
    ys = [-0.045, 0.06, 0.22, 0.4, 0.58, 0.76, 0.92, 1.12, 1.44],
    xs = [-1, -0.6, 0, 0.6, 1];
  for (const y of ys) for (const x of xs) P.push(x * hw(y), y == -0.045 && x == 0 ? 0.0 : y, 0);
  for (let j = 0; j < ys.length - 1; j++)
    for (let i = 0; i < 4; i++) {
      const a = j * 5 + i,
        b = a + 1,
        d = a + 5,
        e = d + 1;
      I.push(a, b, d, b, e, d);
    }
  const fine = I.length;
  for (let j = 0; j < ys.length - 1; j += 2)
    for (let i = 0; i < 4; i += 2) {
      const a = j * 5 + i,
        b = a + 2,
        d = a + 10,
        e = d + 2;
      I.push(a, b, d, b, e, d);
    }
  const coarse = I.length - fine;
  for (let j = 0; j < ys.length - 1; j += 4)
    for (let i = 0; i < 4; i += 2) {
      const a = j * 5 + i,
        b = a + 2,
        d = a + 20,
        e = d + 2;
      I.push(a, b, d, b, e, d);
    }
  const flat = I.length - fine - coarse,
    base = new THREE.Float32BufferAttribute(P, 3),
    index = new THREE.Uint16BufferAttribute(I, 1);
  // in patches of ground: only what is in view, and flat shapes once it is a few steps away
  const patch = new Map();
  for (let i = 0; i < N; i++) {
    const h = Math.floor(p[i * 4] / 3.2) + ',' + Math.floor(p[i * 4 + 2] / 3.2);
    (patch.get(h) || patch.set(h, []).get(h)).push(i);
  }
  const geos = [...patch.values()].map((l) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', base);
    g.setIndex(index);
    const B = new THREE.Box3();
    for (const i of l) B.expandByPoint(U.set(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]));
    for (const [k, a] of [
      ['aP', p],
      ['aQ', q],
      ['aC', c],
    ]) {
      const o = new Float32Array(l.length * 4);
      l.forEach((i, j) => o.set(a.subarray(i * 4, i * 4 + 4), j * 4));
      g.setAttribute(k, new THREE.InstancedBufferAttribute(o, 4));
    }
    g.instanceCount = l.length;
    g.boundingSphere = B.getBoundingSphere(new THREE.Sphere());
    g.boundingSphere.radius += 0.3;
    return g;
  });
  const V =
    LEAFUV +
    /* glsl */ `
      in vec4 aP, aQ, aC;
      uniform vec4 uTouch;
      void dead(out vec3 wp, out vec3 wn) {
        vec2 p = position.xy;
        p.y -= .5;
        float k = mix(-.4, 1.9, aC.x * aC.x), m = mix(-.8, 1.3, aC.y), tw = (aC.z - .5) * 1.4;
        float x = p.x, y = p.y;
        vec3 l = vec3(x, y, k * x * x + m * y * y * .5 + tw * x * y + .05 * sin(x * 17. + aC.w * 9.)
          * sin(y * 13.));
        vec3 n = normalize(vec3(-(2. * k * x + tw * y), -(m * y + tw * x), 1.));
        wn = qrot(aQ, n);
        wp = aP.xyz + qrot(aQ, l * aP.w);
        if (uTouch.w >= 0.) {
          float d = distance(aP.xz, uTouch.xy);
          wp.y += .05 * uTouch.z * exp(-pow((d - uTouch.w) / (.3 + uTouch.w * .08), 2.))
            * (.4 + aC.w) * smoothstep(.14, .5, d); // his hand holds down the nearest
        }
      }
    `;
  const u = { tF: { value: tx.leafF }, tDry: { value: tx.leafD }, tData: { value: tx.leafX } };
  const m = lit({
      side: THREE.DoubleSide,
      uniforms: u,
      vs:
        V +
        `
          out vec3 vP, vN;
          out vec2 vU;
          out vec4 vC;
          void main() {
            dead(vP, vN);
            vU = leafUV(position.xy);
            vC = aC;
            gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
          }
        `,
      fs: /* glsl */ `
        in vec3 vP, vN;
        in vec2 vU;
        in vec4 vC;
        uniform sampler2D tDry, tData, tF;
        void main() {
          vec3 n = normalize(vN), V = normalize(uCam - vP);
          if (dot(n, V) < 0.) n = -n;
          vec3 dt = texture(tData, vU).rgb;
          if (vC.w > .82 && dt.b > .62 + .2 * vC.x) discard;
          vec3 al = pow(texture(tDry, vU).rgb, vec3(2.2));
          float l = dot(al, LUM);
          al = mix(vec3(l) * vec3(1.22, 1.04, .86), al, .55 + .45 * vC.y) * mix(.42, 1.42, vC.z);
          if (vC.y > .93) al = mix(al, pow(texture(tF, vU).rgb, vec3(2.2)) * vec3(2.6, 1.7, .5),
            .75);
          vec3 dx = dFdx(vP), dy = dFdy(vP);
          float hx = dFdx(dt.r), hy = dFdy(dt.r);
          vec3 gx = cross(dy, n), gy = cross(n, dx);
          float de = dot(dx, gx);
          vec3 N = normalize(abs(de) * n - sign(de) * (hx * gx + hy * gy) * .0014);
          Surf s = Surf(vP, N, n, al, al * vec3(1.1, .8, .5) * .42, .60, .04, groundVis(vP),
            mix(.55, 1., sat(vC.x + .3)), .05);
          vec4 k = shade(s, gl_FragCoord.xy);
          k.rgb = fwdFog(k.rgb, vP);
          emit(k, N, 0.);
        }
      `,
    }),
    dm = depthOnly({
      uniforms: u,
      vs: V + `void main(){vec3 a,b;dead(a,b);gl_Position=projectionMatrix*viewMatrix*vec4(a,1.);}`,
    });
  for (const g of geos) {
    const a = new THREE.Mesh(g, m),
      b = new THREE.Mesh(g, dm),
      S = g.boundingSphere,
      near = (r) => {
        const d = S.center.distanceTo(G.uCam.value) - S.radius;
        return d < r;
      };
    a.onBeforeRender = () => {
      near(2.6)
        ? g.setDrawRange(0, fine)
        : near(8)
          ? g.setDrawRange(fine, coarse)
          : g.setDrawRange(fine + coarse, flat);
    };
    b.layers.set(CAST.near);
    b.onBeforeRender = () => {
      near(1.2)
        ? g.setDrawRange(0, fine)
        : near(4)
          ? g.setDrawRange(fine, coarse)
          : g.setDrawRange(fine + coarse, flat);
    };
    scene.add(a);
    casters.add(b);
  }
  // twigs
  const nt = Math.round(520 * quality.litter),
    tp = [],
    tn = [],
    ti = [],
    sg = 7,
    rd = 5;
  for (let i = 0; i <= sg; i++)
    for (let j = 0; j < rd; j++) {
      const a = (j / rd) * 6.2832;
      tp.push(Math.cos(a), Math.sin(a), i / sg);
    }
  for (let i = 0; i < sg; i++)
    for (let j = 0; j < rd; j++) {
      const a = i * rd + j,
        b = i * rd + ((j + 1) % rd);
      ti.push(a, a + rd, b, b, a + rd, b + rd);
    }
  const tg = new THREE.InstancedBufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3));
  tg.setIndex(ti);
  const A = new Float32Array(nt * 4),
    B = new Float32Array(nt * 4);
  for (let i = 0; i < nt; i++) {
    const r = 1.6 + 11 * Math.sqrt(R()),
      a = R() * 6.2832,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r - 1.5;
    if (Math.hypot(x - SEAT.x, z - SEAT.z) < 0.7 || Math.hypot(x + 0.7, z + 3.3) < 0.55) {
      i--;
      continue;
    }
    const L = 0.08 + 0.42 * R() ** 2;
    A.set([x, height(x, z) + 0.008, z, L], i * 4);
    B.set([R() * 6.2832, 0.0016 + 0.0052 * R() * (L + 0.3), R(), R()], i * 4);
  }
  tg.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4));
  tg.setAttribute('aC', new THREE.InstancedBufferAttribute(B, 4));
  tg.instanceCount = nt;
  const TV =
    GROUNDMAP +
    /* glsl */ `
      in vec4 aP, aC;
      void twig(out vec3 wp, out vec3 wn) {
        float t = position.z;
        float k = (aC.z - .5) * 1.1;
        vec2 d = vec2(cos(aC.x), sin(aC.x)), s = vec2(-d.y, d.x);
        vec2 c = aP.xz + (d * (t - .5) + s * (k * (t * t - t) + .03 * sin(t * 19. + aC.w * 20.)))
          * aP.w;
        float y = gmap(c).r + aC.y + .012 + aP.w * .06 * aC.w * sin(t * 3.1);
        float r = aC.y * (1. - .55 * t) * (1. + .25 * sin(t * 31. + aC.w * 40.) * step(.5, aC.w));
        wn = vec3(s.x * position.x, position.y, s.y * position.x);
        wp = vec3(c.x, y, c.y) + wn * r;
      }
    `;
  const tm = new THREE.Mesh(
    tg,
    lit({
      vs:
        TV +
        `
          out vec3 vP, vN;
          out float vK;
          void main() {
            twig(vP, vN);
            vK = aC.w;
            gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
          }
        `,
      side: THREE.DoubleSide,
      fs: /* glsl */ `
        in vec3 vP, vN;
        in float vK;
        void main() {
          vec3 n = normalize(vN);
          float t = texture(uNoise, vP.xz * 2.7).r;
          float bark = texture(uNoise, vP.xz * 21. + vK * 7.).g; // patches where it has flaked off
          vec3 al = mix(vec3(.150, .110, .078), vec3(.235, .192, .150), vK)
            * (.45 + .6 * t) * mix(.55, 1.35, smoothstep(.35, .65, bark));
          Surf s = Surf(vP, n, n, al, vec3(0), .85, .03, groundVis(vP), .8, .0);
          vec4 k = shade(s, gl_FragCoord.xy);
          emit(k, n, 0.);
        }
      `,
    }),
  );
  const td = new THREE.Mesh(
    tg,
    depthOnly({
      vs:
        TV + `void main(){vec3 a,b;twig(a,b);gl_Position=projectionMatrix*viewMatrix*vec4(a,1.);}`,
    }),
  );
  td.layers.set(CAST.near);
  tm.frustumCulled = td.frustumCulled = false;
  scene.add(tm);
  casters.add(td);
}
