// Links between levels and each level's budget (LEVELS.md "Links between levels", "Budgets"). Builds tools/links.ts and
// runs it with the fresh references (ctx.refsMap), then:
//   links  error: a link's level or doorway is missing; the two doorways differ in size or outside (the stair kit:
//                 its vestibule); a shown level links to a level not at Ready (unless the link is a flagged test link,
//                 `flag`, followed only with ?links=<flag>); a link to a level not in the registry
//          warn:  a shown level links into a hidden one
//          note:  a test link (flagged, or hidden to hidden) to a level not at Ready
//   budget error: a level over its budget (triangles, texture memory, draw calls, download) without an accepted
//                 exception (`budget.over.<key>`: a note saying why); the Levels page's graph shows the same in amber
//                 and red as you build
//          note:  over, accepted (with its note); each level's numbers
// Also writes levels/budgets.json (the numbers the Levels page bundles), when they changed.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const fmt = (k, v) => (k === "tris" ? `${Math.round(v / 1000)}k triangles` : k === "draws" ? `${v} draw calls` : k === "textureMB" ? `${v} MB of textures` : `${v} MB to download`);

export default {
  id: "levels-links",
  title: "Links between levels stand, and every level is within its budget",
  run(ctx, report) {
    const PORT = ctx.paths.PORT;
    const esbuild = path.join(PORT, "node_modules", ".bin", "esbuild");
    if (!fs.existsSync(esbuild)) return report.warn("no-esbuild", "esbuild isn't installed (npm ci in port/): links and budgets weren't checked");
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "portals-links-"));
    const out = path.join(dir, "links.cjs"), refs = path.join(dir, "refs.json"), written = path.join(dir, "budgets.json");
    try {
      fs.writeFileSync(refs, JSON.stringify(ctx.refsMap));
      execFileSync(esbuild, ["tools/links.ts", "--bundle", "--platform=node", "--format=cjs", "--alias:three/webgpu=three", `--outfile=${out}`, "--log-level=error"], { cwd: PORT });
      const text = execFileSync("node", [out, "--json", "--refs", refs, "--write", written], { cwd: PORT, encoding: "utf8", maxBuffer: 64 << 20 });
      const { links, budgets } = JSON.parse(text);
      const where = "levels/index.json";
      for (const k of links) {
        for (const f of k.findings) report[f.level](f.code, f.message, where);
        if (!k.findings.some((f) => f.level === "error")) report.info("link", `${k.link}: the doorways match${k.flag ? ` (a test link: ?links=${k.flag})` : ""}`, where);
      }
      for (const [id, b] of Object.entries(budgets.levels)) {
        const at = `levels/${id}.level.json`;
        for (const o of b.over) {
          if (o.accepted) report.info("over-budget-accepted", `${id}: ${fmt(o.k, o.used)}, over its ${fmt(o.k, o.limit)}: accepted ("${o.accepted}")`, at);
          else report.error("over-budget", `${id}: ${fmt(o.k, o.used)}, over its budget of ${fmt(o.k, o.limit)} (lighten it, or accept it in its file: "budget": { "over": { "${o.k}": "why" } })`, at);
        }
        const u = b.usage, B = b.budget;
        report.info("budget", `${id}: ${Math.round(u.tris / 1000)}k / ${Math.round(B.tris / 1000)}k triangles, ${u.textureMB} / ${B.textureMB} MB textures, ${u.draws} / ${B.draws} draw calls, ${u.downloadMB} / ${B.downloadMB} MB download`, at);
      }
      const target = path.join(PORT, "levels", "budgets.json");
      const now = fs.readFileSync(written, "utf8");
      if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== now) fs.writeFileSync(target, now);
    } finally {
      for (const f of [out, refs, written]) if (fs.existsSync(f)) fs.unlinkSync(f);
      fs.rmdirSync(dir);
    }
  },
};
