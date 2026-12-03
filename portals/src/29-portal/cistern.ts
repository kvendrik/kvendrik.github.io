import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as THREE from "three/webgpu";
import { loadGltfJson } from "../ours/gltfLoad";
import { atan, float, mix, mx_noise_float, normalWorld, positionLocal, positionWorld, sin, smoothstep, texture, vec3 } from "three/tsl";
import { isTouch } from "./touch";
import type { Solids } from "../shared/engine/walk";
import { CISTERN, CISTERN_ROOM } from "./world";

/* eslint-disable @typescript-eslint/no-explicit-any -- TSL's node types do not model every operator. */

// The cistern's own things (world.ts has its stone): its two scans, the props that make its story (old jars in the
// aisles and on the ledges, a broken column and its drums), the daylight beyond its two doorways, and the stone slab that
// shuts the one you come in by. (No water and no brazier now: the user's round 3.)
//
// None of it holds up the rest: the scans and the props load in the background after the rooms are built (a scan's
// texture is a plain grey until it arrives, and the props are added when they come), so the other rooms open no later
// for this one being there.

const ROOT = "assets/cistern";
// A touch screen takes the scans at 1k, as the other rooms' (room.tsx).
// Port (memory): the normal and roughness maps at 1k everywhere (the same at play distance, a quarter of the memory).
const sized = (file: string) => (isTouch() || /_(nor_gl|rough)_2k\./.test(file) ? `${ROOT}/1k/${file.replace("_2k.", "_1k.")}` : `${ROOT}/${file}`);
const FILES = {
  // Dark weathered ashlar, a moulded course every three metres (Poly Haven, large_sandstone_blocks).
  wall: "large_sandstone_blocks_diff_2k.jpg",
  wallNormal: "large_sandstone_blocks_nor_gl_2k.jpg",
  wallRough: "large_sandstone_blocks_rough_2k.jpg",
  // Pale limestone blocks, lichened (Poly Haven, large_sandstone_blocks_01): the piers, the altar, the walk.
  stone: "large_sandstone_blocks_01_diff_2k.jpg",
  stoneNormal: "large_sandstone_blocks_01_nor_gl_2k.jpg",
  stoneRough: "large_sandstone_blocks_01_rough_2k.jpg"
};
export type CisternTextures = Record<keyof typeof FILES, THREE.Texture>;

// Port: what has arrived, for automated checks (the level test waits for both).
export const cisternLoaded = { textures: 0, models: false };

let made: CisternTextures | null = null;
export function cisternTextures(anisotropy = 8): CisternTextures {
  if (made) return made;
  const loader = new THREE.TextureLoader();
  const out = {} as CisternTextures;
  for (const [key, file] of Object.entries(FILES) as [keyof typeof FILES, string][]) {
    const t = loader.load(sized(file), () => cisternLoaded.textures++);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = anisotropy;
    if (key === "wall" || key === "stone") t.colorSpace = THREE.SRGBColorSpace;
    out[key] = t;
  }
  made = out;
  return out;
}
// Every visit builds the rooms again (and disposes what it took): the scans are made again with them.
export const forgetCisternTextures = () => {
  made = null;
};

// ---- Props ----------------------------------------------------------------------------------------------------------

type Placing = {
  file: string;
  // Which of the file's meshes (by index, after sorting by height, tallest first); all of them if left out.
  part?: number;
  // The size it is set to: its height (or, with `across`, its widest side across) in metres.
  height?: number;
  across?: number;
  at: [number, number, number];
  // Turned about y, then tipped (radians about x and z, for something lying down).
  yaw?: number;
  tip?: [number, number];
  // How deep its base is sunk below `at` (a drum bedded in silt, a jar settled in), in metres.
  sink?: number;
  // Darker and duller, for a thing long under water or in the damp.
  wet?: number;
  // Set against a wall facing +z at `at`'s z: its back on the wall's face (rather than centred on it).
  flush?: boolean;
  // Carved stone, not the scan's painted surface: its colour greyed to the room's sandstone, a trace of its pigment kept
  // in the recesses, darkened and damp below its middle (where the water has run for centuries).
  stone?: boolean;
  // An old jar (`aged`): its seed for its own tint and grime, and how much of its rim is broken away (0 whole).
  aged?: { seed: number; broken?: number };
};

