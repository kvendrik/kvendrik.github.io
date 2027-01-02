# The people in the next cable car, and the first sun

`src/families.js`, called from `view/play.html` (made after the men, updated every picture) and `src/play.js` (the three calls of the mission).

## Use
```js
const X=await families({r,scene,P,M,camera,sun});   // P: the place (ledge.js), M: the men (men.js). Builds nothing yet
X.window(T)     // from second T a hand wipes the frost off one window; a woman and a boy look out
X.families(T)   // from second T: lamp and faces behind the frozen windows, the door opens, all 31 climb out. Person i passes the door at T+FIRST+COUNT[i] (src/count.js)
X.view(t)       // {x,y,z,fov} where the scope looks at second t of the game while they come out, else null (keys: VIEW in src/families-crowd.js, in the frame of the car)
X.wave(T)       // the second at which they wave; without it 2.3 s after the end of the count
X.sun(T,0)      // the edge of the light creeps down to the ledge (part 'roof')
X.sun(T,16)     // it arrives, in 16 seconds (part 'wait'); from here on window and people are built, a few milliseconds in each picture
X.need()        // build now, in pieces;  await X.whole()  build now, at once;  X.ready
X.clear(now,to) // jump to a part: takes away what belongs to later parts, leaves what belongs to earlier ones
X.update(t,camera)
```
Everything is a function of the time, so any second can be shown in any order. (Small rests of the last picture only smooth steps down and hands that let go.)

## The end, second by second (from `families(T)`, FIRST = 6.5)
0.1 the lamp goes on behind the ice, hands on the panes. 0.9 a man wipes a hole into the window of the left door leaf and looks out. 2.9 the door slides open. 3.7 he leans out and looks left and right. 4.9 hands up. 6.5 "One". He keeps his hands up until 11.9, nobody shoots, he turns round to his wife (Two) and his boy (Three). Families wait for theirs with the face to the door, embrace, lead children by the hand. One man (Thirty) stands inside at the right door jamb the whole time and lays his hand on the shoulder of each one who passes. When he has gone out, one is left: a little girl in a yellow coat who sat on the bench at the back. He turns round and holds out his hand. "Thirty-one" at 33.2. The two stay on the planks before the empty lit car, over the heads of the others. All turn to the ledge; she waves first, then he, then nine others.

## How it works
- **Window**: a small scene of its own (woman, boy, hand, dim crowd, warm lamp) is drawn into a 512 picture from the place of the player's eye through the pane, and shown inside a wiped hole. The hole is a small map that holds at what second each spot is wiped. It is only drawn while you can see it, and thrown away when the families come.
- **Who, when, where**: `src/families-crowd.js`, only numbers, runs in node. `WHO` (figure, size, colours, load, place, who belongs to whom), `T` (what happens before the first number, counted back from it), queue inside, ways, embraces, hands, waving. The clips and the solver are those of the men (`src/men.js`); nothing of them is loaded a second time.
- **Drawing**: eight nets and four loads, each drawn once for all who use it (instances), one material. All bones and colours of all people lie in one picture of 84 x 34 points. The light is worked out in the material: blue sky and snow, low sun, two lamps inside, daylight through the door.
- **Car**: door leaves and window panes are cut out of the car mesh (`st_next`) while the player waits; the room (bench, poles, lantern) and the frozen panes are nets of their own. `src/ledge.js` is not changed. `st_next` must keep its numbers in script memory until then (`letGo(...,keep)`).
- **Shadows**: `src/men-shadow.js` draws all roots in `scene.userData.casters` together with the men.
- **Sun**: one more lamp without shadow, whose colour is nothing below a slanting border that sinks. No material is touched.

## Files
| File | Size |
| --- | --- |
| window.glb | 1.6 MB |
| families.glb | 1.5 MB |
| loads.glb | 0.05 MB |

## Build
`build/skel.py`, then `build/window.py`, then `build/people.py`, with a Python that has bpy. They read the avatars from `dl/rb/` (not part of the game; from the address in `credits.json`) and `out/men/men.glb`.

Without a browser, in seconds:
- `node --import ./test/hook.mjs out/families/build/quick.mjs out.jpg "6.5,9,12" [560] [4] [u,y,d,fov]`: plain pictures of the 31 at these seconds
- `... build/ways.mjs`: does everyone pass the door at his number, does anything jump between two pictures, milliseconds a picture
- `... build/crowd.mjs 45`: looks for ways on which nobody walks through another; its result (`tmp/way2.json`) is the table `WAY` in `src/families-crowd.js`. Run it again when places or `COUNT` change

With a browser (`sh tools/heavy.sh node ...`): `build/pics.mjs out.jpg "1,3,6.5" 780x720 3` (real pictures at these seconds with X.view), `build/check.mjs` (building in pieces, triangles, jumping back), `test.html` (the window alone, close).

## Sources and licences
- Microsoft Rocketbox Avatar Library, MIT, Copyright (c) 2020 Microsoft. The licence text is `LICENSE-Rocketbox.md` and has to go with every copy of `window.glb` and `families.glb`.
- Skeleton and clips: see `out/men/credits.json` and `out/motion/credits.json`.
- Coats, scarves, hats, blankets, loads and all cloth pictures are made by `build/`.
- What was changed: `credits.json`.

## Measured
In software (WebGL, swiftshader), not on a real graphics card:
- All 31 with loads: 135,691 triangles in 12 draw calls (goal was 120,000); each person 3,900 to 4,800.
- Moving all 31: 0.4 ms a picture (median), 0.9 ms (95 of 100), 5.2 ms at most. Nothing of them is drawn before the part `families`, only the crate.
- Everybody passes the sill within 0.13 s of his number, most within 0.03 s. No jumps.
- Built in 165 pieces while the player waits. Longest: 64 ms, once (piece 26 of the window, probably the first program for the faces), then 33 ms and less; the people 21 ms and less.

## Weak
- Triangles are 13 % over the goal; one piece of building is over 30 ms.
- Hands of neighbours cross faces while they wave, loads touch coats here and there, and at the very end they stand a little like a class photo.
- Faces are good from the distance of the scope, not closer.
- See MISSION.md for the rest of the mission.
