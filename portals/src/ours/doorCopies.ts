// The room beyond the doorway, drawn into the frame itself (owner, 6 Dec: "Do C").
//
// The door loop's two doorways are an edgeless pair of portals (doorLoop.ts): out through the top door is in through the
// bottom one, the same room again, one door-pair offset on (`M`, a translation). Until now the doorway showed a view of
// its own, drawn apart into a texture and laid over the frame after the frame's occlusion and bounce light (the WebGPU
// High tier's SSGI, Medium's GTAO): the room through the door was lit flatter and brighter than the room you step into,
// and walking through, the light jumped (user recording, 5 Dec: walls and ceiling 60-74% as bright the frame after).
//
// Now the room beyond is drawn into the frame's own buffers (colour, depth, normals) straight after the room itself and
// before anything reads them (Post's scenePassHook): the room again, from the eye carried through the doorway, depth-
// tested against the room you stand in. That is exactly a copy of the room set beyond the doorway, its own lights at
// the copy's places and its own sun shadow, but drawn with the room's own geometry, materials, lights and shadow map: no
// second set of anything, nothing to keep in step, and the frame after you cross is the very same drawing the frame
// before showed beyond the door. Occlusion, bounce light, air, depth of field, bloom and grade then run over both alike.
//   - Forward through the top door: the copy beyond it (level 1) and, through that copy's own top door, the next (2);
//     back out through the open entry, the same the other way (-1, -2). Each only while its doorway is on screen, and
//     drawn only over the doorway's rectangle there (a scissor).
//   - Any chain of copies ends: the last doorway is shut by a dark card, faded in by how far off the doorway is (`fade`:
//     clear nearer than `near`, dark beyond `far`), so the doorway at a given distance always looks the same, and the
//     frames either side of a crossing (the eye carried exactly one door-pair on) match.
//   - What lies beyond either doorway's plane in the room itself (the sill, stair, cheek walls, ground, trees and the
//     daylight backdrop outside each doorway: world.ts's OUTSIDE, plants.ts's exit/entry stair) would stand inside the
//     copy: it is taken out of what the eye sees while the copies are on (`splitOutside`), still casting its shadow
//     (the sun's shadow map is the same). It was never seen while the doorways were portals: their views covered it.
//   - Drawn as the room you arrive in is: the slab open (hidden), the entry's daylight on (doorway open), none of the
//     portals you placed nor their light (they close as you come through), no hands.
// The sun's shafts beyond the doorway are drawn by fx.tsx (copy meshes registered here, shown with their copy).
import * as THREE from "three/webgpu";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { uniform } from "three/tsl";
import { scenePassHook } from "../shared/engine/Post";
import { useQuality } from "../shared/engine/quality";
import type { QualityTier } from "../shared/engine/types";
import { ENTRY_DOOR, entryGlowInView, SHADOW_ONLY_LAYER } from "../29-portal/cistern";
import { isOpen, through } from "../29-portal/portal";
import { portalLights, portals } from "../29-portal/portals";
import { HANDS_LAYER } from "./handsRig";
import { DOOR_PAIR, doorLinks } from "./doorLoop";
import { loopDoors } from "./levelStory";

// `on`: the switch (`__doorCopies.on = false` in the console brings the doorway views back). `max`: copies each way, by
// tier. `fade`: how far off a doorway (its middle, from the eye) is clear (`near`) and shut dark (`far`): with two copies
// a doorway at 30 m or less always shows the room beyond, one at 40 m or more is dark, and the last copy's own doorway
// (44 m or more off) is always dark. `card`: the dark's colour (linear, before the grade), the room's own deep shade.
export const DOOR_COPIES = {
  on: true,
  max: { high: 2, medium: 2, low: 2 } as Record<QualityTier, number>,
  fade: { near: 30, far: 40 },
  card: [0.012, 0.0105, 0.009] as [number, number, number],
  // what was drawn last frame (for the tests and the frame readout): "1", "2", "-1", "-2", and "card@<level>"
  drawn: [] as string[],
  // and where on the screen each was drawn, [x, y, w, h] from the top left in 0..1
  rects: [] as number[][],
  outside: 0
};
(globalThis as unknown as { __doorCopies: unknown }).__doorCopies = DOOR_COPIES;

