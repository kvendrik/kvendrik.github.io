"""straps of webbing laid over the dressed man: rifle sling, back straps of the chest rig, straps of the pack, cuff tabs"""
from rig import *
from embreex import rtcore_scene as rs;from embreex.mesh_construction import TriangleMesh
def web(w=48,h=768,seed=3,col=(.235,.225,.180),cloth=False):
    """olive webbing: colour, height. Runs along the rows"""
    r=np.random.default_rng(seed);y,x=np.mgrid[0:h,0:w].astype(np.float32);rib=np.sin(x*2*np.pi/4.)*.5+.5;pick=np.sin(y*2*np.pi/3.+np.floor(x/4)*np.pi)*.5+.5;n=cv2.GaussianBlur(r.normal(size=(h,w)).astype(np.float32),(0,0),5)*8;m=cv2.GaussianBlur(r.normal(size=(h,w)).astype(np.float32),(0,0),18)*22;e=np.minimum(x,w-1-x);edge=1-sm((e-1)/3.)*1.
    rib=rib*(.25 if cloth else 1);l=1+.16*(rib*pick-.35)+.07*n+.12*m-.16*edge;
    if cloth:pk=sm((y-h*.70)/6);l=l*(1-.42*pk)   # hook tape at the end of the tab
    st=((np.abs(e-6)<.9)&((y//4)%2==0)).astype(np.float32);l=l*(1+.18*st);c=np.clip(np.array(col)[None,None]*l[...,None],0,1);dust=sm((m-.5)/1.2)[...,None]*.35;c=c*(1-dust)+np.array([.42,.40,.35])*dust;return c.astype(np.float32),(rib*pick*.9+st*.5-edge*.8).astype(np.float32)
class Web:
    """looks like a chart for the atlas"""
    def __init__(s,**k):
        s.C,h=web(**k);s.shape=s.C.shape[:2];g=lambda A,a:np.gradient(A,axis=a);n=np.stack([-g(h,1)*.55,g(h,0)*.55,np.ones_like(h)],-1);s.nm=nrm(n).astype(np.float32);s.ao=np.clip(.86+.14*h,0,1).astype(np.float32);s.per=False
class Body:
    """the surface things are laid on"""
    def __init__(s,O,skip=('armR','armL','glover','glovel','hood','lining','knit','gog','boot','gaiter','face','fleece','scarf','radio','sling','cuff')):
        L=[d for p,d in O if d['n'] not in skip and p=='body'];s.P=np.concatenate([d['P'][d['F']] for d in L]);s.s=rs.EmbreeScene();TriangleMesh(s.s,s.P.astype(np.float32))
    def out(s,p,a=None):
        """distance of the outermost surface from the axis of the trunk in the direction of the points p"""
        a=np.array([0,0,-.01]) if a is None else a;d=(p-a)*[1,0,1];l=np.linalg.norm(d,axis=1);d=d/l[:,None];o=(p*[0,1,0]+a+d*.9);t=s.s.run(o.astype(np.float32),(-d).astype(np.float32),query='DISTANCE');return l,np.where(t>1.2,0,.9-t),d
    def back(s,x,y,far=-.9):
        o=np.c_[x,y,np.full(len(x),far)];t=s.s.run(o.astype(np.float32),np.tile([0,0,1.],(len(x),1)).astype(np.float32),query='DISTANCE');return np.where(t>1.5,9.,far+t)
    def front(s,x,y,far=.9):
        o=np.c_[x,y,np.full(len(x),far)];t=s.s.run(o.astype(np.float32),np.tile([0,0,-1.],(len(x),1)).astype(np.float32),query='DISTANCE');return np.where(t>1.5,-9.,far-t)
    def lay(s,p,off=.004,only=True):
        l,r,d=s.out(p);k=(r+off-l);k=np.where(r<=0,0,k);k=np.maximum(k,0) if only else k;return p+d*k[:,None]
def rest(b,d,need=(-.004,.0035,.0055,.0055,.0035,-.004),pad=2):
    """a band of band(): both edges and the middle stay above the cloth along the whole way, evenly"""
    k=6;m=len(d['P'])//k;P=d['P'].reshape(m,k,3);l,r,dr=b.out(P.reshape(-1,3));l,r=l.reshape(m,k),r.reshape(m,k);mid=P[:,1:5].mean(1,keepdims=True);miss=np.where(r>0,r+np.array(need)-l,0);up=miss[:,1:5]   # how far every point has to come out
    hi=np.stack([np.maximum(up[:,0],up[:,1]),np.maximum(up[:,2],up[:,3])],1);q=np.stack([np.max([np.roll(np.pad(hi[:,j],(pad,pad),mode='edge'),s)[pad:-pad] for s in range(-pad,pad+1)],0) for j in(0,1)],1);ker=np.array([1,2,3,2,1.])/9;q=np.stack([np.convolve(np.pad(q[:,j],(2,2),mode='edge'),ker,'valid') for j in(0,1)],1);w=np.array([0,0,.2,.8,1,1.]);k_=q[:,:1]*(1-w)+q[:,1:]*w
    d['P']=(P+dr.reshape(m,k,3)*k_[...,None]).reshape(-1,3);d['B0']=d['P'].copy();return d
def settle(b,d,z0=.0,z1=.07,keep=.30,off=.003):
    """straps and panel of the chest rig at the flank and at the back lie on the coat"""
    P=d['P'];l,r,dr=b.out(P);g=l-r;t=np.where((r>0)&(g>off),(off+(g-off)*keep-g)*(1-sm((P[:,2]-z0)/(z1-z0))),0);t=np.where((r>0)&(g<.001)&(P[:,2]<z1),.001-g,t);d['P']=P+dr*t[:,None];return d
def lift(b,d,off=.011,cell=.030):
    """a piece with its own thickness (the belt with its pouches) comes out until the coat no longer shows through, evenly over a hand's breadth"""
    from scipy.spatial import cKDTree
    P=d['P'];l,r,dr=b.out(P);inn=np.zeros(len(P));t=cKDTree(P);nb=t.query_ball_point(P,cell);lo=np.array([l[i].min() for i in nb]);miss=np.where(r>0,np.maximum(r+off-np.maximum(l,lo+.009),0),0);m=np.array([miss[i].max() for i in nb]);m=np.array([m[i].mean() for i in nb]);d['P']=P+dr*np.minimum(m,.035)[:,None];d['B0']=d['P'].copy();return d
def smooth(p,n,ends=True):
    p=p.copy()
    for _ in range(n):p[1:-1]=p[1:-1]*.5+(p[:-2]+p[2:])*.25
    return p
def spaced(p,step):
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];n=max(3,int(round(s[-1]/step))+1);t=np.linspace(0,s[-1],n);return np.stack([np.interp(t,s,p[:,k]) for k in range(p.shape[1])],1),t
def band(p,nr,w,th,W,off0=0.,tex='web',dens=1.,v0=0.,dark=1.,n='strap',edge=1.):
    """ribbon along p, nr = which way its face looks, width w, thickness th. dens: metres of texture length = shape ratio of the picture"""
    t=nrm(np.gradient(p,axis=0));nr=nrm(nr-t*(nr*t).sum(1,keepdims=True));sd=np.cross(t,nr);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];h=w/2;C=[(-h,-th,-1.,.15,.30),(-h,-.0004,-.9,.5,.8),(-h*.62,th*.25,-.25,1.,1.),(h*.62,th*.25,.25,1.,1.),(h,-.0004,.9,.5,.8),(h,-th,1.,.15,.30)];P=[];N=[];U=[];V=[]
    per=w*768/48*dens
    for a,b,q,up,v in C:P.append(p+sd*a+nr*b);N.append(nrm(sd*q+nr*up));U.append(np.c_[np.full(len(p),.5+.5*np.clip(a/h,-.94,.94)),np.abs(((v0+L/per)%2)-1)*.98+.01]);V.append(np.full((len(p),3),v*dark))
    m=len(p);k=len(C);P=np.stack(P,1).reshape(-1,3);N=np.stack(N,1).reshape(-1,3);U=np.stack(U,1).reshape(-1,2);V=np.stack(V,1).reshape(-1,3);i=np.arange(m*k).reshape(m,k);F=np.concatenate([np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)]);g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
    F=np.where(((g*N[F].sum(1)).sum(1)<0)[:,None],F[:,::-1],F);d=dict(P=P,N=N,U=U,vc=V,B0=P.copy(),F=F,tex=tex,n=n);d['W']=W(P,np.repeat(L/L[-1],k)) if getattr(W,'along',0) else W(P);return d
