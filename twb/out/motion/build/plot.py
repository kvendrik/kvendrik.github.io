import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
from an import *
from PIL import Image,ImageDraw
names=sys.argv[2:];W=2000;H=170;im=Image.new('RGB',(W,H*len(names)),(20,20,20));d=ImageDraw.Draw(im)
for k,n in enumerate(names):
    c=load(n);P,Q,yaw,pel,v=info(c);sp=np.hypot(v[:,0],v[:,2]);ys=np.gradient(gf(yaw,20))*FPS*57.3;y0=H*k+H-10
    x=lambda i:i/c.n*W
    for s in range(0,int(c.n/60)+1,5): d.line([(x(s*60),y0-H+10),(x(s*60),y0)],fill=(60,60,60));d.text((x(s*60)+1,y0-10),str(s),fill=(150,150,150))
    d.line([(x(i),y0-sp[i]*70) for i in range(0,c.n,4)],fill=(255,220,0));d.line([(x(i),y0-70-ys[i]*.4) for i in range(0,c.n,4)],fill=(0,180,255));d.text((5,y0-H+14),n+'  yellow speed (70px=1m/s) blue turn rate',fill=(255,255,255))
im.save(sys.argv[1])
