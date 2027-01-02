"""Heavy black leather boots for the men, all made here: shaft, facings with laces, toe cap, back stay, sewn welt, thick rubber sole with blocks, old snow on toe and welt.
make(q) -> right boot in the bind pose (toe +z, up +y); picture() -> C, nm, orm (1024). python boots3.py -> look"""
import numpy as np,cv2
from hood3 import noise2
nrm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12);sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
YAW,OFF,SOLE=np.radians(-9),np.array([-.161,.004,.0]),.036
# side view: top line and bottom line of the upper (z,y), half width, shift of the middle to the inside, how flat the lower half is
K=np.array([[.1530,.058,.1535,.037,.012,.004,1.],[.1505,.074,.1520,.036,.030,.004,1.],[.142,.086,.1460,.035,.0410,.004,1.],[.125,.0935,.130,.035,.0480,.003,1.],[.098,.0975,.100,.035,.0515,.001,1.],[.070,.106,.065,.035,.0510,-.001,1.],[.046,.120,.025,.035,.0465,-.002,1.],[.026,.137,-.015,.035,.0415,-.002,1.],[.012,.154,-.055,.035,.0385,-.001,.9],[.002,.170,-.092,.036,.0370,0,.8],[-.006,.186,-.1235,.050,.0370,0,.5],[-.011,.201,-.1295,.085,.0385,0,.2],[-.014,.214,-.1265,.120,.0410,0,0],[-.015,.226,-.1240,.155,.0440,0,0],[-.014,.238,-.1240,.190,.0470,0,0],[-.012,.250,-.1260,.226,.0500,0,0]])
def surf(t,a):
    """t 0 toe .. 1 top, a angle round (0 = top line, pi = bottom line, + = outer side)"""
    k=np.clip(t,0,1)*(len(K)-1);from scipy.interpolate import PchipInterpolator as I;v=I(np.arange(len(K)),K)(k);T=v[...,0:2];B=v[...,2:4];w=v[...,4];s=v[...,5];f=v[...,6];c=(T+B)/2;d=(T-B)/2;ca,sa=np.cos(a),np.sin(a)
    e=np.where(ca<0,1-.52*f,1-.12*f);u=np.sign(ca)*np.abs(ca)**e;x=np.sign(sa)*np.abs(sa)**np.where(ca<0,1-.42*f,1.)*w;q=c+d*u[...,None];return np.stack([x+s,q[...,1],q[...,0]],-1)
def place(P):
    R=np.array([[np.cos(YAW),0,np.sin(YAW)],[0,1,0],[-np.sin(YAW),0,np.cos(YAW)]]);return P@R.T+OFF
def grid(P,U,V,flip=False):
    h,w=P.shape[:2];du=np.gradient(P,axis=1);dv=np.gradient(P,axis=0);N=nrm(np.cross(du,dv));i=np.arange(h*w).reshape(h,w);F=np.r_[np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)];return dict(P=P.reshape(-1,3),N=N.reshape(-1,3),U=U.reshape(-1,2),vc=V.reshape(-1,3),F=F)
def orient(d,c=None):
    P,F=d['P'],d['F'];g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
    if c is not None:
        o=P-c;s=np.sign((d['N']*o).sum(1));
        if (s<0).mean()>.5:d['N']=-d['N']
    b=(g*d['N'][F].sum(1)).sum(1)<0;F[b]=F[b][:,::-1];return d
def outline(n):
    """edge of the sole, seen from above"""
    t=np.linspace(0,1,n+1)[:-1]*2*np.pi;z=np.cos(t);x=np.sin(t);zz=np.where(z>0,z*.1605,z*.1345);w=np.interp(zz,[-.1345,-.12,-.08,-.03,.02,.07,.11,.14,.153,.1605],[.026,.0350,.0385,.0385,.0435,.0515,.0520,.0445,.033,.021]);s=np.interp(zz,[-.14,0,.07,.16],[0,-.002,0,.006]);xs=np.sign(x)*np.abs(x)**.45;return np.stack([xs*w+s,zz],-1)