def slab(c,t,nr,size,W,col=.35,n='strap',hole=True,tex='web'):
    """buckle: a bevelled plate, or a frame with a hole"""
    t=nrm(np.asarray(t,float));nr=nrm(nr-t*(nr@t));s=np.cross(t,nr);a,b,h=size[0]/2,size[1]/2,size[2];P=[];N=[];F=[]
    def ring(x,y,z,nn):P.append(np.array([c+s*x*i+t*y*j+nr*z for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]));N.append(np.array([nrm(s*i*nn[0]+t*j*nn[0]+nr*nn[1]) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]))
    R=[(a,b,-.002,(1,0)),(a,b,h*.7,(1,.35)),(a-.0015,b-.0015,h,(.3,1))]
    if hole:R+=[(a*.62,b*.55,h,(-.3,1)),(a*.60,b*.52,h*.25,(-1,.3))]
    for r in R:ring(*r)
    if not hole:P.append(np.array([c+nr*h]));N.append(np.array([nr]))
    P_=np.concatenate(P);N_=np.concatenate(N)
    for q in range(len(R)-1):
        for i in range(4):j=(i+1)%4;F+=[(q*4+i,q*4+j,q*4+4+j),(q*4+i,q*4+4+j,q*4+4+i)]
    if not hole:
        q=len(R)-1;F+=[(q*4+i,q*4+(i+1)%4,len(P_)-1) for i in range(4)]
    F=np.array(F);g=np.cross(P_[F[:,1]]-P_[F[:,0]],P_[F[:,2]]-P_[F[:,0]]);F=np.where(((g*N_[F].sum(1)).sum(1)<0)[:,None],F[:,::-1],F);d=dict(P=P_,N=N_,U=np.tile([[.5,.5]],(len(P_),1)),vc=np.full((len(P_),3),col),B0=P_.copy(),F=F,tex=tex,n=n);d['W']=W(P_);return d
