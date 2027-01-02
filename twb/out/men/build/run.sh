#!/bin/sh
# run.sh name cols size "t:look:fov[:y] ..." [extra page parameters] : many aims from one loaded page -> out/men/shots/x/name.jpg
O=/tmp/twb;cd $O;mkdir -p out/men/shots/x
V=$(echo "$4" | tr ' ' ';'); J=$(python3 -c "
import sys,json
print(json.dumps([{'t':float(v.split(':')[0]),'name':v.split(':')[1]+'_'+v.split(':')[0].replace('.','p')} for v in sys.argv[1].split()]))" "$4")
timeout 900 sh tools/heavy.sh node out/men/build/many.mjs "view/men.html?views=$V$5" out/men/shots/x/$1.jpg $2 $3 "$J"
