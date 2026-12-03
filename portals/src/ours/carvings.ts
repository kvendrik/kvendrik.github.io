// Carvings (ours): four designs inspired by Maya and Mexica stone carving, drawn from code by tools/carvings.py
// (nothing traced or copied), cut into a wall of the cistern's own stone. Each comes in two styles:
//   "line"   (the default): the drawing incised as grooves (about 10 mm wide, 3-7 mm deep) straight into the wall's face;
//            no frame, no panel: the ashlar and its joints run on under it, and lines wear shallow, break and fade.
//   "relief": the drawing carved in relief, standing out of the wall (3.5-7 cm), worn, chipped, grimy.
//
//   const c = carvedPanel({ design: "sun" });          // a 2.2 m disc, line-cut
//   c.mesh.position.set(0, 2.3, -4.998);               // on a wall facing +z (the plane faces +z), 1-2 mm proud
//   scene.add(c.mesh);  ...  c.dispose();
//
// The carving is a plane, subdivided and moved in the vertex stage by the baked height, so edges and grooves are real
// at a grazing look and cast real shadows. A relief's lowest level is the wall's face; a line carving's face is a few
// millimetres proud with its grooves cut down to the wall, eased back to it over the last 12 cm, so neither needs a hole
// in the wall. The stone is the wall's own scan, read in world space the way room.tsx reads it (`stoneScale` metres a
// repeat, `stoneOffset`), so it runs on from the ashlar round it without a seam.
// Maps (assets/carvings): <design>[_line]_nor_gl.jpg (OpenGL, like Poly Haven's) and <design>[_line]_hac.jpg (R height,
// G ambient occlusion, B convexity: 0.5 flat, above it a rounded arris or lip, below it a crevice or groove).
import * as THREE from "three/webgpu";
import {
  abs,
  cameraViewMatrix,
  dFdx,
  dFdy,
  float,
  floor,
  fract,
  hash,
  max,
  min,
  mix,
  mod,
  modelWorldMatrix,
  normalize,
  normalWorldGeometry,
  positionLocal,
  positionWorld,
  select,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4
} from "three/tsl";

/* eslint-disable @typescript-eslint/no-explicit-any -- TSL's node types do not model every operator. */

export type CarvingDesign = "sun" | "procession" | "fret" | "glyphs";
export type CarvingStyle = "line" | "relief";

// From assets/carvings/carvings.json (the bake): the size the maps were drawn at; each style's full depth (metres for a
// stored height of 1) and the stored level of the wall's own face.
export const CARVINGS: Record<
  CarvingDesign,
  { label: string; metres: [number, number]; tiles: "none" | "x" | "xy"; relief: { depth: number; base: number }; line: { depth: number; base: number }; note: { line: string; relief: string } }
> = {
  sun: {
    label: "Sun disc",
    metres: [2.2, 2.2],
    tiles: "none",
    relief: { depth: 0.07, base: 0.0048 },
    line: { depth: 0.00782, base: 1 },
    note: {
      line: "A feature wall's centrepiece, 2.2 m across, cut as lines straight into the ashlar: a face with its tongue out as a flint blade, four cartouches round it, a ring of twenty invented day signs, eight rays with feathered arches, two fire serpents meeting at the bottom, a ring of drilled jades. Worn away in places.",
      relief: "The same disc carved in deep relief (7 cm), standing out of the wall, chipped and spalled."
    }
  },
  procession: {
    label: "Procession",
    metres: [3.2, 1.6],
    tiles: "none",
    relief: { depth: 0.035, base: 0.0405 },
    line: { depth: 0.00646, base: 1 },
    note: {
      line: "A long wall's scene, 3.2 by 1.6 m, incised like a Maya graffito: three lords kneeling in profile with plumed headdresses, ear spools and bead collars, offering to a smoking tripod bowl; a double column of invented glyphs, captions before their faces; a ground line under them. No frame.",
      relief: "The same scene as a framed register in low Maya relief (3.5 cm), moss in its recesses."
    }
  },
  fret: {
    label: "Step-fret frieze",
    metres: [1.6, 0.4],
    tiles: "x",
    relief: { depth: 0.05, base: 0.0217 },
    line: { depth: 0.00787, base: 1 },
    note: {
      line: "The cheap detail for everywhere: stepped frets turning into square spirals (xicalcoliuhqui) cut as one groove, a row of drilled jades above, 0.4 m high. Tiles along its length; here along the walls' tops and the ledge.",
      relief: "The same frieze in relief between two rails (5 cm), like Mitla's fretwork."
    }
  },
  glyphs: {
    label: "Glyph wall",
    metres: [1.2, 1.2],
    tiles: "xy",
    relief: { depth: 0.035, base: 0.011 },
    line: { depth: 0.00656, base: 1 },
    note: {
      line: "Large areas: invented glyphs 30 cm a block, cut as outlines into the stone, sixteen dealt out at random per block by the shader so no two stretches read the same.",
      relief: "The same glyphs as raised, rounded blocks in a grid (3.5 cm)."
    }
  }
};

