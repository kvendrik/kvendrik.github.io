"""The carbine of the men: parts from things.py (prism, box, lathe), seen from both sides in one picture of its own (relief, wear on every edge, dirt in the hollows),
and strips of old cloth wound round it that end in knots and frayed ends. No marks of a maker anywhere. Called by things.py. 0 = pistol grip, +z muzzle, +y up"""
import numpy as np,cv2
import things as T
from things import prism,box,lathe,nrm,sm,rx,fix
PXM=1500.;Z0,Z1,YA,YB=-.325,.625,-.195,.140;SW,SH=int((Z1-Z0)*PXM),int((YB-YA)*PXM);SIZE=2048
Y0=.045;ONE=(1.,1,1)
def rib(C,wid,tk,up,tex=(0,1),vc=ONE,mat='strip',row=0):
    """flat strip with thickness along a line C (n,3); up = outward direction for every point"""
    C=np.asarray(C,float);n=len(C);d=np.gradient(C,axis=0);d=nrm(d);up=np.asarray(up,float);up=nrm(up-(up*d).sum(1)[:,None]*d);x=np.cross(d,up);w=np.broadcast_to(np.asarray(wid,float),(n,))[:,None];P=[];N=[];U=[];F=[];k=0
    for q0,q1,h0,h1,nn in((-1,0,0,1,up-.45*x),(0,1,1,0,up+.45*x)):
        for q,h in((q0,h0),(q1,h1)):P.append(C+x*w*q*.5+up*tk*(.35+.65*h));N.append(nrm(up*(1. if q==0 else .8)+x*q*.6));U.append(np.stack([np.linspace(*tex,n),np.full(n,.5+q*.46)],-1))
        i=np.arange(n-1)+k;F+=[np.c_[i,i+1,i+n+1],np.c_[i,i+n+1,i+n]];k+=2*n
    for q in(-1,1):   # the cut edge
        a=C+x*w*q*.5;P+=[a+up*tk*.35,a-up*tk*.2];N+=[x*q,x*q];U+=[np.stack([np.linspace(*tex,n),np.full(n,.5+q*.47)],-1)]*2;i=np.arange(n-1)+k;F+=[np.c_[i,i+1,i+n+1],np.c_[i,i+n+1,i+n]];k+=2*n
    P=np.concatenate(P);v=np.broadcast_to(np.asarray(vc,float),(len(P),3)).copy();return fix(dict(P=P,N=np.concatenate(N),F=np.concatenate(F),mat=mat,vc=v,UV=np.concatenate(U),row=row))
def thread(p,d,l,r,seed=0,mat='strip'):
    g=np.random.default_rng(seed);n=4;t=np.linspace(0,1,n);b=nrm(g.normal(size=3));C=p+d*l*t[:,None]+b*l*.28*(t**2)[:,None];return rib(C,np.linspace(.0016,.0007,n),.0006,np.tile(nrm(np.cross(d,b)+1e-3),(n,1)),(.1,.12),(.95,.92,.85),mat,g.integers(3))
