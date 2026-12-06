// Levels, M1: dumps the cistern as it was written in code (world.ts cisternFromCode(), CISTERN) to its level file,
// levels/cistern.level.json, one raw box piece per box with a stable id from the part of the code that made it, the
// side chamber as one special piece, the room's settings and the named spots. Run once to make the file; after that
// the file is the level (edit it on the Levels page) and this is its record of where it came from.
// Build: npx esbuild tools/levelDump.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/levelDump.cjs && node tools/levelDump.cjs
import * as fs from "fs";
import * as path from "path";
import { CISTERN, cisternFromCode, LEVEL_SPECIALS, type Box } from "../src/29-portal/world";
import { LEVEL_FORMAT, LEVEL_VERSION, levelText, type LevelFile, type Piece, type V3 } from "../src/ours/level";

const room = cisternFromCode();
const B = room.boxes;
const { x: X, z: Z } = CISTERN.hall;
const eps = 1e-6;
const v = (a: { x: number; y: number; z: number }): V3 => [a.x, a.y, a.z];

// How many boxes the side chamber's code adds.
const sideCount = (() => {
  const l: Box[] = [];
  LEVEL_SPECIALS["side-chamber"](l, { id: "side-chamber", kit: "special:side-chamber" });
  return l.length;
})();
// The code's sections, in order, from the end: what follows the walls (world.ts, cisternFromCode()).
const piers = CISTERN.piers;
const eastCaps = piers.filter((c) => !(c < CISTERN.ledgeFrom)).length;
const TAIL = 1 /* slab */ + 2 + 2 * 8 + 8 + 6 + 1 /* gallery */ + 1 /* block */ + (8 + 8 + eastCaps) /* arcades */ + 2 /* ledge */ + 8 /* shrine */ + 3 /* beams */ + 6; /* skirting */
const OUT = 18; // outside(): sill, 12 steps, the ground, 4 cheek walls
const PIL = 3 * (3 + 3 + 4 + 3) + 4; // pilasters and the cornice
const wallsEnd = B.length - TAIL - sideCount - 2 * OUT - PIL;
const firstPilaster = B[wallsEnd];
if (!(firstPilaster.kind === "accent" && firstPilaster.min.x === -X && firstPilaster.max.x === -X + 0.3)) throw new Error("sections out of step: the first pilaster isn't where it was");

const ids: string[] = [];
const groups: string[] = [];
const put = (id: string, group: string) => {
  ids.push(id);
  groups.push(group);
};
// Floor, roof, walls (split into bays and the band under the cornice).
const count: Record<string, number> = {};
const next = (k: string) => (count[k] = (count[k] ?? 0) + 1);
for (let i = 0; i < wallsEnd; i++) {
  const b = B[i];
  if (i === 0) put("floor", "shell");
  else if (b.min.y >= CISTERN.roof - eps) put(`roof-${next("roof")}`, "shell");
  else {
    const side = b.max.x <= -X + eps ? "w" : b.min.x >= X - eps ? "e" : b.min.z >= Z - eps ? "s" : b.max.z <= -Z + eps ? "n" : null;
    if (!side) throw new Error("a wall box on no side: " + i);
    put(`wall-${side}-${next("wall-" + side)}`, "walls");
  }
}
for (const [side, n] of [["w", 3], ["e", 3], ["s", 4], ["n", 3]] as const)
  for (let i = 1; i <= n; i++) for (const part of ["", "-base", "-cap"]) put(`pilaster-${side}-${i}${part}`, "walls");
