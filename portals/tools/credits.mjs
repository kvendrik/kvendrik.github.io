// credits.md, generated: the prose of port/assets/credits.template.md (the intro, the code, the inspiration and the
// disclaimer, written by hand) with each "<!-- assets: <section> -->" line replaced by the asset catalogue's entries for
// that section (port/assets/registry.json: an entry's "credits" field names its section; "prose" means the template's
// own words credit it, "none" that it is not listed). ASSETS.md.
//   node tools/credits.mjs            writes out/credits.md and ws/credits.md
//   node tools/credits.mjs --check    exits 1 if either differs from what the registry makes (the release runs this)
//   node tools/credits.mjs --cover <old credits.md>   lists the links, quoted titles and Freesound numbers the old file
//                                     has that the generated one lacks (for a migration, or a review of a big change)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadRegistry, paths } from "./assetlib.mjs";

export const LICENCES = {
  "CC0-1.0": "CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/)",
  "CC-BY-4.0": "CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)",
  "CC-BY-SA-4.0": "CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)",
  MIT: "MIT",
  "OFL-1.1": "SIL Open Font License 1.1",
  "LicenseRef-ElevenLabs-paid-plan": "made on an ElevenLabs paid plan, which includes a commercial licence",
  UNKNOWN: "licence not recorded",
};
const SITES = { sketchfab: "Sketchfab", polyhaven: "Poly Haven (https://polyhaven.com/license)", freesound: "Freesound", ambientcg: "ambientCG (https://ambientcg.com)", elevenlabs: "ElevenLabs" };
const bare = (u) => u.replace(/^https?:\/\/(www\.)?/, "");

// "sounds/steps/dry-01.mp3 … dry-12.mp3" → "sounds/steps/dry-01..12.mp3": runs of numbered files, by folder.
export function compactFiles(files, withDir = true, collapse = files.length > 3) {
  const byDir = new Map();
  for (const f of files) {
    const d = f.includes("/") ? f.slice(0, f.lastIndexOf("/") + 1) : "";
    byDir.set(d, [...(byDir.get(d) ?? []), f.slice(d.length)]);
  }
  const out = [];
  for (const [d, names] of byDir) {
    const runs = [];
    for (const n of names) {
      const m = n.match(/^(.*?)(\d+)(\.[\w.]+)$/), last = runs[runs.length - 1];
      if (m && last && last.pre === m[1] && last.ext === m[3] && +m[2] === last.to + 1 && m[2].length === last.w) last.to = +m[2];
      else runs.push(m ? { pre: m[1], from: +m[2], to: +m[2], w: m[2].length, ext: m[3] } : { name: n });
    }
    const txt = runs.map((r) => (r.name ? r.name : r.from === r.to ? `${r.pre}${String(r.from).padStart(r.w, "0")}${r.ext}` : `${r.pre}${String(r.from).padStart(r.w, "0")}..${String(r.to).padStart(r.w, "0")}${r.ext}`));
    // a long list (more than three files in all, and more than one run here): the names' common start, or a count
    let list = txt;
    if (collapse && txt.length > 1) {
      let pre = names[0];
      for (const n of names) while (!n.startsWith(pre)) pre = pre.slice(0, -1);
      if (pre.length >= 3) list = [`${pre}*`];
      else if (txt.length > 3) list = [` (${names.length} files)`];
    }
    out.push(withDir ? `${d}${list.join(", ")}` : list.join(", "));
  }
  return out.join(", ");
}
const code = (s) => "`" + s + "`";
// "Title" by Author (author's page): the work and who made it, as CC's attribution asks.
function work(s) {
  let w = s.title ? `"${s.title}"` : s.label ?? "";
  if (s.author) w += `${w ? " by " : "By "}${s.author}`;
  if (s.authorUrl) w += ` (${bare(s.authorUrl)})`;
  return w;
}
const where = (s) => [SITES[s.site], LICENCES[s.licence] ?? s.licence].filter(Boolean).join(", ");
const label = (e) => `**${e.label}**${e.shipped === false ? " (not published)" : ""}`;

