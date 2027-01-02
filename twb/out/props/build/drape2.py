"""The open canvas, second version: heavy cloth as a thin elastic plate (projective dynamics, the constant part solved with cosine transforms), so the folds are broad, soft and
physically plausible. The outline stays straight because every row and every column is pushed together by the same amount. Writes work/drape2.npz (mm): rest plan and settled sheet.
drape2.py [steps] [out.npz]"""
import sys,time; sys.path.insert(0,__file__.rsplit('/',1)[0])
import numpy as np
from lib import *
from cloth import LX,LY,RC,SUP,MAG,ROUNDS,cornered,ground,samp2
OUT=W+'drape2.npz'
Z0=-3.     # height of the flat place under the gear
def gear(x,y):
    """distance (mm) to the places that something heavy keeps flat"""
    d=np.full(np.shape(x),1e9)
    for cx,cy,a,b in ((SUP['x'],SUP['y0']+SUP['l']/2+18,SUP['w']/2+8,SUP['l']/2+26),(MAG['x'],MAG['y0']+MAG['l']/2+18,MAG['w']/2+6,MAG['l']/2+22),(ROUNDS['x0']+2*ROUNDS['dx'],ROUNDS['y']+12,2*ROUNDS['dx']+8,32)): d=np.minimum(d,np.hypot(np.maximum(np.abs(x-cx)-a,0),np.maximum(np.abs(y-cy)-b,0)))
    return d
_g={}
def snow(x,y):
    """the snow under the cloth, without its small lumps: the weight of the cloth presses them in"""
    if not _g:
        q=ground(*np.meshgrid(np.arange(-620,621,10.),np.arange(-420,421,10.))); a=np.pad(q.astype(F),20,'edge'); b=blur(a,2.6); m=np.max([np.roll(a,(i,j),(0,1)) for i in (-1,0,1) for j in (-1,0,1)],0); b=b+1.5*blur(np.maximum(m-b,0),1.5); xs=np.pad(np.arange(-620,621,10.),20,'edge'); b=b+(.8+4.2*sm(120,300,xs))[None]; _g['h']=b[20:-20,20:-20]
    h=_g['h']; u=np.clip((np.asarray(x,float)+620)/10,0,h.shape[1]-1.001); v=np.clip((np.asarray(y,float)+420)/10,0,h.shape[0]-1.001); i=u.astype(int); j=v.astype(int); u=u-i; v=v-j; u=u*u*(3-2*u); v=v*v*(3-2*v); return (h[j,i]*(1-u)+h[j,i+1]*u)*(1-v)+(h[j+1,i]*(1-u)+h[j+1,i+1]*u)*v
def base(x,y):
    """what the cloth lies on: the real snow at the edges, rising softly to the flat place under the gear"""
    d=gear(x,y); k=sm(105,4,d); return snow(x,y)*(1-k)+(Z0-1.)*k,d
def noise(x,y,sc,seed): return samp2(fbm(256,512,sc,2.2,seed),x,y)
def spread(e,step,total):
    """scale every row so that it gives exactly `total` mm; returns the running sum, middle at 0"""
    s=(e[:,1:]*step).sum(1,keepdims=True); e=e*total/np.maximum(s,1e-6); u=np.zeros_like(e); u[:,1:]=np.cumsum(e[:,1:]*step,1); return u-total/2
def ridge(x,y,cx,cy,a,L,w,h,bow=.0015,skew=.6):
    """one old crease: a ridge with a steeper and a softer side"""
    a=np.radians(a); u=(x-cx)*np.cos(a)+(y-cy)*np.sin(a); v=-(x-cx)*np.sin(a)+(y-cy)*np.cos(a)+bow*u*u; k=v/w; return h*np.exp(-np.abs(u/L)**2.4)*np.where(k<0,np.exp(-np.abs(k)**1.4),np.exp(-np.abs(k/skew)**1.4))
