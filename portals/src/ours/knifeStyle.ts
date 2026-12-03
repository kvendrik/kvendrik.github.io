// knifeStyle.ts (ours): the found knife restyled to fit the cistern: a pattern-welded (Damascus) clip-point blade, a
// silver spacer and bolster engraved with a sun disc and scrolls, and a carved ebony handle (glyph cartouches, a step-fret
// band, feather scales, and a head in profile under a feathered headdress for the pommel). THREE and TSL are passed in,
// never imported, like knife.js, so the same file serves the game, the workshop and the standalone sprite page.
//
// Model: models/knife_ceremonial.gltf.json, built by scratchpad/knifestyle/build.py. It is a restyle of "Shabby Knife"
// by Hesoyam (sketchfab.com/soup110), CC BY 4.0: the knife space, size and grip follow that model; the blade, bolster and
// handle are modelled from code. One mesh, one material, four vertex buffers (position, normal, uv, _aux).
//
// Knife space (metres), as knife.js: origin mid-grip, +Y toward the tip, +Z toward the edge (spine -Z), +X out of a flat.
// `_aux` = (blade: across 0 spine..1 edge, distance to the edge, half-thickness | slabs: inside distance, -, -), w = part
// (0 blade, 1 silver, 2 wood). The silver and wood carry an object-space normal atlas (the glTF's normalTexture slot, in
// object space for the +X side; the -X side mirrors it) and an "hac" atlas (R ambient occlusion, G convexity 0.5 flat,
// B recess depth) in the occlusion slot.
//
//   const K = createStyledKnife(THREE, gltf, TSL, { found: 1 });  // same shape as createKnife's result
//   K.setFound(0.3);                                                // 0 cleaned and polished .. 1 as found in the cistern
/* eslint-disable @typescript-eslint/no-explicit-any */

export const KNIFE_STYLE_CREDIT =
  'Ceremonial knife: a restyle of "Shabby Knife" by Hesoyam (sketchfab.com/soup110), CC BY 4.0; blade, bolster and carvings modelled from code';

export type StyledKnifeOptions = {
  found?: number; // 0 cleaned .. 1 found (dust in the carving, tarnish, a dull patina on the steel)
  envNode?: any; // an environment stand-in for rooms without an environment map (see knife.js)
  pattern?: number; // Damascus layer scale (1 = default)
};

