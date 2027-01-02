import sys;sys.path.insert(0,"/tmp/twb/out/motion/build")
# Garrow's walk, second version (27 December). An upright, calm man of fifty whose left knee has not bent for eleven years.
# Trunk, head and arms come from a captured normal walk of the same speed (CMU 105_29, .98 m/s, five different steps). Only what the stiff knee changes is made here, as doctors describe the gait:
# the left leg swings forward straight in a small arc to the outside, its hip goes up a little, the right heel rises a little early (he vaults), the left heel lands first and the body goes over the leg as over a stick.
from act import *; from walk import *; from steps import straight_piece
KNEE=5*D; L0=.4288;L1=.4588
STR=np.sqrt(L0**2+L1**2+2*L0*L1*np.cos(KNEE))          # hip to ankle with the knee at KNEE
STANCE={'l':(np.array([.138,0,.060]),13*D),'r':(np.array([-.098,0,-.022]),-11*D)}   # standing: a little more weight on the right leg, the left one half a boot ahead
SRC=[('105_29-normalwalk',2.6,8.2,(2.12,3.43)),('105_29-normalwalk',10.6,16.,(1.02,2.32,3.58))]
ev=lambda L,x:float(L[np.searchsorted(L,x+.02)])
def pchip(xk,yk,x,periodic=None):
    xk=np.asarray(xk,float);yk=np.asarray(yk,float)
    if periodic: xk=np.r_[xk[-2:]-periodic,xk,xk[:2]+periodic];yk=np.r_[yk[-2:],yk,yk[:2]]
    h=np.diff(xk);d=np.diff(yk)/h;m=np.zeros_like(yk);a,b=d[:-1],d[1:];w1=2*h[1:]+h[:-1];w2=h[1:]+2*h[:-1];ok=a*b>0;m[1:-1][ok]=((w1+w2)[ok])/(w1[ok]/a[ok]+w2[ok]/b[ok]);m[0]=d[0];m[-1]=d[-1]
    i=np.clip(np.searchsorted(xk,x,side='right')-1,0,len(h)-1);u=(x-xk[i])/h[i];return (2*u**3-3*u**2+1)*yk[i]+(u**3-2*u**2+u)*h[i]*m[i]+(-2*u**3+3*u**2)*yk[i+1]+(u**3-u**2)*h[i]*m[i+1]
def herm(u,p0,p1,v0,v1):
    "quintic, no acceleration at both ends; v against u"
    return p0+(v0*(u-6*u**3+8*u**4-3*u**5))+(p1-p0)*(10*u**3-15*u**4+6*u**5)+v1*(-4*u**3+7*u**4-3*u**5)
def body(ph_src,T,phases,name,srcs=SRC):
    "the captured body, step after step, laid on our times. phases = moments of (right down, left off, left down, right off) in our cycle"
    R=[];C=[]
    for i,(nm,a,b,on) in enumerate(srcs):
        r=straight_piece(nm,a,b);R.append(r)
        for x in on: q=r['ev'];C.append((r,[x,ev(q['off_l'],x),ev(q['on_l'],x),ev(q['off_r'],x),ev(q['on_r'],x)] if len(phases)>3 else [x,ev(q['on_l'],x),ev(q['on_r'],x)]))
    return C
def lay(C,t,t0,Ti,PH,fade=.13):
    "world turns of all bones against the path at our times t; neighbouring steps flow into one another"
    n=len(t);N=len(C);LT=t0[-1];Q=None;cyc=np.clip(np.searchsorted(t0,t,side='right')-1,0,N-1);ph=(t-t0[cyc])/Ti[cyc];pel=np.zeros((n,3))
    def at(k,p):
        r,e=C[k%N];x=np.interp(p,[-1,*PH,2],[e[0]-(e[-1]-e[0]),*e,e[-1]+(e[-1]-e[0])]);f=np.clip(x*FPS,0,r['n']-1.001);i=f.astype(int);u=f-i;return slerp(r['W'][i],r['W'][i+1],np.repeat(u[:,None],r['W'].shape[1],1)),r['pel'][i]*(1-u)[:,None]+r['pel'][i+1]*u[:,None]
    W=np.zeros((n,C[0][0]['W'].shape[1],4))
    for k in range(N):
        m=cyc==k;p=ph[m];A,a=at(k,p);B,b=at(k-1,p+1);G,g=at(k+1,p-1);wb=.5*(1-soft((p+fade)/(2*fade)))*2*(p<fade);wb=np.where(p<fade,1-soft((p+fade)/(2*fade)),0);wg=np.where(p>1-fade,soft((p-1+fade)/(2*fade)),0)
        A=slerp(A,B,np.repeat(wb[:,None],A.shape[1],1));A=slerp(A,G,np.repeat(wg[:,None],A.shape[1],1));W[m]=A;pel[m]=a*(1-wb-wg)[:,None]+b*wb[:,None]+g*wg[:,None]
    return W,pel,cyc,ph
