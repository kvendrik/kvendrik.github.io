# CANVAS: the opening from 0 to 42.6 seconds (state: 2 January, finished)

## 1. What it is, which files make it
He sits on the ledge, smokes, presses the cigarette out, puts the stub in a tin, unrolls the canvas with suppressor, magazine and five rounds, and looks through field glasses at the cable cars.
- `src/shots/1-smoke.js` 0 to 17 s, `2-tin.js` 17 to 25.5 s, `3-roll.js` 25.5 to 37.3 s, `11-glasses.js` 37.3 to 42.6 s (field glasses, their strap, the view through them). From 42.6 s `4-rifle.js` goes on.
- They only fill the lists of the object C made in `src/opening.js` (camera, body, hands, fingers, things; each a list of keys over time). `src/stage.js` = things over time, `src/rig.js` = arms and fingers, `src/shots/0-places.js` = where everything lies. Everything is a pure function of the time t.
- Ember and its light: end of `set` in `src/opening.js` (tipLight, emb). Smoke and breath: `src/smoke.js`. Blown snow near him: `src/wind-near.js`.
- The order of events and why: `BLOCKING.md`, parts 1 to 3b.

## 2. How to change it
1. Copy the shot from `src/shots/` to `out/canvas/shots/` (if it is not there or differs) and change the copy.
2. `sh out/canvas/dev.sh` makes a full copy of the sources with the drafts on top in `out/canvas/w` (touches nobody).
3. Film: `sh tools/heavy.sh node out/canvas/film.mjs shots/canvas/a.jpg "27-29@8,33.5" 480x270 6` (moments; a-b@pictures per second). `VIEW=/view` before node films the installed game.
   Variants in one start: `out/canvas/vary.mjs` (list of [time, script run before drawing, label]; `C.camTry=[x,y,z,yaw,pitch,roll,angle]` tries another eye). Hands close up: `sh out/canvas/close.sh name "L:28.4 R:18.3" 17 3`. Crops: `crop.py`, sheets: `sheet.py`. Without a browser, grey figures: `sh out/canvas/pv.sh name 27 29 8`.
4. Install: copy the draft to `src/shots/`.
- New hold of a hand on a thing: `out/anim3/fit.mjs` with a description in `out/anim3/holds.mjs` (searches hand place and finger angles so that the skin touches and nothing goes in). The results stand between the `/*H*/` marks in 3-roll.js and 11-glasses.js.
- Nothing borrowed from outside is in these files. The models come from the props, hands and legs parts (see their STATE.md).

## 3. Numbers that matter
- Cigarette in the pinch: its model is moved by -10.5 mm (`CIG`), so that thumb and finger hold the filter; ember 57 mm, end of the stub 23 mm from the fingers (`h(t)`). Old value -37 mm: it hung free below the glove.
- Eye while he works on the canvas: z -.535, height .75, picture angle 43 (strap), .49/50 (things), -.56/34 (rounds). Further back or with a wider angle his own sleeve fills a third of the picture and looks like a log.
- Elbow of the left arm stays out to the left until 36.0 s (`C.poleL`); if it drops earlier, it hides the fist.
- Field glasses: picture angle 3.7 on the next cable car, 3.1 on the wreck; on the wreck from 40.72 to 41.9 s, under "Just outside the station, he stopped it." Shake: slow sway .07 degrees, tremor .025 to .05 with the gust of `src/wind.js`.
- True moments for the sound: CHANGES.md, "12:45 CANVAS for SHOTSOUND".

## 4. How it is tested
- All pictures from 0 to 43.5 s at 4 a second were looked at, quick parts at 8 to 12 a second.
- `node out/anim3/check.mjs 0 43` (reach, wrists, arms in legs; SRC=folder for drafts), `sh tools/heavy.sh node tools/legcheck.mjs 0 43`, `sh tools/heavy.sh node tools/jumps.mjs && python3 tools/jumps.py`. What is left is a hand that rests on cloth (up to 3.9 cm in the capsules, seen from outside: it lies on the knee) and .1 s of wrist at 36.3 s, out of the picture.

## 5. Known to be weak, what I would do next
- Sleeve cloth very near the eye (17.5 to 19.5 s, lower right) is blotchy; a finer picture on the upper arm would help.
- 5.5 to 9 and 13.5 to 16.7 s: the hand rests and only smoke, wind and breath move. Knocking off the ash with the thumb at about 15.3 s would be a nice small life.
- At 36.9 s both gloves cross in the picture (14 cm apart in truth).
- The right shoulder stands almost over the right wrist while he leans (26.5 to 36.4 s); never in the picture, but do not show it from outside.

## 6. Traps
- `C.camTry` moves everything that hangs on the head (cigarette at the lips, field glasses): a close-up of those with another eye shows something else than the game.
- Flat transparent pictures (breath, blown snow) that cross a glove make it look like glass with a hard line: fade them near `C.handAt` / `this.hand`.
- Two shots must not set keys for the same hand or camera at the same time: shot 4 owns R from 40.6, L, camera and body from 42.6.
- film.mjs asks for very small pictures on the models (`&people=0&tex=512&nofade=1`, its last argument). The canvas then looks like sacking with coarse dark stripes; the game itself uses 2048 on a phone and full size on a computer. To judge cloth, give `"&tex=2048"` as the last argument (this also brings back the fade from black and the people).
- The film tools start a full browser; two at once run out of memory, so always through `tools/heavy.sh`.
