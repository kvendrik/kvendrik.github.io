#!/bin/sh
# my copy of the scene code: src/ plus anim4's coming 4-rifle and 5-suppressor, to try my stretch on the rifle's new place across the knee
cd /tmp/twb; cp -r src/. out/down/w/src/; [ -n "$A4" ] && cp out/anim4/w/src/shots/4-*.js out/anim4/w/src/shots/5-*.js out/down/w/src/shots/; true
cp view/opening.html out/down/w/view/
