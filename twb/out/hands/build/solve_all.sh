#!/bin/sh
# solves all poses on three cores
cd $(dirname $0); PY=${PY:-/tmp/twb-extra/models/venv/bin/python}
$PY poses.py relaxed open fist cigHold cigPinch tinHold wipe > ../work/pa.log 2>&1 &
$PY poses.py lighterCup lighterCupL rifleGrip roundPinch > ../work/pb.log 2>&1 &
$PY poses.py screwGrip foreGrip boltKnob > ../work/pc.log 2>&1 &
wait; grep -h near ../work/p[abc].log
