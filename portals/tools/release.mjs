// Builds the public release of Portal Rooms into the website repo.
//   node tools/release.mjs <website repo>
// Layout:
//   <repo>/public/portals/            index.html, app.js, credits.md, LICENSE*, llms.md
//   <repo>/public/portals/workshop/   index.html (with <base href="../">), workshop.js
//   <repo>/public/portals/assets/     everything both load: textures, models/, sounds/, fonts
//   <repo>/public/portals/llms/       SKILL.md, RESEARCH.md and the notes
//   <repo>/portals/                   the source (MIT), not served; with pages/ (the page fragments) and release/ (site/,
//                                     exclude.json, tools.json): the release's own inputs, so a checkout can make the next one
// Inputs come from the working copy (<root>/port/out, port/ws, release/, tools/, the notes); any that is missing there is
// taken from the repository's last release instead (portals/pages, portals/release, portals/*.md, portals/tools,
// public/portals/llms.md), so a fresh working copy needs only the source and its builds. The working copy wins where both
// exist: it is where pages and notes are edited, and the release writes what it used back into the repository.
// Every file is copied fresh into new folders; it refuses to run if anything private is left in what it wrote.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const S = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."); // the project root (scratchpad)
if (!process.argv[2]) throw new Error("usage: node tools/release.mjs <website repo>");
const REPO = path.resolve(process.argv[2]);
const OUT = path.resolve(process.env.OUT_DIR || path.join(S, "port/out")), WS = path.resolve(process.env.WS_DIR || path.join(S, "port/ws"));
const PUB = path.join(REPO, "public/portals"), SRC = path.join(REPO, "portals");
// The repository's last release, staged before it is wiped below: the fallback for any input the working copy lacks.
const STAGE = fs.mkdtempSync(path.join(os.tmpdir(), "portals-release-"));
if (fs.existsSync(SRC)) fs.cpSync(SRC, path.join(STAGE, "portals"), { recursive: true });
if (fs.existsSync(path.join(PUB, "llms.md"))) fs.copyFileSync(path.join(PUB, "llms.md"), path.join(STAGE, "llms.md"));
// input(working-copy path, staged path): the first that exists (null if neither does). Paths: absolute, or relative to
// the working copy's root and to the stage.
const used = [];
function input(mine, staged) {
  const a = path.isAbsolute(mine) ? mine : path.join(S, mine), b = staged && path.join(STAGE, staged);
  const hit = fs.existsSync(a) ? a : b && fs.existsSync(b) ? b : null;
  if (hit === b && b) used.push(`${staged} (from the repository's last release)`);
  return hit;
}
const exclusions = input("release/exclude.json", "portals/release/exclude.json");
const EXCLUDE = new Set(JSON.parse(exclusions ? fs.readFileSync(exclusions, "utf8") : "[]"));

// 0. The asset catalogue (port/ASSETS.md), before anything is wiped: refs.json rebuilt from the levels, data and code; then
// the check (tools/check.mjs: references, the registry against what is published, licences, credits.md generated from
// the registry, and the checks other areas add in tools/checks/). Any error stops the release here, with the repository
// untouched; check-report.json says what.
if (fs.existsSync(path.join(S, "port/assets/registry.json"))) {
  process.env.OUT_DIR = OUT;
  process.env.WS_DIR = WS;
  (await import("./refs.mjs")).writeRefs();
  const rep = await (await import("./check.mjs")).runCheck();
  if (!rep.ok) {
    console.error("release stopped: the check found errors (check-report.json). Fix them, or run node tools/credits.mjs if only credits.md is stale.");
    fs.rmSync(STAGE, { recursive: true, force: true });
    process.exit(1);
  }
}

