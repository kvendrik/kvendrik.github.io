import ctypes as C,numpy as np,os
from PIL import Image
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','work'); L=C.CDLL(W+'/tex.so')
os.environ.setdefault('OMP_NUM_THREADS','3')
F=np.float32; p=lambda a:a.ctypes.data_as(C.c_void_p); f_=C.c_float; i64=C.c_int64
def con(a,t=F): return np.ascontiguousarray(a,dtype=t)
def fbm(P,f,oct=4,gain=.5,seed=1):
    f=(f,f,f) if np.isscalar(f) else f; o=np.empty(len(P),F); L.fbm(i64(len(P)),p(P),f_(f[0]),f_(f[1]),f_(f[2]),oct,f_(gain),C.c_uint32(seed),p(o)); return o
def worley(P,f,seed=1):
    a,b,c=(np.empty(len(P),F) for _ in range(3)); L.worley(i64(len(P)),p(P),f_(f),C.c_uint32(seed),p(a),p(b),p(c)); return a,b,c
def edges(pos,step=.35,deg=16):
    "sharp outer and inner edges of a triangle soup: two lists of (points, normal a, normal b)"
    t=con(pos).reshape(-1,3,3); g=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); l=np.linalg.norm(g,axis=1); ok=l>1e-7; t=t[ok]; g=g[ok]/l[ok][:,None]; c=t.mean(1)
    _,v=np.unique(np.round(t.reshape(-1,3)*400).astype(np.int64),axis=0,return_inverse=True); v=v.reshape(-1,3); a=np.concatenate([v[:,[0,1]],v[:,[1,2]],v[:,[2,0]]]); f=np.tile(np.arange(len(t)),3); A=np.concatenate([t[:,0],t[:,1],t[:,2]]); B=np.concatenate([t[:,1],t[:,2],t[:,0]])
    key=np.sort(a,1); key=key[:,0].astype(np.int64)*(v.max()+1)+key[:,1]; o=np.argsort(key,kind='stable'); k=key[o]; same=k[1:]==k[:-1]; same[1:]&=~(same[:-1]&same[1:]); i,j=o[:-1][same],o[1:][same]; fi,fj=f[i],f[j]
    cs=(g[fi]*g[fj]).sum(1); conv=(g[fi]*(c[fj]-c[fi])).sum(1)<0; out=[]
    for sel in(conv&(cs<np.cos(np.radians(deg))),~conv&(cs<np.cos(np.radians(22)))):
        P0,P1,n0,n1=A[i][sel],B[i][sel],g[fi][sel],g[fj][sel]; ln=np.linalg.norm(P1-P0,axis=1); n=np.maximum(1,np.ceil(ln/step).astype(int)); r=np.repeat(np.arange(len(n)),n); q=(np.arange(len(r))-np.repeat(np.cumsum(n)-n,n)+.5)/n[r]; out.append((con(P0[r]+(P1-P0)[r]*q[:,None]),con(n0[r]),con(n1[r])))
    return out