def wound(z0,z1,a,b,c=(0,0),fr=None,o=(0,0,0),pitch=.0235,wid=.031,k=2.5,seed=1,seg=16,gaps=0.,tail=True):
    """one long strip of torn cloth wound round a part; every turn lies on the edge of the one before, here and there the metal shows"""
    r=np.random.default_rng(seed);n=max(2,int(round((z1-z0)/pitch)));e=2/k;L=[];f=lambda t:np.stack([np.sign(np.cos(t))*abs(np.cos(t))**e*a,np.sign(np.sin(t))*abs(np.sin(t))**e*b],-1);za=z0+wid*.45;zb=z1-wid*.45;ph=r.uniform(0,6.28);off=r.normal(size=n+1)*pitch*.16;ws=wid*(1+r.normal(size=n+1)*.10);skew=r.normal(size=n+1)*.0022
    for i in range(n):
        t=np.linspace(0,2*np.pi,seg+1);u=(i+t/(2*np.pi))/n;q=t/(2*np.pi);z=za+(zb-za)*u+off[i]*(1-q)+off[i+1]*q+(skew[i]*(1-q)+skew[i+1]*q)*np.sin(t+1.)+.0012*np.sin(3*t+i*1.7);w=(ws[i]*(1-q)+ws[i+1]*q)*(1+.10*np.sin(2*t+i*2.1)+.06*np.sin(5*t+i));p=f(t+ph);nn=nrm(np.stack([np.cos(t+ph)*b,np.sin(t+ph)*a,np.zeros_like(t)],-1));h=.0008+.0010*(i%2)+.0008*np.sin(2*t+i*3)**2;C=np.c_[p,z]+nn*h[:,None];up=nn+np.array([0,0,-.10])
        s0=r.uniform(0,.35);sh=.80+.22*r.random();L.append(rib(C,w,.0021,up,(s0,s0+.62),np.array([1.,.985,.95])*sh,row=int(r.integers(3))))
    if tail:   # knot, two short ends, threads
        for end,sg in((zb,1),(za,-1)):
            t=ph+r.uniform(.6,2.4);p=np.r_[f(np.array([t]))[0],end];nn=nrm(np.r_[np.cos(t)*b,np.sin(t)*a,0]);tg=nrm(np.cross([0,0,1.],nn));L.append(rib(np.array([p+nn*.001+tg*q*.012+nn*.0042*(1-(q)**2) for q in np.linspace(-1,1,5)]),[.010,.017,.019,.017,.010],.003,np.tile(nn,(5,1)),(.2,.3),(.80,.78,.73),row=1))
            for s in(1,-1):
                l=r.uniform(.030,.052);d=nrm(tg*s*r.uniform(.6,1.)+np.array([0,0,1.])*r.uniform(-.6,.6)*1.);q=np.linspace(0,1,5);C=p+nn*.0035+d*l*q[:,None]+nn*(.006*np.sin(q*2.6)-.010*q**2)[:,None]-np.array([0,.4,0])*l*(q**2)[:,None]*.6;L.append(rib(C,np.array([.013,.018,.021,.022,.020]),.0012,np.tile(nn,(5,1)),(.55,.75),(.88,.86,.80),row=2));e_=C[-1];dd=nrm(C[-1]-C[-2])
                for j in range(5):L.append(thread(e_+np.cross(dd,nn)*(j-2)*.0042,nrm(dd+r.normal(size=3)*.35),r.uniform(.010,.026),.0004,seed*100+j+(7 if s>0 else 0)))
    if fr is not None:
        for d in L:d['P'],d['N']=d['P']@fr.T+o,d['N']@fr.T
    else:
        for d in L:d['P']=d['P']+[c[0],c[1],0]
    return L
def ring(c,rx_,ry,tk,vc,ax='z',n=12):
    t=np.arange(n+1)/n*2*np.pi;C=np.zeros((n+1,3));C[:,0]=np.cos(t)*rx_;C[:,1 if ax=='z' else 2]=np.sin(t)*ry;L=[]
    m=6;a=np.arange(m+1)/m*2*np.pi;d=nrm(np.gradient(C,axis=0));d[0]=d[-1]=nrm(C[1]-C[-2]);b=np.array([0,0,1.]) if ax=='z' else np.array([0,1.,0]);x=np.cross(d,b);P=C[:,None]+tk*(np.cos(a)[None,:,None]*x[:,None]+np.sin(a)[None,:,None]*b);N=P-C[:,None];i=np.arange((n+1)*(m+1)).reshape(n+1,m+1);F=np.r_[np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)];P=P.reshape(-1,3)+c
    return fix(dict(P=P,N=nrm(N.reshape(-1,3)),F=F,mat='gun',vc=np.tile(vc,(len(P),1)).astype(float),kind=0,lat=True))
