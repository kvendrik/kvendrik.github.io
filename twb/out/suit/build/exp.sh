#!/bin/sh
# exp.sh [small]: hands.glb from work/ (small = 2048 pictures for tests, written to work/test.glb)
cd /tmp/twb/out/hands/build; P=../../../../legsvenv/bin/python
if [ "$1" = small ]; then $P export.py ../work/test.glb small; elif [ "$1" = full ]; then $P export.py ../work/new.glb; else $P export.py; fi