const C = CISTERN;
const W = C.walk;
const PROPS: Placing[] = [
  // Old jars in the aisles and on the gallery, one fallen and broken on its side, some with their rims broken away.
  { file: "antique_ceramic_vase_01", height: 0.62, at: [11.7, W, -6.6], yaw: 0.3, aged: { seed: 1 } },
  { file: "antique_ceramic_vase_01", height: 0.47, at: [10.9, W, -7.1], yaw: 2.1, aged: { seed: 2, broken: 0.7 } },
  { file: "antique_ceramic_vase_01", height: 0.58, at: [-11.8, W, 8.8], yaw: 1.2, aged: { seed: 3, broken: 0.35 } },
  { file: "antique_ceramic_vase_01", height: 0.55, at: [-10.8, W + 0.15, 7.6], yaw: 0.6, tip: [0, Math.PI / 2 - 0.12], aged: { seed: 4, broken: 1 } },
  { file: "antique_ceramic_vase_01", height: 0.66, at: [11.6, C.gallery.top, -10.5], yaw: 2.6, aged: { seed: 5 } },
  // A broken column standing at the walk's south-west corner, and drums of others fallen in the water and the aisle.
  { file: "columns", part: 0, height: 2.1, at: [-5.5, W, 7.8], yaw: 0.5 },
  { file: "columns", part: 2, height: 0.62, at: [4.7, W, 0.5], yaw: 0.2, tip: [Math.PI / 2, 0], sink: 0.04, wet: 0.2 },
  { file: "columns", part: 3, height: 0.55, at: [10.4, W, -3.0], yaw: 1.4, tip: [Math.PI / 2, 0], sink: 0.02 },
  { file: "columns", part: 1, height: 1.1, at: [-10.6, W, -5.5], yaw: -0.4 },
  // On the shrine's plinth, in the light from the hole over it: an offering jar.
  { file: "antique_ceramic_vase_01", height: 0.62, at: [C.shrine.x[0] + 0.55, C.shrine.top + 0.55, 4.65], yaw: 0.7, aged: { seed: 6 } },
  // On the east ledge: the climber's jars.
  { file: "antique_ceramic_vase_01", height: 0.5, at: [11.6, C.ledge, 4.3], yaw: 0.9, aged: { seed: 7, broken: 0.5 } },
  { file: "antique_ceramic_vase_01", height: 0.4, at: [11.8, C.ledge, 9.6], yaw: 2.2, tip: [0, Math.PI / 2 - 0.1], aged: { seed: 8, broken: 0.8 } },
  // (Coordinator, round 4: the big floor wants things that tell its scale and its story.) Stones fallen from the roof
  // where it gave way (round the collapse's patch of light, east of the way to the lure), and from round the third hole
  // by the block; another drum of a column out in the west nave; a jar toppled by the east arcade. ("Rock Scan - 13" by
  // Loic Norgeot, Sketchfab, CC BY 4.0, scaled up to roof stones.)
  { file: "fallen_stone", across: 1.05, at: [3.7, W, 3.1], yaw: 0.4, sink: 0.05, wet: 0.15 },
  { file: "fallen_stone", across: 0.55, at: [1.7, W, 3.6], yaw: 2.2, sink: 0.03 },
  { file: "fallen_stone", across: 0.42, at: [3.4, W, 1.0], yaw: 1.1, sink: 0.02 },
  { file: "fallen_stone", across: 0.3, at: [4.4, W, 2.2], yaw: 2.9, sink: 0.02 },
  { file: "fallen_stone", across: 0.85, at: [-3.7, W, -6.0], yaw: 0.9, sink: 0.04, wet: 0.1 },
  { file: "fallen_stone", across: 0.38, at: [-4.3, W, -4.9], yaw: 2.4, sink: 0.02 },
  { file: "fallen_stone", across: 0.6, at: [-7.4, W, 1.6], yaw: 1.7, sink: 0.03 },
  { file: "fallen_stone", across: 0.5, at: [6.2, W, -5.4], yaw: 0.2, sink: 0.03 },
  { file: "columns", part: 2, height: 0.6, at: [-4.6, W, 3.4], yaw: 1.2, tip: [Math.PI / 2, 0], sink: 0.03 },
  { file: "antique_ceramic_vase_01", height: 0.52, at: [6.9, W + 0.16, -2.2], yaw: 0.5, tip: [0, Math.PI / 2 - 0.08], aged: { seed: 9, broken: 0.6 } }
];

