"""vp.py out names... : solved poses with their shapes, four sides each"""
import sys;sys.path.insert(0,'.')
import numpy as np,json,rig,prev,shapes
from PIL import Image,ImageDraw
D=json.load(open('../work/poses.json'));V=[((-.75,.25,.6),),((-.6,-.1,-.8),),((.1,1,-.35),),((-1,.1,-.25),)];out=sys.argv[1];R=[]
S=int(520)
for k in sys.argv[2:]:
    d=D[k];s=d['sides'][0];p=dict(d['pose']);p.pop('wrist',0);o=prev.arms(rig.turns(p),sides=s,place={s:np.eye(4)},parts=('glove','skin'));m=shapes.mesh(d['shape']);f=np.array([-1 if s=='L' else 1,1,1])
    if m is not None: P,F=m;o.append(dict(P=P*f,F=F if s=='R' else F[:,::-1],tex=(.55,.30,.10,.5)))
    c=np.array([-.005,.095,-.03]);row=Image.new('RGB',(S*4,S))
    for i,(v,) in enumerate(V): v=rig.nrm(np.array(v))*f;row.paste(prev.render(o,(c*f)+v*.62,c*f,20,(S,S),up=(0,1,0) if abs(v[1])<.8 else (0,0,1)),(i*S,0))
    ImageDraw.Draw(row).text((8,8),k,fill=(0,0,0));R.append(row)
W=Image.new('RGB',(S*4,S*len(R)));[W.paste(r,(0,i*S)) for i,r in enumerate(R)];W.save(out)