for (const side of ["w", "e", "s", "n"]) put(`cornice-${side}`, "walls");
for (const d of ["exit", "entry"]) {
  put(`${d}-sill`, "doorways");
  for (let i = 1; i <= 12; i++) put(`${d}-step-${i}`, "doorways");
  put(`${d}-ground`, "doorways");
  for (const s of ["w", "e"]) for (const part of ["low", "high"]) put(`${d}-cheek-${s}-${part}`, "doorways");
}
const sideAt = ids.length;
put("side-chamber", "side-chamber");
put("entry-slab", "doorways");
put("gallery-deck", "gallery");
put("gallery-lip", "gallery");
for (let i = 1; i <= 8; i++) put(`gallery-pier-${i}`, "gallery"), put(`gallery-pier-${i}-base`, "gallery");
for (let i = 1; i <= 8; i++) put(`gallery-lintel-${i}`, "gallery");
for (let i = 1; i <= 6; i++) put(`gallery-beam-${i}`, "gallery");
put("gallery-parapet", "gallery");
put("block", "floor");
for (const s of [-1, 1])
  piers.forEach((c, i) => {
    const side = s < 0 ? "w" : "e";
    put(`arcade-${side}-${i + 1}`, "arcades");
    put(`arcade-${side}-${i + 1}-base`, "arcades");
    if (!(s < 0 || c < CISTERN.ledgeFrom)) put(`arcade-${side}-${i + 1}-cap`, "arcades");
  });
put("ledge-lintel", "arcades");
put("ledge-roof", "arcades");
put("shrine-balcony", "shrine");
for (let i = 1; i <= 3; i++) put(`shrine-corbel-${i}`, "shrine");
put("shrine-parapet-e", "shrine");
put("shrine-parapet-n", "shrine");
put("shrine-parapet-s", "shrine");
put("shrine-plinth", "shrine");
for (let i = 1; i <= 3; i++) put(`beam-${i}`, "arcades");
for (const s of ["skirt-w", "skirt-e-1", "skirt-e-2", "skirt-n", "skirt-s-1", "skirt-s-2"]) put(s, "walls");
if (ids.length !== B.length - sideCount + 1) throw new Error(`ids ${ids.length} for ${B.length - sideCount + 1} pieces`);

// The reasons, from the code's comments, kept with what they explain.
const NOTES: Record<string, string> = {
  floor: "Level throughout, cut deep, so a portal in it has depth to fall into.",
  "wall-n-1": "The north wall's foot in two, at the gallery's deck: a portal under the gallery stays under it.",
  block: "User: something that almost lets you jump up. Its top 2.5 m over the floor, just past a jump and a step up (1.61 + 0.36 m); from its top the parapet is out of reach too. Portals take its faces.",
  "entry-slab": "The slab that shuts the entry: drawn and moved by cistern.ts (setEntryDoor), slid sideways into the wall to open; the game makes it solid or passable by its tag. Its face a hair behind the wall's, so shut it reads as wall. Takes a portal while shut (playtest 2).",
  "side-chamber": "User, round 3: a room to the side with the water and the altar, the light on the altar through the ceiling. An octagon off the east wall through a stepped corbel arch; drawn by sideChamber.ts, its solid parts by world.ts sideChamber(). None takes a portal.",
  "gallery-parapet": "No lip along the deck's edge: from the fallen block it would be a foothold up to the parapet.",
  "ledge-roof": "The east aisle's roof behind the lintel: takes a portal (the one block-kind box that does).",
  "beam-1": "Beams across the nave, their ends 10 cm into the piers, not flush with their faces (z-fighting).",
  "skirt-s-1": "By the entry, from inside the pilasters' bases either side of it (user, \"end door\").",
  "exit-sill": "Outside a doorway: the sill-stone, a stair of twelve steps up 2.4 m to the ground beyond, cheek walls either side. None of it takes a portal."
};

const pieces: Piece[] = [];
let bi = 0;
ids.forEach((id, k) => {
  if (k === sideAt) {
    pieces.push({ id, group: groups[k], kit: "special:side-chamber", note: NOTES[id] });
    bi += sideCount;
    return;
  }
  const b = B[bi++];
  const extra = Object.keys(b).filter((x) => !["min", "max", "kind", "refuse", "floorAt", "seeThrough", "tag"].includes(x));
  if (extra.length) throw new Error(`box ${bi - 1} has ${extra}`);
  pieces.push({ id, group: groups[k], kit: "box", kind: b.kind, min: v(b.min), max: v(b.max), refuse: b.refuse || undefined, floorAt: b.floorAt, seeThrough: b.seeThrough || undefined, tag: b.tag, note: NOTES[id] });
});

