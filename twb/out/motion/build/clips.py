# all clips of the men. python3 -I clips.py [names]  -> strips in ../shots, and with --out the file ../clips.glb
import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
from act import *; from walk import *; import limp2 as LP, strip
CL={}
def clip(f): CL[f.__name__]=f;return f
walk_=functools.lru_cache(None)(lambda k:{'A':lambda:make_loop('Neutral_FW',76.5,89,quiet=True),'N2':lambda:make_loop('Neutral_FW',64,76,quiet=True),'H':lambda:make_loop('Heavyset_FW',72,82.5,quiet=True),'D':lambda:make_loop('Depressed_FW',84,94,quiet=True),'P':lambda:make_loop('HandsInPockets_FW',46,56,quiet=True),}[k]())
@functools.lru_cache(None)
def walk(k):
    r=walk_(k)     # he walked in circles: his feet stood 3 to 6 cm beside the way and were turned with it. Both sides alike again, the steps keep their small differences
    for s,g in(('l',1),('r',-1)):
        x=np.mean([e['p'][0] for e in r.stands[s]]);y=np.mean([e['yaw'] for e in r.stands[s]])
        for e in r.stands[s]: e['p']=np.array([g*FEET[k][0]+(e['p'][0]-x)*.7,0,e['p'][2]]);e['yaw']=g*FEET[k][1]*D+(e['yaw']-y)*.7
    build_feet(r);return LP.alive(r) if k=='A' else r
FEET=dict(A=(.075,7),N2=(.085,8),H=(.090,9),D=(.070,5),P=(.080,8)) #    # the arms of that capture hang like ropes: trunk and arms from a livelier man, the feet stay
# the library tips the hips of its walks back by 20 degrees and rounds the back to make up for it. Mean lean per bone (degrees forward) that he shall have instead; the way he sways stays, arms and legs keep their direction
SPINE=('pelvis','spine_01','spine_02','spine_03','neck_01','Head')
POSE=dict(A=(3,4,5,7,9,7),N2=(3,4,5,6,8,8),H=(5,7,9,12,14,14),D=(4,6,8,11,14,15),P=(3,5,8,11,14,15),R=(9,12,15,18,8,2))
def upright(c,to,sway=.8,head=.55):
    "the lean that he shall have; and nobody holds chest or head crooked: the man of the capture walked in circles with his head on one side (up to 33 degrees)"
    P,Q=c.fk();ix=c.sk.ix;R=Clip(c.sk,c.sk.q[None].copy(),np.zeros((1,3)),c.sk.t[ix['pelvis']][None].copy()).fk()[1][0];W={};n=c.n
    for b,g in zip(SPINE,to):
        d=qmul(Q[:,ix[b]],qinv(np.broadcast_to(R[ix[b]],(n,4))));u=qrot(d,np.broadcast_to([0,1.,0],(n,3)));z=qrot(d,np.broadcast_to([0,0,1.],(n,3)));f=np.arctan2(u[:,2],u[:,1]);l=np.arcsin(u[:,0].clip(-1,1));y=np.unwrap(np.arctan2(z[:,0],z[:,2]));k=head if b in('neck_01','Head') else sway
        if b=='spine_03': turn=y.mean()
        W[b]=qmul(qmul(yawq((y-y.mean())*k),qmul(qax(Z,-(l-l.mean())*k),qax(X,np.radians(g)+(f-f.mean())*(k+1)/2))),np.broadcast_to(R[ix[b]],(n,4)))
    back=qmul(W['spine_03'],qinv(Q[:,ix['spine_03']]))
    for s in SIDES: W['clavicle_'+s]=qmul(back,Q[:,ix['clavicle_'+s]])
    for b in('upperarm_l','upperarm_r'): W[b]=qmul(yawq(np.full(n,-turn)),Q[:,ix[b]])
    for b in('thigh_l','thigh_r'): W[b]=Q[:,ix[b]]
    for b in SPINE+('thigh_l','thigh_r','clavicle_l','clavicle_r','upperarm_l','upperarm_r'): c.set_world(b,W[b],c.fk()[1])
    return c
def loop(name,k,lift=0,**kw):
    r=walk(k);c=Clip(r.sk,r.rot.copy(),r.root.copy(),r.pel.copy(),name)
    for a in('feet','contacts','speed','dist','dur','stands','swings'): setattr(c,a,getattr(r,a))
    upright(c,POSE[k]);c.pel[:,2]+=lift;legs(c);A=Act.of(name,c);A.extra=dict(loop=1,speed=c.speed,dist=c.dist,gait=1,**kw);return A
# ---------------- carbine: held across the chest, muzzle down to his left. its place: +z to the muzzle, +y up, 0 = middle of the pistol grip
LOW=((-.135,1.165,.226),(.68,-.68,.20),(.68,.68,.20)); FORE=.27
RH=((0,-.012,0),(.12,-.34,.93),(0,.95,.30),(-.75,-.55,-.35)); LH=((.022,.025,FORE),(-.74,-.65,-.165),(-.125,-.108,.984),(.97,-.10,-.20))
def carb(A,keys=None,relax=None):
    A.prop('carbine',keys or [(0,'chest',*LOW)]);A.hand('r',(0,'carbine',*RH));A.hand('l',(0,'carbine',*LH));return A
@clip
def walkA(): return loop('walkA','A',.015)
@clip
def walkB():      # heavy, wide steps; the arms hang like in walkA and swing less
    A=loop('walkB','H',.014);calm(A,.5);W=walk('A')
    for s in SIDES:
        for b in('clavicle_','upperarm_','lowerarm_','hand_'): k=A.ix[b+s];m=unit(qcont(W.rot[:,k]).mean(0));q=qcont(A.c.rot[:,k]);mq=unit(q.mean(0));A.c.rot[:,k]=qmul(np.broadcast_to(m,q.shape),slerp(np.broadcast_to([0,0,0,1.],q.shape),qmul(qinv(np.broadcast_to(mq,q.shape)),q),np.full(A.n,.75)))
    return A
@clip
def walkC(): return loop('walkC','D',.016)          # head bowed
@clip
def walkPockets(): return loop('walkPockets','P',.012)
def calm(A,k,parts=('spine_01','spine_02','spine_03')):
    for n in parts: q=A.c.rot[:,A.ix[n]];m=unit(qcont(q).mean(0));A.c.rot[:,A.ix[n]]=slerp(np.broadcast_to(m,q.shape),q,np.full(A.n,k))
    return A
@clip
def walkCarbine(): A=loop('walkCarbine','N2');calm(A,.55);sway=2*np.pi*A.t/A.t[-1];return carb(A).solve_arms()
@clip
def runCarbine():
    import run;c=run.make_run();A=Act.of('runCarbine',c);e=legs(c,True);A.leg_err=dict(l=float(e[0]),r=float(e[1]));A.extra=dict(loop=1,speed=c.speed,dist=c.dist,gait=1);T=c.dur
    k=lambda u:(-.13+.010*np.cos(2*np.pi*(u-.15)),1.215+.014*np.cos(4*np.pi*(u-.30)),.225);return carb(A,[(T*i/12,'chest',k(i/12),(.76,-.50,.32),(.50,.80,.25)) for i in range(13)]).solve_arms()
POT=((0,1.0,.40),(0,0,1),(0,1,0)); PHL=((.185,.045,-.02),(-.32,-.42,.85),(.25,.80,.45),(.8,-.6,-.2)); PHR=((-.185,.045,-.02),(.32,-.42,.85),(-.25,.80,.45),(-.8,-.6,-.2))
def pot(A,keys,show=None): A.prop('pot',keys,show);return A
@clip
def carryPot():
    A=loop('carryPot','A');calm(A,.6);A.spine([-7,0,0]);A.look([(0,[0,-6,0],.6)]);pot(A,[(0,'chest',*POT)]);A.hand('l',(0,'pot',*PHL));A.hand('r',(0,'pot',*PHR));A.extra.update(short=.86);return A.solve_arms()
