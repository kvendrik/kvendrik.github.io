"""What he can ever see of his own legs: vis7.py <state.npz> -> tmp/vis.npz (per cloth point: best pixels per metre from any place of his eyes, 0 = never seen). Eyes of BLOCKING.md with room round them."""
import numpy as np,sys,clay
from pattern import *
def eyes():
    E=[]
    for ex in(-.22,-.10,0,.10,.20):
        for t in(0,.35,.7,1.): E.append((ex*(.5+.5*t),.42*t,.81-.11*t))
    for ex in(-.12,.12): E+=[(ex,.15,.62),(ex,.33,.62),(ex*2.2,.25,.60)]     # turning over to lie down, bending low to the snow
    return E
def zbuf(x,F,c,W=1100):
    """five wide pictures round the way he looks: straight ahead and down"""
    c=np.array(c,float); out=np.zeros(len(x),np.float32)
    for yaw,pit in((0,-38),(48,-42),(-48,-42)):
        a,b=np.radians(yaw),np.radians(pit); f=np.array([-np.sin(a)*np.cos(b),np.cos(a)*np.cos(b),np.sin(b)]); r=np.cross(f,[0,0,1.]); r/=np.linalg.norm(r); u=np.cross(r,f); s=W/2/np.tan(np.radians(41)); d=x-c; z=d@f
        P=np.stack([W/2+d@r/np.maximum(z,1e-3)*s,W/2-d@u/np.maximum(z,1e-3)*s,z],1); Z=np.full((W,W),1e9);O=np.zeros((W,W,3)); clay.rast(P,np.zeros_like(x),F,W,W,Z,O)
        i=np.round(P[:,0]).astype(int);j=np.round(P[:,1]).astype(int); ok=(z>.05)&(i>1)&(j>1)&(i<W-2)&(j<W-2); k=np.flatnonzero(ok); zz=np.maximum.reduce([Z[j[k]+a_,i[k]+b_]*(Z[j[k]+a_,i[k]+b_]<1e8) for a_,b_ in((0,0),(1,0),(-1,0),(0,1),(0,-1))]); v=z[k]<zz+.004; out[k[v]]=np.maximum(out[k[v]],1/np.linalg.norm(d[k[v]],axis=1))
    return out
def run(src,dst='../tmp/vis.npz'):
    x,n,F=clay.load(src); V=np.zeros(len(x),np.float32)
    for c in eyes():
        v=zbuf(x,F,c); d=np.array(c)-x; d/=np.linalg.norm(d,axis=1,keepdims=True); m=np.abs((d*n).sum(1)); V=np.maximum(V,v*np.clip(m*1.6+.15,0,1))
    np.savez(dst,v=V); return x,n,F,V
if __name__=='__main__':
    import cv2; x,n,F,V=run(sys.argv[1]); z=np.load(sys.argv[1]); I=z['I']; im=np.hstack([np.where(V[I[k]]>0,60+60*V[I[k]],0) for k in range(4)]); h=im.shape[0]
    im=np.ascontiguousarray(np.clip(im,0,255).astype(np.uint8))
    for y in np.arange(0,LEN,.1): cv2.line(im,(0,int(y/LEN*h)),(8,int(y/LEN*h)),255,1); cv2.putText(im,'%.1f'%y,(10,int(y/LEN*h)+4),0,.35,255,1)
    cv2.imwrite(sys.argv[2],cv2.resize(im,None,fx=900/h,fy=900/h,interpolation=cv2.INTER_NEAREST)); print('seen',(V[I]>0).mean(), 'jacket seen',(V[int(z['nT']):]>0).mean())
