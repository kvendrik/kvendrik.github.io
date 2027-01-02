# ENGINE: how the game draws, keeps its pace, survives a crash and travels

## 1. What it is, and which files make it
- `view/play.html` the page: loads, draws, asks for the game's steps, keeps the place to go on from. Parameters are written at its top (`?meter=1` shows pictures a second, triangles, draw calls, memory).
- `src/device.js` what this device gets (`SET`: computer, phone, light phone, lightest phone) and the diary of a run; a page that was killed starts again one class lighter at the last kept place (also without storage: everything stands behind the #).
- `src/look.js` renderer, sky, sun, and the chain of pictures: scene, contact shadow at half size, glow in small steps, one last step (clean edges, sharpening, tone curve, film). On phones the scene is drawn at .5 to 1 of the size, in the scope only the round picture.
- `src/pace.js` chooses that size calmly (rules at its top), `src/meter.js` shows it.
- `src/few.js` few draws: `gather` makes one net of all stiff things with the same material (rifle, gloves, rounds ...) and plain shapes for shadow and contact shade; `belt` makes one net again of the pieces of the ground and draws only the stretch that is in the picture; `thin` gives plain men to the naked eye; `once` draws veils once instead of twice. `?few=0` switches all of it off, to compare.
- `src/contact.js` the shade on the snow, `src/men-shadow.js` the shadows of the men.
- `src/lean.js` the only way models and pictures are loaded: plain files while building, packed ones in the game.
- `src/press.js` the graphics card itself presses a webp picture into its own small form (BC7) while the game loads.
- `tools/pack.sh` `pack.py` `light.json` `light.mjs` `files.mjs` `basis/` make the folder that is delivered; `tools/packtest.mjs` tests it.

## 2. How to make it again
1. `sh tools/heavy.sh node tools/files.mjs tools/files.txt` asks the browser which files the game loads (needs Playwright with Chromium). Scripts that are imported later are found by pack.py itself; files that come only late in the game stand in `light.json` under "also".
2. `sh tools/pack.sh` makes `pack-new/` (or the folder given as first word). One command, run it as often as you like: what has not changed comes from `pack-cache/` (names follow from the contents; the cache may be deleted). First time about 15 minutes on four cores, after that seconds.
3. `sh out/engine/all.sh pack-new phone upright computer gpu weight sign out families alarm skip lost killed lostgpu` tests it (each word one test, see the file).
- What goes in: `assets/`, `out/men/men.glb`, `out/motion/clips.glb`, `out/families/*.glb`, `src/`, `vendor/`, `sfx/`. How light each becomes: `tools/light.json` (s = phone, b = computer: triangles of nets, longest side and quality of pictures, and which devices get webp).
- Out: `index.html`, `src/`, `vendor/`, `sfx.mp3`, webp pictures of the place for computers as they are, and every other binary file as text in `.json` (91 signs, 13 bits in two), because an artifact page serves only html js css json png jpg webp svg mp3, at most 32 MB a file and 256 files, and nothing from outside.
- Borrowed: three.js r188 (MIT, github.com/mrdoob/three.js), Rapier (Apache 2, rapier.rs), meshoptimizer (MIT, github.com/zeux/meshoptimizer), Basis Universal 2 (Apache 2, github.com/BinomialLLC/basis_universal; `tools/basis`), Microsoft Rocketbox people (MIT). Their licences are copied into `credits/` of the pack. press.js is our own.

## 3. The numbers that matter
- Phone: at most 280 MB on the graphics card, 220 MB script memory after loading, 500 MB both together at the highest point (iPhones close a page somewhere above that), 40 MB on the way, 450,000 triangles and 90 calls for the scene, 600,000 triangles with the shadow pass.
- Computer: 50 MB on the way (the lead's wish).
- Measured on 2 January with the pack of 14:13 (memory, download) and its phone nets (triangles, calls):
  - phone 38.8 MB on the way with gzip (47.0 as files), 124 MB on the card, script 143 to 156 MB, highest 302 MB script and 390 MB both together
  - computer 46.7 MB on the way (54.6 as files), 342 to 375 MB on the card with WebGL, 276 to 317 with WebGPU
  - opening on a phone: scene at most 433,000 triangles and 85 calls, with all passes at most 107 calls and 595,000 triangles; sun shadow and contact shade take turns, so a real picture has about 90,000 less
  - scope: scene 192,000 to 386,000 triangles and 26 to 78 calls; with the men's shadow at most 528,000 triangles and 106 calls (alarm, +10 s)
- Phone pictures are XUASTC 6x6 (3.6 bits a point on the card), computer pictures webp on the way and BC7 (8 bits a point) on the card. Why not webp for phones too: the card would need 2.2 times as much memory for the same picture, and this way has never run on a real phone. Why webp for computers: a quarter of the size of XUASTC with less loss (45 to 50 dB against the webp).
- A normal map travels as a grey webp twice as wide (left x, right y); z is worked out. Colour webp would blur x into y.
- Plain shapes for shadows lie at most 1.4 mm (phone) or .6 mm (computer) beside the true surface.

## 4. How it is tested
`tools/packtest.mjs` runs the packed game under the security rules of an artifact page and counts bytes, memory and errors. `out/frame/tools/run.mjs` with the steps in `out/frame/steps/`: s7 triangles and calls of every pass at many moments, s8 every draw by name, s9 what the script spends its time on, s11 pictures at many moments, s12 when new programs are built during the mission (each is a hitch). `out/engine/pair.py` lays two folders of pictures side by side with the difference. `out/frame/tools/flow.mjs` uses the real page: start, skip, lost graphics card, killed page, stop, hidden. `out/engine/press.mjs` tests press.js alone (both renderers, both forms).
All of it runs on a software graphics card: it says nothing about pictures a second on a real phone. Only triangles, calls, points and memory can be judged here.

## 5. What is wrong, and what comes next
- **No real phone has run it.** All tests use a software graphics card. Triangles, calls, points and memory are inside the limits; pictures a second and heat on an iPhone are not known. First thing to do: open the page with `?meter=1` on the phone and read the numbers.
- Script work is 7.5 to 8.3 ms a picture on this machine (20, 55, 110 s of the opening); a phone may need twice that. Largest single pieces: the flag cloth 1.4 to 1.9 ms (place-flag.js), three.js itself about 4.
- Somebody who goes on in the middle (`Continue`) has one hitch the first time the view leaves the scope: three small programs (sun shadow, contact shade) are made then. In a run from the beginning they are made while loading.
- press.js makes three large shaders on a computer. Chrome on Windows with WebGL may need a second or two for them; with WebGPU it should be quick. Not measured. If it does not work on a card, pictures come plain and at most 1024 points high.
- A computer holds about 345 to 375 MB on the card with WebGL. That is fine there; only phones have the 280 MB limit.
- window.glb is 2 MB for phones and 1 MB for computers: its small pictures would be lighter as webp for phones too.
- The pack reads the sources while others may be changing them. Build it again when nobody writes, and test that one.

## 6. Traps
- three.js builds every material again when a light appears or goes: for the whole game the same lights must be in the scene. So his cigarette and Garrow's lighter share one light (opening.js, men-fx.js).
- Small point data must have 4 bytes a point or be floats. WebGPU has no format for 1 or 3 bytes, and WebGL (gl=1) does not show the mistake.
- A mesh that is emptied but still seen by another pass gives "Vertex attribute position not found": contact.js and look.js skip what has `userData.shaped`.
- Nets that share their points: give the twin its own boundingBox, lean.js `letGo` takes the numbers away after the upload.
- Never write `node tools/files.mjs > tools/files.txt`: the list is empty while it runs and a pack made meanwhile is broken.
- WebGPU in the test browser needs `--ignore-gpu-blocklist --use-angle=swiftshader --enable-unsafe-swiftshader`. Without them it cannot show the canvas and says "Device was destroyed" as soon as the first picture is drawn; that looks like a fault of the game and is none.
- The tests must wait for their turn (`tools/heavy.sh`); pack.sh takes turns itself, do not wrap it.
- Transparent materials that are seen from both sides are drawn twice by three.js unless `forceSinglePass` is set.
