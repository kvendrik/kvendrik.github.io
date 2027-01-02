#!/bin/sh
# copy of the game's sources with my own drafts (out/canvas/shots) on top, for tests that touch nobody: sh out/canvas/dev.sh
O=/tmp/twb; W=$O/out/canvas/w; mkdir -p $W/src $W/view; rm -rf $W/src; cp -r $O/src $W/src; cp $O/view/opening.html $W/view/; cp $O/out/canvas/shots/*.js $W/src/shots/
