# Rifle

`rifle.glb`: an invented bolt-action rifle after `ref/ref-gear.jpg`. Metres, muzzle along -z, y up, root at the middle of the top of the grip. No brand, model name, number or label anywhere. The mark on the receiver is an invented ring with a peak.

## Proposals for src/
`proposal/6-down.js` (LIFT, the bipod stands on its feet) is in the scene now, in the lead's own version. `proposal/look.js` (cleaner contact shadow, smoother edges) was never applied and is older than the present look.js: compare before using anything of it.

## Made of what
- Everything is modelled in `build/model.py` (kit in `build/lib.py`); outlines were read off the reference picture. No downloaded model or photo is in it.
- Paint, dark metals and the knob figures: `build/paint.py` (with `tex.c`, `texlib.py`). Most edges are clean; about one sixth of their length has lost the paint in ragged bands (`run`, `band`), plus roughly a hundred single flakes at worn places (`flakes`) and a few long scratches. On the side faces chips also lie where the reference picture has them: `build/wear.py` measures the worn places in `ref/ref-gear.jpg` and leaves a mask, no pixels of the picture end up in the file. There are no scattered specks any more: do not bring them back, they looked like mould.
- **Colour depends on the way a face looks** (`tops` for the paint, `tint` for the metal): in this scene the sides are lit by a blue sky and the tops mirror a warm horizon, and the picture finishing makes dark tones darker and more colourful. Black metal therefore needs a coat of about sRGB 70 to 90 to come out as graphite; darker or more metallic turns navy. Judge it in the scene, not in the studio light.
- Lens, frost on the rear glass: `build/glass.py`.
- Cloth on the scope: `build/cloth.py`. Wide strips wound at an angle, neighbours lean different ways (`SEG`: position, tilt, turn), thick rolled edges, folds askew, fine weave, hairy edges, loose threads, two torn ends with a strip of their own on the sheet (`PL`). After every change of cloth.py run frost.py again: the snow lies on the cloth.
- Snow on the scope: `build/frost.py`, a solid lumpy crust that sinks into the gauze where it thins out, plus loose crumbs. Also the two heaps for the feet of the bipod.
- Mesh compression: `build/pack.mjs` (EXT_meshopt_compression; the loader needs MeshoptDecoder, `gltf()` in src/look.js has it).
- Pictures of the scene with swapped files: `build/scene.mjs`.
- Nodes, empties, lens and clips: `build/export.py`.

## Rebuild
`sh build/build_all.sh` (Python with bpy, numpy, Pillow in `PY=`, gcc, node, and the npm package meshoptimizer in `MESHOPT=`). `SIZE=2048` gives a lighter file with softer paint.

## Good to know
- Rest pose is the reference pose: stock out, bipod folded, bolt closed, suppressor on, no scope caps.
- **The scope caps are hidden at rest** (`capFront`, `capRear`, `capMounts` have size 0), because the pictures have none. The clip `capsOpen` brings them in and runs closed -> open; hold a frame of it to keep them.
- **Snow is a layer of its own**: hide the nodes `frostScope` and `frostTurret` once he has wiped the scope, or for indoor shots.
- **Frost on the rear glass** (`frostGlass`, `frostGone`, children of `frostScope`; size 0 at rest). The clip `boltCycle` drives them, because it is the next clip that moves after the wiping: at time 0 `frostGlass` is there (rime at the rim, dark gaps in front of the white disc that `7-frost.js` wipes away), as soon as the bolt moves it is gone and `frostGone` covers what the wiping left at the rim. **In the game hide `frostScope`, otherwise the frost is back at frame 0 of every bolt cycle.** `glass.py` holds a copy of the wiping path of `7-frost.js`: change one, change the other.
- **stockFold starts half open (160 degrees since round 7, 146 before)**, because the scene holds its first frame at 44 s and the picture there must look like open3. `stockFoldFull` starts flat against the receiver. `STOCK0=180` before export.py gives the old clip. bipodOpen runs folded -> standing. Hold the last frame (clampWhenFinished).
- **No screen-space shadow on the rifle**: its materials carry `extras.contact` .02, which `finish()` in look.js reads as `userData.contact`. The shadows are baked into the occlusion maps. This is what took the dots away. A hand therefore throws no contact shadow on the rifle, only the rifle on the hand.
- `snowFootL`, `snowFootR` have size 0 until the clip `footSnow` (0.4 s) is played. They fit a barrel that points 14.5 degrees down.
- `suppressor` origin is the thread face: move it along -z and turn it to unscrew. The barrel now ends in a slotted brake, 66 mm long in front of that face; the suppressor slides over it (its bore is 14.3 mm in radius, the brake 13.25) and screws on behind it. So take it at least 7 cm forward along the barrel before it moves sideways.
- The empty `muzzle` is the end of the brake, 34 mm further forward than before.
- Extra nodes: `springL`, `springR` (moved by bipodOpen), `suppressorMuzzle` (muzzle when the suppressor is on; `muzzle` is the bare barrel), `gripForend`.
- The dark parts are tuned for both lights: low metalness for coated parts, so they do not turn navy under the blue sky.

