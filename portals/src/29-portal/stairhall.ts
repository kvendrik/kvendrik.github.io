import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as THREE from "three/webgpu";
import { loadGltfJson } from "../ours/gltfLoad";
import { abs, float, length, mix, positionWorld, sin, smoothstep, step, time, uniform, uv, vec2, vec3 } from "three/tsl";
import type { Solids } from "../shared/engine/walk";
import { carvedPanel, type CarvedPanel } from "../ours/carvings";
import type { CisternTextures } from "./cistern";
import { stoneBox } from "./shapes";
import { STAIRHALL, STAIRHALL_ROOM, type Box } from "./world";
import { asset } from "../shared/assets"; // Port: files by id from the asset catalogue (ASSETS.md)

/* eslint-disable @typescript-eslint/no-explicit-any -- TSL's node types do not model every operator. */

// The Stair Hall's own things (world.ts has its stone): the disc and its ring of twelve glyphs, the door on the landing
// and what it does, the daylight beyond it, the balustrades' posts, the drums, the tilted slab and the fallen stair's
// drums, the colossal head, the dagger on the altar, jars; its views, what a walker stands on, its sound.
//
// The puzzle: stand on the disc under the oculus and the door up on the landing slides open, daylight pouring in. Step
// off and it shuts five seconds later, the ring's glyphs going dark one by one. The way: a portal on the pale slab by
// the disc, its twin on the pale panel beside the door; stand on the disc, step off into the slab's portal and out on the
// landing, and through the door before it shuts. Through the door, the screen goes to black and the game starts again.

const S = STAIRHALL;
const W = S.walk;
const D = S.door;
const ROOT = "assets/stairhall";
const DX = (D.x0 + D.x1) / 2;

// ---- The door -------------------------------------------------------------------------------------------------------

// How long it stays open after you step off the disc, how far it rises (into the housing over it), how fast.
const HOLD = 5;
const RISE = 3.1;
const OPENING = 0.9;
const CLOSING = 0.35;
const doorBox = STAIRHALL_ROOM.boxes.find((b) => b.kind === "hidden" && Math.abs(b.min.z + 8.45) < 1e-3) as Box;
const doorRest = { y0: doorBox.min.y, y1: doorBox.max.y };

export const stairDoor = {
  open: false,
  // 0 shut, 1 fully up.
  lift: 0,
  // Seconds left before it shuts, once you are off the disc.
  timer: 0,
  onDisc: false,
  // Held open from outside (the workshop's button).
  forced: false,
  // The game's events, for checks: [time, what].
  events: [] as [number, string][],
  clock: 0
};
const note = (what: string) => {
  stairDoor.events.push([+stairDoor.clock.toFixed(2), what]);
  if (stairDoor.events.length > 40) stairDoor.events.shift();
};
// Whether feet at a point stand on the disc.
export const onDisc = (x: number, y: number, z: number, grounded: boolean) => grounded && Math.hypot(x - S.disc.x, z - S.disc.z) < S.disc.r && y < W + 0.2;
// A step of the door: `feet` and `grounded` say where whoever is in the room stands (null when no one is).
export function stepStairDoor(dt: number, feet: THREE.Vector3 | null, grounded: boolean) {
  const d = stairDoor;
  d.clock += dt;
  const on = !!feet && onDisc(feet.x, feet.y, feet.z, grounded);
  if (on !== d.onDisc) note(on ? "disc-on" : "disc-off");
  d.onDisc = on;
  if (on || d.forced) {
    if (!d.open) note("door-open");
    d.open = true;
    d.timer = HOLD;
  } else if (d.open) {
    d.timer -= dt;
    if (d.timer <= 0) {
      d.open = false;
      d.timer = 0;
      note("door-closed");
    }
  }
  d.lift = d.open ? Math.min(1, d.lift + dt / OPENING) : Math.max(0, d.lift - dt / CLOSING);
  // The door's box rises with it: from 70% up it is out of the way (the opening below it tall enough to walk through).
  const up = d.lift >= 0.7 ? 9 : d.lift * RISE;
  doorBox.min.y = doorRest.y0 + up;
  doorBox.max.y = doorRest.y1 + up;
}
export function resetStairDoor() {
  Object.assign(stairDoor, { open: false, lift: 0, timer: 0, onDisc: false, forced: false });
  doorBox.min.y = doorRest.y0;
  doorBox.max.y = doorRest.y1;
}
// Whether feet have gone out through the door.
export const throughDoor = (f: THREE.Vector3) => f.z < -8.2 && f.x > D.x0 && f.x < D.x1 && f.y > D.y0 - 0.2;