# ---------------- standing
def stand(name,base,dur=None,off=0,**kw):
    b,_=base_clip(base);A=Act(name,dur or b.n/FPS-1/FPS,base,off);A.extra=dict(loop=1,**kw);
    for s_ in SIDES:                       # single jumps of the hand trackers
        for b_ in('clavicle_','upperarm_','lowerarm_','hand_'): k_=A.ix[b_+s_];A.c.rot[:,k_]=unit(gf(qcont(A.c.rot[:,k_]),4.5))
    return A
@clip
def idleA(): return stand('idleA','m-idle-neutral-04').done()
@clip
def idleB():
    A=stand('idleB','m-idle-neutral-08');return A.done()
@clip
def idleC(): return stand('idleC','m-idle-waiting-01').done()
@clip
def lookAround(): A=stand('lookAround','m-idle-look-around-03');A.extra={};return A.done()
# ---- two who talk: nobody stands like a tin soldier. First a step out of the closed stance, then the weight rests on one leg and changes over, feet turned out, one clear gesture at a time
def sways(A,W,k=.066,lean=4.2,turn=0.):
    "W: (from, side) with side 1 = weight on the left leg, -1 = right, 0 = both. The free hip sinks, the shoulders go back the other way"
    T=A.t[-1];p=[(0,[0,0,0])];r=[(0,[0,0,0])];sp=[(0,[0,0,0])]
    for i,(t,s_) in enumerate(W):
        e=W[i+1][0] if i+1<len(W) else T-1.2;p+=[(t+1.0,[k*s_,-.012*abs(s_),0]),(e,[k*.88*s_,-.016*abs(s_),.006])];r+=[(t+1.0,[0,turn*s_,lean*s_]),(e,[0,turn*s_,lean*.9*s_])];sp+=[(t+1.1,[0,-turn*s_,-lean*1.75*s_]),(e,[1,-turn*s_,-lean*1.6*s_])]
    p.append((T,[0,0,0]));r.append((T,[0,0,0]));sp.append((T,[0,0,0]));A.pelvis(p,r);return sp
def stances(A,L=(.165,.105,.50),R=(-.135,-.035,-.42),t0=.35):
    "feet out of the closed stance and back into it at the end: x, z, turned out (radians)"
    T=A.t[-1]
    for s_,g,t in(('l',L,t0),('r',R,t0+.62)): A.step(s_,t,.46,(g[0],g[1]),yaw=g[2],amp=.35)
    for s_,t in(('l',T-1.15),('r',T-.62)): c,y=CANON[s_];A.step(s_,t,.42,(c[0],c[2]),yaw=y,amp=.35)
PALM=lambda x,y,z,up=.25,out=.35:((-x,y,z),(-out,up,.85),(-.86,.42,-.25),(-.72,-.62,-.25))      # right hand, open, palm up and ahead
PALML=lambda x,y,z,up=.25,out=.35:((x,y,z),(out,up,.85),(.86,.42,-.25),(.72,-.62,-.25))
SLINGR=((-.105,1.305,.165),(.55,.80,.05),(.10,.10,1.),(-.80,-.55,.10))                               # the hand holds the sling (or the strap of the pack) before the chest
@clip
def talkA():
    A=stand('talkA','m-gestic-talk-neutral-02',18.);T=A.t[-1];stances(A);sp=sways(A,[(1.1,-1),(7.6,1),(13.2,-1)])
    A.spine(sorted(sp+[(3.0,[6,-4,7]),(6.9,[2,0,7]),(10.,[4,8,-7])],key=lambda k:k[0]))
    g=lambda t,dx,dy,dz,u=.25:(t,'chest',*PALM(.30+dx,1.24+dy,.40+dz,u))
    A.hand('r',(1.5,'own'),g(2.3,.04,.02,.0),g(2.75,.0,-.07,.05,.05),g(3.2,.05,.05,.01,.4),g(3.7,.02,-.06,.05,.05),g(4.6,.10,.03,.0,.3),g(6.0,.09,.01,.0,.25),(7.2,'own'),(13.6,'own'),g(14.5,-.02,.06,-.02,.45),g(15.1,.03,-.05,.04,.05),g(15.9,.06,.0,.0,.25),(17.1,'own'))
    A.hand('l',(7.9,'own'),(8.9,'chest',(.52,1.33,.30),(.80,.18,.55),(.30,.90,.20),(.5,-.8,-.3)),(9.5,'chest',(.56,1.36,.24),(.88,.18,.40),(.25,.92,.20),(.5,-.8,-.3)),(11.2,'chest',(.54,1.33,.27),(.85,.12,.45),(.28,.92,.20),(.5,-.8,-.3)),(12.6,'own'))
    A.look([(0,[0,0,0],0),(2.4,[4,-2,3],.8),(3.6,[-3,-6,-2],.8),(6.4,[0,-2,3],.8),(8.6,[38,0,0],.9),(11.,[44,-2,0],.9),(12.2,[4,-4,0],.8),(15,[0,-6,-3],.8),(T,[0,0,0],0)]);A.extra=dict(loop=1,hips=1);return A.done()
@clip
def talkB():
    A=stand('talkB','m-gestic-talk-relaxed-01',18.);T=A.t[-1];stances(A,(.125,-.02,.40),(-.175,.125,-.52));sp=sways(A,[(1.2,1),(8.4,-1),(13.8,1)])
    A.spine(sorted(sp+[(3.4,[3,6,-7]),(9.6,[8,0,6])],key=lambda k:k[0]))
    both=lambda t,x,y,z,u=.2:((t,'chest',*PALM(x,y,z,u,.55)),(t,'chest',*PALML(x,y,z,u,.55)));K=[both(9.4,.26,1.20,.36),both(10.,.38,1.27,.33,.45),both(11.4,.40,1.25,.32,.4)]
    A.hand('r',(.8,'own'),(1.8,'chest',*SLINGR),(8.2,'chest',*SLINGR),*[k[0] for k in K],(12.5,'chest',*SLINGR),(16.4,'chest',*SLINGR),(17.4,'own'))
    g=lambda t,dx,dy,dz,u=.25:(t,'chest',*PALML(.30+dx,1.24+dy,.40+dz,u))
    A.hand('l',(2.0,'own'),g(3.0,.02,.05,.0,.4),g(3.5,.0,-.05,.05,.0),g(4.0,.05,.04,.0,.4),g(5.4,.08,.0,.0,.2),(6.6,'own'),(8.4,'own'),*[k[1] for k in K],(12.8,'own'))
    A.look([(0,[0,0,0],0),(2.8,[-2,-3,-3],.8),(5.2,[3,-1,2],.8),(6.8,[-42,1,0],.9),(8.3,[-40,0,0],.9),(9.4,[0,-4,0],.8),(11.2,[3,4,4],.8),(13.4,[0,-9,0],.8),(T,[0,0,0],0)]);A.extra=dict(loop=1,hips=1);return A.done()
@clip
def listenA():
    A=stand('listenA','m-gestic-listen-neutral-01',18.);T=A.t[-1];stances(A,(.13,-.05,.45),(-.18,.10,-.55));sp=sways(A,[(1.2,1),(9.0,-1)],k=.070);A.spine(sp)
    A.hand('r',(.6,'own'),(1.7,'chest',*SLINGR),(16.2,'chest',*SLINGR),(17.3,'own'))
    nod=[(t,[0,-4-8*(i%2),0],.8) for i,t in enumerate((3.2,3.55,3.9,4.25,4.6))];A.look([(0,[0,0,0],0),(2.,[0,-3,-3],.8)]+nod+[(6.4,[-3,-2,3],.8),(7.4,[52,0,0],.9),(9.6,[48,-3,0],.9),(10.5,[0,-3,0],.8),(12.8,[0,-4,4],.8),(13.2,[0,-13,4],.8),(13.6,[0,-3,4],.8),(T,[0,0,0],0)]);A.extra=dict(loop=1,hips=1);return A.done()
