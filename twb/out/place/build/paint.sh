#!/bin/sh
# the whole painting of the station, in runs that stay small (each run takes its turns; finished tiles are kept, delete tmp/tiles_* to paint again): sh build/paint.sh [name ...]
cd "$(dirname "$0")/.."; PY=${BPY:-/tmp/twb-extra/models/venv/bin/python}; [ $# = 0 ] && set -- door wreck next stove flag main
for n in "$@"; do case $n in
main) for c in "0 1 0,.25" "2 3 .25,.5" "4 5 .5,.75" "6 7 .75,1"; do set -- $c; GU=$3 GSTEP=2 $PY -I -u build/matte.py tiles main $1 $2; done;;
*) A=$($PY -I -c "import json;q=[p for p in json.load(open('build/fine.json'))['patches'] if p['n']=='$n'][0]['at'];print('GU=%f,%f GV=%f,%f'%(q[0],q[2],q[1],q[3]))"); env $A GSTEP=1.2 $PY -I -u build/matte.py tiles $n;; esac; done
