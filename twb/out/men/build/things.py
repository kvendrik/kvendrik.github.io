"""what the men carry: carbine, field glasses, pot, lighter, cigarette, and a fuel drum. All modelled here, no names or marks. python things.py -> things.pkl (glb.py takes it along)
0 of the carbine = pistol grip, +z muzzle, +y up (as in the clips); 0 of the pot = between the handles; cigarette: 0 at the lips, +z ahead"""
import numpy as np,cv2,pickle,sys
W_=__import__('os').environ.get('MENWORK','/tmp/twb-extra/menwork')+'/';nrm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
REG=dict(metal=(0,0),cloth=(1,0),steel=(0,1),paint=(1,1))   # quarters of the picture
def ear(p):
    """triangles of a simple outline"""
    p=np.asarray(p,float);n=len(p);i=list(range(n));cr=lambda a,b,c:(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    if sum(p[k][0]*p[(k+1)%n][1]-p[(k+1)%n][0]*p[k][1] for k in range(n))<0:i=i[::-1]
    T=[];g=0
    while len(i)>3 and g<999:
        g+=1
        for k in range(len(i)):
            a,b,c=i[k-1],i[k],i[(k+1)%len(i)]
            if cr(p[a],p[b],p[c])<=1e-12:continue
            if any(cr(p[a],p[b],p[q])>=0 and cr(p[b],p[c],p[q])>=0 and cr(p[c],p[a],p[q])>=0 for q in i if q not in(a,b,c)):continue
            T.append((a,b,c));i.pop(k);break
        else:break
    T.append(tuple(i[:3]));return np.array(T)
def fix(d):
    """faces look the way the normals do"""
    P,N,F=d['P'],d['N'],d['F'];g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);bad=(g*N[F].sum(1)).sum(1)<0;F=F.copy();F[bad]=F[bad][:,::-1];d['F']=F[np.linalg.norm(g,axis=1)>1e-12];return d
def prism(poly,w,mat,col,b=.0018,x=0.,tap=1.):
    """outline in (z,y), thickness w across x, bevelled edges"""
    p=np.asarray(poly,float);n=len(p);a=(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1]).sum();p=p if a>0 else p[::-1];e=nrm(np.roll(p,-1,0)-p);o=np.c_[e[:,1],-e[:,0]];m=nrm(o+np.roll(o,1,0));m=m/np.maximum((m*o).sum(1),.5)[:,None];q=p-m*b;P=[];N=[];F=[];k=0
    def quad(a,b_,c,d,nn):
        nonlocal k;P.extend([a,b_,c,d]);N.extend([nn]*4);F.extend([(k,k+1,k+2),(k,k+2,k+3)]);k+=4
    h=w/2;V=lambda s,z:np.array([x+s,z[1],z[0]])
    for i in range(n):
        j=(i+1)%n;nn=np.array([0,o[i][1],o[i][0]]);quad(V(-h+b,p[i]),V(h-b,p[i]),V(h-b,p[j]),V(-h+b,p[j]),nn)
        for s in(1,-1):quad(V(s*(h-b),p[i]),V(s*h,q[i]),V(s*h,q[j]),V(s*(h-b),p[j]),nrm(nn+np.array([s,0,0])))
    T=ear(q)
    for s in(1,-1):P.extend(V(s*h,z) for z in q);N.extend([np.array([s,0,0.])]*n);F.extend((T+k).tolist());k+=n
    return fix(dict(P=np.array(P),N=np.array(N),F=np.array(F),mat=mat,vc=np.tile(col,(len(P),1)).astype(float)))
def box(c,s,mat,col,b=.0015):
    z,y=c[2],c[1];a,h=s[2]/2,s[1]/2;return prism([(z-a,y-h),(z+a,y-h),(z+a,y+h),(z-a,y+h)],s[0],mat,col,min(b,min(s)*.3),c[0])
