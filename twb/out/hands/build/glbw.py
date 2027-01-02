"""Writes the .glb without Blender's exporter: skins, shared clip names, exact bone axes. Input is in Blender axes, output is glTF (x right, y up, -z forward)."""
import numpy as np,json,struct
C=np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1.]])
def quat(m):
    m=np.asarray(m,float);q=np.empty(4);t=np.trace(m[:3,:3])
    if t>0: s=np.sqrt(t+1)*2;q[:]=[(m[2,1]-m[1,2])/s,(m[0,2]-m[2,0])/s,(m[1,0]-m[0,1])/s,s/4]
    else:
        i=int(np.argmax(np.diag(m)[:3]));j,k=(i+1)%3,(i+2)%3;s=np.sqrt(1+m[i,i]-m[j,j]-m[k,k])*2;q[i]=s/4;q[j]=(m[j,i]+m[i,j])/s;q[k]=(m[k,i]+m[i,k])/s;q[3]=(m[k,j]-m[j,k])/s
    return q/np.linalg.norm(q)
class G:
    def __init__(s): s.j=dict(asset=dict(version='2.0',generator='hands build'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],materials=[],textures=[],images=[],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],skins=[],animations=[]);s.b=bytearray()
    def view(s,d,target=None):
        while len(s.b)%4: s.b.append(0)
        v=dict(buffer=0,byteOffset=len(s.b),byteLength=len(d));s.b+=d
        if target: v['target']=target
        s.j['bufferViews'].append(v);return len(s.j['bufferViews'])-1
    def acc(s,a,ty,target=None,mm=False,norm=False):
        a=np.ascontiguousarray(a);ct={'f':5126,'H':5123,'I':5125,'B':5121,'b':5120,'h':5122}[a.dtype.char];d=dict(bufferView=s.view(a.tobytes(),target),componentType=ct,count=len(a),type=ty)
        if norm: d['normalized']=True
        if mm: d['min']=np.atleast_1d(a.min(0)).tolist();d['max']=np.atleast_1d(a.max(0)).tolist()
        s.j['accessors'].append(d);return len(s.j['accessors'])-1
    def image(s,path):
        d=open(path,'rb').read();e=path.rsplit('.',1)[1];mt={'webp':'image/webp','jpg':'image/jpeg','png':'image/png'}[e];s.j['images'].append(dict(bufferView=s.view(d),mimeType=mt));i=len(s.j['images'])-1
        if e=='webp':
            s.j['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=i))))
            for k in('extensionsUsed','extensionsRequired'):
                if 'EXT_texture_webp' not in s.j.setdefault(k,[]): s.j[k].append('EXT_texture_webp')
        else: s.j['textures'].append(dict(sampler=0,source=i))
        return len(s.j['textures'])-1
    def node(s,parent=None,**k):
        s.j['nodes'].append(k);i=len(s.j['nodes'])-1
        if parent is None: s.j['scenes'][0]['nodes'].append(i)
        else: s.j['nodes'][parent].setdefault('children',[]).append(i)
        return i
    def material(s,name,**k): s.j['materials'].append(dict(name=name,**k));return len(s.j['materials'])-1
    def prim(s,P,N,U,I,mat,wi=None,ww=None):
        """P,N in Blender axes; U with v up"""
        P=np.asarray(P)@C[:3,:3].T;N=np.asarray(N)@C[:3,:3].T;n8=np.zeros((len(N),4),'b');n8[:,:3]=np.round(N*127)
        at=dict(POSITION=s.acc(P.astype('f'),'VEC3',34962,True));n16=np.zeros((len(N),4),'h');n16[:,:3]=np.round(N*32767)
        v=s.view(n16.tobytes(),34962);s.j['bufferViews'][v]['byteStride']=8;s.j['accessors'].append(dict(bufferView=v,componentType=5122,normalized=True,count=len(N),type='VEC3'));at['NORMAL']=len(s.j['accessors'])-1
        u=np.asarray(U,float).copy();u[:,1]=1-u[:,1];at['TEXCOORD_0']=s.acc(u.astype('f'),'VEC2',34962)
        if wi is not None:
            w=np.round(ww*255).astype(int);w[np.arange(len(w)),w.argmax(1)]+=255-w.sum(1);at['JOINTS_0']=s.acc(wi.astype('B'),'VEC4',34962);at['WEIGHTS_0']=s.acc(w.astype('B'),'VEC4',34962,norm=True)
        I=np.asarray(I).reshape(-1);return dict(attributes=at,indices=s.acc(I.astype('H' if len(P)<65536 else 'I'),'SCALAR',34963),material=mat)
    def mesh(s,name,prims): s.j['meshes'].append(dict(name=name,primitives=prims));return len(s.j['meshes'])-1
    def save(s,path,more=()):
        j={k:v for k,v in s.j.items() if v!=[]};j['buffers']=[dict(byteLength=len(s.b)),*more];t=json.dumps(j,separators=(',',':')).encode();t+=b' '*(-len(t)%4)
        while len(s.b)%4: s.b.append(0)
        with open(path,'wb') as f: f.write(struct.pack('<III',0x46546C67,2,12+8+len(t)+8+len(s.b)));f.write(struct.pack('<II',len(t),0x4E4F534A)+t);f.write(struct.pack('<II',len(s.b),0x4E4942)+bytes(s.b))
def weld(F,U,extra=None):
    """corner uv -> vertices split at uv seams. returns source vertex per new vertex, uv per new vertex, new faces"""
    k=np.c_[F.reshape(-1).astype(np.int64),np.round(U.reshape(-1,2)*65536).astype(np.int64)];u,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);return u[:,0],U.reshape(-1,2)[i],inv.reshape(-1,3)
