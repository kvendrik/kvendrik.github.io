#!/bin/sh
# film.sh <out.jpg> <times> [size] [cols] [hands.glb] [legs.glb]  (paths from open/): moments of the real scene with these models
cd /tmp/twb; exec sh tools/heavy.sh node tools/film.mjs "out/suit/build/opening.html?nofade=1&people=0${5:+&hands=$5}${6:+&legs=$6}" $1 --t $2 --size ${3:-1280x720} --cols ${4:-2}
