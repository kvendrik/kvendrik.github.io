// Env prototype "assets": real scanned and hand-made plants, moss, rocks and sticks from
// Sketchfab (CC BY, credited in envwork/sf/CREDITS.md), placed the way the light and water would have them: a garden
// thick and big round each sun patch, thinning and paling away from it; mossy stones and rubble under the holes; twigs
// and chips along the walls' feet; ivy hanging from the holes' rims. Each model's meshes drawn instanced.
import * as THREE from "three/webgpu";
import { dot, float, mix, smoothstep, texture, vec3 } from "three/tsl";
import { loadGltfJson } from "../ours/gltfLoad";
import { CISTERN, CISTERN_ROOM } from "./world";
import { dressRun } from "../ours/levelLive";

const ROOT = "assets/29-portal/dressing"; // the converted Sketchfab models (credits in credits.md)
type Part = { geometry: THREE.BufferGeometry; material: THREE.Material };
type Kit = { parts: Part[]; height: number; across: number };
type Place = { x: number; y: number; z: number; size: number; yaw: number; tilt?: number; sink?: number; colour?: THREE.Color; by?: "height" | "across" };

// One kit per model, or (for a set: rocks, sticks) one kit per mesh in it.
// Foliage albedo, muted toward the stone: the scans' greens are saturated (fern linear albedo ~(0.10, 0.17, 0.03)), and
// in full sun they out-shone the paving they grow on. Each factor takes a kit's mean toward a dull ochre-olive no
// brighter than the stone (linear luminance ~0.1-0.15), so no plant is the brightest thing in its patch of light.
const MUTE: Record<string, [number, number, number]> = {
  fern: [0.85, 0.6, 1.5],
  ferngrass: [0.55, 0.4, 1.3],
  ivy: [0.8, 0.55, 0.9],
  groundmoss: [0.85, 0.8, 0.75]
};

async function kits(name: string, split = false): Promise<Kit[]> {
  const g = await loadGltfJson(`${ROOT}/${name}.gltf.json`);
  g.scene.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  g.scene.traverse((o) => (o as THREE.Mesh).isMesh && meshes.push(o as THREE.Mesh));
  const groups = split ? meshes.map((m) => [m]) : [meshes];
  return groups.map((ms) => {
    const parts = ms.map((m) => {
      const geometry = m.geometry.clone().applyMatrix4(m.matrixWorld);
      const material = (m.material as THREE.MeshStandardMaterial).clone();
      material.side = THREE.DoubleSide;
      if (MUTE[name]) {
        material.color.multiply(new THREE.Color(...MUTE[name]));
        material.roughness = 0.9;
      }
      if ((material as any).alphaTest > 0 || material.transparent) {
        material.transparent = false;
        material.alphaTest = 0.45;
      }
      if (name === "rocks") return { geometry, material: asCisternStone(material) };
      return { geometry, material };
    });
    const box = new THREE.Box3();
    for (const p of parts) {
      p.geometry.computeBoundingBox();
      box.union(p.geometry.boundingBox!);
    }
    const c = box.getCenter(new THREE.Vector3());
    for (const p of parts) p.geometry.translate(-c.x, -box.min.y, -c.z);
    const s = box.getSize(new THREE.Vector3());
    return { parts, height: s.y, across: Math.max(s.x, s.z) };
  });
}

