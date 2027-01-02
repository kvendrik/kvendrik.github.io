#!/bin/sh
# After a release: NEW=1 sh tools/site/moments/all.sh <folder> [names]   throws the old pictures away first; then sh tools/heavy.sh node tools/site/moments/clip.mjs
# records everything that is still missing, a turn of about a minute at a time: sh tools/site/moments/all.sh <folder with twb/ in it> [names]   (TRY=12: only to look)
cd "$(dirname "$0")/../../.." || exit 1; W=$1; shift; L=${*:-$(python3 -I -c "import json;L=json.load(open('tools/site/moments/moments.json'));o=['Sniper','Hands','Mission'];print(*[m['id'] for g in o for m in L if m['group']==g])")}
[ -z "$NEW" ] || for i in $L; do rm -rf "tools/site/moments/tmp/$i"; done
n=0; while [ $n -lt 80 ]; do sh tools/heavy.sh node tools/site/moments/record.mjs "$W" $L; r=$?; [ $r = 3 ] || break; n=$((n+1)); done; echo all done $r
