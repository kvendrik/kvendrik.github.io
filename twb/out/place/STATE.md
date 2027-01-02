# PLACE: state (2 January, 12:20)
DONE: light place installed (src/ledge.js reads ledge2.*, station2.*, scope, pano, ring, wide, tread, stones, tiles). Old version: old/place-ledge-1830.js.
DONE: blown snow: src/wind-snow.js (see head of file), called in src/ledge.js. Before it: old/place-ledge-0102.js.
 - build data: PY=../menvenv/bin/python3 ; $PY out/place/wind/topmap.py (heights of the station from above), ledgemap.py (ledge), flow.py (wind round things + nets -> assets/place/wind.bin/json), drift.py (picture drift.webp)
 - look: sh tools/heavy.sh node out/place/wind/film.mjs out.jpg shots.json 640x360 2 "men=0"  (view.html; &ledge=./ledge_try.js for a trial; hook.py makes it)
 - LEE in src/wind.js filled with true places (needs WINDFAR's height change in lee())
NEXT: soften lines on the ledge, check opening at 9, 31, 46, 57, 71, 96 s, cost, packed game.
