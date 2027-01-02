#!/bin/sh
# rebuild everything: all.sh [fast]   (fast = keep the simulated cloth and the Blender bakes in work/)
B=$(cd "$(dirname "$0")" && pwd); P=/tmp/twb-extra/models/venv/bin/python; H="sh $B/../../../tools/heavy.sh"; set -e
if [ "$1" != fast ]; then $P $B/fetch_ph.py vintage_lighter:2k; $P $B/fetch_linen.py; $H $P $B/radio_mesh.py 2048; $H $P $B/kit_mesh.py; $P $B/light.py; $H $P $B/drape2.py all; $P $B/drape3.py; fi
(cd "$B/../../.."; $P $B/make.py); node $B/pack.mjs $B/../work/props_raw.glb $B/../props.glb; node $B/pack.mjs $B/../work/table_raw.glb $B/../props_table.glb; ls -l $B/../*.glb