## Look at it quickly
- Short of memory: `build/lean.py <size> <A|B>` runs paint.py unchanged but frees every array after its last use. Peak at 4096: A 4.3 GB, B 5.7 GB. Plain paint.py was killed twice at 4096 on the shared machine.
- `build/go.sh <name> C A B` rebuilds cloth, paint and metal at 2048 and takes scene crops (times in `T=`). Never pipe a build step into `head`: it kills the script before it saves.
- `PREV=x paint.py 2048 A` throws the painted texels on the screen as points (no renderer, half a minute): `work/x_A.jpg`.
- `sh build/try.sh <dir> <times>` exports work/ and takes pictures of the scene without the mountains (`Q=place=0`); `build/measure.py <dir>` prints the colour of metal and paint at fixed places.

- `build/metal.py <67.3.png> <97.2.png>`: colour of the dark parts at fixed places. Always judge the metal in the FULL scene: with `place=0` it looks different. The sky turns the sides navy and the horizon turns the tops brown, so in paint.py the sides lean warm and the tops lean cool (`tint`, `up_`).
- `build/scene_dbg.mjs`: like scene.mjs, also prints requests that fail.
- `build/pair.py <dir> <out.jpg>`: our pictures at 44.4, 67.3 and 97.2 s next to the storyboard. `build/see.py <out.png>`: what the camera at 97.2 s sees of the trigger, by ray casting, two seconds. `build/same.py old.glb new.glb`: names, rest poses and clips must stay the same.

## Changed on 27 December, after the judges' list
Paint wear new, black metals new, trigger blade larger with a slanted relief in the frame above it and the guard 3.5 mm lower, magazine 15.5 mm deeper with two pressed ribs, slotted muzzle brake, cloth wound anew, more snow on the upper turret, dark gaps in the rail. The version before is in `old4/`.

## Round 7 (27 December, second list of the judges)
The version before is in `../../old/round7/` (rifle.glb, rifle_build/, rifle_work/).
- Paint (`paint.py`): warmer and dirtier white, grey camouflage at about double contrast, grime round screws and in corners, cheek piece with scratches, rubbed zones and chips, fine nicks, chips with a light rim, inner shadow, dark brown primer and bright metal at rubbed places.
- Suppressor: one near-black matte steel whichever way it is turned (the tint by direction of the face was what made it blue in the hand and brown on the barrel). Barrel with darker flutes.
- Stock (`model.py: stock()`): larger window, thinner struts, deeper pockets, dark inner faces; the brown slot beside the butt pad is gone. `STOCK0` 160 in export.py, so the opening is seen at 44.4 s.
- Eyepiece (`glass.py`): frost runs out softly in the colour of the dark lens instead of a hard cut-out; the lens has a small curved picture of sky and horizon and several coating rings.

## Still weak
- About 254,000 triangles, 14.46 MB of the 16 MB allowed. Speed on a real graphics card was not measured.
- The short side rail on the handguard is black; the storyboard shows it in worn light grey.
- The receiver has no worn engraving like the unreadable one in the storyboard (left out on purpose: no text).
- The snow crust on the rings and the zoom ring is a thin patch with hard borders when seen from very near.
- At 42.4 s the half open stock still goes through his right thigh (looked at again in round 7: a piece of the butt pad shows through the trousers). It needs another path for the rifle or the leg, not another model.
- The white of the paint measures a little warmer than the storyboard at 97.2 s and a little cooler at 44.4 s: the light of the scene differs, one paint cannot match both exactly.
- The frost on the rear glass is still a cut-out layer (alphaMode MASK); only its colour fades, so the few single specks in the middle stay sharp from very near. The white disc under it comes from the scene.
- The chips have no real depth, only a relief in the normal map.
- The lens is a painted coated lens in a real ribbed tube, not a see-through scope.
