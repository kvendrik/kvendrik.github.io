import sys;sys.path.insert(0,"/tmp/twb/out/motion/build")
from clips import *
def look(o,*L): strip.stack([strip.draw(CLC[n].c,np.linspace(a,b,13),az,rel=r) for n,a,b,az,r in L],o)
CLC={k:CL[k]() for k in ('slipHobble','limpStop')}
look('../tmp/m1.png',('slipHobble',.4,1.6,90,0),('slipHobble',.4,1.6,10,0),('slipHobble',1.6,4.2,90,0),('slipHobble',1.6,4.2,0,0),('slipHobble',4.9,7.,60,0),('limpStop',0,2,0,0))
