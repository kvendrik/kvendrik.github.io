#!/bin/sh
# simsleeve.sh <name> <R|L> <VAR=..>...  three nets, each finer than the one before: 4 mm (where the folds go), 2.4 mm, 1.5 mm (sharp creases). result ../sim/<name>.npz
cd "$(dirname "$0")"; P=${PY:-../../../../legsvenv/bin/python}; n=$1; sd=$2; shift 2; export OMP_NUM_THREADS=1
env N=100 NR=130 THK=.0035 MOVE=1 GR=.4 AMP=1.6 SOFT=.08 KB=.15 SUR=.005 SURC=.015 "$@" $P simsleeve.py $sd ../sim/$n-a.npz &&
env FROM=../sim/$n-a.npz N=168 NR=210 THK=.0022 MOVE=0 GR=.2 KB=${K2:-.12} SUR=.002 SURC=0 TF=.5 PAD=0 ARM=.97 $P simsleeve.py $sd ../sim/$n-b.npz &&
env FROM=../sim/$n-b.npz N=260 NR=330 MOVE=0 GR=.2 KB=${K3:-.10} SUR=.002 SURC=0 TF=.4 PAD=0 ARM=.97 $P simsleeve.py $sd ../sim/$n.npz
