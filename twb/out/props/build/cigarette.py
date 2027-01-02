"""Cigarette (paper / ember / ash, morph 'burn'), the pinched-out stub and the three stubs for the tin.
Axis +y points to the burning end. Origin = where two fingers hold it: 22 mm from the mouth end."""
from lib import *
import bpy
mm=1e-3; Y0=-22; YF=5; YB=50; YE=62; BURN=28; RP=3.93
H,Wd=2048,1024; YT=53.   # sheet covers y -22..53
def jag(u,seed,amp): 
    r=np.random.default_rng(seed); s=0
    for k,a in ((1,.6),(2,.5),(3,.45),(5,.3),(8,.25),(13,.2),(21,.13),(34,.08)): s=s+a*np.sin(2*np.pi*k*u+r.uniform(0,6.28))
    return s*amp
def samp(img,u,v):
    h,w=img.shape; x=(np.asarray(u)%1)*w; y=np.clip(np.asarray(v),0,1)*(h-1.001); x0=x.astype(int); y0=y.astype(int); fx=x-x0; fy=y-y0; x0%=w; x1=(x0+1)%w; y1=y0+1; return (img[y0,x0]*(1-fx)+img[y0,x1]*fx)*(1-fy)+(img[y1,x0]*(1-fx)+img[y1,x1]*fx)*fy
def paint(h,w,y,u,dist,yf,seed,crump=None,damp=1.,pxu=.0241e-3,pxv=.0366e-3,sc=1.):
    """one sheet of tipping paper + white paper. y in mm, dist = mm to the burnt edge (positive = unburnt). returns base, height, rough"""
    n=fbm(h,w,240,1.6,seed); n2=fbm(h,w,40,1.1,seed+1); fib=fbm(h,w,26,.9,seed+2,ax=1,ay=.35); big=fbm(h,w,700,2.,seed+3); ones=np.ones((h,w),F)
    wh=mix(hexc('f1ede4'),hexc('ebe6db'),sm(-1.2,1.8,n)); rings=.5+.5*np.sin(2*np.pi*(y+n*.012)/.62); dash=sm(-.5,1.1,fbm(h,w,60,1.2,seed+4,ax=.5,ay=3)); wh=wh*(1-.055*(sm(.35,.95,rings)*(.35+.65*dash))[...,None]); wh=wh*(1+.012*fib[...,None])
    # dampness: paper goes grey and a little see-through where snow has melted on it
    wet=sm(.75,1.7,n*.8+big*.7)*damp; wh=mix(wh,np.array([.80,.785,.75],F),.12*wet); rim=sm(.55,.8,n*.8+big*.7)*(1-sm(.8,1.1,n*.8+big*.7))*damp; wh=mix(wh,hexc('cfc3ad'),.08*rim)
    tan_=mix(hexc('c4945f'),hexc('b58250'),sm(-1.3,1.6,n)); tan_=tan_*(1+.03*n2[...,None]); q_=(.0241e-3/pxu); sp=np.maximum(specks(h,w,int(150*h*w/2**21/q_/q_*2.0*1.4),7.5*q_,seed+5,elong=1.5),specks(h,w,int(420*h*w/2**21/q_/q_),3.0*q_,seed+15,elong=3)); ed=blur(sp,1.0*q_); tan_=mix(tan_,hexc('ecd8b4'),.72*ed); dk=specks(h,w,int(900*w/1024),1.6,seed+6,elong=2); tan_=mix(tan_,hexc('8f6236'),.35*blur(dk,.8)); tan_=mix(tan_,hexc('9a6c40'),.30*sm(.9,2,big))
    yj=yf+.06*n2; f=(y<yj); tip=np.exp(-((y-yf)/.22)**2)*(y>yf); base=np.where(f[...,None],tan_,wh); base=mix(base,hexc('a89a86'),.45*tip*ones)
    pale=np.exp(-((y-yf+.25)/.16)**2)*f; base=mix(base,hexc('dcb884'),.5*pale*ones)
    # nicotine that crept out of the filter, and what wet gloves leave behind on the paper
    st_=np.exp(-np.maximum(y-yf,0)/np.maximum(2.6+.9*n,1.3))*(~f)*sm(-1.6,.6,n*.7+n2*.4); base=mix(base,hexc('c79a58'),.62*st_*ones); st2=np.exp(-((y-yf-3.4-1.1*n)/.55)**2)*(~f)*sm(-.4,1.,n+.4*big); base=mix(base,hexc('b98f55'),.34*st2*ones)
    grb=sm(.05,1.25,n*.6+n2*.45+.5*big+.35)*np.exp(-np.maximum(y-yf-1.,0)/9.)*(~f)*ones; base=mix(base,hexc('8f8578'),.34*grb*damp); base=mix(base,hexc('7d6f5d'),.30*np.maximum(specks(h,w,int(500*w/1024),2.2,seed+31,elong=2),0)*np.exp(-np.maximum(y-yf,0)/14.)*(~f)*damp); base=mix(base,hexc('86592f'),.34*np.exp(-np.maximum(y-y.min(),0)/4.5)*f*sm(-1.2,.8,n+big))
    # glued seam along the length
    us=(.80 if w>=1024 else .18)+.0012*n; seam=np.exp(-((u-us)/(.0022 if w>=1024 else .005))**2); step=1/(1+np.exp(np.clip(-(u-us)/.0011,-30,30))); shd=np.exp(-np.abs(u-us)/.012)*(u<us); base=mix(base,base*np.array([.62,.60,.57],F),.16*seam*(~f)+.30*seam*f); base=mix(base,base*np.array([.86,.86,.86],F),.16*shd*(~f))
    # heat: straw, brown, black, with a bubbled tar line
    d=dist+.28*n+.10*n2; base=mix(base,hexc('dcc7a0'),.42*(1-sm(.8,3.0*sc,d+.7*n))*(~f)); base=mix(base,hexc('b08850'),.66*(1-sm(.45,1.55*sc,d+.40*n))); base=mix(base,hexc('4a2d18'),.90*(1-sm(.18,.70,d))); base=mix(base,hexc('0d0a09'),.95*(1-sm(-.05,.30,d)))
    ro=np.where(f,.62+.03*n2,.86+.02*n2)-.16*wet*(~f); ch=1-sm(.1,.9,d); ro=ro*(1-ch)+.93*ch
    hh=fib*(.9e-6)*np.where(f,.45,1)+ (sm(.35,.95,rings)*-.7e-6)*(~f)+step*np.where(f,5e-6,6e-6)*np.exp(-np.clip((u-us)/.12,0,9))+np.where(f,26e-6,0)*1.+fbm(h,w,300,2.4,seed+8)*9e-6+fbm(h,w,90,1.8,seed+18,ax=1.6,ay=.7)*7e-6*(~f)-ch*np.abs(n2)*9e-6
    # soft creases from a pocket: thin folds
    cr=blur(scratches(h,w,16 if w>=1024 else 4,300*w/1024,seed+9,ang=.2,spread=.5,width=(1,2),curve=.5),1.4*w/1024); hh=hh-cr*22e-6; base=mix(base,base*np.array([.84,.83,.81],F),np.clip(cr*.9,0,.5))
    dirt=sm(1.1,2.6,big+.5*n2)*(1-ch); base=mix(base,hexc('8d8478'),.10*dirt); 
    return base,hh,ro
