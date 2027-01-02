"""Step 4: sleeve (from the cloth simulation) with cuff band, velcro and tab; bare wrist; field watch (left only). usage: geo_arm.py  -> work/{sleeve,skin,watch,glass}_{R,L}.npz in hand space of a right hand"""
import sys,os;B=__file__.rsplit('/',1)[0];sys.path.insert(0,B)
import numpy as np,rig
sys.path.insert(0,B.rsplit('/',2)[0]+'/suit/build');import sleevecloth as SC
from crumple import refine,tubenormal,flat
W=B.rsplit('/',1)[0]+'/work/'
def vn(P,F):
    n=np.zeros_like(P);f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
    for k in range(3): np.add.at(n,F[:,k],f)
    return n/(np.linalg.norm(n,axis=1)[:,None]+1e-15)
class Mesh:
    def __init__(s): s.P=[];s.F=[];s.U=[];s.N=[];s.n=0;s.tag=[]
    def add(s,P,F,U,tag='',N=None):
        P=np.asarray(P,float);F=np.asarray(F,int);U=np.asarray(U,float);s.P.append(P);s.F.append(F+s.n);s.U.append(U);s.N.append(vn(P,F) if N is None else N);s.n+=len(P);s.tag+=[tag]*len(P)
    def grid(s,P,uv,flip=False,closed=False,tag=''):
        a,b=P.shape[:2];I=np.arange(a*b).reshape(a,b);c=b if closed else b-1;j=np.arange(c);k=(j+1)%b;F=[];U=[]
        for i in range(a-1):
            q=np.stack([I[i,j],I[i,k],I[i+1,k],I[i+1,j]],1);u=np.stack([uv[i,j],uv[i,j+1],uv[i+1,j+1],uv[i+1,j]],1);F+=[q[:,[0,1,2]],q[:,[0,2,3]]];U+=[u[:,[0,1,2]],u[:,[0,2,3]]]
        F=np.concatenate(F);U=np.concatenate(U)
        if flip: F=F[:,::-1];U=U[:,::-1]
        s.add(P.reshape(-1,3),F,U,tag)
    def out(s): return np.concatenate(s.P),np.concatenate(s.F),np.concatenate(s.U),np.concatenate(s.N),np.array(s.tag)
sm=rig.sm;CUFF_AT=dict(R=.030,L=.047)      # open edge of the cuff, metres below the wrist
def arm_weights(P):
    n=len(P);w=np.zeros((n,len(rig.BN)));bi=rig.BI
    e=rig.ELB;a=np.array([0,1.,0]);b=(rig.ELB-rig.SH)/rig.UP;m=rig.nrm(a+b);r=(P-e)@m;Mu=rig.REST[bi['forearm']];z=(P-e)@rig.nrm(np.cross(m,[0,0,1.]))   # + away from the crease
    d=sm(.5+z/.06);u=r/.092;A=1-sm(u+1);C=sm(u);H=1-A-C
    w[:,bi['upper']]=A;w[:,bi['back.elbow']]=H*d;w[:,bi['crease.elbow']]=H*(1-d)
    t=(P[:,1]-e[1])/rig.FORE;t1=sm((t-.12)/.33);t2=sm((t-.45)/.33);w[:,bi['forearm']]=C*(1-t1);w[:,bi['half.twist']]=C*(t1-t2);w[:,bi['twist']]=C*t2;return w
