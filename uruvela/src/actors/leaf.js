// The one leaf: green, yellow, brown, lace, dust.
import * as THREE from 'three';
import { G, lit, depthOnly, glow, CAST } from '../engine/renderer.js';
import { LEAFUV } from '../world/tree.js';
export const LEAF = 0.108; // metres per leaf unit
const VS =
  LEAFUV +
  /* glsl */ `
    in float aStalk;
    uniform mat4 uM;
    uniform float uLife, uFlut;
    out vec3 vP, vN;
    out vec2 vU, vL;
    out float vK;
    vec3 shape(vec2 p) {
      float dry = smoothstep(.9, 2.4, uLife), x = abs(p.x);
      float cv = mix(.20, .62, dry);
      vec3 q = vec3(p.x * (1. - .22 * dry * x * 2.), p.y,
        x * cv * (1. + .5 * sin(p.y * 4. + sign(p.x))) - mix(.10, .30, dry) * p.y * p.y * .8);
      q.z += dry * .055 * sin(p.x * 17. + p.y * 9.) * x * 2.
        + dry * .045 * sin(p.y * 13. - p.x * 7.) + uFlut * sin(uTime * 9. + p.y * 3. + p.x * 4.)
        * .05 * (.3 + p.y);
      return q;
    }
    void main() {
      vK = aStalk;
      vec3 q, n;
      if (aStalk > .5) {
        float s = -position.y;
        q = position;
        q.z += .035 * sin(s * 2.4);
        q.x += .02 * s * s;
        n = normalize(vec3(normal.xy, normal.z + 1e-4));
      } else {
        q = shape(position.xy);
        float e = .012;
        vec3 a = shape(position.xy + vec2(e, 0)) - q, b = shape(position.xy + vec2(0, e)) - q;
        n = normalize(cross(a, b));
      }
      vP = (uM * vec4(q, 1.)).xyz;
      vN = normalize(mat3(uM) * n);
      vU = leafUV(position.xy);
      vL = position.xy;
      gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
    }
  `;