def edist(P,Nn,e,cap=9.):
    o=np.empty(len(P),F); L.edist(i64(len(P)),p(con(P)),p(con(Nn)),i64(len(e[0])),p(e[0]),p(e[1]),p(e[2]),f_(cap),p(o)); return o
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def lerp(a,b,t): return a+(b-a)*t
def lin(c): c=np.asarray(c,F); return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4).astype(F)
def srgb(c): c=np.clip(c,0,1); return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
class Atlas:
    "all covered texels of one texture sheet as flat lists"
    def __init__(s,N,uv,pos,nrm,mat,grow=6):
        s.N=N; uv,pos,nrm=con(uv),con(pos),con(nrm); s.T=np.empty(N*N,np.int32); L.raster(N,i64(len(uv)),p(uv),p(s.T),grow)
        s.ix=np.nonzero(s.T>=0)[0].astype(np.int64); n=s.n=len(s.ix); s.P,s.Nn,s.Tt,s.Bb=(np.empty((n,3),F) for _ in range(4)); s.den=np.empty(n,F)
        L.attrs(N,i64(n),p(s.ix),p(s.T),p(uv),p(pos),p(nrm),p(s.P),p(s.Nn),p(s.Tt),p(s.Bb),p(s.den)); s.mat=mat[s.T[s.ix]]; s.tri=s.T[s.ix]
        s.slot=np.full(N*N,-1,np.int32); s.slot[s.ix]=np.arange(n,dtype=np.int32); s.ok=(s.slot>=0).astype(np.uint8)
    def take(s,im,cov):
        "read a baked picture (any size) at our texels; uncovered ones take the nearest covered neighbour"
        M=im.shape[0]; im=im.astype(F); c=cov.copy()
        for _ in range(7):
            if c.all(): break
            for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
                a=np.roll(im,(dy,dx),(0,1)); b=np.roll(c,(dy,dx),(0,1))&~c; im[b]=a[b]; c=c|b
        y,x=(s.ix//s.N+.5)*M/s.N-.5,(s.ix%s.N+.5)*M/s.N-.5
        if M==s.N: return im.reshape(M*M,-1)[s.ix]
        x0,y0=np.clip(np.floor(x).astype(int),0,M-2),np.clip(np.floor(y).astype(int),0,M-2); fx,fy=np.clip(x-x0,0,1)[:,None].astype(F),np.clip(y-y0,0,1)[:,None].astype(F); q=im.reshape(M*M,-1); i=y0*M+x0
        return (q[i]*(1-fx)+q[i+1]*fx)*(1-fy)+(q[i+M]*(1-fx)+q[i+M+1]*fx)*fy
    def blur(s,v,mm,rounds=2):
        dens=np.sqrt(np.median(s.den)); r=max(1,int(round(mm*dens))); im=np.zeros(s.N*s.N,F); im[s.ix]=v; L.blur(s.N,p(im),p(s.ok),r,rounds); return im[s.ix]
    def bump(s,want,h,k=1.): L.bump(s.N,i64(s.n),p(s.ix),p(s.slot),p(s.P),p(con(h)),f_(k),p(want)); return want
    def encode(s,want): o=np.empty((s.n,3),F); L.encode(i64(s.n),p(s.Nn),p(s.Tt),p(s.Bb),p(con(want)),p(o)); return o
    def image(s,v,fill=0.):
        "flat list -> picture, first row on top, gaps filled from pyramid so mip levels stay clean"
        v=v.reshape(s.n,-1); c=v.shape[1]; im=np.zeros((s.N*s.N,c),F); w=np.zeros((s.N*s.N,1),F); im[s.ix]=v; w[s.ix]=1; im=im.reshape(s.N,s.N,c); w=w.reshape(s.N,s.N,1); pyr=[(im,w)]
        while pyr[-1][0].shape[0]>4:
            a,b=pyr[-1]; m=a.shape[0]//2; a=a.reshape(m,2,m,2,c).sum((1,3)); b=b.reshape(m,2,m,2,1).sum((1,3)); q=np.maximum(b,1e-9); pyr.append((np.where(b>0,a/q,0),(b>0).astype(F)))
        cur=pyr[-1][0]; cur=np.where(pyr[-1][1]>0,cur,cur.sum((0,1))/max(pyr[-1][1].sum(),1))
        for a,b in pyr[-2::-1]: cur=np.where(b>0,a,cur.repeat(2,0).repeat(2,1)).astype(F)
        return cur[::-1]
def save(im,path,q=90,size=None,**k):
    im=Image.fromarray((np.clip(im,0,1)*255+.5).astype(np.uint8))
    if size and size!=im.size[0]: im=im.resize((size,size),Image.LANCZOS)
    im.save(path,quality=q,method=4,**k) if path.endswith('.webp') else im.save(path); return os.path.getsize(path) if isinstance(path,str) else 0
def quick(s,col,m,r,nn,path,views,size=(1100,620)):
    "a picture of the painted texels themselves, thrown on the screen as points: seconds, no renderer. views: (eye, target, vertical angle), Blender mm. Light is only a guess"
    W_,H_=size; O=[]
    for eye,to,fov in views:
        e,t=np.array(eye,F),np.array(to,F); f=t-e; f/=np.linalg.norm(f); rt=np.cross(f,[0,0,1]); rt/=np.linalg.norm(rt); up=np.cross(rt,f); q=s.P-e; z=q@f.astype(F); k=H_/2/np.tan(np.radians(fov)/2)
        zz=np.maximum(z,1); x=(q@rt.astype(F))/zz*k+W_/2; y=H_/2-(q@up.astype(F))/zz*k; v=-q/np.linalg.norm(q,axis=1,keepdims=True); ok=(z>10)&(x>=0)&(y>=0)&(x<W_-1)&(y<H_-1)&((s.Nn*v).sum(1)>.02); i=np.nonzero(ok)[0]; ix=y[i].astype(np.int64)*W_+x[i].astype(np.int64)
        zb=np.full(W_*H_,1e9,F); np.minimum.at(zb,ix,z[i]); zi=zb.reshape(H_,W_); zi=np.minimum.reduce([zi,np.roll(zi,1,0),np.roll(zi,1,1),np.roll(zi,-1,0),np.roll(zi,-1,1)]).ravel(); j=z[i]<zi[ix]+1.2; i=i[j]; ix=ix[j]
        n=nn[i]; vv=v[i]; ref=2*(n*vv).sum(1,keepdims=True)*n-vv; sky=lambda d:np.array([.45,.52,.66],F)*(.55+.45*d[:,2:])+np.array([.55,.42,.28],F)*np.clip(d[:,1:2]*.4+d[:,2:]*.5,0,1); c=col[i]; F0=.04*(1-m[i,None])+c*m[i,None]; fr=F0+(1-F0)*np.clip(1-(n*vv).sum(1,keepdims=True),0,1)**5*(1-r[i,None])**2
        L_=c*(1-m[i,None])*sky(n)*1.05+fr*sky(ref/1.)*(1.25-.6*r[i,None]); a=np.zeros((W_*H_,3)); w=np.zeros(W_*H_)
        for q_ in range(3): a[:,q_]=np.bincount(ix,L_[:,q_],W_*H_)
        w=np.bincount(ix,None,W_*H_); im=np.where(w[:,None]>0,a/np.maximum(w,1)[:,None],.22); g=w.reshape(H_,W_)==0; im=im.reshape(H_,W_,3); nb=np.stack([np.roll(im,1,0),np.roll(im,-1,0),np.roll(im,1,1),np.roll(im,-1,1)]).mean(0); im=np.where(g[...,None],nb,im); O.append((srgb(np.clip(im*1.1,0,1))*255).astype(np.uint8))
    R=[np.hstack(O[k:k+2]+([np.zeros_like(O[0])] if len(O[k:k+2])<2 else [])) for k in range(0,len(O),2)]; Image.fromarray(np.vstack(R)).save(path,quality=90)