def uvq(side,u,v): return np.stack([(u+(side=='L'))*.5,v],-1)
def cuff(side,M):
    """the band; returns its surface function"""
    rng=np.random.default_rng(5 if side=='R' else 17);C=CUFF_AT[side];LEN=.054;c=rig.WR;ph=rng.uniform(0,6.28,8)
    def surf(a,s,off):       # a angle, s distance from the open edge
        k=np.clip(s/LEN,0,1.2);rx=(.0348 if side=='R' else .0362)+(.0080 if side=='R' else .0079)*k;rz=(.0290 if side=='R' else .0306)+(.0082 if side=='R' else .0078)*k;f=(1-.35*k)
        r=.0016*f*np.sin(2*a+ph[0])+.0015*f*np.sin(3*a+ph[1]+20*s)+.0010*np.sin(5*a+ph[2]-45*s)+.0007*np.sin(9*a+ph[3]+60*s)*(.4+.6*k)+.0009*np.sin(4*a+ph[6]+110*s)*np.sin(np.pi*np.clip(s/LEN,0,1))      # worn cotton: the edge hangs loose, the band is never a clean ring
        w=lambda c,b:np.exp(-(np.angle(np.exp(1j*(a-np.radians(c))))/b)**2);kk=.45+.55*np.clip(k,0,1);r=r+.0052*w(236,.085)*kk-.0024*w(250,.10)*kk-.0017*w(222,.07)*kk+.0024*w(284,.07)*kk-.0014*w(296,.08)*kk+.0021*w(64,.06)*kk-.0015*w(74,.07)*kk+.0016*w(20,.07)*kk      # the tab pulls the band together: a standing pleat beside its sewn end, small ones round the rest
       
        x=np.cos(a);z=np.sin(a);n=np.stack([x/rx,0*x,z/rz],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);back=(.0062*np.exp(-((np.angle(np.exp(1j*(a-np.pi/2))))/.55)**2)*np.clip(1-s/.05,0,1)**1.3 if side=='L' else 0.);y=rig.WR[1]-C-s-back+.0021*np.sin(2*a+ph[4])*(1-k)+.0011*np.sin(5*a+ph[5])*(1-k)
        p=np.stack([c[0]+x*rx,y,c[2]-(.0028 if side=='R' else .0008)*(1-k)+z*rz],-1)+n*(r+off)[...,None];return p
    n=128;a=np.linspace(0,2*np.pi,n,endpoint=False);prof=[(.046,-.0045),(.02,-.0042),(.006,-.0036),(.0012,-.0030),(.0002,-.0021),(0,-.0012),(.0004,-.0004),(.0016,.0001),(.004,.0001),(.009,.0),(.016,.0001),(.024,.0002),(.032,.0001),(.040,.0),(.047,.0),(.0515,.0),(.0535,-.0003),(.0545,-.0012),(.0545,-.0030)]
    G=np.stack([surf(a,np.full(n,s),np.full(n,o)) for s,o in prof]);L_=np.r_[0,np.cumsum(np.hypot(*np.diff(np.array(prof),axis=0).T))];i0=5;L_=L_-L_[i0]
    v=np.where(L_<0,.8925+L_*0-(-L_)*0,.8925-L_/.0585*.0855);v=np.clip(np.where(L_<0,.8925+np.maximum(L_,-.006)*-.3,v),.80,.8955);uv=uvq(side,np.tile(np.linspace(0,1,n+1),(len(prof),1)),np.tile(v[:,None],(1,n+1)))
    M.grid(G,uv,closed=True,tag='cuff');return surf,C,LEN
def slab(M,side,surf,a0,a1,s0,h,rc0,rc1,uvr,ns,nt,off,th,lift,tag,tilt=0.,both=True):
    """flat piece on the cuff: from angle a0 to a1, middle line at s0, height h"""
    R=.0415;Ln=abs(a1-a0)*R;s=np.linspace(0,1,ns);s=s*.72+.28*(.5-.5*np.cos(np.pi*s));t=np.linspace(-1,1,nt);t=np.sign(t)*(1-(1-np.abs(t))**1.25);tt=np.r_[-1,-1,t[1:-1],1,1];hh=np.r_[0,.6,np.minimum(1,1.0-.12*np.exp(-(1-np.abs(t[1:-1]))/.05)),.6,0]
    Q=np.zeros((ns,len(tt),3));U=np.zeros((ns,len(tt),2));u0,v0,u1,v1=uvr
    for i,si in enumerate(s):
        x=si*Ln;hw=h/2
        for rc,dst in ((rc0,x),(rc1,Ln-x)):
            if dst<rc: hw=min(hw,h/2-rc+np.sqrt(max(rc*rc-(rc-dst)**2,0)))
        e=np.sqrt(np.clip(min(x+.0002,Ln-x+.0002)/.0012,0,1));a=a0+(a1-a0)*si;y=s0+tt*hw+tilt*(si-.5);up=off+th*hh*e+lift*(si**4)+lift*.35*(si**3)*tt**2
        Q[i]=surf(np.full(len(tt),a),y,up);U[i]=np.stack([np.full(len(tt),u0+(u1-u0)*si),v0+(v1-v0)*(.5+.5*tt*hw/(h/2)*np.where(np.arange(len(tt))%(len(tt)-1)==0,1.02,1))],-1)
    M.grid(Q,uvq(side,U[...,0],U[...,1]),flip=a1>a0,tag=tag)
