// Add a new level to the game (LEVELS.md "New level"): the level the owner made on the Levels page and sent (Copy for
// Claude's text, or the exported <id>.level.json), written to levels/<id>.level.json through the one writer (levelText)
// and given its line in levels/index.json, hidden (it plays at ?level=<id>, never reached from the game itself). It
// refuses, writing nothing, when the text isn't a level that builds, when it lacks where you start, the way in or the
// way out, when its id is a room's name, or when a level of that id is there already (unless --replace).
//   Build: npx esbuild tools/addLevel.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/addLevel.cjs
//   Run:   node tools/addLevel.cjs <level.json | pasted.txt | <n>.level-proposal.json --variant A> [--write] [--replace] [--shown]
// From port/. Without --write it only checks and prints (a dry run). The file may be the pasted text with words round
// the JSON. --shown leaves `hidden` out of its index line (only when the owner says it is ready to be reached). With
// --replace the level's index line keeps its stage (unless the file sets one), links and hidden (unless --shown).
// (Studio M7) A whole-level proposal (levels/proposals/<id>/<n>.level-proposal.json, tools/proposeLevel.ts) the owner
// accepted: --variant names the one they accepted (needed when it has more than one); its level is added as sent.
import * as fs from "fs";
import * as path from "path";
import { LEVEL_SPECIALS } from "../src/29-portal/world";
import { boxesOf, levelProblem, levelText, type LevelFile } from "../src/ours/level";
import { entryFor, indexText, type LevelIndex } from "../src/ours/levels";
import { idProblem, mandatoryProblem } from "../src/levels/templates";
import { LEVEL_PROPOSAL_FORMAT, proposalProblem, variantOf, type LevelProposal } from "../src/levels/levelProposal";

const args = process.argv.slice(2);
const has = (k: string) => {
  const i = args.indexOf(k);
  if (i >= 0) args.splice(i, 1);
  return i >= 0;
};
const write = has("--write");
const replace = has("--replace");
const shown = has("--shown");
const vi = args.indexOf("--variant");
const variant = vi >= 0 ? args.splice(vi, 2)[1] : undefined;
const [file] = args;
if (!file) {
  console.error("usage: node tools/addLevel.cjs <level.json | pasted.txt> [--write] [--replace] [--shown]");
  process.exit(2);
}
const raw = fs.readFileSync(file, "utf8");
// (the JSON in pasted text: from the first "{" that starts a level to its matching "}")
function jsonIn(t: string): unknown {
  const at = t.indexOf('{\n  "format": "portals-level"') >= 0 ? t.indexOf('{\n  "format": "portals-level"') : t.indexOf("{");
  if (at < 0) throw new Error("no JSON in it");
  let depth = 0, inStr = false, esc = false;
  for (let i = at; i < t.length; i++) {
    const c = t[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return JSON.parse(t.slice(at, i + 1));
  }
  throw new Error("the JSON doesn't end");
}
const fail = (m: string, code = 1): never => {
  console.error("Refused: " + m);
  process.exit(code);
};
let l: LevelFile;
try {
  l = jsonIn(raw) as LevelFile;
} catch (e) {
  fail(`not a level: ${(e as Error).message}`, 2);
}
l = l!;
if ((l as unknown as { format?: string }).format === LEVEL_PROPOSAL_FORMAT) {
  const prop = l as unknown as LevelProposal;
  const bad = proposalProblem(prop);
  if (bad) fail(bad);
  if (!variant && prop.variants.length > 1) fail(`a proposal of ${prop.variants.length} variants (${prop.variants.map((v) => v.id).join(", ")}): say which with --variant`);
  const v = variantOf(prop, variant);
  if (!v) fail(`no variant "${variant}" (there is: ${prop.variants.map((x) => x.id).join(", ")})`);
  console.log(`proposal ${prop.level}: "${prop.title}", variant ${v!.id} ("${v!.label}")`);
  l = JSON.parse(JSON.stringify(v!.level)) as LevelFile;
}
const p = levelProblem(l);
if (p) fail(p);
const m = mandatoryProblem(l);
if (m) fail(m);
try {
  boxesOf(l, LEVEL_SPECIALS);
} catch (e) {
  fail(`it doesn't build: ${(e as Error).message}`);
}
const root = path.resolve(__dirname, "..");
const indexFile = path.join(root, "levels", "index.json");
const index = JSON.parse(fs.readFileSync(indexFile, "utf8")) as LevelIndex;
const levelFile = path.join(root, "levels", `${l.id}.level.json`);
const there = fs.existsSync(levelFile) || index.levels.some((e) => e.id === l.id);
const idErr = idProblem(l.id, replace ? [] : index.levels.map((e) => e.id));
if (idErr) fail(idErr);
if (there && !replace) fail(`levels/${l.id}.level.json is there already (--replace to write over it)`);
// A replaced level keeps its line's stage (unless the file sets one), its links and whether it is hidden (--shown shows it)
const kept = index.levels.find((e) => e.id === l.id);
const entry = kept ? { ...kept, ...entryFor(l, !shown), stage: l.stage ?? kept.stage, hidden: shown ? false : kept.hidden, links: kept.links } : entryFor(l, !shown);
const next: LevelIndex = { ...index, levels: kept ? index.levels.map((e) => (e.id === l.id ? entry : e)) : [...index.levels, entry] };
console.log(`${l.id} ("${l.label}"): style ${l.style ?? l.room.name}, stage ${entry.stage}, ${l.pieces.length} pieces, ${boxesOf(l, LEVEL_SPECIALS).boxes.length} boxes`);
console.log(`  levels/${l.id}.level.json ${there ? "(replaced)" : "(new)"}`);
console.log(`  levels/index.json: ${JSON.stringify(entry)}`);
console.log(`  plays at ?level=${l.id}${entry.hidden ? " (hidden: never reached from the game itself)" : ""}`);
if (!write) {
  console.log("(a dry run: --write writes them)");
  process.exit(0);
}
fs.writeFileSync(levelFile, levelText(l));
fs.writeFileSync(indexFile, indexText(next));
console.log("Written. Build the game and the Levels page (SKILL.md \"Build\").");
