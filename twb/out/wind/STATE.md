# WINDFAR: everything at the station that moves in the wind (260 to 300 m away, seen through the scope)

(1) WHAT AND WHERE
- src/wind.js: the one wind of the whole game (fronts, eddies, press, lee behind things). src/wind-tsl.js: the same for the graphics card.
- src/place-flag.js `flagCloth()`: the cloth of the flag, worked out 160 times a second (threads, bending, air along the curved cloth). Also used for the torn curtain of the wreck. (The older `cloth()` above it is no longer used by the station.)
- src/wind-far.js `windFar({...})`, called once in src/ledge.js: flag, pole, rope with toggle; tarpaulin on the crates by the stove; loose sheet and curtain on the wreck; two wires with ice and a whip aerial on the roof; ski sign; next cable car; lamp over the door; stove fire and sparks; the net on the vehicle (`netSway`, `netLight`: the painted picture is fetched a little beside its place). `events(t0,t1)` for the sound: out/wind/events.md.
- src/wind-tarp.js: the folds of the tarpaulin at rest (made, do not edit).
- src/men-cloth.js: coats, hoods, sleeves, trouser legs of the men: `weigh(mesh)` once per net, `clothe(material)`, `clothOf(man).step(t)` per picture. Hooks in src/men.js (dress, figure, folds).
- src/men.js `braceAt`, `brace`: in a strong front now and then a man turns his face away and hunches, one in three holds his hood.
(2) HOW TO MAKE IT AGAIN
- Tarpaulin: `node out/wind/tarp.mjs` (size and corners of the crate stand at the top) writes src/wind-tarp.js; quick look without a browser: `python3 out/wind/tarpsee.py picture.png`. All else is written by hand. Nothing borrowed: no outside pictures, nets or code.
- Trying something: copy src/wind-far.js to src/wind-far-try.js, `sh out/wind/try.sh`, film it with `ledge=../../src/ledge-wf.js`, put it in with `sh out/wind/try.sh in`, then delete the two trial files.
(3) NUMBERS THAT MATTER
- Flag, angle it hangs below straight out (5 / 50 / 95 %): level 2 = 3 / 12 / 21 degrees, level 1 = 40 / 55 / 68: never to be mistaken for each other. The player reads the wind from it: check it again after any change of wind.js or flagCloth (`node out/wind/flagsee.mjs num`).
- Front of 13 m/s, reaches the terrace 5.4 s before his ledge: strong ones at 4.0, 25.5, 40.8, 51.8, 66.2, 78.1, 90.5, 110.1, 115.8 s, then again every 128 s.
- Opening: wind 6 m/s, from 112 to 117.5 s it swells to 9.2 (level 2), as the sound does.
- All nets of wind-far.js: 5 draw calls, 6,524 triangles (flag 3,888, tarpaulin 1,564, curtain 520, wires 356, sheet 196). Script for the whole place per picture: .3 ms with the naked eye, .6 ms in the scope (fast machine). With the naked eye (camera.fov over 20) the flag goes on in slow motion and the curtain is hidden.
- Coats: flutter 1.5 + .34 x wind Hz; a point is blown off at most .11 m times its looseness (0 to 1), set by eye; a third of it when he lies.
(4) TESTED
- Films: `sh tools/heavy.sh node out/wind/film.mjs out.jpg shots.json 480x340 4 "men=0"` (queries: garrow=20, alarm=46; 5th argument = script before, e.g. out/wind/fallen.js for men who fall, out/wind/cost.js for time). Rows of 8 pictures 1/8 s apart through the front at 25.5 s, level 2 and 1, every picture looked at.
- `node out/wind/ev.mjs 2`: ranges, largest step between two pictures, sounds. `node tools/mission-test.mjs`, `node --import ./out/motion/build/hook.mjs tools/play-test.mjs`, tools/playpic.mjs from=search.
(5) KNOWN TO BE WRONG, AND NEXT
- The shadows of the men on the snow come from the still coat; the tarpaulin, sheet and curtain throw no shadow of their own.
- Hem and net: the picture of the net is moved, not its outline at the back of the vehicle. The lamp's light only swings on the concrete, not on the door.
- The ski sign swings towards us, so most of its movement is foreshortened.
- Coats are waves with a spring behind them, not a simulation: below .25 degrees of picture one could see that two men of the same kind have the same folds (other phase).
- Next: loose straps and scarf ends as wires; shadow of the tarpaulin skirt on the lower crate.
(6) TRAPS
- The station is a painting looked up by rest position: move a vertex and the paint slides. Move the lookup (netSway) or build a net of your own.
- Cloth must be opaque with alphaTest: see-through cloth gives white dots where it lies double.
- Coat hems are two layers: push them along a stored outward direction, not along their normals, or they open like a wedge.
- A simulated drape of the tarpaulin gave crumpled corners; folding it by rule (out/wind/tarp.mjs) looks right.
- `run()` works in pieces of 4 s that go on from the one before; a slow pendulum needs a long run-in (last number).
- three's axis of the ski sign points so that a positive angle swings it against the wind: that is why there is a minus.
