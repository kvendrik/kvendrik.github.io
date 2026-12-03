// knife.js: the old knife the player finds on the hall's floor (three.js; THREE and TSL are passed in, never imported).
//
// Model: "Shabby Knife" by Hesoyam (sketchfab.com/soup110), licensed CC BY 4.0
// (https://creativecommons.org/licenses/by/4.0/). Converted from the GLB to models/knife.gltf.json (buffers embedded as
// a data URI, textures downscaled to 1k); the geometry is used as is, rescaled to a real knife's size.
//
// The scan's own maps are kept (base colour, metal/roughness, normal, occlusion), and the age is layered over them in a
// TSL node material: rust patches grown from object-space noise (orange-brown, with darker flaking scale round their
// rims and along the spine and guard), pitting, a dull grey steel where it is bare and a thin brighter line where the
// edge was once honed; the handle darkened with grime in its cavities and polished a little where a hand wore it; dust
// in the crevices. Everything is in the knife's own space, so the rust stays put as it is turned in the hand.
//
// Knife space (metres): origin at the middle of the grip, +Y along the blade toward the tip, +Z toward the edge (the
// spine is -Z), +X out of one flat of the blade.

export const KNIFE_CREDIT = '"Shabby Knife" by Hesoyam (sketchfab.com/soup110), CC BY 4.0';
// Overall length, pommel to tip. A heavy fighting/utility knife: a 0.17 m blade on a 0.1 m round grip.
export const KNIFE_LENGTH = 0.28;

// Proportions of the scan along its length (fractions of the whole, measured from the pommel end): the grip runs from
// the pommel's shoulder to the guard, the guard sits at about 0.35, the blade from 0.39 to the tip.
const GRIP_MID = 0.2035, GUARD_LO = 0.3482, GUARD_HI = 0.4011, BLADE_LO = 0.3905;

