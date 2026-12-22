// The level as the game reads it while it is being edited (levels M4, M7, M8): the Levels page changes the working copy
// of the level, and this puts it into the game's own objects in place, so the room the page draws again (and the game's
// dressing code, which reads them when the room is built) follows: the side chamber's layout (CISTERN.side), the holes
// to the sky (the room's openings and CISTERN's oculus, collapse…), the lamps and the bounce, and the named spots the
// pieces now say (the gallery's piers and front, the arcades' piers, the block, the shrine, the ledge, the exit's
// doorway). The game itself builds from the shipped file, whose numbers are the code's (test/level.ts), so for it this
// changes nothing; `LIVE.level` is the level the props and dressing read (the shipped file, or the page's copy).
import cisternLevel from "../../levels/cistern.level.json";
import { CISTERN, CISTERN_ROOM, LEVEL_SPECIALS } from "../29-portal/world";
import { boxesOf, lookOwn, roomFromLevel, type LevelFile, type SpecialPiece } from "./level";
import { setRoomLook } from "./styles.data";
import type { KitPiece } from "./kits";
import { sideLayout, sideParams, sunSlope } from "./sideChamberKit";

export const LIVE = { level: cisternLevel as unknown as LevelFile, n: 0 };

// The holes in CISTERN by the openings' ids.
export const HOLE_SPOTS: Record<string, "oculus" | "collapse" | "lightHole" | "galleryHole" | "shrineHole"> = {
  oculus: "oculus",
  collapse: "collapse",
  "light-hole": "lightHole",
  "gallery-hole": "galleryHole",
  "shrine-hole": "shrineHole"
};
const setArr = (to: number[], from: readonly number[]) => from.forEach((v, i) => (to[i] = v));
const kp = (l: LevelFile, id: string) => l.pieces.find((p) => p.id === id) as KitPiece | undefined;

// ---- the studio: any level in the game's one level slot (CISTERN_ROOM and CISTERN are the level being played or
// edited, whichever it is). CISTERN's spots as the code made them, to start each level from; a level that doesn't say a
// spot (a new one has only its start, entry, exit and walk) gets one made from its room (spotsFor), so the cistern's
// style, which reads them (its floor's sunlit patches under the holes, the moulded course, the drips), draws it right.
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const CODE = clone(CISTERN) as unknown as Record<string, unknown>;
// Far away and empty: a hole, a pool, a ledge the level doesn't have (nothing reads as near it).
const FAR = 1e4;
// Deep assign `from` into `to`, keeping every object and list `to` holds (others hold them: sideChamber.ts, the pool).
function into(to: Record<string, unknown>, from: Record<string, unknown>) {
  for (const [k, v] of Object.entries(from)) {
    const t = to[k];
    if (Array.isArray(v) && Array.isArray(t)) t.splice(0, t.length, ...clone(v));
    else if (v && typeof v === "object" && t && typeof t === "object" && !Array.isArray(v)) into(t as Record<string, unknown>, v as Record<string, unknown>);
    else to[k] = clone(v);
  }
}
// The spots a level that is not the cistern's hall gets for what it doesn't say: from its room (the floor you start
// on, the inside's size and roof, its holes to the sky in order), the rest far away.
export function spotsFor(level: LevelFile): Record<string, unknown> {
  const r = level.room;
  const walk = r.start.feet[1];
  const hole = (o?: { u: number[]; v: number[] }) => (o ? [o.u[0], o.u[1], o.v[0], o.v[1]] : [FAR, FAR, FAR, FAR]);
  const named = new Set(Object.keys(HOLE_SPOTS));
  const holes = r.openings.filter((o) => o.axis === 1 && !named.has(o.id));
  const far2 = [FAR, FAR];
  return {
    walk,
    water: walk - 0.25,
    pool: { x: far2, z: far2 },
    side: { pool: { x: far2, z: far2 }, oculus: [FAR, FAR, FAR, FAR], oculusCentre: far2, centre: far2, altar: [FAR, walk, FAR], island: [FAR, FAR, FAR, FAR] },
    hall: { x: Math.max(Math.abs(r.inside.min[0]), Math.abs(r.inside.max[0])), z: Math.max(Math.abs(r.inside.min[2]), Math.abs(r.inside.max[2])) },
    roof: r.inside.max[1],
    // (the first three holes to the sky the level names freely stand for the cistern's three: sun on the floor under
    // each, drips through them)
    oculus: hole(holes[0]),
    collapse: hole(holes[1]),
    lightHole: hole(holes[2]),
    galleryHole: hole(),
    shrineHole: hole(),
    block: { x: far2, z: far2, top: walk },
    lure: [FAR, walk, FAR],
    altar: [FAR, walk, FAR],
    gallery: { top: walk + 3.7, front: -FAR, deck: walk + 3.2, piers: [] },
    door: { x: far2, y: [walk, walk] },
    entrySkirt: 0,
    ledge: walk,
    ledgeFrom: FAR,
    shrine: { top: walk, x: far2, z: far2 },
    piers: [],
    parapet: walk + 4.8
  };
}
// What the level holds that the game's cistern code acts on (not its look: world.ts styleOf). The shipped cistern holds
// all of it, so the game plays as it did; a new level only what it has.
export function levelHas(l: LevelFile = LIVE.level) {
  const spots = (l.spots ?? {}) as Record<string, unknown>;
  const loop = (l.links ?? []).find((k) => k.kind === "seamless-pair") as { slab?: string } | undefined;
  return {
    // the side chamber (its own look, pool, lamps, the shadow's stone round it)
    side: l.pieces.some((p) => p.kit === "special:side-chamber"),
    // the door loop (its doorways' portals, the slab, the door copies)
    loop: !!loop,
    slab: !!loop?.slab && l.pieces.some((p) => p.id === loop.slab),
    // the lure (the power to find): without one the power is yours from the start
    lure: Array.isArray(spots.lure)
  };
}
// The level in the game's one slot, whichever it is: its room into CISTERN_ROOM (in place: the page's view, raycasts and
// the game hold it) and its spots into CISTERN. (The game's default, the shipped cistern, is already there.)
export function fillRoom(level: LevelFile) {
  const r = roomFromLevel(level, LEVEL_SPECIALS);
  const to = CISTERN_ROOM;
  to.name = r.name;
  to.label = r.label;
  to.style = r.style;
  setRoomLook(to, level.style, lookOwn(level)); // Studio M5: its style's look, with its own over it (styles.data.ts)
  to.boxes.splice(0, to.boxes.length, ...r.boxes);
  to.sun.dir.copy(r.sun.dir);
  Object.assign(to.sun, { colour: r.sun.colour, intensity: r.sun.intensity, soft: r.sun.soft });
  Object.assign(to.fill, r.fill);
  to.sconces.splice(0, to.sconces.length, ...r.sconces);
  Object.assign(to.sky, r.sky);
  Object.assign(to.shafts, r.shafts);
  Object.assign(to.air, r.air);
  to.wind = r.wind;
  to.beds.splice(0, to.beds.length, ...r.beds);
  to.trees.splice(0, to.trees.length, ...r.trees);
  to.exposure = r.exposure;
  setArr(to.start.feet, r.start.feet);
  to.start.yaw = r.start.yaw;
  if (r.shadowReach !== undefined) to.shadowReach = r.shadowReach;
  else delete to.shadowReach;
  applyLevelLive(level);
}

