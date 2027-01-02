#!/bin/sh
# usage: look.sh out.png "params" ... pictures of work/test.glb (or $M) side by side, $SZ each
O=/tmp/twb; cd $O; D=out/hands/work/look; mkdir -p $D; out=$1; shift; A=""; i=0; set -- "$@"
n=$#; k=0; for p in "$@"; do k=$((k+1)); A="$A|view/view.html?m=${M:-out/hands/work/test.glb}&dpr=1&$p|$D/$k.png"; done
IFS='|'; set -f; set -- $A; shift; unset IFS
sh tools/heavy.sh node tools/shot.mjs "$@" --wait 300 --size ${SZ:-900x900} | cut -c1-150
/tmp/twb-extra/models/venv/bin/python - $n $out ${COL:-3} <<'P'
import sys
from PIL import Image
n=int(sys.argv[1]);c=min(n,int(sys.argv[3]));i=[Image.open(f'out/hands/work/look/{k+1}.png').convert('RGB') for k in range(n)];w,h=i[0].size;W=Image.new('RGB',(c*w,((n+c-1)//c)*h))
for k,x in enumerate(i): W.paste(x,((k%c)*w,(k//c)*h))
W.save(sys.argv[2])
P