def alive(r,srcs=SRC,fade=.13,elbow=.75):
    "a loop of the 100STYLE library keeps its feet, its speed and the height of the hips; trunk, head and arms are taken from another captured walk, step for step"
    C=body(None,1,(0,1,2,3),'',srcs);n=r.n;t=np.arange(n)/FPS;LT=r.dur;L,Rr=[sorted(r.stands[s],key=lambda e:e['on']) for s in 'lr'];N=len(L);cl=lambda i:L[i%N]['on']+(i//N)*LT
    after=lambda S,key,x:min(e[key]+q*LT for e in S for q in(-1,0,1,2) if e[key]+q*LT>x+.02)
    T=[[cl(i),after(Rr,'off',cl(i)),after(Rr,'on',cl(i)),after(L,'off',after(Rr,'on',cl(i))),cl(i+1)] for i in range(N)];S=[]
    for rr,e in C: q=rr['ev'];a=ev(q['on_l'],e[0]);x=[a,ev(q['off_r'],a),ev(q['on_r'],a)];x+=[ev(q['off_l'],x[2])] if (q['off_l']>x[2]).any() else [];x+=[ev(q['on_l'],x[2])] if (q['on_l']>x[2]).any() else [];S.append((rr,x)) if len(x)==5 else None
    W=np.zeros((n,r.rot.shape[1],4));m0=lambda k:(k%N,(k//N)*LT)
    def at(k,tt):
        j,o=m0(k);rr,x=S[j%len(S)] if 0<=k<N else S[j%len(S)];e=np.array(T[j])+o;f=np.interp(tt,np.r_[e[0]-(e[4]-e[0]),e,e[4]+(e[4]-e[0])],np.r_[x[0]-(x[4]-x[0]),x,x[4]+(x[4]-x[0])])*FPS;f=np.clip(f,0,rr['n']-1.001);i=f.astype(int);u=f-i;return slerp(rr['W'][i],rr['W'][i+1],np.repeat(u[:,None],W.shape[1],1))
    for k in range(N):
        a,b=cl(k),cl(k+1);m=(t>=a-1e-6)&(t<b-1e-6);p=(t[m]-a)/(b-a);A,B,G=at(k,t[m]),at(k-1,t[m]),at(k+1,t[m]);wb=np.where(p<fade,1-soft((p+fade)/(2*fade)),0);wg=np.where(p>1-fade,soft((p-1+fade)/(2*fade)),0);rp=lambda w:np.repeat(w[:,None],W.shape[1],1);W[m]=slerp(slerp(A,B,rp(wb)),G,rp(wg))
    sk=r.sk;ix=sk.ix;c=Clip(sk,r.rot.copy(),r.root.copy(),r.pel.copy(),r.name)
    for a in('feet','contacts','speed','dist','dur','stands','swings'): setattr(c,a,getattr(r,a))
    keep={b:c.fk()[1][:,ix[b]] for b in('thigh_l','thigh_r')};fn=[b for b in sk.names if b not in('root','thigh_l','thigh_r') and not b.startswith(('calf','foot','ball'))]
    for b in fn:
        k=ix[b];p=sk.par[k]
        if b=='pelvis': c.rot[:,k]=qmul(qinv(np.broadcast_to(sk.q[0],(n,4))),W[:,k])
        else:
            loc=qmul(qinv(W[:,p]),W[:,k]);f=elbow if b.startswith('lowerarm') else .55 if b.startswith('hand') else 1.
            c.rot[:,k]=loc if f==1 else slerp(np.broadcast_to(sk.q[k],(n,4)),loc,np.full(n,f))
    for b,q in keep.items(): c.set_world(b,q,c.fk()[1])
    return c
RUNSRC=[('16_35-run-jog',0,1.4,(.38,)*3)]
def make_limp(T=1.304,stride=1.305,seed=4,name='limp',PH=(0.,.115,.57,.655),ahead=dict(l=.32,r=.312),track=dict(l=.100,r=-.082),toe=dict(l=12*D,r=-9*D),out=.092,hmid=.971,jt=.012,POST=(2.5,3.,3.8,4.5,5.5,1.),hike=1.,srcs=SRC,arm=(5.,3.),vault=1.,elbow=.68,listA=(1.,5.4,2.2),leanA=(3.0,1.8),swA=1.,run=False,ROLL=None,sink=0.,turnA=2.,hz=.010,Rup=1.):
    an=[0,PH[2],1] if run else [*PH,1];C=body(None,T,an[:-1] if not run else an,name,srcs);N=len(C);R=np.random.default_rng(seed);jit=lambda a:(lambda q:q-q.mean())(R.normal(0,a,N));Ti=T*(1+jit(jt));Si=stride*(1+jit(jt));t0=np.r_[0,np.cumsum(Ti)];n=int(round(t0[-1]*FPS));t=np.arange(n)/FPS;LT=n/FPS;t0*=LT/t0[-1];Ti=np.diff(t0);D0=Si.sum();V=D0/LT
    W,cp,cyc,ph=lay(C,t,t0,Ti,an);sk=C[0][0]['c'].sk;ix=sk.ix;bP,bQ=bind(sk);c=Clip(sk,np.repeat(sk.q[None],n,0),np.zeros((n,3)),np.zeros((n,3)),name);c.root[:,2]=V*t;w=lambda x:2*np.pi*(ph-x)
    # parts of the body against the standing man: forward, sideways, turn
    dl=lambda k:qmul(W[:,ix[k]],qinv(bQ[ix[k]]));part=lambda q:(np.arctan2(qrot(q,Y)[:,2],qrot(q,Y)[:,1]),np.arcsin(qrot(q,Y)[:,0].clip(-1,1)),np.arctan2(qrot(q,Z)[:,0],qrot(q,Z)[:,2]));mz=lambda x:x-x.mean()
    make=lambda f,l,y:qmul(yawq(y),qmul(qax(Z,-l),qax(X,f)))
    dip=lambda x,a:np.exp(-.5*((((ph-x+.5)%1)-.5)/a)**2)    # a soft bump once in a step
    # left hip up while the left leg swings by, a little while it carries him; the right side hangs a little when the right leg swings
    ms=(PH[1]+PH[2])/2;ml=(PH[2]+1+PH[1])/2;list_=(listA[0]+listA[1]*dip(ms,.13)+listA[2]*dip(ml,.12))*D       # left side up
    f0,l0,y0=part(dl('pelvis'));turn=mz(y0)*.75-turnA*D*np.cos(w(PH[2]))   # the left hip goes ahead with the swinging leg
    lean=(-leanA[0]*dip(ms,.14)+leanA[1]*dip(ml,.13))*D;lean-=lean.mean()*.6     # chest: away from the lifted hip, then over the stiff leg
    WW={};WW['pelvis']=make(POST[0]*D+mz(f0)*.5,-list_,turn)
    for k,a,p in(('spine_01',.3,POST[1]),('spine_02',.65,POST[2]),('spine_03',1.,POST[3]),('neck_01',.6,POST[4]),('Head',.22,POST[5])):
        f,l,y=part(dl(k));h=k in('neck_01','Head');WW[k]=make(p*D+mz(f)*(.45 if h else .6),mz(l)*(.35 if h else .45)+lean*a-list_*(1-a if not h else 0)*.8,mz(y)*(.35 if h else .75)+(0 if h else 0))
    for s,g in(('l',1),('r',-1)):
        sh=qmul(WW['spine_03'],qinv(dl('spine_03')));WW['clavicle_'+s]=qmul(sh,dl('clavicle_'+s))
        out_=qax(Z,np.full(n,g*(arm[0] if s=='l' else arm[1])*D))
        up_=qmul(out_,dl('upperarm_'+s));WW['upperarm_'+s]=up_;qu=qmul(up_,np.broadcast_to(bQ[ix['upperarm_'+s]],(n,4)));qc=np.broadcast_to(sk.q[ix['lowerarm_'+s]],(n,4));lo=slerp(qc,qmul(qinv(W[:,ix['upperarm_'+s]]),W[:,ix['lowerarm_'+s]]),np.full(n,elbow));ql=qmul(qu,lo);WW['lowerarm_'+s]=qmul(ql,qinv(bQ[ix['lowerarm_'+s]]));ha=slerp(np.broadcast_to(sk.q[ix['hand_'+s]],(n,4)),qmul(qinv(W[:,ix['lowerarm_'+s]]),W[:,ix['hand_'+s]]),np.full(n,.55));WW['hand_'+s]=qmul(qmul(ql,ha),qinv(bQ[ix['hand_'+s]]))
    c.W=WW;Q=[None]*len(sk.names);root=np.broadcast_to(sk.q[0],(n,4));Q[0]=root
    for k,p in enumerate(sk.par):
        if k==0: c.rot[:,0]=root;continue
        nm=sk.names[k]
        if nm in WW: q=qmul(WW[nm],np.broadcast_to(bQ[k],(n,4)));c.rot[:,k]=qmul(qinv(Q[p]),q);Q[k]=q
        else:
            loc=qmul(qinv(W[:,p]),W[:,k]) if not nm.startswith(('thigh','calf','foot','ball')) else np.broadcast_to(sk.q[k],(n,4));c.rot[:,k]=loc;Q[k]=qmul(Q[p],loc)
    # ---- where the feet stand
    F={};c.stands={'l':[],'r':[]};jx={s:jit(.008) for s in SIDES};jz={s:jit(.008) for s in SIDES};jy={s:jit(1.6*D) for s in SIDES};Tm=lambda i,p:(t0[i%N]+(i//N)*LT)+p*Ti[i%N];st={}
    for s,on,off in(('r',PH[0],PH[3]),('l',PH[2],1+PH[1])):
        E=[]
        for i in range(-2,N+2): a=Tm(i,on);b=Tm(i,off) if off<1 else Tm(i+1,off-1);E.append(dict(on=a,off=b,p=np.array([track[s]+jx[s][i%N],0,V*a+ahead[s]+jz[s][i%N]]),yaw=toe[s]+jy[s][i%N]))
        st[s]=E;c.stands[s]=[e for e in E if -.02<=e['on']<LT-.02]
    # how the foot rolls while it stands, over the part of the stand (0..1)
    ROLL=ROLL or dict(l=([0,.07,.15,.60,.74,.86,1.],[15,5,0,0,-3,-10,-29]),r=([0,.06,.13,.24,.36,.48,.60,.70,.84,1.],[17,6,0,-1.4*vault,-7.2*vault,-10.8*vault,-11.4*vault,-17.2,-37,-64]))   # the right heel comes up early: he lifts himself over the leg that does not bend
    # the hips: from side to side over the foot that stands; a little slower while they climb over it
    x=-.002-.020*swA*np.cos(w(ms));x=x+mz(cp[:,0]-gf(np.tile(cp[:,0],3),40)[n:2*n])*.0;zz=-hz*np.sin(2*w(.31))-.006*np.sin(w(.80));pel=np.stack([x,np.full(n,.93),zz],1);c.pel=qrot(qinv(sk.q[0]),pel);P,_=c.fk();Hl=P[:,ix['thigh_l']];Hr=P[:,ix['thigh_r']]
    sh=swing_shape();rollf=lambda s,u:pchip(*ROLL[s],u)*D
    for s in('l','r'):
        AN=np.zeros((n,3));FY=np.zeros(n);PI=np.zeros(n);TO=np.zeros(n);air=np.zeros(n,bool);E=st[s]
        for e,g in zip(E,E[1:]):
            k=(t>=e['on'])&(t<=e['off'])
            if k.any(): PI[k]=rollf(s,(t[k]-e['on'])/(e['off']-e['on']));FY[k]=e['yaw'];AN[k]=stance_ankle(np.broadcast_to(e['p'],(k.sum(),3)),np.full(k.sum(),e['yaw']),PI[k]);TO[k]=np.maximum(0,-PI[k])
            k=(t>e['off'])&(t<g['on'])
            if not k.any(): continue
            du=g['on']-e['off'];u=(t[k]-e['off'])/du;po,pn=rollf(s,np.array(1.)),rollf(s,np.array(0.));a=lambda q,p:stance_ankle(q['p'],np.array(q['yaw']),np.array(p));h_=.01;v0=(a(e,po)-a(e,rollf(s,np.array(1-h_))))/(h_*(e['off']-e['on']))*du;v1=(a(g,rollf(s,np.array(h_)))-a(g,pn))/(h_*(g['on']*0+g['off']-g['on']))*du
            a0,a1=a(e,po),a(g,pn);wv=soft(u);air[k]=True;dr=(rollf(s,np.array(1.))-rollf(s,np.array(1-h_)))/(h_*(e['off']-e['on']))*du
            if s=='r':
                I=lambda v:np.interp(u,np.linspace(0,1,len(v)),v);h=I(sh['h'])*.92;h=h+(a0[1]-AH-sh['h'][0]*.92)*(1-wv)+(a1[1]-AH-sh['h'][-1]*.92)*wv;pq=I(sh['pitch']);pq=pq+(po-sh['pitch'][0])*(1-wv)+(pn-sh['pitch'][-1])*wv;d=(a1-a0)*[1,0,1];B=a0*[1,0,1]+(I(sh['g'])*.7+mj(u)*.3)[:,None]*d;B[:,1]=AH+h;yy=e['yaw']+(g['yaw']-e['yaw'])*wv+5*D*np.sin(np.pi*u)**2*-1*0
            else:
                B=np.stack([herm(u,a0[j],a1[j],v0[j],(v1[j] if j!=2 else .30*du)) for j in range(3)],1);arc=np.sin(np.pi*np.clip(u,0,1)**.92)**1.35;B[:,0]+=out*arc
                U=.54;pq=herm(np.clip(u/U,0,1),po,1.0*D,dr*U*.5,0)*(u<U)+(1.0*D+(pn-1.0*D)*soft((u-U)/(.97-U)))*(u>=U);yy=e['yaw']+(g['yaw']-e['yaw'])*wv+5*D*arc
            AN[k]=B;PI[k]=pq;FY[k]=yy;TO[k]=np.maximum(0,-po)*(1-soft(u/.35))
        F[s]=dict(ankle=AN,yaw=FY,pitch=PI,roll=np.zeros(n),toe=TO,air=air)
    # ---- how high the hips are: over the stiff leg while it stands. While it swings, a smooth way from one stand to the next, high enough that the straight leg goes by; so high the foot is then
    a=F['l']['ankle'];r2=(Hl[:,0]-a[:,0])**2+(Hl[:,2]-a[:,2])**2;need=np.sqrt(STR**2-r2)-Hl[:,1]+pel[:,1];y=a[:,1]+need;air=F['l']['air'];Y3=np.tile(y,3);i=n
    while i<2*n:
        if air[i%n] and not air[(i-1)%n]:
            j=i
            while air[j%n]: j+=1
            y0_,y1_=Y3[i-1],Y3[j];v0=(Y3[i-1]-Y3[i-3])/2;v1=(Y3[j+2]-Y3[j])/2;m=j-i+1;q=np.arange(1,m)/m;b=herm(q,y0_,y1_,v0*m,v1*m);mid=herm(np.array(.5),y0_,y1_,v0*m,v1*m);b=b+(hmid-mid)*(np.sin(np.pi*q)**2.2)-sink*(np.sin(np.pi*np.clip(q/.5,0,1))**2);y[np.arange(i,j)%n]=b;i=j
        else: i+=1
    y=gf(np.tile(y,3),1.5)[n:2*n];pel[:,1]=y;c.pel=qrot(qinv(sk.q[0]),pel);a[:,1]=np.where(air,y-need,a[:,1]);low=np.where(F['l']['pitch']<0,np.sin(-F['l']['pitch'])*BALL,np.sin(F['l']['pitch'])*HEEL)+AH*np.cos(F['l']['pitch']);c.clear=(a[:,1]-low)[air];c.clr=np.where(air,a[:,1]-low,0)
    # the standing leg may be a hair too long or short after the smoothing: the hips keep it exactly
    P,_=c.fk();Hl=P[:,ix['thigh_l']];dy=a[:,1]+np.sqrt(STR**2-(Hl[:,0]-a[:,0])**2-(Hl[:,2]-a[:,2])**2)-Hl[:,1];pel[:,1]+=dy;c.pel=qrot(qinv(sk.q[0]),pel)
    c.feet=F;c.dist=D0;c.speed=V;c.dur=LT;c.cyc=N;c.contacts={s:[[float(e['on']),float(e['off']),float(e['p'][0]),float(e['p'][2]),float(e['yaw'])] for e in c.stands[s]] for s in SIDES};c.yy=pel[:,1];c.ph=ph;c.t0=t0;return c
def show(c,f,k=14,az=(90,-90,0,180,40),a=0,b=None):
    import strip
    T=np.linspace(a,b or c.t0[1],k);strip.stack([strip.draw(c,T,z,rel=0,W=170,H=270,sc=125) for z in az],f)
def make_run(**k):
    "he flees: a hop on the good leg, the stiff one comes round in a wide arc, lands, and he is thrown over it"
    a=dict(T=.80,stride=1.50,name='limpRun',PH=(0.,-.03,.50,.47),ahead=dict(l=.30,r=.205),track=dict(l=.105,r=-.070),out=.175,hmid=.946,jt=.018,POST=(8.,9.,10.5,12.,8.,0.),srcs=RUNSRC,arm=(9.,4.),elbow=.80,listA=(1.,6.5,1.5),leanA=(4.5,3.0),swA=1.3,run=True,sink=.034,turnA=3.,hz=.012,
        ROLL=dict(l=([0,.07,.16,.60,.78,.90,1.],[12,4,0,0,-3,-9,-19]),r=([0,.07,.14,.30,.50,.70,.86,1.],[7,2,0,-3,-9,-17,-29,-43])))
    a.update(k);return make_limp(**a)
def rep_(c):
    bin_=lambda v,q=1:[round(float(np.mean(v[np.abs(((c.ph-x+.5)%1)-.5)<.014]))*q,1) for x in np.arange(0,1,.05)]
    for s in SIDES:
        F=c.feet[s];e,_=solve_leg(c,s,F['ankle'],footq(c.sk,F['yaw'],F['pitch'],F['roll']),None,F['toe']);print(s,'short cm',bin_(e,100),'max',round(e.max()*100,2),'\n   knee',bin_(knee_angle(c,s)),'\n   pitch',bin_(F['pitch'],1/D))
    print('hips',bin_(c.yy,100),'\nclear cm',bin_(c.clr,100));P,Q=c.fk();a=P[:,c.sk.ix['foot_l']];h=P[:,c.sk.ix['thigh_l']];print('l foot x',bin_(a[:,0],100),'\nhead x',bin_(P[:,c.sk.ix['Head']][:,0],100),'y',bin_(P[:,c.sk.ix['Head']][:,1],100))
if __name__=='__main__':
    for f,g in((make_limp,'new'),(make_run,'run')):
        if len(sys.argv)>1 and g not in sys.argv[1:]: continue
        c=f();e=legs(c,False);v=np.gradient(c.yy)*60;print(c.name,'speed',round(c.speed,2),'dur',round(c.dur,2),'leg short by',[round(float(x)*100,2) for x in e],'cm; hips',c.yy.min().round(3),c.yy.max().round(3),'vertical speed',v.min().round(2),v.max().round(2),'acc',(np.gradient(v)*60).min().round(1),(np.gradient(v)*60).max().round(1))
        rep_(c);show(c,f'../tmp/l2/{g}.png')
