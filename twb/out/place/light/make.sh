#!/bin/sh
# makes the light files of the place.  sh out/place/light/make.sh ledge     after nearfield.py / pack.py (snow_tread.webp, ledge.bin): tread*.webp, ledge2.bin, ledge2.json
#                                       sh out/place/light/make.sh station   after a new painting or new forms of the station (old/place-assets must be renewed first)
cd /tmp/twb/out/place/light; P=venv/bin/python
case ${1:-ledge} in
ledge) $P lg0.py && $P lg1.py && $P lg2.py && $P pics.py tread;;
station) $P seen.py && $P st1.py && $P pics.py wide && $P atlas.py 31 31 scope && $P atlas.py 16 24 scope_s && $P st2.py;;
pictures) $P pics.py pano ring stones tiles;;
esac
