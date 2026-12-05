// Apply a change list (LEVELS.md "Change lists": what the owner's "Copy for Claude" sends, or a proposal file) to a level
// file, through the one writer (levelText), so the result diffs cleanly against the old file. It refuses, writing
// nothing, when any change conflicts (its `from` or `was` is not what the file holds), when a change builds on a piece
// that isn't there, or when the result isn't a level that builds. It prints a summary, one line a change.
//   Build: npx esbuild tools/applyChanges.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/applyChanges.cjs
//   Run:   node tools/applyChanges.cjs <changes.json | pasted.txt> [levels/<id>.level.json] [--write | --out <file>] [--only ch1,ch3] [--skip ch2] [--variant B]
// The level defaults to levels/<the list's level>.level.json. Without --write or --out it only checks and prints (a dry
// run). The changes file may be the pasted text with words round the JSON. `comment` changes are printed, not applied
// (answer them in the chat or in a proposal). Exit code: 0 applied (or would apply), 1 refused, 2 bad input.
import * as fs from "fs";
import * as path from "path";
import { LEVEL_SPECIALS } from "../src/29-portal/world";
import { boxesOf, levelProblem, levelText, type LevelFile } from "../src/ours/level";
import { applyChange, describe, levelRev, readChanges, statusOf, show, type Change } from "../src/levels/changes";

const args = process.argv.slice(2);
const flag = (k: string) => {
  const i = args.indexOf(k);
  if (i < 0) return undefined;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const write = args.includes("--write");
if (write) args.splice(args.indexOf("--write"), 1);
const out = flag("--out");
const only = flag("--only")?.split(",");
const skip = new Set(flag("--skip")?.split(",") ?? []);
const variant = flag("--variant");
const [listFile, levelArg] = args;
if (!listFile) {
  console.error("usage: node tools/applyChanges.cjs <changes.json> [levels/<id>.level.json] [--write | --out <file>] [--only ch1,ch2] [--skip ch3] [--variant B]");
  process.exit(2);
}
const list = readChanges(fs.readFileSync(listFile, "utf8"));
if (typeof list === "string") {
  console.error(`${listFile}: ${list}`);
  process.exit(2);
}
const ROOT = path.resolve(__dirname, "..");
const levelFile = levelArg ?? path.join(ROOT, "levels", `${list.level}.level.json`);
const text = fs.readFileSync(levelFile, "utf8");
const level = JSON.parse(text) as LevelFile;
const lp = levelProblem(level);
if (lp) {
  console.error(`${levelFile}: ${lp}`);
  process.exit(2);
}
if (level.id !== list.level) {
  console.error(`The list is for the level "${list.level}", the file is "${level.id}"`);
  process.exit(2);
}
if (variant && !list.variants?.some((v) => v.id === variant)) {
  console.error(`No variant "${variant}" (it has: ${list.variants?.map((v) => v.id).join(", ") || "none"})`);
  process.exit(2);
}
const rev = levelRev(level);
console.log(`${list.title ? `"${list.title}"` : "Change list"}${list.by ? ` by ${list.by}` : ""}: ${list.changes.length} change${list.changes.length === 1 ? "" : "s"} to ${path.relative(process.cwd(), levelFile)} (rev ${rev})`);
if (list.base !== rev) console.log(`  note: made against rev ${list.base}, the file is rev ${rev}: each change is checked against what it expects`);
const dropped = new Set([...skip, ...(list.variants?.find((v) => v.id === variant)?.drop ?? [])]);
const wanted = (ch: Change) => (!only || only.includes(ch.id)) && !dropped.has(ch.id);

// Walk the list in order on a copy: every change checked where it stands at its turn.
const next = JSON.parse(text) as LevelFile;
let applied = 0, already = 0, conflicts = 0, notes = 0, left = 0;
for (const ch of list.changes) {
  if (!wanted(ch)) {
    left++;
    console.log(`  -  ${ch.id}  ${describe(ch)}  (left out)`);
    continue;
  }
  const st = statusOf(next, ch);
  if (st.state === "note") {
    notes++;
    console.log(`  ✎  ${ch.id}  ${describe(ch)}`);
  } else if (st.state === "applied") {
    already++;
    console.log(`  =  ${ch.id}  ${describe(ch)}  (already so)`);
  } else if (st.state === "conflict") {
    conflicts++;
    console.log(`  ✗  ${ch.id}  ${describe(ch)}  CONFLICT: ${st.why}${st.now !== undefined && ch.op === "set" ? ` (the file has ${show(st.now)})` : ""}`);
  } else {
    applyChange(next, ch);
    applied++;
    console.log(`  ✓  ${ch.id}  ${describe(ch)}`);
  }
  if (ch.why) console.log(`        ${ch.why}`);
}
for (const p of list.pins ?? []) console.log(`  pin ${p.id}${p.on ? ` on ${p.on}` : ""} at ${p.at.map(show).join(", ")}: “${p.text}”${p.replies?.length ? ` (${p.replies.length} repl${p.replies.length === 1 ? "y" : "ies"})` : ""}`);
if (conflicts) {
  console.log(`\nREFUSED: ${conflicts} conflict${conflicts === 1 ? "" : "s"}; nothing written. Make the list again against the file as it is now (or leave those out with --skip).`);
  process.exit(1);
}
// The result must be a level that builds.
const nextText = levelText(next);
const problem = levelProblem(JSON.parse(nextText));
let boxes = 0;
try {
  if (problem) throw new Error(problem);
  boxes = boxesOf(next, LEVEL_SPECIALS).boxes.length;
} catch (e) {
  console.log(`\nREFUSED: the result isn't a level that builds: ${(e as Error).message}`);
  process.exit(1);
}
const lines = (t: string) => t.split("\n");
const a = new Set(lines(text)), b = new Set(lines(nextText));
const removed = lines(text).filter((l) => !b.has(l)).length, added = lines(nextText).filter((l) => !a.has(l)).length;
console.log(`\n${applied} applied, ${already} already so, ${notes} note${notes === 1 ? "" : "s"}${left ? `, ${left} left out` : ""}. ${next.pieces.length} pieces, ${boxes} boxes; rev ${rev} → ${levelRev(next)}; ${removed} line${removed === 1 ? "" : "s"} out, ${added} in.`);
const dest = write ? levelFile : out;
if (dest) {
  fs.writeFileSync(dest, nextText);
  console.log(`Wrote ${path.relative(process.cwd(), dest)}. Next: test/level.ts, test/routes.ts, regress (LEVELS.md "Checks").`);
} else console.log("Dry run: nothing written (--write to change the file, --out <file> to write elsewhere).");
