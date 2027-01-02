"""Bones, skin weights and kinematics in plain numpy. Everything here is in hand space of the RIGHT hand (see src_glove.py); the left arm is its mirror picture.
Bone axes: Y along the bone, Z towards the back of the hand, X = flexion axis (a NEGATIVE turn about X closes the finger)."""
import numpy as np,json
FING=('index','middle','ring','pinky')
def nrm(v): v=np.asarray(v,float);return v/np.linalg.norm(v)
def frame(o,y,z):
    y=nrm(y);x=nrm(np.cross(y,z));z=np.cross(x,y);m=np.eye(4);m[:3,0]=x;m[:3,1]=y;m[:3,2]=z;m[:3,3]=o;return m
cm=lambda *a:np.array(a)*.01
# joint centres in cm: knuckle, middle joint, end joint, tip (from trace.py: centre lines of the glove fingers, split like a real hand)
J=dict(
 index =[cm(-3.05,10.4,-.42),cm(-3.67,14.62,-1.60),cm(-3.96,16.62,-3.2),cm(-4.0,18.04,-4.78)],
 middle=[cm(-.85,10.8,-.30),cm(-.92,15.20,-1.47),cm(-1.09,17.21,-3.62),cm(-1.24,18.57,-5.32)],
 ring  =[cm(1.38,10.5,-.38),cm(1.78,14.90,-1.47),cm(1.80,16.86,-3.38),cm(1.79,18.13,-5.02)],
 pinky =[cm(3.42,9.75,-.75),cm(4.06,13.30,-1.92),cm(4.20,14.82,-3.37),cm(4.32,16.3,-4.92)],
 thumb =[cm(-2.55,2.7,-1.75),cm(-4.95,6.85,-3.05),cm(-6.07,9.72,-4.27),cm(-6.8,12.35,-5.28)])
WR=cm(.30,.1,-.45); FORE=.280; UP=.315; REST_ELBOW=75.      # a tall man (round 3: 25 mm + 15 mm longer, so he reaches the canvas and the rifle without stretching)
ELB=WR+np.array([0,-FORE,0]); a_=np.radians(REST_ELBOW); SH=ELB+UP*np.array([-np.sin(a_),-np.cos(a_),0])
TH_BACK=np.array([-.95,-.17,.26])
def bones():
    """list of (name,parent,rest matrix,length,kind)"""
    B=[];Z=np.array([0,0,1.])
    B.append(('upper',None,frame(SH,ELB-SH,Z),UP)); B.append(('forearm','upper',frame(ELB,WR-ELB,Z),FORE))
    B.append(('twist','forearm',frame(ELB+(WR-ELB)*.5,WR-ELB,Z),FORE*.5)); B.append(('hand','twist',frame(WR,[0,1,0],Z),.085))
    B.append(('palm.ring','hand',frame(cm(.95,3.0,-.3),J['ring'][0]-cm(.95,3.0,-.3),Z),.075)); B.append(('palm.pinky','hand',frame(cm(2.1,2.8,-.55),J['pinky'][0]-cm(2.1,2.8,-.55),Z),.071))
    for f in FING:
        p=J[f];n=nrm(np.cross(p[3]-p[0],p[1]-p[0]))   # normal of the curl plane
        n=nrm(n*np.sign(n[0])*.6+np.array([1,0,0])*.4)
        par={'ring':'palm.ring','pinky':'palm.pinky'}.get(f,'hand')
        for i in range(3):
            y=p[i+1]-p[i];B.append((f+str(i+1),par,frame(p[i],y,np.cross(n,nrm(y))),np.linalg.norm(y)));par=f+str(i+1)
    p=J['thumb'];par='hand'
    for i in range(3):
        y=p[i+1]-p[i];z=TH_BACK if i else nrm(TH_BACK+np.array([0,0,.45]));B.append(('thumb'+str(i+1),par,frame(p[i],y,z),np.linalg.norm(y)));par='thumb'+str(i+1)
    # helpers: hang on the bone before the joint, sit in the joint
    def h(n,j,par): m=[b for b in B if b[0]==j][0][2].copy();B.append((n,par,m,.012))
    D={b[0]:b[1] for b in B}
    for f in FING+('thumb',):
        for i in (1,2,3):
            j=f+str(i);h('back.'+j,j,D[j]);h('crease.'+j,j,D[j])
    h('back.elbow','forearm','upper');h('crease.elbow','forearm','upper');h('half.wrist','hand','twist');h('half.twist','twist','forearm')
    return B
HELP={'back.elbow':'forearm','crease.elbow':'forearm','half.wrist':'hand','half.twist':'twist'}
for f in FING+('thumb',):
    for i in (1,2,3): HELP['back.%s%d'%(f,i)]=HELP['crease.%s%d'%(f,i)]='%s%d'%(f,i)
