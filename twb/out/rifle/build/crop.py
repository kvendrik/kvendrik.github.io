# crop.py out.jpg W  img:x,y,w,h ...   crops (in parts of the picture), two in a row, each W wide
import sys; from PIL import Image
W=int(sys.argv[2]); L=[]
for s in sys.argv[3:]:
    f,b=s.rsplit(':',1); im=Image.open(f).convert('RGB'); x,y,w,h=map(float,b.split(',')); w0,h0=im.size; c=im.crop((int(x*w0),int(y*h0),int((x+w)*w0),int((y+h)*h0))); L.append(c.resize((W,int(c.height*W/c.width)),Image.LANCZOS))
R=[L[i:i+2] for i in range(0,len(L),2)]; o=Image.new('RGB',(W*min(2,len(L)),sum(max(c.height for c in r) for r in R))); y=0
for r in R:
    for i,c in enumerate(r): o.paste(c,(i*W,y))
    y+=max(c.height for c in r)
o.save(sys.argv[1],quality=90)