// Whether the copies stand in for the doorway's view this frame (portals.tsx draws no view for the doorway then).
let live = false;
export const doorCopiesOn = () => live && DOOR_COPIES.on;

type Level = { k: number; cam: THREE.Matrix4; rect: THREE.Vector4 };
type Card = { mesh: THREE.Mesh; opacity: { value: number } };
const plan = { levels: [] as Level[], cards: 0 };
const pool = Array.from({ length: 4 }, () => ({ k: 0, cam: new THREE.Matrix4(), rect: new THREE.Vector4() }));

// The pair's map (from beyond the top door to inside the bottom one) and its powers, by level: the eye for a copy's
// drawing is cam[k] x the eye, and the copy itself stands at space[k] x the room.
const M = new THREE.Matrix4();
const cam: Record<number, THREE.Matrix4> = { 1: new THREE.Matrix4(), 2: new THREE.Matrix4(), [-1]: new THREE.Matrix4(), [-2]: new THREE.Matrix4() };
const space: Record<number, THREE.Matrix4> = { 0: new THREE.Matrix4(), 1: new THREE.Matrix4(), 2: new THREE.Matrix4(), [-1]: new THREE.Matrix4(), [-2]: new THREE.Matrix4() };

const v = {
  a: new THREE.Vector3(),
  b: new THREE.Vector3(),
  eye: new THREE.Vector3(),
  look: new THREE.Vector3(),
  q: new THREE.Quaternion(),
  s: new THREE.Vector3(),
  p: new THREE.Vector3(),
  viewProj: new THREE.Matrix4(),
  corners: Array.from({ length: 4 }, () => new THREE.Vector3()),
  view: Array.from({ length: 8 }, () => new THREE.Vector3()),
  full: new THREE.Vector4(0, 0, 1, 1),
  spare: new THREE.Vector4(),
  basis: new THREE.Matrix4()
};

// A doorway as a rectangle in the room: its middle (on the portal's plane), its sideways and up, half its size, and the
// way into the room.
type Door = { centre: THREE.Vector3; right: THREE.Vector3; up: THREE.Vector3; half: THREE.Vector2; inward: THREE.Vector3 };
const doors = {
  exit: { centre: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), half: new THREE.Vector2(), inward: new THREE.Vector3() } as Door,
  entry: { centre: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), half: new THREE.Vector2(), inward: new THREE.Vector3() } as Door
};

// The doorway's corners, moved into a copy (space[k]).
function cornersOf(d: Door, m: THREE.Matrix4) {
  const c = v.corners;
  for (let i = 0; i < 4; i++)
    c[i]
      .copy(d.centre)
      .addScaledVector(d.right, i & 1 ? d.half.x : -d.half.x)
      .addScaledVector(d.up, i & 2 ? d.half.y : -d.half.y)
      .applyMatrix4(m);
  // (as a loop round the rectangle)
  const t = c[2];
  c[2] = c[3];
  c[3] = t;
  return c;
}

// Where a rectangle in the room lands on the screen, as [x, y, w, h] in 0..1 from the top left, clipped to the near
// plane (a doorway partly behind the eye is seen only by its part in front); false if none of it is on screen.
const PAD = 0.004;
function rectOf(corners: THREE.Vector3[], camera: THREE.PerspectiveCamera, out: THREE.Vector4) {
  const near = camera.near;
  const pts = v.view;
  let n = 0;
  for (let i = 0; i < 4; i++) {
    const a = v.a.copy(corners[i]).applyMatrix4(camera.matrixWorldInverse);
    const b = v.b.copy(corners[(i + 1) % 4]).applyMatrix4(camera.matrixWorldInverse);
    const ina = a.z < -near;
    const inb = b.z < -near;
    if (ina) pts[n++].copy(a);
    if (ina !== inb) pts[n++].copy(a).lerp(b, (-near - a.z) / (b.z - a.z));
  }
  if (n === 0) return false;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const p = pts[i].applyMatrix4(camera.projectionMatrix);
    const x = p.x * 0.5 + 0.5;
    const y = 0.5 - p.y * 0.5;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  x0 = Math.max(0, x0 - PAD);
  y0 = Math.max(0, y0 - PAD);
  x1 = Math.min(1, x1 + PAD);
  y1 = Math.min(1, y1 + PAD);
  if (x1 <= x0 || y1 <= y0) return false;
  out.set(x0, y0, x1 - x0, y1 - y0);
  return true;
}
function intersect(a: THREE.Vector4, b: THREE.Vector4) {
  const x0 = Math.max(a.x, b.x);
  const y0 = Math.max(a.y, b.y);
  const x1 = Math.min(a.x + a.z, b.x + b.z);
  const y1 = Math.min(a.y + a.w, b.y + b.w);
  if (x1 <= x0 || y1 <= y0) return false;
  a.set(x0, y0, x1 - x0, y1 - y0);
  return true;
}
const fadeAt = (d: number) => THREE.MathUtils.smoothstep(d, DOOR_COPIES.fade.near, DOOR_COPIES.fade.far);

