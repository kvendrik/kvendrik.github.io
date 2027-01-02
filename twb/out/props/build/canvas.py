"""Paint of the open canvas (round 3): a photographed weave (Poly Haven Rough Linen, CC0) recoloured to old bleached canvas, dirt that sits where folds and seams hold it, and the light
of the scene worked out for the draped cloth with everything that lies on it, so that folds, pockets and gear throw true soft shade."""
from lib import *
from cloth import LX,LY,RC,SUP,MAG,ROUNDS
from drape_util import flat
B_=__file__.rsplit('/',1)[0]+'/'
_l={}
def linen(h,w,k,scale=1.4,turn=False):
    """h x w px at k px/mm -> (colour factor around 1, height 0..1). scale enlarges the threads"""
    key=(k,scale)
    if key not in _l:
        D=SRC+'cloth/rough_linen_'; n=int(round(270.7*scale*k)); a=np.asarray(Image.open(D+'Diffuse.jpg').convert('RGB').resize((n,n),Image.LANCZOS),F)/255; l=a@np.array([.35,.45,.20],F); l=l/blur(l,n/5.); z=np.asarray(Image.open(D+'Displacement.jpg').convert('L').resize((n,n),Image.LANCZOS),F)/255; z=z-blur(z,n/12.); _l[key]=(l,z/max(z.std(),1e-6))
    l,z=_l[key]; n=len(l); t=lambda a:np.tile(a,(h//n+2,w//n+2))[:h,:w]; return t(l),t(z)
class Light:
    """irradiance of the scene's sky on a point with normal n whose horizon is raised to hz (radians) in every direction"""
    def __init__(s):
        z=np.load(B_+'sky.npz'); s.az,el,L=z['az'],z['el'],z['L']; de=el[1]-el[0]; dw=np.cos(el)*de*(2*np.pi/len(s.az)); s.el=el; s.C=np.cumsum((L*(np.cos(el)*dw)[:,None,None])[::-1],0)[::-1]; s.S=np.cumsum((L*(np.sin(el)*dw)[:,None,None])[::-1],0)[::-1]; s.sun=z['sun']; s.sunc=z['sunc']*np.pi; s.L=L
        s.up=s(np.array([[0,0,1.]]),None)[0]
    def __call__(s,n,hz):
        n=np.asarray(n,float).reshape(-1,3); E=np.zeros((len(n),3)); nz=n[:,2]; hs=-np.pi/2 
        for i,a in enumerate(s.az):
            nh=n[:,0]*np.cos(a)+n[:,1]*np.sin(a); lo=np.arctan2(-nh,np.maximum(nz,1e-4)); lo=np.where(nz<=0,np.where(nh>0,-np.pi/2,np.pi/2),lo); h=lo if hz is None else np.maximum(lo,hz[:,i]); t=np.clip((np.degrees(h)+90),0,178.999); j=t.astype(int); f=(t-j)[:,None]; c=s.C[j,i]*(1-f)+s.C[j+1,i]*f; q=s.S[j,i]*(1-f)+s.S[j+1,i]*f; E+=np.maximum(nh[:,None]*c+nz[:,None]*q,0)
        d=np.clip(n@s.sun,0,None); 
        if hz is not None: i=int(np.arctan2(s.sun[1],s.sun[0])%(2*np.pi)/(2*np.pi)*len(s.az)); e=np.arcsin(s.sun[2]); k=len(s.az); d=d*sum(sm(.16,-.30,hz[:,(i+o)%k]-e)*w for o,w in ((-3,.1),(-2,.15),(-1,.2),(0,.2),(1,.2),(2,.1),(3,.05)))
        return E+d[:,None]*s.sunc
def horizons(z,up,px,az,start=1.5):
    """z: heights of the points on the raster (mm), up: raster of everything that can stand in the way -> (N,len(az)) angles"""
    H,W_=up.shape; o=np.full((H,W_,len(az)),-1.2,F); D=[start*1.24**i for i in range(20)]; P=120; q=np.pad(up,P,'edge'); yy,xx=np.mgrid[0:H,0:W_]
    for i,a in enumerate(az):
        m=np.full((H,W_),-9.,F)
        for d in D:
            dx,dy=np.cos(a)*d/px,np.sin(a)*d/px
            if max(abs(dx),abs(dy))>P-2: break
            i0,j0=int(np.floor(dx)),int(np.floor(dy)); fx,fy=dx-i0,dy-j0; g=lambda a_,b_:q[P+b_:P+b_+H,P+a_:P+a_+W_]; r=(g(i0,j0)*(1-fx)+g(i0+1,j0)*fx)*(1-fy)+(g(i0,j0+1)*(1-fx)+g(i0+1,j0+1)*fx)*fy; m=np.maximum(m,(r-z)/d)
        o[...,i]=np.arctan(m)
    return o
def ratio(L,n,hz,gain,occ=1.):
    """what the painter has to add to the light that the browser works out by itself: the shade of what stands around, and a share `gain` more of the difference between lit and turned-away sides"""
    e0=L(n,None); e=L(n,hz); r=np.nan_to_num((e/np.maximum(e0,1e-3))**occ*(np.maximum(e0,1e-3)/L.up)**gain,nan=.4); l=(r@np.array([.3,.5,.2]))[:,None]; return l+(r-l)*.6
GAIN=1.35
def crumple(H,W_,seed=371,n=100,A=1.35,U=.25):
    """small wrinkles between the big folds (mm on a 1 mm raster): soft unevenness, and single creases of 3 to 13 cm that swing, fade out at both ends and fall off to both sides"""
    r=np.random.default_rng(seed); wn=r.standard_normal((H,W_)).astype(F); N=lambda q:q/q.std(); bp=lambda a,b:N(blur(wn,a)-blur(wn,b)); pa=lambda s,k:sm(-.7,1.2,N(blur(r.standard_normal((H,W_)).astype(F),s)))*k
    z=U*(bp(9.,15.)*pa(45,1.)+.20*bp(5.5,9.)*pa(35,1.)); yy,xx=np.mgrid[0:H,0:W_].astype(F); ang=N(blur(r.standard_normal((H,W_)).astype(F),70))
    for i in range(n):
        cx,cy=r.uniform(-10,W_+10),r.uniform(-10,H+10); th=.9+.9*ang[int(np.clip(cy,0,H-1)),int(np.clip(cx,0,W_-1))]+r.normal(0,.45); L=r.lognormal(3.75,.42)/1.6; dx,dy=xx-cx,yy-cy; m=(np.abs(dx)<L*2.4+20)&(np.abs(dy)<L*2.4+20)
        if not m.any(): continue
        dx,dy=dx[m],dy[m]; s=dx*np.cos(th)+dy*np.sin(th); d=-dx*np.sin(th)+dy*np.cos(th); d=d-L*r.normal(0,.13)*(s/L)**2-L*.05*np.sin(s/L*2.2+r.uniform(0,6)); tp=np.exp(-np.abs(s/L)**2.6); w1,w2=r.uniform(2.2,4.2),r.uniform(5.,13.); w=np.where(d>0,w1,w2)*(.8+.5*np.abs(s/L)); a=A*r.uniform(.35,1.)*(L/30.)**.5*r.choice([1,1,-.55])
        q=np.sqrt((d/w)**2+.10)-.316; z[m]+=(a*tp*(np.exp(-q*1.25)-.18*np.exp(-(d/(3.2*w2))**2))).astype(F)
    return blur(z,1.1).astype(F)
# ---------- the sheet ----------
def bare(r,z,n,L,t,g):
    """rounds, magazine and suppressor are taken out later: the cloth under them gets the light it has without them (a little grubby), the cloth beside them keeps most of the shade"""
    up=np.where((t>1.)&~g,z+t,z); hz=horizons(z+.3,up,1.,L.az,2.); r0=ratio(L,n.reshape(-1,3),hz.reshape(-1,len(L.az)),GAIN,1.25).reshape(r.shape); w=blur(np.pad(g.astype(F),20,'edge'),1.2)[20:-20,20:-20][...,None]; pk=((t>1.)&~g)[...,None]
    near=np.maximum(r,.02)**.85*np.maximum(r0,.02)**.15; return np.where(pk,r,near*(1-w)+r0*np.where(np.abs(np.arange(w.shape[1])-LX+ROUNDS['x0']*-1-2*ROUNDS['dx'])[None,:,None]<72,.50,.86)*w)
def sheet_light(disp,things,gear=None):
    """light on the cloth, 1 mm raster of the plan. things(x,y) = height of pockets, gear and rounds over the cloth"""
    x,y=np.meshgrid(np.arange(-LX,LX+1),np.arange(-LY,LY+1)); d=disp(x.astype(float),y.astype(float)); cr_=crumple(*x.shape)*(1-.55*flat(x.astype(float),y.astype(float),14)); z=d[...,2].astype(F)+cr_; t=things(x.astype(float),y.astype(float)).astype(F); up=np.where(t>1.,z+t,z); gy,gx=np.gradient(z); n=np.stack([-gx,-gy,np.ones_like(gx)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); L=Light(); hz=horizons(z+.3,up,1.,L.az,2.); r=ratio(L,n.reshape(-1,3),hz.reshape(-1,len(L.az)),GAIN,1.25).reshape(z.shape+(3,)); r=r if gear is None else bare(r,z,n,L,t,gear(x.astype(float),y.astype(float))); q=np.pad(r,((8,8),(8,8),(0,0)),'edge').astype(F); r=r*.6+.4*blur(q,1.4)[8:-8,8:-8]; global CRU; CRU=cr_; return r.astype(F),z,up,hz,L
def up_to(a,h,w): return np.stack([np.asarray(Image.fromarray(a[...,i].astype(F)).resize((w,h),Image.BICUBIC),F) for i in range(a.shape[2])],-1) if a.ndim==3 else np.asarray(Image.fromarray(a.astype(F)).resize((w,h),Image.BICUBIC),F)
BASE=np.array([.755,.682,.548],F)          # clean canvas, linear: bleached, gone yellow-grey with wear, as in open3
HEM=15.           # the stitch line runs this far inside the edge (mm); the folded border ends 3.5 mm further in
def grime(b,col,a): c=np.array(col,F); return b*(1-a[...,None]*(1-c))
def slubs(h,w,k,seed):
    """threads that are thicker or lighter than their neighbours: long streaks along warp and weft, what is left of a weave at reading distance"""
    r=np.random.default_rng(seed); p=max(2,int(round(1.35*k))); o=[]
    for turn in (0,1):
        H,W_=(h,w) if not turn else (w,h); n=H//p+2; m=W_//int(26*k)+3; g=r.normal(0,1,(n,m)).astype(F); g=np.asarray(Image.fromarray(g).resize((W_,n),Image.BICUBIC),F); g=np.repeat(g,p,0)[:H]; prof=(np.sin((np.arange(H)%p+.5)/p*np.pi)**.7)[:,None]; g=g*prof; o.append(g if not turn else g.T)
    return o[0],o[1]
def paint_front(SW,SH,PX,disp,things,gear=None):
    """returns colour (sRGB) and height (mm) of the upper side"""
    k=PX; yy,xx=np.mgrid[0:SH,0:SW].astype(F); x=xx/k-LX-6.8; y=LY+3.5-yy/k; e=np.minimum(LX-np.abs(x),LY-np.abs(y)); q=np.maximum(np.abs(x)-(LX-RC),0),np.maximum(np.abs(y)-(LY-RC),0); e=np.where((q[0]>0)&(q[1]>0),RC-np.hypot(*q),e)
    R,Z,up,hz,L=sheet_light(disp,things,gear); H1,W1=Z.shape
    def on(a):   # 1 mm raster of the plan -> texture
        u=np.clip(x+LX,0,W1-1.001); v=np.clip(y+LY,0,H1-1.001); i=u.astype(int); j=v.astype(int); u=u-i; v=v-j
        if a.ndim==3: u,v=u[...,None],v[...,None]
        return (a[j,i]*(1-u)+a[j,i+1]*u)*(1-v)+(a[j+1,i]*(1-u)+a[j+1,i+1]*u)*v
    pad=lambda a,s:blur(np.pad(a,60,'edge'),s)[60:-60,60:-60]
    lig=on(R); th=on(np.maximum(up-Z,0)); near=on(pad((up-Z>2).astype(F),9.)); near2=on(pad((up-Z>2).astype(F),3.)); val=on(np.clip(pad(Z,9)-Z,-6,6)); val2=on(np.clip(pad(Z,3)-Z,-2,2))
    n=lambda sc,b,s,ax=1,ay=1:fbm(SH,SW,sc*k,b,s,ax,ay)
    big,mid,sml,fin,tiny=n(170,1.8,341),n(48,1.6,342),n(17,1.4,343),n(5,1.1,344),n(1.8,.8,345); f0=1-.85*flat(x,y,10); l,wz=linen(SH,SW,k,1.8); wa,we=slubs(SH,SW,k,361)
    cr=creases(SH,SW,k,310,420,f0)*1.0; cre=np.clip(blur(np.abs(cr),.6)*.9,0,1); crv=np.clip(blur(np.maximum(-cr,0),1.2)*1.6,0,1)
    s=np.where(LY-np.abs(y)<LX-np.abs(x),x,y); gate=.35+.65*sm(-1,1,mid); pk=(np.sin(s/2.3+sml*.9+big*1.5)*.5+np.sin(s/4.1+sml+2)*.6)*np.exp(-np.abs(e-HEM)/np.where(e>HEM,8.,6.))*gate; groove=np.exp(-((e-HEM)/1.35)**2); band=sm(HEM+4.4,HEM+3.2,e); pipe=np.exp(-((e-2.6)/2.4)**2); neck=np.exp(-((e-6.6)/1.0)**2)
    # stitches: pairs of holes with a raised thread between them
    ph=(s/6.4)%1.; stitch=groove*sm(.10,.22,ph)*sm(.90,.78,ph); hole=np.exp(-((e-HEM)/1.15)**2)*(np.exp(-((ph-.03)/.11)**2)+np.exp(-((ph-.97)/.11)**2))
    hh=cr+on(CRU)+pk*.95-groove*.75+stitch*.55-hole*.5+1.0*band+.55*pipe-.35*neck+wz*.10+(wa+we)*.055+fin*.05+sml*.12
    b=np.tile(BASE,(SH,SW,1)).astype(F); b*=(1+1.7*(np.clip(l,.6,1.3)-1)+.055*wa+.055*we+.045*fin+.03*tiny)[...,None]; b*=(1+.040*mid+.035*sml+.03*big)[...,None]; b*=np.array([1,1,1],F)+(mid*.014+big*.014)[...,None]*np.array([1,.2,-1.2],F)
    # dirt: brown grime rubbed into the seams, the edges of the pockets and the crests that hands and knees touch; crisp and grainy, broken by the weave
    gr=.55*fin+.35*tiny+.25*(wa+we); w1=sm(-.6,1.3,mid*.7+sml*.6+.5*gr); w2=sm(.1,1.5,big*.7+mid*.5+.5*sml+.4*gr); w3=sm(.4,1.3,sml*.8+gr*.8+.4*mid)
    b=grime(b,(.58,.52,.44),np.clip(sm(.2,1.2,val2)*.45*w1+sm(1.,4.,val)*.30*w1,0,.7)); b=grime(b,(.62,.545,.44),.68*w2*(.40+.60*w3)); b=grime(b,(.50,.42,.315),.58*w3*sm(-.5,1.0,big+.5*mid)); b=grime(b,(.52,.43,.32),.34*sm(.75,1.6,.75*sml+.6*fin+.5*mid+.35*big)*sm(-.6,1.,mid)); b=grime(b,(.50,.42,.32),.55*crv*sm(-.8,1.2,mid+.5*sml)); b=grime(b,(1.08,1.08,1.09),.5*sm(.3,2.2,-val)*sm(-.8,1.,-mid))
    b=grime(b,(.45,.365,.26),.80*np.clip(near*1.7,0,1)*(1-np.clip(near2*1.1-.1,0,1))*sm(-.7,1.1,sml+.6*mid+.5*gr)); b=grime(b,(.42,.35,.26),np.clip(.72*groove*(1-.6*stitch)+.55*neck*sm(-1.,.9,sml+gr)+.45*np.exp(-np.maximum(e-.5,0)/2.0)*sm(-.9,.9,sml+gr)+.55*np.exp(-((e-HEM-5.2)/1.6)**2)*(e>HEM+3.5)+1.0*hole,0,1)*sm(-1.6,.5,mid+.6*sml)); b=grime(b,(.80,.75,.67),.40*band*sm(-.6,1.4,sml+mid+.5*gr))
    for i,(cx,cy,rx,ry,a) in enumerate(((-15,-150,60,34,.55),(128,96,78,46,.40),(318,-92,70,52,.45),(-392,60,38,66,.45),(-70,150,92,38,.42),(240,150,60,40,.36),(392,110,40,60,.40),(-300,185,70,30,.35),(60,8,50,24,.4))):
        d=np.hypot((x-cx)/rx,(y-cy)/ry)+.40*mid+.22*sml+.14*gr; b=grime(b,(.62,.54,.43),a*.60*sm(1.10,.45,d)*(.55+.45*w3)); b=grime(b,(.54,.45,.33),a*.70*np.exp(-((d-1.03)/.05)**2)*sm(-.6,1.,sml))
    sp=specks(SH,SW,2600,1.0,350,elong=3)*sm(-.6,1.1,mid+.5*big+.8*near); b=grime(b,(.32,.26,.19),.8*sp); st=scratches(SH,SW,260,34*k,351,width=(1,2),curve=.8); b=grime(b,(.55,.48,.40),.42*blur(st,.5)*sm(-.5,1,sml)); b*=(1-.10*cre*sm(0,1,-cr))[...,None]; b=grime(b,(1.10,1.09,1.05),.5*stitch)
    # frost breathed on to the threads: on the higher side of folds and along the hem
    fr=np.clip(sm(.65,1.9,.8*fin+.7*sml+.6*mid-.20*val+.8*np.exp(-np.maximum(e,0)/30.)),0,1)*sm(.92,1.10,np.clip(l,.5,1.35)+.10*fin+.03*(wa+we)); b=b*(1-.55*fr[...,None])+np.array([.80,.85,.92],F)*.55*fr[...,None]
    # a hard line of shade under the step of the border and beside the piping
    b*=(1-.34*np.exp(-np.maximum(e-HEM-3.8,0)/1.7)*(e>HEM+3.4)-.16*neck)[...,None]
    b=b*np.clip(lig,.14,1.7); b[th>1.5]*=.6
    return np.clip(b,0,1)**(1/2.2),hh,(R,Z,up,L)
def paint_tile(TILE,TP):
    """the underside: the same weave without folds, tileable"""
    n=int(TILE*TP); D=SRC+'cloth/rough_linen_Diffuse.jpg'; a=np.asarray(Image.open(D).convert('RGB').resize((n,n),Image.LANCZOS),F)/255; l=a@np.array([.35,.45,.20],F); l=l/blur(l,n/5.); f=fbm(n,n,14*TP,1.4,501); g=fbm(n,n,3*TP,1.,502); b=BASE*np.array([1.,.985,.95])*(np.clip(1+1.3*(l-1),.4,1.5)*(1+.05*f+.04*g))[...,None]; b=grime(b,(.55,.48,.40),.35*sm(.2,1.8,f+.5*g)); b=grime(b,(.35,.29,.22),.7*specks(n,n,260,1.4,503,elong=4)); return im8(np.clip(b,0,1)**(1/2.2))
def bil(a,u,v):
    u=np.clip(u,0,a.shape[1]-1.001); v=np.clip(v,0,a.shape[0]-1.001); i=u.astype(int); j=v.astype(int); u=u-i; v=v-j; return (a[j,i]*(1-u)+a[j,i+1]*u)*(1-v)+(a[j+1,i]*(1-u)+a[j+1,i+1]*u)*v
def light_points(p,n,up,L,gain=.95,occ=1.15,start=2.2):
    """the same light for single points (N,3 mm, settled cloth) with normals n; up = raster of the whole scene"""
    hz=np.full((len(p),len(L.az)),-1.2)
    for i,a in enumerate(L.az):
        m=np.full(len(p),-9.)
        for d in [start*1.28**k for k in range(16)]: m=np.maximum(m,(bil(up,p[:,0]+LX+np.cos(a)*d,p[:,1]+LY+np.sin(a)*d)-p[:,2]-.5)/d)
        hz[:,i]=np.arctan(m)
    return ratio(L,n,hz,gain,occ)
def paint_pockets(S2,P2,pockets,up,L,raster):
    """colour (linear) and height of the pocket cloth on sheet 2, and where it is"""
    k=P2; l,wz=linen(S2,S2,k,1.8); n=lambda sc,b,s,ax=1,ay=1:fbm(S2,S2,sc*k,b,s,ax,ay); big,mid,sml,fin,tiny=n(120,1.8,441),n(40,1.6,442),n(13,1.4,443),n(4,1.1,444),n(1.5,.8,445)
    wa,we=slubs(S2,S2,k,461); b=np.tile(BASE*np.array([1.02,1.0,.98]),(S2,S2,1)).astype(F); b*=(1+1.6*(np.clip(l,.6,1.3)-1)+.055*(wa+we)+.05*fin+.022*tiny+.05*mid+.035*sml)[...,None]; hh=wz*.10+(wa+we)*.055+fin*.04+sml*.12; INS=np.zeros((S2,S2),bool); ro=np.full((S2,S2),.93,F)
    for P in pockets:
        U,V_,val=P['fields']; q0,nr=P['geo']; sh=val.shape[:2]; r=light_points(q0.reshape(-1,3).astype(float),nr.reshape(-1,3).astype(float),up,L,.30,.80).reshape(sh+(3,)); q=raster((S2,S2),U,V_,np.concatenate([val,r,np.ones(sh+(1,),F)],-1)); ins=q[...,10]>.5; ds,dt,z,hol,hol2,u,v=[q[...,i] for i in range(7)]; lig=q[...,7:10]; lig=1+(lig-1)*.66; INS|=ins; e=np.where(np.abs(ds-v)<.3,u,v)
        pad=lambda a:np.where(ins,a,0); w1=sm(-.8,1.3,mid*.6+sml*.6+.4*fin); w2=sm(-.1,1.6,sml+.6*mid+.4*fin)
        ph=(np.where(np.abs(ds-v)<.3,u,v)/5.6)%1.; hol_=np.exp(-((ph-.5)/.17)**2); rows=[np.exp(-((ds+o)/1.15)**2) for o in (6.6,2.6)]; groove=np.maximum(*rows)*(.55+.60*hol_); top=np.abs(dt-10.); top2=np.exp(-((dt-10.)/1.)**2)+.0*top
        pk=(np.sin(e/1.7+mid*.9)*.5+np.sin(e/3.1+mid+1)*.5)*np.exp(-np.abs(ds-1)/4.)*.22; pt=(np.sin(u/1.9+mid)*.5+np.sin(u/3.4+mid)*.5)*np.exp(-top/4.5)*.4; cr=np.where(ins,1,0)*P.get('cr',0); hh=np.where(ins,hh+pk+pt-.55*groove-.5*top2+.75*sm(11.9,11.3,dt),hh)
        hv=np.clip(hol/2.2,0,1)*(z>3); hw=np.clip(hol2/7.,0,1); rv=np.clip(-hol/1.8,0,1); c=b
        c=grime(c,(.58,.51,.41),pad(np.clip(.34*hv*w1+.16*hw*w2,0,.6))); c=grime(c,(.42,.35,.27),pad(np.clip(.30*np.exp(-np.abs(ds-.6)/2.6)*w1+.40*groove*w1+.34*top2*w1+.16*np.exp(-np.abs(dt-12.5)/2.5)*w2,0,.7)))
        c=grime(c,(.55,.48,.40),pad(.26*rv*sm(.0,1.3,fin*.7+sml*.7+.4*mid))); c=grime(c,(.52,.46,.38),pad(.30*sm(.2,1.6,mid+.6*sml+.3*fin))); c=grime(c,(.60,.52,.41),pad(.18*sm(12,3,z)*(ds>1)*sm(-.6,1.1,mid+.5*sml))); c=grime(c,(.74,.69,.62),pad(.45*sm(12,2,dt)*sm(-1,1.,mid+sml))); c=c*(1+.10*np.where(ins,np.exp(-((dt-6.)/3.5)**2),0))[...,None]
        d_=np.hypot((u-.12*P['w'])/(.30*P['w']),(v-.62*P['l'])/(.22*P['l']))+.40*mid+.2*sml+.08*fin; c=grime(c,(.52,.44,.34),pad(.45*sm(1.2,.3,d_)+.55*np.exp(-((d_-1.05)/.06)**2)*sm(-.6,1,sml))); c=grime(c,(.50,.41,.30),pad(.40*sm(.45,1.45,.5*mid+.6*sml+.55*fin+.25*(wa+we))*(.35+.65*rv))); c=grime(c,(.46,.37,.27),pad(.30*sm(.9,1.7,.8*sml+.6*fin+.4*mid))); c=grime(c,(.52,.44,.33),pad(.45*np.exp(-np.abs(dt-7.)/6.)*sm(-.4,1.2,mid+.6*sml+.4*fin))); b=np.where(ins[...,None],c*np.clip(lig,.50,1.4),b)
    b=grime(b,(.33,.27,.20),.6*specks(S2,S2,700,1.4,446,elong=3)); return b,hh,ro,INS
