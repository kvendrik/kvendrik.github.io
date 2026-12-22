// The studio's blockout tools as plain operations on a level (LEVELS.md "Blockout tools"): draw a room (floor, walls and
// roof from the style's kit pieces), push or pull a face (a drawn room's wall takes its room with it), cut a doorway in a
// wall, duplicate ×N, mirror, align, distribute, and drop a prop or a lamp onto what is under it. Axis-aligned boxes
// only. No store, no React, no renderer: the page edits through store.edit() with these, and test/studio.ts runs them.
import * as THREE from "three/webgpu";
import { boxesOf, isBox, type BoxPiece, type LevelFile, type Piece, type V3 } from "../ours/level";
import { isKit, KITS, moveKit, type KitPiece } from "../ours/kits";
import { LEVEL_SPECIALS } from "../29-portal/world";
import { movePieceFrom, nextKitId } from "./kitOps";

const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
type Door = { pos: V3; normal: V3; width: number; height: number };

// What each style builds a room from: its wall's thickness and kit, its floor and roof slabs, a room's height and a
// doorway's size when not said.
export const STYLE_KIT: Record<string, { wall: number; floor: number; roof: number; height: number; door: { width: number; height: number }; wallKind: "wall"; floorKind: "floor"; roofKind: "wall" }> = {
  cistern: { wall: 0.6, floor: 0.6, roof: 0.6, height: 5, door: { width: 2.6, height: 3.6 }, wallKind: "wall", floorKind: "floor", roofKind: "wall" }
};
const kitOf = (style?: string) => STYLE_KIT[style ?? "cistern"] ?? STYLE_KIT.cistern;

// ---- ids
export function nextGroup(l: LevelFile, base = "room") {
  const used = new Set(l.pieces.map((p) => p.group));
  const ids = new Set(l.pieces.map((p) => p.id));
  let n = 1;
  while (used.has(`${base}-${n}`) || ids.has(`${base}-${n}-floor`)) n++;
  return `${base}-${n}`;
}
function freeId(l: LevelFile, want: string, taken = new Set<string>()) {
  const ids = new Set([...l.pieces.map((p) => p.id), ...taken]);
  if (!ids.has(want)) return want;
  let n = 2;
  while (ids.has(`${want}-${n}`)) n++;
  return `${want}-${n}`;
}
function nextBoxIds(l: LevelFile, n: number) {
  let k = 0;
  for (const p of l.pieces) {
    const m = /^box-(\d+)$/.exec(p.id);
    if (m) k = Math.max(k, +m[1]);
  }
  return Array.from({ length: n }, (_, i) => `box-${k + i + 1}`);
}

// ---- a room: its pieces (the floor, a wall a side, a doorway cut where it says, the roof with its holes)
export type Rect = { x0: number; z0: number; x1: number; z1: number };
export type RoomOpts = { y: number; height?: number; style?: string; holes?: string[]; doors?: Partial<Record<"n" | "s" | "e" | "w", Door>>; floor?: boolean; roof?: boolean };
export function roomPieces(g: string, r: Rect, o: RoomOpts): Piece[] {
  const K = kitOf(o.style);
  const T = K.wall;
  const y = o.y;
  const h = o.height ?? K.height;
  const [x0, x1] = [Math.min(r.x0, r.x1), Math.max(r.x0, r.x1)];
  const [z0, z1] = [Math.min(r.z0, r.z1), Math.max(r.z0, r.z1)];
  const out: Piece[] = [];
  if (o.floor !== false) out.push({ id: `${g}-floor`, group: g, kit: "box", kind: K.floorKind, min: [r6(x0 - T), r6(y - K.floor), r6(z0 - T)], max: [r6(x1 + T), y, r6(z1 + T)] });
  // a wall from a to b along `axis` (0: x, 2: z), between c0 and c1 across it, cut round a doorway
  const wall = (id: string, axis: 0 | 2, a: number, b: number, c0: number, c1: number, door?: Door) => {
    const box = (pid: string, lo: number, hi: number, ylo: number, yhi: number): Piece => {
      const min: V3 = axis === 0 ? [r6(lo), r6(ylo), r6(c0)] : [r6(c0), r6(ylo), r6(lo)];
      const max: V3 = axis === 0 ? [r6(hi), r6(yhi), r6(c1)] : [r6(c1), r6(yhi), r6(hi)];
      const p: KitPiece = { id: pid, group: g, kit: "wall", kind: K.wallKind, min, max, params: { band: 0 } };
      if (ylo === y) p.floorAt = y;
      return p as Piece;
    };
    if (!door) return void out.push(box(id, a, b, y, y + h));
    const c = door.pos[axis];
    const [d0, d1] = [c - door.width / 2, c + door.width / 2];
    if (d0 > a + 0.05) out.push(box(`${id}-a`, a, d0, y, y + h));
    if (d1 < b - 0.05) out.push(box(`${id}-b`, d1, b, y, y + h));
    if (door.height < h - 0.05) out.push(box(`${id}-over`, d0, d1, y + door.height, y + h));
  };
  wall(`${g}-wall-n`, 0, x0 - T, x1 + T, z0 - T, z0, o.doors?.n);
  wall(`${g}-wall-s`, 0, x0 - T, x1 + T, z1, z1 + T, o.doors?.s);
  wall(`${g}-wall-w`, 2, z0, z1, x0 - T, x0, o.doors?.w);
  wall(`${g}-wall-e`, 2, z0, z1, x1, x1 + T, o.doors?.e);
  if (o.roof !== false) out.push({ id: `${g}-roof`, group: g, kit: "slab", kind: K.roofKind, min: [r6(x0 - T), r6(y + h), r6(z0 - T)], max: [r6(x1 + T), r6(y + h + K.roof), r6(z1 + T)], params: { holes: o.holes ?? [] } } as Piece);
  return out;
}

