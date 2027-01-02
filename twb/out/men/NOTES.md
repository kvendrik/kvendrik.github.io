# The men: models (men.glb)

## What is in the file
- Kinds: guardHood, guardHoodB..F, guardPack, garrow (used by the story), guardHat, guardScarf (not used). One skeleton per kind (100STYLE names), about 30 to 36 thousand triangles, garrow just under 60 thousand.
- Under every kind: `root` (bones), `body` (clothes, with morph targets) with child `body_gear` (straps, boots, gloves ...), `sling` (webbing of the slung rifle: show it only while the rifle is on his back).
- garrow: `mask`, `gogglesDown`, `gogglesUp`, `face` can be switched. His gloves are plain brown leather (other pictures than the guards).
- Empties: gripR, gripL, mouth, eyes; on the guards also `slung` under spine_03: place of the rifle flat on this man's back (origin = pistol grip, +z muzzle).
- Morph targets of `body`: elbowR, elbowL, kneeR, kneeL (0 = standing pose, 18 or 7 degrees; 1 = bent 98 or 95 degrees), sit (hips, 163 -> 90 degrees between pelvis and thigh). They hold the difference between plain skinning and a small cloth simulation. men.js sets them for every man from the bones (`folds()`), also for men that fall.js has taken over.
- Things: carbine, fieldGlasses, pot, lighterG, cigaretteG, drum.

## In src
- `src/men-fx.js` (made here): shade and prints on the snow, loose snow round the boots, breath, smoke, steam, flame. Order of painting: ground 0, loose snow 1.2, shade 1.5, men and their things 2. The shade is in the opaque list with its own blending, so it can never lie on a boot. A new thing that stands on the snow should have renderOrder 2 as well.
- `src/men.js`, small additions: `folds()` (morph targets), `strap()` (sling that hangs from a rifle in the hands), rifle on the back (two resting places, ends of the sling), FIST (single finger angles at the lighter), cigarette in the fingers.
- `out/motion/build/clips.py`, `lighter()`: head bent 27 degrees, right fist low, left hand beside the flame, the flame burns 6 s.

- The flame on the men is not a lamp of the scene: `FIRE` and `FISTS` in men.js (place, strength, the two fists that shade it), added in `dress()`. The lamp of men-fx.js only lights the things round them.
- `strap()`: the sling of a rifle in the hands is a short rope solver (18 steps, 26 pieces) that lies on chest, thighs and arms (CAPS). `FINE()`: small tiles with threads and creases over the pictures of clothes and gear.
- Morph `hoodFree` of garrow: 1 = hood without the dent of the goggles strap, set while `gogglesUp` is hidden.
- The loops of the carbine are at (0,-.041,-.292) and (0,.009,.415): carbine.py, bands.py (STOCK, FORE) and strap() must agree.

## Build
`sh build/all.sh` (35 s, needs only build/charts, out/hands, dl/). Pieces: hood3.py (sewn hood, brim, lining, cords, raised goggles; shape from hood2.py -> charts/hood2_0.npz: after `hood2.py sim 0` delete that file and run hood3.py), gloves2.py (Garrow's leather gloves), carbine.py (rifle, its picture of both sides, cloth strips), boots3.py (boots), gaits.py (gaiters, their straps), men.py (puts a man together, KINDS and LOOK = who wears what, dirt, seeds), bands.py (belts, slings, straps, cuffs, collar), pack2.py, boots2.py (old, only its noise is used), drape.py (cloth simulation -> charts/drape.npz, 70 s), glb.py + pack.mjs (export).
Quick looks without the browser: `look.py k=guardHood,garrow az=0,-90 h=1.95 [clip=Neutral_FW@80] [mode=clay] o=x.jpg`.
In the real picture: `sh build/run.sh name 4 640x640 "108:stove:.42:1.1 ..." "&garrow=331&both=1"` (scope) and `sh build/clip.sh name 4 600x600 lighter:garrow:14:-35:1.25:1.5 ...` (grey room, clip:kind:second:side:distance:height). Pictures land in shots/x/. `sh build/try.sh [clips] [things] [men]` builds into work/ without touching the real files; clip.sh shows work/ unless EXTRA is set (EXTRA= for the real ones).

## Round 7 (27 December)
- `src/men-shadow.js` (new, used by src/ledge.js): the real bodies are drawn once from the sun into a 2048 x 1024 picture (only the children `man_*` of the group `men`), two softnesses: 1.3 cm at the feet, 4.5 cm further away. `menShadow({scene,dir}) -> {node, shade(P)}`. In ledge.js it replaces the three staves per man; the shade on snow is one sky blue (`SHADE`), so the painted prints no longer shine through as pale blocks. Seen without the scope (fov over 9) it is drawn only every fourth picture.
- men-fx.js: the round dark pads under the men are gone, only a tight dark line at the boot is left. The soles stand 4.6 cm deep in loose snow, 1.2 cm on trodden snow (`sinkAt` in men.js), 3 cm on the roof.
- Goggles and mask are lit in `dress()` by their place in the picture `gear` (uv x .676 to .942, y .388 to .528 = lens; x 0 to .314, y .755 to .966 = knitted mask). If the layout of that picture changes, these four numbers must change too.
- The men differ by build (scale .955 to 1.045), scarf, radio and pack, not by hoods: story.json wants all of them with the hood up until the lighter burns, although ref-guards.jpg shows caps.
- Garrow: rig 1.36 times taller with pouches that stand out 2.6 cm (`KINDS` in build/men.py), face lit warmer and lighter.
- men.glb 9.97 MB (limit 10).
- Seen in the scope after the last change: Garrow's skin is light and weathered and his beard grey (`dress()` in men.js: mask by uv ellipse), lens deeper amber with a darker rim. The mug on the wall is `mug_on_wall` (men-stub.js).
