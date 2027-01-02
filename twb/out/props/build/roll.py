"""The canvas rifle roll. Flat plan in mm: x -525..525, y -225 (near him) .. 225, z up; origin = middle, on the snow.
drape.py supplies the settled canvas and pockets (cloth simulation), rollform.py the closed bundle; this file sews, paints, binds to bones and writes the clip rollOpen."""
from lib import *
import cloth as cl, kit, cartridge, rollform, chain
import canvas as canvas_
from cloth import OFF,LX,LY,RC,SUP,MAG,ROUNDS,cornered,axis
from drape_util import flat
PX=3.3625; SW,SH=3072,1672; P2=5.6; S2=2048; TILE=190.; TP=6
E_={}; HEM=canvas_.HEM
def cub(img,i,j):
    """Catmull-Rom look-up in a (ny,nx,k) grid at float index j (row), i (column)"""
    ny,nx=img.shape[:2]; a=np.floor(i).astype(int); b=np.floor(j).astype(int); u=i-a; v=j-b; w=lambda t:(-.5*t+t*t-.5*t**3,1-2.5*t*t+1.5*t**3,.5*t+2*t*t-1.5*t**3,-.5*t*t+.5*t**3); U,V=w(u),w(v); o=0
    for m in range(4):
        for n in range(4): o=o+img[np.clip(b+m-1,0,ny-1),np.clip(a+n-1,0,nx-1)]*(V[m]*U[n])[...,None]
    return o
def samp2(img,x,y,s=1/4.2):
    from cigarette import samp
    h,w=img.shape; return samp(img,(x*s)/w,((y*s)%h)/h)
def folds(x,y):
    """what days of being rolled up and carried left in the cloth, on top of the simulated drape: crumples with sharp crests, creases across the length, a few drag folds"""
    f=1-flat(x,y,30); r=np.random.default_rng(23); z=np.zeros_like(x); n=samp2(fbm(256,512,60,2.2,91),x,y); big=samp2(fbm(256,512,150,2.,92),x,y)
    rg=lambda sc,b,sd,ax,ay:1-np.abs(samp2(fbm(256,512,sc,b,sd),x*ax,y*ay))*1.25
    a=rg(66,2.3,93,1.25,.75).clip(-.6); c=rg(30,2.0,94,1.1,.9).clip(-.6); amp=.35+.65*sm(-.9,1.1,big+.35*sm(40,320,x)+.45*sm(20,170,y)); z+=amp*(4.6*a*np.abs(a)**.35+1.35*c)
    for cx,cy,a,L,w,h in ((-150,150,22,110,8,5.5),(-30,128,-30,120,7,6),(70,165,62,90,8,6),(130,70,-55,130,8,6.5),(200,140,28,130,9,7),(265,20,-68,120,8,5.5),(335,130,-35,140,8,6),(400,-40,58,140,9,6),(-60,-150,18,120,8,4.5),(80,-120,-50,85,7,5),(300,-130,-22,140,8,6),(450,120,80,100,8,6),(-300,175,-12,120,7,5),(-470,40,75,120,7,5),(-468,-150,-60,80,7,4.5),(-120,-196,8,100,7,3),(440,-180,15,90,7,5),(-110,90,75,70,7,4.5),(190,-60,40,110,8,6),(60,60,-12,90,7,4.5),(-245,150,50,70,7,4),(480,-60,-75,100,7,5),(250,-160,70,80,7,5),(150,-10,80,90,7,5)):
        a=np.radians(a)+r.normal()*.15; u=(x-cx)*np.cos(a)+(y-cy)*np.sin(a); v=-(x-cx)*np.sin(a)+(y-cy)*np.cos(a)+.0024*u*u*r.choice([-1,1])+n*5; k=v/w; z+=h*np.exp(-np.abs(u/L)**2.2)*np.where(k<0,np.exp(-np.abs(k/2.1)**1.5),np.exp(-np.abs(k/.6)**1.15))
    return z*f
CR=None
def rolled(x,y):
    """shape of the cloth while it is rolled up, as height over the flat plan (+ = towards the inside): it sags on top and at both ends, two straps press grooves into it, and folds run away from them"""
    global CR
    n=samp2(fbm(256,512,70,2.,611),x,y); m=samp2(fbm(256,512,34,1.8,612),x,y); fr=((x-C0)%PER)/PER; top=np.exp(-((fr-.5)/.20)**2); out=1-.55*sm(-60,20,x); e=LY-np.abs(y); free=1.
    z=1.5*n+.5*m-3.5*np.exp(-((y-25)/52.)**2)*(1+.5*n)
    for k,yt in enumerate(YTS):
        d=np.abs(y-yt); z=z+5.2*np.exp(-(d/14.5)**4)-2.0*np.exp(-((d-25)/9.)**2); free=free*(1-np.exp(-(d/17.)**4))
        fan=(np.sin(x/7.2+n*2.3+k*2+(y-yt)/45.)*.55+np.sin(x/12.5+m*1.5+k-(y-yt)/60.)*.8); fan=np.sign(fan)*np.abs(fan)**1.3; z=z-fan*2.7*np.exp(-np.maximum(d-13,0)/36.)*sm(9,21,d)*(.35+.65*sm(-1.1,1.,m+.4*n))
    z=z+sm(95,0,e)*7.*top+sm(70,0,e)*(2.9*np.sin(x/19.+n*1.7)+1.5*np.sin(x/9.8+m*2)+2.*n)
    if CR is None:
        r=np.random.default_rng(71); CR=[(r.uniform(-440,-50),r.uniform(-215,225),np.radians(r.normal(90,26) if r.random()<.65 else r.uniform(20,160)),r.uniform(38,95),r.uniform(5.5,9.),r.uniform(2.6,5.2),r.choice([-1,1])) for i in range(34)]
    for cx,cy,a,L,w,h,g in CR: u=(x-cx)*np.cos(a)+(y-cy)*np.sin(a); v=-(x-cx)*np.sin(a)+(y-cy)*np.cos(a)+n*5+.0032*u*u*g; k=v/w*g; z=z-free*h*np.exp(-np.abs(u/L)**2.3)*np.where(k<0,np.exp(-np.abs(k/1.9)**1.5),np.exp(-np.abs(k/.55)**1.15))
    return z*out
def pucker(x,y):
    """the hem seam and the sewn strap ends pull the cloth"""
    e=np.minimum(LX-np.abs(x),LY-np.abs(y)); s=np.where(LY-np.abs(y)<LX-np.abs(x),x,y); n=samp2(fbm(256,512,40,1.6,97),x*1.,y); p=np.sin(s/12.5+n*1.6)*.75+np.sin(s/7.3+n*2.)*.25; p=p*np.exp(-np.maximum(0,e-HEM)/13)*sm(0,9,e)*1.35*sm(-.9,.8,samp2(fbm(256,512,120,2.,98),x,y))
    for P in (SUP,MAG):    # the stitched rim of the pockets
        hx,hy=P['w']/2+6,P['l']/2+3; qx,qy=np.abs(x-P['x'])-hx,np.abs(y-P['y0']-P['l']/2+3)-hy; dd=np.maximum(qx,qy); s=np.where(qx>qy,y,x); p=p+(np.sin(s/6.1+n)*.6+np.sin(s/3.7+n*2)*.3)*1.0*np.exp(-np.abs(dd-3)/6.)*sm(-2,3,dd)
    return p
YTS=(-88.,); BX=-114.; SNOW=None; C0=rollform.S0; PER=387.6    # where the two ties run; where their buckles sit on the outside of the closed bundle
def disp(x,y):
    cx=np.clip(x,-LX,LX); cy=np.clip(y,-LY,LY); d=E_['d']; g=E_['g']; ny,nx=d.shape[:2]; return cub(d,(cx+LX)/(2*LX)*(nx-1),(cy+LY)/(2*LY)*(ny-1))
def setup():
    z=dict(np.load(W+'drape2.npz')); r=z['rest'].astype(float); S=z['sheet'].astype(float); D0=S-r; ny,nx=r.shape[:2]; gx=np.linspace(-LX,LX,361); gy=np.linspace(-LY,LY,197); X,Y=np.meshgrid(gx,gy)
    d=cub(D0,(X+LX)/(2*LX)*(nx-1),(Y+LY)/(2*LY)*(ny-1)); d[...,2]+=pucker(X,Y); import drape3; g0=drape3.base3(X,Y)[0]; d[...,2]=g0+1.5*np.log1p(np.exp((d[...,2]-g0-.2)/1.5)); E_.update(d=d,g=(gx,gy)); return z
def things(x,y):
    """height of everything that lies on the canvas, over the canvas"""
    up=pocket_height(np.clip(x,-LX,LX),np.clip(y,-LY,LY))
    for i in range(5):
        u=x-ROUNDS['x0']-i*ROUNDS['dx']-.05*(y-ROUNDS['y']); v=y-ROUNDS['y']; R_=np.interp(v,[-35.2,-35.1,19.,24.,28.,34.,48.,58.5],[0,7.5,7.4,4.6,4.5,4.4,3.,.2]); up=np.maximum(up,(8.65+np.sqrt(np.clip(R_**2-u*u,0,None)))*(np.abs(u)<R_)*(v>-35.2)*(v<58.5))
    return up
def gear(x,y):
    """places covered by things that are taken away later (rounds, the ends of suppressor and magazine that look out of the pockets): 1 there"""
    m=np.zeros(np.shape(x),bool)
    for i in range(5): u=x-ROUNDS['x0']-i*ROUNDS['dx']-.05*(y-ROUNDS['y']); v=y-ROUNDS['y']; m|=(np.abs(u)<7.6)&(v>-36)&(v<59)
    for P in (SUP,MAG): m|=(np.abs(x-P['x'])<P.get('mw',P['d'])/2+2)&(y>P['y0']+P['l']+1)
    return m
def D(p):
    """plan point (x,y,height above the canvas) -> settled position"""
    p=np.asarray(p,float); X,Y,z=p[...,0],p[...,1],p[...,2]; cx=np.clip(X,-LX,LX); cy=np.clip(Y,-LY,LY); h=5.; s=np.stack([cx,cy,0*z],-1)+disp(cx,cy)
    a,b=np.minimum(cx+h,LX),np.maximum(cx-h,-LX); ex=disp(a,cy)-disp(b,cy); ex[...,0]+=a-b; a,b=np.minimum(cy+h,LY),np.maximum(cy-h,-LY); ey=disp(cx,a)-disp(cx,b); ey[...,1]+=a-b; n=np.cross(ex,ey); n/=np.linalg.norm(n,axis=-1,keepdims=True); return s+n*z[...,None]+np.stack([X-cx,Y-cy,0*z],-1)
def G(V,uv,flat=None,flip=False,nu=None):
    """grid of plan points -> mesh that remembers its plan position for the skinning"""
    ny,nx=V.shape[:2]; m=Mesh(V.reshape(-1,3),grid(nx-1,ny-1,flip),uv.reshape(-1,2)); m.flat=(V if flat is None else flat).reshape(-1,3).astype(float); return m
def cat(ms):
    f=np.concatenate([m.flat for m in ms]); c=np.concatenate([m.c if m.c is not None else np.ones((len(m.v),3)) for m in ms]); m=join(ms); m.flat=f; m.c=c; return m
# ---------- sewing ----------
def ribbon(C_,wd,w,th,v0,flat=None,cell=0,uoff=0.):
    """webbing: centre line C_ (n,3) mm, sideways directions wd (n,3), width, thickness; texture strip number cell"""
    C_=np.asarray(C_,float); wd=np.asarray(wd,float); wd=wd/np.linalg.norm(wd,axis=1,keepdims=True); T=np.gradient(C_,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); up=np.cross(T,wd); up*=np.sign(up[:,2:3].mean() or 1); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C_,axis=0),axis=1))]
    prof=[(-.5,-.2),(-.5,.2),(-.47,.44),(-.40,.5),(-.2,.52),(0,.5),(.2,.52),(.40,.5),(.47,.44),(.5,.2),(.5,-.2),(.45,-.5),(0,-.5),(-.45,-.5),(-.5,-.2)]; V=np.stack([C_+wd*(a*w)+up*(b*th) for a,b in prof],1); a=np.array([p[0] for p in prof])
    y0,hh=STR[cell]; uv=np.stack([np.broadcast_to(((L+v0)*P2/S2+uoff)[:,None],(len(C_),len(prof))),np.broadcast_to((y0+(.5-a)*hh)/S2,(len(C_),len(prof)))],-1); m=G(V,uv,None if flat is None else (np.repeat(np.asarray(flat,float)[:,None],len(prof),1) if np.ndim(flat)==2 else np.asarray(flat,float))); 
    m.normals(); c=(m.n*(m.v-np.repeat(C_,len(prof),0))).sum(1).mean(); 
    if c<0: m.t=m.t[:,::-1].copy(); m.normals()
    # close the cut ends
    n=len(prof); caps=[]
    for e,s in ((0,1),(len(C_)-1,-1)):
        ring=V[e][:-1]; q=Mesh(np.r_[ring,[C_[e]]],[(j,(j+1)%(n-1),n-1)[::s] for j in range(n-1)],np.r_[uv[e][:-1],[uv[e].mean(0)]]); q.flat=np.repeat(m.flat[e*n][None],n,0); q.normals(); 
        if (q.n[:,:]*(-s*T[e])).sum()<0: q.t=q.t[:,::-1].copy(); q.normals()
        caps.append(q)
    return cat([m]+caps)
