# Uruvelā

_One night beneath the pippala tree._ A short first-person 3D game for the browser, inspired by _Old Path White Clouds_ by Thích Nhất Hạnh. It takes about six minutes and uses one button.

You are Siddhartha, on the evening he sits down under the tree. Each scene lets you find something out with your hands first, and only then gives it a name.

| Scene     | When        | What you do                             | What it shows                                 |
| --------- | ----------- | --------------------------------------- | --------------------------------------------- |
| Dusk      | Sunset      | Walk to the tree, catch a leaf, hold on | There is suffering. Nothing held can stay.    |
| Fire      | Night       | Feed the fire                           | It has a cause. It burns on what you feed it. |
| Stillness | Before dawn | Do nothing, then touch the earth        | It can end. With no fuel, the fire goes out.  |
| Dawn      | Sunrise     | Breathe in and out, eight times         | There is a path. It was here all along.       |

Mouse, touch, keyboard and gamepad all work. Esc or P pauses, M mutes. The scenes can be opened separately from the title.

## Run it

```bash
cd uruvela && npm install
```

```bash
npm run build
```

This writes `public/uruvela/game.js` and `index.html`; the pictures, models and sounds are already in `public/uruvela/assets`. Serve `public/` with any web server and open `/uruvela/`.

`npm run watch` rebuilds on every change. `node build.mjs --dev` leaves the code readable.

```bash
npm test
```

This plays the whole night in a headless browser, with a real mouse and the game's own clock, and checks that every scene can be finished, that every line appears, that every model's surface faces the way it is shaped, and that no file is missing. It then checks that the picture finds the right size by itself on fast, slow and battery-saving machines, which are simulated. All of it takes about half a minute and needs Playwright. `node test/shot.mjs` takes still pictures without a graphics card.

Settings for the address bar:

| Setting                | Effect                                                                                             |
| ---------------------- | -------------------------------------------------------------------------------------------------- |
| `?scene=1` to `4`      | Start at that scene                                                                                |
| `?q=low\|medium\|high` | How much is built: grass, leaves, shadow size. Normally chosen by device, then measured at loading |
| `?dpr=1`               | Fixed picture resolution                                                                           |
| `?silent`              | Do not load sound                                                                                  |
| `?dev`                 | No loop of its own; `U` in the console steps and draws the game                                    |

## Where things are

```
src/main.js        start-up, settings, the loop
src/game.js        the four scenes, written as scripts that run one step per frame
src/rig.js         the head: looking, breathing, walking
src/input.js       one button and a direction, from any device
src/ui.js          hints, truths, breath ring
src/sources.js     the Sources page in the game
src/engine/        renderer (WebGL2 on three.js), shaders, sound, loading
src/world/         ground, tree, grass, river, far bank, sky, stars, smoke, birds
src/actors/        hand and arm, the leaf, his body, fire, animals and people
tools/             Python scripts that made everything in assets/
test/              the playthrough, the simulated machines and the still pictures
```

Directions: +y is up, −z is east (the river), −x is north. The tree stands at the origin. Distances are in metres.

The picture is drawn in linear light: shadow maps in four ranges, light shining through leaves and skin, light shafts, haze and river mist, a mirrored river, then lens blur, motion smoothing, bloom, eye adaptation and film grain. If a machine is too slow, the resolution drops first. If that is not enough, the game builds less. Phones load about 17 MB before the title and computers about 30 MB; the sounds (10 MB) follow behind it.

## What is known, and what is imagined

Known:

