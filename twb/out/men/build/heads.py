"""what is on and in the hood: knitted head, goggles down and up, Garrow's face and neck, fleece collar, hood laid back"""
from pieces import *;import pickle,sys
lum=lambda c:c.C@np.array([.3,.59,.11]);big=lambda m,n:cv2.dilate(m.astype(np.uint8),np.ones((n,n)))>0
g2=lambda t:{float(g2t(k)):v for k,v in t.items()}
KNIT={34:(4,40,62),36:(14,28,76),42:(27,8,98),50:(35.5,-6,112),58:(42.5,-15,121),66:(46,-21,127),74:(48.5,-25,130),82:(51.5,-28,133),90:(55,-30,134),106:(56,-30,134),122:(56,-27,136),130:(53.5,-24,138),138:(48,-20,139),146:(45,-17,136),154:(43.5,-14,131),162:(42.5,-11,127),170:(41.5,-9,123),178:(41,-9,112),186:(41.5,-10,104),195:(44,-12,102),205:(48,-15,104),215:(52,-18,106),230:(58,-24,108)}
def knit(src='g_hat',c0=199,step=.6):
    t={k:(-a*K,a*K,b,c) for k,(a,b,c) in g2(KNIT).items()};c=piece(t,step,2.1);v=View(src,'front',c0,[src+'_0'],True);yg=998-(1300-c.y[:,None])/K;x=c.P[...,0]/K
    c.look([(v,1.)],power=1.2);l=lum(c);h=c.wc<.10;gg=(yg>88)&(yg<(141-14*np.exp(-(x/9)**2)))&(c.N[...,2]>0)&(abs(x)<62);h|=gg;h|=(yg>143)&(abs(x)>40);h|=big((l>.42),5);h|=yg>205;hole=big(h,5)
    # goggles first by painting, sides and back by carrying the ribs on
    from lama import inpaint
    f=(c.N[...,2]>.35)&(yg<205)&(yg>50);B=pyrfill(np.where(hole[...,None],0,c.C),(~hole).astype(np.float32));I=inpaint(np.where(hole[...,None],B,c.C),hole&f,True);c.C=np.where((hole&f)[...,None],I,c.C);c.wc=np.where(hole&~f,0,1.);c.folds(L=25,lim=4);d=c.D.copy();d[hole]=0;c.D=d
    # a knitted pattern of its own where the picture does not reach: ribs and stitches
    H,Q=c.shape;xx=c.P[...,0]/K;u=(np.arange(Q)+.5)/Q*Q;rib=np.cos(2*np.pi*u/(Q/92))[None]*np.ones((H,1));st=np.cos(2*np.pi*(np.arange(H)[:,None]/6.2+.25*np.sign(np.sin(2*np.pi*u/(Q/92)))[None]));r=np.random.default_rng(1);nz=cv2.GaussianBlur(r.normal(size=c.shape).astype(np.float32),(0,0),14)*14
    see=sm((c.N[...,2]-.45)/.2)*(~hole|(f&hole));see=cv2.GaussianBlur((see*(yg<196)).astype(np.float32),(0,0),4);base=np.median(c.C[(see>.9)&(yg<88)],0);base2=np.median(c.C[(see>.9)&(yg>146)&(yg<175)],0);t=sm((yg-88)/40)[...,None];A=(base*(1-t)+base2*t)*(.86+.20*rib+.07*st+.05*nz)[...,None]
    c.C=np.clip(c.C*see[...,None]+A*(1-see[...,None]),0,1).astype(np.float32);l=cv2.GaussianBlur(lum(c).astype(np.float32),(0,0),1.);r=l-cv2.GaussianBlur(l,(0,0),7);c.D=(cv2.GaussianBlur(c.D,(0,0),2)*see+np.clip(r*14,-1.6,1.6)*see+(rib*.75+st*.2)*(1-see)).astype(np.float32)
    # turned-up edge of the hat, all round
    c.D=c.D+2.6*sm((yg-66)/3)*sm((91-yg)/3)*(1-see)
    # the goggles press the wool in
    c.D=c.D-11*sm((58-abs(xx))/12)*sm((yg-88)/8)*sm((146-14*np.exp(-(xx/9)**2)-yg)/8)*(c.N[...,2]>0);c.wc=np.ones(c.shape);return c
def openchart(y,x,z,step):
    """front relief: rows y, columns x (both 1d), z(y,x)"""
    X,Y=np.meshgrid(x,y);c=Chart.rings(y,X,z(Y,X),int((x[-1]-x[0])*1.12/step));return c
