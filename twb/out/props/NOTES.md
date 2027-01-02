# Props

`props.glb` 9.8 MB, metres, seven top nodes, all at the origin (so they overlap: use one at a time, `only=<name>` in the viewer).
`props_table.glb` is the same file with the objects set out side by side, only for looking at.

| node | origin | long axis (glTF) | size | triangles |
|---|---|---|---|---|
| cigarette | 22 mm from the mouth end, where the fingers hold it | ember to -z | 84.8 x 8 mm | 25,824 |
| stub | in the filter, 13 mm from its end | burnt end to -z | about 36 mm | 20,512 |
| lighter | centre of the body | up = +y | body 57 mm high closed | 3,546 |
| tin | middle of the underside | hinge at -z | 88 x 60 x 22 mm closed | 70,248 |
| radio | middle of the body; the underside is 73 mm below it, the snow about 61 mm | front faces +z | 59 x 40 x 122 mm + 107 mm antenna | 46,856 |
| roll | the point the animation puts at C.ROLL (the cloth reaches from x -0.525 to 0.375 and from 0.23 m on his side to 0.26 m away from him) | x = length | 0.90 x 0.49 m; closed bundle 0.13 m thick |
| cord | (child of radio, see below) | | about 1.4 m | |
| cartridge | middle of the case | tip to -z | 94 mm | 7,968 |

## How to use
- cigarette: children `paper`, `ember`, `ash`; set morph `burn` 0..1 on ALL of them together (paper has two primitives). 1 = 28 mm burnt. Glow = emissiveIntensity of material `ember` (2.4 at rest; raise on a drag).
- lighter: `lid` rotation identity = closed; the file stands open at 128 degrees. `wheel`, `hammer` turn on their own axes. `flame` is an empty node at the wick.
- tin: `lid` rotation identity = closed; the file stands open at 112 degrees. three.js renames the second `lid` to `lid_1`, so look it up under `tin`, not in the whole file. Old stubs: `tin_stub1..3`.
- radio: `led` (material `led`) can blink; the display glows faintly (emissive picture of material `radio`). `radio_snow` = crumbs on it. The old nodes `cable` and `earpiece` are gone; opening.js hides them by name if they exist, so nothing has to change there.
- roll: rest pose = open. Clip `rollOpen` (2.2 s) goes rolled -> open, from the left end (x -0.5) to the right; the first 0.4 s is the tie coming loose. Hold time 0 for the closed bundle.
- The roll must be played with its clip: morphs `flat_00..10` on `roll_canvas` take the drape out of the cloth while it is rolled, and the clip drives them together with the bones. Do not set the bones without them.
- Bones lie flat under `roll` (no parent chain): `near_00..35`, `far_00..35` along the two long edges (plus `b` half steps and the rows near2, near3, far2, far3), `tie_00..21`.
- `roll_suppressor` and `roll_magazine` are stand-ins that can be hidden when the rifle builder's own parts are put there. `round1..5` are bones; the visible rounds are their children `round*_mesh`, hide one to take it out.

