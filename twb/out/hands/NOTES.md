# Hands, sleeves and watch: notes

**What it is.** `hands.glb`: both arms from shoulder to finger tips, one skeleton per arm, 13 still poses. `RIG.md` explains the bones, `build/pose.py` is the tool for the animator, `credits.json` lists the sources.

**After replacing hands.glb: run `tools/rigjson.py` again.** The scene bends the fingers with its own copy of the bones (`assets/opening/rig.json`). Rest pose of the elbow, length of the arm and finger poses changed in round 3. Bone names, empties, clip names and pose names are the same (new pose name: `smokeLips`).

**Round 7 (27 December): the hands really hold things.** Old files: `old/round7/hands-legs/`.
- **Holds** are fitted again with the player's picture as part of the goal: `build/scene/fit7.mjs <name> out.json [sec] [seed]`, the holds are in `holds7.mjs` (round, stub, tin, stock, grip, lift, screw, bolt), `apply7.mjs` writes the results into `work/poses.json` and `rig.json`. A pose now also carries `ref.grip`, the place of the thing in the hand as it was fitted; the scene uses it with `inHand(side, pose, 'grip')`. New pose: `stockHold`.
- **Distance of the pads** (fit, mm): round thumb and index 0.0; stub 0.4 or less; bolt knob thumb -1.2, index -1.3, middle 0.2; butt of the stock thumb 1.4, index -0.7, middle 0.6; handguard thumb, index, middle under 1. Minus = the leather gives way.
- **Paths** between the holds: `ways7.mjs`. New in `10-ways.js`: L43.2, L44.3, R99.4 and new numbers for most others.
- **Shots changed:** `1-smoke.js` (hand a little further from the lens, camera lower, ember light much weaker), `2-tin.js` (stub is seen between thumb and index above the tin), `4-rifle.js` (left hand on the butt with a straight wrist), `8-round.js` (round held free beside the scope; he leans lower while he lays it in, so thumb and brass are seen under the scope; the hand turns with the bolt knob).
- **Sleeves:** new cloth of `out/suit/build/cloth.py` (plain weave .36 mm, grey blotches, greyer white, weaker powder) and sharp pull lines (`pulls()` in `tex_arm.py`). **Glove:** the ribs run straight and even.
- **Glove in the rifle** (`check.mjs --step .1`, more than 5 mm): outside the hold under the fore-end after 76.3 s it is only short moments on the way, at most 1.1 cm (48.4, 49.3, 66.9, 68.0, 99.4 s). From 76.3 s on the left palm is 6 mm in the magazine, on the side nobody sees.
- **Weak in round 7:** the left upper arm at 28.5 s is still the smoothest piece of cloth; at 98.4 s only a little brass is seen, because the scope is in the way; the right wrist at 67.3 s is still bent 49 degrees back; the two fingers at the lips are still large and simple; at 17.5 s the wrapped scope of the rifle in the snow sticks out under the right calf.
- Test copy of the scene: `tmp/w7/` (own shots, rig and glb links), films with `tmp/film.sh <name> <times>`.
- **Never** let `boltKnob` go through `C.hold` again: its spin search turned the hand into the stock.

**Round 5 (27 December, later): sleeves from a real drape.** The sleeve is no longer modelled fold by fold.
- `out/suit/build/simarm.py <R|L> <out.npz>` lays a wide, heavy cotton tube (39 cm round at the forearm, 46 cm at the upper arm) over an arm in its warm layer with the solver that dresses the legs, bends the arm twice, turns and pushes the cuff, and lets it fall. About 6 s. The chosen ones: right `SEED=8 PUSH=.012 SL=.08`, left `SEED=7 PUSH=.002 SL=.07`, both `CF=.40 CU=.465 CC=.345 BEND=2e-4`; results `out/suit/build/sleeve_{R,L}.npz`. `simsleeve.sh` and `foldset()` are the old way. `gathers()` still adds the small gathers at the cuff (`long=0`: no drawn folds on the forearm).
- Same new cloth recipe as the trousers (twill, paler and larger print, powder snow, dirt in the creases and at the elbow). `TURN` in `tex_arm.py` makes the right arm lighter, because it always shows its shadow side.
- Glove (`tex_glove.py`): leather lighter and olive grey with rubbed edges, knit lower and sagging in uneven waves, more scuffs on the guard, much weaker white scratches at the heel of the hand.
- Proposal for the animation: `proposal/round5.patch` (see the README there).

