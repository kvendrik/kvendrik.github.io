import * as THREE from "three/webgpu";
import { loadGltfJson } from "./gltfLoad";
import { CISTERN } from "../29-portal/world";
import { dressRun } from "./levelLive";

// Port (user, round 4: "the space could also use more moss", "try to use Sketchfab for things like this"): scanned moss
// clumps and ferns, set where moss would grow in a dry cistern open to the sky in places: thick along the foot of every
// wall and pier, on the ledges, the gallery's deck and the fallen block, in rings round the patches of floor the sun
// reaches through the holes in the roof; sparse where it stays dark. Ferns only near the light.
//   ground_moss.gltf.json: "Ground moss fores square 2k" by 3dhdscan (Sketchfab, CC BY 4.0): a scanned metre of forest
//   floor moss with its litter, decimated to ~1.5k triangles, 1k maps (its packed AO map dropped: it read black).
//   beech_fern.gltf.json: "Realistic Beech Fern Plant | Games | Film" by 3D Environment Artist Shop (Sketchfab, CC BY 4.0).
// (credits.md has the links.) Both drawn as one InstancedMesh each, the moss casting no shadow (it's low).

const ROOT = "assets/cistern";
const C = CISTERN;
const W = C.walk;

// The same estimate as the walls' shader (room.tsx): how near a point is to where the sun lands through the roof.
function nearLight(x: number, y: number, z: number) {
  const sx = x + 0.22 * (C.roof - y);
  const sz = z + 0.34 * (C.roof - y);
  let near = 0;
  for (const [x0, x1, z0, z1] of [C.oculus, C.collapse, C.lightHole, C.galleryHole, C.shrineHole]) {
    const out = Math.max(x0 - sx, sx - x1, z0 - sz, sz - z1);
    const t = Math.min(1, Math.max(0, out / 4.5));
    near = Math.max(near, 1 - t * t * (3 - 2 * t));
  }
  return near;
}

// A small seeded random, so the room grows the same every time.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Spot = { x: number; y: number; z: number; s: number; flat?: number; yaw?: number; tone?: number };

