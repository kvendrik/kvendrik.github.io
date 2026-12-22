// The frame: soft-shadowed forward pass -> ground-truth AO -> volumetric light -> lens blur -> temporal AA -> bloom -> film grade.
import * as THREE from 'three';
import { COMMON, WIND, SKY, LIGHT, OUT } from './glsl.js';
const { Vector2: V2, Vector3: V3, Vector4: V4, Matrix4: M4 } = THREE;
const T = (v) => ({ value: v });

// Uniforms every material shares by reference.
export const G = {
  uTime: T(0),
  uFrame: T(0),
  uCam: T(new V3()),
  uRes: T(new V2(1, 1)),
  uNoise: T(null),
  uWind: T(new V4(0.8, 0.6, 0.4, 0)),
  uSunDir: T(new V3(0, 1, 0)),
  uSunCol: T(new V3()),
  uSH: T(Array.from({ length: 9 }, () => new V3())),
  uBounce: T(new V3()),
  uSoft: T(0.013),
  uWet: T(0),
  uTouch: T(new V4(0, 0, 0, -1)),
  uPalm: T(new V4()),
  uDawn: T(0),
  uPathK: T(-99),
  uCsm0: T(null),
  uCsm1: T(null),
  uCsm2: T(null),
  uCsmM0: T(new M4()),
  uCsmM1: T(new M4()),
  uCsmM2: T(new M4()),
  uCsmP0: T(new V4()),
  uCsmP1: T(new V4()),
  uCsmP2: T(new V4()),
  uGroundVis: T(null),
  uGroundMap: T(null),
  uFire: T(new V4(0, 0.3, -3.3, 0)),
  uFireCol: T(new V3(1, 0.42, 0.11)),
  uFireMap: T(null),
  uFireM: T(new M4()),
  uSkyA: T(null),
  uSkyB: T(null),
  uLowA: T(null),
  uLowB: T(null),
  uSkyPA: T(new V4()),
  uSkyPB: T(new V4()),
  uSkyMix: T(0),
  uNightTop: T(new V3()),
  uNightHor: T(new V3()),
  uFogP: T(new V4(0.0016, 0.06, 0, 1)),
  uFogSun: T(new V3()),
  uFwdFog: T(0),
  uClipY: T(-1e4),
};
export const quality = {
  name: 'high',
  csm: 2048,
  pb: 8,
  pf: 12,
  vol: 22,
  ao: [3, 5],
  grass: 1,
  leaves: 1,
  litter: 1,
  tex: 2048,
  maxMP: 2.3,
  refl: 0.5,
};
export function setQuality(q) {
  Object.assign(
    quality,
    {
      high: {},
      medium: {
        csm: 1536,
        pb: 6,
        pf: 9,
        vol: 16,
        ao: [2, 4],
        grass: 0.7,
        leaves: 0.8,
        litter: 0.7,
        maxMP: 1.6,
        refl: 0.4,
      },
      low: {
        csm: 1024,
        pb: 4,
        pf: 6,
        vol: 10,
        ao: [1, 4],
        grass: 0.4,
        leaves: 0.5,
        litter: 0.4,
        tex: 1024,
        maxMP: 0.95,
        refl: 0.3,
      },
    }[q],
    { name: q },
  );
}
// which of the three sun shadow maps a caster is drawn into: camera layers, so that the others never touch it
export const CAST = { near: 2, far: 3, last: 4, clearing: 5 },
  MASK = [
    [0, 2, 5],
    [0, 3, 5],
    [0, 3, 4],
  ].map((l) => l.reduce((m, i) => m | (1 << i), 0));
const defs = () => ({ PCSS_B: quality.pb, PCSS_F: quality.pf });

// Lit material. vs must fill: vec3 wp (world position) and any varyings; fs must call emit().
export function lit({ vs, fs, uniforms = {}, defines = {}, side = THREE.FrontSide, ...o }) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    side,
    uniforms: { ...G, ...uniforms },
    defines: { ...defs(), ...defines },
    vertexShader:
      COMMON + WIND + `uniform vec3 uCam;uniform float uFrame;uniform vec4 uFire;\n` + vs,
    fragmentShader: COMMON + WIND + SKY + LIGHT + OUT + fs,
    ...o,
  });
}
export function depthOnly({
  vs,
  fs = 'void main(){}',
  uniforms = {},
  defines = {},
  side = THREE.DoubleSide,
  ...o
}) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    side,
    uniforms: { ...G, ...uniforms },
    defines: { DEPTH: 1, ...defines },
    vertexShader:
      COMMON + WIND + `uniform vec3 uCam;uniform float uFrame;uniform vec4 uFire;\n` + vs,
    fragmentShader: COMMON + fs,
    colorWrite: false,
    ...o,
  });
}
export function glow({ vs, fs, uniforms = {}, defines = {}, ...o }) {
  // drawn over the finished image, HDR
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { ...G, uHalfZ: P.uHalfZ, uLens: P.uLens, uTan: P.uTan, ...uniforms },
    defines: { ...defs(), ...defines },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader:
      COMMON +
      WIND +
      `uniform vec3 uCam;uniform float uFrame;uniform vec4 uFire,uLens;uniform vec2 uRes,uTan;
      // for what floats in the air: how far the lens smears a point at distance z, as a radius in metres there
      float smear(float z){return min(abs(1./uLens.x-1./z)*uLens.y,uLens.z)*4.*uTan.y*z/uRes.y;}\n` +
      vs,
    fragmentShader:
      COMMON +
      WIND +
      SKY +
      LIGHT +
      `uniform sampler2D uHalfZ;uniform vec2 uRes;layout(location=0) out vec4 oCol;\n` +
      fs,
    ...o,
  });
}