def hull(q):
    from scipy.spatial import ConvexHull;return q[ConvexHull(q).vertices]
def section(T,o,n):
    """points where the triangles T cut the plane"""
    d=(T-o)@n;R=[]
    for i,j in((0,1),(1,2),(2,0)):k=(d[:,i]>0)!=(d[:,j]>0);u=d[k,i]/(d[k,i]-d[k,j]);R.append(T[k,i]+(T[k,j]-T[k,i])*u[:,None])
    return np.concatenate(R)
# ---- the rifle on the back
GUN=None
def gunpoints():
    global GUN
    if GUN is None:
        import things,carbine;D=dict(P=np.concatenate([d['P'] for d in carbine.parts()]));GUN=D['P'];GUN=GUN[:len(GUN)]
    return GUN
def slung(b,al=15.,grip=(-.050,1.215),lean=0.,gap=.002,soft=7.):
    """place of the rifle flat on the back: muzzle down, right side to the coat, magazine to the middle. b Body. Returns R (columns = axes of the rifle), t"""
    a=np.radians(al);z=np.array([np.sin(a),-np.cos(a),0]);y=np.array([-np.cos(a),-np.sin(a),0]);x=np.cross(y,z);R=np.stack([x,y,z],1);G=gunpoints();Q=G@R.T+np.array([*grip,0.]);s=b.back(Q[:,0],Q[:,1]);k=s<5
    # lean: two heights where it touches
    e=(s-Q[:,2])[k];yy=Q[k,1];hi=yy>1.22;m=[np.percentile(e[h_],soft) for h_ in(hi,~hi)];ym=[yy[hi].mean(),yy[~hi].mean()];sl=np.clip((m[0]-m[1])/(ym[0]-ym[1]),-.10,.10);z0=np.percentile(e-sl*(yy-1.22),soft)
    c=np.arctan(sl);Rx=np.array([[1,0,0],[0,np.cos(c),-np.sin(c)],[0,np.sin(c),np.cos(c)]]);R=Rx@R;t=np.array([*grip,z0+sl*(grip[1]-1.22)-gap]);print('  rifle on the back: z %.3f lean %.3f'%(t[2],sl));return R,t
