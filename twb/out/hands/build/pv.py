"""pv.py out.png pose az,el,dist[,atx,aty,atz] ... : hands on display (R back, L palm)"""
import sys,numpy as np,rig,prev
from PIL import Image
from v3poses import POSES
def go(out,pose,views,sides='R',mode='studio',size=(900,900),fov=20):
    P=POSES[pose] if isinstance(pose,str) else pose
    m=np.eye(4);m[2,3]=0;o=[]
    o=prev.arms(rig.turns(P),sides=sides,place={s:np.eye(4) for s in 'RL'});ims=[]
    for v in views:
        az,el,d=np.radians(v[0]),np.radians(v[1]),v[2];at=np.array(v[3:6] if len(v)>3 else [-.005,.09,-.01]);e=at+d*np.array([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)]);ims.append(prev.render(o,e,at,fov,size,up=(0,1,0) if abs(v[1])<80 else (0,0,1),mode=mode,ss=2))
    W=Image.new('RGB',(size[0]*len(ims),size[1]));[W.paste(x,(i*size[0],0)) for i,x in enumerate(ims)];W.save(out)
if __name__=='__main__': go(sys.argv[1],sys.argv[2],[tuple(map(float,a.split(','))) for a in sys.argv[3:]])
