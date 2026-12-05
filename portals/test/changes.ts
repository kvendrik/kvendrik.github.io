// Levels, M2/M3: change lists (src/levels/changes.ts), the review loop (src/levels/proposals.ts) and the apply tool
// (tools/applyChanges.ts), without a browser. The round trip (the page's edits → a change list → its text → applied to the
// shipped level gives the same bytes), conflicts (a change whose `from` or `was` no longer matches is flagged and never
// applied), accepting through the store's one edit path (undone like any edit; Accept all is one step), Try it, pins and
// Copy for Claude, every proposal in levels/proposals/ applying cleanly to its level, and the tool's refusal.
// Build: npx esbuild test/changes.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/changes.cjs && node test/changes.cjs
import * as fs from "fs";
import * as path from "path";
import { execFileSync } from "child_process";
import { LEVEL_SPECIALS } from "../src/29-portal/world";
import { boxesOf, isBox, levelText, type BoxPiece, type LevelFile } from "../src/ours/level";
import { applyChange, changesText, diffLevels, levelRev, readChanges, revOf, statusOf, walk, type ChangeList } from "../src/levels/changes";
import * as L from "../src/levels/store";
import * as P from "../src/levels/proposals";

let fails = 0;
const check = (ok: boolean, what: string, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${detail ? "  — " + detail : ""}`);
  if (!ok) fails++;
};
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const box = (id: string, l = L.S.level) => l.pieces.find((p) => p.id === id) as BoxPiece;
const ROOT = path.resolve(__dirname, "..");
const shipped = levelText(L.SHIPPED);

// ---- the format on its own
check(revOf(shipped) === L.rev(shipped) && levelRev(L.SHIPPED) === L.rev(), "rev: the change list's base is the bar's rev", levelRev(L.SHIPPED));
check(diffLevels(L.SHIPPED, L.SHIPPED).length === 0, "no changes between a level and itself");

// The page's edits, then the change list they make.
L.S.cursor = [2, 0.7, 2];
L.addBox(); // box-1, at the end
L.select("block");
L.moveBy([0.5, 0, 0]);
L.setRefuse(true);
L.setBox("block", (p) => void (p.max[1] = 2.95));
const gone = L.SHIPPED.pieces.filter(isBox).find((p) => p.id !== "block" && p.id !== "floor" && !p.tag)!;
L.select(gone.id);
L.remove();
L.edit((l) => void (l.room.exposure = 1.3));
const edited = L.text();
const list: ChangeList = { format: "portals-level-changes", version: 1, level: "cistern", base: levelRev(L.SHIPPED), by: "owner", changes: diffLevels(L.SHIPPED, L.S.level) };
const ops = list.changes.map((c) => c.op + (c.op === "set" ? ":" + (c.piece ?? "") + "." + c.path : ""));
check(ops.includes("add") && ops.includes("remove") && ops.includes("set:block.min.0") && ops.includes("set:block.max.0") && ops.includes("set:block.max.1") && ops.includes("set:block.refuse") && ops.includes("set:.room.exposure"), "the diff: added, removed, moved, sized, the portal flag, a room value", ops.join(" "));
const exp = list.changes.find((c) => c.op === "set" && c.path === "room.exposure");
check(!!exp && exp.op === "set" && exp.from === L.SHIPPED.room.exposure && exp.to === 1.3, "each set carries the old value", JSON.stringify(exp));
const t = changesText(list);
const back = readChanges(t);
check(typeof back !== "string" && JSON.stringify(back) === JSON.stringify(list), "the text reads back to the same list", `${t.split("\n").length} lines, ${t.length} chars`);
check(typeof readChanges("Here you go:\n```json\n" + t + "```\nThanks") !== "string", "read with words and a code fence round it (a chat reply)");
const applied = clone(L.SHIPPED);
const st = list.changes.map((c) => statusOf(applied, c).state);
check(st.every((s) => s === "pending"), "every change pending against the shipped level", st.join(","));
list.changes.forEach((c) => applyChange(applied, c));
check(levelText(applied) === edited, "applied to the shipped level: the edited level, byte for byte", `rev ${levelRev(applied)}`);
check(list.changes.every((c) => statusOf(applied, c).state === "applied"), "and then every change reads as already applied");

// Kit pieces (M4) change through their params: a param path set, diffed, applied, and the level still builds.
const kit = L.SHIPPED.pieces.find((p) => !isBox(p) && Array.isArray((p as { params?: { piers?: unknown } }).params?.piers)) as { id: string; params: { piers: number[] } } | undefined;
if (kit) {
  const k2 = clone(L.SHIPPED);
  const kp = k2.pieces.find((p) => p.id === kit.id) as unknown as { params: { piers: number[] } };
  kp.params.piers[1] = kit.params.piers[1] + 0.5;
  const kd = diffLevels(L.SHIPPED, k2);
  const kc = kd[0];
  check(kd.length === 1 && kc.op === "set" && kc.piece === kit.id && kc.path === "params.piers.1" && kc.from === kit.params.piers[1], "a kit piece's param: one set on its param path", JSON.stringify(kc));
  const k3 = clone(L.SHIPPED);
  applyChange(k3, kc);
  let built = 0;
  try {
    built = boxesOf(k3, LEVEL_SPECIALS).boxes.length;
  } catch (e) {
    built = -1;
  }
  check(levelText(k3) === levelText(k2) && built === boxesOf(L.SHIPPED, LEVEL_SPECIALS).boxes.length, "applied: the same bytes, and it builds the same number of boxes", `${kit.id}: ${built} boxes`);
  const stale = clone(k2);
  check(statusOf(stale, { ...kc, to: 99 } as typeof kc).state === "conflict", "a param set against a moved-on level is a conflict");
} else check(true, "no kit piece with piers in this level (M1 file): param paths not tested");

// Conflicts: what a change expects is not what is there.
const other = clone(L.SHIPPED);
box("block", other).max[1] = 3.05;
const ch1 = list.changes.find((c) => c.op === "set" && c.piece === "block" && c.path === "max.1")!;
const s1 = statusOf(other, ch1);
check(s1.state === "conflict" && s1.now === 3.05, "set: the level moved on since → conflict, with what is there", s1.why);
check(!applyChange(other, ch1) && box("block", other).max[1] === 3.05, "a conflict is never applied");
const rm = list.changes.find((c) => c.op === "remove")!;
const other2 = clone(L.SHIPPED);
box(gone.id, other2).max[0] += 0.1;
check(statusOf(other2, rm).state === "conflict", "remove: the piece changed since → conflict");
const add = list.changes.find((c) => c.op === "add")!;
const other3 = clone(L.SHIPPED);
other3.pieces.push({ ...clone((add as { piece: BoxPiece }).piece), max: [9, 9, 9] });
check(statusOf(other3, add).state === "conflict", "add: a different piece of that id is there → conflict");
check(statusOf(L.SHIPPED, { id: "x", op: "set", piece: "no-such", path: "max.1", from: 1, to: 2 }).state === "conflict", "set on a piece that isn't there → conflict");
const w = walk(other, list.changes);
check(w.status.get(ch1.id)!.state === "conflict" && box("block", w.level).max[1] === 3.05 && w.level.pieces.some((p) => p.id === "box-1"), "walk: the rest applies, the conflict is left", [...w.status.values()].map((s) => s.state).join(","));
check(readChanges(JSON.stringify({ format: "portals-level-changes", version: 2, level: "cistern", changes: [] })) !== null && typeof readChanges("{}") === "string", "a newer or broken list is refused");

// ---- every proposal in levels/proposals/ applies to its level and builds
const PROPS = path.join(ROOT, "levels/proposals");
const files = fs.existsSync(PROPS) ? fs.readdirSync(PROPS).flatMap((d) => fs.readdirSync(path.join(PROPS, d)).filter((f) => f.endsWith(".changes.json")).map((f) => path.join(PROPS, d, f))) : [];
for (const f of files) {
  const p = readChanges(fs.readFileSync(f, "utf8"));
  if (typeof p === "string") {
    check(false, `proposal ${path.relative(ROOT, f)} reads`, p);
    continue;
  }
  const lvl = JSON.parse(fs.readFileSync(path.join(ROOT, "levels", `${p.level}.level.json`), "utf8")) as LevelFile;
  const r = walk(lvl, p.changes);
  const states = [...r.status.values()].map((s) => s.state);
  let boxes = 0, err = "";
  try {
    boxes = boxesOf(r.level, LEVEL_SPECIALS).boxes.length;
  } catch (e) {
    err = (e as Error).message;
  }
  check(!states.includes("conflict") && !err, `proposal ${path.relative(ROOT, f)}: "${p.title}" applies to ${p.level} and builds`, `${states.join(",")}; ${boxes} boxes${err ? "; " + err : ""}${p.base !== levelRev(lvl) ? `; base ${p.base}, file rev ${levelRev(lvl)}` : ""}`);
}
check(files.length > 0, "there is at least one proposal", String(files.length));

// ---- the review loop on the page's store: open, ✓, ✗, Accept all, undo, Try it, conflicts, pins, Copy for Claude
L.reset();
L.readLevel(shipped);
const one = readChanges(fs.readFileSync(path.join(PROPS, "cistern/1.changes.json"), "utf8")) as ChangeList;
check(P.openProposal(one, { kind: "repo", n: "1" }) === null && P.rows().every((r) => r.st.state === "pending" || r.st.state === "note"), "proposal 1 opens, every change open", P.rows().map((r) => r.st.state).join(","));
const top0 = box("block").max[1];
P.accept("ch1");
check(box("block").max[1] === 2.95 && P.rows()[0].st.state === "applied", "✓ ch1: applied through the edit path");
L.undo();
check(box("block").max[1] === top0 && P.rows()[0].st.state === "pending", "undo takes the accept back; the change is open again");
P.reject("ch2");
check(!P.proposed()!.pieces.some((p) => p.id === "drum-1") && P.rows()[1].out === "rejected", "✗ ch2: dropped from what the proposal shows");
P.reject("ch2");
P.tryIt(true);
check(L.trying() && box("block").max[1] === 2.95 && !!L.piece("drum-1") && box("block", L.working()).max[1] === top0, "Try it: shown applied, the working copy untouched");
const before = L.text();
P.tryIt(false);
check(!L.trying() && L.text() !== before && box("block").max[1] === top0, "Try it off: back as it was");
P.tryIt(true);
L.select("floor");
L.setRefuse(false); // any edit ends the try (no change here, but the try ends)
check(!L.trying() && box("block").max[1] === top0, "an edit ends Try it");
P.acceptAll();
check(box("block").max[1] === 2.95 && !!L.piece("drum-1") && P.rows().every((r) => r.st.state === "applied" || r.st.state === "note"), "Accept all: every change applied");
check(P.R.pins.some((p) => p.by === "agent" && p.on === "block"), "the agent's comment became a pin on the block");
L.undo();
check(box("block").max[1] === top0 && !L.piece("drum-1"), "Accept all is one undo step");
// a conflict: the owner lowered the block another way first
L.setBox("block", (p) => void (p.max[1] = 3.05));
check(P.rows()[0].st.state === "conflict", "the owner's own edit makes ch1 a conflict", P.rows()[0].st.why);
P.acceptAll();
check(box("block").max[1] === 3.05 && !!L.piece("drum-1"), "Accept all leaves the conflict alone and applies the rest");
// pins and Copy for Claude
const pin = P.dropPin([-5.3, 3.05, -6], "block");
P.setPin(pin, (p) => void (p.text = "a bit lower?"));
L.select("block");
L.moveBy([0.5, 0, 0]);
check(P.pinAt(P.R.pins.find((p) => p.id === pin)!)[0] === -4.8, "a pin on a piece moves with it", JSON.stringify(P.pinAt(P.R.pins.find((p) => p.id === pin)!)));
const mine = P.ownerChanges();
const text = P.claudeText(mine);
const read = readChanges(text);
check(typeof read !== "string" && read.changes.length === mine.changes.length && read.pins?.some((p) => p.text === "a bit lower?" && p.on === "block") === true, "Copy for Claude: the changes and the open pins, read back from the pasted text", `${text.length} chars, ${mine.changes.length} changes`);
check(text.length < P.BIG && mine.review?.accepted.includes("ch2") === true && mine.review.rejected.length === 0, "short enough to paste, and says what was kept of proposal 1", JSON.stringify(mine.review));
const reapplied = clone(L.SHIPPED);
read && typeof read !== "string" && read.changes.forEach((c) => applyChange(reapplied, c));
check(levelText(reapplied) === L.text(), "the agent applying it gets the owner's level, byte for byte");
P.closeProposal();
L.reset();

// ---- the apply tool: a dry run of proposal 1, then a refusal on a conflict (nothing written)
try {
  execFileSync("npx", ["esbuild", "tools/applyChanges.ts", "--bundle", "--platform=node", "--format=cjs", "--alias:three/webgpu=three", "--outfile=tools/applyChanges.cjs", "--log-level=error"], { cwd: ROOT });
  const run = (...a: string[]) => {
    try {
      return { code: 0, out: execFileSync("node", ["tools/applyChanges.cjs", ...a], { cwd: ROOT, encoding: "utf8" }) };
    } catch (e) {
      const x = e as { status: number; stdout: string };
      return { code: x.status, out: x.stdout };
    }
  };
  const dry = run("levels/proposals/cistern/1.changes.json");
  check(dry.code === 0 && /2 applied/.test(dry.out) && /Dry run/.test(dry.out), "tool: proposal 1, dry run, applies", dry.out.split("\n").filter((l) => /applied|REFUSED/.test(l)).join(" | "));
  const tmp = fs.mkdtempSync(path.join(require("os").tmpdir(), "changes-"));
  const lvl = clone(L.SHIPPED);
  box("block", lvl).max[1] = 3.05;
  fs.writeFileSync(path.join(tmp, "c.level.json"), levelText(lvl));
  const bad = run("levels/proposals/cistern/1.changes.json", path.join(tmp, "c.level.json"), "--write");
  check(bad.code === 1 && /CONFLICT/.test(bad.out) && fs.readFileSync(path.join(tmp, "c.level.json"), "utf8") === levelText(lvl), "tool: a conflict refuses, nothing written", bad.out.split("\n").find((l) => /CONFLICT/.test(l))?.trim());
  const ok = run("levels/proposals/cistern/1.changes.json", "--out", path.join(tmp, "out.level.json"));
  const outLvl = JSON.parse(fs.readFileSync(path.join(tmp, "out.level.json"), "utf8")) as LevelFile;
  check(ok.code === 0 && box("block", outLvl).max[1] === 2.95 && outLvl.pieces.some((p) => p.id === "drum-1") && fs.readFileSync(path.join(ROOT, "levels/cistern.level.json"), "utf8") === shipped, "tool: --out writes the result elsewhere; the shipped file untouched");
  fs.rmSync(tmp, { recursive: true, force: true });
} catch (e) {
  check(false, "the apply tool builds and runs", (e as Error).message.slice(0, 300));
}

console.log(`\n${fails ? fails + " failed" : "all passed"}`);
process.exit(fails ? 1 : 0);
