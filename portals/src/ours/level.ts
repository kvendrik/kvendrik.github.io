// Levels as files (LEVELS.md): a level is one plain JSON file (levels/<id>.level.json), read by the game at build time
// (esbuild bundles the JSON) and edited on the workshop's Levels page (src/levels/). This module is the format: its
// types, the one function that turns a level into the game's Room (`roomFromLevel`), and the one writer of its text
// (`levelText`), so a file read and written again comes back byte for byte. No React, no renderer: the game, the page,
// the tests and the tools all use it.
//
// Pieces expand into boxes, the only thing collision, portals and the room's meshes read. M1 has two kits: "box" (one raw
// box: min, max, kind and its portal flags) and "special:<name>" (bespoke code that adds its own boxes, such as the side
// chamber, world.ts sideChamber()). The boxes come out in the pieces' order, which is the order the room was built in.
import * as THREE from "three/webgpu";
import type { Box, Kind, Opening, Room, RoomName } from "../29-portal/world";
// M4: kit pieces (a wall with bays, pilasters, a slab with holes, a gallery…), their params expanded to boxes (kits.ts).
import { expandKit, isKit, isKitName, type KitPiece } from "./kits";

export const LEVEL_FORMAT = "portals-level";
// The studio: the styles a level can be drawn in (`style` in its file). The look is code (room.tsx and the rest go by
// world.ts styleOf); a style here is the name it goes by, and what the page's blockout tools build its rooms from
// (src/levels/blockout.ts STYLE_KIT). One so far: the cistern's dark wet ashlar, its sunlit holes, dust, drips and echo.
export const STYLES: Record<string, { label: string; about: string }> = {
  cistern: { label: "Cistern", about: "Dark weathered ashlar, a wet flagged floor with standing water, sun through holes in the roof, dust in the shafts, drips and a long dark echo." }
};
export const LEVEL_VERSION = 1;

export type V3 = [number, number, number];
export type BoxPiece = {
  id: string;
  group?: string;
  kit: "box";
  kind: Kind;
  min: V3;
  max: V3;
  // the portal flags, as world.ts's Box has them (left out: false / none)
  refuse?: boolean;
  // M5 (painted on the Levels page): single faces that differ from `refuse`, by the face's outward normal; left out, every
  // face is as `refuse` says (portal.ts landing reads it, as Box.faces)
  faces?: Faces;
  floorAt?: number;
  seeThrough?: boolean;
  tag?: string;
  note?: string;
};
export type Face = "+x" | "-x" | "+y" | "-y" | "+z" | "-z";
export type Faces = Partial<Record<Face, "takes" | "refuses">>;
export type SpecialPiece = { id: string; group?: string; kit: `special:${string}`; params?: Record<string, unknown>; note?: string };
export type Piece = BoxPiece | SpecialPiece | KitPiece;
export type LevelOpening = Opening & { id: string; note?: string };
export type LevelLamp = Room["lamps"][number] & { id: string; note?: string };
// The Room's settings, as world.ts's Room has them, but plain JSON: vectors as arrays, the sun's `dir` as written (it
// is normalised when built), openings and lamps with ids.
export type LevelRoom = Omit<Room, "name" | "label" | "style" | "boxes" | "inside" | "openings" | "sun" | "lamps"> & {
  name: RoomName;
  inside: { min: V3; max: V3 };
  openings: LevelOpening[];
  sun: Omit<Room["sun"], "dir"> & { dir: V3 };
  lamps: LevelLamp[];
};
export type LevelLink = { id: string; kind: string; note?: string; [k: string]: unknown };
export type LevelFile = {
  format: typeof LEVEL_FORMAT;
  version: number;
  id: string;
  label: string;
  // The studio: the look it is drawn in (STYLES below): its stone, light, air, water and sound. Left out: the room's
  // name (the cistern's file before styles).
  style?: string;
  // The studio: how far along it is (Plan, Blockout, Played, Look, Light, Sound, Polish, Ready; LEVELS.md "Stages").
  // Optional; levels/index.json carries it too.
  stage?: string;
  note?: string;
  grid: { snap: number; major: number; coarse: number };
  room: LevelRoom;
  // Named spots the game's code reads (the cistern's CISTERN in world.ts). Read-only in M1: the game still reads them
  // from code, and test/level.ts keeps the two equal.
  spots?: Record<string, unknown>;
  links?: LevelLink[];
  // M6: named camera views (the review's bookmarks: the page's View menu, screenshots); the cistern's are cistern.ts's
  // CISTERN_VIEWS (test/level.ts keeps the two equal).
  views?: LevelView[];
  // M9: the story's triggers (ours/levelStory.ts plays them; LEVELS.md "Triggers").
  triggers?: LevelTrigger[];
  pieces: Piece[];
};
export type LevelView = { id: string; label: string; note?: string; position: V3; target: V3; fov?: number };
// A trigger: when its conditions hold (all that it has), its actions play. `min`/`max`: a volume the feet are in;
// `after`: a link's phase ("door-loop:closed"), for at most `within` s; `look`: looking out through a doorway spot (the
// look, flat, against its outward normal, over `dot`). `once`: true (once a play), "loop" (once each time round the
// link's loop), false (each time it starts to hold).
export type TriggerAction = { say?: string; moment?: string; clip?: string; delay?: number; gain?: number; wet?: number; duckFor?: number };
export type LevelTrigger = {
  id: string;
  label?: string;
  min?: V3;
  max?: V3;
  after?: string;
  within?: number;
  look?: { toward: string; dot?: number };
  once?: boolean | "loop";
  do: TriggerAction[];
  note?: string;
};
// The code behind each special kit: adds its boxes to the list, in order.
export type Specials = Record<string, (list: Box[], piece: SpecialPiece, level: LevelFile) => void>;

