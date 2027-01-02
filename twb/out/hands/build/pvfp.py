"""pvfp.py out.png clip ... : fast first-person preview of the exported clips (with the test shapes)"""
import sys;sys.path.insert(0,__file__.rsplit('/',1)[0])
import numpy as np,prev,rig,export,clips,pose as K,shapes
from PIL import Image,ImageDraw
def objs(st,shape=True,parts=('glove','sleeve','skin','watch')):
    o=[]
    for s,x in st.items():
        r=np.eye(4);r[:3,3]=x['shift'];MW=rig.fk(x['turn'],r@rig.WORLD);f=np.array([-1. if s=='L' else 1,1,1])
        for k in parts:
            m=export.load_part(k,s)
            if m is None: continue
            P=rig.skin(m['P'],m['i'],m['w'],MW)*f;F=m['F'] if s=='R' else m['F'][:,::-1];o.append(dict(P=P,F=F,U=m['U'][:,::-1] if s=='L' else m['U'],tex=m['tex']))
        for n,d in K.D.items():
            if shape and d['shape'] and (d['pose']==x['pose']) and s in d['sides']:
                P,F=shapes.mesh(d['shape']);h=K.hand_space(s,x);P=(P@h[:3,:3].T+h[:3,3])*f;o.append(dict(P=P,F=F if s=='R' else F[:,::-1],tex=(.42,.30,.18,.5)))
    return o
if __name__=='__main__':
    S,_=clips.scene_states();sz=(960,540);R=[]
    for k in sys.argv[2:]:
        k,_,z=k.partition('@');C=clips.cam(clips.S[k][0]);im=prev.render(objs(S[k]),clips.EYE,clips.EYE-C[:,2],clips.FOV,sz,mode='dawn');ImageDraw.Draw(im).text((8,8),k);R.append(im)
    W=Image.new('RGB',(sz[0]*2,sz[1]*((len(R)+1)//2)))
    for i,r in enumerate(R): W.paste(r,((i%2)*sz[0],(i//2)*sz[1]))
    W.save(sys.argv[1])
