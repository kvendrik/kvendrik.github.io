#!/bin/sh
# sh go.sh name url size : one picture, waits at most 55 s
cd "$(dirname "$0")/../../.."; O=out/families/shots/$1.jpg; rm -f $O; nohup sh tools/heavy.sh node out/families/build/pic.mjs $O "$2" $3 > out/families/tmp/$1.log 2>&1 &
cd "$(dirname "$0")/../../.."; for i in $(seq 54); do sleep 1; [ -f out/families/shots/$1.jpg ] && break; done; grep -v "reserved outside" out/families/tmp/$1.log | cut -c1-600
