#!/bin/sh
# out/wnear/go.sh name WxH cols times [js] [crop] [query]   one picture into shots/wn/name.jpg
cd /tmp/twb && sh tools/heavy.sh node out/wnear/snap.mjs shots/wn/$1.jpg $2 $3 "$4" "&wn=1$7" "$5" $6 2>&1 | grep -v "GPU stall" | cut -c1-700 | tail -12