@clip
def listenB():
    "listens, stamps his feet warm, rubs his hands"
    A=stand('listenB','m-gestic-listen-relaxed-01',18.);T=A.t[-1];L=(.15,.08,.48);R=(-.14,-.03,-.45);stances(A,L,R);sp=sways(A,[(1.2,-1),(6.2,0),(10.4,1)]);A.spine(sorted(sp+[(6.9,[8,0,0]),(9.6,[8,0,0])],key=lambda k:k[0]))
    for i in range(6): s_='lr'[i%2];g=L if s_=='l' else R;A.step(s_,6.6+.46*i,.33,(g[0],g[1]),yaw=g[2],amp=.12,h=.115)
    rub=lambda s_,t0,n:[(t0+.21*i,'chest',(.012*s_,1.17,.30+.034*s_*(1 if i%2 else -1)),(-.30*s_,.42,.86),(.10*s_,.86,-.50),(.8*s_,-.6,-.1)) for i in range(n)]
    A.hand('l',(5.4,'own'),*rub(1,6.4,16),(10.6,'own'));A.hand('r',(5.4,'own'),*rub(-1,6.4,16),(10.6,'own'))
    A.look([(0,[0,0,0],0),(1.8,[0,-3,3],.8),(4.8,[2,-5,3],.8),(6.6,[0,-24,0],.85),(9.4,[0,-22,0],.85),(10.8,[-46,0,0],.9),(13.,[-42,-2,0],.9),(14.2,[0,-4,-3],.8),(T,[0,0,0],0)]);A.extra=dict(loop=1,hips=1);return A.done()
@clip
def idleCarbine():
    A=stand('idleCarbine','m-gestic-listen-relaxed-01');T=A.t[-1];A.look([(0,[0,-2,0],.0),(1.5,[-6,-3,0],.6),(4.,[-6,-3,0],.7),(4.7,[38,-5,0],.9),(8.6,[40,-6,2],.9),(9.6,[12,-4,0],.8),(13,[10,-6,0],.6),(13.9,[-34,-6,0],.9),(18,[-38,-7,-2],.9),(19.2,[-4,-10,0],.8),(24,[0,-9,0],.6),(24.8,[24,-4,0],.8),(29,[22,-5,0],.8),(30.4,[0,-3,0],.6),(T,[0,-2,0],0)])
    A.spine([(0,[3,0,0]),(4.2,[3,0,0]),(5.4,[3,8,0]),(9,[4,8,0]),(10.2,[3,0,0]),(13.4,[3,0,0]),(14.8,[4,-9,0]),(18.6,[4,-9,0]),(20,[3,0,0]),(T,[3,0,0])]);lo,f,u=LOW
    carb(A,[(0,'chest',*LOW),(9.,'chest',*LOW),(10.6,'chest',(-.125,1.15,.21),(.62,-.75,.22),(.72,.62,.2)),(22,'chest',(-.125,1.15,.21),(.62,-.75,.22),(.72,.62,.2)),(23.4,'chest',*LOW),(T,'chest',*LOW)]);return A.done()
@clip
def stampFeet():
    "beats his arms round himself and stamps"
    T=8.6;A=Act('stampFeet',T,off=3.);n=11;ts=[1.05+.5*i for i in range(n)];sx=[(0,[0,0,0]),(.5,[0,-.01,-.01])];sr=[(0,[0,0,0]),(.7,[2,0,0])];
    for i,t in enumerate(ts):
        s='lr'[i%2];sg=1 if s=='l' else -1;p,y=CANON[s];A.step(s,t,.36,(p[0]+.012*wob(np.array(t),3),p[2]+.02*wob(np.array(t),5)),amp=.12,h=.125+.02*wob(np.array(t),8));sx+=[(t-.02,[-.062*sg,-.004,-.01]),(t+.22,[-.066*sg,.012,-.01]),(t+.37,[-.045*sg,-.026,-.01])];sr+=[(t+.2,[4,3*sg,2*sg]),(t+.38,[8,-2*sg,0])]
    sx+=[(ts[-1]+1.,[0,0,0]),(T,[0,0,0])];sr+=[(ts[-1]+1.,[0,0,0]),(T,[0,0,0])];A.pelvis(sx);A.spine(sr);A.look([(0,[0,0,0],0),(1,[4,-13,0],.8),(5,[-6,-13,0],.8),(6.8,[0,-6,0],.7),(T,[0,0,0],0)])
    for s,sg in(('l',1),('r',-1)):
        up=.05 if s=='l' else 0;hug=lambda d:((-sg*(.205-d*.55),1.33+up,.115+d*.9),(-sg*.93,.10,.05-d*.6),(-.05*sg,1,.25),(sg*.72,-.42,.55));K=[(.15,'own'),(1.0,'chest',*hug(0))]
        for i in range(10): t=1.38+.5*i;K+=[(t,'chest',*hug(.145)),(t+.24,'chest',*hug(-.005))]
        A.hand(s,*K,(6.9,'chest',*hug(0)),(8.1,'own'))
    return A.done()
@clip
def warmHands():
    T=15.;A=Act('warmHands',T,'m-idle-neutral-03',off=4.);A.extra=dict(loopIn=1.6,loopOut=13.4);b=[(0,[0,0,0]),(1.5,[0,-.035,-.075]),(5.,[.045,-.04,-.075]),(9.5,[-.05,-.04,-.07]),(13.4,[0,-.035,-.075]),(T,[0,0,0])];A.pelvis(b,[(0,[0,0,0]),(1.5,[8,0,0]),(13.4,[8,0,0]),(T,[0,0,0])])
    A.spine([(0,[0,0,0]),(1.5,[21,0,0]),(4.6,[23,-3,1]),(6.6,[17,0,0]),(9.8,[23,5,-2]),(13.4,[21,0,0]),(T,[0,0,0])]);A.look([(0,[0,0,0],0),(1.4,[0,-30,0],.85),(6.2,[-4,-30,0],.85),(7.2,[24,-6,0],.8),(9.2,[26,-8,0],.8),(10.2,[0,-30,3],.85),(13.4,[0,-30,0],.85),(T,[0,0,0],0)])
    for s,g in(('l',1),('r',-1)):
        out=lambda y=1.03,z=.50,x=.125,tilt=0.:((x*g,y,z),(-.16*g,.05+tilt,.97),(-1*g,0,-.15),(.72*g,-.7,-.1));rub=lambda d:((.012*g,1.12,.33+d*g),(-.30*g,.42,.86),(.10*g,.86,-.50),(.8*g,-.6,-.1));K=[(.2,'own'),(1.5,'man',*out()),(3.2,'man',*out(1.05,.51,.115,.1)),(5.2,'man',*out(1.02,.49,.135,-.06))]
        K+=[(5.9+.19*i,'man',*rub(.034*(1 if i%2 else -1))) for i in range(9)]
        K+=[(8.3,'man',*out(1.04,.47,.12)),(10.4,'man',*out(1.06,.50,.13,.16)),(12.,'man',*out(1.02,.51,.12,-.03)),(13.4,'man',*out()),(14.7,'own')];A.hand(s,*K)
    return A.done()
