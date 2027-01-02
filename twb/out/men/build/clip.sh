#!/bin/sh
# clip.sh name cols size "clip:kind:t:az:dist:y" ... : poses close by in the grey room -> out/men/shots/x/name.jpg
O=/tmp/twb;cd $O;mkdir -p out/men/shots/x;EXTRA=${EXTRA-'&model=out/men/work/men_new.glb&clips=out/men/work/clips_new.glb'};n=$1;c=$2;z=$3;shift 3;J=$(python3 - "$@" <<'P'
import sys,json
J=[]
for i,v in enumerate(sys.argv[1:]):
    a=v.split(':')+['']*6;J.append(dict(t=float(a[2] or 1),name='%02d_%s_%s'%(i,a[0],a[1]),js=f"(()=>{{const q=new URLSearchParams(location.search);const H=window.SETQ;H({{clip:'{a[0]}',kind:'{a[1] or 'guardHood'}',az:{a[3] or 30},dist:{a[4] or 3},y:{a[5] or .95}}})}})()"))
print(json.dumps(J))
P
)
timeout 900 sh tools/heavy.sh node out/men/build/many.mjs "out/men/build/close.html?close=1$EXTRA" out/men/shots/x/$n.jpg $c $z "$J"
