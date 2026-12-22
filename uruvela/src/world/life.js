// Small living things at the edges: lotuses that open, egrets on their way, smoke from the first cooking fires.
import * as THREE from 'three';
import { G, lit, depthOnly, glow, quality } from '../engine/renderer.js';
import { height, WATER } from './terrain.js';
import { tube, blank } from './sticks.js';
const V3 = THREE.Vector3,
  rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export class Lotus {
  constructor(scene, casters) {
    const R = rng(4711),
      spots = [];
    const put = (cx, cz, rx, rz, n, gap) => {
      for (let t = 0; t < n * 40 && n > 0; t++) {
        const a = R() * 6.283,
          r = Math.sqrt(R()),
          x = cx + Math.cos(a) * r * rx,
          z = cz + Math.sin(a) * r * rz,
          d = WATER - height(x, z);
        if (d < 0.1 || spots.some((s) => Math.hypot(s.x - x, s.z - z) < gap * (s.r + 0.16)))
          continue;
        spots.push({ x, z, d, r: 0.15 + 0.14 * R(), a: R() * 6.283, k: R() });
        n--;
      }
    };
    put(-2.2, -45.4, 3.4, 1.7, 34, 1.0);
    put(7.6, -45.6, 3.0, 1.7, 26, 1.0);
    put(-9.5, -48.5, 4.5, 2.2, 26, 1.0);
    this.G = new THREE.Group();
    scene.add(this.G);
    this.C = new THREE.Group();
    casters.add(this.C);
    this.U = { uOpen: { value: 0 } };
    // leaves: round, held level on or just over the water, with a shallow cup and a wavering edge
    {
      const N = 30,
        K = 5,
        P = [0, 0, 0],
        I = [];
      for (let k = 1; k <= K; k++)
        for (let i = 0; i <= N; i++) {
          const a = (i / N) * 6.283,
            r = k / K;
          P.push(Math.cos(a) * r, Math.sin(a) * r, r);
        }
      for (let i = 0; i < N; i++) {
        I.push(0, 2 + i, 1 + i);
        for (let k = 0; k < K - 1; k++) {
          const a = 1 + k * (N + 1) + i,
            b = a + N + 1;
          I.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      const A = [],
        B = [];
      for (const s of spots) {
        const up = s.k > 0.55 ? 0.06 + (0.34 * (s.k - 0.55)) / 0.45 : 0.012;
        A.push(s.x, WATER + up, s.z, s.r * (up > 0.05 ? 1.1 : 1));
        B.push(s.a, s.k, up > 0.05 ? 0.12 + 0.22 * R() : 0, up);
      }
      g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
      g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4));
      g.instanceCount = spots.length;
      const pv = /* glsl */ `
        in vec4 aA, aB;
        vec3 pad(vec3 q) {
          float r = q.z, a = atan(q.y, q.x);
          float up = step(.05, aB.w);
          float y = (up * (.16 * r * r - .02) + .035 * r * r * r * sin(a * 5. + aB.y * 40.)
            * (.35 + up) + .02 * r * sin(a * 3. + aB.y * 17.) * up) * 1.;
          vec3 p = vec3(q.x, y, q.y);
          float c = cos(aB.x), s = sin(aB.x);
          p.xz = mat2(c, s, -s, c) * p.xz;
          p.y += (p.x * cos(aB.y * 50.) + p.z * sin(aB.y * 50.)) * aB.z;
          p *= aA.w;
          p += aA.xyz;
          p.xz += uWind.xy * uWind.z * aB.w * .10 * sin(uTime * 1.3 + aB.y * 30.);
          p.y += .004 * sin(uTime * 1.1 + aA.x * 3. + aA.z * 2.) * (1. - up);
          return p;
        }
      `;
      const m = new THREE.Mesh(
        g,
        lit({
          side: THREE.DoubleSide,
          vs:
            pv +
            /* glsl */ `
              out vec3 vP, vN;
              out vec4 vQ;
              void main() {
                vP = pad(position);
                vec2 e = vec2(.03, 0.);
                vec3 x = vec3(position.xy + e.xy, length(position.xy + e.xy)),
                  y = vec3(position.xy + e.yx, length(position.xy + e.yx));
                vec3 px = pad(x) - vP, py = pad(y) - vP;
                vN = normalize(cross(py, px));
                vQ = vec4(position.xy, aB.y, aB.w);
                gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
              }
            `,
          fs: /* glsl */ `
            in vec3 vP, vN;
            in vec4 vQ;
            void main() {
              vec3 n = normalize(vN), V = normalize(uCam - vP);
              float f = dot(n, V) < 0. ? -1. : 1.;
              float r = length(vQ.xy), a = atan(vQ.y, vQ.x);
              float rib = smoothstep(.09, .0, abs(fract(a / 6.2832 * 19. + .5) - .5) * r * 2.2)
                * smoothstep(1., .3, r);
              float q = texture(uNoise, vQ.xy * .6 + vQ.z * 7.).r;
              vec3 al = mix(vec3(.050, .105, .050), vec3(.085, .140, .048), q) * (1. + .45 * rib);
              al = mix(al, vec3(.17, .12, .045), smoothstep(.86, 1.02, r + (q - .5) * .3) * .7);
              al = mix(al, al * vec3(1.3, 1.25, 1.1) + .012, f < 0. ? 1. : 0.);
              vec3 N = normalize(n * f + vec3(q - .5, 0., texture(uNoise, vQ.xy * 1.3).g - .5)
                * .12);
              vec3 tr = vec3(.16, .26, .045) * (1. - .35 * rib) * step(.05, vQ.w);
              Surf s = Surf(vP, N, n * f, al, tr, .38, .045, 1., mix(.75, 1., r), .1);
              vec4 c = shade(s, gl_FragCoord.xy);
              c.rgb = fwdFog(c.rgb, vP);
              emit(c, N, .25);
            }
          `,
        }),
      );
      const d = new THREE.Mesh(
        g,
        depthOnly({
          vs: pv + `void main(){gl_Position=projectionMatrix*viewMatrix*vec4(pad(position),1.);}`,
        }),
      );
      m.frustumCulled = d.frustumCulled = false;
      m.layers.enable(1);
      this.G.add(m);
      this.C.add(d);
    }
    // flowers: three whorls of petals, closed like hands at dawn
    {
      const fl = spots
          .filter((s) => s.d > 0.12)
          .sort((a, b) => a.k - b.k)
          .filter((_, i) => i % 5 == 0)
          .slice(0, 15),
        nx = 4,
        ny = 8,
        P = [],
        I = [];
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          P.push((i / nx) * 2 - 1, j / ny, 0);
          if (i < nx && j < ny) {
            const a = j * (nx + 1) + i;
            I.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
          }
        }
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      const A = [],
        B = [];
      this.fl = fl.map((s, i) => ({
        x: s.x + 0.12,
        y: WATER + 0.16 + 0.3 * R(),
        z: s.z - 0.06,
        s: 0.092 + 0.024 * R(),
        k: R(),
      }));
      for (const f of this.fl)
        for (let w = 0; w < 3; w++) {
          const c = [6, 7, 8][w];
          for (let i = 0; i < c; i++) {
            A.push(f.x, f.y, f.z, f.s);
            B.push((i / c) * 6.2832 + w * 0.5 + f.k * 6 + (R() - 0.5) * 0.18, w / 2, f.k, R());
          }
        }
      g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
      g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4));
      g.instanceCount = A.length / 4;
      const pv = /* glsl */ `
        in vec4 aA, aB;
        uniform float uOpen;
        vec3 pet(vec2 q) {
          float t = q.y, o = smoothstep(0., 1., clamp(uOpen * 1.5 - aB.z * .5, 0., 1.)),
            w = .40 * pow(sin(3.1416 * pow(t * .93 + .035, .78)), .85) * (1. - .10 * aB.y);
          float th = mix(.16 + .05 * aB.y, .34 + 1.02 * aB.y + .10 * (aB.w - .5), o),
            bend = mix(1.05, .42, o);
          float a = th - bend * (t - .25) * .9;
          float s = sin(th + (a - th) * .5) * t, h = cos(th + (a - th) * .5) * t;
          float cup = .55 * (1. - .35 * o) * q.x * q.x * w;
          vec3 p = vec3(q.x * w, h, s + .05 - cup * cos(a));
          p.y += cup * sin(a);
          float c = cos(aB.x), k = sin(aB.x);
          p.xz = mat2(c, k, -k, c) * p.xz;
          p *= aA.w * (1.1 - .12 * aB.y);
          p += aA.xyz;
          p.xz += uWind.xy * uWind.z * .05 * sin(uTime * 1.1 + aB.z * 30.);
          return p;
        }
      `;
      const m = new THREE.Mesh(
        g,
        lit({
          side: THREE.DoubleSide,
          uniforms: this.U,
          vs:
            pv +
            /* glsl */ `
              out vec3 vP, vN;
              out vec4 vQ;
              void main() {
                vP = pet(position.xy);
                vec3 a = pet(position.xy + vec2(.05, 0.)) - vP, b = pet(position.xy + vec2(0., .03))
                  - vP;
                vN = normalize(cross(a, b));
                vQ = vec4(position.xy, aB.y, aB.w);
                gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
              }
            `,
          fs: /* glsl */ `
            in vec3 vP, vN;
            in vec4 vQ;
            void main() {
              vec3 n = normalize(vN), V = normalize(uCam - vP);
              if (dot(n, V) < 0.) n = -n;
              float v = .5 + .5 * cos(vQ.x * 38.);
              float tip = smoothstep(.25, 1., vQ.y);
              vec3 al = mix(vec3(.80, .72, .62), vec3(.72, .27, .36), tip * (.75 + .25 * vQ.z));
              al *= .90 + .12 * v * tip;
              Surf s = Surf(vP, n, n, al * .92, al * vec3(1.05, .72, .70) * .95, .46, .04, 1.,
                mix(.55, 1., smoothstep(0., .5, vQ.y)), .25);
              vec4 c = shade(s, gl_FragCoord.xy);
              c.rgb = fwdFog(c.rgb, vP);
              emit(c, n, .25);
            }
          `,
        }),
      );
      const d = new THREE.Mesh(
        g,
        depthOnly({
          uniforms: this.U,
          vs:
            pv + `void main(){gl_Position=projectionMatrix*viewMatrix*vec4(pet(position.xy),1.);}`,
        }),
      );
      m.frustumCulled = d.frustumCulled = false;
      m.layers.enable(1);
      this.G.add(m);
      this.C.add(d);
      // stalks, and the seed head inside each flower
      const o = blank();
      for (const f of this.fl) {
        tube(
          o,
          [
            [f.x + 0.05, WATER - 0.3, f.z + 0.03],
            [f.x + 0.015, (WATER + f.y) / 2, f.z + 0.01],
            [f.x, f.y + 0.012, f.z],
          ],
          [0.006, 0.0055, 0.006],
          6,
          0.04,
          f.k * 9,
        );
        tube(
          o,
          [
            [f.x, f.y, f.z],
            [f.x, f.y + f.s * 0.16, f.z],
            [f.x, f.y + f.s * 0.27, f.z],
            [f.x, f.y + f.s * 0.275, f.z],
          ],
          [0.006, f.s * 0.13, f.s * 0.17, 0.002],
          9,
          0.03,
          f.k,
        );
      }
      spots.forEach((s, i) => {
        const up = B2(s);
        if (up > 0.05)
          tube(
            o,
            [
              [s.x + 0.04, WATER - 0.25, s.z],
              [s.x, WATER + up, s.z],
            ],
            [0.0055, 0.005],
            5,
            0.04,
            i,
          );
      });
      function B2(s) {
        return s.k > 0.55 ? 0.06 + (0.34 * (s.k - 0.55)) / 0.45 : 0.012;
      }
      const h = new THREE.BufferGeometry();
      h.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
      h.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
      h.setIndex(o.i);
      const st = new THREE.Mesh(
        h,
        lit({
          vs: `
            out vec3 vP, vN;
            void main() {
              vP = position;
              vN = normal;
              gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
            }
          `,
          fs: /* glsl */ `
            in vec3 vP, vN;
            void main() {
              vec3 n = normalize(vN);
              Surf s = Surf(vP, n, n, vec3(.20, .21, .06), vec3(.10, .10, .02), .55, .04, 1., 1.,
                .2);
              vec4 c = shade(s, gl_FragCoord.xy);
              c.rgb = fwdFog(c.rgb, vP);
              emit(c, n, .1);
            }
          `,
        }),
      );
      st.layers.enable(1);
      this.G.add(st);
    }
  }
  open(k) {
    this.U.uOpen.value = k;
  }
  set visible(b) {
    this.G.visible = this.C.visible = b;
  }
  get visible() {
    return this.G.visible;
  }
}