@clip
def putDown():
    T=5.8;A=Act('putDown',T,off=8.);A.pelvis([(0,[0,-.01,-.02]),(.5,[0,-.01,-.02]),(2.15,[0,-.43,-.20]),(2.75,[0,-.425,-.195]),(4.25,[0,0,0]),(T,[0,0,0])],[(0,[0,0,0]),(.5,[0,0,0]),(2.1,[40,0,0]),(2.7,[40,0,0]),(4.2,[0,0,0]),(T,[0,0,0])])
    A.spine([(0,[-5,0,0]),(.6,[-5,0,0]),(2.15,[62,0,0]),(2.7,[61,0,0]),(4.3,[0,0,0]),(T,[0,0,0])]);A.look([(0,[0,-14,0],.6),(.7,[0,-34,0],.9),(2.8,[0,-50,0],.8),(4.3,[-12,-4,0],.7),(T,[0,0,0],0)])
    g0=(0,.235,.47);pot(A,[(0,'chest',*POT),(.5,'chest',*POT),(.95,'man',(0,.955,.39),(0,0,1),(0,1,0)),(2.2,'man',g0,(0,0,1),(0,1,0),(0,.03,.035)),(T,'man',g0,(0,0,1),(0,1,0))]);A.extra=dict(places=dict(pot=[2.2,0,.235,.47]))
    for s,H,g in(('l',PHL,1),('r',PHR,-1)): A.hand(s,(0,'pot',*H),(2.35,'pot',*H),(3.0,'man',(.24*g,.50,.40),(0,-.7,.6),(-.5*g,.4,.6),(.8*g,-.3,-.4)),(4.0,'man',(.20*g,.93,.17),(-.1*g,-.95,.2),(-.4*g,.1,.9),(.7*g,.1,-.7)),(4.4,'man',(.21*g,.84,.12),(-.1*g,-.97,.1),(-.5*g,0,.85),(.7*g,.1,-.7)),(5.3,'own'))
    return A.done()
@clip
def pickUp():
    A=putDown();n=int(5.0*FPS);c=A.c;c.rot=c.rot[:n][::-1].copy();c.root=c.root[:n][::-1].copy();c.pel=c.pel[:n][::-1].copy();c.name=A.name='pickUp';A.n=n;A.t=A.t[:n];p=A.props['pot'];p['P']=p['P'][:n][::-1].copy();p['Q']=p['Q'][:n][::-1].copy();T=A.t[-1];A.contacts={s:[[0,T]+e[2:] for e in v] for s,v in A.contacts.items()};A.extra=dict(places=dict(pot=[0,0,.235,.47]),taken=T-2.2);return A
# ---------------- the man on the roof
GL=((0,1.36,.20),(0,-.75,.66),(0,.66,.75))
@clip
def glasses():
    "lifts the field glasses from his chest, scans slowly from right to left, puts them down again"
    T=13.;A=Act('glasses',T,'m-idle-neutral-04',off=12.);A.still(.6);A.extra=dict(loopIn=2.6,loopOut=10.6);A.spine([(0,[0,0,0]),(1.6,[1,-4,0]),(2.8,[1,-22,0]),(4.8,[1,-22,0]),(8.,[1,18,0]),(9.4,[1,20,0]),(10.8,[2,0,0]),(T,[0,0,0])]);A.pelvis([(0,[0,0,0]),(3,[-.04,0,.02]),(8.5,[.045,0,.02]),(11.,[0,0,0]),(T,[0,0,0])])
    A.look([(0,[0,0,0],0),(1.2,[0,-8,0],.9),(2.8,[-4,-13,0],1),(10.4,[2,-13,0],1),(11.4,[0,-5,0],.8),(T,[0,0,0],0)],rel='chest');eye=lambda P,Q:A.space('head',P,Q);up=((0,1.700,.180),(0,0,1),(0,1,0))
    A.prop('glasses',[(0,'chest',*GL),(.8,'chest',*GL),(1.75,'head',*up),(10.7,'head',*up),(11.8,'chest',*GL),(T,'chest',*GL)])
    for s,g in(('l',1),('r',-1)): H=((.052*g,-.012,.02),(-.42*g,.66,.55),(-.62*g,.05,-.75),(.62*g,-.8,.10));A.hand(s,(0,'own'),(.75,'glasses',*H),(11.9,'glasses',*H),(12.8,'own'))
    return A.done()
def blow(g,d=0.,y=0.): return ((.020*g,1.630+y,.215+d),(-.18*g,.80,.52),(-.55*g,-.10,-.75) if False else (-.35*g,.30,-.85),(.55*g,-.85,.12))
@clip
def stepBackWarm():
    "two steps back from the edge, then six seconds of breath into the hands"
    T=11.;A=Act('stepBackWarm',T,'m-idle-neutral-03',off=10.);z=curve([(0,0.),(.35,0.),(2.2,-.86),(T,-.86)],A.t);A.travel(z);c=CANON
    A.step('r',.45,.55,(c['r'][0][0]-.01,-.46),amp=.35,h=.05);A.step('l',1.10,.55,(c['l'][0][0],-.86+c['l'][0][2]),amp=.45,h=.075);A.step('r',1.72,.5,(c['r'][0][0],-.86+c['r'][0][2]),amp=.3,h=.04)
    A.pelvis([(0,[0,0,0]),(.42,[.055,-.01,-.02]),(.8,[.05,-.02,-.02]),(1.15,[-.05,-.02,0]),(1.5,[-.05,-.015,0]),(1.8,[.05,-.01,0]),(2.4,[0,-.012,-.02]),(5.,[.035,-.02,-.02]),(8.,[-.035,-.02,-.02]),(9.6,[0,0,0]),(T,[0,0,0])])
    tt=np.arange(2.7,8.6,.62);bob=[(0,[0,0,0]),(1,[3,0,0]),(2.4,[9,0,0])]+[(x,[10+3*(i%2),4*np.sin(i*.9),0]) for i,x in enumerate(tt)]+[(9.7,[0,0,0]),(T,[0,0,0])];A.spine(bob);A.look([(0,[0,-14,0],.5),(1,[10,-12,0],.7),(2.5,[0,-20,0],.9),(8.4,[0,-18,0],.9),(9.6,[0,-5,0],.7),(T,[0,0,0],0)])
    for s,g in(('l',1),('r',-1)):
        K=[(1.2,'own'),(2.4,'head',*blow(g))];r=lambda d:((.012*g,1.535,.26+d*g),(-.22*g,.72,.66),(.12*g,.62,-.75),(.8*g,-.6,.1))
        K+=[(4.6,'head',*blow(g,.008))]+[(5.1+.17*i,'head',*r(.03*(1 if i%2 else -1))) for i in range(8)]+[(6.9,'head',*blow(g)),(8.35,'head',*blow(g,.006)),(9.5,'own')];A.hand(s,*K)
    A.extra=dict(blow=[[2.5,4.6],[6.9,8.4]],warm=[2.3,8.4]);return A.done()
# ---------------- alarm
@clip
def point():
    T=4.2;A=Act('point',T,off=20.);A.pelvis([(0,[0,0,0]),(.5,[-.03,0,-.02]),(1.,[.02,-.01,.05]),(2.9,[.02,-.01,.05]),(T,[0,0,0])]);A.spine([(0,[0,0,0]),(.45,[-2,-10,0]),(.95,[6,20,0]),(2.9,[6,18,0]),(4.,[0,0,0]),(T,[0,0,0])]);A.look([(0,[0,0,0],0),(.35,[2,1,0],1),(2.9,[0,1,0],1),(T,[0,0,0],0)])
    P1=((-.12,1.54,.74),(.08,.04,1),(-.1,1,0),(-.45,-.8,.1));A.hand('r',(.12,'own'),(.5,'man',(-.26,1.35,.22),(.1,.5,.8),(.2,.8,-.3),(-.8,-.5,-.3)),(.92,'man',*P1),(1.25,'man',(-.12,1.52,.72),*P1[1:]),(1.55,'man',*P1),(2.75,'man',*P1),(3.7,'own'));A.extra=dict(point=[.9,2.8]);return A.done()
