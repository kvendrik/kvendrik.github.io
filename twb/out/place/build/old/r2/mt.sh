#!/bin/sh
# test pictures of matte.py: mt.sh name "u0,v0,u1,v1|scale|samples" ... -> tmp/k/name_N.exr/.jpg . Runs in the background, writes tmp/k/name.log
cd "$(dirname "$0")/.."; N=$1; shift; i=0; L=""; for a in "$@"; do L="$L $a|tmp/k/${N}_$i.exr"; i=$((i+1)); done
/tmp/twb-extra/models/venv/bin/python -I -u build/matte.py test $L > tmp/k/$N.log 2>&1
j=0; while [ $j -lt $i ]; do tmp/venv/bin/python build/see.py tmp/k/${N}_$j.jpg tmp/k/${N}_$j.exr; j=$((j+1)); done; echo FINISHED >> tmp/k/$N.log