const P = {
  // post uniforms
  tCol: T(null),
  tAux: T(null),
  tDepth: T(null),
  tAO: T(null),
  tVol: T(null),
  tHist: T(null),
  tBloom: T(null),
  tDof: T(null),
  tExp: T(null),
  uHalfZ: T(null),
  uPx: T(new V2()),
  uTan: T(new V2()),
  uNF: T(new V2()),
  uVI: T(new M4()),
  uPrevVP: T(new M4()),
  uJit: T(new V4()),
  uFocus: T(new V4(10, 0, 14, 0)), // distance, aperture, largest blur: for a picture 1080 high
  uLens: T(new V4(10, 0, 14, 0)), // the same for this picture
  uExpo: T(1),
  uBloomK: T(0.06),
  uGrade: T(new V4(1, 1, 1, 0)),
  uTint: T(new V4(1, 1, 1, 0)),
  uLift: T(new V4()),
  uFade: T(new V4(0, 0, 0, 0)),
  uGrain: T(0.035),
  uVig: T(0.35),
  uReset: T(1),
  uPulse: T(new V4(0, 0, 0, -1)),
  uAdapt: T(0.05),
  uMist: T(new V4()),
  uFlash: T(0),
  uShade: T(0),
};
export const post = P;
const FSV = /* glsl */ `
  out vec2 vUv;
  void main() {
    vUv = position.xy * .5 + .5;
    gl_Position = vec4(position.xy, 1., 1.);
  }
`;
const DEP = /* glsl */ `
  uniform sampler2D tDepth;
  uniform vec2 uNF, uTan, uPx;
  uniform mat4 uVI;
  in vec2 vUv;
  float linZ(float d) {
    return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x));
  }
  float zAt(vec2 u) {
    return linZ(textureLod(tDepth, u, 0.).r);
  }
  vec3 viewP(vec2 u, float z) {
    return vec3((u * 2. - 1.) * uTan * z, -z);
  }
`;
const pass = (fs, defines = {}, o = {}) =>
  new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { ...G, ...P },
    defines: { ...defs(), ...defines },
    vertexShader: FSV,
    fragmentShader: COMMON + fs,
    depthTest: false,
    depthWrite: false,
    ...o,
  });

