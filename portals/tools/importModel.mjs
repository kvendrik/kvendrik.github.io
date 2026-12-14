// Adding a model from a link (Studio M3; MODELS-SKILL.md §10): an agent's tool.
//   node tools/importModel.mjs <sketchfab or polyhaven url> [--id <name>] [--label <text>] [--height <m>]
//        [--class background|room|hero] [--collision box|none] [--portals] [--group <Models page group>]
//        [--res 1k|2k] [--no-thumb] [--dry] [--allow-sa]
//   node tools/importModel.mjs --file <model.gltf|.glb|.gltf.json> --id <name> --title <t> --author <a> --url <u>
//        --licence <SPDX> [--site <site>] …          a file you have, with its source as you found it
//
// 1. Reads the source's own API for the licence, title, author and link, at download (never guessed): Sketchfab's
//    /v3/models/<uid> (its licence at download prevails; NC, ND, Standard and Editorial are refused, share-alike only
//    with --allow-sa and the owner's OK), Poly Haven's /info/<id> (every Poly Haven asset is CC0).
//    The Sketchfab token is put on the request by the network proxy for api.sketchfab.com: this tool sends no token,
//    and never prints, stores or writes one.
// 2. Downloads the glTF (Sketchfab's archive, or Poly Haven's glTF and its files at --res, 1k by default) into a new
//    empty folder of its own (an archive with a symbolic link is refused), checks that every part the glTF names is a
//    file inside that folder (modellib.mjs partsProblem), and reads it with glTF Transform (data only; nothing is run).
// 3. Converts: dedup, prune, weld; simplified with meshoptimizer when over its class's triangle budget; textures resized
//    to the class's limit (1k background and room, 2k hero; never over 2k) with sharp; one buffer; written as one
//    .gltf.json with its buffer and images embedded (the game's loadGltfJson needs no fetch of its parts).
// 4. Checks it: the Khronos validator (errors stop it), the budget, the origin and the size (tools/modellib.mjs).
//    --height sets the scale so it stands that tall (an AI-generated model in a unit cube needs this); left out, the
//    file's metres are kept (Poly Haven's measured dimensions are compared).
// 5. Writes out/assets/props/<id>.gltf.json, its registry entry (source with `retrieved` today, changes, a viewer block
//    for the Models page, the import record), builds the Models page (its list is the registry's), renders its
//    thumbnail (tools/thumbs.js, through tools/bslot.sh), then credits.md and refs.json.
// --dry: steps 1-4 only, into a scratch folder; nothing in the project changes. Paid generation services are never
// called by this tool.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { loadRegistry, paths } from "./assetlib.mjs";
import { BUDGETS, gltfModules, importFromPort, judge, linksIn, measureModel, partsProblem, requireFromPort, validateModel } from "./modellib.mjs";
import { makeRecord } from "./modelRecords.mjs";

const args = process.argv.slice(2);
const flag = (k) => args.includes(k);
const opt = (k, d = null) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const P = paths();
const say = (s) => console.log(s);
const die = (s) => {
  console.error(`importModel: ${s}`);
  process.exit(1);
};
const today = () => new Date().toISOString().slice(0, 10);
const curl = (url, out = null) => {
  // through the environment's proxy and CA (curl reads them); no auth header of ours
  const a = ["-sS", "-L", "--fail", "-m", "600", "-A", "portals-import/1.0"];
  if (out) return execFileSync("curl", [...a, "-o", out, url], { stdio: ["ignore", "ignore", "pipe"] });
  return execFileSync("curl", [...a, url], { encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "pipe"] });
};
const json = (url) => JSON.parse(curl(url));
const SKETCHFAB_LICENCES = { cc0: "CC0-1.0", by: "CC-BY-4.0", "by-sa": "CC-BY-SA-4.0" };
const REFUSED = { "by-nc": "NC", "by-nd": "ND", "by-nc-sa": "NC", "by-nc-nd": "NC/ND", st: "Standard", ed: "Editorial" };

