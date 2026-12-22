# Assets: the catalogue, its ids, refs, credits and the check

Every file the game ships (models, textures, sounds, voice lines, fonts, images) and every thing it makes in code that a
page names (music, clips, the procedural hands) has one entry in **`assets/registry.json`** (`port/assets/` in the
working copy, `portals/assets/` in the repository), under a **permanent typed id**. Code, levels and data name assets by
that id; the path is only a field. `credits.md`, the Models page's "Used in" and the release's check all come from it.
This is Studio milestone 1a (the plan: `research/studio/assets-data.md`, "What Portals should take", P0 and P1).

## Ids

`<kind>:<name>`, the kind one of `model`, `tex`, `sound`, `voice`, `music`, `clip`, `font`, `image`; the name in
letters, digits, `-`, `_` and `.`. Today: 23 models, 12 textures (one per material set, both sizes), 15 sounds (one per
set or mix: `sound:steps` holds the 32 footstep files), 7 voice lines, 3 pieces of music, 8 clips, 2 fonts, 1 image.

- **The id never changes.** Move or rename the file: change `files`, keep the id.
- **If an id must change**, add `{ "from": "<old id>", "to": "<new id>" }` to `aliases`. Everything keeps working
  (`asset()` follows aliases), and the check fails until nothing names the old id any more: fix those, then drop the
  alias when you like.
- The Models page's `#model=<name>` is the id without `model:` (`#model=knife` is `model:knife`); clips are the Animations
  page's clip ids (`clip:intro`), voice lines the level triggers' `say` names (`voice:weird`).

## An entry

```jsonc
{ "id": "model:knife", "kind": "model", "label": "Ceremonial knife",
  "files": ["models/knife_ceremonial.gltf.json"],           // as the page loads them (below)
  "shipped": false,                                          // only when the files are kept but not published (release/exclude.json)
  "module": "src/ours/hands.js",                             // only for a thing made in code (music, clips, the hands)
  "source": { "site": "sketchfab", "title": "Shabby Knife", "author": "Hesoyam", "authorUrl": "https://sketchfab.com/soup110",
              "url": "https://sketchfab.com/3d-models/shabby-knife-c057…", "licence": "CC-BY-4.0", "retrieved": "2026-12-06",
              "parts": [ { "title", "author", "url", "files": [...] } ],   // a set or mix made from several recordings
              "note": "…" },                                 // a credit that is a sentence (the voice lines)
  "changes": "restyled (new blade, engraved silver bolster, carved handle)…",
  "transcript": "…",                                         // voice lines
  "tags": ["hands", "knife"],
  "credits": "models",                                       // its section in credits.md; "prose" (the template's words credit it) or "none"
  "licenceFile": "assets/fonts/LICENSE-inter.txt",           // a licence text that must ship with it
  "note": "The found knife: picked up, looked over and pocketed.",   // where it is used, for people
  "viewer": { "group": "In the hand", "kind": "knife", "view": [30, 34], "float": 0, "aim": 0.12 },
                                                             // on the Models page (MODELS in modelViewer.tsx comes from these)
  "import": { "rot": [0, 0, 1.5707963267948966], "collision": "none", "class": "hero", … } }
                                                             // every model: its import record (below)
```

- **Paths** are relative to the page, as the code always wrote them: `sounds/…` and `models/…` (in `out/` and `ws/`;
  the release moves both under `assets/` and rewrites the strings), `assets/<room>/…` for the rest (`out/assets/`).