// ---- What lies beyond the doorways' planes, out of the eye's sight while the copies are on ---------------------------
// Each mesh of the room is looked at once: every triangle whose middle is beyond either doorway's plane (more than
// 2 mm) is outside. A mesh wholly outside is taken out as it is; one with some of both is split into two that share its
// vertices, the inside (its triangles in their order) in its place and the outside a new mesh beside it. Out of sight,
// an outside mesh keeps only the shadow-only layer (cistern.ts: the sun's shadow camera has it, no eye does), so the
// sun's shadow map is drawn as before.
type Outside = { mesh: THREE.Object3D; mask: number };
const split = {
  done: new WeakSet<THREE.Object3D>(),
  outside: [] as Outside[],
  // meshes split, to put back as they were: [mesh, its geometry before, the outside mesh made beside it]
  undo: [] as [THREE.Mesh, THREE.BufferGeometry, THREE.Mesh][],
  hidden: false
};
const planes: { p: THREE.Vector3; n: THREE.Vector3 }[] = [];
(globalThis as unknown as { __doorCopiesSplit: unknown }).__doorCopiesSplit = { planes, split };
function beyond(x: number, y: number, z: number) {
  for (const { p, n } of planes) if ((x - p.x) * n.x + (y - p.y) * n.y + (z - p.z) * n.z > 0.002) return true;
  return false;
}
function shareAttributes(from: THREE.BufferGeometry, index: number[], big: boolean) {
  const g = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(from.attributes)) g.setAttribute(name, attr);
  g.setIndex(new THREE.BufferAttribute(big ? new Uint32Array(index) : new Uint16Array(index), 1));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}