// Where things grow.
function spots() {
  const r = rng(29);
  const { x: X, z: Z } = C.hall;
  const moss: Spot[] = [];
  const fern: Spot[] = [];
  const field: Spot[] = []; // (the floor-level seeds, for the shader's halo: mossField)
  const lure = C.lure;
  // One seed: a tight cluster of small pieces (not one stamped mat), and its place in the floor's moss field.
  const clump = (o: Spot) => {
    const n = 2 + (r() < 0.55 ? 1 : 0) + (o.s > 1 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const a = r() * Math.PI * 2;
      const d = o.s * (0.12 + r() * 0.3);
      moss.push({ ...o, x: o.x + Math.cos(a) * d, z: o.z + Math.sin(a) * d, s: o.s * (0.38 + r() * 0.3), flat: (o.flat ?? 0.6) * (0.7 + r() * 0.4) });
    }
    field.push(o);
  };
  const clear = (x: number, z: number) => {
    if (Math.hypot(x - lure[0], z - lure[2]) < 1.7) return false; // the lure's lit patch stays clean
    if (Math.abs(x - C.entry.pos[0]) < C.entry.width / 2 + 0.5 && z > Z - 1.6) return false; // the way in
    return true;
  };
  // Along a line at the foot of something: `n` tries, each kept by the light (lush near it, a few in the dark).
  const foot = (ax: number, az: number, bx: number, bz: number, y: number, inX: number, inZ: number, every = 1.05, dark = 0.22) => {
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / every));
    for (let i = 0; i < n; i++) {
      const t = (i + r()) / n;
      const off = 0.08 + r() * 0.22;
      const x = ax + (bx - ax) * t + inX * off;
      const z = az + (bz - az) * t + inZ * off;
      const light = nearLight(x, y, z);
      if (r() > dark + light * 0.85) continue;
      if (y < W + 0.05 && !clear(x, z)) continue;
      clump({ x, y, z, s: 0.6 + r() * 0.5 + light * 0.45, flat: 0.5 + r() * 0.4, tone: light });
      if (light > 0.45 && r() < 0.16) fern.push({ x: x + inX * 0.15, y, z: z + inZ * 0.15, s: 0.55 + r() * 0.5, tone: light });
    }
  };
  // (Levels M7: each run names the level's pieces it grows on, levelLive.ts dressRun: bare or gone, it is left out, the
  // random numbers it drew staying drawn; a wall moved across its face, it goes along; spots the level says, it follows.)
  const on = (ids: string[], axes: string, run: () => void) => dressRun(ids, axes, [moss, fern, field], run);
  // The four walls' feet (the side chamber's arch and the doorways left open).
  on(["wall-w"], "x", () => foot(-X, -Z, -X, Z, W, 1, 0));
  on(["wall-e-n"], "x", () => foot(X, -Z, X, SIDE_ARCH[0] - 0.3, W, -1, 0));
  on(["wall-e-s"], "x", () => foot(X, SIDE_ARCH[1] + 0.3, X, Z, W, -1, 0));
  on(["wall-s-w"], "z", () => foot(-X, Z, C.entry.pos[0] - C.entry.width / 2 - 0.3, Z, W, 0, -1));
  on(["wall-s-e"], "z", () => foot(C.entry.pos[0] + C.entry.width / 2 + 0.3, Z, X, Z, W, 0, -1));
  // Under the gallery (dark and damp: a little), and on its deck along the wall and the parapet.
  on(["wall-n-foot"], "z", () => foot(-X, -Z, X, -Z, W, 0, 1, 0.9, 0.3));
  on(["gallery"], "", () => foot(-X, -Z, C.door.x[0] - 0.3, -Z, C.gallery.top, 0, 1, 0.8, 0.35));
  on(["gallery"], "", () => foot(C.door.x[1] + 0.3, -Z, X, -Z, C.gallery.top, 0, 1, 0.8, 0.35));
  // The piers of the arcades and the gallery: round each foot.
  const ring = (cx: number, cz: number, hx: number, hz: number, y: number) => {
    foot(cx - hx, cz - hz, cx + hx, cz - hz, y, 0, -1, 0.5, 0.35);
    foot(cx - hx, cz + hz, cx + hx, cz + hz, y, 0, 1, 0.5, 0.35);
    foot(cx - hx, cz - hz, cx - hx, cz + hz, y, -1, 0, 0.5, 0.35);
    foot(cx + hx, cz - hz, cx + hx, cz + hz, y, 1, 0, 0.5, 0.35);
  };
  for (const s of [-1, 1]) for (const c of C.piers) on([s < 0 ? "arcade-w" : "arcade-e"], "x", () => ring(s * 7.61, c, 0.45, 0.45, W)); // (the arcades: world.ts, x ±7.22–8.01)
  for (const px of C.gallery.piers) on(["gallery"], "", () => ring(px, C.gallery.front - 0.35, 0.4, 0.4, W));
  // The east aisle's ledge (its top), the shrine's balcony, the fallen block's top and foot.
  for (let i = 0; i < 9; i++) on(["ledge-roof"], "", () => {
    const z = C.ledgeFrom + 0.4 + r() * (Z - C.ledgeFrom - 0.8);
    clump({ x: X - 0.4 - r() * 2.4, y: C.ledge, z, s: 0.5 + r() * 0.5, flat: 0.6 + r() * 0.4, tone: nearLight(X - 1.5, C.ledge, z) });
  });
  for (let i = 0; i < 5; i++) on(["shrine"], "", () => clump({ x: C.shrine.x[0] + 0.3 + r() * 1.0, y: C.shrine.top, z: C.shrine.z[0] + 0.3 + r() * 4.6, s: 0.4 + r() * 0.4, flat: 0.7, tone: 0.8 }));
  const B = C.block;
  on(["block"], "", () => {
    for (let i = 0; i < 4; i++) clump({ x: B.x[0] + 0.3 + r() * (B.x[1] - B.x[0] - 0.6), y: B.top, z: B.z[0] + 0.3 + r() * (B.z[1] - B.z[0] - 0.6), s: 0.45 + r() * 0.3, flat: 0.6, tone: 0.5 });
    ring((B.x[0] + B.x[1]) / 2, (B.z[0] + B.z[1]) / 2, (B.x[1] - B.x[0]) / 2, (B.z[1] - B.z[0]) / 2, W);
  });
  // Round each patch of floor the sun reaches (not in it: it dries there), lush, with ferns.
  for (const [x0, x1, z0, z1] of [C.oculus, C.collapse, C.lightHole]) on(["floor"], "", () => {
    const d = C.roof - W;
    const cx = (x0 + x1) / 2 - 0.22 * d;
    const cz = (z0 + z1) / 2 - 0.34 * d;
    const rad = Math.max(x1 - x0, z1 - z0) * 0.5 + 0.9;
    for (let i = 0; i < 14; i++) {
      const a = r() * Math.PI * 2;
      const q = rad * (0.9 + r() * 0.8);
      const x = cx + Math.cos(a) * q;
      const z = cz + Math.sin(a) * q;
      if (!clear(x, z) || Math.abs(x) > X - 0.3 || Math.abs(z) > Z - 0.3) continue;
      clump({ x, y: W, z, s: 0.8 + r() * 0.7, flat: 0.4 + r() * 0.35, tone: 0.9 });
      if (r() < 0.22) fern.push({ x, y: W, z, s: 0.6 + r() * 0.5, tone: 1 });
    }
  });
  return { moss, fern, field };
}
const SIDE_ARCH: [number, number] = [-1.5, 0.5];

