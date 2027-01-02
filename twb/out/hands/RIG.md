# The arms in hands.glb

## What is in the file
**The rest pose bends the elbow 75 degrees** (`rig.REST_ELBOW`; it was 85 before), because the sleeve cloth was laid in folds at that bend. **The arm is longer than in round 2** (`rig.UP`, `rig.FORE`; `up` and `fore` in rig.json). If a program keeps its own copy of the bones (`assets/opening/rig.json`), run `tools/rigjson.py` again whenever hands.glb changes, otherwise sleeve and hand sit in the wrong place.

Two node trees, `arm.R` and `arm.L`. Under each: the bones, and next to them the skinned meshes `glove`, `sleeve`, `skin` (bare wrist) with `.R` / `.L`; the left arm also has `watch.L` and `glass.L` (thin see-through watch glass).
Attention: three.js takes the dots out of names. `grip.R` is called `gripR` after loading, `upper.L` is `upperL`. The clips are bound correctly by the loader.

Units are metres. Scene axes: Blender x right, y forward, z up; in the .glb x right, y up, -z forward. He sits at the origin and his shoulders are at (0.20, -0.05, 0.57) and (-0.20, -0.05, 0.57). Upper arm 0.315, forearm 0.280, wrist to middle finger tip about 0.19.

## Bones (every name ends in .R or .L)
| bone | hangs on | what it does |
|---|---|---|
| upper | arm | shoulder to elbow; its position may slide up to 10 cm when he reaches |
| forearm | upper | elbow only: a turn about Z |
| twist | forearm | palm up / palm down: a turn about Y |
| hand | twist | wrist |
| palm.ring, palm.pinky | hand | the outer half of the palm folds towards the thumb |
| index1..3, middle1..3 | hand | knuckle, middle joint, end joint |
| ring1..3, pinky1..3 | palm.ring, palm.pinky | the same |
| thumb1..3 | hand | base in the ball of the thumb, middle joint, end joint |

**Axes in every bone:** Y runs along the bone to the next joint, Z looks to the back of the hand, X is the hinge. A NEGATIVE turn about X closes a finger. The left arm is the mirror picture: same signs about X; turns about Y and Z have the opposite sign (`rig.side_mat` does this).

**Order of turns:** fingers `Rz(-spread) * Rx(-bend)`; thumb1 `Rz(-abduct) * Ry(twist) * Rx(-flex)`; hand `Rz(-dev) * Rx(-flex)`; twist `Ry(roll)`.

## Angles in pose.py and clips.json (degrees)
Fingers `[knuckle, spread, middle joint, end joint]` count from a straight finger, thumb `[flex, abduct, twist, middle joint, end joint]` counts from the rest pose, `cup [ring, pinky]`.

| joint | limits |
|---|---|
| knuckle | -20 .. 92, spread -15 .. 15 |
| middle joint | 0 .. 108 |
| end joint | -3 .. 75, normally about half of the middle joint |
| thumb base | flex -28 .. 48, abduct -38 (away from the palm) .. 42, twist -30 .. 42 |
| thumb middle / end | -18 .. 62 / -22 .. 82 |
| cup | ring 0 .. 8, pinky 0 .. 16 |
| wrist | flex -60 (back) .. 65 (to the palm), dev -18 (thumb side) .. 30 (little finger side) |
| roll of the forearm | -85 (palm down) .. 90 (palm up); 0 = thumb up |

## Helper bones
They have no will of their own. pose.py works them out and every clip already holds their keys, so the browser has nothing to calculate. If you animate in another program, set them each frame:
- `back.<joint>` and `crease.<joint>` (for index1 .. thumb3 and elbow) sit in the joint and hang on the bone BEFORE it. Each turns by exactly half of the joint's turn (same axis, half the angle).
- When the joint closes they also move along their own turned Z axis: distance = PUSH x k², k = sin(bend/2) / sin(45°). PUSH is 1.2 / 3.4 / 2.2 mm for the back and 1.8 / 3.0 / 2.2 mm for the crease at knuckle / middle / end joint. It is 10 and 6 mm at the elbow (`rig.PUSH`). So the knuckle stays full and the inner fold does not collapse.
- `half.wrist` takes half of the hand turn, `half.twist` half of the roll. Both without a push.

## Empties
All children of the `hand` bone, axes: Y to the fingers, Z to the back of the hand unless noted.
- `grip.R / .L`: middle of the palm, 25 mm under the hand bone plane. Fixed.
- `pinch.R / .L`: between thumb pad and index pad. Moves with the clip. In `cigPinch` and `roundPinch` it IS the held thing: +Y along the stub to the ember, or along the cartridge to its tip.
- `cig.R`: between index and middle finger at the end joint. In `cigHold` and `cigPinch` +Y points to the ember. Put the cigarette there with its place between the fingers at the origin.

## Clips
13 clips of one second that hold still. Both arms are in every clip. The hands stand where he sees them in the storyboard, eye at (0, 0.80, 0) in the .glb, 50 degrees upright.
relaxed, open, fist, cigHold, cigPinch, tinHold, lighterCup, screwGrip, rifleGrip, foreGrip, roundPinch, boltKnob, wipe.
In `rifleGrip` and `foreGrip` each hand stands on its own; the two placements do not belong to one rifle. Use `pose.place_object` with the real rifle.

`build/clips.json` holds for each clip the finger angles and `object`: a 4x4 (row major), hand space of the RIGHT-handed twin, that says where the held thing sits. Hand space: origin at the wrist, +Y fingers, +Z back of the hand, thumb at -X.
| clip | object origin | object Y | object Z |
|---|---|---|---|
| cigHold, cigPinch | on the axis, between the fingers | to the ember | - |
| tinHold (88 x 60 x 22 mm) | middle of the underside | hinge side | up, out of the palm |
| lighterCup, right (38 x 13 x 57 mm) | middle of the body | thickness | up, to the lid |
| screwGrip (45 mm tube) | on the axis | along the tube, to the thumb side | - |
| rifleGrip (34 mm thick, 48 mm deep) | middle of the grip | to the muzzle | up |
| foreGrip (55 x 55 mm) | middle of the fore-end | to the muzzle | up, out of the palm |
| roundPinch (14 mm) | on the axis | to the tip | - |
| boltKnob (20 mm ball) | middle of the ball | hinge axis of the index finger | - |
| wipe | point between the pads of index and middle finger, 10.5 mm behind the edge of the eyepiece | - | out of the glass, to the hand |

`lighterCup` uses `lighterCup` for the right hand and `lighterCupL` for the left.

## Poses for the scene (work/poses.json -> assets/opening/rig.json)
The scene does not play the clips; it takes finger angles and the place of the thing from `rig.json`. Besides the 13 clips it holds: `touch` (index finger pushes), `smokeLips` (cigarette at the lips; it wins over the one in opening.js), `ease` (hand open round a tube), `hook`, `stockHold` (butt of the folded stock), and holds whose place is given in the axes of the real thing, as `ref.grip`: `foreLift`, `foreOver`, `foreUnder` (rifle), `legPull` (node bipodL), `strapPinch`, `rollPush`, `smooth`, `magRest` (canvas roll). Use them with `C.grasp(side, pose, thing)` from the proposal.
