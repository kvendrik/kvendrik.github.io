// The Levels page's operations on kit pieces, the side chamber, lamps and props (M4, M7, M8), as plain functions over a
// level (no store, no React): moving a piece by its parameters, moving what is attached to it with it, the next free id.
// store.ts's moveBy and duplicate call these; kitsUi.tsx's actions edit through store.edit().
import { isBox, type LevelFile, type Piece, type SpecialPiece, type V3 } from "../ours/level";
import { isKit, moveKit, type KitName, type KitPiece } from "../ours/kits";
import { sideLayout, sideParams, sunSlope, type SideParams } from "../ours/sideChamberKit";

const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

// The next free "<kit>-N" (a new wall is "wall-1", then "wall-2"…, never one already used).
export function nextKitId(l: LevelFile, kit: string) {
  const ids = new Set(l.pieces.map((p) => p.id));
  let n = 1;
  while (ids.has(`${kit}-${n}`)) n++;
  return `${kit}-${n}`;
}

// The side chamber's file copy of its layout (spots.side, spots.pool), kept in step when it moves: nothing reads them at
// run time (the game reads CISTERN, made from the piece), but a level sent on says where its chamber is.
export function refreshSideSpots(l: LevelFile) {
  const side = l.pieces.find((p) => p.kit === "special:side-chamber") as SpecialPiece | undefined;
  if (!side || !l.spots) return;
  const s = sideLayout(sideParams(side), sunSlope(l));
  l.spots.side = clone(s);
  l.spots.pool = clone(s.pool);
}

// `p` (in l) set to `o` (as it was when the drag began) moved by d.
export function movePieceFrom(l: LevelFile, p: Piece, o: Piece, d: V3) {
  if (isKit(p) && isKit(o)) {
    const c = clone(o);
    moveKit(c, d);
    if (c.min) p.min = c.min;
    if (c.max) p.max = c.max;
    if (c.floorAt !== undefined) p.floorAt = c.floorAt;
    p.params = c.params;
    return;
  }
  if (p.kit === "special:side-chamber") {
    // along the floor only: its arch stays in the hall's wall, its passage longer or shorter
    const q = sideParams(o as SpecialPiece) as SideParams;
    const next: SideParams = { ...q, centre: [r6(q.centre[0] + d[0]), r6(q.centre[1] + d[2])] };
    (p as SpecialPiece).params = clone(next) as unknown as Record<string, unknown>;
    refreshSideSpots(l);
  }
}

// What is attached to the moved pieces (`on`: a lamp, a prop) moved by d from where it was in `start`; and the room's
// inside out to the side chamber's far wall.
export function moveAttached(l: LevelFile, start: LevelFile, ids: Set<string>, d: V3) {
  const was = new Map(start.room.lamps.map((x) => [x.id, x]));
  for (const lamp of l.room.lamps) {
    const on = (lamp as { on?: string }).on;
    const o = was.get(lamp.id);
    if (!on || !ids.has(on) || !o) continue;
    const dy = on === "side-chamber" ? 0 : d[1];
    lamp.pos = [r6(o.pos[0] + d[0]), r6(o.pos[1] + dy), r6(o.pos[2] + d[2])];
  }
  const wasO = new Map(start.room.openings.map((x) => [x.id, x]));
  for (const op of l.room.openings) {
    const on = (op as { on?: string }).on;
    const o = wasO.get(op.id);
    if (!on || !ids.has(on) || !o) continue;
    moveOpening(op, o, d);
  }
  const wasP = new Map(start.pieces.map((x) => [x.id, x]));
  for (const p of l.pieces) {
    const on = (p as KitPiece).params?.on as string | undefined;
    if (!on || !ids.has(on) || ids.has(p.id) || !isKit(p)) continue;
    const o = wasP.get(p.id);
    if (o && isKit(o)) movePieceFrom(l, p, o, on === "side-chamber" ? [d[0], 0, d[2]] : d);
  }
  if (ids.has("side-chamber")) {
    const side = l.pieces.find((p) => p.kit === "special:side-chamber") as SpecialPiece;
    const s = sideParams(side);
    l.room.inside.max[0] = Math.max(11, r6(s.centre[0] + s.inradius));
  }
}

// An opening moved: a hole in the roof (axis 1) along x and z, a doorway (axis 2) along x and y.
export function moveOpening(op: LevelFile["room"]["openings"][number], o: LevelFile["room"]["openings"][number], d: V3) {
  const ax = [0, 1, 2].filter((a) => a !== op.axis);
  const du = d[ax[0]], dv = d[ax[1]];
  op.u = [r6(o.u[0] + du), r6(o.u[1] + du)];
  op.v = [r6(o.v[0] + dv), r6(o.v[1] + dv)];
}

// A piece's place, to show and to start a drag from: a box's or kit's min corner, or the side chamber's middle.
export const isMovable = (p: Piece) => isBox(p) || isKit(p) || p.kit === "special:side-chamber";
export const kitOf = (p: Piece): KitName | null => (isKit(p) ? p.kit : null);