_vol={}
def vnoise(p,seed):
    """smooth 3D value noise, about -1..1"""
    if seed not in _vol: _vol[seed]=np.random.default_rng(seed).uniform(-1,1,(32,32,32)).astype(F)
    V=_vol[seed]; i=np.floor(p).astype(int); f=p-i; f=f*f*(3-2*f); o=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1): o=o+V[(i[:,0]+a)%32,(i[:,1]+b)%32,(i[:,2]+c)%32]*np.abs(1-a-f[:,0])*np.abs(1-b-f[:,1])*np.abs(1-c-f[:,2])
    return o
AH,AW=512,1024
def warp(a,dx,dy): # look the picture up at shifted places, tileable
    h,w=a.shape; yy,xx=np.mgrid[0:h,0:w].astype(F); y=yy+dy; x=xx+dx; y0=np.floor(y).astype(int); x0=np.floor(x).astype(int); fy=y-y0; fx=x-x0
    g=lambda p,q:a[p%h,q%w]
    return ((g(y0,x0)*(1-fx)+g(y0,x0+1)*fx)*(1-fy)+(g(y0+1,x0)*(1-fx)+g(y0+1,x0+1)*fx)*fy).astype(F)
def ash_height():
    """crumbled ash, 0..1: fine flaky grains of many sizes, some of them missing, with a few soft cracks. Tiles round the cigarette (24.7 mm) and along it (12.3 mm)"""
    if 'ash' in _vol: return _vol['ash']
    f=lambda s,b,i:fbm(AH,AW,s,b,610+i); o=.30*f(90,2.0,1)+.16*f(30,1.6,2); W1,W2,W3,W4=f(60,1.6,3),f(60,1.6,4),f(14,1.4,5),f(14,1.4,6)
    for (ny,nx),g,s,k in (((15,22),.10,1,15.),((36,44),.20,2,7.),((74,84),.34,3,3.4),((130,160),.32,4,1.7)):
        a,b=worley(AH,AW,ny,nx,620+s); lump=np.sqrt(np.clip(1-(a/.95)**2,0,1))*mix(.55,1.,sm(.0,.4,b-a)); lump=warp(lump,W1*k+W3*k*.55,W2*k+W4*k*.55); o=o+g*lump*sm(-1.5,.4,f(26*2**(1-s)+20,1.4,10+s))
    a,b=worley(AH,AW,5,9,640); cr=warp((b-a).astype(F),W1*22+W3*7,W2*22+W4*7); o=o-.22*sm(.05,.0,cr)*sm(-.1,.9,f(120,1.6,20)); o=o+.05*f(5,.6,21)+.34*fbm(AH,AW,46,1.2,633,ax=.20,ay=2.6)+.16*fbm(AH,AW,18,1.0,634,ax=.25,ay=2.2)      # flakes lie in rings, one paper-thin layer after the other
    lo,hi=np.percentile(o,[.5,99.7]); _vol['ash']=np.clip((o-lo)/(hi-lo),0,1).astype(F); return _vol['ash']
