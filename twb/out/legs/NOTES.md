# His own body: legs, boots, lower jacket (version 7, 27 December)

## Version 7: knees up, feet flat (BLOCKING.md), and light enough for a telephone
- **Pose:** exactly the joints of `C.SEAT` in `src/shots/0-places.js` (`HIP`, `KNEE`, `ANK` in `build/body.py`; there y forward, z up). Boots flat, toes a little outwards, soles pressed in.
- **Knee in the pattern:** with the knee bent this far the cloth rides up; the top of the knee is at pattern height .66 m (`KY` in `sculpt5.py` and `paint7.py`), not .745 as before. Seams, pocket, snow and pull lines belong to that number.
- **No more skins:** he sits still; only the jacket breathes, as one piece on `jacketJoint` (clip `breathe`, 4 s). Joint nodes and the empties `kneeR` and `lap` are still there as plain nodes.
- **Few triangles, detail in the picture:** `vis7.py` finds what he can ever see from 26 places of the eye, `mesh7.py` gives those parts a large place in one 2048 picture and takes triangles away (meshoptimizer), `ao7.py` bakes the sky light, `paint7.py` paints colour and bakes folds, seams and snow of the 2.5 mm cloth into the normal picture (exactly the way three.js reads it without tangents), `glb7.py` writes the file.
- **Build again:** `sh build/q7.sh <drape> <name>` puts all steps in the queue of `tools/heavy.sh` (cloth and light, paint and glb, pictures in the game); `sh build/go7.sh <drape.npz> <out.glb> [steps dsvmapg] [1|2]` does it directly. New drape: `sh build/simv.sh <name> "0 1" VAR=...`. The cut that belongs to the drape is in `build/env7.sh`.
- **Quick look without a browser (20 s):** `python look8.py out.png BC .75` = same light picture, sun and tone curve as `src/look.js`, no cast shadows. `look7.py` = grey cloth.
- `radii.py` measures how thick the clothed leg is round the lines of `C.SEAT`.

(Below: version 6 and older. Numbers and steps there belong to the old pose.)

Files: `legs.glb` (model, the same file is in `assets/opening/`), `snowpress.png` + `snowpress.json` (print in the snow, not used by the scene), `credits.json`, `build/` (scripts), `shots/`, `old/` (versions 1 and 2 with their scripts and pictures).

## Use it
- Origin = the spot where he sits, snow at height 0, eye at (0, 0.80, 0), he looks to -z. Load with the meshopt decoder (`gltf()` in `src/look.js`).
- Meshes: `trousers`, `jacket`, `bootR`, `bootL`, `laces`, `crumbs` (loose snow grains on cloth, boots and ground), `snowrim` (see-through net over the snow of the place: soft shadow of legs and boots plus a low pushed-up rim round each boot; heights from `P.height`, stored in `build/data/ground.npy`).
- Joints: `body` > `hipR/kneeRjoint/ankleR`, `hipL/kneeLjoint/ankleL`, `jacketJoint`. The rest pose is the sitting pose; keep turns under about 4 degrees.
- Clip `breathe`, 4 s, loops. Empties: `kneeR` (top of the right knee), `lap`.
- Every material carries `extras.contact` (0..1). `look.js` reads it as `userData.contact`: how much contact shadow the material takes. Trousers 0.55: that took the black out of the folds and the row of dark pixels off the outline.

## What changed in version 6 (27 December, round 7)
- **Folds:** `sharp()` in `sculpt5.py` redraws every fold of the shin with a narrow edge and hollow sides; more thin lines from the corners of the knee. `tex.py` adds pull lines round the knee and paints their light and shade (`CL.pull`).
- **Cloth:** quiet plain weave of .36 mm instead of the twill that looked like corduroy, grey blotches that can be seen, warmer and greyer than snow (`BASE`, `GREY1/2`, `GRIME` in `cloth.py`).
- **Snow on the knee:** broken into clumps and grains instead of one crust (`snowcloth.py`).
- **Boots in the snow:** the rim (`snowrim`) is wide, uneven and neutral grey, without the row of beads; crumbs of very different sizes, 230 on the right and 150 on the left. The materials of boots and laces are called "... with snow": `src/contact.js` leaves everything with "snow" in its name out of its blue shade, and that shade was the blue hole in front of the toe. Keep the name.
- Only the paint again: `ONLY=FRl,FLl,FRu,FLu python tex.py trousers`, then `sh all.sh ../tmp/x.glb x`.

## What changed in version 5 (27 December, later): the folds are the simulation
- **Why the cloth looked like melted wax:** extra creases were grown into the cloth and pulled folds were drawn on top (`CREASES`, `SCULPT`, stars and crinkles of `sculpt.py`). All of that is off now. A stiffer cotton (`BEND=3e-4`), less spare width (`SLIM=.95`, `SHORT=.82`, `NZ=.3`) falls into a few long folds by itself. `sculpt5.py` only adds what a 5 mm net cannot carry: seam puckers, pockets, thin set-in creases behind the knee and above the hem, a hem with thickness that stands off the boot, one round kneecap.
- **Pose:** right knee 1.4 cm higher, foot further out, and the calf drapes over the rifle that lies there (`GUN` in `body.py`), so rifle and leg no longer run through each other. Left knee as high as before, foot 4 cm further away. Higher knees as in open2-tin need other arm paths: with the present ones the smoking hand would go 8 to 11 cm into the right knee at 17.5 s and 24 to 27.9 s.
- **Cloth recipe** (`out/suit/build/cloth.py`, shared with the sleeves): twill instead of plain weave (threads .62 mm, ribs 1.3 mm), paler and larger print with worn edges, powder snow with a few real clumps on the knee seams.
- Boots: lighter laces, snow packed on the welt and between the laces.
- `SIM=1 sh build/build.sh` repeats all of it. The drape is `build/drape-5mm.npz`.
- `snowpress.png` is made again for the new feet. The snow of the place still has the print of version 4 (left foot 4 cm nearer); it takes the new one at its next build.

