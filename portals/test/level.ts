// Levels, M1 and M4: the cistern built from its level file (levels/cistern.level.json) is the cistern as it was written in code
// (world.ts cisternFromCode()): the same boxes in the same order (count, every number exactly, kind and portal flags),
// the same room settings, and the file's spots equal to CISTERN. Also: the file reads and writes back byte for byte.
// Build: npx esbuild test/level.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/level.cjs && node test/level.cjs
import * as fs from "fs";
import * as path from "path";
import { CISTERN, CISTERN_ROOM, cisternFromCode, LEVEL_SPECIALS, type Box, type Room } from "../src/29-portal/world";
import { boxesOf, levelProblem, levelText, roomFromLevel, type LevelFile } from "../src/ours/level";
import { isKit, moveKit, type KitPiece } from "../src/ours/kits";
import { propsFromCode, puddlesFromCode } from "../src/ours/propsFromCode";
import { applyLevelLive, dressOf, dressRun, livePuddles, liveProps, LIVE } from "../src/ours/levelLive";
import { CISTERN_VIEWS } from "../src/29-portal/cistern";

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

// M4: kit pieces. Each expands to its own run of boxes; moving one moves only its boxes; a wall follows its pilasters;
// the side chamber moves as a whole.
{
  const kits = level.pieces.filter(isKit).filter((p) => p.kit !== "prop"); // (props are no boxes: M7, below)
  check(kits.length > 0 && kits.every((p) => owner.includes(p.id)), "kit pieces expand to boxes", `${kits.length} kit pieces (${[...new Set(kits.map((p) => p.kit))].join(", ")}), ${level.pieces.filter((p) => p.kit === "box").length} raw boxes`);
  const changedBy = (edit: (l: LevelFile) => void) => {
    const l = JSON.parse(text) as LevelFile;
    edit(l);
    const r = boxesOf(l, LEVEL_SPECIALS);
    const ids = new Set<string>();
    let n = 0;
    r.boxes.forEach((b, i) => {
      if (i < old.boxes.length && boxDiff(b, old.boxes[i])) (n++, ids.add(r.owner[i]));
    });
    return { n, ids: [...ids].sort().join(", "), count: r.boxes.length };
  };
  const kp = (l: LevelFile, id: string) => l.pieces.find((p) => p.id === id) as KitPiece;
  const a = changedBy((l) => moveKit(kp(l, "arcade-w"), [0.5, 0, 0.25]));
  check(a.ids === "arcade-w" && a.n === 8, "moving the west arcade moves only its 8 boxes", `${a.n} boxes of ${a.ids}`);
  const g = changedBy((l) => moveKit(kp(l, "gallery"), [0, 0.3, 0]));
  check(g.ids === "gallery" && g.n === 33, "moving the gallery up moves only its 33 boxes", `${g.n} boxes of ${g.ids}`);
  const w = changedBy((l) => moveKit(kp(l, "pilasters-w"), [0, 0, 0.5]));
  check(w.ids === "pilasters-w, wall-w" && w.count === 308, "moving the west pilasters re-cuts the west wall's bays round them, nothing else", `${w.n} boxes of ${w.ids}`);
  const sc = changedBy((l) => {
    const p = l.pieces.find((x) => x.id === "side-chamber") as unknown as { params: { centre: number[] } };
    p.params.centre = [p.params.centre[0] + 1, p.params.centre[1]];
  });
  check(sc.ids === "side-chamber" && sc.count === 308, "moving the side chamber 1 m east moves only its own boxes", `${sc.n} boxes of ${sc.ids}`);
  const dup = changedBy((l) => {
    const c = JSON.parse(JSON.stringify(kp(l, "arcade-w"))) as KitPiece;
    c.id = "arcade-copy";
    moveKit(c, [3, 0, 0]);
    l.pieces.push(c);
  });
  check(dup.n === 0 && dup.count === 316, "a duplicated arcade adds its boxes after the rest, every box before it the same", `${dup.count} boxes`);
}