def ash_material(g):
    """matt pale grey ash with charred flecks between the grains. All the fine detail is in the textures, so that it fades with distance and does not flicker"""
    h=ash_height(); f=lambda s,b,i:fbm(AH,AW,s,b,640+i); m=f(40,1.3,1); k=sm(.12,.60,h); b=mix(hexc('8a857d'),mix(hexc('c4bfb6'),hexc('ece8e0'),sm(-1.3,1.4,f(120,1.6,0)*.7+.6*m)),k); fl=sm(.95,1.5,f(9,.9,2)+.45*m+.5*(.5-h)); b=mix(b,hexc('4c4741'),.40*fl); b=b*(1+.04*f(5,.5,3))[...,None]
    return g.material('ash',im8(np.clip(b,0,1)),nrm=im8(normal(h*.20e-3,.0241e-3)),mr=orm(.55+.45*sm(.05,.5,h),np.full((AH,AW),.97,F),0),metal=0.,q=(44,52,60),half=('mr','nrm'))
def ashmesh(y0f,y1,rad,seed,nu=96,nv=44,amp=.34,tip=.9,crumbs=46,dark=0.,taper=.05,vs=1.,rnd=0.):
    """a rod of ash: every ring follows the lumps of ash_height, the end is broken off unevenly. mm"""
    R=np.random.default_rng(seed); H_=ash_height(); U=np.linspace(0,1,nu+1); e=y0f(U); top=y1+jag(U,seed+1,tip*.55)-tip*.4; L=float(np.mean(top-e)); t=np.r_[np.linspace(0,1,nv)]; a=U*2*np.pi; o=R.uniform(0,1); g=sm(0,.10,t)[:,None]
    vv=np.broadcast_to(o+(t[:,None]*L*vs)/12.3,(nv,nu+1)); h=samp(H_,np.broadcast_to(U,(nv,nu+1)),(vv%1)); low=samp(blur(H_,14.),np.broadcast_to(U,(nv,nu+1)),(vv+.37)%1); low=(low-low.mean())/low.std()
    r=rad*(1-taper*t[:,None])+(h-.55)*amp*1.25*(.35+.65*g)+low*.17*g-.50*sm(.90,1.,t)[:,None]-rnd*np.clip((t-.62)/.38,0,1)[:,None]**2.6; y=e+(top-e)*t[:,None]+(h-.5)*.35*sm(.75,1.,t)[:,None]
    V=np.stack([r*np.cos(a),y,-r*np.sin(a)],-1); T=np.stack([np.broadcast_to(U,(nv,nu+1)),vv],-1); m=Mesh(V.reshape(-1,3),grid(nu,nv-1),T.reshape(-1,2)); tt=np.repeat(t,nu+1); hh=h.ravel()
    c0=mix(1.0,.55,sm(.55,1.02,tt+.10*low.ravel()+.35*(.5-hh)))*(1-.62*dark); m.c=np.repeat((c0*(.70+.30*sm(.2,.6,hh)))[:,None],3,1)
    # broken end: a rough cap that sinks in a little
    nr=12; q=np.linspace(1,0,nr)[:,None]; C_=V[-1]; X=C_[None,:,0]*q; Z=C_[None,:,2]*q; uu,ww=(.5+X*.085)%1,(.5+Z*.17)%1; hc=samp(H_,uu,ww); Y=C_[None,:,1]*q+np.mean(C_[:,1])*(1-q)+(hc-.62)*1.1*(1-q**6)-.25*(1-q**2); K=Mesh(np.stack([X,Y,Z],-1).reshape(-1,3),grid(nu,nr-1),np.stack([.5+X*.085,.5+Z*.17],-1).reshape(-1,2)); K.c=np.repeat(((.24+.42*sm(.35,.85,hc))*(1-.5*dark)).reshape(-1,1),3,1)
    ms=[m,K]; import bmesh
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2 if nu>90 else 1,radius=1); iv=np.array([x.co for x in bm.verts]); it=np.array([[x.index for x in f.verts] for f in bm.faces]); bm.free()
    for i in range(crumbs):   # crumbs hanging on at the broken end
        j=R.integers(0,nu); s=R.uniform(.16,.46)*(1 if R.random()>.2 else 1.35); f=np.sqrt(R.random())*.4+.6 if R.random()<.75 else R.random(); p=C_[j]*[f,1,f]+[0,R.uniform(-.25,.12)*1.,0]; n=vnoise(iv*1.9+i*3.1,seed+9)*.45+vnoise(iv*4.+i,seed+8)*.2; v=iv*(1+n)[:,None]*s*np.array([1,R.uniform(.7,1.2),R.uniform(.7,1.1)]); v=v@rot('y',R.uniform(0,6.3)).T@rot('x',R.normal()*.6).T+p; k=Mesh(v,it,np.stack([(iv[:,0]*.09+R.random())%1*.9,iv[:,1]*.10+.5+iv[:,2]*.05],-1)); k.c=np.full((len(v),3),R.choice([.16,.22,.34,.5])*(1-.45*dark)); ms.append(k)
    cs=[k.c for k in ms]
    for k in ms: k.normals(1e-5)
    o=join(ms); o.c=np.concatenate(cs); o.c=(o.c*np.array([1.,.975,.94])).astype(F); return o
