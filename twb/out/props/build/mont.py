import sys
from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); L=[Image.open(f).convert('RGB') for f in sys.argv[4:]]
L=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in L]; h=max(i.height for i in L); r=(len(L)+c-1)//c; O=Image.new('RGB',(c*w,r*h))
for k,i in enumerate(L): O.paste(i,(k%c*w,k//c*h))
O.save(o,quality=92)
