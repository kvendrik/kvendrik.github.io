// The studio without a browser (LEVELS.md "The studio"): the level registry (levels/index.json and the files it lists),
// the style (a level's look, light, air and sound follow its `style`, the cistern's content what it holds), New level's
// templates (each loads, has where you start, a way in and a way out, builds, and plays: a body stands at its start and
// walks out of its exit doorway by the game's own walking), the blockout tools (draw a room, push a wall, cut a doorway,
// duplicate ×N, mirror, align, distribute, snap), the store's guard (the start and the ways in and out never go), the
// movement overlays and the budget, and putting a level in the game's slot and the cistern back leaving the cistern as
// it was.
// Build: npx esbuild test/studio.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/studio.cjs && node test/studio.cjs
import * as fs from "fs";
import * as path from "path";
import { CISTERN, CISTERN_ROOM, LEVEL_SPECIALS, room, styleOf } from "../src/29-portal/world";
import { boxesOf, levelProblem, levelText, roomFromLevel, type LevelFile } from "../src/ours/level";
import { fillRoom, LIVE, levelHas } from "../src/ours/levelLive";
import { bundledLevel, entryFor, indexText, LEVEL_INDEX, levelFromAddress, startLevelId } from "../src/ours/levels";
import { idFrom, idProblem, keptIds, makeLevel, mandatoryProblem, TEMPLATES } from "../src/levels/templates";
import { align, boundsIn, cutDoorway, distribute, drawRoom, duplicateN, mirrorCopy, pushFace, snapProp } from "../src/levels/blockout";
import { arcFrom, BUDGET, budgetOf, flatJumps, flingSpeed, JUMP_UP } from "../src/levels/metrics";
import { DT, makeBody, RUN, WALK } from "../src/levels/simBody";
import * as L from "../src/levels/store";

// (the game puts a level in its slot with levelSlot.ts putLevel: fillRoom, then the spots and door loop of levelStory.ts,
// which brings the renderer's post stack with it and does not build for node; fillRoom is the room and the spots)
const putLevel = fillRoom;

