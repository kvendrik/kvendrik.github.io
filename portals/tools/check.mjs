// The project's one check (ASSETS.md, "The check"): run before every release (release.mjs refuses to release on an
// error) and whenever you change assets, levels or data. Writes check-report.json at the project root:
//   { format: "portals-check", version: 1, at, ok, counts: { error, warn, info }, checks: [{ id, title, ms, error, warn, info }],
//     results: [{ check, level: "error" | "warn" | "info", code, message, where? }] }
//   node tools/check.mjs [--quiet] [--only <id>,…] [--out <file>]     exits 1 if anything is an error
//
// Extending it: a check is a module in tools/checks/ (loaded in name order, so no one edits this file to add one):
//   export default { id: "data-schema", title: "Data files match their schemas", async run(ctx, report) { … } }
// `report.error(code, message, where?)`, `report.warn(…)`, `report.info(…)`. `ctx` is shared by every check and built
// once: ctx.paths (S, PORT, OUT, WS, ASSETS, REGISTRY…), ctx.registry ({ entries, byId, alias, resolve }), ctx.refs (every
// reference found: { id, by, via, field?, expect? }), ctx.refsMap (refs.json's shape), ctx.shipped ([{ path, abs }]: what
// the release publishes as assets), ctx.levels ([{ id, file, json }]) and helpers (ctx.readJson, ctx.walk, ctx.fileOnDisk).
// Add what a later check needs to ctx in makeContext() below, lazily if it is slow.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fileOnDisk, loadRegistry, paths, refsMap, scanRefs, shippedFiles, walk } from "./assetlib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));

export function makeContext(P = paths()) {
  const registry = loadRegistry(P);
  const refs = scanRefs(P, registry);
  const levels = walk(path.join(P.PORT, "levels"))
    .filter((f) => /\.level\.json$/.test(f) && !f.includes(`${path.sep}proposals${path.sep}`))
    .map((file) => {
      const json = JSON.parse(fs.readFileSync(file, "utf8"));
      return { id: json.id ?? path.basename(file, ".level.json"), file, json };
    });
  return {
    paths: P,
    registry,
    refs,
    refsMap: refsMap(refs, registry),
    shipped: shippedFiles(P),
    levels,
    readJson: (f) => JSON.parse(fs.readFileSync(f, "utf8")),
    walk,
    fileOnDisk: (p) => fileOnDisk(p, P),
  };
}

export async function loadChecks(only = null) {
  const dir = path.join(HERE, "checks");
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".mjs")).sort() : [];
  const checks = [];
  for (const f of files) {
    const m = (await import(path.join(dir, f))).default;
    for (const c of Array.isArray(m) ? m : [m]) if (c?.id && typeof c.run === "function" && (!only || only.includes(c.id))) checks.push({ ...c, file: `checks/${f}` });
  }
  return checks;
}

export async function runCheck({ P = paths(), only = null, out = path.join(P.S, "check-report.json"), quiet = false } = {}) {
  const ctx = makeContext(P);
  const results = [], summary = [];
  for (const c of await loadChecks(only)) {
    const n = { error: 0, warn: 0, info: 0 }, t0 = Date.now();
    const add = (level) => (code, message, where) => (n[level]++, results.push({ check: c.id, level, code, message, ...(where ? { where } : {}) }));
    const report = { error: add("error"), warn: add("warn"), info: add("info") };
    try {
      await c.run(ctx, report);
    } catch (e) {
      report.error("check-crashed", `${c.id} stopped: ${e?.stack ?? e}`);
    }
    summary.push({ id: c.id, title: c.title ?? c.id, ms: Date.now() - t0, ...n });
  }
  const counts = { error: 0, warn: 0, info: 0 };
  for (const r of results) counts[r.level]++;
  const rep = { format: "portals-check", version: 1, at: new Date().toISOString(), ok: counts.error === 0, counts, checks: summary, results };
  if (out) fs.writeFileSync(out, JSON.stringify(rep, null, 1) + "\n");
  if (!quiet) {
    for (const s of summary) console.log(`check ${s.id.padEnd(14)} ${s.error ? `${s.error} error(s)` : "ok"}${s.warn ? `, ${s.warn} warning(s)` : ""}${s.info ? `, ${s.info} note(s)` : ""}`);
    for (const r of results.filter((r) => r.level !== "info")) console.log(`  ${r.level === "error" ? "ERROR" : "warn "} ${r.check}/${r.code}: ${r.message}${r.where ? ` (${r.where})` : ""}`);
    console.log(`check: ${counts.error} error(s), ${counts.warn} warning(s), ${counts.info} note(s)${out ? ` -> ${path.relative(P.S, out)}` : ""}`);
  }
  return rep;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k) => (process.argv.indexOf(k) > 0 ? process.argv[process.argv.indexOf(k) + 1] : null);
  const rep = await runCheck({ only: arg("--only")?.split(","), out: arg("--out") ? path.resolve(arg("--out")) : undefined, quiet: process.argv.includes("--quiet") });
  process.exit(rep.ok ? 0 : 1);
}
