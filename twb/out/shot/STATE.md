# SHOTFEEL: state (2 January)
Installed at 12:03 (src/play.js, marksman.js, scope-lines.js, view/play.html). Now these files are edited directly (exact small replacements); old ones: old/shot-jan2.
- numbers and reasons: NOTES.md. Curves: `node out/shot/feel/curve.mjs ../../../src/marksman.js`
- films: `sh tools/heavy.sh sh out/shot/feel/films.sh a|b|c|d|e|g|h` (what each shows: read the file); `DEV=1` takes files of out/shot/feel/dev instead of the installed ones (to try something). Real page with loop, mouse or touch: `sh tools/heavy.sh node out/shot/feel/live.mjs [touch]`
- tests: `node --import ./out/motion/build/hook.mjs tools/play-test.mjs`, `node tools/mission-test.mjs`
