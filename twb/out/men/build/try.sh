#!/bin/sh
# builds clips and men into out/men/work (not yet the real files). try.sh [clips] [things] [men]
O=/tmp/twb;cd $O/out/men/build;export MENWORK=/tmp/twb-extra/menwork MENOUT=$O/out/men/work/men_new.glb;PY=/tmp/twb-extra/menvenv/bin/python
for a in "$@";do case $a in clips)sed "s#^OUT=.*#OUT='$O/out/men/work/clips_new.glb'#" $O/out/motion/build/export.py > export_men.py;python3 -I export_men.py | tail -1 | cut -c1-40;;things)$PY things.py | cut -c1-200;;men)$PY men.py 2>&1 | grep -v WARN | grep "garrow\|rror" | cut -c1-400;;men=*)$PY men.py ${a#men=} 2>&1 | grep -v WARN | grep "garrow\|rror" | cut -c1-400;;esac;done;$PY glb.py 2>&1 | grep "men.glb\|rror" | tail -3
