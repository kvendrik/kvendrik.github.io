#!/bin/sh
# run.sh out.glb [names]: builds from a frozen copy of build/ (so the scripts may be edited meanwhile); with names only these top nodes are made new and the others come from work/props_raw.glb.
# then light.py takes the triangles down and pack.mjs packs. NOLIGHT=1 leaves the dense nets
O=/tmp/twb; P=/tmp/twb-extra/models/venv/bin/python; D=$(mktemp -d $O/out/props/work/run.XXXX); cp $O/out/props/build/*.py $O/out/props/build/*.mjs $O/out/props/build/*.npz $D/; OUT=$1; shift
cd $O; R=out/props/work/props_raw.glb; {
if [ $# -eq 0 ]; then nice $P $D/make.py; else nice $P $D/make.py "$@" && python3 $D/join.py $D/joined.glb $R out/props/work/$(echo "$@" | tr ' ' '_').glb && mv $D/joined.glb $R; fi &&
nice $P $D/tie_lift.py $R &&
if [ -n "$NOLIGHT" ]; then cp $R $D/l.glb; else nice $P $D/light_run.py $R $D/l0.glb && python3 $D/join.py $D/l.glb $D/l0.glb; fi && cp $D/l.glb out/props/work/props_light.glb && node $D/pack.mjs $D/l.glb $OUT; } 2>&1 | grep -v "Skipping TEX\|prune\|Warning"; rm -rf $D; python3 out/props/build/count.py $OUT; ls -l $OUT
