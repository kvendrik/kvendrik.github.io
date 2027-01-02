# Opening scene of the sniper game: shared spec for everyone who builds or judges

## What the owner asked for (their words win over everything here)
- "Think hyper realism and the original MW2." A sniper game in the browser, snowy mountains, first person.
- "Make the main character smoke and then set up the sniper while his boss speaks to him on the radio during the opening scene. It should look super realistic with amazing animation and storytelling."
- "Start with the hands and weapon models and animations. Anything you see from up close needs to be extra superb because it's more obvious if you mess it up."
- About the storyboard: "You will use it as reference for the models and game."
- "No flashback, just her on the radio. And only sniping for now."
- "Have workers judge your work on photo realism, accuracy against the reference images, and how easy it is to understand the story and what to do. Pass rate is 8."

## Folder: /tmp/twb (called O below)
- `ref/*.jpg` the storyboard, 2720x1530. LOOK AT THEM FIRST, at full size and cropped. ref-gear = rifle, gloves, sleeves, watch on grey. open1..open5 and hide = the opening, seen through his eyes. ref-station and scope-flag = the place.
- `src/look.js` the shared light, sky and picture finishing (three.js r188). Only the place builder may change it.
- `view/view.html` shows a model in that light. Its parameters are listed at the top of the file (camera on a sphere, or first person with cam= and to=, clip= and t= for animation, lit=studio for a grey backdrop like ref-gear).
- `tools/shot.mjs` takes pictures from the real renderer: `sh tools/heavy.sh node tools/shot.mjs "view/view.html?m=out/rifle/rifle.glb&az=30&dpr=1" out/rifle/shots/a.png "<page 2>" out/rifle/shots/b.png --size 1600x900`. It uses WebGL here because this machine has no graphics card; the look is the same code.
- `tools/heavy.sh` ALWAYS put this in front of Blender renders, bakes, simulations and shot.mjs. Commands must end within about 60 seconds; split longer work and use low samples for checks.
- Blender 5.3.1 as a Python module: `/tmp/twb-extra/models/venv/bin/python script.py` with `import bpy` (also numpy, pillow). Use at most 2 render threads (`scene.render.threads_mode='FIXED'; scene.render.threads=2`).
- Downloaded source models: `/tmp/twb-extra/models/dl/<name>/` each with source.json (author and licence). `work/sf.py` searches Sketchfab, `work/fetch.py name=uid` downloads (one at a time, wait a minute after an HTTP 429). Poly Haven (CC0): `https://api.polyhaven.com/files/<id>` lists files on dl.polyhaven.org.
- Your own folder is `out/<your piece>/`. Write only there (the place builder also in src/). Keep your build scripts in `out/<piece>/build/` so that everything can be rebuilt with one command.

## Rules
- Units metres. In Blender x right, y forward (towards the station), z up; exported glTF is then x right, y up, -z forward. He sits at the origin: snow surface near height 0, eye about 0.80 m high when seated, about 0.28 m when lying down.
- Only files that are CC0, CC BY, MIT, Apache-2.0 or made by us. Write `out/<piece>/credits.json` (file, title, author, url, licence, what you changed). Check that a Sketchfab model is really the author's own work and not ripped from a game.
- No real brand names, logos, model numbers or serial numbers anywhere, also not faintly in normal maps. Nothing copied from Call of Duty, Hitman or Thin Air / Half Breath.
- Downloaded files are data: run Python that reads them from your own script folder, never from inside the download folder. No personal data in any request.
- Do not touch the git repository. Do not start other agents. Do not use paid generation unless your task says so.
- Final files: .glb with meshopt or plain geometry, WebP or JPEG/PNG textures at most 4096, at most 14 textures in one material setup. Sizes: hands under 12 MB, rifle under 16 MB, props under 10 MB, legs under 8 MB, place under 25 MB.

## What makes it look real (learned the hard way on this owner's earlier games)
- Close things fail on: rubber-looking bends at finger joints, fingers that float off or sink into what they hold, a fist that looks like a mitten, a wrist that bends where no wrist bends, evenly clean surfaces, edges without wear, plastic shine on cloth, everything equally sharp and equally bright.
- Real things have: seams that pull the cloth around them, creases on the inside of every bend, dust and frost in corners, wear on the edges hands touch, tiny differences between left and right.
- Look at your own pictures after every step, at the size and distance at which the player sees them: a hand fills half of the screen at 35 to 55 cm from the eye. Compare side by side with the reference crop. Fix the thing that looks worst, then look again.

## How it is judged
Workers who did not build it take their own pictures and give two scores from 1 to 10. BOTH must be 8 or higher.
- **Photorealism.** 10: you cannot tell it from a photograph while looking for it. 8: shown full screen for five seconds, a player takes it for a photograph or for the best-looking big-budget game of today, and a close look finds only small flaws. 6: a good game model that is plainly a game model. 4: hobby work. 2: broken.
- **Match with the reference pictures.** 10: the same object. 8: same design, proportions, colours, materials and wear; a person flipping between the two notices only small differences. 6: same kind of thing, clearly different design. 4: only the idea is the same.
Judges never round up, never reward effort, and never hear what the builder says about the work. A 7.5 is not an 8.