// A black veil over the page: down, then `atBlack`, then up again.
export function fadeThrough(atBlack: () => void, down = 1.1, hold = 0.5, up = 1.2) {
  let veil = document.getElementById("stair-veil") as HTMLDivElement | null;
  if (!veil) {
    veil = Object.assign(document.createElement("div"), { id: "stair-veil" });
    Object.assign(veil.style, { position: "fixed", inset: "0", background: "#000", opacity: "0", pointerEvents: "none", zIndex: "50", transition: `opacity ${down}s ease-in` });
    document.body.appendChild(veil);
  }
  const v = veil;
  requestAnimationFrame(() => (v.style.opacity = "1"));
  window.setTimeout(() => {
    atBlack();
    window.setTimeout(() => {
      v.style.transition = `opacity ${up}s ease-out`;
      v.style.opacity = "0";
      window.setTimeout(() => (v.style.transition = `opacity ${down}s ease-in`), up * 1000 + 50);
    }, hold * 1000);
  }, down * 1000 + 50);
}

// ---- What is drawn --------------------------------------------------------------------------------------------------

// Gives a geometry the attributes every room shape carries (shapes.ts): `aTop`, and a world-projected uv.
export function asRoomShape(g: THREE.BufferGeometry, top: number) {
  const pos = g.getAttribute("position");
  const nor = g.getAttribute("normal");
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const [u, v] = nx > 0.5 ? [pos.getZ(i), pos.getY(i)] : ny > 0.5 ? [pos.getX(i), pos.getZ(i)] : [pos.getX(i), pos.getY(i)];
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  g.setAttribute("aTop", new THREE.Float32BufferAttribute(new Array(pos.count).fill(top), 1));
  return g;
}
const block = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  ({ min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1), kind: "block" }) as Box;

export type StairMaterials = { block: THREE.Material; accent: THREE.Material; glow: THREE.Material };

