# Make the game light (27 December)

The person who ordered the game: "the game often crashes and doesn't run at 30fps+". They play on an iPhone (Safari inside the Claude app). Nobody has ever run it on a real phone; here there is only a simulated graphics card, so we work with hard numbers instead of measured frame rates.

## Measured with `node tools/memory.mjs "&tex=1024"` (phone setting), whole table in `shots/mem1.txt`
- graphics memory 1,260 MB (pictures 1,210 MB in 154, nets 78 MB), script memory 490-530 MB, 335 nets, 177 programs, 105-145 draw calls a picture, all of it twice for shadows.
- `place` (src/ledge.js): 2.0 million triangles, nets 388 MB in script memory, pictures 396 MB (4096x3300 twice, 4096x2891, 4896x1844, 2944x1920, 2560x2048 twice ...), 1.95 million triangles drawn in every picture.
- men 1.07 million triangles (96 meshes) for figures that are 50 to 400 pixels high in the scope; hands 257k, rifle 254k, legs 457k, canvas roll 283k, radio 92k, tin 63k, cigarette 23k, stub 17k, families 194k.
- the page keeps the two hdr skies, the packed base64 text, the decoded files and the pictures all at once while it loads. Phone download 96 MB.
- opening models (legs, roll, radio, tin, cigarette, lighter, stub ...) stay in memory and in the drawing list during the whole mission. `frustumCulled=false` everywhere.
- contact shadow at full resolution with 5x5 smoothing, bloom, MSAA, shadow map 2048 redrawn every picture.
An iPhone page is killed at roughly 1 to 1.4 GB for everything together, while loading often much earlier.

## Goals for a phone (computer: twice as much is fine)
- graphics memory <= 280 MB, script memory <= 220 MB after loading, peak while loading <= 500 MB for both together, download <= 40 MB.
- at most 450k triangles in the drawing list in any picture (shadow pass included 600k), at most 90 draw calls.
- work per pixel at most half of now; the picture may be drawn at 0.75 to 1.0 of the CSS size times the ratio the phone manages, chosen calmly, never pumping.
- the picture must look the same to a person who does not compare side by side: this is a game about realism. Always make before/after pictures at the moments 6, 21, 33, 45, 55, 70, 90, 112 (opening, `tools/shot.mjs` or `tools/movie.mjs`) and `from=search`, `from=out`, `from=families` (`tools/playpic.mjs`), at 1688x780 (what an iPhone in landscape shows at its ratio of 2), and look at them closely.
- a crash must not end the game: when the graphics device is lost, or the page was killed and is opened again, it goes on lighter from the last kept place.

## Who owns what
- PLACE: `src/ledge.js`, `src/place-flag.js`, `assets/place`, `assets/sky`, `out/place`.
- FRAME: `src/look.js`, `src/impact.js`, `src/smoke.js` (only cost, not look), `view/play.html`, the dropping of the opening models after 118 s (small hook in `src/opening.js`).
- FILES: `src/lean.js`, `tools/pack.py`, `tools/pack.sh`, `tools/packtest.mjs`, light versions of `assets/opening/rifle.glb hands.glb props.glb`, `out/men/men.glb`, `out/families/*.glb`, `out/motion/clips.glb` (new files next to the originals or made while packing; originals stay).
- LIMP: `src/men.js`, `out/motion`.  FAMILIES: `src/families.js`, `out/families`.  LEGS: `assets/opening/legs.glb`, `out/legs`.  PROPS: `assets/opening/props.glb`, `out/props`.
- LEAD: `src/mission.js`, `src/play.js`, `src/play-sound.js`, `story.json`, voice.
- Need something in a file that is not yours: a small, safe change is fine; write one line in `CHANGES.md` (your name, file, what).

## House rules
- Work in `/tmp/twb` (called O). Your own notes, tests and pictures in your own folder under `out/<yours>` or `shots/<yours>`. Never change `/tmp/twb/..`. Do not publish or send anything anywhere.
- Four cores for everybody. Everything heavy (browser pictures, Blender, bakes, simplification of big nets) goes through `sh tools/heavy.sh <command>`: two turns, wait for yours. One command should be done in about a minute; split long work, run it in the background and look back. Stop only what you started.
- Save the old version before you change a file: `old/<yours>-<name>`. Never delete what others made.
- Several people write in this folder at the same time. Edit with exact replacements, read a file again before you change it, never write back an old copy of somebody else's file.
- Pictures: the page with `test=1`; helpers in `tools/`: `shot.mjs`, `movie.mjs`, `sheets.py`, `playpic.mjs`, `memory.mjs`, `gputest.mjs` (WebGPU), `play-test.mjs`, `mission-test.mjs`. Read the head of each file for how it is called.
- Report honestly: numbers before and after, what you looked at with your own eyes, what is still weak. Text of the game and notes in plain English.
