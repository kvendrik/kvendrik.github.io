// Animals and distant people. A creature is one mean shape plus a few moving parts, blended in the vertex shader.
import * as THREE from 'three';
import { G, lit, depthOnly, quality } from '../engine/renderer.js';
import { height } from '../world/terrain.js';
const V3 = THREE.Vector3,
  W = 1024;
const kinds = {
  deer: {
    rough: 0.72,
    f0: 0.035,
    wrap: 0.22,
    trans: 0.05,
    tint: [1, 1, 1],
    detail: 0,
    sheen: 0.8,
    fur: 9,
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
// The coat of a swamp deer in the hot season: golden brown, pale on throat, belly and rump, dark along the spine.
// Hair lies back along the body and down the legs; x of `hair` runs with it, y across, in metres.
const WHERE = /* glsl */ `
  float furry(vec3 c) { // not on antlers and hooves
    float mx = max(c.r, max(c.g, c.b));
    return smoothstep(.36, .56, (mx - min(c.r, min(c.g, c.b))) / max(mx, .01));
  }
  float throat(vec3 p) {
    return smoothstep(.22, .42, p.z) * smoothstep(1.02, .82, p.y) * smoothstep(.72, .6, p.z);
  }
`;
const COAT = /* glsl */ `
  float hair(vec2 q) {
    q.y += (texture(uNoise, q * 1.3).r - .5) * .05;
    return texture(uNoise, q * vec2(.9, 4.1)).g * .3
      + texture(uNoise, q * vec2(2.9, 16.) + .37).b * .7;
  }
  float hairs(vec3 p, vec3 r) {
    float side = hair(vec2(p.z * .94 + p.y * .34, p.y * .94 - p.z * .34)),
      leg = hair(vec2(p.y, p.z + p.x) + .5),
      top = hair(p.zx + .25);
    side = mix(leg, side, smoothstep(.5, .68, p.y));
    return mix(side, top, smoothstep(.55, .85, abs(r.y)));
  }
  vec3 coat(vec3 c, vec3 p, vec3 r, float h) {
    float l = pow(dot(c, LUM) / .125, .75);
    vec3 k = mix(vec3(.232, .131, .058), vec3(.292, .17, .08), h) * l;
    float pale = smoothstep(.0, -.6, r.y) * smoothstep(.3, .6, p.y);
    pale = max(pale, throat(p) * .75);
    pale = max(pale, smoothstep(-.62, -.74, p.z) * smoothstep(.11, .04, abs(p.x))
      * smoothstep(.6, .7, p.y) * smoothstep(1.02, .92, p.y));
    k = mix(k, mix(vec3(.34, .25, .16), vec3(.44, .335, .225), h) * min(l, 1.2), pale * .8);
    float back = smoothstep(.45, .85, r.y) * smoothstep(.7, .5, p.z);
    k *= 1. - .5 * back * smoothstep(.05, .012, abs(p.x) + (h - .5) * .02);
    // a faint row of spots on either side of the spine
    vec2 q = vec2(fract(p.z / .092) - .5, (abs(p.x) - .072) / .092);
    k *= 1. + .5 * smoothstep(.24, .1, length(q)) * smoothstep(.2, .6, r.y) * smoothstep(.35, .2, p.z);
    return mix(c * vec3(.95, .84, .62), k, furry(c)); // antlers and hooves are horn
  }
`;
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
    const defs = { ...(K ? { NK: K } : {}), ...(o.fur ? { FUR: 1 } : {}) },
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
    const skin = (shells) =>
      lit({
        uniforms: this.U,
        defines: shells ? { ...defs, SHELLS: shells + '.' } : defs,
        vs:
          VS +
          (o.fur ? WHERE : '') +
          /* glsl */ `
            in vec3 aN, aC;
            out vec3 vP, vN, vC, vO;
#ifdef FUR
            out vec4 vR;
#endif
            void main() {
              vec3 p, n;
              body(p, n, aN);
              vO = position * uEx + uLo;
#ifdef FUR
              vR = vec4(aN, 0.);
#ifdef SHELLS
              // short on legs and face, longer on the throat
              float len = .011 * furry(pow(aC, vec3(2.2))) * mix(.35, 1., smoothstep(.45, .75, vO.y))
                * mix(1., .35, smoothstep(.5, .62, vO.z)) * (1. + 1.6 * throat(vO));
              vR.w = (float(gl_InstanceID) + 1.) / SHELLS;
              vec3 m = normalize(n), lie = vec3(0., -.45, -.9);
              lie -= m * dot(lie, m);
              p += (m + lie * vR.w * 1.3) * len * vR.w;
              n = m + lie * .25;
#endif
#endif
              vP = (uM * vec4(p, 1.)).xyz;
              vN = mat3(uM) * n;
              vC = aC;
              gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
            }
          `,
        fs:
          (o.fur ? WHERE + COAT : '') +
          /* glsl */ `
          in vec3 vP, vN, vC, vO;
#ifdef FUR
          in vec4 vR;
#endif
          uniform vec3 uTint;
          uniform vec4 uS;
          uniform vec2 uD;
          uniform float uSoak;
          void main() {
            vec3 n = normalize(vN), V = normalize(uCam - vP);
            if (dot(n, V) < -.2) n = -n;
            vec3 al = pow(vC, vec3(2.2)) * uTint;
            float a = 1., far = sat(distance(uCam, vP) / 22.);
#ifdef FUR
            vec3 r = normalize(vR.xyz);
            float h = hairs(vO, r), k0 = smoothstep(.3, .7, h);
            vec3 px = dFdx(vP), py = dFdy(vP), rx = cross(py, n), ry = cross(n, px);
            float det = dot(px, rx);
            n = normalize(abs(det) * n - sign(det) * (dFdx(h) * rx + dFdy(h) * ry) * .006 * furry(al));
#ifdef SHELLS
            if (k0 * 1.15 < vR.w + (ign(gl_FragCoord.xy, uFrame) - .5) / SHELLS) discard;
#endif
            al = coat(al, vO, r, k0) * uTint;
            a = mix(.82 + .27 * k0, 1., far * .6);
#ifdef SHELLS
            al *= .88 + .22 * vR.w;
#endif
#endif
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
      });
    const mesh = new THREE.Mesh(g, skin(0));
    const n = { high: 1, medium: 0.6 }[quality.name] * o.fur || 0;
    if (n) {
      const f = new THREE.InstancedBufferGeometry();
      f.index = g.index;
      f.attributes = g.attributes;
      f.instanceCount = Math.round(n);
      this.fur = new THREE.Mesh(f, skin(f.instanceCount));
      this.fur.frustumCulled = false;
      mesh.add(this.fur);
    }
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
