"""Small hinged tin, 88 x 60 x 22 mm. Origin = middle of the underside (in the palm). x right, hinge at the far side (+y).
Node 'lid' turns round x: identity = closed, the file stands open at 112 degrees. The three old stubs are nodes tin_stub1..3."""
from lib import *
import cigarette as cg
mm=1e-3; LX,LY,R0=44.,30.,13.; HB=18.; S=2048; PX=11.; PS=7.
def outline(off,n=10):
    """rounded rectangle pulled in by off mm: points, outward normals, running length (fixed parameter from the outer line)"""
    r=max(R0-off,.4); cx,cy=LX-off-r,LY-off-r; P=[];N=[]
    for k,(sx,sy) in enumerate(((1,-1),(1,1),(-1,1),(-1,-1))):
        for a in np.linspace(-np.pi/2+k*np.pi/2,k*np.pi/2,n): N.append((np.cos(a),np.sin(a))); P.append((sx*cx+r*np.cos(a),sy*cy+r*np.sin(a)))
    # start in the middle of the hinge side? start in the middle of the front, so that the seam is hidden there at the bottom
    return np.array(P),np.array(N)
P0,_=outline(0); PER=None
def ringpts(off,sub=6):
    P,N=outline(off); P=np.r_[P,P[:1]]; N=np.r_[N,N[:1]]; n=10; o=[];q=[]
    for i in range(len(P)-1):
        long_=(i%n==n-1); m=(sub*2 if (i//n)%2==1 or i//n==3 else sub) if long_ else 1
        for t in np.linspace(0,1,m,endpoint=False): o.append(P[i]*(1-t)+P[i+1]*t); w=N[i]*(1-t)+N[i+1]*t; q.append(w/np.linalg.norm(w))
    return np.array(o+[o[0]]),np.array(q+[q[0]])
def sweep(prof,isl):
    """prof rows (inset mm, z mm); isl = ('strip',row0px) or ('plane',cx,cy,flip)"""
    V=[];U=[]; P,_=ringpts(0); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; d=np.r_[0,np.cumsum(np.hypot(*np.diff(np.array(prof),axis=0).T))]
    for (o,z),dd in zip(prof,d):
        P,_=ringpts(o); V.append(np.c_[P,np.full(len(P),z)])
        if isl[0]=='strip': U.append(np.c_[(20+L*PS)/S,np.full(len(P),(isl[1]+dd*PS)/S)])
        else: U.append(np.c_[(isl[1]+P[:,0]*PX*isl[3])/S,(isl[2]-P[:,1]*PX)/S])
    n=len(V[0])-1; return Mesh(np.concatenate(V)*mm,grid(n,len(prof)-1),np.concatenate(U))
def plate(off,z,isl,up,sag=0,nr=9):
    """flat bottom made of shrinking rings"""
    t=np.linspace(0,1,nr); P,_=ringpts(off); V=[];U=[]
    for q in t: X=P*(1-q); V.append(np.c_[X,np.full(len(P),z+sag*(1-(1-q)**2))]); U.append(np.c_[(isl[1]+X[:,0]*PX*isl[3])/S,(isl[2]-X[:,1]*PX)/S])
    return Mesh(np.concatenate(V)*mm,grid(len(P)-1,nr-1,not up),np.concatenate(U))
I=dict(floor=('plane',495,340,1),lidin=('plane',1500,340,1),under=('plane',495,1020,-1),lidout=('plane',1500,1020,1),bo=('strip',1390),bi=('strip',1560),lo=('strip',1730),li=('strip',1810),rim=('strip',1890),lrim=('strip',1930))
def parts():
    arc=lambda cx,cz,r,a0,a1,n:[(cx+r*np.cos(a),cz+r*np.sin(a)) for a in np.linspace(np.radians(a0),np.radians(a1),n)]
    # base: outer wall from the underside up to the rolled rim, over it, and down the inside. inset grows inward
    outw=[(4.2,0),(2.2,0)]+[(2.2-2.0*np.sin(a),2.0-2.0*np.cos(a)) for a in np.linspace(.3,np.pi/2,5)]+[(.2,HB-1.9),(.40,HB-1.2)]
    rim=[(.40,HB-1.2)]+[(.40-.52*np.cos(a),HB-.52+.52*np.sin(a)) for a in np.linspace(-.9,np.pi+.1,10)]+[(.90,HB-1.15)]
    inn=[(.90,HB-1.15),(.75,HB-2.0),(.75,3.2)]+[(.75+2.2*(1-np.cos(a)),3.0-2.2*np.sin(a)) for a in np.linspace(.25,np.pi/2,5)]+[(4.6,.95),(5.4,1.35),(6.4,1.35)]
    base=[sweep(outw[2:],I['bo']),sweep(outw[:3],I['under']),plate(4.2,0,I['under'],False,.25),sweep(rim,I['rim']),sweep(inn[:-3],I['bi']),sweep(inn[-4:],I['floor']),plate(6.4,1.35,I['floor'],True,-.12)]
    # lid (closed pose, z measured from its own rim): cap 7 mm deep that drops over the base by 5.5 mm
    T=22.; b=T-6.6
    lout=[(-.75,b+1.5),(-.95,b+2.2),(-.95,T-2.2)]+[(-.95+2.0*(1-np.cos(a)),T-2.2+2.0*np.sin(a)) for a in np.linspace(.3,np.pi/2,5)]+[(3.6,T-.2),(4.6,T+.25)]
    lrim=[(-.25,b+1.6)]+[(-.72+.44*np.cos(a),b+.44+.44*np.sin(a)) for a in np.linspace(.7,-np.pi-.6,9)]+[(-.75,b+1.5)]
    lin=[(4.9,T-.05),(4.0,T-.5),(1.7,T-.5)]+[(-.45+2.1*(1-np.sin(a)),T-2.6+2.1*np.cos(a)) for a in np.linspace(.2,np.pi/2,5)]+[(-.45,b+2.3),(-.25,b+1.6)]
    lid=[sweep(lout[:-2],I['lo']),sweep(lout[-3:],I['lidout']),plate(4.6,T+.25,I['lidout'],True,.35),sweep(lrim,I['lrim']),sweep(lin[2:],I['li']),sweep(lin[:3],I['lidin']),plate(4.9,T-.05,I['lidin'],False,.35)]
    # hinge tabs: a little folded frame on the inside of the back wall with two bars, and the tongue of the lid curling over the rim
    def box(c,h,r=.18,uvc=(1000/S,1985/S)):
        c=np.array(c,float); h=np.array(h,float); q=[];
        for s in np.ndindex(2,2,2): q.append(c+(np.array(s)*2-1)*h)
        f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]; V=[];T=[]
        for a in f: i=len(V); V+=[q[j] for j in a]; T+=[(i,i+1,i+2),(i,i+2,i+3)]
        V=np.array(V); return Mesh(V*mm,T,np.c_[uvc[0]+(V[:,0]+V[:,1]*.3)*.004,uvc[1]+(V[:,2])*.0006])
    # two cut slots in the back wall: dark openings with folded lips above and below and a bar across
    hin=[]; dark=(300/S,2012/S)
    def roll_(c,hx,ry,rz,n=12):
        """a lip of sheet metal rolled round: a small rod with closed, rounded ends"""
        xs=np.array([-1,-.985,-.95,-.90,.90,.95,.985,1.])*hx; k=np.array([.0,.55,.88,1.,1.,.88,.55,.0]); a=np.linspace(0,2*np.pi,n+1); V=np.array([[(c[0]+x_,c[1]+ry*k_*np.cos(t),c[2]+rz*k_*np.sin(t)) for t in a] for x_,k_ in zip(xs,k)]); U=np.stack([np.broadcast_to(1000/S+(xs[:,None])*.004,V.shape[:2]),np.broadcast_to(1985/S+(a[None]/(2*np.pi)-.5)*.004,V.shape[:2])],-1); q=Mesh(V.reshape(-1,3)*mm,grid(n,len(xs)-1),U.reshape(-1,2)); q.normals(1e-7)
        if ((q.n*(q.v/mm-np.array(c)))[:,1:].sum(1)).mean()<0: q.t=q.t[:,::-1].copy()
        return q
    for x in (-22.,22.):      # two rolled knuckles, one over the other, a narrow slot between them, and the lip under it
        y=LY-.80; hin.append(box((x,y,HB-3.0),(4.6,.02,1.05),uvc=dark))
        for dz,ry,rz,hx in ((HB-1.75,.62,.60,5.4),(HB-3.15,.55,.50,5.0),(HB-4.35,.34,.36,5.3)): hin.append(roll_((x,y-.10,dz),hx,ry,rz))
    lt=[]
    for x in (-22.,22.):
        path=np.array([(0,LY+1.0,b+1.9),(0,LY+1.15,b+.7),(0,LY+.6,b-.35),(0,LY-.4,b-.3),(0,LY-1.0,b+.4)]) ; path=smooth_path(path,9); V=[];U=[]
        for p in path: V+=[(x-5.6,p[1],p[2]),(x+5.6,p[1],p[2])]; U+=[(940/S,1985/S),(1060/S,1990/S)]
        q=Mesh(np.array(V)*mm,grid(1,8),np.array(U)); lt+=[q,Mesh(q.v.copy(),q.t[:,::-1].copy(),q.uv.copy())]
    for m in base+lid+hin+lt: m.normals()
    return base+hin,lid+lt,b
def signs(ms):
    """make every sheet face outward: compare with the direction the maker intended (vertex order of sweep differs with the profile direction)"""
    return ms
def sheet():
    h=S; n1=fbm(h,h,160,1.6,1); n2=fbm(h,h,34,1.1,2); n3=fbm(h,h,420,1.9,3); n0=fbm(h,h,12,.6,4); sp=fbm(h,h,70,1.4,5,ax=.35,ay=1.)
    yy,xx=np.mgrid[0:h,0:h].astype(F); fine=fbm(h,h,30,.8,7,ax=.12,ay=1.)      # rolling marks of the sheet metal
    tar=sm(-.9,1.5,n3*.7+n1*.55+.2*n2); base=mix(hexc('dcdad6'),hexc('bdb9b2'),tar*.10)*np.ones((h,h,1),F)*(1+.030*fine+.010*n2)[...,None]     # bright tinplate with dull, slightly darker clouds where hands and damp took the shine
    ro=.21+.05*tar+.010*n2+.022*fine; me=np.full((h,h),.98,F); hh=fbm(h,h,300,2.6,6)*52e-6+fbm(h,h,90,2.2,8)*7e-6+fine*.3e-6; ao=np.ones((h,h),F)
    def ed(i): # mm from the edge of a flat island
        _,cx,cy,f=i; x=np.abs((xx-cx)/PX); y=np.abs((yy-cy)/PX); qx=x-(LX-R0); qy=y-(LY-R0); return R0-np.where((qx>0)&(qy>0),np.hypot(np.maximum(qx,0),np.maximum(qy,0)),np.maximum(qx,qy)),(np.maximum(x/(LX+4),y/(LY+4))<1)
    def paint(m,c,a):
        nonlocal base; base=mix(base,c,np.clip(m*a,0,1))
    grime=hexc('5a4b3a'); soot=hexc('1b1714'); loc=lambda k:((xx-I[k][1])/PX*I[k][3],-(yy-I[k][2])/PX)
    def rust(m,k): # brown bloom that eats through the tin
        nonlocal base,ro,me,hh; w=np.clip(m,0,1)*sm(-.2,.9,n2*.7+n1*.6+.4*n0); paint(w,hexc('5c3c22'),.80*k); paint(w*sm(.3,1.3,n0+n2),hexc('2e1d12'),.7*k); ro=ro+.45*w*k; me=me-.75*w*k; hh=hh+w*n0*5e-6
    # inside of the lid: bare tinplate. One smoky smear, one dull cloud, one dent, a few specks; dirt only in two corners
    # what thin bright sheet shows of the world round it: a broad soft light, the dark of the valley and of the glove, both stretched along the way the sheet was rolled. The sky of the scene is too even to give this by itself
    def sheen(k,ax_,lo,hi,sd):
        nonlocal base; d,M=ed(I[k]); X,Y=loc(k); w=fbm(h,h,900,2.6,sd,ax=.6,ay=1.3); u=(X*np.cos(ax_)+Y*np.sin(ax_))/44.; f=.5+.46*np.sin(u*2.1+.22*w+.6)+.05*w+.05*np.sin(u*6.+.6*w+sd); f=np.clip(f,0,1); base=np.where(M[...,None],base*(lo+(hi-lo)*f)[...,None],base)
    sheen('lidin',-.9,.74,1.24,207); sheen('floor',2.3,.60,.98,202); sheen('lidout',.7,.66,1.12,203); sheen('under',.8,.66,1.12,204)
    d,M=ed(I['lidin']); X,Y=loc('lidin'); q=np.hypot((X-5)/4.2,(Y+12)/7.8)+.17*n1+.07*n2+.03*n0; f=sm(1.02,.90,q)*M; paint(f,hexc('68645d'),.46+.0*q); paint(f*sm(-.2,1.2,n2+.5*n0),hexc('3d372f'),.38); ro+=.22*f; me-=.12*f; r_=np.exp(-((q-.96)/.030)**2)*M*sm(-.9,.5,n1+.4*n2); paint(r_,hexc('2f261d'),.62)
    q=np.hypot((X-24)/12,(Y+3)/11)+.10*n1; f=(1-sm(.55,1.15,q))*M; lt=scratches(h,h,2600,130,301,ang=1.9,spread=.28)*f; lt2=scratches(h,h,500,210,302,ang=1.75,spread=.2)*f; ro=ro+.10*f; base=mix(base,hexc('f2f3f4'),np.clip(lt*.55+lt2*.7,0,.8)); hh-=lt*3e-6
    q=np.hypot((X+22+.10*(Y-5)**2*.12)/1.5,(Y-5)/6.5); f=np.exp(-q**2*1.3)*M; hh+=f*.55e-3; paint(np.exp(-((q-1.0)/.16)**2)*M*sm(-1.,.6,n1),hexc('4a3d2e'),.55); paint(np.exp(-((Y-10.2)/.7)**2-((X+22)/1.4)**2)*M,hexc('2b2017'),.8)
    # hair cracks: a few wandering dark lines that fork
    im=Image.new('L',(h,h)); dr=ImageDraw.Draw(im); rr=np.random.default_rng(303); cx,cy,sg=I['lidin'][1],I['lidin'][2],I['lidin'][3]
    def crack(x,y,a,L,wd):
        n_=int(L/14); pts=[(x,y)]
        for i in range(n_):
            a+=rr.normal()*.20; x+=np.cos(a)*14; y+=np.sin(a)*14; pts.append((x,y))
            if rr.random()<.06 and L>160: crack(x,y,a+rr.choice([-1,1])*rr.uniform(.4,.9),L*.45,1)
        dr.line(pts,fill=int(rr.uniform(120,255)),width=wd)
    for i in range(17): crack(cx+rr.uniform(-30,34)*PX,cy+rr.uniform(-20,20)*PX,rr.uniform(0,6.28),rr.uniform(120,560),1+(i%4==0))
    ck=np.clip(blur(np.asarray(im,F)/255,.55),0,1)*M*sm(-.9,.4,n2+n1); paint(ck,hexc('332b22'),.62); ro+=.2*ck; hh-=ck*4e-6
    corner=.8*np.exp(-np.hypot((X+38)/9,(Y-22)/8)**2)+.7*np.exp(-np.hypot((X-36)/10,(Y+24)/6)**2)+.45*np.exp(-np.hypot((X+34)/12,(Y+25)/4)**2)
    st=specks(h,h,2300,1.3,31)*M*sm(.3,1.4,.8*n1+.5*n3+2.4*corner+.9*np.exp(-d/3.)); paint(st,hexc('241c15'),.85); me-=.6*st; big=specks(h,h,150,3.8,41,elong=3)*M*sm(-.2,1.1,n1+corner); paint(big,hexc('3a2d20'),.75); me-=.7*big; hh+=big*8e-6
    e=np.exp(-np.abs(d-4.0)/.75)*M; paint(e*np.clip(.62+corner,0,1)*sm(-1.3,.8,n2+n1*.6),hexc('32281e'),.80); ro+=.25*e; rust(corner*M,1.)
    # floor: same metal, duller, ash rubbed in along the walls and where the stubs lie
    d,M=ed(I['floor']); X,Y=loc('floor'); base=np.where(M[...,None],base*.92,base); ro=np.where(M,ro+.02,ro); wall=np.exp(-np.maximum(d-5.2,0)/2.0)*M; g=np.exp(-np.hypot((X-24)/11,(Y-10)/8)**2)+np.exp(-np.hypot((X+27)/7,(Y+4)/13)**2)+.8*np.exp(-np.hypot((X-4)/16,(Y-3)/4)**2); g=g*M
    paint(np.clip(wall*sm(-.7,1.2,n1+n3*.6)*.8+g*sm(.2,1.3,n1+.6*n2)*.35,0,1),hexc('5a544c'),.42); du=np.clip(wall*sm(-.4,1.4,n1+n3*.5)*.8+g*sm(.2,1.4,n1)*.4,0,1); ro+=.28*du; me-=.55*du
    sm_=np.zeros((h,h),F)
    for X0,Y0,a_,L_,W_ in ((22,15,.5,9,2.6),(-9,-3,-.25,8,2.4),(22,-15,.2,9,2.2),(-26,-10,1.2,8,2.6)):    # ash rubbed over the floor with a finger
        c_,s_=np.cos(a_),np.sin(a_); p_=(X-X0)*c_+(Y-Y0)*s_; q_=-(X-X0)*s_+(Y-Y0)*c_; sm_=np.maximum(sm_,np.exp(-(np.abs(p_)/L_)**3-(np.abs(q_)/W_)**2)*sm(-.2,1.0,n2*.5+1.0*fbm(h,h,46,.9,56+int(L_),ax=.16,ay=1.6)+.3*n0))
    paint(sm_*M,hexc('4d4841'),.62); ro+=.34*sm_*M; me-=.55*sm_*M; wl=np.exp(-np.maximum(d-5.2,0)/3.2)*M; paint(wl*sm(-1.,1.,n1+.5*n2),hexc('39322a'),.60); ro+=.25*wl; me-=.4*wl; rust(np.exp(-np.hypot((X+37)/5,(Y+22)/6)**2)*M+.8*np.exp(-np.hypot((X-38)/5,(Y-20)/6)**2)*M,1.)
    dn=np.clip(.03+1.0*np.exp(-np.hypot((X-24)/8,(Y-12)/6)**2)+.9*np.exp(-np.hypot((X+11)/7,(Y+3)/6)**2)+.8*np.exp(-np.hypot((X-22)/7,(Y+16)/5)**2)+.75*np.exp(-np.maximum(d-4.6,0)/1.7)*sm(-.4,1.,n1+.4*n3)+.5*sm_,0,1); s2=np.maximum(specks(h,h,30000,1.2,55)*(n0*.35+.55<dn),specks(h,h,7000,2.4,57,elong=2)*(n2*.3+.55<dn))*M; paint(s2,soot,.92); me-=.8*s2; hh+=s2*6e-6
    # outside: handled metal, rubbed satin, even in tone, with hair scratches
    for k in ('under','lidout'):
        d,M=ed(I[k]); X,Y=loc(k); e=np.exp(-((d-3.9)/.55)**2)*M; paint(e*sm(-1.3,.9,n2*.6+n1),hexc('2f261d'),.80); ro+=.25*e; me-=.3*e; e2=np.exp(-((d-2.4)/.8)**2)*M; base=mix(base,hexc('e6e3dd'),np.clip(.5*e2*sm(-.8,.8,n1),0,1)); ro-=.05*e2
        cr_=sum(np.exp(-np.hypot((X-sx*40)/6.5,(Y-sy*26)/5.5)**2) for sx in (-1,1) for sy in (-1,1))*M; rust(cr_*sm(-.4,.8,n1+.3*n3),.9); lk=sm(1.2,1.9,n3+.7*n1)*M; paint(lk,hexc('6a5f50'),.35); ro+=.12*lk
        for x_,y_,a_,L_,W_,dp in ((-18,8,.4,7,4,.30),(12,-12,-.5,9,3.5,.34),(28,13,1.2,5,4,.26),(-6,-16,.1,6,3,.22),(4,10,.9,4,3,.20),(-31,-9,1.5,6,3,.24)): c_,s_=np.cos(a_),np.sin(a_); p_=(X-x_)*c_+(Y-y_)*s_; q_=-(X-x_)*s_+(Y-y_)*c_; hh-=np.exp(-(p_/L_)**2-(q_/W_)**2)*dp*1e-3*M; s=specks(h,h,500,1.3,61)*M*sm(.3,1.5,n1); paint(s,hexc('3b2a1c'),.7); me-=.5*s
        if k=='lidout': X,Y=loc(k); f=np.exp(-np.hypot((X-19)/6,(Y+9)/4)**2)*M; hh-=f*.22e-3; f=np.exp(-np.hypot((X+25)/9,(Y-12)/5)**2)*M; hh-=f*.16e-3
    P_,_=ringpts(0); PER_=float(np.linalg.norm(np.diff(P_,axis=0),axis=1).sum()); fr=PER_-2*(LX-R0)
    for k,H in (('bo',18),('bi',18),('lo',6),('li',6)):
        r0=I[k][1]; M=(yy>r0-6)&(yy<r0+H*PS+14); z=(yy-r0)/PS; Lq=(xx-20)/PS; base=np.where(M[...,None],base*.96,base); ro=np.where(M,ro-.02+.01*n1,ro)
        # round corners sweep past everything: narrow dark and bright bands stand up in them, the best sign of real metal
        arcq=np.pi/2*R0; per_=PER_; cen=[arcq*.5+(arcq+2*(LY-R0))*0]; c0=0.; bands=np.zeros((h,h),F); segs=[arcq,2*(LY-R0),arcq,2*(LX-R0),arcq,2*(LY-R0),arcq,2*(LX-R0)]
        for j,sg in enumerate(segs):
            if j%2==0:
                t_=(Lq-c0)/sg; bands+=np.where((t_>-.25)&(t_<1.25),-.62*np.exp(-((t_-.16)/.13)**2)+.30*np.exp(-((t_-.45)/.12)**2)-.50*np.exp(-((t_-.80)/.10)**2)+.16*np.exp(-((t_-1.02)/.07)**2),0)
            else: t_=(Lq-c0)/sg; bands+=np.where((t_>=0)&(t_<=1),-.16*np.sin(np.pi*t_)**2+.10*np.sin(t_*9+j),0)
            c0+=sg
        base=np.where(M[...,None],base*np.clip(1+bands*(.75 if k in('bi','li') else 1.),.25,1.3)[...,None],base)
        if k=='bi': low=sm(11,17.5,z+1.0*n1)*M*sm(-.8,1.2,n3+.6*n1); paint(low,grime,.24); ro+=.15*low; me-=.2*low
        if k=='bo':
            low=(1-sm(.0,1.8,z+.5*n1))*M; paint(low,hexc('4c4238'),.30)
            for a,b_ in ((17.,-1),(45.,-1)):   # small pressed dimples in the front wall
                q=np.hypot((Lq-fr-a)/2.4,(z-12.6)/1.25); f=np.exp(-q**2.5)*M; hh+=b_*f*.62e-3; ao*=1-.35*np.exp(-((q-.95)/.35)**2)*M; paint(np.exp(-((q-1.05)/.25)**2)*M*sm(-1,1,n2),grime,.35)
        s=specks(h,h,420,1.4,71)*M*sm(.3,1.4,n1); paint(s,hexc('33261b'),.7); me-=.5*s
    for k in ('rim','lrim'): r0=I[k][1]; M=(yy>r0-8)&(yy<r0+4.6*PS+6); base=np.where(M[...,None],np.minimum(hexc('f3f1ed')*(1+.05*n1+.03*n2)[...,None],1),base); ro=np.where(M,.13+.02*n2,ro); s=specks(h,h,500,1.4,81)*M*sm(.4,1.4,n1); paint(s,hexc('3a2c20'),.7)
    M=(yy>1965)&(yy<2004); base=np.where(M[...,None],hexc('a9a49a'),base); ro=np.where(M,.36,ro); M=(yy>=2004); base=np.where(M[...,None],hexc('0c0b0a'),base); me=np.where(M,0,me); ro=np.where(M,.95,ro); ao=np.where(M,.05,ao)
    a=scratches(h,h,11000,120,91,curve=.05); b=scratches(h,h,1500,460,92,curve=.12); c=scratches(h,h,150,150,93,width=(1,2)); d_=scratches(h,h,420,170,94,curve=.4); s=np.clip(blur(np.maximum(np.maximum(a*.50,b*.7),c*.9),.5),0,1); s=s*(yy<1965)*sm(-1.6,.6,n1+.5*n3); base=mix(base,np.minimum(1,base*1.35+.14),s*.85); ro+=.16*s; hh-=s*4.2e-6; q=blur(d_,.6)*(yy<1965)*sm(-.6,1.,n1); base=mix(base,hexc('4a4138'),q*.55); ro+=.12*q; hh-=q*3e-6
    return base,np.clip(ro,.13,.97),np.clip(me,0,1),hh,ao
def chips(n,seed,reg):
    """ash crumbs lying on the floor of the tin"""
    r=np.random.default_rng(seed); ms=[]; r2=np.random.default_rng(9); ico=np.array([(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)],float); T=np.array([(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)]); C_=[]
    while len(ms)<n:
        x,y=r.uniform(-37,37),r.uniform(-23,23); 
        if r.random()>.02+max(np.exp(-((x-24)/7)**2-((y-12)/5)**2),.9*np.exp(-((x+11)/6)**2-((y+3)/5)**2),.9*np.exp(-((x-22)/7)**2-((y+16)/4)**2),.5*np.exp(-((x+30)/6)**2-((y+17)/4)**2)): continue
        s=.12+.40*r.random()**3; v=ico*np.array([r.uniform(.7,1.6),r.uniform(.6,1.1),r.uniform(.3,.7)])*s*r.uniform(.45,1.35,(6,1)); v=v+r.normal(0,s*.28,(6,3)); v=v@rot('z',r.uniform(0,6.3)).T@rot('x',r.normal()*.4).T; m=Mesh((v+[x,y,1.35+s*.3])*mm,T,np.zeros((6,2))).normals(1e-9); g=r.choice([.03,.05,.08,.18,.42,.55]); m.c=np.tile(np.array([g,g*.96,g*.9]),(6,1)); ms.append(m)
    c=np.concatenate([m.c for m in ms]); m=join(ms); m.c=c.astype(F); flat=m; flat.uv=(m.v[:,:2]*25+.5).astype(F); return flat
def add_tin(g):
    b,l,bz=parts(); 
    # orientation: each sheet is a closed-body side; test with the centre of its own body
    base,ro,me,hh,ao=sheet(); nm=normal(hh,mm/PX); mat=g.material('tin',im8(base),nrm=im8(nm),mr=orm(ao,ro,me),metal=1,q=(48,72,60),half=('mr',),double=True)
    n=g.node('tin'); g.node('tin_base',g.mesh('tin_base',[(join(b),mat),(chips(620,3,None),cg.ash_material(g))]),parent=n)
    piv=np.array([0,(LY+1.0)*mm,(bz+.4)*mm]); L=join(l); L.v=(L.v-piv).astype(F); g.node('lid',g.mesh('tin_lid',[(L,mat)]),T=piv,R=rot('x',-np.radians(112)),parent=n)
    st=cg.stubs(g)
    for i,(x,y,a,roll) in enumerate(((-4.,12.5,-90+15,.3),(13.,-4.2,90-3,2.2),(0.,-16.5,-90+3,4.0))):
        c=np.array([0,16*mm,0]); R=rot('z',np.radians(a))@rot('y',roll); lo=min((( (m.v-c)@R.T)[:,2]).min() for m,_ in st[i+1]); g.node('tin_stub%d'%(i+1),g.mesh('old_stub%d'%(i+1),st[i+1]),R=R,T=np.array([x*mm,y*mm,1.25*mm-lo])-R@c,parent=n)