def parts():
    """(piece, kind) kind 0 steel, 1 plastic, 2 bright steel"""
    L=[];g=lambda *a,k=0,**q:(lambda d:L.append(dict(d,mat='gun',kind=k,lat=False)))(prism(*a,**q));bx=lambda c,s,vc=ONE,b=.0015,k=0:L.append(dict(box(c,s,'gun',vc,b),kind=k,lat=False))
    lt=lambda pr,c=(0,0,0),ax='z',n=16,vc=ONE,k=0,**q:L.append(dict(lathe(pr,'gun',vc,c,ax,n,**q),kind=k,lat=ax!='x' and 'fr' not in q))
    m='gun'
    # upper receiver, lower receiver, flared magazine well, guard, port frame, bolt with its open cover, deflector, assist, charging handle
    g([(-.058,.047),(.140,.047),(.140,.074),(.128,.078),(-.045,.079),(-.062,.070)],.0300,m,ONE,.0035);g([(-.055,.022),(.055,.022),(.128,.024),(.140,.030),(.140,.0462),(-.062,.0462),(-.062,.034)],.0265,m,ONE,.002)
    g([(-.052,.024),(-.060,.010),(-.034,-.002),(.020,-.004),(.056,-.004),(.060,.004),(.060,.024)],.0225,m,ONE,.002);g([(.056,.026),(.056,-.022),(.053,-.032),(.127,-.026),(.128,-.016),(.130,.026)],.0290,m,ONE,.0025);g([(.051,-.0325),(.128,-.0265),(.128,-.0205),(.052,-.0265)],.0325,m,ONE,.002)
    g([(.008,-.004),(.014,-.027),(.050,-.030),(.058,-.014),(.058,-.004),(.052,-.004),(.050,-.023),(.018,-.021),(.015,-.004)],.0125,m,ONE,.001);g([(.024,-.004),(.028,-.014),(.034,-.022),(.037,-.021),(.033,-.012),(.031,-.004)],.0055,m,ONE,.0008,k=2)
    g([(.040,.0485),(.108,.0485),(.108,.0705),(.040,.0705)],.004,m,ONE,.0008,x=-.0148);bx((-.0163,.0598,.074),(.0016,.0150,.058),(1.5,1.5,1.5),.0006,2);L.append(dict(T.turned(box((-.0168,.0430,.074),(.0016,.0165,.060),'gun',(1.15,1.15,1.15),.0006),np.array([[np.cos(-.55),-np.sin(-.55),0],[np.sin(-.55),np.cos(-.55),0],[0,0,1.]]),np.array([-.0168,.0500,.074])),kind=0,lat=False))
    g([(.022,.050),(.040,.050),(.040,.069),(.030,.069)],.009,m,ONE,.002,x=-.0165);lt([(0,.0),(0,.0085),(.012,.0085),(.0135,.0062),(.020,.0062),(.021,0)],(-.0145,.063,-.006),fr=np.array([[-.5,0,-.866],[0,1,0],[.866,0,-.5]]),n=10);bx((0,.0765,-.064),(.030,.006,.010),ONE,.0015);bx((0,.0765,-.056),(.013,.006,.020))
    # lever, catch, button, pins
    lt([(0,0),(0,.0058),(.0034,.0058),(.0042,.0045),(.0042,0)],(.0130,.0315,-.018),'x',12);g([(-.018,.0285),(.010,.0305),(.011,.0335),(-.018,.0345)],.0028,m,ONE,.0007,x=.0168);g([(.048,.022),(.058,.022),(.060,.044),(.050,.043)],.0045,m,ONE,.001,x=.0148);lt([(0,0),(0,.0050),(.0035,.0050),(.0035,0)],(-.0165,.0230,.047),'x',10)
    for z,y in((-.044,.0335),(.120,.0335),(-.004,.0270),(.026,.0270)):lt([(-.0150,0),(-.0150,.0034),(.0150,.0034),(.0150,0)],(0,y,z),'x',8,(1.35,1.33,1.28),2)
    # grip with finger rests, magazine with ribs and floor plate
    g([(-.034,.004),(.001,.004),(.004,-.016),(-.001,-.030),(.000,-.040),(-.008,-.055),(-.007,-.064),(-.017,-.094),(-.021,-.099),(-.050,-.096),(-.052,-.088),(-.045,-.058),(-.040,-.028)],.0285,m,ONE,.006,k=1)
    a=[(.068,-.020),(.120,-.018),(.124,-.055),(.132,-.095),(.146,-.166),(.093,-.177),(.080,-.115),(.072,-.070)];g(a,.0220,m,ONE,.0025,k=0);g([(.084,-.115),(.086,-.170),(.094,-.176),(.088,-.118)],.0240,m,ONE,.001);g([(.122,-.080),(.130,-.082),(.144,-.160),(.136,-.162)],.0240,m,ONE,.001);g([(.089,-.171),(.149,-.159),(.151,-.168),(.147,-.173),(.092,-.185),(.088,-.180)],.0275,m,ONE,.002,k=1)
    # rail, rear sight, short tube of the sight with its rings
    bx((0,.0815,.046),(.0165,.006,.176));[bx((0,.0868,-.036+.0118*i),(.0212,.0052,.0062),ONE,.0008) for i in range(15)]
    # buffer tube, stock with a cheek rest and rubber plate
    lt([(-.255,0),(-.255,.0155),(-.066,.0155),(-.064,.0190),(-.056,.0190),(-.056,0)],(0,.054,0));g([(-.150,.076),(-.180,.079),(-.285,.079),(-.303,.076),(-.309,-.050),(-.298,-.054),(-.280,-.034),(-.215,.012),(-.178,.026),(-.150,.030)],.0330,m,ONE,.006,k=1);g([(-.165,.066),(-.280,.066),(-.280,.050),(-.165,.050)],.0390,m,ONE,.004,k=1)
    g([(-.298,-.058),(-.312,-.058),(-.319,-.050),(-.315,.078),(-.310,.083),(-.300,.082)],.0365,m,ONE,.004,k=1);g([(-.215,.018),(-.170,.024),(-.182,-.004),(-.200,-.012),(-.200,.002)],.0100,m,ONE,.002,k=1)
    # handguard with slots, front ring, rails above; gas block with sight, barrel, brake
    lt([(.138,.020),(.139,.0275),(.151,.0280),(.156,.0245),(.392,.0230),(.396,.0245),(.405,.0245),(.407,.010)],(0,Y0+.006,0),n=20,k=1);[bx((0,.0765,.168+.0135*i),(.0200,.0055,.0070),ONE,.0008) for i in range(17)];bx((0,.0725,.276),(.0150,.0050,.232))
    lt([(.40,.0088),(.468,.0088),(.470,.0076),(.590,.0073)],(0,Y0,0),n=12);lt([(.436,.0132),(.470,.0132),(.471,.008)],(0,Y0,0),n=12);g([(.432,.054),(.474,.054),(.469,.064),(.463,.090),(.460,.104),(.453,.104),(.449,.070)],.0110,m,ONE,.0015);g([(.405,.053),(.440,.053),(.460,.094),(.454,.098)],.0060,m,ONE,.0008);[bx((s*.0068,.098,.457),(.0022,.016,.010),ONE,.0006) for s in(1,-1)];bx((0,.030,.452),(.010,.012,.018),ONE,.001)
    lt([(.560,.0073),(.560,.0100),(.566,.0114),(.572,.0096),(.576,.0114),(.606,.0114),(.613,.0106),(.615,.0055),(.600,.004)],(0,Y0,0),n=14)
    g([(-.034,.089),(-.004,.089),(-.008,.106),(-.014,.122),(-.026,.122),(-.032,.106)],.0140,m,ONE,.0015);lt([(-.0045,0),(-.0045,.0085),(.0045,.0085),(.0045,0)],(.0110,.108,-.020),'x',12);lt([(-.003,.004),(-.003,.0085),(.003,.0085),(.003,.004)],(0,.120,-.018),n=12)
    # loops for the sling
    L.append(ring((0,-.034,-.292),.0125,.0090,.0017,(1.2,1.2,1.2)));L.append(ring((0,.0165,.415),.0125,.0085,.0017,(1.2,1.2,1.2)));bx((0,.0245,.415),(.012,.010,.014),ONE,.0015);bx((0,-.0250,-.292),(.012,.012,.014),ONE,.0015)
    return L
