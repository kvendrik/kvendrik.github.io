# The shot: how it feels (state 2 January 2027; the sounds: STATE-sound.md)
## 1. What it is
Everything between the finger and the man at 268 m: the scope that is never quite still, the held breath, the kick, the bullet's flight, the hit, the bolt, bullets that come back.
- `src/marksman.js` the man in numbers: breath, heart, tremor, gust, kick, bolt, eye. No page, no three.js. `step(dt,{t,hold,stress,gust,...})`, then `x, y` (radians to add to the aim) and `look` (what the eye sees of it).
- `src/play.js` the rules: `trigger(true|false)`, `pull()`, `works()` (bolt, magazine), `land()` (what the bullet meets), slow time, breath, incoming fire. `G.scope` is handed to the drawing.
- `src/scope-lines.js` the picture in the scope: tube, lines, marks, shadow of the eyepiece, veil of snow, soft bits, wet snow on the glass, wake of the bullet.
- `view/play.html` mouse, keys, fingers, knock of the phone (`knock`), the brass case (`brass`), sounds hook.
- `src/impact.js` dust and snow where it lands, `src/fall.js` the falling man (both from before; here only used).
## 2. How to make it again
Nothing is built: all of it is script, edited directly. No borrowed material; the clouds are made from noise in scope-lines.js. `out/shot/feel/brass.py` writes the css and the function of the brass case into view/play.html (change the numbers there, run it from the folder of the game), `brass.mjs` makes brass.jpg from it.
## 3. Numbers and why
`out/shot/NOTES.md` (milliradians, seconds). Curves: `node out/shot/feel/curve.mjs`, `node out/shot/feel/boltcurve.mjs`.
## 4. Tests
- rules: `node --import ./out/motion/build/hook.mjs tools/play-test.mjs` (13 whole missions), `node tools/mission-test.mjs`
- films as rows of pictures: `sh tools/heavy.sh sh out/shot/feel/films.sh a|b|c|d|e|g|h|i|j|k|l` (a wake, snow, stone; b, g guard; c, h Garrow in slow time; d bolt, bullets beside him; e the real ones in the last fight; j breath held; k large pictures of the kick; l sway)
- the real page with its loop: `sh tools/heavy.sh node out/shot/feel/live.mjs [touch]`
- script time: `out/shot/feel/slow.mjs` (slowest steps of the whole mission), `prof.mjs` (what the step of the hit spends)
- does the sliced search for walls find the same wall as three.js: `node --import ./out/motion/build/hook.mjs out/shot/feel/walls.mjs`
## 5. Known to be weak, next
- Nobody has held it in the hand on a real phone: size of the sway, speed of the finger and the tick of an iPhone (a hidden switch, `sw`) are judged by numbers only. First try there: `.9` in `turn()` (speed of the finger), `1.30` and `.40` in marksman.js (breath, drift), `.50` in `A.shot` (kick).
- No blur at the kick: there is no cheap way without one more pass over the picture; the dark crescent does the work.
- The picture in which a man is hit still costs 20 to 40 ms of script here (mostly fall.js building his body): about one dropped picture on a phone.
## 6. Traps
- Outside the round picture the card draws nothing (src/look.js, `part`): whatever shall be seen there must be a page element.
- letGo() empties the numbers of nets that do not change: what scope-lines.js writes every picture is marked DynamicDrawUsage and has its bounds given by hand.
- During the one shot the clock of the game runs at .45: step nothing by the seconds of the page, use `G.took()`.
- A mark that lights up red lies exactly on the hit: it is switched off for 1.9 s after the shot.
