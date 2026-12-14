// The models' shared code for the Node tools (MODELS-SKILL.md §10, ASSETS.md "Import records"): reads a model file with
// glTF Transform, measures it the way the game places it (triangles, textures, file size, the bounds with every node's
// transform, each mesh part's bounds), runs the Khronos glTF validator on it, and makes or checks an entry's import
// record. Used by tools/checks/50-models.mjs, tools/modelRecords.mjs, tools/importModel.mjs and tools/thumbs.js.
//
// The packages are port/'s devDependencies (npm ci in port/): @gltf-transform/core, /extensions, /functions 4.5.1,
// gltf-validator 2.0.0-dev.3.10, meshoptimizer 1.0.1 (simplify), sharp (texture resizing). They are resolved from
// port/node_modules, so the tools work from <root>/tools without an install of their own.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { paths } from "./assetlib.mjs";

const P = paths();
const req = createRequire(path.join(P.PORT, "package.json"));
const load = async (name) => import(pathToFileURL(req.resolve(name)).href);
let mods = null;
export async function gltfModules() {
  if (mods) return mods;
  const [core, ext, fn] = await Promise.all([load("@gltf-transform/core"), load("@gltf-transform/extensions"), load("@gltf-transform/functions")]);
  mods = { core, ext, fn, validator: req("gltf-validator") };
  return mods;
}
export const requireFromPort = (name) => req(name);
export const importFromPort = load;

export async function readModel(file) {
  const { core, ext } = await gltfModules();
  const io = new core.NodeIO().registerExtensions(ext.ALL_EXTENSIONS);
  return { io, doc: await io.read(file) };
}