// The room's dressing: built with the room (room.tsx), its stone in the room's own materials.
export function buildStairhall(m: StairMaterials, ctex: CisternTextures | null, anisotropy = 8) {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const add = (g: THREE.BufferGeometry, mat: THREE.Material, shadow = true) => {
    geometries.push(g);
    const mesh = new THREE.Mesh(g, mat);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const all = [true, true, true, true, true, true];

  // The balustrade along the landing: square posts under a rail, worn, the stump of it east of the panel; the shrine's.
  const dark: THREE.BufferGeometry[] = [];
  const L = S.landing;
  for (let x = S.arm.x0 + 0.1; x < 3.4; x += 0.55) dark.push(stoneBox(block(x, L.top, L.front - 0.14, x + 0.13, L.top + 0.93, L.front - 0.02), all, 0.012, Math.round(x * 31) + 900));
  dark.push(stoneBox(block(S.arm.x0, L.top + 0.92, L.front - 0.17, 3.4, L.top + 1.02, L.front + 0.01), all, 0.015, 951));
  for (let x = -8.5; x < -5.2; x += 0.5) dark.push(stoneBox(block(x, 5.9, 0.46, x + 0.12, 6.58, 0.58), all, 0.012, Math.round(-x * 37) + 960));
  dark.push(stoneBox(block(-8.6, 6.57, 0.43, -5.2, 6.67, 0.61), all, 0.015, 997));
  // The tilted slab by the way in: one long stone, its high end on the walk, sunk in the pool at its low end.
  {
    const [x0, x1, z0, z1, lo, hi] = S.tilt;
    const length = Math.hypot(z1 - z0, hi - lo);
    const g = new THREE.BoxGeometry(x1 - x0, 0.32, length, 1, 1, 6);
    g.rotateX(-Math.atan2(hi - lo, z1 - z0));
    g.translate((x0 + x1) / 2, (lo + hi) / 2 - 0.16, (z0 + z1) / 2);
    dark.push(asRoomShape(g, hi));
  }
  // The door: a slab of the dark stone in the opening, set back in its reveal (it slides up into the housing).
  const doorGeometry = stoneBox(block(D.x0 + 0.02, D.y0, -8.44, D.x1 - 0.02, D.y1 + 0.3, -8.16), all, 0.02, 4242);
  geometries.push(doorGeometry);
  const door = new THREE.Mesh(doorGeometry, m.block);
  door.castShadow = door.receiveShadow = true;
  group.add(door);
  for (const g of dark) if (!g.getAttribute("normal")) g.computeVertexNormals();
  const flat = dark.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of flat) for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv", "aTop"].includes(name)) g.deleteAttribute(name);
  const merged = mergeGeometries(flat);
  dark.forEach((g) => g.dispose());
  if (merged) add(merged, m.block);

  // The ring of twelve glyphs round the disc: each a cut segment of stone, lit gold while the door is open, going dark one
  // by one as it closes (the time you have left).
  const ring: { material: THREE.MeshBasicNodeMaterial; level: { value: number } }[] = [];
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2 + 0.05;
    const g = new THREE.RingGeometry(S.disc.r + 0.07, S.disc.r + 0.3, 8, 1, a0, (Math.PI * 2) / 12 - 0.1);
    g.rotateX(-Math.PI / 2);
    g.translate(S.disc.x, W + 0.006, S.disc.z);
    const level = uniform(0);
    const material = new THREE.MeshBasicNodeMaterial({ transparent: false });
    const r = uv().sub(0.5).length() as any;
    // A glyph's cut lines, from the uv: lit along them.
    const glyph = abs(sin(uv().x.mul(40 + i * 3)))
      .mul(abs(sin(uv().y.mul(31 + i * 5))))
      .mul(0.5)
      .add(0.5) as any;
    material.colorNode = mix(vec3(0.05, 0.045, 0.04), vec3(5.2, 2.6, 0.75).mul(glyph), level.mul(float(1).sub(r.mul(0.1)))) as any;
    geometries.push(g);
    materials.push(material);
    const mesh = new THREE.Mesh(g, material);
    mesh.receiveShadow = true;
    group.add(mesh);
    ring.push({ material, level });
  }
  // The disc itself: a sun stone carved in the island's own dark paving (the carvings module), round, so it runs on from
  // the paving round it; no pale stone (that is only for what a portal takes).
  let disc: CarvedPanel | null = null;
  try {
    disc = carvedPanel({ design: "sun", width: S.disc.r * 2, height: S.disc.r * 2, density: 120, moss: 0.45, grime: 1, wear: 1, anisotropy, ...(ctex ? { stone: { colour: ctex.wall, normal: ctex.wallNormal, rough: ctex.wallRough }, stoneScale: 2.4, stoneOffset: [0.53, 0.17] as [number, number] } : {}) });
    disc.material.alphaTest = 0.5;
    disc.material.opacityNode = step(length(uv().sub(vec2(0.5, 0.5))), float(0.498)) as any;
    disc.mesh.rotation.x = -Math.PI / 2;
    disc.mesh.position.set(S.disc.x, W + 0.004, S.disc.z);
    disc.mesh.receiveShadow = true;
    group.add(disc.mesh);
  } catch (e) {
    console.warn("Stair hall: the disc's carving was not made", e);
  }

  // Beyond the door: the daylight, a bright warm field (blooming), and a beam of it in the air of the landing when open.
  const open = uniform(0);
  const day = new THREE.MeshBasicNodeMaterial();
  day.colorNode = mix(vec3(0.0, 0.0, 0.0), vec3(7.5, 6.4, 4.8), open.mul(0.85).add(0.15)) as any;
  const dayGeometry = new THREE.PlaneGeometry(D.x1 - D.x0 + 1.4, 4.2);
  dayGeometry.translate(DX, 5.9, -11.1);
  geometries.push(dayGeometry);
  materials.push(day);
  group.add(new THREE.Mesh(dayGeometry, day));
  const beamMaterial = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  {
    // Strongest at the door, thinning into the room; motes of dust drifting in it.
    const p = positionWorld as any;
    const along = smoothstep(-8.3, -2.0, p.z) as any;
    const dust = sin(p.x.mul(7).add(p.y.mul(5)).add(p.z.mul(3)).add(time.mul(0.4))).mul(0.15).add(0.85) as any;
    beamMaterial.colorNode = vec3(1.0, 0.82, 0.55).mul(float(1).sub(along).mul(0.22).mul(dust)).mul(open) as any;
  }
  const beamGeometry = new THREE.BoxGeometry(D.x1 - D.x0 - 0.1, 2.9, 7.2);
  beamGeometry.translate(0, 0, 3.6);
  beamGeometry.rotateX(-0.36);
  beamGeometry.translate(DX - 0.3, D.y0 + 1.5, -8.3);
  geometries.push(beamGeometry);
  materials.push(beamMaterial);
  const beam = new THREE.Mesh(beamGeometry, beamMaterial);
  beam.renderOrder = 3;
  group.add(beam);

  // Each frame: the door where it has risen to, the ring by the time left, the daylight by how open it is.
  const update = () => {
    const d = stairDoor;
    door.position.y = Math.min(d.lift, 1) * RISE;
    const left = d.open ? (d.onDisc || d.forced ? 12 : Math.ceil((d.timer / HOLD) * 12)) : 0;
    ring.forEach((g, i) => (g.level.value += ((i < left ? 1 : 0) - g.level.value) * 0.25));
    open.value = d.lift * d.lift * (3 - 2 * d.lift);
  };
  const dispose = () => disc?.dispose();
  return { group, geometries, materials, update, dispose, open };
}