// ---- 1, 2: the source and its files
async function fromSketchfab(url, dir) {
  const uid = url.match(/([0-9a-f]{32})(?:[/?#]|$)/)?.[1];
  if (!uid) die("no model id (32 hex characters) in the Sketchfab link");
  const m = json(`https://api.sketchfab.com/v3/models/${uid}`);
  const slug = m.license?.slug ?? "";
  if (REFUSED[slug]) die(`its licence is ${m.license?.label ?? slug} (${REFUSED[slug]}): not usable on the public site (MODELS-SKILL.md §8)`);
  if (slug === "by-sa" && !flag("--allow-sa")) die("its licence is CC BY-SA: share-alike needs the owner's OK (then --allow-sa)");
  const licence = SKETCHFAB_LICENCES[slug];
  if (!licence) die(`its licence "${slug}" isn't one this tool knows: check it by hand`);
  if (!m.isDownloadable) die("the model isn't downloadable");
  const dl = json(`https://api.sketchfab.com/v3/models/${uid}/download`);
  const link = dl.gltf?.url;
  if (!link) die("the download has no glTF archive");
  const zip = path.join(dir, "model.zip");
  curl(link, zip); // (a signed, short-lived link: not printed)
  // (Python's zipfile, not unzip: it never makes a symbolic link, nor writes outside the folder; isolated, from no folder)
  execFileSync("python3", ["-I", "-c", "import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])", zip, path.join(dir, "x")], { cwd: os.tmpdir() });
  const links = linksIn(path.join(dir, "x"));
  if (links.length) die(`the archive holds a symbolic link (${path.relative(dir, links[0])}): refused`);
  const gltf = walk(path.join(dir, "x")).find((f) => /\.gltf$/i.test(f)) ?? walk(path.join(dir, "x")).find((f) => /\.glb$/i.test(f));
  if (!gltf) die("no .gltf or .glb in the archive");
  return {
    file: gltf,
    root: path.join(dir, "x"),
    source: { site: "sketchfab", title: m.name, author: m.user?.displayName ?? m.user?.username, authorUrl: m.user?.profileUrl ?? (m.user?.username ? `https://sketchfab.com/${m.user.username}` : undefined), url: m.viewerUrl ?? `https://sketchfab.com/3d-models/${uid}`, licence, retrieved: today() },
    name: m.name,
    tags: (m.tags ?? []).map((t) => t.slug ?? t.name).filter(Boolean).slice(0, 6),
    expect: null,
  };
}
async function fromPolyHaven(url, dir) {
  const id = url.match(/polyhaven\.com\/a\/([\w-]+)/)?.[1] ?? url.match(/^[\w-]+$/)?.[0];
  if (!id) die("no asset id in the Poly Haven link (https://polyhaven.com/a/<id>)");
  const info = json(`https://api.polyhaven.com/info/${id}`);
  if (info.type !== 2) die(`${id} isn't a model on Poly Haven`);
  const files = json(`https://api.polyhaven.com/files/${id}`);
  const res = opt("--res", "1k");
  const g = files.gltf?.[res]?.gltf;
  if (!g) die(`no ${res} glTF for ${id} (have: ${Object.keys(files.gltf ?? {}).join(", ")})`);
  const main = path.join(dir, path.basename(new URL(g.url).pathname));
  curl(g.url, main);
  for (const [rel, v] of Object.entries(g.include ?? {})) {
    const out = path.join(dir, rel);
    if (!out.startsWith(dir + path.sep)) die(`a file outside the download folder: ${rel}`);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    curl(v.url, out);
  }
  const authors = Object.keys(info.authors ?? {});
  return {
    file: main,
    root: dir,
    // Poly Haven publishes every asset under CC0 (polyhaven.com/license); the API lists the authors
    source: { site: "polyhaven", title: info.name, author: authors.join(", ") || undefined, url: `https://polyhaven.com/a/${id}`, licence: "CC0-1.0", retrieved: today() },
    name: info.name,
    tags: (info.tags ?? []).slice(0, 6),
    expect: Array.isArray(info.dimensions) ? info.dimensions.map((v) => v / 1000) : null, // millimetres
  };
}
function fromFile(file) {
  for (const k of ["--title", "--licence"]) if (!opt(k)) die(`--file needs ${k} (and --author, --url as the source states them)`);
  return { file: path.resolve(file), source: { site: opt("--site", "own"), title: opt("--title"), author: opt("--author") ?? undefined, url: opt("--url") ?? undefined, licence: opt("--licence"), retrieved: today() }, name: opt("--title"), tags: [], expect: null };
}
function walk(d) {
  const out = [];
  for (const e of fs.readdirSync(d, { withFileTypes: true })) (e.isDirectory() ? out.push(...walk(path.join(d, e.name))) : out.push(path.join(d, e.name)));
  return out;
}

// ---- 3: convert
async function convert(src, outFile, cls, root) {
  const bad = partsProblem(src, root);
  if (bad) die(`${bad}: refused, nothing read`);
  const { core, ext, fn } = await gltfModules();
  const io = new core.NodeIO().registerExtensions(ext.ALL_EXTENSIONS);
  const doc = await io.read(src);
  const budget = BUDGETS[cls];
  const notes = [];
  await doc.transform(fn.dedup(), fn.prune(), fn.weld());
  const tris0 = (await measureDoc(doc)).tris;
  if (tris0 > budget.tris) {
    const { MeshoptSimplifier } = await importFromPort("meshoptimizer");
    await MeshoptSimplifier.ready;
    const ratio = Math.max(0.01, (budget.tris * 0.95) / tris0);
    await doc.transform(fn.simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.002 }));
    let tris = (await measureDoc(doc)).tris;
    if (tris > budget.tris) {
      await doc.transform(fn.simplify({ simplifier: MeshoptSimplifier, ratio: (budget.tris * 0.9) / tris, error: 0.02 }));
      tris = (await measureDoc(doc)).tris;
    }
    notes.push(`simplified from ${tris0.toLocaleString("en")} to ${tris.toLocaleString("en")} triangles (meshoptimizer)`);
  }
  const max = Math.min(2048, budget.tex);
  const big = doc.getRoot().listTextures().filter((t) => Math.max(...(t.getSize() ?? [0, 0])) > max);
  if (big.length) {
    const sharp = requireFromPort("sharp");
    await doc.transform(fn.textureCompress({ encoder: sharp, resize: [max, max] }));
    notes.push(`textures resized to ${max / 1024}k`);
  }
  await doc.transform(fn.prune(), fn.unpartition());
  // one .gltf.json: the buffer and the images as data: URIs
  const { json: J, resources } = await io.writeJSON(doc, { format: core.Format.GLTF, basename: "model" });
  const b64 = (u8) => Buffer.from(u8).toString("base64");
  for (const b of J.buffers ?? []) if (b.uri && resources[b.uri]) b.uri = `data:application/octet-stream;base64,${b64(resources[b.uri])}`;
  for (const im of J.images ?? []) if (im.uri && resources[im.uri]) im.uri = `data:${im.mimeType ?? (im.uri.endsWith(".png") ? "image/png" : "image/jpeg")};base64,${b64(resources[im.uri])}`;
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(J));
  notes.push("converted to glTF JSON with its buffer and images embedded");
  return notes;
}
async function measureDoc(doc) {
  let tris = 0;
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) tris += (p.getIndices()?.getCount() ?? p.getAttribute("POSITION")?.getCount() ?? 0) / 3;
  return { tris: Math.round(tris) };
}

