#!/bin/sh
# sh shots.sh out.jpg WxH cols "params" "params" ... : pictures from the real renderer (view/men.html, close=1) in one sheet
O=/tmp/twb;cd $O;out=$1;size=$2;cols=$3;shift 3;T=$(mktemp -d /tmp/twb-extra/menwork/sh.XXXX);i=0;A="";for p in "$@";do i=$((i+1));f=$T/$(printf %02d $i).png;set -- "$@";eval "P$i=\$p";A="$A $i";done
n=$i;i=1;set --;while [ $i -le $n ];do eval "p=\$P$i";set -- "$@" "view/men.html?close=1&dpr=1&gl=1&nofx&$p" "$T/$(printf %02d $i).png";i=$((i+1));done
sh tools/heavy.sh node tools/shot.mjs "$@" --size $size 2>&1 | grep -v backend
python3 -c "
import sys,glob;from PIL import Image
I=[Image.open(f).convert('RGB') for f in sorted(glob.glob('$T/*.png'))];c=$cols;w,h=I[0].size;r=(len(I)+c-1)//c;o=Image.new('RGB',(w*c,h*r))
for i,x in enumerate(I):o.paste(x,((i%c)*w,(i//c)*h))
o.save('$out',quality=92)";rm -rf $T