def smooth2(X): Y=.25*np.roll(X,1,1)+.5*X+.25*np.roll(X,-1,1);return np.concatenate([Y[:1],.25*Y[:-2]+.5*Y[1:-1]+.25*Y[2:],Y[-1:]])
def easefolds(P,lim=.30,q=5,its=12,name=''):
    """where the cloth has turned over on itself, its back would show as a black tick: relaxed there, only there"""
    from scipy.ndimage import gaussian_filter as gf
    bl=lambda X,k:np.stack([gf(X[...,c],k,mode=('nearest','wrap')) for c in range(3)],-1);n0=0
    for it in range(its):
        n=tubenormal(P);m=bl(n,q*1.6);m/=np.linalg.norm(m,axis=2,keepdims=True)+1e-9;bad=(n*m).sum(2)<lim;bad[:4]=False;bad[int(len(P)*.88):]=False;n0=n0 or int(bad.sum())
        if not bad.any(): break
        w=np.clip(gf(bad.astype(float),q*.7,mode=('nearest','wrap'))*5,0,1)[...,None];P=P+(bl(P,q*.6)-P)*w
    print('turned over',name,n0,'->',int(bad.sum()));return P
def sleeve(side):
    M=Mesh();surf,C,LEN=cuff(side,M);r=np.radians
    # velcro strip over the back, tab from the palm across the thumb side
    slab(M,side,surf,r(150),r(-48),.0262,.0300,.002,.002,(.36,.905,.95,.990),46,9,-.0002,.0011,0,'velcro')
    slab(M,side,surf,r(222),r(112),.0278,.0510,.0025,.0125,(.01,.902,.335,.996),40,19,.0004,.0019,.0016,'tab',tilt=.0035 if side=='R' else -.0025)
    d=np.load(B.rsplit('/',2)[0]+f'/suit/build/sleeve_{side}.npz');P=d['P'].astype(float);NR,N=P.shape[:2]      # the cloth simulation (out/suit/build/simsleeve.sh): folds modelled line by line, then settled as cotton on three nets
    # tuck the first rows under the band and let them follow its shape; the cloth leaves the band round and full
    a=np.linspace(0,2*np.pi,N,endpoint=False);row=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=2).mean(1))]
    k=(1-rig.sm((row-.004)/.013))[:,None,None];tw=0.;t=np.stack([surf(a+tw,np.full(N,LEN-.0045+x),np.full(N,-.0016+.10*max(x-.004,0))) for x in row]);P=P*(1-k)+t*k
    # upper end: no curled hem, just a clean open tube that goes on out of the picture
    e=rig.ELB;ax=rig.nrm(rig.SH-rig.ELB)
    n0=int(NR*.90);r0=P[n0]-P[n0].mean(0);st=(np.linalg.norm(np.diff(P[n0-8:n0].mean(1),axis=0),axis=1).mean())
    # behind the upper arm the sleeve goes round the shoulder and away to the back, so that he sees a shoulder when he looks down between his arms and never the end of a tube
    aa=np.arange(N)/N*2*np.pi;q0=r0-ax*(r0@ax)[:,None];bk=rig.nrm(np.array([-ax[1],ax[0],0.]));bk=bk if bk[1]<0 else -bk;e2=np.cross(ax,bk);an=np.unwrap(np.arctan2(q0@e2,q0@bk));lin=np.polyfit(aa,an,1);lin[0]=np.sign(lin[0]);rr=np.linalg.norm(q0,axis=1).mean();th_=np.polyval(lin,aa);RB=.050
    for i in range(n0,NR):
        g_=(i-n0)/(NR-1-n0);f=np.radians(150)*g_;k_=np.clip(g_/.8,0,1);k_=k_*k_*(3-2*k_);cl=np.sqrt(1-np.clip((g_-.72)/.28,0,1)**2*.995);u1=np.cos(f)*bk-np.sin(f)*ax;q=r0*(1-k_)*0+((q0@bk)*(1-k_)+np.cos(th_)*rr*k_)[:,None]*u1+((q0@e2)*(1-k_)+np.sin(th_)*rr*k_)[:,None]*e2
        P[i]=P[n0].mean(0)+RB*(np.sin(f)*ax+(1-np.cos(f))*bk)+q*cl
    for _ in range(3): Q=P.copy();Q[n0-3:n0+4]=.5*P[n0-3:n0+4]+.25*(P[n0-4:n0+3]+P[n0-2:n0+5]);P=Q
    B1=lambda X:(lambda Y:np.r_[X[:1],.25*Y[:-2]+.5*Y[1:-1]+.25*Y[2:],X[-1:]])(.25*np.roll(X,1,1)+.5*X+.25*np.roll(X,-1,1))
    P=slide(side,B1(P).reshape(-1,3)).reshape(NR,N,3)
    P=refine(P,900,520);NR,N=P.shape[:2];u_,v_,C_=flat(P);P=easefolds(SC.gathers(P,tubenormal,side,u_,v_,C_,long=0),.25,6,20,side);fn=tubenormal(P)
    hol=.45*SC.skyopen(P,fn,46)+.55*SC.skyopen(P,fn,17)          # how open each place is to the sky, seen past the folds beside it (1 = free)
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=2).mean(1))];k0=int(NR*.90);vv=np.r_[.798-.688*L[:k0]/L[k0],.11*(1-(L[k0:]-L[k0])/(L[-1]-L[k0]))];fine=dict(P=P,N=fn,hol=hol,vv=vv,L=L,C=C_)      # vv: where each thread lies in the picture
    # the mesh of the game: every other thread of the simulated grid, after a small blur; the rest goes into the normal map
    R2,N2=172,140;S1=P
    for _ in range(3): S1=B1(S1)
    ri=np.linspace(0,NR-1,R2);ci=np.arange(N2)*N/N2;r0_=np.minimum(ri.astype(int),NR-2);rf_=(ri-r0_)[:,None,None];c0_=ci.astype(int);cf_=(ci-c0_)[None,:,None];c1_=(c0_+1)%N;S1=(S1[r0_][:,c0_]*(1-cf_)+S1[r0_][:,c1_]*cf_)*(1-rf_)+(S1[r0_+1][:,c0_]*(1-cf_)+S1[r0_+1][:,c1_]*cf_)*rf_
    S1=easefolds(S1,.35,2,20,side+' game mesh')
    v=np.interp(ri,np.arange(NR),vv);np.savez(W+f'sleevefine_{side}.npz',S1=S1,ri=ri,**fine)
    M.grid(S1,uvq(side,np.tile(np.linspace(0,1,N2+1),(R2,1)),np.tile(v[:,None],(1,N2+1))),closed=True,tag='sleeve')
    return M,float(L[-1])