@clip
def shout():
    T=3.8;A=Act('shout',T,off=26.);A.pelvis([(0,[0,0,0]),(.4,[0,-.02,-.03]),(.75,[0,-.01,.07]),(2.2,[0,-.01,.06]),(T,[0,0,0])]);A.spine([(0,[0,0,0]),(.4,[-6,0,0]),(.75,[13,4,0]),(1.4,[9,2,0]),(1.7,[14,-4,0]),(2.4,[10,0,0]),(T,[0,0,0])]);A.look([(0,[0,0,0],0),(.35,[0,6,0],1),(2.5,[0,3,0],1),(T,[0,0,0],0)])
    A.hand('l',(.1,'own'),(.6,'head',(.075,1.655,.17),(-.25,.72,.62),(-.15,.55,-.80),(.8,-.5,.1)),(2.3,'head',(.075,1.655,.17),(-.25,.72,.62),(-.15,.55,-.80),(.8,-.5,.1)),(3.3,'own'));A.hand('r',(.9,'own'),(1.35,'man',(-.50,1.62,.30),(-.35,.85,.35),(.2,.3,-.9),(-.8,-.6,-.1)),(1.7,'man',(-.46,1.25,.50),(-.2,-.1,.97),(.2,.9,.1),(-.8,-.6,-.1)),(2.,'man',(-.52,1.62,.28),(-.35,.85,.35),(.2,.3,-.9),(-.8,-.6,-.1)),(2.4,'man',(-.46,1.22,.50),(-.2,-.1,.97),(.2,.9,.1),(-.8,-.6,-.1)),(3.3,'own'));A.extra=dict(shout=[[.7,1.3],[1.6,2.3]]);return A.done()
AIM=((-.085,1.475,.27),(.02,-.0,1),(0,1,0)); LHA=((0,.028,FORE+.01),(-.05,.10,.98),(.64,.735,-.15),(.35,-.93,.05)); RHA=((0,-.012,0),(.12,-.30,.94),(0,.95,.30),(-.55,-.83,-.1))
def shots(A,ts,keys): # recoil on the shoulder
    k=np.zeros(A.n)
    for x in ts: d=A.t-x;k+=np.where(d>=0,np.exp(-np.maximum(d,0)*11)*np.clip(d/.03,0,1),0)
    A.kick=k;return k
@clip
def standShoot():
    T=6.2;A=Act('standShoot',T,'m-idle-neutral-04',off=16.);A.still(.5);shots(A,[],None);cr,cl=CANON['r'],CANON['l'];A.step('l',.12,.42,(.12,.21),amp=.4,h=.04,yaw=4);A.step('r',.55,.35,(-.17,-.17),amp=.2,h=.03,yaw=-42)
    A.step('l',4.75,.4,(cl[0][0],cl[0][2]),amp=.3,h=.04,yaw=9);A.step('r',5.2,.36,(cr[0][0],cr[0][2]),amp=.2,h=.03,yaw=-15);b=[-.0,-.045,.055]
    A.pelvis([(0,[0,0,0]),(.2,[-.04,0,0]),(.75,b),(4.6,b),(5.4,[0,-.01,0]),(T,[0,0,0])],[(0,[0,0,0]),(.8,[4,-24,0]),(4.6,[4,-24,0]),(T,[0,0,0])]);A.spine([(0,[0,0,0]),(.9,[10,-16,-2]),(4.5,[10,-16,-2]),(5.7,[2,0,0]),(T,[0,0,0])]);A.c.pel[:,0]*=1
    A.spine(np.array([0,0,0]) if False else [(0,[0,0,0]),(T,[0,0,0])]);A.look([(0,[0,-2,0],.4),(.7,[0,-5,-9],1),(4.4,[0,-5,-9],1),(5.4,[0,-2,0],.5),(T,[0,0,0],0)]);aim=lambda P,Q:gunspace(A,P,Q);K=[(0,'chest',*LOW),(.15,'chest',*LOW),(.95,aim,*AIM),(4.45,aim,*AIM),(5.35,'chest',*LOW),(T,'chest',*LOW)];A.prop('carbine',K);kick(A);A.hand('r',(0,'carbine',*RH),(.2,'carbine',*RH),(.9,'carbine',*RHA),(4.4,'carbine',*RHA),(5.3,'carbine',*RH));A.hand('l',(0,'carbine',*LH),(.2,'carbine',*LH),(.9,'carbine',*LHA),(4.4,'carbine',*LHA),(5.3,'carbine',*LH));A.extra=dict(fire=1,loopIn=1.2,loopOut=4.3);return A.done()
def gunspace(A,P,Q):
    "straight ahead in the frame of the man, but carried by the shoulder"
    b,_=bind(A.sk);o=P[:,A.ix['upperarm_r']]-b[A.ix['upperarm_r']];return o*np.array([1,1,1]),np.tile([0,0,0,1.],(A.n,1))
def kick(A):
    k=A.kick;p=A.props['carbine'];f=qrot(p['Q'],Z);p['P']=p['P']-f*(k*.028)[:,None]+Y*(k*.006)[:,None];p['Q']=qmul(p['Q'],qax(X,-k*2.2*D));A.spine(np.stack([-k*2.5,-k*2.,0*k],1)) if False else None
@clip
def kneelShoot():
    T=7.;A=Act('kneelShoot',T,'m-idle-neutral-04',off=22.);A.still(.5);shots(A,[],None);cr,cl=CANON['r'],CANON['l'];A.step('l',.05,.42,(.135,.37),amp=.4,h=.05,yaw=4);A.step('r',.45,.42,(-.13,-.52),amp=.3,h=.04,yaw=-10,hp=-62)
    A.step('r',5.55,.5,(cr[0][0],cr[0][2]),amp=.3,h=.05,yaw=-15);A.step('l',6.2,.45,(cl[0][0],cl[0][2]),amp=.3,h=.04,yaw=9);dn=[-.02,-.47,.0]
    A.pelvis([(0,[0,0,0]),(.35,[-.04,-.06,.03]),(1.15,dn),(5.1,dn),(5.95,[.05,-.10,.10]),(6.6,[0,-.01,0]),(T,[0,0,0])],[(0,[0,0,0]),(1.1,[2,-22,0]),(5.1,[2,-22,0]),(6.4,[0,0,0]),(T,[0,0,0])]);A.spine([(0,[0,0,0]),(.6,[14,-6,0]),(1.25,[13,-14,-2]),(5.,[13,-14,-2]),(5.7,[18,0,0]),(6.7,[2,0,0]),(T,[0,0,0])]);A.look([(0,[0,-2,0],.4),(1,[0,-4,-9],1),(5.,[0,-4,-9],1),(6.3,[0,-2,0],.5),(T,[0,0,0],0)])
    aim=lambda P,Q:gunspace(A,P,Q);A.prop('carbine',[(0,'chest',*LOW),(.3,'chest',*LOW),(1.35,aim,*AIM),(4.95,aim,*AIM),(5.9,'chest',*LOW),(T,'chest',*LOW)]);kick(A);A.hand('r',(0,'carbine',*RH),(.4,'carbine',*RH),(1.3,'carbine',*RHA),(4.9,'carbine',*RHA),(5.9,'carbine',*RH));A.hand('l',(0,'carbine',*LH),(.4,'carbine',*LH),(1.3,'carbine',*LHA),(4.9,'carbine',*LHA),(5.9,'carbine',*LH));A.kn={'r':np.array([-.10,-.9,.6]),'l':np.array([.12,.1,1.])};A.extra=dict(fire=1,loopIn=1.6,loopOut=4.8);return A.done()
