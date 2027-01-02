import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
from limp2 import *
RR=lambda v,e=-57,f=-34:dict(l=([0,.07,.15,.60,.74,.86,1.],[15,5,0,0,-3,-10,-29]),r=([0,.06,.13,.24,.36,.48,.60,.70,.84,1.],[17,6,0,-1.2*v,-6*v,-9*v,-9.5*v,-10-6*v,f,e]))
V=dict(now={},
 a=dict(PH=(0.,.115,.57,.665),ahead=dict(l=.325,r=.300),hmid=.974,out=.095,leanA=(3.0,1.6),listA=(1.,5.,2.2)),
 b=dict(PH=(0.,.115,.57,.665),ahead=dict(l=.325,r=.300),hmid=.974,out=.092,leanA=(3.0,1.6),listA=(1.,5.,2.2),ROLL=RR(1.35)),
 c=dict(PH=(0.,.115,.57,.665),ahead=dict(l=.32,r=.305),hmid=.971,out=.092,leanA=(3.0,1.8),listA=(1.,5.4,2.2),ROLL=RR(1.25)),
 d=dict(PH=(0.,.115,.57,.655),ahead=dict(l=.32,r=.312),hmid=.971,out=.092,leanA=(3.0,1.8),listA=(1.,5.4,2.2),ROLL=RR(1.2,-64,-37)))
for n in sys.argv[1:] or V:
    c=make_limp(**V[n]);e=legs(c,False);v=np.gradient(c.yy)*60;print('=====',n,'leg short by',[round(float(x)*100,2) for x in e],'hips',c.yy.min().round(3),c.yy.max().round(3),'speed up/down',v.min().round(2),v.max().round(2),'acc',(np.gradient(v)*60).min().round(1),(np.gradient(v)*60).max().round(1),'V',round(c.speed,3));rep_(c)