// ---- Props ----------------------------------------------------------------------------------------------------------

type Placing = { file: string; part?: number; height?: number; across?: number; at: [number, number, number]; yaw?: number; tip?: [number, number]; sink?: number; wet?: number; tint?: [number, number, number] };
const PROPS: Placing[] = [
  // The landmark: a colossal head lying on its cheek at the nave's east end, facing the way in.
  // (Its scan's warm basalt greyed toward the room's weathered sandstone.)
  { file: "olmec_head", height: 2.75, at: [S.head[0], W, S.head[2]], yaw: -Math.PI / 2, tip: [0, Math.PI / 2], sink: 0.35, tint: [0.62, 0.6, 0.55] },
  // The dagger on the low altar.
  { file: "../cistern/ornate_medieval_dagger", across: 0.36, at: [S.altar[0], S.altar[1], S.altar[2]], yaw: 1.3, tip: [Math.PI / 2, -Math.PI / 2] },
  // The stepping stones: drums of a column, standing in the water.
  ...S.drums.map(([x, z, r, top], i) => ({ file: "../cistern/columns", part: 2 + (i % 2), height: top + 0.05, across: undefined, at: [x, -0.05, z] as [number, number, number], yaw: i * 1.7, wet: 0.45 })),
  // The fallen stair's drums: one lying across the rubble, one standing on the walk at its foot.
  { file: "../cistern/columns", part: 2, height: 2.0, at: [8.0, W, 0.85], yaw: 0, tip: [0, Math.PI / 2], sink: 0.02 },
  { file: "../cistern/columns", part: 3, height: 0.72, at: [6.4, W, -0.3], yaw: 0.6 },
  { file: "../cistern/columns", part: 3, height: 0.62, at: [4.3, W, -2.5], yaw: 2.2, tip: [Math.PI / 2, 0], wet: 0.4 },
  // Jars: by the way in, on the landing, one broken on the rubble.
  { file: "../cistern/antique_ceramic_vase_01", height: 0.6, at: [-7.9, W, 5.5], yaw: 0.4 },
  { file: "../cistern/antique_ceramic_vase_01", height: 0.52, at: [-1.9, S.landing.top, -7.5], yaw: 2.2 },
  { file: "../cistern/antique_ceramic_vase_01", height: 0.5, at: [7.8, 2.3, -3.2], yaw: 1.1, tip: [0, Math.PI / 2 - 0.15] },
  // In the lit niche over the way in, an offering.
  { file: "../cistern/antique_ceramic_vase_01", height: 0.46, at: [-3.5, 3.4, 5.4], yaw: 0.2 }
];