**Round 4 (27 December): one suit.** Sleeves and trousers now use the same cloth, `out/suit/build/cloth.py`: colours, print, weave, set-in creases, seams with puckers, snow with damp rims, shade of the folds.
- **Sleeve:** folds are modelled line by line (`out/suit/build/sleevecloth.py`), then settled as cotton on three nets of 4, 2.4 and 1.5 mm (`simsleeve.sh <name> <R|L> SEED=12`; the chosen results are `out/suit/build/sleeve_{R,L}.npz`). `geo_arm.py` reads them and adds crisp gathers behind the cuff (`sleevecloth.gathers`). The finger-shaped bulge at the elbow is gone.
- **Colour:** the dusk light is flat, so part of the shade of the folds is painted: openness to the sky (`cloth.skyopen`) and a slightly lighter side that looks up (`LIGHT` in `tex_arm.py`). The right arm always shows its shadow side, so it is painted a little lighter (`TURN`).
- **Cuff:** right one about 3 mm narrower on each side, uneven, a pleat beside the sewn end of the tab, pale grey velcro.
- **Glove:** leather about a quarter darker, ribs finer (1.3 to 1.5 mm) and flatter, fine creases across the finger joints.
- **Black dots along the outlines:** materials carry `extras.contact` now (glove .7, sleeve .5), as the legs already did.
- `sim_sleeve.py`, `crumple.py` and `drape.py` are no longer used for the sleeve. `geo_arm.py`, `ao.py`, `tex_arm.py` and `export.py` run with `scratchpad/legsvenv`, the glove still with `models/venv`. `hol` in `work/sleevefine_*.npz` is now openness to the sky (0..1), not a depth.
- Quick test: `sh out/suit/build/sleeves.sh 2048`, then `sh out/suit/build/film.sh <out.jpg> <times> 1280x720 2 out/hands/work/test.glb <legs.glb>` (real scene).

**Round 3 (after the judge: realism 6, match 6.5).** Everything below works with src/ as it is.
- **Left hand on the rifle, 76 to 104 s:** new `foreGrip`. The scene uses this one pose for five holds (left hand under the rifle at 43, 47, 67 and 78 s, right hand over it at 58 s) and picks the turn round the rifle by the ease of the arm. `build/scene/tune_fore2.mjs` looks for the one place and finger set that is right in all five, `nudge_fore.mjs` moves it a few degrees until the scene really picks the wanted turn. Thumb straight along the stock, palm on the magazine well, fingers under it.
- **Eyepiece, 82 to 87 s:** new `wipe`: three stretched fingers sweep over the glass, back of the hand to the camera, like hide.jpg.
- **Cigarette at the lips:** new `smokeLips`: the index finger lies across the bottom of the picture, the ember stands free above it.
- **`touch`:** middle, ring and little finger no longer go through the magazine pocket at 33 s; the same pose still pushes the round in at 98 s.
- **Arm 4 cm longer** (0.315 + 0.280 m): at 29.4 s the shoulder slides 2.9 cm instead of 6.8 cm and the sleeve is not pulled into a tube any more.
- **Sleeve:** new cloth simulations with slanting folds (twisted cuff, more cloth in the forearm), broad folds on top (`crumple.py: folds`), shade in the hollows, clear grey-white patches, rough velcro, narrower and uneven cuff, no white line behind it. The upper end goes round the shoulder and closes at the back, so he never sees an open tube.
- **Glove:** charcoal instead of brown, smooth panel with a curved double seam on the ball of the thumb, twice as coarse ribs, a seam along the free side of index and little finger, more scratches and dust, duller leather on the inside of the fingers; what one sees through the slit lies in shadow.
- Tools: `build/scene/quick.py` makes a picture of any moment of the real scene in about 3 seconds without the browser; `build/view3.py` shows the glove from three sides; `tune_touch.mjs`, `lab`-style check of the choices is printed by `nudge_fore.mjs`.
- `proposal/roll.patch` is still needed for 28.2 to 29.1 s (see its README).

**Round 2 (after the judge: realism 6, match 6.5)**
- Holds are now fitted on the real rifle, tin, scope, bolt and canvas in the real scene, not on boxes. `build/scene/` runs the opening without a picture (`world.mjs`), knows how deep any point is inside the rifle (`solid.mjs`) and moves hand and fingers until the skin lies on the thing (`fit*.mjs`). The results are in `build/scene/fitted.json`; `install.mjs` writes them over `work/poses.json`.
- New poses: rifleGrip, boltKnob, tinHold, wipe, screwGrip, foreGrip. hook, touch and ease now come from here too (they win over the ones in opening.js). Extra poses that only the proposal uses: foreLift, foreOver, foreUnder, legPull, stockHold, strapPinch, rollPush, smooth, magRest.
- **`proposal/` holds a patch for src/ (not applied, read its README).** Without it the left hand at 67 s and from 76 s only touches the rifle with thumb and finger tips, the hand floats over the canvas at 29 to 34 s, the breath still lies over the wrist at 5 s, and hands still pass through the rifle on the way between two holds.
- Check: `node build/scene/check.mjs --step .1` (add `--src <folder>` for changed scene files). It counts frames (every 0.1 s from 41 to 106 s) in which a finger bone or the palm is inside the rifle. Now: 341 of 651 with src/ as it is, 17 of 651 with the proposal (550 of 651 before the last fit of grip and bolt).
- Glove: near black leather with soft shine, light scratches, grey-olive stitches, less blue in the knit, snow crumbs on thumb, fingertips and seams, clean inside of the curled fingers.
- Sleeve: new cloth simulation with thinner and softer cloth: small irregular creases and flat areas instead of parallel tubes; seam, dirt, frost at the cuff. The bare wrist is thinner deep in the sleeve, so it does not come through at a sharp elbow.

