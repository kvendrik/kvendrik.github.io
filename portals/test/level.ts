// Levels, M1: the cistern built from its level file (levels/cistern.level.json) is the cistern as it was written in code
// (world.ts cisternFromCode()): the same boxes in the same order (count, every number exactly, kind and portal flags),
// the same room settings, and the file's spots equal to CISTERN. Also: the file reads and writes back byte for byte.
// Build: npx esbuild test/level.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/level.cjs && node test/level.cjs
import * as fs from "fs";
import * as path from "path";
import { CISTERN, CISTERN_ROOM, cisternFromCode, LEVEL_SPECIALS, type Box, type Room } from "../src/29-portal/world";
import { boxesOf, levelProblem, levelText, roomFromLevel, type LevelFile } from "../src/ours/level";

let fails = 0;
const check = (ok: boolean, what: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${detail ? "  — " + detail : ""}`);
  if (!ok) fails++;
};
// Exactly the same double, -0 and 0 told apart.
const same = (a: number, b: number) => Object.is(a, b);
const KEYS = ["min", "max", "kind", "refuse", "floorAt", "seeThrough", "tag"];
function boxDiff(a: Box, b: Box): string | null {
  const ka = Object.keys(a).sort().join(), kb = Object.keys(b).sort().join();
  if (ka !== kb) return `keys ${ka} vs ${kb}`;
  for (const k of Object.keys(a)) if (!KEYS.includes(k)) return `unknown key ${k}`;
  for (const k of ["min", "max"] as const) for (const c of ["x", "y", "z"] as const) if (!same(a[k][c], b[k][c])) return `${k}.${c} ${a[k][c]} vs ${b[k][c]}`;
  if (a.kind !== b.kind) return `kind ${a.kind} vs ${b.kind}`;
  if (a.refuse !== b.refuse) return `refuse ${a.refuse} vs ${b.refuse}`;
  if (a.floorAt !== b.floorAt) return `floorAt ${a.floorAt} vs ${b.floorAt}`;
  if (a.seeThrough !== b.seeThrough) return `seeThrough ${a.seeThrough} vs ${b.seeThrough}`;
  if (a.tag !== b.tag) return `tag ${a.tag} vs ${b.tag}`;
  return null;
}
// A room as plain data (vectors as arrays), every number kept exactly (JSON would lose -0).
function plain(v: unknown): unknown {
  if (v && typeof v === "object" && "isVector3" in (v as object)) {
    const p = v as { x: number; y: number; z: number };
    return { v3: [p.x, p.y, p.z] };
  }
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]));
  return v;
}
function deepDiff(a: unknown, b: unknown, at = ""): string | null {
  if (typeof a === "number" && typeof b === "number") return same(a, b) ? null : `${at}: ${a} vs ${b}`;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return `${at}: length ${a.length} vs ${b.length}`;
    for (let i = 0; i < a.length; i++) {
      const d = deepDiff(a[i], b[i], `${at}[${i}]`);
      if (d) return d;
    }
    return null;
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const ka = Object.keys(a).sort(), kb = Object.keys(b).sort();
    if (ka.join() !== kb.join()) return `${at}: keys {${ka}} vs {${kb}}`;
    for (const k of ka) {
      const d = deepDiff((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${at}.${k}`);
      if (d) return d;
    }
    return null;
  }
  return a === b ? null : `${at}: ${String(a)} vs ${String(b)}`;
}

const file = path.resolve(__dirname, "../levels/cistern.level.json");
const text = fs.readFileSync(file, "utf8");
const level = JSON.parse(text) as LevelFile;
const old = cisternFromCode();

check(levelProblem(level) === null, "the file is a level", levelProblem(level) ?? `${level.pieces.length} pieces`);
check(levelText(level) === text, "written again, the file is the same bytes", `${text.length} bytes`);

// The boxes, one by one.
const built = roomFromLevel(level, LEVEL_SPECIALS);
check(built.boxes.length === old.boxes.length, "the same number of boxes", `${built.boxes.length} from the file, ${old.boxes.length} in code`);
let firstDiff = "";
let diffs = 0;
const { owner } = boxesOf(level, LEVEL_SPECIALS);
for (let i = 0; i < Math.min(built.boxes.length, old.boxes.length); i++) {
  const d = boxDiff(built.boxes[i], old.boxes[i]);
  if (d) {
    diffs++;
    firstDiff ||= `box ${i} (${owner[i]}): ${d}`;
  }
}
check(diffs === 0, "every box the same: min, max, kind, refuse, floorAt, seeThrough, tag, in the same order", diffs ? `${diffs} differ; first ${firstDiff}` : "308 of 308");
const flags = (r: Room) => ({
  refuse: r.boxes.filter((b) => b.refuse).length,
  floorAt: r.boxes.filter((b) => b.floorAt !== undefined).length,
  seeThrough: r.boxes.filter((b) => b.seeThrough).length,
  tag: r.boxes.filter((b) => b.tag).map((b) => b.tag).join()
});
check(deepDiff(flags(built), flags(old)) === null, "the same portal flags", JSON.stringify(flags(built)));
const kinds = (r: Room) => Object.entries(r.boxes.reduce((m, b) => ((m[b.kind] = (m[b.kind] ?? 0) + 1), m), {} as Record<string, number>)).sort().map(([k, n]) => `${k} ${n}`).join(", ");
check(kinds(built) === kinds(old), "the same kinds", kinds(built));

// The rest of the room.
const rest = (r: Room) => plain({ ...r, boxes: undefined });
check(deepDiff(rest(built), rest(old)) === null, "the same room settings (sun, fill, bounce, lamps, sky, shafts, air, openings, start, inside…)", deepDiff(rest(built), rest(old)) ?? `${built.lamps.length} lamps, ${built.openings.length} openings`);
// What the game uses is the one built from the file.
check(deepDiff(plain(CISTERN_ROOM), plain(old)) === null, "the game's CISTERN_ROOM is the code's cistern", "world.ts builds it from the file");
// The spots in the file are CISTERN (read-only in M1: the game reads CISTERN from code).
check(deepDiff(level.spots, JSON.parse(JSON.stringify(CISTERN))) === null, "the file's spots are CISTERN", deepDiff(level.spots, JSON.parse(JSON.stringify(CISTERN))) ?? `${Object.keys(CISTERN).length} spots`);

// A moved piece moves only its own box.
{
  const moved = JSON.parse(text) as LevelFile;
  const p = moved.pieces.find((x) => x.id === "block")!;
  if (p.kit === "box") (p.min[0] += 0.5), (p.max[0] += 0.5);
  const r = roomFromLevel(moved, LEVEL_SPECIALS);
  const changed = r.boxes.map((b, i) => boxDiff(b, old.boxes[i])).filter(Boolean).length;
  check(changed === 1, "moving one piece changes one box", `${changed} changed`);
}

console.log(`\n${fails ? fails + " failed" : "all passed"}`);
process.exit(fails ? 1 : 0);
