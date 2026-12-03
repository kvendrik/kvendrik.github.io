# The found knife: work in progress

## Round 4 (open): the user's notes on round 3
The user: "the knife sequence looks a lot better than what we had. some notes:
* when the player picks it up the left hand disappears in the floor
* the player then holds the knife with the back of his hand visible. this is a very weird position to hold this in. if you hold a knife you usually hold it with the open part of the hand towards you
* inspecting it is a good animation but it should work from the idea that the open part of the hand is towards you first. you rotate your hand at the wrist to see the other side of the knife
* putting it away doesn't need to show the entire arm and should work from the starting point of the open part of the hand being towards you. when you put something you're holding away you usually just move your arm downwards. in the animation you seem to home it up first"

So: the left hand stays above the floor; carry palm toward the eye; inspect by turning the wrist from there; stow by lowering the arm, with no lift first and no whole arm in view.

**Round 3, measured** (keep these when reworking): fingers sink into the handle at most 4 mm while carrying (3.4 mm on the floor pickup, 6.9 mm only for a moment while closing); the steadying left hand touches by 1.8 mm; the nearest geometry stays at least 0.14 m from the eye every frame; the motion looks the same at 60, 30, 20 and 10 fps (it was unstable at 20 before the fix).

## Round 4 (knife worker): held palm toward you, turned at the wrist, put away straight down
The user: "looks a lot better than what we had", with four notes, and what changed for each:
1. "the left hand disappears in the floor": the planted fingertips sank 14.5 mm as the eye came down (the reach was solved
   against last frame's camera). Now a floor clamp (hands.js `floorClamp`) lifts a hand whose lowest skin point (500
   vertices skinned on the CPU) is below the floor, checked where the camera will be this frame (`predictGroup`). Checking
   also showed the right hand's grab was 35-40 mm into the stone, with the fingers wrapped under a knife that lies on its
   flat. The floor grip is now a pinch from above: the palm is clear of the handle and the fingertips go down its sides
   (`KGRIP.floor`, `kPinch`, fitted by search). The fingers close round it as it lifts and slides into the palm
   (regrip 2.0-2.35 s). Lowest skin over the whole sequence: +0.5 mm for both hands.
2. "the back of his hand visible": the carry is now palm toward the eye (supinated), fingers wrapped round the handle,
   blade up and out (`KPOSE.carry`, `PALM`). Palm-to-eye 0.97-1.0 on carrying, rising and looking.
3. "rotate your hand at the wrist": the look starts from that palm-toward-you pose (one face, thumb along the spine).
   It then turns over with `twist()`, a pure roll about the forearm's own axis (the anchor's last YXZ angle), so the
   forearm's line and the wrist's place stay put. It turns 2.9 rad, which ends with the back of the hand toward him and
   the other face showing (palm-to-eye -0.9). The grip stays closed through the turn: the thumb's stroke happens before
   it.
4. "you seem to home it up first": the put-away starts from the carry (the look returns there first) and goes straight
   down, 0.2 m below the carry, out of the bottom of the frame. No lift, and only the hand and cuff show.

Checks (knifeseq/node: a Node-only harness running the real hands.js and the knife, numbers without a browser):
- floor: no skin below it;
- grip: at most 4.4 mm skin into the handle, during the regrip; the carry is 4 mm;
- left support: 2 mm;
- thumb and finger joints never hyperextended (the lowest flexion is +0.02 rad);
- near plane: on-screen geometry at least 0.13 m from the eye.

The user: "completely trash right now. you have the right idea but the execution is so bad."

### What sells it in shipped games (studied before rebuilding), and what this does
1. **Weight in the camera** (Firewatch, Tarkov, Hunt): the head moves with the body. Here a breath-in rise, a step in and a squat with a dip below and a settle (`camY`, `camZ`), a roll onto the stepping leg (`roll`), a dip as the knife's weight is felt, and the same dip-and-settle standing up.
2. **The view frames the action** (TLOU, Firewatch pickups): the object sits in the lower half, the shoulder below the frame, so only a forearm's length of arm shows. Here the head looks a little above the knife (`lookBias`) and the eye ends 0.28 m behind it (the step scales with how far it lies).
3. **Anticipation and overlap**: a breath and a small rise before the squat; the fingers open before the hand arrives and close one after another (`fd`); the arm leads, the wrist and fingers follow; the camera eases after the body.
4. **The off-hand steadies** (Tarkov's two-handed checks, Alyx): the left fingertips go to the floor as he lands and push off as he rises; in the look-over the left hand comes up under the blade for one beat.
5. **Contact that holds** (Alyx): every contact is solved from where the thing is, every frame: the grip from the knife on the floor, the left fingertips from the floor, the left hand from the knife in the right. Grips fitted by a vertex-inside-the-handle search.
6. **Show both faces, the spine and the edge** (Tarkov, Hunt inspects): one face, a roll to the spine, the other face, the edge tipped to the light; the flats face the eye (they faced the ceiling before).
7. **A thumb test**: the right thumb along the spine; the left thumb brushed twice over the edge.
8. **Holds**: each presentation holds 0.4–0.8 s, the pommel's carved head longest; keys pass through with a monotone cubic so motion only stops where a hold is meant.
9. **Ease-in/out with a small overshoot**: smooth key curves into lightly underdamped springs (arm zeta 0.6), stiffer camera springs so the authored curves land.
10. **The put-away**: lowered point-down, a glance toward the hip, slid down out of the frame with cloth sounds, one pat, the hand falls away; the sleeves' cut ends never show (approaches come in along the forearm's own line; both sleeves extend when the arm reaches far).