def flat_uv(m,s=.25): m.uv=np.stack([m.v[:,0]*s,m.v[:,1]*s],-1).astype(F); return m
KN=(27.,41.)      # places (mm) where it was bent a little in the pocket
def crooked(m):
    """a cigarette out of a trouser pocket is no ruler: two slight kinks in different directions and a long soft bow. The burn morph moves things along the crooked line"""
    def off(y):
        y=np.asarray(y,float); k=lambda c,a,w:a*w*np.log1p(np.exp(np.clip((y-c)/w,-50,50)))      # soft hinge
        return np.stack([k(KN[0]*1.,.050,.9)-k(KN[1]*1.,.075,.9)+.00035*np.maximum(y-20.,0)**2,k(KN[0]*1.,-.020,1.)+k(KN[1]*1.+3,.046,1.2)],1)
    y=m.v[:,1].astype(float)/mm; o0=off(y); v=m.v.astype(float); v[:,0]+=o0[:,0]*mm; v[:,2]+=o0[:,1]*mm; m.v=v.astype(F)
    if getattr(m,'morph',None):
        for k_,d in m.morph.items(): o1=off(y+d[:,1].astype(float)/mm); d=d.astype(float); d[:,0]+=(o1-o0)[:,0]*mm; d[:,2]+=(o1-o0)[:,1]*mm; m.morph[k_]=d.astype(F)
    return m
LAMP=(56.,4.)      # opening.js holds the small light of the ember here: this far along, and this far beside the middle line (+z). It nearly touches the paper, so its orange would lie on it like paint
def shy(m,kind):
    """turns the normals on the side of that light a little away from it, so that only a breath of its orange stays. v, n in mm / units, before crooked()"""
    v=m.v.astype(float); k=1. if np.abs(v).max()>1 else 1e3; v=v*k; n=m.n.astype(float); az=np.arctan2(v[:,0]+.8,v[:,2]); w=sm(1.75,.75,np.abs(az))[:,None]; dy=v[:,1]-LAMP[0]
    if kind=='paper': t=n+np.array([0,-1.,0])*(.30*sm(12,30,v[:,1]))[:,None]
    else: t=n*.30+np.array([0,1.,0])*np.tanh(dy/.5)[:,None]; w=w*(.88 if kind=='ash' else .80)*sm(-9.,-7.,dy)[:,None]
    n=n*(1-w)+t*w; m.n=(n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)).astype(F); return m
