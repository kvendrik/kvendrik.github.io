# writes work/burn50.glb and burn100.glb: the cigarette with the morph baked in, because the viewer has no morph control
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from lib import *; import cigarette as c
for w in (.5,1.): 
    g=Glb(); o=g.mesh
    def mesh(name,prims,w=w):
        for m,_ in prims:
            if m.morph: m.v=(m.v+w*m.morph['burn']).astype(F); m.morph={}
        return o(name,prims)
    g.mesh=mesh; c.build_cigarette(g); g.save(W+'burn%d.glb'%(w*100))