// Egrets, seen from far off: slow, deep wingbeats with a pause to glide, neck folded, legs trailing.
export class Birds {
  constructor(scene) {
    const P = [],
      I = [],
      add = (pts, rad, n, w) => {
        const b = P.length / 4;
        pts.forEach((p, i) => {
          for (let j = 0; j < n; j++) {
            const a = (j / n) * 6.283;
            P.push(p[0], p[1] + Math.sin(a) * rad[i], p[2] + Math.cos(a) * rad[i], 0);
          }
        });
        for (let i = 0; i < pts.length - 1; i++)
          for (let j = 0; j < n; j++) {
            const a = b + i * n + j,
              c = b + i * n + ((j + 1) % n);
            I.push(a, c, a + n, c, c + n, a + n);
          }
      };
    add(
      [
        [0.3, 0.05, 0],
        [0.24, 0.06, 0],
        [0.1, 0.02, 0],
        [-0.1, 0, 0],
        [-0.24, 0, 0],
        [-0.31, 0.01, 0],
      ],
      [0.018, 0.045, 0.062, 0.07, 0.045, 0.012],
      7,
    );
    add(
      [
        [0.46, 0.045, 0],
        [0.36, 0.05, 0],
        [0.3, 0.075, 0],
        [0.25, 0.05, 0],
      ],
      [0.004, 0.01, 0.026, 0.03],
      5,
    );
    add(
      [
        [-0.26, -0.01, 0],
        [-0.55, -0.02, 0],
        [-0.62, -0.02, 0],
      ],
      [0.012, 0.008, 0.014],
      4,
    );
    for (const s of [-1, 1]) {
      const b = P.length / 4,
        N = 9;
      for (let i = 0; i <= N; i++) {
        const t = i / N,
          c = 0.2 * (1 - 0.45 * t * t) * (t > 0.92 ? 0.55 : 1),
          x = 0.1 - 0.06 * t - 0.1 * t * t;
        for (const u of [0, 0.5, 1]) P.push(x - u * c, 0.035, s * (0.04 + 0.56 * t), s * t);
      }
      for (let i = 0; i < N; i++)
        for (let u = 0; u < 2; u++) {
          const a = b + i * 3 + u;
          I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
        }
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        P.flatMap((v, i) => (i % 4 == 3 ? [] : v)),
        3,
      ),
    );
    g.setAttribute(
      'aS',
      new THREE.Float32BufferAttribute(
        P.filter((_, i) => i % 4 == 3),
        1,
      ),
    );
    g.setIndex(I);
    const R = rng(77),
      A = [];
    for (let i = 0; i < 7; i++)
      A.push(-i * 1.9 - R() * 0.8, (R() - 0.5) * 1.2, (i % 2 ? 1 : -1) * (i * 0.8 + R()), R());
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
    g.instanceCount = 7;
    this.U = { uO: { value: new V3() }, uH: { value: new THREE.Vector2(1, 0) }, uTb: { value: 0 } };
    const m = (this.mesh = new THREE.Mesh(
      g,
      lit({
        side: THREE.DoubleSide,
        uniforms: this.U,
        vs: /* glsl */ `
          in float aS;
          in vec4 aA;
          uniform vec3 uO;
          uniform vec2 uH;
          uniform float uTb;
          out vec3 vP;
          out float vS;
          void main() {
            float t = uTb * 2.5 * (.94 + .12 * aA.w) + aA.w * 7.,
              gl = smoothstep(.25, .6, sin(uTb * .45 + aA.w * 20.));
            float s = abs(aS), ph = t * 6.2832 - s * 1.1;
            vec3 p = position;
            float fl = mix(sin(ph) * .62 + .10, .12, gl);
            p.y += s * .60 * (fl * (.75 + .4 * s)) - .05 * s * s;
            p.x += -.05 * s * cos(ph) * (1. - gl);
            p.z *= 1. - .16 * abs(fl) * s;
            p.y += -.02 * sin(t * 6.2832) * (1. - gl);
            p += aA.xyz + vec3(.4 * sin(uTb * .5 + aA.w * 9.), .35 * sin(uTb * .37 + aA.w * 30.),
              0.);
            vP = uO + vec3(uH.x * p.x - uH.y * p.z, p.y, uH.y * p.x + uH.x * p.z);
            vS = s;
            gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
          }
        `,
        fs: /* glsl */ `
          in vec3 vP;
          in float vS;
          void main() {
            vec3 n = normalize(cross(dFdx(vP), dFdy(vP))), V = normalize(uCam - vP);
            if (dot(n, V) < 0.) n = -n;
            Surf s = Surf(vP, n, n, vec3(.78, .77, .74), vec3(.55, .52, .46) * step(.02, vS), .7,
              .03, 1., 1., .35);
            vec4 c = shade(s, gl_FragCoord.xy);
            c.rgb = fwdFog(c.rgb, vP);
            emit(c, n, .9);
          }
        `,
      }),
    ));
    m.frustumCulled = false;
    m.layers.enable(1);
    scene.add(m);
    this.visible = false;
  }
  set visible(b) {
    this.mesh.visible = b;
  }
  get visible() {
    return this.mesh.visible;
  }
  fly(k) {
    this.k = k;
    this.t = k == 'evening' ? 1.5 : -26;
    this.visible = true;
  }
  update(dt) {
    if (!this.visible) return;
    this.t += dt;
    this.U.uTb.value += dt;
    const s = 8.6 * this.t,
      o = this.U.uO.value;
    if (this.k == 'evening') {
      o.set(58 - s, 21 + s * 0.03, 44 + s * 0.1);
      this.U.uH.value.set(-0.995, 0.1);
      if (s > 150) this.t = -9;
    } else {
      o.set(-95 + s, 11 + Math.sin(s * 0.02) * 2, -84 - s * 0.05);
      this.U.uH.value.set(0.999, -0.05);
      if (s > 230) this.t = -34;
    }
    this.mesh.visible = true;
  }
}