// Port (env, user's shot: the "Lowpoly Rocks" chips read pink, purple and blue, blotchy and flat): the set's scans are
// of many stones (pink and white granite, grey basalt, yellow sandstone), each painted on a black atlas, and under the
// room's warm light their own colours showed as paint. Each is now drawn in the cistern's limestone: only the scan's
// light and dark kept (its brightness, eased so no stone is near black or white), laid on the paving's own range of
// colour (the scan's 10th to 90th percentile, as the floor tints it), matt, its normal map kept for the chipped detail.
// (Also the fallen roof stones, cistern.ts: the same pink granite scan.) `wet` darker and less matt, as cistern.ts's.
export function asCisternStone(from: THREE.MeshStandardMaterial, wet = 0, scan = false) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 * (1 - wet * 0.6), metalness: 0, side: THREE.DoubleSide });
  const dark = vec3(0.13, 0.1, 0.05);
  const light = vec3(0.37, 0.29, 0.17);
  if (from.map && scan) {
    // (Coordinator, the fallen roof stones: eased to a narrow band they read as clay, smooth and even. A whole stone's
    // scan, not an atlas on black, so its own blur can be taken from a coarser mip: the broad light and dark of the
    // stone (its bands and weathered faces) kept wide, and the fine grain, the scan less that blur, pushed up over it;
    // a little rougher in the grain's dark pits, smoother on its worn highs. Still only the scan's brightness: no pink.)
    const lumOf = (rgb: any) => dot(rgb, vec3(0.2126, 0.7152, 0.0722)).sqrt() as any;
    const fine = lumOf(texture(from.map).rgb);
    const broad = lumOf(texture(from.map).level(4).rgb);
    const grain = fine.sub(broad).mul(3.2) as any;
    const v = smoothstep(0.58, 0.84, broad).mul(0.62).add(0.16).add(grain).clamp(0, 1.15) as any;
    m.colorNode = mix(vec3(0.1, 0.085, 0.06), vec3(0.4, 0.35, 0.26), v).mul(1 - wet * 0.5) as any;
    m.roughnessNode = float(0.9).sub(grain.mul(0.5)).sub(v.mul(0.08)).clamp(0.6, 1).mul(1 - wet * 0.6) as any;
  } else if (from.map) {
    const lum = dot(texture(from.map).rgb, vec3(0.2126, 0.7152, 0.0722)).sqrt() as any;
    m.colorNode = mix(dark, light, smoothstep(0.2, 0.85, lum).mul(0.8).add(0.1)).mul(1 - wet * 0.5) as any;
  } else m.color.setRGB(0.24, 0.19, 0.11).multiplyScalar(1 - wet * 0.5);
  if (from.normalMap) {
    m.normalMap = from.normalMap;
    m.normalScale.setScalar(scan ? 1.35 : 0.8);
  }
  return m;
}

function instance(group: THREE.Group, kit: Kit, places: Place[]) {
  if (!places.length) return;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (const part of kit.parts) {
    const mesh = new THREE.InstancedMesh(part.geometry, part.material, places.length);
    places.forEach((p, i) => {
      const k = p.size / (p.by === "across" ? kit.across : kit.height);
      e.set(p.tilt ?? 0, p.yaw, (p.tilt ?? 0) * 0.6);
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(p.x, p.y - (p.sink ?? 0) * kit.height * k, p.z), q, new THREE.Vector3(k, k, k));
      mesh.setMatrixAt(i, m);
      if (p.colour) mesh.setColorAt(i, p.colour);
    });
    if (places.some((p) => p.colour)) places.forEach((p, i) => !p.colour && mesh.setColorAt(i, new THREE.Color(1, 1, 1)));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
}

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const C = CISTERN;
const W = C.walk;
const LURE: [number, number, number] = [C.lure[0], C.lure[2], 1.9];
// The walk inside the hall's walls, and the line along each wall's foot.
const IN_X = C.hall.x - 0.6;
const IN_Z = C.hall.z - 0.6;
const FOOT_X = C.hall.x - 0.45;
const patch = ([x0, x1, z0, z1]: [number, number, number, number]) => [(x0 + x1) / 2 - 0.22 * (C.roof - W), (z0 + z1) / 2 - 0.34 * (C.roof - W)] as [number, number];

// Clear ground at (x, z) on the walk: no box standing there within `margin`, not in water, not on the lure's spot.
function free(x: number, z: number, margin: number) {
  if (Math.hypot(x - LURE[0], z - LURE[1]) < LURE[2]) return false;
  if (Math.abs(x) > IN_X || Math.abs(z) > IN_Z) return false;
  for (const b of CISTERN_ROOM.boxes) {
    if (b.kind === "floor" && b.max.y <= W + 0.01) continue;
    if (b.kind === "water" && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z) return false;
    if (b.max.y <= W + 0.01 || b.min.y > W + 0.6) continue;
    if (x > b.min.x - margin && x < b.max.x + margin && z > b.min.z - margin && z < b.max.z + margin) return false;
  }
  return true;
}

