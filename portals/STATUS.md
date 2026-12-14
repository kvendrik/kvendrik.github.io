# Portal Rooms: status

Read this first; append to the log at the end when you change anything.

## Pages
- **Game:** `out/`, entry `src/main.tsx`; public at kvendrik.com/portals/. `#hall` plays the old Hall room.
- **Workshop:** `ws/`, entry `src/workshop.tsx`; public at kvendrik.com/portals/workshop/. The tuning sidebar (frame meter, mixer, gestures, story jumps) lives here.
- **Animations:** `ws/animations/`, entry `src/timeline/index.tsx`; public at kvendrik.com/portals/workshop/animations/ (`TIMELINE.md`).
- **Models:** `ws/models/`, entry `src/models/index.tsx`; public at kvendrik.com/portals/workshop/models/.
- **How-to and current state:** `../SKILL.md`; research notes: `../RESEARCH.md`; every user decision in order: `../DECISIONS.md`.

## Base
- A port of Codevember 2026 Day 29 "Portal" by Adam Chernick (MIT, `LICENSE-codevember.txt`).
- three 0.187 `three/webgpu` + TSL, React Three Fiber 9, bundled with esbuild.
- Our code is in `src/ours/` (hands, voiced moments, audio); changes inside `src/29-portal/` are marked `// Port:`.