const CUT = /* glsl */ `
  uniform float uLife;
  uniform sampler2D tX;
  in vec2 vU, vL;
  in float vK;
  float gone(vec3 D) {
    if (vK > .5) return smoothstep(3.55, 4.0, uLife) - h12(floor(vL * vec2(60., 34.))) * .999;
    float v = smoothstep(.12, .30, D.g);
    float lam = (uLife - 2.05) * 1.05 - D.b * .55 - .12;
    float net = (uLife - 3.15) * 1.25 - D.b * .45 - smoothstep(.25, .95, D.g) * .30;
    return mix(lam, net, v);
  }
`;
export class Leaf {
  constructor(hero, tx) {
    const n = hero.P.length / 2,
      seg = 14,
      ring = 6,
      len = 0.8,
      P = [],
      N = [],
      S = [],
      I = [...hero.I];
    for (let i = 0; i < n; i++) {
      P.push(hero.P[i * 2], hero.P[i * 2 + 1], 0);
      N.push(0, 0, 1);
      S.push(0);
    }
    for (let i = 0; i <= seg; i++)
      for (let j = 0; j < ring; j++) {
        const s = i / seg,
          a = (j / ring) * 6.2832,
          r = 0.0105 * (1 + 0.7 * Math.pow(s, 6) + 0.3 * Math.pow(1 - s, 8));
        P.push(Math.cos(a) * r, 0.03 - s * len, Math.sin(a) * r);
        N.push(Math.cos(a), 0, Math.sin(a));
        S.push(1);
        if (i < seg) {
          const p = n + i * ring + j,
            q = n + i * ring + ((j + 1) % ring);
          I.push(p, q, p + ring, q, q + ring, p + ring);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('aStalk', new THREE.Float32BufferAttribute(S, 1));
    g.setIndex(I);
    this.M = new THREE.Matrix4();
    this.U = {
      uM: { value: this.M },
      uLife: { value: 0 },
      uFlut: { value: 0 },
      tF: { value: tx.leafF },
      tT: { value: tx.leafT },
      tD: { value: tx.leafD },
      tX: { value: tx.leafX },
    };
    this.mesh = new THREE.Mesh(
      g,
      lit({
        uniforms: this.U,
        side: THREE.DoubleSide,
        vs: VS,
        fs:
          CUT +
          /* glsl */ `
            in vec3 vP, vN;
            uniform sampler2D tF, tT, tD;
            void main() {
              vec3 D = texture(tX, vU).rgb;
              float g = gone(D);
              if (g > 0.) discard;
              vec3 n = normalize(vN), V = normalize(uCam - vP);
              float fc = dot(n, V) < 0. ? -1. : 1.;
              n *= fc;
              float L = uLife, v = smoothstep(.10, .32, D.g);
              vec3 al, tr;
              if (vK > .5) {
                al = mix(vec3(.34, .36, .12), vec3(.17, .10, .05), smoothstep(.8, 2.2, L));
                tr = al * .25;
              } else {
                vec3 f = pow(texture(tF, vU).rgb, vec3(2.2)),
                  t = pow(texture(tT, vU).rgb, vec3(2.2)), d = pow(texture(tD, vU).rgb, vec3(2.2));
                if (fc < 0.) f = mix(f, vec3(dot(f, LUM)) * vec3(1.1, 1.15, .9), .3) * 1.15;
                float e = sat(abs(vL.x) * 1.5 + max(vL.y - .7, 0.) * .9),
                  y = smoothstep(0., 1., sat(L * 1.55 - D.b * .55 - (1. - e) * .35 - v * .35)),
                  b = smoothstep(0., 1., sat((L - 1.) * 1.5 - D.b * .5 - (1. - e) * .25 + v * .1));
                float lf = dot(f, LUM);
                vec3 yel = vec3(.62, .40, .045) * (.35 + lf * 4.6), yt = vec3(1.05, .60, .05)
                  * (.45 + .65 * dot(t, LUM));
                al = mix(mix(f, yel, y), d * .95, b);
                tr = mix(mix(t * vec3(.95, 1.05, .8), yt, y), d * vec3(1.9, 1.15, .55), b);
                tr *= mix(1., .42, v * (1. - .3 * b));
                float rim = smoothstep(-.10, 0., g);
                al *= 1. - .55 * rim * step(2., L);
                vec2 px = vec2(1. / 1024., 1. / 1536.) * 1.5;
                float hx = texture(tX, vU + vec2(px.x, 0)).r - texture(tX, vU - vec2(px.x, 0)).r,
                  hy = texture(tX, vU + vec2(0, px.y)).r - texture(tX, vU - vec2(0, px.y)).r;
                vec3 T = normalize(dFdx(vP) * dFdy(vU).y - dFdy(vP) * dFdx(vU).y + 1e-6),
                  B = cross(n, T);
                n = normalize(n - (T * hx + B * hy) * fc * .9);
              }
              Surf s = Surf(vP, n, normalize(vN) * fc, al,
                tr * mix(1., .55, smoothstep(1.6, 2.6, L)), mix(.42, .72, smoothstep(.6, 2., L)),
                .045, 1., 1., .12);
              vec4 k = shade(s, gl_FragCoord.xy);
              emit(k, n, .7);
            }
          `,
      }),
    );
    this.depth = new THREE.Mesh(
      g,
      depthOnly({
        uniforms: this.U,
        vs: VS,
        fs: CUT + `void main(){if(gone(texture(tX,vU).rgb)>0.)discard;}`,
      }),
    );
    this.mesh.frustumCulled = this.depth.frustumCulled = false;
    this.visible = false;
  }
  add(scene, casters) {
    scene.add(this.mesh);
    casters.add(this.depth);
    this.depth.layers.set(CAST.near);
    return this;
  }
  set visible(b) {
    this.mesh.visible = this.depth.visible = b;
  }
  get visible() {
    return this.mesh.visible;
  }
  // base of the blade at p, tip toward `tip`, upper face toward `face`
  place(p, tip, face, scale = LEAF) {
    const y = tip.clone().normalize(),
      z = face.clone().addScaledVector(y, -face.dot(y)).normalize(),
      x = y.clone().cross(z);
    this.M.makeBasis(
      x.multiplyScalar(scale),
      y.multiplyScalar(scale),
      z.multiplyScalar(scale),
    ).setPosition(p);
  }
}

// what the leaf becomes: flecks that keep its shape for a moment, then belong to the wind
export class Dust {
  constructor(air) {
    this.N = 260;
    this.i = 0;
    this.acc = 0;
    this.s = Array.from({ length: this.N }, () => ({
      p: new THREE.Vector3(),
      v: new THREE.Vector3(),
      l: 0,
      m: 1,
      r: 1,
    }));
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3),
    );
    g.setIndex([0, 1, 2, 1, 3, 2]);
    this.a = new Float32Array(this.N * 4);
    this.b = new Float32Array(this.N);
    g.setAttribute('aA', (this.at = new THREE.InstancedBufferAttribute(this.a, 4)));
    g.setAttribute('aL', (this.bt = new THREE.InstancedBufferAttribute(this.b, 1)));
    g.instanceCount = this.N;
    this.mesh = new THREE.Mesh(
      g,
      glow({
        vs: /* glsl */ `
          in vec4 aA;
          in float aL;
          out vec2 vU;
          out vec3 vP;
          out float vA, vB, vD, vS;
          void main() {
            vP = aA.xyz;
            vec4 v = viewMatrix * vec4(aA.xyz, 1.);
            float w = aA.w * 61. + uTime * (3. + 5. * fract(aA.w * 17.)), z = -v.z,
              a = max(.0007 + .0016 * fract(aA.w * 7.3), z * .0008), b = smear(z), r = a + b,
              c = cos(w), s = sin(w);
            vB = b / r;
            vD = a / r;
            vS = aA.w * 40.;
            vec2 q = mat2(c, -s, s, c)
              * (position.xy * vec2(1., mix(.35 + .6 * abs(sin(w * 1.3)), 1., vB)));
            v.xy += q * r;
            vU = position.xy;
            vA = aL;
            gl_Position = aL <= 0. ? vec4(2) : projectionMatrix * v;
          }
        `,
        fs: /* glsl */ `
          in vec2 vU;
          in vec3 vP;
          in float vA, vB, vD, vS;
          void main() {
            float q = atan(vU.y, vU.x), torn = .66 + .2 * sin(q * 2. + vS) + .14 * sin(q * 5. - vS * 3.),
              r = length(vU) / mix(torn, 1., vB);
            if (r > 1.) discard;
            float m = dot(normalize(vP - uCam), uSunDir);
            vec3 c = vec3(.42, .25, .11)
              * (shE(vec3(0, 1, 0)) * .55 + uSunCol * (.10 + .9 * pow(sat(m), 6.)));
            float a = smoothstep(0., .25, vA) * (1. - smoothstep(.75, 1., r)) * vD * vD;
            oCol = vec4(c * a, a * .9);
          }
        `,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    air.add(this.mesh);
  }
  shed(M, n) {
    this.acc += n;
    while (this.acc > 1) {
      this.acc--;
      const s = this.s[(this.i = (this.i + 1) % this.N)],
        y = Math.random() * 0.95,
        x = (Math.random() - 0.5) * 0.95 * Math.sqrt(Math.max(0, 1 - y)) * (y < 0.1 ? 0.6 : 1);
      s.p.set(x, y, Math.abs(x) * 0.2).applyMatrix4(M);
      s.v.set(
        (Math.random() - 0.5) * 0.06,
        0.02 + Math.random() * 0.07,
        (Math.random() - 0.5) * 0.06,
      );
      s.m = s.l = 1.6 + Math.random() * 2.8;
      s.r = Math.random();
    }
    this.mesh.visible = true;
  }
  clear() {
    for (const s of this.s) s.l = 0;
    this.mesh.visible = false;
  }
  update(dt) {
    if (!this.mesh.visible) return;
    const W = G.uWind.value,
      t = G.uTime.value;
    let any = false;
    this.s.forEach((s, i) => {
      if (s.l > 0) {
        any = true;
        s.l -= dt;
        const a = s.m - s.l,
          k = Math.min(1, a * 0.7);
        s.v.x += dt * k * (W.x * 0.3 + 0.45 * Math.sin(t * 1.7 + s.r * 40 + s.p.y * 9));
        s.v.z += dt * k * (W.y * 0.3 + 0.45 * Math.cos(t * 1.4 + s.r * 60 + s.p.x * 9));
        s.v.y += dt * (0.05 - 0.12 * a * 0.3);
        s.v.multiplyScalar(1 - dt * 0.9);
        s.p.addScaledVector(s.v, dt);
      }
      this.a.set([s.p.x, s.p.y, s.p.z, s.r], i * 4);
      this.b[i] = Math.max(0, s.l / s.m);
    });
    this.at.needsUpdate = this.bt.needsUpdate = true;
    if (!any) this.mesh.visible = false;
  }
}