def lathe(pr,mat,col,c=(0,0,0),ax='z',n=20,sx=1.,sy=1.,fr=None):
    """turned part: list of (along, radius)"""
    pr=np.asarray(pr,float);t=np.arange(n+1)/n*2*np.pi;D=np.c_[np.cos(t)*sx,np.sin(t)*sy];sg=np.diff(pr,axis=0);sn=nrm(np.c_[-sg[:,1],sg[:,0]]);P=[];N=[];F=[];k=0
    for i in range(len(sg)):
        na=nb=sn[i]
        if i and (sn[i]@sn[i-1])>.8:na=nrm(sn[i]+sn[i-1])
        if i<len(sg)-1 and (sn[i]@sn[i+1])>.8:nb=nrm(sn[i]+sn[i+1])
        for (z,r),m in((pr[i],na),(pr[i+1],nb)):P.append(np.c_[D*r,np.full(n+1,z)]);N.append(np.c_[D*m[1],np.full(n+1,m[0])])
        a=np.arange(n)+k;F.append(np.r_[np.c_[a,a+1,a+n+2],np.c_[a,a+n+2,a+n+1]]);k+=2*(n+1)
    P=np.concatenate(P);N=nrm(np.concatenate(N));F=np.concatenate(F)
    if fr is not None:P,N=P@fr.T,N@fr.T
    elif ax=='y':P,N=P[:,[0,2,1]],N[:,[0,2,1]]
    elif ax=='x':P,N=P[:,[2,1,0]],N[:,[2,1,0]]
    return fix(dict(P=P+np.array(c),N=N,F=F,mat=mat,vc=np.tile(col,(len(P),1)).astype(float)))
