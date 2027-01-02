# Falls and impacts

Files: `../../src/fall.js` (the fall), `../../src/fall-coat.js` (the skirt of the coat, used by fall.js), `../../src/fall-others.js` (what the other men do, used by fall.js), `../../src/impact.js` (bursts), `../../view/fall.html` (test view), `puffs.png` (dust clouds, made by `build/puffs.py`), `credits.json`, `build/`.

## Use
```js
import {falls,box,drum,pole} from './src/fall.js';import {impacts} from './src/impact.js';
const I=await impacts({scene,P,sun});                 // P.wind and P.height are used if they exist
const F=await falls({P,scene,impacts:I,men:M});           // M = await men(..) of src/men.js. PASS men:M : floor, walls and drums of the station come from its map, and the other men react
// or without men.js: falls({P,scene,impacts:I,boxes:[box([x,y,z],[w,h,d],turn),drum([x,y,z]),pole([x,y,z])]});  // things he can fall against; F.boxes(b) adds one later
F.ready(M.list);                                      // while loading (about 1 s in node on the busy machine, once): otherwise the first shot stutters
F.hit(man,{bone:'spine_03',point,dir,speed:600,t,seed:7});   // man of src/men.js. t = seconds of the story, needed to know how fast he moves
M.update(t,dt);F.update(dt);I.update(t);              // every picture, in this order
```
- The part of the body in `bone` decides how he goes down, the seed which of the ways:
  head: goes over like a tree, stiff as a board, folds over one leg, or drops backwards, all strength gone within 0.3 s. Chest: driven back or over to one side, hands to the chest. Belly: hips go back, he folds round the shot, one knee first, then onto his side. Arm: spun round. Leg: it is swept away, he falls to that side with the arms out. A man who kneels only tips over.
  One leg always gives way before the other. `how:'sit'` = slides down and stays sitting. The same seed gives the same fall.
- **Garrow**: his left knee never bends more than 6 degrees (`man.opt.garrow` or `man.kind==='garrow'`; for another man `hit.stiff:'l'|'r'`). He falls over the straight leg and lies with it stretched.
- `F.seek(m,seconds)` shows any moment of the fall `m=F.hit(...)`, in any order. `F.remove(man)` gives the man back to his animation and undoes what the others did. `onTouch` (option of `falls`) is called when knees, hips, chest, head reach the snow: use it for the sound.
- His carbine (`man.carbine`) is let go after 0.05 to 0.4 s and falls by itself. Other things in his hands are dropped by men.js. From the hit on he leaves no more footprints.
- **The others** (only with `men:M`, or when `window.M` is the men, as in view/men.html): everybody within 16 m ducks, the nearer the deeper, and looks at him; who runs or walks along bends his way round the body (0.95 m from his middle to the body) or, if he was closer than about a metre behind, steps over it with high feet. It is done by bending the plan of men.js, so a man's pose still follows from the time alone. `others:false` switches it off.
- **Coat**: `F.ready` (or the first hit) gives every man a dark inside of his coat and a closed seat in the trousers; from the hit on the skirt is a small sheet of cloth (30 x 7 knots) that hangs, folds over the thighs and lies down on the snow. Works with the morph targets of men.glb. `coat:false` switches it off.
- **Snow**: a man who lies there is drawn 3.4 cm deeper than the hard floor of the physics, with a dark contact line, and every place he pressed or slid over keeps a mark. `shade:false` switches off shades and marks, `shade:.5` makes them weaker (when a real sun shadow falls there too).
- A man without `pose(t)`: call `F.watch(man,dt)` every picture, or give `velocity`.
- Bursts, all with `(point,normal,{dir,t,seed,size})`: `I.snow` `I.stone` (`kind:'rock'` for rock) `I.frost` (iron with hoar frost; leaves a bare patch, `bare:.44` metres, `bare:false` = none, `iron:[r,g,b]`) and `I.cloth(point,dir)`, `I.thud(point,{speed,part})` (fall.js calls it), `I.shell(point,{velocity,floor})` = our own spent case, returns `{lands,at}` for the sound. `I.clear()`. Without `t` it takes the time of the last `I.update`. There is no blood anywhere.
- The bursts are functions of the time alone, so any moment can be shown in any order. Everything together is four meshes and is not drawn when nothing flies.

