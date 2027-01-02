#!/bin/sh
# version 8 in turns: leg8.sh <out name> [TA] ; sculpt, places in the picture, few triangles, light, paint, glb -> ../tmp/<name>.glb
cd "$(dirname "$0")"; . ./env7.sh; export TA=${2:-1.25}; H="sh ../../../tools/heavy.sh"; L=../tmp/$1.log; : > $L
$H sh go7.sh x x svma >> $L 2>&1; FRESH=1 $H $P paint7.py 2 0,1,2,3,4 2>&1 | grep -v -i warn >> $L; $H $P paint7.py 2 5,6,7,8,9,10,11,12,13 2>&1 | grep -v -i warn >> $L; $H sh go7.sh x ../tmp/$1.glb g >> $L 2>&1; $P look8.py ../../../shots/body/$1.png BFGD .75 >> $L 2>&1; echo finished >> $L