// The top of what stands at (x, z) under `below` (the floor a new room or prop goes on), or null.
export function topAt(l: LevelFile, x: number, z: number, below = Infinity): number | null {
  let y: number | null = null;
  for (const b of boxesOf(l, LEVEL_SPECIALS).boxes) {
    if (b.kind === "hidden" || x <= b.min.x || x >= b.max.x || z <= b.min.z || z >= b.max.z) continue;
    if (b.max.y <= below + 1e-6 && (y === null || b.max.y > y)) y = b.max.y;
  }
  return y;
}
// The room's inside grown to hold [min, max] (a portal stays within it).
export function growInside(l: LevelFile, min: V3, max: V3) {
  const ins = l.room.inside;
  for (let i = 0; i < 3; i++) {
    ins.min[i] = r6(Math.min(ins.min[i], min[i]));
    ins.max[i] = r6(Math.max(ins.max[i], max[i]));
  }
}
// Draw a room: the rectangle is its floor inside the walls (snapped by the caller). Its floor is left out where a floor
// already lies there at that height (a room drawn on Blank's floor stands on it). Returns its group.
export function drawRoom(l: LevelFile, r: Rect, o: { y?: number; height?: number } = {}): string {
  const style = l.style ?? l.room.name;
  const K = kitOf(style);
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  const y = o.y ?? topAt(l, cx, cz) ?? l.room.start.feet[1];
  const g = nextGroup(l);
  const under = boxesOf(l, LEVEL_SPECIALS).boxes.some((b) => b.kind !== "hidden" && Math.abs(b.max.y - y) < 1e-6 && b.min.x <= Math.min(r.x0, r.x1) - K.wall && b.max.x >= Math.max(r.x0, r.x1) + K.wall && b.min.z <= Math.min(r.z0, r.z1) - K.wall && b.max.z >= Math.max(r.z0, r.z1) + K.wall);
  const h = o.height ?? K.height;
  l.pieces.push(...roomPieces(g, r, { y, height: h, style, floor: !under }));
  growInside(l, [Math.min(r.x0, r.x1), y - 0.5, Math.min(r.z0, r.z1)], [Math.max(r.x0, r.x1), y + h, Math.max(r.z0, r.z1)]);
  return g;
}

