"""small software pictures of a mesh for measuring; fast enough for a look"""
import numpy as np
from PIL import Image
def shade(P,F,view,S=6000,box=(-.08,-.03,.10,.20),col=None):
    # view: 3x3 rows right, up, towards viewer
    V=np.array(view,float);Q=P@V.T;x0,y0,x1,y1=box;w=int((x1-x0)*S);h=int((y1-y0)*S);im=np.zeros((h,w,3))+.1;zb=np.full((h,w),-1e9)
    n=np.zeros_like(P);fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
    for k in range(3): np.add.at(n,F[:,k],fn)
    n/=np.linalg.norm(n,axis=1)[:,None]+1e-15;L=np.array([-.4,.5,.77]);sh=(.15+.85*np.clip(n@V.T@L,0,1));bf=(fn@V[2])<0
    X=(Q[:,0]-x0)*S;Y=(y1-Q[:,1])*S
    for i,f in enumerate(F):
        x=X[f];y=Y[f];a,b=max(int(x.min()),0),min(int(x.max())+1,w-1);c,d=max(int(y.min()),0),min(int(y.max())+1,h-1)
        if b<a or d<c: continue
        gx,gy=np.meshgrid(np.arange(a,b+1),np.arange(c,d+1));D=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
        if abs(D)<1e-9: continue
        l1=((gx-x[0])*(y[2]-y[0])-(x[2]-x[0])*(gy-y[0]))/D;l2=((x[1]-x[0])*(gy-y[0])-(gx-x[0])*(y[1]-y[0]))/D;l0=1-l1-l2
        m=(l0>=-1e-4)&(l1>=-1e-4)&(l2>=-1e-4);z=Q[f[0],2]*l0+Q[f[1],2]*l1+Q[f[2],2]*l2;s=zb[c:d+1,a:b+1];k=m&(z>s);s[k]=z[k]
        v=(sh[f[0]]*l0+sh[f[1]]*l1+sh[f[2]]*l2)[k][:,None]*(np.array([1,.3,.3]) if bf[i] else (np.ones(3) if col is None else col[i]));im[c:d+1,a:b+1][k]=v
    return Image.fromarray((im.clip(0,1)*255).astype('uint8'))
BACK=[[1,0,0],[0,1,0],[0,0,1]];PALM=[[-1,0,0],[0,1,0],[0,0,-1]];THUMB=[[0,0,1],[0,1,0],[-1,0,0]];ULNA=[[0,0,-1],[0,1,0],[1,0,0]]
def sheet(ims,fn,scale=1):
    W=Image.new('RGB',(sum(i.width for i in ims),max(i.height for i in ims)));x=0
    for i in ims: W.paste(i,(x,0));x+=i.width
    if scale!=1: W=W.resize((int(W.width*scale),int(W.height*scale)))
    W.save(fn)