const S = {
  sky:
    SKY +
    DEP +
    /* glsl */ `
      uniform vec3 uCam, uSunDir, uSunCol;
      uniform vec4 uSunDisc;
      layout(location = 0) out vec4 oCol;
      layout(location = 1) out vec4 oAux;
      uniform float uClouds, uTime, uFlash;
      uniform sampler2D uNoise;
      uniform vec4 uMoon;
      uniform vec3 uMoonCol;
      vec3 det(sampler2D s, vec3 d, vec4 P) {
        return exp2((textureLod(s, skyUV(d, P), 0.).rgb * 2. - 1.) * 2.5);
      }
      float fb(vec2 p) {
        float a = 0., k = .5;
        for (int i = 0; i < 5; i++) {
          a += k * textureLod(uNoise, p, 0.).r;
          p = p * 2.03 + vec2(.17, .31);
          k *= .5;
        }
        return a;
      }
      void main() {
        vec3 v = normalize(mat3(uVI) * vec3((vUv * 2. - 1.) * uTan, -1.));
        vec3 d = normalize(vec3(v.x, max(v.y, -.02), v.z));
        vec3 c = vec3(0);
        if (uSkyPA.y > 0. && uSkyMix < 1.) c += textureLod(uLowA, skyUV(d, uSkyPA), 0.).rgb
          * det(uSkyA, d, uSkyPA) * uSkyPA.y * (1. - uSkyMix);
        if (uSkyPB.y > 0. && uSkyMix > 0.) c += textureLod(uLowB, skyUV(d, uSkyPB), 0.).rgb
          * det(uSkyB, d, uSkyPB) * uSkyPB.y * uSkyMix;
        c += night(d);
        float m = dot(v, uSunDir);
        float dsc = smoothstep(cos(uSunDisc.y * 1.06), cos(uSunDisc.y * .94), m);
        c += uSunDisc.x * dsc * uSunCol * (1. - .35 * sat((1. - m) / (1. - cos(uSunDisc.y))));
        if (uMoon.w > 0.) {
          float q = dot(v, uMoon.xyz), r = .0052;
          float mk = smoothstep(cos(r * 1.05), cos(r * .95), q);
          if (mk > 0.) {
            vec3 a = normalize(cross(vec3(0, 1, 0), uMoon.xyz)), b = cross(uMoon.xyz, a);
            vec2 w = vec2(dot(v, a), dot(v, b)) / r;
            float mar = smoothstep(.42, .7, textureLod(uNoise, w * .045 + vec2(.62, .18), 0.).r);
            c = mix(c, uMoonCol * uMoon.w * (1. - .42 * mar)
              * (.75 + .25 * sqrt(sat(1. - dot(w, w)))), mk);
          }
          c += uMoonCol * uMoon.w * (.0016 * pow(sat(q), 900.) + .00022 * pow(sat(q), 60.));
        }
        if (uClouds > 0. && d.y > .0) {
          vec2 p = d.xz / (d.y + .09);
          float f = fb(p * .030 + uTime * vec2(-.0042, .0012)),
            g = fb(p * .030 + uTime * vec2(-.0042, .0012) + uMoon.xz * .012);
          float k = smoothstep(.62 - .32 * uClouds, .92 - .30 * uClouds, f)
            * smoothstep(.0, .09, d.y);
          vec3 cl = uNightHor * .55
            + uMoonCol * (.012 * sat(.5 + (f - g) * 9.) + .05 * pow(sat(dot(v, uMoon.xyz)), 24.))
            + uFlash * vec3(.55, .62, .9)
            * (.35 + .65 * pow(sat(dot(d, normalize(vec3(-.35, .25, -1.)))), 3.)) * (.3 + f);
          c = mix(c, cl, k * .92);
        }
        oCol = vec4(min(c, vec3(800.)), 0.);
        oAux = vec4(.5, .5, 0., 0.);
      }
    `,

  depth:
    DEP + /* glsl */ `out vec4 o;void main(){gl_FragDepth=textureLod(tDepth,vUv,0.).r;o=vec4(0);}`,

  halfz:
    DEP +
    /* glsl */ `
      out vec4 o;
      void main() {
        float a = zAt(vUv + uPx * vec2(.5, .5)), b = zAt(vUv - uPx * vec2(.5, .5));
        o = vec4(min(a, b), a, 0, 1);
      }
    `,

  ao:
    DEP +
    /* glsl */ `
      uniform sampler2D tAux;
      uniform float uFrame;
      out float o;
      void main() {
        float z = zAt(vUv);
        if (z > 140.) {
          o = 1.;
          return;
        }
        vec3 p = viewP(vUv, z), V = normalize(-p),
          N = normalize(transpose(mat3(uVI)) * octD(texture(tAux, vUv).xy));
        p *= .998;
        float nz = ign(gl_FragCoord.xy, uFrame), nz2 = fract(nz * 7.13 + .37);
        float R = clamp(z * .16, .22, 1.6), pr = R / (uTan.y * z) * .5;
        pr = min(pr, .22);
        float vis = 0.;
        vec2 asp = vec2(uTan.y / uTan.x, 1.);
        for (int s = 0; s < AO_S; s++) {
          float ph = (float(s) + nz) * PI / float(AO_S);
          vec2 w = vec2(cos(ph), sin(ph));
          vec3 D = vec3(w, 0);
          vec3 oD = D - dot(D, V) * V, ax = normalize(cross(D, V)), pN = N - ax * dot(N, ax);
          float ln = length(pN), cN = sat(dot(pN, V) / max(ln, 1e-4)), n = sign(dot(oD, pN))
            * acos(cN);
          float h[2];
          for (int k = 0; k < 2; k++) {
            float sg = k == 0 ? -1. : 1., c = -1.;
            for (int i = 0; i < AO_T; i++) {
              float t = (float(i) + nz2) / float(AO_T);
              t = t * t + .012;
              vec2 u = vUv + sg * w * asp * pr * t;
              vec3 q = viewP(u, zAt(u)) - p;
              float l = length(q);
              c = max(c, mix(-1., dot(q / l, V), sat(1.35 - l / R * 1.35)));
            }
            h[k] = acos(c);
          }
          float h0 = n + max(-h[0] - n, -PI * .5), h1 = n + min(h[1] - n, PI * .5);
          vis += ln * (cN + 2. * h0 * sin(n) - cos(2. * h0 - n) + cN + 2. * h1 * sin(n)
            - cos(2. * h1 - n)) * .25;
        }
        o = sat(pow(sat(vis / float(AO_S)), 1.25));
      }
    `,

  blur:
    DEP +
    /* glsl */ `
      uniform sampler2D tAO;
      out float o;
      void main() {
        vec2 px = 1. / vec2(textureSize(tAO, 0));
        float z = zAt(vUv), a = 0., w = 0.;
        for (int y = -2; y <= 1; y++) for (int x = -2; x <= 1; x++) {
          vec2 u = vUv + (vec2(x, y) + .5) * px;
          float k = exp(-abs(zAt(u) - z) / (z * .02 + .01));
          a += k * textureLod(tAO, u, 0.).r;
          w += k;
        }
        o = a / max(w, 1e-4);
      }
    `,

  vol:
    SKY +
    LIGHT +
    DEP +
    WIND +
    /* glsl */ `
      uniform vec4 uMist;
      out vec4 o; // uMist: river mist, ground mist, layer height, shaft strength
      float dens(vec3 p) {
        float h = uFogP.x * exp(-max(p.y + .6, 0.) * uFogP.y);
        if (uMist.x + uMist.y > 0.) {
          vec2 q = p.xz * .02 + uTime * vec2(.0016, -.0008);
          float n = textureLod(uNoise, q, 0.).r * .6
            + textureLod(uNoise, q * 3.1 + uTime * .0011, 0.).g * .4;
          float r = smoothstep(-24., -46., p.z) * smoothstep(-128., -84., p.z);
          h += uMist.x * r * smoothstep(.34, .72, n) * exp(-max(p.y + 1.1, 0.) / uMist.z)
            + uMist.y * smoothstep(.36, .8, n) * exp(-max(p.y + .1, 0.) / .55);
        }
        return h;
      }
      void main() {
        float z = zAt(vUv);
        vec3 v = mat3(uVI) * viewP(vUv, 1.);
        float vl = length(v);
        v /= vl;
        float D = min(z * vl, 72.);
        float j = ign(gl_FragCoord.xy, uFrame), tr = 1.;
        vec3 sc = vec3(0);
        float mu = dot(v, uSunDir), g = .72;
        float ph = mix(.0796, .0796 * (1. - g * g) / pow(1. + g * g - 2. * g * mu, 1.5), .62);
        vec3 am = skyLow(vec3(v.x, .25, v.z), 4.) * .8;
        float pt = 0.;
        for (int i = 0; i < VOL_N; i++) {
          float e = (float(i) + j) / float(VOL_N);
          float t = D * e * e * .6 + D * e * .4, dt = t - pt;
          pt = t;
          vec3 p = uCam + v * t;
          float d = dens(p);
          if (d < 1e-6) continue;
          float s = 1.;
          if (uSunCol.x + uSunCol.y > 1e-4) s = csmFast(p);
          vec3 li = uSunCol * s * ph * 12.6 * uMist.w + am;
          if (uFire.w > .001) {
            vec3 f = uFire.xyz - p;
            float d2 = dot(f, f);
            li += uFireCol * uFire.w / (d2 + .3) * .5;
          }
          float a = 1. - exp(-d * dt);
          sc += tr * a * li;
          tr *= 1. - a;
        }
        o = vec4(sc, tr);
      }
    `,

  comp:
    SKY +
    DEP +
    /* glsl */ `
      uniform sampler2D tCol, tAO, tVol, uHalfZ;
      uniform vec3 uCam, uSunDir, uFogSun;
      uniform vec4 uFogP, uMist;
      uniform sampler2D tAux;
      out vec4 o;
      void main() {
        vec4 c = textureLod(tCol, vUv, 0.);
        float z = zAt(vUv);
        vec2 hs = vec2(textureSize(tVol, 0)), hp = 1. / hs, b = floor(vUv * hs - .5) + .5,
          f = vUv * hs - b;
        float ao = 0., w = 0.;
        vec4 vo = vec4(0);
        for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
          vec2 u = (b + vec2(x, y)) * hp;
          float k = (x == 0 ? 1. - f.x : f.x) * (y == 0 ? 1. - f.y : f.y) + .001;
          k /= (abs(textureLod(uHalfZ, u, 0.).g - z) / z * 24. + .03);
          ao += k * textureLod(tAO, u, 0.).r;
          vo += k * textureLod(tVol, u, 0.);
          w += k;
        }
        ao /= w;
        vo /= w;
        vec3 v = mat3(uVI) * viewP(vUv, 1.);
        float vl = length(v);
        v /= vl;
        float ds = z * vl;
        if (z < uNF.y * .98) {
          c.rgb *= 1. - c.a * (1. - ao);
          float far = max(ds - 72., 0.);
          if (far > 0.) {
            float y0 = uCam.y + v.y * 72. + .6, dy = v.y * far;
            float od = uFogP.x * exp(-max(y0, 0.) * uFogP.y) * far
              * (abs(dy * uFogP.y) > 1e-3 ? (1. - exp(-dy * uFogP.y)) / (dy * uFogP.y) : 1.);
            float t = exp(-max(od, 0.));
            vec3 hz = skyLow(normalize(vec3(v.x, .055, v.z)), 2.5)
              + uFogSun * (.6 * pow(sat(dot(v, uSunDir)), 6.) + pow(sat(dot(v, uSunDir)), 48.));
            c.rgb = mix(hz, c.rgb, t);
          }
        } else vo = mix(vec4(0, 0, 0, 1), vo, .85);
        o = vec4(c.rgb * vo.a + vo.rgb, 1.);
      }
    `,

  taa:
    DEP +
    /* glsl */ `
      uniform sampler2D tCol, tHist, tAux;
      uniform mat4 uPrevVP;
      uniform vec3 uCam;
      uniform float uReset;
      uniform vec4 uJit;
      out vec4 o;
      vec3 yc(vec3 c) {
        c = c / (1. + max(c.r, max(c.g, c.b)));
        return vec3(dot(c, vec3(.25, .5, .25)), dot(c, vec3(.5, 0, -.5)),
          dot(c, vec3(-.25, .5, -.25)));
      }
      vec3 cy(vec3 c) {
        float t = c.x - c.z;
        vec3 r = vec3(t + c.y, c.x + c.z, t - c.y);
        return max(r, 0.) / max(1. - max(r.r, max(r.g, r.b)), 1e-3);
      }
      vec4 bic(sampler2D s, vec2 uv) {
        vec2 sz = vec2(textureSize(s, 0)), p = uv * sz, c = floor(p - .5) + .5, f = p - c,
          w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f),
          w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w12 = w1 + w2,
          o12 = w2 / w12;
        vec2 a = (c - 1.) / sz, b = (c + o12) / sz, d = (c + 2.) / sz;
        vec4 r = textureLod(s, vec2(b.x, a.y), 0.) * w12.x * w0.y
          + textureLod(s, vec2(a.x, b.y), 0.) * w0.x * w12.y + textureLod(s, b, 0.) * w12.x * w12.y
          + textureLod(s, vec2(d.x, b.y), 0.) * w3.x * w12.y + textureLod(s, vec2(b.x, d.y), 0.)
          * w12.x * w3.y;
        float w = w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
        return max(r / w, 0.);
      }
      void main() {
        vec3 m1 = vec3(0), m2 = vec3(0), cc = vec3(0);
        float zm = 1.;
        vec2 zu = vUv;
        float re = 0.;
        vec3 cw = vec3(0);
        float ww = 0.;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 u = vUv + vec2(x, y) * uPx;
          vec3 c = yc(textureLod(tCol, u, 0.).rgb);
          m1 += c;
          m2 += c * c;
          float d = textureLod(tDepth, u, 0.).r;
          if (d < zm) {
            zm = d;
            zu = u;
          }
          vec2 dl = vec2(x, y) - uJit.xy;
          float w = exp(-2.1 * dot(dl, dl));
          cw += c * w;
          ww += w;
          re = max(re, textureLod(tAux, u, 0.).z);
        }
        cc = cw / ww;
        m1 /= 9.;
        vec3 sg = sqrt(max(m2 / 9. - m1 * m1, 0.));
        vec3 wp = (uVI * vec4(viewP(zu, linZ(zm)), 1.)).xyz;
        vec4 q = uPrevVP * vec4(wp, 1.);
        vec2 pv = q.xy / q.w * .5 + .5 + (vUv - zu);
        if (uReset > .5 || any(lessThan(pv, vec2(0))) || any(greaterThan(pv, vec2(1)))) {
          o = vec4(cy(cc), 1.);
          return;
        }
        vec3 h = yc(bic(tHist, pv).rgb);
        float mv = length((pv - vUv) / uPx);
        vec3 e = sg * mix(1.5, 1.05, sat(mv * .25)) + .0015;
        vec3 v = (h - m1) / e;
        float mx = max(abs(v.x), max(abs(v.y), abs(v.z)));
        if (mx > 1.) h = m1 + (h - m1) / mx;
        vec3 r = cy(mix(h, cc, mix(mix(.07, .16, sat(mv * .1)), .38, re)));
        o = vec4(isnan(dot(r, vec3(1))) ? cy(cc) : r, 1.);
      }
    `,

  dof:
    DEP +
    /* glsl */ `
      uniform sampler2D tCol;
      uniform vec4 uLens;
      uniform float uFrame;
      out vec4 o; // focus distance, aperture (px at half res), max radius
      float coc(float z) {
        return clamp((1. / uLens.x - 1. / z) * uLens.y, -uLens.z, uLens.z);
      }
      void main() {
        float zc = zAt(vUv + uPx * .5), cs = abs(coc(zc));
        vec3 c = textureLod(tCol, vUv, 0.).rgb;
        c = c / (1. + dot(c, LUM) * .08);
        float t = 1., nr = 0., r = 1., a = ign(gl_FragCoord.xy, uFrame) * 6.283;
        vec2 px = uPx * 2.;
        for (int i = 0; i < DOF_N; i++) {
          if (r > uLens.z) break;
          vec2 u = vUv + vec2(cos(a), sin(a)) * px * r;
          float z = zAt(u), k = coc(z), s = abs(k);
          if (z > zc) s = min(s, cs * 2.);
          float m = smoothstep(r - .6, r + .6, s);
          vec3 q = textureLod(tCol, u, 0.).rgb;
          q = q / (1. + dot(q, LUM) * .08);
          c += mix(c / t, q, m);
          t += 1.;
          if (k < 0.) nr += m;
          a += 2.39996323;
          r += 1. / r * uLens.z * uLens.z / float(DOF_N) * .5;
        }
        c /= t;
        c = c / max(1. - dot(c, LUM) * .08, .02);
        o = vec4(c, sat(nr / t * 2.2));
      }
    `, // a = how much something nearer spills over

  // the blur, made at half size, brought back up without crossing an edge in depth; before the anti-aliasing, which then smooths it too
  lens:
    DEP +
    /* glsl */ `
      uniform sampler2D tCol, tDof, uHalfZ;
      uniform vec4 uLens;
      out vec4 o;
      void main() {
        vec3 c = textureLod(tCol, vUv, 0.).rgb;
        float z = zAt(vUv), s = abs((1. / uLens.x - 1. / z) * uLens.y), w = 0.;
        vec2 hs = vec2(textureSize(tDof, 0)), b = floor(vUv * hs - .5) + .5, f = vUv * hs - b;
        vec4 d = vec4(0);
        for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
          vec2 q = (b + vec2(x, y)) / hs;
          float k = ((x == 0 ? 1. - f.x : f.x) * (y == 0 ? 1. - f.y : f.y) + .002)
            / (abs(textureLod(uHalfZ, q, 0.).g - z) / z * 30. + .04);
          d += k * textureLod(tDof, q, 0.);
          w += k;
        }
        d /= w;
        o = vec4(mix(c, d.rgb, max(smoothstep(.45, 1.4, s), d.a)), 1.);
      }
    `,

  down: /* glsl */ `
    uniform sampler2D tCol;
    in vec2 vUv;
    out vec4 o;
    uniform float uFirst;
    void main() {
      vec2 p = 1. / vec2(textureSize(tCol, 0));
      vec3 c = vec3(0);
      float w = 0.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec3 s = textureLod(tCol, vUv + vec2(x, y) * 2. * p, 0.).rgb;
        float k = (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.) * .5;
        if (uFirst > .5) k /= 1. + dot(s, LUM) * .4;
        c += s * k;
        w += k;
      }
      for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
        vec3 s = textureLod(tCol, vUv + (vec2(x, y) * 2. - 1.) * p, 0.).rgb;
        float k = 2.;
        if (uFirst > .5) k /= 1. + dot(s, LUM) * .4;
        c += s * k;
        w += k;
      }
      o = vec4(c / w, 1.);
    }
  `,
  up: /* glsl */ `
    uniform sampler2D tCol;
    in vec2 vUv;
    out vec4 o;
    uniform float uK;
    void main() {
      vec2 p = 1. / vec2(textureSize(tCol, 0));
      vec3 c = vec3(0);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += textureLod(tCol, vUv
        + vec2(x, y) * p, 0.).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.);
      o = vec4(c / 16. * uK, uK);
    }
  `,
  expo: /* glsl */ `
    uniform sampler2D tCol, tExp;
    uniform float uAdapt, uReset;
    out vec4 o;
    void main() {
      float s = 0., w = 0.;
      for (int y = 0; y < 6; y++) for (int x = 0; x < 8; x++) {
        vec2 u = (vec2(x, y) + .5) / vec2(8, 6);
        float k = exp(-3. * dot(u - .5, u - .5));
        s += k * log(max(dot(textureLod(tCol, u, 0.).rgb, LUM), 1e-6));
        w += k;
      }
      float l = s / w, p = textureLod(tExp, vec2(.5), 0.).r;
      o = vec4(uReset > .5 ? l : mix(p, l, uAdapt), 0, 0, 1);
    }
  `,

  final:
    DEP +
    /* glsl */ `
      uniform sampler2D tCol, tBloom, tExp;
      uniform float uExpo, uBloomK, uGrain, uVig, uFrame, uTime, uShade;
      uniform vec4 uGrade, uTint, uLift, uFade, uPulse;
      out vec4 o; // grade: saturation, contrast, gamma, auto-exposure share
      vec3 agx(vec3 c) {
        const mat3 A = mat3(.856627153315983, .137318972929847, .11189821299995, .0951212405381588,
          .761241990602591, .0767994186031903, .0482516061458583, .101439036467562,
          .811302368396859);
        c = clamp((log2(max(A * c, 1e-10)) + 12.47393) / (4.026069 + 12.47393), 0., 1.);
        vec3 x2 = c * c, x4 = x2 * x2;
        return 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2
          + .1191 * c - .00232;
      }
      vec3 agxO(vec3 c) {
        const mat3 B = mat3(
          1.1271005818144368, -.1413297634984383, -.14132976349843826, -.11060664309660323,
          1.157823702216272, -.11060664309660294, -.016493938717834573, -.016493938717834257,
          1.2519364065950405);
        return pow(max(B * c, 0.), vec3(2.2));
      }
      void main() {
        vec2 u = vUv, q = u - .5;
        float as = uTan.x / uTan.y, r2 = dot(q * vec2(as, 1.), q * vec2(as, 1.));
        vec2 ca = q * r2 * .0022;
        vec3 c = vec3(textureLod(tCol, u + ca, 0.).r, textureLod(tCol, u, 0.).g,
          textureLod(tCol, u - ca, 0.).b);
        vec3 n = (textureLod(tCol, u + vec2(uPx.x, 0), 0.).rgb
          + textureLod(tCol, u - vec2(uPx.x, 0), 0.).rgb
          + textureLod(tCol, u + vec2(0, uPx.y), 0.).rgb
          + textureLod(tCol, u - vec2(0, uPx.y), 0.).rgb) * .25, m = textureLod(tCol, u, 0.).rgb;
        vec3 sh = (m - n) / (1. + m + n);
        c = max(c + sh * c * .8, c * .5);
        c = mix(c, textureLod(tBloom, u, 0.).rgb, uBloomK);
        float ev = exp2(clamp(-textureLod(tExp, vec2(.5), 0.).r * 1.4427 - 2.6, -2.5, 2.5)
          * uGrade.w);
        c *= uExpo * ev;
        c *= 1. - uVig * smoothstep(.12, .95, r2 * 1.25);
        c *= uTint.rgb * mix(1., .20, uShade * smoothstep(.82, .30, u.y)); // darker under the words
        // in moonlight the eye keeps the light and loses the colour, except in what glows
        float dim = uTint.w * smoothstep(.3, .1, max(c.r, max(c.g, c.b)))
          * smoothstep(.06, .24, c.g / max(c.r, 1e-4));
        c = agx(c);
        float l = dot(c, LUM);
        c = mix(c, l * vec3(.9, .99, 1.14), dim);
        c = mix(vec3(l), c, uGrade.x);
        c = pow(max(c, 0.), vec3(uGrade.z));
        c = mix(c, c * c * (3. - 2. * c), uGrade.y);
        c = c * (1. - uLift.rgb) + uLift.rgb * (1. - c) * (1. - c);
        c += vec3(.018, .004, -.016) * smoothstep(.35, .9, l) * uLift.w;
        c = agxO(c);
        c = pow(max(c, 0.), vec3(1. / 2.2));
        vec2 gp = gl_FragCoord.xy;
        float g = h12(gp + fract(uTime * vec2(7.3, 3.1)) * 917.)
          + h12(gp + 31.7 + fract(uTime * vec2(5.1, 9.7)) * 613.) - 1.;
        c += g * uGrain * (1. - .6 * l) * sqrt(max(l, .02));
        if (uPulse.x > .001) {
          float o = 1. - uPulse.x, y = abs(q.y + .035 * (1. - o)) * 2. + q.x * q.x * .55 * (1. - o),
            e = o * 1.45;
          c *= 1. - smoothstep(e - .42, e + .02, y) * (1. - step(.999, o));
          c *= mix(1., smoothstep(0., .5, o), .85);
        }
        c = mix(c, uFade.rgb, uFade.a);
        c += (h12(gp + uFrame) - .5) / 255.;
        o = vec4(c, 1.);
      }
    `,
};

