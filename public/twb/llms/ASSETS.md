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

All 43 models are also in the website's Studio as plain GLB files: `public/twb/models/`, described by `studio/projects/twb.json`. They are made from the files above by `tools/site/` (see `SKILL.md`). A model changed in the Studio does not change the game: bring the change into the file the game loads, then make the Studio file again.

## Credits

The full list with addresses is in `out/*/credits.json`; the text for players is `tools/site/web/credits.txt` (on the site: /twb/credits.txt). CC BY asks to name the author and say that the work was changed; keep that file correct when a source is added or leaves.

## Things that are not in git

- Downloads (`out/*/dl`): fetch again from the addresses in `credits.json`.
- Caches, renders, test pictures (`shots/`, `pack-cache/`, `pack-new/`, `out/*/tmp`, `out/*/shots`).
- Raw recordings of voices that are not used.
