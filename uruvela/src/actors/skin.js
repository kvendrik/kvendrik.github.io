// Skin: scanned relief that deepens with age, two paintings of the same hand (young, old), light bleeding red through thin edges.
export const SKIN_VS = /* glsl */ `
  in vec2 aN, aUV;
  in vec4 aT, aJ, aW;
  uniform mat4 uB[NB];
  uniform vec3 uLo, uEx;
  uniform float uFlip;
  out vec3 vP, vN, vT;
  out vec2 vU;
  flat out float vS, vI;
  vec3 oct(vec2 e) {
    vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y));
    float t = max(-n.z, 0.);
    n.xy += vec2(n.x >= 0. ? -t : t, n.y >= 0. ? -t : t);
    return normalize(n);
  }
  void main() {
    mat4 m = uB[int(aJ.x)] * aW.x + uB[int(aJ.y)] * aW.y + uB[int(aJ.z)] * aW.z + uB[int(aJ.w)]
      * aW.w;
    vP = (m * vec4(position * uEx + uLo, 1.)).xyz;
    vN = mat3(m) * oct(aN);
    vT = mat3(m) * oct(aT.xy / 127.);
    vS = sign(aT.z) * uFlip;
    vI = aT.w;
    vU = aUV;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
  }
`;
export const SKIN_FS = /* glsl */ `
  in vec3 vP, vN, vT;
  in vec2 vU;
  flat in float vS, vI;
  uniform sampler2D tS, tO, tR;
  uniform float uAge, uFade;
  void main() {
    vec3 n = normalize(vN), t = normalize(vT - n * dot(n, vT)), b = cross(n, t) * vS;
    vec4 y = texture(tS, vU);
    vec3 o = texture(tO, vU).rgb, r = texture(tR, vU).xyz;
    y.rgb = pow(y.rgb, vec3(2.2));
    o = pow(o, vec3(2.2));
    float nail = 1. - y.a;
    float pt = texture(uNoise, vU * 2.7).r, a = smoothstep(0., 1., sat(uAge * 1.5 - pt * .5));
    vec2 s = vec2(r.x - .502, .502 - r.y) * 4.76;
    s *= mix(.80, 1.95, a) * (1. - .7 * nail);
    vec3 N = normalize(n + t * s.x + b * s.y);
    float cv = (r.z - .5) * 2., h = clamp(cv, -1., 1.);
    vec3 al = mix(y.rgb, o, a);
    al *= 1. + h * mix(.10, .42, a);
    al = mix(al, vec3(dot(al, LUM)) * vec3(1.08, .98, .90), a * .18);
    vec3 V = normalize(uCam - vP);
    float nv = sat(dot(N, V)), thin = pow(1. - nv, 2.2);
    Surf q = Surf(vP, N, n, al, vec3(.34, .050, .018) * (.03 + .60 * thin * thin) * mix(1., .62, a),
      mix(mix(.50, .60, a) - h * .06, .30, nail), mix(.028, .045, nail), 1.,
      sat(1. + h * mix(.25, .7, a)), mix(.30, .20, a));
    vec4 k = shade(q, gl_FragCoord.xy);
    emit(k, N, .55);
  }
`;
