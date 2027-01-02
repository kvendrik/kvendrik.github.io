#!/bin/sh
# real game pictures cut to the circle of the scope: sh out/families/build/close.sh out.jpg "1,2,3" [columns] [query] [height]
H=${5:-720}; W=$((H*16/9)); X=$(((W-H)/2)); T=$(dirname $1)/_c$$; C=${3:-3}
sh tools/heavy.sh node tools/playpic.mjs $T.jpg "${4:-from=families&bot=1}" ${W}x$H 1 "$2" 2>&1 | grep -v " t \|stall" | tail -5
N=$(echo "$2" | tr , '\n' | wc -l)
ffmpeg -y -loglevel error -i $T.jpg -vf "crop=$H:ih:$X:0,untile=1x$N,tile=${C}x$(((N+C-1)/C))" -frames:v 1 -q:v 3 $1; rm -f $T*.jpg