## What changed in version 4 (27 December): one suit
- **Cloth:** `tex.py` paints with the shared recipe `out/suit/build/cloth.py` (same colours, print, weave, creases, seams, snow as the sleeves). The brushed-fur yarn, the frost film and the painted weave streaks are gone. `SKY` makes the legs 20 % darker and a little cooler, because they lie open under the sky and the arms do not.
- **Folds:** `sculpt.stars()` adds sharp fans out of the hollow of the knee and from the crotch, gathers over the hem and broken rings above the boot. `shaded()` paints their shade the same way as on the sleeves.
- **Weave tile** in the occlusion slot: plain weave of 40 threads on 36 mm.
- **Snow net:** the heights of the place had changed by up to 12 mm since `data/ground.npy` was made, so snow came through the net in shreds. That was the broken dotted outline ahead of the left toe. Heights are fresh and the net lies 6 mm above the snow round the boots (`lift`). **Run `ground.mjs`, `ground.py` and `sh all.sh ../tmp/new.glb x` again whenever the snow of the place changes.**
- **Boots:** new mesh `laces` (`laces.py`): round laces through eyelets, knot, loops and loose ends. Leather darker olive-brown, toe more scuffed, tread of the sole edge deeper.

## What changed in version 3
- Cloth: trouser legs cut 13 cm shorter (`LEN` in `pattern.py`), so they no longer lie in thick rolls. New simulation: tight over the knee, long uneven folds from the knee down.
- Pose: right knee 3.6 cm higher (foot 5 cm closer), left leg unchanged because the canvas roll lies behind it.
- Boots: scan recoloured dark brown, black rubber edge all round, laces, seams and two creases visible, stand 1 cm higher, snow only as grains.
- Snow on the cloth: one density field (`snowcloth.density`) drives painted frost, loose grains and a low granular heap. No patch has an outline.
- Colour: base and two greys of the print as on the sleeves (`out/hands/build/tex_arm.py`), darkened to the brightness of the sleeves in the scene; coarse yarn, flecks, soft shade in the hollows.

## What is built from what
- `body.py` own volumes and pose; `poselab.py`, `p1.py` test a pose against his arms (`data/arms.json`, from `arms.mjs`).
- `pattern.py`, `solver.py`, `sim.py` cloth simulation (he stands, sits down, settles; 1 cm, then 5 mm cloth). `sculpt.py` 2.5 mm cloth: seam puckers, pocket, set-in creases, hem drawn round the boot.
- `boots.py` scanned boot (CC BY, see credits). `tex.py` colour, normal, roughness. `ao.py` sky light bake in Blender. `assemble.py` writes the glb, `pack.mjs` compresses it.

## Rebuild
- `sh build/build.sh` does everything (about 5 minutes, run it in the background), `sh build/build.sh 4` starts at step 4 (1 cloth, 2 boots, 3 light bake, 4 paint, 5 glb, 6 snow print). The chosen drape is kept in `build/drape-5mm.npz`; `SIM=1 sh build/build.sh` simulates again.
- After a small change: `cd build; sh all.sh ../tmp/new.glb bt` (s sculpt, b boots, a light bake, t paint).
- If the snow of the place changes: `node out/legs/build/ground.mjs` from the open folder, then `ground.py` in `build/`.
- Needs in `tmp/`: `dl/lowa/lowa.glb` (`python3 -I build/fetch.py lowa=417531d1bfcd4fc39f9cedbc1c85963e`, then `python3 -I build/glbinfo.py tmp/dl/lowa/lowa.glb tmp/dl/lowa/tex`), `fab/snow_02-{Diffuse,nor_gl}.jpg` (Poly Haven 2k), `npm/` with @gltf-transform/{core,extensions,functions} and meshoptimizer. Python: `scratchpad/legsvenv`.
- Pictures in the scene with any legs file: `sh build/film.sh out/legs/legs.glb out/legs/shots/x.jpg 17.5,28 1280x720 2`. Grey pictures without the browser: `cd build; python sheet.py state2 x.png`. Share of the roll hidden by the legs: `build/hide.sh`, `build/hidden.py`.

## Numbers
- 7.35 MB, about 457,000 triangles, 14 pictures in 6 materials (version 6).
- Roll hidden by the legs (share of its visible picture area): 28 s 24 %, 28.5 s 23 %, 29 s 22 %, 29.5 s 6 %, 30 to 36 s 1 %, 50 s 16 %. Version 4: 20 % at 28 s, 0 % from 31 s, 16 % at 50 s.

## Still weak
- Version 6: the kneecap itself is still round and even; the knees were not raised (new simulation and new arm paths needed); a faint blue-grey patch is left in front of the left toe, it is in the ground of the place; the wrapped scope of the rifle in the snow sticks out under the right calf at 17.5 s.
- The left knee is not as high as in open2 to open4. Higher, or further in, it hides the roll or runs into the left hand as it is animated now.
- At about 27.0 s the left hand passes through the left thigh for a moment. That is in the animation.
- The side pocket is only seen at the picture edge.
- Behind the left knee (18 to 19 s, lower left) the cloth folds into a dark hollow with crowded seams.
- Crotch, waist strip and jacket are the old simple parts; the scene camera does not see them.
