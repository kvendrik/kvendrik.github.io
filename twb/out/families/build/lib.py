# shared by window.py and people.py: reads the Rocketbox figures (MIT), makes scarves and hats round their heads, writes plain GLB files. Axes here: glTF (x to the figure's left, y up, z ahead)
import bpy,os,json,struct,io
import numpy as np
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.dirname(HERE); DL=OUT+'/dl/rb/'
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
unit=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
G=lambda v:np.stack([v[...,0],v[...,2],-v[...,1]],-1)          # Blender -> glTF
class Fig:
    "one Rocketbox figure: points P, corner uv, triangles by material, weights by bone, face keys"
    def __init__(s,name,arms=0.,keys=(),mood={}):
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=DL+name+'.glb')
        o=s.o=[x for x in bpy.data.objects if x.type=='MESH' and len(x.data.vertices)>1000][0]; a=s.a=[x for x in bpy.data.objects if x.type=='ARMATURE'][0]
        if arms:
            for sd,q in(('L',1),('R',-1)):
                b=a.pose.bones[f'Bip01 {sd} UpperArm']; M=b.matrix.copy(); t=M.to_translation(); b.matrix=Matrix.Translation(t)@Matrix.Rotation(np.radians(arms)*q*-1*-1,4,'Y')@Matrix.Translation(-t)@M; bpy.context.view_layer.update()
        kb=o.data.shape_keys.key_blocks
        for k in kb: k.value=0
        for k,v in mood.items(): kb[k].value=v
        def ev():
            bpy.context.view_layer.update(); d=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(d); m=e.to_mesh(); n=len(m.vertices); P=np.empty(n*3); m.vertices.foreach_get('co',P); P=P.reshape(-1,3); W=np.array(e.matrix_world); return G(P@W[:3,:3].T+W[:3,3])
        s.P=ev(); s.keys={}
        for k in keys:
            for q in k.split('+'): kb[q].value=1.
            s.keys[k]=ev()-s.P
            for q in k.split('+'): kb[q].value=mood.get(q,0.)
        m=o.data; m.calc_loop_triangles(); T=np.array([t.vertices[:] for t in m.loop_triangles]); L=np.array([t.loops[:] for t in m.loop_triangles]); U=np.empty(len(m.loops)*2); m.uv_layers[0].data.foreach_get('uv',U); U=U.reshape(-1,2); s.T=T; s.UV=np.stack([U[L][...,0],1-U[L][...,1]],-1); s.mat=np.array([t.material_index for t in m.loop_triangles]); s.mats=[q.material.name for q in o.material_slots]
        g=[v.name for v in o.vertex_groups]; s.W={n:np.zeros(len(m.vertices)) for n in g}
        for v in m.vertices:
            for q in v.groups: s.W[g[q.group]][v.index]=q.weight
        A=np.array(a.matrix_world); s.B={b.name[6:]:G((A[:3,:3]@np.array(b.head))+A[:3,3]) for b in a.pose.bones}
        s.img={}
        for i in bpy.data.images:
            if i.size[0]: p=np.empty(i.size[0]*i.size[1]*4,np.float32); i.pixels.foreach_get(p); s.img[i.name.split('.')[0]]=(p.reshape(i.size[1],i.size[0],4)[::-1])
    def weight(s,f): return sum((w for n,w in s.W.items() if f(n[6:])),np.zeros(len(s.P)))
    def part(s,tri,xf=None):
        "a piece as its own mesh with its own corners: dict P,N,UV,I and keys"
        T=s.T[tri]; U=s.UV[tri]; c=np.c_[T.ravel(),np.round(U.reshape(-1,2)*8192)].astype(int); u,i=np.unique(c,axis=0,return_inverse=True); i=i.ravel(); P=s.P[u[:,0]]; N=vnorm(s.P,s.T)[u[:,0]]; f=np.zeros(len(u),int); f[i]=np.arange(len(i)); r=dict(P=P,N=N,UV=U.reshape(-1,2)[f],I=i.reshape(-1,3),src=u[:,0],keys={k:v[u[:,0]] for k,v in s.keys.items()}); return r
def vnorm(P,T):
    f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); n=np.zeros_like(P)
    for k in range(3): np.add.at(n,T[:,k],f)
    return unit(n)
def grid(P,U=None,closed=False):
    "points h x w x 3 -> mesh; closed: the last column meets the first (columns are doubled for the picture)"
    h,w,_=P.shape; k=np.arange(h*w).reshape(h,w); a,b,c,d=k[:-1,:-1].ravel(),k[:-1,1:].ravel(),k[1:,1:].ravel(),k[1:,:-1].ravel(); I=np.concatenate([np.stack([a,b,c],1),np.stack([a,c,d],1)]); Q=P.reshape(-1,3); N=vnorm(Q,I)
    if closed: N=N.reshape(h,w,3); m=unit(N[:,0]+N[:,-1]); N[:,0]=N[:,-1]=m; N=N.reshape(-1,3)
    if U is None: v,u=np.meshgrid(np.linspace(0,1,h),np.linspace(0,1,w),indexing='ij'); U=np.stack([u,v],-1)
    return dict(P=Q,N=N,UV=np.asarray(U,float).reshape(-1,2),I=I,keys={})