CRUM=1.25
SLIDE=dict(R=.0050,L=0.)     # the right sleeve sits a little further down over the wrist than it was sewn: shift along the forearm that fades out to the elbow
def slide(side,P): t=np.clip((P[:,1]-(rig.WR[1]-rig.FORE))/(rig.FORE*.8),0,1);P=P.copy();P[:,1]+=SLIDE[side]*t*t*(3-2*t);return P
def save(name,side,M,W_=None,ang=None):
    P,F,U,N,tag=M.out();P=np.where(np.array([t!='sleeve' for t in tag])[:,None],slide(side,P),P) if name=='sleeve' else P;w=arm_weights(P) if W_ is None else W_(P);i,ww=rig.top4(w);np.savez(W+f'{name}_{side}.npz',P=P,F=F,U=U,N=N,i=i,w=ww,tag=tag);print(name,side,len(P),len(F))
def outward(M,c):
    P,F,U,N,t=M.out();f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);print({k:round(float((((P[F].mean(1)-c)*f).sum(1)[t[F[:,0]]==k]>0).mean()),2) for k in set(t)})

# ------------------------------------------------ wrist and watch
def split(M,deg=38):
    """hard edges: corners only share a normal with neighbours that turn less than deg"""
    P,F,U,N,t=M.out();key=np.round(P*1e6).astype(np.int64);_,g=np.unique(key,axis=0,return_inverse=True);g=g.ravel();fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);un=fn/(np.linalg.norm(fn,axis=1)[:,None]+1e-20)
    c=g[F].ravel();fi=np.repeat(np.arange(len(F)),3);o=np.argsort(c,kind='stable');st=np.searchsorted(c[o],np.arange(g.max()+2));NN=np.zeros((len(F)*3,3));cs=np.cos(np.radians(deg))
    for v in range(g.max()+1):
        q=o[st[v]:st[v+1]];f=fi[q];A=un[f]@un[f].T>cs;NN[q]=A@fn[f]
    NN/=np.linalg.norm(NN,axis=1)[:,None]+1e-20;M2=Mesh();M2.add(P[F].reshape(-1,3),np.arange(len(F)*3).reshape(-1,3),U,'',NN);M2.tag=list(t[F].ravel());return M2
def wristsec(y):
    """half widths and centre of the bare wrist at height y (metres)"""
    k=np.clip((-y-.015)/.09,-.3,1.9);return .0302+.0035*k,.0226+.0055*k,.0050-.002*k,-.0056+.001*k
def wristpt(a,y,off=0.):
    rx,rz,cx,cz=wristsec(y);e=2/2.35;x=np.sign(np.cos(a))*np.abs(np.cos(a))**e;z=np.sign(np.sin(a))*np.abs(np.sin(a))**e
    q=np.stack([cx+rx*x,y+0*x,cz+rz*z],-1);
    if np.ndim(off) or off: d=np.stack([x/rx,0*x,z/rz],-1);d/=np.linalg.norm(d,axis=-1,keepdims=True);q=q+d*np.asarray(off)[...,None]
    return q
