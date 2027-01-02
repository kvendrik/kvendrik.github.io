# second round of clips (27 December): the bent run, cover behind a drum, the slip, the guard who warms himself. They replace those of the same name in clips.py. python3 -I export.py takes both files
import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
from clips import *
import run as RUN
# ---------------- under fire: bent forward, head low, long steps, the knees stay bent
@clip
def runLow():
    c=RUN.make_run(V=4.1,T=.66,st=.215,name='runLow',low=1);A=Act.of('runLow',c);e=legs(c,True);A.leg_err=dict(l=float(e[0]),r=float(e[1]));A.extra=dict(loop=1,speed=c.speed,dist=c.dist,gait=1,run=1);T=c.dur
    k=lambda u:(-.12+.014*np.cos(2*np.pi*(u-.15)),1.195+.018*np.cos(4*np.pi*(u-.30)),.235);return carb(A,[(T*i/12,'chest',k(i/12),(.80,-.38+.05*np.cos(4*np.pi*(i/12-.2)),.34),(.42,.84,.25)) for i in range(13)]).solve_arms()
# ---------------- behind a drum: right knee in the snow, sitting on the heel, back bent, head low. Both clips begin and end in the same pose, with the feet in the same places
LOWST={'l':(np.array([.135,0,.235]),7*D),'r':(np.array([-.125,0,-.375]),-12*D)}
P0=dict(pel=[-.01,-.545,-.20],rot=[16,-10,0],spine=[33,-6,0],look=[4,-7,0])
CARRY=((-.105,1.175,.255),(.55,.72,.42),(-.35,.55,-.76))
def low(name,T,off):
    A=Act(name,T,'m-idle-neutral-04',off=off,stance=LOWST);A.still(.5);A.st['r'][0]['hp']=-60*D;A.kn={'r':np.array([-.12,-.9,.55]),'l':np.array([.16,.1,1.])};return A
@clip
def coverLow():
    "stays small behind the drum, breathes hard, looks round once, checks the rifle"
    T=8.;A=low('coverLow',T,28.);p=np.array(P0['pel']);b=lambda t,k=1.:[0,.006*k*np.sin(2*np.pi*t/1.15),0]
    A.pelvis([(i*.25,p+b(i*.25)) for i in range(33)] ,[(0,P0['rot']),(3.,P0['rot']),(3.5,[15,14,0]),(4.7,[15,14,0]),(5.4,P0['rot']),(T,P0['rot'])])
    s=np.array(P0['spine']);br=lambda t:[1.6*np.sin(2*np.pi*t/1.15+.6),0,0];K=[(i*.25,s+br(i*.25)) for i in range(33)];A.spine(K);A.spine([(0,[0,0,0]),(3.,[0,0,0]),(3.5,[-3,12,0]),(4.7,[-3,12,0]),(5.4,[0,0,0]),(6.1,[5,-3,2]),(7.1,[5,-3,2]),(T,[0,0,0])])
    A.look([(0,P0['look'],1),(1.2,[-9,-10,0],1),(2.8,[4,-6,0],1),(3.35,[48,0,2],1),(4.6,[52,-2,2],1),(5.3,[6,-6,0],1),(6.1,[-6,-30,0],1),(7.,[-6,-28,0],1),(T,P0['look'],1)])
    c,f,u=CARRY;A.prop('carbine',[(0,'chest',c,f,u),(5.6,'chest',c,f,u),(6.2,'chest',(-.09,1.165,.265),(.80,.38,.40),(-.25,.70,-.66)),(7.0,'chest',(-.09,1.165,.265),(.80,.38,.40),(-.25,.70,-.66)),(T,'chest',c,f,u)]);A.hand('r',(0,'carbine',*RHA));A.hand('l',(0,'carbine',*LHA));A.extra=dict(loop=1,low=1);return A.done()
