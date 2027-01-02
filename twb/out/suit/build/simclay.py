"""simclay.py out.jpg a.npz b.npz ... : grey pictures of simulated sleeves"""
import sys;S=__file__.rsplit('/',1)[0];H='/tmp/twb/out/hands/build';sys.path[:0]=[S,H]
import numpy as np,prev
from cloth import skyopen
from crumple import refine,tubenormal
from PIL import Image
rows=[]
for f in sys.argv[2:]:
    P=refine(np.load(f)['P'].astype(float),600,480);n=tubenormal(P);h=skyopen(P,n,40);R,N=P.shape[:2];I=np.arange(N*R).reshape(R,N);J=np.roll(I,-1,1);F=np.concatenate([np.stack([I[:-1],J[:-1],J[1:]],-1).reshape(-1,3),np.stack([I[:-1],J[1:],I[1:]],-1).reshape(-1,3)]);p=P.reshape(-1,3);q=n.reshape(-1,3)
    fn=np.cross(p[F[:,1]]-p[F[:,0]],p[F[:,2]]-p[F[:,0]]);F=F if (fn*q[F[:,0]]).sum()>0 else F[:,::-1]
    prev._T['ao_c']=np.repeat(prev.l2s(np.clip(.36*h[::-1]**1.3,0,1))[...,None],3,2).astype('f');prev._T['ao_o']=np.stack([h[::-1],h*0+.95,h*0],2).astype('f');prev._T['ao_n']=np.tile(np.array([.5,.5,1],'f'),(4,4,1))
    uv=np.stack([(np.tile(np.arange(N),R)+.5)/N,(np.repeat(np.arange(R),N)+.5)/R],1);U=uv[F];U[:,:,0]=np.where((U[:,:,0].max(1)-U[:,:,0].min(1)>.5)[:,None]&(U[:,:,0]<.5),U[:,:,0]+1,U[:,:,0]);o=[dict(P=p,F=F,U=U,N=q,tex='ao')];ims=[]
    for eye,at in (((-.45,-.20,.42),(-.04,-.20,0)),((-.62,-.15,.02),(0,-.17,0)),((.30,-.20,.55),(0,-.19,0)),((-.30,-.55,.30),(-.02,-.14,0))): ims.append(prev.render(o,np.array(eye),np.array(at),30,(480,480),up=(0,1,0),ss=2,mode='fold'))
    w=Image.new('RGB',(1920,480));[w.paste(x,(i*480,0)) for i,x in enumerate(ims)];rows.append(w)
o=Image.new('RGB',(1920,480*len(rows)));[o.paste(r,(0,i*480)) for i,r in enumerate(rows)];o.save(sys.argv[1],quality=88)
