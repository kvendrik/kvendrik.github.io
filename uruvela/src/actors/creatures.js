// Animals and distant people. A creature is one mean shape plus a few moving parts, blended in the vertex shader.
import * as THREE from 'three';
import { G, lit, depthOnly } from '../engine/renderer.js';
import { height } from '../world/terrain.js';
const V3 = THREE.Vector3,
  W = 1024;
const kinds = {
  deer: {
    rough: 0.72,
    f0: 0.035,
    wrap: 0.22,
    trans: 0.05,
    tint: [1, 0.98, 0.94],
    detail: 260,
    sheen: 0.5,
  },
  buffalo: {
    rough: 0.52,
    f0: 0.04,
    wrap: 0.12,
    trans: 0,
    tint: [1.05, 0.98, 0.92],
    detail: 90,
    sheen: 0.15,
  },
  woman: { rough: 0.8, f0: 0.03, wrap: 0.15, trans: 0.12, tint: [1, 1, 1], detail: 0, sheen: 0.1 },
  boy: { rough: 0.7, f0: 0.03, wrap: 0.15, trans: 0.06, tint: [1, 1, 1], detail: 0, sheen: 0.1 },
};
function parts(B) {
  const { n: _, k } = { n: 0, k: B.meta.k },
    n = B.p.length / 3,
    rows = Math.ceil(n / W),
    mk = (src, Type, type) => {
      const a = new Type(W * rows * k * 4);
      for (let j = 0; j < k; j++)
        for (let i = 0; i < n; i++)
          for (let c = 0; c < 3; c++) a[(W * rows * j + i) * 4 + c] = src[(j * n + i) * 3 + c];
      const t = new THREE.DataTexture(a, W, rows * k, THREE.RGBAFormat, type);
      t.needsUpdate = true;
      return t;
    };
  const f = new Float32Array(B.b.length);
  for (let i = 0; i < f.length; i++) f[i] = B.b[i] / 32767;
  const g = new Float32Array(B.m.length);
  for (let i = 0; i < g.length; i++) g[i] = B.m[i] / 127;
  return {
    tB: mk(f, Float32Array, THREE.FloatType),
    tM: mk(g, Float32Array, THREE.FloatType),
    rows,
  };
}
export class Creature {
  constructor(kind, B, scene, casters, opt = {}) {
    const o = { ...kinds[kind], ...opt },
      m = B.meta,
      K = m.k || 0,
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(B.p, 3, true));
    g.setAttribute('aN', new THREE.BufferAttribute(B.n, 3, true));
    g.setAttribute('aC', new THREE.BufferAttribute(B.c, 3, true));
    g.setIndex(new THREE.BufferAttribute(B.i, 1));
    g.boundingSphere = new THREE.Sphere(new V3(0, 0.8, 0), 2.2);
    const P = K ? (B.parts ||= parts(B)) : null;
    this.meta = m;
    this.kind = kind;
    this.K = K;
    this.t = Math.random() * (m.dur || 1);
    this.speed = 1;
    this.tail = 0;
    this.U = {
      uLo: { value: new V3(...m.box.lo) },
      uEx: { value: new V3(...m.box.ext) },
      uM: { value: new THREE.Matrix4() },
      uTint: { value: new V3(...o.tint) },
      uS: { value: new THREE.Vector4(o.rough, o.f0, o.wrap, o.trans) },
      uD: { value: new THREE.Vector2(o.detail, o.sheen) },
      uSoak: { value: -99 },
      ...(K
        ? {
            tB: { value: P.tB },
            tM: { value: P.tM },
            uR: { value: P.rows },
            uW: { value: new Float32Array(K) },
            uV: { value: new Float32Array(K) },
          }
        : {}),
    };
    const defs = K ? { NK: K } : {},
      VS = /* glsl */ `
        uniform vec3 uLo, uEx;
        uniform mat4 uM;
#ifdef NK
        uniform sampler2D tB, tM;
        uniform int uR;
        uniform float uW[NK], uV[NK];
#endif
        void body(out vec3 p, out vec3 n, vec3 n0) {
          p = position * uEx + uLo;
          n = n0;
#ifdef NK
          ivec2 q = ivec2(gl_VertexID % 1024, gl_VertexID / 1024);
          for (int i = 0; i < NK; i++) {
            p += uW[i] * texelFetch(tB, q + ivec2(0, i * uR), 0).xyz;
            n += uV[i] * texelFetch(tM, q + ivec2(0, i * uR), 0).xyz;
          }
#endif
        }
      `;
    const mesh = new THREE.Mesh(
      g,
      lit({
        uniforms: this.U,
        defines: defs,
        vs:
          VS +
          /* glsl */ `
            in vec3 aN, aC;
            out vec3 vP, vN, vC, vO;
            void main() {
              vec3 p, n;
              body(p, n, aN);
              vO = position * uEx + uLo;
              vP = (uM * vec4(p, 1.)).xyz;
              vN = mat3(uM) * n;
              vC = aC;
              gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
            }
          `,
        fs: /* glsl */ `
          in vec3 vP, vN, vC, vO;
          uniform vec3 uTint;
          uniform vec4 uS;
          uniform vec2 uD;
          uniform float uSoak;
          void main() {
            vec3 n = normalize(vN), V = normalize(uCam - vP);
            if (dot(n, V) < -.2) n = -n;
            vec3 al = pow(vC, vec3(2.2)) * uTint;
            float a = 1., far = sat(distance(uCam, vP) / 22.);
            if (uD.x > 0.) {
              vec3 q = vO * vec3(uD.x, uD.x, uD.x * .16);
              float h = texture(uNoise, q.xz * .031 + q.y * .013).g,
                h2 = texture(uNoise, q.yz * .052).b;
              al *= mix(.62 + .76 * h, 1., far);
              a = mix(.75 + .4 * h2, 1., far);
              n = normalize(n + (vec3(h, h2, h) - .5) * .35 * (1. - far));
            }
            float wet = smoothstep(uSoak + .12, uSoak, vP.y);
            al *= 1. - .55 * wet;
            float ao = mix(.45, 1., smoothstep(-.2, .75, n.y + .35))
              * mix(.6, 1., smoothstep(.0, .5, vO.y));
            Surf s = Surf(vP, n, n, al, al * uS.w, mix(uS.x, .22, wet), uS.y, 1., ao * a, uS.z);
            vec4 k = shade(s, gl_FragCoord.xy);
            // light caught in fur and cloth at the edges
            float rim = pow(1. - sat(dot(n, V)), 4.);
            k.rgb += al * uSunCol * csmFast(vP) * rim * uD.y
              * pow(sat(dot(-V, uSunDir) * .5 + .5), 2.);
            k.rgb = fwdFog(k.rgb, vP);
            emit(k, n, .25);
          }
        `,
      }),
    );
    const d = new THREE.Mesh(
      g,
      depthOnly({
        uniforms: this.U,
        defines: defs,
        vs:
          VS +
          `
            void main() {
              vec3 p, n;
              body(p, n, vec3(0));
              gl_Position = projectionMatrix * viewMatrix * uM * vec4(p, 1.);
            }
          `,
      }),
    );
    mesh.frustumCulled = d.frustumCulled = false;
    scene.add((this.mesh = mesh));
    casters.add((this.d = d));
    this.pos = new V3();
    this.yaw = 0;
    this.scale = 1;
    this.dy = 0;
    this.pose(this.t);
    this.visible = false;
  }
  set visible(b) {
    this.mesh.visible = this.d.visible = b;
  }
  get visible() {
    return this.mesh.visible;
  }
  // yaw as the camera: 0 looks east (-z), 90 north, 180 west
  place(x, z, yaw, scale = 1, y) {
    this.pos.set(x, y ?? height(x, z), z);
    this.yaw = yaw;
    this.scale = scale;
    this.U.uM.value
      .makeRotationY(((yaw + 180) * Math.PI) / 180)
      .scale(new V3(scale, scale, scale))
      .setPosition(this.pos);
    this.mesh.visible = this.d.visible = true;
    return this;
  }
  pose(t) {
    if (!this.K) return;
    const m = this.meta,
      F = m.frames,
      f = ((((t / m.dur) * F) % F) + F) % F,
      i = Math.floor(f),
      u = f - i,
      at = (j) => m.w[(j + F) % F],
      a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      d = at(i + 2);
    for (let k = 0; k < this.K; k++) {
      const w =
        b[k] +
        0.5 *
          u *
          (c[k] -
            a[k] +
            u * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + u * (3 * (b[k] - c[k]) + d[k] - a[k])));
      this.U.uW.value[k] = w;
      this.U.uV.value[k] = w * m.ns[k];
    }
  }
  // go: move the clip toward time `goal` (and stay there), or just run
  update(dt) {
    if (!this.K || !this.visible) return;
    if (this.goal != null) {
      const D = this.meta.dur,
        d = ((((this.goal - this.t) % D) + D * 1.5) % D) - D / 2,
        s = Math.sign(d) * Math.min(Math.abs(d), dt * this.speed);
      this.t += s;
    } else this.t += dt * this.speed;
    this.pose(this.t);
  }
}