export function createStyledKnife(THREE: any, gltf: any, TSL: any, opts: StyledKnifeOptions = {}) {
  let src: any = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o: any) => {
    if (!src && o.isMesh) src = o;
  });
  if (!src) throw new Error("knifeStyle: no mesh in model");
  const geo = src.geometry.clone();
  geo.applyMatrix4(src.matrixWorld);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const norTex = src.material.normalMap, hacTex = src.material.aoMap || src.material.occlusionMap;
  for (const t of [norTex, hacTex]) if (t) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; }
  const { mat, found } = styledMaterial(THREE, TSL, norTex, hacTex, opts);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "knife";
  mesh.receiveShadow = true;
  const object = new THREE.Group();
  object.name = "knifeRoot";
  object.add(mesh);
  const pos = geo.attributes.position;
  const verts = new Float32Array(pos.array.length);
  verts.set(pos.array);
  const bb = geo.boundingBox;
  return {
    object, mesh, material: mat, geometry: geo, verts, length: bb.max.y - bb.min.y, credit: KNIFE_STYLE_CREDIT,
    marks: { bladeY: 0.0545, guardLo: 0.0362, guardHi: 0.055, tipY: bb.max.y, pommelY: bb.min.y, gripRadius: 0.0115, guardHalf: 0.0118 },
    uniforms: { found },
    setFound(v: number) { found.value = v; },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

function styledMaterial(THREE: any, T: any, norTex: any, hacTex: any, opts: StyledKnifeOptions) {
  const m = new THREE.MeshPhysicalNodeMaterial();
  m.name = "knifeCeremonial";
  const {
    float, vec3, mix, smoothstep, clamp, abs, max, min, sin, sign, normalize, step, texture, uv, attribute, positionLocal,
    normalView, transformNormalToView, uniform, mx_noise_float, mx_fractal_noise_float, dot, fwidth,
  } = T;
  const found = uniform(opts.found ?? 0);
  const one = float(1);
  const fbm = (q: any, o = 3) => mx_fractal_noise_float(q, o, 2.0, 0.5);
  const nz = (q: any) => mx_noise_float(q);
  const aux = attribute("_aux", "vec4");
  const part = aux.w;
  const wood = step(1.5, part), silver = step(0.5, part).sub(wood), blade = one.sub(step(0.5, part));
  const P = positionLocal.mul(1000); // mm
  const ax = abs(P.x);

  // ------------------------------------------------------------------ the blade: pattern-welded steel
  // Layers forged flat, twisted and folded (a domain-warped field), then ground: on the flats the etch shows the field's
  // contours as flowing lines stretched along the blade; on the bevels the grind cuts across the layers (|x| enters the
  // field), so the lines crowd into bands that follow the edge.
  const ps = float(opts.pattern ?? 1);
  const q = vec3(P.y.mul(0.022), P.z.mul(0.075), float(0.37)).div(ps);
  const w1 = vec3(fbm(q.mul(0.8).add(vec3(1.7, 9.2, 0.3)), 2), fbm(q.mul(0.8).add(vec3(8.3, 2.8, 5.1)), 2), float(0));
  const q2 = q.add(w1.mul(1.35));
  const field = P.z.mul(0.2).add(fbm(q2, 2).mul(1.5)).add(ax.mul(0.7)).add(nz(q2.mul(2.7)).mul(0.08));
  const lay = field.div(float(0.17).mul(ps));
  const aa = smoothstep(0.42, 0.14, fwidth(lay));                                  // bands too fine for the pixel fade to grey
  const s1 = sin(lay.mul(6.2832));
  const s2 = sin(lay.mul(6.2832 * 2.0).add(fbm(q2.mul(2.3), 2).mul(1.6)));
  const nickel = smoothstep(-0.05, 0.62, s1.mul(0.85).add(s2.mul(0.22)));         // the bright nickel-rich layers
  const fineL = smoothstep(0.55, 0.95, sin(lay.mul(6.2832 * 3.0))).mul(smoothstep(0.3, 0.1, fwidth(lay.mul(3))));
  const etch = mix(float(0.3), clamp(nickel.add(fineL.mul(0.16)), 0, 1), aa);
  const across = aux.x, toEdge = aux.y.mul(1000);
  const honed = smoothstep(1.15, 0.85, toEdge).mul(blade);                         // the honed edge bevel (~1 mm)
  const spineF = smoothstep(0.012, 0.0, across);
  // polish scratches along the edge bevel, and the fine grind lines that run with the grind
  const scratch = nz(vec3(P.y.mul(0.35), P.z.mul(22), ax.mul(22)));
  const darkSteel = vec3(0.05, 0.05, 0.055), brightSteel = vec3(0.4, 0.4, 0.39);
  let bladeCol = mix(darkSteel, brightSteel, etch);
  bladeCol = mix(bladeCol, vec3(0.66, 0.655, 0.64).mul(scratch.mul(0.05).add(1)), honed.mul(0.88));
  bladeCol = mix(bladeCol, bladeCol.mul(0.8).add(vec3(0.06)), spineF.mul(0.5));
  let bladeR = mix(float(0.4), float(0.24), etch).add(scratch.mul(0.025));
  bladeR = mix(bladeR, float(0.13).add(scratch.mul(0.03)), honed);
  // as found: a dull, brownish bloom and water spots on the steel, darker in the fuller; the edge only a little dulled
  const bloomN = fbm(P.mul(0.22).add(vec3(3.3, 1.1, 0.2)), 4);
  const bloom = smoothstep(-0.15, 0.45, bloomN).mul(found);
  const spots = smoothstep(0.22, 0.1, T.mx_worley_noise_float(P.mul(0.9).add(vec3(0.5, 2.0, 1.0)))).mul(found).mul(smoothstep(0.0, 0.4, nz(P.mul(0.12))));
  bladeCol = mix(bladeCol, bladeCol.mul(vec3(0.72, 0.6, 0.46)), bloom.mul(0.55));
  bladeCol = mix(bladeCol, vec3(0.08, 0.06, 0.045), spots.mul(0.7));
  bladeR = mix(bladeR, bladeR.add(0.22), bloom.mul(0.8).add(spots.mul(0.4)).min(1));

  // ------------------------------------------------------------------ maps for the slabs
  const tn = norTex ? texture(norTex, uv()).xyz.mul(2).sub(1) : vec3(1, 0, 0);
  const nObj = normalize(vec3(tn.x.mul(sign(positionLocal.x)), tn.y, tn.z));
  const hac = hacTex ? texture(hacTex, uv()) : T.vec4(1, 0.5, 0, 1);
  const ao = hac.x, conv = hac.y, rec = hac.z;
  const cavity = one.sub(ao);

  // ------------------------------------------------------------------ silver: engraved, polished on the high points
  const tarnN = fbm(P.mul(0.35).add(vec3(7.1, 0.2, 3.3)), 3);
  const tarnish = clamp(float(0.12).add(found.mul(0.55)).add(tarnN.mul(0.25)), 0, 1);  // a warm film over the flats
  const matte = smoothstep(0.12, 0.3, rec);                                           // the stippled ground
  const deep = smoothstep(0.45, 0.8, rec).max(smoothstep(0.7, 0.35, ao));             // engraved lines and pits
  const high = smoothstep(0.52, 0.62, conv);
  let silverCol = mix(vec3(0.96, 0.94, 0.9), vec3(0.74, 0.64, 0.5), tarnish.mul(one.sub(high.mul(0.7))));
  silverCol = mix(silverCol, vec3(0.2, 0.17, 0.13), matte.mul(float(0.72).add(found.mul(0.2))));
  silverCol = mix(silverCol, vec3(0.03, 0.025, 0.02), deep.mul(0.95));
  let silverR = mix(float(0.2).add(tarnish.mul(0.12)), float(0.1), high);
  silverR = mix(silverR, float(0.55), matte);
  silverR = mix(silverR, float(0.75), deep);
  silverR = silverR.add(nz(vec3(P.y.mul(4.0), P.z.mul(0.3), P.x.mul(0.3))).mul(0.02));  // hand polish strokes

  // ------------------------------------------------------------------ wood: carved ebony, waxed, rubbed by hands
  const gw = fbm(vec3(P.y.mul(0.018), P.z.mul(0.22), P.x.mul(0.22)).add(vec3(2.2, 4.4, 1.1)), 2);
  const grainS = sin(P.z.mul(2.6).add(P.x.mul(2.6)).add(gw.mul(7.0)));
  const streak = smoothstep(0.6, 1.0, grainS).mul(smoothstep(-0.1, 0.6, fbm(vec3(P.y.mul(0.01), P.z.mul(0.12), P.x.mul(0.12)).add(9.0), 2)));
  const pores = smoothstep(0.6, 0.85, nz(vec3(P.y.mul(0.5), P.z.mul(7.0), P.x.mul(7.0)))).mul(0.5);
  let woodCol = mix(vec3(0.019, 0.014, 0.011), vec3(0.055, 0.036, 0.024), streak.mul(0.6));
  woodCol = woodCol.mul(one.sub(pores.mul(0.35)));
  woodCol = mix(woodCol, woodCol.mul(1.3).add(vec3(0.006, 0.004, 0.003)), high.mul(0.6));   // rubbed high points
  woodCol = mix(woodCol, vec3(0.008, 0.006, 0.005), smoothstep(0.15, 0.7, rec).mul(0.6).add(cavity.mul(0.6)).min(0.85));
  let woodR = mix(float(0.4), float(0.26), high).add(pores.mul(0.1));
  woodR = mix(woodR, float(0.72), smoothstep(0.2, 0.7, rec));
  // as found: pale cistern dust packed into the carving, a grey bloom on the wax
  const dustN = smoothstep(-0.25, 0.35, fbm(P.mul(0.6).add(vec3(5.5, 1.5, 9.5)), 3));
  const dustW = found.mul(smoothstep(0.47, 0.36, conv).mul(smoothstep(0.95, 0.6, ao)).max(smoothstep(0.8, 0.5, ao))).mul(dustN).mul(wood.add(silver.mul(0.7)));
  const bloomW = found.mul(0.3).mul(smoothstep(-0.2, 0.6, fbm(P.mul(0.25).add(2.0), 3)));
  woodCol = mix(woodCol, vec3(0.16, 0.145, 0.13), bloomW.mul(0.4));
  woodR = mix(woodR, float(0.7), bloomW);

  // ------------------------------------------------------------------ combine
  let col = blade.mul(bladeCol).add(silver.mul(silverCol)).add(wood.mul(woodCol));
  col = mix(col, vec3(0.5, 0.43, 0.33), dustW.mul(0.85));
  m.colorNode = col;
  m.metalnessNode = blade.add(silver.mul(mix(float(1), float(0.55), deep.mul(0.8)))).mul(one.sub(dustW.mul(0.9)));
  m.roughnessNode = clamp(blade.mul(bladeR).add(silver.mul(silverR)).add(wood.mul(woodR)), 0.06, 1).max(dustW.mul(0.95));
  // wax on the wood: a thin clear coat, thinner as found
  m.clearcoatNode = wood.mul(float(0.35).sub(found.mul(0.3))).mul(one.sub(dustW)).mul(one.sub(smoothstep(0.2, 0.6, rec)));
  m.clearcoatRoughnessNode = float(0.28).add(found.mul(0.25));
  // the carving's own occlusion (the forms are lit for real)
  m.aoNode = mix(one, ao, blade.oneMinus().mul(0.9));
  const slab = one.sub(blade);
  const nMap = normalize(transformNormalToView(nObj));
  m.normalNode = normalize(mix(normalView, nMap, slab));
  if (opts.envNode) m.envNode = opts.envNode;
  void dot; void max; void min;
  return { mat: m, found };
}
