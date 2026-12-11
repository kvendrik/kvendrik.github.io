// Every model's import record (ASSETS.md "Import records"), kept in step with its file. The record is the `import`
// block of the model's entry in port/assets/registry.json: the choices a person makes (scale, rot, set, collision,
// portals, class, budget, accept) and the numbers measured from the file (height, size, pivot, origin, parts, stats).
//   node tools/modelRecords.mjs [--write] [--only model:<id>,…]
// Without --write: a table of every model, its numbers and what the import check (tools/checks/50-models.mjs) would say.
// With --write: the measured numbers written into each record (the choices kept as they are; a model with no record
// gets one: scale and rot from its viewer block or 1, collision "box", portals false, class "room").
import fs from "node:fs";
import { fileOnDisk, loadRegistry, paths } from "./assetlib.mjs";
import { BUDGETS, judge, measureModel, modelFile, recordNumbers, thumbPath, validateModel } from "./modellib.mjs";

// The record's keys, in order (choices first, then the numbers measured from the file).
const ORDER = ["scale", "scaleNote", "rot", "set", "collision", "portals", "class", "budget", "accept", "note", "height", "size", "pivot", "origin", "parts", "stats", "thumb"];
export function ordered(rec) {
  const out = {};
  for (const k of ORDER) if (rec[k] !== undefined) out[k] = rec[k];
  for (const k of Object.keys(rec)) if (!(k in out)) out[k] = rec[k];
  return out;
}

// A record for an entry from its file: the choices it has (or the defaults), the numbers measured now.
export async function makeRecord(entry, abs, P = paths()) {
  const rec = { ...(entry.import ?? {}) };
  rec.scale ??= entry.viewer?.scale ?? 1;
  if (rec.rot === undefined && entry.viewer?.rot) rec.rot = entry.viewer.rot;
  if (rec.scaleNote === undefined && entry.viewer?.scaleNote) rec.scaleNote = entry.viewer.scaleNote;
  rec.collision ??= "box";
  rec.portals ??= false;
  rec.class ??= "room";
  rec.budget ??= { ...BUDGETS[rec.class] };
  const m = await measureModel(abs);
  const n = recordNumbers(m, rec.scale, rec.rot ?? null);
  Object.assign(rec, { height: n.height, size: n.size, pivot: n.pivot, origin: n.origin, stats: n.stats });
  if (rec.set && n.parts) rec.parts = n.parts;
  else delete rec.parts;
  if (rec.set && n.parts) rec.height = n.parts[0][1]; // a set: its tallest part (each is placed on its own)
  const thumb = thumbPath(entry);
  if (fileOnDisk(thumb, P)) rec.thumb = thumb;
  else delete rec.thumb;
  if (rec.scale === 1) delete rec.scale;
  return { rec: ordered(rec), m };
}

async function main() {
  const args = process.argv.slice(2);
  const write = args.includes("--write");
  const only = args.includes("--only") ? args[args.indexOf("--only") + 1].split(",") : null;
  const P = paths();
  const R = loadRegistry(P);
  let changed = 0;
  for (const e of R.entries.filter((x) => x.kind === "model" && (!only || only.includes(x.id)))) {
    const f = modelFile(e);
    if (!f) {
      console.log(`${e.id.padEnd(26)} made in code (${e.module ?? "?"}): no file to measure`);
      continue;
    }
    const abs = fileOnDisk(f, P);
    if (!abs) {
      console.log(`${e.id.padEnd(26)} MISSING ${f}`);
      continue;
    }
    const { rec, m } = await makeRecord(e, abs, P);
    const v = await validateModel(abs);
    const { problems } = judge({ ...e, import: rec }, m, v);
    const was = JSON.stringify(e.import ?? null);
    if (JSON.stringify(rec) !== was) changed++, (e.import = rec);
    const says = problems.map((p) => `${p.accepted ? "accepted " : p.level === "error" ? "ERROR " : "warn "}${p.code}: ${p.message}`);
    console.log(`${e.id.padEnd(26)} ${String(rec.height).padStart(7)} m  ${String(m.tris).padStart(6)} tris  ${String(m.texMax).padStart(4)} px  ${(m.bytes / 1e6).toFixed(2)} MB  ${rec.class}  collision ${typeof rec.collision === "string" ? rec.collision : "hand box"}${rec.portals ? "  portals" : ""}  validator ${v.errors}E ${v.warnings}W${says.length ? "\n    " + says.join("\n    ") : ""}`);
  }
  if (write && changed) {
    fs.writeFileSync(P.REGISTRY, JSON.stringify(R.reg, null, 2) + "\n");
    console.log(`wrote ${changed} record(s) to ${P.REGISTRY.slice(P.S.length + 1)}`);
  } else console.log(changed ? `${changed} record(s) would change (--write)` : "every record is up to date");
}
if (import.meta.url === `file://${process.argv[1]}`) await main();