STR=[(1852,150),(1662,176)]      # rows of the webbing strip and of the elastic strip on sheet 2 (start px, height px)
THR=(.5,1649/S2); VB=1628.
def patch_strap(x,y,ang,inside,outside,w=25.4,drop=8.,curl=0,seed=0,wob=.0):
    """strap sewn on the canvas and running over the edge: from plan point (x,y) in direction ang; returns ribbon and the end frame"""
    d=np.array([np.cos(ang),np.sin(ang),0]); s=np.array([-np.sin(ang),np.cos(ang),0]); t=np.linspace(-inside,outside,int((inside+outside)/5)+2); o=np.maximum(0,t); bow=(o/42.)**2*[9.,-8.,-7.,10.][seed%4]+np.sin(o/15.)*[1.2,-1.5,1.3,-1.][seed%4]; P=np.array([x,y,0])+t[:,None]*d+bow[:,None]*s; P[:,2]=2.75-.55*sm(-inside+5,-inside,t)+1.15*sm(LY-HEM-22,LY-HEM-9,np.abs(P[:,1]))+2.0*sm(HEM+9,HEM+3,LY-np.abs(P[:,1]))*sm(-4,2,LY-np.abs(P[:,1])); W_=D(P); G0=cl.ground(W_[:,0],W_[:,1])
    k=np.clip(o/28,0,1); z=W_[:,2]*(1-k*k*(3-2*k))+ (np.maximum(G0+5.5,W_[:,2]-drop)+curl*np.maximum(0,(o-20)/30)**2+2.2*np.sin(o/11.+seed*1.7)*np.minimum(1,o/18.)*np.clip((outside+2-o)/14,.12,1))*(k*k*(3-2*k)); W_[:,2]=z; E_=D(P+s*11.5)-D(P-s*11.5); E_/=np.linalg.norm(E_,axis=1,keepdims=True); E_=E_*(1-k)[:,None]+s*k[:,None]; wd=E_+np.array([0,0,1.])*(np.sin(t/24+seed)*.16*k*np.clip((outside-o)/16,0,1))[:,None]
    side=np.sign((wd@s).mean())*s; PA=np.array([-.5,-.5,-.47,-.40,-.2,0,.2,.40,.47,.5,.5,.45,0,-.45,-.5]); return ribbon(W_,wd,w,2.1,0.,flat=P[:,None]+(PA[None,:]*w*(1-k)[:,None])[...,None]*side),W_,d