def cloths():
    a=rx(9);return wound(.030,.098,.0118,.0275,fr=np.array([[1,0,0],[0,.18,-.984],[0,.984,.18]]),o=(0,-.020,.092),seed=4,seg=12,pitch=.022,k=5)+wound(-.150,-.070,.0170,.0180,(0,.054),seed=9,seg=12)+wound(.158,.292,.0238,.0238,(0,Y0+.006),seed=2,seg=16,k=2.1,pitch=.0245)+wound(.318,.388,.0228,.0228,(0,Y0+.006),seed=12,seg=16,k=2.1,pitch=.026)
def sheet(L,seed=5):
    """both sides painted from the parts themselves: how far out every point lies gives edges, hollows and wear"""
    from embreex import rtcore_scene as rs;from embreex.mesh_construction import TriangleMesh
    P=np.concatenate([d['P'] for d in L]);o=np.r_[0,np.cumsum([len(d['P']) for d in L])[:-1]];F=np.concatenate([d['F']+a for d,a in zip(L,o)]);pid=np.concatenate([np.full(len(d['F']),d['kind']) for d in L]);sc=rs.EmbreeScene();TriangleMesh(sc,P[F].astype(np.float32));zz,yy=np.meshgrid(Z0+(np.arange(SW)+.5)/PXM,YB-(np.arange(SH)+.5)/PXM);R=[]
    for side in(1,-1):
        O=np.stack([np.full(zz.size,side*.2),yy.ravel(),zz.ravel()],1).astype(np.float32);D=np.tile(np.float32([-side,0,0]),(len(O),1));q=sc.run(O,D,output=1) if False else None;t=sc.run(O,D,query='DISTANCE').reshape(SH,SW);i=sc.run(O,D,query='INTERSECT').reshape(SH,SW);hit=i>=0;H=np.where(hit,.2-t,-.004).astype(np.float32);K=np.where(hit,pid[np.maximum(i,0)],0)
        X=lambda z:(z-Z0)*PXM;Y=lambda y:(YB-y)*PXM;W=np.zeros((SH,SW),np.float32)
        def line(p,dp=.0006,w=2):
            m=np.zeros((SH,SW),np.float32);cv2.polylines(m,[np.round(np.array([(X(a),Y(b)) for a,b in p])*8).astype(np.int32)],False,1.,w,cv2.LINE_AA,3);W[:]-=m*dp
        def disc(z,y,r,dp):
            m=np.zeros((SH,SW),np.float32);cv2.circle(m,(int(X(z)*8),int(Y(y)*8)),int(r*PXM*8),1.,-1,cv2.LINE_AA,3);W[:]+=m*dp
        def slot(z0,z1,y,r,dp):
            m=np.zeros((SH,SW),np.float32);cv2.line(m,(int(X(z0)*8),int(Y(y)*8)),(int(X(z1)*8),int(Y(y)*8)),1.,max(1,int(2*r*PXM)),cv2.LINE_AA,3);W[:]-=m*dp
        # lines of the parts, screws, slots, checkering
        line([(.062,.022),(.062,-.012),(.122,-.008),(.122,.020)],.0005);line([(-.050,.040),(.050,.040)],.0003,1);line([(-.045,.064),(.030,.064)],.0004,1);[disc(z,y,.0012,-.0006) for z,y in((-.044,.0335),(.120,.0335),(-.004,.027),(.026,.027))]
        for z in np.arange(.166,.392,.026):slot(z,z+.013,Y0+.018,.0026,.0060);slot(z,z+.013,Y0-.006,.0026,.0060)
        slot(-.272,-.215,.040,.0032,.005);slot(-.285,-.262,.010,.0030,.005);[line([(-.317,y),(-.300,y)],.0008,2) for y in np.arange(-.050,.078,.0062)];slot(-.297,-.287,-.030,.0022,.008)
        for q in np.linspace(0,1,4):line([(.080+.028*q,-.040),(.086+.030*q,-.085),(.098+.034*q,-.160)],.0007,2)
        gm=(zz<.002)&(zz>-.052)&(yy<-.022)&(yy>-.090)&(K==1);W-=np.where(gm,.0004*(.5+.5*np.sin((zz*.94+yy*.34)*2*np.pi/.0030)*np.sin((yy*.94-zz*.34)*2*np.pi/.0030)),0).astype(np.float32);disc(-.026,-.050,.0032,-.0008)
        for z in np.arange(-.062,-.052,.0024):line([(z,.0735),(z,.079)],.0006,1)
        for z in(.576,.586,.596):slot(z,z+.004,Y0,.0032,.005)
        R.append((H+W,K,hit))
    out=[];g=T.fbm if hasattr(T,'fbm') else None
    from hood3 import noise2
    for s,(H,K,hit) in enumerate(R):
        big=noise2(SH,SW,90,seed+s,5,.6);mid=noise2(SH,SW,14,seed+10+s,4,.65);fine=noise2(SH,SW,3,seed+20+s,2,.6);bl=lambda v,q:cv2.GaussianBlur(v,(0,0),q);Hc=np.clip(H,-.002,None);hi=np.clip((Hc-bl(Hc,2.4))/.0007,0,1.3)+.6*np.clip((Hc-bl(Hc,6))/.0025,0,1);lo=np.clip((bl(H,3.)-H)/.0007,0,1.2)*.6+np.clip((bl(H,9)-H)/.003,0,1)*.6
        wear=np.clip(hi*sm((mid*.7+big*.6+.75)/1.5),0,1);rub=sm((big+.55*mid-1.6)/1.2)*.18;scr=np.zeros((SH,SW),np.float32);r=np.random.default_rng(seed+s)
        for _ in range(170):x,y=r.uniform(0,SW),r.uniform(0,SH);an=r.normal(0,.5);l=r.uniform(6,60);cv2.line(scr,(int(x*8),int(y*8)),(int((x+np.cos(an)*l)*8),int((y+np.sin(an)*l)*8)),float(r.uniform(.2,.9)),1,cv2.LINE_AA,3)
        wear=np.clip(wear+rub+scr*.45,0,1);pl=K==1;base=np.where(pl[...,None],np.array([.215,.215,.205]),np.array([.262,.266,.272]));base=np.where((K==2)[...,None],np.array([.40,.395,.385]),base);C=base*(1+.07*big+.05*mid+.04*fine)[...,None];C=C*(1-.62*np.clip(lo,0,1))[...,None];wc=np.where(pl[...,None],np.array([.40,.395,.37]),np.array([.60,.595,.58]));w=(wear*np.where(pl,.55,.85))[...,None];C=C*(1-w)+wc*w
        fr=np.clip(lo*1.3,0,1)*sm((big*.8+mid*.6-.75)/.9)*.45+sm((mid+.8*big-2.9)/.5)*.30;C=C*(1-fr[...,None])+np.array([.80,.82,.85])*fr[...,None]   # frost and snow dust in the corners
        met=np.where(pl,0,.55+.4*wear)*(1-fr);ro=np.where(pl,.66,.52)-.16*wear+.05*mid+.3*fr;gx=np.clip((np.roll(Hc,-1,1)-np.roll(Hc,1,1))*PXM/2,-1.1,1.1);gy=np.clip((np.roll(Hc,-1,0)-np.roll(Hc,1,0))*PXM/2,-1.1,1.1);s_=-1 if s==0 else 1
        N=nrm(np.stack([-gx*.8,gy*.8,np.ones_like(gx)],-1)).astype(np.float32);N=nrm(N+np.stack([-(np.roll(fine,-1,1)-fine)*.03,(np.roll(fine,-1,0)-fine)*.03,0*fine],-1));out.append((np.clip(C,0,1),N*.5+.5,np.stack([np.clip(1-.55*lo,.3,1),np.clip(ro,.25,.95),met],-1)))
    return out
