// Links between levels and each level's budget (LEVELS.md "Links between levels", "Budgets"): the registry's links
// checked (both levels and doorways there, the doorways the same size with the same outside, a shown level linking only
// to a level at Ready, unless the link is a flagged test link), and each level's usage summed from its assets against
// its budget. Run by the check (tools/checks/60-links.mjs, which passes the fresh refs with --refs).
//   Build: npx esbuild tools/links.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=tools/links.cjs
//   Run:   node tools/links.cjs [--json] [--refs <refs.json>] [--write <budgets.json>]      (from port/)
// --write: the Levels page's copy of every level's usage (levels/budgets.json, bundled into the page; the graph shows it).
import * as fs from "fs";
import * as path from "path";
import { LEVEL_SPECIALS } from "../src/29-portal/world";
import { boxesOf, levelProblem, type LevelFile } from "../src/ours/level";
import type { LevelIndex } from "../src/ours/levels";
import { allLinks, linkFindings, type LinkFinding } from "../src/ours/levelLinks";
import { budgetOf } from "../src/levels/metrics";
import { assetsOf, budgetFor, overBudget, usageOf, type BudgetsFile, type Facts } from "../src/levels/budget";

const args = process.argv.slice(2);
const opt = (k: string) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const PORT = process.cwd();
const OUT = path.join(PORT, "out"), WS = path.join(PORT, "ws");
const readJson = (f: string) => JSON.parse(fs.readFileSync(f, "utf8"));
const index = readJson(path.join(PORT, "levels/index.json")) as LevelIndex;
const levels = new Map<string, LevelFile>();
for (const f of fs.readdirSync(path.join(PORT, "levels"))) {
  if (!f.endsWith(".level.json")) continue;
  const l = readJson(path.join(PORT, "levels", f));
  if (!levelProblem(l)) levels.set(l.id, l);
}

// ---- the links
const world = { level: (id: string) => levels.get(id) ?? null, entry: (id: string) => index.levels.find((e) => e.id === id) };
const links = allLinks(index).map((k) => ({ link: `${k.from} → ${k.to}`, owner: k.owner, flag: k.flag ?? null, findings: linkFindings(k, world) as LinkFinding[] }));