const MODELS = ["antique_ceramic_vase_01", "columns", "fallen_stone"];

// Loads the props and returns them placed, in one group (each prop's meshes casting and taking the sun's shadow).
export async function cisternProps() {
  const files = new Map<string, THREE.Group>();
  await Promise.all(
    MODELS.map(async (name) => {
      try {
        const g = await loadGltfJson(`${ROOT}/${name}.gltf.json`); // Port: no data: fetches (ours/gltfLoad.ts)
        files.set(name, g.scene);
      } catch (e) {
        console.warn(`Cistern: ${name} not loaded`, e);
      }
    })
  );
  const group = new THREE.Group();
  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const centre = new THREE.Vector3();
  for (const p of PROPS) {
    const source = files.get(p.file);
    if (!source) continue;
    source.updateMatrixWorld(true);
    let object: THREE.Object3D;
    if (p.part !== undefined) {
      // One mesh of a set, by height, tallest first: its geometry baked to where it sits in the file.
      const meshes: THREE.Mesh[] = [];
      source.traverse((o) => (o as THREE.Mesh).isMesh && meshes.push(o as THREE.Mesh));
      const tall = (m: THREE.Mesh) => box.setFromObject(m).getSize(size).y;
      meshes.sort((a, b) => tall(b) - tall(a));
      const m = meshes[Math.min(p.part, meshes.length - 1)];
      const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
      object = new THREE.Mesh(g, m.material);
    } else object = source.clone(true);
    // Into a holder: centred over its base, set to size, turned, then put in place.
    const inner = new THREE.Group();
    inner.add(object);
    box.setFromObject(object);
    box.getSize(size);
    box.getCenter(centre);
    object.position.sub(new THREE.Vector3(centre.x, box.min.y, centre.z));
    const scale = p.height ? p.height / size.y : (p.across ?? 1) / Math.max(size.x, size.z);
    inner.scale.setScalar(scale);
    const tipped = new THREE.Group();
    tipped.add(inner);
    if (p.tip) tipped.quaternion.setFromEuler(new THREE.Euler(p.tip[0], 0, p.tip[1]));
    const outer = new THREE.Group();
    outer.add(tipped);
    outer.rotation.y = p.yaw ?? 0;
    outer.updateMatrixWorld(true);
    // Lying down, it rests on what is under it: its lowest point on `at`.
    box.setFromObject(outer);
    outer.position.set(p.at[0], p.at[1] - box.min.y - (p.sink ?? 0), p.flush ? p.at[2] - box.min.z - 0.02 : p.at[2]);
    group.add(outer);
    outer.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = m.receiveShadow = true;
      if (p.wet) {
        const own = (m.material as THREE.MeshStandardMaterial).clone();
        own.color = own.color.clone().multiplyScalar(1 - p.wet * 0.5);
        own.roughness = Math.max(0.25, own.roughness * (1 - p.wet * 0.6));
        m.material = own;
      }
      if (p.aged) m.material = aged(m, p.aged.seed, p.aged.broken ?? 0, p.at[1]);
    });
  }
  cisternLoaded.models = true;
  return group;
}

