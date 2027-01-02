#!/bin/sh
# simrun.sh <side> <seed> <res> <time> <ENV...>  -> hands/work/cand_<side><seed>.npz
cd /tmp/twb/out/hands/build; s=$1;n=$2;r=$3;t=$4;shift 4
env OMP_NUM_THREADS=2 "$@" sh ../../../tools/heavy.sh ../../../../models/venv/bin/python sim_sleeve.py $s $t $r $n