## Tied to the scene (round 2, `build/ground.py`)
These parts are made for the exact places in the scene. `build/snow.npz` holds the heights of the snow and the matrices of the roll and of both radio places, read out of the running scene. If the place, C.ROLL, RADIO1 or R2 changes by more than a centimetre, read them again (`build/heights.sh`) and rebuild.
- `cord`: the coiled cable. Skinned to pairs of bones, `cord_radioNN` under `radio` and `cord_snowNN` under `roll` (the roll never moves), so the plug end follows the radio, the far end stays on the snow behind him and the coil stretches in between. It lies on the snow at both places of the radio (checked to within 5 mm of P.height). Its bones need 16-bit weights: do not lower quantizeWeight in pack.mjs, or the coil sinks into the snow at the second place. No clip and no code needed. In the viewer with `only=radio` its far part looks wrong, because there the radio is not at its place.
- `snow_radio1`, `snow_radio2` (children of `roll`): the pressed hollow and low bank of snow at the first and second place of the radio. Always visible; before the radio comes, the second one looks like a dent in the snow.
- The loose snow round the cloth (material `snow_loose` and clods in `snow_bits`) and the snow on it belong to `roll_canvas`; they are hidden inside the cloth while it is rolled up. The blue shade round the open cloth is painted into `snow_loose` and comes for the rest from src/contact.js.
- `bundle_shade` (child of `roll`): soft shade on the snow under the closed bundle. The clip `rollOpen` moves and narrows it with the bundle and sinks it 60 mm into the snow when the cloth lies.
- Test a new file in the scene without copying it: `PROPS=/abs/path/file.glb sh tools/heavy.sh node out/props/build/film.mjs "view/opening.html?nofade=1" out.jpg --t 27.9,33 --size 1280x720 --cols 2` (`SRC=/abs/a.js,...` does the same for files of src/).
- The radio body is modelled 5 mm deeper than its node says (`SINK` in radio.py), so that it stands in the snow and not on it.
- `for_src/round_hold.patch` (`patch -p0 src/shots/8-round.js < out/props/for_src/round_hold.patch`): a tested proposal for src/shots/8-round.js. The round is held near its base, in front of the scope, from 96.1 to 97.2 s, as in open5; without it the scope hides the tip at 97.2 s. Not applied. Test: `SRC=/abs/8-round.js` as above.
- `for_src/ember_light.patch`: a proposal for src/opening.js that softens the orange patch on the finger. Not applied.

## Made from
Everything is modelled and painted by the scripts in `build/`, except the lighter's shape (Poly Haven Vintage Lighter, CC0; its pattern and lettering are removed and the steel repainted). See credits.json. No brand names; the radio only has plain digits and symbols.

