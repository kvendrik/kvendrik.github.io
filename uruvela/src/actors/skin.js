// Skin: scanned relief that deepens with age, two paintings of the same hand (young, old), light bleeding red through thin edges.
export const BARE = /* glsl */ `
  // the same skin where nothing is painted: shoulder, chest and feet, and the arm where it meets them
  vec3 bare(vec3 p) {
    float a = texture(uNoise, p.xy * 2.3 + p.z * 1.7).r, b = texture(uNoise, p.zy * 9. + p.x * 6.).g;
    return vec3(.353, .181, .105) * (.82 + .24 * a + .12 * b);
  }
  // and in the shade it keeps some warmth of its own
  vec3 warm(vec4 k, vec3 al) {
    return mix(k.rgb, dot(k.rgb, LUM) * al / max(dot(al, LUM), 1e-3), .5 * k.a);
  }
`;
export const SKIN_VS = /* glsl */ `
  in vec2 aN, aUV;
  in vec4 aT, aJ, aW;
  uniform mat4 uB[NB];
  uniform vec3 uLo, uEx;
  uniform vec4 uUp;
  uniform float uFlip;
  out vec3 vP, vN, vT, vQ;
  out vec2 vU;
  out float vK, vL;
  flat out float vS;
  vec3 oct(vec2 e) {
    vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y));
    float t = max(-n.z, 0.);
    n.xy += vec2(n.x >= 0. ? -t : t, n.y >= 0. ? -t : t);
    return normalize(n);
  }
  void main() {
    mat4 m = uB[int(aJ.x)] * aW.x + uB[int(aJ.y)] * aW.y + uB[int(aJ.z)] * aW.z + uB[int(aJ.w)]
      * aW.w;
    vQ = position * uEx + uLo;
    vP = (m * vec4(vQ, 1.)).xyz;
    vL = dot(uUp, vec4(vQ, 1.));
    vN = mat3(m) * oct(aN);
    vT = mat3(m) * oct(aT.xy / 127.);
    vS = sign(aT.z) * uFlip;
    vK = aT.w / 3.;
    vU = aUV;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
  }
`;
export const SKIN_FS =
  BARE +
  /* glsl */ `
  in vec3 vP, vN, vT, vQ;
  in vec2 vU;
  in float vK, vL; // thickness of the flesh in mm; metres down from the shoulder
  flat in float vS;
  uniform sampler2D tS, tO, tR;
  uniform float uAge, uFade;
  void main() {
    vec3 n = normalize(vN), t = normalize(vT - n * dot(n, vT)), b = cross(n, t) * vS;
    vec4 y = texture(tS, vU);
    vec3 o = texture(tO, vU).rgb, r = texture(tR, vU).xyz;
    y.rgb = pow(y.rgb, vec3(2.2));
    o = pow(o, vec3(2.2));
    float nail = sat(2. - 2. * y.a);
    float pt = texture(uNoise, vU * 2.7).r, a = smoothstep(0., 1., sat(uAge * 1.5 - pt * .5));
    vec2 s = vec2(r.x - .502, .502 - r.y) * 4.76;
    s *= mix(.80, 1.95, a) * (1. - .7 * nail);
    vec3 N = normalize(n + t * s.x + b * s.y);
    float cv = (r.z - .5) * 2., h = clamp(cv, -1., 1.);
    vec3 al = mix(mix(y.rgb, bare(vQ), smoothstep(.245, .180, vL)), o, a);
    al *= 1. + h * mix(.10, .42, a);
    al = mix(al, vec3(dot(al, LUM)) * vec3(1.08, .98, .90), a * .18);
    vec3 V = normalize(uCam - vP);
    // light comes through where the flesh is thin (vK: its thickness in mm), redder the further it had to go
    float way = vK * (.22 + .78 * sat(dot(n, V)));
    vec3 through = vec3(.50, .26, .15) * exp(-way / vec3(4.2, 1.6, 1.)) * mix(1., .62, a);
    Surf q = Surf(vP, N, n, al, through, mix(mix(.50, .60, a) - h * .06, .36, nail),
      mix(.028, .042, nail), 1., sat(1. + h * mix(.25, .7, a)), mix(.30, .20, a));
    vec4 k = shade(q, gl_FragCoord.xy);
    k.rgb = warm(k, al);
    emit(k, N, .55);
  }
`;