def build_cigarette(g):
    u=(np.arange(Wd)+.5)[None]/Wd; v=(np.arange(H)+.5)[:,None]/H; y=Y0+(YT-Y0)*v; edge=lambda q:YB+jag(q,41,1.05)
    dist=edge(u)-y; ye=1.4; base,hh,ro=paint(H,Wd,y,u,dist,YF,100)
    # filter end is a separate small round patch in the unused strip? the sheet beyond the burn line is unused: fibres live there
    mat=g.material('cig_paper',im8(base),nrm=im8(normal(hh,.0241e-3,.0366e-3)),mr=orm(1,ro,0,(H,Wd)),metal=0,q=(80,80,70)); g.d['materials'][mat]['pbrMetallicRoughness']['metallicFactor']=0.
    seg=64; ys=np.r_[np.linspace(Y0,YF-.02,14),YF+.02,np.linspace(YF+1.5,YB-6.8,24),YB-5.5,YB-4.2,YB-3]; U=np.linspace(0,1,seg+1); wob=fbm(256,256,120,2.,77); low=fbm(256,256,256,2.4,78)
    def rad(yy,uu): 
        vv=(yy-Y0)/(YE-Y0); r=RP+np.where(yy<YF,.045,0)+.028*samp(wob,uu,vv)+.03*samp(low,uu,vv)+np.where(yy>YF,.045*samp(wob,uu,vv)+.05*samp(low,uu*1.,vv),0); pin=np.exp(-((yy-(YF+4))/7)**2)*.17*np.cos(4*np.pi*(uu-.1))-.30*np.exp(-((yy-KN[0])/1.5)**2)*np.exp(-(((uu-.80+.5)%1.-.5)/.10)**2)-.22*np.exp(-((yy-KN[1])/1.2)**2)*np.exp(-(((uu-.30+.5)%1.-.5)/.09)**2); return r+pin
    def place(r,yy,uu): 
        a=uu*2*np.pi; bend=.0011*np.maximum(0,yy-YF)**1.75*.18; return np.stack([r*np.cos(a),yy,-r*np.sin(a)+bend*0],-1)*mm
    rows=[];uv=[];mo=[]
    e=edge(U); tail=[YB-3+t*(e-YB+3) for t in (.35,.6,.8,.92,1.)]; rowsy=[np.full(seg+1,q) for q in ys]+tail
    def burn(yy,uu): # paper before the final burn line stays; the rest closes up behind the moving char zone
        lim=YB-6.8-BURN; return np.where(yy>=YB-6.8-1e-4,-BURN,np.where(yy>lim,lim-yy,0.))
    for q in rowsy: r=rad(q,U); r=r+.05*np.exp(-np.clip(e-q,0,9)/.4)*jag(U,55,1.); rows.append(place(r,q,U)); uv.append(np.stack([U,(q-Y0)/(YT-Y0)],-1)); mo.append(burn(q,U))
    q=e; 
    for dr,dq in ((-.10,-.03),(-.16,-1.4)): rows.append(place(rad(q,U)+dr,q+dq,U)); uv.append(np.stack([U,(q+dq*.2-Y0)/(YT-Y0)],-1)); mo.append(burn(q,U)) # paper thickness and inside
    k=len(rows); m=Mesh(np.array(rows),grid(seg,k-1),np.array(uv).reshape(-1,2)).normals(1e-7); M=np.array(mo).reshape(-1); d=np.zeros_like(m.v); d[:,1]=M*mm
    # rolled mouth edge and fibre face
    fe=build_filter_end(rad(np.full(seg+1,Y0),U),U,Y0); m.morph={'burn':d.astype(F)}; fe.morph={'burn':np.zeros_like(fe.v)}
    shy(m,'paper'); crooked(m); crooked(fe); n=g.node('cigarette'); g.node('paper',g.mesh('cig_paper',[(m,mat),(fe,filter_material(g))]),parent=n)
    # ember: a coal just under the paper edge, glowing at the burn line and breaking up into cracks under the ash
    h=512; w=1024; uu=(np.arange(w)+.5)[None]/w; vv=(np.arange(h)+.5)[:,None]/h; z0,z1=-2.5,8.0; dz=z0+(z1-z0)*vv; n1=fbm(h,w,70,1.3,201); n2=fbm(h,w,22,1.,202); n3=fbm(h,w,150,1.8,203)
    lum=np.asarray(Image.fromarray(ash_height()).resize((w,h),Image.BICUBIC),F); lum=np.roll(lum,211,1); ar=fbm(h,w,430,2.2,204,ay=6.); wd=1.15+.62*np.clip(ar+.35*n3,-1.0,1.7)+.30*n1; q=(dz-.05)/np.maximum(wd,.25); body=sm(-.55,.10,dz)*(1-sm(.35,1.5,q+.22*n2+.15*n3))
    grain=.38+.62*sm(.20,.75,lum); hot=sm(.35,1.5,n1*.55+n2*.45+.60*ar)*np.exp(-((q-.30)/.42)**2); heat=np.clip(body*grain*(.50+.10*n3)+.85*hot*mix(.6,1.,lum),0,1.3); halo=np.exp(-((dz-.9)/1.7)**2)*.10*(1-.6*sm(.3,.8,lum))
    ashy=np.clip(sm(.55,1.5,q+.35*n1+.25*n3)*1.0+.30*sm(.6,1.6,n2+n3*.4),0,1)*sm(.0,.7,dz); gap=sm(-.55,-1.25,ar*.7+n1*.5+.4*n2); heat=heat*(1-.86*ashy)*(1-.85*gap)
    c0=.42+.26*ar+.16*n1; ring=np.exp(-((dz-c0)/(.30+.10*n3))**2)*mix(.35,1.,sm(-.9,.7,n1*.6+n2*.4+.5*ar))*mix(.55,1.,sm(.15,.6,lum))
    crk=sm(.46,.20,lum)*np.exp(-np.maximum(dz-c0,0)/.95)*sm(-.15,.15,dz-c0)*sm(-.6,.9,n3+.5*n2); heat=np.clip(ring+.55*crk,0,1.2); ashy=np.clip(sm(.05,.75,dz-c0+.18*n2)*(1-.55*crk),0,1)
    halo=np.exp(-np.maximum(np.abs(dz-c0)-.2,0)/.45)*.05; em=np.stack([np.clip(heat,0,1)**1.3*.95+halo,np.clip((heat-.10)/.95,0,1.1)**1.8*.50+halo*.10,np.clip((heat-.55)/.7,0,1)**2*.15],-1); bc=mix(np.array([.085,.062,.055],F),mix(hexc('8c867d'),hexc('e2ddd4'),sm(.2,.7,lum)),ashy)*np.ones((h,w,1),F)
    me=g.material('ember',im8(bc),nrm=im8(normal(lum*2.4e-4+n2*.8e-5,.0241e-3,(z1-z0)*mm/h)).resize((512,256),Image.BOX),rough=.95,q=(46,60,60),emis=im8(em),ecol=(1,1,1),estr=2.4)
    rr=[];uv=[];V=np.linspace(0,1,40)
    for q in V: yy=e+z0+(z1-z0)*q; r=3.60+.30*(samp(lum,U,np.full_like(U,q))-.5)*sm(.2,.4,q)+.05*samp(n1,U,np.full_like(U,q))*sm(.2,.4,q)-.55*sm(.36,.50,q)-.4*sm(.8,1,q); rr.append(place(r,yy,U)); uv.append(np.stack([U,np.full_like(U,q)],-1))
    m=Mesh(np.array(rr),grid(seg,39),np.array(uv).reshape(-1,2)).normals(1e-7); d=np.zeros_like(m.v); d[:,1]=-BURN*mm; m.morph={'burn':d}; shy(m,'ember'); crooked(m); g.node('ember',g.mesh('cig_ember',[(m,me)]),parent=n)
    # ash
    lo=lambda q:YB+jag(q,41,1.05)+1.25+jag(q,61,.9); a=ashmesh(lo,YE-.6,3.50,7,vs=.82,amp=.24,tip=.8,crumbs=16,taper=.07,rnd=1.15); h_=np.clip((a.v[:,1]-YB)/(YE-YB),0,1.1); warm=.35*(1-sm(.04,.16,h_)); a.c=mix(a.c,a.c*np.array([1.25,.72,.55]),warm[:,None]).astype(F); an_=np.arctan2(a.v[:,0],a.v[:,2]); pt=np.exp(-(an_/1.25)**2)*sm(.12,.30,h_); a.c=(a.c*(1-pt[:,None]*np.array([.16,.08,.02]))).astype(F)      # the small light of the ember in opening.js stands right over this side; less red here keeps the ash grey
    shy(a,'ash')
    grow=1.5; d=np.zeros_like(a.v); d[:,1]=-BURN+np.maximum(0,a.v[:,1]-YB-1.5)*(grow-1); d[:,0]=.30*(h_**2); d[:,2]=-.8*h_**2; a.morph={'burn':(d*mm).astype(F)}; a.v=a.v*F(mm); crooked(a); g.node('ash',g.mesh('cig_ash',[(a,ash_material(g))]),parent=n)
    return n