Model: "Shabby Knife" by Hesoyam (sketchfab.com/soup110), CC BY 4.0. Credited in `src/ours/knife.js`, in the workshop's Knife section and in its footer.

## Round 2: "doesn't work at all" — what was wrong, what changed
The published build was tested from a fresh load, the way a person would use it: WebGL 2 headless, and a WebGPU run (headless
SwiftShader WebGPU can't draw frames here, nor can the build from before the knife, so WebGPU could only be checked by
counting the shaders' limits: the knife uses 9 varyings and 4 samplers, the sleeve extension 5 and 2).
- **"Crouch and pick it up" from the default view** ("Standing in the hall", 10 m from the knife) crouched and sent
  the hand reaching at the far knife. Now every knife action first moves to "Where the knife lies" (the pickup needs the
  knife within reach; the others need a first-person view). Separately, `hands.js` lays the knife 0.8 m ahead of the
  player if a pickup starts with it out of reach (more than 1.4 m along the floor), so the API works anywhere.
- **From "Up close"** (not first person) every knife button was greyed out with no explanation. They're always enabled
  now (once the knife has loaded) and go to the knife view first. "Up close" puts the knife back on the floor, so there is
  something to see.
- **Switching views during the crouch** left the applied camera offset stale, which could shift the camera for good.
  `handsRig` now starts the offset again whenever the camera jumps (a new view).
- **The look-over** played low in the lower-right corner. Its placements were raised into the middle of the view.
- **The reach's sleeve extension** is darker and less tapered.
- The workshop wouldn't load at all on the current source ("Group is not defined": `workshop.tsx` used
  `Group`/`Section` from `ours/wsSection.tsx` without importing them). One import line was added.
- **Sounds** are now in place (below).
Checked: every view, action, toggle and pose; the knife moves into the hand and back; the camera offsets return to 0; no
console errors; all 14 knife sounds load; the hall's views and other hand actions still work afterwards.
`tools/regress.js workshop`: 9/9.

## Done
- `ws/models/knife.gltf.json` (2.8 MB): one glTF JSON with its buffer embedded as a data URI, textures at 1k (base colour and metal/roughness as JPEG, normal map as PNG). Made by `../knife/src/convert.py` from the uploaded GLB.
- `src/ours/knife.js`: `createKnife(THREE, gltf, TSL)` scales the knife to 0.28 m (an M9-style bayonet with a ring guard and a round rubber grip). Knife space: origin mid-grip, +Y toward the tip, +Z toward the edge. The rust material is a TSL `MeshStandardNodeMaterial` on top of the scan's maps:
  - rust freckles that grow into patches (object-space fbm plus Worley noise), heavier at the spine, by the guard, on the pommel and guard, lighter at the edge;
  - darker flaking at patch rims and on convex corners, pitting, and a brown bloom on the steel;
  - dull grey steel with a brighter honed edge line;
  - a grimy grip with dust in the crevices;
  - derivative bump layered over the normal map;
  - a fake room reflection (`envNode`), because the hall has no environment map.
  - It casts no shadow-map shadow (the hall draws its sun shadow once), so hands.js draws a soft contact shadow on the floor instead.
- `src/ours/hands.js`:
  - New sequences `knifePickup` (3.2 s) and `knifeInspect` (5.3 s), with beat tables `PICKUP_BEATS` and `INSPECT_BEATS` (also on `api.knifeBeats`).
  - New shapes: `knife` (fitted to the scanned hand by a contact search), `kLoose`, `kOpen`, `kPinch`, `kThumb0`, `kThumb1`.
  - A carry live state, with walk bob, look lag and wrist sway.
  - 13 debug poses (`knife-*`).
  - `setDebugPose(name, snap)`: `snap` jumps straight to the pose instead of easing (for stills and checks).
  - Camera offsets: `cameraHeightOffset` (down to -0.85 m) and `cameraForwardOffset` (a 0.24 m lean). The pitch looks down at the knife using `ctx.pitch`.
  - `api.knife`: `{ object, place(pos, yaw), reset(), take(), held, inHand }`.
  - `api.onStep(side, { knife })` fires at each footfall.
  - `ctx.knife`: true carries the knife, false lowers it out of view.
  - Arm placements are solved from where the knife must be: `solveArm` and `armFor`. The reach over the floor is re-solved every frame from where the knife lies.
  - The right sleeve is lengthened while the arm reaches far out.
  - The coordinator's `stop()` is kept.
