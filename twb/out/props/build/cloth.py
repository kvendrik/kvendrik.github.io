"""Small position-based cloth solver on regular grids (numpy), used for the canvas sheet and its two pockets. Units mm. Writes work/cloth.npz"""
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from lib import *
import time
LX,LY,RC=450.,245.,56.          # half size of the open roll, corner radius
OFF=(-75.,15.,0.)               # the plan is moved by this when it is written, so that pockets and rounds stay where the animation reaches for them
SUP=dict(x=-295.,y0=-197.,w=88.,l=137.,d=45.,len=203.,e=30.,per=136.,Lr=152.); MAG=dict(x=-147.,y0=-180.,w=136.,l=128.,d=26.,mw=98.,ml=150.,e=29.,per=163.,Lr=119.)   # pockets: middle, bottom edge, width of the seam, length; the things inside
ROUNDS=dict(x0=185.,dx=27.6,y=-73.,sl=.05)     # five loops: first round, pitch, middle of the cases, slope of the row
def cornered(X,Y):
    """rectangle grid -> rectangle with round corners"""
    a=np.clip((np.abs(X)-(LX-RC))/RC,0,1); b=np.clip((np.abs(Y)-(LY-RC))/RC,0,1); x=np.where(a>0,(LX-RC)+RC*a*np.sqrt(1-b*b/2),np.abs(X)); y=np.where(b>0,(LY-RC)+RC*b*np.sqrt(1-a*a/2),np.abs(Y)); return np.sign(X)*x,np.sign(Y)*y
def axis(a,b,s,fine):
    """spacing s, finer near both ends for the hem"""
    e=[0,1.6,3.4,6.,10.,15.,17.7,19.6,24.]; n=int(round((b-a-2*e[-1])/s)); return np.r_[a+np.array(e),np.linspace(a+e[-1],b-e[-1],n+1)[1:-1],b-np.array(e)[::-1]] if fine else np.linspace(a,b,int(round((b-a)/s))+1)
