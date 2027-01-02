#!/bin/sh
# rebuilds everything: sh out/hands/build/build.sh        (about 20 minutes; SIM=1 also repeats the two cloth simulations)
set -e; cd $(dirname $0); export PY=${PY:-/tmp/twb-extra/models/venv/bin/python}; H="sh ../../../tools/heavy.sh"; mkdir -p ../work ../shots
[ -f ../work/fast.so ] || gcc -O3 -march=native -ffast-math -shared -fPIC -o ../work/fast.so fast.c -lm
[ -d ../work/ph ] || $PY fetch_ph.py fabric_leather_02:4k:Diffuse fabric_leather_02:4k:Rough fabric_leather_02:4k:nor_gl scuba_suede:2k:nor_gl terry_cloth:2k:Diffuse terry_cloth:2k:nor_gl   # scanned cloth and leather (Poly Haven, CC0)
$PY geo_glove.py                                      # source gloves -> smooth mesh, new band, tab, loop, slit
P=/tmp/twb-extra/legsvenv/bin/python; Q=../../suit      # numpy, scipy, cv2, numba. The cloth of the suit (sleeves here, trousers in out/legs) has its own folder: out/suit/build
if [ -n "$SIM" ] || [ ! -f $Q/build/sleeve_R.npz ]; then for s in R L; do $H sh $Q/build/simsleeve.sh new$s $s SEED=12; cp $Q/sim/new$s.npz $Q/build/sleeve_$s.npz; done; fi      # folds settled as cloth on three nets
$P geo_arm.py                                         # sleeve, cuff, wrist, watch
$P ao.py; $H $PY tex_glove.py 4096; $H $P tex_arm.py 4096; $PY tex_misc.py          # the glove needs up to 5.5 GB of memory
sh solve_all.sh                                       # finger poses against simple shapes
node scene/install.mjs                                # the poses that were fitted on the real things win (scene/fitted.json)
$PY clips.py; $PY props_glb.py; $PY export.py; $PY test_pose.py