def skin(M):
    a=np.linspace(0,2*np.pi,73)[:-1];y=np.r_[np.linspace(.006,-.085,26),np.linspace(-.095,-.165,7)];G=[]
    for yy in y:
        # two tendons on the palm side, ulna head on the back
        off=.0011*np.exp(-((a-np.radians(262))/.10)**2)+.0009*np.exp(-((a-np.radians(248))/.08)**2)+.0028*np.exp(-((a-np.radians(48))/.32)**2-((yy+.022)/.013)**2);q=wristpt(a,np.full(72,yy),off-.0042*sm((yy+.0215)/.007));c=q.mean(0);G.append(c+(q-c)*(1-.52*sm((-.064-yy)/.060)))   # thinner deep in the sleeve, so that a sharp elbow never pushes it through the cloth
    U=np.stack(np.broadcast_arrays(.503+.494*np.linspace(0,1,73)[None],.004+.232*np.r_[np.linspace(1,.06,26),np.linspace(.05,0,7)][:,None]),-1);M.grid(np.array(G),U,closed=True,tag='skin')
    # the back of the hand behind the slit of the glove
    s=np.load(W+'glove_R.npz')['slit'];c=s.mean(0);ay=np.array([0,1.,0]);nn=np.cross(s[-1]-s[0],s[len(s)//2]-c);nn/=np.linalg.norm(nn);nn=nn if nn@np.array([-.5,0,1])>0 else -nn;ay-=nn*(ay@nn);ay/=np.linalg.norm(ay);ax=np.cross(ay,nn);g=np.array([[c-nn*(.0034+7.*(a*a))+ax*a+ay*b for a in np.linspace(-.011,.011,7)] for b in np.linspace(-.019,.017,9)]);U=np.array([[(.62+.0040*i,.004+.0013*j) for i in range(7)] for j in range(9)]);f=np.cross(g[0,1]-g[0,0],g[1,0]-g[0,0])@nn;M.grid(g,U,flip=f<0,tag='skin')
FLIPU=True;YC=-.0312;ZC=.0212
def hull2(p):
    p=p[np.lexsort((p[:,1],p[:,0]))];h=[]
    for q in (p,p[::-1]):
        k=[]
        for v in q:
            while len(k)>1 and np.cross(np.r_[k[-1]-k[-2],0],np.r_[v-k[-1],0])[2]<=0: k.pop()
            k.append(v)
        h+=k[:-1]
    return np.array(h)
def strap_path():
    a=np.linspace(0,2*np.pi,240,endpoint=False);w=wristpt(a,np.full(240,YC),.0010)[:,[0,2]];cx=wristsec(YC)[2];b=np.array([[cx+x,ZC+z] for x,z in ((-.0225,-.0022),(.0225,-.0022),(-.0228,-.0034),(.0228,-.0034))]);h=hull2(np.r_[w,b])
    i=np.argmin(np.hypot(h[:,0]-(cx+.0225),h[:,1]-(ZC-.0022)));h=np.roll(h,-i,0);h=h[::-1];h=np.roll(h,1,0)     # start at the 12 o'clock bar (little finger side), run round the palm to the 6 o'clock bar
    k=np.argmin(np.hypot(h[:,0]-(cx-.0225),h[:,1]-(ZC-.0022)));h=h[:k+1];L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(h,axis=0),axis=1))];n=160;s=np.linspace(0,L[-1],n);q=np.stack([np.interp(s,L,h[:,0]),np.interp(s,L,h[:,1])],1)
    for _ in range(3): q[1:-1]=.5*q[1:-1]+.25*(q[2:]+q[:-2])
    return q,L[-1]
def frames(q):
    t=np.gradient(q,axis=0);t/=np.linalg.norm(t,axis=1)[:,None];n=np.stack([t[:,1],-t[:,0]],1);c=q.mean(0);n*=np.sign(((q-c)*n).sum(1))[:,None];return t,n
def ribbon(M,q,n,w,th,off,uv,tag,taper=None,flip=False):
    """woven band with rounded edges; q centre line (x,z)"""
    prof=[(-.5,.0),(-.5,.75),(-.47,1),(-.2,1.04),(.2,1.04),(.47,1),(.5,.75),(.5,0),(.4,-.02),(-.4,-.02)];G=np.zeros((len(q),len(prof),3));U=np.zeros((len(q),len(prof)+1,2));u0,v0,u1,v1=uv
    for i in range(len(q)):
        ww=w*(1 if taper is None else taper[i])
        for j,(a,b) in enumerate(prof): e=q[i]+n[i]*(off[i]+th*b);G[i,j]=(e[0],YC+a*ww,e[1]);U[i,j]=(u0+(u1-u0)*i/(len(q)-1),v0+(v1-v0)*np.clip(.5+a*(1 if taper is None else taper[i]),.02,.98))
        U[i,-1]=U[i,0]
    M.grid(G,U,closed=True,tag=tag,flip=flip);return G
