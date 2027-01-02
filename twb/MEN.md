# The men seen through the scope (read SPEC.md first; its rules on licences, brands, heavy.sh, memory and judging hold here too)

## What the owner asked for that matters here
- "Think hyper realism and the original MW2", "in a MW2 type setting", snowy mountains, one sniper alone.
- "Your target is limping, that's how you identify him." "The flag indicates the wind."
- The storyboard is the reference for the models: `ref/ref-guards.jpg`, `ref/ref-target.jpg`, `ref/limp.jpg`, `ref/hit.jpg`, `ref/cigarette.jpg`, and for the place `ref/scope-flag.jpg`, `ref/ref-station.jpg`. LOOK AT THEM FIRST, full size and cropped.
- Pass rate is 8, given by workers who did not build it.
- The whole story is in `story.json` (beats from 1:44 on are about these men). Where the pictures and story.json differ, story.json wins: on the terrace ALL men, Garrow too, wear the same white coat with the HOOD UP, dark knitted mask and goggles. Only the left leg tells who Garrow is. His face shows for the first time in the light of his lighter (then his goggles are up on the hood and the mask is pulled down, as in ref-target bottom right and cigarette.jpg).

## How they are seen
- From 280 to 300 m through a rifle scope: 4.3 degrees of view while searching (a man is about 90 pixels tall on a 1080 line screen, twice that on a 4K screen), 2.6 degrees when zoomed in. Garrow at the flag is seen at about 1.2 degrees: head to hips fills half the screen, like cigarette.jpg. Blue light before sunrise with warm lamps; later the sun reaches the terrace.
- At that size the outline, the folds, the way they stand and above all the MOVEMENT make them real. Stiff, floating, sliding or identical men are the first thing that gives a game away.

## One skeleton for everybody
The skeleton of the free motion capture library `https://huggingface.co/datasets/codepawl/100style-glb` (CC BY 4.0, credit "The 100STYLE Dataset - Ian Mason"; same skeleton in `codepawl/cmu-mocap-glb`, read each README for the credit): names root, pelvis, spine_01, thigh_l, ... Lists of clips: `/tmp/twb-extra/assets-research/100.jsonl` and `cmu.jsonl`; readmes in `/tmp/twb-extra/men/meta/`. Files: `https://huggingface.co/datasets/codepawl/100style-glb/resolve/main/<files.web>`. Clips found that fit: 100STYLE LimpLeft_FW ("Keep left leg straight and limp"), LimpLeft_ID, Neutral_FW/ID/TR1, Swat_FW/FR/ID (as if holding a rifle), Rushed_FR, Stiff_FW; CMU 80_28 (drinking and smoking), 111_36 and 113_26 (walk and carry), 111_37/113_27 (wave), 90_17 (slip), 13_26 (direct traffic, wave).
The rest pose, bone names, axes and lengths of that skeleton are the contract. Bone lengths may be scaled per man by at most 6 percent.
Download each library file once into `out/<your piece>/dl/`.

## Pieces
1. `out/men/` the models. 2. `out/motion/` the clips and `src/men.js`. 3. `out/fall/` and `src/fall.js`, `src/impact.js`.
Everyone writes only in their own folder and own src files. `src/ledge.js` and `src/look.js` belong to the place builder, everything else in `src/` to the main author: read, do not change. The place (terrace, station) is being improved at the same moment; use `P.points` (flag, door, lamp, stove, bay, terrace, ...) and `P.height` instead of fixed numbers, and expect points.nextcar, points.wreck to appear.

## Interfaces
- `out/men/men.glb`: one file, one skeleton per man node, nodes `guardHood` (hood up, mask, goggles), `guardHat` (hat, mask, goggles, hood down), `guardPack` (hood up with white pack), `guardScarf`, `garrow` (hood up). On garrow the parts `mask`, `gogglesDown`, `gogglesUp`, `face` can be switched on and off, so he can look exactly like guardHood or show his face. Loose props as own nodes: `carbine`, `fieldGlasses`, `pot`, `lighterG`, `cigaretteG`, `drum`. Empties on the skeleton: `gripR`, `gripL`, `mouth`, `eyes`. Guards 15 to 30 thousand triangles each, garrow at most 60 thousand. Whole file under 14 MB, textures WebP at most 2048 (garrow 4096).
- `out/motion/clips.glb` (the bare skeleton with named clips, compact) and `src/men.js`:
  `export async function men({scene, P, camera, sun})` returns `{list, add(o), update(t, dt), root}`; `add({kind, seed, at:[x,z] or path:[[x,z,stopSeconds?,clip?],...], face:[x,z], carbine:bool, ...})`. A man's pose must follow from the time t alone (the opening is rendered frame by frame, in any order), except after he is hit.
- `src/fall.js`: `export async function falls({P, scene})` returns `{hit(man, {bone, point, dir, speed}), update(dt)}`: takes a man over from his running animation, keeps his speed, and lets him go down with Rapier (`vendor/rapier/dist/rapier.mjs`, Apache-2.0).
- `src/impact.js`: `export function impacts({scene, P})` returns `{snow(point,normal), stone(point,normal), frost(point,normal), cloth(point,dir), update(t|dt)}`.
- `view/men.html` (motion builder makes it): the place with the men on the terrace through the scope, parameters t, fov, look=flag|door|terrace|stove|nextcar|x,y,z, only=<kind>, clip=<name>, close=1 (3 m away, studio light), hit=<time,bone>, nofx. It must work with `tools/shot.mjs` and `tools/film.mjs` like the other views (see view/opening.html for how window.READY / JPG are offered).
