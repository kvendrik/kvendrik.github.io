# contact sheets from single pictures: python3 out/canvas/sheet.py folder out_ [cellwidth cols rows [from to]]
import sys,os,glob
from PIL import Image,ImageDraw,ImageFont
d,o=sys.argv[1:3];cw,c,r=[int(x) for x in (sys.argv[3:6] or [500,4,4])];a,b=[float(x) for x in (sys.argv[6:8] or [0,999])]
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',15)
L=sorted([f for f in glob.glob(d+'/*.jpg') if a-1e-6<=float(os.path.basename(f)[:-4])<=b+1e-6],key=lambda f:float(os.path.basename(f)[:-4]))
for k in range(0,len(L),c*r):
    I=[]
    for f in L[k:k+c*r]:
        x=Image.open(f).convert('RGB');x=x.resize((cw,round(x.height*cw/x.width)),Image.LANCZOS);ImageDraw.Draw(x).text((6,4),os.path.basename(f)[:-4],fill=(255,255,0),font=F,stroke_width=2,stroke_fill=(0,0,0));I.append(x)
    w,h=I[0].size;S=Image.new('RGB',(w*c,h*-(-len(I)//c)))
    for i,x in enumerate(I): S.paste(x,((i%c)*w,(i//c)*h))
    n=f'{o}{k//(c*r):02d}.jpg';S.save(n,quality=88);print(n,S.size)