export type CarvedPanelOptions = {
  design: CarvingDesign;
  style?: CarvingStyle;
  // Metres. A disc or a scene keeps its own size unless given; a tiling design fills what it is given (the frieze
  // keeps its proportion: its height sets how big it runs).
  width?: number;
  height?: number;
  // Full depth in metres (default: as baked).
  depth?: number;
  // Vertices a metre (default 170: a 6 mm grid). Lower it for carvings seen from afar.
  density?: number;
  // The wall's scans, if the caller already has them (otherwise the cistern's large_sandstone_blocks are loaded).
  stone?: { colour: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture };
  stoneScale?: number;
  stoneOffset?: [number, number];
  // The scan's tint, as the wall's material has it (room.tsx: the cistern's walls 0.92/0.95/0.93, its pale stone
  // 0.86/0.86/0.82), so the carving's face matches the wall round it.
  tint?: [number, number, number];
  // 0..1: moss in the cuts (the green-gold of a damp Maya lintel), grime in them, high points worn pale (relief),
  // traces of old pigment in the grooves (line), lines worn away in broad patches (line).
  moss?: number;
  grime?: number;
  wear?: number;
  pigment?: number;
  worn?: number;
  root?: string;
  anisotropy?: number;
  // Glyph wall only: deal out the blocks at random (default true), and a seed for the deal.
  shuffle?: boolean;
  seed?: number;
};

const STONE_ROOT = "assets/cistern";

function load(loader: THREE.TextureLoader, url: string, colour: boolean, repeat: boolean, anisotropy: number) {
  const t = loader.load(url);
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = anisotropy;
  t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return t;
}

// The cistern's wall scan, loaded once for every carving that is not handed one.
let sharedStone: { colour: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture; users: number } | null = null;
function stoneTextures(anisotropy: number) {
  if (!sharedStone) {
    const loader = new THREE.TextureLoader();
    sharedStone = {
      colour: load(loader, `${STONE_ROOT}/large_sandstone_blocks_diff_2k.jpg`, true, true, anisotropy),
      normal: load(loader, `${STONE_ROOT}/large_sandstone_blocks_nor_gl_2k.jpg`, false, true, anisotropy),
      rough: load(loader, `${STONE_ROOT}/large_sandstone_blocks_rough_2k.jpg`, false, true, anisotropy),
      users: 0
    };
  }
  sharedStone.users++;
  return sharedStone;
}
function releaseStone() {
  if (!sharedStone || --sharedStone.users > 0) return;
  sharedStone.colour.dispose();
  sharedStone.normal.dispose();
  sharedStone.rough.dispose();
  sharedStone = null;
}

// The maps of one design and style, shared by every carving of it.
const designMaps = new Map<string, { nor: THREE.Texture; hac: THREE.Texture; users: number }>();
function mapsFor(design: CarvingDesign, style: CarvingStyle, root: string, anisotropy: number) {
  const key = style === "line" ? `${design}_line` : design;
  let m = designMaps.get(key);
  if (!m) {
    const loader = new THREE.TextureLoader();
    const repeat = CARVINGS[design].tiles !== "none";
    m = { nor: load(loader, `${root}/${key}_nor_gl.jpg`, false, repeat, anisotropy), hac: load(loader, `${root}/${key}_hac.jpg`, false, repeat, anisotropy), users: 0 };
    designMaps.set(key, m);
  }
  m.users++;
  return { maps: m, key };
}
function releaseMaps(key: string) {
  const m = designMaps.get(key);
  if (!m || --m.users > 0) return;
  m.nor.dispose();
  m.hac.dispose();
  designMaps.delete(key);
}

