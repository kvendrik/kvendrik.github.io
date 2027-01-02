#!/bin/sh
# For tests: puts the page of the moments beside a packed game (on the site tools/site/pieces.py does it): sh tools/site/moments/put.sh <folder of the game, e.g. tools/site/moments/www/twb>
cd "$(dirname "$0")/../../.." || exit 1; D=$1; [ -f "$D/index.html" ] || { echo "no game in $D"; exit 1; }
grep -q 'parent.SOUNDS' "$D/index.html" || echo "warning: this pack is older than the sound hook of view/play.html, the moments will be silent when the game runs"
mkdir -p "$D/clips"; cp view/moment.html "$D/moment.html"; cp -f tools/site/site/clips/* "$D/clips/" 2>/dev/null; cp -f tools/site/moments/moments.json "$D/clips/moments.json"; ls "$D/clips" | wc -l