export function applyLevelLive(level: LevelFile) {
  LIVE.level = level;
  LIVE.n++;
  const C = CISTERN as unknown as Record<string, unknown> & typeof CISTERN;
  // (the studio) the spots: the code's, then what the level doesn't say made from its room, then what it says
  const own = (level.spots ?? {}) as Record<string, unknown>;
  into(C, CODE);
  if (!level.pieces.some((p) => p.kit === "special:side-chamber") || !own.side) {
    const made = spotsFor(level);
    for (const k of Object.keys(made)) if (!(k in own)) into(C, { [k]: made[k] });
  }
  into(C, own);
  // the side chamber, its object kept (sideChamber.ts and others hold it), its pool the same object as CISTERN.pool
  const side = level.pieces.find((p) => p.kit === "special:side-chamber") as SpecialPiece | undefined;
  if (side) {
    const s = sideLayout(sideParams(side), sunSlope(level));
    const into = C.side as unknown as Record<string, unknown>;
    for (const [k, v] of Object.entries(s)) {
      if (k === "pool") {
        setArr(C.side.pool.x, s.pool.x);
        setArr(C.side.pool.z, s.pool.z);
      } else into[k] = v;
    }
  }
  // the room's light and openings (the lamps are set on the scene's lights every frame from these)
  const r = roomFromLevel(level, LEVEL_SPECIALS);
  CISTERN_ROOM.openings.splice(0, CISTERN_ROOM.openings.length, ...r.openings);
  CISTERN_ROOM.lamps.splice(0, CISTERN_ROOM.lamps.length, ...r.lamps);
  Object.assign(CISTERN_ROOM.bounce, r.bounce);
  CISTERN_ROOM.inside.min.copy(r.inside.min);
  CISTERN_ROOM.inside.max.copy(r.inside.max);
  // the holes to the sky
  for (const o of level.room.openings) {
    const spot = HOLE_SPOTS[o.id];
    if (spot && o.axis === 1) setArr(C[spot] as number[], [o.u[0], o.u[1], o.v[0], o.v[1]]);
    if (o.id === "exit" && o.axis === 2) {
      setArr(C.door.x, o.u);
      setArr(C.door.y, o.v);
    }
  }
  // spots the pieces say
  const g = kp(level, "gallery")?.params as Record<string, number & number[]> | undefined;
  if (g) {
    C.gallery.piers.splice(0, C.gallery.piers.length, ...(g.piers as number[]));
    C.gallery.front = g.front;
    C.gallery.deck = g.deck;
    C.gallery.top = g.top;
    if (typeof g.parapet === "number") C.parapet = g.parapet;
  }
  const a = kp(level, "arcade-w")?.params?.piers as number[] | undefined;
  if (a) C.piers.splice(0, C.piers.length, ...a);
  const low = kp(level, "arcade-e")?.params?.low as { from: number } | undefined;
  if (low) C.ledgeFrom = low.from;
  const ledge = kp(level, "ledge-roof");
  if (ledge?.max) C.ledge = ledge.max[1];
  const block = kp(level, "block");
  if (block?.min && block.max) {
    setArr(C.block.x, [block.min[0], block.max[0]]);
    setArr(C.block.z, [block.min[2], block.max[2]]);
    C.block.top = block.max[1];
  }
  const sh = kp(level, "shrine")?.params as { x: number[]; z: number[]; top: number } | undefined;
  if (sh) {
    setArr(C.shrine.x, sh.x);
    setArr(C.shrine.z, sh.z);
    C.shrine.top = sh.top;
  }
}