- `src/ours/handsRig.tsx` (additions only):
  - `<Hands knife />` loads the knife.
  - `handsCtl.knifeInput.knife`, `playKnifePickup()`, `playKnifeInspect()`, `heightOffset`, `forwardOffset`.
  - With `fromCamera`, it applies the height and forward offsets to the camera and to the orbit point.
  - It passes `ctx.pitch`.
- `src/ours/moments.ts`: `KNIFE_SFX` (empty), `knifePickupSound`, `knifeInspectSound`, `knifeStepSound` (a no-op).
- `src/workshop.tsx`, Knife section behind `KNIFE_ON`:
  - views "Where the knife lies" and "Up close";
  - buttons: crouch and pick it up, look it over, put it back;
  - toggles: carrying, walking;
  - a pose list.
  - The knife lies at (2.0, 0, -3.3) on clear paving. The headless checks reach it as `window.__handsCtl`.

## Left
- Sounds: done (below). Not yet heard by a person: check the knee crack and the edge ring in particular.
- Look-over: the thumb doesn't reach the spine (`kThumb0` and `kThumb1` need tuning). Check the turns between the A, B and C placements play smoothly.
- Carry: the blade could point further down. Check it in the hall at 70° fov.
- Pickup: check it in the hall itself; it has only been checked in the lab. The lengthened sleeve reads as a plain cone, so tone it darker and thinner. The floor grip (`KGRIP.floor`) hasn't had a contact fit.
- Material: check it in the hall's sun. The rust may still be too orange.
- Near-plane check (no vertex closer than 0.06 m): the knife's nearest point was 0.29 m or more in every pose tested. The hand mesh hasn't been checked.
- Remove the scratch labs `src/knifelab.ts` and `src/knifelab2.ts` (not imported by either build) once done. Their pages are in `../knife/lab*`.

## Files
- New: `src/ours/knife.js`, `ws/models/knife.gltf.json` and `ws/sounds/knife/` (15 files with the credits; upload with the workshop), this file, `src/knifelab.ts` and `src/knifelab2.ts` (scratch).
- Changed: `src/ours/hands.js`, `src/ours/handsRig.tsx`, `src/ours/moments.ts`, `src/workshop.tsx`.
- Scratch tools, tests and screenshots: `../knife/` (src, tests, shots, lab, lab2).

## Sounds (ws/sounds/knife/, 14 files, about 120 KB; full credits in CREDITS-knife.txt; all Freesound, CC0)
Cut, high/low-passed, faded and levelled (each cut's loudest 100 ms at -22 dBFS RMS) by `../knife/src/cut_knife.py`.
Each is placed in `moments.ts` KNIFE_SFX so its own peak lands on its beat.
- **Pickup:** breath in (569568 ValentinPetiteau) 0.30 · jacket (128233 trettfilms) 0.80 · knee crack (387897 bajko)
  0.98 · blade on gritty stone (321488 dslrguide) 1.62 · knife taken off the floor (489756 ShadowSilhouette) 1.74 ·
  rusty tick (743260 qubodup) 1.80 · breath out (569568) 2.08 · rubber grip settling (119852 kbnevel) 2.68.
- **Inspect:** grip creak (119852) 0.75 · sleeve turn (128233) 1.55 · edge ring, the tail of "knife cling" with its
  strike cut off (178079 sgarrison2127) 2.80 · thumb over rust (627523 nellylongarms) 3.25 · weigh drop and bounce
  (669712 vestibule-door) 4.15 and 4.42 · grip settles (119852) 4.75.
- **Carry:** about one footfall in seven, a faint rusty tick or grip squeak (hands' onStep, while carrying).
- **Mix check** (`../knife/src/mix.py`, dry, mono):
  - pickup: peaks at -18.6 dBFS, loudest 400 ms at -34.9 dBFS RMS;
  - inspect: peaks at -21.4, loudest 400 ms at -37.6;
  - against: a footstep at game level peaks at -17.2, the "Oh… oh." voice line at 0.5 is -30.4 RMS, the portal hum -18.8;
  - so it sits under the voice and the portal, about a footstep's level, with no clipping.