def filter_material(g):
    s=256; yy,xx=np.mgrid[0:s,0:s]/s-.5; r=np.hypot(xx,yy)*2; n=fbm(s,s,20,1.2,301); f=fbm(s,s,5,.7,302); b=mix(hexc('fbf0dc'),hexc('ece0c8'),sm(-1,1.6,n)); b=b*(1+.05*f[...,None]); b=mix(b,hexc('c9a877'),.55*sm(.15,1.3,n+.6-r*1.2)); b=mix(b,hexc('b98146'),sm(.95,.985,r)); h=f*14e-6+n*22e-6
    return g.material('filter',im8(b),nrm=im8(normal(h,8.*mm/s)),rough=.93)
def build_filter_end(r,U,y):
    R=[1,.985,.93,.88,.55,0]; dy=[0,-.03,.02,.16,.22,.16]; a=U*2*np.pi; V=[];T=[]
    for q,d in zip(R,dy): V.append(np.stack([r*q*np.cos(a),np.full_like(a,y+d),-r*q*np.sin(a)],-1)*mm); T.append(np.stack([.5+.495*q*np.cos(a),.5+.495*q*np.sin(a)],-1))
    return Mesh(np.array(V),grid(len(U)-1,len(R)-1,True),np.array(T).reshape(-1,2)).normals(1e-7)