def strips(W=1024,H=384,seed=8):
    """three torn strips one above the other: coarse weave, frayed edges, dirt"""
    from hood3 import noise2
    y,x=np.mgrid[0:H,0:W];h=H//3;v=((y%h)+.5)/h;big=noise2(H,W,120,seed,4);mid=noise2(H,W,16,seed+1,4);fi=noise2(H,W,3,seed+2,2);wx=np.sin(x*2*np.pi/6+.5*mid);wy=np.sin(y*2*np.pi/6+.5*mid);wv=np.where(((x//3+y//3)%2)==0,wx,wy)*.5+.3*fi;ed=np.minimum(v,1-v)+.012*np.interp(np.arange(W),np.arange(0,W+8,8),np.random.default_rng(seed).normal(size=W//8+1))[None];fray=sm((.13-ed)/.09);thr=np.sin(y*2*np.pi/4.5+1.5*noise2(H,W,40,seed+3,2))
    d=sm((big+.5*mid-.1)/1.6);C=np.array([.660,.635,.575])*(1+.05*mid+.055*wv)[...,None]*(1-.34*d[...,None]*np.array([.85,1,1.2]));C=C*(1-fray*(.34+.16*thr))[...,None];cr=np.exp(-(np.sin(v*7+.8*big+x/W*3)/.16)**2)*.18;C=C*(1-cr)[...,None]
    Hh=wv*.5+.7*thr*fray+.9*big-cr*4;N=nrm(np.stack([-(np.roll(Hh,-1,1)-np.roll(Hh,1,1))*.30,(np.roll(Hh,-1,0)-np.roll(Hh,1,0))*.30,np.ones_like(Hh)],-1));return np.clip(C,0,1),N*.5+.5,np.stack([1-.4*fray,np.full((H,W),.95),np.zeros((H,W))],-1)