function renderGroup(list) {
  const e = list[0], s = e.source;
  if (s.parts) {
    // a set or a mix: the files, the licence and changes once, then each recording or scan it was made from
    const lines = [`- ${label(e)} (${code(compactFiles(e.files))}): ${where(s)}${e.changes ? ` — ${e.changes}` : ""}.`];
    for (const p of s.parts) lines.push(`  ${work(p)}${p.url ? ` — ${p.url}` : ""}${p.files?.length && p.files.length < e.files.length ? ` (${compactFiles(p.files, false)})` : ""}`);
    return lines.join("\n");
  }
  if (list.length === 1) {
    const w = work(s);
    return `- ${label(e)} (${code(compactFiles(e.files))}): ${w ? w + ", " : ""}${s.note ?? where(s)}${e.changes ? ` — ${e.changes}` : ""}.${s.url && !s.note ? ` ${s.url}` : ""}`;
  }
  // several entries from one source (the knife and its scan, the voice lines): the source once, then each
  const head = s.title || s.author ? `${work(s)}, ${where(s)}${s.url ? ` — ${s.url}` : ""}` : s.note ?? where(s);
  return [`- ${head}`, ...list.map((x) => `  ${label(x)} (${code(compactFiles(x.files))})${x.transcript ? "" : x.changes ? `: ${x.changes}` : ""}`)].join("\n");
}

export function generateCredits(P = paths()) {
  const R = loadRegistry(P);
  const tpl = fs.readFileSync(P.TEMPLATE, "utf8").replace(/^<!--[\s\S]*?-->\n/, "");
  const sections = new Set([...tpl.matchAll(/^<!-- assets: ([\w-]+) -->$/gm)].map((m) => m[1]));
  const problems = [];
  for (const e of R.entries) if (!["prose", "none"].includes(e.credits) && !sections.has(e.credits)) problems.push(`${e.id}: credits section "${e.credits}" is not in the template`);
  const text = tpl.replace(/^<!-- assets: ([\w-]+) -->$/gm, (m, sec) => {
    const groups = [];
    for (const e of R.entries.filter((x) => x.credits === sec)) {
      const key = e.source.parts ? null : JSON.stringify([e.source.site, e.source.title, e.source.author, e.source.url, e.source.note]);
      const g = key && groups.find((x) => x.key === key);
      if (g) g.list.push(e);
      else groups.push({ key, list: [e] });
    }
    return groups.map((g) => renderGroup(g.list)).join("\n");
  });
  return { text, problems };
}

// What an old credits.md names that the generated one doesn't: links, "quoted titles" and Freesound numbers.
export function coverage(oldText, newText) {
  const items = (t) => new Set([...t.matchAll(/https?:\/\/[^\s)<>`]+?(?=[.,;:]?(?:\s|$|\)|`))/g)].map((m) => m[0]).concat([...t.matchAll(/"([^"\n]{3,})"/g)].map((m) => `"${m[1]}"`)));
  const have = items(newText), ids = new Set([...newText.matchAll(/\b(\d{4,6})\b/g)].map((m) => m[1]));
  const missing = [...items(oldText)].filter((x) => !have.has(x) && !newText.includes(x.replace(/^"|"$/g, "")));
  const lostIds = [...new Set([...oldText.matchAll(/freesound[^\n]*?\b(\d{4,6})\b|^\s+(\d{6})\s/gim)].map((m) => m[1] ?? m[2]))].filter((x) => x && !ids.has(x));
  return { missing, lostIds };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const P = paths();
  const { text, problems } = generateCredits(P);
  for (const p of problems) console.error("credits: " + p);
  const targets = [path.join(P.OUT, "credits.md"), path.join(P.WS, "credits.md")].filter((f) => fs.existsSync(path.dirname(f)));
  const cover = process.argv.indexOf("--cover");
  if (cover > 0) {
    const { missing, lostIds } = coverage(fs.readFileSync(process.argv[cover + 1], "utf8"), text);
    console.log(missing.length || lostIds.length ? `not in the generated credits:\n  ${[...missing, ...lostIds.map((i) => `Freesound ${i}`)].join("\n  ")}` : "the generated credits name everything the old file did");
  } else if (process.argv.includes("--check")) {
    const stale = targets.filter((f) => !fs.existsSync(f) || fs.readFileSync(f, "utf8") !== text);
    if (stale.length || problems.length) {
      console.error(`credits: ${stale.map((f) => path.relative(P.S, f)).join(", ") || "the template"} out of step with the registry: run node tools/credits.mjs`);
      process.exit(1);
    }
    console.log("credits: in step with the registry");
  } else {
    for (const f of targets) fs.writeFileSync(f, text);
    console.log(`credits: wrote ${targets.map((f) => path.relative(P.S, f)).join(", ")} (${text.length} characters)`);
    if (problems.length) process.exit(1);
  }
}
