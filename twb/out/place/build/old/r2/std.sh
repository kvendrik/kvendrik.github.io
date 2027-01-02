#!/bin/sh
# the standard check pictures: std.sh <out folder> sides|scope|prone
cd "$(dirname "$0")/../../.."; O=$1; mkdir -p $O; V="sh tools/heavy.sh timeout 280 node out/place/build/views.mjs"
case $2 in
sides) $V $O/sides.jpg --size 960x540 "left40|0,.8,0|-.64,.55,-.77|50|7" "right40|0,.8,0|.64,.55,-.77|50|7" "left75|0,.8,0|-.97,.55,-.26|50|7" "right75|0,.8,0|.97,.55,-.26|50|7" "back-left|0,.8,0|-.7,.6,.7|50|7" "back|0,.8,0|0,.5,1|50|7";;
prone) $V $O/prone.jpg --size 1200x675 "prone|.03,.22,-.63|terrace|40|7" "prone right|.03,.35,-.6|1.6,.35,-2|45|7" "prone left|.03,.30,-.6|-1.6,.2,-2|45|7" "kneel|.1,.6,-.3|.6,.3,-1.5|50|7";;
scope) $V $O/scope.jpg --size 1200x675 --each $O/s "station 14|.03,.22,-.63|station|14|7" "wreck 2.5|.03,.22,-.63|wreck|2.5|7" "nextcar 2.6|.03,.22,-.63|nextcar+0,1.5,0|2.6|7" "sign 1.5|.03,.22,-.63|sign|1.5|7" "terrace 4.3|.03,.22,-.63|door+18,1,-6|4.3|7" "door 2.6|.03,.22,-.63|door+4,1,0|2.6|7" "stairs 2.6|.03,.22,-.63|steps+-4,2,0|2.6|7" "cat 1.6|.03,.22,-.63|cat|1.6|7";;
esac