export const isBox = (p: Piece): p is BoxPiece => p.kit === "box";

const v3 = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
export function boxOf(p: BoxPiece): Box {
  const b: Box = { min: v3(p.min), max: v3(p.max), kind: p.kind };
  if (p.refuse) b.refuse = true;
  if (p.faces && Object.keys(p.faces).length) (b as Box & { faces?: Faces }).faces = { ...p.faces };
  if (p.seeThrough) b.seeThrough = true;
  if (p.floorAt !== undefined) b.floorAt = p.floorAt;
  if (p.tag !== undefined) b.tag = p.tag;
  return b;
}

// The pieces' boxes, in order; `owner[i]` is the piece box i came from.
export function boxesOf(level: LevelFile, specials: Specials): { boxes: Box[]; owner: string[] } {
  const boxes: Box[] = [];
  const owner: string[] = [];
  for (const p of level.pieces) {
    if (isBox(p)) boxes.push(boxOf(p));
    else if (isKit(p)) {
      const made = expandKit(p, { level });
      // M5: faces painted apart on a kit piece apply to each of its boxes (by the face's outward normal)
      const faces = (p as { faces?: Faces }).faces;
      if (faces && Object.keys(faces).length) for (const b of made) (b as Box & { faces?: Faces }).faces = { ...faces };
      boxes.push(...made);
    }
    else {
      const make = specials[p.kit.slice("special:".length)];
      if (!make) throw new Error(`level ${level.id}: no code for the piece kind "${p.kit}" (${p.id})`);
      make(boxes, p as SpecialPiece, level);
    }
    while (owner.length < boxes.length) owner.push(p.id);
  }
  return { boxes, owner };
}

// The game's Room from a level file.
export function roomFromLevel(level: LevelFile, specials: Specials): Room {
  const r = level.room;
  const { boxes } = boxesOf(level, specials);
  const room: Room = {
    name: r.name,
    label: level.label,
    style: level.style ?? r.name,
    boxes,
    inside: { min: v3(r.inside.min), max: v3(r.inside.max) },
    openings: r.openings.map((o) => ({ axis: o.axis, at: o.at, u: [o.u[0], o.u[1]], v: [o.v[0], o.v[1]] })),
    sun: { dir: v3(r.sun.dir).normalize(), colour: r.sun.colour, intensity: r.sun.intensity, soft: r.sun.soft },
    fill: { ...r.fill },
    bounce: { pos: [...r.bounce.pos], colour: r.bounce.colour, intensity: r.bounce.intensity },
    lamps: r.lamps.map((l) => ({ pos: [l.pos[0], l.pos[1], l.pos[2]], colour: l.colour, intensity: l.intensity })),
    sconces: r.sconces.map((s) => ({ at: [...s.at], out: [...s.out] })),
    sky: { ...r.sky },
    shafts: { ...r.shafts },
    air: { ...r.air },
    wind: r.wind,
    beds: r.beds.map((b) => ({ x: [...b.x], z: [...b.z], y: b.y })),
    trees: r.trees.map((t) => ({ ...t })),
    exposure: r.exposure,
    start: { feet: [...r.start.feet], yaw: r.start.yaw }
  };
  if (r.shadowReach !== undefined) room.shadowReach = r.shadowReach;
  return room;
}

// ---- the text: one writer, so a file read and written again is the same bytes ----------------------------------

