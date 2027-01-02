# the left mountain: pano.py joins two paintings there, and the rock of one was brown and soft beside the blue-black rock of the other. This brings that wall to the colour and sharpness of the good face and gives the summits the last orange light of open1-smoke.jpg / open4-suppressor.jpg.
# reads plates/left_pano.webp (the result of pano.py), writes assets/place/left.webp . python build/leftface.py [preview.jpg]
import numpy as np,sys,os,cv2; sys.path.insert(0,'build'); import tone
from PIL import Image
OUT=os.environ.get('OUT','../../assets/place/'); a=np.asarray(Image.open('plates/left_pano.webp').convert('RGB'),np.float32)/255; h,w=a.shape[:2]; L=np.log(tone.lin(a)*3.2+1e-4).astype(np.float32); az=-72+(np.arange(w)+.5)/w*72; el=32-(np.arange(h)+.5)/h*58; AZ,EL=np.meshgrid(az,el); D=w/72.
sm=lambda a_,b_,x:(lambda t:t*t*(3-2*t))(np.clip((x-a_)/(b_-a_),0,1)); lum=lambda l:l@np.array([.25,.6,.15],np.float32); blur=lambda x,s:cv2.GaussianBlur(x,(0,0),s)
# sky: from the top down to the first dark or grainy point
Y=np.exp(lum(L)); gr=np.abs(Y-blur(Y,2.5))/(blur(Y,2.5)+1e-4); blue=(np.exp(L[...,2])/(np.exp(L[...,0])+1e-4)); rock_=((gr>.05)|(blue<1.55)); rock_=cv2.morphologyEx(rock_.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5))); run=blur(rock_.astype(np.float32),5.)>.5; run[:int(h*.12)]=False; sky=run.argmax(0).astype(np.float32); sky=cv2.medianBlur(sky[None].astype(np.float32),5)[0]; below=(np.arange(h)[:,None]-sky[None])/D      # degrees under the skyline
land=sm(-.02,.06,below)
# rock against snow
dark=blur(lum(L),2.0); warm=blur(np.exp(L[...,0]-L[...,2]),4.); rk=np.maximum(sm(-2.0,-2.9,dark),sm(.68,.86,warm)*sm(9,5,EL))*land; print('rock share',rk.mean())
win=sm(-66,-57,AZ)*sm(-27.5,-32.5,AZ)*sm(-13,-8,EL); ref=(AZ>-30)&(AZ<-14)&(EL<4)&(EL>-9); m=rk[ref][:,None]; rf=(L[ref]*m).sum(0)/m.sum(); print('rock there',np.exp(rf))
s=int(1.0*D); q=4; dn=lambda x:cv2.resize(x,(w//q,h//q),interpolation=cv2.INTER_AREA); up=lambda x:cv2.resize(x,(w,h),interpolation=cv2.INTER_LINEAR); wq=dn(rk.astype(np.float32)); lo=np.dstack([blur(dn((L[...,i]*rk).astype(np.float32)),s/q)/(blur(wq,s/q)+1e-3) for i in range(3)]); lo=up(lo); print('rock here',np.exp((lo*(rk*win)[...,None]).sum((0,1))/(rk*win).sum()))
sh=L+.6*(L-np.dstack([blur(L[...,i],2.2) for i in range(3)]))+.40*(L-np.dstack([blur(L[...,i],9.) for i in range(3)])); k=(win*rk)[...,None]; new=sh-(lo-(rf+np.array([.10,.05,.0],np.float32)))*np.float32(.86); o=L*(1-k)+new*k
# snow between the rocks there: a little cooler and as crisp
k2=(win*land*(1-rk))[...,None]; o=o*(1-k2)+(L+.7*(L-np.dstack([blur(L[...,i],2.2) for i in range(3)]))+np.array([-.10,-.03,.03],np.float32))*k2
# the last sun on the summits
n=lambda s_,sd:(lambda z:z/z.std())(cv2.resize(blur(np.random.default_rng(sd).standard_normal((h//8,w//8)).astype(np.float32),s_*D/8),(w,h),interpolation=cv2.INTER_CUBIC)); reach=3.6+1.5*n(1.2,3)+.6*n(.35,4); face=sm(-.25,.35,blur(lum(L),1.2)-blur(lum(L),1.1*D)+.25*n(.8,6)); g=land*sm(1.,.05,below/np.maximum(reach,.8))*sm(3.5,8.5,EL)*sm(-71,-62,AZ)*sm(-6,-12,AZ)*(.60+.40*face); g=g[...,None]
gl=np.log(np.exp(o)*np.array([2.7,1.42,.80])+np.array([.050,.018,.004])); o=o*(1-g*.85)+gl*g*.85
out=tone.srgb(np.clip((np.exp(o)-1e-4)/3.2,0,1)); u=(out*255+np.random.default_rng(1).random(out.shape)-.5).round().clip(0,255).astype(np.uint8); Image.fromarray(u).save(OUT+'left.webp',quality=90,method=6); print('left.webp',os.path.getsize(OUT+'left.webp')//1024,'KB')
if len(sys.argv)>1: r=np.s_[int((32-20)/58*h):int((32+14)/58*h),int(4/72*w):int(66/72*w)]; f=lambda x:(tone.forward(tone.lin(x[r])*3.2)*255).clip(0,255).astype(np.uint8); Image.fromarray(np.concatenate([f(a),f(u.astype(np.float32)/255)])).resize((1500,int(1500*2*(r[0].stop-r[0].start)/(r[1].stop-r[1].start))),3).save(sys.argv[1],quality=88)
