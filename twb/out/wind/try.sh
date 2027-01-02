#!/bin/sh
# src/wind-far-try.js is the one I work on; it is looked at through src/ledge-wf.js (ledge=../../src/ledge-wf.js) and goes into the game with: sh out/wind/try.sh in
cd "$(dirname "$0")/../.."
if [ "$1" = in ]; then cp src/wind-far.js old/windfar2/wind-far-$(date +%H%M).js; cp src/wind-far-try.js src/wind-far.js; else sed "s#from './wind-far.js'#from './wind-far-try.js'#" src/ledge.js > src/ledge-wf.js; fi
