#!/bin/sh
# one command that rebuilds everything: sh build/all.sh   (or parts: sh build/all.sh pano|plate|relief|snow|boulders|pack|models|cars|strocks|stgeo|leaf|paint|valley|stpack)
# after a change to the ledge: relief pack . to the form of the station: stgeo leaf paint stpack . to its colours only: paint stpack . to the wooded valley: valley
# the paintings are kept as tiles in tmp/tiles_<name>; `paint` and `valley` make only the tiles that are missing, so delete the ones that changed
cd "$(dirname "$0")/.."; PY=${BPY:-/tmp/twb-extra/models/venv/bin/python}; NP=tmp/venv/bin/python; H="sh ../../tools/heavy.sh timeout"; mkdir -p tmp/r2
[ -d tmp/venv ] || { python3 -m venv tmp/venv && $NP -m pip -q install numpy scipy pillow opencv-python-headless onnxruntime PyMaxflow OpenEXR; }
do_models(){ python3 -I build/fetch.py m:barrel_03:2k m:Barrel_01:2k m:wooden_military_crate:2k m:wooden_crate_02:2k m:rock_09:2k m:stone_01:2k; }   # the other scans are in dl/ already
do_pano(){ $H 300 $NP build/pano.py; $NP build/noise.py; cp ../../assets/place/left.webp plates/left_pano.webp; $NP build/leftface.py; cp ../../assets/place/valley.webp plates/valley_pano.webp; $NP build/forest.py; }                 # painted mountains, sky, light picture
do_plate(){ $H 200 $NP build/plate.py; $H 200 $NP build/depth.py; }         # the storyboard picture without hand and legs, and how near everything in it is
do_relief(){ $H 100 $NP build/relief.py net; }                              # snow net, stones
do_snow(){ for a in snow snow2 left right; do $H 400 $NP build/relief.py $a; done; }   # picture of the snow alone, sewn on to the sides
do_boulders(){ SPP=28 $PY -I -u build/boulders.py; }                        # scanned boulders at the sides and behind him (takes its own turns)
do_pack(){ $NP build/nearsnow.py; $H 300 $NP build/nearfield.py; $NP build/nearrock.py; $NP build/pack.py copies; }
do_strocks(){ $H 100 $PY -I build/strocks.py; }                            # light forms of the scanned rocks for the browser
do_cars(){ $NP build/carpaint.py; }                                        # paint of the cable cars and the ski sign
do_stgeo(){ $NP build/station_geo.py && $NP build/clear.py; }               # the station, 90 s; then: do the men still find their way?
do_leaf(){ GSTEP=6 $PY -I -u build/matte.py leaf; }                         # light on door leaf and ski sign
do_paint(){ SPP=18 sh build/paint.sh; GSTEP=5 SPP=20 $PY -I -u build/matte.py wide; }   # the painting, about 50 tiles of up to 50 s
do_valley(){ SPP=18 $PY -I -u build/valley.py tiles; $NP build/valley_pack.py; }
do_stpack(){ $NP build/pack_station.py; }
case "$1" in "") for a in models pano plate relief snow boulders pack strocks cars stgeo leaf paint valley stpack; do do_$a; done;; *) for a in "$@"; do do_$a; done;; esac