TX=dict(up=(0,.30,1,1),so=(0,0,1,.27))
def make(q=1.):
    L=[];nu,nv=max(16,int(28*q)),max(12,int(24*q));a=np.linspace(-np.pi,np.pi,nu+1);t=np.linspace(0,1,nv+1)**.92;A,T=np.meshgrid(a,t);P=surf(T,A);P=np.r_[P[:1].mean(1,keepdims=True).repeat(nu+1,1)*.9+P[:1]*.1+[0,0,.0012],P];T=np.r_[T[:1],T];A=np.r_[A[:1],A];vc=np.ones((*P.shape[:2],1))*(1-.55*sm((.052-P[...,1])/.016))[...,None]*(1-.6*sm((P[...,1]-.150)/.05))[...,None];U=np.stack([A/(2*np.pi)+.5,.30+.695*T],-1);d=grid(P,U,np.repeat(vc,3,-1));L.append(orient(d,np.array([0,.09,.02])))
    # welt and sole: rows of the edge, then blocks
    n=max(28,int(44*q));O=outline(n);O=np.r_[O,O[:1]];l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(O,axis=0),axis=1))];l/=l[-1];tn=nrm(np.roll(O[:-1],-1,0)-np.roll(O[:-1],1,0));tn=np.r_[tn,tn[:1]];nn=np.stack([tn[:,1],-tn[:,0]],-1);nn=nn if (nn[0]@[0,1.])>0 else -nn;heel=sm((-.030-O[:,1])/.012)
    rows=[(-.012,.0415,.02,.35),(.0015,.0410,.08,.9),(.0040,.0385,.11,1.1),(.0040,.0340,.14,1.),(.0020,.0325,.16,.55),(.0030,.0310,.17,.85),(.0025,.0165,.24,.8)];R=[];V=[];Uu=[]
    for o,y,v,c in rows:p=O+nn*o;R.append(np.stack([p[:,0],np.full(n+1,y)+.0*heel,p[:,1]],-1));V.append(np.full((n+1,3),c));Uu.append(np.stack([l*1.,np.full(n+1,v)],-1))
    L.append(orient(grid(np.array(R),np.array(Uu),np.array(V)),np.array([0,.03,.0])))
    # blocks of the tread: they stand round the edge with gaps, the heel is one step lower and the arch is cut away
    m=max(18,int(30*q));k=np.linspace(0,1,m+1);
    for i in range(m):
        s=np.array([k[i]+.13/m,k[i+1]-.13/m]);p=np.stack([np.interp(s,l,O[:,j]) for j in(0,1)],-1);nb=nrm(np.stack([np.interp(s,l,nn[:,j]) for j in(0,1)],-1));zc=p[:,1].mean();arch=-.045<zc<.018;y0=.0085 if arch else 0.;o1=.0045 if i%2 else .0025;top=p+nb*o1;bot=p+nb*(o1-.0020);inn=p-nb*.020;y1=.0190
        v=np.array([[top[0,0],y1,top[0,1]],[top[1,0],y1,top[1,1]],[bot[1,0],y0,bot[1,1]],[bot[0,0],y0,bot[0,1]],[inn[0,0],y1,inn[0,1]],[inn[1,0],y1,inn[1,1]],[inn[1,0],y0,inn[1,1]],[inn[0,0],y0,inn[0,1]]]);c=v.mean(0);PP=[];NN=[];FF=[];VV=[];UU=[]
        for f in((0,1,2,3),(1,5,6,2),(4,0,3,7),(3,2,6,7),(0,4,5,1)):
            g=v[list(f)];nf=nrm(np.cross(g[1]-g[0],g[2]-g[0]));nf=nf if nf@(g.mean(0)-c)>0 else -nf;b=len(PP);PP+=list(g);NN+=[nf]*4;FF+=[(b,b+1,b+2),(b,b+2,b+3)];VV+=[[.95 if q_[1]>.01 else .8]*3 for q_ in g];UU+=[[(s.mean()+(.012 if j in(1,2) else -.012))%1,.19 if j<2 else .04] for j in range(4)]
        L.append(orient(dict(P=np.array(PP),N=np.array(NN),F=np.array(FF),vc=np.array(VV),U=np.clip(np.array(UU),0,1))))
    # laces: across from hole to hole, then slanting under the next one
    hol=lambda j,s:(.420+.052*j,s*(.30+.012*j));up=.0028;ls=[]
    for j in range(7):
        a_,b_=hol(j,-1),hol(j,1);ls.append(([a_,(a_[0]+.004,-.15),(a_[0]+.005,0),(b_[0]+.004,.15),b_],.0022))
        if j<6:
            for s in(1,-1):e=hol(j+1,s);b0=hol(j,-s);ls.append(([b0,((b0[0]*.6+e[0]*.4),-s*.12),((b0[0]*.35+e[0]*.65),s*.12),e],.0010))
    for c,h in ls:
        c=np.array(c);t_,a_=c[:,0],c[:,1];p=surf(t_,a_);e=1e-3;nr=nrm(np.cross(surf(t_,a_+e)-surf(t_,a_-e),surf(t_+e,a_)-surf(t_-e,a_)));nr=np.where((nr[:,1:2]+nr[:,2:3])<0,-nr,nr);h_=np.full(len(c),h+.0018);h_[[0,-1]]=.0008;C=p+nr*h_[:,None];d_=nrm(np.gradient(C,axis=0));x=np.cross(d_,nr);r=.0021;ang=np.arange(6)/5*2*np.pi;PP=C[:,None]+r*(np.cos(ang)[None,:,None]*x[:,None]*1.15+np.sin(ang)[None,:,None]*nr[:,None]*.8);U=np.stack(np.meshgrid(np.linspace(.02,.10,6),np.linspace(.262,.280,len(c))),-1);g=grid(PP,U,np.full((*PP.shape[:2],3),1.));g['N']=nrm((PP-C[:,None]).reshape(-1,3));L.append(orient(g))
    b=np.r_[0,np.cumsum([len(d['P']) for d in L])[:-1]];D={k:np.concatenate([d[k] for d in L]) for k in('P','N','U','vc')};D['F']=np.concatenate([d['F']+o for d,o in zip(L,b)]);D['P']=place(D['P']);R=np.array([[np.cos(YAW),0,np.sin(YAW)],[0,1,0],[-np.sin(YAW),0,np.cos(YAW)]]);D['N']=nrm(D['N']@R.T);D['B0']=D['P'].copy();return D
