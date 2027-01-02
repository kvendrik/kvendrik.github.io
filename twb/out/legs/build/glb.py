import json,struct,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def read(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); d=b[28+n:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=CT[a['componentType']];c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0)
        if st and st!=c*t().nbytes: return np.stack([np.frombuffer(d,t,c,o+k*st) for k in range(a['count'])])
        return np.frombuffer(d,t,a['count']*c,o).reshape(-1,c).copy()
    return j,acc
class Glb:
    def __init__(s): s.j=dict(asset=dict(version='2.0',generator='legs build'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],accessors=[],bufferViews=[],textures=[],images=[],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=33071,wrapT=33071)]); s.b=bytearray()
    def view(s,by,target=None):
        while len(s.b)%4: s.b.append(0)
        v=dict(buffer=0,byteOffset=len(s.b),byteLength=len(by)); 
        if target: v['target']=target
        s.b+=by; s.j['bufferViews'].append(v); return len(s.j['bufferViews'])-1
    def acc(s,a,typ,norm=False,mm=False,target=None):
        a=np.ascontiguousarray(a); ct=[k for k,t in CT.items() if t==a.dtype.type][0]; d=dict(bufferView=s.view(a.tobytes(),target),componentType=ct,count=len(a),type=typ)
        if norm: d['normalized']=True
        if mm: d['min']=np.atleast_1d(a.min(0)).tolist();d['max']=np.atleast_1d(a.max(0)).tolist()
        s.j['accessors'].append(d); return len(s.j['accessors'])-1
    def image(s,f):
        by=open(f,'rb').read(); m='image/'+{'webp':'webp','png':'png','jpg':'jpeg'}[f.rsplit('.',1)[1]]; s.j['images'].append(dict(bufferView=s.view(by),mimeType=m)); i=len(s.j['images'])-1
        if m=='image/webp': s.j['extensionsUsed']=sorted(set(s.j.get('extensionsUsed',[]))|{'EXT_texture_webp'}); s.j['extensionsRequired']=s.j['extensionsUsed'][:]; s.j['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=i))))
        else: s.j['textures'].append(dict(sampler=0,source=i))
        return len(s.j['textures'])-1
    def save(s,f):
        while len(s.b)%4: s.b.append(0)
        s.j['buffers']=[dict(byteLength=len(s.b))]; h=json.dumps({k:v for k,v in s.j.items() if v!=[]}).encode(); h+=b' '*(-len(h)%4)
        open(f,'wb').write(struct.pack('<III',0x46546C67,2,28+len(h)+len(s.b))+struct.pack('<II',len(h),0x4E4F534A)+h+struct.pack('<II',len(s.b),0x004E4942)+bytes(s.b))
