# tiles of valley.py -> assets/place/valley.webp (colour and soft edge) and its entry in backdrop.json . Its broad light and colour follow the painting, so with the naked eye nothing changes; the trees are ours.
import numpy as np,json,os,glob,cv2,sys,OpenEXR
from PIL import Image; from scipy.ndimage import gaussian_filter as gf
OUT=os.environ.get('OUT','../../assets/place/'); AZ0,AZ1,EL0,EL1=-15.,13.4,-16.9,-6.2; DEG=.0058; W,H=int((AZ1-AZ0)/DEG),int((EL1-EL0)/DEG); GAIN=3.2
lin=lambda x:np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4); srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-9)**(1/2.4)-.055)
R=np.zeros((H,W,4),np.float32)
for f in sorted(glob.glob('tmp/tiles_valley/*.exr')):
    b=json.load(open(f+'.json'))
    with OpenEXR.File(f) as x: a=x.channels()['RGBA'].pixels.astype(np.float32)
    x0=int((b[0]-AZ0)/(AZ1-AZ0)*W+1e-3); y1=int((b[2]-EL0)/(EL1-EL0)*H+1e-3); y0=H-y1-a.shape[0]; yy=max(y0,0); a=a[yy-y0:]; a=a[:H-yy,:W-x0]; R[yy:yy+a.shape[0],x0:x0+a.shape[1]]=a
al=R[...,3]; R=R[...,:3]
I=lin(np.asarray(Image.open(OUT+'inset.webp').convert('RGB')).astype(np.float32)/255)*GAIN; ih,iw=I.shape[:2]; az=AZ0+(np.arange(W)+.5)*DEG; el=EL1-(np.arange(H)+.5)*DEG; A,E=np.meshgrid(az,el)
P=cv2.remap(I.astype(np.float32),((A+20)/34*iw-.5).astype(np.float32),((3-E)/24*ih-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
low=lambda a,s:cv2.resize(gf(cv2.resize(a,(W//8,H//8),interpolation=cv2.INTER_AREA),(s/DEG/8,s/DEG/8,0),mode='nearest'),(W,H),interpolation=cv2.INTER_LINEAR)
m=(al>.5).astype(np.float32)[...,None]; Rm=low(np.repeat(m,3,2),.55); LR=low(R*m,.55)/np.maximum(Rm,.02); LP=low(P,.55); y=(LP*[.25,.6,.15]).sum(-1,keepdims=True); LP=y+(LP-y)*.97; LP=LP*1.04       # the colour of the painting; ledge.js makes the whole background greyer in the scope
k=float(os.environ.get('MATCH','.90')); G=(LP/np.maximum(LR,1e-4))**k; O=R*np.clip(G,.15,3); print('mean of the painting',P.mean((0,1)).round(4),'of ours',R.mean((0,1)).round(4),'after',O.mean((0,1)).round(4))
# snow keeps the hue that snow has in the painting: the broad colour there is that of brown rock and made open snow on the spur beige and flat
_y=lambda a:(a*[.25,.6,.15]).sum(-1,keepdims=True); _s=(A<-5.5)&(E>-12)&(al>.5); _p=P[_s]; _q=_y(_p)[:,0]; hue=_p[_q>np.quantile(_q,.90)].mean(0); hue=hue/(hue*[.25,.6,.15]).sum(); yr=_y(R); top=float(np.quantile(yr[_s],.97)); sn=np.clip((yr/top-.20)/.18,0,1)*np.clip((-2.5-A)/3,0,1)[...,None]*np.clip((E+16.5)/2,0,1)[...,None]; yo=_y(O); O=O*(1-.8*sn)+yo*hue*(1.18*.8)*sn; print('hue of snow in the painting',hue.round(3))
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
left=np.interp(E,[-17,-14,-11,-8,-5],[-9.0,-9.6,-11.3,-12.9,-14.2]); right=np.interp(E,[-17,-14,-11,-8,-6],[8.2,8.8,10.4,12.2,13.0]); wob=.30*cv2.resize(gf(np.random.default_rng(3).standard_normal((H//16,W//16)),5)*18,(W,H),interpolation=cv2.INTER_LINEAR)
M=sm(-.45,.65,A-left+wob)*sm(.45,-.65,A-right+wob)*sm(EL1,EL1-.9,E+wob*.5)*np.clip(al,0,1); M[al<.5]=0
O=np.where(m>0,O,P); out=np.dstack([srgb(np.clip(O/GAIN,0,1)),M]); u8=(out*255+np.random.default_rng(1).random(out.shape)*.999).clip(0,255).astype(np.uint8); Image.fromarray(u8,'RGBA').save(OUT+'valley.webp',quality=int(os.environ.get('Q','82')),method=6,exact=True)
B=json.load(open(OUT+'backdrop.json')); B['valley']=[AZ0,AZ0+W*DEG,EL1-H*DEG,EL1]; json.dump(B,open(OUT+'backdrop.json','w')); print('valley',u8.shape,os.path.getsize(OUT+'valley.webp')//1024,'KB')
