// The pippala: fluted trunk and buttresses, and every leaf as geometry on its own long, restless stalk.
import * as THREE from 'three';
import { G, lit, depthOnly, quality, CAST } from '../engine/renderer.js';
import { split, merge, part } from '../engine/blocks.js';
const S = THREE.Sphere,
  v3 = (a) => new THREE.Vector3(...a);
export const LEAFUV = `vec2 leafUV(vec2 p){return vec2((p.x+.505)/1.01,(1.485-p.y)/1.55);}`;

export function buildTree(T, tx, scene, casters) {
  const { meta } = T,
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(T.p, 3, true));
  g.setAttribute('aN', new THREE.BufferAttribute(T.n, 2, true));
  g.setAttribute('aL', new THREE.BufferAttribute(T.l, 2, true));
  const U = {
    uLo: { value: v3(meta.p.lo) },
    uEx: { value: v3(meta.p.ext) },
    tD: { value: tx.barkD },
    tN: { value: tx.barkN },
    tE: { value: tx.bark2D },
  };
  const sway = /* glsl */ `
    uniform vec3 uLo, uEx;
    vec3 sway(vec3 p) {
      float h = max(p.y - 3., 0.) + max(length(p.xz) - 2., 0.) * .6;
      float g = gust(p.xz) * uWind.z;
      p.xz += uWind.xy * h * h * .0009 * g * (.6 + .4 * sin(uTime * .9 + p.x * .3));
      p.y += sin(uTime * 1.3 + p.x * .7 + p.z * .5) * .0016 * h * g;
      return p;
    }
  `;
  const wm = lit({
    uniforms: U,
    vs:
      sway +
      /* glsl */ `
        in vec2 aN, aL;
        out vec3 vP, vN, vO;
        out vec2 vL;
        void main() {
          vec3 n = vec3(aN, 1. - abs(aN.x) - abs(aN.y));
          float t = max(-n.z, 0.);
          n.xy += vec2(n.x >= 0. ? -t : t, n.y >= 0. ? -t : t);
          vO = position * uEx + uLo;
          vP = sway(vO);
          vN = normalize(n);
          vL = aL;
          gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
        }
      `,
    fs: /* glsl */ `
      in vec3 vP, vN, vO;
      in vec2 vL;
      uniform sampler2D tD, tN, tE;
      void main() {
        vec3 n = normalize(vN);
        float r = length(vO.xz);
        vec3 b = pow(abs(n), vec3(5.));
        b /= b.x + b.y + b.z;
        float sc = 1.15;
        vec2 a = vec2(vO.z, -vO.y) / sc, c = vec2(vO.x, -vO.y) / sc, d = vO.xz / sc;
        if (r > 3.4 || vO.y > 5.) {
          a = a.yx * 1.5;
          c = c.yx * 1.5;
        }
        vec3 al = vec3(0), nx = vec3(0);
        float h = 0.;
#define TRI(W,UV,AX) if(W>.02){vec3 q=pow(texture(tD,UV).rgb,vec3(2.2)),m=texture(tN,UV).xyz;vec3 q2=pow(texture(tE,UV*.31+.2).rgb,vec3(2.2));al+=W*mix(q,q*(q2/.066),.45);h+=W*m.z;vec2 w=m.xy*2.-1.;nx+=W*(AX);}
        TRI(b.x, a, vec3(0., w.y, w.x)) TRI(b.z, c, vec3(w.x, w.y, 0.)) TRI(b.y, d,
          vec3(w.x, 0., -w.y)) vec3 N = normalize(n + nx * 1.05);
        float mac = texture(uNoise, vec2(vO.x + vO.z, vO.y) * .09).r,
          li = texture(uNoise, vec2(vO.x - vO.z, vO.y) * .33 + .4).g;
        al *= mix(vec3(.60, .59, .60), vec3(.98, .90, .80), mac) * .86;
        al = mix(al, vec3(.27, .28, .22) * (.6 + .6 * h), smoothstep(.60, .78, li) * .55
          * smoothstep(.2, .7, vL.y));
        al *= mix(.42, 1., smoothstep(.0, .9, vL.y));
        al *= mix(vec3(.62, .54, .46), vec3(1), smoothstep(-.05, .5, vO.y - .12 + mac * .3));
        Surf s = Surf(vP, N, n, al, vec3(0), .86, .035, vL.x, vL.y * mix(.55, 1., h), .0);
        vec4 k = shade(s, gl_FragCoord.xy);
        k.rgb = fwdFog(k.rgb, vP);
        emit(k, N, 0.);
      }
    `,
  });
  const wd = depthOnly({
    uniforms: U,
    vs:
      sway +
      `void main(){gl_Position=projectionMatrix*viewMatrix*vec4(sway(position*uEx+uLo),1.);}`,
  });
  // trunk and limbs in full close by and coarser from afar; twigs, a finger thick, only where they can be seen
  const P = T.p,
    at = (i, o) => {
      for (let a = 0; a < 3; a++) o[a] = (P[i * 3 + a] / 65535) * meta.p.ext[a] + meta.p.lo[a];
      return o;
    },
    A = [0, 0, 0],
    B = [0, 0, 0],
    d2 = (i, j) => {
      at(i, A);
      at(j, B);
      return (A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2 + (A[2] - B[2]) ** 2;
    },
    core = (meta.parts[0] + meta.parts[1] + meta.parts[2]) * 3,
    limb = [],
    twig = [];
  for (let t = core; t < T.i.length; t += 3) {
    const [a, b, c] = [T.i[t], T.i[t + 1], T.i[t + 2]];
    (Math.min(d2(a, b), d2(b, c), d2(c, a)) > 0.0004 ? limb : twig).push(a, b, c);
  }
  const FAR = 22,
    trunk = T.i.subarray(0, core),
    whole = (index) => ({ index, sphere: new S(new THREE.Vector3(0, 7, 0), 20) }),
    seen = [],
    close = () => Math.hypot(G.uCam.value.x, G.uCam.value.z) < FAR;
  const put = (blocks, show, layer) => {
    for (const b of blocks) {
      const q = part(g, b),
        m = new THREE.Mesh(q, wm),
        d = new THREE.Mesh(q, wd);
      q.boundingSphere.radius += 0.4;
      scene.add(m);
      if (layer != null) {
        d.layers.set(layer);
        casters.add(d);
      }
      if (show)
        seen.push(() => {
          m.visible = show(q.boundingSphere);
        });
    }
  };
  const thin = quality.name == 'low';
  put(split(trunk, at, 2), close, thin ? null : CAST.near);
  put([whole(merge(trunk, at, 0.06))], () => !close(), thin ? 0 : CAST.far);
  put([whole(new Uint32Array(limb))], null, 0);
  put(split(twig, at, 5), (s) => s.center.distanceTo(G.uCam.value) < FAR, thin ? null : CAST.near);

  // leaves: random order, so a prefix is an even thinning
  const n = T.lp.length / 3,
    o = new Uint32Array(n);
  let seed = 7;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < n; i++) o[i] = i;
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1)),
      t = o[i];
    o[i] = o[j];
    o[j] = t;
  }
  const lo = meta.lp.lo,
    ex = meta.lp.ext,
    near = [],
    far = [];
  for (const i of o) {
    const x = (T.lp[i * 3] / 65535) * ex[0] + lo[0] + 0.7,
      y = (T.lp[i * 3 + 1] / 65535) * ex[1] + lo[1] - 1.3,
      z = (T.lp[i * 3 + 2] / 65535) * ex[2] + lo[2] + 4.2;
    (x * x + y * y + z * z < 26 ? near : far).push(i);
  }
  const LU = {
    uLo: { value: v3(lo) },
    uEx: { value: v3(ex) },
    tF: { value: tx.leafF },
    tT: { value: tx.leafT },
    uBig: { value: 1 },
  };
  const LV =
    LEAFUV +
    /* glsl */ `
      in vec3 aP;
      in vec4 aQ;
      in float aS, aV;
      uniform vec3 uLo, uEx;
      uniform float uBig;
      void leaf(out vec3 wp, out vec3 wn, out float rn) {
        vec3 b = aP * uEx + uLo;
        rn = h12(b.xz * 37. + b.y);
        vec4 q = normalize(aQ);
        float s = aS * .25 * uBig, g = gust(b.xz);
        vec2 p = position.xy;
        float x = abs(p.x), cv = .22 + .3 * rn;
        vec3 l = vec3(p.x, p.y, x * cv - .16 * p.y * p.y);
        vec3 n = normalize(vec3(-sign(p.x) * cv * smoothstep(0., .12, x), .32 * p.y, 1.));
        float w = uWind.z * (.25 + 1.1 * g), f = 5.5 + 4. * rn, ph = rn * 40. + b.y * 2.;
        float a = sin(uTime * f + ph) * .62 * w + sin(uTime * f * .43 + ph * 1.7) * .3 * w,
          c = sin(uTime * f * .61 + ph * 2.3) * .34 * w + .35 * g * uWind.z;
        mat2 A = rot2(a), C = rot2(c);
        l.xz = A * l.xz;
        n.xz = A * n.xz;
        l.yz = C * l.yz;
        n.yz = C * n.yz;
        wp = b + qrot(q, l * s);
        wn = qrot(q, n);
        float h = max(b.y - 3., 0.) + max(length(b.xz) - 2., 0.) * .6;
        wp.xz += uWind.xy * h * h * .0009 * g * uWind.z * (.6 + .4 * sin(uTime * .9 + b.x * .3));
        wp.y += sin(uTime * 1.3 + b.x * .7 + b.z * .5) * .0016 * h * g * uWind.z;
      }
    `;
  const LF = /* glsl */ `
    in vec3 vP, vN;
    in vec2 vU;
    in float vR, vV;
    uniform sampler2D tF, tT;
    void main() {
      vec3 n = normalize(vN), V = normalize(uCam - vP);
      float fc = dot(n, V) < 0. ? -1. : 1.;
      n *= fc;
      vec3 al = pow(texture(tF, vU).rgb, vec3(2.2)), tr = pow(texture(tT, vU).rgb, vec3(2.2));
      if (fc < 0.) al = mix(al, vec3(dot(al, LUM)) * vec3(1.1, 1.15, .9), .35) * 1.12;
      float young = smoothstep(.86, .95, vR), y2 = fract(vR * 13.7);
      al *= mix(vec3(.72, .80, .75), vec3(1.12, 1.06, .85), y2);
      tr *= mix(vec3(.75, .85, .7), vec3(1.15, 1.05, .9), y2);
      al = mix(al, al.ggg * vec3(1.35, .72, .42), young * .8);
      tr = mix(tr, tr.ggg * vec3(1.25, .55, .22), young * .8);
      float vis = sat(vV); // on a leaf seen edge-on it can run out of its range
      Surf s = Surf(vP, n, n, al * .95, tr * .62, .46, .045, vis, mix(.55, 1., vis), .15);
      vec4 k = shade(s, gl_FragCoord.xy);
      k.rgb = fwdFog(k.rgb, vP);
      emit(k, n, .12);
    }
  `;
  const mk = (list, P, I, keep) => {
    const m = Math.floor(list.length * keep),
      gg = new THREE.InstancedBufferGeometry(),
      nv = P.length / 2,
      pos = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) {
      pos[i * 3] = P[i * 2];
      pos[i * 3 + 1] = P[i * 2 + 1];
    }
    gg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    gg.setIndex(new THREE.BufferAttribute(I, 1));
    const p = new Uint16Array(m * 3),
      q = new Int8Array(m * 4),
      s = new Uint8Array(m),
      v = new Uint8Array(m);
    for (let j = 0; j < m; j++) {
      const i = list[j];
      for (let c = 0; c < 3; c++) p[j * 3 + c] = T.lp[i * 3 + c];
      for (let c = 0; c < 4; c++) q[j * 4 + c] = T.lq[i * 4 + c];
      s[j] = T.ls[i];
      v[j] = T.lv[i];
    }
    const at = (k, a, c) => gg.setAttribute(k, new THREE.InstancedBufferAttribute(a, c, true));
    at('aP', p, 3);
    at('aQ', q, 4);
    at('aS', s, 1);
    at('aV', v, 1);
    gg.instanceCount = gg.full = m;
    const B = new THREE.Box3(),
      t = new THREE.Vector3();
    for (let j = 0; j < m; j++)
      B.expandByPoint(
        t.set(
          (p[j * 3] / 65535) * ex[0] + lo[0],
          (p[j * 3 + 1] / 65535) * ex[1] + lo[1],
          (p[j * 3 + 2] / 65535) * ex[2] + lo[2],
        ),
      );
    gg.boundingSphere = B.getBoundingSphere(new S());
    gg.boundingSphere.radius += 0.5;
    return gg;
  };
  // the crown in blocks, so what is out of view is never drawn; shadows farther out make do with fewer, larger leaves
  const cells = new Map();
  for (const i of far) {
    const c = [0, 1, 2]
      .map((a) => Math.floor(((T.lp[i * 3 + a] / 65535) * ex[a] + lo[a]) / (a == 1 ? 6 : 6.5)))
      .join();
    (cells.get(c) || cells.set(c, []).get(c)).push(i);
  }
  const k = quality.leaves,
    big = 1 / Math.sqrt(k) ** 0.9,
    lm = lit({
      uniforms: { ...LU, uBig: { value: big } },
      side: THREE.DoubleSide,
      vs:
        LV +
        `
          out vec3 vP, vN;
          out vec2 vU;
          out float vR, vV;
          void main() {
            leaf(vP, vN, vR);
            vU = leafUV(position.xy);
            vV = aV;
            gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
          }
        `,
      fs: LF,
    });
  const ld = depthOnly({
    uniforms: { ...LU, uBig: { value: big * 1.25 } },
    vs:
      LV +
      `
        void main() {
          vec3 a, b;
          float r;
          leaf(a, b, r);
          gl_Position = projectionMatrix * viewMatrix * vec4(a, 1.);
        }
      `,
  });
  const lnm = lm.clone();
  lnm.uniforms = { ...lm.uniforms, uBig: { value: 1 } };
  const lnd = ld.clone();
  lnd.uniforms = { ...ld.uniforms, uBig: { value: 1 } };
  const gn = mk(near, T.nearP, T.nearI, 1);
  scene.add(new THREE.Mesh(gn, lnm));
  casters.add(new THREE.Mesh(gn, lnd));
  const LOD = [
    [0.62, 1.25],
    [0.36, 1.6],
    [0.22, 2.0],
  ];
  for (const list of cells.values()) {
    const gg = mk(list, T.farP, T.farI, k),
      d = new THREE.Mesh(gg, ld);
    d.onBeforeRender = (r, sc, cam) => {
      const [f, z] = LOD[cam.cascade ?? 0];
      gg.instanceCount = Math.ceil(gg.full * f);
      ld.uniforms.uBig.value = big * z;
    };
    d.onAfterRender = () => {
      gg.instanceCount = gg.full;
    };
    scene.add(new THREE.Mesh(gg, lm));
    casters.add(d);
  }
  return {
    update() {
      for (const f of seen) f();
    },
    hero: { P: T.heroP, I: T.heroI },
  };
}
