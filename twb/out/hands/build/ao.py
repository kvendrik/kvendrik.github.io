"""soft shadows between the parts in the rest pose (ambient occlusion per vertex), by looking at the arm from many sides. writes work/ao_<part>_<side>.npy"""
import sys;B=__file__.rsplit('/',1)[0];sys.path.insert(0,B)
import numpy as np
from uvt import *
W=B.rsplit('/',1)[0]+'/work/'
def ao(side,parts,n=110,R=1100,reach=.05):
    ms=[np.load(W+f'{k}_{side}.npz') for k in parts];P=np.concatenate([m['P'] for m in ms]);N=np.concatenate([m['N'] if 'N' in m else np.zeros_like(m['P']) for m in ms]);k0=np.cumsum([0]+[len(m['P']) for m in ms]);F=np.concatenate([m['F']+k for m,k in zip(ms,k0)]).astype(np.int32)
    fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);m=np.linalg.norm(N,axis=1)<.5;nn=np.zeros_like(P);[np.add.at(nn,F[:,i],fn) for i in range(3)];nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-15;N=np.where(m[:,None],nn,N)
    Q=P+N*.0007;c=(P.min(0)+P.max(0))/2;S=np.linalg.norm(P-c,axis=1).max();g=np.pi*(3-5**.5);vis=np.zeros(len(P));tot=np.zeros(len(P));F=np.ascontiguousarray(F)
    for i in range(n):
        y=1-2*(i+.5)/n;r=np.sqrt(1-y*y);d=np.array([np.cos(g*i)*r,y,np.sin(g*i)*r]);a=np.cross(d,[0,0,1.] if abs(d[2])<.9 else [1.,0,0]);a/=np.linalg.norm(a);b=np.cross(d,a);w=np.clip(N@d,0,1)
        f=lambda X:np.stack([((X-c)@a/S+1)*R/2,((X-c)@b/S+1)*R/2,10-(X-c)@d],1).astype('f')
        v=np.ascontiguousarray(f(P));z=np.full(R*R,1e9,'f');t=-np.ones(R*R,np.int32);x1=np.zeros(R*R,'f');x2=np.zeros(R*R,'f');L.zraster(len(F),ip(F),fp(v),R,R,ip(t),fp(x1),fp(x2),fp(z));q=f(Q);j=np.clip(q[:,1].astype(int),0,R-1)*R+np.clip(q[:,0].astype(int),0,R-1);gap=q[:,2]-z[j]
        occ=np.where(gap>.0006,1-np.clip((gap-.0006)/reach,0,1)*.75,0);occ=np.where(z[j]>1e8,0,occ);vis+=w*(1-occ);tot+=w
    A=vis/(tot+1e-9)
    for k,a,b in zip(parts,k0[:-1],k0[1:]): np.save(W+f'ao_{k}_{side}.npy',A[a:b].astype('f'));print(side,k,np.percentile(A[a:b],[2,20,50,90]).round(2))
if __name__=='__main__': ao('R',['sleeve','skin','glove']);ao('L',['sleeve','skin','watch','glove'])
