"""simview.py out.png cand_R101 cand_R102 ...  : quick grey pictures of simulated sleeves (work/<name>.npz), from the back of the hand, from the palm, and along the arm as the player sees it"""
import sys,numpy as np,prev,rig
from PIL import Image
W=__file__.rsplit('/',1)[0]+'/../work/'
def norm(P):
    n=np.cross(np.roll(P,-1,1)-np.roll(P,1,1),np.gradient(P,axis=0));n/=np.linalg.norm(n,axis=2)[...,None]+1e-12;return -n if ((P-P.mean(1,keepdims=True))*n).sum()<0 else n
import os;CR=os.environ.get('CR','').split(',');rows=[]
for nm in sys.argv[2:]:
    d=np.load(W+nm+'.npz');N,R=int(d['N']),int(d['NR']);P=d['P'].reshape(R,N,3).astype(float);
    if len(CR)>1:       # finer grid with the small creases on it
        from crumple import *;P=refine(P,600,480);R,N=P.shape[:2];u,v,C=flat(P);P=P+norm(P)*(crumple(u,v,C,int(CR[1]),int(CR[0]))*float(CR[2]))[...,None]
    n=norm(P);I=np.arange(N*R).reshape(R,N);J=np.roll(I,-1,1);F=np.concatenate([np.stack([I[:-1],J[:-1],J[1:]],-1).reshape(-1,3),np.stack([I[:-1],J[1:],I[1:]],-1).reshape(-1,3)])
    fn=np.cross(P.reshape(-1,3)[F[:,1]]-P.reshape(-1,3)[F[:,0]],P.reshape(-1,3)[F[:,2]]-P.reshape(-1,3)[F[:,0]]);F=F if (fn*n.reshape(-1,3)[F[:,0]]).sum()>0 else F[:,::-1]
    o=[dict(P=P.reshape(-1,3),F=F,U=np.zeros((len(F),3,2)),N=n.reshape(-1,3),tex=(.30,.30,.29,.95))];ims=[]
    for eye,at in (((-.03,-.17,.62),(-.03,-.17,0)),((-.62,-.15,.10),(0,-.15,0)),((-.03,-.17,-.62),(-.03,-.17,0)),((-.25,-.52,.38),(0,-.16,0))): ims.append(prev.render(o,np.array(eye),np.array(at),30,(480,480),up=(0,1,0),ss=2,mode='fold'))
    w=Image.new('RGB',(1920,480));[w.paste(x,(i*480,0)) for i,x in enumerate(ims)];rows.append(w)
o=Image.new('RGB',(1920,480*len(rows)));[o.paste(r,(0,i*480)) for i,r in enumerate(rows)];o.save(sys.argv[1])
