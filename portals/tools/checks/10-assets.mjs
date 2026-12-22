// The asset catalogue's own checks (ASSETS.md): the registry is whole and every reference resolves.
import fs from "node:fs";
import path from "node:path";
import { ID_RE, KINDS, isMetaFile } from "../assetlib.mjs";

const registry = {
  id: "registry",
  title: "The asset registry: ids, kinds, files, and what the release publishes",
  run(ctx, report) {
    const { entries, byId, alias } = ctx.registry;
    const seen = new Set();
    for (const e of entries) {
      if (!ID_RE.test(e.id)) report.error("bad-id", `"${e.id}" is not a typed id (${KINDS.join(", ")}: then letters, digits, - _ .)`, e.id);
      if (seen.has(e.id)) report.error("duplicate-id", `"${e.id}" is in the registry twice`, e.id);
      seen.add(e.id);
      if (e.id.split(":")[0] !== e.kind) report.error("kind-mismatch", `"${e.id}" says kind "${e.kind}"`, e.id);
      if (!Array.isArray(e.files)) report.error("no-files", `"${e.id}" has no files list`, e.id);
      if (!e.files?.length && !e.module) report.error("no-files", `"${e.id}" has neither files nor a module that makes it`, e.id);
      if (e.module && !fs.existsSync(path.join(ctx.paths.PORT, e.module))) report.error("module-missing", `"${e.id}": its module ${e.module} doesn't exist`, e.id);
      for (const f of e.files ?? []) if (!ctx.fileOnDisk(f)) report.error("file-missing", `"${e.id}": ${f} is in neither build (out/, ws/)`, e.id);
    }
    for (const [from, to] of alias) {
      if (byId.has(from)) report.error("alias-shadows", `alias "${from}" is also an id`, from);
      if (!ctx.registry.resolve(to)) report.error("alias-dangling", `alias "${from}" → "${to}", which isn't in the registry`, from);
    }
    // what the release publishes against what the registry says ships
    const owner = new Map();
    for (const e of entries) for (const f of e.files ?? []) owner.set(f, e);
    const shipped = new Set(ctx.shipped.map((s) => s.path));
    for (const s of ctx.shipped) {
      if (isMetaFile(s.path)) continue;
      const e = owner.get(s.path);
      if (!e) report.error("unregistered", `${s.path} is published but in no registry entry: add it (ASSETS.md, "Adding an asset")`, s.path);
      else if (e.shipped === false) report.error("shipped-false", `${s.path} is published, but "${e.id}" says it isn't (shipped: false); or add it to release/exclude.json`, e.id);
    }
    for (const e of entries)
      if (e.shipped !== false) for (const f of e.files ?? []) if (ctx.fileOnDisk(f) && !shipped.has(f)) report.error("not-published", `"${e.id}": ${f} won't be published (excluded, or a name the release skips); mark the entry shipped: false or publish it`, e.id);
  },
};

const references = {
  id: "references",
  title: "Every reference names an asset that exists, of the right kind, by its current id",
  run(ctx, report) {
    const { byId, alias, resolve } = ctx.registry;
    for (const r of ctx.refs) {
      const e = resolve(r.id);
      if (!e) {
        const what = r.id.startsWith("model:?") ? `no model file named "${r.id.slice(7)}"` : `no asset "${r.id}"`;
        report.error("unknown", `${r.by} names ${what}${r.field ? ` (${r.field})` : ""}`, r.by);
        continue;
      }
      if (!byId.has(r.id) && alias.has(r.id)) report.error("alias-used", `${r.by} still names "${r.id}", renamed to "${e.id}": change it`, r.by);
      if (r.expect && e.kind !== r.expect) report.error("wrong-kind", `${r.by}: "${r.field}" wants a ${r.expect}, "${r.id}" is a ${e.kind}`, r.by);
      if (ID_RE.test(r.id) && r.id.split(":")[0] !== e.kind) report.error("wrong-kind", `${r.by}: "${r.id}" is written as a ${r.id.split(":")[0]}, the entry is a ${e.kind}`, r.by);
    }
    // files named in code without asset(): fine until that code is next touched; listed so they get moved over
    const byFile = new Map();
    for (const r of ctx.refs) if (r.via === "name") byFile.set(r.by, [...new Set([...(byFile.get(r.by) ?? []), r.id])]);
    for (const [by, ids] of byFile) report.info("by-name", `${by} names ${ids.join(", ")} by file name, not through asset()`, by);
    // orphans: published files nothing names (a warning: their credits are kept for nothing)
    for (const e of ctx.registry.entries) {
      if (e.shipped === false || !e.files?.length) continue;
      if (!(ctx.refsMap[e.id]?.usedBy ?? []).length) report.warn("orphan", `"${e.id}" is published but no level, data file, page or code names it`, e.id);
    }
  },
};

// The Animations page's clips (src/timeline/clips) and the catalogue's clip: entries are the same list.
const clips = {
  id: "clips",
  title: "The Animations page's clips are the catalogue's clip: entries",
  run(ctx, report) {
    const dir = path.join(ctx.paths.PORT, "src/timeline/clips");
    if (!fs.existsSync(dir)) return;
    const ids = new Set();
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".ts"))) {
      const t = fs.readFileSync(path.join(dir, f), "utf8");
      for (const m of t.matchAll(/^export const \w+: Clip = \{\s*\n\s*id: "([\w-]+)"/gm)) ids.add(m[1]);
      for (const m of t.matchAll(/\bknifeClip\("([\w-]+)"/g)) ids.add(m[1]);
    }
    const reg = new Set(ctx.registry.entries.filter((e) => e.kind === "clip").map((e) => e.id.slice(5)));
    for (const id of ids) if (!reg.has(id)) report.warn("clip-unregistered", `the Animations page has clip "${id}"; add clip:${id} to the registry`, `clip:${id}`);
    for (const id of reg) if (!ids.has(id)) report.warn("clip-gone", `clip:${id} is in the registry but not on the Animations page`, `clip:${id}`);
  },
};

export default [registry, references, clips];
