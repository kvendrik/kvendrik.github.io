# ENGINE: how the game draws, keeps its pace, survives a crash and travels

## 1. What it is, and which files make it
- `view/play.html` the page: loads, draws, asks for the game's steps, keeps the place to go on from. Parameters are written at its top (`?meter=1` shows pictures a second, triangles, draw calls, memory).
- `src/device.js` what this device gets (`SET`: computer, phone, light phone, lightest phone) and the diary of a run; a page that was killed starts again one class lighter at the last kept place (also without storage: everything stands behind the #).
- `src/look.js` renderer, sky, sun, and the chain of pictures: scene, contact shadow at half size, glow in small steps, one last step (clean edges, sharpening, tone curve, film). On phones the scene is drawn at .5 to 1 of the size, in the scope only the round picture.
- `src/pace.js` chooses that size calmly (rules at its top), `src/meter.js` shows it.
- `src/few.js` one net for all stiff parts with the same material, plain shapes for shadows, plain men for the naked eye. `src/contact.js` the shade on the snow, `src/men-shadow.js` the shadows of the men.
- `src/lean.js` the only way models and pictures are loaded: unpacked files while building, packed ones in the game; compressed pictures (ASTC on phones, BC7 on computers, else plain) go straight to the graphics card.
- `tools/pack.sh` `pack.py` `light.json` `light.mjs` `files.mjs` `basis/` make the delivered folder; `tools/packtest.mjs` tests it.

## 2. How to make it again
1. `sh tools/heavy.sh node tools/files.mjs tools/files.txt` asks the browser which files the game loads (needs Playwright with Chromium). Scripts that are imported later are found by pack.py itself.
2. `sh tools/pack.sh` makes `pack-new/` (or the folder given as first word). One command, run it as often as you like: what has not changed comes from `pack-cache/` (names follow from the contents, the cache may be deleted). First time about 15 minutes on four cores, after that seconds.
3. `sh tools/heavy.sh node tools/packtest.mjs out.jpg phone` (also `upright`, `computer`; `GPU=1` before it = WebGPU).
- What goes in: `assets/`, `out/men/men.glb`, `out/motion/clips.glb`, `out/families/*.glb`, `src/`, `vendor/`, `sfx/`. How light each becomes: `tools/light.json` (s = phone, b = computer; triangles of nets, longest side and quality of pictures).
- Out: `index.html`, `src/`, `vendor/`, and every binary file as text in `.json` (91 signs, 13 bits in two), because an artifact page may only serve html js css json png jpg webp svg mp3, 32 MB a file, 256 files, and nothing from outside.
- Borrowed: three.js r188 (MIT), Rapier (Apache 2), meshoptimizer (MIT), Basis Universal 2 (Apache 2; `tools/basis`), Microsoft Rocketbox people (MIT). Their licences are copied into `credits/` of the pack.
