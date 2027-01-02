#!/bin/sh
# one turn at the browser: what is drawn is decided when the turn comes (slot-<n>.txt = options and views for views.mjs, one per line)
cd /tmp/twb; F=out/place/light/slot-$1.txt; [ -s $F ] || exit 0; mv $F $F.run
python3 - "$F.run" <<'P'
import sys,subprocess
a=[l.rstrip('\n') for l in open(sys.argv[1]) if l.strip()]
sys.exit(subprocess.run(['timeout','280','node','out/place/build/views.mjs',*a]).returncode)
P