// The floor's moss field: where the clumps grow (and a soft halo round them), 10 texels a metre over the hall, for the
// floor's and the walls' shaders (room.tsx): the moss creeping out of the joints round each clump and up the wall's foot
// behind it, so the scans sit in moss rather than on bare stone. The lure's ring is left bare.
export const MOSS_FIELD = { x0: 0, z0: 0, w: 0, d: 0, texture: null as THREE.DataTexture | null };
export function mossField() {
  if (MOSS_FIELD.texture) return MOSS_FIELD;
  const { x: X, z: Z } = C.hall;
  const per = 10;
  const x0 = -X - 0.5, z0 = -Z - 0.5;
  const w = Math.ceil((2 * X + 1) * per), d = Math.ceil((2 * Z + 1) * per);
  const v = new Float32Array(w * d);
  for (const o of spots().field) {
    if (o.y > W + 0.1) continue;
    const R = 0.5 + o.s * 0.95;
    const strength = 0.55 + 0.45 * (o.tone ?? 0.5);
    const i0 = Math.max(0, Math.floor((o.x - R - x0) * per)), i1 = Math.min(w - 1, Math.ceil((o.x + R - x0) * per));
    const j0 = Math.max(0, Math.floor((o.z - R - z0) * per)), j1 = Math.min(d - 1, Math.ceil((o.z + R - z0) * per));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const q = Math.hypot(x0 + (i + 0.5) / per - o.x, z0 + (j + 0.5) / per - o.z) / R;
        if (q >= 1) continue;
        const k = j * w + i;
        v[k] = Math.min(1, v[k] + strength * (1 - q * q) ** 2);
      }
  }
  const data = new Uint8Array(w * d * 4);
  for (let j = 0; j < d; j++)
    for (let i = 0; i < w; i++) {
      const x = x0 + (i + 0.5) / per, z = z0 + (j + 0.5) / per;
      const bare = Math.min(1, Math.max(0, (Math.hypot(x - C.lure[0], z - C.lure[2]) - 1.6) / 0.6));
      const k = j * w + i;
      data[k * 4] = Math.round(255 * v[k] * bare);
      data[k * 4 + 3] = 255;
    }
  const t = new THREE.DataTexture(data, w, d, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  Object.assign(MOSS_FIELD, { x0, z0, w: w / per, d: d / per, texture: t });
  return MOSS_FIELD;
}

// Loads the two scans and returns them set out, as one group.
export async function cisternMoss() {
  const group = new THREE.Group();
  group.name = "cistern-moss";
  const [moss, fern] = await Promise.all(
    ["ground_moss", "beech_fern"].map((n) =>
      loadGltfJson(`${ROOT}/${n}.gltf.json`).catch((e) => {
        console.warn(`Cistern: ${n} not loaded`, e);
        return null;
      })
    )
  );
  const where = spots();
  const make = (g: typeof moss, list: Spot[], tune: (m: THREE.MeshStandardNodeMaterial) => void, shadow: boolean) => {
    if (!g || !list.length) return;
    let source: THREE.Mesh | null = null;
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => {
      if (!source && (o as THREE.Mesh).isMesh) source = o as THREE.Mesh;
    });
    if (!source) return;
    const src = source as THREE.Mesh;
    // its geometry baked where it sits, its base at y 0, centred, a metre across
    const geo = src.geometry.clone().applyMatrix4(src.matrixWorld);
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    const across = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
    geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
    geo.scale(1 / across, 1 / across, 1 / across);
    const was = src.material as THREE.MeshStandardMaterial;
    const mat = new THREE.MeshStandardNodeMaterial({ map: was.map, normalMap: was.normalMap, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
    tune(mat);
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    const r = rng(list.length * 7 + 3);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const tint = new THREE.Color();
    list.forEach((s, i) => {
      e.set((r() - 0.5) * 0.12, s.yaw ?? r() * Math.PI * 2, (r() - 0.5) * 0.12);
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(s.x, s.y - 0.035, s.z), q, new THREE.Vector3(s.s, s.s * (s.flat ?? 1), s.s));
      mesh.setMatrixAt(i, m);
      // lush and green in the light, olive and dull in the dark (the room's warm cast kept)
      const t = s.tone ?? 0.5;
      tint.setRGB(0.78 + 0.16 * t, 0.68 + 0.2 * t, 0.46 + 0.06 * t).multiplyScalar(0.6 + 0.28 * r() + 0.14 * t);
      mesh.setColorAt(i, tint);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  };
  make(moss, where.moss, () => undefined, false);
  make(
    fern,
    where.fern,
    (m) => {
      m.alphaTest = 0.45;
      m.transparent = false;
    },
    true
  );
  (globalThis as unknown as { __cisternMoss?: unknown }).__cisternMoss = { moss: where.moss.length, fern: where.fern.length, group };
  return group;
}