// An old jar, centuries in a damp vault (user: the scans looked new): the glaze dulled to near matt and greyed, its own
// tint shifted a little (no two alike), grime in its dents, dust settled on whatever faces up (the shoulders, or the up
// side of one lying down), hairline cracks, a pale bloom of salts and lichen low down and the foot dark with damp, and
// with `broken` its rim broken away in a jagged line (the inside showing). `floor` is the height of what it stands on.
function aged(mesh: THREE.Mesh, seed: number, broken: number, floor: number) {
  const source = mesh.material as THREE.MeshStandardMaterial;
  const g = mesh.geometry;
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, side: broken > 0 ? THREE.DoubleSide : source.side });
  const scan = (source.map ? texture(source.map).rgb : vec3(source.color.r, source.color.g, source.color.b)) as any;
  const r = (k: number) => {
    const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  const p = positionWorld as any;
  const l = positionLocal as any;
  // Up the jar (0 foot, 1 rim) and round it, in its own frame (so a jar lying down breaks at its mouth).
  const up = l.y.sub(bb.min.y).div(bb.max.y - bb.min.y) as any;
  const round = atan(l.z.sub((bb.min.z + bb.max.z) / 2), l.x.sub((bb.min.x + bb.max.x) / 2)) as any;
  const lum = scan.r.mul(0.3).add(scan.g.mul(0.59)).add(scan.b.mul(0.11)) as any;
  const tint = vec3(0.9 + r(1) * 0.2, 0.86 + r(2) * 0.14, 0.76 + r(3) * 0.14) as any;
  const base = mix(scan, vec3(lum, lum, lum), 0.55).mul(tint).mul(0.78) as any;
  const n1 = mx_noise_float(p.mul(7.0).add(seed * 3.1)) as any;
  const n2 = mx_noise_float(p.mul(23.0).add(seed * 1.7)) as any;
  const grime = smoothstep(-0.2, 0.6, n1).mul(0.35).add(float(1).sub(smoothstep(0.1, 0.35, lum)).mul(0.25)) as any;
  const cracks = float(1).sub(smoothstep(0.0, 0.03, mx_noise_float(p.mul(5.5).add(seed * 9.3)).abs())).mul(smoothstep(0.1, 0.4, n2)) as any;
  const dust = smoothstep(0.35, 0.85, normalWorld.y).mul(smoothstep(-0.4, 0.4, n2).mul(0.5).add(0.5)) as any;
  const low = float(1).sub(smoothstep(floor + 0.02, floor + 0.22, p.y)) as any;
  const bloom = low.mul(smoothstep(0.15, 0.55, n2.add(n1.mul(0.5)))) as any;
  let colour: any = base.mul(float(1).sub(grime)).mul(float(1).sub(cracks.mul(0.55)));
  colour = mix(colour, vec3(0.54, 0.5, 0.43), dust.mul(0.7));
  colour = mix(colour, mix(vec3(0.62, 0.62, 0.56), vec3(0.32, 0.38, 0.22), smoothstep(-0.2, 0.3, n1)), bloom.mul(0.55));
  colour = colour.mul(float(1).sub(low.mul(0.35)));
  m.colorNode = colour;
  m.roughnessNode = mix(float(0.88), float(0.96), dust).mul(float(1).sub(low.mul(0.12))) as any;
  if (source.normalMap) m.normalMap = source.normalMap;
  if (source.aoMap) {
    m.aoMap = source.aoMap;
    m.aoMapIntensity = 1;
  }
  if (broken > 0) {
    // A jagged line round the mouth, lower on one side than the other; above it, gone.
    const edge = float(1 - broken * 0.22)
      .add(sin(round.mul(3).add(seed)).mul(0.06 * broken))
      .add(sin(round.mul(7).add(seed * 2.3)).mul(0.035 * broken))
      .add(sin(round.mul(17).add(seed * 0.7)).mul(0.015)) as any;
    m.opacityNode = float(1).sub(smoothstep(edge.sub(0.004), edge, up)) as any;
    m.alphaTest = 0.5;
  }
  return m;
}

// ---- Fire and daylight ----------------------------------------------------------------------------------------------

// (No fountains now. Kept, empty, for the room's sound (ours/cisternSound.ts), which places a pour at each.)
export const spoutArcs: { points: THREE.Vector3[]; lands: THREE.Vector3 }[] = [];