const halton = (i, b) => {
  let f = 1,
    r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
};

export class Renderer {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    }));
    r.autoClear = false;
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    r.info.autoReset = false;
    this.gl = r.getContext();
    this.gl.getExtension('EXT_color_buffer_float');
    this.gl.getExtension('OES_texture_float_linear');
    this.scale = 1;
    this.frame = 0;
    this.fsCam = new THREE.Camera();
    this.fsMesh = new THREE.Mesh(
      new THREE.BufferGeometry().setAttribute(
        'position',
        new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
      ),
    );
    this.fsMesh.frustumCulled = false;
    this.fs = new THREE.Scene();
    this.fs.add(this.fsMesh);
    this.sceneU = {
      uSunDisc: T(new V4(0, 0.0055, 0, 0)),
      uClouds: T(0),
      uFlash: P.uFlash,
      uMoon: T(new V4(0, 1, 0, 0)),
      uMoonCol: T(new V3(0.9, 0.95, 1)),
    };
    this.build();
  }
  build() {
    const q = quality;
    this.m = {};
    const mk = (k, d, o) => (this.m[k] = pass(S[k], d, o));
    mk('sky', {}, { depthTest: true, depthFunc: THREE.LessEqualDepth });
    Object.assign(this.m.sky.uniforms, this.sceneU);
    mk(
      'depth',
      {},
      { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, colorWrite: false },
    );
    for (const k of ['halfz', 'blur', 'comp', 'lens', 'taa', 'expo', 'final']) mk(k);
    mk('ao', { AO_S: q.ao[0], AO_T: q.ao[1] });
    mk('vol', { VOL_N: q.vol });
    mk('dof', { DOF_N: q.name == 'low' ? 26 : 46 });
    mk('down');
    mk(
      'up',
      {},
      {
        transparent: true,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      },
    );
    this.m.down.uniforms = { ...this.m.down.uniforms, uFirst: T(0) };
    this.m.up.uniforms = { ...this.m.up.uniforms, uK: T(0.6) };
    this.csm = [0, 1, 2].map(() => {
      const n = q.csm,
        d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType);
      d.minFilter = d.magFilter = THREE.NearestFilter;
      const t = new THREE.WebGLRenderTarget(n, n, {
        depthTexture: d,
        format: THREE.RedFormat,
        type: THREE.UnsignedByteType,
        generateMipmaps: false,
      });
      t.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      return t;
    });
    G.uCsm0.value = this.csm[0].depthTexture;
    G.uCsm1.value = this.csm[1].depthTexture;
    G.uCsm2.value = this.csm[2].depthTexture;
    {
      const n = 1024,
        d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType);
      d.minFilter = d.magFilter = THREE.NearestFilter;
      this.fireRT = new THREE.WebGLRenderTarget(n, n, {
        depthTexture: d,
        format: THREE.RedFormat,
        type: THREE.UnsignedByteType,
      });
      this.fireCam = new THREE.PerspectiveCamera(100, 1, 0.12, 60);
      G.uFireMap.value = d;
    }
    this.expRT = [0, 1].map(
      () =>
        new THREE.WebGLRenderTarget(1, 1, {
          type: THREE.HalfFloatType,
          format: THREE.RGBAFormat,
          depthBuffer: false,
        }),
    );
  }
  size(w, h, dpr) {
    const mp = (w * h * dpr * dpr) / 1e6;
    dpr *= Math.min(1, Math.sqrt(quality.maxMP / mp));
    this.css = [w, h, dpr];
    this.r.setPixelRatio(1);
    const W = Math.max(2, Math.round(w * dpr)),
      H = Math.max(2, Math.round(h * dpr));
    this.r.setSize(W, H, false);
    this.alloc(Math.round(W * this.scale), Math.round(H * this.scale));
  }
  alloc(w, h) {
    w = Math.max(16, w & ~1);
    h = Math.max(16, h & ~1);
    if (this.w == w && this.h == h) return;
    this.w = w;
    this.h = h;
    for (const t of this.rts || []) t.dispose();
    this.rts = [];
    const rt = (w, h, o = {}) => {
        const t = new THREE.WebGLRenderTarget(w, h, {
          type: THREE.HalfFloatType,
          format: THREE.RGBAFormat,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          depthBuffer: false,
          ...o,
        });
        this.rts.push(t);
        return t;
      },
      hw = w >> 1,
      hh = h >> 1;
    const dep = () => {
      const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
      d.minFilter = d.magFilter = THREE.NearestFilter;
      return d;
    };
    this.gb = rt(w, h, { count: 2, depthBuffer: true, depthTexture: dep() });
    this.gb.textures[1].type = THREE.UnsignedByteType;
    this.gb.textures.forEach((t) => {
      t.generateMipmaps = false;
    });
    this.hdr = rt(w, h, { depthBuffer: true });
    this.hz = rt(hw, hh, {
      format: THREE.RGFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    });
    this.aoA = rt(hw, hh, { format: THREE.RedFormat, type: THREE.UnsignedByteType });
    this.aoB = rt(hw, hh, { format: THREE.RedFormat, type: THREE.UnsignedByteType });
    this.vol = rt(hw, hh);
    this.hist = [rt(w, h), rt(w, h)];
    this.dofT = rt(hw, hh);
    this.lens = rt(w, h, { depthBuffer: true });
    this.mips = [];
    let mw = hw,
      mh = hh;
    for (let i = 0; i < 7 && mh > 8; i++) {
      this.mips.push(rt(mw, mh));
      mw = Math.max(1, mw >> 1);
      mh = Math.max(1, mh >> 1);
    }
    this.refl = rt(
      Math.max(8, Math.round(w * quality.refl)),
      Math.max(8, Math.round(h * quality.refl)),
      { depthBuffer: true, count: 2 },
    );
    this.reset = 1;
  }
  q(mat, target, clear) {
    this.fsMesh.material = mat;
    this.r.setRenderTarget(target);
    if (clear) this.r.clear(true, false, false);
    this.r.render(this.fs, this.fsCam);
  }
  shadows(scene, cam, dir, on, focus) {
    const E = [3.4, 17, 74],
      B = [
        [14, 40],
        [40, 70],
        [150, 190],
      ],
      P0 = [G.uCsmP0, G.uCsmP1, G.uCsmP2],
      M0 = [G.uCsmM0, G.uCsmM1, G.uCsmM2];
    if (!on) {
      P0.forEach((p) => (p.value.w = 0));
      return;
    }
    const up = Math.abs(dir.y) > 0.95 ? new V3(1, 0, 0) : new V3(0, 1, 0),
      z = dir.clone().normalize(),
      x = new V3().crossVectors(up, z).normalize(),
      y = new V3().crossVectors(z, x),
      f = new V3();
    cam.getWorldDirection(f);
    f.y *= 0.4;
    const big = this.reset || !this.lastSun || this.lastSun.distanceTo(z) > 0.02;
    for (let i = 0; i < 3; i++) {
      if (!big && ((i == 1 && this.frame % 2) || (i == 2 && this.frame % 5 != 2))) continue;
      const e = E[i],
        n = quality.csm,
        c = cam.position.clone().addScaledVector(f, e * (i == 0 ? 0.55 : 0.62));
      if (i == 2) c.set(cam.position.x * 0.5, 0, cam.position.z * 0.5 - 6);
      const t = (2 * e) / n,
        cx = Math.round(c.dot(x) / t) * t,
        cy = Math.round(c.dot(y) / t) * t,
        cz = c.dot(z),
        [bk, fr] = B[i];
      const k = this.csm[i].cam;
      k.left = -e;
      k.right = e;
      k.top = e;
      k.bottom = -e;
      k.near = 0;
      k.far = bk + fr;
      k.position
        .set(0, 0, 0)
        .addScaledVector(x, cx)
        .addScaledVector(y, cy)
        .addScaledVector(z, cz + fr);
      k.quaternion.setFromRotationMatrix(new M4().makeBasis(x, y, z));
      k.updateMatrixWorld(true);
      k.updateProjectionMatrix();
      this.r.setRenderTarget(this.csm[i]);
      this.r.clear(true, true, false);
      k.cascade = i;
      k.layers.mask = MASK[i];
      this.r.render(scene, k);
      M0[i].value
        .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
        .multiply(k.projectionMatrix)
        .multiply(k.matrixWorldInverse);
      P0[i].value.set(0.5 / e, bk + fr, 1 / n, 1);
    }
    this.lastSun = z.clone();
  }
  fireShadows(scene) {
    const k = this.fireCam,
      p = this.fireAt || G.uFire.value;
    k.position.set(p.x, p.y, p.z);
    k.lookAt(p.x, p.y + 0.1, p.z - 1);
    k.updateMatrixWorld(true);
    this.r.setRenderTarget(this.fireRT);
    this.r.clear(true, true, false);
    this.r.render(scene, k);
    G.uFireM.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(k.projectionMatrix)
      .multiply(k.matrixWorldInverse);
  }
  render({ scene, casters, fireCasters, veils, late, air, mirror, camera, sunOn, waterY, dt }) {
    const r = this.r,
      u = P;
    this.frame++;
    r.info.reset();
    G.uFrame.value = this.frame;
    G.uRes.value.set(this.w, this.h);
    camera.updateMatrixWorld(true);
    camera.clearViewOffset?.();
    camera.aspect = this.css[0] / this.css[1];
    camera.updateProjectionMatrix();
    G.uCam.value.setFromMatrixPosition(camera.matrixWorld);
    scene.updateMatrixWorld();
    casters.updateMatrixWorld();
    const VP = new M4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      tan = Math.tan((camera.fov * Math.PI) / 360);
    this.shadows(casters, camera, G.uSunDir.value, sunOn);
    if (G.uFire.value.w > 0.001 && fireCasters) {
      fireCasters.updateMatrixWorld();
      this.fireShadows(fireCasters);
    }
    u.uNF.value.set(camera.near, camera.far);
    u.uTan.value.set(tan * camera.aspect, tan);
    const f = u.uFocus.value,
      px = (this.h / 1080) * (0.488 / tan); // one lens, whatever the size of the picture
    u.uLens.value.set(f.x, f.y * px, f.z * px, 0);
    if (mirror) {
      // planar reflection of sky and far bank
      const c = (this.mc ||= new THREE.PerspectiveCamera()),
        y = waterY;
      c.fov = camera.fov;
      c.aspect = camera.aspect;
      c.near = camera.near;
      c.far = camera.far;
      const m = new M4().set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1);
      c.matrixAutoUpdate = false;
      c.matrixWorldAutoUpdate = false;
      c.matrixWorld.multiplyMatrices(m, camera.matrixWorld);
      c.matrixWorldInverse.copy(c.matrixWorld).invert();
      c.updateProjectionMatrix();
      c.layers.set(1);
      G.uFwdFog.value = 1;
      G.uClipY.value = y + 0.02;
      u.uVI.value.copy(c.matrixWorld);
      const save = G.uCam.value.clone();
      G.uCam.value.setFromMatrixPosition(c.matrixWorld);
      r.setRenderTarget(this.refl);
      r.clear(true, true, false);
      r.render(scene, c);
      this.fsMesh.material = this.m.sky;
      r.render(this.fs, this.fsCam);
      G.uFwdFog.value = 0;
      G.uClipY.value = -1e4;
      G.uCam.value.copy(save);
    }
    u.uVI.value.copy(camera.matrixWorld);
    const i = (this.frame % 16) + 1,
      jx = halton(i, 2) - 0.5,
      jy = halton(i, 3) - 0.5;
    u.uJit.value.set(jx, jy, 0, 0);
    camera.projectionMatrix.elements[8] += (2 * jx) / this.w;
    camera.projectionMatrix.elements[9] += (2 * jy) / this.h;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    r.setRenderTarget(this.gb);
    r.clear(true, true, false);
    r.render(scene, camera);
    this.fsMesh.material = this.m.sky;
    r.render(this.fs, this.fsCam);
    if (veils.children.some((c) => c.visible)) r.render(veils, camera); // seen through, but behind the haze
    u.tDepth.value = this.gb.depthTexture;
    u.tAux.value = this.gb.textures[1];
    u.uPx.value.set(1 / this.w, 1 / this.h);
    this.q(this.m.halfz, this.hz);
    u.uHalfZ.value = this.hz.texture;
    this.q(this.m.ao, this.aoA);
    u.tAO.value = this.aoA.texture;
    this.q(this.m.blur, this.aoB);
    u.tAO.value = this.aoB.texture;
    this.q(this.m.vol, this.vol);
    u.tVol.value = this.vol.texture;
    u.tCol.value = this.gb.textures[0];
    this.q(this.m.comp, this.hdr);
    const over = (target, s) => {
      if (!s.children.some((c) => c.visible)) return;
      this.q(this.m.depth, target);
      s.updateMatrixWorld();
      r.render(s, camera);
    };
    over(this.hdr, late);
    u.tCol.value = this.hdr.texture;
    let img = this.hdr;
    if (u.uLens.value.y > 0.01) {
      this.q(this.m.dof, this.dofT);
      u.tDof.value = this.dofT.texture;
      this.q(this.m.lens, (img = this.lens));
    }
    over(img, air); // flecks too small for the blur above: each brings its own
    camera.updateProjectionMatrix();
    const [a, b] = this.hist;
    u.tCol.value = img.texture;
    u.tHist.value = a.texture;
    u.uReset.value = this.reset ? 1 : 0;
    this.q(this.m.taa, b);
    this.hist = [b, a];
    u.uPrevVP.value.copy(VP);
    const mp = this.mips;
    for (let k = 0; k < mp.length; k++) {
      u.tCol.value = k ? mp[k - 1].texture : b.texture;
      this.m.down.uniforms.uFirst.value = k ? 0 : 1;
      this.q(this.m.down, mp[k]);
    }
    u.tCol.value = mp[Math.min(3, mp.length - 1)].texture;
    u.tExp.value = this.expRT[0].texture;
    this.q(this.m.expo, this.expRT[1]);
    this.expRT.reverse();
    u.tExp.value = this.expRT[0].texture;
    for (let k = mp.length - 1; k > 0; k--) {
      u.tCol.value = mp[k].texture;
      this.m.up.uniforms.uK.value = 0.55;
      this.q(this.m.up, mp[k - 1]);
    }
    u.tCol.value = b.texture;
    u.tBloom.value = mp[0].texture;
    this.q(this.m.final, null);
    this.reset = 0;
  }
}