@clip
def coverShoot():
    "comes up over the drum on one knee, fires, and is down again"
    T=5.2;A=low('coverShoot',T,22.);shots(A,[],None);p=P0['pel'];up=[-.02,-.455,-.09]
    A.pelvis([(0,p),(.12,[-.01,-.55,-.21]),(.80,up),(3.95,up),(4.65,p),(T,p)],[(0,P0['rot']),(.8,[3,-22,0]),(3.95,[3,-22,0]),(4.6,P0['rot']),(T,P0['rot'])]);A.spine([(0,P0['spine']),(.10,[35,-6,0]),(.85,[14,-13,-2]),(3.9,[14,-13,-2]),(4.55,[36,-4,0]),(T,P0['spine'])]);A.look([(0,P0['look'],1),(.75,[0,-4,-9],1),(3.95,[0,-4,-9],1),(4.6,P0['look'],1),(T,P0['look'],1)])
    aim=lambda P,Q:gunspace(A,P,Q);C=('chest',*CARRY);A.prop('carbine',[(0,*C),(.10,*C),(.95,aim,*AIM),(3.85,aim,*AIM),(4.65,*C),(T,*C)]);kick(A);A.hand('r',(0,'carbine',*RHA));A.hand('l',(0,'carbine',*LHA));A.extra=dict(fire=1,loopIn=1.05,loopOut=3.75,low=1);return A.done()
# ---------------- the guard on the roof, back to the edge: beats his arms round himself, rubs his hands, bends over them and blows, beats again
@clip
def stepBackWarm():
    T=12.;A=Act('stepBackWarm',T,'m-idle-neutral-03',off=10.);A.still(.6);ts=[];t=.75
    beat=[.75+.60*i for i in range(5)]+[9.45+.60*i for i in range(3)]        # hands meet the shoulders at these moments
    px=[(0,[0,0,0])];sp=[(0,[0,0,0])]
    for i,x in enumerate(beat): s=1 if i%2 else -1;px+=[(x-.30,[.018*s,.006,-.01]),(x,[-.010*s,-.045,-.03])];sp+=[(x-.30,[-6,2*s,0]),(x,[15,-3*s,0])]
    px+=[(3.75,[0,-.03,-.04]),(4.5,[.03,-.045,-.05]),(5.4,[-.03,-.045,-.05]),(6.3,[0,-.05,-.055]),(8.3,[0,-.055,-.06]),(8.95,[0,-.01,-.01]),(11.2,[0,-.01,-.01]),(T,[0,0,0])];sp+=[(3.75,[16,0,0])]+[(4.0+.16*i,[18+1.2*(i%2),2.6*(1 if i%2 else -1),0]) for i in range(14)]+[(6.75,[27,0,0]),(8.3,[29,0,0]),(8.95,[4,0,0]),(11.3,[3,0,0]),(T,[0,0,0])]
    A.pelvis(sorted(px,key=lambda k:k[0]));A.spine(sorted(sp,key=lambda k:k[0]))
    for i in range(4): A.step('lr'[i%2],3.85+.52*i,.34,(CANON['lr'[i%2]][0][0],CANON['lr'[i%2]][0][2]),amp=.10,h=.075)      # stamps while he rubs
    A.look([(0,[0,0,0],0),(.7,[0,-8,0],.8),(3.5,[0,-8,0],.8),(4.1,[4,-24,0],.9),(6.2,[-4,-24,0],.9),(6.8,[0,-34,0],1),(8.3,[0,-33,0],1),(9.0,[-22,-2,0],.8),(10.6,[-16,-2,0],.8),(T,[0,0,0],0)])
    for s,g in(('l',1),('r',-1)):
        hi=.06 if s=='l' else -.02;op=((.60*g,1.20+hi,.20),(.84*g,-.28,.46),(.30*g,.25,.92),(.35*g,-.75,-.55));hug=((-.150*g,1.36+hi,.095 if s=='l' else .055),(-.90*g,.28,-.22),(0,1,.18),(.62*g,-.30,.75));K=[(.05,'own')]
        for i,x in enumerate(beat): K+=[(x-.30,'chest',*op),(x,'chest',*hug),(x+.05,'chest',*hug)]
        r=lambda d:((.012*g,1.13,.35+d*g),(-.30*g,.42,.86),(.10*g,.86,-.50),(.86*g,-.40,-.1));K+=[(3.85,'man',*r(0))]+[(4.0+.16*i,'man',*r(.062*(1 if i%2 else -1))) for i in range(14)]
        cup=lambda y:((.026*g,y,.335),(-.20*g,.74,.64),(-.40*g,.30,-.80),(.80*g,-.62,.05));K+=[(6.7,'man',*cup(1.385)),(7.5,'man',*cup(1.375)),(8.35,'man',*cup(1.385)),(11.6,'own')];A.hand(s,*sorted(K,key=lambda k:k[0]))
    A.extra=dict(blow=[[6.85,7.45],[7.7,8.3]],cloud=[[6.85,7.45],[7.7,8.3]],warm=[.4,11.2]);return A.done()
