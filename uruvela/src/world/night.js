// The sky of 528 BCE, the morning star, fireflies, and dust in the sun.
import * as THREE from 'three';
import { G, glow, quality } from '../engine/renderer.js';
import { height } from './terrain.js';
import { dirOf } from './sky.js';
const V3 = THREE.Vector3;
export class Night {
  constructor(S, late, air) {
    const n = S.m.length,
      g = new THREE.BufferGeometry(),
      p = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) p[i] = S.d[i] / 32767;
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('aM', new THREE.BufferAttribute(S.m, 1, true));
    g.setAttribute('aC', new THREE.BufferAttribute(S.c, 1, true));
    this.U = {
      uK: { value: 0 },
      uPole: { value: new V3(...S.meta.pole) },
      uRot: { value: 0 },
      uPx: { value: 1 },
    };
    this.stars = new THREE.Points(
      g,
      glow({
        uniforms: this.U,
        vs: /* glsl */ `
          in float aM, aC;
          uniform vec3 uPole;
          uniform float uK, uRot, uPx;
          out vec3 vC;
          out float vS;
          void main() {
            vec3 d = position;
            float c = cos(uRot), s = sin(uRot);
            d = d * c + cross(uPole, d) * s + uPole * dot(uPole, d) * (1. - c);
            float m = aM * 8. - 1.6;
            float ex = exp(-.16 / max(d.y + .02, .012));
            float tw = 1. + .42 * (1. - d.y) * sin(uTime * (7. + 9. * fract(m * 31.7)) + m * 90.)
              * step(m, 4.5);
            float b = pow(10., -.4 * (m - 1.)) * ex * tw;
            vC = mix(vec3(.72, .84, 1.12), vec3(1.12, .80, .52), aC) * b * uK;
            vS = uPx * (2.1 + 2.3 * smoothstep(3.4, -1.2, m));
            gl_PointSize = vS;
            vec4 q = projectionMatrix * vec4(mat3(viewMatrix) * d * 1000., 1.);
            gl_Position = d.y < .004 ? vec4(2., 2., 2., 1.) : vec4(q.xy, q.w * .9999999, q.w);
          }
        `,
        fs: /* glsl */ `
          in vec3 vC;
          in float vS;
          void main() {
            if (textureLod(uHalfZ, gl_FragCoord.xy / uRes, 0.).r < 4100.) discard;
            vec2 p = (gl_PointCoord - .5) * 2.;
            float r = dot(p, p);
            if (r > 1.) discard;
            oCol = vec4(vC * exp(-r * 3.2), 0.);
          }
        `,
      }),
    );
    this.stars.frustumCulled = false;
    this.stars.renderOrder = -2;
    late.add(this.stars);
    // the morning star
    const q = new THREE.PlaneGeometry(2, 2);
    this.V = { uDir: { value: dirOf(99, 14) }, uK: { value: 0 } };
    this.venus = new THREE.Mesh(
      q,
      glow({
        uniforms: this.V,
        depthTest: false,
        vs: /* glsl */ `
          uniform vec3 uDir;
          out vec2 vU;
          void main() {
            vec4 c = projectionMatrix * vec4(mat3(viewMatrix) * uDir * 1000., 1.);
            vU = position.xy;
            gl_Position = c.w < 0. ? vec4(2)
              : vec4(c.xy / c.w + position.xy * vec2(uRes.y / uRes.x, 1.) * .055, 0., 1.);
          }
        `,
        fs: /* glsl */ `
          in vec2 vU;
          uniform float uK;
          void main() {
            if (textureLod(uHalfZ, gl_FragCoord.xy / uRes, 0.).r < 4100.) discard;
            float r = length(vU);
            float a = atan(vU.y, vU.x);
            float s = exp(-r * r * 2600.) * 9. + .020 / (r * r * 90. + .02) * pow(sat(1. - r), 2.)
              * .10 + exp(-r * 26.) * .10 * (.6 + .4 * cos(a * 6.));
            s *= .92 + .08 * sin(uTime * 6.3);
            oCol = vec4(vec3(1., .97, .90) * s * uK, 0.);
          }
        `,
      }),
    );
    this.venus.frustumCulled = false;
    late.add(this.venus);
    // fireflies
    this.N = quality.name == 'low' ? 60 : 110;
    const f = new THREE.InstancedBufferGeometry();
    f.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3),
    );
    f.setIndex([0, 1, 2, 1, 3, 2]);
    const A = new Float32Array(this.N * 4);
    for (let i = 0; i < this.N; i++) {
      const near = i < this.N * 0.35,
        a = (Math.random() - 0.5) * (near ? 2.4 : 2.0),
        r = near ? 1.7 + Math.random() * 3.2 : 5 + Math.random() * 30,
        x = -0.7 + Math.sin(a) * r,
        z = -2 - Math.cos(a) * r;
      A.set(
        [x, height(x, z) + 0.15 + Math.random() ** 1.6 * (near ? 1.1 : 2.6), z, Math.random()],
        i * 4,
      );
    }
    f.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4));
    f.instanceCount = this.N;
    this.F = { uK: { value: 0 }, uSync: { value: 0 }, uNum: { value: 0 } };
    this.flies = new THREE.Mesh(
      f,
      glow({
        uniforms: this.F,
        vs: /* glsl */ `
          in vec4 aA;
          uniform float uK, uSync, uNum;
          out vec2 vU;
          out float vL;
          void main() {
            float s = aA.w * 61., t = uTime;
            vec3 p = aA.xyz
              + vec3(sin(t * .31 + s) + .5 * sin(t * .83 + s * 2.), .45 * sin(t * .47 + s * 3.)
              + .2 * sin(t * 1.3 + s), cos(t * .27 + s * 1.7) + .5 * cos(t * .71 + s))
              * vec3(.55, .40, .55);
            float ph = mix(fract(t * (.30 + .12 * fract(s * 7.)) + s), fract(t * .36 + aA.x * .012),
              uSync);
            float l = smoothstep(0., .06, ph) * (1. - smoothstep(.10, .42, ph));
            vL = l * uK * step(aA.w, uNum);
            vec4 v = viewMatrix * vec4(p, 1.);
            float r = max(.055, -v.z * .011);
            v.xy += position.xy * r;
            vU = position.xy;
            gl_Position = vL <= 0. ? vec4(2) : projectionMatrix * v;
          }
        `,
        fs: /* glsl */ `
          in vec2 vU;
          in float vL;
          void main() {
            float r = length(vU);
            if (r > 1.) discard;
            float k = exp(-r * r * 70.) * 7. + exp(-r * r * 7.) * .16 * (1. - r);
            oCol = vec4(mix(vec3(.50, 1., .10), vec3(.92, 1., .45), exp(-r * r * 70.)) * k * vL,
              0.);
          }
        `,
      }),
    );
    this.flies.frustumCulled = false;
    late.add(this.flies);
    // motes and seed fluff, seen only where the sun finds them
    const m = new THREE.InstancedBufferGeometry();
    m.setAttribute('position', f.attributes.position);
    m.setIndex(f.index);
    const M = quality.name == 'low' ? 420 : 1100,
      C = new Float32Array(M * 4);
    for (let i = 0; i < M; i++)
      C.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    m.setAttribute('aA', new THREE.InstancedBufferAttribute(C, 4));
    m.instanceCount = M;
    this.M = { uK: { value: 0 } };
    this.motes = new THREE.Mesh(
      m,
      glow({
        uniforms: this.M,
        vs: /* glsl */ `
          in vec4 aA;
          out vec2 vU;
          out vec3 vP;
          out float vA, vB;
          void main() {
            vec3 B = vec3(9., 4.5, 9.),
              d = vec3(uTime * .05 * uWind.x + .25 * sin(uTime * .21 + aA.w * 40.), -uTime * .018
              + .12 * sin(uTime * .33 + aA.w * 70.), uTime * .05 * uWind.y
              + .25 * cos(uTime * .17 + aA.w * 50.));
            vec3 p = uCam + (fract(aA.xyz + d / B - uCam / B) - .5) * B;
            vP = p;
            vec4 v = viewMatrix * vec4(p, 1.);
            float z = -v.z, a = .0016 + .0022 * pow(aA.w, 6.), b = smear(z),
              r = max(a, z * .0011) + b;
            vA = smoothstep(.35, .9, z) * (1. - smoothstep(3., 4.5, z)) * pow(a / r, 1.6);
            vB = b / r; // out of focus a speck becomes a disc
            v.xy += position.xy * r;
            vU = position.xy;
            gl_Position = projectionMatrix * v;
          }
        `,
        fs: /* glsl */ `
          in vec2 vU;
          in vec3 vP;
          in float vA, vB;
          uniform float uK;
          void main() {
            float r = dot(vU, vU);
            if (r > 1. || vA < .0002 || uK < .001) discard;
            float s = csmFast(vP), m = dot(normalize(vP - uCam), uSunDir);
            oCol = vec4(uSunCol * s * (.08 + 4.2 * pow(sat(m), 10.) + .6 * pow(sat(m), 2.))
              * mix(pow(1. - r, 1.5), .44 * smoothstep(1., .75, r), vB) * vA * uK, 0.);
          }
        `,
      }),
    );
    this.motes.frustumCulled = false;
    air.add(this.motes);
  }
  update(expo, camera, h) {
    this.U.uPx.value = Math.max(1, h / 900);
    this.stars.visible = this.U.uK.value > 0;
    this.venus.visible = this.V.uK.value > 0;
    this.flies.visible = this.F.uK.value > 0 && this.F.uNum.value > 0;
    this.motes.visible = this.M.uK.value > 0;
  }
}
