#!/bin/sh
# sh kinds.sh out.jpg az : all kinds in the real renderer
a=$2;L="";for k in guardHood guardHoodB guardHoodC guardHoodD guardHoodE guardHoodF guardPack garrow guardHat guardScarf;do L="$L clip=idleA&kind=$k&t=1&az=$a&dist=3.1&y=.95";done
sh $(dirname $0)/shots.sh $1 420x760 5 $L