def threads(paths,h0=.0,L=3.4,gap=1.5,w=.42,hh=.42,seed=1,fn=None):
    """real stitches: small raised loops of thread along plan paths (n,3) mm; z = height of the cloth there"""
    r=np.random.default_rng(seed); V=[];T=[];F_=[];n=0
    for p in paths:
        p=np.asarray(p,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; t=.8
        while t<s[-1]-L:
            a=t+r.uniform(-.15,.15); l=L+r.uniform(-.35,.35); q=np.stack([np.interp(a+l*np.array([0,.5,1]),s,p[:,i]) for i in range(3)],1); d=q[2]-q[0]; d[2]=0; d/=max(np.linalg.norm(d),1e-9); sd=np.array([-d[1],d[0],0]); q[:,:2]+=sd[:2]*r.normal(0,.10); up=np.array([0,0,1.]); z=np.array([-.10,1.15,-.10])*hh+h0; ww=np.array([.6,1,.6])*w
            for i in range(3): V+=[q[i]+up*(z[i]-.35)-sd*ww[i],q[i]+up*z[i],q[i]+up*(z[i]-.35)+sd*ww[i]]
            for i in range(2):
                for j in range(2): k=n+i*3+j; T+=[(k,k+3,k+4),(k,k+4,k+1)]
            n+=9; t+=L+gap
    V=np.array(V); m=Mesh(D(V) if fn is None else fn(V),np.array(T),np.tile(THR,(len(V),1))); m.flat=V; m.normals(); 
    if m.n[1::3,2].mean()<0: m.t=m.t[:,::-1].copy(); m.normals()
    return m
PK=None
def pocket_height(x,y):
    """height of the pockets (and of the gear) over the canvas, 1 mm raster"""
    H=PK; return cub(H[...,None],np.asarray(x)+LX,np.asarray(y)+LY)[...,0]
def raster(size,U,V,val,out=None):
    """paint a grid of values (ny,nx,k) into an image through its pixel positions U,V"""
    k=val.shape[-1]; o=np.zeros(size+(k,),F) if out is None else out; ny,nx=U.shape; n=int(np.ceil(max(np.abs(np.diff(U,axis=1)).max(),np.abs(np.diff(V,axis=0)).max(),np.abs(np.diff(V,axis=1)).max(),np.abs(np.diff(U,axis=0)).max())))+1; t=np.linspace(0,1,n+1)
    G=np.concatenate([U[...,None],V[...,None],val],-1)
    for a in t:
        for b in t: q=(G[:-1,:-1]*(1-b)+G[:-1,1:]*b)*(1-a)+(G[1:,:-1]*(1-b)+G[1:,1:]*b)*a; x=np.clip(np.round(q[...,0]).astype(int),0,size[1]-1); y=np.clip(np.round(q[...,1]).astype(int),0,size[0]-1); o[y,x]=q[...,2:]
    return o
def snow_tiles():
    """four pieces of crusted snow, 512 px each: height 0..1 and the cut-out shape"""
    S=512; H=np.zeros((1024,1024),F); A=H.copy(); yy,xx=np.mgrid[0:S,0:S]/(S-1)*2-1
    for i in range(4):
        n=fbm(S,S,230,1.7,700+i); m=fbm(S,S,60,1.4,710+i); a,b=worley(S,S,26,26,720+i); a2,b2=worley(S,S,58,58,730+i); gr=(1-np.clip(a/.75,0,1)**2)*.6+(1-np.clip(a2/.75,0,1)**2)*.4; r=np.hypot(xx*(1.+.25*(i%2)),yy*(1.25-.25*(i%2))); f=1.05-r*1.45+.34*n+.22*m; body=np.clip(f*1.5,0,1); h=body**.7*(.45+.16*m)+gr*.42*np.clip(f*3+.55,0,1); q=(f*1.9+gr*.60-.50)*sm(1,.93,np.maximum(np.abs(xx),np.abs(yy)))
        if i==3: sp=specks(S,S,1500,1.5,740)+specks(S,S,420,3.0,741,elong=2)+specks(S,S,70,6.,742,elong=2); fall=np.clip(1.25-r*1.15+.35*n,0,1); h=.55+.2*m; q=np.where(sp*fall>.32,1.,-1.)
        s=(slice(i//2*S,i//2*S+S),slice(i%2*S,i%2*S+S)); H[s]=np.clip(h,0,1); A[s]=sm(-.05,.10,q)
    return H,A
def snow_mesh(H,seed=77):
    """crusts of old snow that stick to the cloth, and loose angular grains round them. Plan positions; .on: 0 cloth, 1 suppressor pocket, 2 magazine pocket, 3 underside (outside of the closed bundle)"""
    r=np.random.default_rng(seed); sx=lambda P,u,v:(P['x']+u*P['w'],P['y0']+v*P['l'])
    P_=[]
    for i in range(46):     # blown and kicked over the hem: thickest at the edges, most at the far end
        q=r.random(); e_=abs(r.normal())*26-4; s_=r.uniform(12,34); a_=r.uniform(-1,1)
        x,y=(LX-e_,a_*LY) if q<.26 else ((-LX+e_,a_*LY) if q<.40 else ((a_*LX,LY-e_) if q<.72 else (a_*LX,-LY+e_)))
        if flat(np.array([x]),np.array([y]),4)[0]<.2: P_.append((x,y,s_))
    P_+=[(128,66,17),(140,52,11),(300,110,22),(318,92,12),(-215,120,18),(-395,-120,18),(130,-150,20),(330,-20,13),(-245,-10,10),(-62,-85,10),(-60,-150,14)]+[(*sx(MAG,-.02,.80),17),(*sx(MAG,.12,.52),18),(*sx(MAG,.18,.40),12),(*sx(MAG,-.20,.20),10),(*sx(MAG,.36,.30),11),(*sx(SUP,-.05,.62),10),(*sx(SUP,.10,.36),9),(*sx(SUP,.28,.10),10)]
    dust=[(r.uniform(-LX+50,LX-50),r.uniform(-LY+45,LY-45),r.uniform(55,80)) for i in range(6)]+[(280,60,80),(340,-120,75),(-190,150,70)]
    V=[];T=[];U=[];Pl=[];On=[];k=0; C_=[]; n=9; g=np.linspace(-1,1,n); X,Y=np.meshgrid(g,g)
    low=[(-150,92,24),(-168,75,14),(-100,-165,22),(-130,200,26),(-112,182,13),(-410,40,18),(-405,190,16)]
    for i,(x,y,s) in enumerate(P_+low+dust+[(a_,b_,60) for a_,b_ in ((-120,60),(-150,-60),(-110,180),(-405,60),(-400,-150))]):
        under=len(P_)<=i<len(P_+low) or i>=len(P_+low+dust); du=i>=len(P_+low); a=r.uniform(0,6.28); s=s*r.uniform(.85,1.2); xo=x+(X*np.cos(a)-Y*np.sin(a))*s; yo=y+(X*np.sin(a)+Y*np.cos(a))*s*r.uniform(.7,1.); ti=3 if du else r.integers(3); yo=np.clip(yo,-LY+1,LY-1); xo=np.clip(xo,-LX+1,LX-1); u=(ti%2+(X+1)/2)/2; v=(ti//2+(Y+1)/2)/2; h=H[np.clip((v*1023).astype(int),0,1023),np.clip((u*1023).astype(int),0,1023)]; hb=blur(np.pad(h,4),.8)[4:-4,4:-4]; hp=pocket_height(xo,yo); on=0
        z=(1.45+hb*(.05 if du else min(3.2,s*.12)))*(1 if not under else -3.6-.0*s)+(0 if under else hp); 
        if not under and hp.mean()>4: on=1 if x<-300 else 2; z=z+.5
        if under: on=3
        V.append(np.stack([xo,yo,z],-1).reshape(-1,3)); q=grid(n-1,n-1,under); T.append(q+k); k+=n*n; U.append(np.stack([u,v],-1).reshape(-1,2)); On.append(np.full(n*n,on))
    q=(1+5**.5)/2; oc=np.array([(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)],float); ot=np.array([(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)]); Z=P_+low
    for i in range(700):
        c=Z[r.integers(len(Z))]; under=r.random()<.16
        if under: c=low[r.integers(len(low))]
        if r.random()<.80: d_=c[2]*(.55+abs(r.normal())*.75); a=r.uniform(0,6.28); x,y=c[0]+np.cos(a)*d_,c[1]+np.sin(a)*d_
        else: x,y=(r.uniform(-LX+6,LX-6),r.uniform(-LY+5,LY-5)) if not under else (r.uniform(-210,-60),r.uniform(-225,225))
        if abs(x)>LX-3 or abs(y)>LY-3: continue
        hp=0 if under else float(pocket_height(np.array([x]),np.array([y]))[0]); 
        if hp>1 and (not pocket_cloth(x,y)): continue
        if under is False and abs(x-ROUNDS['x0']-2*ROUNDS['dx'])<72 and abs(y-ROUNDS['y']-10)<56: continue
        s=min(.85*r.lognormal(0,.55),2.8); v=oc*(1+r.uniform(-.35,.35,(6,1)))*[s*r.uniform(.8,1.3),s*r.uniform(.8,1.3),s*r.uniform(.6,1.)]; v=v@rot('z',r.uniform(0,6.3)).T@rot('x',r.uniform(-.6,.6)).T; v=v+[x,y,(1.2+hp+s*.4) if not under else -(3.6+s*.4)]; V.append(v); T.append(ot+k); k+=6; U.append(np.full((6,2),.25)+r.uniform(-.02,.02,2)); On.append(np.full(6,3 if under else (0 if hp<=4 else (1 if x<-300 else 2))))
    V_=V; V=np.concatenate(V); v=D(V); m=Mesh(v,np.concatenate(T),np.concatenate(U)); m.flat=V; m.normals(); m.on=np.concatenate(On); g_=np.concatenate([np.full(len(x_),len(x_)==6) for x_ in V_]); up_=np.where(m.on==3,-1.,1.)[:,None]*np.array([0,0,1.]); q=m.n*.45+up_*.55; m.n=np.where(g_[:,None],q/np.linalg.norm(q,axis=1,keepdims=True),m.n).astype(F); return m
def pocket_cloth(x,y): return any(abs(x-P['x'])<P['w']/2+8 and P['y0']-8<y<P['y0']+P['l']-2 for P in (SUP,MAG))
def turn(V):
    """the row of loops is sewn on a little askew"""
    c=np.array([ROUNDS['x0']+2*ROUNDS['dx'],ROUNDS['y'],0]); return (V-c)@rot('z',np.arctan(ROUNDS['sl'])).T+c
def build_meshes(g):
    z=setup(); gx,gy=axis(-LX,LX,5.,True),axis(-LY,LY,5.,True); X,Y=np.meshgrid(gx,gy); x,y=cornered(X,Y); e=np.minimum(LX-np.abs(X),LY-np.abs(Y)); plan=np.stack([x,y,0*x],-1); S=D(plan)
    UV=np.stack([(x+LX+6.8)*PX/SW,((LY+3.5)-y)*PX/SH],-1); th=1.15+1.5*sm(HEM+4.6,HEM+2.6,e)+.5*np.exp(-((e-3.2)/2.2)**2)-1.9*sm(2.8,0.,e)**1.6; tb=3.5+1.1*sm(HEM+4.,HEM+1.,e)-2.4*sm(3.2,0.,e)**1.6
    n=np.cross(np.gradient(S,axis=1),np.gradient(S,axis=0)); n/=np.linalg.norm(n,axis=-1,keepdims=True); top=S+n*th[...,None]; bot=S-n*tb[...,None]; st_=stains(x,y); a=contact(x,y)
    A=G(top,UV,plan+np.array([0,0,1.])*th[...,None]); B=G(bot,UV,plan-np.array([0,0,1.])*tb[...,None],True); ny_,nx_=X.shape; jx=int(np.argmin(np.abs(gx-0))); jx-=jx%2; jy=ny_-1-(ny_-1)%2; cel=np.arange((ny_-1)*(nx_-1)).reshape(ny_-1,nx_-1); keep=np.ones_like(cel,bool); ex=nx_-1-(nx_-1-jx)%2; keep[:jy,jx:ex]=False; T_=B.t.reshape(ny_-1,nx_-1,2,3)[keep].reshape(-1,3); a_,b_=np.meshgrid(np.arange(0,jy,2),np.arange(jx,ex,2),indexing='ij'); v0=(a_*nx_+b_).ravel(); C2=np.stack([v0,v0+2,v0+2*nx_+2,v0,v0+2*nx_+2,v0+2*nx_],-1).reshape(-1,3); B.t=np.concatenate([T_,C2[:,::-1]]).astype(np.uint32); A.c=np.ones((len(A.v),3)); B.c=outside(x,y).reshape(-1,3)
    ny,nx=X.shape; ring=np.r_[np.arange(nx),np.arange(1,ny)*nx+nx-1,(ny-1)*nx+np.arange(nx-2,-1,-1),np.arange(ny-2,-1,-1)*nx]; f=lambda q:q.reshape(-1,3)[ring]; out=np.cross(np.gradient(f(top),axis=0),f(n)); out/=np.maximum(np.linalg.norm(out,axis=1,keepdims=True),1e-9); mid=f(S)+out*1.7-f(n)*1.0; pf=np.stack([f(B.flat),f(plan),f(A.flat)],0)
    R=np.stack([f(bot),mid,f(top)],0); E=G(R,np.repeat(UV.reshape(-1,2)[ring][None],3,0),pf); E.c=np.tile(f(A.c.reshape(ny,nx,3)),(3,1)); E.normals()
    if (E.n*np.repeat(out[None],3,0).reshape(-1,3)).sum()<0: E.t=E.t[:,::-1].copy()
    for m in (A,B,E): m.n=None
    m=cat([A,B,E]); m.normals(1e-4); sheetm=m; nA,nT=len(A.v),len(A.t); nB,nU=len(B.v),len(B.t); sheetm.back=(nA,nB,nT,nU)
    pk=[]; thr=[]; ox=8; global PK; PK=np.zeros((2*225+1,2*525+1),F)
    for P,key in ((SUP,'sup'),(MAG,'mag'),(SUP,'sup0')):
        bare_=key=='sup0'      # what is left when the suppressor has been taken out: lies under the full pocket and is seen as soon as that is hidden
        p=z[key].astype(float); rs=z[key[:3]+'_r'].astype(float); my,mx=p.shape[:2]; k=1.2 if bare_ else 1.5; jj,ii=np.meshgrid(np.linspace(0,my-1,int(my*k)),np.linspace(0,mx-1,int(mx*k)),indexing='ij'); q=p.copy()
        for _ in range(5): q[1:-1,1:-1]=.6*q[1:-1,1:-1]+.1*(q[:-2,1:-1]+q[2:,1:-1]+q[1:-1,:-2]+q[1:-1,2:])
        q[...,2]+=1.2*sm(4,16,q[...,2])*(not bare_)
        p=cub(q,ii,jj); rs=cub(rs,ii,jj); p[...,2]=np.maximum(p[...,2],1.5)
        import drape2
        for m_ in (() if bare_ else (1.6,1.5,1.3)):
            c=drape2.clear(p,P,'tube' if P is SUP else 'box',m_); d_=c-p
            for ax_ in (0,1): d_=np.maximum(np.abs(d_),np.abs(np.roll(d_,1,ax_))*.0+0)*np.sign(d_)
            p=p+np.stack([blur(d_[...,i_].astype(F),.8) for i_ in range(3)],-1)*.5+d_*.5
        p=p if bare_ else drape2.clear(p,P,'tube' if P is SUP else 'box',1.0); p[...,2]=np.maximum(p[...,2],1.5)
        # the stitched rim: the pocket cloth runs flat on to the canvas, its raw edge is folded under. Round lower corners
        L=[(-8.6,.8),(-8.7,1.7),(-7.6,2.5),(-5.6,2.35),(-3.4,2.3),(-1.4,1.9)]; nL=len(L); cols=[p[:,:1]*[1,1,0]+[a,0,b] for a,b in L]+[p]+[p[:,-1:]*[1,1,0]+[-a,0,b] for a,b in L[::-1]]; q=np.concatenate(cols,1); ur=np.concatenate([rs[:,:1]+[a,0,0] for a,b in L]+[rs]+[rs[:,-1:]+[-a,0,0] for a,b in L[::-1]],1)
        q=np.concatenate([q[:1]*[1,1,0]+[0,a,b] for a,b in L]+[q],0); ur=np.concatenate([ur[:1]+[0,a,0] for a,b in L]+[ur],0)
        for sd in (-1,1):
            c=np.array([P['x']+sd*P['w']/2,P['y0']]); dx_=(q[...,0]-c[0])*sd; dy_=c[1]-q[...,1]; a=np.clip(dx_/8.7,0,1); b=np.clip(dy_/8.7,0,1); m_=(dx_>0)&(dy_>0); q[...,0]=np.where(m_,c[0]+sd*8.7*a*np.sqrt(1-b*b/2),q[...,0]); q[...,1]=np.where(m_,c[1]-8.7*b*np.sqrt(1-a*a/2),q[...,1])
        fl=np.minimum(np.arange(q.shape[1]),np.arange(q.shape[1])[::-1])<nL; d=q[-1]-q[-2]; d/=np.linalg.norm(d,axis=1,keepdims=True); d[fl]=[0,1,0]; cen=np.array([P['x'],0,P['d']*.45]); inn=cen-q[-1]; inn[:,1]=0; inn/=np.linalg.norm(inn,axis=1,keepdims=True); inn[fl]=0; dn=np.zeros_like(inn); dn[fl]=[0,0,-1]
        tp=rs[-1,:,1]; tp=np.r_[np.full(nL,tp[0]),tp,np.full(nL,tp[-1])]; dt=tp[None]-ur[...,1]      # distance under the mouth
        hem=sm(11.6,10.,dt); nn=np.cross(np.gradient(q,axis=1),np.gradient(q,axis=0)); nn/=np.maximum(np.linalg.norm(nn,axis=-1,keepdims=True),1e-9); nn*=np.sign(nn[len(nn)//2,:,2].mean()); q=q+nn*(hem*.95)[...,None]; q[...,2]-=.45*bare_
        H=raster((451,1051),q[...,0]+LX,q[...,1]+LY,q[...,2:3])[...,0]; g_=raster((451,1051),q[...,0]+LX,q[...,1]+LY,q[...,2:3]*0+1)[...,0]
        q=np.concatenate([q,(q[-1]+d*.9+inn*.9+dn*.8)[None],(q[-1]+d*1.0+inn*2.0+dn*1.4)[None],(q[-1]+d*.3+inn*2.9+dn*1.9)[None],(q[-1]-d*18+inn*3.4+dn*2.)[None]],0); ur=np.concatenate([ur]+[ur[-1:]+[0,a,0] for a in (1.2,2.2,3.2,20.)],0); q[-4:,:,2]=np.maximum(q[-4:,:,2],.4)
        yy,xx=np.mgrid[0:451,0:1051]; free=9999 if P is MAG else P['y0']+P['l']-6; body=(yy-LY<free)&(np.abs(xx-LX-P['x'])<(P.get('mw',P['d']))/2-1)&(yy-LY>P['y0']+P['e']+4)&(yy-LY<P['y0']+P['e']+P.get('ml',P.get('len',0))); PK=PK if bare_ else np.maximum(PK,np.maximum(H,np.where(body&(g_==0),P['d']+2,0)))
        hw=np.abs(ur[...,0]).max(); uv=np.stack([((P['ox'] if bare_ else ox)+(ur[...,0]+hw)*P2)/S2,(VB-(ur[...,1]+9)*P2)/S2],-1); m=G(D(q),uv,q); m.item=key; m.h=q[...,2].ravel(); m.normals(1e-4)
        if m.n[:,2].mean()<0: m.t=m.t[:,::-1].copy(); m.normals(1e-4)
        pk.append(m)
        if bare_:
            ij=np.argmin(np.abs(dt-10.),0)[nL+1:-nL-1]; cc_=np.arange(nL+1,q.shape[1]-nL-1); t=threads([q[ij,cc_]+[0,0,.35]],L=3.1,gap=1.3,seed=77); t.item=key; t.h=t.flat[:,2]; thr.append(t); continue
        P.update(ox=ox,hw=hw); ox+=int(2*hw*P2)+10
        # what the painter needs to know about every place: distance from the seam (< 0 on the rim), distance under the mouth, height, hollow or ridge
        nv=nL+0; ss=np.minimum(np.abs(np.abs(ur[...,0])-np.abs(ur[:,nL:nL+1,0])),99); ds=np.minimum(np.where(np.arange(q.shape[1])<nL,-1.,1.)*np.abs(ur[...,0]-ur[:,nL:nL+1,0]),np.where(np.arange(q.shape[1])>=q.shape[1]-nL,-1.,1.)*np.abs(ur[...,0]-ur[:,-nL-1:-nL,0])); ds=np.minimum(ds,ur[...,1]); dtt=np.concatenate([dt]+[dt[-1:]-a for a in (1.2,2.2,3.2,20.)],0); PK_=blur(np.pad(PK,30,'edge'),3.5)[30:-30,30:-30]; PK2=blur(np.pad(PK,40,'edge'),9)[40:-40,40:-40]; pq=lambda I:cub(I[...,None],q[...,0]+LX,q[...,1]+LY)[...,0]; hol=pq(PK_)-pq(PK); hol2=pq(PK2)-pq(PK); hol[-4:]=0; hol2[-4:]=0
        P['geo']=(m.v.reshape(q.shape),m.n.reshape(q.shape)); P['fields']=(uv[...,0]*S2,uv[...,1]*S2,np.stack([ds,dtt,q[...,2],hol,hol2,ur[...,0]+hw+P['ox']/P2*0,ur[...,1]],-1).astype(F))
        for rim in (6.6,2.6):
         w=P['w']/2+rim; y0=P['y0']-rim; y1=P['y0']+P['l']-1.5; r_=3.; zz=2.55 if rim>4 else 2.25; edge=np.array([(P['x']-w,y1,2.55),(P['x']-w,y0+r_,2.55),(P['x']-w+r_*.3,y0+r_*.3,2.55),(P['x']-w+r_,y0,2.55),(P['x']+w-r_,y0,2.55),(P['x']+w-r_*.3,y0+r_*.3,2.55),(P['x']+w,y0+r_,2.55),(P['x']+w,y1,2.55)]); edge[:,2]=zz; t=threads([edge],L=3.1,gap=1.3,seed=3+ox+int(rim)); t.item=key; t.h=t.flat[:,2]*0; thr.append(t)
        # stitches along the top hem follow the bulging cloth
        ij=np.argmin(np.abs(dt-10.),0)[nL+1:-nL-1]; cc_=np.arange(nL+1,q.shape[1]-nL-1); line=q[ij,cc_]; ln=nn[ij,cc_]; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(line,axis=0),axis=1))]
        def onto(V,s=s,line=line,ln=ln): return np.stack([np.interp(V[:,0],s,line[:,a])+np.interp(V[:,0],s,ln[:,a])*V[:,2] for a in range(3)],1)+np.array([0,1.,0])*V[:,1:2]
        t=threads([np.array([[0,0,.25],[s[-1],0,.25]])],L=3.1,gap=1.3,seed=9+ox,fn=lambda V:V); t.flat=onto(t.flat); t.v=D(t.flat).astype(F); t.normals(); cc=(t.v-D(np.array([P['x'],P['y0']+P['l'],P['d']/2]))); 
        if (t.n[1::3]*cc[1::3]).sum()<0: t.t=t.t[:,::-1].copy(); t.normals()
        t.item=key; t.h=t.flat[:,2]; t.hem=True; thr.append(t)
    # one flat woven band, sewn down between the rounds
    rr=7.45; hw=15.; yb=ROUNDS['y']+9; x0=ROUNDS['x0']; dx=ROUNDS['dx']; pts=[(x0-dx*.5-11,1.7),(x0-dx*.5-5,1.8)]
    for i in range(5):
        cx=x0+i*dx
        for a in np.radians([214,190,160,125,90,55,20,-10,-34]): pts.append((cx+(rr+1.1)*np.cos(a),rr+1.7+(rr+1.1)*np.sin(a)))
        pts+=[(cx+dx*.5-2.2,1.7),(cx+dx*.5,.9),(cx+dx*.5+2.2,1.7)] if i<4 else []
    pts+=[(x0+4.5*dx+5,1.8),(x0+4.5*dx+11,1.7)]; pts=np.array(pts); pp=smooth_path(np.c_[pts[:,0],0*pts[:,0],pts[:,1]],230); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pp,axis=0),axis=1))]
    ys=np.array([-hw-.35,-hw,-hw+.8,-hw*.5,0,hw*.5,hw-.8,hw,hw+.35]); dz=np.array([-1.2,-.35,0,.10,.12,.10,0,-.35,-1.2]); tn=np.gradient(pp,axis=0); nr=np.stack([-tn[:,2],0*tn[:,0],tn[:,0]],-1); nr/=np.linalg.norm(nr,axis=1,keepdims=True); V=np.stack([pp+[0,y,0]+nr*d+[0,yb,0] for y,d in zip(ys,dz)],0); V[...,1]+=np.sin(L/9.)*.35*np.sign(ys)[:,None]; V[...,2]=np.maximum(V[...,2],.6)
    y0,hh=STR[1]; uv=np.stack([np.broadcast_to((20+L*P2)/S2,V.shape[:2]),np.broadcast_to(((y0+(.5-ys/(2*hw+.7))*hh)/S2)[:,None],V.shape[:2])],-1); V=turn(V); el=G(D(V),uv,V); el.item='rounds'; el.h=V[...,2].ravel(); el.normals()
    lines=[np.array([(x0-dx*.5+i*dx,yb-hw+1,2.3),(x0-dx*.5+i*dx,yb+hw-1,2.3)]) for i in range(6)]+[np.array([(x0+s,yb-hw+1,2.1),(x0+s,yb+hw-1,2.1)]) for s in (-dx*.5-8.5,4.5*dx+8.5)]; t=threads([turn(q) for q in lines],L=2.4,gap=.9,seed=5); t.item='rounds'; t.h=t.flat[:,2]*0; thr.append(t)
    st=[]; hw_=[]; H=np.pi/2
    for sd,(kind,x_,y_,a_,i,o,curl) in enumerate([('buckle',-.235*2*LX,-LY,-H,44,42,1.5),('buckle',.19*2*LX,-LY,-H,50,40,1.5),('clip',-.27*2*LX,LY,H,52,32,4),(None,.03*2*LX,LY,H,60,46,9)]):
        m,Wp,d=patch_strap(x_,y_,a_+[.05,-.04,.06,.10][sd],i,o,25.4,curl=curl,seed=sd); m.item=f'strap{sd}'; m.x0=x_; m.path=(np.linspace(-i,o,len(Wp)),Wp,d); st.append(m); d=np.array(d); sde=np.array([-d[1],d[0],0]); c0=np.array([x_,y_,0])-d*(i-3); zs=lambda P_:np.c_[P_[:,:2],3.86+1.15*sm(LY-HEM-22,LY-HEM-9,np.abs(P_[:,1]))+2.0*sm(HEM+9,HEM+3,LY-np.abs(P_[:,1]))]; ln=lambda *pt:zs(np.concatenate([a1+(b1-a1)*np.linspace(0,1,12)[:,None] for a1,b1 in zip(pt[:-1],pt[1:])])); A1,B1,C1,D1=c0+sde*9.4,c0-sde*9.4,c0-sde*9.4+d*23,c0+sde*9.4+d*23
        thr.append(threads([ln(B1,A1,D1,C1,B1),ln(A1,C1),ln(B1,D1)],h0=.42,L=3.0,gap=1.1,w=.75,hh=.62,seed=20+sd))
        if kind: hw_.append((kind,Wp[-1],Wp[-1]-Wp[-3],np.array([x_,y_,0.])))
    c=[np.array([LX-120,LY-6,2.6]),np.array([LX-108,LY+16,8]),np.array([LX-84,LY+44,16]),np.array([LX-52,LY+56,20]),np.array([LX-28,LY+38,17]),np.array([LX-24,LY+12,10]),np.array([LX-30,LY-22,3.2]),np.array([LX-34,LY-58,2.8])]; c=smooth_path(c,46); f=c.copy(); base=D(np.c_[c[:,:2],0*c[:,0]]); go=sm(LY-6,LY+20,c[:,1]); c2=c+np.array([0,0,1])*(base[:,2:]*(1-go)[:,None]+(cl.ground(c[:,0],c[:,1])*go)[:,None]); T=np.gradient(c2,axis=0); sd=np.cross(T,[0,0,1.]); sd/=np.linalg.norm(sd,axis=1,keepdims=True); tw=sm(LY-4,LY+34,c[:,1])[:,None]*1.0; sd=sd*(1-.75*tw)+np.array([0,0,1.])*tw*.95; lp=ribbon(c2,sd,24.,2.1,0,flat=f); lp.item='loop'; st.append(lp)
    # the two long ties on the left: a sewn patch each; the first ends in a lazy curl standing on its edge as in the picture, the second lies limp on the snow
    x0=-LX; ties=[]; gz=lambda c:np.c_[0*c[:,0],0*c[:,0],cl.ground(c[:,0],c[:,1])*sm(x0+4,x0-22,c[:,0])]
    for k,(y0,rel,stand) in enumerate(((YTS[0],[(66,7,2.9),(30,2,2.9),(0,-3,3.2),(-28,-10,4),(-62,-15,9),(-98,-4,13),(-122,26,14),(-126,62,14),(-108,92,14),(-78,106,13)],.95),)):
        c=smooth_path([(x0+u,y0+v,w) for u,v,w in rel],72); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]; onb=D(np.c_[c[:,:2],0*c[:,0]])[:,2]; c2=c+np.c_[0*L,0*L,onb*sm(x0-30,x0+5,c[:,0])]+gz(c); T=np.gradient(c2,axis=0); sd=np.cross(T,[0,0,1.]); sd/=np.linalg.norm(sd,axis=1,keepdims=True); tw=sm(x0-15,x0-85,c[:,0]); tw=np.maximum.accumulate(tw)[:,None]*stand/.95; sd=sd*(1-.80*tw)-np.array([0,0,1.])*tw*.95; i0=np.argmin(np.abs(c[:,0]-x0)); sx=np.where(L>L[i0],x0-(L-L[i0]),c[:,0]); tie=ribbon(c2,sd,26.,2.1,0,flat=np.c_[sx,c[:,1],c[:,2]]); tie.item='tie%d'%k; tie.path=(sx,c2,sd); ties.append(tie); q_=1 if k==0 else -.6
        thr.append(threads([np.array([(x0+62,y0-3*q_-0,3.8),(x0+62,y0+16*q_,3.8),(x0+24,y0+11*q_,3.8),(x0+24,y0-8*q_,3.8),(x0+62,y0-3*q_,3.8)]),np.array([(x0+61,y0-2*q_,3.8),(x0+25,y0+10*q_,3.8)]),np.array([(x0+61,y0+15*q_,3.8),(x0+25,y0-7*q_,3.8)])],h0=.5,L=2.6,gap=1.2,seed=31+k))
        xb=BX; zt=-5.4; tabc=np.stack([np.linspace(xb+3,xb-46,14),np.full(14,y0),np.full(14,zt)],1); tab=ribbon(D(tabc),np.tile([0,1.,0],(14,1)),25.4,2.0,30.,flat=np.stack([np.repeat(tabc[:,0:1],15,1),y0+np.array([-.5,-.5,-.47,-.40,-.2,0,.2,.40,.47,.5,.5,.45,0,-.45,-.5])[None]*25.4+0*tabc[:,1:2],np.repeat(tabc[:,2:3],15,1)],-1)); st.append(tab)
    # hem stitching round the canvas
    r_=[]; o=HEM; r=RC-o*.9
    for q,(sx_,sy) in enumerate(((1,-1),(1,1),(-1,1),(-1,-1))):
        for a_ in np.linspace(-np.pi/2+q*np.pi/2,q*np.pi/2,12): r_.append((sx_*(LX-o-r)+r*np.cos(a_),sy*(LY-o-r)+r*np.sin(a_),2.4))
    r_=np.array(r_+[r_[0]]); q=[]; 
    for a_,b_ in zip(r_[:-1],r_[1:]): q+=list(a_+(b_-a_)*np.linspace(0,1,max(2,int(np.linalg.norm(b_-a_)/5)),endpoint=False)[:,None])
    thr.append(threads([np.array(q)],L=3.7,gap=1.7,seed=40)); fr=snow_mesh(SNOW[0])
    return sheetm,pk,el,st,ties,thr,fr,hw_,berm()
