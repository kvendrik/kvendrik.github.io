// The studio's data files (DATA.md): each passes its schema (types, ranges), is for its table at the version the code
// reads, carries its data's rev, and is written as the one writer writes it. The schemas are TypeScript next to the code,
// so this builds tools/applyData.ts (the same code the pages and the apply tool use) and runs its --check.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

export default {
  id: "data-schema",
  title: "Data files pass their schemas",
  run(ctx, report) {
    const PORT = ctx.paths.PORT;
    const src = path.join(PORT, "tools", "applyData.ts");
    if (!fs.existsSync(path.join(PORT, "data", "mix.json"))) return report.info("no-data", "no data/ folder here");
    if (!fs.existsSync(src)) return report.error("no-tool", "tools/applyData.ts is missing: the data files can't be checked");
    const esbuild = path.join(PORT, "node_modules", ".bin", "esbuild");
    if (!fs.existsSync(esbuild)) return report.warn("no-esbuild", "esbuild isn't installed (npm ci in port/): the data files weren't checked");
    const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "portals-data-")), "applyData.cjs");
    try {
      execFileSync(esbuild, ["tools/applyData.ts", "--bundle", "--platform=node", "--format=cjs", `--outfile=${out}`, "--log-level=error"], { cwd: PORT });
      let text;
      try {
        text = execFileSync("node", [out, "--check", "--root", PORT], { cwd: PORT, encoding: "utf8" });
      } catch (e) {
        text = String(e.stdout ?? "");
        if (!/^(ok|FAIL)\s/m.test(text)) return report.error("check-failed", `applyData --check: ${e.stderr || e.message}`);
      }
      for (const line of text.split("\n")) {
        const m = /^(ok|FAIL)\s+(\S+)(?:\s+\(rev (\w+)\)|: (.*))?$/.exec(line.trim());
        if (!m) continue;
        if (m[1] === "FAIL") report.error("data-file", m[4] ?? "doesn't pass", m[2]);
        else report.info("data-file", `rev ${m[3]}`, m[2]);
      }
    } finally {
      fs.unlinkSync(out);
      fs.rmdirSync(path.dirname(out));
    }
  },
};
