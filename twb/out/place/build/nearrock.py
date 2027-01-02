# grain of the granite for flanks that the storyboard camera saw edge-on (ledge.js): scanned rock (Poly Haven rock_boulder_dry + mossy_rock, CC0) in the contrast of the stones in the picture. -> assets/place/rock_near.webp , 0.4 = mean. python build/nearrock.py
import numpy as np,cv2,os
from PIL import Image; OUT=os.environ.get('OUT','../../assets/place/')
def load(n): a=cv2.imread(f'dl/{n}/diff.jpg')[...,::-1].astype(np.float32)/255; a=cv2.resize(a,(1024,1024),interpolation=cv2.INTER_AREA); return np.where(a<.04,a/12.92,((a+.055)/1.055)**2.4)
def low(a,s): fx=np.fft.rfftfreq(1024); fy=np.fft.fftfreq(1024)[:,None]; return np.fft.irfft2(np.fft.rfft2(a)*np.exp(-2*(np.pi*s)**2*(fx*fx+fy*fy)),a.shape)
a,b=load('rock_boulder_dry'),load('mossy_rock'); a/=a.mean((0,1)); b/=b.mean((0,1)); n=low(np.random.default_rng(4).standard_normal((1024,1024)),60); n/=n.std(); w=np.clip((n-.35)/.35,0,1)[...,None]; y=lambda c:c.mean(-1,keepdims=True)
a=(y(a)+(a-y(a))*.6)*y(a)**1.3; b=y(b)+(b-y(b))*.45+0; c=a*(1-w)+b*w; l=np.log(np.maximum(y(c),.02)); l2=np.stack([low(l[...,0],90)],-1); c=c*np.exp(-l2*.8); c/=np.median(y(c)); print('log std',np.log(y(c)).std().round(2)); Image.fromarray((np.clip(c*.4,0,1)*255).astype(np.uint8)).save(OUT+'rock_near.webp',quality=84,method=6); print(os.path.getsize(OUT+'rock_near.webp')//1024,'KB')