def memory(x,y,seed):
    """rest shape of the cloth: what days of being rolled up, tied and carried have pressed into it"""
    r=np.random.default_rng(seed); n=noise(x,y,120,seed+40); m=noise(x,y,60,seed+41); z=2.2*n+.9*m
    # across the length (parallel to the axis of the roll), denser to the far end where it was wound tightest
    for cx in np.linspace(-420,430,15): z=z+ridge(x,y,cx+r.normal()*14+10*n,r.uniform(-190,200),90+r.normal()*13,r.uniform(45,130),r.uniform(11,19),r.uniform(2.2,5.5)*r.choice([1,1,-.7]),r.uniform(-.002,.002),r.uniform(.45,1.))
    # drag folds that run out from the straps, the corners of the pockets and the loops
    for cx,cy,a,L,w,h in ((-228,190,64,52,11,6),(-262,186,112,46,10,5),(35,196,72,50,11,5.5),(5,190,108,48,10,4.5),(-200,-196,-70,30,8,3.5),(178,-196,-64,48,11,5),(150,-190,-118,46,10,4.5),(-400,-84,8,48,10,4.5),(-398,142,-12,50,11,5),
        (-52,32,42,56,12,6),(-215,70,118,55,12,5.5),(-255,96,60,60,12,5),(105,-62,-14,70,12,5.5),(112,-20,22,72,12,6),(-60,-172,-28,58,11,5),(300,60,-38,85,14,7),(230,-60,34,80,13,6),(360,150,-52,70,13,6.5),(150,110,28,85,14,7),(-30,120,-24,75,13,6.5),(-330,130,24,60,12,5),(400,-60,70,70,13,6),(330,-160,-16,75,12,5.5),(80,185,8,60,11,4)): z=z+ridge(x,y,cx,cy,a+r.normal()*6,L,w*1.35,h*r.uniform(.8,1.15),r.choice([-1,1])*r.uniform(.0008,.003),r.uniform(.4,.8))
    return z