// The level's prop pieces (kit "prop"), in order, as cistern.ts places them.
export const liveProps = () => LIVE.level.pieces.filter((p) => p.kit === "prop") as KitPiece[];
// Whether a piece is dressed (plants, moss, debris placed for it): every piece is, unless it says `dress: false`.
export const dressed = (id: string) => (LIVE.level.pieces.find((p) => p.id === id) as KitPiece | undefined)?.dress !== false;

// ---- dressing by piece (M7): the growth and debris the code places for a piece (the ivy up a wall, the moss round a
// pier's foot) goes with it. Each such run of the dressing code names its pieces; when the level is the shipped one
// nothing changes (the same calls, the same random numbers, the same places). Otherwise, after the run: if any of its
// pieces is gone or says `dress: false`, what the run added is taken out again (the random numbers it drew stay drawn,
// so everything after it grows as before); and if its first piece has moved (the middle of its boxes, against the
// shipped file's), what it added moves with it, on the axes the run names. (Where the code reads a spot the level
// already says, the gallery's front, the piers' z, the block, a hole, the run names no axis: it follows by itself.)
export type Dress = { on: boolean; shift: [number, number, number] | null };
const SHIPPED = cisternLevel as unknown as LevelFile;
const centres = (l: LevelFile) => {
  const { boxes, owner } = boxesOf(l, LEVEL_SPECIALS);
  const m = new Map<string, number[]>();
  boxes.forEach((b, i) => {
    const o = m.get(owner[i]) ?? [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    o[0] = Math.min(o[0], b.min.x), o[1] = Math.min(o[1], b.min.y), o[2] = Math.min(o[2], b.min.z);
    o[3] = Math.max(o[3], b.max.x), o[4] = Math.max(o[4], b.max.y), o[5] = Math.max(o[5], b.max.z);
    m.set(owner[i], o);
  });
  return new Map([...m].map(([id, o]) => [id, [(o[0] + o[3]) / 2, (o[1] + o[4]) / 2, (o[2] + o[5]) / 2]]));
};
let shippedC: Map<string, number[]> | null = null;
let liveC: { n: number; c: Map<string, number[]> } | null = null;
export function dressOf(ids: string[], axes = ""): Dress {
  const l = LIVE.level;
  if (l === SHIPPED) return { on: true, shift: null };
  const on = ids.every((id) => l.pieces.some((p) => p.id === id && (p as KitPiece).dress !== false));
  if (!on || !axes) return { on, shift: null };
  shippedC ??= centres(SHIPPED);
  if (liveC?.n !== LIVE.n) liveC = { n: LIVE.n, c: centres(l) };
  const a = shippedC.get(ids[0]), b = liveC.c.get(ids[0]);
  if (!a || !b) return { on, shift: null };
  const d = [0, 1, 2].map((k) => (axes.includes("xyz"[k]) ? b[k] - a[k] : 0)) as [number, number, number];
  return { on, shift: d.some((v) => Math.abs(v) > 1e-9) ? d : null };
}
// A run of dressing code that places things with x, y, z in `lists` (moss clumps, ferns, stones), for `ids`.
export function dressRun(ids: string[], axes: string, lists: { x: number; y: number; z: number }[][], run: () => void) {
  const d = dressOf(ids, axes);
  if (d.on && !d.shift) return run();
  const n = lists.map((l) => l.length);
  run();
  lists.forEach((l, i) => {
    if (!d.on) l.length = n[i];
    else if (d.shift) for (let k = n[i]; k < l.length; k++) (l[k].x += d.shift[0]), (l[k].y += d.shift[1]), (l[k].z += d.shift[2]);
  });
}
// The level's puddles (`room.puddles`: x, z, size), as room.tsx's wet map takes them.
export const livePuddles = (): [number, number, number][] =>
  ((LIVE.level.room as { puddles?: number[][] }).puddles ?? []).map((p) => [p[0], p[1], p[2]] as [number, number, number]);