// ---- push or pull a face: `face` by its outward normal, `d` metres out (negative: in)
export type FaceName = "+x" | "-x" | "+y" | "-y" | "+z" | "-z";
const axisOf = (f: FaceName) => ({ x: 0, y: 1, z: 2 })[f[1] as "x" | "y" | "z"] as 0 | 1 | 2;
export const faceFromNormal = (n: { x: number; y: number; z: number }): FaceName => {
  const a = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
  const k = a.indexOf(Math.max(...a));
  const s = [n.x, n.y, n.z][k] >= 0 ? "+" : "-";
  return (s + "xyz"[k]) as FaceName;
};
const hasBox = (p: Piece): p is BoxPiece | (KitPiece & { min: V3; max: V3 }) => isBox(p) || (isKit(p) && !!(p as KitPiece).min && !!(p as KitPiece).max && ["wall", "slab", "cornice"].includes(p.kit));
// Whether a piece is a drawn room's wall (Draw room's ids: <group>-wall-n…).
const roomWall = (p: Piece) => !!p.group && /^room-\d+$/.test(p.group) && p.id.startsWith(`${p.group}-wall-`);
export function pushFace(l: LevelFile, id: string, face: FaceName, d: number): string | null {
  const p = l.pieces.find((x) => x.id === id);
  if (!p) return "No such piece";
  if (!hasBox(p)) return `A ${isKit(p) ? KITS[p.kit].label.toLowerCase() : "special piece"} is sized by its own numbers (the inspector), not by its faces`;
  const a = axisOf(face);
  const plus = face[0] === "+";
  // a drawn room's wall pushed across its thickness: the room goes with it (everything of its group, and the doorways
  // in that wall, lying within the wall's thickness moves; what reaches into it from inside stretches)
  if (roomWall(p) && a !== 1 && p.max[a] - p.min[a] < Math.max(p.max[a === 0 ? 2 : 0] - p.min[a === 0 ? 2 : 0], 1e-3)) {
    const lo = p.min[a] - 1e-6, hi = p.max[a] + 1e-6;
    const s = plus ? d : -d; // (d is along the face's outward normal)
    const inSpan = (v: number) => v >= lo && v <= hi;
    for (const q of l.pieces) {
      if (q.group !== p.group || !hasBox(q)) continue;
      for (const k of ["min", "max"] as const) if (inSpan(q[k][a])) q[k][a] = r6(q[k][a] + s);
    }
    // doorways on that wall: the spot, its stair, the opening in it
    const spots = (l.spots ?? {}) as Record<string, { pos?: V3 }>;
    for (const k of ["entry", "exit"]) if (spots[k]?.pos && inSpan(spots[k].pos![a])) spots[k].pos![a] = r6(spots[k].pos![a] + s);
    for (const q of l.pieces) {
      const pos = (q as KitPiece).params?.pos as V3 | undefined;
      if (q.kit === "stair" && pos && inSpan(pos[a])) pos[a] = r6(pos[a] + s);
    }
    for (const o of l.room.openings) if (o.axis === a && inSpan(o.at)) o.at = r6(o.at + s);
    const g = l.pieces.filter((q) => q.group === p.group && hasBox(q)) as { min: V3; max: V3 }[];
    growInside(l, g.reduce((m, q) => m.map((v, i) => Math.min(v, q.min[i])) as V3, [Infinity, Infinity, Infinity] as V3), g.reduce((m, q) => m.map((v, i) => Math.max(v, q.max[i])) as V3, [-Infinity, -Infinity, -Infinity] as V3));
    return null;
  }
  // any other box: that face moves, never past the other (5 cm at least)
  if (plus) p.max[a] = r6(Math.max(p.max[a] + d, p.min[a] + 0.05));
  else p.min[a] = r6(Math.min(p.min[a] - d, p.max[a] - 0.05));
  return null;
}

// ---- cut a doorway (or a window: `sill` over the wall's foot) in a wall at `at`: the wall becomes the part either
// side and the part over it (the first keeps the wall's id, so a change list says what moved)
export function cutDoorway(l: LevelFile, id: string, at: V3, o: { width?: number; height?: number; sill?: number } = {}): string | null {
  const p = l.pieces.find((x) => x.id === id);
  if (!p || !hasBox(p)) return "Cut a doorway in a wall: a box or a wall piece";
  const K = kitOf(l.style ?? l.room.name);
  const w = o.width ?? K.door.width, h = o.height ?? K.door.height, sill = o.sill ?? 0;
  const a = p.max[0] - p.min[0] >= p.max[2] - p.min[2] ? 0 : 2;
  const len = p.max[a] - p.min[a];
  if (len < w + 0.1) return `The wall is ${len.toFixed(2)} m long: too short for a ${w} m doorway`;
  const c = Math.min(Math.max(at[a], p.min[a] + w / 2), p.max[a] - w / 2);
  const [d0, d1] = [r6(c - w / 2), r6(c + w / 2)];
  const y0 = r6(p.min[1] + sill), y1 = r6(p.min[1] + sill + h);
  if (y0 >= p.max[1] - 0.05) return "The opening would start over the wall's top";
  const parts: Piece[] = [];
  const make = (pid: string, lo: number, hi: number, ylo: number, yhi: number) => {
    const q = clone(p) as BoxPiece;
    q.id = pid;
    q.min[a] = lo;
    q.max[a] = hi;
    q.min[1] = ylo;
    q.max[1] = yhi;
    if (pid !== p.id) delete q.note, delete q.tag;
    if (ylo !== p.min[1]) delete q.floorAt;
    parts.push(q as Piece);
  };
  const taken = new Set<string>();
  const next = (s: string) => {
    const n = freeId(l, `${p.id}-${s}`, taken);
    taken.add(n);
    return n;
  };
  let first = true;
  const idFor = (s: string) => (first ? ((first = false), p.id) : next(s));
  if (d0 > p.min[a] + 0.01) make(idFor("a"), p.min[a], d0, p.min[1], p.max[1]);
  if (d1 < p.max[a] - 0.01) make(idFor("b"), d1, p.max[a], p.min[1], p.max[1]);
  if (y1 < p.max[1] - 0.05) make(idFor("over"), d0, d1, y1, p.max[1]);
  if (sill > 0.05) make(idFor("under"), d0, d1, p.min[1], y0);
  const i = l.pieces.indexOf(p);
  l.pieces.splice(i, 1, ...parts);
  return null;
}

