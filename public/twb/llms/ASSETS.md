# Every model, picture, movement and sound

How to read it: **Made by** = the folder with the scripts. Most are Python scripts for Blender as a module (`import bpy`) or plain numpy. They were written for this game; they are not polished, and some need their downloaded source again (addresses in `credits.json`, downloads are not in git). Each `out/<part>/STATE.md` has the exact commands. The finished GLB files are in git, so a part can also be opened in Blender and changed by hand: prefer that for small changes.

| Thing | File the game loads | Made by | From |
| --- | --- | --- | --- |
| Hands, sleeves, watch | `assets/opening/hands.glb`, `rig.json` | `out/hands/build` | Gloves by Karnaval (CC BY 4.0), rebuilt and repainted; sleeves from an own cloth simulation |
| Legs, boots, jacket | `assets/opening/legs.glb` | `out/legs/build`, `out/suit/build` | Boots by inciprocal.com (CC BY 4.0), brand removed; trousers own pattern and simulation |
| Rifle, scope, suppressor, bipod | `assets/opening/rifle.glb` | `out/rifle/build`, `out/rifle/work/*.blend` | own work from `ref/ref-gear.jpg` |
| Canvas, radio, tin, cigarette, stub, round, lighter, field glasses | `assets/opening/props.glb` (one file, several things) | `out/props/build` | own work; lighter from Poly Haven (CC0) |
| Ledge, station, cable cars, sign, mountains | `assets/place/*` | `out/place/build`, `out/place/light`, `out/place/wind` | own geometry, rocks and grain from Poly Haven (CC0), mountains painted by an image model for this game |
| Sky | `assets/sky/*.hdr` | `out/place/build` | from the same paintings |
| The men, carbine, pot, drum, field glasses | `out/men/men.glb` | `out/men/build` | own work from `ref/ref-guards.jpg`, `ref/ref-target.jpg`; skeleton Quaternius (CC0) |
| Movement | `out/motion/clips.glb` | `out/motion/build` | 100STYLE (CC BY 4.0), CMU, Rocketbox (MIT), many by hand |
| Falls | in code: `src/fall*.js` | `out/fall/build` (tests, films) | own work, Rapier |
| Families, faces at the window, suitcases | `out/families/*.glb` | `out/families/build` | Microsoft Rocketbox (MIT), clothes own work |
| Sounds of the game | `sfx/game.mp3`, `src/sfx.js` | `sfx/build` | own synthesis and raw takes generated with ElevenLabs |
| Sound of the opening | `assets/opening/sound.mp3`, `cues.json` | `voice/mix.py`, `voice/sound.py`, `sfx/build/scene.py` | same |
| Voices | `sfx/voice/*.mp3` | `tools/voice.py`, `voice/count/make.py` | ElevenLabs voices "Helena" (Ruth) and a second one for him |
| Storyboard | `ref/*.jpg` | made with an image model (Nano Banana) before the game | |

## Rules for models

- Names and axes of nodes are a contract with the code: `rifle.glb` (`bolt`, `striker`, `stock`, `legL/legR`, `cap_rear`, `suppressor`, `magazine`...), `props.glb` (`round1_mesh`..`round5_mesh`, `cap`, `lid`...). Look at a file with `python3 tools/glbinfo.py <file>`.
- Budgets for a model (computer): legs 110,000 triangles, hands with sleeves 130,000, rifle 140,000, canvas 70,000, each small thing 12,000, one guard 15,000 to 30,000.
- Detail belongs into the normal picture. Colour pictures sRGB, all others linear.
- No brand, logo, model number or serial number, also not in a normal map.
- Before you replace a file: picture before, picture after, in the scene and not only alone.

## Studio

Every piece of the game can be reviewed alone at kvendrik.com/studio, project "They Waved Back" (`studio/projects/twb.json`, made by `tools/site/manifest.py`). One source: each piece comes from the game.

| Pieces | How they stay the same as the game |
| --- | --- |
| People: Garrow and the seven guards of the mission | opened as `public/twb/moves.html`: runs `src/men.js` itself, all movements, being hit (`src/fall.js`), sliders. "Raw mesh" shows `models/<man>.glb`, whose movements are written down from that same page (`tools/site/record-men.mjs`) |
| Things, place, families | plain GLB files in `public/twb/models/`, made from the game's files by `tools/site/models.mjs`, `place.py`, `station.mjs`, `ledge.mjs`; colours of people and luggage are read from `src/families*.js` |
| Moments: shooting, bolt, magazine, hands, mission | `public/twb/moment.html`: the game itself in its test mode at that moment; on phones the Studio first shows a film of it (`clips/`, field `film`) |
| Sounds | `public/twb/sound.html`: the game's mixing desk `src/play-sound.js`, six takes of each, every layer with its loudness |
| Spoken lines | one file per line with its text, cut from the game's recordings (`voice/`) |

Not in the Studio because the mission never uses them: the guards `guardHat` and `guardScarf` in `men.glb`, and the player's own `lighter` in `props.glb` (the opening begins with a burning cigarette).

**The pages have no buttons of their own.** `moves.html`, `moment.html` and `sound.html` only say in `window.studio` what they have: takes, length, seek, dials, extra buttons. The Studio, which serves all games, draws the play bar, the list, the notes, Compare and the Tune panel (DialKit, MIT). The contract is in `/studio/llms.txt`, "Pieces run by the game's own code". If a piece needs something the Studio cannot do, add it to the Studio for every game, not to the page.

**Fine-tuning.** Press Tune on a piece, move the sliders, then Copy edits in the header. Out comes JSON with, for every change, the file, the id, `from` and `to`. Check that `from` is still what the source says, then write `to`:

| File in the JSON | Where it goes |
| --- | --- |
| `twb/src/men-tune.js` | `TUNE={<id>:{<name>:<to>}}`, only what differs from normal. One movement belongs to all men who make it |
| `twb/src/marksman.js` | `FEEL`: kick, bolt, breath, sway. Run `tools/play-test.mjs` after it |
| `twb/src/wind.js` | `BLOW`: strength, gusts, unrest of the wind, 1 = as made. One wind for the whole game: smoke, cloth, snow, flag and the men all follow it |
| `twb/sfx/build/build.py` | loudness of one layer of a sound, in dB more or less than now |

**Try it yourself.** Where he shoots or looks through the scope, the piece has a button that hands the rifle to a person (`control` in `window.studio`; the page calls `TAKE(true)` of the game). On the pieces of the shot itself the story stands still (`G.free(true)` in `src/play.js`), so one can shoot as often as one likes, move a slider and feel it in the next shot. Elsewhere the mission goes on from that moment. Test it with a real mouse or finger: `node tools/site/takeover.mjs clip:shot-kick desk|phone x.jpg` with `ROOT=<site>/public`.

A movement is changed once while loading, so planted feet, knees and changes from one movement into the next keep working. `speed` also moves the clock of whoever walks: run `test/scene.mjs` and `tools/mission-test.mjs` afterwards, Garrow must reach the flag in time.

## Credits

The full list with addresses is in `out/*/credits.json`; the text for players is `tools/site/web/credits.txt` (on the site: /twb/credits.txt). CC BY asks to name the author and say that the work was changed; keep that file correct when a source is added or leaves.

## Things that are not in git

- Downloads (`out/*/dl`): fetch again from the addresses in `credits.json`.
- Caches, renders, test pictures (`shots/`, `pack-cache/`, `pack-new/`, `out/*/tmp`, `out/*/shots`).
- Raw recordings of voices that are not used.
