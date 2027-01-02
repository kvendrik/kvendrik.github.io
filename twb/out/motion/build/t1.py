import sys;sys.path.insert(0,"/tmp/twb/out/motion/build")
from walk import *
import strip
r=make_loop('Neutral_FW',76.5,89,out='walkA');rep=legs(r);print('reach error',rep)
# joints: speed jumps of the feet track, knee range
for s in SIDES:
    A=r.feet[s]['ankle'];D=np.vstack([np.diff(A,axis=0),A[:1]+[0,0,r.dist]-A[-1:]])*FPS;acc=np.linalg.norm(np.diff(np.vstack([D,D[:1]]),axis=0),axis=1)*FPS;print(s,'ankle speed max',np.linalg.norm(D,axis=1).max().round(2),'acc max',acc.max().round(0),acc.argmax(),'knee',knee_angle(r,s).min().round(1),knee_angle(r,s).max().round(1))
strip.stack([strip.draw(r,np.linspace(0,1.36,13)),strip.draw(r,np.linspace(0,1.36,13),90),strip.draw(r,np.linspace(10.0,10.9,13),90)],'../tmp/s4.png')