@clip
def crouchDrum():
    "low behind a drum, carbine upright, looks up over the edge now and then"
    T=7.4;A=Act('crouchDrum',T,'m-idle-neutral-04',off=28.);A.still(.6);cr,cl=CANON['r'],CANON['l'];A.step('l',.02,.36,(.15,.20),amp=.4,h=.05,yaw=10);A.step('r',.38,.36,(-.15,-.22),amp=.3,h=.03,yaw=-18,hp=-50);A.step('r',6.1,.42,(cr[0][0],cr[0][2]),amp=.3,h=.05,yaw=-15);A.step('l',6.6,.42,(cl[0][0],cl[0][2]),amp=.3,h=.04,yaw=9)
    d0=[0,-.52,-.04];d1=[0,-.40,.0];A.pelvis([(0,[0,0,0]),(.9,d0),(2.3,d0),(2.8,d1),(3.7,d1),(4.1,d0),(5.6,d0),(6.5,[.03,-.09,.03]),(T,[0,0,0])],[(0,[0,0,0]),(.9,[14,0,0]),(5.6,[14,0,0]),(T,[0,0,0])]);A.spine([(0,[0,0,0]),(.9,[24,0,0]),(2.3,[24,0,0]),(2.8,[10,0,0]),(3.7,[10,0,0]),(4.1,[25,0,0]),(5.6,[25,0,0]),(6.8,[3,0,0]),(T,[0,0,0])]);A.look([(0,[0,0,0],.5),(.8,[14,-16,0],.9),(2.3,[-16,-10,0],.9),(2.9,[0,0,0],1),(3.6,[18,0,0],1),(4.2,[0,-18,0],.9),(5.6,[0,-10,0],.9),(T,[0,0,0],0)])
    H=((-.10,1.20,.27),(.42,.84,.32),(-.2,.35,-.9));A.prop('carbine',[(0,'chest',*LOW),(.9,'chest',*H),(5.7,'chest',*H),(6.9,'chest',*LOW),(T,'chest',*LOW)]);A.hand('r',(0,'carbine',*RH),(.3,'carbine',*RH),(.8,'carbine',*RHA),(5.8,'carbine',*RHA),(6.6,'carbine',*RH));A.hand('l',(0,'carbine',*LH),(.3,'carbine',*LH),(.8,'carbine',*LHA),(5.8,'carbine',*LHA),(6.6,'carbine',*LH));A.kn={'r':np.array([-.3,-.1,1.]),'l':np.array([.3,.2,1.])};A.extra=dict(loopIn=1.1,loopOut=5.4);return A.done()
@clip
def handsUp():
    T=12.;A=Act('handsUp',T,'m-idle-neutral-03',off=2.);A.extra=dict(loopIn=1.4,loopOut=10.6);A.spine([(0,[0,0,0]),(1.2,[-3,0,0]),(4,[-2,5,0]),(8,[-3,-6,0]),(10.6,[-3,0,0]),(T,[0,0,0])]);A.look([(0,[0,0,0],0),(1.,[0,4,0],.7),(3.6,[22,0,0],.8),(5.2,[20,0,0],.8),(6.6,[-24,2,0],.8),(9,[-20,0,0],.8),(10.6,[0,4,0],.7),(T,[0,0,0],0)])
    for s,g in(('l',1),('r',-1)): up=lambda dy,dx=0:((.345*g+dx,1.80+dy,.12),(-.08*g,.98,.06),(-.96*g,-.05,-.2),(.75*g,-.55,.25));A.hand(s,(.1,'own'),(1.2,'chest',*up(0)),(3.,'chest',*up(-.02)),(5.,'chest',*up(.01,.01*g)),(7.6,'chest',*up(-.035)),(9.,'chest',*up(0)),(10.6,'chest',*up(0)),(11.8,'own'))
    return A.done()

# ---------------- one of the guards slips: comes in walking (walkA, moment 0 of its loop), ends standing
@clip
def slipHobble():
    "right foot goes away on the ice, he catches himself on the left leg, hobbles three steps, shakes the leg, stands"
    w=loop('w','A').c;T=8.6;A=Act('slipHobble',T,'m-idle-neutral-03',off=6.);sh=load_rb('m-idle-shake-leg-01');V=w.speed;cl=w.contacts['l'][0];cr=[e for e in w.contacts['r'] if e[1]>w.dur or e[0]<0];cr=cr[0] if cr else w.contacts['r'][-1]
    k=w.dist if cr[1]>w.dur*.5 else 0;tk=w.dur if k else 0;A.st['l'][0].update(on=0.,p=np.array([cl[2],0,cl[3]]),yaw=cl[4],amp=1.);A.st['r'][0].update(on=-1.,p=np.array([cr[2],0,cr[3]-k]),yaw=cr[4],amp=1.);r1=[e for e in w.contacts['r'] if 0<e[0]<w.dur*.5][0]
    A.enter=dict(clip='walkA',at=0.,speed=V);zr=r1[3];z0=V*.62
    zz=[(0,0.),(.62,V*.62)];zt=curve([(0,0),(9,0)],A.t);t=A.t
    kn=[(0.,V),(.60,V),(.80,1.15),(1.05,.25),(1.45,-.12),(1.8,.10),(2.05,.52),(2.4,.46),(2.8,.55),(3.2,.42),(3.6,.40),(4.05,0.),(T,0.)];v=np.interp(t,[x[0] for x in kn],[x[1] for x in kn]);v=gf(v[:,None],3)[:,0];z=np.r_[0,np.cumsum((v[1:]+v[:-1])/2)/FPS];Zt=lambda x:float(np.interp(x,t,z));A.travel(z);end=Zt(T)
    lx,rx=.115,-.125;A.step('r',cr[1]-tk,r1[0]-(cr[1]-tk),(r1[2],zr),amp=1.,h=0.,yaw=r1[4]/D)
    A.step('r',r1[0]+.03,.36,(r1[2]-.05,zr+.40),amp=0.,h=.0,yaw=-12,shape=lambda u:(0*u[:,None]*X+np.outer(.012*np.sin(np.pi*u),Y),14*D*np.sin(np.pi*np.clip(u,0,1))**.8,0))   # the slide, toes up
    A.step('r',1.16,.34,(rx-.05,Zt(1.5)-.02),amp=.3,h=.07,yaw=-20);A.step('l',1.62,.30,(lx,Zt(2.0)+.10),amp=.35,h=.03,yaw=10)
    A.step('r',2.02,.34,(rx,Zt(2.55)+.17),amp=.6,h=.02,yaw=-10);A.step('l',2.46,.32,(lx,Zt(2.95)+.10),amp=.35,h=.035,yaw=10);A.step('r',2.92,.34,(rx,Zt(3.45)+.15),amp=.6,h=.02,yaw=-12);A.step('l',3.40,.34,(CANON['l'][0][0],end-.02),amp=.35,h=.03,yaw=9);A.step('r',3.86,.36,(CANON['r'][0][0]-.01,end+.034),amp=.35,h=.03,yaw=-15)
    # shaking the left leg: lifted, three quick shakes from the knee
    shake=lambda u:(np.stack([.05*np.sin(np.pi*u)**.6+0*u,.155*np.sin(np.pi*u)**.6+.05*np.sin(2*np.pi*3.4*u)*np.sin(np.pi*u)**.8,.19*np.sin(np.pi*u)**.6+.13*np.sin(2*np.pi*3.4*u)*np.sin(np.pi*u)**.7],1),(-24*np.sin(np.pi*u)**.6+22*np.sin(2*np.pi*3.4*u-.9)*np.sin(np.pi*u)**.8)*D,0)
    A.step('l',5.0,1.95,(CANON['l'][0][0],end+CANON['l'][0][2]),amp=.2,h=.0,yaw=9,shape=shake);A.spine([(0,[0,0,0]),(.66,[0,0,0]),(.92,[-15,-9,5]),(1.2,[4,6,-7]),(1.5,[16,0,3]),(1.78,[13,0,0]),(1.98,[21,4,-10]),(2.3,[9,0,3]),(2.55,[8,0,0]),(2.82,[19,4,-10]),(3.2,[8,0,3]),(3.5,[8,0,0]),(3.75,[16,3,-8]),(4.2,[6,0,0]),(5.1,[7,0,-5]),(6.6,[7,2,-5]),(7.2,[2,0,0]),(T,[0,0,0])])
    A.pelvis([(0,[0,0,0]),(.62,[0,0,0]),(.92,[.03,-.155,-.09]),(1.18,[.06,-.18,-.02]),(1.55,[-.02,-.06,.02]),(1.72,[-.05,-.03,0]),(2.0,[.0,-.085,0]),(2.35,[-.01,-.05,0]),(2.55,[-.06,-.02,0]),(2.9,[0,-.085,0]),(3.2,[-.01,-.05,0]),(3.5,[-.055,-.02,0]),(3.85,[.02,-.05,0]),(4.3,[-.01,-.01,0]),(4.95,[-.085,-.006,0]),(6.7,[-.085,-.008,0]),(7.2,[0,-.01,0]),(T,[0,0,0])],[(0,[0,0,0]),(.62,[0,0,0]),(.92,[-9,8,0]),(1.3,[6,0,0]),(1.8,[3,0,0]),(4.2,[0,0,0]),(5.1,[0,0,-3]),(6.6,[0,0,-3]),(7.3,[0,0,0]),(T,[0,0,0])])
    A.look([(0,[0,-7,0],.3),(.66,[0,-8,0],.4),(.9,[4,-26,4],.9),(1.6,[0,-34,0],.9),(2.4,[0,-16,0],.8),(3.6,[8,-22,0],.8),(4.8,[10,-36,3],.9),(6.6,[10,-36,3],.9),(7.4,[0,-6,0],.7),(T,[0,0,0],0)])
    for s,g in(('l',1),('r',-1)):
        up=((.56*g,1.50 if s=='l' else 1.62,.16),(.86*g,.42,.28),(.10*g,.25,-.96) if False else (-.25*g,.0,.96),(.4*g,-.75,-.6));lo=((.42*g,1.08,.24),(.55*g,-.60,.58),(-.55*g,.35,.76),(.8*g,-.35,-.5));A.hand(s,(.60,'own'),(.88,'chest',*up),(1.12,'chest',(.60*g,1.36,.24),*up[1:]),(1.5,'chest',*lo),(2.3 if s=='r' else 1.95,'own'))
    kl=((.10,.60,.17),(-.1,-.93,.35),(-.5,.25,.83),(.8,0,-.6));A.hand('l',(4.35,'own'),(4.85,'chest',(.33,1.02,.14),(.25,-.93,.25),(-.4,.1,.9),(.7,.1,-.7)),(6.7,'chest',(.33,1.02,.14),(.25,-.93,.25),(-.4,.1,.9),(.7,.1,-.7)),(7.6,'own'))
    A.blend(w,[(0,1.),(.58,1.),(.84,0.),(T,0.)],0.,0.);A.extra=dict(enter='walkA',v0=V,slip=[r1[0]+.03,1.0],travel=end);return A.done()
