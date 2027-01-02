# The place: ledge, snow, stones, mountains, station

**See it:** `view/ledge.html` (parameters at the top of the file). Many views from one loaded page: `sh tools/heavy.sh node out/place/build/views.mjs out.jpg "name|eye x,y,z|target or point name+dx,dy,dz|angle|seconds" ...`. Standard sheets: `sh out/place/build/std.sh <folder> sides|prone|scope`.
**Use it:** `import {ledge,wind,REF} from '../src/ledge.js'; const P=await ledge(scene,{r,front:false}); ... P.update(seconds,camera)` every frame.
- `P.height(x,z)` snow height, `P.wind(place,time)`, `P.root`, `P.front` (split block at his left foot, hidden unless front:true).
- `P.points`: origin flag door lamp hall bay mast chimney terrace cat steps stove station wreck nextcar sign prone, and `drums` (list of five).
- `P.sign` is the node of the ski sign, `P.nextcar` the node of the next cable car (it hangs and rocks about its rope). Both move by themselves; `userData.free=true` hands them over to you, `userData.axis` is the axis. `P.sign.userData.hit(1)` gives the sign a knock.
- `P.key` = {light, dir, color, power}: the first low sun on the station. It is a SpotLight with so narrow a cone that it lights only what stands on the terrace (men, drums), never the hands on the ledge.
- Shadows of the men: every visible group `man_*` in a group called `men` throws a long shadow on snow and walls (from its bones pelvis, head, foot_l, foot_r). Nothing has to be called.
- Below 9 degrees of picture angle (a scope) the ledge itself is left out.

## What is built from what
- **Station:** `station_geo.py` makes the form (also for the browser). `matte.py` + `matte_mats.py` paint it once with Cycles, in full detail, from his lying eye (0.03, 0.22, -0.63); `ledge.js` lays that painting on the same form from the same eye. So it is right from the ledge and only from there: a camera that leaves the ledge by more than a few metres sees smeared flanks.
  Pictures: `matte_a/b` (0.0033 degrees per point), `matte_d` twice as fine for door, wreck, next car and stove (`fine.json`), `matte_w` coarse for what lies beside the painting. Moving things are not in it: door leaf (`st_paint`, `st_lamp`, light per point), sign, flag, next car (its own picture).
- **Valley behind the station:** `valley.py` (slopes laid out like the painting, 100 000 spruces, Cycles) and `valley_pack.py` (its broad colour follows the painting, a little greyer).
- **Flag:** `src/place-flag.js`, a small cloth simulation driven by `wind()`. It can draw any moment: after a jump in time it runs 3.5 s ahead of it (a fraction of a second).
- **Mountains and sky:** four generated plates (`plates/`), joined on a sphere, stored as scene light through the inverse of the finishing in `src/look.js`. If FILM, exposure or tone mapping changes there, change `build/tone.py` too and run `all.sh pano`.
- **Ledge:** our storyboard picture without hand and legs (`plate.py`), cut into a snow net and stones that stand in front of it (`relief.py`). The boulders at the sides and behind him are scans (`boulders.py`).

## Rebuild
`sh out/place/build/all.sh`, or parts of it (listed at the top of that file). Earlier versions are in `build/old/`. Quick test pictures of the painting: `sh build/mt.sh name "u0,v0,u1,v1|scale|samples"`.

## Choices to know about
- The station is about 265 m away. In the storyboard it is far larger than a building at 500 m can be.
- The snow is level (within 2 cm) for x -1.25..0.75, z 0.6..-1.0. It falls from z -1.28 on (8 cm at -1.40), because from an eye 22 cm above level snow anything flat beyond z -1.31 would hide the station.
- The sun on the station is low, from the right and a little behind him (as in scope-flag.jpg); the ledge stays in shade.
- 27 December: walls drawn in and made blunter, vehicle larger and nearer, a broken wall behind, a shoulder of snow with tracks behind the flag. The flag stands 7 m nearer to the door than before. `build/clear.py` checks that the places and ways in men.js stay free.
