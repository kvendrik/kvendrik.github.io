# crops of the single pictures of one vary/film run: crop.py folder out x0 y0 x1 y1 cols [scale]
import sys,glob,os
from PIL import Image,ImageDraw,ImageFont
d,o=sys.argv[1:3];x0,y0,x1,y1,c=[int(v) for v in sys.argv[3:8]];k=float(sys.argv[8]) if len(sys.argv)>8 else 1
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14);I=[]
for f in sorted(glob.glob(d+'/*.jpg')):
    x=Image.open(f).convert('RGB').crop((x0,y0,x1,y1));x=x.resize((round(x.width*k),round(x.height*k)),Image.LANCZOS);ImageDraw.Draw(x).text((4,2),os.path.basename(f)[:-4],fill=(255,255,0),font=F,stroke_width=2,stroke_fill=(0,0,0));I.append(x)
w,h=I[0].size;S=Image.new('RGB',(w*c,h*-(-len(I)//c)))
for i,x in enumerate(I): S.paste(x,((i%c)*w,(i//c)*h))
S.save(o,quality=90);print(S.size)