def picture(n=1024,seed=6):
    """upper from v .30 on: u round, v from toe to top. below: rubber, laces"""
    v,u=np.mgrid[0:n,0:n];v=(v+.5)/n;u=(u+.5)/n;T=(v-.30)/.695;A=(u-.5)*2*np.pi;up=v>.285;P=surf(np.clip(T,0,1),A);du=np.linalg.norm(np.gradient(P,axis=1),axis=-1);dv=np.linalg.norm(np.gradient(P,axis=0),axis=-1);du=np.maximum(du,2e-5);dv=np.maximum(dv,2e-5);x,y,z=P[...,0],P[...,1],P[...,2];from boots2 import noise3;n3=lambda f,k,o=3:sum((noise3(P.reshape(-1,3)*2**i,f,k+i)-.5).reshape(n,n)*.62**i for i in range(o))*4.2;pb,pm,pf=n3(30,1),n3(95,5),n3(330,9,2)
    big=noise2(n,n,170,seed,5,.6);mid=noise2(n,n,34,seed+1,4,.6);fi=noise2(n,n,5,seed+2,3,.7);gr=noise2(n,n,2.4,seed+3,2,.7);H=np.zeros((n,n));dk=np.zeros((n,n));wr=np.zeros((n,n));g=lambda d,w:np.exp(-(d/w)**2);aa=np.abs(A)
    # distances in metres on the leather: arc from the top line, way along
    s=np.cumsum(du[:,::-1][:,:n//2][:,::-1][:,::-1],1)[:,::-1]*0;mid_=n//2;arc=np.zeros((n,n));arc[:,mid_:]=np.cumsum(du[:,mid_:],1);arc[:,:mid_]=np.cumsum(du[:,:mid_][:,::-1],1)[:,::-1]
    def seam(d,step,st,rows=(.0022,.0052)):   # upper piece ends at d=0 (d>0 = on it)
        nonlocal H,dk,wr
        H+=step*sm((d+.0004)/.0008);dk+=.65*g(d+.0008,.0009);wr+=.5*g(d-.0004,.0009)
        for r in rows:q=g(d-r,.00045)*(np.sin(st*2*np.pi/.0036)>-.35);H+=q*.0004;dk+=.25*g(d-r,.0011);wr+=.30*q
    al=np.cumsum(dv,0);al=al-al[int(.30*n)]
    m=T>0;cap=.250+.030*np.cos(A)
    seam((cap-T)*np.where(m,1,0)*.36-.0,.0009,arc)                         # toe cap
    face=np.where(T>.375,1,0);e=.0155+.010*np.clip((T-.40)/.35,0,1);d=(arc-e);d=np.where(T>.385,d,np.minimum(d,(T-.385)*.36));seam(np.where(T>.33,d,-.05),.0013,al,(.0020,))   # facings over the tongue
    qq=(T-(.40+.16*np.clip((arc-.035)/.09,0,1)))*.36;seam(np.where(arc>.03,qq,-.05),.0010,arc)     # quarters over the vamp
    bk=(.0135-np.abs(np.pi-aa)*np.interp(T,[.6,1],[.040,.050]));seam(np.where(T>.62,bk,-.05),.0009,al,(.0020,))   # back stay
    for j in range(7):   # holes with rings
        dt=(T-(.420+.052*j))*.355;da=(aa-(.30+.012*j))*np.interp(T,[.4,.8],[.052,.040]);r=np.hypot(dt,da);H+=.0007*g(r-.0030,.0009);wr+=.9*g(r-.0030,.0010);dk+=1.*g(r,.0017)
    # folds where the foot bends, slack at the ankle, grain
    fl=sm((T-.29)/.05)*sm((.47-T)/.06);w=T*.36+.0035*pm+.002*pb;fo=np.sin(w*2*np.pi/.0088+1.1*mid)*fl*np.clip(.45+.6*np.cos(A*.8)+.25*big,0,1);H+=.00085*fo;dk+=.40*np.clip(-fo,0,1);wr+=.28*np.clip(fo,0,1);an=sm((T-.58)/.06)*sm((.86-T)/.08);fo2=np.sin((al*1.+.004*pm)*2*np.pi/.017+1.4*big)*an*sm((arc-.03)/.02);H+=.0009*fo2;dk+=.25*np.clip(-fo2,0,1);wr+=.12*np.clip(fo2,0,1)
    cr=np.clip(1-np.abs(noise2(n,n,22,seed+4,3))/.10,0,1)*sm((big+.6)/1.2);H-=.00016*cr;dk+=.18*cr;H+=.00005*gr+.00006*fi+.0002*mid*.4
    toe=sm((.20-T)/.14)*sm((pm*.6+pf*.45+.10+.9*sm((.062-y)/.02))/1.2);wr+=toe*1.0+.35*sm((pm+.5*pf-1.5)/.6)
    C=np.array([.155,.148,.140])*(1+.16*big+.10*mid+.05*fi)[...,None];C=C*(1-.62*np.clip(dk,0,1))[...,None];w_=np.clip(wr*(.6+.4*sm((mid+.8)/1.6)),0,1)[...,None]*.80;C=C*(1-w_)+np.array([.345,.315,.278])*w_
    sl=sm((pb*.7+pm*.5-.0)/1.2)[...,None]*.35*sm((.10-y)/.05)[...,None];C=C*(1-sl)+np.array([.31,.285,.25])*sl
    # snow: pressed in over the welt, on the toe, between laces
    sn=sm((.70*sm((.0475-y)/.012)+.55*sm((z-.085)/.05)*sm((y-.060)/.02)+.55*dk*sm((T-.36)/.02)*sm((.62-T)/.05)+.34*pb+.30*pm+.20*pf-.86)/.42)*np.where(m,1,0)
    ro=np.clip(.58+.06*mid-.10*np.clip(wr,0,1)+.15*dk,.30,.9)
    # rubber: rows below; blocks take v .04 .. .19, welt .02-.11, stitches of the welt at .095
    Ru=np.array([.125,.122,.117])*(1+.16*mid+.10*fi)[...,None];ed=noise2(n,n,60,seed+8,4);rs=sm((ed*.55+mid*.45+fi*.25-.55)/1.1)*.9;Ru=Ru*(1-.30*sm((.05-v)/.03))[...,None];wel=(v<.125)&(v>.05);ws=g((v-.092)*.20,.0010)*(np.sin(u*2*np.pi*170)>-.3);Ru=Ru+np.array([.32,.30,.26])*(ws*np.where(wel,1,0))[...,None]*.7
    lace=(v>.2585)&(v<.285);C=np.where(up[...,None],C,Ru);H=np.where(up,H,.0001*fi+ws*np.where(wel,.0005,0));ro=np.where(up,ro,.78);sn=np.where(up,sn,rs*.85);wv=.5+.5*np.sin((u*30+v*160)*2*np.pi);C[lace]=(np.array([.20,.19,.165])*(1+.35*(wv-.5)+.1*fi)[...,None])[lace];sn=np.where(lace,.12*sm((mid-.4)/.8),sn);ro=np.where(lace,.95,ro)
    C=C*(1-sn[...,None]*.92)+np.array([.80,.83,.88])*sn[...,None]*.92;H=H+.0011*sn;ro=ro*(1-sn)+.85*sn
    sx=np.where(up,du,.80/n);sy=np.where(up,dv,.20/n);Hs=cv2.GaussianBlur(H,(0,0),.8);gx=np.clip((np.roll(Hs,-1,1)-np.roll(Hs,1,1))/(2*np.maximum(sx,6e-5)),-1.2,1.2);gy=np.clip((np.roll(Hs,-1,0)-np.roll(Hs,1,0))/(2*np.maximum(sy,6e-5)),-1.2,1.2);nm=nrm(np.stack([-gx,gy,np.ones_like(gx)],-1));ao=np.clip(1-.5*np.clip(dk,0,1),.3,1)
    return dict(C=np.clip(C,0,1).astype(np.float32),nm=(nm*.5+.5).astype(np.float32),orm=np.stack([ao,ro,np.zeros((n,n))],-1).astype(np.float32))
if __name__=='__main__':
    import ras;q=picture();d=make();print(len(d['F']),len(make(.7)['F']),d['P'].min(0).round(3),d['P'].max(0).round(3));m=dict(d,col=q['C'],nor=q['nm']);I=[ras.render([m],az=a,el=e,at=(-.16,.10,.02),height=.36,size=(520,440)) for a,e in((-90,5),(-35,20),(0,30),(140,10))];cv2.imwrite('../shots/x/boot.jpg',np.vstack([np.hstack(I)[...,::-1],np.hstack([cv2.resize(np.clip(q[k][...,::-1],0,1)*255,(1040,700)) for k in('C','nm')])]))