export type CarvedPanel = {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardNodeMaterial;
  // Live: change them any time (no recompile).
  uniforms: Record<"moss" | "grime" | "wear" | "pigment" | "worn" | "depth", { value: number }>;
  style: CarvingStyle;
  width: number;
  height: number;
  dispose: () => void;
};

export function carvedPanel(o: CarvedPanelOptions): CarvedPanel {
  const spec = CARVINGS[o.design];
  const style: CarvingStyle = o.style ?? "line";
  const line = style === "line";
  const baked = spec[style];
  const aniso = o.anisotropy ?? 8;
  const root = o.root ?? "assets/carvings";
  let width = o.width ?? spec.metres[0];
  let height = o.height ?? spec.metres[1];
  if (spec.tiles === "none" && (o.width === undefined) !== (o.height === undefined)) {
    // one side given: keep the design's proportion
    if (o.width !== undefined) height = (width * spec.metres[1]) / spec.metres[0];
    else width = (height * spec.metres[0]) / spec.metres[1];
  }
  const density = o.density ?? 170;
  const geometry = new THREE.PlaneGeometry(width, height, Math.max(2, Math.round(width * density)), Math.max(2, Math.round(height * density)));
  const { maps, key } = mapsFor(o.design, style, root, aniso);
  const stone = o.stone ?? stoneTextures(aniso);

  const moss = uniform(o.moss ?? 0);
  const grime = uniform(o.grime ?? 1);
  const wear = uniform(o.wear ?? 1);
  const pigment = uniform(o.pigment ?? (line ? 0.7 : 0));
  const worn = uniform(o.worn ?? (line ? 0.25 : 0));
  const depth = uniform(o.depth ?? baked.depth);

  // ---- where on the maps: the carving's own 0..1, then the design's repeats
  const p = uv() as any;
  let tileUv: any = p;
  if (spec.tiles === "x") {
    const across = (width / height) * (spec.metres[1] / spec.metres[0]);
    tileUv = vec2(p.x.mul(across), p.y);
  } else if (spec.tiles === "xy") {
    tileUv = p.mul(vec2(width / spec.metres[0], height / spec.metres[1]));
  }
  const shuffled = o.design === "glyphs" && o.shuffle !== false;
  // Glyph wall: a 4 x 4 atlas of blocks, dealt out by a hash of each block's place on the wall.
  const mapUv = (t: any) => {
    if (!shuffled) return t;
    const g = t.mul(4) as any;
    const id = floor(g) as any;
    const k = floor(hash(id.x.mul(7.13).add(id.y.mul(157.71)).add(o.seed ?? 0.37)).mul(16)) as any;
    return vec2(mod(k, 4), floor(k.div(4))).add(fract(g)).div(4) as any;
  };
  const sample = (tex: THREE.Texture, vertex = false, level?: number) => {
    const node = texture(tex, mapUv(tileUv)) as any;
    if (level !== undefined) return node.level(level);
    // the vertex stage reads a softened mip: the vertices are 6 mm apart, the fine detail is the normal map's
    if (vertex) return node.level(1);
    // across a dealt block's edge the map jumps: take the slope of the unbroken coordinate for its mip
    return shuffled ? node.grad(dFdx(tileUv), dFdy(tileUv)) : node;
  };
  const ex = min(p.x, float(1).sub(p.x)).mul(width) as any;
  const ey = min(p.y, float(1).sub(p.y)).mul(height) as any;
  // A tiling design is cut off where the carving ends: its detail eased out over the last 2 cm.
  const ease = (spec.tiles === "none" ? float(1) : spec.tiles === "x" ? smoothstep(0.0, 0.02, ex) : smoothstep(0.0, 0.02, min(ex, ey))) as any;
  // A line carving's face is proud of the wall: eased back to it over the last 12 cm (geometry only).
  const settle = (line ? smoothstep(0.0, 0.12, min(ex, ey)) : float(1)) as any;

  // ---- the stone's frame in the world (picked by which way the carving faces, as room.tsx does)
  const Tx = normalize((modelWorldMatrix as any).mul(vec4(1, 0, 0, 0)).xyz) as any;
  const Ty = normalize((modelWorldMatrix as any).mul(vec4(0, 1, 0, 0)).xyz) as any;
  const Nw = normalize(normalWorldGeometry) as any;
  const facingX = abs(Nw.x).greaterThan(0.5) as any;
  const facingY = abs(Nw.y).greaterThan(0.5) as any;
  const pw = positionWorld as any;
  const scale = o.stoneScale ?? 3;
  const off = o.stoneOffset ?? [0, 0];
  const suv = select(facingX, pw.zy, select(facingY, pw.xz, pw.xy)).div(scale).add(vec2(off[0], off[1])) as any;
  const U = select(facingX, vec3(0, 0, 1), vec3(1, 0, 0)) as any;
  const V = select(facingY, vec3(0, 0, 1), vec3(0, 1, 0)) as any;
  const blotch = smoothstep(0.25, 0.75, (texture(stone.colour, suv.mul(0.21).add(vec2(0.31, 0.17))) as any).g) as any;
  const speck = (texture(stone.rough, suv.mul(6.3).add(vec2(0.5, 0.2))) as any).r as any;

  // Line carvings wear away in broad patches over the wall (in world space, so a frieze's repeats wear differently).
  const keepNode = (() => {
    if (!line) return float(1);
    const big = (texture(stone.colour, suv.mul(0.083).add(vec2(0.71, 0.43))) as any).b as any;
    return mix(float(1), smoothstep(0.28, 0.55, big.add(blotch.mul(0.25))), worn) as any;
  })();

  // ---- the relief or the grooves, moved (vertex stage) and shaded (normal map, occlusion, convexity)
  const material = new THREE.MeshStandardNodeMaterial({ metalness: 0 });
  // Only its face casts: lit from behind (through the wall it is set in) it throws no shadow into the room.
  material.shadowSide = THREE.FrontSide;
  const lift = (t: any, keep: any) => (line ? float(1).sub(float(1).sub(t.r).mul(keep)) : max(t.r.sub(baked.base), 0)) as any;
  // the vertices of a line carving's face held exactly level (the stored face is within a few per cent of 1)
  const liftV = (t: any, keep: any) => (line ? float(1).sub(max(float(0.96).sub(t.r), 0).div(0.96).mul(keep)) : lift(t, keep)) as any;
  {
    // the vertex stage reads its own (unshaded) copy of the wear: positionWorld there is the undisplaced point
    const vKeep = line ? keepNode : float(1);
    material.positionNode = positionLocal.add(vec3(0, 0, liftV(sample(maps.hac, true), vKeep).mul(ease).mul(settle).mul(depth))) as any;
  }
  const hac = sample(maps.hac) as any;
  const keep = keepNode.mul(ease) as any;
  const h = lift(hac, keepNode).mul(ease) as any;
  const ao = mix(float(1), hac.g, keep) as any;
  const cv = mix(float(0.5), hac.b, keep) as any;
  const tn = (sample(maps.nor) as any).xyz.mul(2).sub(1) as any;
  const bend = depth.div(baked.depth).mul(keep) as any;
  const carved = normalize(Tx.mul(tn.x.mul(bend)).add(Ty.mul(tn.y.mul(bend))).add(Nw.mul(tn.z))) as any;
  // how far into the cut a point is: in a groove (line), on the carved forms (relief)
  const inCut = (line ? smoothstep(0.985, 0.8, h) : smoothstep(0.02, 0.15, h)) as any;

  // moss: in broad sheltered hollows (not along every thin cut: read from a blurred mip), more where a face looks
  // up, in patches
  const sheltered = smoothstep(0.86, 0.5, ao) as any;
  const broad = mix(float(1), (sample(maps.hac, false, 3) as any).g, keep) as any;
  const hollow = smoothstep(0.82, 0.5, broad) as any;
  const looksUp = smoothstep(0.1, 0.6, carved.y) as any;
  const mossy = hollow
    .mul(1.2)
    .add(looksUp.mul(smoothstep(0.92, 0.7, broad)).mul(0.6))
    .add(smoothstep(0.6, 0.9, blotch).mul(0.3).mul(line ? inCut : float(1)))
    .mul(smoothstep(0.12, 0.5, blotch.add(speck.mul(0.45))))
    .mul(moss)
    .clamp(0, 1) as any;

  // The scan's own grain: as the wall's on the face (so there is no seam), eased in the cuts and on the forms.
  const sn = (texture(stone.normal, suv) as any).xyz.mul(2).sub(1) as any;
  const grain = float(1).sub(inCut.mul(0.45)).sub(mossy.mul(0.4)).clamp(0.2, 1) as any;
  const n = normalize(carved.add(U.mul(sn.x).add(V.mul(sn.y)).mul(grain))) as any;
  material.normalNode = normalize((cameraViewMatrix as any).mul(vec4(n, 0)).xyz) as any;

  // ---- colour: the wall's scan; grime and dust down in the cuts; worn pale high points; old pigment; moss
  const scan = (texture(stone.colour, suv) as any).rgb.mul(vec3(...(o.tint ?? [0.92, 0.95, 0.93]))).mul(mix(float(0.84), float(1.05), blotch)) as any;
  const crevice = smoothstep(0.5, 0.3, cv) as any;
  const dirt = sheltered.mul(0.75).add(crevice.mul(0.45)).add(line ? inCut.mul(0.35) : float(0)).clamp(0, 1).mul(grime).mul(mix(float(0.6), float(1.0), blotch)) as any;
  let colour = mix(scan, scan.mul(vec3(0.42, 0.39, 0.35)), dirt) as any;
  if (line) {
    // grime packed into the grooves (what makes a cut line read from across a room), pale dust on some floors
    // (linear in the stored depth, so it holds when the map is filtered down from afar)
    const filled = float(1).sub(h).mul(2.6).clamp(0, 1).max(inCut) as any;
    colour = mix(colour, scan.mul(vec3(0.17, 0.155, 0.14)), filled.mul(grime).mul(0.9)) as any;
    const dust = inCut.mul(smoothstep(0.55, 0.85, speck)).mul(0.3).mul(grime) as any;
    colour = mix(colour, scan.mul(1.1).add(vec3(0.05, 0.045, 0.035)), dust) as any;
    // traces of old paint: red ochre mostly, a little Maya blue
    const patch = (texture(stone.colour, suv.mul(0.57).add(vec2(0.13, 0.66))) as any).r as any;
    const red = inCut.mul(smoothstep(0.52, 0.72, patch)).mul(smoothstep(0.2, 0.6, speck)).mul(pigment) as any;
    const blue = inCut.mul(smoothstep(0.78, 0.9, blotch)).mul(smoothstep(0.35, 0.15, patch)).mul(pigment).mul(0.7) as any;
    colour = mix(colour, vec3(0.32, 0.075, 0.035), red.mul(0.65)) as any;
    colour = mix(colour, vec3(0.1, 0.24, 0.26), blue.mul(0.55)) as any;
  }
  const arris = smoothstep(0.56, 0.78, cv).mul(wear) as any;
  const top = line ? float(0) : (smoothstep(0.25, 0.85, h.div(1 - baked.base)).mul(wear) as any);
  const pale = mix(colour, colour.mul(1.32).add(vec3(0.02, 0.018, 0.014)), arris.mul(line ? 0.35 : 0.55)) as any;
  colour = pale.mul(top.mul(0.1).add(1)).mul(mix(float(1), ao, 0.3)) as any;
  const mossColour = mix(vec3(0.09, 0.13, 0.03), vec3(0.26, 0.3, 0.075), blotch.mul(0.6).add(speck.mul(0.5)).clamp(0, 1)) as any;
  material.colorNode = mix(colour, mossColour, mossy) as any;
  const rough = (texture(stone.rough, suv) as any).r.mul(0.5).add(0.42) as any;
  material.roughnessNode = rough.sub(arris.mul(0.08)).sub(sheltered.mul(0.12).mul(grime)).add(mossy.mul(0.3)).clamp(0.3, 1) as any;
  material.aoNode = mix(float(1), ao, 0.85) as any;

  const mesh = new THREE.Mesh(geometry, material);
  // A relief casts its own shadows; a line carving's 3-7 mm grooves are below what a shadow map can draw (they would
  // only add acne): its grooves are shaded by the normal map and occlusion.
  mesh.castShadow = !line;
  mesh.receiveShadow = true;
  mesh.name = `carving:${o.design}:${style}`;
  let gone = false;
  return {
    mesh,
    material,
    uniforms: { moss, grime, wear, pigment, worn, depth } as any,
    style,
    width,
    height,
    dispose: () => {
      if (gone) return;
      gone = true;
      geometry.dispose();
      material.dispose();
      releaseMaps(key);
      if (!o.stone) releaseStone();
    }
  };
}