// M7: the props are prop pieces, each the code's own (every number the same double, in order); the dressing runs as it
// did for the shipped level, is left out for a bare piece (drawing the same random numbers), and follows a moved wall.
{
  const same = (a: unknown, b: unknown): boolean =>
    typeof a === "number" ? Object.is(a, b) : Array.isArray(a) ? Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i])) : a && typeof a === "object" ? !!b && typeof b === "object" && Object.keys(a).filter((k) => (a as Record<string, unknown>)[k] !== undefined).length === Object.keys(b as object).length && Object.keys(b as object).every((k) => same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])) : a === b;
  const code = propsFromCode();
  const file = liveProps().map((p) => {
    const { on, ...rest } = p.params as Record<string, unknown>;
    void on;
    return rest;
  });
  const bad = code.findIndex((p, i) => !same(p, file[i]));
  check(file.length === code.length && bad < 0, "the file's prop pieces are the code's props, in order, every number the same", bad < 0 ? `${file.length} props` : `prop ${bad}: ${JSON.stringify(file[bad])} vs ${JSON.stringify(code[bad])}`);
  check(same(livePuddles(), puddlesFromCode()), "the file's puddles are the code's, in order", `${livePuddles().length} puddles`);
  check(LIVE.level === (level as unknown) || JSON.stringify(LIVE.level) === JSON.stringify(level), "the game's live level is the shipped file");
  const d0 = dressOf(["wall-w"], "x");
  check(d0.on && d0.shift === null, "shipped: every run of dressing as the code placed it");
  const rng = (seed: number) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0), seed / 4294967296);
  const grow = (l: LevelFile) => {
    applyLevelLive(l);
    const r = rng(7), a: { x: number; y: number; z: number }[] = [], b: { x: number; y: number; z: number }[] = [];
    dressRun(["wall-w"], "x", [a], () => { for (let i = 0; i < 5; i++) a.push({ x: -11 + r(), y: 0.7, z: r() }); });
    dressRun(["gallery"], "", [b], () => { for (let i = 0; i < 3; i++) b.push({ x: r(), y: 4.4, z: -9 + r() }); });
    return { a, b };
  };
  const copy = () => JSON.parse(text) as LevelFile;
  const base = grow(copy());
  const bare = grow(((l) => ((l.pieces.find((p) => p.id === "wall-w") as KitPiece).dress = false, l))(copy()));
  check(bare.a.length === 0 && same(bare.b, base.b), "a bare wall loses its growth, and what grows after it is the same", `${bare.a.length} on the wall, ${bare.b.length} on the gallery`);
  const moved = grow(((l) => (moveKit(l.pieces.find((p) => p.id === "wall-w") as KitPiece, [-0.5, 0, 0]), l))(copy()));
  check(moved.a.every((p, i) => Math.abs(p.x - (base.a[i].x - 0.5)) < 1e-9 && p.z === base.a[i].z) && same(moved.b, base.b), "moved half a metre out, the wall's growth goes with it", `x ${base.a[0].x.toFixed(3)} -> ${moved.a[0].x.toFixed(3)}`);
  applyLevelLive(level);
  LIVE.level = level;
}

// Levels M6/M9: the level's views are the code's (cistern.ts CISTERN_VIEWS); the door loop's link names the doorways
// CISTERN has (the game reads them through it, ours/levelStory.ts) and the slab piece; its one trigger is the weird line
// exactly as doorLoop.ts had it in code (slab shut, within 20 s, looking out through the entry, 450 ms, its mix).
{
  const views = JSON.parse(JSON.stringify(CISTERN_VIEWS));
  check(deepDiff(level.views, views) === null, "the file's views are CISTERN_VIEWS", deepDiff(level.views, views) ?? `${views.length} views`);
  const link = (level.links ?? []).find((k) => k.kind === "seamless-pair") as { top?: string; bottom?: string; slab?: string; wait?: number; close?: number } | undefined;
  const C = CISTERN as unknown as Record<string, unknown>;
  check(!!link && link.top === "exit" && link.bottom === "entry" && !!C.exit && !!C.entry && level.pieces.some((p) => p.id === link.slab && (p as { tag?: string }).tag === "entryDoor") && link.wait === undefined && link.close === undefined, "the door loop's link: exit into entry, the slab the entryDoor piece, the code's timing", JSON.stringify(link)?.slice(0, 120));
  const weird = (level.triggers ?? []).find((t) => t.id === "t-weird");
  const want = { id: "t-weird", after: "door-loop:closed", within: 20, look: { toward: "entry", dot: 0.6 }, once: "loop", do: [{ say: "weird", delay: 0.45, gain: 0.6, wet: 0.08, duckFor: 3 }] };
  const got = weird && { id: weird.id, after: weird.after, within: weird.within, look: weird.look, once: weird.once, do: weird.do };
  check(deepDiff(got, want) === null && (level.triggers ?? []).length === 1 && Math.round(0.45 * 1000) === 0.45 * 1000, "the one trigger is the weird line as it was in code", deepDiff(got, want) ?? "t-weird");
}

console.log(`\n${fails ? fails + " failed" : "all passed"}`);
process.exit(fails ? 1 : 0);
