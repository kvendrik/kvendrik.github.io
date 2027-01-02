#!/bin/sh
# close pictures of a hand from his own eye: sh out/canvas/close.sh name "L:28.4 L:29.5 R:18.25" [fov] [cols]
O=/tmp/twb; cd $O; mkdir -p out/canvas/tmp; sh out/canvas/dev.sh
python3 - "$2" "${3:-17}" > out/canvas/tmp/$1.json <<'P'
import sys,json
out=[]
for w in sys.argv[1].split():
    q=w.split(':');s,t=q[0],float(q[1]);f=q[2] if len(q)>2 else sys.argv[2]
    js="C.camTry=null;const c=C.THREE,h=C.S.at(t)&&C.head(t),p=new c.Vector3().setFromMatrixPosition(h),m=C.S.w('%s'),q=new c.Vector3(0,.07,-.01).applyMatrix4(m).sub(p).normalize();C.camTry=[p.x,p.y,p.z,Math.atan2(-q.x,-q.z)*57.3,Math.asin(q.y)*57.3,0,%s]"%(s,f)
    out.append([t,js,f"{s} {t}"])
print(json.dumps(out))
P
sh tools/heavy.sh node out/canvas/vary.mjs shots/canvas/$1.jpg 660x372 ${4:-3} @out/canvas/tmp/$1.json
