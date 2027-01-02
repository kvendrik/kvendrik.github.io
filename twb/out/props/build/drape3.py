"""The open canvas, third version (round 4). The plate solver of drape2.py on a finer net, with more cloth pushed together, so that the folds are high enough to be seen in the outline and in the light:
broad waves on the free part, sharper drag folds from pockets, straps and hem, corners that curl up. Lies on an envelope of the real snow (never under it). Writes sheet + rest into work/drape2.npz.
drape3.py [out=x.npz] [key=value ...]"""
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from drape2 import *
import drape2 as d2
from cloth import OFF
_e={}
def bed(x,y):
    """what the cloth lies on (mm over the plane of the roll): the highest snow within 15 mm, softened, never lower than a loose straight line over the dips"""
    if not _e:
        X=np.arange(-620,621,10.); Y=np.arange(-420,421,10.); q=ground(*np.meshgrid(X,Y))+1.; a=np.pad(q.astype(F),20,'edge'); m=np.max([np.roll(a,(i,j),(0,1)) for i in (-1,0,1) for j in (-1,0,1)],0); b=blur(m,1.6); 
        c=blur(a,7.); b=np.maximum(b,c)+1.2*blur(np.maximum(m-b,0),1.5); _e['h']=blur(b,.8)[20:-20,20:-20]+3.0
    h=_e['h']; return cubic(h,(np.asarray(x,float)+620)/10,(np.asarray(y,float)+420)/10)
