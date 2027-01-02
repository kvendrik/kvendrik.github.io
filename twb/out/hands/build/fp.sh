#!/bin/sh
# first-person pictures of clips: fp.sh out.png clip:pitch ...   (env SZ, COL, M, X = extra view parameters)
o=$1;shift;A="";for c in "$@";do k=${c%%:*};p=${c##*:};y=$(awk -v p=$p 'BEGIN{print .8+sin(p*3.14159265/180)/cos(p*3.14159265/180)}');A="$A cam=0,.8,0&to=0,$y,-1&fov=${FOV:-50}&floor=0&clip=$k&t=.5&$X";done
SZ=${SZ:-1280x720} COL=${COL:-2} sh $(dirname $0)/look.sh $o $A