def cap(M,ring,uv,flip=False,tag=''):
    n=len(ring);P=np.r_[ring,ring.mean(0)[None]];j=np.arange(n);F=np.stack([j,(j+1)%n,np.full(n,n)],1);F=F[:,::-1] if flip else F;U=np.tile(np.array(uv,float),(n,3,1));M.add(P,F,U,tag)
MET=(.52,.27,.98,.48)     # atlas patch with worn dark steel, no edges
def metuv(P,sc=14.):
    u=(P[...,0]*.8+P[...,1]*.6)*sc;v=(P[...,2]*.9-P[...,1]*.5)*sc;t=lambda x:np.abs((x%2)-1);return np.stack([MET[0]+(MET[2]-MET[0])*t(u),MET[1]+(MET[3]-MET[1])*t(v)],-1)
def tube(M,path,r,k=8,closed=True,flat=1.,nrm_=None,tag='metal'):
    path=np.asarray(path,float);n=len(path);t=(np.roll(path,-1,0)-np.roll(path,1,0)) if closed else np.gradient(path,axis=0);t/=np.linalg.norm(t,axis=1)[:,None];nn=np.asarray(nrm_,float);nn=nn-t*(nn*t).sum(1)[:,None];nn/=np.linalg.norm(nn,axis=1)[:,None];b=np.cross(t,nn);a=np.linspace(0,2*np.pi,k,endpoint=False)
    G=path[:,None]+r*(np.cos(a)[None,:,None]*nn[:,None]*flat+np.sin(a)[None,:,None]*b[:,None])
    if closed: G=np.concatenate([G,G[:1]])
    M.grid(G,metuv(np.concatenate([G,G[:,:1]],1)),closed=True,tag=tag)
    if not closed: cap(M,G[0],metuv(G[0,0]),True,tag);cap(M,G[-1],metuv(G[-1,0]),False,tag)
def lathe(M,prof,n,c,fr,uvf,tag,teeth=None):
    """prof: (radius, height) in mm from bottom to top; c centre; fr = x,y,z axes"""
    a=np.linspace(0,2*np.pi,n+1);G=[];U=[]
    for i,(r,h) in enumerate(prof):
        rr=np.full(n+1,float(r))
        if teeth and i in teeth: rr=rr-teeth[i]*(np.arange(n+1)%2)
        G.append(c+(np.cos(a)[:,None]*rr[:,None]*fr[0]+np.sin(a)[:,None]*rr[:,None]*fr[1]+h*fr[2])*.001);U.append(uvf(a,rr,i))
    G=np.array(G);M.grid(G[:,:-1],np.array(U),closed=True,tag=tag)