# how far (metres) the back is pushed out / the crease drawn in, at a 90 degree bend
PUSH={}
for f,r in zip(FING+('thumb',),(1,1.03,1,.85,1.05)):
    for i,(o,c) in zip((1,2,3),((.0012,.0018),(.0034,.0030),(.0022,.0022))): PUSH['back.%s%d'%(f,i)]=o*r;PUSH['crease.%s%d'%(f,i)]=c*r
PUSH['crease.thumb1']=0;PUSH['back.thumb1']=0;PUSH['back.elbow']=.010;PUSH['crease.elbow']=.006
BN=[b[0] for b in bones()];BI={n:i for i,n in enumerate(BN)};PAR=[BI[b[1]] if b[1] else -1 for b in bones()];REST=np.array([b[2] for b in bones()]);IREST=np.linalg.inv(REST);LEN=[b[3] for b in bones()]
LOC=np.array([REST[i] if p<0 else IREST[p]@REST[i] for i,p in enumerate(PAR)])
# ---- turns
def rot(ax,deg):
    a=np.radians(deg);c,s=np.cos(a),np.sin(a);m=np.eye(4);i='xyz'.index(ax);j,k=(i+1)%3,(i+2)%3;m[j,j]=c;m[k,k]=c;m[k,j]=s;m[j,k]=-s;return m
def half(R):
    """half of a turn (3x3)"""
    t=np.clip((np.trace(R)-1)/2,-1,1);a=np.arccos(t)
    if a<1e-6: return np.eye(3),0.
    ax=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]])/(2*np.sin(a));h=a/2;K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]])
    return np.eye(3)+np.sin(h)*K+(1-np.cos(h))*K@K,a
def fk(turn,root=None):
    """turn: bone -> 4x4 (or 3x3) turn in its own rest axes. Returns world matrices of all bones, helpers included."""
    W=np.zeros((len(BN),4,4));root=np.eye(4) if root is None else root
    for i,n in enumerate(BN):
        t=np.eye(4)
        if n in HELP:
            m=turn.get(HELP[n])
            if m is not None:
                H,a=half(np.asarray(m)[:3,:3]);t[:3,:3]=H;k=np.sin(min(a,np.pi)/2)/np.sin(np.pi/4)
                s=PUSH.get(n,0)*k*k; flex=-np.asarray(m)[2,1]   # only closing pushes
                if n.startswith('back') and flex>0: t[:3,3]=H@np.array([0,0,s])
                if n.startswith('crease') and flex>0: t[:3,3]=H@np.array([0,0,s])
        elif n in turn: t[:3,:3]=np.asarray(turn[n])[:3,:3]
        W[i]=(root if PAR[i]<0 else W[PAR[i]])@LOC[i]@t
    return W
def skin(P,wi,ww,W):
    M=W@IREST;q=np.c_[P,np.ones(len(P))];return np.einsum('vk,vkij,vj->vi',ww,M[wi],q)[:,:3]
# ---- weights
def sm(x): x=np.clip(x,0,1);return x*x*(3-2*x)
def adj(F,n):
    e=np.unique(np.sort(np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]],1),axis=0);e=np.r_[e,e[:,::-1]];return e
def smooth(X,e,n,mask,lam=.5):
    c=np.bincount(e[:,0],minlength=len(X))[:,None]+1e-9
    for _ in range(n):
        a=np.zeros_like(X);np.add.at(a,e[:,0],X[e[:,1]]);X=X+mask[:,None]*lam*(a/c-X)
    return X
def seg(P,a,b):
    d=b-a;t=np.clip((P-a)@d/(d@d),0,1);return np.linalg.norm(P-(a+t[:,None]*d),axis=1),t
def chain_s(P,p):
    """signed length along a finger from its first joint; bent at the joints by the middle plane"""
    L=[np.linalg.norm(p[i+1]-p[i]) for i in range(3)];D=[nrm(p[i+1]-p[i]) for i in range(3)];off=np.r_[0,np.cumsum(L)]
    best=np.full(len(P),1e9);s=np.zeros(len(P))
    for i in range(3):
        d,t=seg(P,p[i],p[i+1]);u=(P-p[i])@D[i]
        if i>0: u=np.maximum(u,0) if False else u
        k=d<best;best[k]=d[k];s[k]=(off[i]+u)[k]
    # smooth joint-relative coordinate for each joint: along the average direction
    rel=[]
    for i in range(3):
        m=nrm(D[i]+(D[i-1] if i else D[0]));near=(P-p[i])@m;far=s-off[i];w=np.clip((np.linalg.norm(P-p[i],axis=1)-.014)/.01,0,1);rel.append(near*(1-w)+far*w)
    return best,s,rel
