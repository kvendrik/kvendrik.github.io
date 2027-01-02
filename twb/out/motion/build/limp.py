import sys;sys.path.insert(0,"/tmp/twb/out/motion/build")
# Garrow's walk: the trunk of a captured limp ("keep left leg straight and limp"), the legs rebuilt so that the left knee stays straight
from act import *; from walk import *
KNEE=3.5*D; L0=.4288;L1=.4588
STR=np.sqrt(L0**2+L1**2+2*L0*L1*np.cos(KNEE))          # hip to ankle with the knee at KNEE
STANCE={'l':(np.array([.175,0,.055]),20*D),'r':(np.array([-.085,0,-.02]),-10*D)}   # standing: weight on the right leg, the left one out to the side and a little in front
def limp_loop(rate=1.16,cycles=8):
    r=make_loop('LimpLeft_FW',83.5,98.5,cycles=cycles,out='limp',quiet=True);n=r.n
    # what the capture does: when does which foot stand
    d={s:np.mean([e['off']-e['on'] for e in r.stands[s]]) for s in SIDES};print('captured limp: cycle',round(r.dur/cycles,2),'stands',{k:round(float(v),2) for k,v in d.items()},'speed',round(r.speed,2));return r
def make_limp(T=1.30,stride=.95,cycles=8,seed=4,name='limp',out=.235):
    "phases of one cycle, right foot down at 0: right stands 0-.71, left swings .05-.62 (slow, dragged out to the side) and stands .62-1.05 (short), right swings .71-1 (quick, long)"
    r=limp_loop(cycles=cycles);sk=r.sk;ix=sk.ix;R=np.random.default_rng(seed);jit=lambda a:(lambda q:q-q.mean())(R.normal(0,a,cycles))
    Ti=T*(1+jit(.022));Si=stride*(1+jit(.025));t0=np.r_[0,np.cumsum(Ti)];z0=np.r_[0,np.cumsum(Si)];n=int(round(t0[-1]*FPS));t=np.arange(n)/FPS;t0*=n/FPS/t0[-1];Ti=np.diff(t0);D0=z0[-1];LT=n/FPS
    ext=lambda i,a,p:a[i%cycles]+(i//cycles)*p
    # time of the capture for every frame, matched at the four moments when feet come down or leave
    cl,cr=r.contacts['l'],r.contacts['r'];L=r.dur;A=[];B=[]
    for i in range(-1,cycles+2):
        b=ext(i,t0[:-1],LT);d=Ti[i%cycles];ron,roff=[x+(i//cycles)*L for x in cr[i%cycles][:2]];j=i+1;lon=cl[j%cycles][0]+(j//cycles)*L;loff=cl[i%cycles][1]+(i//cycles)*L
        for a_,b_ in((0,ron),(.05,loff),(.62,lon),(.71,roff)): A.append(b+a_*d);B.append(b_)
    A=np.array(A);B=np.array(B);k=np.argsort(A);A,B=A[k],np.maximum.accumulate(B[k]);tau=np.interp(t,A,B);
    big=lambda x,quat=False:np.concatenate([x,x,x]);fi=(tau+L)*FPS;i0=np.floor(fi).astype(int);fu=fi-i0
    c=Clip(sk,np.zeros((n,len(sk.names),4)),np.zeros((n,3)),np.zeros((n,3)),name)
    for q in range(len(sk.names)): X3=qcont(big(r.rot[:,q]));c.rot[:,q]=slerp(X3[i0],X3[i0+1],fu)
    pel=qrot(sk.q[0],r.pel);p3=big(pel);pel=p3[i0]*(1-fu)[:,None]+p3[i0+1]*fu[:,None]
    # phase and even travel
    cyc=np.clip(np.searchsorted(t0,t,side='right')-1,0,cycles-1);ph=(t-t0[cyc])/Ti[cyc];V=D0/LT;z=V*t;c.root[:,2]=z;W=lambda x:2*np.pi*(ph-x)
    # ---- where the feet stand, how they swing
    jr,jl=jit(.012),jit(.014);sh=swing_shape();c.stands={'l':[],'r':[]};F={}
    for s,on,off,lag,xx,yaw,jj in(('r',0.,.71,.30,-.085,-9*D,jr),('l',.62,1.05,.835,.165,17*D,jl)):
        E=[]
        for i in range(-1,cycles+2):
            a=ext(i,t0[:-1],LT);d=Ti[i%cycles];nxt=ext(i+1,t0[:-1],LT);tt=lambda p:a+p*d if p<1 else nxt+(p-1)*Ti[(i+1)%cycles];lk=V*tt(lag if s=='r' else .79)+(lag-.32)*Si[i%cycles]*(1 if s=='r' else 0)-(.045 if s=='l' else 0)*1.
            E.append(dict(on=tt(on),off=tt(off),p=np.array([xx+jj[i%cycles],0,lk]),yaw=yaw+jj[i%cycles]*2))
        AN=np.zeros((n,3));FY=np.zeros(n);PI=np.zeros(n);TO=np.zeros(n);RO=np.zeros(n)
        pon,poff=(16*D,-52*D) if s=='r' else (15*D,-17*D)
        def stp(tt,e):
            u=tt-e['on'];w=e['off']-tt;return pon*(1-soft(u/.13))+poff*soft(1-w/(.30 if s=='r' else .24))**1.3
        for e,g in zip(E,E[1:]):
            k=(t>=e['on'])&(t<=e['off']);
            if k.any(): PI[k]=stp(t[k],e);FY[k]=e['yaw'];AN[k]=stance_ankle(np.broadcast_to(e['p'],(k.sum(),3)),np.full(k.sum(),e['yaw']),PI[k]);TO[k]=np.maximum(0,-PI[k])
            k=(t>e['off'])&(t<g['on'])
            if k.any():
                u=(t[k]-e['off'])/(g['on']-e['off']);a0=stance_ankle(e['p'],np.array(e['yaw']),np.array(poff));a1=stance_ankle(g['p'],np.array(g['yaw']),np.array(pon));w=soft(u);d=(a1-a0)*[1,0,1]
                if s=='r':
                    I=lambda v:np.interp(u,np.linspace(0,1,len(v)),v);h=I(sh['h']);h=h+(a0[1]-AH-sh['h'][0])*(1-w)+(a1[1]-AH-sh['h'][-1])*w;pq=I(sh['pitch']);pq=pq+(poff-sh['pitch'][0])*(1-w)+(pon-sh['pitch'][-1])*w;B=a0*[1,0,1]+(I(sh['g'])*.6+mj(u)*.4)[:,None]*d;B[:,1]=AH+h;yy=e['yaw']+(g['yaw']-e['yaw'])*w
                else:
                    # half a circle to the outside, the edge of the boot scrapes: toe a little down, turned out
                    pq=np.where(u<.30,poff+(-7*D-poff)*soft(u/.30),-7*D+(pon+7*D)*soft((u-.74)/.26));low=AH*np.cos(pq)+np.where(pq<0,-pq*0+np.sin(-pq)*BALL,np.sin(pq)*HEEL);g_=u-.10*np.sin(2*np.pi*u)/np.pi*.9;B=a0*[1,0,1]+g_[:,None]*d;arc=np.sin(np.pi*np.clip(u,0,1)**.88)**1.05;B[:,0]+=out*arc;B[:,1]=low+.007*np.sin(np.pi*u)**.8;B[0,1]=B[0,1];yy=e['yaw']+(g['yaw']-e['yaw'])*w+17*D*arc
                AN[k]=B;PI[k]=pq;FY[k]=yy;TO[k]=np.maximum(0,-poff)*(1-soft(u/.35))
        F[s]=dict(ankle=AN,yaw=FY,pitch=PI,roll=RO,toe=TO);c.stands[s]=[e for e in E if -.02<=e['on']<LT-.02]
    # ---- trunk: hip up while the left leg swings past, weight and body over the right leg, only a short time on the left
    up=np.cos(W(.33));P,Q=c.fk();bP,bQ=bind(sk);dl=lambda k:qmul(Q[:,ix[k]],qinv(bQ[ix[k]]));cur=dl('pelvis');X1=qrot(cur,X);roll0=np.arcsin(X1[:,1]);roll=(2.5+9.5*up)*D;P1=np.arcsin(qrot(cur,Z)[:,1])
    yawp=np.arctan2(qrot(cur,Z)[:,0],qrot(cur,Z)[:,2]);yawp=yawp-yawp.mean()+(3.5*np.cos(W(.62)))*D*.5;tilt=6*D+2.2*D*np.cos(W(.16));qp=qmul(yawq(yawp),qmul(qax(Z,roll),qax(X,tilt)))
    old={k:Q[:,ix[k]].copy() for k in sk.names};c.rot[:,ix['pelvis']]=qmul(qinv(np.broadcast_to(sk.q[0],(n,4))),qmul(qp,bQ[ix['pelvis']]))
    def setw(k,Wq): P,Q=c.fk();c.rot[:,ix[k]]=qmul(qinv(Q[:,sk.par[ix[k]]]),Wq)
    lean=-(4.5+11.5*np.cos(W(.34))+2.0*np.cos(2*W(.34)))*D;fwd=(4.0+6.5*np.cos(W(.70))+1.5*np.cos(2*W(.70)))*D;tw=(-yawp*1.5+3.*D*np.cos(W(.10)))
    for k,w in(('spine_01',.35),('spine_02',.7),('spine_03',1.)):
        q0=dl(k);f0=np.arcsin(qrot(q0,Y)[:,2]);l0=np.arcsin(qrot(q0,Y)[:,0]);y0=np.arctan2(qrot(q0,Z)[:,0],qrot(q0,Z)[:,2]);f1=(f0-f0.mean())*.5+w*fwd+(1-w)*tilt+w*5*D;l1=(l0-l0.mean())*.45+w*lean-(1-w)*roll;y1=(y0-y0.mean())*.6*w+w*tw+(1-w)*yawp
        setw(k,qmul(yawq(y1),qmul(qax(Z,-l1),qmul(qax(X,f1),bQ[ix[k]]))))
    for k,w in(('neck_01',.5),('Head',1.)):
        q0=dl(k);yh=np.arctan2(qrot(q0,Z)[:,0],qrot(q0,Z)[:,2]);ph0=np.arcsin(qrot(q0,Z)[:,1]);lh=np.arcsin(qrot(q0,Y)[:,0]);setw(k,qmul(yawq((yh-yh.mean())*.7),qmul(qax(Z,-((lh-lh.mean())*.4+lean*.42)),qmul(qax(X,-(ph0-ph0.mean())*.6+9*D+2*D*w),bQ[ix[k]]))))
    # arms keep the turn that they had against the chest in the capture; the left one a little away from the body
    P,Q=c.fk()
    # ---- place of the hips: sideways towards the standing foot, height from the straight left leg
    x=-.022-.040*np.cos(W(.34));zz=pel[:,2]-pel[:,2].mean()+.012*np.cos(2*W(.10));pel=np.stack([x,np.full(n,.92),zz],1);c.pel=qrot(qinv(sk.q[0]),pel);P,Q=c.fk();H=P[:,ix['thigh_l']];a=F['l']['ankle'];d2=(H[:,0]-a[:,0])**2+(H[:,2]-a[:,2])**2;dy=a[:,1]+np.sqrt(STR**2-d2)-H[:,1];pel[:,1]+=dy;c.pel=qrot(qinv(sk.q[0]),pel)
    c.feet=F;c.dist=D0;c.speed=V;c.dur=LT;c.contacts={s:[[float(e['on']),float(e['off']),float(e['p'][0]),float(e['p'][2]),float(e['yaw'])] for e in c.stands[s]] for s in SIDES};c.yy=pel[:,1];c.sw=np.cos(W(.36));return c
def arms_out(c,l=17.,r=10.):
    P,Q=c.fk();ix=c.sk.ix
    # the arm on the side of the stiff leg goes out to hold the balance while the leg comes round, the other one a little with it
    for s,a,b,f in(('l',l,13.,6.),('r',-r,-5.,-4.)): k=ix['upperarm_'+s];c.rot[:,k]=qmul(qinv(Q[:,c.sk.par[k]]),qmul(qax(Z,(a+b*c.sw)*D),qmul(qax(X,-abs(f)*c.sw*D),Q[:,k])))
    for s in 'lr': P,Q=c.fk();k=ix['lowerarm_'+s];up=Q[:,ix['upperarm_'+s]];ax=np.cross(P[:,ix['lowerarm_'+s]]-P[:,ix['upperarm_'+s]],P[:,ix['hand_'+s]]-P[:,k]);ax/=np.maximum(np.linalg.norm(ax,axis=1),1e-6)[:,None];h=.5*(14 if s=='l' else 6)*D;c.rot[:,k]=qmul(qinv(Q[:,c.sk.par[k]]),qmul(np.concatenate([ax*np.sin(h),np.full((c.n,1),np.cos(h))],1),Q[:,k]))
if __name__=='__main__':
    import strip
    c=make_limp();arms_out(c);print('leg short by',legs(c,False),'left knee',knee_angle(c,'l').min().round(2),knee_angle(c,'l').max().round(2),'right knee',knee_angle(c,'r').min().round(1),knee_angle(c,'r').max().round(1),'pelvis y',c.yy.min().round(3),c.yy.max().round(3),'speed',round(c.speed,2))
    v=np.gradient(c.yy)*60;print('vertical speed',v.min().round(2),v.max().round(2),'acc',(np.gradient(v)*60).min().round(1),(np.gradient(v)*60).max().round(1))
    T=np.linspace(1.3,2.6,13);strip.stack([strip.draw(c,T,az,rel=0) for az in(0,40,90,180)],'../tmp/s7.png')
