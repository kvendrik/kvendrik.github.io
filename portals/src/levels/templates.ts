// New level (the studio, LEVELS.md "New level"): the levels the page starts from. Blank (a floor, the start and one way
// out), Room (a closed room of the style's kit pieces, a way in and a way out, a hole in its roof for the sun), and
// Copy of… (any level, under a new id). Every level has three things that can't go: where you start (room.start), the
// way in (spots.entry) and the way out (spots.exit); a doorway's stair outside it can't be deleted either
// (`mandatoryProblem`, `keptIds`: the store refuses an edit that loses one). Pure data: the page, the tests and the tools
// use it.
import shippedCistern from "../../levels/cistern.level.json";
import { STYLES, type LevelFile, type LevelSound, type Piece, type V3 } from "../ours/level";
import { styleTable } from "../ours/styles.data";
import { ID_RE, RESERVED } from "../ours/levels";
import { STYLE_KIT, roomPieces } from "./blockout";

export type Template = "blank" | "room" | "copy";
export const TEMPLATES: { id: Template; label: string; about: string }[] = [
  { id: "blank", label: "Blank", about: "A floor under the open sky, where you start, and one doorway out. Draw your rooms on it." },
  { id: "room", label: "Room", about: "A closed room of the style's walls, floor and roof: a doorway in, a doorway out, a hole in the roof for the sun." },
  { id: "copy", label: "Copy of…", about: "Another level as it stands, under a new name: its rooms, story and light." }
];

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
// (Studio M5) a new level's sounds: its style's (the cistern's drips under its holes, its bed), to change or take out
const styleSounds = (style: string) => clone((styleTable(style)?.live.sound.sounds ?? []) as LevelSound[]);
const CISTERN = shippedCistern as unknown as LevelFile;
export type Doorway = { pos: V3; normal: V3; width: number; height: number };

// What a new level's id may be: lower case, a letter first, letters, digits and dashes, not a room's name, not taken.
export function idProblem(id: string, taken: string[]): string | null {
  if (!ID_RE.test(id)) return "An id is 2 to 40 letters, digits and dashes, lower case, a letter first (it is the file's name)";
  if (RESERVED.includes(id)) return `"${id}" is one of the game's own rooms`;
  if (taken.includes(id)) return `There is a level "${id}" already`;
  return null;
}
export const idFrom = (label: string) =>
  label
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/^([^a-z])/, "l-$1")
    .slice(0, 40) || "new-level";

// The room settings a new level starts from: the style's light (the shipped cistern's sun, fill, sky, air), no lamps
// or openings of its own yet.
function baseRoom(id: string, style: string, inside: { min: V3; max: V3 }, start: { feet: V3; yaw: number }) {
  const r = clone(CISTERN.room);
  void style;
  // (Studio M5: its light, the sun's colour and strength, the sky's fill, the sky in the holes, the shafts, the air, the
  // wind, comes from its style, data/styles/<style>.json; the level keeps the sun's direction and the rest)
  return {
    name: id,
    inside,
    start,
    sun: { dir: r.sun.dir },
    bounce: { pos: [0, 3, 0] as V3, colour: r.bounce.colour, intensity: 20 },
    lamps: [],
    sconces: [],
    shadowReach: 20,
    beds: [],
    trees: [],
    openings: [] as LevelFile["room"]["openings"],
    puddles: [] as number[][]
  } as unknown as LevelFile["room"];
}
const head = (id: string, label: string, style: string, note: string): Omit<LevelFile, "room" | "pieces"> => ({
  format: "portals-level",
  version: 1,
  id,
  label,
  style,
  stage: "Blockout",
  note,
  grid: clone(CISTERN.grid)
});
const views = (start: V3, look: V3, span: number) => [
  { id: "v-start", label: "Where you start", position: [start[0], start[1] + 1.62, start[2]] as V3, target: look, fov: 70 },
  { id: "v-over", label: "From high up", position: [span * 0.55, span * 0.75, span * 0.85] as V3, target: [0, 0, 0] as V3, fov: 60 }
];
// A doorway's stair outside it (the stair kit: sill, steps up to the ground beyond, cheek walls).
const stairOut = (id: string, d: Doorway): Piece => ({ id, group: "doorways", kit: "stair", params: { pos: d.pos, normal: d.normal, width: d.width, height: d.height, wall: STYLE_KIT.cistern.wall, sill: 1.3, run: 4.1, rise: 2.4, steps: 12, ground: 16 } } as unknown as Piece);

// Blank: a 20 × 20 m floor, open to the sky; you start near its south edge facing north; the way in is that spot (no
// doorway: where the last level leads in, until linked); the way out a doorway in a short wall on the north side.
export function blankLevel(id: string, label: string, style = "cistern"): LevelFile {
  const K = STYLE_KIT[style] ?? STYLE_KIT.cistern;
  const T = K.wall;
  const start: V3 = [0, 0, 6];
  const exit: Doorway = { pos: [0, 0, -8], normal: [0, 0, -1], width: K.door.width, height: K.door.height };
  const w = exit.width / 2;
  const top = exit.height + 1;
  const pieces: Piece[] = [
    { id: "floor", group: "shell", kit: "box", kind: "floor", min: [-10, -0.6, -10], max: [10, 0, 10] },
    { id: "exit-wall-w", group: "doorways", kit: "wall", kind: "wall", min: [-4, 0, -8 - T], max: [-w, top, -8], floorAt: 0, params: { band: 0 } } as Piece,
    { id: "exit-wall-e", group: "doorways", kit: "wall", kind: "wall", min: [w, 0, -8 - T], max: [4, top, -8], floorAt: 0, params: { band: 0 } } as Piece,
    { id: "exit-lintel", group: "doorways", kit: "wall", kind: "wall", min: [-w, exit.height, -8 - T], max: [w, top, -8], params: { band: 0 } } as Piece,
    stairOut("exit-stair", exit)
  ];
  return {
    ...head(id, label, style, "A new level, made on the Levels page from Blank: a floor, where you start, and one doorway out."),
    room: baseRoom(id, style, { min: [-12, -0.5, -12], max: [12, 12, 12] }, { feet: start, yaw: 0 }),
    spots: { walk: 0, entry: { pos: start, normal: [0, 0, 1] }, exit },
    views: views(start, [0, 1.5, -8], 20),
    links: [],
    triggers: [],
    sounds: styleSounds(style),
    pieces
  } as LevelFile;
}

