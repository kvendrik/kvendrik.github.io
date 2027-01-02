# posing by hand on top of captured standing: keys with real timing for trunk, head, hands and feet, solved over all frames
import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
from rb import *; import functools
D=np.pi/180
CANON={'l':(np.array([.132,0,-.034]),9*D),'r':(np.array([-.132,0,.034]),-15*D)}
EASE=dict(mj=mj,soft=soft,lin=lambda u:np.clip(u,0,1),out=lambda u:1-(1-np.clip(u,0,1))**3,inn=lambda u:np.clip(u,0,1)**2*(2-np.clip(u,0,1)),
  settle=lambda u:mj(u)+.05*np.sin(np.pi*2*np.clip((u-.6)/.4,0,1))*(1-np.clip(u,0,1))*2,hit=lambda u:np.clip(u,0,1)**2.2)
def iskeys(v): return isinstance(v,list) and len(v)>0 and isinstance(v[0],tuple)
def curve(keys,t,ease='mj'):
    "keys [(time,value[,ease of the way here])]; value number or list"
    keys=sorted(keys,key=lambda k:k[0]);v0=np.asarray(keys[0][1],float);o=np.zeros((len(t),)+v0.shape)+v0
    for a,b in zip(keys,keys[1:]):
        m=(t>=a[0]);u=(t[m]-a[0])/max(b[0]-a[0],1e-6);e=EASE[b[2] if len(b)>2 else ease](u);A,B=np.asarray(a[1],float),np.asarray(b[1],float);o[m]=A+(B-A)*(e.reshape(-1,*([1]*v0.ndim)))
    return o
def wob(t,seed,f=.35):
    r=np.random.default_rng(seed);p=r.uniform(0,6.28,4);return .5*np.sin(t*f*6.28+p[0])+.3*np.sin(t*f*2.3*6.28*.7+p[1])+.2*np.sin(t*f*3.1*6.28+p[2])
@functools.lru_cache(None)
def base_clip(name):
    c=load_rb(name) if name.startswith('m-') else load(name);P,Q=c.fk();ix=c.sk.ix;a={s:P[0,ix['foot_'+s]] for s in SIDES};mid=(a['l']+a['r'])/2;return c,mid
_W={}
def swing_shape():
    "the mean swing of a captured walk: how far, how high, how the foot tips, over 0..1; and how the heel comes up before and the toes go down after"
    if 'sw' not in _W:
        from walk import make_loop
        r=make_loop('Neutral_FW',76.5,89,quiet=True);S=[q for s in SIDES for q in r.swings[s]];u=np.linspace(0,1,25);I=lambda v:np.interp(u,np.linspace(0,1,len(v)),v)
        sh=dict(g=np.mean([I(q['g']) for q in S],0),h=np.mean([I(q['h']) for q in S],0)-AH,pitch=np.mean([I(q['pitch']) for q in S],0));sh['g']=(sh['g']-sh['g'][0])/(sh['g'][-1]-sh['g'][0])
        T=[e for s in SIDES for e in r.stands[s]];k=int(.30*FPS);sh['pre']=np.mean([e['pitch'][-k:] for e in T],0);k2=int(.14*FPS);sh['post']=np.mean([e['pitch'][:k2] for e in T],0);_W['sw']=sh
    return _W['sw']
