# The motion of the men

Files: `clips.glb` (40 clips on one skeleton, 2.7 MB), `../../src/men.js` (plans, poses, settings), `../../src/men-acts.js` (main door and its light, shots, the groove of the stiff boot), `../../src/men-truck.js` (the snow vehicle that drives off), `../../view/men.html` (test view), `credits.json`, `build/` (everything to make it again). Breath, smoke of the cigarette, flame, shade and prints: `../../src/men-fx.js` (made by the builder of the models).

## Use
```js
import {men,terraceMorning,garrowComesOut,garrowFlees,alarm,coverDrums,handsUp} from './src/men.js';
const M=await men({scene,P,camera,sun});   // P = ledge(...). Takes out/men/men.glb, or the stand-in figure if that is missing. Shuts the main door of the station
const S=terraceMorning(M,P);               // eight men and one on the roof (S.men.slip ...)
const G=garrowComesOut(M,P,331);           // the door opens at 331. G.garrow, G.a, G.b, G.times
const A=alarm(M,P,t);                      // at the shot. A.truck, A.car (men), A.away, A.reach, A.drives (seconds of the story)
const gone=garrowFlees(M,P,G.garrow,t);    // the shot missed: he hobbles off behind the snow vehicle, about 20 s (gait `limpRun`, turns in .8 s, the cigarette falls out of his mouth)
M.update(t,dt);                            // every picture. A pose follows from t alone, so t may jump
M.shots(man,a,b);                          // his shots between two times: [{t,x,y,z,d}] muzzle and direction, for sound and bullets that arrive at the ledge
M.remove(man); man.where(t); man.fallen    // fallen=true: men.js no longer poses him (src/fall.js does)
```
- **The clock** (place `P.points.smoke`, seconds after the door opens): threshold +5.9, stops +38.5, bares his face +40.7..+43.1, sparks +49.9 and +52.0, flame +54.6, then stands still; wave +106.7. That is 5.1 s later than before 27 December, 11 o'clock (stops +33.5, flame +49.5, wave +101.4), because he now walks at 1.08 m/s and not at 1.27. Take the moments from `G.times` {door, out, stops, unmask:[from,to], lighter, sparks, flame, still, wave, hide}, not from fixed seconds.
- `garrowComesOut(M,P,t0,{cut=false,walk=45,pace=1.02,stride=1.04,smokes=40,companions=true})`. `walk` = seconds from the door until he stops: he stops at the flat, calm place nearest to the flag that he can reach in that time (`G.spot`). `P.points.smoke={x,z}` overrides the place, `walk:Infinity` = all the way to the flag. With today's station the flag stands about 31 m further on to the right. `cut:true` leaves out the middle of the way (stop at +17.8 s); then the player must not see the terrace between `times.hide[0]` and `times.hide[1]`.
- The two who come out with him stay at the door and talk.
- `alarm(M,P,t,who,{truck=5,first=12.5,every=2.6})`: one shouts and points, the others duck after 0.2 to 1 s and run bent (`runLow`), the rifle comes from the back to the front in the first two steps. Five run behind the snow vehicle, get in (they are hidden there, `opt.show`), it drives off at `A.drives` (about +14.5 s) and is out of sight about 12 s later. Five go from drum to drum to the next cable car: crouched (`coverLow`), up only to shoot (`coverShoot`), a second man tight behind the first. First at the car +40 s, last +73 s. Nobody's way leads over the place where Garrow is.
- The snow vehicle: `M.truck` (null if the station has none). `leave(t,times)` starts it, `side()` = places on its far side, `pos`, `away`. It is cut out of the station in the browser. What the painting shows behind it and in its shadow is covered, only while it drives, with snow from beside it. The sides that the painting never shows are drawn plain (mirror of the near side, a curtain at the back). At rest nothing is changed.
- The rifle: `swing()` in men.js, .98 s of clip time, played 1.45 times slower (`SWING_SLOW`): 1.4 s, the way round the body takes .75 s with a hand on it; it starts with the first step of a run or with `{hold:'carbine'}`. `man.armed(t)` 0..1.
- The pot stands beside the stove (`man.potSpot(t)`), he lifts that one, carries it behind the car, fetches the empty one, and so on. In the alarm he drops it (`{drop:1}`).
- The drums are the ones that the station has (`P.points.drums`); men.js draws none itself.
- `M.door.t0` = second at which the main door opens (null: it stays shut), set by garrowComesOut. The leaf is cut out of the station mesh in the browser; if the place builder changes the door, see `doorOf` in men-acts.js (finds it by its place, needs `st_paint` and `st_lamp`; if it finds nothing the door just stays as it is).
- Own man: `M.add({name,kind,seed,at|path,face,do:[...],gait,sling,carbine})`, steps of `do`: `{stay:clip|null,for|until}`, `{go:[[x,z],..],gait,pace,stride}`, `{face:[x,z]}`, `{hold:'carbine'|null}`, `{duck:seconds}`, `{runs:n}`; `go` also takes `quick:true` (turns fast into a run), `into:{clip,at}` (the last step ends in that pose), `lead`; `face` takes a number (yaw) too. `man.then(t,[...])` replaces what he does from t on.
- Kinds: guardHood, guardHoodB..F, guardPack, garrow (guardHat, guardScarf exist, the story does not use them).
- `M.map.route(a,b,avoid)` finds a way on the real floor, `avoid=[[x,z,radius],..]`.