## Look at it
`view/fall.html`, parameters at the top of the file. `sh out/fall/build/close.sh out.jpg "smoke:Head:2:.4:0:0::garrow" .4,.7,.9,1.2` a fall from 3.5 m; `film.sh` one film strip from any view; `shots.sh` makes all pictures of `shots/` again.
Without a browser (2 s): `cd build; node --import ./hook.mjs film.mjs out.png "0:3,7:1"` draws strips of the cases of `dead.mjs`.

## Measure again (in build/)
`dead.mjs firstSeed seeds [cases]` falls of the real men from their real clips: does he rise again, when does he lie, limbs in the air, left knee of Garrow. `round.mjs 384` do the others go round the body (runs on the real map). `cost.mjs 4` milliseconds. `many.mjs`, `extras.mjs`, `gunwall.mjs` older tests: walls, joints, carbine, slope, same seed. If men.js is being changed by someone else: `MEN_SRC=/path/to/a/copy.js`.

## Which particle library, and why none
- three.quarks 0.18 (MIT) was tried with our three.js r188 (`build/quarks.html`): with both WebGPU and WebGL2 the burst came out as one black rectangle. It was not looked into further.
- Ours needs less anyway: a burst is born once, every grain then follows from its birth and the time on the graphics card. No simulation, any moment can be shown (the opening is rendered frame by frame), and the dust takes light from the sun and the sky of the scene.
- Falling: Rapier 0.21 (Apache-2.0), 16 pieces per man, the muscles are motors on the joints that hold the last pose and fade. It is steered: real physics alone leaves men propped up on hands and knees, so he is turned over to the side he leans to, and nothing may lift him again.

## Measured on 27 December (round 2), in node, real men and clips, `dead.mjs 1 20`: 17 situations x 20 seeds = 340 falls
| | before (round 1, 10 seeds) | now |
|---|---|---|
| kneeling / behind the drum, hit in the head: hips rise again after 1 s, worst | 24.7 / 16.9 cm | seeds 1 to 20: 2.7 / 2.2 cm (21 to 60, a little earlier version: 1.9 / 3.1) |
| the same men lie after, middle / worst | 2.8, 2.1 s / some never | 0.8, 0.9 / 1.5, 1.1 s (21 to 60: 1.8, 1.5) |
| all situations: hips rise again after 1 s, worst | 24.7 cm | 3.2 cm |
| all: chest comes up again after 0.45 s, worst | not measured | 9.1 cm |
| all: a hand after 1.6 s, fastest | 9.1 m/s | 1.8 m/s |
| Garrow's left knee, most | 140 degrees | 5 degrees |
| chest has moved 0.1 s after the hit, standing men | 0.7 to 1.3 cm | 4 to 14 cm |

- "Rise" is what is drawn: a rest of up to 7 cm that the physics still lifts him is taken away by letting him sink into the snow by as much.
- 300 falls without the pack: 281 lie within 1.5 s, 14 later (up to 3.0 s), 5 never by this strict measure (chest under 33 cm, hips under 29, head under 40): the odd ones that were drawn and looked at are mostly heaps on their side. `SHOW=1 ... dead.mjs 1 20 > x.txt; python3 sum.py x.txt` makes this table.
- A knee, foot, hand or elbow clearly up in the air at the end: 31 of 300 (with the pack 22 of 40); the most common one is a man on his side with the upper knee bent.
- Beside a wall (`bywall.mjs`, 36 men hit in the head): 31 are down from standing within 0.9 s, 4 within 1.0 s, one man with a pack hangs on the wall for 2.5 s.
- Joints at most 1.7 degrees beyond their limit (`many.mjs`, 84 falls also against wall, pole, drum). Same seed: exactly the same fall.
- Others (`round.mjs 384`, 33 bodies laid on the ways of the alarm on the real map): of 12 men who came nearer than 0.95 m, 6 now keep 0.95 m or more, 3 only pass the edge (0.80 to 0.87 m), and 2 who ran about one metre behind the man who fell come to 0.2 and 0.3 m: these step over him. One (0.42 m) is not helped.
- Time, in node on the shared and busy machine: one falling man 1.3 ms per picture (0.7 without the coat), four men about 9 ms; single pictures up to 20 ms (one man) or 100 ms (four). The hit itself 11 to 14 ms after `F.ready`. Not measured on a real graphics card, in WebGPU or on a phone.

