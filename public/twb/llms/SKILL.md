# How to work on They Waved Back

## What you need

- Node 22 or newer, Python 3.11 or newer with `numpy pillow`, a shell. For models also Blender 5.3 as a Python module (`pip install bpy`), `opencv-python`, `scipy`.
- In `twb/`: `npm install`, then `npx playwright install chromium` (not in a cloud container that brings the browser of Playwright 1.63 along). That gives Playwright, sharp, glTF Transform, esbuild and meshoptimizer; the game itself has no npm dependency, three.js and Rapier lie in `vendor/`.
- `tools/basis/basisu` is a Linux x64 program (Basis Universal, packs pictures). On another system build it with `tools/basis/build.sh`.
- No graphics card is needed: the tools draw with SwiftShader in headless Chromium. It is slow (1 to 5 s a picture at 1280x720) and needs about 2.5 GB for each browser, so **never run more than two at once**: put `sh tools/heavy.sh` in front of everything that opens a browser, bakes or renders. It gives out two turns.

All commands below are run in `twb/`. Scripts that build models and sounds (`out/*/build`, `sfx/build`, `voice`) name this folder as `/tmp/twb`, and their Blender and downloads as `/tmp/twb-extra`. Before you use one of them:

    ln -sfn "$PWD" /tmp/twb
    python3 -m venv /tmp/twb-extra/models/venv && /tmp/twb-extra/models/venv/bin/pip install bpy numpy pillow scipy opencv-python

Running, testing, packing and releasing the game needs neither.

## Run it

    node tools/serve.mjs 8123
    # http://127.0.0.1:8123/view/play.html                the game
    # http://127.0.0.1:8123/view/play.html?from=search    start at a place: sign search roof wait out alarm
    # http://127.0.0.1:8123/view/play.html?bot=1          plays by itself
    # http://127.0.0.1:8123/view/opening.html?t=45        one moment of the opening; run=1 plays it
    # view/men.html the men close up or through the scope, view/fall.html falls and hits, view/view.html one model

Useful parameters of the game: `gl=1` WebGL instead of WebGPU, `dpr=1` size of the picture, `level=0..3` how light the picture is, `meter=1` frame rate, memory and draw calls in the corner (or five quick clicks in the upper right corner), `t=60` start inside the opening, `test=1` no loop: the page then offers `STEP(dt,input)`, `PIC()`, `G` (the game), `A` (the opening). Every `view/*.html` lists its parameters at the top.

## Take pictures

| What | Command |
| --- | --- |
| a model in the game's light | `sh tools/heavy.sh node tools/shot.mjs "view/view.html?m=assets/opening/rifle.glb&az=30&dpr=1" shots/a.png --size 1280x720` |
| moments of the opening on one sheet | `sh tools/heavy.sh node tools/film.mjs "view/opening.html?people=0" shots/x.jpg --t 7,21,33,45 --size 960x540 --cols 2` |
| a stretch of the opening, 4 pictures a second | `sh tools/heavy.sh node tools/movie.mjs shots/me 28 36 4 640x360 0 1 "&people=0&tex=512"` then `python3 tools/sheets.py shots/me shots/me_ 28 36 4 5 20` |
| the game being played | `sh tools/heavy.sh node tools/playpic.mjs shots/p.jpg "from=sign&bot=1" 960x540 3 "2.5,3,5"` |
| before and after a piece of code | `node tools/ab.mjs <page> shots/ab.jpg <t> "<code>" 1280x720` |
| with WebGPU | `node tools/gputest.mjs shots/g.jpg "from=out"` |

Movement can only be judged from a sheet with at least 4 pictures a second; 12 for the shot, a fall or a step. Look at every picture of the sheet.

## Tests (all without a graphics card; run them before every release)

    node tools/mission-test.mjs                          # scripted players run through the rules (v = print a whole run)
    node --import ./test/hook.mjs tools/play-test.mjs    # the whole mission with the real station, men, wind, flight and walls
    sh tools/heavy.sh node tools/legcheck.mjs 0 72       # arms through his own legs, hands under the snow
    sh tools/heavy.sh node tools/jumps.mjs && python3 tools/jumps.py   # things that jump, float or pop up in the opening
    sh tools/heavy.sh node tools/memory.mjs              # memory, draw calls and triangles at several moments

## Put it on the site

    sh tools/heavy.sh node tools/files.mjs tools/files.txt       # only when the game loads a new file: asks the browser which files it uses
    sh tools/pack.sh                                             # makes pack-new/ (several runs of a minute; what has not changed is not made again)
    sh tools/heavy.sh node tools/packtest.mjs shots/pt.jpg computer              # loads and plays the packed game (give PACK=<folder> for another one)
    sh tools/heavy.sh node tools/packtest.mjs shots/pt2.jpg computer from=search
    python3 tools/site/site.py pack-new ..                       # writes public/twb: the pack, the page for phones, icons, link picture, credits, this guide
    sh tools/heavy.sh node tools/site/gate.mjs ../public shots            # the page as the site serves it on a phone, a phone held sideways and a tablet
    sh tools/heavy.sh node tools/site/gate.mjs ../public shots computer   # and on a computer

### The film on the phone page