def contact(x,y):
    """soft shade beside and under the things that lie on the canvas"""
    ao=np.ones_like(x); bx=lambda cx,cy,hx,hy:np.hypot(np.maximum(np.abs(x-cx)-hx,0),np.maximum(np.abs(y-cy)-hy,0))
    for P in (SUP,MAG):
        ao=ao*(1-.30*np.exp(-bx(P['x'],P['y0']+P['l']/2,P['w']/2+4,P['l']/2+3)/7)); hw,le=(P['d']/2-2,P['len']) if P is SUP else (P['mw']/2-2,P['ml']); ao=ao*(1-.35*np.exp(-bx(P['x'],P['y0']+P['e']+le/2,hw,le/2)/9))
    for i in range(5): ao=ao*(1-.36*np.exp(-bx(ROUNDS['x0']+i*ROUNDS['dx'],ROUNDS['y']+12,3,46)/6))
    return np.clip(ao,.3,1)
def stains(x,y,side=0):
    """slow colour changes of the cloth, as a factor on the woven tile: a little dirt, a little water, never blotchy"""
    n=samp2(fbm(256,512,170,2.,341+side),x,y); m=samp2(fbm(256,512,44,1.5,342+side),x,y); f=samp2(fbm(256,512,14,1.,343+side),x,y); e=np.minimum(LX-np.abs(x),LY-np.abs(y)); c=np.ones(np.shape(x)+(3,)); to=lambda col,a:c*(1-a[...,None])+c*np.array(col)*a[...,None]
    c=c*np.array([1.035,1.01,.975])*(1+.018*n+.018*m+.012*f)[...,None]; c=to((.78,.71,.60),.22*sm(.5,2.2,m*.7+n*.6+.3*f)); c=to((.74,.67,.57),.38*np.exp(-np.maximum(e,0)/7)*sm(-1.,1.4,m+.4*f))
    if side==0:
        for cx,cy,rx,ry,a in ((-15,-135,70,35,.24),(135,115,90,50,.10),(345,-105,90,60,.14),(-385,75,50,70,.12),(-140,5,75,50,.24),(-295,15,42,80,.22)): q=np.hypot((x-cx)/rx,(y-cy)/ry)+.30*m+.12*f; c=to((.74,.66,.54),a*.62*sm(1.1,.2,q))
    else: c=to((.72,.66,.58),.30*sm(-.4,1.6,n))
    return np.clip(c,.3,1.15)**2.0
def outside(x,y):
    """the outer side, seen while it is a bundle: handled, rained on, dark where the ties pressed it in and in the hollows of its folds"""
    c=np.ones(np.shape(x)+(3,))*np.array([.84,.835,.84]); to=lambda col,a:c*(1-np.clip(a,0,.9)[...,None]*(1-np.array(col))); r_=rolled(x,y); p=np.pad(r_.astype(F),30,'edge'); v=r_-blur(p,4.5)[30:-30,30:-30]; v2=r_-blur(p,1.8)[30:-30,30:-30]
    n=samp2(fbm(256,512,150,2.,341),x,y); m=samp2(fbm(256,512,46,1.5,342),x,y); f=samp2(fbm(256,512,18,1.,343),x,y); e=np.minimum(LX-np.abs(x),LY-np.abs(y))
    c=to((.60,.60,.62),.80*sm(.2,4.6,v)); c=to((.62,.61,.61),.5*sm(.1,1.8,v2)); c=c*(1+.12*sm(.0,3.,-v))[...,None]; c=to((.72,.66,.57),.36*sm(-.6,2.2,m*.7+n*.5+.4*f)); c=to((.74,.68,.60),.28*sm(-.4,2.2,-n*.6+m*.5-.4*f)); c=to((.62,.55,.46),.6*np.exp(-np.maximum(e,0)/16)*sm(-1.,1.2,m+.5*f))
    for yt in YTS: c=to((.50,.47,.44),.72*np.exp(-((np.abs(y-yt)-14)/4.)**2)); c=to((.70,.66,.60),.5*np.exp(-((y-yt)/14.)**4))
    return np.clip(c,.12,1.05)**1.35
