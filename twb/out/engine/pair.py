# pairs of pictures with the difference: pair.py out.jpg dirA dirB names...   (top: A, bottom: B, right: difference x4)
import sys;from PIL import Image,ImageChops
o,a,b,*n=sys.argv[1:];R=[]
for k in n:
    A=Image.open(f'{a}/{k}.jpg').convert('RGB');B=Image.open(f'{b}/{k}.jpg').convert('RGB');D=ImageChops.difference(A,B).point(lambda v:min(255,v*4));R.append((A,B,D));h=D.convert('L').histogram();print(k,'mean diff %.2f'%(sum(i*v for i,v in enumerate(h))/sum(h)/4))
w,h=R[0][0].size;W=int(640);H=int(h*W/w);s=Image.new('RGB',(W*3,H*len(R)))
for j,r in enumerate(R):
    for i,x in enumerate(r): s.paste(x.resize((W,H),Image.LANCZOS),(i*W,j*H))
s.save(o,quality=90)