def dialuv(x,y): return np.stack([.25+y/.0412*.49,.25+x/.0412*.49],-1)    # 12 o'clock = +x (little finger side), 3 o'clock = +y (towards the hand); the mirrored left arm makes it read right
def watch(M,G):
    q,Ln=strap_path();t,n=frames(q);N_=len(q);cx=wristsec(YC)[2];c=np.array([cx,YC,ZC-.0015]);I=np.eye(3)
    print('strap %.0f mm'%(Ln*1000));z0=np.zeros(N_)
    ribbon(M,q,n,.0200,.0013,z0,(.002,.502,.998,.572),'strap',None,True)
    b=int(N_*.50);e=int(N_*.80)                                     # buckle in the middle of the palm side, free end towards the thumb side? -> little finger side
    b,e=int(N_*.52),int(N_*.13);idx=np.arange(b,e-1,-1);m=len(idx);s=np.linspace(0,1,m);lift=.0014+.0003*np.sin(s*np.pi*3)+.0016*np.clip((s-.86)/.14,0,1)**2;L2=np.linalg.norm(np.diff(q[idx],axis=0),axis=1).sum()
    d=(1-s)*L2;tap=np.where(d<.0075,np.sqrt(np.clip(1-((.0075-d)/.0078)**2,0.02,1)),1.);ribbon(M,q[idx],n[idx],.0198,.0013,lift,(.002,.582,.002+.996*L2/Ln,.652),'strap',tap)
    x_=np.linspace(-.0226,.0226,24);qu=np.stack([cx+x_,ZC-.0040+.0010*(1-(x_/.0226)**2)],1);ribbon(M,qu,np.tile([0,1.],(24,1)),.0200,.0013,np.zeros(24),(.35,.502,.66,.572),'strap',None,FLIPU)
    def at(k): k=np.clip(k,0,N_-1);i=int(k);return q[i],t[i],n[i]
    def loop(k,hs,hw,r,off,rc,flat=1.):
        o,tt,nn=at(k);ang=[]
        for sx,sy,a0 in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
            for aa in np.radians(np.linspace(a0,a0+90,5)): ang.append((sx*(hs-rc)+rc*np.cos(aa),sy*(hw-rc)+rc*np.sin(aa)))
        ang=np.array(ang);T3=np.array([tt[0],0,tt[1]]);N3=np.array([nn[0],0,nn[1]]);cc=np.array([o[0],YC,o[1]])+N3*off;p=cc+ang[:,:1]*T3+ang[:,1:]*np.array([0,1.,0]);tube(M,p,r,8,True,flat,np.tile(N3,(len(p),1)));return cc,T3,N3
    cc,T3,N3=loop(N_*.52,.0058,.0122,.00105,.0026,.0028,.8);p0=cc+T3*.0056-N3*.0002;p1=cc-T3*.0062+N3*.0013;pp=np.array([p0+(p1-p0)*x+N3*.0007*np.sin(np.pi*x) for x in np.linspace(0,1,7)]);tube(M,pp,.00085,8,False,.8,np.tile(N3,(7,1)))
    loop(N_*.27,.0024,.0119,.0008,.0021,.0016);loop(N_*.075,.0022,.0119,.0008,.0006,.0016);loop(N_*.925,.0022,.0119,.0008,.0006,.0016)
    # case: 40 mm, turning bezel, flat crystal
    WEAR=lambda k:lambda a,r,i:np.stack([MET[0]+.02+.92*(MET[2]-MET[0])*np.abs(((a/np.pi*1.5)%2)-1),np.full(len(a),MET[1]+(MET[3]-MET[1])*k[i])],-1)
    pr=[(0,0),(14.6,0),(16.6,.5),(18.0,1.7),(18.9,3.2),(19.3,4.6),(19.3,6.6),(18.9,7.0)];lathe(M,pr,72,c,I,WEAR(np.linspace(.05,.95,len(pr))),'metal')
    bz=[(18.8,7.0),(19.9,7.05),(20.5,7.5),(20.5,9.0),(20.0,9.6),(19.35,9.75)];lathe(M,bz,240,c,I,WEAR([.1,.3,.5,.6,.8,.9]),'metal',{1:.45,2:.55,3:.55,4:.35})
    P_=lambda a,r,i:dialuv(np.cos(a)*r*.001,np.sin(a)*r*.001);lathe(M,[(19.35,9.75),(19.1,9.65),(15.4,10.35),(15.2,10.5),(14.7,10.55),(14.5,10.3),(13.7,8.7),(0,8.7)],96,c,I,P_,'dial')
    # markers with a little height are in the texture; three hands
    def hand(an,pts,h,uv):
        an=np.radians(an);dx=np.array([np.cos(an),np.sin(an),0]);dy=np.array([np.sin(an),-np.cos(an),0]);pts=np.array(pts,float);top=np.array([c+(dx*x+dy*y+np.array([0,0,h]))*.001 for x,y in pts]);bot=top-np.array([0,0,.0003]);n_=len(pts);j=np.arange(n_);k=(j+1)%n_
        cen=np.r_[top,top.mean(0)[None]];F=np.stack([j,k,np.full(n_,n_)],1);nz_=np.cross(cen[F[0,1]]-cen[F[0,0]],cen[F[0,2]]-cen[F[0,0]])[2];F=F if nz_>0 else F[:,::-1];M.add(cen,F,np.tile(np.array(uv,float),(n_,3,1)),'hand')
        q_=np.r_[top,bot];F=np.r_[np.stack([j,k,k+n_],1),np.stack([j,k+n_,j+n_],1)];F=F if nz_<0 else F[:,::-1];M.add(q_,F,np.tile(np.array([.10,.72]),(len(F),3,1)),'hand')
    ST=(.10,.72);LU_=(.30,.72);RD=(.44,.72);BK=(.02,.72)
    HH,MM,SS=7,8,37;ah,am,as_=(HH%12+MM/60)*30,MM*6,SS*6
    # dy points to 3 o'clock * -1 -> turn clockwise = from +x (12) to +y (3)
    def spear(l,w,back=2.5): return [(-back,-.45),(-back,.45),(l*.35,.5),(l*.55,w),(l*.9,w*.62),(l,0),(l*.9,-w*.62),(l*.55,-w),(l*.35,-.5)]
    hand(ah,spear(8.2,1.35),9.15,ST);hand(ah,[(l,w) for l,w in ((4.1,-.72),(4.1,.72),(7.2,.45),(7.55,0),(7.2,-.45))],9.2,LU_)
    hand(am,spear(12.6,1.05),9.5,ST);hand(am,[(l,w) for l,w in ((5.6,-.55),(5.6,.55),(11.2,.36),(11.8,0),(11.2,-.36))],9.55,LU_)
    hand(as_,[(-3.6,-.35),(-3.6,.35),(0,.16),(12.9,.07),(12.9,-.07),(0,-.16)],9.85,RD);hand(as_,[(8.6+.62*np.cos(x),.62*np.sin(x)) for x in np.linspace(0,2*np.pi,11)[:-1]],9.9,LU_)
    lathe(M,[(1.0,9.0),(1.0,10.0),(.8,10.1),(0,10.12)],16,c,I,lambda a,r,i:np.tile(np.array(ST),(len(a),1)),'hand')
    # crown and two pushers on the hand side
    for an,r,l0,l1,z in ((90,3.0,18.9,23.0,4.7),(58,1.75,18.9,22.6,4.9),(122,1.75,18.9,22.6,4.9)):
        an=np.radians(an);ax=np.array([np.cos(an),np.sin(an),0]);sd=np.array([0,0,1.]);fr=np.array([np.cross(sd,ax),sd,ax]);fr=np.array([fr[0],fr[1],ax]) if np.dot(np.cross(fr[0],fr[1]),ax)>0 else np.array([-fr[0],fr[1],ax]);cc=c+np.array([0,0,z*.001]);nn=48 if r>2 else 32
        lathe(M,[(r*.62,l0-1),(r*.62,l0+.7),(r*.9,l0+.75),(r,l0+1.1),(r,l1-.5),(r*.88,l1-.05),(r*.6,l1+.1),(0,l1+.12)],nn,cc,fr,WEAR([.1,.12,.3,.4,.6,.8,.9,.95]),'metal',{2:.12*r/3,3:.3*r/3,4:.3*r/3,5:.1*r/3})
    # lugs: four horns that curve down to the bars
    for sx in (1,-1):
        for sy in (1,-1):
            st=[(11.0,10.4,16.0,6.6,2.0),(15.0,10.35,15.6,6.5,1.4),(18.5,10.3,14.6,5.7,.6),(21.2,10.3,13.7,4.3,-.4),(23.0,10.35,13.2,2.7,-1.2),(23.9,10.6,12.9,1.2,-1.5)];Gg=[]
            for x,y0,y1,zt,zb in st:
                bv=.45;ring=[(y0,zb+bv),(y0+bv,zb),(y1-bv,zb),(y1,zb+bv),(y1,zt-bv*1.6),(y1-bv*1.6,zt),(y0+bv,zt),(y0,zt-bv)];Gg.append([c+np.array([sx*x,sy*y,z])*.001 for y,z in ring])
            Gg=np.array(Gg);M.grid(Gg,metuv(np.concatenate([Gg,Gg[:,:1]],1)),closed=True,flip=(sx*sy<0),tag='metal');cap(M,Gg[-1],metuv(Gg[-1,0]),sx*sy<0,'metal')
        bx=c+np.array([sx*.0222,0,.0002]);tube(M,[bx+np.array([0,y,0]) for y in np.linspace(-.0108,.0108,4)],.0008,6,False,1.,np.tile([0,0,1.],(4,1)))
    lathe(G,[(14.7,10.55),(14.3,10.85),(10,11.05),(5,11.12),(0,11.15)],64,c,I,lambda a,r,i:np.stack([.5+r*np.cos(a)/30,.5+r*np.sin(a)/30],-1),'glass')
def chk(M):
    P,F,U,N,t=M.out();f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);k=0
    for a,p,ff in zip(range(99),M.P,M.F): ff=ff-k;k+=len(p);w=p[ff];print(a,len(p),'volume mm3 %.1f'%(1e9*np.einsum('ij,ij->i',w[:,0]-p.mean(0),np.cross(w[:,1]-p.mean(0),w[:,2]-p.mean(0))).sum()/6),end='; ')
    print()
if __name__=='__main__':
    tw=lambda P:np.eye(len(rig.BN))[np.full(len(P),rig.BI['twist'])]
    for s in 'RL':
        M,L=sleeve(s);save('sleeve',s,M);print('length',L)
        K=Mesh();skin(K);save('skin',s,K,lambda P:rig.weights(P,np.zeros((0,3),int))[0])
    M=Mesh();G=Mesh();watch(M,G);chk(M);save('watch','L',split(M),tw);save('glass','L',G,tw)
