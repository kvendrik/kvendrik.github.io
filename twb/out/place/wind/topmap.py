# heights from above of the station: ground alone, and everything. topmap.npz {g,a,x0,z0,s}; picture topmap.png
import sys;sys.path.insert(0,'/tmp/twb/out/place/light')
from kit import *; from PIL import Image
x0,z0,s,W,H=-110.,-320.,.1,1600,1000
def ids(names):
    Z=np.zeros((H,W),np.float32);D=np.full((H,W),-1,np.int32);off=0
    for k in names:
        q=P_[k];V=np.stack([(q['P'][:,0]-x0)/s,(q['P'][:,2]-z0)/s,q['P'][:,1]+300],1);ras(W,H,V,q['I'],Z,D,off);off+=len(q['I'])
    return Z-300,D
P_=parts();print({k:len(v['I']) for k,v in P_.items()})
g,_=ids(['ground']);a,_=ids(['ground','snow','things','concrete','next'])
b,_=ids(['ground','snow','concrete'])
np.savez_compressed('/tmp/twb/out/place/wind/topmap.npz',g=g.astype(np.float32),a=a.astype(np.float32),b=b.astype(np.float32),x0=x0,z0=z0,s=s)
d=np.clip((a-g)/3,0,1);hh=np.clip((g+95)/25,0,1)
Image.fromarray((np.stack([d,hh,np.clip((b-g)/3,0,1)],2)*255).astype(np.uint8)).save('/tmp/twb/out/place/wind/see_top.png')
