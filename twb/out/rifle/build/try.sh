#!/bin/sh
# quick look: exports what is in work/ and takes pictures of the scene without the mountains. try.sh <out dir> <times>
O=$(cd "$(dirname "$0")/../../.." && pwd); cd "$O/out/rifle/work"; /tmp/twb-extra/models/venv/bin/python ../build/export.py raw.glb || exit 1
cd "$O"; exec sh tools/heavy.sh node out/rifle/build/scene.mjs "$1" --t "$2" --size 1920x1080 ${Q:+--q "$Q"} --swap assets/opening/rifle.glb=out/rifle/work/raw.glb${SWAP:+,$SWAP}