def wrap(z0,z1,a,b,c=(0,0),fr=None,o=(0,0,0),turns=5.,n=26,m=34,k=2.6,seed=1,gapy=0.):
    """strip of old cloth wound round a part: overlapping edges, slack, a little askew"""
    r=np.random.default_rng(seed);t=np.arange(n+1)/n*2*np.pi;z=np.linspace(z0,z1,m);T,Z=np.meshgrid(t,z);u=(Z-z0)/(z1-z0)*turns+T/(2*np.pi)+.16*np.sin(T+seed)+.10*np.sin(2*T+Z*60);f=u%1.;lay=np.floor(u);w=r.random(64);h=.0018+.0034*(1-f)**1.6+.0012*w[(lay.astype(int)*3)%64]*np.sin(3*T+lay);e=2/k;X=np.sign(np.cos(T))*abs(np.cos(T))**e;Y=np.sign(np.sin(T))*abs(np.sin(T))**e;P=np.stack([X*(a+h),Y*(b+h),Z],-1);end=np.minimum(Z-z0,z1-Z);P[...,:2]*=(1-.05*np.exp(-end/.004))[...,None]
    dz=np.gradient(P,axis=0);dt=np.gradient(P,axis=1);dt[:,0]=dt[:,-1]=P[:,1]-P[:,-2];N=nrm(np.cross(dt,dz));N=np.where(((N[...,:2]*P[...,:2]).sum(-1)<0)[...,None],-N,N);dirt=(.50+.50*sm(f/.20))*(1-.30*sm((f-.82)/.18))*(.62+.42*w[(lay.astype(int)*7+3)%64]);vc=np.stack([dirt,dirt*.965,dirt*.90],-1);i=np.arange(m*(n+1)).reshape(m,n+1);F=np.r_[np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)];G=f.reshape(-1);F=F[~((G[F]>1-gapy).any(1)|(np.ptp(G[F],axis=1)>.6))] if gapy else F;P=P.reshape(-1,3)+[c[0],c[1],0];N=N.reshape(-1,3)
    if fr is not None:P,N=P@fr.T+o,N@fr.T
    return fix(dict(P=P,N=N,F=F,mat='cloth',vc=vc.reshape(-1,3)*.72))
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
def rx(a):a=np.radians(a);return np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]])
K1,K2,K3=(1,1,1),(.72,.72,.74),(1.5,1.5,1.55);Y0=.045
def carbine_old():
    m='metal';L=[]
    # upper and lower receiver with magazine well, guard, bolt catch, port, forward knob
    L+=[prism([(-.055,.022),(.115,.022),(.140,.030),(.140,.074),(.020,.079),(-.045,.079),(-.062,.068),(-.062,.034)],.030,m,K1),
        prism([(-.052,.024),(-.060,.010),(-.030,-.004),(.020,-.004),(.062,-.004),(.066,-.034),(.122,-.028),(.126,.024)],.024,m,K1),
        prism([(.012,-.004),(.018,-.026),(.050,-.028),(.062,-.012),(.062,-.004),(.055,-.004),(.052,-.021),(.022,-.020),(.019,-.004)],.012,m,K1,.0008),box((0,-.012,.030),(.006,.020,.004),m,K3),
        box((-.0158,.052,.075),(.003,.020,.058),m,(2.3,2.3,2.4)),box((-.0165,.060,.022),(.006,.012,.022),m,K1),box((.0155,.050,.075),(.003,.016,.05),m,K1),lathe([(0,.0),(0,.008),(.018,.007),(.020,0)],m,K1,(-.016,.062,-.010),fr=np.array([[0,0,-1.],[0,1,0],[1,0,0]]),n=10)]
    # grip
    L+=[prism([(-.034,.004),(.000,.004),(.006,-.020),(-.014,-.095),(-.050,-.092),(-.046,-.060),(-.036,-.030)],.027,m,K2,.004)]
    # magazine, slightly curved, wrapped
    a=rx(9);L+=[prism([(.068,-.020),(.120,-.018),(.132,-.090),(.146,-.166),(.092,-.176),(.078,-.095)],.021,m,K2,.002),prism([(.089,-.172),(.149,-.160),(.151,-.170),(.090,-.183)],.026,m,K1),wrap(.052,.120,.0125,.0275,fr=np.array([[1,0,0],[0,.18,-.984],[0,.984,.18]]),o=(0,-.020,.092),turns=4.2,seed=4,n=22,m=22)]
    # rail with teeth, rear sight and its tube
    L+=[box((0,.083,.050),(.017,.006,.176),m,K1)]+[box((0,.0885,-.033+.0125*i),(.021,.005,.0065),m,K1,.0006) for i in range(14)]
    L+=[prism([(-.036,.090),(-.004,.090),(-.008,.106),(-.014,.122),(-.026,.122),(-.032,.106)],.014,m,K1),lathe([(-.004,0),(-.004,.009),(.004,.009),(.004,0)],m,K1,(.011,.110,-.020),'x',12),lathe([(-.003,.004),(-.003,.0085),(.003,.0085),(.003,.004)],m,K1,(0,.118,-.018),n=12)]
    # buffer tube and stock, wrapped
    L+=[lathe([(-.255,0),(-.255,.0155),(-.066,.0155),(-.062,.018),(-.056,.018)],m,K1,(0,.054,0),n=16),prism([(-.150,.074),(-.285,.078),(-.305,.074),(-.312,-.050),(-.300,-.052),(-.282,-.030),(-.205,.018),(-.150,.028)],.033,m,K2,.005),prism([(-.298,-.056),(-.318,-.054),(-.312,.080),(-.300,.080)],.036,m,(.6,.6,.6),.003),prism([(-.215,.020),(-.160,.022),(-.178,-.006),(-.200,-.012),(-.196,.004)],.010,m,K1),wrap(-.146,-.078,.0175,.0190,(0,.054),turns=4.,seed=9,n=20,m=20)]
    # handguard under cloth, gas block with sight, barrel, brake
    L+=[lathe([(.138,.020),(.140,.027),(.150,.0275),(.156,.0235),(.392,.0225),(.396,.024),(.404,.024),(.406,.010)],m,K1,(0,Y0+.006,0),n=18)]+[box((0,.076,.170+.0135*i),(.020,.006,.007),m,K1,.0006) for i in range(16)]
    L+=[wrap(.158,.372,.0240,.0240,(0,Y0+.006),turns=5.3,seed=2,n=28,m=72,k=2.1,gapy=.13),lathe([(.40,.0088),(.468,.0088),(.468,.0075),(.590,.0072)],m,K1,(0,Y0,0),n=12),lathe([(.436,.0135),(.470,.0135),(.470,.008)],m,K1,(0,Y0,0),n=12),prism([(.432,.054),(.474,.054),(.468,.066),(.462,.100),(.452,.100),(.448,.070)],.011,m,K1),prism([(.405,.052),(.440,.052),(.462,.094),(.456,.099)],.007,m,K1,.0008),
        lathe([(.560,.0072),(.560,.0100),(.566,.0112),(.572,.0095),(.576,.0112),(.605,.0112),(.612,.0105),(.614,.0055),(.600,.004)],m,K2,(0,Y0,0),n=14)]+[box((np.cos(a)*.0105,Y0+np.sin(a)*.0105,.591),(.004,.004,.020),m,(.12,.12,.12),.0004) for a in np.arange(5)/5*2*np.pi]
    L+=[lathe([(-.004,.0),(-.004,.004),(.004,.004),(.004,0)],m,K3,(0,.012,.05),'x',8),lathe([(-.013,.0),(-.013,.0035),(.013,.0035),(.013,0)],m,(2.6,2.5,2.3),(0,.004,.055),'x',8),lathe([(-.013,.0),(-.013,.0035),(.013,.0035),(.013,0)],m,(2.6,2.5,2.3),(0,.004,-.02),'x',8)]
    return L