OUT=[(135,174),(150,166),(165,161),(200,155),(250,152),(300,155),(335,160),(355,167),(367,177),(371,190),(372,215),(369,240),(356,256),(335,266),(315,275),(300,277),(286,271),(273,257),(262,246),(250,242),(240,246),(229,257),(215,271),(200,278),(180,274),(160,263),(140,251),(131,238),(127,215),(128,190)]
LENS=[(146,184),(155,176),(200,172),(250,170),(300,171),(345,174),(354,184),(356,215),(350,243),(335,254),(312,262),(298,262),(285,252),(272,236),(258,226),(245,225),(232,231),(218,248),(203,262),(190,263),(170,255),(150,243),(143,228),(142,200)]
OUTU=[(172,192),(177,150),(190,118),(215,92),(250,74),(290,62),(328,57),(370,60),(410,72),(445,92),(470,118),(478,150),(483,190),(478,196),(463,205),(462,214),(440,224),(405,226),(385,217),(366,198),(350,176),(338,164),(326,160),(314,166),(300,184),(285,206),(268,222),(240,226),(205,224),(192,212),(190,203),(173,198)]
LENSU=[(188,182),(191,150),(205,118),(230,96),(262,82),(300,76),(328,74),(365,76),(402,84),(432,97),(455,118),(465,150),(468,182),(440,187),(405,187),(385,178),(366,152),(348,132),(328,126),(308,132),(292,150),(275,175),(262,184),(230,186)]
def goggles(V,up=False,step=.42):
    if not up:
        v=copy(V['gh']);v.lit=v.im;ax=(2.556,252);ay=(2.484,18-2.484*33.3);tx=lambda p:np.array([((a-ax[0*0+1])/ax[0]*K,g2t((b-ay[1])/ay[0])) for a,b in p]);y=np.arange(g2t(87),g2t(145),step);x=np.linspace(-51*K,51*K,400)
        zf=lambda Y,X:np.interp(Y,[g2t(90),g2t(100),g2t(120),g2t(140)],[142,147,145,140])-44*(abs(X)/(47*K))**2.3
        o,l=tx(OUT),tx(LENS)
    else:
        v=View('t_hood','front',0,['t_hood'],af=(2.587,328.5,2.587,-36.5));tx=lambda p:np.array([((a-328.5)/2.587,(b+36.5)/2.587) for a,b in p]);y=np.arange(34,104,step);x=np.linspace(-68,68,400);zf=lambda Y,X:158-(101-Y)*.72-46*(abs(X)/60)**2.4;o,l=tx(OUTU),tx(LENSU);v.im=v.im.copy()
        # letters on the frame are painted over
        m=np.zeros(v.a.shape,np.uint8);cv2.fillPoly(m,[np.array([(292,57),(375,57),(375,73),(292,73)],np.int32)],255);cv2.fillPoly(m,[np.array([(418,186),(455,186),(455,205),(418,205)],np.int32)],255);v.im=cv2.inpaint((v.im*255).astype(np.uint8),m,5,cv2.INPAINT_TELEA).astype(np.float32)/255
        for i in range(3):v.N[...,i]=np.where(m>0,cv2.blur(v.N[...,i],(41,3)),v.N[...,i])
    c=openchart(y,x,zf,step);c.look([(v,1.)],power=.1);c.folds(L=30,lim=6)
    P=c.P;q=lambda poly:np.array([[cv2.pointPolygonTest((poly*16).astype(np.float32).reshape(-1,1,2),(float(a)*16,float(-b)*16),True)/16 for a,b in r] for r in P[::2,::2,:2]],np.float32);R=lambda A:cv2.resize(A,(c.shape[1],c.shape[0]),interpolation=cv2.INTER_LINEAR)
    c.phi=R(q(o));c.lens=np.clip(R(q(l))/.8+.5,0,1);c.D=c.D*(1-c.lens)+(cv2.GaussianBlur(c.D,(0,0),9)*.3-2.2)*c.lens;c.wc=np.ones(c.shape);c.C=np.clip(c.C,0,1).astype(np.float32);return c
