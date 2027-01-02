import sys;sys.path.insert(0,"/tmp/twb/out/motion/build")
from lm import *
class A_: pass
for nm,a,b,cy in(('105_29-normalwalk',2.6,8.2,None),('105_29-normalwalk',10.6,16,None),('07_04-slow-walk',0,3.8,None),('104_35-slowwalk',1.4,7.6,None)):
    for st in 'lr':
        try: r=make_loop(nm,a,b,start=st,fade=10)
        except Exception as e: print(nm,st,'FAILED',repr(e));continue
        if st=='l': continue
        A=A_();A.name=nm;A.c=r;nums(A)