// An instanced batch (plants.ts: one per kind of leaf for the whole room, each instance at `iPos`): split by instance.
// Wholly outside, it is taken out as it is; with some of both, the inside instances stay in its place (the shape's own
// attributes shared) and the outside ones go to a new mesh beside it. A batch of whole instanced meshes is taken out only
// when all of it is outside (none in the rooms is split across a doorway: moss, props and the dust are all inside).
function splitInstances(mesh: THREE.Mesh) {
  const g = mesh.geometry as THREE.InstancedBufferGeometry;
  const w = v.s;
  if ((mesh as THREE.InstancedMesh).isInstancedMesh) {
    const im = mesh as THREE.InstancedMesh;
    if (im.instanceMatrix.usage === THREE.DynamicDrawUsage || im.count === 0) return;
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, v.basis);
      w.setFromMatrixPosition(v.basis).applyMatrix4(im.matrixWorld);
      if (!beyond(w.x, w.y, w.z)) return;
    }
    split.outside.push({ mesh, mask: mesh.layers.mask });
    return;
  }
  const at = g.getAttribute("iPos") as THREE.InstancedBufferAttribute | undefined;
  if (!at || !at.isInstancedBufferAttribute || at.itemSize < 3) return;
  const n = Math.min(g.instanceCount, at.count);
  const inside: number[] = [];
  const outside: number[] = [];
  for (let i = 0; i < n; i++) {
    w.set(at.getX(i), at.getY(i), at.getZ(i)).applyMatrix4(mesh.matrixWorld);
    (beyond(w.x, w.y, w.z) ? outside : inside).push(i);
  }
  if (outside.length === 0) return;
  if (inside.length === 0) {
    split.outside.push({ mesh, mask: mesh.layers.mask });
    return;
  }
  const part = (list: number[]) => {
    const p = new THREE.InstancedBufferGeometry();
    if (g.index) p.setIndex(g.index);
    for (const [name, attr] of Object.entries(g.attributes)) {
      const a = attr as THREE.InstancedBufferAttribute;
      if (!a.isInstancedBufferAttribute) {
        p.setAttribute(name, a);
        continue;
      }
      const size = a.itemSize;
      const from = a.array as Float32Array;
      const to = new (from.constructor as Float32ArrayConstructor)(list.length * size);
      list.forEach((i, j) => to.set(from.subarray(i * size, i * size + size), j * size));
      p.setAttribute(name, new THREE.InstancedBufferAttribute(to, size, a.normalized, a.meshPerAttribute));
    }
    p.instanceCount = list.length;
    p.boundingBox = g.boundingBox;
    p.boundingSphere = g.boundingSphere;
    return p;
  };
  besideIt(mesh, g, part(inside), part(outside));
}
// The outside part as a mesh of its own beside the mesh (same material, layers, shadows, place), the inside part in its
// place; both put back by undoSplit.
function besideIt(mesh: THREE.Mesh, g: THREE.BufferGeometry, inside: THREE.BufferGeometry, outside: THREE.BufferGeometry) {
  const outMesh = new THREE.Mesh(outside, mesh.material);
  outMesh.name = `${mesh.name || "room"} (outside)`;
  outMesh.castShadow = mesh.castShadow;
  outMesh.receiveShadow = mesh.receiveShadow;
  outMesh.layers.mask = mesh.layers.mask;
  outMesh.renderOrder = mesh.renderOrder;
  outMesh.frustumCulled = mesh.frustumCulled;
  outMesh.position.copy(mesh.position);
  outMesh.quaternion.copy(mesh.quaternion);
  outMesh.scale.copy(mesh.scale);
  split.done.add(outMesh);
  mesh.parent?.add(outMesh);
  outMesh.updateMatrixWorld();
  split.undo.push([mesh, g, outMesh]);
  mesh.geometry = inside;
  split.outside.push({ mesh: outMesh, mask: mesh.layers.mask });
}
// A part's own buffers let go, not the ones it shares with the geometry it came from.
function release(part: THREE.BufferGeometry, from: THREE.BufferGeometry) {
  if (part.index && part.index === from.index) part.setIndex(null);
  for (const [name, attr] of Object.entries(part.attributes)) if (from.getAttribute(name) === attr) part.deleteAttribute(name);
  part.dispose();
}
function splitMesh(mesh: THREE.Mesh) {
  const g = mesh.geometry;
  if ((g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry || (mesh as THREE.InstancedMesh).isInstancedMesh) return splitInstances(mesh);
  const pos = g.getAttribute("position") as THREE.BufferAttribute | undefined;
  if (!pos || pos.itemSize !== 3 || Array.isArray(mesh.material) || g.groups.length > 0 || Object.keys(g.morphAttributes).length) return;
  if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) return;
  // quick: the bounds wholly inside
  if (!g.boundingBox) g.computeBoundingBox();
  const box = v.s;
  let any = false;
  for (let i = 0; i < 8; i++) {
    box.set(i & 1 ? g.boundingBox!.max.x : g.boundingBox!.min.x, i & 2 ? g.boundingBox!.max.y : g.boundingBox!.min.y, i & 4 ? g.boundingBox!.max.z : g.boundingBox!.min.z).applyMatrix4(mesh.matrixWorld);
    if (beyond(box.x, box.y, box.z)) any = true;
  }
  if (!any) return;
  const index = g.index;
  const count = index ? index.count : pos.count;
  const at = (i: number) => (index ? index.getX(i) : i);
  const inside: number[] = [];
  const outside: number[] = [];
  const w = mesh.matrixWorld.elements;
  for (let t = 0; t < count; t += 3) {
    let x = 0;
    let y = 0;
    let z = 0;
    for (let j = 0; j < 3; j++) {
      const i = at(t + j);
      x += pos.getX(i);
      y += pos.getY(i);
      z += pos.getZ(i);
    }
    x /= 3;
    y /= 3;
    z /= 3;
    const wx = w[0] * x + w[4] * y + w[8] * z + w[12];
    const wy = w[1] * x + w[5] * y + w[9] * z + w[13];
    const wz = w[2] * x + w[6] * y + w[10] * z + w[14];
    (beyond(wx, wy, wz) ? outside : inside).push(at(t), at(t + 1), at(t + 2));
  }
  if (outside.length === 0) return;
  if (inside.length === 0) {
    split.outside.push({ mesh, mask: mesh.layers.mask });
    return;
  }
  const big = pos.count > 65535;
  besideIt(mesh, g, shareAttributes(g, inside, big), shareAttributes(g, outside, big));
}
function splitOutside(group: THREE.Object3D) {
  group.updateMatrixWorld();
  group.traverse((o) => {
    if (split.done.has(o)) return;
    split.done.add(o);
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || o === ENTRY_DOOR.mesh || o === ENTRY_DOOR.skirt) return;
    if (mesh.layers.mask === 1 << SHADOW_ONLY_LAYER) return; // (cistern.ts's shadow-only stone)
    splitMesh(mesh);
  });
  DOOR_COPIES.outside = split.outside.length;
}
function hideOutside(hide: boolean) {
  if (split.hidden === hide) return;
  split.hidden = hide;
  for (const o of split.outside) o.mesh.layers.mask = hide ? ((o.mesh as THREE.Mesh).castShadow ? 1 << SHADOW_ONLY_LAYER : 0) : o.mask;
}
function undoSplit() {
  hideOutside(false);
  for (const [mesh, g, outMesh] of split.undo) {
    const inside = mesh.geometry;
    mesh.geometry = g;
    release(inside, g);
    outMesh.removeFromParent();
    release(outMesh.geometry, g);
  }
  split.undo.length = 0;
  split.outside.length = 0;
  split.done = new WeakSet();
}