type Doorway = (typeof CISTERN)["exit"];
// The daylight beyond a doorway (the exit's or the entry's: the same, so one passes for the other), and its warm light
// spilling in. Not a flat field that blooms to a white rectangle from below: a sky warm at the horizon and bluer up, under
// it a hazy ridge of far woods (its edge leafy), the near trees (plants.ts) dark against it, and the stair (world.ts's
// OUTSIDE) climbing up to it. Kept under the bloom's knee except a band low over the ridge.
export function doorway(d: Doorway) {
  const [cx, y0, face] = d.pos;
  const out = d.normal[2];
  const material = new THREE.MeshBasicNodeMaterial();
  const p = positionWorld as any;
  // The ground beyond the stair (2.4 m over the doorway's floor), and the far ridge over it.
  const ground = y0 + 2.4;
  const top = ground + 1.6;
  // Along the ridge: x for the exit, mirrored for the entry, so the two read the same.
  const u = p.x.sub(cx).mul(-out) as any;
  const ridge = float(top)
    .add(sin(u.mul(0.55).add(0.8)).mul(0.7))
    .add(sin(u.mul(1.7).add(2.1)).mul(0.3))
    .add(sin(u.mul(7.3)).mul(0.09))
    .add(sin(u.mul(13.1).add(1.3)).mul(0.05)) as any;
  const sky = mix(vec3(1.35, 1.12, 0.82), vec3(0.42, 0.62, 1.0), smoothstep(top, top + 9, p.y)) as any;
  const woods = mix(vec3(0.11, 0.14, 0.1), vec3(0.36, 0.42, 0.4), smoothstep(ground - 1, ridge, p.y)) as any;
  material.colorNode = mix(woods, sky, smoothstep(ridge.sub(0.04), ridge.add(0.04), p.y)) as any;
  const geometry = new THREE.PlaneGeometry(34, 22);
  if (out > 0) geometry.rotateY(Math.PI);
  geometry.translate(cx, y0 + 7, face + out * 18);
  const mesh = new THREE.Mesh(geometry, material);
  const light = new THREE.PointLight("#ffdcae", 26, 11, 1.4);
  light.position.set(cx, y0 + 1.8, face - out * 0.7);
  return { mesh, geometry, material, light };
}