const rm = (p) => fs.rmSync(p, { recursive: true, force: true });
const mk = (p) => fs.mkdirSync(p, { recursive: true });
let copied = 0;
function copy(from, to, filter = () => true, seen = new Set()) {
  const st = fs.statSync(from); // follows symlinks
  if (st.isDirectory()) {
    // A link back into a folder already being copied (out/assets/assets → out/assets) would recurse forever: skip it.
    const real = fs.realpathSync(from);
    if (seen.has(real)) return console.warn(`skipped a link back into itself: ${from}`);
    const inner = new Set(seen).add(real);
    for (const n of fs.readdirSync(from)) {
      if (n === ".DS_Store" || n === "__pycache__" || n === "node_modules" || n === ".git") continue;
      copy(path.join(from, n), path.join(to, n), filter, inner);
    }
    return;
  }
  if (!filter(from)) return;
  mk(path.dirname(to));
  fs.copyFileSync(from, to);
  copied++;
}
// Asset paths in the bundles are relative to the page ("sounds/…", "models/…", "assets/…"); on the site every one lives
// under assets/.
// Only a path with something after the folder: a bare "models/" is the workshop's Models page (wsNav.tsx), not an asset.
const rewrite = (js) => js.replace(/(["'`])(models|sounds)\/(?!["'`])/g, "$1assets/$2/");

rm(PUB);
rm(SRC);
mk(PUB);

// 1. Shared assets: out/assets, plus models and sounds from both builds (the workshop's set is a superset).
const excluded = (f) => [...EXCLUDE].some((e) => f.endsWith("/" + e.replace(/^port\//, "")));
// (CREDITS*.txt and LICENSE*.txt travel with their files: the fonts' OFL texts too. tools/assetlib.mjs shippedFiles() mirrors
// this selection for the check: keep the two in step.)
const assetOk = (f) => !excluded(f) && !/\.(py|txt|md|orig|bak)$/.test(f) || /(CREDITS|LICENSE).*\.txt$/.test(f);
copy(path.join(OUT, "assets"), path.join(PUB, "assets"), assetOk);
// A folder of ws/ can also be one of the workshop's pages (ws/models/ is the model viewer's, beside the models): its
// page, script and style are published with the pages (3. below), not as assets.
const pageFile = (f) => /\.(html|js|css)$/.test(f) && (fs.existsSync(path.join(path.dirname(f), "index.html")) || (path.dirname(path.dirname(f)) === WS && fs.existsSync(path.join(STAGE, "portals/pages/ws", path.basename(path.dirname(f)), "index.html"))));
for (const b of [OUT, WS]) for (const d of ["models", "sounds"]) if (fs.existsSync(path.join(b, d))) copy(path.join(b, d), path.join(PUB, "assets", d), (f) => assetOk(f) && !pageFile(f) && path.basename(f) !== "refs.json");

// 2. The game.
fs.writeFileSync(path.join(PUB, "app.js"), rewrite(fs.readFileSync(path.join(OUT, "app.js"), "utf8")));
for (const f of fs.readdirSync(OUT)) if (/\.(css|js)$/.test(f) && f !== "app.js") fs.writeFileSync(path.join(PUB, f), rewrite(fs.readFileSync(path.join(OUT, f), "utf8")));
// The development pages are fragments (the artifact host wraps them): make them whole documents.
function page(frag, extraHead = "") {
  frag = frag.replace(/<meta name="claude:[^>]*>\s*/g, "");
  const cut = frag.lastIndexOf("</style>") + "</style>".length;
  const head = frag.slice(0, cut), body = frag.slice(cut);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${extraHead}${head}
</head>
<body>${body}
</body>
</html>
`;
}
// The site's page rules: title, description, canonical, icons, a 1200×630 social image and a twitter card.
function meta(title, desc, url) {
  return `<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${url}">
<link rel="icon" href="/portals/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/portals/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/portals/apple-touch-icon.png" sizes="180x180">
<meta name="theme-color" content="#000000">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="https://kvendrik.com/portals/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@kvendrik">
<meta name="twitter:image" content="https://kvendrik.com/portals/og.png">
`;
}
const noTitle = (h) => h.replace(/<title>[^<]*<\/title>\s*/, "").replace(/<meta name="description"[^>]*>\s*/g, "");
const SITE = input("release/site", "portals/release/site");
for (const f of fs.readdirSync(SITE)) copy(path.join(SITE, f), path.join(PUB, f));
const PAGES = {}; // the page fragments used, by their path under portals/pages/
PAGES["out/index.html"] = input(path.join(OUT, "index.html"), "portals/pages/out/index.html");
fs.writeFileSync(path.join(PUB, "index.html"), page(noTitle(fs.readFileSync(PAGES["out/index.html"], "utf8")).replace('href="credits.md"', 'href="credits/"'),
  meta("Portals", "A first-person portal game concept that runs in the browser: wake in a buried cistern, find the portals, find the way out.", "https://kvendrik.com/portals/")));
copy(path.join(OUT, "credits.md"), path.join(PUB, "credits.md"));
// /portals/credits/: credits.md set as a plain page, rebuilt from the .md every release.
mk(path.join(PUB, "credits"));
fs.writeFileSync(path.join(PUB, "credits/index.html"), (await import("./mdpage.mjs")).creditsPage(fs.readFileSync(path.join(OUT, "credits.md"), "utf8")));
copy(path.join(OUT, "LICENSE-codevember.txt"), path.join(PUB, "LICENSE-codevember.txt"));

// 3. The workshop, one folder down, sharing the assets: <base href="../"> makes every relative URL resolve from
// /portals/, so its script is loaded as "workshop/<file>".
mk(path.join(PUB, "workshop"));
for (const f of fs.readdirSync(WS)) {
  if (/\.(js|css)$/.test(f)) fs.writeFileSync(path.join(PUB, "workshop", f), rewrite(fs.readFileSync(path.join(WS, f), "utf8")));
}
PAGES["ws/index.html"] = input(path.join(WS, "index.html"), "portals/pages/ws/index.html");
let wh = fs.readFileSync(PAGES["ws/index.html"], "utf8");
wh = wh.replace(/(src|href)="(?!https?:|\/|#|\.\.\/|data:)([^"]+\.(?:js|css))"/g, (m, a, f) => `${a}="workshop/${f}"`);
fs.writeFileSync(path.join(PUB, "workshop/index.html"), page(noTitle(wh), '<base href="../">\n' +
  meta("Portals workshop", "Play Portals from the start and tune its sounds, music and feel as you go, then copy the settings.", "https://kvendrik.com/portals/workshop/")));
// The workshop's own pages, each a folder of ws/ with an index.html (ws/animations/, ws/models/): published one folder below the
// workshop, sharing the same assets. Their <base> goes one level deeper (ws/<dir>/ reaches ws/ with "../";
// /portals/workshop/<dir>/ needs "../../" to reach /portals/), their scripts and styles load as "workshop/<dir>/<file>",
// and each keeps its own title and description. Cache busting and the privacy check below cover them as every page.
for (const d of fs.readdirSync(WS, { withFileTypes: true })) {
  const pageHtml = d.isDirectory() && input(path.join(WS, d.name, "index.html"), `portals/pages/ws/${d.name}/index.html`);
  if (!pageHtml) continue;
  PAGES[`ws/${d.name}/index.html`] = pageHtml;
  const from = path.join(WS, d.name), to = path.join(PUB, "workshop", d.name);
  mk(to);
  for (const f of fs.readdirSync(from)) if (/\.(js|css)$/.test(f)) fs.writeFileSync(path.join(to, f), rewrite(fs.readFileSync(path.join(from, f), "utf8")));
  let h = fs.readFileSync(pageHtml, "utf8");
  const title = h.match(/<title>([^<]*)<\/title>/)?.[1] ?? d.name, desc = h.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
  h = h.replace(/<base href="((?:\.\.\/)*)">/, (m, up) => `<base href="${up}../">`);
  h = h.replace(new RegExp(`(src|href)="${d.name}/([^"]+\\.(?:js|css))"`, "g"), (m, a, f) => `${a}="workshop/${d.name}/${f}"`);
  fs.writeFileSync(path.join(to, "index.html"), page(noTitle(h), meta(title, desc, `https://kvendrik.com/portals/workshop/${d.name}/`)));
}

// The Models page's "Used in" (refs.json, written above; the page fetches it from beside its script).
if (fs.existsSync(path.join(S, "port/assets/refs.json")) && fs.existsSync(path.join(PUB, "workshop/models"))) copy(path.join(S, "port/assets/refs.json"), path.join(PUB, "workshop/models/refs.json"));

// 4. Docs for agents.
copy(input("release/llms.md", "llms.md"), path.join(PUB, "llms.md"));
const docs = { "SKILL.md": "SKILL.md", "RESEARCH.md": "RESEARCH.md", "MODELS-SKILL.md": "MODELS-SKILL.md", "DECISIONS.md": "DECISIONS.md", "port/LEVEL-STATUS.md": "LEVEL.md", "port/CHARACTER-FEEL.md": "CHARACTER-FEEL.md", "port/KNIFE-NOTES.md": "KNIFE-NOTES.md", "port/TIMELINE.md": "TIMELINE.md", "port/LEVELS.md": "LEVELS.md", "port/ASSETS.md": "ASSETS.md", "port/DATA.md": "DATA.md" };
const doc = (from) => input(from, "portals/" + path.basename(from)); // the notes: port/X.md and X.md are both portals/X.md
for (const [from, to] of Object.entries(docs)) if (doc(from)) copy(doc(from), path.join(PUB, "llms", to));

// 5. The source (MIT), not served.
const srcOk = (f) => !/\.(orig|bak|pyc)$/.test(f) && !/_dbg|\.cjs$/.test(f);
copy(path.join(S, "port/src"), path.join(SRC, "src"), srcOk);
copy(path.join(S, "port/test"), path.join(SRC, "test"), (f) => f.endsWith(".ts") && !/_dbg/.test(f));
// The levels (levels/<id>.level.json): the game bundles them, and the Levels page edits them (LEVELS.md).
if (fs.existsSync(path.join(S, "port/levels"))) copy(path.join(S, "port/levels"), path.join(SRC, "levels"), (f) => f.endsWith(".json"));
// The studio data files (data/*.json, data/clips/*.json: DATA.md): the game bundles them, the workshop pages save into them.
if (fs.existsSync(path.join(S, "port/data"))) copy(path.join(S, "port/data"), path.join(SRC, "data"), (f) => f.endsWith(".json"));
// The studio research behind the Studio plan (research/studio/*.md), kept with the source. Only that folder: the rest of
// research/ holds working notes that aren't for the repository.
{
  const studio = input("research/studio", "portals/research/studio");
  if (studio) copy(studio, path.join(SRC, "research/studio"), (f) => f.endsWith(".md"));
}
// The agents' proposals (levels/proposals/<level>/<n>.changes.json, LEVELS.md "Change lists"; and whole new levels,
// <n>.level-proposal.json, "Whole-level proposals") are published too, with an
// index the Levels page reads (levels/proposals/index.json: same-origin, and v.js adds ?v=<hash> to every fetch). A file
// that isn't a readable change list is left out, loudly.
{
  const from = path.join(S, "port/levels/proposals"), to = path.join(PUB, "levels/proposals");
  const list = [];
  if (fs.existsSync(from))
    for (const level of fs.readdirSync(from).sort()) {
      if (!fs.statSync(path.join(from, level)).isDirectory()) continue;
      const files = fs.readdirSync(path.join(from, level)).filter((f) => /^\d+\.changes\.json$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b));
      for (const f of files) {
        let c;
        try {
          c = JSON.parse(fs.readFileSync(path.join(from, level, f), "utf8"));
        } catch (e) {
          console.warn(`proposal ${level}/${f} left out: ${e.message}`);
          continue;
        }
        if (c?.format !== "portals-level-changes" || c.level !== level || !Array.isArray(c.changes)) {
          console.warn(`proposal ${level}/${f} left out: not a change list for "${level}"`);
          continue;
        }
        copy(path.join(from, level, f), path.join(to, level, f));
        list.push({ level, n: String(parseInt(f)), file: `levels/proposals/${level}/${f}`, title: c.title, why: c.why, by: c.by, base: c.base, views: c.views, count: c.changes.length });
      }
      // (Studio M7) whole new levels proposed by an agent: <n>.level-proposal.json (tools/proposeLevel.ts), listed with kind "level"
      for (const f of fs.readdirSync(path.join(from, level)).filter((f) => /^\d+\.level-proposal\.json$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b))) {
        let c;
        try {
          c = JSON.parse(fs.readFileSync(path.join(from, level, f), "utf8"));
        } catch (e) {
          console.warn(`proposal ${level}/${f} left out: ${e.message}`);
          continue;
        }
        if (c?.format !== "portals-level-proposal" || c.level !== level || !Array.isArray(c.variants) || !c.variants.length) {
          console.warn(`proposal ${level}/${f} left out: not a level proposal for "${level}"`);
          continue;
        }
        copy(path.join(from, level, f), path.join(to, level, f));
        list.push({ level, n: String(parseInt(f)), kind: "level", file: `levels/proposals/${level}/${f}`, title: c.title, why: c.why, by: c.by, brief: c.brief, variants: c.variants.map((v) => ({ id: v.id, label: v.label, pairs: v.solver?.pairs ?? null })) });
      }
    }
  mk(to);
  fs.writeFileSync(path.join(to, "index.json"), JSON.stringify({ format: "portals-level-proposals", version: 1, proposals: list }, null, 1) + "\n");
  console.log(`proposals: ${list.length} published`);
}
copy(path.join(S, "port/tools"), path.join(SRC, "tools/port"), srcOk);
// The asset catalogue (registry.json, the credits template, refs.json): src/shared/assets.ts imports ../../assets/registry.json.
if (fs.existsSync(path.join(S, "port/assets"))) copy(path.join(S, "port/assets"), path.join(SRC, "assets"), (f) => /\.(json|md)$/.test(f));
for (const f of ["package.json", "package-lock.json", "LICENSE-codevember.txt", "STATUS.md", "LEVEL-STATUS.md", "CHARACTER-FEEL.md", "KNIFE-NOTES.md", "TIMELINE.md", "LEVELS.md", "ASSETS.md", "DATA.md"]) {
  const from = input(path.join("port", f), "portals/" + f);
  if (from) copy(from, path.join(SRC, f));
}
for (const f of ["SKILL.md", "RESEARCH.md", "MODELS-SKILL.md", "DECISIONS.md"]) if (doc(f)) copy(doc(f), path.join(SRC, f));
const toolList = input("release/tools.json", "portals/release/tools.json");
for (const f of JSON.parse(fs.readFileSync(toolList, "utf8"))) {
  const from = input(path.join("tools", f), "portals/tools/" + f);
  if (from) copy(from, path.join(SRC, "tools", f));
  else console.warn(`tools.json lists ${f}, found in neither the working copy nor the last release`);
}
copy(input("release/LICENSE", "portals/LICENSE"), path.join(SRC, "LICENSE"));
copy(input("release/README.md", "portals/README.md"), path.join(SRC, "README.md"));
// The release's own inputs, so the next release can be made from a checkout: the page fragments (portals/pages/, the
// same paths as under port/), the site's extra files and the two lists (portals/release/).
for (const [rel, from] of Object.entries(PAGES)) copy(from, path.join(SRC, "pages", rel));
copy(SITE, path.join(SRC, "release/site"));
if (exclusions) copy(exclusions, path.join(SRC, "release/exclude.json"));
copy(toolList, path.join(SRC, "release/tools.json"));
// tools refer to the project root by its absolute session path; make it relative to the tool
for (const f of walk(path.join(SRC, "tools"))) {
  if (!/\.(js|mjs|cjs|py|sh)$/.test(f)) continue;
  const t = fs.readFileSync(f, "utf8");
  const u = t.split(S).join("..");
  if (u !== t) fs.writeFileSync(f, u);
}

// Private development links (claude.ai drafts) mean nothing to readers: name them as drafts.
for (const f of [...walk(PUB), ...walk(SRC)]) {
  if (!/\.(md|txt)$/.test(f)) continue;
  const t = fs.readFileSync(f, "utf8");
  const u = t.replace(new RegExp("https://claude\\.ai/" + "artifact/[A-Za-z0-9]+", "g"), "(a private draft)");
  if (u !== t) fs.writeFileSync(f, u);
}

// Cache busting: every reference gets ?v=<content hash> (see cachebust.mjs).
const tagged = (await import("./cachebust.mjs")).cacheBust(PUB, walk);
console.log(`cache busting: ${tagged} files hashed`);

// 6. Nothing private may be left.
// (built from pieces so this file doesn't flag itself)
const BAD = [["/tm", "p/claude"], ["/ho", "me/user"], ["/ro", "ot/"], ["claude\\.ai/(arti", "fact|code)/"], ["@gm", "ail\\.com"], ["sess", "ion_[A-Za-z0-9]{16,}"]].map(([a, b]) => new RegExp(a + b, "i"));
const hits = [];
for (const f of [...walk(PUB), ...walk(SRC)]) {
  if (!/\.(js|mjs|ts|tsx|html|md|txt|json|py|sh|css)$/.test(f)) continue;
  const t = fs.readFileSync(f, "utf8");
  for (const re of BAD) if (re.test(t)) hits.push(`${path.relative(REPO, f)}: ${re}`);
}
if (hits.length) {
  console.error("PRIVATE DETAILS LEFT:\n" + hits.join("\n"));
  fs.rmSync(STAGE, { recursive: true, force: true });
  process.exit(1);
}
const size = walk(PUB).reduce((a, f) => a + fs.statSync(f).size, 0);
const big = walk(PUB).filter((f) => fs.statSync(f).size > 25e6);
fs.rmSync(STAGE, { recursive: true, force: true });
if (used.length) console.log("taken from the repository's last release (missing in the working copy):\n  " + [...new Set(used)].join("\n  "));
console.log(`release: ${copied} files, public ${(size / 1e6).toFixed(1)} MB${big.length ? `, OVER 25 MB: ${big.join(", ")}` : ""}`);

function walk(d) {
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
}
