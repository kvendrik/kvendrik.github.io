"""sheet.py out.jpg cols width a.png b.png ... : contact sheet for looking"""
import sys;from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);I=[Image.open(f).convert('RGB') for f in sys.argv[4:]];I=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in I]
R=[I[k:k+c] for k in range(0,len(I),c)];H=sum(max(i.height for i in r) for r in R);S=Image.new('RGB',(w*c,H));y=0
for r in R:
    for k,i in enumerate(r):S.paste(i,(k*w,y))
    y+=max(i.height for i in r)
S.save(o,quality=90)