def glasses():
    m='metal';L=[]
    for s in(1,-1):
        x=s*.035;L+=[lathe([(.070,.0185),(.070,.0265),(.052,.0270),(.040,.0245),(.008,.0190),(-.004,.0215),(-.030,.0215),(-.036,.0165),(-.052,.0170),(-.056,.0200),(-.072,.0205),(-.074,.0150),(-.070,.012)],m,K2,(x,0,0),n=20),lathe([(.064,0),(.063,.012),(.060,.0187)],'steel',(.05,.10,.12),(x,0,0),n=16),lathe([(-.069,.013),(-.068,0)],'steel',(.03,.03,.035),(x,0,0),n=12)]
        L+=[prism([(-.030,-.013),(.006,-.013),(.004,.014),(-.028,.014)],.022,m,K1,.003,s*.020)]
    return L+[lathe([(-.034,0),(-.034,.007),(.020,.007),(.020,0)],m,K1,(0,.002,0),n=10),lathe([(-.040,0),(-.040,.010),(-.030,.010),(-.030,.0)],m,K3,(0,.002,0),n=12)]
def pot():
    s='steel';L=[lathe([(-.150,0),(-.150,.150),(-.143,.158),(.052,.160),(.056,.166),(.060,.166),(.060,.156),(.050,.154)],s,(.80,.80,.80),ax='y',n=36),lathe([(.062,.168),(.066,.168),(.071,.160),(.080,.110),(.087,.03),(.087,0)],s,(.95,.95,.95),ax='y',n=36),lathe([(.087,.006),(.100,.006),(.102,.018),(.112,.018),(.115,.012),(.115,0)],'metal',K1,ax='y',n=12)]
    # soot from below
    d=L[0];y=d['P'][:,1];d['vc']*=(1-.72*sm((-.05-y)/.10))[:,None]*np.array([1,.97,.93])
    for q in(1,-1):
        t=np.linspace(-1,1,9);pts=np.c_[q*(.158+.030*(1-t**4)),0*t,t*.045]
        for a,b in zip(pts[:-1],pts[1:]):
            u=nrm(b-a);x=nrm(np.cross([0,1.,0],u));L.append(lathe([(0,.0062),(np.linalg.norm(b-a)*1.05,.0062)],s,(.55,.55,.55),a,fr=np.stack([x,np.array([0,1.,0]),u],1),n=8))
        L+=[box((q*.160,0,z),(.006,.028,.022),s,(.7,.7,.7)) for z in(.045,-.045)]
    return L