def dct(a): n,m=a.shape[:2]; b=np.concatenate([a,a[::-1]],0); b=np.concatenate([b,b[:,::-1]],1); return np.fft.rfft2(b,axes=(0,1))
def idct(A,n,m): return np.fft.irfft2(A,s=(2*n,2*m),axes=(0,1))[:n,:m]
def buckle(x,y,ux,uy,f,z0,mem,lam,B=5e-4,ks=900.,its=260,rim=None,hold_l=70.,log=''):
    """a thin elastic sheet on soft snow, pushed together by (ux,uy): finds the shape of its folds. lam = natural width of a fold and its valley (mm); f = 1 where it is held flat; mem = pressed-in rest shape (mm).
    Returns the shift in x,y and the height above what it lies on (mm)."""
    ny,nx=x.shape; rest=np.stack([x,y,0*x],-1)/1e3; H=float(np.abs(rest[ny//2,nx//2+1,0]-rest[ny//2,nx//2,0])); kb=B/H**2; kf=B*(2*np.pi/lam*1e3)**4*H*H; reg=.25*H*H*8100
    a=np.pi*np.arange(2*ny)/ny; b=np.pi*np.arange(nx+1)/nx; ca,cb=np.cos(a)[:,None],np.cos(b)[None]; lap=4-2*ca-2*cb; dia=4-4*ca*cb; A=reg+ks*lap+.35*ks*dia+kb*lap**2; kx=ks*(H*1e3/hold_l)**2; A=np.stack([A+kx,A+kx,A+kf],-1)
    ed=[((0,1),1.),((1,0),1.),((1,1),.35),((1,-1),.35)]
    def pair(q,d):
        dy,dx=d
        if dx>=0: return q[:ny-dy,:nx-dx],q[dy:,dx:]
        return q[:ny-dy,-dx:],q[dy:,:nx+dx]
    RL=[np.linalg.norm(np.subtract(*pair(rest,d)[::-1]),axis=-1) for d,w in ed]; L4=np.zeros((ny,nx,3)); M=np.pad(mem/1e3,1,'edge'); lm=4*M[1:-1,1:-1]-M[:-2,1:-1]-M[2:,1:-1]-M[1:-1,:-2]-M[1:-1,2:]; q=np.pad(lm,1,'edge'); L4[...,2]=kb*(4*q[1:-1,1:-1]-q[:-2,1:-1]-q[2:,1:-1]-q[1:-1,:-2]-q[1:-1,2:])
    p=np.stack([x-ux,y-uy,z0*(1-f)],-1)/1e3; P0=p.copy(); Kx=P0*np.array([kx,kx,0]); old=p; t0=time.time()
    for s in range(its):
        w=min(.92,s/(s+3.)); q0=p+(p-old)*w; old=p; r=reg*q0+L4+Kx
        for (d,wt),l in zip(ed,RL):
            a_,b_=pair(q0,d); D_=b_-a_; n=np.linalg.norm(D_,axis=-1); k=(l/np.maximum(n,1e-9))[...,None]*D_*(ks*wt); ra,rb=pair(r,d); rb+=k; ra-=k
        q=idct(dct(r)/A,ny,nx); hold=(f**2)[...,None]*np.array([.6,.6,.7]); q=q*(1-hold)+P0*hold
        if rim is not None: q[...,:2]=q[...,:2]*(1-rim[...,None])+P0[...,:2]*rim[...,None]
        p=q
    print(log,'fold height rms',round(float(p[...,2].std()*1e3),2),'max',round(float(np.abs(p[...,2]).max()*1e3),1),round(time.time()-t0,1),'s',flush=True)
    return p[...,:2]*1e3-np.stack([x,y],-1),p[...,2]*1e3
def grid_(H): gx,gy=np.linspace(-LX,LX,int(2*LX/H)+1),np.linspace(-LY,LY,int(2*LY/H)+1); X,Y=np.meshgrid(gx,gy); x,y=cornered(X,Y); return X,Y,x,y,np.minimum(LX-np.abs(X),LY-np.abs(Y))
def sm2(u): return blur(np.pad(u,40,'edge').astype(F),2.0)[40:-40,40:-40].astype(float)
def sheet(H=3.75,seed=31.,ex=20.,ey=12.,lam=90.,its=320.,mk=.45,hl=45.):
    seed=int(seed); X,Y,x,y,e=grid_(H); H=2*LX/(x.shape[1]-1); bz,dd=base(x,y); f=sm(52,0,dd)**1.5
    n1,n2=noise(x,y,190,seed),noise(x,y,170,seed+1); ux=sm2(spread(np.clip(1+.9*n1,.1,3)*(1-f*.97),H,ex)); uy=sm2(spread((np.clip(1+.9*n2,.1,3)*(1-f*.97)).T,H,ey).T)
    mem=mk*memory(x,y,seed+60)*(1-f)*sm(-2,26,e+4); z0=3.*noise(x,y,120,seed+5)+2*noise(x,y,60,seed+6)+mem*.5
    d,z=buckle(x,y,ux,uy,f,z0,mem,lam,its=int(its),rim=.10*sm(16,0,e),hold_l=hl,log='sheet')
    lift=13*sm(LX-60,LX,x)**2*(.35+.65*np.sin(y/62.+2.0)).clip(0)+6*sm(-LX+45,-LX,x)**2*(.5+.5*np.sin(y/52.+.6))+4*sm(LY-40,LY,y)**2*(.45+.55*np.sin(x/57.+.4))+3*sm(-LY+40,-LY,y)**2*(.45+.55*np.sin(x/61.+2.4))
    wv=lambda q,s_,a:a*(np.sin(q/41.+s_)*.6+np.sin(q/23.+2.1*s_)*.3+np.sin(q/88.+.7*s_)); ex_=lambda t:sm(120,0,t)
    d[...,1]+=wv(x,1.,3.)*ex_(LY-y)+wv(x,3.4,2.6)*ex_(LY+y); d[...,0]+=wv(y,.4,3.)*ex_(LX-x)+wv(y,2.2,2.6)*ex_(LX+x)      # no edge of old cloth is a ruler
    return np.stack([x,y,0*x],-1),np.stack([x+d[...,0],y+d[...,1],bz+1.5+z-np.minimum(0,z)*.35+lift],-1)
def shade(P,s,L=(-.55,.45,.70)):
    n=np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0)); n/=np.linalg.norm(n,axis=-1,keepdims=True); L=np.array(L)/np.linalg.norm(L); v=np.clip(n@L,0,1); return Image.fromarray((v[::-1]*255).astype(np.uint8)).resize((int(P.shape[1]*s),int(P.shape[0]*s)),3)
# ---------- pockets ----------
RUN=dict(box=21.,tube=21.); HB=dict(box=.90,tube=.93); NE=3.1; CR=dict(box=.62,tube=.62)
def pouch_form(P,kind,st=2.3):
    """the pocket as soft cloth drawn over the thing inside and sewn down round it: flat on top, then a slope that runs out to the seam. Grid (up the pocket, across), local to the middle of the bottom seam"""
    w,l,d,e=P['w'],P['l'],P['d'],P['e']; hw=w/2; H=d+(5.6 if kind=='tube' else 6.6); a0=4. if kind=='tube' else 34.; run=e+15.; up=lambda t:(.5+.5*np.cos(np.pi*np.clip(t,0,1)))**.78
    yq=np.linspace(0,l,400); zq=H*up(1-yq/run)-1.6*np.exp(-((yq-.72*l)/16.)**2)+1.2*sm(l-16,l,yq); L=np.r_[0,np.cumsum(np.hypot(np.diff(yq),np.diff(zq)))]; ny=int(L[-1]/st)+1; q=np.linspace(0,L[-1],ny); yv=np.interp(q,L,yq); zv=np.interp(q,L,zq)
    xq=np.linspace(-hw,hw,721); f=up((np.abs(xq)-a0)/(hw-a0)); per=np.hypot(np.diff(xq),np.diff(H*f)).sum(); nx=int(per/st/2)*2+1; A=np.zeros((ny,nx,3))
    for j in range(ny): z=zv[j]*f; a=np.r_[0,np.cumsum(np.hypot(np.diff(xq),np.diff(z)))]; u=np.linspace(0,a[-1],nx); A[j,:,0]=np.interp(u,a,xq); A[j,:,2]=np.interp(u,a,z); A[j,:,1]=yv[j]
    return A
def empty_form(q,P,seed=3):
    """the same pocket with nothing in it: the cloth has fallen flat, and what it is too wide for its seams stands in a few soft folds that run up to the mouth"""
    ny,nx=q.shape[:2]; r=np.random.default_rng(seed); t=np.linspace(-1,1,nx)[None]; y=q[...,1]-P['y0']; v=np.clip(y/P['l'],0,1.1); hw=P['w']/2; x=t*hw*np.ones((ny,1)); n1=fbm(256,256,70,2.,seed)[:ny,:nx]; n2=fbm(256,256,24,1.7,seed+1)[:ny,:nx]
    side=sm(1.,.80,np.abs(t)); bot=sm(0,.10,v); z=np.zeros((ny,nx))
    for c,h,wd,b,ph in ((-.50,7.5,7.5,.10,.4),(-.12,5.0,6.,-.16,1.9),(.26,8.5,8.5,.12,3.0),(.66,4.5,5.5,-.10,4.4)): m=c*hw+b*hw*(v-.3)+3.2*np.sin(v*4.2+ph); d=(x-m); z=np.maximum(z,h*sm(.05,.75,v+.10*n1)*np.exp(-np.abs(np.where(d<0,d/wd,d/(wd*.55)))**1.5))
    z=blur(np.pad(z,20,'edge').astype(F),1.3)[20:-20,20:-20]; z=2.0+(z+1.1*np.clip(n1+.6,0,2)+.16*n2)*side*bot+2.2*sm(.90,1.02,v)*side*(.6+.4*np.sin(x/9.))
    return np.stack([P['x']+x,P['y0']+v*P['l']*(1-.02*np.cos(x/hw*2)),np.maximum(z,1.3)],-1)
def clear(q,P,kind,m,rd=2.2):
    """pushes points of the pocket cloth (mm, plan) out of the thing inside; m = air between them. Sizes as in kit.py and at its place in roll.py"""
    q=np.array(q,float); x,y,z=q[...,0]-P['x'],q[...,1]-P['y0'],q[...,2]
    if kind=='tube':
        R=P['d']/2+.05+m; cz=P['d']/2+2.; de=y-(P['e']-m); R_=R-np.clip(rd+1.+m-de,0,rd+1.+m)**2*(.5/(rd+1.+m)); dz=z-cz; rr=np.hypot(x,dz); ins=(rr<R_)&(de>0); end=ins&(de<.35*(R_-rr)); k=np.where(ins&~end,R_/np.maximum(rr,1e-9),1); y=np.where(end,P['e']-m,y); x=x*k; z=cz+dz*k
    else:
        hx=49.5+m; top=28.+m; e=P['e']+1.5-m; qx=np.abs(x)-(hx-rd); qz=z-(top-rd); qy=(e+rd)-y; o=np.stack([np.maximum(qx,0),np.maximum(qy,0),np.maximum(qz,0)],-1); on=np.linalg.norm(o,axis=-1); sd=on+np.minimum(np.maximum(np.maximum(qx,qz),qy),0)-rd; ins=sd<0
        G=np.where((on>1e-9)[...,None],o/np.maximum(on,1e-9)[...,None],np.stack([(qx>=qz)&(qx>=qy),(qy>qx)&(qy>qz),(qz>qx)&(qz>=qy)],-1)*1.); x=np.where(ins,x-sd*G[...,0]*np.sign(x),x); y=np.where(ins,y+sd*G[...,1],y); z=np.where(ins,z-sd*G[...,2],z)
    return np.stack([x+P['x'],y+P['y0'],z],-1)
def pouch(P,kind,seed,its=300,ex=.034,B=1.6e-4,ks=320.,lam=30.,cor_=.13,log=''):
    A=pouch_form(P,kind); ny,nx=A.shape[:2]; st=2.3; r=np.random.default_rng(seed); V_,U_=np.mgrid[0:ny,0:nx]; ax=np.minimum(U_,nx-1-U_)*st; yy=V_*st; n1=fbm(256,256,60,2.,seed)[:ny,:nx]; n2=fbm(256,256,26,1.8,seed+1)[:ny,:nx]; top=(ny-1-V_)*st
    A0=A/1e3; H=st/1e3; kb=B/H**2; reg=.02*ks; kf=B*(2*np.pi/lam*1e3)**4*H*H
    a=np.pi*np.arange(2*ny)/ny; b=np.pi*np.arange(nx+1)/nx; ca,cb=np.cos(a)[:,None],np.cos(b)[None]; lap=4-2*ca-2*cb; dia=4-4*ca*cb; K_=reg+kf+ks*lap+.30*ks*dia+kb*lap**2; K_=K_[...,None]
    ed=[((0,1),1.),((1,0),1.),((1,1),.30),((1,-1),.30)]
    def pair(q,d):
        dy,dx=d
        if dx>=0: return q[:ny-dy,:nx-dx],q[dy:,dx:]
        return q[:ny-dy,-dx:],q[dy:,:nx+dx]
    nr=np.cross(np.gradient(A0,axis=1),np.gradient(A0,axis=0)); nr/=np.maximum(np.linalg.norm(nr,axis=-1,keepdims=True),1e-12); uu=(U_-(nx-1)/2)*st; W2=(nx-1)*st/2; Ly=(ny-1)*st; cr=0
    # drag folds: from the lower corners over the face, from the edges of the thing inside to the seam, and a sag under the mouth
    F_=[(-.52,.24,52,30,5.5,2.6),(.50,.27,128,32,5.5,2.8),(-.30,.40,28,26,5,1.7),(.26,.44,150,28,5,1.9),(.05,.36,-8,22,6,1.3),(-.62,.62,80,24,5,1.7),(.62,.68,98,26,5,1.8),(-.10,.72,14,30,6,1.3),(.30,.86,-14,24,5,1.3),(-.74,.42,36,16,4,1.6),(.74,.46,146,16,4,1.7),(0,.16,8,24,4.5,-1.8)]
    for cx,cy,a_,L_,w_,h_ in F_: cr=cr+ridge(uu,yy,cx*W2,cy*Ly,a_+r.normal()*8,L_,w_*1.25,h_*CR[kind]*r.uniform(.8,1.2),r.uniform(-.004,.004),r.uniform(.4,.8))
    # the stitches pull the cloth: short creases that start at the seam and die out after a finger's width
    sc=np.where(ax<yy,yy,uu+500.); ds=np.minimum(ax,yy); pk=np.sin(sc/2.05+2.2*n1+1.2*np.sin(sc/17.))*(.55+.45*np.sin(sc/11.+seed))+.5*np.sin(sc/3.4+2.*n2+seed); cr=cr+1.15*pk*sm(.5,5.,ds)*np.exp(-(ds/11.)**1.3)
    A1=A0+nr*(cr*sm(1,9,np.minimum(ax,yy))*sm(6,16,top)*1e-3)[...,None]
    # more cloth than the shape needs: a little everywhere, a lot in the lower corners (the tuck), less at the hem of the mouth
    cor=np.exp(-(((ax-13)/13)**2+((yy-17)/15)**2)); hem=sm(12,8,top); g=1+(ex*(1+.8*n1)+cor_*cor)*(1-hem*.75); g=np.clip(g,.995,1.3); RL=[]
    for d,w in ed: a_,b_=pair(A0,d); ga,gb=pair(g,d); RL.append(np.linalg.norm(b_-a_,axis=-1)*(ga+gb)/2)
    def lapl(M): q=np.pad(M,((1,1),(1,1),(0,0)),'edge'); return 4*M-q[:-2,1:-1]-q[2:,1:-1]-q[1:-1,:-2]-q[1:-1,2:]
    L4=kb*lapl(lapl(A1))+kf*A1; pin=np.zeros((ny,nx),bool); pin[0]=pin[:,0]=pin[:,-1]=True
    p=A1+nr*((.4*n2+.5*n1)*1e-3*(~pin))[...,None]; e_=P['e']/1e3; R=(P['d']/2+1.0)/1e3
    def contact(q): c=clear(q*1e3+[P['x'],P['y0'],0],P,kind,*((3.6,9.) if kind=='box' else (2.4,9.)))-[P['x'],P['y0'],0]; c[...,2]=np.maximum(c[...,2],1.3); return c/1e3
    t0=time.time(); old=p
    for s in range(int(its)):
        w=min(.90,s/(s+3.)); q0=p+(p-old)*w; old=p; r_=reg*q0+L4
        for (d,wt),l in zip(ed,RL):
            a_,b_=pair(q0,d); D_=b_-a_; n=np.linalg.norm(D_,axis=-1); k=(l/np.maximum(n,1e-9))[...,None]*D_*(ks*wt); ra,rb=pair(r_,d); rb+=k; ra-=k
        q=contact(idct(dct(r_)/K_,ny,nx)); q[pin]=A0[pin]*[1,1,0]+[0,0,1.05e-3]; p=q
    nq=np.cross(np.gradient(p,axis=1),np.gradient(p,axis=0)); nq/=np.maximum(np.linalg.norm(nq,axis=-1,keepdims=True),1e-12); sl=np.clip(.75*cr,0,3)+1.0*np.clip(n1+.4,0,2)+.35*np.clip(n2,0,2); p=p+nq*(blur(np.pad((sl*sm(2,14,np.minimum(ax,yy))*sm(3,16,top)).astype(F),20,'edge'),1.)[20:-20,20:-20]*1e-3)[...,None]      # slack that stands off the thing inside
    print(log,'moved',round(float(np.linalg.norm(p-A0,axis=-1).mean()*1e3),2),'top',p[...,2].max()*1e3,p.shape,round(time.time()-t0,1),'s',flush=True)
    # places in the texture: true lengths, centred
    a=np.linalg.norm(np.diff(A,axis=1),axis=2); u=np.zeros((ny,nx)); u[:,1:]=np.cumsum(a,1); u-=u[:,nx//2:nx//2+1]; b=np.linalg.norm(np.diff(A,axis=0),axis=2)[:,nx//2]; vv=np.r_[0,np.cumsum(b)]; k=sm(0,30,vv); u=u*k[:,None]+(np.linspace(-1,1,nx)[None]*np.maximum(u[:,-1:],P['w']/2*.92))*(1-k)[:,None]
    q=p*1e3; q[...,0]+=P['x']; q[...,1]+=P['y0']; return np.stack([u,np.repeat(vv[:,None],nx,1),0*u],-1),q
def shade3(P,s,ang=55):
    """the pocket seen as he sees it"""
    n=np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0)); n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-9); L=np.array((-.45,.40,.80)); L/=np.linalg.norm(L); val=np.clip(n@L,0,1); a=np.radians(ang); X=P[...,0]; Y=P[...,1]*np.sin(a)+P[...,2]*np.cos(a); D_=P[...,1]*np.cos(a)-P[...,2]*np.sin(a); x0,y0=X.min()-6,Y.min()-6; w,h=int((X.max()-x0+6)*s),int((Y.max()-y0+6)*s); im=np.full((h,w),.35); zb=np.full((h,w),1e9); G=np.stack([(X-x0)*s,(Y-y0)*s,D_,val],-1); t=np.linspace(0,1,26)
    for i in t:
        for j in t: q=(G[:-1,:-1]*(1-j)+G[:-1,1:]*j)*(1-i)+(G[1:,:-1]*(1-j)+G[1:,1:]*j)*i; xi=np.clip(q[...,0].astype(int),0,w-1).ravel(); yi=np.clip(h-1-q[...,1].astype(int),0,h-1).ravel(); o=np.argsort(-q[...,2].ravel()); ok=q[...,2].ravel()[o]<zb[yi[o],xi[o]]+1e-6; im[yi[o][ok],xi[o][ok]]=q[...,3].ravel()[o][ok]; zb[yi[o][ok],xi[o][ok]]=q[...,2].ravel()[o][ok]
    return Image.fromarray((im*255).astype(np.uint8))