FACE={38:(17,30,72),46:(33,8,98),53.5:(41.5,-4,112),62:(49,-11,120),69:(54.5,-15,121),84.5:(59,-19,121),100:(60,-21,124),108:(58.5,-21,126),116:(55.5,-20,125),128:(51,-18,119),146:(49,-13,119),162:(47.5,-9,120),177:(45.5,-7,121),190:(43,-6,119),200:(39.5,-6,117),208:(36.5,-6,115),214:(35.5,-6,108),219:(36,-7,97),224:(37.5,-7,86),232:(40,-8,80),247:(42,-10,80),268:(46,-14,84)}
def face(V,step=.4):
    b=View('t_bare','front',0,['t_bare'],af=(2.587,331.,2.587,290-127*2.587));s=copy(V['tr']);s.lit=None;hsv=cv2.cvtColor((b.im*255).astype(np.uint8),cv2.COLOR_RGB2HSV);sk=np.zeros(b.a.shape,np.uint8);cv2.fillPoly(sk,[np.array([(225,160),(300,140),(430,150),(450,250),(450,400),(420,490),(330,520),(250,480),(215,400),(210,250)],np.int32)],1)
    b.delight(sk*(hsv[...,2]>60),.55);s.lit=s.im;t={k:(-a,a,z0,z1) for k,(a,z0,z1) in FACE.items()};c=piece(t,step,{38:2.,100:2.25,146:2.2,200:2.15,224:2.,268:2.})
    X,Y,Z=c.P[...,0],-c.P[...,1],c.P[...,2];neck=lambda P,N:1-sm((-P[...,1]-176)/6)*sm((P[...,2]*-1+70)/8);fr=lambda P,N:1-((abs(P[...,0])>47.5)&(-P[...,1]>110)&(-P[...,1]<166))
    sl=Mirror(s);side=lambda P,N:(-P[...,1]<172)*(1-sm((P[...,2]-75)/25))*.5
    # brightness of the side picture brought to that of the front one
    c.look([(b,1.,fr)],power=1.);C0,w0=c.C,c.wc;c.look([(s,1.,side)],power=1.);m=(w0>.15)&(c.wc>.05);g=np.median(C0[m]/np.maximum(c.C[m],.02),0) if m.any() else 1;s.lit=np.clip(s.im*g,0,1);sl=Mirror(s)
    c.look([(b,1.,fr),(s,1.,side),(sl,1.,side)],power=1.3);c.folds(L=90,lim=34,clampn=.22)
    v=(Y>222)&((abs(X)>39)|(Y>np.interp(abs(X),[0,12,31,39],[281,254,234,226])));h=v|(c.wc<.04)|((Y<62)&(c.N[...,2]<.5))|((Y>166)&(Z<62));c.D=c.D*(1-cv2.GaussianBlur(big(h,9).astype(np.float32),(0,0),4));return c,big(h,7)