// ---- The dark cards that shut the last doorway ------------------------------------------------------------------------
const cardScene = new THREE.Scene();
const cardGeometry = new THREE.PlaneGeometry(1, 1);
const cards: Card[] = Array.from({ length: 4 }, () => {
  const opacity = { value: 1 };
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  material.color.setRGB(...DOOR_COPIES.card);
  const mesh = new THREE.Mesh(cardGeometry, material);
  mesh.matrixAutoUpdate = false;
  mesh.frustumCulled = false;
  mesh.visible = false;
  cardScene.add(mesh);
  return { mesh, opacity };
});
function placeCard(d: Door, m: THREE.Matrix4, alpha: number) {
  const card = cards[plan.cards++];
  if (!card) return;
  const mesh = card.mesh;
  const mat = mesh.material as THREE.MeshBasicNodeMaterial;
  mat.opacity = alpha;
  mat.color.setRGB(...DOOR_COPIES.card);
  // the doorway's rectangle, a little over (its jambs, nearer, hide the rest), on its plane
  v.p.copy(d.centre).applyMatrix4(m);
  v.q.setFromRotationMatrix(v.basis.makeBasis(d.right, d.up, d.inward));
  v.s.set(d.half.x * 2 + 0.3, d.half.y * 2 + 0.3, 1);
  mesh.matrix.compose(v.p, v.q, v.s);
  mesh.matrixWorld.copy(mesh.matrix);
  mesh.visible = true;
  DOOR_COPIES.drawn.push(`card@${alpha.toFixed(2)}`);
}

// ---- Each frame: which copies, where on the screen -----------------------------------------------------------------
function setDoor(d: Door, k: 0 | 1) {
  const p = portals[DOOR_PAIR[k]];
  const way = loopDoors()[k === 0 ? "exit" : "entry"];
  d.centre.copy(p.pos);
  d.right.copy(p.right);
  d.inward.copy(p.normal);
  d.half.set((way?.width ?? 2.6) / 2, (way?.height ?? 3.6) / 2);
}
// Whether the map is a plain move (the copies stand square to the room; a turn or a scale would need more than this).
function plainMove(m: THREE.Matrix4) {
  const e = m.elements;
  return Math.abs(e[0] - 1) + Math.abs(e[5] - 1) + Math.abs(e[10] - 1) + Math.abs(e[1]) + Math.abs(e[2]) + Math.abs(e[4]) + Math.abs(e[6]) + Math.abs(e[8]) + Math.abs(e[9]) < 1e-3;
}