## Decisions (from the user; don't undo)
The full, current list with every reversal is `../DECISIONS.md`; where a line here disagrees, that file wins.
- **The world:** the **cistern** is the default room ("make cistern the default room pls"); the old Hall only behind `#hall`. Only the **Ember** edge.
- **No UI** except the loader, "Click to play", the tutorial hints (bottom centre, square key cap, following the portals' state) and a tiny "credits" link bottom right. Tuning is in the workshop's sidebar. No crosshair.
- **Click:** captures the mouse (pointer lock). Mouse looks; click calls up a portal or throws the one in hand; right click drops it.
- **Portals:** one orange and one blue. **Q:** calls one up; while holding, dismisses it; with both placed, takes both back; **held 0.38 s**, takes back the placed ones. Letting go plays the hands' *dismiss* gesture (a fist), the portal closing from the press so it answers at once (timings: `CAST_TIMING`, hands.js). The wheel sizes the portal in hand.
- **The carried portal never sinks into surfaces;** no dotted aim line.
- **The story opening:**
  - No power at the start; a two-colour lure (orange and blue, 75% of a portal) lies flat on the floor in the oculus light. First visit only: the opening cinematic plays before it.
  - Walking toward it slows you gradually (from 9 m out).
  - It vanishes at about 3.5 m.
  - A pause, the grunts, the burst, then "what was that?" (quiet, to himself).
  - The power is yours, then the "Press Q" hint.
- **First time holding a portal:** about a 2 s pause, then "Oh… oh" under his breath (low volume), with the holding gesture.
- **Hands:** out of view at rest and while walking; the left hand shows only a little in most gestures; no hand animation when walking through a portal.
- **Sound:** low, cinematic, nothing cartoonish. The footsteps are a heavy man in boots on dusty stone at about 3 steps a second; the music is quiet, calm and generative.
- **Voice:** ElevenLabs, voice "James – Deep, Raspy and Grim" (`jtE6dbPUTt2kchN89Uej`). The ElevenLabs plugin is connected.

## Licences to keep
- **Code:** MIT (Adam Chernick).
- **Scans:** Poly Haven and ambientCG, CC0.
- **Hand:** "Rigged hand" by Elena FF, CC BY-SA 4.0: not shipped (procedural hands only; the scanned option is switched off in handsRig.tsx).
- **Knife:** a restyle of "Shabby Knife" by Hesoyam, CC BY 4.0 (models/knife_ceremonial.gltf.json; the old scan models/knife.gltf.json is no longer loaded).
- **Sounds:** Freesound CC0 (credit files beside each set).

## Build, check, publish
The exact, current steps (four esbuild bundles, the routes test, `regress.js` through `tools/bslot.sh`, `release.mjs`, `git add -f`, the deploy from `main`) are in `../SKILL.md` ("Build", "Test", "Release"). Release only when the user says so.
- Every mesh needs at most 8 vertex buffers (WebGPU). Interleave extra attributes.
- Models ship as glTF JSON with embedded buffers, loaded with `loadGltfJson`.
- Until Dec 3 the pages were published as private artifacts (upload `app.js` / `workshop.js` and new files, check `tools/last-requested.txt` against the artifact's files, tag `game-vN` / `workshop-vN` in a local git); that is now only for drafts and prototypes.

## Process rules
- Every worker keeps **both builds green and loading** at every step. New rooms or features stay out of the default game path until reviewed.
- **Builder, then critic.** Every worker round is reviewed (screenshots, audio levels, the regression check) before it ships. Revert anything that makes it worse.

## Open
Out of date (kept for history): the current list is `../SKILL.md` "Current state" (and RESEARCH §17).
- **Priorities (user):** the level and the carvings first. Music: what exists is in the workshop; no more work on it for now.
- The **knife** (workshop only, section "Knife" under Hands and story): the ceremonial restyle and a rebuilt sequence (pick up, look over, put away in the pocket; also as one "Whole sequence"). See KNIFE-NOTES.md rounds 3 and 4 (round 4: held palm toward you, turned over at the wrist, put away straight down, no hand in the floor).
- The **new level** (cistern / sunken shrine): a worker is on it, gated out of the game's ROOMS. It must have several heights reachable only by good use of portals, with readable portal-able surfaces.
- **Carved walls** (Maya/Aztec-inspired reliefs: sun disc, procession, step-fret frieze, glyph wall): a worker is on it, in `src/ours/carvings.ts` plus a workshop section.
- **"What is this?"**: two options in the workshop (A quiet wonder, B the pull), replacing the grunt-and-burst discovery if the user picks one. The game still plays "Finding the power".
- **Music:** three pieces in `audio.js` (The Hall, The Cistern, Sunken Shrine), with a picker in the workshop. The game plays The Hall.
- Real WebGPU is untested here (the container's software WebGPU is broken); everything is verified on the WebGL 2 fallback.

## Log
- game v11 / workshop v11: the cistern is the default start (#hall for the old hall); a tiny two-coloured lure on the altar; the power's swarm (sparks pour out, circle you, rush into your hands) with sound A "Light" (synth, as first heard) or B "Fire" (with the recorded layers), chosen in the dev panel and the workshop; wading, ripples, placed cistern sounds; rain only under the roof holes; a grouped, collapsible, searchable workshop panel; square Q key in the hint. Open: the regress check G12/G13 (walking through a portal in #hall) fails in the test; not yet traced.
- Portal effects about -4 dB (PORTAL_LEVEL 0.63), hum about -2.5 dB. Music pieces. "What is this?" options. moments.ts now fetches any sample url on first use.
- v9: the Press-Q hints; "Oh… oh" moved to the first hold, with the holding gesture.
- Added the regression check (`tools/regress.js`), git and this file. Dev "Skip/Restart the intro" now cancels in-flight moments (`handsCtl.stopMoment`, `hands.stop()`, a story run token).
- Cistern level (worker): `CISTERN_ROOM` (world.ts) kept out of `ROOMS`; shown via `extra` on Rooms/SunShafts/Motes; workshop section "Room: the Cistern"; portal-refusing faces via `Box.refuse` (only the cistern sets it); routes verified by `test/routes.ts` (21/21). See LEVEL-STATUS.md.
- Stair Hall (worker): `STAIRHALL_ROOM` (world.ts) out of `ROOMS`; stairhall.ts (disc, door, ring, daylight, props, views, walk solids); game behind `#stairhall` (index.tsx `playStairhall()`); workshop section "Stair Hall (next level)"; `Box.seeThrough` (raycast skips it: balustrades); puzzle verified by `test/stairhall.ts` (9/9) and in the game by `tools/stair_game.js`.
- Carvings (workshop only, not in the game): four designs after Maya and Mexica carving (sun disc, procession, step-fret frieze, glyph wall), drawn from code by `tools/carvings.py` + `tools/carvelib.py` and baked to `ws/assets/carvings/` (CC0, CREDITS.txt there).
  - Two styles: **line carving** (the default, at the user's request: grooves cut straight into the ashlar, no frame) and **relief**.
  - `src/ours/carvings.ts`: `carvedPanel({ design, style, width, height, ... })` returns a displaced, shaded mesh for the level.
  - `src/ours/carvingsBench.tsx`: the workshop's bench and its section, under Levels → "Carvings (for the cistern)".
  - Screenshots: `scratchpad/shots/carvings/`, made with `tools/carveshots.js`.
- Cistern round 3 (level worker): no water, a sunken court, the gallery on piers, portals on every large face (`Box.floorAt`), the exit on the right and an identical entry at floor level with a slab door (`CISTERN.exit/entry`, `setEntryDoor`, box tag `entryDoor`), `CISTERN.lure` on the floor, a third roof hole, a fallen block, no brazier, aged jars, wind 0.03. Then: the floor levelled (no court), the block moved west, and a side chamber off the east wall with the old water and altar (octagonal, corbel-vaulted, `CISTERN.side`, `sideChamber.ts`). Then: the pale panels removed; a Maya corbel arch into the chamber; the altar a single worn block; the gallery ceiling and roof as laid slabs with lintels and beams, soot, salts and moss; the polish light values. The north and south walls round the doors now take portals: portal.ts `landing` skips the door loop's edgeless pair (`seamless`) in its overlap check. Routes 53/53 in `test/routes.ts`. See LEVEL-STATUS.md.
- Polish pass (hands, sound, dust): see the polish worker's report.
  - **Hands**: the **procedural hands are the default again** (handsRig.tsx loads the scanned "Rigged hand" only with `scanned` in the hash or query). Every pose and arm value is back at its game-v11 value: two rounds of fist and hold tuning on the scanned rig were reverted at the user's word. Kept: the sleeve is 0.28 m long (its cut end showed in place and peel), it has a dark sheen and colour (it rendered pale grey in the game), and the cuff lining no longer shows through as a slit. Embers are tinted toward a blackbody orange.
  - **Sound**: footsteps +3.5 dB (STEP_LEVEL 0.48; land kept). Reverb: per-band decay, and a cistern space (`reverbRoom`, about 4.6 s, dark), switched by CisternEars and cisternSound. The Stair Hall door has a CC0 grind and slam (`stoneDoor`, sounds/door/).
  - **Dust** (fx.tsx Motes): energy-conserving size floor; no glints in the cistern. The sparkle was mostly plant sway; the cistern's wind is now 0.03.
  - **Checks**: `__handsCtl`, `__devHold`, `__portalGL`, `__postTune`, `__wind` globals, and `hands._tune`. Regress G9/G12/G13 now throw low and walk from 0.9 m, with time for a slow machine.
- Knife (knife worker, round 3): the ceremonial knife (`ws/models/knife_ceremonial.gltf.json`, `src/ours/knifeStyle.ts`, env from `knife.js` `roomEnv`) replaces the old scan in the workshop. hands.js: new knife block (actions `knifePickup` 3.6 s, `knifeInspect` 7.6 s, `knifeStow` 2.7 s, `knifeAll` 12.55 s chained), monotone-cubic keys and camera tracks for the knife's actions (`act.smooth`), camera `aim` and `roll` tracks (`cameraRollOffset`, applied by handsRig), per-frame solved left hand (floor plant, under the blade), grips re-fitted on the procedural hand, `opts.knifeFactory`, sleeve extension moved to the 0.28 m sleeve's end and added to the left arm. moments.ts: KNIFE_SFX re-timed, `stow` sounds, `knifeStowSound`, `knifeAllSound`. Workshop: Knife panel with Whole sequence / Pick it up / Inspect / Put it away / Reset; regress W7 accepts the new file, W8 plays the whole sequence from a fresh load. Bench: `scratchpad/knifeseq/` (README in its run.js/shoot.js headers).
- Knife round 4 (knife worker): the user's four notes. hands.js:
  - carry and look palm toward the eye (`KPOSE`, `PALM`); the other face by a pure forearm roll (`twist`, 2.9 rad);
  - the put-away from the carry, straight down; `knifeAll` is now 13.0 s (inspect cut at 7.3);
  - a floor clamp for both hands while crouched, checked against this frame's camera (`floorClamp`, `predictGroup`);
  - the floor grip re-fitted as a pinch from above (`KGRIP.floor`, `kPinch`, regrip 2.0-2.35 s);
  - medium skin tone desaturated with a less red scatter; procedural skin rougher (0.64) with less sheen.
- Playtest 10-12 (knife worker):
  - 10: the tutorial hint follows the portals' real state (main.tsx `follow`, polled and on `portal:summoned/landed/
    closed/thrown`): in hand "Click a wall", both down "Step through", one down "Press Q again", none "Press Q".
  - 11: Q lets a portal go by hand (hands.js `dismiss`, peak 0.40 s; index.tsx `dismiss()`): the portal closes at the
    fist's beat (`close(p, true)` kicks the collapse), the sound and hint with it. All three Q paths use it.
  - 12: scroll sizes the portal in hand (casting too) or looked at: the wheel listener now sits on the window ahead of
    the camera rig's (which swallowed it), steps in proportion to the scroll, and a readout under the view shows the
    oval's height and its place in the range (`showSize`). The cast re-fits the landing at its peak with the size then.

  moments.ts: inspect sounds re-timed. Numeric checks without a browser: `scratchpad/knifeseq/node/` (`node nc.cjs p15.mjs`).
- Body feel (body worker): research with sources in `CHARACTER-FEEL.md`; maths in `src/ours/bodyFeel.ts` (pure, stepped in Node by `scratchpad/tools/bodyfeel/sim.ts`, curves in `scratchpad/status/bodyfeel.png`), sounds in `src/ours/bodySound.ts`, small hooks in index.tsx marked `Port (body)`.
  - **Head bob** from the footsteps' own stride (`state.stride / state.strideLen`, footfalls via `feelFootfall`): vertical low just after each heel strike, lateral at half the step rate, a fraction of a degree of roll and nod, a small fore-aft surge, a spring kick per step; eased in and out, none in the air. Walk 2.3 cm p-p vertical / 1.6 cm lateral; run 4.0 / 1.2; crouch-walk 4.7 / 3.6 with a 5 to 8.5 cm forward lean. Landing dip by fall speed (2.7 cm for a jump, 4.3 cm from 3 m), 1 cm on take-off. Applied after the camera transform (roll and nod in `tmp.euler`, offsets on `camera.position`); the hands copy the camera afterwards (priority 0.5), so they ride with it.
  - **Crouch: hold Control** (not C: C clears portals). Eye 1.62 -> 1.04 m in 0.24 s (up 0.30 s), body 1.75 -> 1.17 m (`state.height`, used by moveAxis, passing, the funnel and the portal transit); stands only with room overhead (`roomToStand`); 1.8 m/s, 0.72 m steps, no running; steps 5 dB quieter with a cloth rustle, a knee pop now and then. Ctrl shortcuts are swallowed while playing; Ctrl+W/T/N can't be, so a beforeunload guard asks while Control is held.
  - **Breathing**: exertion rises while running (half after 10 s), decays at rest; breaths lock to the footfalls when running, run free otherwise; soft / heavy / deep CC0 banks (`sounds/breath/`, CREDITS-breath.txt), a catch on take-off, a breath knocked out on landing, a grunt only from a real drop. Waits while a voice line or story sound plays (`momentsBusy()` in moments.ts). Levels: `scratchpad/tools/bodyfeel/levels.py`.
  - **Dev panel** (now the workshop tuner, `ours/tuner.tsx`): "Head bob", "Breathing", "Bob strength" (0-2x), kept in localStorage. Checks: `node tools/bodyfeel/crouch_game.js` (B0-B10), `__portalState.feel`, `__breaths`.
  - **Playtest 3 Dec, items 13-15 (body worker):** (13) Esc then clicking back in ran instead of walked: a Shift whose keyup was lost stayed in `state.keys`. Now every held key is let go on pointerlockchange, blur and the tab hiding; a keyup always counts (even on a text field or during the opening); and every key and mouse event's `shiftKey`/`ctrlKey` overrules a stuck Shift or Control (`syncMods`). Check: `scratchpad/tools/bodyfeel/esc_run.js <app.js>` (E0-E6). (14) The water stream with no source was the cistern's stereo bed: its 48 s loop still had the lion heads pouring (Freesound 442539) and drips mixed in; re-rendered with the wind and far birds only (`scratchpad/tools/cistern_amb.py`, wind at its old level, -29.5 LUFS; 1-5 kHz band -39.8 -> -51.3 dB). Water left in the cistern: the placed drips (HRTF, under the roof's holes) and the wading stir (your legs, silent when still). `sounds/cistern/spout.mp3` and `fire.mp3` are no longer referenced. (15) The portal hum no longer ducks (`humDuck` removed) for the first portal's "Oh... oh"; the line fits over it instead: `voiceLine(..., { presence: 6 })` (high-pass 150 Hz, +6 dB wide peak at 3 kHz, where the hum, low-passed at 2.5 kHz, is all but silent) and gain 0.95 -> 1.35. The music still dips under it.

- Phone notice (lead): phones and tablets with no mouse get the "Portals" postcard screen (out/index.html `#phone`, picture `assets/phone/cistern.jpg`) and never load app.js; `?play` forces the game. The button opens the share sheet where there is one, else copies the link. Chosen by the user from three prototyped versions (Quiet, Postcard, Peek), with their text: "Portals", "A first-person portal game concept. Open it on a big screen to play.", no URL line, no credits link.

- Dec 3-5 (lead and workers; details in DECISIONS.md and RESEARCH §11, §19): released to kvendrik.com from the site's repository (first on Dec 3; 16877f7 on Dec 4: hands and cast/close timing, door lighting, puddle, perf safety net and frame recorder, the animation timeline; 865ef0f on Dec 5: the door batch (slab stone, two ways until the slab moves, end-door seams, threshold grime, WebGL depth and oblique fixes, no black frame), the Animations page with the Opening and Close open portal clips, the Models page and the workshop nav, the portal blob and Q tap/hold fixes). QA passes 1-3: `qa/PASS-*.md` (findings 1-17; 17 open). Notes brought up to date for a new agent: SKILL.md, RESEARCH.md, llms.md; TIMELINE.md now published with them.

- Dec 5, levels M1 (levels worker; LEVELS.md, DECISIONS.md): the cistern is built from `levels/cistern.level.json` (251 pieces: 250 raw boxes with ids from the code that made them, and the side chamber as one `special:side-chamber` piece; the room's settings; CISTERN as read-only spots). `world.ts` `cisternFromCode()` is frozen as the reference; `CISTERN_ROOM = roomFromLevel(…)` (`src/ours/level.ts`). Proof: `test/level.ts` (every box, flag and setting identical; the file writes back byte for byte), routes 56/56, screenshots old vs new within run-to-run noise (8 views on the fixed clock from load, same poses; only animated grass, vines, dust and the lure's swirl differ, as between two runs of the old build: `status/levels-m1-ab.png`, harness `scratchpad/levels-ab/`). The Levels page, `ws/levels/` (`src/levels/`): Look and Blockout, outline, plan with ghosts against the shipped level, inspector; pick (shift adds), move (plan, gizmo, arrows), size (plan handles, fields), add a box (B), duplicate (⌘D), delete, portal takes/refuses, 5 cm or 1 m grid, undo/redo, kept in this browser, Reset, Export/Import, Copy level/Paste; `test/levelEdit.ts` drives its edit path in Node. "Levels" in the workshop nav.

- Dec 5, opening restored (lead's worker; DECISIONS.md, notes in `scratchpad/status/intro-restore.md`): the owner, "okay the start animation is not good. even what we had before we introduced the walking was better. lets go back to that and we'll talk more about how to improve it". The walk-in (16877f7 and its polish) is removed and the opening is the 3 Dec one (23b8b40) again: 0.62 m from the sealed doorway, the old look keys and times (settle 12.0, bars 12.2, controls 12.9, lines 5.5 and 15.3). `ours/intro.ts` keeps the `INTRO` table and the shared curve evaluator (the old curve is reproduced exactly: bit-identical yaw/pitch per 1/60 s frame against the 23b8b40 code in Node), `introWalk` and every WALK_* constant are gone (index.tsx's three hooks back to the 3 Dec lines; the timeline's game-state saver no longer saves a walk). Animations, Opening clip: no Walk or Footsteps rows; "From the wall" (START_FROM_WALL) is on the Look layer and the map's start point (a change replays from the trigger: `changedFrom` now checks a layer's `triggerVals` for every kind). `tools/regress.js` C1b back to "W does nothing during it" (he doesn't move at all), plus his start 0.62 m in. The level file is unchanged (the start was never in it: index.tsx puts him in from CISTERN.entry). Built: out/app.js, ws/workshop.js, ws/animations/animations.js (levels.js not rebuilt: Play there skips the opening, so its old copy of the walk never runs).

- Dec 6, door copies (door worker; owner: "Do C"; DECISIONS.md, RESEARCH §11 "The door crossing", notes `scratchpad/status/door-copy.md`): the room beyond the top door, and back out through the open entry, is drawn into the frame itself as a copy of the room one door-pair on.
  - How: straight after Post's scene pass (`scenePassHook`), the scene is drawn again into the same buffers from the eye carried through the doorway, depth-tested and scissored to the doorway's rectangle. Occlusion and bounce light cover it, so the crossing no longer has a light jump.
  - Chain: two copies each way, ending in a dark card faded by distance.
  - Outside geometry: split off and taken out of the eye's frame while the copies are on; it still casts its shadow.
  - The copies' sun shafts are in fx.tsx, and the dust is carried through the jump.
  - The door's own view is off while the copies are on (`__doorCopies.on = false` brings it back).
  - Also: the bottom doorway's view behind you just after arriving is no longer drawn (portals.tsx `seen`).
  - Files: `src/ours/doorCopies.ts` (new), `Post.tsx`, `fx.tsx`, `portals.tsx`, `index.tsx` (two lines).
  - Results: the crossing matches within run-to-run noise on forced High, Medium and Low, centred and off-centre, both ways (shipped: 18-25 luma worst cell). Render passes with the door in view drop from 41-42 to 30-31 on High. test/level.ts, routes 56/56, regress 38/38 and twoway all pass.
  - Not deployed. WebGPU High is to be checked on the owner's Mac.
- Studio M1b, data files (6 Dec, not deployed): the Workshop's mix, music, body and choices, `CAST_TIMING`, the opening and the "What is this?" timing are `data/*.json` with schemas (`src/ours/*.data.ts`, `src/shared/data/`); panels from the schemas; Save into a connected repo folder or a change list (`tools/applyData.ts`); unsaved edits live in every open page. Checks: `test/data.ts`, `test/clips.ts` (each clip frame for frame), `tools/check.mjs` data-schema, regress W5–W7b. DATA.md.
- Movement fix, out of a portal not into the floor (13 Dec, owner: "3 also yes"; not deployed): the solver's "possible movement glitch" in the cistern (18 sims: out of small portals low or high on the east pilasters the body came out in the floor or roof and was thrown metres in one frame; beside a floor portal it sank into the rim and was thrown out sideways) was the game's own movement. `clearAtExit` (`src/29-portal/movement.ts`) puts the body on the floor or ledge in front of a wall portal (under a roof over it) as it comes out, in index.tsx, simBody.ts and the solver; `moveAxis` holds a body sunk beside a floor portal at the rim. Glitches now 0; the cistern's route the same (1 pair). Felt: out of a smaller portal than the one you walked into you used to dip about 30 cm and bump back up; now you come out level. Checks: test/solver.ts (new: no glitch; drop through to small pilaster portals low and high; fails on the old code), all node tests, check.mjs, regress game and cistern, twoway. RESEARCH §19.
