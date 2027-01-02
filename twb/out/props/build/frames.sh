#!/bin/sh
# frames.sh file t1 t2 ... : contact sheet of rollOpen in work/a.png
cd /tmp/twb; G=out/props/work; f=$1; shift; L=""; for t in "$@"; do L="$L $G/f$t.png"; done; T="$@"; set --; for t in $T; do set -- "$@" "f$t" "m=$f&clip=rollOpen&t=$t&cam=.02,.74,.72&to=-.05,0,.02&fov=50"; done; sh out/props/build/shot.sh 800x450 "$@" >/dev/null; /tmp/twb-extra/models/venv/bin/python out/props/build/sheet.py $G/a.png 3 850 $L
