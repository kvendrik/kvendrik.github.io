# The shared skeleton (Quaternius / UE names, as in the 100STYLE and CMU glb libraries) in numpy. glTF axes: x left of the man, y up, +z where he faces.
import json,struct,numpy as np,os
D=os.path.dirname(os.path.abspath(__file__))+'/../'
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)
class Glb:
    def __init__(s,f):
        b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+n]);s.b=b[28+n:]
    def acc(s,i):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or t.itemsize*c
        r=np.ndarray((a['count'],c),t,s.b,o,(st,t.itemsize)).copy()
        return r/np.iinfo(t).max if a.get('normalized') else r
def q2m(q):
    q=np.asarray(q,float);q=q/np.linalg.norm(q,axis=-1,keepdims=True);x,y,z,w=np.moveaxis(q,-1,0)
    return np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1).reshape(q.shape[:-1]+(3,3))
def m2q(m):
    from scipy.spatial.transform import Rotation as R
    return R.from_matrix(m).as_quat()
class Skel:
    def __init__(s,f=D+'dl/e_LimpLeft_FW.glb'):
        g=Glb(f);N=g.j['nodes'];par={c:i for i,x in enumerate(N) for c in x.get('children',[])}
        order=[];st=[next(i for i,x in enumerate(N) if x.get('name')=='root')]
        while st:
            i=st.pop(0);order.append(i);st=list(N[i].get('children',[]))+st
        s.names=[N[i]['name'] for i in order];s.ix={n:k for k,n in enumerate(s.names)};s.par=[order.index(par[i]) if par.get(i) in order else -1 for i in order]
        s.t=np.array([N[i].get('translation',[0,0,0]) for i in order],float);s.q=np.array([N[i].get('rotation',[0,0,0,1]) for i in order],float);s.n=len(order)
    def world(s,q=None,t=None):
        q=s.q if q is None else q;t=s.t if t is None else t;M=np.zeros((s.n,4,4));M[:,3,3]=1;R=q2m(q)
        for i in range(s.n):
            L=np.eye(4);L[:3,:3]=R[i];L[:3,3]=t[i];M[i]=L if s.par[i]<0 else M[s.par[i]]@L
        return M
    def clip(s,f):
        g=Glb(f);a=g.j['animations'][0];T={};Q={};nm=[x.get('name') for x in g.j['nodes']]
        for c in a['channels']:
            S=a['samplers'][c['sampler']];k=nm[c['target']['node']]
            if k in s.ix:(T if c['target']['path']=='translation' else Q)[k]=(g.acc(S['input'])[:,0],g.acc(S['output'])) if c['target']['path']!='scale' else None
        return T,Q
    def pose(s,clip,time):
        T,Q=clip;q=s.q.copy();t=s.t.copy()
        for k,v in Q.items():
            if v is not None:q[s.ix[k]]=v[1][min(np.searchsorted(v[0],time),len(v[0])-1)]
        for k,v in T.items():
            if v is not None:t[s.ix[k]]=v[1][min(np.searchsorted(v[0],time),len(v[0])-1)]
        return q,t
if __name__=='__main__':
    s=Skel();W=s.world()
    for i,n in enumerate(s.names):
        if 'leaf' not in n and not any(f in n for f in('ring','pinky','middle')):print(i,n,s.par[i],W[i][:3,3].round(3))