# ---------------- one of the guards slips: comes in walking (walkA, moment 0 of its loop), ends standing
@clip
def slipHobble():
    "the right foot shoots away on the ice, he goes down on the bent left leg, the arms follow late and each in its own way; three steps that spare the left leg, he shakes it, stands"
    w=loop('w','A').c;T=9.4;A=Act('slipHobble',T,'m-idle-neutral-03',off=6.);V=w.speed;cl=w.contacts['l'][0];cr=[e for e in w.contacts['r'] if e[1]>w.dur or e[0]<0];cr=cr[0] if cr else w.contacts['r'][-1]
    k=w.dist if cr[1]>w.dur*.5 else 0;tk=w.dur if k else 0;A.st['l'][0].update(on=0.,p=np.array([cl[2],0,cl[3]]),yaw=cl[4],amp=1.);A.st['r'][0].update(on=-1.,p=np.array([cr[2],0,cr[3]-k]),yaw=cr[4],amp=1.);r1=[e for e in w.contacts['r'] if 0<e[0]<w.dur*.5][0]
    A.enter=dict(clip='walkA',at=0.,speed=V);zr=r1[3];s0=r1[0]+.02;t=A.t;d=r1[0]-.50      # s0 = the foot goes
    kn=[(0.,V),(s0,V),(s0+.16,1.02),(s0+.34,.62),(s0+.55,.12),(s0+.80,-.10),(1.65+d,.05),(1.95+d,.30),(2.30+d,.55),(2.62+d,.34),(3.0+d,.56),(3.34+d,.34),(3.7+d,.52),(4.1+d,.12),(4.45+d,0.),(T,0.)];v=np.interp(t,[x[0] for x in kn],[x[1] for x in kn]);v=gf(v[:,None],2.5)[:,0];z=np.r_[0,np.cumsum((v[1:]+v[:-1])/2)/FPS];Zt=lambda x:float(np.interp(x,t,z));A.travel(z);end=Zt(T)
    lx,rx=.120,-.125;zl=cl[3]
    A.step('r',cr[1]-tk,r1[0]-(cr[1]-tk),(r1[2],zr),amp=1.,h=0.,yaw=r1[4]/D)
    A.step('r',s0,.40,(r1[2]-.075,zr+.56),amp=0.,h=0.,yaw=-20,shape=lambda u:(np.outer(.016*np.sin(np.pi*u),Y),22*D*np.sin(np.pi*np.clip(u,0,1)**.75),0))   # the slide, on the heel, toes up
    A.step('l',s0+.10,.36,(cl[2]+.0,zl),amp=0.,h=0.,yaw=cl[4]/D,hp=-34)                       # the left heel leaves the snow, the knee goes down
    A.step('r',s0+.86,.42,(rx-.04,Zt(s0+1.3)+.06),amp=.25,h=.05,yaw=-20)                       # gets the foot back under himself
    # three steps: the left one is put down on its front part for a moment only, the right one hurries past it and carries him
    A.step('l',1.78+d,.36,(lx,Zt(2.30+d)+.12),amp=.25,h=.05,yaw=9,hp=-13);A.step('r',2.25+d,.26,(rx,Zt(2.70+d)+.13),amp=.45,h=.02,yaw=-10)
    A.step('l',2.55+d,.38,(lx,Zt(3.05+d)+.12),amp=.25,h=.05,yaw=9,hp=-13);A.step('r',3.02+d,.26,(rx,Zt(3.42+d)+.13),amp=.45,h=.02,yaw=-10)
    A.step('l',3.32+d,.38,(lx,Zt(3.80+d)+.12),amp=.25,h=.05,yaw=9,hp=-13);A.step('r',3.80+d,.32,(CANON['r'][0][0]-.01,end+.034),amp=.40,h=.025,yaw=-14)
    A.step('l',4.35+d,.36,(CANON['l'][0][0]+.02,end+.02),amp=.2,h=.03,yaw=9,hp=-8)
    sh=5.35+d;shake=lambda u:(np.stack([.05*np.sin(np.pi*u)**.6+0*u,.155*np.sin(np.pi*u)**.6+.05*np.sin(2*np.pi*3.4*u)*np.sin(np.pi*u)**.8,.19*np.sin(np.pi*u)**.6+.13*np.sin(2*np.pi*3.4*u)*np.sin(np.pi*u)**.7],1),(-24*np.sin(np.pi*u)**.6+22*np.sin(2*np.pi*3.4*u-.9)*np.sin(np.pi*u)**.8)*D,0)
    A.step('l',sh,1.95,(CANON['l'][0][0],end+CANON['l'][0][2]),amp=.2,h=.0,yaw=9,shape=shake)
    L=[2.14+d,2.93+d,3.70+d]                                                                      # the left foot comes down
    A.pelvis([(0,[0,0,0]),(s0+.02,[0,0,0]),(s0+.20,[.015,-.095,-.05]),(s0+.42,[.045,-.265,-.12]),(s0+.56,[.055,-.285,-.10]),(s0+.86,[.03,-.20,.02]),(s0+1.3,[-.055,-.075,.03])]+[q for x in L for q in((x-.10,[-.065,-.015,.01]),(x+.12,[-.018,-.075,.03]))]+[(4.2+d,[-.055,-.012,0]),(sh-.05,[-.085,-.006,0]),(sh+1.7,[-.085,-.008,0]),(sh+2.2,[0,-.01,0]),(T,[0,0,0])],
             [(0,[0,0,0]),(s0+.04,[0,0,0]),(s0+.42,[-10,14,4]),(s0+.9,[8,2,0]),(1.8+d,[4,0,0]),(4.4+d,[0,0,0]),(sh+.1,[0,0,-3]),(sh+1.6,[0,0,-3]),(sh+2.3,[0,0,0]),(T,[0,0,0])])
    A.spine([(0,[0,0,0]),(s0+.06,[0,0,0]),(s0+.32,[-15,-12,-6]),(s0+.52,[-4,-10,-9]),(s0+.85,[27,6,-3]),(s0+1.25,[24,2,2])]+[q for x in L for q in((x-.12,[13,0,2]),(x+.12,[23,3,-8]))]+[(4.3+d,[12,0,0]),(sh+.1,[7,0,-5]),(sh+1.6,[7,2,-5]),(sh+2.2,[2,0,0]),(T,[0,0,0])])
    A.look([(0,[0,-7,0],.3),(s0+.05,[0,-8,0],.4),(s0+.40,[3,-24,6],.9),(s0+.95,[0,-36,0],.9),(2.3+d,[4,-22,0],.8),(3.8+d,[8,-20,0],.8),(sh-.1,[10,-36,3],.9),(sh+1.6,[10,-36,3],.9),(sh+2.4,[0,-6,0],.7),(T,[0,0,0],0)])
    # right arm: goes out and back, low, as if to break the fall; left arm: a quarter of a second later, forward and up, then both come down at different times
    f=lambda x,y,z:(x,y,z)
    A.hand('r',(s0+.12,'own'),(s0+.46,'chest',(-.52,1.02,-.20),(-.62,-.62,-.48),(.35,.25,.90),(-.35,.15,-.92)),(s0+.72,'chest',(-.60,1.14,.02),(-.86,-.45,.20),(.10,.45,.88),(-.3,-.6,-.74)),(s0+1.15,'chest',(-.40,1.05,.26),(-.50,-.62,.60),(.55,.35,.76),(-.8,-.35,-.5)),(2.45+d,'chest',(-.36,.98,.12),(-.38,-.85,.36),(.5,.1,.86),(-.8,-.2,-.6)),(3.2+d,'chest',(-.42,1.02,.18),(-.45,-.78,.42),(.5,.15,.85),(-.8,-.25,-.55)),(4.3+d,'own'))
    ix=A.ix;thigh=lambda P,Q:(P[:,ix['thigh_l']]*.38+P[:,ix['calf_l']]*.62,np.tile([0,0,0,1.],(A.n,1)));TH=((.045,.065,.055),(-.18,-.72,.66),(-.72,.20,.45),(.86,.10,-.50))
    A.hand('l',(s0+.24,'own'),(s0+.62,'chest',(.50,1.34,.30),(.62,.52,.58),(-.55,.55,.60),(.55,-.80,-.25)),(s0+.86,'chest',(.46,1.18,.34),(.50,-.10,.86),(-.60,.60,.50),(.7,-.65,-.3)),(s0+1.25,thigh,*TH),(1.95+d,thigh,*TH),(3.95+d,thigh,*TH),(sh-.35,'chest',(.33,1.02,.14),(.25,-.93,.25),(-.4,.1,.9),(.7,.1,-.7)),(sh+1.7,'chest',(.33,1.02,.14),(.25,-.93,.25),(-.4,.1,.9),(.7,.1,-.7)),(sh+2.5,'own'))
    A.blend(w,[(0,1.),(s0+.02,1.),(s0+.30,0.),(T,0.)],0.,0.);A.extra=dict(enter='walkA',v0=V,slip=[s0,s0+.6],travel=end);return A.done()
