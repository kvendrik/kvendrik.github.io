"""evaluate the skinned roll at time t. returns sheet and parts in mm, build axes (x,y,z)"""
import json,struct,numpy as np,sys
def load(p='work/roll.glb'):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; d=json.loads(b[20:20+n]); B=b[28+n:]
    CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; NC=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)
    def acc(i):
        a=d['accessors'][i]; v=d['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); k=NC[a['type']]; x=np.frombuffer(B,CT[a['componentType']],a['count']*k,o).reshape(-1,k)
        return x.astype(float)/{'<i2':32767,'u1':255,'<u2':65535}.get(CT[a['componentType']],1) if a.get('normalized') else x
    return d,acc
def Rq(q): x,y,z,w=q.T; return np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1).reshape(-1,3,3)
def pose(d,acc,t):
    an=d['animations'][0]; T={};R={};w=None
    for c in an['channels']:
        s=an['samplers'][c['sampler']]; ti=acc(s['input'])[:,0]; o=acc(s['output']); i=min(np.searchsorted(ti,t,'right')-1,len(ti)-1); n=c['target']['node']; p=c['target']['path']
        if p=='translation': T[n]=o[i]
        elif p=='rotation': R[n]=o[i]/np.linalg.norm(o[i])
        else: k=len(o)//len(ti); w=o[i*k:(i+1)*k,0]
    nd=next(n for n in d['nodes'] if n['name']=='roll_canvas'); sk=d['skins'][nd['skin']]; ib=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); M=np.tile(np.eye(4),(len(ib),1,1)); M[:,:3,:3]=Rq(np.array([R[j] for j in sk['joints']])); M[:,:3,3]=np.array([T[j] for j in sk['joints']]); M=M@ib; out=[]
    m=d['meshes'][nd['mesh']]
    for pr in m['primitives']:
        a=pr['attributes']; v=acc(a['POSITION']).astype(float).copy(); r=v.copy()
        for k,g in enumerate(pr['targets']): v+=w[k]*acc(g['POSITION'])
        J=acc(a['JOINTS_0']); W=acc(a['WEIGHTS_0']); h=np.c_[v,np.ones(len(v))]; q=np.einsum('nk,nkij,nj->ni',W,M[J.astype(int)],h)[:,:3]
        f=lambda q:np.stack([q[:,0],-q[:,2],q[:,1]],1)*1e3; out.append((f(q),f(r),f(v),acc(pr['indices']).reshape(-1,3).astype(int),J,W))
    return out