let fails = 0;
const check = (ok: boolean, what: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${detail ? "  — " + detail : ""}`);
  if (!ok) fails++;
};
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const root = path.resolve(__dirname, "..");
const cistern = clone(bundledLevel("cistern")!) as LevelFile;

// ---- the registry
const indexRaw = fs.readFileSync(path.join(root, "levels", "index.json"), "utf8");
check(LEVEL_INDEX.start === "cistern" && startLevelId() === "cistern", "the index's start level is the cistern");
check(indexText(LEVEL_INDEX) === indexRaw, "levels/index.json is in the writer's form (one level a line)");
for (const e of LEVEL_INDEX.levels) {
  const l = bundledLevel(e.id);
  check(!!l && l.id === e.id && (l.style ?? l.room.name) === e.style && !levelProblem(l), `index: ${e.id} has its file, the same id and style`, `${e.style}, ${e.stage}${e.hidden ? ", hidden" : ""}`);
  check(fs.existsSync(path.join(root, "levels", `${e.id}.level.json`)), `index: levels/${e.id}.level.json is there`);
}
check(levelFromAddress("?level=cistern") === null && levelFromAddress("") === null && levelFromAddress("?level=nope") === null, "?level=: the start level, none, or an unknown id all play the cistern as always");
check(cistern.style === "cistern" && levelText(cistern) === fs.readFileSync(path.join(root, "levels", "cistern.level.json"), "utf8"), "the cistern's file says its style, and round-trips byte for byte");
check(roomFromLevel(cistern, LEVEL_SPECIALS).style === "cistern" && styleOf(CISTERN_ROOM) === "cistern", "its room carries the style (room.style), the game's slot too");
const lv = levelHas(cistern);
check(lv.side && lv.loop && lv.slab && lv.lure, "the cistern holds its content: the side chamber, the door loop, the slab, the lure", JSON.stringify(lv));

// ---- the slot: another level in, the cistern back, and the cistern is as it was
const before = JSON.stringify({ c: CISTERN, r: { ...CISTERN_ROOM, boxes: CISTERN_ROOM.boxes.length } });
const boxesBefore = JSON.stringify(CISTERN_ROOM.boxes.map((b) => [b.min, b.max, b.kind, !!b.refuse]));

// ---- New level: each template
const taken = LEVEL_INDEX.levels.map((e) => e.id);
check(idProblem("cistern", taken) !== null && idProblem("hall", taken) !== null && idProblem("Bad Id", taken) !== null && idProblem("stair-two", taken) === null, "ids: taken, a room's name, not lower case: refused; a fresh one fine");
check(idFrom("The Stair Hall!") === "the-stair-hall" && idFrom("2nd floor") === "l-2nd-floor", "an id from a name", idFrom("The Stair Hall!"));
const made: Record<string, LevelFile> = {};
for (const t of TEMPLATES) {
  const id = `t-${t.id}`;
  const l = makeLevel(t.id, id, `Test ${t.label}`, "cistern", t.id === "copy" ? cistern : undefined);
  made[t.id] = l;
  check(!levelProblem(l) && l.id === id && l.room.name === id && l.style === "cistern" && l.stage === "Blockout", `${t.label}: a level file, its id, the style, stage Blockout`, levelProblem(l) ?? "");
  check(!mandatoryProblem(l), `${t.label}: where you start, the way in and the way out`, mandatoryProblem(l) ?? `exit ${l.spots?.exit?.pos}`);
  check(levelText(JSON.parse(levelText(l))) === levelText(l), `${t.label}: written and read back, the same bytes`);
  let n = 0;
  try {
    n = boxesOf(l, LEVEL_SPECIALS).boxes.length;
  } catch (e) {
    check(false, `${t.label}: builds`, (e as Error).message);
  }
  check(n > 0, `${t.label}: builds`, `${l.pieces.length} pieces, ${n} boxes, kept: ${keptIds(l).join(", ")}`);
  check(keptIds(l).length >= 1, `${t.label}: its doorway's stair is kept (can't be deleted)`);
  // in the game's slot
  putLevel(l);
  check(CISTERN_ROOM.name === id && styleOf(CISTERN_ROOM) === "cistern" && CISTERN_ROOM.boxes.length === n && LIVE.level?.id === id, `${t.label}: in the game's slot, the style's look`, `${CISTERN_ROOM.boxes.length} boxes`);
  const has = levelHas();
  if (t.id !== "copy") check(!has.side && !has.loop && !has.slab && !has.lure, `${t.label}: none of the cistern's own content (no side chamber, door loop, slab, lure)`, JSON.stringify(has));
  // it plays: stand at the start, settle, then walk to the exit doorway and through it
  room.current = CISTERN_ROOM;
  const b = makeBody({ tracing: false });
  const s = l.room.start.feet;
  b.state.feet.set(s[0], s[1] + 0.05, s[2]);
  b.settle();
  const stood = b.state.grounded && Math.abs(b.state.feet.y - s[1]) < 0.06;
  check(stood, `${t.label}: you stand at the start`, b.where().join(", "));
  if (t.id !== "copy") {
    // (toward a point 3 m out past the exit doorway)
    const d = l.spots!.exit!;
    const ex = (d.pos as number[]).map((v, i) => v + 3 * (d.normal as number[])[i]);
    let out = false, low = Infinity;
    b.run(8, () => ({ ahead: 1, yaw: Math.atan2(-(ex[0] - b.state.feet.x), -(ex[2] - b.state.feet.z)) }), () => {
      low = Math.min(low, b.state.feet.y);
      return (out = b.state.feet.z < (d.pos as number[])[2] - 1.2);
    });
    check(out && low > s[1] - 0.5, `${t.label}: you walk out of the exit doorway (the game's walking)`, `${b.where().join(", ")}, lowest ${low.toFixed(2)}`);
  }
}
putLevel(cistern);
const after = JSON.stringify({ c: CISTERN, r: { ...CISTERN_ROOM, boxes: CISTERN_ROOM.boxes.length } });
check(after === before && JSON.stringify(CISTERN_ROOM.boxes.map((b) => [b.min, b.max, b.kind, !!b.refuse])) === boxesBefore, "the cistern back in the slot: its room and spots exactly as before", after === before ? "" : "differs");