def orings(tab,step,nf=2.2,nb=2.3):
    """rings open at the front. y -> half width, z of the widest place, back, front edge, opening to his right, to his left"""
    k0,k1=min(tab),max(tab);y=np.linspace(k0,k1,6000);pt=[(k,*v) for k,v in tab.items()];p=curve(pt,y);d=np.abs(np.diff(p,axis=0)).max(1);s=np.r_[0,np.cumsum(np.hypot(np.diff(y),d))];n=int(s[-1]/step)+1;yy=np.interp(np.linspace(0,s[-1],n),s,y);p=curve(pt,yy);w,zw,zb,zr,ol,orr=[p[:,i:i+1] for i in range(6)];a=np.linspace(0,1,600)[None]*np.pi/2
    def side(o):
        x1=o+(w-o)*np.sin(a)**(2/nf);z1=zw+(zr-zw)*np.cos(a)**(2/nf);x2=w*np.cos(a)**(2/nb);z2=zw+(zb-zw)*np.sin(a)**(2/nb);return np.c_[x1,x2[:,1:]],np.c_[z1,z2[:,1:]]
    xl,zl=side(orr);xr,z_=side(ol);X=np.c_[xl,-xr[:,-2::-1]];Z=np.c_[zl,z_[:,-2::-1]];L=np.hypot(np.diff(X),np.diff(Z)).sum(1);return Chart.rings(yy,X,Z,int(np.percentile(L,85)/step)//8*8)
BARE=dict(af=(2.587,331.,2.587,290-127*2.587))
FLEECE={171:(34,0,-9,2,33,33),176:(38,0,-10,14,36,36),186:(43,10,-12,32,41,41),200:(46,20,-14,54,43,43),219:(49,28,-17,82,42,42),230:(50,30,-18,106,39,39),241:(52,32,-20,110,27,27),256:(55,34,-23,104,12.5,12.5),270:(58,35,-26,106,5,5),284:(60,36,-30,112,.5,.5),300:(62,36,-34,118,.3,.3)}
COWL={176:(30,-55,-63,-54,29,29),179:(50,-45,-66,-50,48,48),190:(80,-28,-74,-30,77,77),203:(94,-15,-79,-2,90,90),215:(104,-10,-83,20,97,97),226:(110,-8,-88,42,92,96),233:(111,-6,-92,58,78,94),240:(110,-6,-97,72,50,85),251:(107,-6,-103,92,31,69),262:(104,-4,-104,104,21,54),281:(100,0,-98,122,11,27),303:(98,4,-86,132,1,2),312:(97,4,-80,134,.3,.3)}
def fleece(V,step=.62):
    c=orings(FLEECE,step);b=View('t_bare','front',0,['t_bare'],**BARE);s=copy(V['tr']);s.lit=s.im;q=lambda pts:np.array(pts,np.int32)
    m=np.zeros(b.a.shape,np.uint8)
    for p in([(180,552),(185,470),(215,430),(228,450),(232,540),(262,590),(300,640),(322,690),(318,757),(300,700),(262,640),(225,600),(190,572)],[(478,552),(470,470),(455,425),(440,470),(436,545),(420,590),(370,635),(338,700),(338,757),(352,700),(400,640),(450,590)]):cv2.fillPoly(m,[q(p)],1)
    b.ok=m.astype(np.float32);m=np.zeros(s.a.shape,np.uint8);cv2.fillPoly(m,[q([(118,177),(150,186),(180,205),(205,223),(236,242),(224,262),(200,240),(170,222),(130,200),(100,188)])],1);s.ok=m.astype(np.float32);l=Mirror(s)
    c.look([(b,1.),(s,.6),(l,.6)],power=.8);c.folds(L=30,lim=4);finish(c,None,mirror=True,er=3)
    base=np.median(c.C[c.seen>.5],0);r=np.random.default_rng(3);n=cv2.GaussianBlur(r.normal(size=c.shape).astype(np.float32),(0,0),1.6)*3.6;c.C=np.clip(c.C*(1-c.seen[...,None])*0+(c.C*c.seen[...,None]+(base*(1+.10*n[...,None]))*(1-c.seen[...,None])),0,1).astype(np.float32);c.D=c.D+n*.35;return c
def cowl(V,T,step=.72):
    c=orings(COWL,step,2.0,2.2);b=View('t_bare','front',0,['t_bare'],**BARE);b.delight(coatmask(b,(430,760)));s,k=(copy(V[n]) for n in('tr','tb'));s.erase([STRS],1);q=lambda pts:np.array(pts,np.int32)
    k.erase([[(150,236),(176,262),(205,288),(240,300),(262,303),(290,300),(320,290),(350,262),(378,236),(420,330),(100,330)]],1)
    s.erase([[(118,172),(176,199),(236,240),(226,262),(236,300),(250,330),(200,330),(178,262),(150,232),(120,212),(95,195)]],0);b.erase([[(104,560),(190,577),(250,612),(290,660),(328,750),(400,690),(470,640),(560,590),(575,560),(570,520),(440,420),(230,420),(100,515)]],1)
    l=Mirror(s);Y=lambda P:-P[...,1];c.look([(b,1.,lambda P,N:sm((Y(P)-218)/12)),(k,1.),(s,1.),(l,1.)],power=1.6);c.folds(L=45,lim=9)
    X,Z=c.P[...,0],c.P[...,2];y=-c.P[...,1];fl=np.where(X<0,np.interp(X,[-91,-74,-41,-21.6,-8,0],[256.5,266,274.7,287,307,309]),np.interp(X,[0,1.5,30,65,101],[309,307,301,285.5,269]));bk=303-(np.abs(X)/113)**2.2*64;t=sm((Z+30)/50);c.phi=(fl*t+bk*(1-t)+4*np.sin(np.pi*t)-y).astype(np.float32)
    ref=np.median(T.C[60:360][T.wc[60:360]>.2],0);m=np.median(c.C[c.wc>.3],0);c.C=np.clip(c.C*(ref/m)*1.03,0,1).astype(np.float32);l=lum(c);h=(c.wc<.05)|big(l<.30,5);return c,cv2.dilate(h.astype(np.uint8),np.ones((5,5)))>0
if __name__=='__main__':
    V=gviews(views());O={};T=pickle.load(open(W+'c_coat1.pkl','rb'))[0]
    for n,f in dict(knit=knit,gogd=lambda:goggles(V),gogu=lambda:goggles(V,True),face=lambda:face(V),fleece=lambda:fleece(V),cowl=lambda:cowl(V,T)).items():
        if len(sys.argv)>1 and n not in sys.argv[1:]:continue
        if n=='cowl' and len(sys.argv)>2 and sys.argv[2]=='relief':c=relief(pickle.load(open(W+'c_cowl.pkl','rb')),'c_cowl');pickle.dump(c,open(W+'c_cowl.pkl','wb'));continue
        c=f()
        if isinstance(c,tuple):c,h=c;patch(c,h,'c_'+n,box=(605,695,15,205) if n=='cowl' else None,donor=T);c.wc=np.ones(c.shape)
        print(n,c.shape);pickle.dump(c,open(W+f'c_{n}.pkl','wb'))
