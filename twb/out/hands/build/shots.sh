#!/bin/sh
# several views in one browser: shots.sh out.jpg COLS WIDTH SIZE "params" ...  ($M = model, default hands.glb; $ALSO = second model)
D=$(cd $(dirname $0); pwd); O=$D/../../..; case $1 in /*) o=$1;; *) o=$PWD/$1;; esac; c=$2; w=$3; s=$4; shift 4; mkdir -p $D/../work/look/v; rm -f $D/../work/look/v/*; k=0; : > $D/../work/look/v/list
for p in "$@"; do k=$((k+1)); echo "view/view.html?m=${M:-out/hands/hands.glb}&dpr=1&$p"; echo "out/hands/work/look/v/$(printf %02d $k).png"; done > $D/../work/look/v/list
cd $O; set -f; IFS='
'; sh tools/heavy.sh node tools/shot.mjs $(cat out/hands/work/look/v/list) --wait 300 --size $s | cut -c1-140; set +f; unset IFS
${PY:-/tmp/twb-extra/models/venv/bin/python} $D/sheet.py $o $c $w out/hands/work/look/v/*.png