def cubic(h,u,v):
    u=np.clip(u,0,h.shape[1]-1.001); v=np.clip(v,0,h.shape[0]-1.001); i=u.astype(int); j=v.astype(int); u=u-i; v=v-j; w=lambda t:((1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6); U,V=w(u),w(v); o=0
    for a in range(4):
        for b in range(4): o=o+h[np.clip(j+a-1,0,h.shape[0]-1),np.clip(i+b-1,0,h.shape[1]-1)]*V[a]*U[b]
    return o
ZG=3.0     # height of the flat place under the gear
def base3(x,y): d=gear(x,y); k=sm(95,4,d); return bed(x,y)*(1-k)+np.maximum(ZG,0)*k,d
def ruck(x,y,ux,uy,f,z0,mem,B=3e-4,ks=900.,rho=5.,its=260,rim=None,hold_l=70.,kc=9000.,log=''):
    """like drape2.buckle, but the cloth lies ON the snow: gravity presses it down and it can only lift off. So it does not ripple evenly: most of it lies, and the surplus stands in single folds."""
    ny,nx=x.shape; rest=np.stack([x,y,0*x],-1)/1e3; H=float(np.abs(rest[ny//2,nx//2+1,0]-rest[ny//2,nx//2,0])); kb=B/H**2; kf=kc*H*H; reg=.25*H*H*8100
    a=np.pi*np.arange(2*ny)/ny; b=np.pi*np.arange(nx+1)/nx; ca,cb=np.cos(a)[:,None],np.cos(b)[None]; lap=4-2*ca-2*cb; dia=4-4*ca*cb; A=reg+ks*lap+.35*ks*dia+kb*lap**2; kx=ks*(H*1e3/hold_l)**2; A=np.stack([A+kx,A+kx,A+kf],-1)
    ed=[((0,1),1.),((1,0),1.),((1,1),.35),((1,-1),.35)]
    def pair(q,d):
        dy,dx=d
        if dx>=0: return q[:ny-dy,:nx-dx],q[dy:,dx:]
        return q[:ny-dy,-dx:],q[dy:,:nx+dx]
    RL=[np.linalg.norm(np.subtract(*pair(rest,d)[::-1]),axis=-1) for d,w in ed]; L4=np.zeros((ny,nx,3)); l_=lambda M:(lambda q:4*M-q[:-2,1:-1]-q[2:,1:-1]-q[1:-1,:-2]-q[1:-1,2:])(np.pad(M,1,'edge')); L4[...,2]=kb*l_(l_(mem/1e3))
    p=np.stack([x-ux,y-uy,np.maximum(z0,0)*(1-f)],-1)/1e3; P0=p.copy(); Kx=P0*np.array([kx,kx,0]); old=p; t0=time.time()
    for s in range(its):
        w=min(.92,s/(s+3.)); q0=p+(p-old)*w; old=p; r=reg*q0+L4+Kx; r[...,2]+=(kf*np.maximum(q0[...,2],0)-rho*H*H)*(1-f)
        for (d,wt),l in zip(ed,RL):
            a_,b_=pair(q0,d); D_=b_-a_; n=np.linalg.norm(D_,axis=-1); k=(l/np.maximum(n,1e-9))[...,None]*D_*(ks*wt); ra,rb=pair(r,d); rb+=k; ra-=k
        q=idct(dct(r)/A,ny,nx); hold=(f**2)[...,None]*np.array([.6,.6,.7]); q=q*(1-hold)+P0*np.array([1,1,0])*hold
        if rim is not None: q[...,:2]=q[...,:2]*(1-rim[...,None])+P0[...,:2]*rim[...,None]
        p=q
    print(log,'fold height rms',round(float(p[...,2].std()*1e3),2),'max',round(float(np.abs(p[...,2]).max()*1e3),1),'lying',round(float((p[...,2]<5e-4).mean()),2),round(time.time()-t0,1),'s',flush=True)
    return p[...,:2]*1e3-np.stack([x,y],-1),np.maximum(p[...,2]+rho/kc,0)*1e3
def soft(x,y,sc,seed): return blur(np.pad(noise(x,y,sc,seed),30,'edge').astype(F),4.)[30:-30,30:-30].astype(float)
def mem3(x,y,seed,wave=1.,drag=1.):
    """what the cloth remembers: waves across the length from being wound up, drag folds from strap ends, pocket corners and the loop band"""
    r=np.random.default_rng(seed); n,m,b=soft(x,y,150,seed+40),soft(x,y,70,seed+41),soft(x,y,230,seed+42); z=2.5*n+1.5*m
    ph=(x+.30*y*np.tanh(b))/118.*2*np.pi+1.7*n+.8*b; w=np.cos(ph); z=z+wave*9*np.sign(w)*np.abs(w)**1.4*(.45+.55*sm(-1.,1.,m+.6*n))*sm(-430,60,x)
    for cx,cy,a,L,w,h in ((-228,176,70,62,13,9),(-275,176,112,58,12,8),(35,184,72,66,13,10),(0,178,108,58,12,8),(178,-182,-64,64,13,9),(146,-178,-118,56,12,8),(-398,142,-12,64,13,8),
        (-52,40,42,74,14,10),(-215,64,118,70,14,9),(-265,96,60,78,14,9),(112,-52,-14,88,14,10),(118,-14,22,96,14,11),(-60,-186,-28,62,12,7),(-352,-20,150,52,12,7),(-345,-196,205,54,12,7),(300,60,-38,110,16,11),(230,-60,34,100,15,10),(380,150,-52,85,15,11),(150,110,28,110,16,11),(400,-90,70,85,15,10),(300,-170,-16,95,14,9)): z=z+drag*ridge(x,y,cx,cy,a+r.normal()*8,L,w,h*r.uniform(.8,1.2),r.uniform(-.0012,.0012),r.uniform(.45,.8))
    return z
def corner_curl(x,y,sx,sy,R,h,back):
    """a corner that has rolled up: height and pull towards the middle; R = how far the curl reaches along the diagonal"""
    d=((LX-sx*x)+(LY-sy*y))/2**.5-RC*(2**.5-1)*.72; t=np.clip(1-d/R,0,1.25); return h*t**2.0,back*t**2.6*(d<R)
def sheet3(H=2.5,seed=44.,ex=7.,ey=3.5,its=330.,mk=.35,hl=60.,B=2e-4,rho=9.,wave=.25,drag=.55):
    seed=int(seed); X,Y,x,y,e=grid_(H); H=2*LX/(x.shape[1]-1); bz,dd=base3(x,y); f=sm(40,0,dd)**1.5
    n1,n2=noise(x,y,190,seed),noise(x,y,170,seed+1); right=.6+.7*sm(-60,260,x); s2=lambda u:blur(np.pad(u,60,'edge').astype(F),3.)[60:-60,60:-60].astype(float)
    ux=s2(spread(np.clip(1+.9*n1,.1,3)*(1-f*.97)*right,H,ex)); uy=s2(spread((np.clip(1+.9*n2,.1,3)*(1-f*.97)*right).T,H,ey).T)
    mem=mem3(x,y,seed+60,wave,drag)*(1-f)*sm(-6,20,e+6); z0=mem-mem.min()*.2
    d,z=ruck(x,y,ux,uy,f,z0,mk*mem,B=B,rho=rho,its=int(its),rim=.10*sm(16,0,e),hold_l=hl,log='sheet')
    q=np.pad(z,30,'edge').astype(F); z=blur(q,.9)[30:-30,30:-30].astype(float); d=np.stack([blur(np.pad(d[...,i],30,'edge').astype(F),1.2)[30:-30,30:-30] for i in (0,1)],-1).astype(float)
    zz=z+(1-f)*.6*np.clip(soft(x,y,60,seed+7),0,2)
    # lines where it was folded and rolled day after day: single sharp creases across the length, dying out before the edges here and there
    for cx,h,s_ in ((64,2.6,1),(118,3.8,1),(196,3.2,-1),(262,4.2,1),(338,3.4,1),(402,2.6,-1),(-222,2.2,1),(-352,2.8,1),(-404,2.2,-1)):
        wx=x-cx-4.5*np.sin(y/83.+cx)-2.2*soft(x,y,60,seed+91)-.05*y*np.sin(cx); g_=.35+.65*sm(-.8,.8,soft(x,y,110,seed+int(cx)%37)); zz=zz+(1-f)*h*g_*(np.exp(-np.abs(np.where(wx>0,wx/3.2,wx/7.5))**1.15)-(.25 if s_>0 else .55)*np.exp(-((wx-11*s_)/9.)**2))
    zz=np.maximum(zz,0)
    edge=.35*9*sm(LX-55,LX,x)**2*(.35+.65*np.sin(y/52.+2.0)).clip(0)+.4*5*sm(-LX+45,-LX,x)**2*(.5+.5*np.sin(y/47.+.6))+.35*7*sm(LY-38,LY,y)**2*(.35+.65*np.sin(x/43.+.4)).clip(0)+.35*4*sm(-LY+36,-LY,y)**2*(.35+.65*np.sin(x/46.+2.4)).clip(0)
    lift=edge
    for sx,sy,R,h,bk in ((1,1,85,13,6),(1,-1,60,5,2),(-1,1,70,9,4),(-1,-1,50,4,1)):
        c,b=corner_curl(x,y,sx,sy,R,h,bk); lift=lift+c; d[...,0]-=sx*b*.71; d[...,1]-=sy*b*.71
    wv=lambda q,s_,a:a*(np.sin(q/41.+s_)*.6+np.sin(q/23.+2.1*s_)*.3+np.sin(q/88.+.7*s_)); ex_=lambda t:sm(120,0,t)
    d[...,1]+=wv(x,1.,3.6)*ex_(LY-y)+wv(x,3.4,3.2)*ex_(LY+y); d[...,0]+=wv(y,.4,3.6)*ex_(LX-x)+wv(y,2.2,3.)*ex_(LX+x)
    print('over the bed: mean %.1f max %.1f'%(zz.mean(),(zz+lift).max()))
    return np.stack([x,y,0*x],-1),np.stack([x+d[...,0],y+d[...,1],bz+1.0+zz+lift],-1)
def preview(S,out,w=1500):
    """the light of the scene on the bare shape, seen from above"""
    import canvas; from PIL import ImageDraw
    ny,nx=S.shape[:2]; st=1.5; X=np.arange(-LX,LX+1,st); Y=np.arange(-LY,LY+1,st); I=lambda a:np.asarray(Image.fromarray(a.astype(F)).resize((len(X),len(Y)),Image.BICUBIC),F); z=I(S[...,2]); gy,gx=np.gradient(z,st); n=np.stack([-gx,-gy,np.ones_like(gx)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
    L=canvas.Light(); hz=canvas.horizons(z+.3,z,st,L.az,2.); e=(L(n.reshape(-1,3),hz.reshape(-1,len(L.az)))/L.up).reshape(z.shape+(3,)); im=np.clip(e*.42,0,1)**(1/2.2); im=im8(im[::-1]).convert('RGB') if not isinstance(im8(im[::-1]),Image.Image) else im8(im[::-1]); im=im.resize((w,int(w*len(Y)/len(X))),3); im.save(out); print('light std/mean',(e.mean(-1).std()/e.mean()).round(3))
if __name__=='__main__':
    kw={}; out=OUT
    for a in sys.argv[1:]: k,v=a.split('='); (kw.__setitem__(k,float(v)) if k!='out' else None); out=v if k=='out' else out
    o=dict(np.load(OUT)); preview(o['sheet'],W+'old_sheet.png') if not os.path.exists(W+'old_sheet.png') else None; o['rest'],o['sheet']=sheet3(**kw); np.savez(out,**o); preview(o['sheet'],out.replace('.npz','.png'))