def turned(d,R,o=(0,0,0)):
    d=dict(d);R=np.asarray(R,float);d['P']=(d['P']-o)@R.T+o;d['N']=d['N']@R.T;return d
def lighter():
    """windproof petrol lighter, lid open; 0 = middle of the case, the wick stands at (0,.036,0)"""
    s='steel';c=(.86,.84,.80);dk=(.05,.045,.04);L=[box((0,-.004,0),(.0375,.038,.0128),s,c,.0022),box((0,.0163,0),(.034,.004,.0108),s,(.62,.60,.57),.0006),box((.002,.0245,0),(.0205,.015,.0092),s,(.74,.72,.68),.0014)]
    # holes of the wind guard, soot round them, wheel, wick, cam
    for z in(1,-1):
        for j in range(2):
            for i in range(4):L.append(lathe([(0,0),(0,.00125),(.0006,.0010)],'cloth',(.02,.018,.016),(-.0056+.0051*i,.0213+.0058*j,z*.0046),'z',8))
    L+=[lathe([(-.0028,0),(-.0028,.0042),(.0028,.0042),(.0028,0)],s,(.30,.29,.28),(.0125,.0275,0),'x',12),box((.0125,.0205,0),(.007,.008,.008),s,(.5,.48,.46),.0008),box((.001,.0335,0),(.003,.004,.003),'cloth',(.05,.04,.035),.0006),lathe([(-.0055,0),(-.0055,.0016),(.0055,.0016),(.0055,0)],s,(.55,.53,.5),(-.0195,.0150,0),'z',8)]
    a=np.radians(118);R=np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]);h=np.array([-.0195,.0150,0]);L+=[turned(box((0,.0248,0),(.0375,.0185,.0128),s,c,.0022),R,h),turned(box((0,.0160,0),(.0335,.0012,.0100),'cloth',(.03,.028,.026),.0003),R,h)]
    return L
def cigarette():return [lathe([(-.018,0),(-.018,.0040),(.005,.0041)],'cloth',(1.10,.62,.30),n=10),lathe([(.005,.0041),(.060,.0040)],'cloth',(1.45,1.5,1.62),n=10),lathe([(.060,.0040),(.066,.0034),(.067,0)],'cloth',(.42,.38,.38),n=10)]
def drum():
    p='paint';pr=[(0,0),(0,.283),(.006,.292),(.018,.290)]+[(.018+.262*i+a,.288+b) for i in range(3) for a,b in((.02,0),(.235,0),(.245,.009),(.257,.009))][:-2]+[(.85,.288),(.862,.292),(.878,.292),(.880,.284),(.864,.281),(.863,.0)]
    L=[lathe(pr,p,(1,1,1),ax='y',n=36),lathe([(.863,0),(.863,.035),(.876,.033),(.876,0)],'metal',(3,2.8,2.5),(.14,0,.10),'y',12)]
    r=np.random.default_rng(5);n=36;t=np.arange(n+1)/n*2*np.pi;R=np.linspace(0,1,8);e=.268+.020*np.sin(3*t+1)*np.sin(2*t);P=np.concatenate([np.c_[np.cos(t)*e*q,np.full(n+1,.868+.040*(1-q**3.5))+.007*np.sin(2*t+q*3)*q*(1-q)*4,np.sin(t)*e*q] for q in R]);i=np.arange(len(P)).reshape(8,n+1);F=np.r_[np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)];N=np.zeros_like(P);f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);f*=np.sign(f[:,1:2]+1e-20);[np.add.at(N,F[:,k],f) for k in range(3)]
    L.append(fix(dict(P=P,N=nrm(N),F=F,mat='cloth',vc=np.tile([1.7,1.78,1.95],(len(P),1)))));return L