def stubs(g):
    """four stubs on one sheet: 0 = the one he puts out, 1..3 = old ones in the tin. Returns [(Mesh list with materials)]"""
    if getattr(g,'_st',None): return g._st
    P=[dict(fl=21.,L=35.6,ash=7.0,bend=.12,at=25.5,cr=.42,seed=500,jg=.55,sc=1.5,dark=0.),dict(fl=22.,L=37.5,ash=1.6,bend=-.05,at=30,cr=.85,seed=520,jg=.9,sc=.8,dark=.75),dict(fl=22,L=38.5,ash=3.0,bend=-.52,at=27.2,cr=1.0,seed=540,jg=.7,sc=.7,dark=.9),dict(fl=22.5,L=34.5,ash=1.2,bend=.10,at=26,cr=1.05,seed=560,jg=1.5,sc=.9,dark=.8)]
    HH,WW=1024,512; B=[];N=[];O=[];ms=[]
    for i,p in enumerate(P):
        u=(np.arange(WW)+.5)[None]/WW; v=(np.arange(HH)+.5)[:,None]/HH; YTs=42.; y=YTs*v; ed=lambda q:p['L']-p['ash']+jag(q,p['seed'],p['jg']); b,h,ro=paint(HH,WW,y,u,ed(u)-y,p['fl'],p['seed'],damp=.5,pxu=.0482e-3,pxv=.041e-3,sc=p['sc'])
        # crumpling: sharp ridges, strongest on the white paper
        c1=fbm(HH,WW,150,1.9,p['seed']+20,ax=1.3); c2=fbm(HH,WW,60,1.7,p['seed']+21); rid=-np.abs(c1)*.75-np.abs(c2)*.3; am=mix(1.0 if i else .55,1.,sm(p['fl']-4,p['fl']+1.5,y))*sm(0,3,y)*p['cr']; fold=(creases(HH,WW,6.,p['seed']+40,16 if i else 5,vert=.30)+.9*creases(HH,WW,11,p['seed']+41,9 if i else 3,vert=.45)+(1.25*creases(HH,WW,19,p['seed']+42,9,vert=.12) if i else 0))*am; cs=rid*am*mix(.30,.8,sm(p['fl']-1,p['fl']+2,y))
        line=np.exp(-(c1/.10)**2)*am; b=mix(b,b*np.array([.72,.69,.65],F),.25*np.clip(line,0,1)*np.ones((HH,WW))); b=mix(b,b*np.array([.60,.55,.50],F),np.clip(blur(np.maximum(-fold,0),.8)*2.2,0,.66)); b=mix(b,np.minimum(1,b*1.18+.04),np.clip(blur(np.maximum(fold,0),.5)*.8,0,.5)); grime=sm(.3,2,fbm(HH,WW,200,1.7,p['seed']+30)+.4*c2)*(1 if i else .5); b=mix(b,hexc('8a7b68'),.16*grime)
        if i: b=b*np.array([.95,.93,.90],F)
        B.append(b); O.append(np.stack([np.ones((HH,WW)),ro,np.zeros((HH,WW))],-1)); N.append(normal(h*1.+cs*32e-6+fold*(.42e-3 if i else .13e-3),.0482e-3,YTs*mm/HH,wrap=False))
        seg=76 if i==0 else 60; csg=blur(cs,5.)+blur(fold,2.5)*.9; U=np.linspace(0,1,seg+1); e=ed(U); ys=np.r_[np.linspace(0,p['fl']-.02,48),np.linspace(p['fl']+.03,p['L']-p['ash']-3.2,max(6,int((p['L']-p['ash']-3.2-p['fl'])/.34)))]; R=[];T=[]
        rowsy=[np.full(seg+1,q) for q in ys]+[p['L']-p['ash']-3.2+t*(e-p['L']+p['ash']+3.2) for t in np.linspace(.12,1,10)]
        def shape(q,uu,dr=0):
            w_=.55 if abs(p['bend'])>.4 else 1.4; a=uu*2*np.pi; t=mix(.45 if i else .15,1,sm(p['fl']-6,p['L']-4,q)); sq=1-(.10+.36*p['cr']*.5)*t; vv=q/YTs; r=RP+np.where(q<p['fl'],.05,0)+dr+(samp(csg,uu,vv)+.55*p['cr']*mix(.6,1,sm(p['fl']-4,p['fl']+1.5,q)))*.42; ph=p['seed']*1.; x=r*np.cos(a)*(1+.10*t); z=r*np.sin(a)*sq
            c,s=np.cos(ph*.7*0+t*.5*p['cr']),np.sin(t*.5*p['cr']); x,z=x*c-z*s,x*s+z*c
            # bend: hinge around y=at over 2.5 mm, pinching the paper on the inside of the bend
            k=p['bend']*sm(p['at']-w_,p['at']+w_,q); s1=np.maximum(0,q-p['at']); hin=np.exp(-((q-p['at'])/1.1)**2)*min(1,abs(p['bend'])*1.6); z=z*(1-.38*hin); X=x+np.sin(k)*s1; Yy=np.minimum(q,p['at'])+np.cos(k)*s1-np.sin(k)*x*sm(p['at']-w_,p['at']+w_,q); return np.stack([X,Yy,-z],-1)
        for q in rowsy: R.append(shape(q,U)); T.append(np.stack([(i+.004+.992*U)/4,q/YTs],-1))
        for dr,dq in ((-.09,-.02),(-.14,-1.6)): R.append(shape(e+dq,U,dr)); T.append(np.stack([(i+.004+.992*U)/4,(e+dq*.15)/YTs],-1))
        m=Mesh(np.array(R)*mm,grid(seg,len(R)-1),np.array(T).reshape(-1,2)).normals(1e-7); fe=build_filter_end(np.full(seg+1,RP+.05+.18*p['cr']*.42),U,0)
        L=p['L']; dead=i>0; A=ashmesh(lambda q:ed(q)-1.3,L,3.15 if dead else 3.45,p['seed']+3,nu=64,nv=16 if dead else 30,tip=1.1 if dead else 1.,crumbs=14 if dead else 40,dark=p['dark'],amp=.42,taper=.12 if dead else .03); q_=np.hypot(A.v[:,0],A.v[:,2]); an=(np.arctan2(-A.v[:,2],A.v[:,0])/(2*np.pi))%1; s=shape(A.v[:,1],an,0); c=shape(A.v[:,1],np.zeros(len(q_)),0); c2=shape(A.v[:,1],np.full(len(q_),.5),0); ctr=(c+c2)/2; A.v=((ctr+(s-ctr)*(q_/3.95)[:,None])*mm).astype(F); col=A.c; A.normals(1e-7); A.c=col
        ms.append([m,fe,A])
    base=np.concatenate(B,1); 
    mat=g.material('stub_paper',im8(base),nrm=im8(np.concatenate(N,1)),mr=im8(np.concatenate(O,1)),q=(66,58,60),half=('mr',)); g.d['materials'][mat]['pbrMetallicRoughness']['metallicFactor']=0.
    g._st=[[(a,mat),(b,filter_material(g)),(c,ash_material(g))] for a,b,c in ms]; return g._st
def add_cigarette(g): build_cigarette(g)
def add_stub(g):
    p=stubs(g)[0]
    for m,_ in p: m.v=m.v-np.array([0,.013,0],F)
    g.node('stub',g.mesh('stub',p))
