#!/bin/sh
# row of pictures of the running game: sh film.sh out.jpg from step number columns "crop w:h:x:y" [height] [query]
H=${7:-720}; W=$((H*16/9)); T=$(dirname $1)/_f$$; TS=$(awk -v a=$2 -v s=$3 -v n=$4 'BEGIN{for(i=0;i<n;i++)printf "%s%.3f",i?",":"",a+i*s}')
sh tools/heavy.sh node tools/playpic.mjs $T.jpg "${8:-from=families&bot=1}" ${W}x$H 1 "$TS" "$9" 2>&1 | grep -v " t \|stall" | tail -5
ffmpeg -y -loglevel error -i $T.jpg -vf "untile=1x$4,crop=$6,tile=${5}x$((($4+$5-1)/$5))" -frames:v 1 -q:v 3 $1; rm -f $T*.jpg
