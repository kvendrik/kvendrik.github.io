// The asset catalogue's shared code for the Node tools (refs.mjs, credits.mjs, check.mjs and tools/checks/*.mjs): the
// project's folders, the registry (port/assets/registry.json), the files a release publishes as assets, and the scan
// that finds every reference to an asset in the levels, the data files and the code. ASSETS.md describes it all.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The project root: the folder above tools/ (or PORTALS_ROOT); the source is <root>/port when that holds src, else <root>.
export function paths() {
  const S = path.resolve(process.env.PORTALS_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
  const PORT = fs.existsSync(path.join(S, "port/src")) ? path.join(S, "port") : S;
  const OUT = path.resolve(process.env.OUT_DIR || path.join(PORT, "out")), WS = path.resolve(process.env.WS_DIR || path.join(PORT, "ws"));
  const ASSETS = path.join(PORT, "assets");
  return { S, PORT, OUT, WS, ASSETS, REGISTRY: path.join(ASSETS, "registry.json"), REFS: path.join(ASSETS, "refs.json"), TEMPLATE: path.join(ASSETS, "credits.template.md") };
}

export const KINDS = ["model", "tex", "sound", "voice", "music", "clip", "font", "image"];
export const ID_RE = new RegExp(`^(${KINDS.join("|")}):[A-Za-z0-9][\\w.-]*$`);
export const stem = (f) => path.basename(f).replace(/\.(gltf\.json|[a-z0-9]+)$/i, "");

export function loadRegistry(P = paths()) {
  const reg = JSON.parse(fs.readFileSync(P.REGISTRY, "utf8"));
  const byId = new Map(reg.entries.map((e) => [e.id, e]));
  const alias = new Map((reg.aliases ?? []).map((a) => [a.from, a.to]));
  const resolve = (id) => {
    for (let n = 0; !byId.has(id) && alias.has(id) && n < 8; n++) id = alias.get(id);
    return byId.get(id) ?? null;
  };
  return { reg, entries: reg.entries, byId, alias, resolve };
}

export function walk(d, skip = () => false) {
  if (!fs.existsSync(d)) return [];
  const out = [];
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (skip(p, e)) continue;
    if (e.isDirectory()) out.push(...walk(p, skip));
    else if (e.isFile()) out.push(p);
  }
  return out;
}