// Loads the props and returns them placed (as the cistern's: cistern.ts).
export async function stairhallProps() {
  const files = new Map<string, THREE.Group>();
  await Promise.all(
    [...new Set(PROPS.map((p) => p.file))].map(async (name) => {
      try {
        const g = await loadGltfJson(`${ROOT}/${name}.gltf.json`); // Port: no data: fetches (ours/gltfLoad.ts)
        files.set(name, g.scene);
      } catch (e) {
        console.warn(`Stair hall: ${name} not loaded`, e);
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
      const meshes: THREE.Mesh[] = [];
      source.traverse((o) => (o as THREE.Mesh).isMesh && meshes.push(o as THREE.Mesh));
      const tall = (mm: THREE.Mesh) => box.setFromObject(mm).getSize(size).y;
      meshes.sort((a, b) => tall(b) - tall(a));
      const mm = meshes[Math.min(p.part, meshes.length - 1)];
      object = new THREE.Mesh(mm.geometry.clone().applyMatrix4(mm.matrixWorld), mm.material);
    } else object = source.clone(true);
    const inner = new THREE.Group();
    inner.add(object);
    box.setFromObject(object);
    box.getSize(size);
    box.getCenter(centre);
    object.position.sub(new THREE.Vector3(centre.x, box.min.y, centre.z));
    inner.scale.setScalar(p.height ? p.height / size.y : (p.across ?? 1) / Math.max(size.x, size.z));
    const tipped = new THREE.Group();
    tipped.add(inner);
    if (p.tip) tipped.quaternion.setFromEuler(new THREE.Euler(p.tip[0], 0, p.tip[1]));
    const outer = new THREE.Group();
    outer.add(tipped);
    outer.rotation.y = p.yaw ?? 0;
    outer.updateMatrixWorld(true);
    box.setFromObject(outer);
    outer.position.set(p.at[0], p.at[1] - box.min.y - (p.sink ?? 0), p.at[2]);
    group.add(outer);
    outer.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = mesh.receiveShadow = true;
      if (p.wet || p.tint) {
        const own = (mesh.material as THREE.MeshStandardMaterial).clone();
        own.color = own.color.clone().multiplyScalar(1 - (p.wet ?? 0) * 0.5);
        if (p.tint) own.color.multiply(new THREE.Color(...p.tint));
        if (p.wet) own.roughness = Math.max(0.25, own.roughness * (1 - p.wet * 0.6));
        mesh.material = own;
      }
    });
  }
  stairLoaded.models = true;
  return group;
}
export const stairLoaded = { models: false };

