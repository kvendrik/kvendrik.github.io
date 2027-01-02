# How They Waved Back is built

## The whole in one picture

    view/play.html          the page: start screen, loading, loop, mouse and keys, subtitles, sound, saving
      src/device.js         what can this device do -> SET (shadow size, men, level), memory of the last run
      src/look.js           renderer, light, sky, picture finishing, model loader  (src/lean.js: loading with little memory)
      src/opening.js        models, timeline of 118 s, camera   <- src/stage.js, src/rig.js, src/shots/*.js
        src/ledge.js        the place: ledge, station, mountains (P)   <- wind-far, wind-near, wind-snow, place-flag
        src/men.js          the men on the terrace (M)   <- men-acts, men-fx, men-cloth, men-shadow, men-truck, men-stub
      src/play.js           the part you play: eye, wind, bullet, hits (G)   <- marksman.js, scope-lines.js
        src/mission.js      the rules and all texts (from story.json)
        src/fall.js         bodies that go down (Rapier)   <- fall-*.js        src/impact.js  snow, stone, frost, cloth
      src/families.js       the next cable car and 31 people   <- families-crowd.js, count.js
      src/play-sound.js     all sounds   <- sfx.js (made), sfx/game.mp3, sfx/voice/

Axes everywhere: metres, x right, **y up, -z is where he looks** (the station). In Blender: x right, y forward, z up. He sits at the origin; the snow there is height 0. The station is 268 m away. Time `t` is in seconds since the first picture of the opening; the game goes on from t = 118.

## The opening: a pure function of t

- `opening({r,scene,sun,camera},{place,people,skip})` loads `assets/opening/{hands,rifle,props,legs}.glb`, builds the place and the men and returns `A`. **`A.set(t)` puts everything where it belongs at t.** Nothing is played; everything is looked up.
- `src/stage.js`: `Stage` holds named things with keys `(t, place or "sits on another thing", easing)`; `S.w(name)` is the matrix of a thing at the current t. `curve()`, `span()`, easings `E`, and `wob(t,seed,speed)` = smooth wobble without chance.
- `src/shots/*.js`: one file for each stretch (table below). A file gets the context `C` and adds keys: `C.cam` (place, yaw, pitch, roll, angle of view), `C.body` (where his chest is), `C.fingers.R/L`, `C.ember`, `C.scope`, `C.tick` (a function of t). Places of things come only from `0-places.js`.
- `src/rig.js`: his arms. The hand is given; shoulder, elbow, sleeve, twist of the forearm and helper bones at the finger joints are worked out from it. Hand poses are in `assets/opening/rig.json` (made by `tools/rigjson.py` from `out/hands/work/poses.json`). `C.hold()` and `C.easy()` search for the turn of a hand that is easiest for the wrist, once, while loading.
- `A.check(from,to)` lists moments at which an arm is too short or a wrist bends too far.
- The sound of the opening is one file, `assets/opening/sound.mp3` (voices, hands, wind), and the picture follows its clock. Subtitles: `assets/opening/cues.json`.

| Seconds | File | What happens |
| --- | --- | --- |
| 0 to 17 | `1-smoke.js` | black, the ember, the valley appears, hand on the knee |
| 17 to 25.5 | `2-tin.js` | presses the cigarette out, stub into the tin |
| 25.5 to 37 | `3-roll.js` | opens the canvas; "waved back": fist |
| 37 to 42.6 | `11-glasses.js` | field glasses: next cable car, the wreck |
| 41 to 49 | `4-rifle.js` | lifts the rifle, stock locks |
| 49 to 63 | `5-suppressor.js` | screws the suppressor on, "One. Just me." |
| 63 to 80 | `6-down.js`, `6-body.js`, `6-puff.js` | bipod, radio, lies down |
| 80 to 92 | `7-frost.js` | cap up, rubs the frost off |
| 92 to 104.5 | `8-round.js` | bolt, one round, bolt |
| 104.5 to 118 | `9-scope.js` | wreck, cables, flag, terrace |
| helper | `10-ways.js` | ways of a hand round the rifle |

## The place (`src/ledge.js`, returns `P`)

- The ledge is real geometry (`assets/place/ledge2.*`, 0.3 to 4 cm between points near him) with light baked in Blender Cycles. The station 268 m away is a net whose pictures are one **painting from his eye** (matte), so it looks like Cycles and costs one material. The mountains behind are paintings on a far shell. Because the painting is made from one eye, the camera must not leave the ledge.
- `P.height(x,z)`, `P.points.{flag,door,lamp,stove,bay,terrace,nextcar,wreck,sign,truck,hall}`, `P.air.at` (the wind level as a function of time, set by the game), `P.update(t)`.
- Three ways the station is drawn, chosen by the angle of view: under 9 degrees the full one, over 14 degrees one small net with one small picture.

## The wind (`src/wind.js`, `src/wind-tsl.js`; chapter `WIND.md`)

One field for everything. `wind(p,t)`, `gust(p,t)` 0..1, `eddy(p,t,k)`, `lee(p)` behind big things. Gusts are fronts that travel at 11.5 m/s: what bends the flag reaches the ledge about four seconds later. The same fronts exist as shader nodes (`windNodes()`), read from the same table, so cloth moved on the card and things moved in script feel the same gust. `level` 2 = flag straight out, 1 = half down; only the level moves the bullet.

Who listens: flag, pole, rope, tarpaulins, aerials, sign, loose metal, lamp (`wind-far.js`), clothes of the men (`men-cloth.js`), sleeves, canvas, straps, cord, grains of snow near him (`wind-near.js`), blown snow, banners on the peaks, chimney smoke (`wind-snow.js`), cigarette smoke (`smoke.js`), the scope's sway (`marksman.js`) and the sound.

## The men (`src/men.js`; chapter `MEN.md`)

- One skeleton for all. `add({kind,seed,path,face,...})` gives a man; his pose at any t follows from his plan: stands and ways with footsteps that are laid on the ground in advance, so feet never slide. Clips (`out/motion/clips.glb`) are laid over that and the legs solved again.
- `terraceMorning(M,P)` eight men and one on the roof; `garrowComesOut(M,P,t)` door, limp to the flag, lighter, cigarette, wave; `alarm(M,P,t)`, `garrowFlees(M,P,t)`.
- The limp: left knee held at 5 degrees, the body rises over the stiff leg, the leg swings a little out, the good leg hurries. A strong man with one bad leg, not a zombie.
- Man hit: `F.hit(man,{bone,point,dir})` (`src/fall.js`): hand-made falls for the first second, then Rapier with muscles that fade; the coat becomes cloth, snow bursts and keeps his shape.

## The part you play (`src/play.js`, `src/mission.js`; chapter `SHOT.md`)

- `mission.js` knows no pictures: beats, texts, tasks, failures, kept places. The texts come from `story.json` by their English words, so **the words in the file are also the keys of the voice lines** (`src/lines.json`).
- Beats: `sign` (two shots, mark 2 then mark 1) > `search` (watch the legs) > `roof` (the lookout sees your tracks; shoot him while he stands back, out of sight) > `wait` (Garrow comes out) > `out` (the cigarette, the one shot) > `alarm` (five men run to the cable car; stop them) > `families` > `end`.
- The scope: marks to the right of the middle, `UNIT` = 2.5 thousandths of a radian apart (0.7 m at the station). Mark 2 for a flag straight out, mark 1 for half. Bullet 0.35 s, sound of the hit back after 1.14 s.
- `marksman.js`: sway from breath, heart, tremor and gusts; holding the breath (Shift, up to 5 s); kick; the four movements of the bolt. All numbers with reasons: `out/shot/NOTES.md`.
- The clock of the game (`G.t`) runs at .45 between the click and the hit on Garrow. Use differences of `G.t`, never the seconds of the page.

## Families and the count

`src/families-crowd.js` plans 31 people (who, when, where to) in plain numbers; `src/families.js` draws them. He counts them aloud; `src/count.js` holds the second of every number, made from the recording by `voice/count/make.py`. Each number = one person through the door.

## Sound

- `sfx/game.mp3` + `src/sfx.js`: all sounds of the game one after the other, made by `sfx/build/build.py` (raw takes in `sfx/build/raw`, synthesis in `shot.py`, `scene.py`). A shot has layers: striker, blast through the suppressor, body, stock, tail and echoes from the walls of this valley with their real delays.
- `S.play(name,metres)` is called at the moment something is *seen*; the way of the sound (340 m/s) is added in `play-sound.js`.
- Voices: `sfx/voice/`, cut by `tools/voice.py`; Ruth goes through a radio (band, squelch, small distortion).

## The picture (`src/look.js`)

three.js r188 WebGPURenderer, TSL nodes, WebGL 2 when there is no WebGPU (`?gl=1`). Chain: scene, contact shade (`contact.js`), depth haze, bloom, lens, tone curve, grain. One sun with one shadow map. A frame rate keeper (`pace.js`) changes the size of the picture calmly, never while you aim. `device.js` picks the level and remembers a run that was killed, so that the next start is lighter and goes on at the kept place (`localStorage`, key `twb`).

## Weight (chapter `WEIGHT.md`)

Everything drawn is counted: `tools/memory.mjs`. `src/few.js` joins stiff parts that share a material into single nets that hang on invisible bones. `src/lean.js` loads one file after the other, unpacks while it arrives and lets the numbers go once they are on the card.

## Packing (`tools/pack.sh`, `tools/pack.py`)

Takes the files named in `tools/files.txt`, makes light versions of models (`tools/light.mjs`, limits in `tools/light.json`) and pictures (Basis Universal: one file becomes BC7, ASTC or RGBA on the device), joins the scripts with esbuild into the page and writes one folder that any static server can serve. Big files are wrapped as gzip + base64 in `.json`, because the first home of the game (an artifact page) served only such types; it costs nothing on a normal server. `cache` of made files: `pack-cache/` (not in git; the first pack takes about 20 minutes).

## Folders

| Folder | What |
| --- | --- |
| `src/`, `view/` | the game and its test pages, no build step: the browser reads them as they are |
| `assets/opening`, `assets/place`, `assets/sky` | what the game loads |
| `out/<part>/` | one folder for each part: the files the game loads from there, `build/` (how they are made), `STATE.md`, `credits.json` |
| `sfx/`, `voice/` | sounds and voices with their builders |
| `tools/` | pictures, tests, packing, site, studio |
| `ref/` | the storyboard, the yardstick for every picture |
| `vendor/` | three.js and Rapier, untouched |
| `docs/` | this guide |
