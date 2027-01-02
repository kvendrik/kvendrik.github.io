# When things at the station make a sound in the wind

`import {events} from '../src/wind-far.js'` ; `events(t0,t1)` gives `[{t,kind,k,x,y,z}]`, sorted by time: everything that can be SEEN to hit, crack or turn between t0 and t1 (seconds on the clock of the game). k = how hard, 0..1. The ear gets it distance/340 s later (about .79 s on the terrace, .85 s at the wire on the roof).
It is the same calculation that moves the picture (same pieces, same cache), so picture and sound cannot drift apart. It knows nothing of the camera. It follows the strength of the wind (AIR.at): ask in short pieces while you play, not minutes ahead.

| kind | what is seen | place | level 2, in 128 s | level 1, in 128 s |
|---|---|---|---|---|
| rope | the loose rope and its wooden toggle slap the flag pole | flag, 2.5 m below the top | 135 (114 loud) | 133 (8 loud) |
| flag | the free end of the flag cracks (chance in hard gusts, for the ear only; the cloth itself is a simulation and is not read) | flag | 75 (12 loud) | none |
| squeak | the ski sign turns round at the end of a swing | sign | 112 (41 loud) | 18 |
| sheet | the loose sheet on the wreck falls back on its bed (sometimes a second, small one after .2 s) | wreck | 45 (17 loud) | none |
| tarp | the skirt of the tarpaulin claps back on the crate by the stove | crates | 58 (43 loud) | 50 (7 loud) |
| ice | a gust breaks ice off the wire on the roof; it falls 1.5 s in front of the mountain | wire | 13 | none |

loud = k over .4. Example, level 2: front at 25.5 s: tarp 24.39 (.92), ice 25.00 25.67 26.00, rope 25.57, sheet 26.24 (.97) and 26.50 (.13), tarp 26.67 (1.0).
Without an event, but to be heard if you like: the hum of the roof wires and the flapping of cloth go with `press(place,t)` of src/wind.js.
Numbers again: `node out/wind/ev.mjs 2` (or 1); with a list: `node out/wind/ev.mjs 2 src/wind-far.js "" 10,60`.