export function createKnife(THREE, gltf, TSL, opts = {}) {
  const length = opts.length || KNIFE_LENGTH;
  let src = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => { if (!src && o.isMesh) src = o; });
  if (!src) throw new Error('knife: no mesh in model');
  const geo = src.geometry.clone();
  geo.applyMatrix4(src.matrixWorld);
  geo.computeBoundingBox();
  const bb = geo.boundingBox, len = bb.max.y - bb.min.y;
  const s = length / len, y0 = bb.min.y + GRIP_MID * len;
  geo.translate(0, -y0, 0); geo.scale(s, s, s);
  // The scan's edge is its +Z side (the blade thins to nothing there); checked, and turned round if it ever is not.
  const pos = geo.attributes.position, n = pos.count;
  const bladeY = (BLADE_LO - GRIP_MID) * length, guardLo = (GUARD_LO - GRIP_MID) * length, guardHi = (GUARD_HI - GRIP_MID) * length;
  {
    let thinHi = 0, cHi = 0, thinLo = 0, cLo = 0;
    for (let i = 0; i < n; i++) {
      const y = pos.getY(i), z = pos.getZ(i), x = Math.abs(pos.getX(i));
      if (y < bladeY + 0.01) continue;
      if (z > 0.008) { thinHi += x; cHi++; } else if (z < -0.008) { thinLo += x; cLo++; }
    }
    if (cHi && cLo && thinHi / cHi > thinLo / cLo) geo.rotateY(Math.PI);
  }
  geo.computeBoundingBox(); geo.computeBoundingSphere();

  // ---- per-vertex wear data: (across the blade 0 spine .. 1 edge, distance to the edge, convexity, region)
  const nb = 64, zmin = new Float32Array(nb).fill(1), zmax = new Float32Array(nb).fill(-1);
  const tipY = geo.boundingBox.max.y, bin = (y) => clamp(Math.floor((y - bladeY) / (tipY - bladeY) * nb), 0, nb - 1);
  for (let i = 0; i < n; i++) {
    const y = pos.getY(i); if (y < bladeY) continue;
    const b = bin(y), z = pos.getZ(i); zmin[b] = Math.min(zmin[b], z); zmax[b] = Math.max(zmax[b], z);
  }
  for (let b = 1; b < nb; b++) if (zmin[b] > zmax[b]) { zmin[b] = zmin[b - 1]; zmax[b] = zmax[b - 1]; }
  // convexity from the welded mesh (seams split vertices; they are joined by position for this)
  const key = (i) => `${Math.round(pos.getX(i) * 4e4)},${Math.round(pos.getY(i) * 4e4)},${Math.round(pos.getZ(i) * 4e4)}`;
  const weld = new Map(), wid = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = key(i); if (!weld.has(k)) weld.set(k, weld.size); wid[i] = weld.get(k); }
  const W = weld.size, wn = new Float32Array(W * 3), wp = new Float32Array(W * 3), curv = new Float32Array(W), cw = new Float32Array(W);
  const nrm = geo.attributes.normal;
  for (let i = 0; i < n; i++) { const w = wid[i]; wn[w * 3] += nrm.getX(i); wn[w * 3 + 1] += nrm.getY(i); wn[w * 3 + 2] += nrm.getZ(i); wp[w * 3] = pos.getX(i); wp[w * 3 + 1] = pos.getY(i); wp[w * 3 + 2] = pos.getZ(i); }
  for (let w = 0; w < W; w++) { const l = Math.hypot(wn[w * 3], wn[w * 3 + 1], wn[w * 3 + 2]) || 1; wn[w * 3] /= l; wn[w * 3 + 1] /= l; wn[w * 3 + 2] /= l; }
  const idx = geo.index ? geo.index.array : null, tri = idx ? idx.length : n;
  const edge = (a, b) => {
    const dx = wp[b * 3] - wp[a * 3], dy = wp[b * 3 + 1] - wp[a * 3 + 1], dz = wp[b * 3 + 2] - wp[a * 3 + 2], d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < 1e-12) return;
    const k = ((wn[b * 3] - wn[a * 3]) * dx + (wn[b * 3 + 1] - wn[a * 3 + 1]) * dy + (wn[b * 3 + 2] - wn[a * 3 + 2]) * dz) / d2;
    curv[a] += k; cw[a]++; curv[b] += k; cw[b]++;
  };
  for (let t = 0; t < tri; t += 3) {
    const a = wid[idx ? idx[t] : t], b = wid[idx ? idx[t + 1] : t + 1], c = wid[idx ? idx[t + 2] : t + 2];
    edge(a, b); edge(b, c); edge(c, a);
  }
  const wear = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const y = pos.getY(i), z = pos.getZ(i), w = wid[i];
    let across = 0, toEdge = 1;
    if (y >= bladeY) {
      const f = (y - bladeY) / (tipY - bladeY) * nb - 0.5, b0 = clamp(Math.floor(f), 0, nb - 1), b1 = Math.min(nb - 1, b0 + 1), u = clamp(f - b0, 0, 1);
      const lo = zmin[b0] + (zmin[b1] - zmin[b0]) * u, hi = zmax[b0] + (zmax[b1] - zmax[b0]) * u;
      across = clamp((z - lo) / Math.max(1e-4, hi - lo), 0, 1); toEdge = Math.max(0, hi - z);
    }
    const region = y >= bladeY + 0.002 ? 2 : y >= guardLo - 0.001 && y <= guardHi ? 1 : y < -0.042 ? 3 : 0; // blade, guard, pommel, grip
    wear.set([across, toEdge, cw[w] ? curv[w] / cw[w] * 0.001 : 0, region], i * 4); // convexity in 1/mm
  }
  geo.setAttribute('aWear', new THREE.BufferAttribute(wear, 4));

  const mat = rustMaterial(THREE, TSL, src.material, opts);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'knife'; mesh.receiveShadow = true;
  // It casts no shadow map shadow: the hall draws its sun's shadow map once, when the room comes up, so a moving caster
  // would leave its shadow behind. A soft contact shadow is drawn under it on the floor instead (hands.js).
  const object = new THREE.Group(); object.name = 'knifeRoot'; object.add(mesh);
  // vertices kept for placing it on the floor (lowest point) and the near-plane check
  const verts = new Float32Array(pos.array.length); for (let i = 0; i < n; i++) { verts[i * 3] = pos.getX(i); verts[i * 3 + 1] = pos.getY(i); verts[i * 3 + 2] = pos.getZ(i); }
  return {
    object, mesh, material: mat, geometry: geo, verts, length, credit: KNIFE_CREDIT,
    marks: { bladeY, guardLo, guardHi, tipY, pommelY: geo.boundingBox.min.y, gripRadius: 0.54 * s, guardHalf: 0.76 * s },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------------------------------------------------------------- the material
const SRC_KEYS = ['map', 'metalnessMap', 'roughnessMap', 'normalMap', 'aoMap', 'side'];
function rustMaterial(THREE, T, src, opts) {
  const Cls = (T && THREE.MeshStandardNodeMaterial) || THREE.MeshStandardMaterial;
  const m = new Cls();
  if (src) for (const k of SRC_KEYS) if (src[k] !== undefined && src[k] !== null) m[k] = src[k];
  if (src && src.normalScale && m.normalScale) m.normalScale.copy(src.normalScale);
  m.metalness = 1; m.roughness = 1; m.name = 'knifeRust';
  if (!T || !m.isNodeMaterial) { m.color.setRGB(0.55, 0.42, 0.36); m.roughness = 0.75; m.metalness = 0.4; return m; }
  const { float, vec3, mix, smoothstep, clamp: cl, abs, max, min, pow, dot, cross, normalize, sign, dFdx, dFdy, length, Fn, step } = T;
  const one = float(1);
  const P = T.positionLocal, Wr = T.attribute('aWear', 'vec4');
  const across = Wr.x, toEdge = Wr.y, convex = Wr.z, region = Wr.w;
  const blade = step(1.5, region), guard = step(0.5, region).mul(one.sub(blade)).mul(one.sub(step(2.5, region))), pommel = step(2.5, region);
  const grip = one.sub(blade).sub(guard).sub(pommel).max(0), steelParts = blade.add(guard).add(pommel).min(1);
  const nz = (q) => T.mx_noise_float(q); // ~[-1, 1]
  const fbm = (q, o) => T.mx_fractal_noise_float(q, o, 2.03, 0.55);
  const L = opts.rust ?? 1; // overall amount of rust (0 = bare scan)
  // where rust gathers on a blade: the spine, the ricasso by the guard, the tip, the flats' low spots; the edge less
  const spineK = smoothstep(0.35, 0.0, across), nearGuard = smoothstep(0.075, 0.05, P.y).mul(blade), tip = smoothstep(0.17, 0.2, P.y);
  const edgeK = smoothstep(0.0035, 0.0006, toEdge).mul(blade);
  const big = fbm(P.mul(34).add(vec3(3.1, 0.7, 1.9)), 4), mid = nz(P.mul(150).add(7.3)), fine = fbm(P.mul(620), 2);
  const bias = float(-0.2).add(spineK.mul(0.26)).add(nearGuard.mul(0.24)).add(tip.mul(0.1)).add(guard.mul(0.26)).add(pommel.mul(0.12)).sub(edgeK.mul(0.5));
  // rust density, then freckles that grow and run together into patches where it is dense
  const D = big.add(mid.mul(0.16)).add(bias).add(float(L).sub(1).mul(0.4));
  const spotD = T.mx_worley_noise_float(P.mul(150).add(vec3(5.3, 2.1, 0.4)));
  const spotR = cl(D.mul(0.9).add(0.33), 0, 1.1);
  const r = max(D, spotR.sub(spotD).mul(0.6).sub(0.05)).add(fine.mul(0.05));
  const cover = smoothstep(-0.01, 0.07, r).mul(steelParts);        // any rust at all
  const crust = smoothstep(0.14, 0.45, r).mul(steelParts);          // thick, raised scale
  const rimN = fbm(P.mul(900).add(2.2), 2);
  const rim = smoothstep(-0.05, 0.0, r).sub(smoothstep(0.03, 0.1, r)).max(0).mul(smoothstep(-0.25, 0.2, rimN)).mul(steelParts); // flaking edge of each patch
  const stain = smoothstep(-0.4, 0.0, D).mul(0.35).mul(steelParts); // a thin brown bloom on the steel round the rust
  // pitting: small dark cells pocked through the rust and the stained steel
  const wor = T.mx_worley_noise_float(P.mul(380).add(vec3(0.3, 1.7, 2.9)));
  const pits = smoothstep(0.32, 0.12, wor).mul(cover.mul(0.8).add(stain.mul(0.5))).mul(smoothstep(-0.3, 0.4, nz(P.mul(90))));
  // convex edges of the guard and pommel and the spine: rubbed bare and darkened, flaking
  const corner = smoothstep(0.08, 0.45, convex).mul(steelParts);
  // ---- colour
  const scan = T.materialColor.rgb;
  const lum = dot(scan, vec3(0.3, 0.59, 0.11));
  const bare = vec3(0.15, 0.15, 0.155).mul(lum.mul(1.4).add(0.55)).mul(fine.mul(0.12).add(1));       // dull grey steel, the scan's scratches kept in it
  const orange = vec3(0.2, 0.062, 0.02), brown = vec3(0.085, 0.034, 0.015), dark = vec3(0.026, 0.013, 0.008);
  const grain = fbm(P.mul(1400).add(1.3), 2);
  const rustCol = mix(mix(orange, brown, smoothstep(-0.5, 0.6, mid.add(fine.mul(0.8)).add(grain.mul(0.5)))), dark, crust.mul(0.3).add(smoothstep(0.45, 0.8, r).mul(0.45))).mul(grain.mul(0.25).add(1));
  let steelCol = mix(bare, bare.mul(vec3(0.8, 0.55, 0.38)), stain);
  steelCol = mix(steelCol, rustCol, cover);
  steelCol = mix(steelCol, dark.mul(1.3), rim.mul(0.75).add(corner.mul(0.35)).min(0.9));
  steelCol = mix(steelCol, dark.mul(0.6), pits.mul(0.85));
  // the honed edge: a thin line of brighter, cleaner steel along the cutting edge
  const honed = smoothstep(0.0011, 0.0002, toEdge).mul(blade).mul(smoothstep(0.03, 0.3, nz(P.mul(60).add(4.4)).add(0.6)));
  steelCol = mix(steelCol, vec3(0.5, 0.5, 0.49), honed.mul(0.7));
  // grip: the scan's dark handle, grimier, a little desaturated, darker in its cavities; worn smoother on the high points
  const ao = T.texture(m.aoMap || m.map, T.uv()).r;
  const grey = dot(scan, vec3(0.33));
  let gripCol = mix(scan, vec3(grey), 0.3).mul(0.62).mul(fbm(P.mul(240).add(5.5), 3).mul(0.25).add(1));
  gripCol = mix(gripCol, vec3(0.035, 0.03, 0.025), smoothstep(0.85, 0.35, ao).mul(0.7));
  const dustK = smoothstep(0.92, 0.55, ao).mul(smoothstep(-0.1, 0.5, nz(P.mul(200).add(9.1)))).mul(0.5);
  let col = mix(gripCol, steelCol, steelParts);
  col = mix(col, vec3(0.42, 0.38, 0.32), dustK.mul(0.6));                                           // dust packed in the crevices
  m.colorNode = col;
  // ---- roughness and metalness
  const scanR = T.materialRoughness;
  const steelR = cl(scanR.mul(0.35).add(0.38).add(fine.mul(0.06)), 0.3, 0.7);
  let rough = mix(steelR, float(0.88).add(mid.mul(0.05)), cover.max(stain.mul(0.6)));
  rough = mix(rough, float(0.95), rim.add(pits).min(1));
  rough = mix(rough, float(0.24), honed.mul(0.9));
  const gripR = cl(scanR.mul(0.4).add(0.55).sub(smoothstep(0.1, 0.6, convex).mul(0.18)), 0.35, 0.95);
  rough = mix(gripR, rough, steelParts);
  m.roughnessNode = mix(rough, float(0.95), dustK);
  const metal = mix(float(0.92), float(0.08), cover.max(rim).max(pits)).mul(one.sub(stain.mul(0.25)));
  m.metalnessNode = mix(T.materialMetalness.mul(0.2), metal, steelParts).mul(one.sub(dustK));
  // ---- relief: the scan's normal map, with the rust scale raised and the pits sunk into it (derivative bump, in mm)
  const H = crust.mul(0.09).add(cover.mul(0.03)).add(fine.mul(cover).mul(0.025)).sub(pits.mul(0.05)).sub(rim.mul(0.015)).mul(steelParts);
  const baseN = m.normalMap ? T.normalMap(T.texture(m.normalMap, T.uv()), T.uniform(m.normalScale || new THREE.Vector2(1, 1))) : T.normalView;
  m.normalNode = Fn(() => {
    const hm = H.mul(0.001), nv = normalize(baseN);
    const dpx = dFdx(T.positionView), dpy = dFdy(T.positionView);
    const r1 = cross(dpy, nv), r2 = cross(nv, dpx), dt = dot(dpx, r1);
    const grad = sign(dt).mul(dFdx(hm).mul(r1).add(dFdy(hm).mul(r2)));
    return normalize(abs(dt).mul(nv).sub(grad));
  })();
  // The hall has no environment map: bare steel would mirror black. A dim stand-in for the room it reflects (warm floor
  // and walls, darker vault), blurred toward its average as the surface roughens.
  if (opts.env !== false) m.envNode = roomEnv(T, opts.envLevel);
  m.aoMapIntensity = 1;
  return m;
}

// The room stand-in for bare metal to reflect where there is no environment map (the hall): warm floor and walls, a
// darker vault, blurred toward its average as the surface roughens. Also used by the ceremonial knife (knifeStyle.ts).
export function roomEnv(T, level = 0.7) {
  const { mix, vec3, smoothstep } = T;
  const up = T.reflectVector.y;
  const room = mix(mix(vec3(0.16, 0.11, 0.07), vec3(0.34, 0.25, 0.17), smoothstep(-0.6, 0.05, up)), vec3(0.12, 0.1, 0.09), smoothstep(0.1, 0.8, up));
  return mix(room, vec3(0.2, 0.15, 0.1), T.roughness.mul(T.roughness)).mul(level ?? 0.7);
}