# ---------- paint ----------
def stitch(d,path,k,off=0,L=3.6,gap=1.3,w=.85,fill=255):
    p=np.asarray(path,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; t=off
    while t<s[-1]-L: q=[(np.interp(x,s,p[:,0]),np.interp(x,s,p[:,1])) for x in (t,t+L)]; d.line([(x*k,y*k) for x,y in q],fill=fill,width=max(1,int(round(w*k)))); t+=L+gap
def weave(h,w,k,pitch,seed,wrap=True):
    """plain weave, k px per mm. returns height 0..1, shade factor, yarn tint. Yarns differ in thickness, colour and straightness like spun cotton"""
    nx,ny=int(round(w/k/pitch/2))*2,int(round(h/k/pitch/2))*2; r=np.random.default_rng(seed); yy,xx=np.mgrid[0:h,0:w].astype(F); wx=fbm(h,w,60*k/8,1.6,seed+1)*.10+fbm(h,w,300*k/8,2,seed+2)*.35; wy=fbm(h,w,60*k/8,1.6,seed+3)*.10+fbm(h,w,300*k/8,2,seed+4)*.35
    u=xx/w*nx+wx; v=yy/h*ny+wy; iu=np.floor(u).astype(int); iv=np.floor(v).astype(int); fu=u-iu-.5; fv=v-iv-.5; tu=1+r.normal(0,.10,nx); tv=1+r.normal(0,.10,ny); cu=r.normal(0,1,nx); cv=r.normal(0,1,ny); iu%=nx; iv%=ny
    slu=fbm(h,w,50*k/8,1.,seed+5,ax=5,ay=.5); slv=fbm(h,w,50*k/8,1.,seed+6,ax=.5,ay=5); a=np.sqrt(np.clip(1-(fu/(.52*tu[iu]*(1+.10*slu)))**2,0,1)); b=np.sqrt(np.clip(1-(fv/(.52*tv[iv]*(1+.10*slv)))**2,0,1)); over=((iu+iv)%2==0); cz=np.cos(np.pi*fv); cx=np.cos(np.pi*fu); up=a*(.55+.45*np.where(over,cz,-cz)); lf=b*(.55+.45*np.where(over,-cx,cx)); H=np.maximum(up,lf); warp=up>=lf
    ply=np.where(warp,np.sin((v*2.2+fu*2.6)*2*np.pi),np.sin((u*2.2+fv*2.6)*2*np.pi)); tint=.6*np.where(warp,cu[iu],cv[iv]); return H,sm(.05,.80,H),tint,ply
def cloth_colour(H,sh,tint,ply,gr,lo=.56):
    b=np.tile(np.asarray(hexc('d3ccbf')),H.shape+(1,)); b=b*(1+.030*tint)[...,None]; b=mix(b,b*np.array([.97,.95,.90]),np.clip(.25+.5*(1-sh),0,1)); return b*((lo+(1-lo)*sh)*(1+.022*ply*sh)*(1+.018*gr))[...,None]
def relief_ao(h,k,sig=((1.2,.9),(4,.55),(14,.30))):
    """light lost in hollows: height below the mean of the neighbourhood, at several sizes. h mm"""
    a=np.ones_like(h)
    for s,g in sig: q=np.pad(h,int(3*s*k)+2,'edge'); p=int(3*s*k)+2; q=blur(q,s*k)[p:-p,p:-p]; a*=1-np.clip((q-h)/s*g*1.6,-.10,.55)
    return a
def skyseen(h,up,px,n=16):
    """share of the sky that a point on height map h sees over height map up (mm, px mm per pixel): horizon in n directions"""
    H,W_=h.shape; o=np.zeros((H,W_),F)
    for i in range(n):
        a=2*np.pi*i/n; hz=np.zeros((H,W_),F)
        for d in (1.6,3,5,8,12,18,27,40,60,85):
            dx,dy=int(round(np.cos(a)*d/px)),int(round(np.sin(a)*d/px)); 
            if dx==0 and dy==0: continue
            q=np.pad(up,((max(dy,0),max(-dy,0)),(max(dx,0),max(-dx,0))),'edge'); q=q[(0 if dy>0 else -dy):(H if dy>0 else H-dy),(0 if dx>0 else -dx):(W_ if dx>0 else W_-dx)]; hz=np.maximum(hz,(q-h)/(np.hypot(dx,dy)*px))
        o+=1/(1+hz*hz)
    return blur(np.pad(o/n,8,'edge'),1.0)[8:-8,8:-8]
def paint_tile():
    n=int(TILE*TP); H,sh,t,ply=weave(n,n,TP,.56,500); gr=fbm(n,n,9,.5,501); b=cloth_colour(H,sh,t,ply,gr); s=specks(n,n,420,1.6,502,elong=5); return im8(mix(b,hexc('8f7c62'),.55*s))
def paint_sheet():
    k=PX; yy,xx=np.mgrid[0:SH,0:SW].astype(F); x=xx/k-LX-6.8; y=LY+3.5-yy/k; e=np.minimum(LX-np.abs(x),LY-np.abs(y)); q=np.maximum(np.abs(x)-(LX-RC),0),np.maximum(np.abs(y)-(LY-RC),0); e=np.where((q[0]>0)&(q[1]>0),RC-np.hypot(*q),e)
    fr=1-.8*flat(x,y,12); cr=creases(SH,SW,k,310,420,fr)*2.2; n=fbm(SH,SW,26,1.3,311); big=fbm(SH,SW,150,1.8,312)
    s=np.where(LY-np.abs(y)<LX-np.abs(x),x,y); pw=sm(-1.,1.,big); pk=(np.sin(s/2.05+n*.9+big*1.5)*.5+np.sin(s/3.7+n+2)*.5)*np.exp(-np.abs(e-12.8)/np.where(e>12.8,6.5,4.))*(.45+.55*pw)*.62   # puckers across the seam
    groove=-np.exp(-((e-12.8)/1.1)**2)*.55; step=.75*sm(16.4,15.6,e)                      # the folded hem ends in a step
    fine=fbm(SH,SW,30,1.5,313)*.055+fbm(SH,SW,9,.8,314)*.018; hh=cr+pk+groove+step+fine
    # how much sky every place of the cloth sees, from the drape itself and from the things that lie on it
    st=4; yy2,xx2=np.mgrid[0:SH//st,0:SW//st]; X_=(xx2*st+st/2)/k-LX-6.8; Y_=LY+3.5-(yy2*st+st/2)/k; m=disp(X_,Y_)[...,2].astype(F); up=m+pocket_height(np.clip(X_,-LX,LX),np.clip(Y_,-LY,LY)).astype(F)
    for i in range(5): up=np.maximum(up,m+np.sqrt(np.clip(7.4**2-(X_-ROUNDS['x0']-i*ROUNDS['dx']-.05*(Y_-ROUNDS['y']))**2,0,None))*2.1*(np.abs(Y_-ROUNDS['y'])<45)*(np.abs(X_-ROUNDS['x0']-i*ROUNDS['dx'])<7.4))
    big_ao=skyseen(m,up,st/k); A0=np.asarray(Image.fromarray(big_ao.astype(F)).resize((SW,SH),Image.BICUBIC),F)
    ao=np.clip(A0*relief_ao(hh,k),.25,1.12); dirt=sm(.3,2.,fbm(SH,SW,60,1.1,315)+.6*big)*.5+.5; ao*=1-.20*np.clip(blur(np.maximum(-cr,0),2)*1.6,0,1)*dirt; ao*=1-.42*np.exp(-((e-12.8)/1.1)**2)*(.6+.4*dirt)
    for i in range(6): xl=ROUNDS['x0']-ROUNDS['dx']*.5+i*ROUNDS['dx']; ao*=1-.3*np.exp(-((x-xl)/2.)**2)*(np.abs(y-13)<14)
    sp=specks(SH,SW,5200,1.1,350,elong=3)*sm(-.6,1.4,big); ao*=1-.35*sp; ro=.86-.10*sm(.4,1.8,-big)+.04*n
    return normal(hh*1e-3,1e-3/k,wrap=False),np.stack([np.clip(ao/1.03,0,1),np.clip(ro,.5,1),0*ro],-1)
def paint_two(X_):
    import canvas; k=P2; yy,xx=np.mgrid[0:S2,0:S2].astype(F); gr=fbm(S2,S2,7,.5,521); n=fbm(S2,S2,150,1.5,440); m=fbm(S2,S2,44,1.3,441); f=fbm(S2,S2,12,.9,442); b,hh,ro,ins=canvas.paint_pockets(S2,k,(SUP,MAG),X_[2],X_[3],raster); b=np.clip(b,0,1)**(1/2.2); ao=np.ones((S2,S2),F)
    # webbing: thick yarn woven in a herringbone, darker borders
    y0,h=STR[0]; v=(yy-y0)/h*25.4; M=(yy>y0-14)&(yy<y0+h+14); cw=25.4/10; ci=np.floor(v/cw); lv=v/cw-ci; sg=np.where(ci%2==0,1.,-1.); ph=xx/k/1.5+sg*(lv-.5)*.8+f*.05; q=np.abs(ph%1-.5)*2; yarn=np.sqrt(np.clip(1-(q/1.02)**2,0,1)); seam=np.exp(-(np.minimum(lv,1-lv)/.10)**2); pl=np.sin((xx/k*1.2-sg*v*1.9)*2*np.pi/1.05); H1=yarn*(1-.38*seam); s1=sm(.10,.85,H1); r=np.random.default_rng(9); tn=r.normal(0,1,4096)[(np.floor(ph).astype(int)*7+ci.astype(int)*131)%4096]
    wb=np.tile(np.asarray(hexc('cabfa7')),(S2,S2,1))*((.36+.64*s1)*(1+.05*tn+.045*pl*s1+.03*gr))[...,None]; ed=np.exp(-np.minimum(v,25.4-v).clip(0)/1.1); wb=wb*(1-.22*ed-.14*sm(.3,1.9,m+n))[...,None]; b=np.where(M[...,None],wb,b); hh=np.where(M,H1*.80-ed*.30+f*.03,hh); ao=np.where(M,.50+.50*s1,ao); ro=np.where(M,.92,ro)
    # the elastic band: finer, tighter, a shade darker
    y0,h=STR[1]; v=(yy-y0)/h*30.7; M=(yy>y0-5)&(yy<y0+h+5); rv=np.floor(v/1.75); q=np.abs((v/1.75)%1-.5)*2; r_=np.abs(((xx/k)/1.45+rv*.5+f*.05)%1-.5)*2; peb=np.sqrt(np.clip(1-(q/1.02)**2,0,1))*np.sqrt(np.clip(1-(r_/1.04)**2,0,1)); tt=sm(.08,.80,peb); r=np.random.default_rng(19); tn=r.normal(0,1,4096)[(np.floor((xx/k)/1.45+rv*.5).astype(int)*13+rv.astype(int)*271)%4096]; eb=np.tile(np.asarray(hexc('a3957c')),(S2,S2,1))*((.38+.66*tt)*(1+.07*tn)+.03*f+.04*m)[...,None]; ed=np.exp(-np.minimum(v,30.7-v).clip(0)/1.); eb=eb*(1-.30*ed)[...,None]; b=np.where(M[...,None],eb,b); hh=np.where(M,tt*.55+f*.02,hh); ao=np.where(M,.55+.45*tt,ao); ro=np.where(M,.93,ro)
    M=(np.abs(yy-THR[1]*S2)<10); b=np.where(M[...,None],np.asarray(hexc('85765c'))*(1+.10*np.sin(xx*1.2+yy*.9))[...,None],b); ao=np.where(M,1,ao); hh=np.where(M,0,hh)
    return np.clip(b,0,1),normal(hh*1e-3,1e-3/k,wrap=False),np.stack([np.clip(ao,0,1),np.clip(ro,.3,1),0*ro],-1)
def snow_material(g):
    H,A=SNOW; n=fbm(1024,1024,40,1.2,741); c=mix(hexc('c9d3df'),hexc('f1f4f7'),np.clip(H*1.5+.10*n,0,1)); im=np.concatenate([c*(1+.03*n)[...,None],A[...,None]],-1); no=normal(blur(H,.7)*2.6e-3,4.5e-5*1.6)
    return g.material('frost',im8(im),nrm=im8(no),rough=.62,q=(62,56,60),half=('nrm',),alpha=dict(alphaMode='BLEND'))
def snow_ground(g):
    """loose snow that has to melt into the snow of the ledge: soft edge through the alpha of the vertices, broken up by the alpha of the picture"""
    if 'snow_ground' in g.mats: return g.mats['snow_ground']
    S=512; n=fbm(S,S,90,1.4,801); m=fbm(S,S,14,.9,802); a,b=worley(S,S,44,44,803); a2,b2=worley(S,S,96,96,804); gr=(1-np.clip(a/.8,0,1)**2)*.55+(1-np.clip(a2/.8,0,1)**2)*.45; h=gr*.8+.22*n+.10*m; c=mix(hexc('c6d2e2'),hexc('eef2f8'),np.clip(.35+.75*(h-.2)+.06*m,0,1)); al=np.clip(.62+.55*(gr-.45)+.22*n,0,1)
    return g.material('snow_ground',im8(np.concatenate([c,al[...,None]],-1)),nrm=im8(normal(blur(h,.8)*1.5e-3,.10/S)),rough=.92,q=(56,62,60),alpha=dict(alphaMode='BLEND'))
def bits_(g):
    from ground import bits
    return bits(g)
def shade_material(g): return g.material('cloth_shade',None,color=(.055,.075,.115,1.),rough=1.,alpha=dict(alphaMode='BLEND'))
def loose(g):
    """the same snow, broken by feet and cloth: closed, only its rim is thin"""
    if 'snow_loose' in g.mats: return g.mats['snow_loose']
    S=512; n=fbm(S,S,120,1.5,811); m=fbm(S,S,16,1.,812); a,b=worley(S,S,30,30,813); a2,b2=worley(S,S,84,84,814); gr=(1-np.clip(a/.85,0,1)**2)*.5+(1-np.clip(a2/.8,0,1)**2)*.5; h=gr*.75+.30*n+.14*m; c=mix(hexc('d3dce8'),hexc('f3f6fa'),np.clip(.40+.8*(h-.25)+.05*m,0,1)); al=np.clip(1.0+1.1*(gr-.42)+.25*n,0,1)
    return g.material('snow_loose',im8(np.concatenate([c,al[...,None]],-1)),nrm=im8(normal(blur(h,1.)*1.7e-3,.10/S)),rough=.92,q=(56,62,60),alpha=dict(alphaMode='BLEND'))
_lt={}
def lumps(x,y):
    """broken crust, 0..1.4, mm plan"""
    if not _lt: a,b=worley(512,512,24,24,821); c,d=worley(512,512,46,46,822); _lt['h']=blur((1-np.clip(a/.95,0,1)**2)*.70+(1-np.clip(c/.95,0,1)**2)*.30,2.6)*1.12+.18*blur(fbm(512,512,60,1.6,823),2.)
    return samp2(_lt['h'],x,y,1.)
def berm():
    """the cloth lies pressed into loose snow: a low broken bank runs along its edges, higher where it was pushed, gone where the hem stands off, and here and there it has fallen over the hem.
    Dark and blue where cloth and snow touch. Hides inside the cloth while that is rolled up. Returns the bank and the clods that lie round it"""
    r=RC; q=[]; rn=np.random.default_rng(87)
    for k,(sx_,sy) in enumerate(((1,-1),(1,1),(-1,1),(-1,-1))):
        for a_ in np.linspace(-np.pi/2+k*np.pi/2,k*np.pi/2,14): q.append((sx_*(LX-r)+r*np.cos(a_),sy*(LY-r)+r*np.sin(a_),np.cos(a_),np.sin(a_)))
    q=np.array(q+[q[0]]); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q[:,:2],axis=0),axis=1))]; N=int(L[-1]/5.2); u=np.linspace(0,L[-1],N+1); e=np.stack([np.interp(u,L,q[:,i]) for i in range(4)],1); nn=e[:,2:]/np.linalg.norm(e[:,2:],axis=1,keepdims=True)
    ci=lambda o:np.stack([np.clip(e[:,0]+nn[:,0]*o,-LX+.5,LX-.5),np.clip(e[:,1]+nn[:,1]*o,-LY+.5,LY-.5),0*u],1); ed=D(ci(0.)); hi=lambda x,y:np.maximum.reduce([cl.ground(x+dx,y+dy) for dx,dy in ((0,0),(5,0),(-5,0),(0,5),(0,-5))])+1.
    per=lambda k,sd:sum(np.sin(2*np.pi*(k0*u/L[-1])+rn.uniform(0,6.28))*rn.uniform(.6,1.2) for k0 in k)/len(k)**.5
    gap=np.clip(ed[:,2]-hi(ed[:,0]+nn[:,0]*5,ed[:,1]+nn[:,1]*5),0,30); pb=per((3,5,7,11,13),1); ps=per((23,31,37,47,61,73),2); push=np.clip(.62+.42*pb+.20*ps,.12,1.5); near_=nn[:,1]<-.5      # his side was trodden more
    H0=(3.8+9.5*push)*(1-.55*sm(9,24,gap))+np.minimum(gap,10)*.45*push; over=sm(.40,.92,push+.18*ps)*sm(12,5,gap); wide=np.clip(1+.35*per((4,9,15,21),3),.6,1.7)
    # where a strap, the loop or a tie runs over the edge it has pressed the snow down
    fr_=1-.86*np.clip(sum(np.exp(-((e[:,0]-x_)/w_)**4)*(nn[:,1]*s_>.7) for x_,s_,w_ in ((-.235*2*LX,-1,21),(.19*2*LX,-1,21),(-.27*2*LX,1,21),(.03*2*LX,1,21),(LX-24,1,20),(LX-112,1,22)))+sum(np.exp(-((e[:,1]-y_)/22.)**4)*(nn[:,0]<-.7) for y_ in YTS),0,1); H0=H0*fr_; over=over*(fr_>.6)
    of=(-26.,-16.,-8.,-2.,2.,5.,8.,11.5,15.5,20.,25.,31.,38.,46.,56.); kn=[2.,2.5,6.,11.,18.,27.,39.,56.]; pr=[np.interp(o,kn,[.6,.72,1.,.98,.72,.40,.14,-.04]) if o>0 else 0. for o in of]; V=[];In=[];Al=[];Sh=[]
    for j,(o,p_) in enumerate(zip(of,pr)):
        oo=np.where(o>0,o*wide,o); x,y=ed[:,0]+nn[:,0]*oo,ed[:,1]+nn[:,1]*oo; lu=lumps(x,y)
        if o>0:
            z=hi(x,y)+H0*p_+(lu-.42)*(10.*np.clip(p_*1.5,0,1)*fr_+1.); z=np.where(o<4,np.minimum(z,np.where(over>.3,99,ed[:,2]+1.2)),z); al=np.full(N+1,np.interp(o,[18.,27.,39.,56.],[1,.80,.42,0])); sh=np.interp(o,kn,[.46,.50,.70,.84,.93,.98,1.,1.])*np.ones(N+1); sh=np.clip((sh+.25*over*(o<8)-.03*gap*(o<12)*.4)*(.80+.36*np.clip(lu,0,1)),.30,1)
        else:
            top=D(np.stack([*ci(o)[:,:2].T,0*u+2.8],1)); reach=26.*over*(.55+.45*lu); on=sm(-reach-6,-reach+5,o)*sm(.05,.35,over); x=np.where(over>.02,top[:,0],x); y=np.where(over>.02,top[:,1],y); z=np.where(over>.02,top[:,2]-3.2+on*(3.4+5.*lu*sm(-24,-2,o)),ed[:,2]-6.); al=np.where(over>.02,on,0. if o<-2 else 1.); sh=.62+.36*over
        V.append(np.stack([x,y,z],1)); In.append(np.stack([np.clip(e[:,0]-nn[:,0]*14,-LX+8,LX-8),np.clip(e[:,1]-nn[:,1]*14,-LY+8,LY-8),0*u-1.],1)); Al.append(al); Sh.append(sh)
    V=np.array(V); cr_=np.cumsum(np.r_[np.zeros((1,N+1)),np.linalg.norm(np.diff(V,axis=0),axis=2)],0); cr_=cr_-cr_[4:5]; uv_=np.stack([np.broadcast_to(np.round(u[-1]/100.)*u/u[-1],cr_.shape),cr_/100.],-1); m=Mesh(V.reshape(-1,3),grid(N,len(of)-1),uv_.reshape(-1,2)); m.normals(1e-3)      # texture along the edge and across the slope, or the steep inner side is smeared
    if m.n[:,2].mean()<0: m.t=m.t[:,::-1].copy(); m.normals(1e-3)
    sh=np.array(Sh).reshape(-1); m.in_=np.array(In).reshape(-1,3); m.flat=m.in_.copy(); sh=1-(1-sh)*.72; m.c=np.stack([sh**1.16,sh**1.08,sh**.98,np.clip(np.array(Al).reshape(-1),0,1)],1)
    from ground import crumbs
    P=[];S_=[];I_=[]
    for k in range(140):
        i=rn.integers(N); 
        if rn.random()>.25+push[i]: continue
        s_=min(7.5,2.1*rn.lognormal(0,.62)); on=rn.random()<.16; o=-abs(rn.normal())*16-3 if on else 4+abs(rn.normal())*24; 
        if on: p=D(np.array([ci(o)[i]])+[0,0,2.2])[0]; sc=.8
        else: x,y=ed[i,0]+nn[i,0]*o+rn.normal()*3,ed[i,1]+nn[i,1]*o+rn.normal()*3; p=np.array([x,y,hi(np.array([x]),np.array([y]))[0]+H0[i]*np.interp(o,of[5:],pr[5:])+1.]); sc=1.
        P.append(p); S_.append(s_*sc); I_.append(In[0][i])
    c=crumbs(np.array(P),S_,88,up=.62,sink=.42,fine=1); c.v=(c.v*1e3).astype(np.float64); nv=len(c.v)//len(P); c.in_=np.repeat(np.array(I_),nv,0); c.flat=c.in_.copy(); return m,c
