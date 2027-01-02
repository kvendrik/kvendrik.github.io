import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
from walk import *
for nm in('Neutral_FR','Heavyset_FR'):
    try:
        c=load(nm);P,Q=c.fk();ix=c.sk.ix;p=P[:,ix['pelvis']];v=np.linalg.norm(np.diff(gf(p,12),axis=0)[:,[0,2]],axis=1)*FPS;hd=np.unwrap(np.arctan2(np.gradient(gf(p,20)[:,0]),np.gradient(gf(p,20)[:,2])))
        print(nm,c.n/FPS);[print(int(t),round(v[int(t*FPS):int((t+2)*FPS)].mean(),2),'turn',round(np.degrees(hd[min(int((t+2)*FPS),c.n-1)]-hd[int(t*FPS)]),0),end=' | ') for t in range(0,int(c.n/FPS)-2,2)];print()
    except Exception as e: print(nm,e)