// The room's sound: a 48 s loop (CREDITS-stairhall.txt), quiet.
export const STAIRHALL_AMBIENCE = asset("sound:stairhall-ambience"); // assets/stairhall/stairhall_ambience.mp3

// ---- Looking round --------------------------------------------------------------------------------------------------

export const STAIR_VIEWS: { id: string; label: string; note: string; position: [number, number, number]; target: [number, number, number]; fov: number }[] = [
  { id: "s-enter", label: "Coming in", note: "Eye height, just through the low passage from the cistern: the nave's pool, the disc in the oculus's light, the colossal head at the far end.", position: [-8.3, W + 1.62, 4.6], target: [4, 3.0, 1.2], fov: 70 },
  { id: "s-whole", label: "Whole stair hall", note: "The L from high in its south-west corner: the nave, the island and its disc, the stair hall turning north, the door landing.", position: [-2.0, 7.2, 5.5], target: [3.0, 1.6, -3.5], fov: 72 },
  { id: "s-door", label: "The door open", note: "From the rubble's foot: the door up on the landing, open, daylight pouring in.", position: [5.2, 1.9, 1.6], target: [3.7, 5.6, -8], fov: 66 },
  { id: "s-disc", label: "From the disc", note: "Standing on the disc: the door up on the landing, the pale panel beside it, the pale slab at your back.", position: [S.disc.x, W + 1.62, S.disc.z], target: [1.9, 5.6, -8], fov: 70 },
  { id: "s-discdown", label: "The sun disc", note: "The carved disc in the oculus's shaft, its ring of twelve glyphs: the time the door stays open.", position: [-1.4, 2.6, 2.6], target: [-3.2, 0.7, 0.6], fov: 55 },
  { id: "s-rubble", label: "Rubble top", note: "The broken half-landing at 2.3 m: the door and the panel across the gap, two metres short and two below.", position: [7.3, 2.3 + 1.62, -3.3], target: [2.0, 5.5, -8], fov: 70 },
  { id: "s-landing", label: "On the landing", note: "Out of the panel's portal at 4.4 m: the door ahead, the nave below through the balustrade.", position: [-0.4, S.landing.top + 1.62, -7.2], target: [3.7, 5.4, -8.2], fov: 70 },
  { id: "s-shrine", label: "Shrine balcony", note: "The decoy high on the masonry (5.9 m): a pale panel that leads nowhere, the whole nave below.", position: [-6.9, 5.9 + 1.62, 0.0], target: [5.3, 1.4, 4.1], fov: 70 },
  { id: "s-head", label: "The colossal head", note: "The landmark at the nave's east end, lying on its cheek, facing the way in.", position: [1.4, 1.9, 4.6], target: [5.3, 1.4, 4.1], fov: 60 },
  { id: "s-niche", label: "The lit niche", note: "The second decoy over the way in: a deep ledge, its pale panel, an offering.", position: [-2.4, 1.8, 1.8], target: [-3.5, 4.2, 5.6], fov: 62 },
  { id: "s-collapse", label: "Under the collapse", note: "Light through the fallen roof over the stair's rubble.", position: [3.0, 1.6, 2.0], target: [7.2, 5.5, -2.2], fov: 66 }
];

// What a walker stands on and walks into (as the cistern's): everything standing from the floor or the walk, the walls up
// to the landing, the landing's balustrade; overhead things left out. The door, while shut.
export const stairSolids: Solids = (x, z, reach, add) => {
  for (const b of STAIRHALL_ROOM.boxes) {
    if (b.max.x < x - reach || b.min.x > x + reach || b.max.z < z - reach || b.min.z > z + reach) continue;
    if (b.kind === "floor" && b.max.y <= 0.01) continue;
    const standing = b.min.y <= 1 || (b.kind === "wall" && b.min.y < 5) || (b.seeThrough && b.min.y < 5) || b === doorBox;
    if (standing && b.min.y < 7) add(b.min.x, b.min.z, b.max.x, b.max.z, b.max.y);
  }
};