STOCK=np.array([0.,-.041,-.292]);FORE=np.array([0.,.009,.415])   # the loops of carbine.py
def sling(b,R,t,S=(-.105,1.50),L=(.232,1.045),w=.030,wk=(.15,.55)):
    """webbing from the stock over the right shoulder, across the chest, under the left arm to the fore-end"""
    A=R@STOCK+t;Bp=R@FORE+t;S=np.array([*S,0.]);L=np.array([*L,0.]);u=nrm(L-S);z=np.array([0,0,1.]);n=np.cross(u,z);X=section(b.P,S,n);q=np.c_[(X-S)@u,X[:,2]];H=hull(q);c=H.mean(0);an=np.arctan2(H[:,1]-c[1],H[:,0]-c[0])
    # start at the back near the shoulder (u small, z negative), go over the shoulder (u smallest) to the front (z positive), to the flank (u largest)
    H=H[np.argsort(-an)];D=np.r_[H,H[:1]];d,_=spaced(D,.004);i0=np.argmin((d[:,0]-.03)**2+(d[:,1]-d[:,1].min())**2*4+(d[:,1]>c[1])*9);d=np.roll(d[:-1],-i0,0);
    if d[8,0]>d[0,0]:d=np.roll(d[::-1],1,0)
    i1=np.argmax(d[:,0]);k=min(i1+12,len(d)-1);arc=S+d[:k+1,:1]*u+d[:k+1,1:]*z;p=np.r_[A[None],arc[4:],Bp[None]];p,_=spaced(p,.012);p[1:-1]=b.lay(p[1:-1],.0045);q=smooth(p,3);q[1:-1]=b.lay(q[1:-1],.0045);p,s=spaced(q,.026)
    l,_,dd=b.out(p);nr=dd.copy();top=sm((p[:,1]-1.44)/.05)*sm((.12-abs(p[:,2]+.02))/.08);nr=nrm(nr*(1-top[:,None])+np.array([0,1.,0])*top[:,None]);nr=nrm(smooth(nr,4));nr[0]=[0,0,-1.];nr[-1]=[0,0,-1.];nr=nrm(smooth(nr,1));T3=lambda P,u_:mix(torso_w(P),one(len(P),'spine_03')*(1-(wk[0]+(wk[1]-wk[0])*sm((u_-.4)/.2)))[:,None]+one(len(P),'spine_01')*(wk[0]+(wk[1]-wk[0])*sm((u_-.4)/.2))[:,None],np.maximum(sm((.07-u_)/.07),sm((u_-.80)/.18)));T3.along=1
    return [band(p,nr,w,.0022,T3,n='sling'),slab(p[len(p)//3],p[len(p)//3+1]-p[len(p)//3-1],nr[len(p)//3],(.040,.018,.005),lambda P:torso_w(np.repeat(p[len(p)//3][None],len(P),0)),.16,'sling')]
def backstraps(b,rows,belt=True):
    """from the yoke down the back, round the flank to the back edge of the chest rig"""
    O=[]
    for x in(1,-1):
        a=np.array([[.086,1.440],[.108,1.30],[.132,1.17],[.146,1.085]]);y=np.linspace(0,1,40);p=np.stack([np.interp(y,np.linspace(0,1,4),a[:,k]) for k in(0,1)],1);p=np.c_[p[:,0]*x,p[:,1],b.back(p[:,0]*x,p[:,1])-.0035];p=smooth(p,6);nr=np.tile([0,0,-1.],(len(p),1));nr[:,0]=x*.25*y;p2,_=spaced(p,.03);n2=np.tile([0,0,-1.],(len(p2),1));n2[:,0]=x*np.linspace(0,.45,len(p2));O.append(rest(b,band(p2,n2,.028,.0024,torso_w,tex='webg')))
        th=np.linspace(np.radians(212),np.radians(172),12);f=np.stack([-np.cos(th)*.30*x*1.,np.linspace(1.092,1.115,12),np.sin(th)*.30],1);f=b.lay(f*[1,1,1],.0045,False);e=p[-1];f[0]=e+[x*.004,.006,-.001];f=smooth(f,3);nr=nrm(b.out(f)[2]);O.append(band(spaced(f,.022)[0],nrm(np.stack([np.interp(np.linspace(0,1,len(spaced(f,.022)[0])),np.linspace(0,1,12),nr[:,k]) for k in range(3)],1)),.024,.0024,torso_w,v0=.4,tex='webg'));rest(b,O[-1])
        for q,s in((int(len(p)*.42),(.036,.026,.006)),(len(p)-3,(.034,.030,.007))):W=lambda P,c=p[q]:torso_w(np.repeat(c[None],len(P),0));O.append(slab(p[q]+[0,0,-.002],p[q+2]-p[q-2],np.array([x*.2,0,-1.]),s,W,.17))
    return O
def scarfend(c,b,dx=.030):
    """the loose end of the scarf hangs down over whatever this man wears on his chest"""
    import copy;c=copy.copy(c);[c.__dict__.pop(k,None) for k in('nm','Ns','P0','P1','B0','ao')];c.P=c.P.copy();c.P[...,0]+=dx*S0;Q=warp(c.P);y=Q[:,0,1];h=len(y);z=np.max([b.front(np.full(h,x),y) for x in np.linspace(Q[0,:,0].min()+.03,Q[0,:,0].max()-.03,5)],0);z=np.where(z<-1,.10,z);k=41;z=cv2.dilate(z.astype(np.float32)[:,None],np.ones((k,1)))[:,0];z=cv2.GaussianBlur(z[:,None],(0,0),14,borderType=cv2.BORDER_REPLICATE)[:,0]
    prof=c.P[...,2]-c.P[:,:,2].mean(1,keepdims=True);c.P[...,2]=(z+.006+Z0)[:,None]*S0+prof;c.base();return c
def cuff(c,d,s,W):
    """tab that closes the cuff: lies round the outer side of the wrist"""
    from mesh import field
    field(c);h,w=c.shape;P=c.P1;N=c.Ns;r=int(np.argmin(abs(np.linalg.norm(P[:,w//2]-P[-1,w//2],axis=1)-.042)));sg=1 if s=='l' else -1
    a=N[r,:,0]*sg+.35*N[r,:,2];j0=int(a.argmax());n=int(w*.36);j=(j0+np.arange(-n//2,n//2+1))%w;p=P[r][j]+N[r][j]*.0045;p,_=spaced(smooth(p,8),.012);k=np.linspace(0,len(j)-1,len(p)).astype(int);nr=smooth(N[r][j][k],4);t=np.linspace(0,1,len(p))
    # it runs a little uphill, its end lies on the cloth
    ax=nrm(P[-1].mean(0)-P[r-60].mean(0));p=p+ax*(.004*(t-.5))[:,None]*sg;o=[band(p[::sg],nr[::sg],.026,.0036,W,tex='tab',dens=.62)]
    return o
def beltback(b,W,y0=.992):
    """the belt behind: a wide web strap from hip to hip"""
    th=np.linspace(np.radians(188),np.radians(-8),46);p=np.stack([np.cos(th)*.3,np.full(46,y0),-np.abs(np.sin(th))*.3+.0],1);p[:,2]=np.where((th<0)|(th>np.pi),np.abs(np.sin(th))*.3,p[:,2]);p=b.lay(p,.010,False);p=smooth(p,6);p,_=spaced(p,.022);return [rest(b,band(p,nrm(b.out(p)[2]),.050,.0035,W,tex='webg',dens=.6,dark=.80))]
def collar(W):
    """the open collar of the coat: a thick standing edge round the neck, falling open to both sides in front, with the teeth of the zip on its inner edge"""
    th=np.linspace(np.radians(-68),np.radians(248),58);f=np.sin(th);z=-f*.097-.018;fr=sm((-f-.15)/.8);x=np.cos(th)*(.100+.018*fr);y=1.530+.012*f-.060*fr**1.3;p=np.stack([x,y,z],1);p=smooth(p,2);out=np.stack([np.cos(th)*(1+.6*fr),.30+.9*fr,-f*(1-.25*fr)],1);o=[band(p,nrm(out),.066,.011,W,tex='tab',dens=.9,n='cowl')];o[0]['U'][:,1]=o[0]['U'][:,1]*.62
    t=nrm(np.gradient(p,axis=0));s=nrm(np.cross(t,nrm(out)));s=np.where((s[:,1]<0)[:,None],-s,s);q=p+s*.0335-nrm(out)*.004;o.append(band(q,nrm(s*.8-nrm(out)*.6),.010,.0025,W,tex='webg',dens=.5,dark=.55,n='cowl'));return o
def patches(O,seed,n):
    """pieces of cloth sewn on where the coat was torn: other places on every man"""
    r=np.random.default_rng(seed*7+1);T=next(d for _,d in O if d['n']=='torso');L=[d for _,d in O if d['n'] in('legR','legL','armR','armL')];o=[];spots=[(T,lambda P:(P[:,2]<-.10)&(P[:,1]>.86)&(P[:,1]<.95)&(abs(P[:,0])<.17)),(T,lambda P:(P[:,1]>.85)&(P[:,1]<.93)&(abs(P[:,0])>.12)),(T,lambda P:(P[:,2]<-.12)&(P[:,1]>1.12)&(P[:,1]<1.38)&(abs(P[:,0])<.15))]
    for k in r.permutation(len(spots))[:n]:
        d,f=spots[k];i=np.where(f(d['B0'])&(d['vc'][:,0]>.6))[0]
        if not len(i):continue
        i=i[r.integers(len(i))];c=d['P'][i];nn=nrm(d['N'][i]);a=r.uniform(-.5,.5);up=nrm(np.array([np.sin(a),np.cos(a),0])-nn*(nn@np.array([np.sin(a),np.cos(a),0])));sd=np.cross(up,nn);w,h=r.uniform(.045,.07),r.uniform(.05,.085);t=d['P'][d['F']];s_=rs.EmbreeScene();TriangleMesh(s_,t.astype(np.float32));g=9;U,V=np.meshgrid(np.linspace(-1,1,g),np.linspace(-1,1,g));q=c+sd*(U*w/2).reshape(-1,1)+up*(V*h/2).reshape(-1,1)+nn*.08;h_=s_.run(q.astype(np.float32),np.tile(-nn,(g*g,1)).astype(np.float32),query='DISTANCE')
        if (h_>.2).any():continue
        e=np.maximum(abs(U),abs(V)).ravel();P=q-nn*h_[:,None]+nn*(.0016*(1-sm((e-.8)/.2))+.0006)[:,None];ix=np.arange(g*g).reshape(g,g);F=np.concatenate([np.stack([ix[:-1,:-1],ix[1:,:-1],ix[1:,1:]],-1).reshape(-1,3),np.stack([ix[:-1,:-1],ix[1:,1:],ix[:-1,1:]],-1).reshape(-1,3)]);G=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);F=F if (G@nn).sum()>0 else F[:,::-1]
        _,j=__import__('scipy.spatial',fromlist=['cKDTree']).cKDTree(d['P']).query(P,k=3);Uv=np.c_[.5+U.ravel()*.46,.36+V.ravel()*.22];gr=False;o.append(dict(P=P,N=nrm(d['N'][j].mean(1)),U=Uv,vc=np.tile(([.52,.53,.54] if gr else [.92,.90,.86]),(g*g,1))*(1-.35*sm((e-.72)/.28))[:,None],B0=P.copy(),F=F,W=d['W'][j].mean(1),tex='tab',n='patch',**{k_:d[k_][j].mean(1) for k_ in d if k_[:3] in('MP_','MN_')}))
    return o
