---
name: portal-rooms
description: Build, extend or recreate "Portals" (working name Portal Rooms), a hyper-real first-person browser portal game (three.js WebGPU + TSL, React Three Fiber, esbuild) live at kvendrik.com/portals, with its workshop, Animations and Models pages. Use for any work on the game, its levels, story moments, hands, sound, voice, workshop or release, for picking up open work, or for rebuilding it from scratch. The deep reference is RESEARCH.md next to this file.
---

# Portals (Portal Rooms)

A man wakes in a buried Maya cistern, finds a small two-coloured portal on the floor, gains the power to throw portals, and uses them to reach a door high on the gallery, which leads him back into the same room. It started as a port of Adam Chernick's Codevember 2026 Day 29 "Portal" (MIT) and grew into a game. It runs in the browser (WebGPU, with a WebGL 2 fallback).

| Page | Address | Built from |
| --- | --- | --- |
| The game | https://kvendrik.com/portals/ | `src/main.tsx` |
| The workshop (the game plus a tuning sidebar) | https://kvendrik.com/portals/workshop/ | `src/workshop.tsx` |
| Animations (a timeline editor for the game's animations) | https://kvendrik.com/portals/workshop/animations/ | `src/timeline/` |
| Models (a grey-studio model viewer) | https://kvendrik.com/portals/workshop/models/ | `src/models/` |
| Levels (the level files, edited in the game's renderer; LEVELS.md) | https://kvendrik.com/portals/workshop/levels/ (from the next release) | `src/levels/`, `levels/*.level.json` |
| Credits | https://kvendrik.com/portals/credits/ (from `credits.md`) | `out/credits.md` |

`/portals/workshop/timeline/` and `/portals/workshop/proto/anim/` are redirects to Animations. "The owner" below is the person the game is made for; DECISIONS.md and RESEARCH.md call them "the user".

## Read these first

| You're about to… | Read |
| --- | --- |
| pick up where the last session stopped | **Current state** at the end of this file, then `qa/PASS-*.md` if you have them |
| touch anything the player sees or hears | **DECISIONS.md** (every decision and reversal, in the owner's words), RESEARCH §18 (taste by area) and **The owner's taste** below |
| change portals, their views or the door | RESEARCH §2, §11 (the door, seamless doorways, WebGL depth), §19 |
| change a room or the level | RESEARCH §3, §9, `LEVEL.md` (`port/LEVEL-STATUS.md`), **LEVELS.md** (`port/LEVELS.md`: the cistern is built from `levels/cistern.level.json`; edit the file or the Levels page, not world.ts) |
| change sound or voice | RESEARCH §4, §11, §13 |
| change hands, the portal blobs, cast or close timing | RESEARCH §11 (hands), **MODELS-SKILL.md** §6, `KNIFE-NOTES.md`, `CHARACTER-FEEL.md` |
| add or tune an animation on the Animations page | **TIMELINE.md** (`port/TIMELINE.md`) |
| make or change a 3D model, prop or material | **MODELS-SKILL.md** |
| build, test or release | **Build**, **Test** and **Release** below; RESEARCH §12, §14 |
| find where something lives | RESEARCH §10 (source map) |
| debug something odd | RESEARCH §19 (symptom → cause → fix), §20 (numbers) |

## Where things live

**In the repository** (kvendrik/kvendrik.github.io, branch `main` is what is live):

- `portals/` is the source (MIT), not served:
  - `src/`, `test/`, `package.json`, `package-lock.json`;
  - `tools/`: the harness, release and asset scripts (`tools/port/`: the carving bakers);
  - `pages/`: the page fragments, at the same paths as in the build folders (`out/index.html`, `ws/index.html`, `ws/animations/index.html`, `ws/models/index.html`);
  - `release/`: the release's other inputs (`site/`: favicons, `og.png`, the redirect pages; `exclude.json`: files never to publish; `tools.json`: the tools copied into `portals/tools`);
  - the notes: `SKILL.md`, `RESEARCH.md`, `MODELS-SKILL.md`, `DECISIONS.md`, `STATUS.md`, `LEVEL-STATUS.md`, `CHARACTER-FEEL.md`, `KNIFE-NOTES.md`, `TIMELINE.md`; `README.md`, `LICENSE`, `LICENSE-codevember.txt`.
- `public/portals/` is the built site: `index.html` + `app.js` (game), `workshop/` (+ `animations/`, `models/`), `assets/` (textures, `models/`, `sounds/`, fonts, shared by every page), `credits.md`, `credits/`, `v.js` (cache busting), `llms.md`, `llms/` (these notes).
- `.claude/skills/portals/SKILL.md`: a short pointer here for agents working in the repository.
- Both `portals/` and `public/portals/` are **generated** by `tools/release.mjs`. Never hand-edit them: the next release deletes and rewrites them.

**The working copy** (where development happens: a scratch folder, called `<root>` here):

| Path in `<root>` | What | From the repository |
| --- | --- | --- |
| `port/src`, `port/test`, `port/tools`, `port/package*.json` | the source | `portals/src`, `portals/test`, `portals/tools/port`, `portals/package*.json` |
| `port/out/` | the game build: `index.html` (a page fragment), `app.js`, `credits.md`, `LICENSE-codevember.txt`, `assets/`, `models/`, `sounds/` | `portals/pages/out/index.html`, the build, the assets |
| `port/ws/` | the workshop build: `index.html`, `workshop.js`, `animations/` and `models/` (each with its `index.html`; the Models page's files sit beside the model files), `assets/`, `models/`, `sounds/` | `portals/pages/ws/…`, the builds, the assets |
| `port/STATUS.md`, `LEVEL-STATUS.md`, `CHARACTER-FEEL.md`, `KNIFE-NOTES.md`, `TIMELINE.md` | area notes | `portals/*.md` |
| `SKILL.md`, `RESEARCH.md`, `MODELS-SKILL.md`, `DECISIONS.md` | these notes | `portals/*.md` |
| `release/llms.md`, `release/README.md`, `release/LICENSE` | the agents' entry page, the source README and licence | `public/portals/llms.md`, `portals/README.md`, `portals/LICENSE` |
| `release/site/`, `release/exclude.json`, `release/tools.json` | the release's other inputs | `portals/release/` |
| `tools/` | the harness and release scripts | `portals/tools/` |
| `npm/node_modules/three` | optional: three for the harness (it serves the jsDelivr URL locally); `port/node_modules/three` is used first | `npm i three@0.187.0` in `<root>/npm` |
| `qa/`, `status/` | QA logs and before/after evidence images | not in the repository: make them as you go |

`release.mjs` takes each input from the working copy and, where one is missing there, from the repository's last release (`portals/pages`, `portals/release`, `portals/*.md`, `portals/tools`, `public/portals/llms.md`), and it writes the inputs it used back into `portals/`. So a working copy needs only the source and its builds to make a release; where both exist, the working copy wins (it is where pages and notes are edited). The run lists every input it took from the repository.

### Recreating the working copy

1. Clone the repository. Make `<root>/port` from `portals/` as in the table; `npm ci` in `port/`. Copy `portals/tools` to `<root>/tools` (the tools find the root as the folder above themselves, or `PORTALS_ROOT`).
2. Copy the page fragments: `portals/pages/out/index.html` to `port/out/`, and `portals/pages/ws/…` to `port/ws/…`.
3. Assets: everything the pages load is published under `public/portals/assets/` (textures at its top, plus `models/` and `sounds/`). Copy `assets/models` and `assets/sounds` to `port/out/` and `port/ws/`, the rest to `port/out/assets/` (link `port/ws/assets` to it), and `portals/LICENSE-codevember.txt` and `public/portals/credits.md` to `port/out/` and `port/ws/`. The workshop's set is a superset; extra files do no harm.
4. Build (below), then run the routes sim and `regress.js` once to confirm the copy is whole.
5. Optional: copy the notes (`portals/*.md` to `<root>` and `port/` as in the table) and `release/` inputs if you will edit them; otherwise the release takes them from the repository.

The tools also work straight from a checkout of `portals/` (builds in `portals/out` and `portals/ws`): `PORT` in `regress.js` and `cg.js` is `<root>/port` when it holds `src`, else `<root>`.

## Build

All from `<root>/port`. Quote the define once:

```sh
D='--define:process.env.NODE_ENV="production"'
F="--bundle --format=esm --jsx=automatic --minify --target=es2022"
npx esbuild src/main.tsx          $F --outfile=out/app.js                  "$D"   # the game
npx esbuild src/workshop.tsx      $F --outfile=ws/workshop.js              "$D"   # the workshop
npx esbuild src/timeline/index.tsx $F --outfile=ws/animations/animations.js "$D"   # the Animations page
npx esbuild src/models/index.tsx  $F --outfile=ws/models/models.js         "$D"   # the Models page
npx esbuild src/levels/index.tsx  $F --outfile=ws/levels/levels.js         "$D"   # the Levels page
```

- esbuild writes a bundle's CSS next to it with the same base name (`ws/workshop.js` → `ws/workshop.css`, which the page links). If you build to a temporary name and rename, rename the CSS too (`workshop.tmp.css` → `workshop.css`, not `workshop.js.css`), or the page keeps loading the old stylesheet.
- esbuild doesn't type-check: a missing import only fails at runtime ("Group is not defined"). Load every page after a change; `npx tsc --noEmit` when in doubt.
- Build all four whenever a shared file changes (`src/29-portal/*`, `src/ours/*` are used by every page).

## Test

The machine here has no GPU. Chromium and Playwright are preinstalled; pages render as **WebGL 2 on SwiftShader at 1–2 fps** (0.4 fps under load). Headless WebGPU draws only black frames, so the WebGPU path (what the owner plays) **cannot be checked here**: say so, and name what the owner should look at on their machine.

| Check | Command (from `<root>`) | Notes |
| --- | --- | --- |
| Portal routes through the cistern (Node, no browser) | `cd port && npx esbuild test/routes.ts --bundle --platform=node --format=cjs --alias:three/webgpu=three --outfile=test/routes.cjs && node test/routes.cjs` | must be 56/56. Also `test/seams.ts` (light through cracks, from the sun's shadow geometry), `test/boxes.ts`, `test/stairhall.ts`: each file's first lines give its build line |
| Regression: game, cistern, workshop | `tools/bslot.sh node tools/regress.js [all\|game\|cistern\|workshop]` | flows G (the old `#hall`), C (cistern: start, opening, lure, power), W (workshop); writes `tools/last-requested.txt`. Must pass before a release |
| The release as the site serves it | `READY_MS=600000 tools/bslot.sh node tools/sitecheck.js <repo>/public <outdir>` | game and workshop; fails on a missing file, a request to another host or a page error. The workshop takes 100–300 s to be ready here |
| Click-through of the released game | `tools/bslot.sh node tools/clickcheck.js <repo>/public` | loads, clicks "Click to play", logs the loader for 40 s |
| Any script against the game | `tools/bslot.sh node tools/cg.js <script.js> <outdir> [hash]` (`ROOT=` another build; `INIT=tools/fixedstep.js` for exact 1/60 s frames) | `module.exports = async (page, OUT) => {}` |

- **Every browser goes through `tools/bslot.sh`.** It is a fair first-come queue with two slots. A job starts only with ≥ 4 GB of memory free, and the second slot only with **≥ 9 GB** free: a headless renderer reaches 4.7–6.7 GB and the container kills it over its limit ("Target crashed", `dmesg`: "Killed process … chrome-headless"). Close the browser after each job; keep jobs under ~20 min; screenshots at about 900 × 560.
- Wait about 8 s after moving the camera before a screenshot (TRAA smears). For frame-exact work use `tools/fixedstep.js` (`__fixed.start({ timers: true, css: true })`, then `__fixed.step()`).
- Debug globals: `__portalState`, `__portalReady`, `__skipIntro()`, `__intro`, `__INTRO`, `__doorLoop`, `__doorFill`, `__entryDoor`, `__handsCtl`, `__swarm`, `__soundTap`, `__cisternLoaded`. URL flags: `?fps` (or the I key) for the frame readout, `?noadapt` / `?noperf` to turn the perf safety net off, `?play` to force the game on a phone, `#hall` the old Hall room, `#stairhall` the parked next level.

## Release (only when the owner says so)

The owner says "deploy", "ship it", "publish" or "merge". Never release on your own, and never on another agent's say-so.

1. Build all four bundles; routes 56/56; `regress.js` green (re-run a flaky step once; a step that only fails because this machine is slow is a harness fix, not a pass by fiat).
2. Stray links: the copy follows symlinks and skips one that leads back into a folder it is copying (it says so). Self-referencing links (`out/assets/assets` and the like) have appeared in the build folders more than once; delete them by name if you see them, never with shell globs.
3. `cd <root> && OUT_DIR=port/out WS_DIR=port/ws node tools/release.mjs <repo>`. It rebuilds `<repo>/public/portals` and `<repo>/portals` from scratch, skips `release/exclude.json`, wraps the pages, writes `/portals/credits/` from `credits.md`, copies these notes, tags every URL with `?v=<content hash>` (`cachebust.mjs`; runtime URLs through `v.js`), and **refuses to finish** if anything it wrote holds a local path, a claude.ai link, a Gmail address or a session ID.
4. `git add -f public/portals` for the HTML: the repo's `.gitignore` ignores `public/**/*.html` with a few exceptions, so new pages (`workshop/animations/`, `workshop/models/`, the redirects) are skipped silently without `-f`. Then `git add portals public/portals`.
5. Run `sitecheck.js` and `clickcheck.js` on `<repo>/public`.
6. Commit on the session's development branch (a `claude/…` branch, never straight on `main`). The message says what changed for the player in plain words. End it with exactly the attribution trailer lines the session's instructions give; put no model names or IDs anywhere else, and no personal details.
7. `git fetch origin main`. If `main` has moved (other sessions push other parts of the site, e.g. `/xp`, `/record`), merge `origin/main` into the branch, check none of it touches `portals/` or `public/portals/`, then fast-forward `main` to the branch and push both. Never force-push. No pull requests unless asked.
8. GitHub Pages deploys from `main` through `.github/workflows/pages.yml` (bun build, uploads `public/`). Wait for it, then check every page is live (200) and `v.js` matches the release. Tell the owner the commit and what to try.

**Prototypes and previews** (before building something big, or when the owner says "show me", "prototype that", "show as an artifact"): publish a private claude.ai artifact (or, when the owner wants to try it in place, a page under `/portals/workshop/proto/` with `noindex`; the Animations prototype lived at `proto/anim/` and now redirects). For UI choices, follow the prototype skill at aiforui.dev/skills/prototype (its text is in the emilkowalski/skills repository): three named variants on distinct axes, its picker (keys 1–N, ←/→, R, `?v=N`), stop and wait for the pick, then build only the picked one. The phone notice and the Animations page were both chosen this way.

## Recreate the game from scratch

Work in this order. Each step ends with something you can load and look at.

1. **Get the base.** Clone https://github.com/acher249/codevember-2026; take `29-portal/` and the shared engine it imports (`shared/engine/*`). Keep the MIT notice (`LICENSE-codevember.txt`) and credit it.
2. **Replace the site shell with esbuild.** Pin `three@0.187.0`, `@react-three/fiber@9.6.1`, `react`/`react-dom@19.2.6`, `suspend-react@0.1.3`, `dialkit@2.2.1` (the workshop's controls), `esbuild@0.25.10`. Write `src/main.tsx` to do Stage's job (RESEARCH §1): an R3F `<Canvas>` with `gl` set to an async WebGPURenderer factory, falling back to `forceWebGL`; the providers; `<Suspense>` round the scene and a `Warmup`; a loader (`#load`, a 2 px bar, a label). Write `out/index.html`: black from the first paint (`color-scheme` meta, `#root` hidden until the loader is ready), `#root`, `#load`, `#hint`, `#credits`, `<script type="module" src="app.js">`.
3. **Load like a game** (RESEARCH §11 "Warm-up"): wait for the level's assets; upload textures a few at a time (`ours/upload.ts`); `compileAsync` with hidden objects shown; one portal view per warm frame; turn the camera all the way round behind the loader (16 frames); wait for smooth frames. Then fade the bar and fade in "Click to play" ("Click to" at 28%, "play" at 95%). The click takes pointer lock and starts the opening.
4. **One room, one edge.** Keep the Ember edge (orange and blue). Levels are data in `world.ts`: boxes are both collision and portal faces; openings, lights, plants and a start; meshes built from the data (`room.tsx`, `shapes.ts`, `grime.ts`). The cistern (RESEARCH §9, `LEVEL-STATUS.md`): a dry Maya cistern 22 × 19.6 m, roof 10.5 m, with a gallery on piers; three roof holes for the sun; the exit door on the gallery, right of centre, reachable only with portals; a sealed entry doorway behind the start; a nearly-climbable fallen block on the left; an octagonal side chamber that looks different (water, a plain block altar in a shaft of light); every large face takes portals. Verify routes in `test/routes.ts`.
5. **The player** (`29-portal/index.tsx`): pointer-lock look, WASD, Shift run, Space jump, Control crouch; Q tap summons, Q held 0.38 s takes placed portals back (tap or hold is decided from the key's own timestamps, so a stall can't turn a tap into a hold); click throws, right click drops, the wheel sizes the portal in hand, C clears; box collision; crossing a portal's face carries position, velocity and look through the pair. Body feel in `ours/bodyFeel.ts`: footfall-driven bob, landing spring, crouch, breathing tied to exertion.
6. **The story:**
   - **The opening** (`ours/intro.ts`, first visit only, all timings in the `INTRO` table): letterbox bars, input locked; he starts 0.36 m from the sealed doorway looking straight ahead, still while the black lifts (2.4 s), walks 3.2 m in, the look round starting while he walks; "What is this place?" at 6.16 s; the look (a keyed yaw/pitch curve, `ours/curve.ts`) settles on the lure at 15 s; controls at 15.9 s; "…and what's that?" at 18.3 s.
   - **The lure** (portal 0, `twin`, 75% size, on the floor in the oculus light): approaching slows you from 9 m; at 3.5 m it vanishes, its sparks drift toward you (`ours/swarm.tsx`), and "Finding the power" plays (gesture, ten CC0 sound layers, grunts, "…what was that?").
   - **The hints** (bottom centre, one at a time, a square key cap), following the portals' real state: "Press Q" → "Click a wall to place it" → "Press Q again" → "Step through".
   - **"Oh… oh"** on the first hold of a portal, about 2 s in, with the marvel gesture; the portal's hum is not ducked under it (the line is shaped to sit over it).
   - **The door loop** (`ours/doorLoop.ts`): an edgeless pair (portals 2/3, `seamless`) shows the room through the exit door. Walk through and you arrive at the bottom doorway; you can walk back and forth until the slab starts; it waits 3.0 s from your last arrival once you're clear, then closes over 3.8 s, heavily; turn round and it is wall: "Huh. That's weird."
7. **Hands:** procedural first-person hands and arms (`ours/hands.js`, rigged in `handsRig.tsx`), one keyed action per gesture, all cast and close timing in `CAST_TIMING` (RESEARCH §11). Out of view at rest. Never swap in a scanned rig unless asked.
8. **Sound:** synthesise most of it with the weight in 70–250 Hz (laptop speakers); per-room convolution reverb; recordings only from Freesound CC0 (`tools/fs_search.py`); HRTF for placed sounds; every group through `ours/mix.ts`. Voice: ElevenLabs "James – Deep, Raspy and Grim" (`jtE6dbPUTt2kchN89Uej`), `eleven_v4`, soft, under the breath.
9. **Look:** warm. Sketchfab first for plants, moss, rubble and props (downloadable CC0/CC BY, credited, decimated, 1K textures, `.gltf.json`); Poly Haven scans with world UVs; a baked ground map for grime and moss; worn edges; aged props; dust only in the sun shafts; the Codevember post stack (GTAO/SSGI, bloom, TRAA, grain, vignette). Realism lives in the details.
10. **The workshop** (`src/workshop.tsx` → `ws/`): the real game from the start, with a black right-hand sidebar (`ours/tuner.tsx`): the frame meter and recorder, the mixer, music, body feel, story jumps, gestures, A/B choices, all in grouped collapsible sections with a search, and one "Copy settings". Every new thing the owner should review goes here. A header nav (`ours/wsNav.tsx`: Workshop · Animations · Models) links the three pages.
11. **Animations** (`src/timeline/`, TIMELINE.md): an After-Effects-style timeline that plays the real game frame by frame on a virtual clock; clips (Cast, Close, Close open portal, Opening) declared as layers bound to the game's tuning tables; drag to retime, 1×/0.5×/0.25×, undo, Copy edits, Export/Import JSON. **Models** (`src/models/`, `ours/modelViewer.tsx`): any model alone in a grey studio, orbit and zoom, `#model=<id>` links.
12. **Credits and release:** `credits.md` lists every asset, licence and inspiration (and a disclaimer); a tiny "credits" link bottom right. Phones get a postcard screen instead of the game. Publish with `release.mjs` as above.

## Making a change (the loop)

1. **Read** `port/STATUS.md`, `DECISIONS.md` and the matching RESEARCH section. Don't undo an owner decision; if a request seems to conflict with one, ask. Parked (don't restart unasked): the Stair Hall, the music.
2. **Edit small.** Other agents may be editing the same files: re-read before you edit, use exact-string edits, never rewrite a file from a stale copy. Mark changes to Codevember files with `// Port:`. New systems go in `src/ours/`. Timings the Animations page should reach go in a mutable table (`CAST_TIMING`, `INTRO`), read when they're used, and must play frame-identically by default.
3. **Build** every page the change touches (all four for shared files).
4. **Look at it**, frame by frame where motion matters, with before/after images from the same pose (`status/<name>-before.png`, `-after.png`, contact sheets for sequences). Measure what you can (luma at a seam, dBFS, frame times) and say what you measured.
5. **Check:** routes, `regress.js`, and the specific script for the area (`tools/twoway.js` for the door both ways, `tools/ccross.js` for crossing frames).
6. **Record:** add a row to `DECISIONS.md` for each owner request (their words, what it became, its status), append to `port/STATUS.md`, and update the area note (`LEVEL-STATUS.md`, `TIMELINE.md`…).
7. **Report** to the owner (see below). Release only when asked.

## The owner's taste (standing preferences)

The full list is DECISIONS.md and RESEARCH §18. What comes up again and again:

- **Hyper-real, and in the details.** "Selling the realism is all in the details." Warm golden light on ochre stone; never a cooler grade. Real scanned assets over procedural ones ("if you create everything yourself we'll be here in a week still").
- **Seamless.** A doorway must feel "like you're walking into another room": no flicker, no seams or panel gaps leaking light, no black frames, no pop as you cross.
- **No sudden lighting changes.** Light must not jump at a threshold, at a crossing, or end in a straight line at a doorway.
- **Weighty, deliberate motion.** The slab closes "slowly and dramatically", about 3 s after you're through; footsteps of a heavy man on dusty stone; a low, weighty portal sound, nothing "cartoon-ish".
- **Responsive controls.** Gestures must not make the game wait ("it was a bit more responsive before"): the portal answers the key at once and the hand lines up with it.
- **Slower and subtler than you think.** Pauses before lines and looks want 1–2 s more; particles drift, they don't swirl ("too much"); dust only in sun shafts, no sparkle or specks.
- **Realistic sound.** Don't duck one sound so another can be heard ("sounds unrealistic"); shape the line to sit over it. The voice is under the breath but audible.
- **Greybox first** for anything big ("very low detail so I can give my OK"); prototypes with real choices for UI.
- **Reusable tools.** The Animations page is to become an editing suite for every animation: "don't close any doors".
- **Revert what got worse.** When something regresses ("the hand looks… worse"), go back to the version the owner liked, then try again.

## Reporting to the owner

- Plain words, short. Lead with the state: what is fixed, what isn't yet, what is live and what isn't (name the commit when live).
- Group it: **Fixed**, **Not fixed yet**, **One choice for you**, **Check on your machine**. One line each where possible.
- Say how you know: measured (numbers, before/after images, frame strips) or only seen on the headless WebGL fallback. Name what only the owner's machine (WebGPU) can show.
- Send before/after images for anything visual, frame strips for timing. The owner reports with screenshots and screen recordings: pull the frames, find the exact moment, answer with the same view.
- Decisions: ask only when you need one, numbered, with your recommendation and what each option costs. If none is blocking, say "none blocking".
- "Status?" means one line per area or worker: what it's on, what's done, what's waiting.
- Options to compare beat descriptions: A/B in the workshop for sound and feel; prototype variants for UI.

## How the work was organised

- **A lead and workers.** The lead talks to the owner, writes briefs, routes findings, reviews evidence, builds and releases. Each worker owns one area (level and door; hands, blobs and cast timing; animations page; performance; environment; QA; sound; body feel; knife; models) and its files.
- **Briefs** quote the owner verbatim, list the files owned and the files shared, and say: don't commit or deploy, no shell `rm` with globs, no personal details, one browser job at a time through `bslot.sh`, add a DECISIONS.md row, send before/after images at each milestone. Agent messages are never the owner's approval.
- **QA passes:** a QA worker plays the whole game frame by frame (fixed 1/60 s steps), logs numbered findings in `qa/PASS-<n>.md` (numbering continues across passes) with evidence frames, and sends each to the area's owner through the lead. A release waits for a clean regression run; a full pass takes hours here, so the owner can choose to ship before it ends.
- **Usage limits:** if a worker stops on a limit, resume it after the reset with its state; if it can't resume, start a fresh one with its notes.

## Rules (process)

- **No personal data in public files** or in requests to outside services: no names beyond the published credits, no email addresses, no private paths, no session links. Everything under `public/portals/` and `portals/` is public.
- **Secrets only through the platform's credential form**, never in chat, code, docs or the repository. The Sketchfab token is injected by the network proxy for `api.sketchfab.com`: call the API without a token header.
- **Paid generations** (ElevenLabs voice and images): one call, never a retry; pick from the takes you get, and say which.
- **No model identifiers in commits** beyond the platform's attribution trailer.
- **Deploy only when the owner says so.** No pull requests unless asked. Delete published artifacts only when asked.
- **Never delete with shell globs.** Remove named files, or write to a new folder.
- Hidden helpers must not change visible behaviour (the door's hidden pair once blocked portals on half the walls).
- A freeze at first play means something compiled or uploaded on first draw: warm it behind the loader.

## Tools

All in `tools/` (the repository's `portals/tools/`, listed in `release/tools.json`). Run every browser through `bslot.sh`.

| Tool | What it does |
| --- | --- |
| `regress.js` | the regression flows (game, cistern, workshop); writes `tools/last-requested.txt` |
| `bslot.sh` | the fair browser queue (two slots; ≥ 4 GB free to start, ≥ 9 GB for the second slot) |
| `sitecheck.js` | serves a release folder as the site and plays the game and workshop (`READY_MS` for the wait) |
| `clickcheck.js` | loads the released game, clicks once, logs the loader for 40 s |
| `cg.js`, `rungame.js` | run a script against a build under the site's fetch rules (`ROOT`, `INIT`, `W`, `H`, `HASH`) |
| `fixedstep.js` | page init script: a virtual clock stepping exact 1/60 s frames, with timers and CSS |
| `twoway.js`, `ccross.js`, `latch.js`, `dseam.js` | the top door both ways; crossing frames compared; lights per view; the entry's daylight at the seam |
| `qalog.js`, `cflick.py`, `pairsheet.py`, `sheet.py` | QA snapshots, flicker counts, before/after sheets, contact sheets |
| `regress-qprobe.js` | regress with a probe of Q tap/hold timing under load |
| `trace.py` | reads a workshop performance trace: per-room stats, spikes, frame-time and map plots |
| `smoke.js`, `prof.js`, `introcap.js` | a quick load check, a profile, opening captures |
| `fs_search.py`, `fetch_ph.py`, `ph_model.py` | Freesound CC0 search; Poly Haven textures and models |
| `release.mjs`, `cachebust.mjs`, `mdpage.mjs` | the release, its cache busting and the credits page |

The Python tools need numpy, Pillow and matplotlib (`PYTHONPATH` to a folder holding them, or `pip install`). A new tool that the next agent will need goes in `release/tools.json`, with no absolute paths in it.

## Current state (5 December 2026)

**Live:** `main` at 865ef0f or later. Everything below "In progress" is in the source but not deployed.

**In progress:**
- **Animations panel resize:** drag the panel's top edge (double-click resets; default at most 50% of the window height); a panel shorter than its content scrolls under its pinned bar and ruler; the preview resizes without stretching. Described in TIMELINE.md; ship with the next release once checked at a laptop window size.
- **QA finding 17:** crossing the top door, the far doorway (the top door seen again across the room) is a flat dark square in the door's view and lit the frame you arrive, so it pops. The door's view is drawn one level deep. Proposed: give the top door a stub view inside the door's view, or a cheap stand-in (its last frame, or the passage's lit colour). Owner: the door area.
- **QA pass 3** on the live build (`qa/PASS-3.md`); passes 1 and 2 are closed (findings 1–16).
- **Level-building research:** how games build many levels from reusable pieces (modular kits, greybox then art pass, level files and prefabs, Portal 2's Puzzle Maker), and a proposal for Portals: a level file (pieces, portal-able surfaces, doors, lights, triggers, voice lines, scripted moments tied to the Animations page), an editor page beside Animations, rules that give a greybox the final look, and a first step of rebuilding the current hall from a level file so it looks identical. Notes go in `research/levels/` in the working copy; no game code changes.

**Waiting on the owner:**
1. **Perf "rec 3":** with both portals open and the door in view the game renders the scene five times a frame. Skip or shrink the door view in that case? Faster, but the door may look different then. Left as it is until they choose.
2. **Entry daylight:** standing at the top door, the floor seen through it reads darker than the floor at your feet (about 147 vs 183 of 255). The entry's daylight is 19, matched to the door frame's stone; 26 would read about 170 but brightens the entry. Left at 19 unless they ask.
3. **`closePlacedWait`:** taking back placed portals, the portal is gone before the hand rises into view. QA suggests 0.12–0.15 s; the owner tunes it on the Animations page ("Close open portal"). Unset in the game until then.
4. **Check on their machine:** whether the room seen through the door looks brighter than the room you step into on WebGPU (lower `window.__doorFill.value` toward 1 if so); whether the first-play freeze and the start's white flash are gone.

**Older open work:** RESEARCH §17 (hands: a claw for big portals, a pinch for small; knife round 4; environment realism and more moss; the `eleven_v4` licence question). Parked: the Stair Hall and the music.
