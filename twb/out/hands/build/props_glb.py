"""props_glb.py : puts the finished cigarette, tin, lighter and cartridge of out/props (when they are there) or the test shape into the hands of each clip -> work/held_<clip>.glb, for pictures only"""
import sys;sys.path.insert(0,__file__.rsplit('/',1)[0])
import numpy as np,clips,pose as K,shapes,export,rig
from glbw import *
W=export.W
def nrmls(P,F):
    a=P[F];n=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);n/=np.linalg.norm(n,axis=1)[:,None]+1e-15;return a.reshape(-1,3),np.repeat(n,3,0),np.arange(len(F)*3).reshape(-1,3)
def real(k,items):
    """copy of props.glb that shows only these nodes at the given scene matrices"""
    import json,struct,os
    f=W.replace('/hands/work/','/props/props.glb')
    if not os.path.exists(f): return False
    d=open(f,'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);rest=d[20+n:];nm=[x.get('name') for x in j['nodes']];roots=[]
    for a,M in items:
        i=nm.index(a);m=C@M@np.linalg.inv(C);x=j['nodes'][i];x['translation']=m[:3,3].tolist();x['rotation']=quat(m).tolist();x.pop('scale',None);x.pop('matrix',None);roots.append(i)
    for x in j['nodes']: x['children']=[c for c in x.get('children',[]) if nm[c] not in('flame',)]; x.pop('children') if not x['children'] else None
    j['scenes'][0]['nodes']=roots;j.pop('animations',None);t=json.dumps(j,separators=(',',':')).encode();t+=b' '*(-len(t)%4);open(W+f'held_{k}.glb','wb').write(b'glTF'+struct.pack('<II',2,20+len(t)+len(rest))+struct.pack('<I4s',len(t),b'JSON')+t+rest);return True
USE=dict(cigHold=[('R','cigHold','cigarette',.0)],cigPinch=[('R','cigPinch','stub',0),('L','tinHold','tin',0)],tinHold=[('R','cigPinch','stub',0),('L','tinHold','tin',0)],lighterCup=[('R','lighterCup','lighter',0)],roundPinch=[('R','roundPinch','cartridge',0)])
if __name__=='__main__':
    S,_=clips.scene_states()
    def mat(k,s,c,dy):
        M=K.hand_space(s,S[k][s])@K.obj(c,s);M=M.copy();M[:3,3]+=M[:3,1]*dy
        if s=='L': f=np.diag([-1.,1,1,1]);M=f@M@f
        return M
    for k,st in S.items():
        if k in USE and real(k,[(p,mat(k,s,c,dy)) for s,c,p,dy in USE[k]]): continue
        g=G();mt=g.material('m',pbrMetallicRoughness=dict(baseColorFactor=[.30,.28,.24,1],metallicFactor=.0,roughnessFactor=.55));n=0
        for s,x in st.items():
            for d in K.D.values():
                if d['shape'] and d['pose']==x['pose'] and s in d['sides']:
                    P,F=shapes.mesh(d['shape']);h=K.hand_space(s,x);P=P@h[:3,:3].T+h[:3,3];F=F if s=='R' else F[:,::-1];P=P*([1,1,1] if s=='R' else [-1,1,1]);p,q,f=nrmls(P,F);g.node(name='held%d'%n,mesh=g.mesh('held',[g.prim(p,q,p[:,:2],f,mt)]));n+=1
        if n: g.save(W+f'held_{k}.glb')
