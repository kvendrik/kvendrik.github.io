// What he sees when he looks down: robe, bare shoulder, crossed legs, the left hand resting in the lap, on a seat of cut
// kusha grass. The robe bends with him, and the shoulder follows the right arm.
import * as THREE from 'three';
import { G, lit, depthOnly, quality, CAST } from '../engine/renderer.js';
import { merge, part } from '../engine/blocks.js';
import { SEAT, height } from '../world/terrain.js';
import { Arm } from './arm.js';
import { BARE } from './skin.js';
const V3 = THREE.Vector3,
  v = (x, y, z) => new V3(x, y, z);
export const SIT = SEAT.clone();
SIT.y = height(SEAT.x, SEAT.z) + 0.035;
export const EYE = v(SIT.x - 0.024, SIT.y + 0.765, SIT.z - 0.085); // where the head would be
export class Body {
  constructor(B, H, tx, handTx, right, scene, casters) {
    const m = B.meta,
      g = new THREE.BufferGeometry();
    this.right = right;
    this.lean = v(0, 0, 0); // how far the shoulders are from where they rest
    this.rest = new THREE.Matrix4().fromArray(m.arm); // the right upper arm as it was when the body was made
    this.shoulder = v(0, 0, 0).setFromMatrixPosition(this.rest);
    this.rest.invert();
    g.setAttribute('position', new THREE.BufferAttribute(B.p, 3, true));
    g.setAttribute('aN', new THREE.BufferAttribute(B.n, 2, true));
    g.setAttribute('aA', new THREE.BufferAttribute(B.a, 4, true));
    g.setIndex(new THREE.BufferAttribute(B.i, 1));
    g.boundingSphere = new THREE.Sphere(SIT.clone().add(v(0, 0.4, 0)), 1);
    const U = {
        uLo: { value: v(...m.box.lo) },
        uEx: { value: v(...m.box.ext) },
        tL: { value: tx.linen },
        tK: { value: tx.skinN },
        uAt: { value: SIT },
        uLean: { value: this.lean },
        uArm: { value: (this.arm = new THREE.Matrix4()) },
        uBr: { value: 0 },
      },
      VS = /* glsl */ `
        in vec2 aN;
        in vec4 aA; // light reaching it, skin, and how much it follows the arm
        uniform vec3 uLo, uEx, uAt, uLean;
        uniform mat4 uArm;
        uniform float uBr;
        void body(out vec3 o, out vec3 p, out vec3 n) {
          n = vec3(aN, 1. - abs(aN.x) - abs(aN.y));
          float t = max(-n.z, 0.);
          n.xy += vec2(n.x >= 0. ? -t : t, n.y >= 0. ? -t : t);
          n = normalize(n);
          o = position * uEx + uLo;
          vec3 a = (uArm * vec4(o, 1.)).xyz, b = mat3(uArm) * n;
          // bending from the waist
          float q = sat((o.y - .20) / .38), g = q * q * (3. - 2. * q), d = 6. * q * (1. - q) / .38;
          p = o + uLean * g + n * uBr * .003 * g * (1. - q);
          n.y -= d * dot(uLean, n) / (1. + d * uLean.y);
          p = mix(p, a, aA.z) + uAt;
          n = normalize(mix(normalize(n), b, aA.z));
        }
      `;
    this.U = U;
    const mesh = new THREE.Mesh(
      g,
      lit({
        uniforms: U,
        side: THREE.DoubleSide,
        vs:
          VS +
          /* glsl */ `
            out vec3 vP, vN, vO;
            out vec4 vA;
            void main() {
              body(vO, vP, vN);
              vA = aA;
              gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
            }
          `,
        fs:
          BARE +
          /* glsl */ `
          in vec3 vP, vN, vO;
          in vec4 vA;
          uniform sampler2D tL, tK;
          void main() {
            vec3 n = normalize(vN);
            vec3 b = pow(abs(n), vec3(6.));
            b /= b.x + b.y + b.z;
            float sk = smoothstep(.45, .7, vA.y);
            vec3 nx = vec3(0);
            float sc = .115;
            vec2 a = vO.zy / sc, c = vO.xy / sc, d = vO.xz / sc;
            float h = 0.;
#define TL(W,UV,AX) if(W>.03){vec3 m=sk>.5?texture(tK,UV*2.6).xyz:texture(tL,UV).xyz;h+=W*m.z;vec2 w=(m.xy*2.-1.)*(sk>.5?.45:1.25);nx+=W*(AX);}
            TL(b.x, a, vec3(0., -w.y, w.x)) TL(b.z, c, vec3(w.x, -w.y, 0.)) TL(b.y, d,
              vec3(w.x, 0., -w.y)) vec3 N = normalize(n + nx);
            float q = texture(uNoise, vO.xz * 1.1 + vO.y * .7).r,
              q2 = texture(uNoise, vO.xy * 3.7 + vO.z * 2.).g;
            // a robe of sewn rags: each strip took the bark dye a little differently
            float w = vO.x * .92 + vO.z * .38 + vO.y * .30 + (q - .5) * .025, id = floor(w / .145),
              f = abs(fract(w / .145) - .5) * .145;
            // where the cloth lies along a strip its seams would wander: none there
            float dn = dot(n, vec3(.885, .288, .365)), e = smoothstep(.12, .5, 1. - dn * dn);
            float t = mix(.5, h11(id * 7.13 + 3.), e);
            vec3 cl = mix(vec3(.300, .128, .040), vec3(.372, .186, .070), t) * (.80 + .40 * q)
              * (.90 + .20 * q2);
            cl *= 1. - .34 * e * smoothstep(.0042, .0014, .0725 - f) * step(.02, vO.y);
            cl *= mix(.62, 1.12, h);
            cl = mix(cl, vec3(.20, .15, .10), .35 * smoothstep(.10, .0, vO.y));
            vec3 al = mix(cl, bare(vO), sk);
            Surf s = Surf(vP, N, n, al, mix(al * vec3(.30, .22, .16), vec3(0), sk),
              mix(.88, .50, sk), mix(.030, .028, sk), mix(.35, 1., vA.x),
              vA.x * vA.x * mix(mix(.7, 1., h), 1., sk) + .02, mix(.16, .30, sk));
            vec4 k = shade(s, gl_FragCoord.xy);
            k.rgb = mix(k.rgb, warm(k, al), mix(.45, 1., sk));
            emit(k, N, mix(.15, .55, sk));
          }
        `,
      }),
    );
    const dm = depthOnly({
        uniforms: U,
        vs:
          VS +
          `void main(){vec3 o,p,n;body(o,p,n);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      }),
      dp = new THREE.Mesh(
        part(g, {
          index: merge(
            B.i,
            (i, o) => {
              for (let a = 0; a < 3; a++) o[a] = (B.p[i * 3 + a] / 65535) * m.box.ext[a];
              return o;
            },
            0.011,
          ),
          sphere: g.boundingSphere,
        }),
        dm,
      );
    scene.add((this.mesh = mesh));
    casters.add((this.d = dp));
    dp.layers.set(CAST.clearing);
    // only the shadow has a head: plain, with the hair knotted
    const hd = new THREE.SphereGeometry(1, 20, 14),
      sdm = depthOnly({
        vs: `void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
      });
    this.head = [
      [0, 0.8, 0.02, 0.078, 0.112, 0.098],
      [0, 0.925, 0.045, 0.034, 0.03, 0.034],
      [0, 0.66, 0.02, 0.055, 0.1, 0.055],
    ].map(([x, y, z, a, b, c]) => {
      const q = new THREE.Mesh(hd, sdm);
      q.userData.at = v(x, y, z).add(SIT);
      q.scale.set(a, b, c);
      q.layers.set(CAST.clearing);
      casters.add(q);
      return q;
    });
    this.left = new Arm(H, handTx, [1, 0.165], true).add(scene, casters);
    this.left.worn = true;
    this.left.fingers('under', null, 0, 1);
    this.breath = 0;
    this.seat(scene, casters);
    this.visible = false;
  }
  set visible(b) {
    this.vis = this.mesh.visible = this.d.visible = this.left.visible = b;
    this.head.forEach((h) => (h.visible = b));
  }
  get visible() {
    return this.vis;
  }
  update() {
    if (!this.vis) return;
    const at = (x, y, z) => v(x, y, z).add(SIT),
      L = this.left,
      R = this.right;
    L.solve(
      at(-0.1075, 0.2081 + this.breath * 0.002, -0.0601),
      L.aim(v(0.905, -0.265, -0.332), v(0.23, 0.963, -0.143)),
      at(-0.237, 0.505, 0.077),
      at(-0.267, 0.213, 0.1375),
    );
    this.U.uBr.value = this.breath;
    // the shoulder goes where the upper arm has gone since the body was made
    this.arm.compose(R.p[0].clone().sub(SIT), R.q[0], v(1, 1, 1)).multiply(this.rest);
    for (const h of this.head) h.position.copy(h.userData.at).addScaledVector(this.lean, 1.3);
  }
  seat(scene, casters) {
    const n = Math.round(1700 * Math.max(0.5, quality.grass)),
      g = new THREE.InstancedBufferGeometry(),
      S = 7,
      P = [],
      I = [];
    for (let i = 0; i <= S; i++) {
      P.push(-1, i / S, 0, 1, i / S, 0);
      if (i < S) {
        const a = i * 2;
        I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    const A = new Float32Array(n * 4),
      B = new Float32Array(n * 4);
    let s = 11;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const lay = i / n,
        rr = Math.sqrt(r()) * 0.46,
        th = r() * 6.283,
        x = Math.cos(th) * rr * 1.05,
        z = Math.sin(th) * rr * 0.92,
        w = (i % 3 == 0 ? 1.45 : i % 3 == 1 ? 0.1 : r() * 3.14) + (r() - 0.5) * 0.5,
        l = 0.24 + r() * 0.3;
      A.set(
        [
          SIT.x + x - Math.cos(w) * l * 0.5,
          lay * 0.036 * (1 - (0.6 * rr) / 0.46),
          SIT.z - 0.04 + z - Math.sin(w) * l * 0.5,
          l,
        ],
        i * 4,
      );
      B.set([w, (r() - 0.5) * 0.9, r(), 0.01 + r() * 0.02], i * 4);
    }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4));
    g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4));
    g.instanceCount = n;
    g.boundingSphere = new THREE.Sphere(SIT, 1.2);
    const bl = /* glsl */ `
      in vec4 aA, aB;
      uniform float uGY;
      void bl(out vec3 p, out vec3 n) {
        float t = position.y, b = aB.y * t * aA.w * .5, w = aB.x + aB.y * t;
        vec2 d = vec2(cos(aB.x), sin(aB.x)), e = vec2(-d.y, d.x);
        p = vec3(aA.x, uGY + .004 + aA.y + sin(t * 3.14159) * aB.w
          + .006 * sin(t * 9. + aB.z * 30.), aA.z);
        p.xz += d * t * aA.w + e * b * t;
        vec2 sd = vec2(-sin(w), cos(w));
        float hw = .0019 * (1. - pow(t, 3.)) + .0002;
        p.xz += sd * position.x * hw;
        p.y += position.x * hw * (aB.z - .5) * 1.2;
        n = normalize(vec3(sd.x * (aB.z - .5) * -1.4, 1., sd.y * (aB.z - .5) * -1.4));
      }
    `,
      gu = { uGY: { value: SIT.y - 0.035 } };
    const m = new THREE.Mesh(
        g,
        lit({
          side: THREE.DoubleSide,
          uniforms: gu,
          vs:
            bl +
            `
              out vec3 vP, vN;
              out vec3 vC;
              void main() {
                bl(vP, vN);
                vC = vec3(aB.z, position.y, aA.y / .036);
                gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
              }
            `,
          fs: /* glsl */ `
            in vec3 vP, vN, vC;
            void main() {
              vec3 n = normalize(vN);
              vec3 c = mix(vec3(.30, .285, .105), vec3(.42, .335, .165), vC.x) * (.75 + .35 * vC.y);
              c *= mix(.42, 1., smoothstep(0., .8, vC.z));
              Surf s = Surf(vP, n, n, c, c * .25, .62, .04, 1., mix(.5, 1., vC.z), .1);
              emit(shade(s, gl_FragCoord.xy), n, .15);
            }
          `,
        }),
      ),
      d = new THREE.Mesh(
        g,
        depthOnly({
          uniforms: gu,
          vs:
            bl +
            `void main(){vec3 p,n;bl(p,n);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        }),
      );
    scene.add(m);
    casters.add(d);
    d.layers.set(CAST.near);
    this.mat = m;
  }
}