## Look at it
`view/men.html`, all parameters are at the top of the file. `sh out/motion/tmp/views.sh name "t:look:fov[:y] ..." "&garrow=331&both=1&alarm=auto" 1000x620 2` makes pictures through the scope, `node out/motion/build/sheet.mjs out.jpg "" clip:from:step:count:az ...` film strips (env W H DIST Y).

## Make it again, measure again (in build/)
`all.sh` (downloads, stand-in, clips, check) or only `python3 -I export.py` (12 s); `clips2.py` holds runLow, coverLow, coverShoot, stepBackWarm, slipHobble. `check.mjs` feet, knees, distances; `door.mjs 331 352 ...` the scene at the door for any second at which it opens; `alarm2.mjs 331 430 ...` the alarm (V=1: whose steps fall together); `shots.mjs` who shoots when; `jolts.mjs from to [alarm]` jolts from picture to picture; `under.mjs` boots in the ground; `flee.mjs`; `hands.mjs` hands against the things held; `al3.mjs t` the alarm in words; `gw.mjs`, `near.mjs door [alarm]` Garrow's way and who comes near him; `pot.mjs`; `truck.mjs` the vehicle, its way and where the snow comes from; `../../fall/build/round.mjs t` who runs over a body.

## Measured on 27 December, second round
- Terrace 100 to 190 s and Garrow's way: standing feet slide at most 0.9 cm (with1 1.4 cm once, the slip on purpose 55 cm), legs never too short.
- Garrow 331 to 432 s: nobody of the terrace nearer than 1.9 m, with2 0.85 m at the door. In alarms at 366, 380, 400, 432 nobody nearer than 1.28 m.
- Alarm: jolts of the runners' feet 7 to 12 cm from picture to picture (normal for a running foot), bodies below 8 cm. Too near pairs only behind the vehicle, where nobody sees them.
- New clips: hands within 0.1 cm of the rifle.
- `truckOf` costs 0.7 to 1 s once at the start (node), `alarm` 45 to 100 ms.

## Weak
- When a man is shot at a drum, another whose plan ends at that very place still stops on him (round.mjs: 6 of 36 near passes at 384, 3 of 24 at 432). `goRound` in src/fall-others.js keeps the ends of the ways; it would need a new plan for that man.
- The vehicle: its far side and back are plain colours. Where it stood the snow is a copy of snow beside it; a soft edge shows at the right end of its old shadow.
- White breath on white snow is still hard to see at the size of the player's picture.
- Garrow walks to the right, so his stiff left leg is the far one: its small bow outward is hidden behind the good leg. From the ledge one reads the limp from the leg that never bends, the rise over the good foot and the uneven time.
- Fingers have one grip per thing, they do not move one by one.
- In wide pictures (3 degrees and more) the groove is thinner than a picture point and breaks up into dashes.

