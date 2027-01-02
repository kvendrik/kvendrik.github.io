S=/tmp/twb-extra;L="$S/menvenv/bin/python look.py size=560,560"; $L k=garrow az=0,40,-90 at=0,1.68,.03 h=.40 hide=gogglesDown,mask row=3 o=$S/menwork/l2.jpg;  $L k=${1:-guardHood} az=0,45,-90 at=0,1.66,.03 h=.44 row=3 o=$S/menwork/l3.jpg;python3 -c "
from PIL import Image
I=[Image.open(f'$S/menwork/l{i}.jpg') for i in(2,3)];o=Image.new('RGB',(1680,1120))
for i,x in enumerate(I):o.paste(x,(0,560*i))
o.save('$S/menwork/m.jpg',quality=90)"
