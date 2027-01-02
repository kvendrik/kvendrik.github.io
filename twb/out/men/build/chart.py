"""Cloth pieces as charts. A chart is a stack of rings (rows = down the piece, columns = round it) in PHOTO SPACE:
X to the man's left, Y up (= -row of the target sheet), Z where he faces, all in pixels of ref-target.jpg (699 px = 1 m).
Colour and fold directions come from the reference sheets (front, side, back); folds are solved from the normals as a height on the base shape."""
import numpy as np,cv2,numba as nb,os
W=os.environ.get('MENWORK','/tmp/twb-extra/menwork')+'/'
sm=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
nrm=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-20)
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,None)**(1/2.4)-.055)
K=1.312  # guard sheet pixel -> target sheet pixel
class View:
    """one figure of a sheet seen from front / back / right / left"""
    def __init__(s,n,kind,c0,normals,g=False,af=None):
        s.n=n;s.kind=kind;s.c0=c0;s.g=g;s.af=af;c=cv2.imread(W+f'crops/{n}_c.png',-1);s.im=c[...,2::-1].astype(np.float32)/255;s.a=c[...,3].astype(np.float32)/255;h,w=s.a.shape
        N=np.zeros((h,w,3),np.float32);C=np.zeros((h,w,1),np.float32)
        for f in normals:
            o=np.load(W+f'nor/{f}.npy').astype(np.float32);y0=int(f.split('_')[-1]) if f.split('_')[-1].isdigit() else 0;e=o.shape[0];r=np.arange(e);k=np.minimum(np.minimum(r+1+(1e3 if y0==0 else 0),e-r+(1e3 if y0+e>=h else 0)),40.)[:,None,None]
            N[y0:y0+e]+=o*k;C[y0:y0+e]+=k
        N=N/np.maximum(C,1e-6);n=np.stack([-N[...,0],N[...,1],N[...,2]],-1);n=nrm(n)
        r={'front':[[1,0,0],[0,1,0],[0,0,1]],'back':[[-1,0,0],[0,1,0],[0,0,-1]],'right':[[0,0,1],[0,1,0],[-1,0,0]],'left':[[0,0,-1],[0,1,0],[1,0,0]]}[kind]
        s.R=np.array(r,np.float32);s.N=n@s.R;s.dir=s.R[2];s.ok=(s.a>.5).astype(np.float32);s.lit=None
    def px(s,P):
        x=P@s.R[0];y=-P[...,1]
        if s.g:x=x/K;y=998-(1300-y)/K
        if s.af:return x*s.af[0]+s.af[1],y*s.af[2]+s.af[3]
        return x+s.c0,y
    def get(s,A,P):
        x,y=s.px(P);return cv2.remap(A,x.astype(np.float32),y.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    def erase(s,polys,grow=0):
        """polys: where something else hangs in front of the cloth"""
        m=np.zeros(s.a.shape,np.uint8)
        for p in polys:cv2.fillPoly(m,[np.array(p,np.int32)],1)
        if grow:m=cv2.dilate(m,np.ones((2*grow+1,)*2,np.uint8))
        s.ok=s.ok*(1-m)
    def delight(s,mask,k=.8):
        """even out the studio light: brightness as a smooth function of the direction the cloth faces"""
        c=lin(s.im);l=c@np.array([.2126,.7152,.0722]);n=nrm(np.stack([s.N@s.R[0],s.N[...,1],s.N@s.R[2]],-1));x,y,z=n[...,0],n[...,1],n[...,2]
        B=np.stack([np.ones_like(x),x,y,z,x*y,y*z,x*z,x*x-y*y,3*z*z-1],-1);M=mask>0;b=B[M];t=np.log(np.clip(l[M],.01,1));w=np.ones(len(t))
        for _ in range(12):
            q=np.linalg.solve((b*w[:,None]).T@b+np.eye(9)*1e-3*len(t),(b*w[:,None]).T@t);r=t-b@q;w=1/(1+(r/.18)**2)*np.where(r<0,.6,1.)
        sh=B@q;m=np.median(sh[M]);g=np.exp(-(sh-m)*k);g=np.clip(g,.5,2.2);s.lit=srgb(np.clip(c*g[...,None],0,1)).astype(np.float32);return np.exp(q[0])
@nb.njit(cache=True,fastmath=True)
def _sor(d,gu,gv,wu,wv,lam,it,om,per):
    h,w=d.shape
    for k in range(it):
        for c in (0,1):
            for j in range(h):
                for i in range((j+c)&1,w,2):
                    s=0.;W=lam[j,i];
                    il=i-1 if i>0 else (w-1 if per else -1);ir=i+1 if i<w-1 else (0 if per else -1)
                    if il>=0:s+=wu[j,il]*(d[j,il]+gu[j,il]);W+=wu[j,il]
                    if ir>=0:s+=wu[j,i]*(d[j,ir]-gu[j,i]);W+=wu[j,i]
                    if j>0:s+=wv[j-1,i]*(d[j-1,i]+gv[j-1,i]);W+=wv[j-1,i]
                    if j<h-1:s+=wv[j,i]*(d[j+1,i]-gv[j,i]);W+=wv[j,i]
                    if W>0:d[j,i]+=om*(s/W-d[j,i])
def solve(gu,gv,w,L=70.,per=True,floor=.02):
    """height whose steps to the right and down are gu, gv (trust w); L = longest fold in texels that is kept"""
    lv=[(gu,gv,w)]
    while min(lv[-1][0].shape)>40:
        a,b,c=lv[-1];h,q=a.shape;h2,q2=h//2*2,q//2*2;f=lambda x:x[:h2,:q2].reshape(h2//2,2,q2//2,2).mean((1,3));k=f(c)+1e-9;lv.append((2*f(a*c)/k,2*f(b*c)/k,f(c)))
    d=None
    for i,(a,b,c) in list(enumerate(lv))[::-1]:
        h,q=a.shape;lam=np.full((h,q),(2**i/L)**2);wu=np.maximum(np.minimum(c,np.roll(c,-1,1)),floor);wv=np.maximum(np.minimum(c,np.roll(c,-1,0)),floor);A=a*(c>1e-3);B=b*(c>1e-3)
        d=np.zeros((h,q)) if d is None else cv2.resize(d,(q,h),interpolation=cv2.INTER_LINEAR)
        _sor(d,A.astype(float),B.astype(float),wu,wv,lam,60 if i else 40,1.6,per)
    return d
def curve(pts,y):
    """smooth curve through (y,value) pairs"""
    from scipy.interpolate import PchipInterpolator as I
    p=np.array(sorted(pts),float);return I(p[:,0],p[:,1:],extrapolate=False)(np.clip(y,p[0,0],p[-1,0])).squeeze(-1) if p.shape[1]==2 else I(p[:,0],p[:,1:])(np.clip(y,p[0,0],p[-1,0]))
class Chart:
    def __init__(s,y,x0,x1,z0,z1,n=2.2,cols=512,seam=0.,shear=(0,0)):
        """rings at the photo rows y: x0..x1 = left and right edge in the front picture (X), z0..z1 = back and front edge (Z). seam: angle in degrees of the seam, counted from the back towards his left"""
        s.y=np.asarray(y,float);h=len(s.y);n=np.broadcast_to(np.asarray(n,float),(h,));th=np.linspace(0,2*np.pi,2001)+np.pi+np.radians(seam);S,C=np.sin(th),np.cos(th)
        e=(2/n)[:,None];cx=(x0+x1)/2;ax=(x1-x0)/2;cz=(z0+z1)/2;az=(z1-z0)/2;X=cx[:,None]+ax[:,None]*np.sign(S)*abs(S)**e;Z=cz[:,None]+az[:,None]*np.sign(C)*abs(C)**e
        X=X+shear[0]*(Z-shear[1])
        L=np.r_['1',np.zeros((h,1)),np.cumsum(np.hypot(np.diff(X),np.diff(Z)),1)];s.len=L[:,-1];s.cols=cols;u=(np.arange(cols)+.5)/cols;s.P=np.zeros((h,cols,3))
        for j in range(h):
            q=L[j]/L[j,-1];s.P[j,:,0]=np.interp(u,q,X[j]);s.P[j,:,2]=np.interp(u,q,Z[j]);s.P[j,:,1]=-s.y[j]
        s.per=True;s.base();s.shape=(h,cols)
    @classmethod
    def rings(k,y,X,Z,cols,per=False):
        """rings given as dense lines (rows x points), open or closed"""
        s=k.__new__(k);s.y=np.asarray(y,float);h=len(s.y);L=np.r_['1',np.zeros((h,1)),np.cumsum(np.hypot(np.diff(X),np.diff(Z)),1)];s.len=L[:,-1];s.cols=cols;u=(np.arange(cols)+.5)/cols if per else np.linspace(0,1,cols);s.P=np.zeros((h,cols,3))
        for j in range(h):
            q=L[j]/L[j,-1];s.P[j,:,0]=np.interp(u,q,X[j]);s.P[j,:,2]=np.interp(u,q,Z[j]);s.P[j,:,1]=-s.y[j]
        s.per=per;s.shape=(h,cols);s.base();return s
    @classmethod
    def grid(k,P,per=False):
        s=k.__new__(k);s.P=P;s.shape=P.shape[:2];s.cols=P.shape[1];s.y=-P[:,0,1];s.per=per;s.base();return s
    def base(s):
        P=s.P;s.Tu=(np.roll(P,-1,1)-np.roll(P,1,1))/2 if s.per else np.gradient(P,axis=1);s.Tv=np.gradient(P,axis=0);s.N=nrm(np.cross(s.Tv,s.Tu))   # rows go down, columns go to his left at the front
    def look(s,views,power=2.,edge=3.):
        """gather colour and normals from the views. views: list of (View, weight[, function(P,N)->mask])"""
        h,w=s.shape;C=np.zeros((h,w,3));Wc=np.zeros((h,w));Nt=np.zeros((h,w,3));Wn=np.zeros((h,w))
        for v,k,*f in views:
            d=s.N@v.dir;m=v.get(cv2.erode(v.ok,np.ones((3,3),np.uint8)),s.P);t=k*np.clip((d-.12)/.88,0,1)**power*m*(m>.98)
            if f:t=t*f[0](s.P,s.N)
            C+=v.get(v.lit if v.lit is not None else v.im,s.P)*t[...,None];Wc+=t;n=v.get(v.N.astype(np.float32),s.P);t2=t*(d>.25);Nt+=n*t2[...,None];Wn+=t2
        s.C=C/np.maximum(Wc,1e-9)[...,None];s.wc=Wc;s.Nt=nrm(Nt+s.N*1e-6);s.wn=np.clip(Wn*3,0,1);return s
    def folds(s,L=60.,gain=1.,clampn=.35,lim=22.):
        k=np.maximum((s.Nt*s.N).sum(-1),clampn);gu=-(s.Nt*s.Tu).sum(-1)/k;gv=-(s.Nt*s.Tv).sum(-1)/k
        # step between neighbours: middle of the two
        gu=(gu+np.roll(gu,-1,1))/2 if s.per else np.c_[(gu[:,:-1]+gu[:,1:])/2,gu[:,-1:]];gv=np.r_[(gv[:-1]+gv[1:])/2,gv[-1:]]
        w=s.wn;gu=gu*gain;gv=gv*gain;s.g0=(np.clip(gu,-3,3).astype(np.float32),np.clip(gv,-3,3).astype(np.float32));m=lambda g,c:np.clip(g,-c,c);s.D=np.clip(solve(m(gu,3),m(gv,3),w,L,s.per),-lim,lim);return s
    def surface(s):return s.P+s.N*s.D[...,None]
def fill(C,w,per=True,soft=6):
    """paint what no picture shows: mirrored cloth from the nearest seen place along the row, then smooth joins"""
    h,W0=w.shape;ok=w>.02;O=C.copy();done=ok.copy()
    for j in range(h):
        r=ok[j]
        if r.all() or not r.any():continue
        idx=np.where(r)[0];x=np.arange(W0)
        # distance to the nearest seen texel on both sides (round the ring)
        L=np.searchsorted(idx,x,side='right')-1;l=idx[L] if per else idx[np.maximum(L,0)];dl=(x-l)%W0 if per else abs(x-l);R=np.searchsorted(idx,x)%len(idx) if per else np.minimum(np.searchsorted(idx,x),len(idx)-1);rr=idx[R];dr=(rr-x)%W0 if per else abs(rr-x)
        a=(l-dl)%W0;b=(rr+dr)%W0;a=np.where(r[a],a,l);b=np.where(r[b],b,rr);t=(dl/np.maximum(dl+dr,1))[:,None];t=sm((t-.5)*2.5+.5);f=C[j][a]*(1-t)+C[j][b]*t;O[j]=np.where(r[:,None],O[j],f)
    m=cv2.GaussianBlur(ok.astype(np.float32),(0,0),soft);return O
def rows(tab,step):
    """tab: y -> (X0,X1,Z0,Z1); rows so close together that the cloth is never stretched"""
    y=np.linspace(min(tab),max(tab),4000);p=[(k,*v) for k,v in tab.items()];c=curve(p,y);d=np.abs(np.diff(c,axis=0)).max(1);s=np.r_[0,np.cumsum(np.hypot(np.diff(y),d))];n=int(s[-1]/step)+1
    yy=np.interp(np.linspace(0,s[-1],n),s,y);return yy,curve(p,yy)
def piece(tab,step=.72,n=2.2,seam=0.,cols=None,shear=(0,0)):
    yy,c=rows(tab,step);nn=curve(sorted(n.items()),yy) if isinstance(n,dict) else n
    from_=lambda k:c[:,k]
    if cols is None:
        per=np.pi*(3*(abs(c[:,1]-c[:,0])+abs(c[:,3]-c[:,2]))/2-np.sqrt((3*abs(c[:,1]-c[:,0])/2+abs(c[:,3]-c[:,2])/2)*(abs(c[:,1]-c[:,0])/2+3*abs(c[:,3]-c[:,2])/2)));cols=int(np.percentile(per,85)/step)//8*8
    return Chart(yy,c[:,0],c[:,1],c[:,2],c[:,3],nn,cols,seam,shear)
class Mirror(View):
    """a side picture turned over, to stand in for the other side"""
    def __init__(s,v):
        s.__dict__.update(v.__dict__);s.im=v.im[:,::-1].copy();s.a=v.a[:,::-1].copy();s.ok=v.ok[:,::-1].copy();s.lit=None if v.lit is None else v.lit[:,::-1].copy();s.kind='left' if v.kind=='right' else 'right'
        s.R=np.array([-v.R[0],v.R[1],-v.R[2]],np.float32);s.N=(v.N[:,::-1]*np.array([-1,1,1],np.float32)).copy();s.dir=s.R[2];s.c0=v.im.shape[1]-1-v.c0
class Tilt(View):
    """the camera looks down a little: near the floor, rows shift with the distance"""
    def __init__(s,v,k,z0):s.__dict__.update(v.__dict__);s.k=k;s.z0=z0;s.ok=v.ok.copy()
    def px(s,P):
        x,y=View.px(s,P);return x,y+s.k*(P@s.R[2]-s.z0)/(K if s.g else 1)
def pyrfill(C,w,per=True):
    """smooth colour everywhere from the places with trust w (push and pull)"""
    C=C.astype(np.float32);w=np.clip(w,0,1).astype(np.float32);L=[(C*w[...,None],w)]
    while min(L[-1][1].shape)>2:
        a,b=L[-1];h,q=b.shape;h2,q2=(h+1)//2,(q+1)//2;f=lambda x:cv2.resize(np.pad(x,((0,h%2),(0,q%2))+((0,0),)*(x.ndim-2),mode='edge'),(q2,h2),interpolation=cv2.INTER_AREA);L.append((f(a),f(b)))
    a,b=L[-1];o=a/np.maximum(b,1e-6)[...,None]
    for a,b in L[-2::-1]:
        o=cv2.resize(o,(b.shape[1],b.shape[0]),interpolation=cv2.INTER_LINEAR);t=np.clip(b*4,0,1)[...,None];o=o*(1-t)+a/np.maximum(b,1e-6)[...,None]*t
    return o
def detail(A,box,shape,s=9):
    """cloth structure of a clean spot, laid out mirrored over a whole chart"""
    y0,y1,x0,x1=box;t=A[y0:y1,x0:x1];t=t-cv2.GaussianBlur(t,(0,0),s*2,borderType=cv2.BORDER_REFLECT);h,w=shape;H,Q=t.shape[:2]
    j=np.arange(h)%(2*H);i=np.arange(w)%(2*Q);j=np.where(j<H,j,2*H-1-j);i=np.where(i<Q,i,2*Q-1-i);return t[j][:,i]
def complete(c,box=None,donor=None,soft=3,amp=1.):
    """colour and folds where no picture shows the cloth. box = clean spot (rows, columns) of the donor chart"""
    ok=cv2.erode((c.wc>.04).astype(np.uint8),np.ones((5,5)));w=cv2.GaussianBlur(ok.astype(np.float32),(0,0),soft)*ok;C=pyrfill(np.where(ok[...,None]>0,c.C,0),ok.astype(np.float32))
    if box is not None:
        d=donor or c;C=C+detail(d.C.astype(np.float32),box,c.shape)*(1-w)[...,None]*amp;c.D=c.D+detail(d.D.astype(np.float32),box,c.shape,20)*(1-w)*amp
    c.C=np.clip(C*(1-w[...,None])+np.where(ok[...,None]>0,c.C,0)*w[...,None],0,1);c.wc=np.ones(c.shape);return c
def clip(m,phi):
    """cut a triangle mesh along phi=0, keep phi>0. m: dict of per-vertex arrays plus F. returns the mesh and its open edge"""
    F=m['F'];s=phi>0;keys=[k for k in m if k!='F'];n=len(phi);new={};A=[];B_=[];T=[];O=[];edge=[]
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in new:new[k]=n+len(new);t=phi[k[0]]/(phi[k[0]]-phi[k[1]]);A.append(k[0]);B_.append(k[1]);T.append(t)
        return new[k]
    c=s[F].sum(1);O=[F[c==3]]
    for f in F[(c==1)|(c==2)]:
        k=s[f];i=int(np.where(k==(k.sum()==1))[0][0]);a,b,d=f[i],f[(i+1)%3],f[(i+2)%3];p,q=cut(a,b),cut(a,d)
        if k.sum()==1:O.append([[a,p,q]]);edge.append((p,q))
        else:O.append([[p,b,d],[p,d,q]]);edge.append((q,p))
    r={}
    A=np.array(A,int);B_=np.array(B_,int);T=np.array(T)
    for k in keys:
        v=np.asarray(m[k]);t=T.reshape((-1,)+(1,)*(v.ndim-1));r[k]=np.concatenate([v,v[A]*(1-t)+v[B_]*t]) if len(A) else v
    r['F']=np.concatenate([np.asarray(o,int).reshape(-1,3) for o in O]);return r,np.array(edge,int).reshape(-1,2)
def tidy(m):
    u,i=np.unique(m['F'],return_inverse=True);r={k:(v[u] if isinstance(v,np.ndarray) else v) for k,v in m.items() if k!='F'};r['F']=i.reshape(-1,3);return r
def blur(A,s):
    """gaussian that runs round the ring"""
    p=int(3*s)+1;q=np.concatenate([A[:,-p:],A,A[:,:p]],1).astype(np.float32);q=cv2.GaussianBlur(q,(0,0),s,borderType=cv2.BORDER_REPLICATE);return q[:,p:-p]
def finish(c,box=None,donor=None,hp=22,keep=None,mirror=True,er=5,amp=1.,trust=.05):
    """colour and folds everywhere: seen cloth stays, elsewhere smooth colour plus mirrored folds from the same row, or cloth from a clean spot"""
    ok=(c.wc>trust).astype(np.uint8)
    if keep is not None:ok&=keep.astype(np.uint8)
    p=20;pad=lambda A:np.concatenate([A[:,-p:],A,A[:,:p]],1) if c.per else A;cut=lambda A:A[:,p:-p] if c.per else A
    ok=cut(cv2.erode(pad(ok),np.ones((er,er))));w=cut(cv2.GaussianBlur(pad(ok).astype(np.float32),(0,0),3.));w=np.clip(w*2-1,0,1)*ok;W1=w[...,None]
    B=pyrfill(np.where(ok[...,None]>0,c.C,0),ok.astype(np.float32));C=B;D=c.D*ok
    if mirror:
        F=fill(np.where(ok[...,None]>0,c.C,0),ok.astype(float),c.per);r=ok.any(1).astype(np.float32);r=np.clip(cv2.GaussianBlur(r[:,None],(0,0),6)*2-1,0,1)
        C=C+(F-blur(F,hp))*r[...,None]*amp;G=fill(D[...,None],ok.astype(float),c.per)[...,0];G=G-blur(G,40);D=c.D*w+(c.D+G*r)*(1-w)
    else:r=np.zeros((c.shape[0],1),np.float32)
    if box is not None:
        d=donor or c;C=C+detail(d.C.astype(np.float32),box,c.shape,hp)*(1-r)[...,None]*amp;D=D+detail(d.D.astype(np.float32),box,c.shape,20)*(1-r)*(1-w)*amp
    c.C=np.clip(C*(1-W1)+np.where(ok[...,None]>0,c.C,0)*W1,0,1).astype(np.float32);c.D=D.astype(np.float32);c.wc=np.ones(c.shape);c.seen=w;return c
def tone(c,ref,k=1.):
    """bring the average colour of a chart to that of another (both lists of samples), k = how far"""
    a=np.median(c.C.reshape(-1,3),0);g=(np.asarray(ref)/a)**k;c.C=np.clip(c.C*g,0,1);return c

def patch(c,hole,name,box=None,donor=None,hp=4):
    """step 1: paint the holes (True = nothing seen) and leave a picture for the normal estimator; step 2 (relief) needs nor/<name>.npy"""
    from lama import inpaint
    B=pyrfill(np.where(hole[...,None],0,c.C),(~hole).astype(np.float32));I=inpaint(np.where(hole[...,None],B,c.C),hole,c.per)
    if box is not None:I=I+detail((donor or c).C.astype(np.float32),box,c.shape,hp)
    w=cv2.GaussianBlur((~cv2.dilate(hole.astype(np.uint8),np.ones((3,3))).astype(bool)).astype(np.float32),(0,0),2.5);w=np.clip(w*2-1,0,1);c.seen=w
    c.C=np.clip(c.C*w[...,None]+I*(1-w[...,None]),0,1).astype(np.float32);p=48 if c.per else 0;A=np.concatenate([c.C[:,-p:],c.C,c.C[:,:p]],1) if p else c.C
    o=(A[...,::-1]*255).astype(np.uint8);cv2.imwrite(W+f'crops/{name}_c.png',np.dstack([o,np.full(o.shape[:2],255,np.uint8)]));return c
def relief(c,name,step=.72,L=60,gain=1.4,lim=22,gm=3.):
    """step 2: one height field from the measured folds and, in the painted parts, the estimated normals of the finished picture"""
    n=np.load(W+f'nor/{name}.npy').astype(np.float32);p=48 if c.per else 0;n=n[:,p:n.shape[1]-p] if p else n;x,y,z=-n[...,0],n[...,1],np.maximum(n[...,2],.35)
    f=(lambda A,k:blur(A,k)) if c.per else (lambda A,k:cv2.GaussianBlur(A,(0,0),k));gu=-x/z*step*gain;gv=y/z*step*gain;gu=gu-f(gu,60);gv=gv-f(gv,60);t=c.seen;a,b=(np.clip(q,-gm,gm) for q in c.g0)
    c.D=np.clip(solve((a*t+gu*(1-t)).astype(float),(b*t+gv*(1-t)).astype(float),np.ones(c.shape),L,c.per),-lim,lim).astype(np.float32);return c
def polydist(polys,X,Y):
    """how far a point lies inside the outline (negative outside)"""
    d=np.full(X.shape,-1e3,np.float32)
    for p in polys:
        q=(np.array(p,np.float32)*16).reshape(-1,1,2);e=np.array([[cv2.pointPolygonTest(q,(float(a)*16,float(b)*16),True)/16 for a,b in zip(r,t)] for r,t in zip(X,Y)],np.float32);d=np.maximum(d,e)
    return d
def coarse(f,X,Y,k=3):
    g=f(X[::k,::k],Y[::k,::k]);h,w=X.shape;return cv2.resize(g,(g.shape[1]*k,g.shape[0]*k),interpolation=cv2.INTER_LINEAR)[k//2:,k//2:][:h,:w] if 0 else cv2.resize(g,(w,h),interpolation=cv2.INTER_LINEAR)
