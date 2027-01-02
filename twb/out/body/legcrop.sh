#!/bin/sh
# knees in the game at full size: legcrop.sh <glb from O> <out jpg>
cd /tmp/twb; rm -rf shots/body/lq; T=21.5,46,66.5 PAGE=out/legs/build/opening.html SEC=150 sh tools/heavy.sh node out/body/film.mjs shots/body/lq 0 1 1 1920x1080 0 1 "&people=0&nofade=1&legs=$1" | tail -1; /tmp/twb-extra/legsvenv/bin/python - $2 <<'P'
import cv2,numpy as np,sys
d='shots/body/'
a,b,c=[cv2.imread(d+'lq/%s.jpg'%n) for n in('02150','04600','06650')]
W=np.vstack([np.hstack([a[500:1080,280:1000],a[500:1080,1080:1800]]),np.hstack([b[680:1080,150:870],b[680:1080,1080:1800]]),np.hstack([c[680:1080,100:820],c[680:1080,1100:1820]])])
cv2.imwrite(sys.argv[1],W,[1,90])
P