// ------------------------------------------------------------------------------------------------- shipped files
// Every file the release publishes under public/portals/assets/, as release.mjs picks them (keep the two in step): out/assets
// (as assets/…), and models/ and sounds/ from both builds (as models/…, sounds/…: the paths the code and the registry
// use), without release/exclude.json, the notes and the pages' own files. Returns [{ path, abs }], one per path.
export function shippedFiles(P = paths()) {
  const exPath = [path.join(P.S, "release/exclude.json")].find((f) => fs.existsSync(f));
  const EXCLUDE = exPath ? JSON.parse(fs.readFileSync(exPath, "utf8")) : [];
  const excluded = (f) => EXCLUDE.some((e) => f.endsWith("/" + e.replace(/^port\//, "")));
  const assetOk = (f) => (!excluded(f) && !/\.(py|txt|md|orig|bak)$/.test(f)) || /(CREDITS|LICENSE).*\.txt$/.test(f);
  const pageFile = (f) => /\.(html|js|css)$/.test(f) && fs.existsSync(path.join(path.dirname(f), "index.html"));
  const generated = (f) => path.basename(f) === "refs.json"; // the Models page's refs.json, published with the page
  const out = new Map();
  const visit = (dir, prefix, ok, seen = new Set()) => {
    if (!fs.existsSync(dir)) return;
    const real = fs.realpathSync(dir);
    if (seen.has(real)) return; // a link back into a folder being walked (out/assets/assets)
    const inner = new Set(seen).add(real);
    for (const n of fs.readdirSync(dir)) {
      if (n === ".DS_Store" || n === "__pycache__" || n === "node_modules" || n === ".git") continue;
      const p = path.join(dir, n), st = fs.statSync(p);
      if (st.isDirectory()) visit(p, `${prefix}${n}/`, ok, inner);
      else if (ok(p) && !out.has(prefix + n)) out.set(prefix + n, { path: prefix + n, abs: p });
    }
  };
  visit(path.join(P.OUT, "assets"), "assets/", assetOk);
  for (const b of [P.OUT, P.WS]) for (const d of ["models", "sounds"]) visit(path.join(b, d), `${d}/`, (f) => assetOk(f) && !pageFile(f) && !generated(f));
  return [...out.values()].sort((a, b) => a.path.localeCompare(b.path));
}
// Notes that travel with the assets and are not assets themselves.
export const isMetaFile = (p) => /(^|\/)(CREDITS|LICENSE)[^/]*\.txt$/.test(p);
// A registry path to the file in the working copy (null if neither build has it).
export function fileOnDisk(p, P = paths()) {
  const c = p.startsWith("assets/") ? [path.join(P.OUT, p)] : [path.join(P.OUT, p), path.join(P.WS, p)];
  return c.find((f) => fs.existsSync(f)) ?? null;
}

// ------------------------------------------------------------------------------------------------- references
// A reference: { id, by, via, expect?, field? }. `by` is what refers: code:src/<file>, level:<id>#<piece or trigger>,
// data:<file>. `via`: "asset()" (the helper, the convention), "level" or "data" (a field of a level or data file), or
// "name" (a file named in code without the helper: the code before the catalogue; the check lists these).
const stripComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " ")).replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");
const HELPER = /\b(?:asset|assetFiles|assetEntry|hasAsset)\(\s*(["'`])([^"'`$\s]+)\1/g;
const LITERAL = /(["'`])((?:\\.|(?!\1)[^\\\n])*)\1/g;

export function scanRefs(P = paths(), R = loadRegistry(P)) {
  const refs = [];
  const rel = (f) => path.relative(P.PORT, f).split(path.sep).join("/");
  // file names to entries, for the code that names a file directly
  // (a bare name counts when it is distinctive, or, for a model, in a file that loads .gltf.json models by name; a folder
  // name counts for the one entry whose files fill it)
  const byBase = new Map(), byStem = new Map(), byModel = new Map(), byDir = new Map();
  const push = (m, k, id) => m.set(k, [...new Set([...(m.get(k) ?? []), id])]);
  for (const e of R.entries)
    for (const f of e.files) {
      push(byBase, path.basename(f), e.id);
      const s = stem(f);
      if (s.length >= 8 && /[_-]/.test(s)) push(byStem, s, e.id);
      if (e.kind === "model") push(byModel, s, e.id);
      push(byDir, path.dirname(f), e.id);
    }
  const byModule = new Map();
  for (const e of R.entries) if (e.module) push(byModule, e.module, e.id);
  const named = (L, loadsModels) => {
    const base = L.replace(/^.*\//, "");
    if (byBase.has(base) && (L === base || L.endsWith("/" + base))) return byBase.get(base);
    if (byStem.has(L)) return byStem.get(L);
    if (loadsModels && byModel.has(base) && (L === base || L.endsWith("/" + base))) return byModel.get(base);
    if (byDir.get(L)?.length === 1) return byDir.get(L); // a folder that holds one entry's files only (assets/carvings)
    return null;
  };

  // 1. code: src/**/*.{ts,tsx,js,mjs,css}, and the page fragments (out/index.html, ws/**/index.html) as page:<path>
  const code = walk(path.join(P.PORT, "src"), (p, e) => e.isFile() && !/\.(ts|tsx|js|mjs|css)$/.test(p)).filter((f) => !/\.(orig|bak)$/.test(f));
  const pages = [path.join(P.OUT, "index.html"), ...walk(P.WS, (p, e) => e.isDirectory() && /(^|\/)(assets|sounds)$/.test(p) && path.dirname(p) === P.WS).filter((f) => path.basename(f) === "index.html")].filter((f) => fs.existsSync(f));
  for (const f of [...code, ...pages]) {
    const page = f.endsWith(".html");
    const by = page ? `page:${path.relative(path.dirname(P.OUT), f).split(path.sep).join("/")}` : `code:${rel(f)}`;
    if (!page && rel(f) === "src/shared/assets.ts") continue;
    const t = page ? fs.readFileSync(f, "utf8") : stripComments(fs.readFileSync(f, "utf8"));
    for (const m of t.matchAll(HELPER)) refs.push({ id: m[2], by, via: "asset()" });
    // a thing made in code (music, clips, the procedural hands: `module`) is used by the files that import its module
    if (!page)
      for (const m of t.matchAll(/\bfrom\s+["']([.][^"']+)["']/g)) {
        const base = path.join(path.dirname(f), m[1]);
        const hit = ["", ".ts", ".tsx", ".js", ".mjs"].map((x) => rel(base + x)).find((r) => byModule.has(r));
        for (const id of hit ? byModule.get(hit) : []) refs.push({ id, by, via: "import" });
      }
    const seen = new Set(), loadsModels = t.includes("gltf.json");
    for (const m of t.matchAll(LITERAL)) {
      const L = m[2];
      if (!L || L.length < 3 || ID_RE.test(L)) continue;
      for (const id of named(L, loadsModels) ?? []) if (!seen.has(id)) seen.add(id), refs.push({ id, by, via: "name" });
    }
  }

  // 2. levels: levels/*.level.json. Today's fields name assets by their own words (a prop's file, a trigger's say and
  // clip); any typed id anywhere in the file counts too, so a level that names "model:…" needs no change here.
  const FIELD = { file: "model", say: "voice", clip: "clip", bed: "sound" }; // (Studio M5: a sound zone's bed; an emitter's files are typed ids in a list)
  const modelByStem = (s) => R.entries.find((e) => e.kind === "model" && e.files.some((f) => stem(f) === s))?.id ?? null;
  for (const f of walk(path.join(P.PORT, "levels")).filter((f) => /\.level\.json$/.test(f) && !f.includes(`${path.sep}proposals${path.sep}`))) {
    let L;
    try {
      L = JSON.parse(fs.readFileSync(f, "utf8"));
    } catch {
      continue;
    }
    const lid = L.id ?? path.basename(f, ".level.json");
    const visit = (o, owner) => {
      if (Array.isArray(o)) return o.forEach((x) => visit(x, owner));
      if (!o || typeof o !== "object") return;
      const here = typeof o.id === "string" ? o.id : owner;
      for (const [k, v] of Object.entries(o)) {
        const by = `level:${lid}${here ? "#" + here : ""}`;
        if (typeof v === "string" && ID_RE.test(v)) refs.push({ id: v, by, via: "level", field: k, expect: FIELD[k] });
        else if (typeof v === "string" && FIELD[k] && !v.includes(":")) {
          const id = FIELD[k] === "model" ? modelByStem(v) ?? `model:?${v}` : `${FIELD[k]}:${v}`;
          refs.push({ id, by, via: "level", field: k, expect: FIELD[k] });
        } else if (Array.isArray(v) && v.some((x) => typeof x === "string" && ID_RE.test(x))) {
          for (const x of v) if (typeof x === "string" && ID_RE.test(x)) refs.push({ id: x, by, via: "level", field: k });
        } else if (v && typeof v === "object") visit(v, here);
      }
    };
    visit(L.pieces ?? [], null);
    visit(L.triggers ?? [], null);
    for (const k of Object.keys(L)) if (k !== "pieces" && k !== "triggers") visit({ [k]: L[k] }, null);
  }

  // 3. data files: port/data/**/*.json and any other JSON in src/ (the tuning tables, clip edits): typed ids in them.
  const data = [...walk(path.join(P.PORT, "data")), ...walk(path.join(P.PORT, "src"))].filter((f) => f.endsWith(".json"));
  for (const f of data) {
    let J;
    try {
      J = JSON.parse(fs.readFileSync(f, "utf8"));
    } catch {
      continue;
    }
    const by = `data:${rel(f)}`;
    const visit = (o, k) => {
      if (typeof o === "string" && ID_RE.test(o)) refs.push({ id: o, by, via: "data", field: k });
      else if (Array.isArray(o)) o.forEach((x) => visit(x, k));
      else if (o && typeof o === "object") for (const [kk, v] of Object.entries(o)) visit(v, kk);
    };
    visit(J, null);
  }
  return refs;
}

// refs.json: { "<id>": { usedBy: [...], uses: [...] } } for every registry id (empty lists when nothing names it), every
// id something names, and every level, data and code file that names one (its "uses"). An entry made in code (a clip, a
// piece of music: `module`) also "uses" what its module names. `byName` lists the users that name a file without asset().
export function refsMap(refs, R) {
  const M = {};
  const at = (k) => (M[k] ??= { usedBy: [], uses: [] });
  for (const e of R.entries) at(e.id);
  const mod = new Map();
  for (const e of R.entries) if (e.module) mod.set(`code:${e.module}`, [...(mod.get(`code:${e.module}`) ?? []), e.id]);
  for (const r of refs) {
    at(r.id).usedBy.push(r.by);
    if (r.via === "name") (at(r.id).byName ??= []).push(r.by);
    const owner = r.by.replace(/#.*$/, "");
    at(owner).uses.push(r.id);
    for (const id of mod.get(owner) ?? []) at(id).uses.push(r.id);
  }
  const out = {};
  for (const k of Object.keys(M).sort()) {
    const v = M[k];
    out[k] = { usedBy: [...new Set(v.usedBy)].sort(), uses: [...new Set(v.uses)].sort() };
    if (v.byName) out[k].byName = [...new Set(v.byName)].sort();
  }
  return out;
}