def carbine():
    G=parts();L=[]
    for d in G:
        P,N=d['P'],d['N'];s=np.where(N[:,0]>=0,0,1)
        if d['lat']:   # turned parts: every face takes one side
            fs=(np.cross(P[d['F'][:,1]]-P[d['F'][:,0]],P[d['F'][:,2]]-P[d['F'][:,0]])[:,0]<0).astype(int);F=d['F'];Pn=P[F].reshape(-1,3);Nn=N[F].reshape(-1,3);d=dict(d,P=Pn,N=Nn,F=np.arange(len(Pn)).reshape(-1,3),vc=d['vc'][F].reshape(-1,3));P,N=Pn,Nn;s=np.repeat(fs,3);sd=np.ones(len(P),bool)
        else:sd=np.abs(N[:,0])>.5
        u=np.stack([(P[:,2]-Z0)*PXM,(YB-P[:,1])*PXM+1024+s*(SH+4)],-1)/SIZE;uq=T.uv(dict(d,mat='metal'))*.5;d['UV2']=np.where(sd[:,None],u,uq);e=np.where(sd,1.,1.15);d['vc']=d['vc']*e[:,None];L.append(d)
    for d in cloths():d['UV2']=np.stack([.5+d['UV'][:,0]*.49+.004,(d['row']*128+3+d['UV'][:,1]*122)/SIZE],-1);L.append(d)
    return L,G
def atlas(q,G):
    """the four quarters of things.py (1024), the strips and the two sides of the carbine in one 2048 picture"""
    st=strips();sh=sheet(G);O=[]
    for k,bg in((0,.25),(1,(.5,.5,1.)),(2,(1,.7,0))):
        a=np.zeros((SIZE,SIZE,3),np.float32);a[:]=bg;a[:1024,:1024]=q[k];a[:384,1024:]=st[k]
        for s in(0,1):y=1024+s*(SH+4);a[y:y+SH,:SW]=sh[s][k]
        O.append(a)
    return O
