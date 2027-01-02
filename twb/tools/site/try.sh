#!/bin/sh
# The whole site with the newest game beside the real repository, to look at pieces in the real Studio without touching it: sh tools/site/try.sh <repository> [folder]   then ROOT=<folder>/public node tools/site/real.mjs ...
cd "$(dirname "$0")/../.." || exit 1; R=$1; D=${2:-../rel/site}; mkdir -p "$D/public" "$D/studio/projects"
for f in "$R"/public/*; do n=$(basename "$f"); [ $n = twb ] || [ $n = studio ] || ln -sfn "$f" "$D/public/$n"; done
for f in scripts portals node_modules package.json; do ln -sfn "$R/$f" "$D/$f"; done; rm -rf "$D/public/studio"; cp -r "$R/public/studio" "$D/public/studio"; cp "$R"/studio/*.js "$D/studio/"; cp "$R"/studio/projects/*.json "$D/studio/projects/"
sh tools/pack.sh ../rel/try | tail -1; mkdir -p "$D/public/twb"; ln -sfn "$PWD/tools/site/site/models" "$D/public/twb/models"
python3 tools/site/site.py ../rel/try "$D" && python3 tools/site/pieces.py ../rel/try "$D/public/twb"; cp tools/site/moments/moments.json "$D/public/twb/"
python3 tools/site/manifest.py && cp tools/site/site/twb.json "$D/studio/projects/twb.json"; (cd "$D" && bun scripts/studio.mjs)
