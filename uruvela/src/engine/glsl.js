// Shared GLSL: hashes, octahedral normals, ambient light, soft sun and fire shadows, surface shading.
export const COMMON = /* glsl */ `
  precision highp float;
  precision highp int;
  precision highp sampler2D;
  precision highp sampler2DArray;
#define PI 3.14159265359
#define sat(x) clamp(x,0.,1.)
#define LUM vec3(.2126,.7152,.0722)
  float h11(float p) {
    p = fract(p * .1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  }
  float h12(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  vec2 h22(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xx + q.yz) * q.zy);
  }
  vec3 h31(float p) {
    vec3 q = fract(vec3(p) * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xxy + q.yzz) * q.zyx);
  }
  vec4 h42(vec2 p) {
    vec4 q = fract(vec4(p.xyxy) * vec4(.1031, .1030, .0973, .1099));
    q += dot(q, q.wzxy + 33.33);
    return fract((q.xxyz + q.yzzw) * q.zywx);
  }
  float ign(vec2 p, float f) {
    p += 5.588238 * mod(f, 64.);
    return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715))));
  }
  vec2 octE(vec3 n) {
    n /= abs(n.x) + abs(n.y) + abs(n.z);
    vec2 e = n.z >= 0. ? n.xy : (1. - abs(n.yx)) * vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.);
    return e * .5 + .5;
  }
  vec3 octD(vec2 e) {
    e = e * 2. - 1.;
    vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y));
    float t = max(-n.z, 0.);
    n.xy += vec2(n.x >= 0. ? -t : t, n.y >= 0. ? -t : t);
    return normalize(n);
  }
  vec3 qrot(vec4 q, vec3 v) {
    return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v);
  }
  mat2 rot2(float a) {
    float s = sin(a), c = cos(a);
    return mat2(c, -s, s, c);
  }
  vec3 srgb2lin(vec3 c) {
    return pow(c, vec3(2.2));
  }
`;

export const WIND = /* glsl */ `
  uniform sampler2D uNoise;
  uniform vec4 uWind;
  uniform float uTime; // wind: dir.xz, strength 0..1, gust phase
  float gust(vec2 p) {
    vec2 q = p * .021 - uWind.xy * uWind.w * .055;
    return textureLod(uNoise, q, 0.).r * .75 + textureLod(uNoise, q * 2.7 + .31, 0.).g * .45;
  }
`;

export const SKY = /* glsl */ `
  uniform sampler2D uSkyA, uSkyB, uLowA, uLowB;
  uniform vec4 uSkyPA, uSkyPB;
  uniform float uSkyMix;
  uniform vec3 uNightTop, uNightHor; // yaw, gain, elevation shift
  vec2 skyUV(vec3 d, vec4 P) {
    return vec2(fract((atan(d.z, d.x) + P.x) / (2. * PI)),
      clamp((90. - degrees(asin(clamp(d.y, -1., 1.))) - P.z) / 100., .002, .998));
  }
  vec3 night(vec3 d) {
    float h = sat(d.y);
    return mix(uNightHor, uNightTop, 1. - pow(1. - h, 3.5));
  }
  vec3 skyLow(vec3 d, float lod) {
    d.y = max(d.y, .0);
    vec3 a = uSkyPA.y > 0. ? textureLod(uLowA, skyUV(d, uSkyPA), lod).rgb * uSkyPA.y : vec3(0),
      b = uSkyMix > 0. ? textureLod(uLowB, skyUV(d, uSkyPB), lod).rgb * uSkyPB.y : vec3(0);
    return mix(a, b, uSkyMix) + night(d);
  }
`;