## Weak
- guardPack: the pack is one stiff body. He often ends half on it, higher than the others.
- A man hit in the belly goes through a low squat for up to half a second and often ends curled up on one knee and one side, not flat (`terrace.jpg`).
- About one fall in fifty ends in a heap that no longer looks like a man lying down.
- In the first tenth of a second a man moves more than a bullet could move him. That is on purpose.
- The skirt of the coat does not touch the arms, the carbine or other men, and a wall only through the body.
- Men do not touch each other or a carbine that lies there. A man whose way ENDS where the body lies is not sent somewhere else.
- The coat was looked at from 1.5 to 3.5 m in about ten falls. In one the hem had blown open and one looked through the coat; the coat now has a dark inside up to the ribs and a filling, but not every kind of man and fall was looked at closely.
- Close by (3 m) the edge of the seat of the trousers can be seen between the legs as a smooth place.

## Pictures (`build/shots.sh`)
`kneel.jpg` (kneeling, hit in the head, seed 2), `garrow_stage.jpg`, `garrow_flag.jpg` (at the flag, the real place), `coat_near.jpg` (3.5 m), `four_hits.jpg` (belly, arm, leg), `others.jpg` (runners go round him), `terrace.jpg` (his neighbour ducks), `frost_near.jpg`, `impacts_near.jpg` (snow and concrete, unchanged since round 1).

## Round 7 (27 December)
- Garrow at his smoking place falls with the list `reel` against the broken wall beside him (men-stub.js), for a shot in the chest, belly, arm and head: jolt .06 to .16 s, against the wall .3 s, feet slide away, hand on the edge until .9 to 1.1 s, hips under 40 cm at .9 s, head at 1.1 to 1.2 s. Head at most 1.7 to 3.7 m/s (a stone would have 8.9). Away from a wall he falls with `fold`, also when hit in the head.
- At the hit snow and splinters fly off the edge of the wall (`m.bursts` in fall.js), the steel mug that stands on the wall flies and lies in the snow in front of it (`P.stub.mug.fly`), the cigarette flies as before.
- Guards hit in the head: `drop` and `slump` run at .76 of their speed (hips under 40 cm at .5 s, chest at .6 to .7 s; before .4 s).
- `src/fall-snow.js` (new): a low broken rim of real snow (grid of 3.2 cm, up to 7 cm high, painted with the ground of the station) round the parts that touch the snow; the man is drawn 6.2 cm deep (was 3.4); powder on sleeves, hip, hood (`userData.powder` of his meshes, read by `dress()` in men.js). `falls({snow:false})` switches it off.
- `thud` in impact.js: low powder that spreads and goes off with the wind for 1.5 to 2.7 s.
- After the played part the arms are loose for one more second (`late()`), the fall ends about 1.5 s after the last pose instead of .75. A man left with his seat in the air is let slide flat (`m.flat`), and led knees no longer lift his hips: worst rise after 1 s in `dead.mjs 1 10 7,15,17` 3.0 cm (22 cm before).
- A guard who has somebody close in front of him falls away from that man (`back`, or with a pack `fold` turned by 78 degrees). `takeCover` in fall-others.js: everybody on the terrace within 9.5 m recoils or ducks, runs to the next free drum, kneels behind it, comes up to look and shoot, and does not go back to his talk. Not once `alarm()` has run; `alarm()` later replaces it.
- view/men.html now shows the bursts of impact.js too (`hit=t,bone,name`).
- In the scene the wall reaches the physics as the 20 cm columns of the map of men.js, not as one exact box. The Node numbers above were measured with an exact box (`strip2.mjs`, last field 1 = with the wall), so the scene may differ a little.
- Tools: `build/strip2.mjs` (drawn strips and times: `node --import ./hook.mjs strip2.mjs out.png "garrow:spine_03:7:1,guardHood:Head:6:0" .9,1.3,1.9`), `build/rim.mjs` (cost and height of the rim).
- Names in the place that start with `wall_`, `snow` or `stones_` are hidden by ledge.js in the scope. Do not use them for things that must be seen there.
- Weak: 1 of 8 seeds of case 7 never counts as lying down; a boot or knee stays 24 to 32 cm up in about a third of the Garrow seeds; his left knee bends 7 to 12 degrees (the leg brace allows 6). Seen from the scope he ends head towards the player, so the end pose is a short heap. Filmed (hit=112 on talk1, until 130 s): his neighbour and both men at the stove each run to a drum of their own and stay there. The walker further than 9.5 m away strolls on past the dead man; in the game `alarm()` of the mission has to move him.
