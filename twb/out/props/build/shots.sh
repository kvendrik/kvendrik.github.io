#!/bin/sh
# pictures of the finished props.glb for shots/
cd /tmp/twb/out/props; M="m=out/props/props.glb"; P=../../../models/venv/bin/python; R="clip=rollOpen"
S="sh build/shot.sh 1600x900"
$S cigarette "$M&only=cigarette&floor=-.08&cam=.095,.055,-.075&to=0,0,-.022&fov=34" stub "$M&only=stub&floor=-.08&cam=.075,.04,-.035&to=0,0,-.007&fov=26" lighter "$M&only=lighter&cam=.07,.10,.14&to=0,.004,0&fov=34" | tail -1
$S tin "$M&only=tin&cam=-.03,.20,.13&to=0,.018,-.018&fov=34" cartridge "$M&only=cartridge&floor=-.05&cam=.10,.05,.035&to=0,0,-.004&fov=36" radio "$M&only=radio&hide=earpiece,cable&cam=-.12,.11,.34&to=.0,.02,0&fov=34" | tail -1
$S roll "$M&only=roll&cam=-.30,.40,.40&to=-.19,0,.0&fov=46" roll-closed "$M&only=roll&$R&t=0&cam=-.24,.27,.38&to=-.47,.03,.03&fov=44" all "m=out/props/props_table.glb&cam=.0,.78,.95&to=.02,0,.05&fov=48" | tail -1
for n in cigarette stub lighter tin cartridge radio roll roll-closed all; do cp work/$n.png shots/$n.png; done
A=""; F=""; for t in 0 .2 .3 .45 .6 .75 .9 1.05 1.2 1.4 1.65 2.2; do A="$A g$t $M&only=roll&$R&t=$t&cam=-.10,.62,.74&to=-.12,0,.0&fov=52"; F="$F work/g$t.png"; done
sh build/shot.sh 960x540 $A | tail -1; $P build/mont.py shots/rollOpen-frames.png 3 850 $F
