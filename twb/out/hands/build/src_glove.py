"""Reads the downloaded gloves, returns the parts of each hand in 'hand space' of a RIGHT hand, metres.
hand space: origin = wrist joint, +Y to the fingers, +Z = back of the hand, thumb at -X. The left glove is mirrored into it."""
import bpy,bmesh,numpy as np
from mathutils import Matrix,Vector
SRC='/tmp/twb/out/hands/work/src.glb'
def frame():
    # in source centimetres of the right glove (blender axes): y axis along the middle metacarpal, z out of the back of the hand
    W=np.array([-44.6,-14.2,101.2])               # wrist joint centre
    K=np.array([-49.9,-20.4,93.6])                # middle of the knuckle row (inside the hand)
    y=K-W;y/=np.linalg.norm(y)
    ix=np.array([-48.3,-24.0,93.0]);pk=np.array([-51.5,-17.5,92.2])   # rough index and pinky side
    x=pk-ix;x-=y*(x@y);x/=np.linalg.norm(x)
    z=np.cross(x,y)
    return W,np.array([x,y,z])
def load():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=SRC)
    o=[x for x in bpy.data.objects if x.type=='MESH'][0]
    M=np.array(o.matrix_world);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4)
    bm.verts.index_update();uvl=bm.loops.layers.uv.active
    W,A=frame();seen=set();out={'R':{},'L':{}};ov={'R':[],'L':[]}
    for v in bm.verts:
        if v in seen: continue
        st=[v];seen.add(v);c=[]
        while st:
            x=st.pop();c.append(x)
            for e in x.link_edges:
                y=e.other_vert(x)
                if y not in seen: seen.add(y);st.append(y)
        P=np.array([(M@np.array([*x.co,1]))[:3] for x in c]);side='R' if P[0,0]<0 else 'L'
        if side=='L': P=P*[-1,1,1]
        P=(P-W)@A.T*.01
        ix={x:i for i,x in enumerate(c)};fs=[];fu=[];sn=set()
        for x in c:
            for f in x.link_faces:
                if f in sn: continue
                sn.add(f);l=list(f.loops)
                if side=='L': l=l[::-1]
                fs.append([ix[q.vert] for q in l]);fu.append([q[uvl].uv[:] for q in l])
        part=dict(P=P,F=np.array(fs),U=np.array(fu))
        n=len(c)
        if n==122: ov[side].append(part)
        else: out[side][{490:'strap',288:'buckle',1302:'glove',327:'guard'}[n]]=part
    for s in 'LR': out[s]['ovals']=ov[s]
    return out
