// The derived reference index of the asset catalogue (ASSETS.md): scans the level files (levels/*.level.json), the data
// files (data/**/*.json, src/**/*.json), the clips and the code (asset("…") calls, and file names the code still writes
// out) and writes refs.json: { "<id>": { "usedBy": [...], "uses": [...] } }. Never edit refs.json by hand: run this.
//   node tools/refs.mjs            writes port/assets/refs.json and ws/models/refs.json (the Models page's "Used in")
//   node tools/refs.mjs --stdout   prints it instead
// The release runs it too (release.mjs) and publishes the result beside the Models page.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadRegistry, paths, refsMap, scanRefs } from "./assetlib.mjs";

export function buildRefs(P = paths()) {
  const R = loadRegistry(P);
  return refsMap(scanRefs(P, R), R);
}

export function writeRefs(P = paths()) {
  const text = JSON.stringify(buildRefs(P), null, 1) + "\n";
  fs.writeFileSync(P.REFS, text);
  const page = path.join(P.WS, "models");
  if (fs.existsSync(page)) fs.writeFileSync(path.join(page, "refs.json"), text);
  return text;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const P = paths();
  if (process.argv.includes("--stdout")) process.stdout.write(JSON.stringify(buildRefs(P), null, 1) + "\n");
  else {
    const refs = JSON.parse(writeRefs(P));
    const ids = Object.keys(refs).filter((k) => !/^(code|level|data|page):/.test(k));
    const used = ids.filter((k) => refs[k].usedBy.length).length;
    console.log(`refs: ${ids.length} assets, ${used} used, ${ids.length - used} not named anywhere -> ${path.relative(P.S, P.REFS)}`);
  }
}
