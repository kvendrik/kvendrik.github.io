#!/bin/sh
# sh g.sh name query size cols times : pictures of the game
cd "$(dirname "$0")/../../.."; rm -f out/families/shots/$1.jpg; nohup sh tools/heavy.sh node tools/playpic.mjs out/families/shots/$1.jpg "$2" $3 $4 "$5" "$6" > out/families/tmp/$1.log 2>&1 &
cd "$(dirname "$0")/../../.."; for i in $(seq 55); do sleep 1; [ -f out/families/shots/$1.jpg ] && break; done; grep -v "GPU stall\|reserved outside" out/families/tmp/$1.log | cut -c1-400