class Cloth:
    def __init__(s,P,rest,scale=None,bend=.12,mass=None):
        s.p=P.astype(np.float64).copy(); s.q=s.p.copy(); s.v=np.zeros_like(s.p); s.w=np.ones(P.shape[:2]) if mass is None else mass; s.C=[]; ny,nx=P.shape[:2]; sc=np.ones((ny,nx)) if scale is None else scale
        def add(dy,dx,k):
            A=(slice(max(0,-dy),ny-max(0,dy)),slice(max(0,-dx),nx-max(0,dx))); B=(slice(max(0,dy),ny+min(0,dy)),slice(max(0,dx),nx+min(0,dx))); L=np.linalg.norm(rest[B]-rest[A],axis=-1)*.5*(sc[A]+sc[B]); idx=np.arange(L.shape[1]) if dx else None; J=np.arange(L.shape[0])
            step=2*max(abs(dx),abs(dy)); 
            for par in range(2):
                m=((idx//abs(dx))%2==par)[None]*np.ones((L.shape[0],1),bool) if dx else ((J//abs(dy))%2==par)[:,None]*np.ones((1,L.shape[1]),bool); s.C.append((A,B,L,m,k))
        add(0,1,1.);add(1,0,1.);add(1,1,.35);add(1,-1,.35);add(0,3,bend);add(3,0,bend);add(0,7,bend*.8);add(7,0,bend*.8);add(4,4,bend*.6);add(4,-4,bend*.6)
    def step(s,dt,it,collide,g=-9810.,damp=.985,vmax=900.):
        s.v[...,2]+=g*dt; s.v*=damp; n=np.linalg.norm(s.v,axis=-1,keepdims=True); s.v*=np.minimum(1,vmax/np.maximum(n,1e-9)); s.v*=(s.w>0)[...,None]; s.q[:]=s.p; s.p+=s.v*dt
        for i in range(it):
            for A,B,L,m,k in s.C:
                d=s.p[B]-s.p[A]; l=np.sqrt((d*d).sum(-1)); wa,wb=s.w[A],s.w[B]; c=(l-L)/np.maximum(l*(wa+wb),1e-9)*k*m; 
                if k<.34: c=np.where(l<L,c,0)      # canvas resists folding, not opening
                d*=c[...,None]; s.p[A]+=d*wa[...,None]; s.p[B]-=d*wb[...,None]
            collide(s)
        s.v=(s.p-s.q)/dt
_S={}
def ground(x,y):
    """the real snow of the ledge under the roll (mm over the plane of the canvas), as the scene gives it; slightly pressed in. snow.npz is read out of the running scene"""
    if not _S:
        z=np.load(__file__.rsplit('/',1)[0]+'/snow.npz')['roll']*1e3; q=np.pad(z.astype(F),20,'edge'); _S['h']=blur(q,1.1)[20:-20,20:-20]
    h=_S['h']; ny,nx=h.shape; u=np.clip((np.asarray(x,float)+OFF[0]+700)/10,0,nx-1.001); v=np.clip((np.asarray(y,float)+OFF[1]+450)/10,0,ny-1.001); i=u.astype(int); j=v.astype(int); u=u-i; v=v-j
    return (h[j,i]*(1-u)+h[j,i+1]*u)*(1-v)+(h[j+1,i]*(1-u)+h[j+1,i+1]*u)*v-1.
def flatmask(x,y):
    b=lambda cx,cy,hx,hy,s:sm(hx+s,hx,np.abs(x-cx))*sm(hy+s,hy,np.abs(y-cy))
    return np.clip(b(SUP['x'],SUP['y0']+105,26,115,38)+b(MAG['x'],MAG['y0']+90,54,96,40)+b(ROUNDS['x0']+2*ROUNDS['dx'],ROUNDS['y'],50,46,40),0,1)
def sheet(steps):
    gx,gy=axis(-LX,LX,6.,True),axis(-LY,LY,6.,True); X,Y=np.meshgrid(gx,gy); x,y=cornered(X,Y); rest=np.stack([x,y,0*x],-1); ny,nx=x.shape; f=flatmask(x,y); e=np.minimum(LX-np.abs(X),LY-np.abs(Y))
    n1=samp2(fbm(256,512,110,2.,3),x,y); n2=samp2(fbm(256,512,46,1.8,4),x,y); free=1-f; hem=np.exp(-((e-10)/7)**2)
    scale=1+(.014+.012*n1.clip(-.9,2))*free*(1-.55*np.exp(-(e/16)**2))-.005*hem
    # it was rolled for days: a memory of the curl across the length, stronger to the right end
    dg=(x*.8+y*.6); z=ground(x,y)*(1-f)+5.+9*np.sin(x/34+y/190+n1*1.1)*free*sm(-330,300,x)+8*np.sin(dg/27+n1*1.3)*free*sm(-.4,1.2,n1)+n1*6*free+n2*1.2*free+22*sm(LX-90,LX,x)*sm(-.6,1,np.sin(y/90+1)) +9*sm(-LX+60,-LX,x)
    c=Cloth(np.stack([x*.996,y*.996,z],-1),rest,scale,bend=.22); G=ground(x,y)
    def col(s):
        x,y=s.p[...,0],s.p[...,1]; g=ground(x,y)*(1-flatmask(x,y)); lo=s.p[...,2]<g; s.p[...,2]=np.where(lo,g,s.p[...,2]); s.p[...,:2]=np.where(lo[...,None],s.q[...,:2]+(s.p[...,:2]-s.q[...,:2])*.25,s.p[...,:2]); k=.35*f; s.p[...,2]=s.p[...,2]*(1-k)+k*np.minimum(s.p[...,2],0.)
    for i in range(steps): c.step(1/240,7,col,damp=.97)
    return rest,c.p
def samp2(img,x,y,s=1/4.2):
    from cigarette import samp
    h,w=img.shape; return samp(img,(x*s)/w,((y*s)%h)/h)
def pocket(P,kind,steps,seed):
    """a flat patch larger than its sewn outline, pinned along left, bottom and right, blown up over the thing inside and then settled"""
    w,l=P['w'],P['l']; hh=(P['d']+3.) ; s=3.0; per=(np.pi*P['d']/2+22) if kind=='tube' else P['mw']+2*P['d']*.70+12; nx=int(per/s)+1; Lr=l+P['d']*.62; ny=int(Lr/s)+1; u=np.linspace(-1,1,nx); v=np.linspace(0,1,ny); U,V=np.meshgrid(u,v); rest=np.stack([U*per/2,V*Lr,0*U],-1)
    x=U*w/2; y=P['y0']+l*(V**1.0); prof=(1-np.abs(U)**(2.2 if kind=='tube' else 5))**.6; up=np.minimum(1,(V*Lr/ (P['d']*1.2))**.6); z=1.2+prof*up*(hh+4); p=np.stack([x,y,z],-1); m=np.ones((ny,nx)); m[:,0]=m[:,-1]=0; m[0]=0
    r=np.random.default_rng(seed); p[1:,1:-1]+=r.normal(0,.5,p[1:,1:-1].shape); sc=1+.012*samp2(fbm(256,256,60,1.8,seed),rest[...,0],rest[...,1],.8); c=Cloth(p,rest,sc,bend=.30,mass=m); y0=P['y0']; X0=0.
    def col(s):
        q=s.p; x,y=q[...,0],q[...,1]; z=q[...,2]; q[...,2]=np.maximum(z,1.2)
        if kind=='tube': # cylinder lying on the sheet, axis along y, its end 9 mm from the seam
            R=P['d']/2+1.4; cz=R+1; dz=q[...,2]-cz; d=np.hypot(x,dz); end=y0+16; ins=(d<R)&(y>end); k=np.where(ins,R/np.maximum(d,1e-6),1); 
            near=ins&((y-end)<(R-d)); q[...,1]=np.where(near,end,y); k=np.where(near,1,k); q[...,0]=x*k; q[...,2]=cz+dz*k
        else: # box with rounded edges, and a little higher at the open end
            hx=P['mw']/2+2.6; top=P['d']+5.+2.5*sm(0,1,(y-y0)/l); end=y0+13; ins=(np.abs(x)<hx)&(y>end)&(q[...,2]<top); a=np.stack([hx-np.abs(x),y-end,top-q[...,2]],-1); j=np.argmin(a,-1); q[...,0]=np.where(ins&(j==0),np.sign(x)*hx,x); q[...,1]=np.where(ins&(j==1),end,y); q[...,2]=np.where(ins&(j==2),top,q[...,2])
    for i in range(steps): c.step(1/240,14,col,damp=.95,g=-9810 if i>10 else -2000)
    c.p[...,0]+=P['x']; return rest,c.p
if __name__=='__main__':
    n=int(sys.argv[1]) if len(sys.argv)>1 else 120; t=time.time(); R,S=sheet(n); print('sheet',S.shape,time.time()-t,S[...,2].min(),S[...,2].max()); a,A=pocket(SUP,'tube',n,5); print(A.shape,time.time()-t,A[...,2].max()); b,B=pocket(MAG,'box',n,6); print(B.shape,time.time()-t,B[...,2].max())
    np.savez(W+'cloth.npz',rest=R,sheet=S,sup_r=a,sup=A,mag_r=b,mag=B)
    # quick relief picture
    def relief(P,s):
        n=np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0)); n/=np.linalg.norm(n,axis=-1,keepdims=True); L=np.clip(n@np.array([-.6,.35,.55]),0,1); return Image.fromarray((L[::-1]*255).astype(np.uint8)).resize((int(P.shape[1]*s),int(P.shape[0]*s)))
    I=Image.new('L',(1700,1300)); I.paste(relief(S,8.8),(0,0)); I.paste(relief(A,9),(0,720)); I.paste(relief(B,9),(600,720)); I.save(W+'cloth.png')