export const LIGHT = /* glsl */ `
  uniform vec3 uCam, uSunDir, uSunCol, uSH[9], uBounce;
  uniform float uFrame, uSoft, uFwdFog, uWet;
  uniform vec4 uTouch, uPalm;
  uniform sampler2D uCsm0, uCsm1, uCsm2, uGroundVis, uFireMap;
  uniform mat4 uCsmM0, uCsmM1, uCsmM2, uFireM;
  uniform vec4 uCsmP0, uCsmP1, uCsmP2; // uv per metre, metres of depth, texel uv, on
  uniform vec4 uFire;
  uniform vec3 uFireCol;
  uniform vec4 uFogP;
  uniform vec3 uFogSun;
  vec3 shE(vec3 n) {
    return max(vec3(0), uSH[0] * .282095 + .488603 * (uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x)
      + 1.092548 * (uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[7] * n.x * n.z) + uSH[6] * .315392
      * (3. * n.y * n.y - 1.) + uSH[8] * .546274 * (n.x * n.x - n.z * n.z));
  }
  vec2 vogel(int i, int n, float a) {
    float r = sqrt((float(i) + .5) / float(n)), t = float(i) * 2.39996323 + a;
    return r * vec2(cos(t), sin(t));
  }
  float pcss(sampler2D m, vec3 s, vec4 P, float a, float maxR) {
    float bias = .012 / P.y, sum = 0., n = 0., R = maxR * P.x;
    for (int i = 0; i < PCSS_B; i++) {
      float d = textureLod(m, s.xy + vogel(i, PCSS_B, a) * R, 0.).r;
      if (d < s.z - bias) {
        sum += d;
        n += 1.;
      }
    }
    if (n < .5) return 1.;
    float r = clamp((s.z - sum / n) * P.y * uSoft, P.z * 1.1 / P.x, maxR) * P.x, k = 0.;
    for (int i = 0; i < PCSS_F; i++) k += step(s.z - bias,
      textureLod(m, s.xy + vogel(i, PCSS_F, a + 1.7) * r, 0.).r);
    return k / float(PCSS_F);
  }
  float inside(vec3 s) {
    vec3 a = abs(s - .5);
    return step(max(a.x, a.y), .49) * step(a.z, .5);
  }
  float sunShadow(vec3 wp, vec3 n, vec2 px) {
    if (uCsmP0.w < .5) return 1.;
    float j = ign(px, uFrame), a = j * 2. * PI;
    vec3 s;
    s = (uCsmM0 * vec4(wp + n * (uCsmP0.z / uCsmP0.x) * 1.6, 1)).xyz;
    vec3 e = abs(s - .5);
    if (max(max(e.x, e.y), e.z) < .485 - .04 * j) return pcss(uCsm0, s, uCsmP0, a, .22);
    s = (uCsmM1 * vec4(wp + n * (uCsmP1.z / uCsmP1.x) * 1.6, 1)).xyz;
    e = abs(s - .5);
    if (max(max(e.x, e.y), e.z) < .485 - .04 * j) return pcss(uCsm1, s, uCsmP1, a, .42);
    s = (uCsmM2 * vec4(wp + n * (uCsmP2.z / uCsmP2.x) * 1.6, 1)).xyz;
    if (inside(s) > .5) return pcss(uCsm2, s, uCsmP2, a, .6);
    return 1.;
  }
  float csmFast(vec3 wp) {
    vec3 s = (uCsmM1 * vec4(wp, 1)).xyz;
    if (inside(s) > .5) return step(s.z - .0006, textureLod(uCsm1, s.xy, 0.).r);
    s = (uCsmM2 * vec4(wp, 1)).xyz;
    if (inside(s) > .5) return step(s.z - .001, textureLod(uCsm2, s.xy, 0.).r);
    return 1.;
  }
  float fireShadow(vec3 wp, float a) {
    vec4 c = uFireM * vec4(wp, 1);
    if (c.w < .05) return 1.;
    vec3 s = c.xyz / c.w;
    vec2 e = abs(s.xy - .5);
    if (max(e.x, e.y) > .495) return 1.;
    float k = 0.;
    for (int i = 0; i < 6; i++) k += step(s.z - .0004 - .002 / c.w,
      textureLod(uFireMap, s.xy + vogel(i, 6, a) * (.012 / max(c.w, .4) + .0018), 0.).r);
    return k / 6.;
  }
  float groundVis(vec3 p) {
    vec2 u = p.xz / 64. + .5;
    vec2 e = abs(u - .5);
    float v = texture(uGroundVis, u).r;
    return mix(v, 1., smoothstep(.42, .5, max(e.x, e.y)));
  }
  float ggx(float nh, float r) {
    float a = r * r;
    a *= a;
    float d = nh * nh * (a - 1.) + 1.;
    return a / (PI * d * d);
  }
  float vis1(float nl, float nv, float r) {
    float k = (r + 1.) * (r + 1.) / 8.;
    return .25 / ((nl * (1. - k) + k) * (nv * (1. - k) + k));
  }
  struct Surf {
    vec3 p, n, ng, alb, trans;
    float rough, f0, vis, ao, wrap;
  }; // trans: colour of light passing through
  // the earth's answer: light welling up under his palm, and the wave that goes out from it
  vec3 touched(vec3 p, vec3 n, vec3 al) {
    float k = 0.;
    if (uPalm.w > 0.) {
      vec3 q = p - uPalm.xyz; // a soft pool, brightest just above the ground
      float r = length(q.xz);
      k += uPalm.w * exp(-r * r / .085 - max(q.y, 0.) * 3.)
        * (.2 + .8 * sat((dot(n, normalize(vec3(q.x, .09 + r, q.z))) + .3) / 1.3));
    }
    if (uTouch.w >= 0.) {
      vec2 q = p.xz - uTouch.xy;
      float d = length(q), f = uTouch.w - d, e = -f / (.16 + uTouch.w * .10);
      e *= e > 0. ? 1.9 : .62;
      // it shines from the crest, a hand above the ground
      vec3 l = normalize(vec3(q.x / max(d, .01) * f, max(.13 - p.y * .2, .03), q.y / max(d, .01) * f));
      k += uTouch.z * exp(-e * e) * .34 * (.2 + .8 * sat((dot(n, l) + .25) / 1.25))
        * exp(-max(p.y - .2, 0.) * .9);
    }
    return (al + .03) * vec3(1., .72, .38) * k;
  }
  vec4 shade(Surf s, vec2 px) { // rgb radiance, a = share that is ambient
    vec3 V = normalize(uCam - s.p);
    float nv = clamp(dot(s.n, V), .05, 1.);
    float sh = 1.;
    vec3 dir = vec3(0), L = uSunDir;
    float nl = dot(s.n, L), lit = dot(uSunCol, vec3(1));
    if (lit > 1e-4) {
      float need = max(nl, s.trans.g > 0. ? 1. : 0.);
      if (need > 0.) {
#ifndef NOSUNSHADOW
        sh = sunShadow(s.p, s.ng * sign(dot(s.ng, L) + 1e-4), px);
#endif
        float d = sat((nl + s.wrap) / (1. + s.wrap));
        vec3 H = normalize(L + V);
        float nh = sat(dot(s.n, H)), fr = s.f0 + (1. - s.f0) * pow(1. - sat(dot(V, H)), 5.);
        vec3 k = s.alb * d + fr * ggx(nh, s.rough) * vis1(max(nl, 0.), nv, s.rough) * PI
          * max(nl, 0.);
        k += s.trans * (sat(-nl * .8 + .2) * .75 + .55 * pow(sat(dot(-V, L)), 6.) * sat(1. - nl));
        dir += k * uSunCol * sh;
      }
    }
    if (uFire.w > .001) {
      vec3 fl = uFire.xyz - s.p;
      float d2 = dot(fl, fl);
      float at = uFire.w / (d2 + .20);
      if (at > .0004) {
        vec3 l = fl / sqrt(d2);
        float fs = fireShadow(s.p, ign(px, uFrame) * 6.283);
        float n1 = dot(s.n, l);
        vec3 H = normalize(l + V);
        // flames are no point: the nearer they are, the wider and softer their glint
        float wide = sqrt(min(max(s.rough * s.rough, .09) + .08 / sqrt(d2 + .01), 1.));
        dir += (s.alb * sat((n1 + s.wrap + .08) / (1.08 + s.wrap)) + s.trans * sat(-n1) * .6
          + (s.f0 + (max(1. - s.rough, s.f0) - s.f0) * pow(1. - sat(dot(V, H)), 5.))
          * ggx(sat(dot(s.n, H)), wide) * vis1(max(n1, 0.), nv, s.rough) * PI
          * max(n1, 0.)) * uFireCol * at * fs + s.alb * vec3(1., .74, .52) * uFireCol * at
          * mix(.085, .04, sat(s.n.y)) * s.ao;
      }
    } // and what the lit ground throws back
    vec3 am = (shE(s.n) * s.vis + uBounce * (.5 - .5 * s.n.y) * (.35 + .65 * s.vis)) * s.alb;
    am += s.trans * shE(-s.n) * s.vis * .55;
    float fa = s.f0 + (max(1. - s.rough, s.f0) - s.f0) * pow(1. - nv, 5.);
    am += skyLow(reflect(-V, s.n), 1. + s.rough * 5.) * fa * s.vis * (1. - .75 * s.rough);
    am *= s.ao;
    vec3 w = touched(s.p, s.n, s.alb) * s.ao, c = dir + am + w;
    return vec4(c, sat(dot(am + w * .6, LUM) / max(dot(c, LUM), 1e-5)));
  }
  vec3 fwdFog(vec3 c, vec3 p) {
    if (uFwdFog < .5) return c;
    vec3 v = p - uCam;
    float d = length(v);
    v /= d;
    float t = exp(-d * uFogP.x * .6);
    return mix(skyLow(normalize(vec3(v.x, .06, v.z)), 3.) + uFogSun * pow(sat(dot(v, uSunDir)), 8.),
      c, t);
  }
`;
export const OUT = /* glsl */ `
  layout(location = 0) out vec4 oCol;
  layout(location = 1) out vec4 oAux;
  void emit(vec4 c, vec3 n, float react) {
    if (isnan(dot(c.rgb, vec3(1)))) c.rgb = vec3(0);
    oCol = vec4(clamp(c.rgb, vec3(0), vec3(400)), c.a); // one bad pixel would become a cluster in the lens blur
    oAux = vec4(octE(n), react, 1.);
  }
`;
