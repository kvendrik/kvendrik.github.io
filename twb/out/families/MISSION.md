# The mission, looked at as a first-time player (2 January)

Every part was started with `from=<part>` and looked at in the real game (WebGL, software), once with the helper that plays by itself and, for Garrow and the alarm, once with a player who does nothing. Pictures are in `shots/` (`m1` to `m8`).

## Repaired
| Part | What was wrong | Now |
| --- | --- | --- |
| families | From 3 to 31 nobody could be seen: what is he counting? | One number, one person through the door. Lamp, shapes behind the ice, raised hands, families that wait for theirs, a girl in yellow last, all wave (`m7-count.jpg`) |
| families | At the end the people at the right edge were cut off | The scope stays wide, all 31 are in the circle |
| families | Pale stripes on the floor of the car looked like lost planks | A thin edge of trodden snow at the sill |
| over | "Nobody left near the cable car" while the scope showed the flag | The scope goes to the cable car first (`src/mission.js`) |
| over, families | The windows jumped from grey to warm and a crate appeared from nowhere | The lamp comes up in a second, holes in the ice stay, the crate is put there while he looks somewhere else (`m6-over-lamp.jpg`) |
| search | "The next cable car is standing there ... taking soup to it" while only the men were in view | The scope shows the car, the man with the soup walks into the picture, then it goes back to the men. The search may last 31 s instead of 24 (`m3-search.jpg`) |
| window | The two faces were small, as bright as a sticker, with a cut edge | Closer, lit by the lamp inside, a little sky on the glass, a soft edge of frost (`m8-window.jpg`, before: `m8-window-before.jpg`) |

## Still unclear or wrong, for the others
1. **out (SHOTFEEL, LEAD):** whoever does not follow Garrow loses him: he walks out of the circle to the right soon after 16 s, his name is gone by 20 s, and from then on the picture shows two men who do not matter (`m4-out-without-help.jpg`, second and third row). Nothing says where the flag is. Proposal: the name "Garrow" with a small arrow at the edge of the circle as long as he is outside it.
2. **alarm (LEAD):** "Five to the truck": the truck is never in the picture, so the men who run right are not understood. Proposal: show the truck for a second first, or say "Five to the right, five to the cable car".
3. **alarm (SHOTFEEL):** the cable car is not in the picture either, only the door at the left edge. The text says "left", that helps. The men behind the drums are very small and almost the grey of the snow (`m5-alarm-without-help.jpg`).
4. **alarm:** with nobody shooting, no man has reached the car after 40 s. The danger is said, not felt.
5. **search:** in a small window (640 points wide) the text on the left runs over the edge of the circle: white text on white snow (`m3-search.jpg`). Not looked at in full size.
6. **wait:** the story of Garrow takes long with the scope on a closed door, and nothing moves there (`m2-wait-to-down.jpg`, first row). A shadow in the lit window would help.

## Not checked
Sound and voices, WebGPU pictures, a real graphics card, how it feels with a mouse. The steps sign2 and sign3 were only seen with the helper, and the moment of the flame and "Now!" was not looked at.
