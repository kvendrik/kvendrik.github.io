#!/bin/sh
# close pictures, each with its own view: sh near.sh out.jpg "second:u:y:d:fov second:u:y:d:fov ..." [columns] [size]
N=$(echo $2 | wc -w); [ "$N" ] ; TS=$(for q in $2;do echo ${q%%:*};done|paste -sd,); M=$(for q in $2;do echo $q|awk -F: '{printf "%s:{u:%s,y:%s,d:%s,fov:%s},",$1,$2,$3,$4,$5}';done)
S=${4:-700}; timeout 400 sh tools/heavy.sh node out/families/build/pics.mjs $1 "$TS" ${S}x$S ${3:-3} "const VM={$M};window.VW=x=>VM[x];1" 2>&1 | grep -v stall | cut -c1-400
