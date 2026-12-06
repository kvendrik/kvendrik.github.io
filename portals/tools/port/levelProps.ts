// Levels, M7/M8: puts the cistern's props into its level file (levels/cistern.level.json) as prop pieces (kit "prop",
// src/ours/kits.ts), from the code's list (src/ours/propsFromCode.ts, frozen: every number the same double), in its
// order, each with an id, a note from the code's comments, and what it stands on (`on`: the gallery's jar, the shrine's,
// the ledge's), so moving that piece on the Levels page moves it too. And says what each lamp and the side chamber's
// oculus belong to (`on`: the hole whose light it is, the side chamber), so they follow when that moves. Nothing else in
// the file changes; it builds the same boxes (checked), and test/level.ts checks the props against the code's list.
// Written through levelText, the one writer. Run once (it refuses a file that already has prop pieces):
// npx esbuild tools/levelProps.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/levelProps.cjs && node tools/levelProps.cjs
import * as fs from "fs";
import * as path from "path";
import { LEVEL_SPECIALS } from "../src/29-portal/world";
import { boxesOf, levelText, type LevelFile, type Piece } from "../src/ours/level";
import type { KitPiece } from "../src/ours/kits";
import { propsFromCode } from "../src/ours/propsFromCode";

const file = path.resolve(__dirname, "../levels/cistern.level.json");
const level = JSON.parse(fs.readFileSync(file, "utf8")) as LevelFile;
if (level.pieces.some((p) => p.kit === "prop")) throw new Error("this file already has prop pieces: nothing to do");
const before = boxesOf(level, LEVEL_SPECIALS).boxes;

// Per prop, in the code's order: its id, what it stands on, and the code's comment for the first of a run.
const META: [string, string | undefined, string | undefined][] = [
  ["jar-1", undefined, "Old jars in the aisles and on the gallery, one fallen and broken on its side, some with their rims broken away."],
  ["jar-2", undefined, undefined],
  ["jar-3", undefined, undefined],
  ["jar-4", undefined, undefined],
  ["jar-gallery", "gallery", undefined],
  ["column-standing", undefined, "A broken column standing at the walk's south-west corner, and drums of others fallen in the water and the aisle."],
  ["column-drum-1", undefined, undefined],
  ["column-drum-2", undefined, undefined],
  ["column-west", undefined, undefined],
  ["jar-shrine", "shrine", "On the shrine's plinth, in the light from the hole over it: an offering jar."],
  ["jar-ledge-1", "ledge-roof", "On the east ledge: the climber's jars."],
  ["jar-ledge-2", "ledge-roof", undefined],
  ["stone-1", undefined, "(Coordinator, round 4: the big floor wants things that tell its scale and its story.) Stones fallen from the roof where it gave way (round the collapse's patch of light, east of the way to the lure), and from round the third hole by the block. (\"Rock Scan - 13\" by Loic Norgeot, Sketchfab, CC BY 4.0, scaled up to roof stones.)"],
  ["stone-2", undefined, undefined],
  ["stone-3", undefined, undefined],
  ["stone-4", undefined, undefined],
  ["stone-5", undefined, undefined],
  ["stone-6", undefined, undefined],
  ["stone-7", undefined, undefined],
  ["stone-8", undefined, undefined],
  ["column-drum-3", undefined, "Another drum of a column out in the west nave."],
  ["jar-toppled", undefined, "A jar toppled by the east arcade."]
];
const code = propsFromCode();
if (code.length !== META.length) throw new Error(`the code has ${code.length} props, META ${META.length}`);
const KEYS = ["file", "part", "height", "across", "at", "yaw", "tip", "sink", "wet", "flush", "stone", "aged", "on"];
const props: Piece[] = code.map((p, i) => {
  const [id, on, note] = META[i];
  const src = { ...p, on } as Record<string, unknown>;
  const params: Record<string, unknown> = {};
  for (const k of KEYS) if (src[k] !== undefined) params[k] = JSON.parse(JSON.stringify(src[k]));
  for (const k of Object.keys(src)) if (!KEYS.includes(k) && src[k] !== undefined) throw new Error(`prop ${i}: a key the tool doesn't know: ${k}`);
  const piece: KitPiece = { id, group: "props", kit: "prop", params };
  if (note) piece.note = note;
  return piece;
});
const ids = new Set(level.pieces.map((p) => p.id));
for (const p of props) if (ids.has(p.id)) throw new Error(`id ${p.id} is taken`);
level.pieces.push(...props);

// What the lamps and the side chamber's oculus belong to (`on`, before the note).
const LAMPS_ON: Record<string, string> = {
  "lamp-collapse": "collapse",
  "lamp-block": "light-hole",
  "lamp-gallery": "gallery-hole",
  "lamp-altar": "side-chamber",
  "lamp-vault": "side-chamber",
  "lamp-pool": "side-chamber"
};
const withOn = <T extends { note?: string }>(x: T, on: string) => {
  const { note, ...rest } = x;
  return { ...rest, on, ...(note !== undefined ? { note } : {}) } as unknown as T;
};
level.room.lamps = level.room.lamps.map((l) => (LAMPS_ON[l.id] ? withOn(l, LAMPS_ON[l.id]) : l));
for (const id of Object.keys(LAMPS_ON)) if (!level.room.lamps.some((l) => l.id === id)) throw new Error(`no lamp ${id}`);
level.room.openings = level.room.openings.map((o) => (o.id === "side-oculus" ? withOn(o, "side-chamber") : o));

// The same boxes after (props add none).
const after = boxesOf(level, LEVEL_SPECIALS).boxes;
if (after.length !== before.length) throw new Error("the boxes changed");
after.forEach((b, i) => {
  const a = before[i];
  if (![b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every((v, k) => Object.is(v, [a.min.x, a.min.y, a.min.z, a.max.x, a.max.y, a.max.z][k])) || b.kind !== a.kind || !!b.refuse !== !!a.refuse)
    throw new Error(`box ${i} changed`);
});
// The props read back as the code's, every number the same.
const back = JSON.parse(levelText(level)) as LevelFile;
const same = (a: unknown, b: unknown): boolean =>
  typeof a === "number" ? Object.is(a, b) : Array.isArray(a) ? Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i])) : a && typeof a === "object" ? !!b && typeof b === "object" && Object.keys(a).length === Object.keys(b as object).length && Object.keys(a).every((k) => same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])) : a === b;
const readProps = back.pieces.filter((p) => p.kit === "prop").map((p) => {
  const { on, ...rest } = (p as KitPiece).params as Record<string, unknown>;
  void on;
  return rest;
});
code.forEach((p, i) => {
  if (!same(JSON.parse(JSON.stringify(p)), readProps[i]) || !same(p.at, readProps[i].at)) throw new Error(`prop ${i} reads back different`);
});
level.note =
  "The cistern hall, dumped from world.ts (cisternFromCode) by tools/levelDump.ts, then factored into kit pieces (walls with bays, pilasters, the pierced roof, the gallery, the arcades…) by tools/levelKits.ts: each expands to exactly the boxes it was built from. Its props (the jars, the columns' drums, the fallen stones) are prop pieces, from the code's list by tools/levelProps.ts. The game builds it from this file (world.ts CISTERN_ROOM). Metres, y up, +z south, yaw 0 facing -z.";
const text = levelText(level);
fs.writeFileSync(file, text);
console.log(`${props.length} prop pieces added, ${Object.keys(LAMPS_ON).length} lamps and the side oculus given what they're on; ${level.pieces.length} pieces, ${after.length} boxes, the same. Wrote ${file} (${text.length} bytes).`);
