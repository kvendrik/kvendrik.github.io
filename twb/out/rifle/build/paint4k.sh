#!/bin/sh
# both sheets at full size, one after the other in the queue
cd "$(dirname "$0")/../work"; for a in ${1:-A B}; do sh ../../../tools/heavy.sh /tmp/twb-extra/models/venv/bin/python ../build/paint.py 4096 $a; done
