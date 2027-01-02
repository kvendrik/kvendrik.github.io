#!/bin/sh
# one variant of the drape in its own folder: simv.sh <name> "<levels 0 1>" VAR=.. ; state in ../tmp/v_<name>/
cd "$(dirname "$0")"; n=$1; l=$2; shift 2; mkdir -p ../tmp/v_$n; export NUMBA_NUM_THREADS=1 SIMT=../tmp/v_$n/ "$@"; P=/tmp/twb-extra/legsvenv/bin/python
for i in $l; do rm -f $SIMT/ck$i.npz; r=3; while [ $r = 3 ]; do sh ../../../tools/heavy.sh $P sim.py $i; r=$?; done; [ $r = 0 ] || exit 1; done; echo ready $n