# ---------------- Garrow: the left leg stays straight
G=LP.STANCE
def garrow(name,dur,base='m-idle-neutral-04',off=0.,k=.55,**kw):
    A=Act(name,dur,base,off,stance=G);A.still(k);A.straight={'l':1.};A.extra=dict(kw);A.pelvis([-.030,0,.0],[0,-3,0]);roll=-1.0;A.setw('pelvis',qmul(np.broadcast_to(qax(Z,np.array(roll*D)),(A.n,4)),A.c.fk()[1][:,A.ix['pelvis']]));A.spine([-1.,1,.6]);return A
@clip
def limp():
    c=LP.make_limp();A=Act.of('limp',c);e=legs(c,False);A.leg_err=dict(l=float(e[0]),r=float(e[1]));A.extra=dict(loop=1,speed=c.speed,dist=c.dist,gait=1,straight=1);return A
@clip
def limpRun():
    c=LP.make_run();A=Act.of('limpRun',c);e=legs(c,False);A.leg_err=dict(l=float(e[0]),r=float(e[1]));A.extra=dict(loop=1,speed=c.speed,dist=c.dist,gait=1,straight=1);return A
@clip
def limpIdle(): b,_=base_clip('m-idle-neutral-04');return garrow('limpIdle',b.n/FPS-1/FPS,loop=1).done()
@clip
def limpStop():
    "comes in limping (moment 0 of the loop: right foot lands), left leg swings round once more, small right step, weight goes over, stands"
    g=limp().c;T=3.4;A=garrow('limpStop',T);V=g.speed;t=A.t;cr=g.contacts['r'][0];cl=[e for e in g.contacts['l'] if e[1]>g.dur-.2];cl=cl[-1]
    kn=[(0.,V),(.40,V*.95),(.85,.42),(1.25,.16),(1.7,0.),(T,0.)];v=gf(np.interp(t,[x[0] for x in kn],[x[1] for x in kn])[:,None],3)[:,0];z=np.r_[0,np.cumsum((v[1:]+v[:-1])/2)/FPS];A.travel(z);end=z[-1]
    A.st['r'][0].update(on=0.,p=np.array([cr[2],0,cr[3]]),yaw=cr[4],amp=.8);back=g.dist if cl[1]>g.dur*.5 else 0;bt=g.dur if back else 0;A.st['l'][0].update(on=-1.,p=np.array([cl[2],0,cl[3]-back]),yaw=cl[4],amp=.25)
    arc=lambda k:(lambda u:(np.outer(k*np.sin(np.pi*np.clip(u,0,1)**.92)**1.35,X)*1.,0*u,5*D*np.sin(np.pi*u)));A.step('l',max(.05,cl[1]-bt),.56,(G['l'][0][0],end+G['l'][0][2]),amp=.10,h=.022,yaw=13,shape=arc(.07));A.step('r',1.02,.40,(G['r'][0][0],end+G['r'][0][2]),amp=.35,h=.02,yaw=-10)
    A.blend(g,[(0,1.),(.25,1.),(1.05,0.),(T,0.)],0.,0.);A.pelvis([(0,[0,0,0]),(1.0,[.030,0,0]),(1.25,[.024,0,0]),(1.95,[-.008,0,0]),(2.5,[0,0,0]),(T,[0,0,0])]);A.spine([(0,[0,0,0]),(.9,[1,0,0]),(1.3,[1.5,0,1.5]),(1.95,[0,0,-1]),(2.6,[0,0,0]),(T,[0,0,0])]);A.extra=dict(enter='limp',v0=V,travel=end,straight=1);return A.done()
CIG=(.0,1.588,.115)
@clip
def unmask():
    "turns head and shoulders away, bows, the flat hand pushes the goggles up onto the hood, then two fingers pull the mask down under the chin"
    T=4.0;A=garrow('unmask',T,off=4.,k=.4);A.spine([(0,[0,0,0]),(.75,[9,17,3]),(1.5,[7,20,3]),(2.45,[12,20,2]),(3.2,[5,7,0]),(T,[4,0,0])])
    A.look([(0,[0,0,0],0),(.6,[34,-18,0],.9),(1.0,[50,-22,4],1),(1.42,[50,-8,4],1),(1.75,[52,-20,3],1),(2.35,[50,-30,3],1),(2.7,[44,-26,0],1),(3.5,[4,-24,0],1),(T,[-2,-22,0],.95)])
    g=lambda y,z,x=-.012:((x,y,z),(.80,.55,.10),(-.52,.82,-.20),(-.74,-.62,.12));m=lambda y,z:((-.018,y,z),(.72,.58,.28),(-.62,.72,-.18),(-.72,-.66,.1))
    A.hand('r',(.12,'own'),(.62,'head',(-.07,1.60,.24),(.62,.75,.1),(-.7,.65,-.2),(-.75,-.6,.2)),(.92,'head',*g(1.690,.168)),(1.05,'head',*g(1.700,.168)),(1.42,'head',*g(1.795,.150)),(1.62,'head',(-.05,1.74,.215),(.75,.55,.1),(-.55,.8,-.1),(-.74,-.62,.12)),(1.88,'head',*m(1.632,.160)),(1.98,'head',*m(1.628,.158)),(2.38,'head',*m(1.530,.150)),(2.55,'head',(-.05,1.50,.20),(.7,.45,.4),(-.55,.75,-.1),(-.72,-.66,.1)),(3.45,'own'))
    A.extra=dict(goggles=1.24,mask=2.16,straight=1);return A.done()
