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
// Studio M5: the styles are data (data/styles/<style>.json, styles.data.ts): a level's light comes from its style, with
// its own `look` over it.
import { levelLook, lookProblems, setRoomLook, STYLE_TABLES, type LookOverrides } from "./styles.data";

export const LEVEL_FORMAT = "portals-level";
// The studio: the styles a level can be drawn in (`style` in its file). Studio M5: each is a data table
// (data/styles/<style>.json, styles.data.ts: its light, water, dust, sky and echo), and what the page's blockout tools
// build its rooms from (src/levels/blockout.ts STYLE_KIT). One so far: the cistern's dark wet ashlar, its sunlit holes,
// dust, drips and echo. (Its stone and its code-placed dressing stay code: room.tsx and the rest go by world.ts styleOf.)
export const STYLES: Record<string, { label: string; about: string }> = Object.fromEntries(
  Object.entries(STYLE_TABLES).map(([k, t]) => [k, { label: t.bundled.label, about: t.bundled.about }])
);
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
// Studio M5: the light that is the style's (the sun's colour, strength and softness, the fill, the sky, the shafts, the
// air, the wind, the exposure) is left out of a level's room: it comes from its style, with the level's `look` over it.
// A file that still has them (one made before) keeps them: they count as its own (as `look` would).
export type StyleLight = "fill" | "sky" | "shafts" | "air" | "wind" | "exposure";
export type LevelRoom = Omit<Room, "name" | "label" | "style" | "boxes" | "inside" | "openings" | "sun" | "lamps" | StyleLight> & {
  name: RoomName;
  inside: { min: V3; max: V3 };
  openings: LevelOpening[];
  sun: Partial<Omit<Room["sun"], "dir">> & { dir: V3 };
  lamps: LevelLamp[];
} & Partial<Pick<Room, StyleLight>>;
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
  // Studio M7: the brief and the plan (LEVELS.md "The plan and intent checks"): the owner's brief, the beats, the
  // intended solution and the intent checks the solver evaluates (src/levels/intent.ts). Optional.
  plan?: LevelPlan;
  // The studio (M6): what the level may cost (LEVELS.md "Budgets"; src/levels/budget.ts has the defaults, from the
  // cistern with headroom, used when it is left out, and `over`: accepted exceptions, each with its note).
  budget?: LevelBudget;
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
  // Studio M5: the level's own values over its style's (the style's paths: `{ "light": { "air": { "amount": 0.08 } } }`;
  // styles.data.ts, LEVELS.md "Styles").
  look?: LookOverrides;
  // Studio M5: its placed sounds (LEVELS.md "Sounds"): emitters and zones, played by ours/levelSound.ts. Left out:
  // none (the cistern's drips and bed are its file's).
  sounds?: LevelSound[];
  // Studio M4: the clip the level opens with, `"clip:intro"` or `{ clip, bind }` (its slots filled with the level's
  // pieces or spots: ours/clipBind.ts). Left out, the level starts in play.
  opening?: string | { clip: string; bind?: Record<string, string> };
  pieces: Piece[];
};
// Studio M7: an intent check, what the level means to ask of the player, evaluated by the solver (src/levels/intent.ts):
// `pairs` (the exit's fewest portal pairs within `min`..`max`), `portalOnly` (the place at `at` is reached, and only with
// a portal), `reach` (the place at `at` is reached or not: `expect`), `noSoftlock` (nowhere to get stuck), `route` (the
// shortest route goes into a portal by `by`: "walk", "run", "step", "fall" or "jump").
export const INTENT_KINDS = ["pairs", "portalOnly", "reach", "noSoftlock", "route"] as const;
export type IntentCheck = { id: string; text: string; kind: (typeof INTENT_KINDS)[number]; min?: number; max?: number; at?: V3; expect?: boolean; by?: string };
export type LevelPlan = { brief?: string[]; beats?: string[]; intended?: string[]; intent?: IntentCheck[]; note?: string };
export type LevelBudget = { tris?: number; textureMB?: number; draws?: number; downloadMB?: number; over?: Record<string, string>; note?: string };
export type LevelView = { id: string; label: string; note?: string; position: V3; target: V3; fov?: number };
// Studio M5: a placed sound. An emitter is a point (`at`) or anywhere under some holes in the roof (`under`: the holes'
// ids or the cistern's names for them, weighted; `land: "floor"` puts it on the floor there, in the water inside the
// pool), playing its files (`sound:` ids; a set is each of its files) in a loop or at random (`interval` from–to s, the
// `first` after so many s, and `again`: a second one right after, by chance), each with a level and pitch picked in
// `gain` and `pitch`, heard over `distance` (ref, rolloff, max: m), a share `wet` into the echo, through a mixer
// `group` (mix.ts's), fading in over `fade` s. A zone is a box (left out: the whole level) with a `bed` (a stereo
// loop, `gain`, its `group`), the echo it sets (`reverb`, `wet` a factor on it), an optional `lowpass` (Hz) on its bed,
// `fade` (s) as you cross its edge, and `priority` where zones overlap.
export type SoundEmitter = {
  id: string;
  kind: "emitter";
  label?: string;
  at?: V3;
  under?: { holes: string[]; weights?: number[]; land?: "floor" };
  files: string[];
  play: "loop" | "random";
  interval?: [number, number];
  first?: number;
  again?: { chance: number; after: [number, number] };
  gain: [number, number];
  pitch: [number, number];
  distance: { ref: number; rolloff?: number; max?: number };
  wet?: number;
  group: string;
  fade?: number;
  note?: string;
};
export type SoundZone = {
  id: string;
  kind: "zone";
  label?: string;
  min?: V3;
  max?: V3;
  bed?: string;
  gain?: number;
  group?: string;
  reverb?: "cistern" | "hall";
  wet?: number;
  lowpass?: number;
  fade?: number;
  priority?: number;
  note?: string;
};
export type LevelSound = SoundEmitter | SoundZone;
// A trigger: when its conditions hold (all that it has), its actions play. `min`/`max`: a volume the feet are in;
// `after`: a link's phase ("door-loop:closed"), for at most `within` s; `look`: looking out through a doorway spot (the
// look, flat, against its outward normal, over `dot`). `once`: true (once a play), "loop" (once each time round the
// link's loop), false (each time it starts to hold).
// `clip` with no `say` or `moment` plays that clip, its slots filled by `bind` (slot → piece or spot id; Studio M4,
// ours/clipBind.ts); beside a moment it is only that moment's link to the Animations page.
export type TriggerAction = { say?: string; moment?: string; clip?: string; bind?: Record<string, string>; delay?: number; gain?: number; wet?: number; duckFor?: number };
export type LevelTrigger = {
  id: string;
  label?: string;
  min?: V3;
  max?: V3;
  after?: string;
  within?: number;
  // Studio M5: a look that may never come: after `timeout` s of everything else holding without the look, the trigger
  // plays `fallback` instead (and counts as played, as `once` says).
  look?: { toward: string; dot?: number; timeout?: number; fallback?: TriggerAction[] };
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
  const r = withLight(level).room as LevelRoom & Pick<Room, StyleLight> & { sun: Omit<Room["sun"], "dir"> & { dir: V3 } };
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
  setRoomLook(room, level.style, lookOwn(level));
  return room;
}
// Studio M5: the style's light under the level's room (and its `look`), as the game builds it. A file's own room light
// (one made before styles were data) counts as its look.
const LIGHT_KEYS: StyleLight[] = ["fill", "sky", "shafts", "air", "wind", "exposure"];
export function lookOwn(level: LevelFile): LookOverrides | undefined {
  const r = level.room as unknown as Record<string, unknown> & { sun?: Record<string, unknown> };
  const own: Record<string, unknown> = {};
  for (const k of LIGHT_KEYS) if (r[k] !== undefined) own[k] = r[k];
  const sun = Object.fromEntries(Object.entries(r.sun ?? {}).filter(([k]) => k !== "dir"));
  if (Object.keys(sun).length) own.sun = sun;
  if (!Object.keys(own).length) return level.look;
  const look = (level.look ?? {}) as { light?: Record<string, unknown> };
  return { ...look, light: { ...own, ...(look.light ?? {}) } };
}
export function withLight(level: LevelFile): LevelFile {
  const L = levelLook({ style: level.style, look: lookOwn(level), room: level.room });
  if (!L) return level;
  const r = level.room;
  const g = L.light;
  return { ...level, room: { ...r, sun: { dir: r.sun.dir, colour: g.sun.colour, intensity: g.sun.intensity, soft: g.sun.soft }, fill: { ...g.fill }, sky: { ...g.sky }, shafts: { ...g.shafts }, air: { ...g.air }, wind: g.wind, exposure: g.exposure } };
}
// Studio M5: a level as files are now: the room's light values that are its style's own left out (so it follows the
// style), and any that differ moved into `look.light` (tools/levelLook.ts; the Levels page reads a working copy through
// it, so an old copy in the browser isn't a pile of changes).
export function lookMigrated(level: LevelFile): LevelFile {
  const t = STYLE_TABLES[level.style ?? level.room.name];
  const r = level.room as unknown as Record<string, unknown> & { sun: Record<string, unknown> };
  const has = LIGHT_KEYS.some((k) => r[k] !== undefined) || Object.keys(r.sun ?? {}).some((k) => k !== "dir");
  if (!t || !has) return level;
  const base = t.bundled.light as unknown as Record<string, unknown>;
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const room: Record<string, unknown> = { ...r, sun: { dir: r.sun.dir } };
  const light: Record<string, unknown> = { ...((level.look?.light as Record<string, unknown>) ?? {}) };
  for (const k of LIGHT_KEYS) {
    delete room[k];
    if (r[k] === undefined) continue;
    const b = base[k] as Record<string, unknown> | number;
    if (typeof b === "object" && r[k] && typeof r[k] === "object") {
      const diff = Object.fromEntries(Object.entries(r[k] as Record<string, unknown>).filter(([kk, v]) => !same(v, b[kk])));
      if (Object.keys(diff).length) light[k] = { ...diff, ...((light[k] as object) ?? {}) };
    } else if (!same(r[k], b)) light[k] ??= r[k];
  }
  const sunDiff = Object.fromEntries(Object.entries(r.sun).filter(([k, v]) => k !== "dir" && !same(v, (base.sun as Record<string, unknown>)[k])));
  if (Object.keys(sunDiff).length) light.sun = { ...sunDiff, ...((light.sun as object) ?? {}) };
  const out = { ...level, room: room as unknown as LevelRoom } as LevelFile;
  if (Object.keys(light).length) out.look = { ...(level.look ?? {}), light };
  return out;
}


