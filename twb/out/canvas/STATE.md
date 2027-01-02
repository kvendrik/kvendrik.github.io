# CANVAS (opening 0 to 42.6 s): state
- 18:40 installed: src/shots/3-roll.js, 11-glasses.js (draft of anim3, checked in the browser). Old ones: old/canvas-*.
- How to work: drafts in out/canvas/shots/, `sh out/canvas/dev.sh` copies src/ + drafts to out/canvas/w; quick pictures `SRC=$PWD/out/canvas/w/src node out/down/prev.mjs shots/canvas/x.jpg --from 26 --to 30 --fps 8 --seat 0`; film `sh tools/heavy.sh node out/canvas/movie.mjs shots/canvas/f 18 42.75 2 640x360 0 1 "&people=0&tex=512&nofade=1"` then tools/sheets.py.
- Install: cp the changed draft to src/shots/.
