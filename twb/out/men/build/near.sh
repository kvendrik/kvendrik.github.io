#!/bin/sh
# near.sh name "az:t ..." : hands and face at the lighter, close (crops of big pictures of the grey room). env EXTRA
O=/tmp/twb;cd $O;a="";n=0;for v in $2;do a="$a lighter:garrow:${v#*:}:${v%:*}:1.15:1.32";n=$((n+1));done
sh out/men/build/clip.sh $1 $n 1300x1300 $a | grep -i "err\|fail";python3 - $1 ${3:-350,330,1000,980} <<'P'
import sys;from PIL import Image
f=f'out/men/shots/x/{sys.argv[1]}.jpg';i=Image.open(f);c=[int(v) for v in sys.argv[2].split(',')];n=i.width//1300;w,h=c[2]-c[0],c[3]-c[1];o=Image.new('RGB',(n*w,h))
for k in range(n):o.paste(i.crop((k*1300+c[0],c[1],k*1300+c[2],c[3])),(k*w,0))
o.save(f,quality=90)
P
