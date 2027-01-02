# which triangles of the station can be seen at all: from his lying eye, from beside it, sitting, leaning forward. -> tmp_seen.npz (bool per triangle of every part)
from kit import *
import time; t0=time.time(); P=parts(); K=['things','snow','concrete','ground','next','paint','lamp','sign','signiron']; n0=0; off={}
for k in K: off[k]=n0; n0+=len(P[k]['I'])
cnt=np.zeros(n0,np.int64); EY=[eye,np.array([.03,.43,-.67]),eye+[-.12,.04,0],eye+[.12,-.02,.05],np.array([0,.8,0]),np.array([0,.7,-.4])]
C=np.array(S['points']['cat']); q=P['things']; truck=((np.hypot(q['P'][:,0]-C[0],q['P'][:,2]-C[2])<6.4)&(q['P'][:,1]>-79.7))[q['I']].all(1); MOVES=('next','paint','lamp','sign','signiron')
def go(e,s,x0,y0,W,H,still=False):     # still = without everything that can go away or move: what is behind it must exist too
    Z=np.zeros((H,W),np.float32); D=np.full((H,W),-1,np.int32)
    for k in K:
        if still and k in MOVES: continue
        V=proj(P[k]['P'],e,s); V[:,0]-=x0; V[:,1]-=y0; I=P[k]['I']
        if still and k=='things': I=I.copy(); I[truck]=0
        ras(W,H,V,I,Z,D,off[k])
    return Z,D
for n,e in enumerate(EY):
    for y in range(4):
        for still in(False,True): Z,D=go(e,2.,0,y*1744,16384,1744,still); d=D[D>=0]; cnt+=np.bincount(d,minlength=n0)
    Z,D=go(e,.5,-7000,-1000,18192,4500); d=D[D>=0]; cnt+=np.bincount(d,minlength=n0); print(n,round(time.time()-t0,1),(cnt>0).sum(),flush=True)
np.savez_compressed('tmp_seen.npz',**{k:cnt[off[k]:off[k]+len(P[k]['I'])] for k in K})
for k in K: c=cnt[off[k]:off[k]+len(P[k]['I'])]; print(k,len(c),(c>0).sum(),(c>4).sum())
