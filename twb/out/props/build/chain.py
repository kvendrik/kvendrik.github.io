"""Straps as chains of short stiff links (position based, mm, seconds): gravity, ground, bending stiffness, and things they may not enter."""
import numpy as np
def settle(p0,L,root,dirs,frames,fps,collide,bend=.35,sub=10,it=14,pre=0,release=None,goal=None,pull=None,g=-9810.,damp=.985,ground=1.6):
    """p0 (n,3) start; L (n-1) link lengths; root(f) -> point; dirs(f) -> unit direction of the first link or None; release (n) time from which a node is free; goal (n,3), pull(t) 0..1"""
    n=len(p0); p=p0.astype(float).copy(); v=np.zeros_like(p); out=[]; dt=1/(fps*sub); rng=range(n-1); hold=p0.astype(float).copy()
    for f in range(-pre,frames):
        ff=max(f,0); r1=root(ff); r0=root(max(ff-1,0)) if f>0 else r1; d1=dirs(ff)
        for k in range(sub):
            t=(f-1+(k+1)/sub)/fps; q=p.copy(); v[:,2]+=g*dt; v*=damp; sp=np.linalg.norm(v,axis=1,keepdims=True); v*=np.minimum(1,4500/np.maximum(sp,1e-9)); p=p+v*dt; root_=r0+(r1-r0)*(k+1)/sub; w=np.ones(n); 
            if release is not None: w=np.where(t>=release,1.,0.); p=np.where(w[:,None]>0,p,hold)
            p[0]=root_; w[0]=0
            if d1 is not None: p[1]=root_+d1*L[0]; w[1]=0
            a=0 if pull is None else pull(t)
            if a>0: p[1:]+=(goal[1:]-p[1:])*a*.12
            for _ in range(it):
                for i in rng:
                    d=p[i+1]-p[i]; l=np.linalg.norm(d); s=w[i]+w[i+1]
                    if s: c=d*((l-L[i])/max(l*s,1e-9)); p[i]+=c*w[i]; p[i+1]-=c*w[i+1]
                for i in range(n-2):
                    d=p[i+2]-p[i]; l=np.linalg.norm(d); m=(L[i]+L[i+1])*.992; s=w[i]+w[i+2]
                    if l<m and s: c=d*((l-m)/max(l*s,1e-9))*bend; p[i]+=c*w[i]; p[i+2]-=c*w[i+2]
                fr=w>0; z=ground+0*p[:,2]; lo=(p[:,2]<z)&fr; p[lo,2]=z[lo]; p[lo,:2]=q[lo,:2]+(p[lo,:2]-q[lo,:2])*.72; p=np.where(fr[:,None],collide(p,ff),p)
            v=(p-q)/dt
        if f>=0: out.append(p.copy())
    return np.array(out)
def frames_of(P,wd):
    """rotation matrices with x = along the strap (away from the root), y = width as near as possible to wd, z = up side"""
    T=np.gradient(P,axis=-2); T/=np.maximum(np.linalg.norm(T,axis=-1,keepdims=True),1e-9); y=wd-T*(wd*T).sum(-1,keepdims=True); y/=np.maximum(np.linalg.norm(y,axis=-1,keepdims=True),1e-9); return np.stack([T,y,np.cross(T,y)],-1)