# ---------- bones and clip ----------
NX=71; ROWS=(-243.,-203.,-165.,52.,142.,243.); SX=np.linspace(-LX,LX,NX); NT=22; ST=np.linspace(-LX-14,-LX-298,NT); DUR=2.2; FPS=60; NB=7; SG=9.; SN=(6,6,5,7)    # length of a strap link, links per strap
def ease(a,b,t): x=np.clip((t-a)/(b-a),0,1); return x*x*(3-2*x)
def edge(t): return C0+(LX*2-22+60)*np.clip((t-.34)/1.26,0,1)**1.35     # where the canvas leaves the ground
def slerp(A,B,t):
    a,b=quat(A),quat(B); d=a@b; b=b*(np.sign(d) or 1); w=np.arccos(min(1,abs(d))); q=a if w<1e-5 else (np.sin((1-t)*w)*a+np.sin(t*w)*b)/np.sin(w); x,y,z,s=q/np.linalg.norm(q); return np.array([[1-2*(y*y+z*z),2*(x*y-z*s),2*(x*z+y*s)],[2*(x*y+z*s),1-2*(x*x+z*z),2*(y*z-x*s)],[2*(x*z-y*s),2*(y*z+x*s),1-2*(x*x+y*y)]])
def tlay(x): return .34+1.26*np.clip((x-C0)/(LX*2-22+60),0,1)**(1/1.35)
def motion():
    m=rollform.make(); s=m['s']; ds=s[1]-s[0]; T=np.arange(int(DUR*FPS)+1)/FPS; P=np.zeros((len(T),2,len(s),2)); A=np.zeros((len(T),2,len(s))); on=s>-LX; items=flat(s,0*s-100,20)
    for r,(pts,phi) in enumerate(((m['P'],m['phi']),(m['E'],m['phiE']))):
        k=np.gradient(phi,ds)
        for f,t in enumerate(T):
            c=min(edge(t),LX); i0=min(np.searchsorted(s,c),len(s)-1); free=1-ease(1.28,1.74,t); a=np.zeros_like(s); a[i0:]=np.cumsum(k[i0:])*ds*free
            # everything left of the contact line: at t=0 the free edge lies on the bundle; when the ties let go it falls open to the left, the edge last
            x=np.clip((s-(-LX))/(C0+LX),0,1); u=1-ease(.13+.05*x,.36+.05*(1-x),t); a[:i0]=-np.cumsum((k[:i0]*u[:i0])[::-1])[::-1]*ds
            d=np.stack([np.cos(a),np.sin(a)],1)*ds; p=np.zeros((len(s),2)); p[i0:]=np.r_[[[0,0]],np.cumsum(d[i0:-1],0)]; p[:i0]=-np.cumsum(d[:i0][::-1],0)[::-1]; p[:,0]+=c
            if f==0: p[:]=pts+[c,0]-pts[np.argmin(np.abs(s-C0))]
            since=np.maximum(0,t-np.maximum(tlay(s),.38+.0*s)); lay=(s<c)&on; z=(5+3*np.sin(s/61.)+2*np.sin(s/27.+1))*sm(0,.07,since)*np.exp(-since/.16)*(1+.35*np.cos(since*26))*lay*(1-.7*items); p[:,1]+=z   # canvas that has just come down breathes and settles
            g=np.clip((s-(LX-230))/230,0,1); tt=t-1.68   # the last hand-width whips down and bounces once
            if tt>-.12: p[:,1]+=g*g*24*np.exp(-max(0,tt+.12)/.15)*abs(np.cos(max(0,tt+.12)*11))*ease(-.12,.0,tt)
            kq=sm(c-70,c,s); P[f,r]=np.maximum(p,[-9e9,0])-np.stack([0*s,SINK*((1-ease(.34,1.1,t))*kq+(1-ease(.16,.42,t))*(1-kq))],1); A[f,r]=a; er=ease(2.0,2.19,t); P[f,r]=P[f,r]*(1-er)+np.stack([s,0*s],1)*er; A[f,r]*=1-er
    return s,T,P,A,m
SINK=9.     # the closed bundle lies this much lower than the open cloth: it is heavy and round, and presses itself into the snow
def polyhull(P0,s,f,T):
    """convex outline of what is still rolled up at frame f: (points on the edges, outward normals)"""
    c=min(edge(T[f]),LX-30); j=(s>=c-1)&(s<=c+430)&(s>-LX); H=rollform.hull(P0[f][j][::3]); d=np.roll(H,-1,0)-H; n=np.stack([d[:,1],-d[:,0]],1); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); return H,n
