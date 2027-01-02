#!/bin/sh
# sh row.sh out.jpg seed "turn" : five different men fall beside each other, ten moments under each other
O=/tmp/twb;cd $O;s=${2:-1};m="limp:Head:$((s+1)):.1:-3.4:3::garrow,idleB:spine_01:$((s+2)):.1:-1.7:3::guardPack,runCarbine:spine_03:$((s+3)):.1:0:3::guardHoodB,talkA:calf_l:$((s+4)):.1:1.7:3::guardHoodC,idleCarbine:upperarm_r:$((s+5)):.1:3.4:3::guardHoodD"
exec sh tools/heavy.sh node tools/film.mjs "view/fall.html?fx=&men=$m&turn=${3:-40}&cam=0,2.2,15&to=0,.55,3&fov=9.5" "$1" --t "${4:-.1,.3,.45,.6,.8,1.0,1.3,3}" --size 1200x${5:-300} --cols 2