if __name__=='__main__':
    out=OUT; what=sys.argv[1] if len(sys.argv)>1 else 'all'; kw={}
    for a in sys.argv[2:]: k,v=a.split('='); (kw.__setitem__(k,float(v)) if k!='out' else None); out=v if k=='out' else out
    o=dict(np.load(OUT)) if what!='all' and os.path.exists(OUT) else {}
    if what in('all','sheet'): o['rest'],o['sheet']=sheet(**kw); shade(o['sheet'],1500/o['sheet'].shape[1]).save(out.replace('.npz','.png'))
    if what in('all','pockets'):
        o['sup_r'],o['sup']=pouch(SUP,'tube',5,log='sup',**{'ex':.016,'lam':58.,'cor_':.06,**(kw if what!='all' else {})}); o['mag_r'],o['mag']=pouch(MAG,'box',8,log='mag',**{'ex':.018,'lam':62.,'cor_':.07,**(kw if what!='all' else {})}); o['sup0']=empty_form(o['sup'],SUP); a=[shade3(o[k],6) for k in ('sup','mag','sup0')]; I=Image.new('L',(sum(i.width+10 for i in a),max(i.height for i in a))); [I.paste(q_,(sum(i.width+10 for i in a[:n_]),0)) for n_,q_ in enumerate(a)]; I.save(out.replace('.npz','_p.png'))
    np.savez(out,**o)
