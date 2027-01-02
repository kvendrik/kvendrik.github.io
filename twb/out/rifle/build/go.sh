# go.sh <name> [parts: C A B] : rebuild what changed at 2048, look at the scene, make the crops
cd /tmp/twb/out/rifle/work; P=/tmp/twb-extra/models/venv/bin/python; H="sh ../../../tools/heavy.sh"; n=$1; shift
for k in $*; do case $k in C) $P ../build/cloth.py; $P ../build/frost.py || exit 1;; F) $P ../build/frost.py || exit 1;; A|B) $([ "${SIZE:-2048}" -gt 2048 ] && echo "$H") $P ../build/paint.py ${SIZE:-2048} $k | tail -2;; esac; done
cd ../../..; Q=place=0 sh out/rifle/build/try.sh out/rifle/work/r4/$n ${T:-44.4,67.3} 2>&1 | tail -3; $P out/rifle/build/cmp.py out/rifle/work/r4/$n out/rifle/work/r4/$n.jpg; echo DONE