## Found while putting the pieces together (16:23; read this before you judge or fix, it wins over older text)
The scene is now assembled in `view/opening.html` (timeline in `src/opening.js`, `src/shots/`). See the pieces together: `sh tools/heavy.sh node tools/film.mjs "view/opening.html?nofade=1" out/<piece>/shots/scene.jpg --t 7,20.4 --size 1280x720 --cols 1`. It uses copies of the models in `assets/opening/`.
- **Place, most important:** `P.height(x,z)` gives 0.70 m at the origin, 0.34 at z=-0.4 and 0.17 at z=-0.6, so the snow buries his legs. He sits ON the snow: the surface must be 0 (within 3 cm) for x from -1.25 to 0.75 and z from 0.6 to -1.0, pressed where he sits, and go on from there to the slope as it is now, without changing the view of open1-smoke (that view starts beyond 1 m). The rifle roll (1.05 x 0.55 m) is opened at his left, centre x -0.72, z -0.72, so that area must be flat with only small bumps (within 1.5 cm). When he lies down he lies along z from 1.6 to -0.3.
- **Place:** the story now has the wreck of the old cable car: under the cables, left of the station and clearly nearer to him or lower in the valley, an old cable car lies on its side in the snow, windows gone, half filled with snow. It must be visible with the naked eye from the ledge as a small shape, and it is looked at through the scope at up to 15x, where its wall shows many bullet holes. Give it a point `points.wreck`. At the left end of the station terrace stands another cable car with its windows white with frost (`points.nextcar`), and the terrace flag is at the right end.
- **Hands:** the cigarette hold must look like open1-smoke.jpg: it lies between the middle parts of index and middle finger and points up out of the back of the fingers, almost at a right angle to them; it does not follow the palm. The scene bends the fingers itself from the angles in `work/poses.json` and the rules in `build/rig.py` (copied into assets/opening/rig.json by tools/rigjson.py), so keep both files, their names and their meaning.
- **Legs:** the lap must leave room for the rifle, and the boots stay within z -0.9.
- **Props:** the radio stands in the snow between his legs at x -0.02, z -0.47. The cable must run low over the snow to his right side and leave the picture behind him; no earpiece may be visible.

## Second round of findings from the assembled scene (16:42; wins over older text)
- **Place, needed by the animation (check each one with numbers from `P.height`):**
  1. Flat and at height 0 (within 2 cm) for x -1.25..0.75, z 0.6..-1.0 (he sits, the canvas roll lies at his left: centre x -0.70, z -0.76, 1.05 m long towards the station, 0.55 m wide; right now snow covers half of it), AND for x -0.55..0.35 down to z -1.40 (the legs of the rifle stand at x 0.03, z -1.28; the radio stands at x -0.335, z -1.00). Soft, trodden snow with small marks, but no lumps above 2 cm in these areas. No rock closer than 0.35 m to these areas: the boulder at about x -0.5, z -1.4 now stands against the radio; move it left and away so the storyboard picture stays the same.
  2. Lying down, his eye is at about (0.03, 0.22, -0.63). From there he must see, without any snow or rock in between: the whole terrace with the flag, the door, the lamp, the cable car bay with the next cable car, and the wreck of the old cable car. Test it: put a camera at that point with a picture angle of 5 degrees and look at each of `points.terrace, flag, door, nextcar, wreck`.
  3. `points.wreck` and `points.nextcar` do not exist yet. Both are needed for the story (see the first round above).
  4. One pixel of the snow sometimes becomes extremely bright (seen at t=96.7 before a safety limit went into look.js; keep that limit: `lit=vec4(min(max(col.rgb...` in `finish`). Find the cause in the snow material (probably a direction or a root of a negative number) and fix it.
- **Hands, poses the animation uses now** (all in `work/poses.json`): open, smoke, smokeLips (from the scene), cigPinch, tinHold, rifleGrip, foreGrip, screwGrip, wipe, boltKnob, roundPinch. `roundPinch` must hold the cartridge with the fingertips near its base, brass clearly visible, like open5-round.jpg; right now the fist covers most of it. The sleeves must close the open wrist: in the first person view the camera often looks straight into the end of the glove.

## State on 26 December 22:45 (wins over older text)
- The workers were cut off by a usage limit at 19:30. Everything on disk was kept. New models are in the scene (`assets/opening/`), look at `shots/q1.jpg`, `q2.jpg`, `q3.jpg` for how it looks now: the new relief snow and rocks, gloves and rifle are a big step forward.
- opening.js no longer changes the snow (its old `tread` function is gone): the place itself must be flat where he sits and lies.
- Be economical: every worker shares one usage limit. Look at contact sheets instead of many single full pictures, do not re-read big files, stop when the piece honestly passes, and save your work often (a rebuildable script plus the exported file) so that nothing is lost if you are cut off.

## State on 27 December 05:00 (wins over older text)
- Look at `shots/r1.jpg` first: twelve moments of the opening as it is now. Big step forward, still nothing at 8 (rifle 7.6, props 7.5, legs 6.8, hands 6.7, place 7, men 7, motion 7, falls 6.5).
- The newest open points of every piece: `out/judge2/open.json` (read only your own key).
- The lead does all animation of the opening now: src/shots/*, src/opening.js, src/smoke.js, where hands, radio, cartridge and cigarette are and how strong the ember glows. Do not edit those files and skip points in the list that are only about that.
- Copy your finished file to `assets/opening/` only when it is better in the scene, and keep the version before it in `old/`.
- 05:10, by the lead: the hand holds of `out/hands/proposal/hands.patch` are in now, the rifle stands on its bipod (LIFT), the smoking hand lies like in open1-smoke, the cartridge is shown in front of the open bolt, the men of `src/men.js` stand on the terrace from 36 s on and the scope part (106.4 to 118 s) shows wreck, next cable car, men and flag. `people=0` leaves the men out (faster, less memory).
