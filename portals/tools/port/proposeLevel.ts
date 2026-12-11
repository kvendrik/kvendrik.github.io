// Package a whole new level as a proposal (LEVELS.md "Whole-level proposals"): one level file, or a few variants of it
// on the same brief (A, B…), each solved, its intent checks evaluated, the solver's shortest route replayed in the game's
// walking and kept as a check, and the shortcuts you keep listed with why. Refuses, writing nothing, when a variant
// doesn't build, the solver can't find the exit, an intent check fails, or the route doesn't replay.
//   Build: npx esbuild tools/proposeLevel.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/proposeLevel.cjs
//   Run:   node tools/proposeLevel.cjs <level.json | proposal.json> [--write] [--out <file>]
// From port/. A level file alone makes a one-variant proposal ("A"); a proposal input names its variants:
//   { "title": "…", "why": "…", "variants": [ { "id": "A", "label": "…", "file": "a.level.json",
//       "keep": [ { "move": "<part of a move's words, as the dry run lists them>", "why": "…" } ] }, … ] }
// (files relative to the input). Without --write it is a dry run; --write writes levels/proposals/<id>/<n>.level-proposal.json
// (the next free n in that folder), which the next release publishes (levels/proposals/index.json).
import * as fs from "fs";
import * as path from "path";
import type { LevelIndex } from "../src/ours/levels";
import type { LevelFile } from "../src/ours/level";
import { packageProposal, proposalText, type ProposalInput } from "../src/levels/levelProposal";

const args = process.argv.slice(2);
const flag = (k: string) => {
  const i = args.indexOf(k);
  if (i >= 0) args.splice(i, 1);
  return i >= 0;
};
const opt = (k: string) => {
  const i = args.indexOf(k);
  if (i < 0) return undefined;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const write = flag("--write");
const outArg = opt("--out");
const [file] = args;
if (!file) {
  console.error("usage: node tools/proposeLevel.cjs <level.json | proposal.json> [--write] [--out <file>]");
  process.exit(2);
}
const root = path.resolve(__dirname, "..");
const read = (f: string) => JSON.parse(fs.readFileSync(f, "utf8"));
const x = read(file);
let inp: ProposalInput;
if (x?.format === "portals-level") {
  const l = x as LevelFile;
  inp = { title: l.label, why: l.note ?? "", variants: [{ id: "A", label: l.label, level: l }] };
} else if (Array.isArray(x?.variants)) {
  const dir = path.dirname(path.resolve(file));
  inp = {
    title: String(x.title ?? ""),
    why: String(x.why ?? ""),
    by: x.by,
    variants: x.variants.map((v: { id: string; label: string; why?: string; file: string; keep?: { move: string; why: string }[] }) => ({ id: v.id, label: v.label, why: v.why, keep: v.keep, level: read(path.resolve(dir, v.file)) as LevelFile }))
  };
} else {
  console.error(`${file}: neither a level file nor a proposal input (LEVELS.md "Whole-level proposals")`);
  process.exit(2);
}
if (!inp.title.trim() || !inp.why.trim()) {
  console.error("Refused: a proposal needs a title and a why the owner can read in one go");
  process.exit(1);
}
const index = read(path.join(root, "levels", "index.json")) as LevelIndex;
inp.taken = index.levels.map((e) => e.id);
const { proposal, refused, warnings } = packageProposal(inp, (s) => console.log(s));
for (const w of warnings) console.log("WARNING: " + w);
if (!proposal) {
  for (const r of refused) console.error("Refused: " + r);
  process.exit(1);
}
const dir = path.join(root, "levels", "proposals", proposal.level);
const taken = fs.existsSync(dir) ? fs.readdirSync(dir).map((f) => parseInt(f)).filter((n) => Number.isFinite(n)) : [];
const n = 1 + Math.max(0, ...taken);
const out = outArg ? path.resolve(outArg) : path.join(dir, `${n}.level-proposal.json`);
console.log(`${proposal.level}: "${proposal.title}", ${proposal.variants.length} variant(s): ${proposal.variants.map((v) => `${v.id} (${v.solver.pairs} pair(s), route ${v.route.detail}, ${v.shortcuts.length} shortcut(s) kept)`).join(", ")}`);
console.log(`  ${path.relative(root, out)}${outArg ? "" : ` (opens at workshop/levels/#proposal=${proposal.level}/${n})`}`);
if (!write) {
  console.log("(a dry run: --write writes it)");
  process.exit(0);
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, proposalText(proposal));
console.log("Written. It is published with the next release (levels/proposals/index.json).");