// The stone slab that shuts the entry: its face a hair behind the wall's either side, in the same stone (the room's wall
// material, laid in world space, so its courses run on from the wall's), so shut it reads as the wall; it slides
// east into the wall to open. room.tsx makes it with the room; the game moves it with setEntryDoor.
// `glow` is the daylight the open entry lets in. It is 0: the entry only ever opens behind you as you come in through
// the door loop, and the room must look then just as it did through the top door a moment before (a lamp switching on
// there was the "light suddenly changes" on the way through).
export const ENTRY_DOOR = { open: 0, mesh: null as THREE.Mesh | null, light: null as THREE.PointLight | null, glow: 0 };
export function entryDoor(material: THREE.Material) {
  const e = CISTERN.entry;
  const geometry = new THREE.BoxGeometry(e.width, e.height, 0.55);
  geometry.translate(0, e.height / 2, 0.275);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  ENTRY_DOOR.mesh = mesh;
  setEntryDoor(ENTRY_DOOR.open);
  return { mesh, geometry };
}
// 0 shut (flush, the doorway gone), 1 open (slid wholly into the wall). Its daylight comes in as it opens.
export function setEntryDoor(open: number) {
  const e = CISTERN.entry;
  const k = Math.max(0, Math.min(1, open));
  ENTRY_DOOR.open = k;
  if (ENTRY_DOOR.mesh) ENTRY_DOOR.mesh.position.set(e.pos[0] + k * (e.width + 0.02), e.pos[1], e.pos[2] + 0.01);
  if (ENTRY_DOOR.light) ENTRY_DOOR.light.intensity = ENTRY_DOOR.glow * k;
}
// Dust shaken loose from the entry's lintel as the slab grinds shut: grit that drops, and soft puffs that sink and
// spread. `puffDust(n, heavy)` lets some go; `stepEntryDust` moves them (doorLoop.ts, every frame in the cistern).
const DUST_N = 90;
export const ENTRY_DUST = {
  mesh: null as THREE.InstancedMesh | null,
  pos: new Float32Array(DUST_N * 3),
  vel: new Float32Array(DUST_N * 3),
  age: new Float32Array(DUST_N).fill(1e9),
  life: new Float32Array(DUST_N),
  size: new Float32Array(DUST_N),
  kind: new Uint8Array(DUST_N), // 0 grit, 1 puff
  next: 0
};
export function entryDustMesh() {
  const geometry = new THREE.PlaneGeometry(1, 1);
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const r = positionLocal.xy.length() as any;
  // A soft round grain; the instance's colour carries how much light it catches (puffs faint, grit brighter).
  material.colorNode = vec3(0.42, 0.36, 0.28) as any;
  material.opacityNode = smoothstep(0.5, 0.05, r) as any;
  const mesh = new THREE.InstancedMesh(geometry, material, DUST_N);
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = false;
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const c = new THREE.Color(0, 0, 0);
  for (let i = 0; i < DUST_N; i++) {
    mesh.setMatrixAt(i, zero);
    mesh.setColorAt(i, c);
  }
  ENTRY_DUST.mesh = mesh;
  return { mesh, geometry, material };
}
export function puffDust(n: number, heavy = false) {
  const e = CISTERN.entry;
  const d = ENTRY_DUST;
  for (let k = 0; k < n; k++) {
    const i = d.next++ % DUST_N;
    const puff = Math.random() < (heavy ? 0.45 : 0.3);
    d.kind[i] = puff ? 1 : 0;
    d.age[i] = 0;
    d.life[i] = puff ? 2.2 + Math.random() * 1.8 : 0.9 + Math.random() * 0.8;
    d.size[i] = puff ? 0.12 + Math.random() * 0.2 : 0.008 + Math.random() * 0.014;
    // along the lintel's underside, inside the doorway's depth
    d.pos[i * 3] = e.pos[0] + (Math.random() - 0.5) * e.width * 0.95;
    d.pos[i * 3 + 1] = e.pos[1] + e.height - 0.03;
    d.pos[i * 3 + 2] = e.pos[2] + 0.05 + Math.random() * 0.5;
    d.vel[i * 3] = (Math.random() - 0.5) * (puff ? 0.25 : 0.1);
    d.vel[i * 3 + 1] = puff ? -0.15 - Math.random() * 0.2 : -0.2 - Math.random() * 0.6;
    d.vel[i * 3 + 2] = -(puff ? 0.05 + Math.random() * 0.25 : Math.random() * 0.12) * (heavy ? 2 : 1);
  }
}
const dustM = new THREE.Matrix4();
const dustP = new THREE.Vector3();
const dustS = new THREE.Vector3();
const dustC = new THREE.Color();
export function stepEntryDust(dt: number, camera: THREE.Camera) {
  const d = ENTRY_DUST;
  const mesh = d.mesh;
  if (!mesh) return;
  let live = false;
  for (let i = 0; i < DUST_N; i++) {
    if (d.age[i] > d.life[i]) {
      if (d.age[i] < 1e8) {
        d.age[i] = 1e9;
        mesh.setMatrixAt(i, dustM.makeScale(0, 0, 0));
        live = true;
      }
      continue;
    }
    live = true;
    d.age[i] += dt;
    const puff = d.kind[i] === 1;
    // grit falls (with a little air drag), puffs sink slowly and spread
    d.vel[i * 3 + 1] -= (puff ? 0.15 : 6.5) * dt;
    const drag = Math.exp(-dt * (puff ? 1.6 : 0.5));
    d.vel[i * 3] *= drag;
    d.vel[i * 3 + 2] *= drag;
    for (let a = 0; a < 3; a++) d.pos[i * 3 + a] += d.vel[i * 3 + a] * dt;
    const floor = CISTERN.walk + 0.01;
    if (d.pos[i * 3 + 1] < floor) {
      d.pos[i * 3 + 1] = floor;
      d.vel[i * 3 + 1] = 0;
      if (!puff) d.age[i] = Math.max(d.age[i], d.life[i] - 0.15);
    }
    const t = d.age[i] / d.life[i];
    const grow = puff ? 1 + t * 2.2 : 1;
    const fade = Math.min(1, d.age[i] / 0.15) * (1 - t) * (1 - t);
    dustP.set(d.pos[i * 3], d.pos[i * 3 + 1], d.pos[i * 3 + 2]);
    dustS.setScalar(d.size[i] * grow);
    dustM.compose(dustP, camera.quaternion, dustS);
    mesh.setMatrixAt(i, dustM);
    mesh.setColorAt(i, dustC.setScalar((puff ? 0.16 : 0.9) * fade));
  }
  if (live) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
}

// For checks (tools/cshots.js): the slab, from the page.
(globalThis as unknown as { __cisternEntry: unknown }).__cisternEntry = { set: setEntryDoor, door: ENTRY_DOOR };

// The room's sound: a quiet 48 s loop (wind moaning through the doorway, drips into the pool, the lion heads pouring,
// leaves and a bird outside), from CC0 recordings on Freesound (CREDITS-cistern.txt), at -27 LUFS.
export const CISTERN_AMBIENCE = `${ROOT}/cistern_ambience.mp3`;

// (The brazier is gone; its flicker kept for anything still asking.)
export const flicker = (t: number) => 0.78 + 0.14 * Math.sin(t * 2.1) + 0.06 * Math.sin(t * 7.3 + 1.3) + 0.04 * Math.sin(t * 13.1 + 0.4);

