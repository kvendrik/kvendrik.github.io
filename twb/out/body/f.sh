#!/bin/sh
# my copy in the browser: sh out/body/f.sh <dir> <from> <to> <fps> <size> [legs file] ; or T=6,21 sh out/body/f.sh dir 0 0 1 960x540
cd /tmp/twb; PAGE=out/body/w/view/opening.html exec sh tools/heavy.sh env PAGE=out/body/w/view/opening.html SEC=${SEC:-70} T=$T node out/body/film.mjs $1 $2 $3 $4 $5 0 1 "&people=0&tex=${TEX:-512}&nofade=1${6:+&legs=$6}"
