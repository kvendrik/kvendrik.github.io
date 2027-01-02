#!/bin/sh
# only the paint again (after a change of colour, snow, small creases): paintq.sh <name> [charts]
cd "$(dirname "$0")"; . ./env7.sh; H="sh ../../../tools/heavy.sh"; L=../tmp/$1.log; : > $L
if [ -n "$2" ]; then $H $P paint7.py 2 $2 2>&1 | grep -v -i warn >> $L; else FRESH=1 $H $P paint7.py 2 0,1,2,3,4 2>&1 | grep -v -i warn >> $L; $H $P paint7.py 2 5,6,7,8,9,10,11,12,13 2>&1 | grep -v -i warn >> $L; fi
sh go7.sh x ../tmp/$1.glb g >> $L 2>&1; $P look8.py ../../../shots/body/$1.png BFGD .75 >> $L 2>&1; echo finished >> $L