Only after a change in `src/shots/1-smoke.js`, the smoke or the place. In four shells at once (about 7 minutes together; a part that stops goes on where it was):

    node tools/site/waiting/film.mjs shots/waiting 720x1160 loop:0/4      # and loop:1/4, 2/4, 3/4: 312 pictures of the opening itself, slower than in the game (TIME in the file)
    python3 tools/site/waiting/sound.py tools/site/web                    # phone-wind.mp3 (goes round by itself) and phone-hand.mp3 (as long as the film). Only when the sound or TIME changes
    python3 tools/site/waiting/join.py shots/waiting tools/site/web/phone.mp4 tools/site/web/phone.jpg     # no sound in the film
    python3 tools/site/site.py pack-new ..
    ROOT=../public node tools/site/waiting/see.mjs shots/see              # as an iPhone: plays, goes round, records the loudspeaker for two rounds (longestSilence must stay under .01 s)

Then look at the seam, the filter while the hand rests, and the puff (decision 18).

Then commit `twb/` and `public/twb/` and push to `main`; GitHub Pages builds and deploys by itself (`.github/workflows`). `public/**/*.html` is ignored by git, `public/twb/index.html` is listed as an exception in `.gitignore`. Push to `main` only when the owner has agreed to this release: it is live two minutes later.

### Studio models

    sh tools/heavy.sh node tools/site/record-men.mjs   # what every man does, written down from the game's own code -> tools/site/rec/ (10 s)
    node tools/site/models.mjs [name ...]      # plain GLB files (no meshopt, pictures at most 2048, walks in place) -> tools/site/site/models/; without a name: all
    node tools/site/station.mjs; node tools/site/ledge.mjs     # station and ledge, from the nets of the running game (node tools/site/scene.mjs nets first)
    /tmp/twb-extra/models/venv/bin/python tools/site/place.py  # cable cars, ski sign, truck, sandbags; needs out/place/tmp/station.npz (made by out/place/build), which is too big for git
    python3 tools/site/manifest.py             # the list -> tools/site/site/twb.json
    cp tools/site/site/models/* ../public/twb/models/ -r; cp tools/site/site/twb.json ../studio/projects/twb.json
    node tools/site/thumbs.mjs ../public       # previews with the Studio's own viewer
    node tools/site/qa-sheets.mjs ../public 0 1 [id ...]   # check: every model from four sides and every movement at four moments -> tools/site/qa/<id>.jpg
    node tools/site/pairs.mjs [id ...]         # check: the game's file left, the Studio's file right, same light; prints the difference
    sh tools/site/try.sh <repository>          # the whole site with the newest game in a folder beside it (11 s), to look at pieces in the real Studio before anything is released
    ROOT=<that folder>/public node tools/site/real.mjs clip:shot-kick desk|phone|flat x.jpg "js that runs in the Studio; return ..."   # check: one piece in the real Studio
    cd .. && bun run build && bun test studio

The pages of the single pieces (`view/moves.html`, `moment.html`, `sound.html`) are put into the site by `tools/site/pieces.py`, which `site.py` calls. They use the packed game beside them, so after a change in `src/` pack again. They have no buttons: `window.studio` at the end of each page tells the Studio what there is (see `ASSETS.md`).

The Studio's own rules are in `public/studio/llms.txt`.

## The loop for a change

1. Read the decisions about it (`DECISIONS.md`) and the chapter of the part.
2. Take a picture or film of how it is now, and of the reference in `ref/`.
3. Change one thing. Small exact edits: many files are long lines of dense code on purpose (they travel as they are, there is no minifier), so search for a name, do not reformat.
4. Take the same picture again. Compare at the size the player sees. If it is not clearly better, take it back.
5. Run the tests above. If the change can cost memory or time: `tools/memory.mjs`.
6. Write one line in `LOG.md` (date, part, what, why), update `out/<part>/STATE.md` and `STATUS.md`.
7. Pack, test the pack, release.

Work is passed by judges who did not build it, on three scales from 1 to 10: photorealism, match with the storyboard, and how easy it is to understand the story and what to do. 8 is a pass, 7.5 is not. The scales are written out in `SPEC.md`. Give the real score, also when it is low.

## Traps

- **Any moment in any order.** The tools jump in time. A tick that remembers something from the last frame breaks half of them. Use `t`.
- `smoothstep` with the larger edge first is refused by some browsers: use the one in `src/safe.js`.
- The picture chain reads the depth reversed (`reversedDepthBuffer`), and WebGL without that extension gets a near plane of 3 m in the scope.
- Transparent materials and everything with `userData.contact=0` take no contact shadow.
- Below 9 degrees of view (the scope) snow and stones of the ledge are left out; above 14 degrees the station is one small net with one small picture (`far_station`).
- The models of the opening are dropped after 118 s (`A.drop()`), and not loaded at all when the game continues at a kept place. Code in `src/shots` must stand missing nodes.
- Nets free their numbers from script memory once they are on the card (`letGo` in `src/lean.js`), except station, men and families. To read a net later add `?keep=1`.
- The voice lines are one mp3; `src/lines.json` and `assets/opening/cues.json` say where each begins. mp3 files begin some milliseconds later on some devices: the sounds of the game find a click at the start and correct themselves (`src/play-sound.js`).
- The spoken count ("one" to "thirty-one") is tied to the 31 people by `src/count.js`. Move one, move both.
- A headless browser with SwiftShader never shows real frame rates. Measure memory, draw calls and triangles here and frame rate on a real machine with `?meter=1`.

## Working with the owner

The owner of the site (kvendrik) writes short messages, often from a phone, and looks at results, not at code. Say what changed in plain words and where to look. Show pictures. Say honestly what is still weak: they want real scores. They decide story, look and what is released; you decide the rest without asking. They do not like: things in the opening that have no visible cause, text that names something you cannot see, robotic movement, filler in the story.