function planCopies(camera: THREE.PerspectiveCamera, tier: QualityTier) {
  plan.levels.length = 0;
  plan.cards = 0;
  DOOR_COPIES.drawn.length = 0;
  DOOR_COPIES.rects.length = 0;
  for (const c of cards) c.mesh.visible = false;
  const top = portals[DOOR_PAIR[0]];
  const bottom = portals[DOOR_PAIR[1]];
  if (!DOOR_COPIES.on || !top || !bottom || !isOpen(top) || !isOpen(bottom) || !top.seamless) return false;
  through(top, bottom, M, false);
  if (!plainMove(M)) return false;
  cam[1].copy(M);
  cam[2].multiplyMatrices(M, M);
  cam[-1].copy(M).invert();
  cam[-2].multiplyMatrices(cam[-1], cam[-1]);
  space[0].identity();
  space[1].copy(cam[-1]);
  space[2].copy(cam[-2]);
  space[-1].copy(cam[1]);
  space[-2].copy(cam[2]);
  setDoor(doors.exit, 0);
  setDoor(doors.entry, 1);
  camera.updateMatrixWorld();
  camera.getWorldPosition(v.eye);
  const max = Math.min(2, DOOR_COPIES.max[tier] ?? 2);
  // forward through the top door, back through the open entry
  const chain = (d: Door, sign: 1 | -1) => {
    let bound = v.full;
    for (let i = 0; i < max; i++) {
      const m = space[i * sign];
      const corners = cornersOf(d, m);
      const level = pool[plan.levels.length];
      const rect = level.rect;
      let seen: boolean;
      if (i === 0) {
        // in the doorway itself, the eye at or past its plane: all the screen
        const local = v.a.copy(v.eye).sub(d.centre);
        const ahead = local.dot(d.inward);
        if (ahead < 0.05 && Math.abs(local.dot(d.right)) < d.half.x + 0.3 && Math.abs(local.dot(d.up)) < d.half.y + 0.3) {
          rect.copy(v.full);
          seen = true;
        } else seen = ahead > 0 && rectOf(corners, camera, rect);
      } else seen = rectOf(corners, camera, rect) && intersect(rect, bound);
      if (!seen) return;
      const alpha = fadeAt(v.p.copy(d.centre).applyMatrix4(m).distanceTo(v.eye));
      if (alpha > 0.001) placeCard(d, m, alpha);
      if (alpha >= 0.999) return;
      level.k = (i + 1) * sign;
      level.cam.copy(cam[level.k]);
      plan.levels.push(level);
      DOOR_COPIES.drawn.push(String(level.k));
      DOOR_COPIES.rects.push(rect.toArray().map((x) => +x.toFixed(3)));
      bound = rect;
    }
    // the last copy's own doorway: shut
    const m = space[max * sign];
    if (m && rectOf(cornersOf(d, m), camera, v.spare) && intersect(v.spare, bound)) placeCard(d, m, 1);
  };
  // (Links between levels: a doorway that leads into another level shows no copy of this one but a dark vestibule, a
  // card on the pair's plane, ours/linkCrossing.ts. The copies draw only the level in the slot.)
  const shut = (d: Door) => {
    if (v.a.copy(v.eye).sub(d.centre).dot(d.inward) <= 0) return;
    if (rectOf(cornersOf(d, space[0]), camera, v.spare)) placeCard(d, space[0], 1);
  };
  if (doorLinks.linked(0)) shut(doors.exit);
  else chain(doors.exit, 1);
  // back out: only while the slab is not shut (the doorway seen through, its gap while it moves)
  if (ENTRY_DOOR.open > 0.0005 || !ENTRY_DOOR.mesh) {
    if (doorLinks.linked(1)) shut(doors.entry);
    else chain(doors.entry, -1);
  }
  return true;
}