def fbm(n,o=6,seed=0,a=.55,fx=1,fy=1):
    r=np.random.default_rng(seed);s=np.zeros((n,n),np.float32);w=1
    for i in range(o):
        k=4*2**i;g=r.normal(size=(max(2,int(k*fy)),max(2,int(k*fx)))).astype(np.float32);g=np.pad(g,1,mode='wrap');q=cv2.resize(g,None,fx=n/(g.shape[1]-2),fy=n/(g.shape[0]-2),interpolation=cv2.INTER_CUBIC);y,x=(q.shape[0]-n)//2,(q.shape[1]-n)//2;s+=w*q[y:y+n,x:x+n];w*=a
    return (s-s.mean())/s.std()
def picture(n=512):
    """four materials: colour, normal, occlusion/roughness/metal"""
    C=np.zeros((2*n,2*n,3),np.float32);O=np.zeros_like(C);H=np.zeros((2*n,2*n),np.float32)
    def put(k,c,rough,metal,h):x,y=REG[k];s=np.s_[y*n:(y+1)*n,x*n:(x+1)*n];C[s]=c;O[s]=np.stack([np.ones((n,n)),rough,metal],-1);H[s]=h
    a,b=fbm(n,6,1),fbm(n,6,2);sc=fbm(n,5,3,.8,1,.12)*.5+fbm(n,5,4,.8,.12,1)*.5;w=sm((a+.7*b-1.5)/.8);base=.205+.012*a[...,None];put('metal',np.clip(base*[1,1,1.03]+w[...,None]*.11+np.clip(sc-1.4,0,1)[...,None]*.12,0,1),np.clip(.46+.05*b-.10*w,.2,.9),np.clip(.55+.4*w,0,1),a*.10)
    v=cv2.resize(((np.indices((n,n)).sum(0)%6)<3).astype(np.float32),(n,n));wv=np.sin(np.arange(n)*2*np.pi/5)[None]*np.sin(np.arange(n)*2*np.pi/5)[:,None];q=.74+.05*a+.04*b+.012*wv;st=sm((fbm(n,4,7)-.6)/1.2);put('cloth',np.clip(q[...,None]*np.array([1,.955,.875])*(1-.28*st[...,None]*[.8,1,1.25]),0,1),np.full((n,n),.94),np.zeros((n,n)),wv*.08+a*.45+b*.2)
    br=fbm(n,6,8,.85,.1,1.6);sp=sm((fbm(n,5,9)-.9)/.9);put('steel',np.clip((.70+.03*br+.03*a)[...,None]*np.array([1,.99,.97])*(1-.30*sp[...,None]),0,1),np.clip(.40+.05*br+.18*sp,.2,.9),np.full((n,n),.85)-.3*sp,br*.06+a*.10)
    y=np.arange(n)[:,None]/n;ru=sm((fbm(n,6,11)+.9*fbm(n,5,12,.7,1.6,.5)-1.55)/.5);dr=sm((fbm(n,6,13,.8,3,.25)-.6)/1.);pa=np.array([.34,.37,.33])*(1+.05*a[...,None])*(1-.22*dr[...,None]);rc=np.array([.42,.25,.15])*(1+.16*b[...,None]);put('paint',np.clip(pa*(1-ru[...,None])+rc*ru[...,None],0,1),np.clip(.58+.05*b+.30*ru,.3,1),np.zeros((n,n)),a*.15-ru*.5+b*.15*ru)
    gx=(np.roll(H,-1,1)-np.roll(H,1,1));gy=(np.roll(H,-1,0)-np.roll(H,1,0));N=nrm(np.stack([-gx*.8,gy*.8,np.ones_like(H)],-1))*.5+.5;return C,N,O