def add_roll(g):
    global SNOW; SNOW=snow_tiles(); sheetm,pk,el,st,ties,thr,fr,hw,(bm,cd)=build_meshes(g); kits,km=kit.build(g)
    import canvas; c_,h_,X_=canvas.paint_front(SW,SH,PX,disp,things,gear); no_=im8(normal(h_*1e-3,1e-3/PX,wrap=False)); m1=g.material('canvas',im8(c_),nrm=no_,q=(42,12,50),rough=.93); m1b=g.material('canvas_back',canvas.paint_tile(TILE,TP),nrm=no_,q=(34,12,50),rough=.93); g.ext.add('KHR_texture_transform'); g.d['materials'][m1b]['pbrMetallicRoughness']['baseColorTexture']['extensions']=dict(KHR_texture_transform=dict(scale=[SW/PX/TILE,SH/PX/TILE])); b,n,o=paint_two(X_); m2=g.material('canvas_parts',im8(b),nrm=im8(n),mr=im8(o),q=(56,18,50),double=True,half=('mr','base34','nrm34')); m3=snow_material(g)
    g.d['materials'][m2]['pbrMetallicRoughness']['metallicFactor']=0.
    s,T,tg,ang,mf=motion(); lift=rollform.lifts(mf); lift['roll_suppressor']+=6.; lift['roll_magazine']+=3.; rl=np.interp; tele=lambda x:(1.8*np.sin(x/37.)+1.2*np.sin(x/14.+1))*sm(-60,40,x)+26*sm(-70,430,x)**.8; root=g.node('roll'); ip=lambda A,q:np.stack([np.interp(q,s,a) for a in A]); lam=(0,0,1.); Rf=lambda a:np.stack([rot('y',-q) for q in a]); wm=(1,0,0,0,1,1); tm=(.55,0,0,0,.8,1.)
    def rigid(x,w): w=int(w); return np.stack([ip(tg[:,w,:,0],x),0*T,ip(tg[:,w,:,1],x)],-1),ip(ang[:,w],x)
    J=[]
    for r,nm in enumerate(('near','near2','near3','far3','far2','far')):
        for j,x in enumerate(SX): t,a=rigid(x,wm[r]); t[:,1]=ROWS[r]+tm[r]*tele(x)*(1-ease(-.05,.12,T-tlay(max(x,C0)))); J.append((f'{nm}_{j//2:02d}'+'b'*(j%2),np.array([x,ROWS[r],0]),np.eye(3),t,Rf(a)))
    # the tie: wrapped at t=0, then let go from its tip; falls limp over the bundle, is dragged along by the flap and ends in its curl
    hs=[polyhull(tg[:,0],s,f,T) for f in range(len(T))]; Lt=np.r_[-LX-ST[0],np.diff(-ST)]; full=np.r_[-LX,ST];
    for tie,YT,pre in zip(ties,YTS,("tie",)):
        p0=np.stack([ip(tg[:1,0,:,0],x)[0]*np.array([1,0,0])+np.array([0,YT,0])+ip(tg[:1,0,:,1],x)[0]*np.array([0,0,1]) for x in full]); er=ip(tg[:,0,:,0],-LX),ip(tg[:,0,:,1],-LX),ip(ang[:,0],-LX)
        sx,cp,sdv=tie.path; o_=np.argsort(sx); tp=lambda q:np.array([np.interp(q,sx[o_],cp[o_,i]) for i in range(3)]); goal=np.array([tp(x) for x in full])
        def off_hull(p,f,gap=2.4):
            H,n=hs[f]; q=p[:,[0,2]]; sd=((q[:,None]-H[None])*n[None]).sum(-1); j=sd.argmax(1); m_=sd.max(1); push=(m_<gap)&(np.abs(p[:,1])<LY+2); p=p.copy(); d=n[j]*(gap-m_)[:,None]*push[:,None]; p[:,0]+=d[:,0]; p[:,2]+=d[:,1]; return p
        sim=chain.settle(p0,Lt,lambda f:np.array([er[0][f],YT,er[1][f]+.4]),lambda f:None if f<3 else np.array([-np.cos(er[2][f]),0,-np.sin(er[2][f])]),len(T),FPS,lambda p,f:off_hull(p,f),bend=.30,release=.02+.10*(1-np.arange(NT+1)/NT),goal=goal,pull=lambda t:float(ease(.52,1.0,t)),it=22,ground=-12.)
        FR=chain.frames_of(sim,np.array([0,-1.,0]))      # x away from the root, y so that the side that was outside stays up
        for j,x in enumerate(ST):
            B=tp(x); xc=max(x,sx.min()+5.); ex=tp(xc+4.)-tp(xc-4.); ex/=np.linalg.norm(ex); ey=np.array([np.interp(x,sx[o_],sdv[o_,i]) for i in range(3)]); ey-=ex*(ey@ex); ey/=np.linalg.norm(ey); Rb=np.stack([ex,ey,np.cross(ex,ey)],1); S_=FR[:,j+1]*np.array([-1,-1,1.]); e=ease(.60,1.05,T); J.append((f'{pre}_{j:02d}',B,Rb,sim[:,j+1]*(1-e)[:,None]+B*e[:,None],np.stack([slerp(a_,Rb,ei) for a_,ei in zip(S_,e)])))
    # the short straps on both long edges hang from the open ends, lie on the snow and are dragged round
    row0={'n':ROWS[0],'f':ROWS[-1]}; SB_={}
    for q_ in [m for m in st if getattr(m,'path',None) is not None]:
        i_=int(q_.item[-1]); o,Wp,d=q_.path; sg=np.sign(d[1]); nl=SN[i_]; oo=np.arange(nl+1)*SG; rest=np.array([[np.interp(v,o,Wp[:,a]) for a in range(3)] for v in oo]); ext=np.maximum(oo-o[-1],0); rest=rest+ext[:,None]*((Wp[-1]-Wp[-4])/np.linalg.norm(Wp[-1]-Wp[-4])); t_,a_=rigid(q_.x0,1.); t_[:,1]=sg*(LY-1)+tm[-1 if sg>0 else 0]*tele(q_.x0)*(1-ease(-.05,.12,T-tlay(max(q_.x0,C0)))); tl=tlay(max(q_.x0,C0)); dr=np.array([0,sg*.90,-.44])
        ppos=t_[0]+oo[:,None]*np.array([0,sg*.5,-.8]); ppos[:,2]=np.maximum(ppos[:,2],-9); wall=lambda p,f,sg=sg,t_=t_,tl=tl:np.where((np.arange(len(p))[:,None]>1)&(T[f]<tl+.02),np.c_[p[:,0],np.where(p[:,1]*sg<LY+3,sg*(LY+3),p[:,1]),p[:,2]],p)
        sm_=chain.settle(ppos,np.full(nl,SG),lambda f,t_=t_:t_[f]+[0,0,.8],lambda f:dr/np.linalg.norm(dr),len(T),FPS,wall,bend=.22,goal=rest,pull=lambda t,tl=tl:float(ease(tl+.02,tl+.30,t)),pre=70,it=12,ground=-12.); wr=np.stack([np.cos(a_),0*a_,np.sin(a_)],1)*(1 if sg<0 else -1)   # width of the strap at its root = along the canvas
        Tn=np.gradient(sm_,axis=1); Tn/=np.linalg.norm(Tn,axis=-1,keepdims=True); fw=np.cross(np.array([0,0,1.]),Tn); fl_=np.linalg.norm(fw,axis=-1,keepdims=True); fw=fw/np.maximum(fl_,1e-6); prev=wr[-1]; W3=np.zeros_like(sm_); sgn=1.
        for f in range(len(T)-1,-1,-1):
            for j in range(nl+1):
                w0=wr[f]; c_=fw[f,j]*np.sign(fw[f,j]@(w0 if j==0 else W3[f,j-1]) or 1); W3[f,j]=w0*(1-.8*j/nl)+c_*(.8*j/nl)*min(1,float(fl_[f,j,0])*1.5) if j else w0
        e=ease(tl+.05,tl+.32,T); Tr=np.gradient(rest,axis=0); Tr/=np.linalg.norm(Tr,axis=1,keepdims=True); wdr=np.array([-d[1],d[0],0]); Rr=chain.frames_of(rest,np.tile(wdr,(nl+1,1))); Rs=np.stack([chain.frames_of(sm_[f],W3[f]) for f in range(len(T))]); SB_[i_]=len(J)
        for j in range(nl+1): J.append((f'strap{i_+1}_{j}',rest[j],Rr[j],sm_[:,j]*(1-e)[:,None]+rest[j]*e[:,None],np.stack([slerp(Rs[f,j],Rr[j],e[f]) for f in range(len(T))])))
    # carrying loop at the far right end: hangs down from the open end until the canvas lies flat
    xl=LX-72.; Bl=D(np.array([xl,LY,0.])); t_,a_=rigid(xl,1.); t_[:,1]=LY+tele(xl)*(1-ease(-.05,.12,T-1.5)); e=ease(1.45,1.80,T); dn=np.array([[1,0,0],[0,.30,.954],[0,-.954,.30]]); J.append(('loop',Bl,np.eye(3),t_*(1-e)[:,None]+Bl*e[:,None],np.stack([slerp(dn,np.eye(3),v) for v in e])))
    for k,w_ in enumerate((0,1)[:len(YTS)]):
        t_,a_=rigid(BX,w_); t_[:,1]=YTS[k]; e_=ease(0,.16,T-tlay(BX)); zc=float(rolled(np.array([BX]),np.array([YTS[k]]))[0]); zo=float(disp(np.array([BX]),np.array([YTS[k]]))[0,2]); R=Rf(a_); of_=(zc-6.4)*(1-e_)+(zo-9.)*e_; J.append(('roll_buckle_tie'+('2' if k else ''),np.array([BX,YTS[k],zo-9.]),np.array([[0,-1,0],[-1,0,0],[0,0,-1.]]),t_+np.einsum('fij,fj->fi',R,np.stack([0*of_,0*of_,of_],1)),R@np.array([[0,-1,0],[-1,0,0],[0,0,-1.]])))
    items=[('roll_suppressor',np.array([SUP['x'],SUP['y0']+SUP['e'],SUP['d']/2+2.0])),('roll_magazine',np.array([MAG['x'],MAG['y0']+MAG['e']+6,2.0]))]+[(f'round{i+1}',np.array([ROUNDS['x0']+i*ROUNDS['dx'],ROUNDS['y'],7.45+1.2])) for i in range(5)]
    for nm,p in items:
        B=D(p); h=9.; ex=D(p+[h,0,0])-D(p-[h,0,0]); ey=D(p+[0,30,0])-D(p-[0,30,0]); ex/=np.linalg.norm(ex); ez=np.cross(ex,ey); ez/=np.linalg.norm(ez); ey=np.cross(ez,ex); Rb=np.stack([ex,ey,ez],1)
        if nm.startswith('round'): i=int(nm[-1]); Rb=Rb@rot('z',[.03,-.02,.015,-.03,.02][i-1]+np.arctan(ROUNDS['sl'])); B=B+Rb@np.array([0,[1.2,-1.0,.4,-1.8,1.5][i-1],0])
        p=turn(np.asarray(p)[None])[0] if nm.startswith('round') else p; t,a=rigid(p[0],0.); t[:,1]=p[1]; R=Rf(a); w=ease(0,.16,T-tlay(p[0]))[:,None]; off=np.array([0,0,p[2]+lift.get(nm,0)])*(1-w)+(B-np.array([p[0],p[1],0]))*w; J.append((nm,B,Rb,t+np.einsum('fij,fj->fi',R,off),R@Rb))
    J=[(a_,b_+np.array(OFF),c_,d_+np.array(OFF),e_) for a_,b_,c_,d_,e_ in J]; hw=[(k_,p_+np.array(OFF),d_,o_) for k_,p_,d_,o_ in hw]; idx={j[0]:i for i,j in enumerate(J)}; nodes={}; tmm=lambda v:np.asarray(v)*mm; acc=g.acc(T.astype(F)); ch=[];sa=[]
    mesh_of={'roll_suppressor':g.mesh('suppressor',[(kits['suppressor'],km)]),'roll_magazine':g.mesh('magazine',[(kits['magazine'],km)])}
    mesh_of.update({k_:g.mesh('strap_buckle',[(kits['buckle'],km)]) for k_ in ('roll_buckle_tie','roll_buckle_tie2')}); mesh_of.update({f'round{i+1}':cartridge.build(g,True) for i in range(5)}); roll_=[.4,2.1,4.0,5.2,1.2]
    for nm,B,Rb,t,R in J:
        e=ease(2.0,2.19,T)[:,None]; t=t*(1-e)+B*e; Q=np.stack([quat(C@x@C.T) for x in R]); qb=quat(C@Rb@C.T); Q[-1]=qb
        for f in range(len(Q)-2,-1,-1): Q[f]*=np.sign(Q[f]@Q[f+1]) or 1
        for f in range(len(Q)): q=Q[f]*(1-e[f])+qb*(np.sign(Q[f]@qb) or 1)*e[f]; Q[f]=q/np.linalg.norm(q)
        nodes[nm]=g.node(nm,None,T=tmm(B),R=Rb,parent=root)
        if nm in mesh_of and not nm.startswith('round'): g.d['nodes'][nodes[nm]]['mesh']=mesh_of[nm]
        if nm.startswith('round'): g.node(nm+'_mesh',mesh_of[nm],R=rot('y',roll_[int(nm[-1])-1]),parent=nodes[nm])
        sa+=[dict(input=acc,output=g.acc((np.round(tmm(t)@C.T*32768)/32768).astype(F)),interpolation='LINEAR'),dict(input=acc,output=g.acc(np.round(Q*32767).astype(np.int16),norm=True),interpolation='LINEAR')]; ch+=[dict(sampler=len(sa)-2,target=dict(node=nodes[nm],path='translation')),dict(sampler=len(sa)-1,target=dict(node=nodes[nm],path='rotation'))]
    ibm=[]
    for nm,B,Rb,t,R in J: M=np.eye(4); Rg=C@Rb@C.T; M[:3,:3]=Rg.T; M[:3,3]=-Rg.T@(C@(B*mm)); ibm.append(M.T.ravel())
    g.d['skins'].append(dict(name='roll',joints=[nodes[j[0]] for j in J],inverseBindMatrices=g.acc(np.array(ibm,F)),skeleton=root)); sk=len(g.d['skins'])-1; HB=np.linspace(-LX,LX,NB)
    def bind(m):
        """weights to the bones, and the morph that turns the open, draped cloth into the shape it has while it is rolled up (positions and normals). Bones are chosen at the place where the point lies in the flat cloth"""
        f=m.flat; N=len(f); it=getattr(m,'item',None) or ''; r_=np.stack([0*f[:,0],0*f[:,0],rolled(np.clip(f[:,0],-LX,LX),np.clip(f[:,1],-LY,LY))],1); d=r_-disp(f[:,0],f[:,1]); pins=[]; zup=np.array([0,0,1.]); ow=np.zeros(N)
        if it[:3]=='tie': ow=np.clip((-LX+4-f[:,0])/12,0,1)
        elif it.startswith('strap') or it=='loop': o_=np.abs(f[:,1])-LY; ow=np.clip((o_+5)/10,0,1)
        elif it in('sup','mag'):
            P=SUP if it=='sup' else MAG; q=f.copy(); x_=q[:,0]-P['x']
            if it=='sup': cz=P['d']/2+2.; rr=np.hypot(x_,q[:,2]-cz); k=np.minimum(1,(P['d']/2+2.6)/np.maximum(rr,1e-6)); q[:,0]=P['x']+x_*k; q[:,2]=cz+(q[:,2]-cz)*k
            else: q[:,0]=P['x']+np.clip(x_,-P['mw']/2-1.6,P['mw']/2+1.6); q[:,2]=np.clip(q[:,2],1.2,P['d']+7.)
            low=sm(P['y0']+3,P['y0']+P['e']-2,f[:,1]); q[:,2]=np.minimum(q[:,2],mix(1.6,60.,low**2)); pw=sm(3.,6.5,m.h)*sm(P['y0']+10,P['y0']+P['e']-2,f[:,1]); d=d*(1-pw)[:,None]+(q-f)*sm(2.6,5.,m.h)[:,None]      # what goes with the gear does not take the folds of the rolled cloth
            pins.append((pw,idx['roll_suppressor' if it=='sup' else 'roll_magazine']))
        elif it=='sup0': d=d-zup*(np.maximum(f[:,2]-1.4,0)*.85)[:,None]
        elif it=='rounds': d=d*(1-sm(2.2,6.,m.h))[:,None]; pins.append((sm(2.2,6.,m.h),idx['round1']+np.clip(np.round((f[:,0]-ROUNDS['x0'])/ROUNDS['dx']),0,4).astype(int)))
        elif it=='frost':
            z_=f[:,2]; d=d-zup*((z_*.7)*(m.on==0))[:,None]
            for n_,P in ((1,SUP),(2,MAG)):   # snow on the pockets goes into the gear until the canvas lies down
                on=m.on==n_; x_=f[:,0]-P['x']; cz=P['d']/2+2.; tx=(np.clip(x_,-P['d']*.3,P['d']*.3) if P is SUP else np.clip(x_,-P['mw']/2+3,P['mw']/2-3)); tz=np.minimum(z_,cz); d=d+(np.stack([tx-x_,0*x_,tz-z_],1)*on[:,None])
            pins.append((np.where((m.on==1)|(m.on==2),1.,0.)*sm(3.,15.,f[:,2]),np.where(m.on==2,idx['roll_magazine'],idx['roll_suppressor'])))
        d=d*(1-ow)[:,None]; g_=f.copy()
        if it=='berm': g_=m.in_+r_; d=g_-m.v
        elif it not in('sheet','tie0','tie1','loop') and not it.startswith('strap'): g_=m.v+d
        u=np.clip((g_[:,0]+LX)/(2*LX)*(NX-1),0,NX-1-1e-6); i=u.astype(int); a=u-i; ro=np.array(ROWS); r=np.clip(np.searchsorted(ro,g_[:,1],'right')-1,0,len(ro)-2); w=np.clip((g_[:,1]-ro[r])/(ro[r+1]-ro[r]),0,1); b0=r*NX+i; Jn=np.stack([b0,b0+1,b0+NX,b0+NX+1],1); w=np.where(r==2,0,w); We=np.stack([(1-a)*(1-w),a*(1-w),(1-a)*w,a*w],1)   # rows near3 and far3 move alike, so the middle needs two bones only and has room for the gear
        def own(first,q,n):     # the free end of a strap follows its own chain
            nonlocal Jn,We
            qq=np.clip(q,0,n-1-1e-6); j=qq.astype(int); fr_=qq-j; top=np.argsort(-We,1)[:,:2]; R_=np.arange(N)[:,None]; Jr,Wr=Jn[R_,top],We[R_,top]; Wr=Wr/Wr.sum(1,keepdims=True); Jn=np.concatenate([Jr,np.stack([first+j,first+np.minimum(j+1,n-1)],1)],1); We=np.concatenate([Wr*(1-ow)[:,None],np.stack([(1-fr_)*ow,fr_*ow],1)],1)
        if it[:3]=='tie': own(idx['tie_00' if it=='tie0' else 'tieb_00'],(ST[0]-f[:,0])/((ST[0]-ST[-1])/(NT-1)),NT)
        elif it.startswith('strap'): i_=int(it[-1]); own(SB_[i_],(np.abs(f[:,1])-LY)/SG,SN[i_]+1)
        elif it=='loop': own(idx['loop'],0*u,1)
        for h,b in pins: lo=np.where(h>0,3,np.argmin(We,1)); b=np.where(h>0,b,Jn[np.arange(N),lo]); We=We*1.; keep=We[np.arange(N),lo].copy(); h=np.where(h>0,h,keep); q=np.arange(N); We[q,lo]=0; We/=np.maximum(We.sum(1,keepdims=True),1e-9); We*=(1-h)[:,None]; Jn[q,lo]=b; We[q,lo]=h
        # normals of the rolled shape
        if m.n is None: m.normals(1e-4)
        _,inv=np.unique(np.round(m.v/1e-3).astype(np.int64),axis=0,return_inverse=True); inv=inv.ravel(); v2=m.v+d; tr=m.t.astype(int); fn=np.cross(v2[tr[:,1]]-v2[tr[:,0]],v2[tr[:,2]]-v2[tr[:,0]]); acc_=np.zeros((inv.max()+1,3))
        for c_ in range(3): np.add.at(acc_,inv[tr[:,c_]],fn)
        n2=acc_[inv]; l2=np.linalg.norm(n2,axis=1,keepdims=True); n2=np.where(l2>1e-9,n2/np.maximum(l2,1e-9),m.n); dn=np.clip(n2-m.n,-.99,.99)*(1-ow)[:,None]
        if it in('sup','mag','frost','berm'): dn=dn*0
        m.J=Jn.astype(np.uint16); m.Wt=(We/We.sum(1,keepdims=True)).astype(F); m.v=((m.v+np.array(OFF))*mm).astype(F); hb=np.clip((f[:,0]+LX)/(2*LX),0,1)*(NB-1); hat=lambda q:np.maximum(0,1-np.abs(hb-q))[:,None]; m.morph={f'flat_{q:02d}':(d*mm*hat(q)).astype(F) for q in range(NB)}; m.morphn={f'flat_{q:02d}':(dn*hat(q)).astype(F) for q in range(NB)}; return m
    fr.item='frost'; sheetm.item='sheet'; parts=pk+[el]+st+ties+thr; bm.item='berm'; cd.item='berm'; [bind(p) for p in parts+[sheetm,fr,bm,cd]]; full=[p for p in parts if getattr(p,'item',None)=='sup' and (p is pk[0] or getattr(p,'hem',0))]; parts=[p for p in parts if not any(p is k for k in full)]; q=join(parts); qf=join(full); qf.J=np.concatenate([p.J for p in full]); qf.Wt=np.concatenate([p.Wt for p in full]); qf.morph={k:np.concatenate([p.morph[k] for p in full]) for k in full[0].morph}; qf.morphn={k:np.concatenate([p.morphn[k] for p in full]) for k in full[0].morph}; q.J=np.concatenate([p.J for p in parts]); q.Wt=np.concatenate([p.Wt for p in parts]); q.morph={k:np.concatenate([p.morph[k] for p in parts]) for k in parts[0].morph}; q.morphn={k:np.concatenate([p.morphn[k] for p in parts]) for k in parts[0].morph}
    def part(m,vs,ts):
        idx_=np.zeros(len(m.v),bool); idx_[np.unique(m.t[ts])]=True; re_=np.cumsum(idx_)-1; o=Mesh(m.v[idx_],re_[m.t[ts].astype(int)],m.uv[idx_],m.n[idx_]); o.J=m.J[idx_]; o.Wt=m.Wt[idx_]; o.c=None if m.c is None else m.c[idx_]; o.morph={k:v[idx_] for k,v in m.morph.items()}; o.morphn={k:v[idx_] for k,v in m.morphn.items()}; return o
    nA,nB,nT,nU=sheetm.back; tr_=np.arange(len(sheetm.t)); bk=(tr_>=nT)&(tr_<nT+nU); vA=np.r_[np.arange(nA),np.arange(nA+nB,len(sheetm.v))]; front,back=part(sheetm,vA,~bk),part(sheetm,np.arange(nA,nA+nB),bk)
    # soft shade on the snow under the closed bundle; it travels with it and is gone when the cloth lies
    x0s=np.array([h_[0][:,0].min() if len(h_[0]) else 0 for h_ in hs]); x1s=np.array([h_[0][:,0].max() if len(h_[0]) else 1 for h_ in hs]); w0=x1s[0]-x0s[0]; cx=(x0s[0]+x1s[0])/2; qx,qy=np.meshgrid(np.linspace(-w0/2-60,w0/2+118,30),np.linspace(-LY-90,LY+90,64)); dd_=np.hypot(np.maximum(np.maximum(-w0/2+16-qx,qx-w0/2+10),0),np.maximum(np.abs(qy)-LY+12,0)); al=.92*np.exp(-(dd_/36.)**1.15)*sm(116,60,dd_); al[[0,-1]]=0; al[:,[0,-1]]=0
    zs=np.maximum.reduce([cl.ground(qx+cx+dx,qy+dy) for dx,dy in ((0,0),(8,0),(-8,0),(0,8),(0,-8))])+2.2; bs=Mesh(np.stack([qx,qy,zs],-1).reshape(-1,3)*mm,grid(29,63)); bs.normals(1e-6)
    if bs.n[:,2].mean()<0: bs.t=bs.t[:,::-1].copy(); bs.normals(1e-6)
    bs.c=np.concatenate([np.ones((len(bs.v),3)),al.reshape(-1,1)],1); import ground; ns=g.node('bundle_shade',g.mesh('bundle_shade',[(bs,ground.shade(g))]),T=np.array([cx+OFF[0],OFF[1],0])*mm,parent=root); gone=ease(1.45,1.72,T); go_=ease(.26,.52,T); tr=np.stack([(x0s+x1s)/2+OFF[0]+74*go_,0*T+OFF[1],-60*gone-4.5*go_],1)*mm; sc=np.stack([np.clip((x1s-x0s)/w0,.02,1.2)*(1-.98*gone),1+0*T,1+0*T],1)
    sa+=[dict(input=acc,output=g.acc((tr@C.T).astype(F)),interpolation='LINEAR'),dict(input=acc,output=g.acc(np.stack([sc[:,0],sc[:,1],sc[:,2]],1).astype(F)),interpolation='LINEAR')]; ch+=[dict(sampler=len(sa)-2,target=dict(node=ns,path='translation')),dict(sampler=len(sa)-1,target=dict(node=ns,path='scale'))]
    on1=fr.on[fr.t[:,0].astype(int)]==1; frf,fr=part(fr,None,on1),part(fr,None,~on1)      # the snow on the pocket of the suppressor goes with it
    msh=g.mesh('roll_canvas',[(front,m1),(back,m1b),(q,m2),(fr,m3),(bm,loose(g)),(cd,bits_(g))]); node2=g.node('roll_pocket_full',g.mesh('roll_pocket_full',[(qf,m2),(frf,m3)]),parent=nodes['roll_suppressor'],skin=sk); node=g.node('roll_canvas',msh,parent=root,skin=sk); wt=np.stack([1-ease(-.02,.16,T-tlay(np.clip(x,C0,LX))) for x in HB],1); wt[-1]=0; wt[T<.30]=1; sa.append(dict(input=acc,output=g.acc(wt.astype(F).ravel()),interpolation='LINEAR')); ch+=[dict(sampler=len(sa)-1,target=dict(node=k_,path='weights')) for k_ in (node,node2)]; g.d['animations'].append(dict(name='rollOpen',samplers=sa,channels=ch))
    for i,(kind,p,dr,plan) in enumerate(hw):
        dr=np.asarray(dr,float)*[1,1,.25]; dr=dr/np.linalg.norm(dr); _,B,Rb,_,_=J[SB_[i]+SN[i]]; y=-dr if kind=='buckle' else dr; x=np.cross(y,[0,0,1.]); x/=np.linalg.norm(x); z=np.cross(x,y); R=np.stack([x,y,z],1); c=p+dr*(11. if kind=='buckle' else 5.)+np.array([0,0,.6]); g.node(f'roll_{kind}{i+1}',g.mesh('strap_'+kind,[(kits[kind],km)]),T=Rb.T@(c-B)*mm,R=Rb.T@R,parent=nodes[f'strap{i+1}_{SN[i]}'])