// Thin columns over the village roofs, bending where the cold air ends. Drawn into the scene, so the haze lies over them too.
export class Smoke {
  constructor(veils) {
    const spots = [
        [-3, -123, 1],
        [-39, -124, 0.95],
        [-21, -121, 0.8],
        [-11.5, -126, 0.7],
      ],
      P = [],
      A = [],
      I = [];
    for (const [x, z, k] of spots) {
      const b = P.length / 3;
      for (let j = 0; j <= 20; j++)
        for (const u of [-1, 1]) {
          P.push(u, j / 20, 0);
          A.push(x, z, k);
        }
      for (let j = 0; j < 20; j++) {
        const a = b + j * 2;
        I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 3));
    g.setIndex(I);
    this.K = { value: 0 };
    const m = (this.mesh = new THREE.Mesh(
      g,
      lit({
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: { uK: this.K },
        vs: /* glsl */ `
          in vec3 aA;
          out vec3 vQ, vP;
          vec3 way(float t) {
            float r = fract(aA.x * .377 + .21);
            return vec3(aA.x - mix(3., 15., r) * pow(t, 1.8)
              + (sin(t * 7. - uTime * .23 + r * 40.) * .8 + sin(t * 17. - uTime * .41 + r * 70.)
              * .3) * (.15 + t) * 1.7, 1.8 + (16. + 10. * r) * aA.z * t * (1.3 - .3 * t), aA.y);
          } // each its own height and lean
          void main() {
            float t = position.y;
            vP = way(t);
            vP.x += position.x * (.5 + 5.2 * pow(t, 1.3));
            vQ = vec3(position.xy, aA.x);
            gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
          }
        `,
        fs: /* glsl */ `
          in vec3 vQ, vP;
          uniform float uK;
          void main() {
            float t = vQ.y;
            vec2 q = vec2(vQ.x * (.5 + 5.2 * pow(t, 1.3)) * .045 + vQ.z * .31, t * .95
              - uTime * .020);
            float n = textureLod(uNoise, q, 0.).r * .6 + textureLod(uNoise, q * 2.7 + .3, 0.).g
              * .4;
            float a = smoothstep(1., .0, abs(vQ.x) + (n - .5) * (.6 + 1.5 * t))
              * smoothstep(0., .04, t) * pow(1. - t, .9) * smoothstep(.02, .62, n + .30 * (1. - t))
              * uK * .86;
            float m = sat(dot(normalize(vP - uCam), uSunDir));
            vec3 c = (shE(vec3(0, .6, .8)) * .50
              + uSunCol * (.05 + .40 * pow(m, 5.) + 1.2 * pow(m, 40.))) * vec3(.90, .96, 1.06);
            oCol = vec4(c * a, a);
            oAux = vec4(0);
          }
        `,
      }),
    ));
    m.frustumCulled = false;
    veils.add(m);
  }
  update() {
    this.mesh.visible = this.K.value > 0.004;
  }
}