- The early texts' word for clinging, _upādāna_, also means fuel, and _nibbāna_ was the ordinary word for a fire going out. The second and third scenes come from that. ([Ṭhānissaro Bhikkhu, _Mind Like Fire Unbound_](https://www.accesstoinsight.org/lib/authors/thanissaro/likefire/2-2.html))
- One discourse compares the eightfold path to an ancient path in a forest, found and not made. The last scene walks back along the first. ([Nagara Sutta, SN 12.65](https://www.accesstoinsight.org/tipitaka/sn/sn12/sn12.065.than.html))
- The bowl is black polished ware, made on the Ganges plain from about 700 to 200 BCE. ([Northern Black Polished Ware](https://en.wikipedia.org/wiki/Northern_Black_Polished_Ware))
- Sujātā's village is across the river, where a stupa to her still stands. ([Sujata Stupa](https://en.wikipedia.org/wiki/Sujata_Stupa))
- The stars are the real ones, turned back to their places over Bihar in 528 BCE. That is one traditional date for this night, and it is disputed.

Imagined: the people, the path, the fire, the storm and the deer. The deer stands in for the swamp deer of the river grasslands. Sizes, colours and distances are a best guess, not a reconstruction.

Nothing is quoted from the book, and the game is not connected with its publisher or Plum Village.

## Credits

**Models**, all changed for the game ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)):

- [Hand-arm](https://sketchfab.com/3d-models/hand-arm-199e194fb33846e29e9f5a1a58f0b94b) by Diana Liu
- [FREE GameReady [FPS Female Arms]](https://sketchfab.com/3d-models/free-gameready-fps-female-arms-007f5dd998ad4376943ed6fb3dfa2e15) by BAMEN
- [Seated Buddhist monk in orange robe](https://sketchfab.com/3d-models/seated-buddhist-monk-in-orange-robe-113c19315d7a43d296253129f65410ae) by Moji
- [Animated Deer](https://sketchfab.com/3d-models/animated-deer-4cff1e63f4e941198b3d56300b3393b9) by igor-lir
- [Water Buffalo](https://sketchfab.com/3d-models/water-buffalo-52704a4f28eb437694affaed27dec3cb) by kenchoo
- [Character Model Buddhist Nun](https://sketchfab.com/3d-models/character-model-buddhist-nun-b874783342f1445587cc58542c427ea6) by YoungNorris2010
- [Indian Village boy](https://sketchfab.com/3d-models/indian-village-boy-46fe3d95a34c4f38b76cbf3004a53bfc) by Tony Stark (BlenderCrafteded)

**Skies, earth, bark and distant trees** by [Poly Haven](https://polyhaven.com) (CC0): Amal Kumar, Charlotte Baglioni, Rob Tuytel, Dimitrios Savva, Greg Zaal, Jarod Guest, Sergej Majboroda, Rico Cilliers, James Ray Cock, Jenelle van Heerden and colormass.

**Sounds** from Freesound, by way of [FSD50K](https://zenodo.org/records/4060432).

- [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), edited: [Rice Patty Frogs](https://freesound.org/s/215174/) and [Kukoo one call](https://freesound.org/s/215175/) by john9; [red_vented_bulbul](https://freesound.org/s/114435/) by soundbytez; [Pavo real 01](https://freesound.org/s/195942/) by FestaCienciaTecnologia; [coyote calls](https://freesound.org/s/320544/) by Ramston; [walking on the earth](https://freesound.org/s/213307/) by Taira Komori; [walking in leaves](https://freesound.org/s/27977/) by Corsica_S; [Dog Drink 1](https://freesound.org/s/245024/) by kwahmah_02
- CC0: aumguy, SieuAmThanh, edranil, Calcuttan, tec studios, amholma, alegemaate, SamuelGremaud, elliotlp, miekyj, Montacue, Iamgiorgio, AlexanderChe, 29chaza, Adam_N, Electroviolence, scarbelly25, artfwo, dr19, Kinoton, Bini_trns, Glitchedtones, worthahep88, payattention, JarredGibb, caculo, memuse, EpicWizard, gerardcatala

**Music** written for the game (`tools/score.py`), played by the public-domain samples of Versilian Studios' Chamber Orchestra 2, Community Edition, recorded by Samulis.

**Type** [Spectral](https://github.com/productiontype/Spectral) by Production Type (OFL). **Star positions** from the Hipparcos catalogue through [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn (BSD). **Code** [three.js](https://threejs.org) (MIT).

## Making the assets again

Only needed to change them. The scripts need Python 3.13 and, for the sounds, ffmpeg:

```bash
pip install numpy scipy opencv-python-headless pillow numba trimesh embreex fast-simplification pymeshlab pygltflib OpenEXR bpy
```

Each script says at the top what it reads and writes. `OUT` is `public/uruvela/assets`, `B` is any working folder.

| Result                  | Steps                                                                                                                                                                                                                                          |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The tree                | `tree.py B`, then `pack_tree.py B/tree.npz OUT/tree.bin`                                                                                                                                                                                       |
| The leaf and the ground | `leaf.py B`, then `textures.py TEXTURES B/leaf.npz OUT`. Poly Haven at 2k: dry_decay_leaves, forest_ground_06, forrest_ground_03, sand_01, japanese_zelkova_bark, bark_platanus                                                                |
| Distant trees           | `palms.py B`; `cards.py MODEL B/NAME ANGLE` for each; `atlas.py B OUT`. Poly Haven: jacaranda_tree (jacaranda, 0), island_tree_01 (isl1, 0), island_tree_02 (isl2, 60), tree_small_02 (small, 0), searsia_lucida (bush, 0), and the four palms |
| Skies                   | `skies.py HDR OUT`. Poly Haven: industrial_sunset_02_puresky and kloppenheim_06_puresky at 8k, qwantani_dusk_2_puresky at 4k                                                                                                                   |
| Hand and arm            | `hand_scan.py ARM.glb B`, `hand_fit.py B RIG.glb`, `hand_bake.py B RIG.glb`, `hand.py B OUT`, `poses.py B src/actors/poses.json`. ARM is Hand-arm, RIG the FPS arms                                                                            |
| His body                | after the hand: `body_seg.py MONK.glb B/seg.npz`, then `body.py B/seg.npz B OUT/body.bin`                                                                                                                                                      |
| Animals and people      | `creatures.py deer\|buffalo\|woman\|boy MODEL.glb OUT/NAME.bin`                                                                                                                                                                                |
| The fire                | `fire.py OUT/fire.jpg preview.jpg 84 64`, a small simulation of burning gas                                                                                                                                                                    |
| Stars                   | `stars.py stars.6.json OUT/stars.bin`, with the file from d3-celestial                                                                                                                                                                         |
| Sound and music         | `sound.py WAVS OUT/snd` and `score.py WAVS OUT/snd`, with the FSD50K recordings named by their number                                                                                                                                          |
