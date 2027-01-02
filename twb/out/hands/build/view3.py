"""view3.py out.jpg [pose] : the glove (with sleeve) near, from the thumb side, the back and the palm in a cool even light, textures from work/"""
import sys;sys.path.insert(0,__file__.rsplit('/',1)[0])
import json,numpy as np,prev,rig
from PIL import Image
P=json.load(open(__file__.rsplit('/',2)[0]+'/work/poses.json'));k=sys.argv[2] if len(sys.argv)>2 else 'relaxed';side=sys.argv[3] if len(sys.argv)>3 else 'R'
o=prev.arms(rig.turns(P[k]['pose']),sides=side,place={side:np.eye(4)});sx=-1 if side=='L' else 1;I=[]
for eye,at,f in (((-.52*sx,.10,.10),(0,.06,0),24),((-.12*sx,.02,.55),(0,.06,0),24),((.0,.04,-.55),(0,.06,0),24)): I.append(prev.render(o,np.array(eye),np.array(at),f,(760,760),up=(0,1,0),mode='cool'))
W=Image.new('RGB',(2280,760));[W.paste(x,(i*760,0)) for i,x in enumerate(I)];W.save(sys.argv[1],quality=90)
