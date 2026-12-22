// Licences and credits (ASSETS.md): every entry has an SPDX licence, CC BY ones carry what attribution needs, and
// credits.md is what the registry makes.
import fs from "node:fs";
import path from "node:path";
import { generateCredits } from "../credits.mjs";

// The SPDX ids in use or likely next; anything else must be LicenseRef-<name> (SPDX's form for a licence it doesn't list).
export const SPDX = new Set(["CC0-1.0", "CC-BY-4.0", "CC-BY-3.0", "CC-BY-SA-4.0", "CC-BY-SA-3.0", "MIT", "OFL-1.1", "Apache-2.0", "BSD-3-Clause", "Unlicense"]);

const licences = {
  id: "licences",
  title: "Every entry has an SPDX licence; CC BY entries have title, author and link",
  run(ctx, report) {
    for (const e of ctx.registry.entries) {
      const s = e.source ?? {};
      const lic = s.licence;
      if (!lic) report.error("no-licence", `"${e.id}" has no source.licence`, e.id);
      else if (lic === "UNKNOWN") report.warn("licence-unknown", `"${e.id}": licence not recorded (UNKNOWN). Find it in the notes or ask the owner; never guess`, e.id);
      else if (!SPDX.has(lic) && !/^LicenseRef-[\w.-]+$/.test(lic)) report.error("bad-licence", `"${e.id}": "${lic}" is not an SPDX id (or LicenseRef-<name>)`, e.id);
      if (/^CC-BY/.test(lic ?? "")) {
        const level = e.shipped === false ? "warn" : "error";
        const works = s.parts?.length ? s.parts : [s];
        for (const w of works)
          for (const k of ["title", "author", "url"])
            if (!w[k]) report[level]("attribution", `"${e.id}"${w !== s ? ` (part "${w.title ?? w.label ?? "?"}")` : ""}: CC BY needs its ${k}`, e.id);
        if (!e.changes) report.warn("no-changes", `"${e.id}": CC BY asks to say what was changed (changes)`, e.id);
      }
      if (e.licenceFile && e.shipped !== false && !ctx.shipped.some((f) => f.path === e.licenceFile)) report.error("licence-file", `"${e.id}": its licence file ${e.licenceFile} isn't published`, e.id);
    }
  },
};

const credits = {
  id: "credits",
  title: "credits.md is what the registry and the template make",
  run(ctx, report) {
    const { text, problems } = generateCredits(ctx.paths);
    for (const p of problems) report.error("template", p);
    for (const f of [path.join(ctx.paths.OUT, "credits.md"), path.join(ctx.paths.WS, "credits.md")])
      if (fs.existsSync(path.dirname(f)) && (!fs.existsSync(f) || fs.readFileSync(f, "utf8") !== text))
        report.error("credits-stale", `${path.relative(ctx.paths.S, f)} differs from the registry: run node tools/credits.mjs (and edit the registry or the template, never credits.md)`, path.relative(ctx.paths.S, f));
  },
};

export default [licences, credits];