// ---- the text: one writer, so a file read and written again is the same bytes ----------------------------------

// Fixed key orders (anything else follows in the order it has).
const ORDER: Record<string, string[]> = {
  top: ["format", "version", "id", "label", "style", "stage", "note", "plan", "look", "budget", "grid", "room", "spots", "views", "opening", "links", "triggers", "sounds", "pieces"],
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
    else if (k === "plan") val = block(v as Record<string, unknown>, "  ", ["brief", "beats", "intended", "intent", "note"]);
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
  const lp = lookProblems(l.look);
  if (lp.length) return `Its look: ${lp[0]}`;
  const sp = soundsProblem(l.sounds);
  if (sp) return sp;
  const pp = planProblem(l.plan);
  if (pp) return pp;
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

// Studio M5: what is wrong with a level's sounds (shape only; tools/check.mjs checks their ids against the catalogue).
const isV3s = (a: unknown) => Array.isArray(a) && a.length === 3 && a.every((n) => typeof n === "number" && Number.isFinite(n));
const isPair = (a: unknown) => Array.isArray(a) && a.length === 2 && a.every((n) => typeof n === "number" && Number.isFinite(n)) && (a as number[])[0] <= (a as number[])[1];
export function soundsProblem(list: unknown): string | null {
  if (list === undefined) return null;
  if (!Array.isArray(list)) return "Its sounds: a list";
  const ids = new Set<string>();
  for (const s of list as LevelSound[]) {
    if (!s || typeof s.id !== "string") return "A sound without an id";
    if (ids.has(s.id)) return `Two sounds called "${s.id}"`;
    ids.add(s.id);
    if (s.kind === "emitter") {
      if (!Array.isArray(s.files) || !s.files.length || !s.files.every((f) => typeof f === "string")) return `Sound "${s.id}": its files (sound: ids)`;
      if (!s.at === !s.under) return `Sound "${s.id}": a point (at) or under some holes (under), one of them`;
      if (s.at && !isV3s(s.at)) return `Sound "${s.id}": at is three numbers`;
      if (s.under && (!Array.isArray(s.under.holes) || !s.under.holes.length)) return `Sound "${s.id}": under which holes`;
      if (s.play !== "loop" && s.play !== "random") return `Sound "${s.id}": play is loop or random`;
      if (s.play === "random" && !isPair(s.interval)) return `Sound "${s.id}": a random sound needs its interval (from, to)`;
      if (!isPair(s.gain) || !isPair(s.pitch)) return `Sound "${s.id}": gain and pitch are ranges (from, to)`;
      if (!s.distance || !(s.distance.ref > 0)) return `Sound "${s.id}": its distance (ref, m)`;
      if (typeof s.group !== "string") return `Sound "${s.id}": its mixer group`;
    } else if (s.kind === "zone") {
      if (!s.min !== !s.max || (s.min && (!isV3s(s.min) || !isV3s(s.max) || s.min.some((v, i) => v > s.max![i])))) return `Sound "${s.id}": its box (min, max)`;
    } else return `Sound "${(s as { id: string }).id}": an emitter or a zone`;
  }
  return null;
}

// Studio M7: what is wrong with a level's plan (shape only; src/levels/intent.ts evaluates its intent checks).
export function planProblem(x: unknown): string | null {
  if (x === undefined) return null;
  const p = x as LevelPlan;
  if (!p || typeof p !== "object" || Array.isArray(p)) return "Its plan: not an object";
  for (const k of ["brief", "beats", "intended"] as const) if (p[k] !== undefined && !(Array.isArray(p[k]) && p[k]!.every((s) => typeof s === "string"))) return `Its plan: ${k} is a list of lines`;
  if (p.intent === undefined) return null;
  if (!Array.isArray(p.intent)) return "Its plan: intent is a list of checks";
  const ids = new Set<string>();
  for (const c of p.intent) {
    if (!c || typeof c.id !== "string" || typeof c.text !== "string") return "Its plan: an intent check needs an id and its text";
    if (ids.has(c.id)) return `Its plan: two intent checks called "${c.id}"`;
    ids.add(c.id);
    if (!(INTENT_KINDS as readonly string[]).includes(c.kind)) return `Its plan: ${c.id}: no intent check of kind "${String(c.kind)}" (there is: ${INTENT_KINDS.join(", ")})`;
    if ((c.kind === "portalOnly" || c.kind === "reach") && !(Array.isArray(c.at) && c.at.length === 3 && c.at.every((n) => typeof n === "number"))) return `Its plan: ${c.id} needs \`at\`, a place [x, y, z]`;
  }
  return null;
}
