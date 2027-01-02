"""Quick software pictures of textured meshes, no lock needed. mesh=dict(P,F,U(vertex uv),N(optional),col,nor,orm(optional pictures 0..1),vc(optional vertex colour))"""
import numpy as np,numba as nb
@nb.njit(fastmath=True,cache=True)
def _z(X,Y,Z,F,W,H,zb,ib,b1,b2,mid):
    for i in range(F.shape[0]):
        a,b,c=F[i];x0,x1,x2=X[a],X[b],X[c];y0,y1,y2=Y[a],Y[b],Y[c];D=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(D)<1e-12:continue
        xa=max(int(np.floor(min(x0,x1,x2))),0);xb=min(int(np.ceil(max(x0,x1,x2))),W-1);ya=max(int(np.floor(min(y0,y1,y2))),0);yb=min(int(np.ceil(max(y0,y1,y2))),H-1)
        for y in range(ya,yb+1):
            for x in range(xa,xb+1):
                l1=((x-x0)*(y2-y0)-(x2-x0)*(y-y0))/D;l2=((x1-x0)*(y-y0)-(x-x0)*(y1-y0))/D
                if l1<-1e-5 or l2<-1e-5 or l1+l2>1.00001:continue
                z=Z[a]*(1-l1-l2)+Z[b]*l1+Z[c]*l2
                if z>zb[y,x]:zb[y,x]=z;ib[y,x]=i;b1[y,x]=l1;b2[y,x]=l2
def samp(T,u,v):
    h,w=T.shape[:2];x=(u%1.0)*w-.5;y=np.clip(v,0,1)*h-.5;x0=np.floor(x).astype(int);y0=np.floor(y).astype(int);fx=(x-x0)[...,None];fy=(y-y0)[...,None]
    g=lambda a,b:T[np.clip(a,0,h-1),b%w]
    return (g(y0,x0)*(1-fx)+g(y0,x0+1)*fx)*(1-fy)+(g(y0+1,x0)*(1-fx)+g(y0+1,x0+1)*fx)*fy
def vnorm(P,F):
    n=np.zeros_like(P,dtype=float);f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
    for k in range(3):np.add.at(n,F[:,k],f)
    return n/(np.linalg.norm(n,axis=1)[:,None]+1e-20)
def render(meshes,az=0,el=0,at=(0,.9,0),height=2.,size=(600,1100),ss=2,key=(-.45,.65,.6),bg=(.42,.43,.43),mode='full',expo=1.):
    W,H=size[0]*ss,size[1]*ss;a,e=np.radians(az),np.radians(el);f=np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]);r=np.array([np.cos(a),0,-np.sin(a)]);u=np.cross(f,r);S=H/height
    zb=np.full((H,W),-1e9);im=np.zeros((H,W,3))+np.array(bg);best=np.full((H,W),-1);bufs=[]
    # key and fill lights stay with the camera
    K=np.array(key,float);K=K[0]*r+K[1]*u+K[2]*f;K/=np.linalg.norm(K)
    for k,m in enumerate(meshes):
        P=np.asarray(m['P'],float)-np.array(at);F=m['F'].astype(np.int64);X=P@r*S+W/2;Y=H/2-P@u*S;Z=P@f
        z0=zb.copy();ib=np.full((H,W),-1);b1=np.zeros((H,W));b2=np.zeros((H,W));_z(X,Y,Z,F,W,H,zb,ib,b1,b2,k);M=ib>=0
        if not M.any():continue
        t=F[ib[M]];l1=b1[M][:,None];l2=b2[M][:,None];l0=1-l1-l2;N=m.get('N');N=vnorm(m['P'],F) if N is None else N;n=N[t[:,0]]*l0+N[t[:,1]]*l1+N[t[:,2]]*l2;n/=np.linalg.norm(n,axis=1)[:,None]+1e-20
        U=m['U'];uv=U[t[:,0]]*l0+U[t[:,1]]*l1+U[t[:,2]]*l2
        c=samp(m['col'],uv[:,0],uv[:,1])[:,:3] if m.get('col') is not None else np.full((len(t),3),.7);c=c**2.2
        if m.get('vc') is not None:V=m['vc'];c=c*(V[t[:,0]]*l0+V[t[:,1]]*l1+V[t[:,2]]*l2)[:,:3]
        if mode=='clay':c=np.full_like(c,.5)
        if m.get('nor') is not None and mode!='geo':
            tn=samp(m['nor'],uv[:,0],uv[:,1])[:,:3]*2-1;p0,p1,p2=(m['P'][t[:,i]] for i in range(3));u0,u1,u2=(U[t[:,i]] for i in range(3))
            d1=u1-u0;d2=u2-u0;e1=p1-p0;e2=p2-p0;det=d1[:,:1]*d2[:,1:]-d2[:,:1]*d1[:,1:];det=np.where(abs(det)<1e-14,1e-14,det);T=(e1*d2[:,1:]-e2*d1[:,1:])/det;B=(e2*d1[:,:1]-e1*d2[:,:1])/det
            T-=n*(T*n).sum(1)[:,None];T/=np.linalg.norm(T,axis=1)[:,None]+1e-20;Bs=np.sign((np.cross(n,T)*B).sum(1))[:,None];B=np.cross(n,T)*Bs
            n=T*tn[:,:1]-B*tn[:,1:2]+n*tn[:,2:];n/=np.linalg.norm(n,axis=1)[:,None]+1e-20
        bf=(n@f)<0
        if mode=='nor':im[M]=n@np.stack([r,u,f]).T*.5+.5;continue
        L=np.clip(n@K,0,1)*1.5+(.55+.45*(n@u))*.75+np.clip(n@r,0,1)*.25
        if m.get('ao') is not None:L=L*samp(m['ao'][...,None],uv[:,0],uv[:,1])[:,0]
        im[M]=np.clip(c*L[:,None]*expo,0,1)**(1/2.2)
    im=im.reshape(size[1],ss,size[0],ss,3).mean((1,3));return (im*255).clip(0,255).astype(np.uint8)
def sheet(ims,fn,scale=1):
    import cv2;h=max(i.shape[0] for i in ims);o=np.hstack([np.pad(i,((0,h-i.shape[0]),(0,4),(0,0))) for i in ims])[...,::-1]
    if scale!=1:o=cv2.resize(o,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA)
    cv2.imwrite(fn,o)
