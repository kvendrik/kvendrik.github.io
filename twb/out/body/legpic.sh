#!/bin/sh
# legs in the game without installing them: legpic.sh <glb from O> <out jpg> [times]
cd /tmp/twb; D=shots/body/lp; rm -rf $D; T=${3:-5.5,12,21.5,46,54,66.5} PAGE=out/legs/build/opening.html SEC=150 sh tools/heavy.sh node out/body/film.mjs $D 0 1 1 960x540 0 1 "&people=0&nofade=1&legs=$1" >$D.log 2>&1
/tmp/twb-extra/legsvenv/bin/python - $D $2 <<'P'
import cv2,glob,sys,numpy as np
r=[cv2.imread(f) for f in sorted(glob.glob(sys.argv[1]+'/*.jpg'))]
if len(r)%2:r.append(r[0]*0)
cv2.imwrite(sys.argv[2],np.vstack([np.hstack(r[i:i+2]) for i in range(0,len(r),2)]),[1,87])
P
cat $D.log
