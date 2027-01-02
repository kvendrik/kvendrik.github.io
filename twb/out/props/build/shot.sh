#!/bin/sh
# shot.sh size name "viewer params" [name "params" ...]  -> work/<name>.png
O=/tmp/twb; cd $O; S=$1; shift; set -f; A=""
while [ $# -gt 0 ]; do A="$A view/view.html?dpr=1&$2 out/props/work/$1.png"; shift 2; done
exec sh tools/heavy.sh node tools/shot.mjs $A --size $S
