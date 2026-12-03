---
name: portal-rooms
description: Build, extend or recreate "Portal Rooms", a hyper-real first-person browser portal game (three.js WebGPU + TSL, React Three Fiber, esbuild) live at kvendrik.com/portals. Use for any work on the game, its levels, story moments, hands, sound, voice, workshop, or for rebuilding it from scratch. The deep reference is RESEARCH.md next to this file.
---

# Portal Rooms

A man wakes in a buried Maya cistern, finds a small two-coloured portal on the floor, gains the power to throw portals, and uses them to reach a door high on the gallery, which leads him back into the same room. It is a port of Adam Chernick's Codevember 2026 Day 29 "Portal" (MIT) grown into a game. It runs in the browser (WebGPU, with a WebGL 2 fallback) and is live at https://kvendrik.com/portals/ (workshop: https://kvendrik.com/portals/workshop/). It was developed as private claude.ai artifacts by a lead agent with worker agents.

**RESEARCH.md** (same folder) is the reference. It covers how every system works, every source, file and asset, the hosting rules, the test harness and the lessons learned. This file tells you how to work with it. Read these first:

| You're about to… | Read in RESEARCH.md |
| --- | --- |
| touch anything | §9 What the game is (beats and **user decisions**), §15 How we work, §18 taste by area; **DECISIONS.md** (every decision and reversal, in the user's words) |
| change portals or their views | §2 The portal, §11 (seamless/twin), §10 portal slots |
| change a room or the level | §3 The rooms, §9 the beats, `port/LEVEL-STATUS.md` |
| change sound or voice | §4 Sound, §11 voice lines, §13 assets |
| change hands, knife or camera | §11, **MODELS-SKILL.md** §6, `port/KNIFE-NOTES.md`, `port/CHARACTER-FEEL.md` |
| make or change a 3D model, prop or material | **MODELS-SKILL.md** (find, generate with Nano Banana, build in code, restyle; checks; licences) |
| publish | §12 Hosting rules, §14 Testing |
| find where something lives | §10 Source map |
| debug something odd | §19 Pitfalls and fixes (symptom → cause → fix), §20 Numbers that matter |

The project: `port/` holds the source, the builds `out/` (game) and `ws/` (workshop), and the status files; `tools/` holds the test and asset scripts. `port/STATUS.md` holds the decisions and the change log: read it first and append to it last.

## Recreate the game from scratch

Work in this order. Each step ends with something you can load and look at.

1. **Get the base.** Clone https://github.com/acher249/codevember-2026 and take `29-portal/` plus the shared engine it imports (`shared/engine/*`). Keep the MIT notice (`LICENSE-codevember.txt`) and credit it.
2. **Replace the site shell with esbuild.** In `package.json`, pin `three@0.187.0`, `@react-three/fiber@9.6.1`, `react`/`react-dom@19.2.6`, `suspend-react@0.1.3` and `esbuild@0.25.10`. Write `src/main.tsx` to do Stage's job (RESEARCH §1):
   - an R3F `<Canvas>` with `gl` set to an async WebGPURenderer factory, falling back to `forceWebGL`;
   - the providers;
   - `<Suspense>` round the scene and a `Warmup` component;
   - a loader (`#load`, a 2px bar and a label).

   Build with:
   `npx esbuild src/main.tsx --bundle --format=esm --outfile=out/app.js --jsx=automatic --minify --target=es2022 --define:process.env.NODE_ENV='"production"'`.
   Write the page as `out/index.html`: a title, inline CSS with a black `--bg`, `#root`, `#load`, `#hint` and `#credits`, and `<script type="module" src="app.js">`.
3. **Make it load like a game** (RESEARCH §1, §11, "Warm-up that really warms"):
   - wait for the level's assets;
   - `compileAsync` with hidden objects shown;
   - build pipelines in the background;
   - draw one portal view per warm frame;
   - turn the camera all the way round behind the loader (16 frames);
   - wait for smooth frames.

   Then fade the bar and show "Click to play". The click requests pointer lock and starts the opening.
4. **One room, one edge.** Keep the Ember edge (orange/blue). Build levels as data in `world.ts`:
   - boxes are both the collision and the portal faces;
   - openings, lights, plants and a start;
   - meshes are built from that data (`room.tsx`, `shapes.ts`, `grime.ts`).

   The first level is the cistern (RESEARCH §9, `LEVEL-STATUS.md`):
   - a dry Maya cistern with a gallery on piers;
   - three or more roof holes for the sun;
   - an exit door on the gallery, right of centre, reachable only with portals;
   - a sealed entry doorway behind the start;
   - a nearly-climbable fallen block on the left;
   - a side chamber that looks different, with water and a plain block altar in a shaft of light;
   - every large face taking portals.

   Verify the routes in a Node sim (`test/routes.ts`).
5. **The player** (`29-portal/index.tsx`):
   - pointer-lock look, WASD, Shift run, Space jump, Control crouch;
   - Q tap summons; Q held for 0.38 s takes back placed portals;
   - click throws, right click drops, C clears;
   - box collision, and crossing a portal's face carries position, velocity and look through the pair.

   Add body feel (`ours/bodyFeel.ts`): a footfall-driven bob, a landing spring, crouch, and breathing tied to exertion.
6. **The story:**
   - **The opening** (`ours/intro.ts`): letterbox bars, input locked, a scripted look-round, two voice lines, about 15 s in all.
   - **The lure** (portal 0, `twin`, 75% size, on the floor). Approaching slows you; at 3.5 m it vanishes and the sparks drift toward you (`ours/swarm.tsx`). Then the "Finding the power" moment: hand gesture, sound and voice line.
   - **The hints:** "Press Q" → "Click a wall to place it" → "Press Q again" → "Click a wall…" → "Step through".
   - **"Oh… oh"** on the first hold.
   - **The door loop** (`ours/doorLoop.ts`): an edgeless one-way portal pair (2/3, `seamless`) shows the room through the exit; arriving shuts the entry slab slowly behind you; "Huh. That's weird." when you turn round.
7. **Hands:** procedural first-person hands and arms (`ours/hands.js`, rigged in `handsRig.tsx`), one keyed action per gesture, with camera offsets. Out of view at rest. Never swap in a scanned rig unless asked.
8. **Sound:**
   - Synthesise most of it, with the weight in 20–120 Hz, plus per-room convolution reverb (RESEARCH §4).
   - Recordings come only from Freesound CC0 (`tools/fs_search.py`).
   - Use HRTF for sounds placed in the room.
   - Route every group through `ours/mix.ts`, so the workshop's mixer can tune it.
   - Voice: ElevenLabs "James – Deep, Raspy and Grim" (`jtE6dbPUTt2kchN89Uej`), `eleven_v4`, soft, under the breath.
9. **Look:** warm. **Assets come from Sketchfab first** (plants, moss, ivy, roots, rubble, props): search there before modelling anything, and only build procedurally when nothing fits (the user: "if you create everything yourself we'll be here in a week still"). Use downloadable CC0/CC-BY models only, credit each one, decimate them, use 1K textures, and ship them as `.gltf.json`. CC0 scans with world UVs, a baked ground map for grime and moss, worn edges, aged props, dust only in the sun shafts, the post stack from Codevember (GTAO/SSGI, bloom, TRAA, grain, vignette). Realism lives in the details (`ENVIRONMENT-IDEAS.md`, the `envideas/` moodboard).
10. **The workshop** (`src/workshop.tsx` → `ws/`): every room, gesture, sound and sequence on buttons, in grouped collapsible sections with a search, plus a grey-studio model viewer (orbit, zoom, wireframe, frame). It is how the user reviews work, so put every new thing there.
11. **Tuning sidebar** (in the workshop only; the public game has no dev panel): a black right-side panel that shrinks the view, with the sound mixer, music, body feel, story jumps, gestures and A/B choices, and one "Copy settings" button for the whole set.
12. **Credits:** `credits.md` in both builds lists every asset, licence and inspiration. The "credits" link sits bottom right.

## Making a change (the loop)

1. **Read** `port/STATUS.md` (decisions, the log), `DECISIONS.md` and the matching RESEARCH section. Don't undo a user decision (RESEARCH §9, DECISIONS.md); if a request seems to conflict with one, ask. The user has parked the Stair Hall and the music: don't restart them unasked.
2. **Edit small.** Other agents may be editing the same files: use exact-string edits, re-read before you edit, and never rewrite a file from a stale copy. Mark changes to the Codevember files with `// Port:`. New systems go in `src/ours/`.
3. **Build both:** the game (above) and the workshop (`npx esbuild src/workshop.tsx … --outfile=ws/workshop.js`). Both must stay green.
4. **Look at it.** Take headless screenshots from several spots, plus before/after pairs. Rendering there is WebGL on SwiftShader at 1–2 fps, so wait about 8 s after each camera move. Run every browser as `flock browser.lock node …`, one at a time, because parallel browsers get OOM-killed. `tools/rungame.js` runs any script against the game. `window.__skipIntro()` skips the opening; `__portalState` lets you place the camera.
5. **Check:** `node tools/regress.js` must pass (game, cistern and workshop flows, no missing files, no console errors).
6. **Publish** (lead only; RESEARCH §12):
   - Public site: `node tools/release.mjs` builds the `/portals` folder (game, `workshop/`, shared `assets/`, credits, llms docs) into the website repo; check it with `tools/regress.js` against the release folder, then commit on a branch. It goes live when merged to `main`.
   - Artifacts (development): upload the changed files with the Artifact tool, under the artifact's URL with `root` + `files`.
   - Every path in `tools/last-requested.txt` must exist in the artifact.
   - Models ship as `.gltf.json` loaded through `loadGltfJson` (the host blocks `data:`/`blob:` fetches).
   - Then append to `STATUS.md` and tag `game-vN` / `workshop-vN` in the local git.
   - Never push to GitHub unless asked.
7. **Report** to the user with screenshots. Say what is in the publish and what isn't, and offer A/B choices where taste decides.

## Rules that save hours

- Hidden helpers must not affect visible behaviour. The seamless door pair once blocked portals on half the walls (`landing()` must skip `seamless`).
- A freeze at first play means something compiled or uploaded on first draw. Warm it behind the loader.
- Voice needs headroom: duck the music and the hum under every line.
- Players hear on laptop speakers: nothing below about 60 Hz is heard. Put a sound's weight in 70–250 Hz.
- esbuild doesn't type-check: a missing import only fails at runtime ("Group is not defined"). Load both builds after every change.
- Keep the warm look. Never push the grade cooler; realism comes from detail, not colour.
- Particles and motion: start subtle. The user called the swirl "too much" and preferred a drift.
- Timing reads faster than you think. Pauses before lines and looks usually need 1–2 s more.
- Don't hand-build what you can find. For any model, plant, prop or texture, search Sketchfab (`api.sketchfab.com`, downloadable, CC0/CC-BY) and Poly Haven first. Procedural is the fallback, not the default.
- ElevenLabs and other paid generations: one call, never a retry. Pick from the takes you get.
- Credentials only through the environment's credential form, never in chat. The Sketchfab token is proxy-injected for `api.sketchfab.com`.
- Keep the user's email and personal details out of every external request and file.
- Never delete with shell globs. The safety check blocks them; write to a new folder instead.
- Workers: brief them with the user's words verbatim, the files they own, the files they share, the lock rule and "don't publish". Ask for screenshots at every milestone.
