"""Sky light on the trousers, by rays from the points of the game net against the whole body, smoothed; written into the layout of the picture (ao7.png, 1024)"""
import numpy as np,cv2,json; from numba import njit,prange
from mesh7 import cloth_; from paint7 import raster; from scipy.ndimage import distance_transform_edt
T='../tmp/'; x,N,I,JI,JG,nT=cloth_(); vx=.006; lo=np.array([-.55,-.35,-.03]); V=np.zeros((184,220,128),np.uint8)
def mark(p): i=((p-lo)/vx).astype(int); k=((i>=0)&(i<V.shape)).all(1); V[tuple(i[k].T)]=1
G=x[I]; mark(G.reshape(-1,3))
for ax in(1,2): q=(np.take(G,range(1,G.shape[ax]),ax)+np.take(G,range(G.shape[ax]-1),ax))/2; mark(q.reshape(-1,3))
mark(x[nT:])
for s in 'RL': b=np.load(T+f'boot_{s}.npz'); mark(b['x']); mark(b['x'][b['f']].mean(1))
@njit(parallel=True,fastmath=True,cache=True)
def sky(X,Nn,V,lo,vx,D,out):
    for i in prange(len(X)):
        a=0.;w=0.
        for d in range(len(D)):
            c=Nn[i,0]*D[d,0]+Nn[i,1]*D[d,1]+Nn[i,2]*D[d,2]
            if c<=.05: continue
            w+=c;hit=False;t=.016;k=.0
            while t<.42:
                p0=int((X[i,0]+Nn[i,0]*.012+D[d,0]*t-lo[0])/vx);p1=int((X[i,1]+Nn[i,1]*.012+D[d,1]*t-lo[1])/vx);p2=int((X[i,2]+Nn[i,2]*.012+D[d,2]*t-lo[2])/vx)
                if X[i,2]+Nn[i,2]*.012+D[d,2]*t<0.: a+=c*.62;hit=True;break          # the snow under him gives light back
                if p0<0 or p1<0 or p2<0 or p0>=V.shape[0] or p1>=V.shape[1] or p2>=V.shape[2]: break
                if V[p0,p1,p2]: hit=True;a+=c*.22;break                              # so does pale cloth, a little
                t+=.005
            if not hit: a+=c
        out[i]=a/max(w,1e-6)
n=160; k=np.arange(n)+.5; ph=np.arccos(1-2*k/n); th=np.pi*(1+5**.5)*k; D=np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],1)
L=np.load(T+'low7.npz'); o=np.zeros(len(L['x'])); sky(L['x'].astype(float),L['n'].astype(float),V,lo,vx,D,o)
f=L['f']; C=json.load(open(T+'charts.json')); S=1024
for _ in range(3):
    a=np.zeros(len(o));w=np.zeros(len(o))
    for p,q in((0,1),(1,2),(2,0)): np.add.at(a,f[:,p],o[f[:,q]]);np.add.at(w,f[:,p],1);np.add.at(a,f[:,q],o[f[:,p]]);np.add.at(w,f[:,q],1)
    o=.5*o+.5*a/np.maximum(w,1)
g=f[(L['ch'][f]>=0).all(1)]; O,m,_=raster(L['u'].astype(np.float64)*S,g,o[:,None],S,S); q=distance_transform_edt(m==0,return_distances=False,return_indices=True); O=O[q[0],q[1],0]; print('sky',O[m>0].min().round(2),O[m>0].mean().round(2),O[m>0].max().round(2)); cv2.imwrite(T+'ao7.png',np.clip(O*255,0,255).astype(np.uint8))