// ---- measuring ------------------------------------------------------------------------------------------------------
const mul = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
const corners = (min, max) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]]);
const grow = (b, p) => {
  for (let a = 0; a < 3; a++) (b.min[a] = Math.min(b.min[a], p[a])), (b.max[a] = Math.max(b.max[a], p[a]));
};
const empty = () => ({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
const trisOf = (prim) => {
  const mode = prim.getMode();
  const n = prim.getIndices()?.getCount() ?? prim.getAttribute("POSITION")?.getCount() ?? 0;
  return mode === 4 ? n / 3 : mode === 5 || mode === 6 ? Math.max(0, n - 2) : 0;
};

// A model file's numbers: { bytes, tris, verts, meshes (drawn primitives), materials, textures [{ name, w, h, mime, bytes }],
// texMax, bounds { min, max } (file units, every node's transform applied: what three's Box3.setFromObject gives),
// parts [{ min, max }] (each drawn primitive's bounds, tallest first: a prop's `part` index, as cistern.ts picks it) }.
export async function measureModel(file) {
  const { core } = await gltfModules();
  const { doc } = await readModel(file);
  const root = doc.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  let tris = 0, verts = 0, meshes = 0;
  const bounds = empty(), parts = [];
  scene?.traverse((node) => {
    const mesh = node.getMesh();
    if (!mesh) return;
    const m = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute("POSITION");
      if (!pos) continue;
      meshes++;
      tris += trisOf(prim);
      verts += pos.getCount();
      const b = empty();
      for (const c of corners(pos.getMin([]), pos.getMax([]))) grow(b, mul(m, c));
      grow(bounds, b.min), grow(bounds, b.max);
      parts.push(b);
    }
  });
  parts.sort((a, b) => b.max[1] - b.min[1] - (a.max[1] - a.min[1]));
  const textures = root.listTextures().map((t) => {
    const size = t.getSize() ?? core.ImageUtils.getSize(t.getImage(), t.getMimeType()) ?? [0, 0];
    return { name: t.getName() || t.getURI() || "", w: size[0], h: size[1], mime: t.getMimeType(), bytes: t.getImage()?.byteLength ?? 0 };
  });
  return {
    bytes: fs.statSync(file).size,
    tris: Math.round(tris),
    verts,
    meshes,
    materials: root.listMaterials().length,
    textures,
    texMax: textures.reduce((m, t) => Math.max(m, t.w, t.h), 0),
    bounds,
    parts,
    skinned: root.listSkins().length > 0,
    animations: root.listAnimations().length,
  };
}

// The Khronos validator's report: { errors, warnings, infos, hints, messages: [{ code, message, severity, pointer }] }.
export async function validateModel(file, maxIssues = 2000) {
  const { validator } = await gltfModules();
  const bytes = new Uint8Array(fs.readFileSync(file));
  const glb = bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46;
  const r = await validator.validateBytes(bytes, {
    uri: glb ? "model.glb" : "model.gltf",
    maxIssues,
    externalResourceFunction: (uri) => {
      const f = path.join(path.dirname(file), decodeURIComponent(uri));
      return fs.existsSync(f) ? Promise.resolve(new Uint8Array(fs.readFileSync(f))) : Promise.reject(new Error(`missing ${uri}`));
    },
  });
  return { errors: r.issues.numErrors, warnings: r.issues.numWarnings, infos: r.issues.numInfos, hints: r.issues.numHints, messages: r.issues.messages };
}

// ---- the import record ----------------------------------------------------------------------------------------------
// Euler XYZ (three's default order), as the Models page turns a model to rest (`rot`).
function rotMatrix([x, y, z]) {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  const ae = a * e, af = a * f, be = b * e, bf = b * f;
  // three's Matrix4.makeRotationFromEuler, order XYZ (column-major)
  return [c * e, af + be * d, bf - ae * d, 0, -c * f, ae - bf * d, be + af * d, 0, d, -b * c, a * c, 0, 0, 0, 0, 1];
}
export function turned(b, rot) {
  if (!rot || rot.every((v) => !v)) return { min: b.min.slice(), max: b.max.slice() };
  const m = rotMatrix(rot);
  const out = empty();
  for (const c of corners(b.min, b.max)) grow(out, mul(m, c));
  return out;
}
const r4 = (v) => Math.round(v * 1e4) / 1e4;
const r3 = (v) => Math.round(v * 1e3) / 1e3;

// Budgets by class (MODELS-SKILL.md §2): a background prop, a room-distance prop, a hero prop seen up close.
export const BUDGETS = {
  background: { tris: 5000, tex: 1024, bytes: 5e6 },
  room: { tris: 20000, tex: 1024, bytes: 5e6 },
  hero: { tris: 40000, tex: 2048, bytes: 5e6 },
};
// Wild: an origin this far from the model (in its own largest sizes, and at least this many metres), or a real size out
// of this range, is an error (a file in the wrong units, or exported far from its origin).
export const LIMITS = { originSizes: 10, originMetres: 20, minHeight: 0.01, maxSize: 40 };

// The record's numbers from a measurement: the size and height in metres (after `rot` and `scale`), the pivot (the
// bottom-centre of the turned bounds, in file units: where the game stands it), the origin's distance from it, and the
// numbers the budget is checked against.
export function recordNumbers(m, scale = 1, rot = null) {
  const b = turned(m.bounds, rot);
  const size = [0, 1, 2].map((a) => r4((b.max[a] - b.min[a]) * scale));
  const pivot = [r4((b.min[0] + b.max[0]) / 2), r4(b.min[1]), r4((b.min[2] + b.max[2]) / 2)];
  const origin = r3(Math.hypot(...pivot) * scale);
  const parts = m.parts.length > 1 ? m.parts.slice(0, 12).map((p) => { const t = turned(p, rot); return [0, 1, 2].map((a) => r4((t.max[a] - t.min[a]) * scale)); }) : undefined;
  return { size, height: size[1], pivot, origin, parts, stats: { tris: m.tris, verts: m.verts, meshes: m.meshes, tex: m.texMax, bytes: m.bytes } };
}

// What's wrong with a record against its file's measurement: [{ level: "error" | "warn", code, message }].
export function judge(entry, m, v) {
  const out = [];
  const rec = entry.import ?? {};
  const add = (level, code, message) => out.push({ level, code, message });
  if (v) {
    if (v.errors) add("error", "validator", `glTF validator: ${v.errors} error(s): ${v.messages.filter((x) => x.severity === 0).slice(0, 3).map((x) => `${x.code} ${x.pointer ?? ""}`.trim()).join("; ")}`);
  }
  const b = rec.budget ?? BUDGETS[rec.class ?? "room"];
  if (b) {
    if (m.tris > b.tris) add("error", "budget-tris", `${m.tris.toLocaleString("en")} triangles, budget ${b.tris.toLocaleString("en")}`);
    if (m.texMax > b.tex) add("error", "budget-tex", `a ${m.texMax}px texture, budget ${b.tex}px`);
    if (m.bytes > b.bytes) add("error", "budget-bytes", `${(m.bytes / 1e6).toFixed(2)} MB, budget ${(b.bytes / 1e6).toFixed(2)} MB`);
  }
  const n = recordNumbers(m, rec.scale ?? 1, rec.rot ?? null);
  const big = Math.max(...n.size);
  if (!Number.isFinite(big) || big <= 0) add("error", "no-geometry", "no geometry to measure");
  else {
    if (n.height < LIMITS.minHeight && Math.max(n.size[0], n.size[2]) < LIMITS.minHeight) add("error", "wild-size", `only ${n.height} m high and ${big} m across at scale ${rec.scale ?? 1}: wrong units?`);
    if (big > LIMITS.maxSize) add("error", "wild-size", `${big} m across at scale ${rec.scale ?? 1}: wrong units?`);
    // (a set's parts are each placed on their own, re-centred: where the file's origin is doesn't matter)
    if (rec.set) {
      /* no origin check */
    } else if (n.origin > Math.max(LIMITS.originMetres, LIMITS.originSizes * big)) add("error", "bad-origin", `its origin is ${n.origin} m from its bottom-centre (the model is ${big} m): exported far from its origin`);
    else if (n.origin > Math.max(0.05, 2 * big)) add("warn", "far-origin", `its origin is ${n.origin} m from its bottom-centre (the model is ${big} m); the game stands it by the computed pivot`);
  }
  // the record kept in step with the file (tools/modelRecords.mjs --write puts it right)
  if (rec.stats) {
    const s = n.stats;
    const stale = ["tris", "tex", "bytes"].filter((k) => rec.stats[k] !== s[k]);
    if (stale.length) add("warn", "stale-record", `the record's ${stale.join(", ")} differ from the file (node tools/modelRecords.mjs --write)`);
  }
  const height = rec.set && n.parts ? n.parts[0][1] : n.height;
  if (rec.height !== undefined && Math.abs(rec.height - height) > 1e-3) add("warn", "stale-record", `the record's height ${rec.height} m, the file measures ${height} m (node tools/modelRecords.mjs --write)`);
  if (rec.collision && typeof rec.collision === "object") {
    const c = rec.collision;
    if (!Array.isArray(c.min) || !Array.isArray(c.max) || c.min.length !== 3 || c.max.length !== 3 || c.min.some((x, i) => !(x < c.max[i]))) add("error", "bad-collision", "a hand collision box needs min < max, three numbers each");
  } else if (rec.collision !== undefined && rec.collision !== "box" && rec.collision !== "none") add("error", "bad-collision", `collision "${rec.collision}": box, none, or { min, max }`);
  // `accept`: a known problem a person has looked at and kept, with why (an over-budget hero, a file not shipped): it
  // stays listed, as a warning
  const acc = rec.accept ?? {};
  for (const p of out) if (acc[p.code] && p.level === "error") (p.level = "warn"), (p.message += ` (accepted: ${acc[p.code]})`), (p.accepted = true);
  return { problems: out, numbers: n };
}

export const modelFile = (entry) => entry.files.find((f) => /\.(gltf\.json|gltf|glb)$/.test(f)) ?? null;
export const thumbPath = (entry) => `assets/thumbs/${entry.id.slice("model:".length)}.png`;
export { P as modelPaths };
// A model the Levels page's drawer offers (as src/shared/modelImport.ts placeableModels: keep the two in step): shipped,
// with a file, drawn as a plain model (not the styled knife, not the hands), measured.
export const placeable = (e) => e.kind === "model" && e.files.length > 0 && e.shipped !== false && (e.viewer?.kind ?? "gltf") === "gltf" && !!e.import?.size;

// Before a downloaded glTF is read (tools/importModel.mjs): the parts it names (buffers, images) must be files inside
// the download's folder. glTF Transform resolves each `uri` against the file's folder as it stands, so a .gltf naming
// "../../<anything>", an absolute path or another scheme, or a symbolic link in the archive, would read a local file
// into the output. Returns what is wrong, or null.
export function partsProblem(file, root) {
  const realRoot = fs.realpathSync(root);
  const inside = (p) => p === realRoot || p.startsWith(realRoot + path.sep);
  const st = fs.lstatSync(file);
  if (st.isSymbolicLink()) return `${path.basename(file)} is a symbolic link`;
  if (!inside(fs.realpathSync(file))) return `${path.basename(file)} is outside the download's folder`;
  const raw = fs.readFileSync(file);
  let J;
  try {
    // a .glb: its JSON chunk (which can name outside parts too)
    J = raw.length >= 20 && raw.readUInt32LE(0) === 0x46546c67 ? JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)).toString("utf8")) : JSON.parse(raw.toString("utf8"));
  } catch {
    return `${path.basename(file)} doesn't read as glTF`;
  }
  const base = path.dirname(file);
  for (const part of [...(J.buffers ?? []), ...(J.images ?? [])]) {
    const uri = part?.uri;
    if (typeof uri !== "string" || uri.startsWith("data:")) continue;
    if (/^[a-z][a-z0-9+.-]*:/i.test(uri) || path.isAbsolute(uri)) return `a part not in the download: ${uri}`;
    let dec;
    try {
      dec = decodeURIComponent(uri);
    } catch {
      return `a part's uri doesn't read: ${uri}`;
    }
    for (const p of new Set([path.resolve(base, uri), path.resolve(base, dec)])) {
      if (!inside(p)) return `a part outside the download's folder: ${uri}`;
      let s;
      try {
        s = fs.lstatSync(p);
      } catch {
        continue; // (the other spelling, or missing: glTF Transform says so)
      }
      if (s.isSymbolicLink()) return `a part is a symbolic link: ${uri}`;
      if (!inside(fs.realpathSync(p))) return `a part outside the download's folder: ${uri}`;
    }
  }
  return null;
}
// Every symbolic link under a folder (an archive's), to refuse.
export function linksIn(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isSymbolicLink()) out.push(p);
    else if (e.isDirectory()) out.push(...linksIn(p));
  }
  return out;
}