- **Licence**: an SPDX id (`CC0-1.0`, `CC-BY-4.0`, `CC-BY-SA-4.0`, `MIT`, `OFL-1.1`), `LicenseRef-<name>` for one SPDX
  doesn't list (`LicenseRef-ElevenLabs-paid-plan`), or `UNKNOWN`. **Never guess one**: take it from the source at
  download (Sketchfab's licence "at download prevails"), or from the notes; if neither says, write `UNKNOWN` and ask the
  owner. The check warns on every `UNKNOWN`.
- **CC BY** needs `title`, `author` and `url` (on the source, or on each part), and a `changes` note when the file
  differs from the original.
- `retrieved` (the day it was downloaded) is set at import from now on; the assets that came before the registry don't
  have it, and it isn't guessed.

## In code: `asset("…")`

`src/shared/assets.ts`:

```ts
import { asset, assetFiles, assetEntry, assetIds } from "../shared/assets";
asset("voice:weird")                 // "sounds/voice-weird.mp3": the file (the first, for a set)
asset("sound:steps", "dry-03")       // one file of a set, by its name without the extension
assetFiles("sound:steps")            // all of them, in the registry's order
assetEntry("model:knife")            // the whole entry (source, licence, changes, viewer…)
assetIds("clip")                     // every id of a kind, in the registry's order (the Levels page's clip picker)
```

- **Write the id as a string literal** in the call: that is how `tools/refs.mjs` finds it (a regex). A computed id
  (`asset("sound:" + x)`) works at run time but nobody can see the reference.
- An unknown id or name throws at once (an error in the console, not a silent missing file).
- The registry is bundled (an esbuild JSON import, like the level files): no fetch.
- Moved over so far: the voice lines (`VOICE` in moments.ts, intro.ts, doorLoop.ts), the footsteps, wading, doors,
  portal hum and whoosh (sound.ts), breath (bodySound.ts), drips (cisternSound.ts), the power's and the knife's sound
  design (moments.ts, swarm.tsx), the rooms' ambiences (cistern.ts, stairhall.ts), the knife and the scanned hand
  (handsRig.tsx), the Models page's list (`MODELS`), the Levels page's clip list (levelStory.ts `CLIPS`). Still named by
  file name, and found by refs.mjs by that name (the check lists them as notes): the textures (room.tsx, cistern.ts,
  carvings.ts), the props and dressing loaded by name (cistern.ts, stairhall.ts, envprops.ts, cisternMoss.ts), the
  workshop's candidate sounds (tuner.tsx) and `WHAT_IS`'s files (moments.ts). Move them when you next touch that code.

## Adding an asset

1. Put the file where its kind lives (`out/assets/<room>/`, or `sounds/…` / `models/…` in `out/` and `ws/`).
2. Add its entry to `assets/registry.json`, with the source and licence as the site states them **at download**, the
   date in `retrieved`, what you changed in `changes`, and the `credits` section. A model for the Models page gets a
   `viewer` block (MODELS-SKILL.md §5).
3. Name it in code with `asset("<id>")`, or in a level or data file by its id.
4. `node tools/credits.mjs` (rewrites `out/credits.md` and `ws/credits.md`), `node tools/refs.mjs`, `node tools/check.mjs`.
5. Build what loads it. Removing one: delete its uses first (the Models page shows "Used in"), then the entry and the files.

## The tools

| Run (from the project root) | What it does |
| --- | --- |
| `node tools/refs.mjs` | Writes `assets/refs.json` (and `ws/models/refs.json`, the Models page's copy): `{ "<id>": { "usedBy": [...], "uses": [...], "byName"?: [...] } }`. Users: `code:src/<file>` (an `asset()` call, an import of the `module` that makes the entry, or a file name the code still writes out: then also in `byName`), `page:out/index.html` (the page fragments), `level:<level>#<piece or trigger>` (a prop's `file`, a trigger's `say` or `clip`, or any typed id in the file), `data:<file>` (any typed id in `data/**/*.json` or `src/**/*.json`). Every user also has its own key with its `uses`; an entry made in code (`module`) gets its module's uses. Never edit it by hand. |
| `node tools/credits.mjs` | Writes `credits.md` from `assets/credits.template.md` (the hand-written prose, kept word for word) and the registry: each `<!-- assets: <section> -->` line becomes that section's entries, those sharing one source (the knife and its scan, the voice lines) under one line. `--check` exits 1 if credits.md is out of step; `--cover <old.md>` lists links, titles and Freesound numbers an old file had that the new one lacks. |
| `node tools/check.mjs` | The project's one check; writes `check-report.json` at the root and exits 1 on any error. `--only <id>,…`, `--quiet`, `--out <file>`. |

`tools/assetlib.mjs` holds what they share: the paths, the registry, the files the release publishes (`shippedFiles`,
which mirrors release.mjs's selection: keep the two in step) and the reference scan.

## The check

`tools/check.mjs` runs every check in `tools/checks/*.mjs`, in name order. Today:

| Check | Error | Warning / note |
| --- | --- | --- |
| `registry` | a bad or duplicate id; kind ≠ prefix; a listed file missing; a published file in no entry; `shipped: false` but published, or published-looking but excluded | |
| `references` | a reference to an id that doesn't exist (or a level prop `file` with no model, a `say` with no voice line); an alias still used; the wrong kind for the field | orphans: a published entry nothing names (5 today: the models kept for the Models page); notes: files named without `asset()` |
| `clips` | | the Animations page's clips and the `clip:` entries differ |
| `licences` | no licence, or not SPDX / `LicenseRef-`; a published CC BY entry without title, author or url; a `licenceFile` not published | `UNKNOWN` licences; CC BY without `changes` |
| `credits` | credits.md isn't what the registry and template make | |
| `models` (`50-models.mjs`) | a model with no import record; Khronos validator errors; over its budget (triangles, largest texture, file size); a bad origin; a wild size (wrong units); a bad collision box; a level prop whose model isn't in the catalogue, or whose `kind` isn't static, portals, pickup or hands | an accepted problem (`accept`); a record out of step with its file; no thumbnail; a prop kind its model's record can't do |
| `levels-links` (`60-links.mjs`) | a link to a missing level or doorway; linked doorways that differ in size or stair outside; a shown level linking to one not at Ready (unless a flagged test link); a level over its `budget` (triangles, texture memory, draw calls, download, summed from the assets refs.json gives it) without a note | a shown level linking into a hidden one (warning); a test link, an accepted budget exception, each level's numbers (notes). Writes `levels/budgets.json`. LEVELS.md "Budgets" |

**Adding a check** (data schemas, model budgets, level budgets…): a new file in `tools/checks/`, e.g.
`30-data.mjs`, exporting one check or a list:

```js
export default { id: "data-schema", title: "Data files match their schemas", async run(ctx, report) {
  for (const f of ctx.walk(ctx.paths.PORT + "/data")) if (/* bad */ false) report.error("schema", `${f}: …`, f);
} };
```

`ctx`: `paths` (S, PORT, OUT, WS, ASSETS, REGISTRY, REFS), `registry` (`entries`, `byId`, `alias`, `resolve(id)`),
`refs` (every reference: `{ id, by, via, field?, expect? }`), `refsMap` (refs.json), `shipped` (`[{ path, abs }]`),
`levels` (`[{ id, file, json }]`), `readJson`, `walk`, `fileOnDisk`. `report.error|warn|info(code, message, where?)`.
Errors stop a release; warnings and notes are listed. Add the file to `release/tools.json` so it ships with the tools.

## In the release

`release.mjs`, before it touches the repository: runs `refs.mjs` and the check, and stops on any error (with
`check-report.json` saying what). Then it publishes `refs.json` beside the Models page (`workshop/models/refs.json`),
`LICENSE*.txt` with their assets (the fonts' OFL texts), and the catalogue with the source (`portals/assets/`).

## The Models page

Each model shows **Used in** (refs.json, fetched from beside the page's script: levels with their pieces, clips, data,
code), and its entry: credit and licence with links to the source and author, **Changes**, and the **Asset** id with
its SPDX licence.

Its info panel also shows the model's **Import** record (size, pivot, collision, budget and what the file measures).

## Import records

Every `model:` entry has an `import` block: its scale, `rot`, whether it is a `set`, its `collision` (`box` from the
bounds, `none`, or a hand box), whether `portals` land on it, its budget `class`, and the numbers measured from the file
(real `height`, `size`, the bottom-centre `pivot`, `origin`, `parts`, `stats`, `thumb`). The Models page and the
cistern's prop loader read scale and `rot` from it (they were in `viewer` before; the values didn't change), a level
prop's height and collision box come from it, and the check measures every file against it. MODELS-SKILL.md §10 has
the fields, the tools (`tools/modelRecords.mjs`, `tools/thumbs.js`, `tools/importModel.mjs`) and the budgets.

- `image:model-thumbs`: the thumbnails, `assets/thumbs/<model>.png` (256 px renders on the Models page's studio),
  for the Levels page's asset drawer. Its licence is each model's own (`LicenseRef-each-model`, `credits: "none"`: the
  models are credited).
- Accepted problems today (`accept`, with why in the record): apollo's origin about 42 m from the statue; the torso's
  44,626 triangles; the knife's 67,808 triangles and 196 zero-length normals; dressing-groundmoss 9,770 and
  dressing-mossrock 7,928 triangles; the rigged hand's validator errors and 5.07 MB (not shipped).
