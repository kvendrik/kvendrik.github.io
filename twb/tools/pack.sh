#!/bin/sh
# Packs the game, one command: sh tools/pack.sh [folder, default pack-new]
# Heavy pieces wait for their turn (tools/heavy.sh), about a minute each; what has not changed is not made again. New files in the game: sh tools/heavy.sh node tools/files.mjs tools/files.txt first.
cd "$(dirname "$0")/.." || exit 1; OUT=${1:-pack-new}
while :; do python3 tools/pack.py jobs; r=$?; [ $r = 0 ] && break; [ $r = 3 ] || exit 1; sh tools/heavy.sh python3 tools/pack.py work 60; r=$?; [ $r = 0 ] || [ $r = 3 ] || exit 1; done
python3 tools/pack.py write "$OUT" || exit 1
sed -n '/<script type="module">/,/<\/script>/p' "$OUT/index.html" | sed '1d;$d' > pack-cache/page.mjs; node --check pack-cache/page.mjs || exit 1
for f in $(find "$OUT/src" "$OUT/vendor" -name '*.js'); do cp "$f" pack-cache/x.mjs; node --check pack-cache/x.mjs || { echo "$f"; exit 1; }; done; echo scripts fine
