# tiny mesh kit in numpy: every part goes into a named group with per-point data `c` (4 numbers 0..1, meaning depends on the group)
import numpy as np
rng=np.random.default_rng(11)
class Kit:
    def __init__(s): s.g={}
    def add(s,grp,P,N,I,c):
        P=np.asarray(P,float); c=np.broadcast_to(np.asarray(c,float),(len(P),4)); L=s.g.setdefault(grp,[]); L.append((P,np.asarray(N,float),np.asarray(I,int),c))
    def done(s):
        o={}
        for k,L in s.g.items():
            b=0;P=[];N=[];I=[];C=[]
            for p,n,i,c in L: P.append(p);N.append(n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9));I.append(i+b);C.append(c);b+=len(p)
            o[k]=[np.concatenate(x) for x in(P,N,I,C)]
        return o
    # box from 8 corners (order: x0y0z0,x1y0z0,x0y1z0,x1y1z0, then z1), subdivided, with small worn edges
    def hexa(s,grp,K,c,step=.8,bev=.04,skip=(),cf=None):
        K=np.asarray(K,float); ax=[np.linalg.norm(K[1]-K[0]),np.linalg.norm(K[2]-K[0]),np.linalg.norm(K[4]-K[0])]; ax=[max(a,1e-3) for a in ax]
        def tri(q): x,y,z=q.T; W=[(1-x)*(1-y)*(1-z),x*(1-y)*(1-z),(1-x)*y*(1-z),x*y*(1-z),(1-x)*(1-y)*z,x*(1-y)*z,(1-x)*y*z,x*y*z]; return sum(w[:,None]*k for w,k in zip(W,K))
        def line(L): b=min(bev/L,.2); n=max(1,int(round(L/step))); return np.concatenate([[0],np.linspace(b,1-b,n+1),[1]])
        for f in range(6):
            if f in skip: continue
            d=f//2; a,b=[i for i in range(3) if i!=d]; la,lb=line(ax[a]),line(ax[b]); A,B=np.meshgrid(la,lb); q=np.zeros((A.size,3)); q[:,a]=A.ravel(); q[:,b]=B.ravel(); q[:,d]=f%2
            m=.32; ea=(q[:,a]==0)|(q[:,a]==1); eb=(q[:,b]==0)|(q[:,b]==1); e=ea|eb; q2=q.copy(); be=[min(bev/x,.2)*m for x in ax]
            for k,ee in((a,ea),(b,eb)): q2[ee,k]=np.clip(q[ee,k],be[k],1-be[k])
            q2[e,d]=abs(f%2-be[d]); P=tri(q2); na,nb=len(la),len(lb)
            G=P.reshape(nb,na,3); fn=np.cross(G[nb//2,-1]-G[nb//2,0],G[-1,na//2]-G[0,na//2]); fn/=np.linalg.norm(fn)+1e-9; cen=K.mean(0)
            if fn@(P.mean(0)-cen)<0: fn=-fn; flip=True
            else: flip=False
            N=np.tile(fn,(len(P),1)); out=(P-cen); 
            if e.any(): 
                r=np.zeros_like(P); 
                for k,ee in((a,ea),(b,eb)):
                    v=(K[[1,2,4][k]]-K[0]); v=v/np.linalg.norm(v); sg=np.where(q[:,k]>.5,1,-1); r+=np.where(ee[:,None],v[None]*sg[:,None],0)
                N=N+r*.9*e[:,None]
            j,i=np.mgrid[0:nb-1,0:na-1]; k0=(j*na+i).ravel(); t=np.concatenate([np.stack([k0,k0+1,k0+na+1],1),np.stack([k0,k0+na+1,k0+na],1)]); t=t[:,::-1] if flip else t
            s.add(grp,P,N,t,c if cf is None else cf(P,N))
    def box(s,grp,lo,hi,c,**k):
        x0,y0,z0=lo;x1,y1,z1=hi; s.hexa(grp,[(x0,y0,z0),(x1,y0,z0),(x0,y1,z0),(x1,y1,z0),(x0,y0,z1),(x1,y0,z1),(x0,y1,z1),(x1,y1,z1)],c,**k)
    # tube along a path
    def tube(s,grp,path,r,c,n=8,cap=True):
        Q=np.asarray(path,float); T=np.gradient(Q,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; up=np.array([0,0,1.]) if abs(T[0,2])<.9 else np.array([1.,0,0]); r=np.broadcast_to(np.asarray(r,float),(len(Q),))
        P=[];N=[]
        for q,t,rr in zip(Q,T,r):
            u=np.cross(t,up);u/=np.linalg.norm(u)+1e-9;v=np.cross(u,t); a=np.arange(n)/n*2*np.pi; d=np.cos(a)[:,None]*u+np.sin(a)[:,None]*v; P.append(q+d*rr);N.append(d)
        m=len(Q); I=[]
        for j in range(m-1):
            for i in range(n): a=j*n+i;b=j*n+(i+1)%n; I+=[(a,b,b+n),(a,b+n,a+n)]
        P=np.concatenate(P);N=np.concatenate(N); s.add(grp,P,N,np.array(I)[:,::-1],c)
        if cap:
            for j,sg in((0,-1),(m-1,1)):
                R=P[j*n:j*n+n]; pp=np.concatenate([R,[Q[j]]]); s.add(grp,pp,np.tile(T[j]*sg,(n+1,1)),[((i+1)%n,i,n) if sg>0 else (i,(i+1)%n,n) for i in range(n)],c)
    def cyl(s,grp,a,b,r,c,n=16,r2=None): s.tube(grp,[a,b],[r,r if r2 is None else r2],c,n)
    # ring: tube round a circle, axis d
    def ring(s,grp,o,d,R,r,c,n=40,m=8,sx=1):
        d=np.asarray(d,float);d/=np.linalg.norm(d);u=np.cross(d,[0,0,1.]) if abs(d[2])<.9 else np.array([1.,0,0]);u/=np.linalg.norm(u);v=np.cross(d,u);a=np.arange(n)/n*2*np.pi;b=np.arange(m)/m*2*np.pi;A,B=np.meshgrid(a,b,indexing='ij')
        e=np.cos(A)[...,None]*u+np.sin(A)[...,None]*v; N=np.cos(B)[...,None]*e+np.sin(B)[...,None]*d; P=np.asarray(o)+e*R+np.cos(B)[...,None]*e*r+np.sin(B)[...,None]*d*r*sx
        i,j=np.mgrid[0:n,0:m]; q=lambda i,j:((i%n)*m+j%m).ravel(); I=np.concatenate([np.stack([q(i,j),q(i+1,j),q(i+1,j+1)],1),np.stack([q(i,j),q(i+1,j+1),q(i,j+1)],1)]); s.add(grp,P.reshape(-1,3),N.reshape(-1,3),I,c)
    # soft lump (sandbag, snow heap): squashed superellipsoid
    def lump(s,grp,o,ax,size,c,n=12,m=7,p=.7,wob=.05):
        a=np.arange(n)/n*2*np.pi;b=np.linspace(-np.pi/2,np.pi/2,m);A,B=np.meshgrid(a,b,indexing='ij');sp=lambda x,e:np.sign(x)*np.abs(x)**e
        q=np.stack([sp(np.cos(B),p)*sp(np.cos(A),p),sp(np.cos(B),p)*sp(np.sin(A),p),sp(np.sin(B),p)],-1); N=np.stack([np.cos(B)*np.cos(A)/size[0],np.cos(B)*np.sin(A)/size[1],np.sin(B)/size[2]],-1); q=q*(1+wob*rng.standard_normal(1)*np.sin(3*A+rng.uniform(0,6))[...,None])*np.asarray(size)/2
        R=np.asarray(ax,float); P=np.asarray(o)+q.reshape(-1,3)@R; N=N.reshape(-1,3)@R; i,j=np.mgrid[0:n,0:m-1]; k=lambda i,j:((i%n)*m+j).ravel(); I=np.concatenate([np.stack([k(i,j),k(i+1,j),k(i+1,j+1)],1),np.stack([k(i,j),k(i+1,j+1),k(i,j+1)],1)]); s.add(grp,P,N,I,c)
    def grid(s,grp,P,c):
        "P: h x w x 3, seen from the side its normals point to (cross of w and h directions)"
        P=np.asarray(P,float);h,w,_=P.shape; N=np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0)); j,i=np.mgrid[0:h-1,0:w-1];k=(j*w+i).ravel(); c=np.asarray(c,float); c=c.reshape(-1,4) if c.ndim==3 else c
        s.add(grp,P.reshape(-1,3),N.reshape(-1,3),np.concatenate([np.stack([k,k+1,k+w+1],1),np.stack([k,k+w+1,k+w],1)]),c)