def uv(d,dens=2.2):
    """each face group gets its place in the quarter of its material, seen along its main direction"""
    P,N=d['P'],d['N'];ax=np.abs(N).argmax(1);a=np.where(ax==0,P[:,2],P[:,0]);b=np.where(ax==1,P[:,2],P[:,1]);
    if d['mat']=='paint':t=np.arctan2(P[:,2],P[:,0])/(2*np.pi)+.5;side=np.abs(N[:,1])<.6;a=np.where(side,t*1.80,P[:,0]);b=np.where(side,P[:,1],P[:,2]);dens=.5
    if d['mat']=='steel' and np.ptp(P[:,0])>.25:dens=1.6
    if d['mat']=='cloth':dens=2.0 if np.ptp(P[:,0])<.4 else 1.2
    f=lambda t:np.abs(((t*dens+.37)%2)-1);x,y=REG[d['mat']];e=.02;return np.c_[(x+e+(1-2*e)*f(a))/2,(y+e+(1-2*e)*f(b))/2]
def join(L):
    for d in L:d['UA']=d['UV2'] if 'UV2' in d else uv(d)*.5
    o=np.r_[0,np.cumsum([len(d['P']) for d in L])[:-1]];D={k:np.concatenate([d[k] for d in L]) for k in('P','N','UA','vc')};D['F']=np.concatenate([d['F']+a for d,a in zip(L,o)])
    from embreex import rtcore_scene as rs;from embreex.mesh_construction import TriangleMesh
    s=rs.EmbreeScene();TriangleMesh(s,D['P'][D['F']].astype(np.float32));r=np.random.default_rng(1);n=96;u=r.random((n,2));z=np.sqrt(1-u[:,0]);p=2*np.pi*u[:,1];d=np.c_[np.sqrt(u[:,0])*np.cos(p),np.sqrt(u[:,0])*np.sin(p),z];N=D['N'];a=np.where(np.abs(N[:,:1])>.8,[[0,1.,0]],[[1.,0,0]]);t=nrm(np.cross(N,a));b=np.cross(N,t);Q=(t[:,None]*d[None,:,:1]+b[:,None]*d[None,:,1:2]+N[:,None]*d[None,:,2:]).reshape(-1,3).astype(np.float32);R=np.ptp(D['P'],axis=0).max()*.12
    h=s.run((D['P']+N*.0006)[:,None].repeat(n,1).reshape(-1,3).astype(np.float32),Q,query='DISTANCE');ao=1-(np.clip(1-h/R,0,1)**.6).reshape(-1,n).mean(1);D['vc']=D['vc']*(1-.75*(1-ao))[:,None];return D
def build():
    import carbine as cb;L,G=cb.carbine()
    T={n:join(f()) for n,f in dict(carbine=lambda:L,fieldGlasses=glasses,pot=pot,lighterG=lighter,cigaretteG=cigarette,drum=drum).items()}
    # colours above 1 go into 0..1 : the picture is bright enough for the lightest parts, the rest is scaled in the vertices
    return T,cb.atlas(picture(),G)
if __name__=='__main__':
    import ras;sys.modules['things']=sys.modules['__main__'];T,I=build();print({n:len(d['F']) for n,d in T.items()},{n:np.ptp(d['P'],axis=0).round(3).tolist() for n,d in T.items()});M=lambda n:[dict(P=T[n]['P'],N=T[n]['N'],F=T[n]['F'],U=T[n]['UA'],vc=T[n]['vc'],col=I[0],nor=I[1])];kw=dict(size=(900,420))
    v=[ras.render(M('carbine'),az=-90,at=(0,-.01,.14),height=.46,**kw),ras.render(M('carbine'),az=-50,el=20,at=(0,-.01,.14),height=.46,**kw)];w=[ras.render(M(n),az=30,el=20,at=tuple((T[n]['P'].max(0)+T[n]['P'].min(0))/2),height=np.ptp(T[n]['P'],axis=0).max()*1.3,size=(360,360)) for n in('fieldGlasses','pot','lighterG','cigaretteG','drum')]
    a=np.vstack([np.hstack(v),np.hstack(w)]);cv2.imwrite(W_+'things.jpg',a[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,92]);pickle.dump((T,I),open(W_+'things.pkl','wb'))