// ---- the run
const idName = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
async function main() {
  const VALUED = new Set(["--id", "--label", "--height", "--class", "--collision", "--group", "--res", "--file", "--title", "--author", "--url", "--licence", "--site"]);
  const url = args.find((a, i) => !a.startsWith("--") && !VALUED.has(args[i - 1]));
  const file = opt("--file");
  if (!url && !file) die("give a Sketchfab or Poly Haven link (or --file with its source)");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "portals-import-")); // new and empty: the download's own
  try {
    const src = file ? fromFile(file) : /sketchfab\.com/.test(url) ? await fromSketchfab(url, dir) : /polyhaven\.com|^[\w-]+$/.test(url) ? await fromPolyHaven(url, dir) : die("a link from sketchfab.com or polyhaven.com");
    const id = idName(opt("--id") ?? src.name ?? "model");
    const R = loadRegistry(P);
    if (R.byId.has(`model:${id}`)) die(`model:${id} is in the registry already (--id another name)`);
    const cls = opt("--class", "room");
    if (!BUDGETS[cls]) die(`--class is background, room or hero`);
    const rel = `assets/props/${id}.gltf.json`;
    const out = flag("--dry") ? path.join(dir, "out", rel) : path.join(P.OUT, rel);
    if (!flag("--dry") && fs.existsSync(out)) die(`${rel} exists already`);
    say(`${src.source.title} by ${src.source.author ?? "?"} (${src.source.licence}, ${src.source.site}): converting`);
    const notes = await convert(src.file, out, cls, src.root ?? path.dirname(src.file));
    // the entry and its record
    const entry = {
      id: `model:${id}`,
      kind: "model",
      label: opt("--label", src.name ?? id),
      files: [rel],
      source: Object.fromEntries(Object.entries(src.source).filter(([, v]) => v !== undefined)),
      changes: notes.join("; "),
      tags: ["props", ...src.tags.filter((t) => t !== "props")].slice(0, 6),
      credits: "models",
      note: "Added with tools/importModel.mjs; not placed yet.",
      viewer: { group: opt("--group", "Props"), kind: "gltf" },
      import: { collision: opt("--collision", "box"), portals: flag("--portals"), class: cls },
    };
    const m0 = await measureModel(out);
    const h0 = m0.bounds.max[1] - m0.bounds.min[1];
    if (opt("--height")) {
      entry.import.scale = Math.round((+opt("--height") / h0) * 1e6) / 1e6;
      entry.import.scaleNote = `${opt("--height")} m tall, as given at import`;
    } else if (src.expect) {
      const want = Math.max(...src.expect), got = Math.max(...[0, 1, 2].map((a) => m0.bounds.max[a] - m0.bounds.min[a]));
      if (got > 0 && Math.abs(Math.log10(want / got)) > 0.3) {
        entry.import.scale = Math.round((want / got) * 1e6) / 1e6;
        entry.import.scaleNote = `to the source's measured size (${src.expect.map((v) => v.toFixed(2)).join(" × ")} m)`;
      }
    }
    const { rec, m } = await makeRecord(entry, out, P);
    entry.import = rec;
    const v = await validateModel(out);
    const { problems } = judge(entry, m, v);
    for (const p of problems) say(`  ${p.level}: ${p.code}: ${p.message}`);
    say(`  ${m.tris.toLocaleString("en")} triangles, textures ${m.texMax}px, ${(m.bytes / 1e6).toFixed(2)} MB, ${rec.height} m high; validator ${v.errors} errors, ${v.warnings} warnings`);
    if (problems.some((p) => p.level === "error")) {
      if (!flag("--dry") && fs.existsSync(out)) fs.unlinkSync(out);
      die("it doesn't pass the import check: nothing added");
    }
    if (flag("--dry")) {
      const keep = path.join(P.S, "import-dry", id);
      fs.mkdirSync(keep, { recursive: true });
      fs.copyFileSync(out, path.join(keep, `${id}.gltf.json`));
      fs.writeFileSync(path.join(keep, "entry.json"), JSON.stringify(entry, null, 2) + "\n");
      say(`dry run: nothing in the project changed; the model and its entry are in ${path.relative(P.S, keep)}/`);
      return;
    }
    // the registry (read again just before writing: other work may have changed it), after the last model entry
    const reg = JSON.parse(fs.readFileSync(P.REGISTRY, "utf8"));
    const last = reg.entries.map((e) => e.kind).lastIndexOf("model");
    reg.entries.splice(last + 1, 0, entry);
    fs.writeFileSync(P.REGISTRY, JSON.stringify(reg, null, 2) + "\n");
    say(`  added model:${id} (${rel}) to the registry`);
    const run = (cmd, a, o = {}) => execFileSync(cmd, a, { cwd: o.cwd ?? P.S, stdio: "inherit", env: process.env });
    // the Models page's list is made from the registry: build it before its thumbnail
    const esb = path.join(P.PORT, "node_modules/.bin/esbuild");
    run(esb, ["src/models/index.tsx", "--bundle", "--format=esm", "--jsx=automatic", "--minify", "--target=es2022", "--outfile=ws/models/models.tmp.js", '--define:process.env.NODE_ENV="production"', "--log-level=warning", ...(process.env.PORTALS_ROOT ? ["--preserve-symlinks"] : [])], { cwd: P.PORT });
    fs.renameSync(path.join(P.PORT, "ws/models/models.tmp.js"), path.join(P.PORT, "ws/models/models.js"));
    fs.renameSync(path.join(P.PORT, "ws/models/models.tmp.css"), path.join(P.PORT, "ws/models/models.css"));
    if (!flag("--no-thumb")) run(path.join(P.S, "tools/bslot.sh"), ["node", path.join(P.S, "tools/thumbs.js"), id]);
    run("node", [path.join(P.S, "tools/modelRecords.mjs"), "--write", "--only", `model:${id}`]);
    run("node", [path.join(P.S, "tools/credits.mjs")]);
    run("node", [path.join(P.S, "tools/refs.mjs")]);
    say(`done: model:${id}. Next: node tools/check.mjs; build the game and the Levels page (their registry is bundled); look at it on the Models page (#model=${id}) and in the room (MODELS-SKILL.md §5).`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
await main();
