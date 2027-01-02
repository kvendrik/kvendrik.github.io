# contact sheets of the film with the time and what is said: python3 tools/sheets.py <dir> <out prefix> <from s> <to s> [fps 4] [cols 5] [per 20]
import sys,json,os
from PIL import Image,ImageDraw,ImageFont
d,o,a,b=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]);fps=float(sys.argv[5]) if len(sys.argv)>5 else 4;c=int(sys.argv[6]) if len(sys.argv)>6 else 5;n=int(sys.argv[7]) if len(sys.argv)>7 else 20
cues=json.load(open('assets/opening/cues.json'));F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',15) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') else ImageFont.load_default(15)
I=[i for i in range(round(a*fps),round(b*fps))];k=0
while I[k*n:(k+1)*n]:
    P=I[k*n:(k+1)*n];im=[]
    for i in P:
        f=f'{d}/{i:05d}.jpg'
        if not os.path.exists(f): im.append(None);continue
        x=Image.open(f).convert('RGB');q=ImageDraw.Draw(x);t=i/fps;s=next((u for u in cues if u['start']-.05<=t<u['end']+.2),None)
        q.text((6,4),f'{t:.2f}',fill=(255,255,0),font=F,stroke_width=2,stroke_fill=(0,0,0))
        if s: q.text((6,x.height-22),(s['who'][0]+': '+s['text'])[:70],fill=(255,255,255),font=F,stroke_width=2,stroke_fill=(0,0,0))
        im.append(x)
    w,h=next(x.size for x in im if x);r=-(-len(P)//c);S=Image.new('RGB',(w*c,h*r))
    for j,x in enumerate(im):
        if x: S.paste(x,((j%c)*w,(j//c)*h))
    if S.width>2560: S.thumbnail((2560,9999))
    S.save(f'{o}{k:02d}.jpg',quality=88);k+=1
print(k,'sheets')