def flip(m): m['I']=m['I'][:,::-1]; m['N']=-m['N']; return m
def join(L):
    b=0; o=dict(P=[],N=[],UV=[],I=[],keys={}); names={k for m in L for k in m['keys']}
    for m in L:
        for k in('P','N','UV'): o[k].append(m[k])
        o['I'].append(m['I']+b); b+=len(m['P'])
        for k in names: o['keys'].setdefault(k,[]).append(m['keys'].get(k,np.zeros_like(m['P'])))
    for k in('P','N','UV','I'): o[k]=np.concatenate(o[k])
    o['keys']={k:np.concatenate(v) for k,v in o['keys'].items()}; return o
def far(bv,c,d,R=.4):
    "how far the outermost surface lies from c in direction d"
    p=Vector(c)+Vector(d)*R; h=bv.ray_cast(p,-Vector(d),R); return (Vector(h[0])-Vector(c)).length if h[0] is not None else 0.
def blur(A,n=1,wrap=True):
    for _ in range(n):
        B=np.concatenate([A[:,-2:-1],A,A[:,1:2]],1) if wrap else np.concatenate([A[:,:1],A,A[:,-1:]],1); A=(B[:,:-2]+2*A+B[:,2:])/4; C=np.concatenate([A[:1],A,A[-1:]],0); A=(C[:-2]+2*A+C[2:])/4
    return A
# ---------------------------------------------------------------- a GLB file from plain arrays
class Glb:
    def __init__(s): s.b=bytearray(); s.J=dict(asset=dict(version='2.0',generator='families'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],materials=[],textures=[],images=[],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)])
    def view(s,raw,**k):
        while len(s.b)%4: s.b+=b'\0'
        s.J['bufferViews'].append(dict(buffer=0,byteOffset=len(s.b),byteLength=len(raw),**k)); s.b+=raw; return len(s.J['bufferViews'])-1
    def acc(s,a,t,ct,mm=False,**k):
        a=np.ascontiguousarray(a); q=dict(bufferView=s.view(a.tobytes()),componentType=ct,count=len(a),type=t,**k)
        if mm: q['min']=a.min(0).tolist(); q['max']=a.max(0).tolist()
        s.J['accessors'].append(q); return len(s.J['accessors'])-1
    def tex(s,im,q=88,fmt='WEBP'):
        f=io.BytesIO(); im.save(f,fmt,quality=q); s.J['images'].append(dict(bufferView=s.view(f.getvalue()),mimeType='image/'+fmt.lower())); i=len(s.J['images'])-1; s.J['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=i))) if fmt=='WEBP' else dict(sampler=0,source=i)); s.J.setdefault('extensionsUsed',['EXT_texture_webp']); return len(s.J['textures'])-1
    def mat(s,name,map=None,normal=None,rough=.9,**k): m=dict(name=name,pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=rough),**k); 
    def material(s,name,map=None,normal=None,rough=.9,color=None,**k):
        p=dict(metallicFactor=0,roughnessFactor=rough); 
        if map is not None: p['baseColorTexture']=dict(index=map)
        if color is not None: p['baseColorFactor']=[*color,1]
        m=dict(name=name,pbrMetallicRoughness=p,**k)
        if normal is not None: m['normalTexture']=dict(index=normal)
        s.J['materials'].append(m); return len(s.J['materials'])-1
    def mesh(s,name,prims):
        "prims: (mesh dict, material). Extra: J,W (skin), C (colour 0..255 with 4 values)"
        R=[]; names=[]
        for m,mt in prims:
            A=dict(POSITION=s.acc(m['P'].astype(np.float32),'VEC3',5126,True),NORMAL=s.acc(np.c_[np.round(unit(m['N'])*127),np.zeros(len(m['N']))].astype(np.int8),'VEC3',5120,normalized=True),TEXCOORD_0=s.acc(m['UV'].astype(np.float32),'VEC2',5126)); s.J['bufferViews'][s.J['accessors'][A['NORMAL']]['bufferView']]['byteStride']=4
            if 'J' in m: A['JOINTS_0']=s.acc(m['J'].astype(np.uint8),'VEC4',5121); A['WEIGHTS_0']=s.acc(np.round(m['W']*255).astype(np.uint8),'VEC4',5121,normalized=True)
            if 'C' in m: A['COLOR_0']=s.acc(m['C'].astype(np.uint8),'VEC4',5121,normalized=True)
            r=dict(attributes=A,indices=s.acc(m['I'].astype(np.uint16 if len(m['P'])<65535 else np.uint32).ravel(),'SCALAR',5123 if len(m['P'])<65535 else 5125),material=mt)
            if m['keys']: names=list(m['keys']); r['targets']=[dict(POSITION=s.acc(m['keys'][k].astype(np.float32),'VEC3',5126,True)) for k in names]
            R.append(r)
        q=dict(name=name,primitives=R)
        if names: q['extras']=dict(targetNames=names); q['weights']=[0]*len(names)
        s.J['meshes'].append(q); return len(s.J['meshes'])-1
    def node(s,name,root=True,**k):
        s.J['nodes'].append(dict(name=name,**k)); i=len(s.J['nodes'])-1
        if root: s.J['scenes'][0]['nodes'].append(i)
        return i
    def save(s,f):
        while len(s.b)%4: s.b+=b'\0'
        for k in[k for k,v in s.J.items() if v==[]]: del s.J[k]
        s.J['buffers']=[dict(byteLength=len(s.b))]; j=json.dumps(s.J,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(f,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(s.b))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(s.b),0x004E4942)+bytes(s.b)); print(f,round((28+len(j)+len(s.b))/1e6,2),'MB')