// ---- Drawn into the scene pass's buffers (Post's scenePassHook) ------------------------------------------------------
const eyeCopy = new THREE.PerspectiveCamera();
eyeCopy.matrixAutoUpdate = false;
eyeCopy.matrixWorldAutoUpdate = false;
const kept = { lights: [] as number[] };
let copyFrame = 0;
function relatch(renderer: THREE.WebGPURenderer, to?: number): number {
  // a light's colour x intensity is taken once a frame, at the first drawing (portals.tsx, relatch): a frame id of their
  // own makes the copies take them again. The frame's own id is put back after, so that what the passes after this one
  // draw (the veil's shafts read this pass's depth) does not draw this pass again, and the lights are taken again at
  // their own values.
  const frame = (renderer as unknown as { _nodes?: { nodeFrame?: { frameId: number } } })._nodes?.nodeFrame;
  if (!frame) return 0;
  const was = frame.frameId;
  frame.frameId = to ?? -++copyFrame;
  return was;
}
let drawing = false;
// (whether Post's scene pass called the hook last frame: without it, no copies, and the door's own view as before)
let hooked = false;
function drawCopies(renderer: THREE.WebGPURenderer, target: THREE.RenderTarget, mrt: unknown, camera: THREE.Camera, scene: THREE.Scene) {
  hooked = true;
  if (drawing || !live || (plan.levels.length === 0 && plan.cards === 0)) return;
  drawing = true;
  const main = camera as THREE.PerspectiveCamera;
  const before = renderer.getRenderTarget();
  const beforeMRT = renderer.getMRT();
  const autoClear = renderer.autoClear;
  const sceneAuto = scene.matrixWorldAutoUpdate;
  // (a colour background clears the whole target whatever autoClear says: Post sets one; the sky is a mesh)
  const background = scene.background;
  const slab = ENTRY_DOOR.mesh;
  const slabShown = !!slab?.visible;
  const light = ENTRY_DOOR.light;
  const lightWas = light?.intensity ?? 0;
  let frameWas: number | null = null;
  try {
    renderer.setRenderTarget(target);
    renderer.setMRT(mrt as never);
    renderer.autoClear = false;
    scene.matrixWorldAutoUpdate = false;
    scene.background = null;
    if (plan.levels.length) {
      // the room as you arrive in it: the slab open, the entry's daylight on, no portals of yours nor their light
      if (slab) slab.visible = false;
      entryGlowInView(true);
      if (light) {
        light.intensity = ENTRY_DOOR.glow * ENTRY_DOOR.room;
        light.updateMatrixWorld();
      }
      kept.lights.length = 0;
      for (const l of portalLights) {
        kept.lights.push(l.intensity);
        l.intensity = 0;
      }
      frameWas = relatch(renderer);
      eyeCopy.layers.mask = main.layers.mask & ~(1 << HANDS_LAYER);
      eyeCopy.projectionMatrix.copy(main.projectionMatrix);
      eyeCopy.projectionMatrixInverse.copy(main.projectionMatrixInverse);
      eyeCopy.near = main.near;
      eyeCopy.far = main.far;
      for (const level of plan.levels) {
        eyeCopy.matrixWorld.multiplyMatrices(level.cam, main.matrixWorld);
        eyeCopy.matrix.copy(eyeCopy.matrixWorld);
        eyeCopy.matrixWorldInverse.copy(eyeCopy.matrixWorld).invert();
        const r = level.rect;
        const x = Math.floor(r.x * target.width);
        const y = Math.floor(r.y * target.height);
        target.scissor.set(x, y, Math.ceil((r.x + r.z) * target.width) - x, Math.ceil((r.y + r.w) * target.height) - y);
        target.scissorTest = true;
        renderer.render(scene, eyeCopy);
      }
      target.scissorTest = false;
      if (slab) slab.visible = slabShown;
      entryGlowInView(false);
      if (light) light.intensity = lightWas;
      portalLights.forEach((l, i) => (l.intensity = kept.lights[i] ?? 0));
      relatch(renderer, frameWas);
      frameWas = null;
    }
    if (plan.cards) renderer.render(cardScene, main);
  } finally {
    if (frameWas !== null) {
      relatch(renderer, frameWas);
      entryGlowInView(false);
      if (light) light.intensity = lightWas;
      portalLights.forEach((l, i) => (l.intensity = kept.lights[i] ?? l.intensity));
    }
    drawing = false;
    target.scissorTest = false;
    if (slab) slab.visible = slabShown;
    scene.matrixWorldAutoUpdate = sceneAuto;
    scene.background = background;
    renderer.setRenderTarget(before);
    renderer.setMRT(beforeMRT as never);
    renderer.autoClear = autoClear;
  }
}