@clip
def lighter():
    "takes a cigarette, fetches the lighter, cups both hands: spark, spark, the third one burns; then nothing moves"
    T=22.2;A=garrow('lighter',T,off=4.,k=.35);S=[6.5,8.75,11.6];A.spine([(0,[0,0,0]),(1.2,[4,0,0]),(4.4,[5,3,0]),(5.4,[12,0,0]),(7.,[13,0,0]),(7.9,[10,3,0]),(8.4,[14,-2,0]),(11.,[13,-4,0]),(12.0,[13,-2,0]),(18.1,[13,-2,0]),(19.8,[0,0,0]),(T,[0,0,0])])
    A.look([(0,[0,0,0],0),(.8,[-6,-26,0],.9),(1.7,[-4,-20,0],.9),(2.6,[0,-9,0],.9),(3.5,[-12,-28,0],.9),(4.7,[0,-20,0],.95),(5.5,[0,-27,3],1),(7.1,[0,-27,3],1),(7.6,[16,-12,0],1),(8.1,[2,-27,4],1),(9.3,[0,-29,4],1),(10.9,[-2,-28,4],1),(12.1,[0,-28,3],1),(18.1,[0,-26,3],1),(19.5,[0,-3,0],.9),(T,[0,0,0],0)])
    # the hands as seen in the room, given for a head bent 27 degrees: the right fist low, the lighter stands out of it on top; the left hand beside the flame on the far side, open to the player
    c,s_=np.cos(27*D),np.sin(27*D);un=lambda v:(v[0],v[1]*c+v[2]*s_,-v[1]*s_+v[2]*c);pt=lambda p:tuple(np.array(un((p[0],p[1]-1.60,p[2]+.017)))+[0,1.60,-.017]);hh=lambda p,f,z,e:(pt(p),un(f),un(z),un(e))
    R=hh((-.004,1.374,.162),(.56,.46,.69),(-.24,.88,-.40),(-.30,-.95,-.08));L=hh((.057,1.424,.193),(-.12,.86,.50),(.52,.48,-.70),(.34,-.94,-.05));RL=lambda dy,dz=0:((R[0][0],R[0][1]+dy,R[0][2]+dz),*R[1:])
    pr=((-.03,1.29,.175),(.86,.38,-.30),(-.35,.92,.1),(-.75,-.6,-.1));tr=((-.215,.90,.10),(-.05,-.93,-.1),(.35,.1,.92),(-.75,.1,-.65));mo=((-.050,1.572,.190),(.52,.82,-.18),(-.80,.55,.10),(-.6,-.8,.1))
    K=[(.15,'own'),(1.0,'chest',*pr),(1.55,'chest',*pr),(2.5,'head',*mo),(2.95,'head',*mo),(3.75,'pelvis',*tr),(4.35,'pelvis',*tr),(5.3,'head',*R)]
    for x in S: K+=[(x-.30,'head',*RL(0)),(x-.16,'head',*RL(-.010,.004)),(x-.02,'head',*RL(.012,.0)),(x+.2,'head',*RL(.002))]
    K+=[(18.1,'head',*RL(0)),(19.0,'pelvis',*tr),(19.5,'pelvis',*tr),(20.8,'own')];A.hand('r',*K);A.hand('l',(3.7,'own'),(5.2,'head',*L),(7.1,'head',*L),(7.7,'head',(L[0][0]+.024,L[0][1]-.014,L[0][2]+.008),*L[1:]),(8.2,'head',*L),(10.,'head',*L),(18.1,'head',*L),(19.6,'own'))
    A.extra=dict(sparks=S[:2],flame=S[2],flameOut=18.0,still=[12.2,18.0],cig=[[1.25,'gripR'],[2.7,'mouth']],lighter=[[4.1,'gripR'],[19.25,None]],straight=1,loopIn=12.5,loopOut=17.6);return A.done()
@clip
def smoke():
    "a pull, the hand goes down, he breathes out, looks away; again"
    T=15.;A=garrow('smoke',T,off=12.,k=.6);mo=((-.098,1.592,.158),(.90,.36,-.05),(-.22,.80,.52),(-.80,-.60,.05));lo=((-.215,1.165,.315),(.62,.34,.70),(-.45,.86,.02),(-.86,-.50,-.05))
    A.hand('r',(.4,'own'),(1.5,'head',*mo),(3.1,'head',*mo),(4.3,'chest',*lo),(8.6,'chest',*lo),(9.7,'head',*mo),(11.3,'head',*mo),(12.0,'head',(-.105,1.588,.175),*mo[1:]),(13.6,'own'));A.look([(0,[0,0,0],0),(1.5,[0,-9,0],.9),(3.1,[0,-6,0],.9),(3.9,[0,9,0],.9),(5.5,[4,6,0],.8),(7.,[24,-3,0],.9),(8.6,[24,-4,0],.9),(9.7,[0,-9,0],.9),(11.4,[0,-6,0],.9),(12.3,[0,8,0],.9),(T,[0,0,0],0)]);A.spine([(0,[0,0,0]),(2.6,[-3,0,0]),(4.2,[1,0,0]),(7,[0,6,0]),(9,[0,5,0]),(10.8,[-3,0,0]),(12.4,[1,0,0]),(T,[0,0,0])]);A.extra=dict(loop=1,cig=[[0,'mouth'],[3.0,'gripR'],[9.8,'gripR'],[11.8,'mouth']],pull=[[1.6,3.0],[9.9,11.3]],blow=[[3.5,6.0],[12.0,14.2]],straight=1);return A.done()
def waving(name,A,T):
    W=[1.42,1.92,2.44,2.95,3.45,3.95,4.45];sd=[0,1,-1,.85,-.9,.7,-.15]                         # when the hand turns round, and on which side
    A.pelvis([(0,[0,0,0]),(1.3,[.018,0,0])]+[(t+.12,[.018+.010*k,0,0]) for t,k in zip(W[1:],sd[1:])]+[(5.7,[0,0,0]),(T,[0,0,0])])
    A.spine([(0,[0,0,0]),(.55,[2,3,2]),(1.35,[-3,-6,6])]+[(t+.10,[-3+.6*abs(k),-6-3.5*k,6-4.5*k]) for t,k in zip(W[1:],sd[1:])]+[(5.6,[0,0,0]),(T,[0,0,0])])
    A.look([(0,[0,0,0],0),(.6,[0,5,0],.9),(1.9,[3,7,-2],.9),(2.9,[-2,5,2],.9),(4.5,[0,6,0],.9),(5.8,[0,0,0],.5),(T,[0,0,0],0)])
    def hi(d,lag): r=d*20*D;h=(d*24+lag*16)*D;return ((-.33+np.sin(r)*.62,1.42+np.cos(r)*.62,.12),(np.sin(h),np.cos(h),.12),(.95*np.cos(h),-.95*np.sin(h),.2),(-.80,-.1+.25*d,-.35))
    K=[(.35,'own'),(.85,'chest',(-.50,1.45,.28),(-.35,.75,.55),(.7,.5,-.2),(-.8,-.5,-.3))]
    for i,(t,k) in enumerate(zip(W,sd)):
        K.append((t,'chest',*hi(k,-.35*k)))
        if i+1<len(W): n=sd[i+1];K.append(((t+W[i+1])/2,'chest',*hi((k+n)/2,(k-n)/2*.9)))
    A.hand('r',*K,(5.0,'chest',(-.50,1.40,.25),(-.35,.60,.70),(.7,.5,-.2),(-.8,-.5,-.3)),(5.9,'own'));A.extra.update(up=[1.45,4.45]);return A.done()
@clip
def wave(): T=6.8;return waving('wave',Act('wave',T,off=9.),T)
@clip
def limpWave(): T=6.8;A=garrow('limpWave',T,off=9.);A.extra=dict(straight=1);return waving('limpWave',A,T)
if __name__=='__main__':
    names=[a for a in sys.argv[1:] if not a.startswith('--')] or list(CL)
    for n in names:
        A=CL[n]();report(A);T=A.t[-1]+(1/60);strip.stack(rows(A,13,(25,90)),f'../tmp/c_{n}.png')