// ---- the blockout tools, on Blank
{
  const l = clone(made.blank);
  const g = drawRoom(l, { x0: -4, z0: -6, x1: 4, z1: 2 });
  const mine = l.pieces.filter((p) => p.group === g);
  check(g === "room-1" && mine.length >= 5 && !mine.some((p) => p.id === `${g}-floor`), "Draw room on Blank: walls and roof from the style's kit, no floor of its own (Blank's floor is under it)", mine.map((p) => p.id).join(", "));
  const bounds = boundsIn(l);
  const e0 = bounds.get(`${g}-wall-e`)!;
  check(!!e0, "its east wall", JSON.stringify(e0));
  const n0 = l.pieces.length;
  check(pushFace(l, `${g}-wall-e`, "+x", 2) === null, "push the east wall out 2 m");
  const e1 = boundsIn(l).get(`${g}-wall-e`)!;
  const roof = boundsIn(l).get(`${g}-roof`);
  check(Math.abs(e1.min[0] - e0.min[0] - 2) < 1e-6 && (!roof || roof.max[0] >= e1.min[0]), "the wall moved out 2 m, the roof went with it", `${e0.min[0]} → ${e1.min[0]}, roof to ${roof?.max[0]}`);
  check(pushFace(l, `${g}-wall-e`, "-x", 1) === null && Math.abs(boundsIn(l).get(`${g}-wall-e`)!.min[0] - e0.min[0] - 1) < 1e-6, "and pulled back 1 m");
  check(!!boxesOf(l, LEVEL_SPECIALS).boxes.length, "it builds");
  const w = boundsIn(l).get(`${g}-wall-s`)!;
  check(cutDoorway(l, `${g}-wall-s`, [0, w.min[1], w.max[2]]) === null && l.pieces.length > n0, "cut a doorway in the south wall", l.pieces.filter((p) => p.id.startsWith(`${g}-wall-s`)).map((p) => p.id).join(", "));
  // walk in through it: from the south, at the doorway, north
  putLevel(l);
  room.current = CISTERN_ROOM;
  const b = makeBody({ tracing: false });
  b.state.feet.set(0, 0.05, w.max[2] + 2);
  b.settle();
  b.run(2, () => ({ ahead: 1, yaw: 0 }));
  check(b.state.feet.z < w.min[2] - 1, "you walk in through the doorway cut", b.where().join(", "));
  check(cutDoorway(l, `${g}-wall-n`, [20, 0, -6], { width: 50 }) !== null, "a doorway wider than the wall: refused");
  // a box: duplicate ×3, mirror, align, distribute
  l.pieces.push({ id: "box-1", group: "blocks", kit: "box", kind: "block", min: [5, 0, 5], max: [6, 1, 6] } as LevelFile["pieces"][number]);
  const copies = duplicateN(l, ["box-1"], 3, [2, 0, 0]);
  const xs = copies.map((id) => (l.pieces.find((p) => p.id === id) as { min: number[] }).min[0]);
  check(copies.length === 3 && xs.join() === "7,9,11", "duplicate ×3, 2 m apart", `${copies.join(", ")} at x ${xs.join(", ")}`);
  const m = mirrorCopy(l, ["box-1"], 0, 0);
  const mm = l.pieces.find((p) => p.id === m.made[0]) as { min: number[]; max: number[] };
  check(m.made.length === 1 && mm.min[0] === -6 && mm.max[0] === -5, "mirror across x = 0", JSON.stringify(mm));
  align(l, ["box-1", copies[0]], 1, "max");
  distribute(l, ["box-1", copies[0], copies[2]], 0);
  const mid = (id: string) => { const p = l.pieces.find((q) => q.id === id) as { min: number[]; max: number[] }; return (p.min[0] + p.max[0]) / 2; };
  check(Math.abs(mid(copies[0]) - (mid("box-1") + mid(copies[2])) / 2) < 1e-6, "distribute: the middle one halfway");
  check(!levelProblem(l) && !mandatoryProblem(l) && levelText(JSON.parse(levelText(l))) === levelText(l), "after all that: still a level, its start and ways in and out, the same bytes read back");
}
// snap: a prop dropped from up high lands on the floor under it
{
  const l = clone(made.room);
  l.pieces.push({ id: "prop-1", group: "props", kit: "prop", params: { at: [1, 3, 1], model: "urn" } } as unknown as LevelFile["pieces"][number]);
  check(snapProp(l, "prop-1") === null && ((l.pieces.find((p) => p.id === "prop-1") as { params: { at: number[] } }).params.at[1] === 0), "snap a prop: onto the floor under it");
}