// ---- The scene's part: in the cistern, with its door loop --------------------------------------------------------------
// fx.tsx's copy shafts, by level, shown with their copy.
export const copyShafts: { k: number; mesh: THREE.Object3D; shift: { value: THREE.Vector3 } }[] = [];
// fx.tsx's dust (Motes), which hangs in a 9 m lattice round the eye, fixed in the world: `anchor` moves the lattice with
// each crossing (by the jump), so the dust round you is the same dust the frame after; `ahead` is the copy beyond the top
// door's offset (and minus it the one behind the entry), so dust there is lit by the copy's own beams; `on` 0 with no
// copies (the room's own dust exactly as before).
export const copyMotes = { anchor: uniform(new THREE.Vector3()), ahead: uniform(new THREE.Vector3()), on: uniform(0) };
const lastEye = new THREE.Vector3();
let eyeKnown = false;

export function DoorCopies() {
  const { tier } = useQuality();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useEffect(() => {
    scenePassHook.after = drawCopies as never;
    return () => {
      if (scenePassHook.after === (drawCopies as never)) scenePassHook.after = null;
      live = false;
      undoSplit();
      // (the doorways' planes are the level's: another level, or this one edited, finds its own when it is built again)
      planes.length = 0;
      eyeKnown = false;
      for (const s of copyShafts) s.mesh.visible = false;
    };
  }, []);
  // (After the portals, 0.9, and the slab put back for the eye, 0.95; before the frame is drawn, 1.)
  useFrame(() => {
    const group = ENTRY_DOOR.mesh?.parent;
    // (the planes once the pair is in its doorways: placed with the level, after the room is built)
    const top = portals[DOOR_PAIR[0]];
    const placed = !!top?.seamless && isOpen(top) && isOpen(portals[DOOR_PAIR[1]]);
    if (group && placed && planes.length === 0) {
      setDoor(doors.exit, 0);
      setDoor(doors.entry, 1);
      for (const d of [doors.exit, doors.entry]) planes.push({ p: d.centre.clone(), n: d.inward.clone().negate() });
    }
    if (group && planes.length) splitOutside(group);
    live = !!group && hooked && planCopies(camera, tier);
    hooked = false;
    hideOutside(live && DOOR_COPIES.on);
    // the dust: carried with the eye through a crossing (the eye moved by the pair's offset in one frame)
    camera.getWorldPosition(v.eye);
    const on = live && DOOR_COPIES.on;
    copyMotes.on.value = on ? 1 : 0;
    if (on) {
      copyMotes.ahead.value.setFromMatrixPosition(space[1]);
      if (eyeKnown) {
        const moved = v.a.copy(v.eye).sub(lastEye);
        const ahead = copyMotes.ahead.value;
        if (moved.distanceTo(ahead) < 0.5) copyMotes.anchor.value.add(ahead);
        else if (v.b.copy(moved).add(ahead).length() < 0.5) copyMotes.anchor.value.sub(ahead);
      }
    }
    lastEye.copy(v.eye);
    eyeKnown = true;
    for (const s of copyShafts) {
      s.mesh.visible = live && plan.levels.some((l) => l.k === s.k);
      if (!s.mesh.visible) continue;
      s.shift.value.setFromMatrixPosition(space[s.k]);
      s.mesh.position.copy(s.shift.value);
      s.mesh.updateMatrixWorld();
    }
  }, 0.97);
  // (Out of sight only for the frame itself: the views through the portals you place, drawn before it, 0.9, see the
  // stair and the daylight beyond the doorway as they always did. After the frame, 1.)
  useFrame(() => hideOutside(false), 2);
  return null;
}
