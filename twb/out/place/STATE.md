# PLACE: state (2 January, 13:10)
## 1. What it is, which files make it
The ledge with snow and stones, the painted mountains and sky, the cable car station 265 m away, and the loose snow the wind carries over all of it.
- `src/ledge.js`: loads and draws the place (`const P=await ledge(scene,...)`; `P.update(seconds,camera)` every picture). `src/contact.js` (soft shade under near things), `src/men-shadow.js` (shadows of the men).
- `src/wind-snow.js`: blown snow, called once from ledge.js. Six drawings: `drift_far` (terrace, saddle, sheets off roofs and low walls, curtains over the brow; only below 14 degrees of picture angle), `drift_near` (the ledge, from 2 m on; only above 9 degrees), `banners` (snow streaming off four ridges), `smoke` (chimney of the hut), `flakes` (close to the eye). It asks only the one wind (`src/wind.js`, `src/wind-tsl.js`).
- Data the game loads, all in `assets/place/`: ledge2.*, station2.*, scope, pano, ring, wide, tread, stones, tiles (`_s` = for phones); wind.bin, wind.json, drift.webp (this one is DATA, never make it lighter or smaller).
- How the painted parts were made, points, names, old choices: `out/place/NOTES.md`.
## 2. How to make it again
- Place itself: `sh out/place/build/all.sh` (painting, hours), then `sh out/place/light/make.sh ledge|station|pictures` (light files, a minute each). Borrowed: models and textures from polyhaven.com (licence CC0), fetched with `out/place/build/fetch.py` into `out/place/dl/`. The four mountain plates were generated.
- Blown snow (python with numpy, scipy, PIL, fast_simplification; here `../menvenv/bin/python3`), in this order, each some seconds, cwd = this project:
  1. `out/place/wind/topmap.py`: station2.bin -> topmap.npz (heights of the station from above). Only after a change of the station.
  2. `out/place/wind/ledgemap.py`: ledge2.bin -> ledge_near.npz, ledge_far.npz. Only after a change of the ledge.
  3. `out/place/wind/flow.py`: both -> assets/place/wind.bin + wind.json (flow of the air round things, where it is sheltered, the nets). Writes see_*.png beside itself to look at.
  4. `out/place/wind/drift.py`: assets/place/drift.webp. Own picture, made from noise.
  5. `out/place/wind/ridges.py`: prints the skylines of four ridges; the result stands as `RID` in src/wind-snow.js. Only after a change of the mountains.
## 3. Numbers
- Place on a phone: 236,000 triangles with everything that is never drawn, 114,000 seen at most at the start, 100,000 in the scope, 22 drawings in the scope; nets 2.2 MB, pictures 7.5 MB + tiles.
- Blown snow: 16,900 + 7,700 triangles in two nets, wind.bin 260 KB, picture 512 x 512, script .02 ms a picture (measured). How long the card needs on a real phone is NOT measured.
- Snow begins to run at 5 m/s and is full at 13 (real loose snow: 5 to 8). Level 1 of the wind therefore shows nearly nothing: that is meant.
- The front is at the station about 4.6 s before it is at the ledge (WIND.md).
- The closer the scope looks, the softer the streaks (`u.fine`): otherwise they turn into hair.
## 4. Tests
- `node --import ./test/hook.mjs tools/play-test.mjs` and `tools/mission-test.mjs`.
- Pictures of moments: `sh tools/heavy.sh node out/place/wind/film.mjs out.jpg out/place/wind/shots.json 960x540 2 "men=0"` (shots.json: name, look, off, fov, t). Real game with pictures: `tools/playpic.mjs`, `out/place/light/game.mjs`. WebGPU: `tools/gputest.mjs` must print no error.
- `sh tools/heavy.sh node tools/memory.mjs "&phone=1"`.
## 5. Known to be wrong, what comes next
- On sunlit snow the running snow is white on white: one sees it well in shade, over brown ground and where the front passes, little elsewhere.
- Streaks in the closest scope still look a little like long threads; real snow has more grain and haze. A second, finer grain that races along in them would help.
- Streaks go round crates and walls, but not round the men.
- Banners are only on ridges that stand against the sky; they are thin and small from the naked eye.
- 16,000 triangles over the goal of 220,000. Cheapest place to save: the hidden station nets (`st_*_hid`, men stand on them).
- Old, still there: thin ridges in the snow at a flat angle 2 to 4 m away; flat undersides of the copied stones on the right.
## 6. Traps
- A transparent net that is seen from both sides needs `material.forceSinglePass=true`, else three.js draws it twice.
- WebGPU has no format for 1 or 3 bytes (or shorts) a point: always 4 a point or floats. WebGL does not complain.
- A kink in the net under the streaks is a kink in every streak: the height is smoothed on purpose, and lies over the ground instead of on it.
- Streaks must go round stones (`an_` in flow.py): a veil drawn through a stone looks like a sheet of glass.
- Others edit src/ledge.js too: change single places, never copy a whole old version over it.