- Canvas (round 4): `drape3.py` makes the sheet, `drape2.py` now only the two pockets. `drape3.py` (numpy, 20 s, run after drape2.py) is an elastic plate that is pushed together by about 2 per cent and falls on the real, soft snow of snow.npz; contact works from one side only, so part of the cloth lies and part stands in low folds up to 2 cm; the corners curl. `canvas.py: crumple()` adds small creases to relief and light only. `drape2.clear()` keeps the pocket cloth outside the true shape of suppressor and magazine.
- Canvas (round 3, replaced for the sheet): `drape2.py` treats the sheet as a thin elastic plate on soft snow that is pushed together by a few per cent (numpy, about 13 s), so it buckles into broad folds while its edges stay nearly straight; the two pockets are rounded pouches with some cloth too much, wrinkled the same way over the gear. Its results are in work/drape2.npz. (`drape.py`, `cloth.py`'s solver and `rest.py` are the older versions; only sizes and small helpers of them are still used.)
- `canvas.py` paints it: a photographed weave (Rough Linen, CC0), dirt in folds and seams, and the light. `light.py` reads assets/sky/ledge_light.hdr and the sun of src/look.js into build/sky.npz; for every point of the cloth the painter works out how much of that light arrives (rounds, magazine and suppressor are taken out later, so the cloth under them is painted as if they were not there: `gear()` in roll.py) between pockets, gear and folds and paints the difference to what the browser computes by itself. If the light of the scene changes much, run `light.py` and rebuild.
- `roll.py` sews, adds puckers, stitches, snow and the contact shadow on the snow round the cloth, binds everything to the bones and writes the clip.
- Closed bundle: `rollform.py` winds the cloth round the gear in the middle and as an even spiral at the open ends; both unroll without slipping. `rolled()` in roll.py is its relief: sag, two strap grooves, folds that run away from them.

## Rebuild
`sh out/props/build/all.sh` (all) or `sh out/props/build/all.sh fast` (keeps the cloth simulation and Blender bakes, about 2 to 3 minutes). Pictures: `sh out/props/build/shots.sh`.
`build/check.html` prints nodes, sizes and triangles. `build/burntest.py` writes the cigarette half and fully burnt. `build/make.py roll` and then `build/poke.py 0 .1 .2` (or `GLB=work/props_raw.glb` before it, after a full make) lists everything that sticks out through the closed bundle (the points at x -160..-235, y about -80 and 150 are the buckle tabs, those at x -520 the ends of the ties: they belong outside. Frost patches listed are the ones on the outer side; bank and clods must be 0).

## Round 7 (27 December, second list of the judges)
The version before is in `../../old/round7/` (props.glb, props_table.glb, props_build/, props_drape2.npz).
- Sheet (`drape3.py`): flat and heavy with nine sharp fold lines instead of wavy folds. **`drape2.py all` overwrites the sheet: run `drape3.py` after it**, or use `drape2.py pockets`.
- Pockets (`cloth.py`, `drape2.py`): lower, soft pouches with slack and seam puckers. A third, flat pocket `sup0` lies under the full one. The full one is the new node `roll_pocket_full`, a child of `roll_suppressor`, so it disappears by itself when the scene hides `roll_suppressor` at 49.95 s.
- Rounds, magazine and suppressor lie about 5 mm further to the left than before, because the sheet pulls in less; the scene reads the place of the suppressor from the node.
- Edge: neutral bank and shade, more powder over the hem. Strap ends lie on the canvas with raised stitching.
- `bundle_shade` slides 74 mm forward and sinks 4.5 mm while the cloth opens; its trailing side came up through the flatter sheet as blue patches.
- Cigarette: narrow ember ring, flaky light ash, almost no seam. `shy()` turns the normals of ash and paper away from the small light in opening.js, which painted them orange.
- Cartridge: clean brass without the black stripe. Tin: two rolled hinges, real geometry.

## Still weak
- Closed bundle at 27.9 s: beside the thumb the canvas comes through the lower strap in one patch of a few centimetres (the version before had it too).
- The side of each pocket that is turned from the light is still quite dark and smooth.
- The light painted into the canvas is fixed. It is right for the open cloth in this scene; while the cloth unrolls, the shade of the folds is already on it (for about a second).
- The magazine pocket keeps its full shape if the magazine is ever taken out (it is not, in the opening).
- The relief of canvas, pockets and snow bank is fitted to the light and the snow heights of 27 December; the crease pattern of `crumple()` exists only in relief and paint, not in the outline.
- Size: 9.8 MB of the 10 MB allowed. pack.mjs now packs normals with 8 bits (meshopt FILTER); weights stay at 16 bits.
- Brass and tin: the reflections are partly painted, because the sky of the scene is too even to give them. They do not move with the light.
- Cigarette at 3.5 s: how the fingers cover the filter is decided by the pose smokeLips, and the orange spots on the glove by the small light in opening.js.
- Tin: that the fingers stand behind it and not against its sides is the pose tinHold.
- `snow_radio1/2`, the contact shadow and the cord fit the snow as it is in snow.npz. A changed ledge needs `build/heights.sh` and a rebuild.

## Round 8 (27 December, things and snow)
The version before is in `../../old/things/`.
- **Rebuild**: `sh out/props/build/run.sh OUT.glb [names]` (frozen copy of the scripts; with names only these top nodes are made new, `radio roll cartridge` always together because of shared pictures; about 2 to 3 minutes). It chains make.py, light_run.py (triangles down, lost form into the normal pictures), join.py, pack.mjs. `NOLIGHT=1` keeps the dense nets.
- **After the snow or the places of C.ROLL / C.RADIO1 / C.RADIO2 changed**: `heights.py` (1 s, reads assets/place/ledge.bin, no browser), `drape2.py pockets`, `drape3.py` (27 s), then run.sh. `over.py work/props_light.glb` tells whether snow pokes through anything, `lie.py` whether the cord lies on the canvas.
- **Quick pictures without a browser or a queue**: `soft.py out.jpg views.json a.glb[,b.glb]` (numpy, 3 to 8 s a picture; bones, morphs, clips, pictures, shadow; `world`:1/2 puts roll and radio at their places). `look.mjs` = the same views in the real page.
- Triangles: `light_spec.py` holds the budget per part. roll 69,811, radio 19,904, tin 13,578, cigarette 7,277, stub 4,750, lighter 3,546, cartridge 3,900, glasses 11,946.
- Rounds lie at the right end (local x .109 .136 .164 .191 .219), one strap, suppressor 44.8 x 203.2 mm like the one of the rifle, field glasses (`glasses_mesh.py`, `glasses.py`).
- `ground.py`: cord with the morph `second` (its course at the second place of the radio), hole of the ember `snow_burn`; no dent at the second place, it is on the canvas.
- Snow: `out/place/build/things.py` holds the bed, the seat and the boots, for picture and net alike; `snow.sh` makes both into work/snow2 without touching assets.