// ---- duplicate ×N, `step` apart (each copy the next box-N or <kit>-N, added at the end)
export function duplicateN(l: LevelFile, ids: string[], n: number, step: V3): string[] {
  const src = ids.map((id) => l.pieces.find((p) => p.id === id)).filter((p): p is Piece => !!p && (isBox(p) || isKit(p)));
  const made: string[] = [];
  for (let k = 1; k <= n; k++) {
    for (const p of src) {
      const d: V3 = [step[0] * k, step[1] * k, step[2] * k];
      if (isBox(p)) {
        const c: BoxPiece = { ...clone(p), id: nextBoxIds(l, 1)[0], tag: undefined, note: undefined };
        c.min = p.min.map((v, i) => r6(v + d[i])) as V3;
        c.max = p.max.map((v, i) => r6(v + d[i])) as V3;
        l.pieces.push(c);
        made.push(c.id);
      } else {
        const c = { ...clone(p), id: nextKitId(l, p.kit), group: p.group === "props" ? "props" : "added", note: undefined } as KitPiece;
        moveKit(c, d);
        l.pieces.push(c as Piece);
        made.push(c.id);
      }
    }
  }
  return made;
}

// ---- a piece's bounds (from its boxes; a prop: its spot)
export function boundsIn(l: LevelFile): Map<string, { min: V3; max: V3 }> {
  const { boxes, owner } = boxesOf(l, LEVEL_SPECIALS);
  const m = new Map<string, { min: V3; max: V3 }>();
  boxes.forEach((b, i) => {
    const o = m.get(owner[i]);
    const min: V3 = [b.min.x, b.min.y, b.min.z], max: V3 = [b.max.x, b.max.y, b.max.z];
    m.set(owner[i], o ? { min: o.min.map((v, k) => Math.min(v, min[k])) as V3, max: o.max.map((v, k) => Math.max(v, max[k])) as V3 } : { min, max });
  });
  for (const p of l.pieces) {
    const at = (p as KitPiece).params?.at as V3 | undefined;
    if (p.kit === "prop" && at) m.set(p.id, { min: [...at] as V3, max: [...at] as V3 });
  }
  return m;
}
function shift(l: LevelFile, p: Piece, d: V3) {
  if (isBox(p)) {
    p.min = p.min.map((v, i) => r6(v + d[i])) as V3;
    p.max = p.max.map((v, i) => r6(v + d[i])) as V3;
  } else movePieceFrom(l, p, clone(p), d);
}

// ---- mirror: a copy of each piece mirrored across x = c (axis 0) or z = c (axis 2)
export function mirrorCopy(l: LevelFile, ids: string[], axis: 0 | 2, c: number): { made: string[]; skipped: string[] } {
  const made: string[] = [], skipped: string[] = [];
  const m = (v: number) => r6(2 * c - v);
  for (const id of ids) {
    const p = l.pieces.find((x) => x.id === id);
    if (!p) continue;
    if (hasBox(p) && (isBox(p) || ["wall", "slab", "cornice"].includes(p.kit))) {
      const q = clone(p) as BoxPiece;
      q.id = isBox(p) ? nextBoxIds(l, 1)[0] : nextKitId(l, p.kit);
      if (!isBox(p)) q.group = p.group;
      delete q.tag, delete q.note;
      [q.min[axis], q.max[axis]] = [m(p.max[axis]), m(p.min[axis])];
      if ((q as Piece).kit === "wall" && typeof (q as unknown as KitPiece).params?.bays === "string") delete (q as unknown as KitPiece).params!.bays;
      l.pieces.push(q as Piece);
      made.push(q.id);
    } else if (p.kit === "pier" || p.kit === "prop") {
      const q = clone(p) as KitPiece;
      q.id = nextKitId(l, p.kit);
      delete q.note;
      const P = q.params!;
      if (p.kit === "pier") (P.at as number[])[axis === 0 ? 0 : 1] = m((P.at as number[])[axis === 0 ? 0 : 1]);
      else {
        (P.at as number[])[axis] = m((P.at as number[])[axis]);
        if (typeof P.yaw === "number") P.yaw = r6(axis === 0 ? -P.yaw : Math.PI - P.yaw);
        delete P.on;
      }
      l.pieces.push(q as Piece);
      made.push(q.id);
    } else skipped.push(p.id);
  }
  return { made, skipped };
}