// ---- the budgets: each asset's facts from its files
const registry = readJson(path.join(PORT, "assets/registry.json")) as { entries: { id: string; kind: string; files: string[] }[] };
const refs = readJson(opt("--refs") ?? path.join(PORT, "assets/refs.json")) as Record<string, { uses?: string[] }>;
const onDisk = (p: string) => [path.join(OUT, p), path.join(WS, p)].find((f) => fs.existsSync(f)) ?? null;
// an image's size from its header (JPEG or PNG)
function dims(b: Buffer): [number, number] | null {
  if (b[0] === 0x89 && b.toString("ascii", 1, 4) === "PNG") return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length - 8) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1], len = b.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + len;
    }
  }
  return null;
}
const gpuMB = (d: [number, number] | null) => (d ? (d[0] * d[1] * 4 * 4) / 3 / 1048576 : 0);
const sizeCache = new Map<string, { bytes: number; gpuMB: number }>();
// a file's bytes, and its GPU size as a texture when it is an image (key "<file>#<n>": a model's embedded image n)
const embedded = new Map<string, number>();
function sizes(key: string) {
  if (sizeCache.has(key)) return sizeCache.get(key)!;
  let r = { bytes: 0, gpuMB: 0 };
  if (embedded.has(key)) r = { bytes: 0, gpuMB: embedded.get(key)! };
  else {
    const f = onDisk(key);
    if (f) {
      const b = fs.readFileSync(f);
      r = { bytes: b.length, gpuMB: /\.(jpe?g|png)$/i.test(f) ? gpuMB(dims(b)) : 0 };
    }
  }
  sizeCache.set(key, r);
  return r;
}
function gltfOf(file: string): { json: Record<string, unknown> | null; dir: string } {
  const f = onDisk(file);
  if (!f) return { json: null, dir: "" };
  const b = fs.readFileSync(f);
  if (b.toString("ascii", 0, 4) === "glTF") {
    const len = b.readUInt32LE(12);
    return { json: JSON.parse(b.toString("utf8", 20, 20 + len)), dir: path.dirname(file) };
  }
  return { json: JSON.parse(b.toString("utf8")), dir: path.dirname(file) };
}
type G = { accessors?: { count: number }[]; meshes?: { primitives: { indices?: number; attributes: Record<string, number>; mode?: number }[] }[]; nodes?: { mesh?: number }[]; images?: { uri?: string }[] };
function modelFacts(file: string, out: Facts) {
  const { json, dir } = gltfOf(file);
  if (!json) return;
  const g = json as G;
  const meshTris = (g.meshes ?? []).map((m) => m.primitives.reduce((s, p) => s + (p.mode === undefined || p.mode === 4 ? (g.accessors?.[p.indices ?? p.attributes.POSITION]?.count ?? 0) / 3 : 0), 0));
  const used = (g.nodes ?? []).filter((n) => n.mesh !== undefined).map((n) => n.mesh!);
  out.tris += (used.length ? used : meshTris.map((_, i) => i)).reduce((s, i) => s + (meshTris[i] ?? 0), 0);
  (g.images ?? []).forEach((im, n) => {
    if (im.uri?.startsWith("data:")) {
      const key = `${file}#${n}`;
      const b = Buffer.from(im.uri.slice(im.uri.indexOf(",") + 1, im.uri.indexOf(",") + 1 + 4096), "base64");
      embedded.set(key, gpuMB(dims(b)));
      out.images.push(key);
    } else if (im.uri) {
      const p = path.posix.join(dir, im.uri);
      out.images.push(p);
      out.files.push(p);
    }
  });
}
const factsCache = new Map<string, Facts | null>();
function facts(id: string): Facts | null {
  if (factsCache.has(id)) return factsCache.get(id)!;
  const e = registry.entries.find((x) => x.id === id);
  let f: Facts | null = null;
  if (e) {
    f = { tris: 0, textureMB: 0, downloadMB: 0, files: [], images: [] };
    // (a texture set at the High tier's size: its 2k files, not the 1k copies Low loads)
    const files = e.kind === "tex" ? e.files.filter((x) => !/\/1k\//.test(x)) : e.files;
    for (const x of files) {
      f.files.push(x);
      if (/\.(gltf\.json|glb)$/.test(x)) modelFacts(x, f);
      else if (/\.(jpe?g|png)$/i.test(x)) f.images.push(x);
    }
  }
  factsCache.set(id, f);
  return f;
}
// a prop's `file` (the model's file name without its folder and extension) -> its id
const byFile = (file: string) => registry.entries.find((e) => e.kind === "model" && e.files.some((x) => path.basename(x).replace(/\.(gltf\.json|glb)$/, "") === file))?.id ?? null;

const budgets: BudgetsFile = { format: "portals-level-budgets", version: 1, note: "Generated by tools/links.ts (the check runs it): every level's estimated usage against its budget. LEVELS.md \"Budgets\". Don't edit.", levels: {} };
for (const [id, l] of levels) {
  const n = boxesOf(l, LEVEL_SPECIALS).boxes.length;
  const draws = budgetOf(l, n).draws;
  const usage = usageOf(l, assetsOf(l, refs, byFile), facts, n, draws, sizes);
  budgets.levels[id] = { usage, budget: budgetFor(l), over: overBudget(l, usage) };
}

if (opt("--write")) fs.writeFileSync(opt("--write")!, JSON.stringify(budgets, null, 1) + "\n");
if (args.includes("--json")) console.log(JSON.stringify({ links, budgets }));
else {
  for (const k of links) {
    console.log(`${k.link}${k.flag ? ` (only with ?links=${k.flag})` : ""}`);
    for (const f of k.findings) console.log(`  ${f.level}: ${f.message}`);
    if (!k.findings.length) console.log("  ok");
  }
  for (const [id, b] of Object.entries(budgets.levels)) {
    const u = b.usage, B = b.budget;
    console.log(`${id}: ${u.tris} / ${B.tris} triangles, ${u.textureMB} / ${B.textureMB} MB textures, ${u.draws} / ${B.draws} draw calls, ${u.downloadMB} / ${B.downloadMB} MB download${b.over.length ? "  OVER: " + b.over.map((o) => o.k + (o.accepted ? " (accepted)" : "")).join(", ") : ""}`);
  }
}
