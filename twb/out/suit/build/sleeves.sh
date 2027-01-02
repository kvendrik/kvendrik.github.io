#!/bin/sh
# sleeves.sh [2048|4096]: sleeve meshes, shade, pictures and a test model (out/hands/work/test.glb)
cd /tmp/twb/out/hands/build; P=../../../../legsvenv/bin/python; export OMP_NUM_THREADS=2
$P geo_arm.py >/dev/null && $P ao.py >/dev/null && $P tex_arm.py ${1:-2048} | grep open && sh ../../suit/build/exp.sh small | tail -1 | cut -c1-60
