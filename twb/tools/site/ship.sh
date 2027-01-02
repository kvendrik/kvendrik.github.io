#!/bin/sh
# Puts a tested pack into the site's repo and builds it; commit and push come after it: sh tools/site/ship.sh <pack> <repo>
set -e; cd "$(dirname "$0")/../.."; P=$1; R=$2
python3 tools/site/site.py "$P" "$R" | tail -1; cp tools/site/site/twb.json "$R/studio/projects/twb.json"; cp tools/site/moments/moments.json "$R/public/twb/"; python3 tools/site/source.py "$R" | tail -1
cd "$R"; bun run build 2>&1 | tail -1; git checkout -- public/wine; bun test studio 2>&1 | grep -E "pass|fail"; git add -A public/twb public/studio studio scripts twb; git diff --cached --shortstat
