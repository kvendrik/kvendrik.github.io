#!/bin/sh
# builds out/men/men.glb from the charts in build/charts, the pictures of the hands builder (gloves) and the skeleton. About one minute.
# sh out/men/build/all.sh [work folder]     PY = python with numpy, scipy, opencv, numba, embreex, rectpack; node modules: out/props/tools_npm
set -e;cd "$(dirname "$0")";S=/tmp/twb-extra;PY=${PY:-$S/menvenv/bin/python};export MENWORK=${1:-$S/menwork};mkdir -p "$MENWORK"
$PY things.py;$PY men.py;$PY glb.py