## Round 7 (27 December)
- (old, replaced on 27 December by `limp2.py`, see below) `build/limp.py`: the stiff leg swings out sideways by 23 cm, the good leg stands .71 of 1.05 s and the stiff one .43 s, the trunk goes up to 12 degrees over the good leg, the outer arm goes out for balance. Knee 3.6 degrees all the time, pelvis .85 to .97 m high, .73 m/s.
- `build/clips.py`: talkA, talkB, listenA, listenB new (weight goes from one hip to the other, feet stand turned out, a look aside, a hand at the sling, one clear movement of one hand at a time). The two change roles every 18 s. `smoke`: hand comes to the corner of the mouth from the side, two straight fingers (`FIST.smoke`), and hangs at the height of the chest between two drags.
- `src/men-stub.js` (new): a broken piece of the station's own wall stands beside the place where Garrow smokes (2832 + 424 triangles copied from the wall far behind, .51 m deeper, so .85 m high), a drift at its foot (`drift`) and a steel mug on it. `P.stub` = {at,size,turn,mug}. It only exists if `P.points.smoke` exists. If the place builder builds a wall there himself, remove the call `stubOf(P)` in `men()`.
- Breath of a man who runs: `puffs` in men-fx.js, seven torn balls per breath, one breath each 1.15 s, brighter than the snow (1.35, 1.40, 1.48) or nobody sees them. They stay where they left his mouth. Seen at 434.0, 435.2 and 436.0 (alarm=432); from straight in front his own body hides part of them.
- Weak: the smoking hand covers the mouth and the thumb still stands off; the cigarette is drawn 1.7 times too thick on purpose.

## The walk of Garrow, made anew (27 December, 11 o'clock)
The order: "the limping looks almost like a zombie, not like a soldier who just has a limp". What made it so: arms thrown out in front up to the horizontal, trunk swinging 27 degrees from side to side, head travelling 34 cm sideways, the foot scraping, 140 steps a minute (the clip was played 1.44 times too fast).
- `build/limp2.py` lays five captured steps of a normal upright walk (CMU 105_29) on new step times and poses both legs new: left knee 5 degrees all the time, stands .70 s and the right one .86 s of 1.30 s, left step longer, foot goes out by 9 cm and clears the ground by 1.5 to 4.5 cm, heel first; the hips (.915 to .977 m) rise most over the right foot, whose heel comes up early to let the straight leg by, and a little over the left like over a stick. Trunk 3 degrees to each side, head within 1.6 degrees upright and 9 cm from side to side. 1.00 m/s, 92 steps a minute; in the game 1.08 and 95.
- `limpRun` (flight): a hop on the right leg, the stiff one comes round in a bow of 18 cm; 1.9 m/s, 150 steps a minute.
- `STANCE` in limp2.py and `LIMP` in men.js must be the same numbers, `KNEE` too.
- `cmp.js` + `film.mjs`: a guard walks beside him. `lm.py`, `means.py` numbers of any clip; `slide.py` boots that move without being lifted; `times.mjs` the clock; `cost.mjs` how long the plans take.
- Guards: chest and head were turned and tilted by up to 33 degrees in walkA, walkC, walkPockets, walkCarbine (the captured man walks in circles); `upright()` in clips.py now takes the mean of it away. walkA has the trunk and arms of the livelier man too. A bug in `Act.step` let a boot of listenB jump 11 cm in one picture.
- **Who is not in the picture costs nothing:** `M.update` poses only men whose ball (2.4 m), pot or long shadow lies in the picture of the camera that was given to `men()`; the others get `root.visible=false`, `man.off=true`, `man.now.far=true` and only their place (root position, prints). `scene.onBeforeRender` looks again with the camera that really draws, so a cut between `update` and the picture shows no hole. Nets of the men have a ball and `frustumCulled=true`, except fallen ones and new ones (first three pictures). `M.cull=false` switches all of it off; `node build/cull.mjs` compares both.