// ---- the store's guard (the cistern open, as the page opens it): the start and the ways in and out never go
{
  const kept = keptIds(L.S.level);
  check(kept.length === 2, "the cistern: its two doorway stairs are kept", kept.join(", "));
  const t0 = L.text();
  L.edit((l) => void delete (l.spots as Record<string, unknown>).exit);
  check(L.text() === t0 && /way out/.test(L.S.message), "deleting the way out: refused, said why", L.S.message);
  L.select(kept[0]);
  L.remove();
  check(L.text() === t0, "deleting a doorway's stair: refused", L.S.message);
  L.edit((l) => void ((l.spots as { exit: { pos: number[] } }).exit.pos = [7.8, 4.4, -11.5]));
  check(L.text() !== t0, "moving the way out: fine");
  L.undo();
  check(L.text() === t0, "undone");
  check(entryFor(made.blank).hidden === true && entryFor(made.blank).stage === "Blockout", "a new level's index line: hidden, Blockout", JSON.stringify(entryFor(made.blank)));
}

// ---- the movement overlays: the game's own walking
{
  putLevel(made.blank);
  room.current = CISTERN_ROOM;
  const f = flatJumps();
  const walk = arcFrom([0, 0, 6], Math.PI / 2, WALK, 6.6, 1, false);
  const run = arcFrom([0, 0, 6], Math.PI / 2, RUN, 6.6, 1, true);
  check(Math.abs(walk.dist - f.walk) < 0.25 && Math.abs(run.dist - f.run) < 0.4, "jump arcs on Blank's floor: as far as the numbers say", `walk ${walk.dist.toFixed(2)} (${f.walk}), run ${run.dist.toFixed(2)} (${f.run})`);
  check(Math.abs(JUMP_UP - 1.61) < 0.01, "a jump lifts the feet 1.61 m", JUMP_UP.toFixed(3));
  const fl = arcFrom([0, 4, 0], Math.PI / 2, flingSpeed(4), 0, 0, false);
  check(fl.land !== null && fl.dist > 5, "a fling out of a portal from a 4 m drop: lands on, past 5 m", `${fl.dist.toFixed(2)} m at ${flingSpeed(4).toFixed(2)} m/s`);
  void DT;
  putLevel(cistern);
}

// ---- the budget: the cistern within it
{
  const b = budgetOf(cistern, CISTERN_ROOM.boxes.length);
  check(b.boxes <= BUDGET.boxes && b.draws <= BUDGET.draws && b.lamps <= BUDGET.lamps && b.props <= BUDGET.props, "the cistern is within the budget", JSON.stringify(b) + " of " + JSON.stringify(BUDGET));
  check(b.draws >= 60 && b.draws <= 80, "its draw calls estimated near the measured 70", String(b.draws));
}

console.log(fails ? `\n${fails} FAILED` : "\nall passed");
process.exit(fails ? 1 : 0);