NS=4     # the mesh is four times as dense as the one these numbers were made for
def weights(P,F,wear=None):
    n=len(P);w=np.zeros((n,len(BN)));e=adj(F,n);D=np.zeros((n,5));S=[];REL=[]
    for k,f in enumerate(FING+('thumb',)):
        d,s,r=chain_s(P,J[f] if f!='thumb' else J[f]);D[:,k]=d;S.append(s);REL.append(r)
    # which finger: sharp beyond the web, soft in the palm
    d2=D[:,:4];dm=d2.min(1);best=d2.argmin(1);sb=np.array([S[k] for k in range(4)])[best,np.arange(n)]
    sig=.0095+(.0016-.0095)*sm((sb-.018)/.011);fm=np.exp(-(d2**2-dm[:,None]**2)/(2*sig[:,None]**2));fm/=fm.sum(1)[:,None]
    # thumb share: its own part, and the ball of the thumb
    p=J['thumb'];dt,_=seg(P,p[1]*.35+p[0]*.65,p[1]);dt=np.minimum(dt,D[:,4]);dh=np.minimum(dm,seg(P,cm(-1.8,2.6,-.4),cm(-2.6,9.8,-.4))[0])
    dh=np.minimum(dh,seg(P,cm(.6,2.6,-.6),J['middle'][0])[0]);dh=np.minimum(dh,seg(P,cm(2.4,2.6,-.6),J['pinky'][0])[0])
    tm=sm((dh-dt)/.020+.46);tip=S[4]>np.linalg.norm(p[1]-p[0])+.022
    far=(P[:,1]>.090)&(P[:,0]>-.052);tm[far&(D[:,4]>.0145)]=0;tm[tip&(D[:,4]<.0145)]=1
    tm=smooth(tm[:,None],e,NS*26,np.where(tip&(D[:,4]<.0145),0,1.)*np.where(far&(D[:,4]>.016),.0,1))[:,0]
    fm=smooth(fm,e,NS*7,sm((.034-sb)/.01));fm/=fm.sum(1)[:,None]
    def dors(k,i):   # 1 on the back, 0 on the crease side
        m=REST[BI[(FING+('thumb',))[k]+str(i)]];u=(P-m[:3,3])@m[:3,2];x=(P-m[:3,3])@m[:3,0];return sm(.5+u/.011)
    WID=[[.0115,.0092,.0084]]*3+[[.0105,.0080,.0072]]+[[.012,.0098,.0080]]
    def chain(k,base):
        """weights along finger k given the weights of what is before it"""
        f=(FING+('thumb',))[k];o=np.zeros((n,len(BN)));prev=np.ones(n);acc=[]
        for i in (1,2,3):
            r=REL[k][i-1];wd=WID[k][i-1]*(1+(.42 if i>1 else .15)*dors(k,i))      # the back of a joint turns over a longer stretch than the crease: a round knuckle
            if i==1 and k<4: r=r-(.0062*(1-dors(k,1)))     # in the palm the fold lies further out than on the back
            u=r/wd;A=1-sm(u+1);C=sm(u);H=1-A-C;dd=dors(k,i)
            acc.append((A,H,C,dd))
        left=np.ones(n)
        for i in (1,2,3):
            A,H,C,dd=acc[i-1];b=BI['back.%s%d'%(f,i)];c=BI['crease.%s%d'%(f,i)]
            if i==1: o+=base*(left*A)[:,None]
            else: o[:,BI['%s%d'%(f,i-1)]]+=left*A
            o[:,b]+=left*H*dd;o[:,c]+=left*H*(1-dd);left=left*C
        o[:,BI[f+'3']]+=left;return o
    # the hand itself, with the cupping of the two outer palm bones
    base=np.zeros((n,len(BN)));x=P[:,0];y=P[:,1];cup=sm((y-.025)/.05)
    pk=sm((x-.0215)/.022)*cup;rg=np.maximum(0,sm((x-.0005)/.02)*cup-pk);base[:,BI['palm.pinky']]=pk;base[:,BI['palm.ring']]=rg;base[:,BI['hand']]=1-pk-rg
    # wrist
    yt=y-.10*x;hw=1-sm((yt-.012)/.026);base*=(1-hw)[:,None];base[:,BI['half.wrist']]+=hw;tw=1-sm((yt+.026)/.022);base*=(1-tw)[:,None];base[:,BI['twist']]+=tw
    W=np.zeros_like(w)
    for k in range(4): W+=chain(k,base)*fm[:,k:k+1]
    T=np.zeros_like(w);T=chain(4,base)
    W=W*(1-tm)[:,None]+T*tm[:,None]
    return W,dict(tm=tm,fm=fm)
def top4(W):
    i=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,i,1);w[w<.004]=0;w/=w.sum(1)[:,None];return i,w
