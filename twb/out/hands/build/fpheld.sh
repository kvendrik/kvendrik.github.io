#!/bin/sh
# first-person pictures with the held thing: fpheld.sh out.png clip:pitch ...
o=$1;shift;A="";N=0;D=$(dirname $0);cd $D;R="";mkdir -p ../work/look;cd ../../..
for c in "$@";do k=${c%%:*};p=${c##*:};N=$((N+1));y=$(awk -v p=$p 'BEGIN{print .8+sin(p*3.14159265/180)/cos(p*3.14159265/180)}');set -- ;h="";[ -f out/hands/work/held_$k.glb ]&&h=",out/hands/work/held_$k.glb";echo "view/view.html?m=${M:-out/hands/hands.glb}$h&dpr=1&cam=0,.8,0&to=0,$y,-1&fov=${FOV:-50}&floor=0&clip=$k&t=.5&$X";echo "out/hands/work/look/$k.png";done > out/hands/work/look/list
set -f;IFS='
';sh tools/heavy.sh node tools/shot.mjs $(cat out/hands/work/look/list) --wait 300 --size ${SZ:-1600x900} | cut -c1-120
