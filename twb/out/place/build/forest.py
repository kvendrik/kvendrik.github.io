# the snow on the far trees of the valley was painted as bright single points and read as noise at player size: their light is taken back towards the tone round them, crowns and gaps stay. reads plates/valley_pano.webp, writes valley.webp
import numpy as np,sys,os,cv2; sys.path.insert(0,'build'); import tone
from PIL import Image
OUT=os.environ.get('OUT','../../assets/place/'); a=np.asarray(Image.open('plates/valley_pano.webp').convert('RGB'),np.float32)/255; L=np.log(tone.lin(a)+1e-4).astype(np.float32); blur=lambda x,s:cv2.GaussianBlur(x,(0,0),s); sm=lambda p,q,x:(lambda t:t*t*(3-2*t))(np.clip((x-p)/(q-p),0,1))
y=L@np.array([.25,.6,.15],np.float32); lo=blur(y,3.); hf=y-lo; act=blur(np.abs(hf),9.); med=float(np.percentile(y,30)); dark=sm(np.log(.10),np.log(.035),blur(y,9.)); busy=sm(.06,.16,act); m=dark*busy; print('share',m.mean().round(3),a.shape)
hf2=np.where(hf>0,.16*np.tanh(hf/.32),hf*.75); o=L+((hf2-hf)*m)[...,None]; out=tone.srgb(np.clip(np.exp(o)-1e-4,0,1)); Image.fromarray((out*255+np.random.default_rng(1).random(out.shape)-.5).round().clip(0,255).astype(np.uint8)).save(OUT+'valley.webp',quality=88,method=6); print(os.path.getsize(OUT+'valley.webp')//1024,'KB')
if len(sys.argv)>1:
    h,w=a.shape[:2]; f=lambda x:(x[int(h*.35):int(h*.95),int(w*.2):int(w*.6)]*255).clip(0,255).astype(np.uint8); Image.fromarray(np.concatenate([f(np.sqrt(a)),f(np.sqrt(out)),f(np.dstack([m]*3))],1)).resize((1800,int(1800*(h*.6)/(w*.4*3))),3).save(sys.argv[1],quality=88)