def glove_weights(P,F,pid,names):
    """glove from the rules above; everything sewn onto it copies the glove under it"""
    W=np.zeros((len(P),len(BN)));part=np.zeros(len(P),int)
    for k in range(3): part[F[:,k]]=pid
    g=[i for i,n in enumerate(names) if n=='glove'][0];m=np.where(part==g)[0];re=-np.ones(len(P),int);re[m]=np.arange(len(m));Fg=re[F[pid==g]]
    W[m]=weights(P[m],Fg)[0]
    def near(q,k=6):
        d=((q[:,None]-P[m][None])**2).sum(2);i=np.argpartition(d,k,1)[:,:k];w=1/(np.take_along_axis(d,i,1)+1e-7);w/=w.sum(1)[:,None];return np.einsum('ij,ijk->ik',w,W[m][i])
    for i,n in enumerate(names):
        if i==g: continue
        v=np.where(part==i)[0]
        if n in('band','tab','patch','loop','pipe'): W[v]=weights(P[v],np.zeros((0,3),int))[0]
        elif n=='guard':
            q=P[v].copy();w=near(q,10);f=F[pid==i];r2=-np.ones(len(P),int);r2[v]=np.arange(len(v));w=smooth(w,adj(r2[f],len(v)),20,np.ones(len(v)));W[v]=w
        else: W[v]=near(P[v].mean(0)[None],12) if n!='label' else near(P[v])
    return W
# ---- anatomical angles -> turns
def rest_flex():
    """bend of each joint in the rest pose, degrees (0 = straight)"""
    o={}
    for f in FING:
        a=[REST[BI['hand']][:3,1]]+[REST[BI[f+str(i)]][:3,1] for i in (1,2,3)]
        for i in range(3):
            x=REST[BI[f+str(i+1)]][:3,0];u,v=a[i]-x*(a[i]@x),a[i+1]-x*(a[i+1]@x);o[f+str(i+1)]=np.degrees(np.arctan2(-np.cross(u,v)@x,u@v))
    return o
RF=rest_flex()
LIM=dict(mcp=(-20,92),pip=(-2,108),dip=(-5,72),spread=(-18,18),thumb_mcp=(-15,60),thumb_ip=(-20,80),thumb_flex=(-25,40),thumb_abd=(-25,35),thumb_twist=(-25,35),cup_ring=(0,8),cup_pinky=(0,16),wrist_flex=(-60,65),wrist_dev=(-18,30),roll=(-85,85))
def turns(p,mirror=1):
    """p: dict finger->[mcp,spread,pip,dip] in real degrees; thumb->[flex,abduct,twist,mcp,ip] from rest; cup->[ring,pinky]; wrist->[flex(+palm),dev(+little finger side),roll(+palm up)]; mirror=-1 for the left"""
    T={}
    for f in FING:
        if f in p:
            m,s,a,b=p[f];T[f+'1']=rot('z',-s*mirror)@rot('x',-(m-RF[f+'1']));T[f+'2']=rot('x',-(a-RF[f+'2']));T[f+'3']=rot('x',-(b-RF[f+'3']))
    if 'thumb' in p:
        f,ab,tw,m,i=p['thumb'];T['thumb1']=rot('z',-ab*mirror)@rot('y',tw*mirror)@rot('x',-f);T['thumb2']=rot('x',-m);T['thumb3']=rot('x',-i)
    if 'cup' in p: T['palm.ring']=rot('x',-p['cup'][0]);T['palm.pinky']=rot('z',p['cup'][1]*.25*mirror)@rot('x',-p['cup'][1])
    if 'wrist' in p: f,d,r=p['wrist'];T['hand']=rot('z',-d*mirror)@rot('x',-f);T['twist']=rot('y',r*mirror)
    return T
# ---- where the arm hangs in the scene at rest (Blender axes, he sits at the origin, y forward)
def world():
    b=np.array([[0,0,1.],[0,1,0],[-1,0,0]]);w=rot('z',14)[:3,:3]@rot('x',12)[:3,:3]@b;m=np.eye(4);m[:3,:3]=w;m[:3,3]=np.array([.20,-.05,.57])-w@SH;return m
WORLD=world();MIR=np.diag([-1.,1,1,1])
def side_mat(M,side):
    """bone matrix of the right arm (scene axes) -> the same bone for a side; the left one is a mirror picture with a proper right-handed frame"""
    if side=='R': return M
    m=MIR@M;m=m.copy();m[:3,0]*=-1;return m
EMPTY={'grip':('hand',cm(-.2,7.6,-2.5)),'pinch':('hand',None),'cig':('index2',None)}
if __name__=='__main__':
    print({k:round(float(v),1) for k,v in RF.items()});print([(BN[i],round(LEN[i]*100,1)) for i in range(21)])
