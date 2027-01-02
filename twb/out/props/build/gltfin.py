import json,numpy as np
from lib import Mesh
def load(folder,name):
    d=json.load(open(folder+'/'+name)); b=open(folder+'/'+d['buffers'][0]['uri'],'rb').read()
    def acc(i):
        a=d['accessors'][i]; v=d['bufferViews'][a['bufferView']]; k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; t={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]; s=np.dtype(t).itemsize*k; st=v.get('byteStride',s); o=v.get('byteOffset',0)+a.get('byteOffset',0)
        return np.stack([np.frombuffer(b,t,k,o+i*st) for i in range(a['count'])]) if st!=s else np.frombuffer(b,t,k*a['count'],o).reshape(-1,k)
    o={}
    C=np.array([[1,0,0],[0,0,-1],[0,1,0]],float) # glTF -> Blender axes
    for n in d['nodes']:
        if 'mesh' not in n: continue
        P=[]
        for p in d['meshes'][n['mesh']]['primitives']: A=p['attributes']; P.append((Mesh(acc(A['POSITION'])@C.T,acc(p['indices']).reshape(-1,3),acc(A['TEXCOORD_0']),acc(A['NORMAL'])@C.T),d['materials'][p['material']]['name']))
        o[n['name']]=(P,C@np.array(n.get('translation',[0,0,0]),float),n.get('rotation'))
    return o
