"""over.py file.glb [place folder] : does the snow net poke through the canvas (open), the radio or the straps?"""
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from soft import *
from heights import Snow,O
h=Snow(*sys.argv[2:3]); Z=np.load(__file__.rsplit('/',1)[0]+'/snow.npz')
for t in (2.2,0.):
    for P,N,uv,T,m,c,nm in Scene(sys.argv[1]).at(t,dict(roll=Z['ROLL'],radio=Z['R1'])):
        if not any(q in nm for q in('roll','radio')) or m['name'] in('snow_shade',): continue
        c_=P[T].mean(1); a=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1); q=(c_[:,1]-h(c_[:,0],c_[:,2]))*1e3; o=np.argsort(q); cum=np.cumsum(a[o])/a.sum(); f=lambda p:q[o][min(np.searchsorted(cum,p),len(q)-1)].round(1); j=o[0]
        print(t,nm[0],m['name'],'height over the snow mm: lowest',f(0),'at',c_[j].round(3),'5%',f(.05),'half',f(.5),'share under the snow',round(float(a[q<0].sum()/a.sum()),3))