// Room: a closed 12 × 10 m room 5 m high (inside), its walls, floor and roof the style's kit pieces (the same the
// plan's Draw room makes), a doorway in on the south wall and one out on the north, each with its stair outside, and a
// hole in the roof (its sun on the floor, a lamp for the warmth off it).
export function roomLevel(id: string, label: string, style = "cistern"): LevelFile {
  const K = STYLE_KIT[style] ?? STYLE_KIT.cistern;
  const [x, z, h] = [6, 5, 5];
  const entry: Doorway = { pos: [0, 0, z], normal: [0, 0, 1], width: K.door.width, height: K.door.height };
  const exit: Doorway = { pos: [0, 0, -z], normal: [0, 0, -1], width: K.door.width, height: K.door.height };
  const made = roomPieces("room-1", { x0: -x, z0: -z, x1: x, z1: z }, { y: 0, height: h, style, holes: ["sky-1"], doors: { s: entry, n: exit } });
  const start: V3 = [0, 0, z - 1.2];
  const level = {
    ...head(id, label, style, "A new level, made on the Levels page from Room: a closed room with a way in and a way out."),
    room: baseRoom(id, style, { min: [-x, -0.5, -z], max: [x, h, z] }, { feet: start, yaw: 0 }),
    spots: { walk: 0, entry, exit },
    views: views(start, [0, 1.5, -z], 14),
    links: [],
    triggers: [],
    sounds: styleSounds(style),
    pieces: [...made, stairOut("entry-stair", entry), stairOut("exit-stair", exit)]
  } as LevelFile;
  level.room.openings.push(
    { id: "sky-1", axis: 1, at: h, u: [-2.5, -0.5], v: [-1.5, 0.5], note: "The hole in the roof: the sun comes down through it." },
    { id: "exit", axis: 2, at: -z, u: [-exit.width / 2, exit.width / 2], v: [0, exit.height], note: "The way out." },
    { id: "entry", axis: 2, at: z, u: [-entry.width / 2, entry.width / 2], v: [0, entry.height], note: "The way in." }
  );
  level.room.lamps.push({ id: "lamp-sky-1", pos: [-1.2, 1.2, -0.2], colour: "#ffc890", intensity: 8, on: "sky-1", note: "A little warmth off the floor where the sun lands." } as LevelFile["room"]["lamps"][number]);
  level.room.bounce.pos = [0, 2.5, 0];
  (level.room as { puddles?: number[][] }).puddles = [[-1.5, -0.5, 1.2]];
  return level;
}

// Copy of…: the level as it stands, under a new id and label (its room named for it).
export function copyLevel(from: LevelFile, id: string, label: string): LevelFile {
  const l = clone(from);
  l.id = id;
  l.label = label;
  l.style = from.style ?? from.room.name;
  l.stage = "Blockout";
  l.note = `A copy of "${from.label}" (${from.id}), made on the Levels page.${from.note ? " " + from.note : ""}`;
  l.room.name = id;
  return l;
}

export function makeLevel(t: Template, id: string, label: string, style: string, from?: LevelFile): LevelFile {
  if (!STYLES[style]) style = "cistern";
  if (t === "copy") {
    if (!from) throw new Error("Copy of what?");
    return copyLevel(from, id, label);
  }
  return t === "room" ? roomLevel(id, label, style) : blankLevel(id, label, style);
}

// ---- what can't go: where you start, the way in, the way out (and a doorway's stair outside it)
const isV3 = (a: unknown) => Array.isArray(a) && a.length === 3 && a.every((n) => typeof n === "number" && Number.isFinite(n));
export function mandatoryProblem(l: LevelFile): string | null {
  if (!l.room?.start || !isV3(l.room.start.feet)) return "Where you start is missing (room.start)";
  const s = (l.spots ?? {}) as Record<string, { pos?: unknown; normal?: unknown } | undefined>;
  for (const k of ["entry", "exit"]) {
    const d = s[k];
    if (!d || !isV3(d.pos) || !isV3(d.normal)) return `The way ${k === "entry" ? "in" : "out"} is missing (spots.${k}: pos, normal)`;
  }
  return null;
}
// The pieces that stand for the way in and out: each doorway's stair (a stair kit piece at the spot's place).
export function keptIds(l: LevelFile): string[] {
  const s = (l.spots ?? {}) as Record<string, { pos?: number[] } | undefined>;
  const at = [s.entry?.pos, s.exit?.pos].filter(Boolean) as number[][];
  return l.pieces
    .filter((p) => p.kit === "stair" && at.some((q) => ((p as { params?: { pos?: number[] } }).params?.pos ?? []).every((v, i) => Math.abs(v - q[i]) < 1e-6)))
    .map((p) => p.id);
}