// The room's settings: the sun's direction as written in code (normalised when built), openings and lamps with ids.
const SUN: V3 = [0.22, 1, 0.34];
const OPENINGS = ["oculus", "collapse", "shrine-hole", "gallery-hole", "light-hole", "side-oculus", "exit"];
const OPEN_NOTES: Record<string, string> = {
  oculus: "The sun comes down through it onto the floor: its light lands on the lure (the hole is the lure's spot moved up the sun to the roof).",
  collapse: "A narrow gap where the roof has fallen in.",
  "light-hole": "User: more light. Its shaft lands at the gallery's foot west of the middle, the darkest part of the room before.",
  "side-oculus": "The side chamber's oculus, given where its beam crosses the roof's height (the pool's reflection looks for the sky there).",
  exit: "The doorway out of the gallery. (The entry is no opening: its slab shuts it, and a shaft of sun through a shut door would show.)"
};
const LAMPS = ["lamp-collapse", "lamp-block", "lamp-gallery", "lamp-altar", "lamp-vault", "lamp-pool"];
const LAMP_NOTES: Record<string, string> = {
  "lamp-collapse": "A little warmth off the floor where the collapse's blade lands.",
  "lamp-block": "Off the third hole's patch, on and round the fallen block (a pace east of it, so its face isn't a hot spot).",
  "lamp-gallery": "The daylight off the gallery's floor by the door (no brazier now: user).",
  "lamp-altar": "In the side chamber: the gold off the lit altar.",
  "lamp-vault": "The shaft's light thrown back up the vault, warm, from below the first course (it was sky blue, and every course read as a blue band).",
  "lamp-pool": "Under the water's surface: it lights the walls round the pool, not the water."
};
if (room.openings.length !== OPENINGS.length || room.lamps.length !== LAMPS.length) throw new Error("openings or lamps changed");
const level: LevelFile = {
  format: LEVEL_FORMAT,
  version: LEVEL_VERSION,
  id: "cistern",
  label: room.label,
  note: "The cistern hall, dumped from world.ts (cisternFromCode) by tools/levelDump.ts: one raw box a piece, ids from the code that made them. The game builds it from this file (world.ts CISTERN_ROOM). Metres, y up, +z south, yaw 0 facing -z.",
  grid: { snap: 0.05, major: 0.5, coarse: 1 },
  room: {
    name: room.name,
    inside: { min: v(room.inside.min), max: v(room.inside.max) },
    start: room.start,
    sun: { dir: SUN, colour: room.sun.colour, intensity: room.sun.intensity, soft: room.sun.soft },
    fill: room.fill,
    bounce: room.bounce,
    lamps: room.lamps.map((l, i) => ({ id: LAMPS[i], ...l, note: LAMP_NOTES[LAMPS[i]] })),
    sconces: room.sconces,
    sky: room.sky,
    shafts: room.shafts,
    air: room.air,
    wind: room.wind,
    exposure: room.exposure,
    shadowReach: room.shadowReach,
    beds: room.beds,
    trees: room.trees,
    openings: room.openings.map((o, i) => ({ id: OPENINGS[i], ...o, note: OPEN_NOTES[OPENINGS[i]] }))
  },
  spots: JSON.parse(JSON.stringify(CISTERN)),
  links: [
    { id: "door-loop", kind: "seamless-pair", top: "exit", bottom: "entry", slab: "entry-slab", note: "The way out (the exit, on the gallery) leads in through the entry; the slab shuts the entry behind you. Read from code (ours/doorLoop.ts, cistern.ts) until M9." }
  ],
  pieces
};
// The sun as written must give the code's direction once normalised.
{
  const n = Math.hypot(...SUN);
  const d = [SUN[0] / n, SUN[1] / n, SUN[2] / n];
  const c = v(room.sun.dir);
  if (d.some((x, i) => Math.abs(x - c[i]) > 1e-12)) throw new Error("the sun's direction isn't (0.22, 1, 0.34)");
}
const file = path.resolve(__dirname, "../levels/cistern.level.json");
fs.writeFileSync(file, levelText(level));
console.log(`wrote ${file}: ${pieces.length} pieces (${B.length} boxes, the side chamber's ${sideCount} in one piece)`);