// Fixed key orders (anything else follows in the order it has).
const ORDER: Record<string, string[]> = {
  top: ["format", "version", "id", "label", "style", "stage", "note", "grid", "room", "spots", "views", "links", "triggers", "pieces"],
  piece: ["id", "group", "kit", "kind", "min", "max", "refuse", "faces", "floorAt", "seeThrough", "tag", "params", "dress", "on", "note"],
  room: ["name", "inside", "start", "sun", "fill", "bounce", "lamps", "sconces", "sky", "shafts", "air", "wind", "exposure", "shadowReach", "beds", "trees", "openings"]
};
const ordered = (o: Record<string, unknown>, order: string[]) => {
  const keys = [...order.filter((k) => k in o), ...Object.keys(o).filter((k) => !order.includes(k))];
  return keys.filter((k) => o[k] !== undefined);
};
const num = (n: number) => {
  if (!Number.isFinite(n)) throw new Error("a level holds only finite numbers");
  return Object.is(n, -0) ? "0" : JSON.stringify(n);
};
// One value on one line: `{ "a": 1, "b": [1, 2] }`.
function flat(v: unknown, order: string[] = []): string {
  if (typeof v === "number") return num(v);
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map((x) => flat(x)).join(", ") + "]";
  const o = v as Record<string, unknown>;
  const keys = ordered(o, order);
  return keys.length ? "{ " + keys.map((k) => `${JSON.stringify(k)}: ${flat(o[k])}`).join(", ") + " }" : "{}";
}
// A list of things, one a line.
const list = (a: unknown[], ind: string, order: string[] = []) => (a.length ? "[\n" + a.map((x) => ind + "  " + flat(x, order)).join(",\n") + "\n" + ind + "]" : "[]");
// An object, one key a line (lists in it one item a line).
function block(o: Record<string, unknown>, ind: string, order: string[] = []) {
  const keys = ordered(o, order);
  const line = (k: string) => {
    const v = o[k];
    const val = Array.isArray(v) && v.some((x) => x && typeof x === "object") ? list(v, ind + "  ", k === "pieces" ? ORDER.piece : []) : flat(v);
    return `${ind}  ${JSON.stringify(k)}: ${val}`;
  };
  return "{\n" + keys.map(line).join(",\n") + "\n" + ind + "}";
}
// The file's text: the top level and `room` and `spots` one key a line, `pieces`, `links`, the lamps and openings one
// item a line, every number exactly as stored (JSON's shortest form, so it reads back to the same number).
export function levelText(level: LevelFile): string {
  const o = level as unknown as Record<string, unknown>;
  const keys = ordered(o, ORDER.top);
  const line = (k: string) => {
    const v = o[k];
    let val: string;
    if (k === "room") val = block(v as Record<string, unknown>, "  ", ORDER.room);
    else if (k === "spots") val = block(v as Record<string, unknown>, "  ");
    else if (Array.isArray(v)) val = list(v, "  ", k === "pieces" ? ORDER.piece : []);
    else val = flat(v);
    return `  ${JSON.stringify(k)}: ${val}`;
  };
  return "{\n" + keys.map(line).join(",\n") + "\n}\n";
}

// A level read from text or an object: what is wrong with it, or null. (Shape only: the pieces' kits are checked when
// built.)
export function levelProblem(x: unknown): string | null {
  const l = x as Partial<LevelFile>;
  if (!l || typeof l !== "object" || Array.isArray(l)) return "Not a level file";
  if (l.format !== LEVEL_FORMAT) return `Not a level file (format "${String(l.format)}")`;
  if (l.version !== LEVEL_VERSION) return `Version ${String(l.version)}: this page reads ${LEVEL_VERSION}`;
  if (typeof l.id !== "string" || !Array.isArray(l.pieces) || !l.room) return "Not a level file (no id, room or pieces)";
  if (l.style !== undefined && !Object.prototype.hasOwnProperty.call(STYLES, l.style)) return `No style called "${String(l.style)}" (there is: ${Object.keys(STYLES).join(", ")})`;
  const ids = new Set<string>();
  for (const p of l.pieces) {
    if (!p || typeof p.id !== "string" || typeof p.kit !== "string") return "A piece without an id or kit";
    if (ids.has(p.id)) return `Two pieces called "${p.id}"`;
    ids.add(p.id);
    if (p.kit !== "box" && !p.kit.startsWith("special:") && !isKitName(p.kit)) return `Piece "${p.id}": no kit called "${p.kit}"`;
    if (p.kit === "box" || ((p as KitPiece).min && (p as KitPiece).max)) {
      const b = p as BoxPiece;
      const ok = (a: unknown) => Array.isArray(a) && a.length === 3 && a.every((n) => typeof n === "number" && Number.isFinite(n));
      if (!ok(b.min) || !ok(b.max)) return `Piece "${p.id}": min and max must be three numbers`;
      if (b.min.some((v, i) => v > b.max[i])) return `Piece "${p.id}": min is past max`;
    }
  }
  return null;
}