class Act:
    def __init__(s,name,dur,base='m-idle-neutral-04',off=0.,stance=None,mirror=False):
        s.name=name;s.n=int(round(dur*FPS))+1;s.t=np.arange(s.n)/FPS;b,mid=base_clip(base);sk=b.sk;i=np.arange(s.n)+int(off*FPS);m=b.n-1;i=np.abs((i+m)%(2*m)-m) if False else np.where((i//m)%2==0,i%m,m-1-i%m)   # there and back again, never a jump
        s.c=Clip(sk,b.rot[i].copy(),np.zeros((s.n,3)),b.pel[i].copy(),name);s.ix=sk.ix;s.sk=sk;off3=qrot(qinv(sk.q[0]),mid*[1,0,1]);s.c.pel-=off3
        s.stance=stance or CANON;s.st={k:[dict(on=-9.,off=99.,p=s.stance[k][0].copy(),yaw=s.stance[k][1],amp=0.)] for k in SIDES};s.arm={'l':[],'r':[]};s.props={};s.extra={};s.root=np.zeros((s.n,3));s.ryaw=np.zeros(s.n);s.straight={};s.kn={}
        s.finger={'l':[(0,.35)],'r':[(0,.35)]}
    def blend(s,c,w,t0,at,rate=1.):
        "mix a captured loop in: weight curve w over time, its moment `t0` at the moment `at`"
        x=((s.t-at)*rate+t0)*FPS;x=x%c.n;i=np.floor(x).astype(int);f=x-i;j=(i+1)%c.n;w=curve(w,s.t)
        for k in range(1,len(s.sk.names)): s.c.rot[:,k]=slerp(s.c.rot[:,k],slerp(c.rot[i,k],c.rot[j,k],f),w)
        s.c.pel=s.c.pel*(1-w)[:,None]+(c.pel[i]*(1-f)[:,None]+c.pel[j]*f[:,None])*w[:,None];return s
    def travel(s,z=None,x=None,yaw=None):
        "the ground path of the man: moves the root (metres), turns it (degrees)"
        if z is not None: s.c.root[:,2]+=z
        if x is not None: s.c.root[:,0]+=x
        if yaw is not None: s.ryaw=s.ryaw+yaw*D;s.c.rot[:,0]=qmul(yawq(s.ryaw),np.broadcast_to(s.sk.q[0],(s.n,4)))
        return s
    @classmethod
    def of(cls,name,c):
        s=cls.__new__(cls);s.name=name;s.c=c;c.name=name;s.n=c.n;s.t=np.arange(c.n)/FPS;s.sk=c.sk;s.ix=c.sk.ix;s.arm={'l':[],'r':[]};s.props={};s.extra={};s.root=c.root;s.kn={};s.straight={};s.leg_err={'l':0,'r':0};s.contacts=c.contacts;s.loopclip=True;return s
    # ---- trunk
    def still(s,k=.4):
        "take away part of the movement of the capture"
        c=s.c;m=c.pel.mean(0);c.pel=m+(c.pel-m)*k
        for j in range(1,len(s.sk.names)): q=c.rot[:,j];r=unit(qcont(q).mean(0));c.rot[:,j]=slerp(np.broadcast_to(r,q.shape),q,np.full(s.n,k))
        return s
    def setw(s,k,W): P,Q=s.c.fk();s.c.rot[:,s.ix[k]]=qmul(qinv(Q[:,s.sk.par[s.ix[k]]]),W)
    def pelvis(s,pos=None,rot=None):
        "pos [x left,y up,z forward] metres added; rot [bend forward, turn left, lean left] degrees added"
        if pos is not None: s.c.pel+=qrot(qinv(s.sk.q[0]),curve(pos,s.t) if iskeys(pos) else np.asarray(pos,float))
        if rot is not None: s.setw('pelvis',qmul(s.eul(rot),s.c.fk()[1][:,s.ix['pelvis']]))
        return s
    def eul(s,rot):
        r=(curve(rot,s.t) if iskeys(rot) else np.broadcast_to(np.asarray(rot,float),(s.n,3)))*D;return qmul(yawq(r[:,1]),qmul(qax(X,r[:,0]),qax(Z,-r[:,2])))
    def spine(s,rot,w=(.28,.62,1.)):
        r=(curve(rot,s.t) if iskeys(rot) else np.broadcast_to(np.asarray(rot,float),(s.n,3)));P,Q=s.c.fk();W=[]
        for k,a in zip(('spine_01','spine_02','spine_03'),w): W.append((k,qmul(s.eul(r*a),Q[:,s.ix[k]])))
        for k,q in W: s.setw(k,q)
        return s
    def look(s,keys,rel='man',neck=.45):
        "where he looks: [(t,[turn left, up, tilt left],weight)] degrees, against the man (or the chest); weight 0 keeps the capture"
        w=curve([(k[0],k[2] if len(k)>2 else 1.) for k in keys],s.t);a=curve([(k[0],k[1]) for k in keys],s.t)*D;q=qmul(yawq(a[:,0]),qmul(qax(X,-a[:,1]),qax(Z,-a[:,2])));P,Q=s.c.fk();bP,bQ=bind(s.sk);h=s.ix['Head'];ch=qmul(Q[:,s.ix['spine_03']],qinv(bQ[s.ix['spine_03']]))
        if rel=='chest': q=qmul(ch,q)
        n0=Q[:,s.ix['neck_01']];H0=Q[:,h];H=qmul(q,bQ[h]);N=qmul(slerp(ch,q,np.full(s.n,neck)),bQ[s.ix['neck_01']]);s.setw('neck_01',slerp(n0,N,w));s.setw('Head',slerp(H0,H,w));return s
    # ---- hands: keys (t, space, point the hand closes on, direction of the fingers, direction of the thumb side, elbow direction)
    def hand(s,side,*keys): s.arm[side]+=list(keys);return s
    def space(s,name,P,Q):
        if name in(None,'man'): return np.zeros((s.n,3)),np.tile([0,0,0,1.],(s.n,1))
        if callable(name): return name(P,Q)
        if name in s.props: return s.props[name]['P'],s.props[name]['Q']
        k={'chest':'spine_03','head':'Head','pelvis':'pelvis'}[name];bP,bQ=bind(s.sk);W=qmul(Q[:,s.ix[k]],qinv(bQ[s.ix[k]]));return P[:,s.ix[k]]-qrot(W,bP[s.ix[k]]),W   # so that points are given in the place of the standing figure
    def prop(s,name,keys,show=None):
        "a thing with a place: keys (t, space, point, forward, up)"
        P,Q=s.c.fk();T=[];
        for k in keys:
            o,q=s.space(k[1],P,Q);f=np.asarray(k[3],float);u=np.asarray(k[4],float);T.append((k[0],o+qrot(q,np.asarray(k[2],float)),qmul(q,basis(unit(np.cross(u,f)),unit(np.cross(f,np.cross(u,f))),unit(f))),k[5] if len(k)>5 else None))
        a,b=T[0][1].copy(),T[0][2].copy()
        for x,y in zip(T,T[1:]):
            m=s.t>=x[0];u=mj((s.t[m]-x[0])/max(y[0]-x[0],1e-6));a[m]=x[1][m]+(y[1][m]-x[1][m])*u[:,None]+(np.asarray(y[3])*np.sin(np.pi*u)[:,None] if y[3] is not None else 0);b[m]=slerp(x[2][m],y[2][m],u)
        s.props[name]=dict(P=a,Q=b,show=show or [[-1,999]]);return s
    GRIP={'l':np.array([.032,.088,.004]),'r':np.array([-.032,.088,.004])}
    def solve_arms(s):
        for side in SIDES:
            K=sorted(s.arm[side],key=lambda k:k[0])
            if not K: continue
            P,Q=s.c.fk();ix=s.ix;sg=1 if side=='l' else -1;iu,il,ih,ic=[ix[k+side] for k in('upperarm_','lowerarm_','hand_','clavicle_')];own=(P[:,ih].copy(),Q[:,ih].copy(),P[:,il]-(P[:,iu]+P[:,ih])/2);T=[]
            for k in K:
                if k[1]=='own': T.append((k[0],own[0],own[1],own[2]*1.,0.,None,None,None));continue
                o,q=s.space(k[1],P,Q);f=unit(np.asarray(k[3],float));z=np.asarray(k[4],float);h=bone_q(f[None],z[None])[0];Wq=qmul(q,h);g=o+qrot(q,np.asarray(k[2],float));w=g-qrot(Wq,s.GRIP[side]);el=np.asarray(k[5] if len(k)>5 and k[5] is not None else [.55*sg,-.8,-.35],float);T.append((k[0],w,Wq,np.broadcast_to(unit(el),(s.n,3)),1.,k[6] if len(k)>6 else None,k[1] if isinstance(k[1],str) else None,g))
            a,b,e,w=T[0][1].copy(),T[0][2].copy(),T[0][3].copy()*1.,np.full(s.n,T[0][4])
            for x,y in zip(T,T[1:]):
                m=s.t>=x[0];u=mj((s.t[m]-x[0])/max(y[0]-x[0],1e-6));arc=np.asarray(y[5]) if len(y)>5 and y[5] is not None else 0*X
                a[m]=x[1][m]+(y[1][m]-x[1][m])*u[:,None]+arc*np.sin(np.pi*u)[:,None];b[m]=slerp(x[2][m],y[2][m],u)
                if x[6] in s.props and x[6]==y[6]: a[m]=x[7][m]+(y[7][m]-x[7][m])*u[:,None]-qrot(b[m],s.GRIP[side])   # both on the same thing: the grip stays on it while the hand turns
                e[m]=unit(x[3][m])*(1-u)[:,None]+unit(y[3][m])*u[:,None];w[m]=x[4]+(y[4]-x[4])*np.clip(u*6 if y[4]>x[4] else 1-(1-u)*6,0,1) if y[4]!=x[4] else x[4]
            keep=s.c.rot[:,[ic,iu,il,ih]].copy()
            # the shoulder goes along when the hand goes high or far
            S=P[:,iu];d=a-S;reach=np.clip((np.linalg.norm(d,axis=1)-.40)/.14,0,1)*w;high=np.clip((d[:,1]+.05)/.45,0,1)*w;dc=unit(P[:,iu]-P[:,ic]);tgt=unit(dc+unit(d)*(reach*.22+high*.30)[:,None]);s.setw('clavicle_'+side,qmul(qfromto(dc,tgt),Q[:,ic]))
            P,Q=s.c.fk();S=P[:,iu];l1,l2=np.linalg.norm(s.sk.t[il]),np.linalg.norm(s.sk.t[ih]);E,W=two_bone(S,a,l1,l2,e,.998);ee=np.linalg.norm(W-a,axis=1)*w;s.errt=float(s.t[ee.argmax()]) if ee.max()>getattr(s,'err',0) else getattr(s,'errt',0);s.err=max(getattr(s,'err',0),float(ee.max()));u=E-S;f=W-E;back=f-(f*u).sum(-1,keepdims=True)*u/(l1*l1);bn=np.linalg.norm(back,axis=1,keepdims=True);back=np.where(bn<.01,-e,back)
            bu=unit(back);cs=(f*u).sum(-1,keepdims=True)/(l1*l2);sn=np.sqrt(np.clip(1-cs*cs,0,1));qu=bone_q(u,back);qf=bone_q(f,cs*bu-sn*unit(u))
            # the forearm takes half of the turn of the hand
            hz=qrot(b,Z);fy=unit(f);hz=unit(hz-(hz*fy).sum(-1,keepdims=True)*fy);fz=qrot(qf,Z);an=np.arctan2((np.cross(fz,hz)*fy).sum(-1),(fz*hz).sum(-1));bPQ=bind(s.sk)[1];s.roll=getattr(s,'roll',{});aw=np.degrees(an)*(w>.5);s.roll[side]=(aw.min().round(),round(float(s.t[aw.argmin()]),1),aw.max().round(),round(float(s.t[aw.argmax()]),1));qf2=qmul(qax(fy,an*.5),qf)
            s.setw('upperarm_'+side,qu);s.setw('lowerarm_'+side,qf2);s.setw('hand_'+side,b);now=s.c.rot[:,[ic,iu,il,ih]]
            for j,k in enumerate((ic,iu,il,ih)): s.c.rot[:,k]=slerp(keep[:,j],now[:,j],w)
        return s
    # ---- feet
    def step(s,side,t0,dur,p,yaw=None,amp=.6,h=None,shape=None,hp=0.):
        "lift the foot at t0 and put it down at p ([x,z] of the ankle) after dur seconds"
        L=s.st[side];i=len(L)
        while i>1 and L[i-1]['on']>t0: i-=1     # steps may be given in any order: this one goes in at its own time (before, a stamp set after the last step made the boot jump 11 cm)
        q=L[i-1];off=q['off'];q['off']=t0;L.insert(i,dict(on=t0+dur,off=off,p=np.array([p[0],0,p[1]],float),yaw=q['yaw'] if yaw is None else yaw*D,amp=amp,h=h,shape=shape,hp=hp*D));return s
    def feet_tracks(s):
        sh=swing_shape();t=s.t;F={}
        for side in SIDES:
            L=s.st[side];A=np.zeros((s.n,3));FY=np.zeros(s.n);PI=np.zeros(s.n);RO=np.zeros(s.n);TO=np.zeros(s.n);pre=lambda tau,a:a*np.interp(tau,np.linspace(-.30,0,len(sh['pre'])),sh['pre'],left=0)*soft((tau+.30)/.1);post=lambda tau,a:a*np.interp(tau,np.linspace(0,.14,len(sh['post'])),sh['post'],right=0)*soft((.14-tau)/.07)
            for i,e in enumerate(L):
                nx=L[i+1] if i+1<len(L) else None;k=(t>=e['on'])&(t<=e['off']);pp=e.get('hp',0)+post(t[k]-e['on'],e['amp'])+(pre(t[k]-e['off'],nx['amp']) if nx else 0);PI[k]=pp;FY[k]=e['yaw'];A[k]=stance_ankle(np.broadcast_to(e['p'],(k.sum(),3)),np.full(k.sum(),e['yaw']),pp);TO[k]=np.maximum(0,-pp)
                if nx:
                    k=(t>e['off'])&(t<nx['on']);u=(t[k]-e['off'])/(nx['on']-e['off']);I=lambda v:np.interp(u,np.linspace(0,1,len(v)),v);p0,p1=e.get('hp',0)+pre(np.array(0.),nx['amp']),nx.get('hp',0)+post(np.array(0.),nx['amp']);a0=stance_ankle(e['p'],np.array(e['yaw']),p0);a1=stance_ankle(nx['p'],np.array(nx['yaw']),p1);w=soft(u);g=I(sh['g'])*.5+mj(u)*.5
                    hh=I(sh['h'])*nx['amp'];hh+=(a0[1]-AH-hh[0]*0-sh['h'][0]*nx['amp'])*(1-w)+(a1[1]-AH-sh['h'][-1]*nx['amp'])*w;hh+=(.025 if nx.get('h') is None else nx['h'])*np.sin(np.pi*u)**1.3;B=a0*[1,0,1]+g[:,None]*((a1-a0)*[1,0,1]);B[:,1]=AH+hh;pq=I(sh['pitch'])*nx['amp'];pq=pq+(p0-sh['pitch'][0]*nx['amp'])*(1-w)+(p1-sh['pitch'][-1]*nx['amp'])*w
                    if nx.get('shape'): dB,dp,dy=nx['shape'](u);B=B+dB;pq=pq+dp
                    else: dy=0
                    A[k]=B;PI[k]=pq;FY[k]=e['yaw']+(nx['yaw']-e['yaw'])*mj(u)+dy;TO[k]=np.maximum(0,-p0)*(1-soft(u/.35))
            F[side]=dict(ankle=A,yaw=FY,pitch=PI,roll=RO,toe=TO)
        return F
    def done(s):
        s.feet=s.feet_tracks();s.fit();s.solve_legs();s.solve_arms();c=s.c;s.contacts={k:[[max(0.,float(e['on'])),min(s.t[-1],float(e['off'])),float(e['p'][0]),float(e['p'][2]),float(e['yaw'])] for e in s.st[k]] for k in SIDES}
        for k in range(len(s.sk.names)): c.rot[:,k]=qcont(c.rot[:,k])
        return s
    def fit(s):
        fit_pelvis(s.c,{k:s.feet[k]['ankle'] for k in SIDES},sides=[k for k in SIDES if k not in s.straight])
        if 'l' in s.straight:   # Garrow: the hips hang on the straight left leg while he stands or walks on it
            w=np.broadcast_to(s.straight['l'](s.t) if callable(s.straight['l']) else float(s.straight['l']),(s.n,));P,Q=s.c.fk();H=P[:,s.ix['thigh_l']];a=s.feet['l']['ankle'];dy=a[:,1]+np.sqrt(np.maximum((LEG*.99905)**2-(H[:,0]-a[:,0])**2-(H[:,2]-a[:,2])**2,.01))-H[:,1];s.c.pel[:,2]+=dy*w
    def solve_legs(s):
        c=s.c;s.leg_err={}
        for side in SIDES:
            F=s.feet[side];fq=footq(s.sk,F['yaw'],F['pitch'],F['roll']);e,_=solve_leg(c,side,F['ankle'],fq,s.kn.get(side),F['toe']);s.leg_err[side]=float(e.max())
        return s
def report(a):
    k={s:(knee_angle(a.c,s).min().round(1),knee_angle(a.c,s).max().round(1)) for s in SIDES};print(a.name,round(a.t[-1],2),'s  leg short by',{x:round(y*100,1) for x,y in a.leg_err.items()},'cm  hand short by',round(getattr(a,'err',0)*100,1),'cm at',round(getattr(a,'errt',0),2),'  forearm turn',getattr(a,'roll',{}),'knees',k)
def rows(a,k=13,az=(30,),t=None):
    import strip
    return [strip.draw(a.c,np.linspace(*(t or (0,a.t[-1]-.01)),k),z,label=a.name) if False else strip.draw(a.c,np.linspace(*(t or (0,a.t[-1]-.01)),k),z,rel=0,label=a.name+f' {z}') for z in az]