export async function envProps() {
  const group = new THREE.Group();
  const [[fern], [ferngrass], [moss], [mossrock], rocks, sticks, [ivy]] = await Promise.all([
    kits("fern"),
    kits("ferngrass"),
    kits("groundmoss"),
    kits("mossrock"),
    kits("rocks", true),
    kits("sticks", true),
    kits("ivy")
  ]);
  const r = rng(77);
  const pale = new THREE.Color(0.95, 0.9, 0.62);
  const ferns: Place[] = [];
  const grasses: Place[] = [];
  const mosses: Place[] = [];
  const mossy: Place[] = [];
  const stones: Place[][] = rocks.map(() => []);
  const twigs: Place[][] = sticks.map(() => []);
  const hangs: Place[] = [];
  // (Levels M7: each run names the level's pieces it lies on or hangs from, levelLive.ts dressRun: bare or gone, it is
  // left out, the random numbers it drew staying drawn; a wall moved across its face, it goes along.)
  const on = (ids: string[], axes: string, run: () => void) => dressRun(ids, axes, [ferns, grasses, mosses, mossy, ...stones, ...twigs, hangs], run);

  // Ferns grow only where there is both light and damp, so: tucked against what stands (wall feet, pier and block bases,
  // where water and soil collect and the floor's joints open) within reach of a sun pool, and a few under the holes
  // themselves; the open paving stays bare. Each candidate is kept by light (falling off from the pool) × niche (how close
  // to a standing face); a bare, lit ring of paving is kept round the lure. Sizes and turns vary; the green is muted
  // toward the stone's warmth, a darker one here and there, and some fronds dead and brown.
  const niche = (x: number, z: number) => {
    let d = Math.min(IN_X - Math.abs(x), IN_Z - Math.abs(z));
    for (const b of CISTERN_ROOM.boxes) {
      if (b.max.y <= W + 0.3 || b.min.y > W + 0.6 || b.kind === "water") continue;
      const dx = Math.max(b.min.x - x, 0, x - b.max.x);
      const dz = Math.max(b.min.z - z, 0, z - b.max.z);
      d = Math.min(d, Math.hypot(dx, dz));
    }
    return Math.exp(-d / 0.35);
  };
  const muted = new THREE.Color(0.78, 0.74, 0.55);
  const dead = new THREE.Color(0.62, 0.45, 0.26);
  const tint = (lit: number) => {
    const k = r();
    if (k < 0.12) return dead.clone().multiplyScalar(0.8 + r() * 0.3);
    return new THREE.Color(1, 1, 1)
      .lerp(muted, 0.35 + (1 - lit) * 0.35)
      .multiplyScalar((0.55 + 0.25 * lit) * (k < 0.3 ? 0.7 : 1));
  };
  const BARE = 2.9; // the lure's 1.9 m spot plus a bare ring of paving round it
  const garden = (px: number, pz: number, reach: number, tries: number) => {
    for (let i = 0; i < tries; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * reach;
      const x = px + Math.cos(a) * d;
      const z = pz + Math.sin(a) * d;
      if (Math.hypot(x - LURE[0], z - LURE[1]) < BARE || !free(x, z, 0.12)) continue;
      const lit = Math.exp(-Math.pow(d / (reach * 0.55), 2));
      const keep = lit * Math.max(niche(x, z), d < reach * 0.3 ? 0.18 : 0.02);
      if (r() > keep * 1.6) continue;
      const toward = Math.atan2(px - x, pz - z);
      const big = 0.6 + 0.6 * lit;
      if (r() < 0.7) ferns.push({ x, y: W, z, size: (0.12 + 0.2 * big * r() + 0.06) , yaw: toward + (r() - 0.5) * 2.4, tilt: (r() - 0.5) * 0.25, colour: tint(lit) });
      else grasses.push({ x, y: W, z, size: 0.25 + 0.35 * big * r(), yaw: r() * 6.28, colour: tint(lit), by: "across" });
      if (r() < 0.25 * lit) mosses.push({ x, y: W, z, size: 0.35 + 0.4 * r(), yaw: r() * 6.28, sink: 0.62, by: "across", colour: new THREE.Color(0.85, 0.82, 0.7) });
    }
  };
  const [ax, az] = patch(C.collapse);
  on(["floor"], "", () => garden(ax, az, 4.2, 900));
  const [bx, bz] = patch(C.oculus);
  on(["floor"], "", () => garden(bx, bz, 4.6, 700));
  const [lx, lz] = patch(C.lightHole);
  on(["floor"], "", () => garden(lx, lz, 3.0, 500));

  // Rubble: the fallen roof under the collapse (mossy blocks and broken stone), chips round the piers' feet and walls.
  const heap = (x: number, z: number, spread: number, n: number, big: number) => {
    for (let i = 0; i < n; i++) {
      const d = Math.sqrt(r()) * spread;
      const a = r() * 6.28;
      const px = x + Math.cos(a) * d;
      const pz = z + Math.sin(a) * d;
      if (!free(px, pz, 0.05)) continue;
      const s = big * (1 - d / spread) * (0.4 + r() * 0.8) + 0.04;
      if (s > 0.22 && r() < 0.5) mossy.push({ x: px, y: W, z: pz, size: s * 1.2, yaw: r() * 6.28, tilt: (r() - 0.5) * 0.5, sink: 0.12, by: "across" });
      else stones[Math.floor(r() * stones.length)].push({ x: px, y: W, z: pz, size: s, yaw: r() * 6.28, tilt: (r() - 0.5) * 0.6, sink: 0.1, by: "across", colour: new THREE.Color(1, 1, 1).multiplyScalar(0.7 + r() * 0.3) });
    }
  };
  on(["roof"], "", () => heap((C.collapse[0] + C.collapse[1]) / 2, (C.collapse[2] + C.collapse[3]) / 2, 1.7, 70, 0.45));
  on(["roof"], "", () => heap((C.lightHole[0] + C.lightHole[1]) / 2, (C.lightHole[2] + C.lightHole[3]) / 2, 1.0, 22, 0.25));
  for (const px of C.gallery.piers) on(["gallery"], "", () => heap(px, C.gallery.front + 0.55, 0.5, 8, 0.12));
  for (let i = 0; i < 16; i++) {
    const z = -IN_Z + 2 + i * ((2 * IN_Z - 3) / 15);
    on(["wall-w"], "x", () => heap(-FOOT_X, z, 0.4, 4, 0.1));
    on([z < C.side.arch.z[0] ? "wall-e-n" : "wall-e-s"], "x", () => heap(FOOT_X, z, 0.4, 4, 0.1));
  }
  // Twigs dropped from the fig, under the holes and in the lee of the walls.
  on(["floor"], "", () => {
    for (let i = 0; i < 70; i++) {
      const [x, z] = r() < 0.5 ? [ax + (r() - 0.5) * 4, az + (r() - 0.5) * 4] : [(r() < 0.5 ? -1 : 1) * (IN_X - 0.1) + (r() - 0.5) * 0.6, -IN_Z + 2 + r() * (2 * IN_Z - 3)];
      if (free(x, z, 0.05)) twigs[Math.floor(r() * twigs.length)].push({ x, y: W + 0.005, z, size: 0.14 + r() * 0.18, yaw: r() * 6.28, by: "across", sink: 0.3, colour: new THREE.Color(0.5, 0.42, 0.33).multiplyScalar(0.7 + r() * 0.4) });
    }
  });
  // Ivy hanging from the rims of the holes, in the light.
  on(["roof"], "", () => {
    for (const [x0, x1, z0, z1] of [C.oculus, C.collapse, C.lightHole]) {
      for (let i = 0; i < 4; i++) {
        const onX = r() < 0.5;
        const x = onX ? x0 + (x1 - x0) * r() : r() < 0.5 ? x0 : x1;
        const z = onX ? (r() < 0.5 ? z0 : z1) : z0 + (z1 - z0) * r();
        const size = 1.2 + r() * 1.6;
        const side = onX ? (z === z0 ? 0 : Math.PI) : x === x0 ? Math.PI / 2 : -Math.PI / 2; // the sheet along the rim
        hangs.push({ x, y: C.roof - size * 0.95, z, size, yaw: side + (r() - 0.5) * 0.4 });
      }
    }
  });

  instance(group, fern, ferns);
  instance(group, ferngrass, grasses);
  instance(group, moss, mosses);
  instance(group, mossrock, mossy);
  rocks.forEach((k, i) => instance(group, k, stones[i]));
  sticks.forEach((k, i) => instance(group, k, twigs[i]));
  instance(group, ivy, hangs);
  return group;
}
