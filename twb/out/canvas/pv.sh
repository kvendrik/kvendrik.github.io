#!/bin/sh
# quick pictures of my drafts: sh out/canvas/pv.sh name from to fps [more options of prev.mjs]
O=/tmp/twb; cd $O; sh out/canvas/dev.sh; n=$1; a=$2; b=$3; f=$4; shift 4
SRC=$O/out/canvas/w/src node out/down/prev.mjs shots/canvas/$n.jpg --from $a --to $b --fps $f --seat 0 "$@"