// ---- Looking round --------------------------------------------------------------------------------------------------

// The views to judge the room from (the level test and the workshop): where the eye is, what it looks at, and why.
export const CISTERN_VIEWS: { id: string; label: string; note: string; position: [number, number, number]; target: [number, number, number]; fov: number }[] = [  { id: "c-start", label: "Coming in", note: "Eye height where you come in: the floor in its shaft of sun, the gallery on its piers, the doorway out up on the right.", position: [0, W + 1.62, 10.2], target: [0, 2.6, -3], fov: 70 },
  { id: "c-whole", label: "Whole cistern", note: "The room as a whole: two arcades of piers, the side chamber's arch, the gallery along the north wall.", position: [-6.0, 8.4, 10.4], target: [0.8, 1.2, -3.0], fov: 62 },
  { id: "c-altar", label: "In the light", note: "Where the oculus's light falls on the floor: where the power lies.", position: [3.6, 2.2, 3.2], target: [-0.2, 1.4, -2.4], fov: 55 },
  { id: "c-shaft", label: "Up the shafts", note: "The oculus and the collapse, ivy and roots hanging into the light, a fig's leaves over the gap.", position: [-2.2, 1.4, 2.4], target: [2.2, 10, 1.4], fov: 65 },
  { id: "c-gallery", label: "From the gallery", note: "Only a portal gets you up here: the whole room below, the doorway's daylight along the floor.", position: [-3.6, C.parapet + 1.0, -8.6], target: [0.8, 1.0, 2.0], fov: 70 },
  { id: "c-door", label: "The doorway out", note: "From the gallery, the way on: daylight and trees beyond.", position: [3.8, C.gallery.top + 1.62, -9.0], target: [7.8, 5.8, -16], fov: 65 },
  { id: "c-water", label: "Under the gallery", note: "The gallery on its row of piers, open floor under it, the north wall's foot.", position: [-2.0, 2.0, -3.4], target: [0.2, 2.0, -10.6], fov: 65 },
  { id: "c-decay", label: "Stone and moss", note: "A pier of pale limestone, ivy up it, moss and grime at its foot, ferns along the walk.", position: [6.9, 1.9, 7.8], target: [8.7, 1.6, 3.6], fov: 60 },
  { id: "c-on-ledge", label: "On the east ledge", note: "Reached only by a fling: drop from the gallery's parapet into a portal on the walk, rise out of its twin under the rope.", position: [11.0, C.ledge + 1.62, 10.4], target: [-2.8, 2.2, -2.8], fov: 70 },
  { id: "c-shrine", label: "In the shrine", note: "The highest place, only by portal: an offering jar on its plinth in a shaft of light from a hole in the roof.", position: [-11.4, C.shrine.top + 1.62, 2.6], target: [-11.8, 6.4, 6.0], fov: 70 },
  { id: "c-ledge", label: "Rope on the ledge", note: "The east aisle's roof, a ledge out of reach: a rope tied off up there, hanging frayed and short.", position: [2.2, 2.6, 3.4], target: [8.7, 4.0, 7.6], fov: 60 },
  { id: "c-collapse", label: "Under the collapse", note: "A blade of light through the fallen roof, roots hanging down it, onto the floor.", position: [-0.8, 1.5, 6.2], target: [4.8, 6.4, 5.4], fov: 65 }
];

// What a walker (shared/engine/walk.tsx) stands on and walks into, as boxes standing on the ground: everything standing
// from the floor, the walls up to the doorway, the gallery's parapet, and the sill and stair outside each doorway. Overhead
// things (the roof, its beams, the gallery's deck, the lintels and the aisles' roofs) are left out: a walker passes under.
export const cisternSolids: Solids = (x, z, reach, add) => {
  for (const b of CISTERN_ROOM.boxes) {
    if (b.max.x < x - reach || b.min.x > x + reach || b.max.z < z - reach || b.min.z > z + reach) continue;
    const standing = b.min.y <= 1 || (b.kind === "wall" && b.min.y < 5) || (b.kind === "accent" && (b.min.y >= 4.05 || b.refuse) && b.max.z <= C.gallery.front + 0.01);
    if (standing) add(b.min.x, b.min.z, b.max.x, b.max.z, b.max.y);
  }
};