**Round 1**
- Sleeve: new cloth simulation (`cloth.c`: stiff cotton, cloth touches itself, laid in folds at a bent elbow). The game mesh is lighter than the simulation; the lost folds are in the normal map. One off-white tone, two soft greys, weave, dirt in the folds and on the hems.
- Glove: new mesh with extra loops at every joint and real leather folds inside the joints; knuckle shell set into the leather with a double stitch round it; four finger pads, ribbed panels, leather finger caps with cross seams, thumb cap, ribbed back that is bunched above the strap, narrow strap with a round end, open slit with a thick edge. The seams are drawn after `ref-gear`.
- Cuff: narrower, forearm goes on deep inside, inside darkened, so the open wrist is closed for the camera.
- Colours: worn grey-brown palm, steel watch case with bright edges, no glitter (steep fine detail goes into the roughness), frost as small grains on seams, thumb and index.
- Poses: all solved again on the new glove. `cigHold` follows `open1-smoke`; `roundPinch` holds the cartridge near its base; the lighter in `lighterCup` stands upright.

**Made from**
- Glove: base shape from "Military gloves" by Karnaval (CC BY 4.0). Shell, pads, strap, loop, slit, seams and all colours are ours. Leather and cloth grain are Poly Haven scans (CC0).
- Sleeve: own cloth simulation, then own cuff band, velcro strip and closing tab. The snow pattern is painted by `tex_arm.py` with `out/suit/build/cloth.py`, so there is no copied pattern.
- Watch: built from scratch in `geo_arm.py`. No brand, only bezel numbers and a date.
- models/dl/gloves-bobeer was only looked at for comparison. Nothing from it is in the file.

**Rebuild everything:** `sh out/hands/build/build.sh` (`SIM=1` also repeats the cloth). Finger poses only: `solve_all.sh`, then `node build/scene/install.mjs` (puts the fitted poses back), `clips.py`, `props_glb.py`, `export.py`. Check the pose tool: `test_pose.py`. Fast preview without the browser: `pvfp.py out.png cigHold wipe`. Real pictures: `fpheld.sh out.png cigHold:-13`, close views: `shots.sh`.

**Size.** 256,328 triangles for both arms (glove 61,954 each, sleeve 54,606 each, wrist 4,704 each, watch 13,288, watch glass 512). hands.glb is 11.82 MB: glove and sleeve textures 4096, wrist and watch 2048, geometry packed with meshopt (EXT_meshopt_compression, so the loader needs the meshopt decoder), textures WebP. `build/meshopt_encoder.mjs` is meshoptimizer 1.3 (MIT) and is only used for building.

**Contact.** `poses.py` bends the fingers against simple shapes of the right size until the glove skin lies on them. `clips.json` lists the nearest distance per finger in millimetres (`near`; negative = pressed in). The deepest is the thumb on the 45 mm tube, 0.66 mm. Real props of another size need `pose.close_on` again.

**Trap.** `tex_glove.py 4096` needs about 5 GB and `tex_arm.py 4096` about 4 GB; the system can kill them without a Python error. Run them one at a time and look at the time stamps of `work/tex_*.png`.

**Still weak**
- 28.2 to 29.1 s: the hand is still sunk into the rolled canvas as long as src/shots/3-roll.js places it there (`proposal/roll.patch`).
- `foreGrip` is a compromise of five holds: at 43, 47 and 67 s the thumb touches the rifle, but the palm stays 3 to 4 cm under it; at 52 to 66 s ring and little finger of the right hand go into the handguard on the side one does not see. Lying down, the strap of the watch faces the camera, not the dial.
- On the way between two holds: see round 7 above.
- The sleeve is one cloth shape that follows the bones. The folds move with the elbow but do not form anew.
- When he puts the radio down (69 to 70.3 s) one looks down on both shoulders; there is no jacket body between them.
- From 66.8 to 67.3 s the right wrist is bent 55 degrees sideways, at 36.5 s and 41 to 42 s it is a little beyond its limit.
- Edges against the snow are a little ragged at dpr 1; the rifle shows the same, it comes from the picture finishing, not from the model.
- `build.sh`: every step was run by hand, never from start to end in one go.