// ---- align: each piece's lowest side, middle or highest side to the picked ones' (`to`), on one axis
export function align(l: LevelFile, ids: string[], axis: 0 | 1 | 2, to: "min" | "mid" | "max") {
  const b = boundsIn(l);
  const list = ids.map((id) => ({ p: l.pieces.find((x) => x.id === id), b: b.get(id) })).filter((x): x is { p: Piece; b: { min: V3; max: V3 } } => !!x.p && !!x.b);
  if (list.length < 2) return;
  const of = (x: { min: V3; max: V3 }) => (to === "min" ? x.min[axis] : to === "max" ? x.max[axis] : (x.min[axis] + x.max[axis]) / 2);
  const target = to === "min" ? Math.min(...list.map((x) => of(x.b))) : to === "max" ? Math.max(...list.map((x) => of(x.b))) : list.reduce((s, x) => s + of(x.b), 0) / list.length;
  for (const { p, b: bb } of list) {
    const d: V3 = [0, 0, 0];
    d[axis] = r6(target - of(bb));
    if (d[axis]) shift(l, p, d);
  }
}
// ---- distribute: the picked pieces' middles evenly spaced on one axis, the first and last where they are
export function distribute(l: LevelFile, ids: string[], axis: 0 | 1 | 2) {
  const b = boundsIn(l);
  const list = ids
    .map((id) => ({ p: l.pieces.find((x) => x.id === id), b: b.get(id) }))
    .filter((x): x is { p: Piece; b: { min: V3; max: V3 } } => !!x.p && !!x.b)
    .map((x) => ({ ...x, mid: (x.b.min[axis] + x.b.max[axis]) / 2 }))
    .sort((a, c) => a.mid - c.mid);
  if (list.length < 3) return;
  const [lo, hi] = [list[0].mid, list[list.length - 1].mid];
  list.forEach((x, i) => {
    const d: V3 = [0, 0, 0];
    d[axis] = r6(lo + ((hi - lo) * i) / (list.length - 1) - x.mid);
    if (d[axis]) shift(l, x.p, d);
  });
}

// ---- snap to surfaces: a prop down onto what is under it; a lamp a little off the nearest face (or 0.4 m over the
// floor under it); a puddle needs none (it lies on the floor)
export function snapProp(l: LevelFile, id: string): string | null {
  const p = l.pieces.find((x) => x.id === id) as KitPiece | undefined;
  const at = p?.params?.at as V3 | undefined;
  if (!p || p.kit !== "prop" || !at) return "Snap: pick a prop";
  const y = topAt(l, at[0], at[2], at[1] + 0.3);
  if (y === null) return "Nothing under it";
  at[1] = r6(y);
  return null;
}
export function snapLamp(l: LevelFile, id: string): string | null {
  const lamp = l.room.lamps.find((x) => x.id === id);
  if (!lamp) return "Snap: pick a lamp";
  const { boxes } = boxesOf(l, LEVEL_SPECIALS);
  const p = new THREE.Vector3(...lamp.pos);
  let best: { d: number; at: THREE.Vector3 } | null = null;
  for (const b of boxes) {
    if (b.kind === "hidden") continue;
    const q = p.clone().clamp(b.min, b.max);
    const d = q.distanceTo(p);
    if (d < 1e-9) continue; // (inside a box: left alone)
    if (!best || d < best.d) best = { d, at: q };
  }
  if (!best) return "No surface near it";
  const out = p.clone().sub(best.at).normalize();
  const to = best.at.clone().addScaledVector(out, 0.4);
  lamp.pos = [r6(to.x), r6(to.y), r6(to.z)];
  return null;
}
