// The fire: burns on what it is fed. Flames from a simulated flipbook, glowing sticks, sparks, and the light that throws giants on the mist.
import * as THREE from 'three';
import { G, lit, depthOnly, glow, quality, CAST } from '../engine/renderer.js';
import { stick, blank, toGeo, weeds, LAMP } from '../world/sticks.js';
import { height, SEAT } from '../world/terrain.js';
const V3 = THREE.Vector3,
  rnd = (a = 0, b = 1) => a + Math.random() * (b - a),
  ss = (a, b, x) => {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
export const FIRE = new V3(SEAT.x + 0.02, 0, SEAT.z - 1.32);
FIRE.y = height(FIRE.x, FIRE.z);
export const woodMat = (tx, o = {}) =>
  lit({
    side: o.side ?? THREE.FrontSide,
    uniforms: {
      tB: { value: tx.barkD },
      uGlow: { value: 0 },
      uChar: { value: 1 },
      uTintW: { value: new V3(...(o.tint || [0.35, 0.268, 0.2])) },
      uCtr: { value: FIRE },
      ...o.u,
    },
    defines: o.defines || {},
    vs: /* glsl */ `
      in vec3 aU;
      out vec3 vP, vN, vU;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.);
#ifdef WEED
        float s = max(position.y, 0.);
        w.xz += uWind.xy * s * s * (.10 * uWind.z * (1. + gust(w.xz)))
          * (1. + .5 * sin(uTime * 4. + w.x * 9.));
#endif
        vP = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        vU = aU;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fs: /* glsl */ `
      in vec3 vP, vN, vU;
      uniform sampler2D tB;
      uniform float uGlow, uChar;
      uniform vec3 uTintW, uCtr;
      void main() {
        vec3 n = normalize(vN);
        vec3 b = pow(texture(tB, vec2(vU.x * 1., vU.y * .22)).rgb, vec3(2.2)) * uTintW * 1.5;
        float d = length(vP.xz - uCtr.xz), q = texture(uNoise, vP.xz * 3.1 + vP.y * 2.).r;
        float ch = uChar * (1. - smoothstep(.13, .27, d + (q - .5) * .10));
        float cr = texture(uNoise, vec2(vU.x * 1.3 + vP.x * 4., vU.y * .55)).g;
#ifdef WEED
        // each blade its own shade; brown and dim down in the tuft
        b *= mix(.62, 1.28, fract(floor(vU.x + .01) * .618))
          * mix(vec3(.40, .34, .28), vec3(1), smoothstep(-.005, .075, vP.y - uCtr.y));
#else
        b *= .45 + 1.1 * texture(uNoise, vec2(vU.x * .6, vU.y * 1.9)).b; // weathered in streaks
#endif
        b = mix(b, vec3(.012, .011, .011) + .05 * smoothstep(.55, .9, q) * vec3(1, .97, .93), ch);
        Surf s = Surf(vP, n, n, b, vec3(0), .85, .035, 1., mix(1., .45, ch), 0.);
        vec4 k = shade(s, gl_FragCoord.xy);
        float e = ch * uGlow
          * pow(smoothstep(.30, .78, cr * (.72 + .28 * sin(uTime * 1.7 + q * 19.))
          + .16 * (.5 - n.y * .5)), 2.4) * (1.1 - smoothstep(.03, .17, d));
        k.rgb += vec3(1., .17, .022) * e;
        emit(k, n, .25);
      }
    `,
  });

export class Fire {
  constructor(tx, scene, casters, fireCasters, late) {
    this.tx = tx;
    this.fuel = 0.55;
    this.level = 0.55;
    this.on = 0;
    this.t = 0;
    this.embers = 1;
    this.jig = 0;
    this.scene = scene;
    this.casters = casters;
    this.fireCasters = fireCasters;
    // pile
    this.wood = woodMat(tx);
    this.pile = new THREE.Group();
    scene.add(this.pile);
    this.pileD = new THREE.Group();
    casters.add(this.pileD);
    this.dep = depthOnly({
      vs: `void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
    });
    let sd = 3;
    const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 15; i++) {
      const L = 0.26 + 0.22 * R(),
        a = R() * 6.28,
        m = this.piece(toGeo(stick(L, 0.008 + 0.01 * R(), i + 1)));
      const c = new V3(
          FIRE.x + (R() - 0.5) * 0.1,
          FIRE.y + 0.012 + i * 0.006,
          FIRE.z + (R() - 0.5) * 0.1,
        ),
        dir = new V3(Math.cos(a), (R() - 0.35) * 0.22, Math.sin(a));
      this.lay(m, c.addScaledVector(dir, -L * 0.45), dir);
    }
    // flames
    const q = new THREE.InstancedBufferGeometry();
    q.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3),
    );
    q.setIndex([0, 1, 2, 1, 3, 2]);
    this.N = 5;
    this.fA = new Float32Array(this.N * 4);
    this.fB = new Float32Array(this.N * 4);
    q.setAttribute('aA', (this.at = new THREE.InstancedBufferAttribute(this.fA, 4)));
    q.setAttribute('aB', (this.bt = new THREE.InstancedBufferAttribute(this.fB, 4)));
    q.instanceCount = this.N;
    this.phase = Array.from({ length: this.N }, (_, i) => i * 13.7);
    this.flames = new THREE.Mesh(
      q,
      glow({
        uniforms: { tFl: { value: tx.fire }, uK: { value: 1 } },
        vs: /* glsl */ `
          in vec4 aA, aB;
          out vec2 vU;
          out vec4 vB;
          out float vZ;
          void main() {
            vec3 r = normalize(cross(vec3(0, 1, 0), uCam - aA.xyz));
            vec3 p = aA.xyz + r * position.x * aA.w * .667 * sign(aB.y) + vec3(0, 1, 0) * position.y
              * aA.w;
            float h = position.y * position.y * aA.w;
            p.xz += uWind.xy * uWind.z * h * (.16 + .10 * sin(uTime * 2.3 + aA.x * 30.));
            vec4 v = viewMatrix * vec4(p, 1.);
            vZ = -v.z;
            vU = vec2(position.x + .5, 1. - position.y);
            vB = aB;
            gl_Position = projectionMatrix * v;
          }
        `,
        fs: /* glsl */ `
          in vec2 vU;
          in vec4 vB;
          in float vZ;
          uniform sampler2D tFl;
          uniform float uK;
          vec2 fr(float f) {
            f = mod(f, 64.);
            vec2 c = vec2(mod(f, 8.), floor(f / 8.));
            vec2 u = clamp(vU, vec2(.006, .004), vec2(.994, .996));
            return texture(tFl, (c + u) / 8.).rg;
          }
          void main() {
            float f = floor(vB.x), w = vB.x - f;
            vec2 a = mix(fr(f), fr(f + 1.), w);
            float e = pow(a.x, 2.4), h = a.y;
            e *= smoothstep(0., .07, 1. - vU.y);
            float z = textureLod(uHalfZ, gl_FragCoord.xy / uRes, 0.).r;
            e *= smoothstep(-.03, .05, z - vZ + .02);
            vec3 c = mix(vec3(1., .10, .006), vec3(1., .25, .028), smoothstep(.25, .62, h));
            c = mix(c, vec3(1., .42, .095), smoothstep(.12, .8, e) * .85);
            oCol = vec4(c * e * uK * vB.z, sat(e * .55) * vB.z);
          }
        `,
      }),
    );
    this.flames.frustumCulled = false;
    this.flames.renderOrder = 5;
    late.add(this.flames);
    // sparks
    this.S = 90;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3),
    );
    g.setIndex([0, 1, 2, 1, 3, 2]);
    this.sp = Array.from({ length: this.S }, () => ({ p: new V3(), v: new V3(), l: 0, m: 1 }));
    this.sA = new Float32Array(this.S * 4);
    this.sB = new Float32Array(this.S * 3);
    g.setAttribute('aA', (this.sa = new THREE.InstancedBufferAttribute(this.sA, 4)));
    g.setAttribute('aB', (this.sb = new THREE.InstancedBufferAttribute(this.sB, 3)));
    g.instanceCount = this.S;
    this.sparks = new THREE.Mesh(
      g,
      glow({
        uniforms: { uK: { value: 1 } },
        vs: /* glsl */ `
          in vec4 aA;
          in vec3 aB;
          out vec2 vU;
          out float vL;
          void main() {
            vec4 v = viewMatrix * vec4(aA.xyz, 1.);
            vec3 d = mat3(viewMatrix) * aB;
            vec2 dir = length(d.xy) > 1e-4 ? normalize(d.xy) : vec2(0, 1);
            float w = max(.0011, -v.z * .0009), l = w + length(d.xy) * .012;
            v.xy += vec2(dir.y, -dir.x) * position.x * w + dir * position.y * l;
            vU = position.xy;
            vL = aA.w * smoothstep(.45, 1.1, -v.z);
            gl_Position = projectionMatrix * v;
          }
        `,
        fs: /* glsl */ `
          in vec2 vU;
          in float vL;
          uniform float uK;
          void main() {
            float r = dot(vU, vU);
            if (r > 1. || vL <= 0.) discard;
            oCol = vec4(mix(vec3(1., .10, .01), vec3(1., .45, .12), vL) * pow(1. - r, 1.5) * vL
              * uK, 0.);
          }
        `,
      }),
    );
    this.sparks.frustumCulled = false;
    late.add(this.sparks);
    // the weeds between fire and river
    const wg = toGeo(weeds()),
      wm = woodMat(tx, {
        tint: [0.115, 0.088, 0.056],
        defines: { WEED: 1 },
        side: THREE.DoubleSide,
      });
    wm.uniforms.uChar.value = 0;
    this.weeds = wm.uniforms.uTintW.value;
    const wd = depthOnly({
      defines: { WEED: 1 },
      vs: `
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.);
          float s = max(position.y, 0.);
          w.xz += uWind.xy * s * s * (.10 * uWind.z * (1. + gust(w.xz)))
            * (1. + .5 * sin(uTime * 4. + w.x * 9.));
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
    });
    for (const [s, m] of [
      [scene, wm],
      [casters, wd],
      [fireCasters, wd],
    ]) {
      const w = new THREE.Mesh(wg, m);
      w.position.copy(FIRE);
      w.position.y -= 0.01;
      if (s == casters) w.layers.set(CAST.near);
      s.add(w);
    }
    // sheets of mist by the river, lit only by the fire
    const A = [],
      I = [],
      C = 40,
      H = 14,
      rad = quality.name == 'low' ? [15, 21] : [12.5, 15.5, 19, 23];
    rad.forEach((r, k) => {
      const b = A.length / 3;
      for (let j = 0; j <= H; j++)
        for (let i = 0; i <= C; i++) A.push(((i / C) * 2 - 1) * 1.32, j / H, r + k * 0.01);
      for (let j = 0; j < H; j++)
        for (let i = 0; i < C; i++) {
          const a = b + j * (C + 1) + i;
          I.push(a, a + 1, a + C + 1, a + 1, a + C + 2, a + C + 1);
        }
    });
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.Float32BufferAttribute(A, 3));
    mg.setIndex(I);
    this.mist = new THREE.Mesh(
      mg,
      glow({
        side: THREE.DoubleSide,
        uniforms: {
          uK: { value: 0 },
          uDread: { value: 1 },
          uCtr: { value: FIRE },
          uNS: { value: rad.length },
        },
        vs: /* glsl */ `
          uniform vec3 uCtr;
          out vec3 vP;
          out vec3 vQ;
          void main() {
            vec3 p = uCtr
              + vec3(sin(position.x) * position.z, -1.3 + position.y * 11.5, -cos(position.x)
              * position.z);
            vP = p;
            vQ = position;
            gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
          }
        `,
        fs: /* glsl */ `
          in vec3 vP, vQ;
          uniform float uK, uNS, uDread;
          void main() {
            float s = vQ.z * .37;
            vec2 q = vec2(vQ.x * 1.1 * vQ.z * .05 + s, vP.y * .045);
            float n = textureLod(uNoise, q + uTime * vec2(.0060, -.0022) * (1. + uWind.z), 0.).r
              * .62 + textureLod(uNoise, q * 2.7 + s + uTime * vec2(-.009, -.004) * (1. + uWind.z),
              0.).g * .38;
            float n2 = textureLod(uNoise, q * vec2(.7, 1.7) + s * 3. + uTime * vec2(.004, 0.),
              0.).b;
            float d = smoothstep(.34, .80, n + .24 * (1. - vQ.y) - .10 * n2)
              * smoothstep(-.02, .13 + .10 * n2, vQ.y)
              * (1. - smoothstep(.30, .86, vQ.y + (n2 - .5) * .35))
              * (1. - smoothstep(.35, 1., abs(vQ.x) / 1.32 + (n - .5) * .5));
            float z = textureLod(uHalfZ, gl_FragCoord.xy / uRes, 0.).r, e = length(vP - uCam);
            d *= smoothstep(0., 2.5, z - e * .97);
            if (d < .004) discard;
            float sh = fireShadow(vP, ign(gl_FragCoord.xy, uFrame) * 6.283);
            float a = d * .55;
            vec2 od = vec2(vQ.x, vQ.y * 1.5 - .25);
            vec3 c = uFireCol * uFire.w * uK * (.045 + .955 * sh)
              * (.10 + .90 * exp(-dot(od, od) * 3.4)) * (.62 + .76 * n2) * vec3(1., .74, .52);
            oCol = vec4(c * a, a * .62);
          }
        `,
      }),
    );
    this.mist.frustumCulled = false;
    this.mist.renderOrder = 1;
    late.add(this.mist);
    this.visible = false;
  }
  piece(g) {
    const m = new THREE.Mesh(g, this.wood),
      d = new THREE.Mesh(g, this.dep);
    d.layers.set(CAST.near);
    m.userData.d = d;
    return m;
  }
  lay(m, p, dir) {
    m.position.copy(p);
    m.quaternion.setFromUnitVectors(new V3(0, 0, 1), dir.clone().normalize());
    m.userData.d.position.copy(m.position);
    m.userData.d.quaternion.copy(m.quaternion);
    this.pile.add(m);
    this.pileD.add(m.userData.d);
    return m;
  }
  // straw by day; darker beside the fire, where the lamp is an arm's length away
  straw(k) {
    this.weeds.set(0.115 + 0.33 * k, 0.088 + 0.27 * k, 0.056 + 0.15 * k);
  }
  set visible(b) {
    this.vis = b;
  }
  get visible() {
    return this.vis;
  }
  feed(k = 0.34) {
    this.fuel = Math.min(1.7, this.fuel + k);
    this.burst(26);
    this.flare = 1;
  }
  burst(n) {
    for (const s of this.sp) {
      if (n <= 0) break;
      if (s.l <= 0) {
        this.spawn(s, 1.5);
        n--;
      }
    }
  }
  spawn(s, k = 1) {
    s.p.set(FIRE.x + rnd(-0.07, 0.07), FIRE.y + rnd(0.04, 0.14), FIRE.z + rnd(-0.07, 0.07));
    s.v.set(rnd(-0.25, 0.25) * k, rnd(0.8, 1.9) * k ** 0.5, rnd(-0.25, 0.25) * k);
    s.m = s.l = rnd(0.6, 2.2);
  }
  update(dt, expo) {
    this.t += dt;
    const t = this.t,
      W = G.uWind.value;
    this.level +=
      (this.fuel - this.level) * (1 - Math.exp(-dt * (this.fuel > this.level ? 2.2 : 1.1)));
    this.flare = Math.max(0, (this.flare || 0) - dt * 1.4);
    const L = this.level * this.on,
      lit = ss(0.02, 0.16, L),
      nz =
        Math.sin(t * 9.1) * 0.35 +
        Math.sin(t * 15.7 + 1) * 0.25 +
        Math.sin(t * 4.3 + 2) * 0.4 +
        Math.sin(t * 27.1) * 0.15;
    const F = G.uFire.value,
      amp = this.jig * (0.5 + 0.5 * L);
    F.set(
      FIRE.x +
        (Math.sin(t * 7.3) * 0.5 + Math.sin(t * 12.9 + 2) * 0.5) * 0.022 * (1 + 2.2 * amp) +
        W.x * W.z * 0.03,
      FIRE.y + 0.24 + 0.07 * L + nz * 0.012 * (1 + 2 * amp),
      FIRE.z + Math.cos(t * 6.1 + 1) * 0.012 * (1 + 2 * amp),
      lit * (0.07 + 0.34 * L ** 1.2) * (1 + 0.16 * nz + 0.25 * this.flare) +
        this.embers * this.on * 0.01,
    );
    (this.proj ||= new V3()).set(F.x, FIRE.y + LAMP - 0.01 + nz * 0.005 * (1 + 3 * amp), F.z);
    this.flames.visible = this.vis && lit > 0.01;
    this.wood.uniforms.uGlow.value =
      (this.on ? 1 : 0) * this.embers * (2.6 / expo) * (1 + 0.5 * lit);
    this.flames.material.uniforms.uK.value = (15 / expo) * lit;
    this.sparks.material.uniforms.uK.value = 40 / expo;
    this.sparks.visible = this.vis;
    this.mist.visible =
      this.vis && this.on * lit > 0.02 && this.mist.material.uniforms.uK.value > 0;
    for (let i = 0; i < this.N; i++) {
      const k = i / (this.N - 1),
        sz = (0.42 + 0.74 * L) * (1 - 0.3 * k) * (1 + 0.1 * Math.sin(t * (1.7 + i) + i * 2)),
        a = i * 2.4 + 1,
        r = (0.012 + 0.062 * k) * Math.min(1, 0.4 + L);
      this.phase[i] += (dt * 30 * (0.95 + 0.3 * k)) / Math.sqrt(Math.max(sz, 0.2) / 0.55);
      this.fA.set([FIRE.x + Math.cos(a) * r, FIRE.y + 0.012, FIRE.z + Math.sin(a) * r, sz], i * 4);
      this.fB.set(
        [this.phase[i], i % 2 ? 1 : -1, i < 2 || L > 0.28 * (i - 1) ? 0.75 - 0.3 * k : 0, 0],
        i * 4,
      );
    }
    this.at.needsUpdate = this.bt.needsUpdate = true;
    const rate = lit * L * 9 * dt;
    if (this.vis && Math.random() < rate) this.burst(1);
    for (let i = 0; i < this.S; i++) {
      const s = this.sp[i];
      if (s.l > 0) {
        s.l -= dt;
        s.v.y += dt * (0.5 - 0.5 * (s.m - s.l));
        const u = t * 3 + i;
        s.v.x += dt * (Math.sin(u + s.p.y * 6) * 1.6 + W.x * W.z * 2.2);
        s.v.z += dt * (Math.cos(u * 1.3 + s.p.y * 5) * 1.6 + W.y * W.z * 2.2);
        s.v.multiplyScalar(1 - dt * 0.8);
        s.p.addScaledVector(s.v, dt);
        if (s.p.y < FIRE.y) s.l = 0;
      }
      this.sA.set([s.p.x, s.p.y, s.p.z, Math.max(0, s.l / s.m)], i * 4);
      this.sB.set([s.v.x, s.v.y, s.v.z], i * 3);
    }
    this.sa.needsUpdate = this.sb.needsUpdate = true;
  }
}
