// The model import check (Studio M3; ASSETS.md "Import records", MODELS-SKILL.md §10). For every model in the
// registry: its import record is there; its file passes the Khronos glTF validator (gltf-validator) and is measured with
// glTF Transform (tools/modellib.mjs) against the record's budget (triangles, the largest texture, the file's size); its
// origin isn't wild (far from the model); its real size isn't wild (wrong units); the record's numbers are the file's
// (tools/modelRecords.mjs --write refreshes them); a shipped placeable model has its thumbnail (tools/thumbs.js). And for
// every prop in a level: its `kind` is one the game has (static, portals, pickup, hands; no physics), and its model can do it.
//   error: no record; validator errors; over budget; a bad origin; a wild size; a bad collision box; a prop kind the game
//          doesn't have, or a prop whose model isn't in the catalogue
//   warn:  an accepted problem (`accept` in the record, with why); the record out of step with the file; an origin over
//          twice the model's size away; no thumbnail; "portals" on a model whose record says no portals; a solid kind on a
//          model with collision "none"; a "hands" prop no clip in its level binds
import path from "node:path";
import { judge, measureModel, modelFile, placeable, validateModel } from "../modellib.mjs";

const KINDS = ["static", "portals", "pickup", "hands"];

export default {
  id: "models",
  title: "Every model passes the validator, its budget and its import record; level props have kinds the game has",
  async run(ctx, report) {
    const R = ctx.registry;
    let have;
    try {
      await import("../modellib.mjs").then((m) => m.gltfModules());
      have = true;
    } catch (e) {
      have = false;
      report.warn("no-packages", `glTF Transform or the glTF validator isn't installed (npm ci in port/): the models weren't measured (${String(e.message).split("\n")[0]})`);
    }
    for (const e of R.entries.filter((x) => x.kind === "model")) {
      const rec = e.import;
      if (!rec) {
        report.error("no-record", `${e.id}: no import record (node tools/modelRecords.mjs --write)`, "assets/registry.json");
        continue;
      }
      const f = modelFile(e);
      if (!f) continue; // made in code (the hands)
      const abs = ctx.fileOnDisk(f);
      if (!abs) continue; // the registry check reports a missing file
      if (have) {
        const [m, v] = await Promise.all([measureModel(abs), validateModel(abs)]);
        const { problems } = judge(e, m, v);
        for (const p of problems) report[p.level](p.code, `${e.id}: ${p.message}`, f);
        if (!problems.some((p) => p.level === "error")) report.info("ok", `${e.id}: ${m.tris.toLocaleString("en")} triangles, ${m.texMax}px, ${(m.bytes / 1e6).toFixed(2)} MB (${rec.class ?? "room"}), validator ${v.errors} errors ${v.warnings} warnings`, f);
      }
      if (placeable(e)) {
        const t = rec.thumb;
        if (!t) report.warn("no-thumb", `${e.id}: no thumbnail for the pickers (tools/bslot.sh node tools/thumbs.js ${e.id.slice(6)})`, f);
        else if (!ctx.fileOnDisk(t)) report.error("thumb-missing", `${e.id}: its thumbnail ${t} is missing (tools/bslot.sh node tools/thumbs.js ${e.id.slice(6)})`, f);
      }
    }
    // level props: their kinds
    for (const { id, file, json } of ctx.levels) {
      const where = path.relative(ctx.paths.PORT, file);
      // the pieces a clip's slots name (a trigger's or the opening's `bind`), for "hands" props
      const bound = new Set();
      const walkBind = (v) => {
        if (Array.isArray(v)) v.forEach(walkBind);
        else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) k === "bind" && x && typeof x === "object" ? Object.values(x).forEach((b) => bound.add(b)) : walkBind(x);
      };
      walkBind(json);
      for (const p of json.pieces ?? []) {
        if (p.kit !== "prop") continue;
        const ref = p.params?.file;
        const e = typeof ref === "string" ? (ref.startsWith("model:") ? R.resolve(ref) : R.entries.find((x) => x.kind === "model" && x.files.some((f) => path.basename(f).replace(/\.(gltf\.json|gltf|glb)$/i, "") === ref))) : null;
        if (!e) {
          report.error("prop-model", `${id}#${p.id}: its model "${ref}" isn't in the catalogue`, where);
          continue;
        }
        if (p.kind === undefined) continue;
        if (p.kind === "physics") report.error("prop-kind", `${id}#${p.id}: kind "physics": the game has no physics (its collision is boxes); use static, portals, pickup or hands`, where);
        else if (!KINDS.includes(p.kind)) report.error("prop-kind", `${id}#${p.id}: kind "${p.kind}" isn't one the game has (static, portals, pickup, hands)`, where);
        else if (p.kind === "portals" && !e.import?.portals) report.warn("prop-portals", `${id}#${p.id}: kind "portals", but ${e.id}'s record says no portals land on it (set "portals": true in its record if they should)`, where);
        if (p.kind === "hands" && !bound.has(p.id)) report.warn("prop-hands", `${id}#${p.id}: kind "hands" (drawn by the hands), but no clip in the level binds it: nothing draws it`, where);
        if ((p.kind === "static" || p.kind === "portals") && e.import?.collision === "none") report.warn("prop-no-box", `${id}#${p.id}: kind "${p.kind}", but ${e.id}'s record has collision "none": it has no box`, where);
      }
    }
  },
};
