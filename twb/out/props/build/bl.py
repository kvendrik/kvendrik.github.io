"""Blender helpers: parts with real bevels, and baking of position / normal / cavity / edge maps for the painter in lib.py"""
import bpy,bmesh,numpy as np,math
from mathutils import Matrix,Vector
mm=1e-3
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene
def obj(name,verts,faces):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(float(a)*mm for a in v) for v in verts],[],[tuple(int(i) for i in f) for f in faces]); me.update(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); return o
def prism(name,out,y0,y1,axis='y'):
    """outline in (x,z), counter-clockwise seen from -y, extruded from y0 (front) to y1"""
    n=len(out); V=[(x,y0,z) for x,z in out]+[(x,y1,z) for x,z in out]; F=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]; o=obj(name,V,F); fix(o); return o
def fix(o):
    b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(o.data); b.free()
def rrect(cx,cz,w,h,r,n=5):
    P=[]; r=min(r,w/2-1e-3,h/2-1e-3)
    for k,(sx,sz) in enumerate(((1,-1),(1,1),(-1,1),(-1,-1))):
        for a in np.linspace(-np.pi/2+k*np.pi/2,k*np.pi/2,n): P.append((cx+sx*(w/2-r)+r*np.cos(a),cz+sz*(h/2-r)+r*np.sin(a)))
    return P
def box(name,x0,x1,y0,y1,z0,z1): return prism(name,[(x0,z0),(x1,z0),(x1,z1),(x0,z1)],y0,y1)
def bevel(o,w,seg=3,ang=30,prof=.5):
    m=o.modifiers.new('b','BEVEL'); m.width=w*mm; m.segments=seg; m.limit_method='ANGLE'; m.angle_limit=math.radians(ang); m.profile=prof; m.harden_normals=False; m.use_clamp_overlap=True; return o
def cut(o,cs,solver='EXACT'):
    for c in cs:
        m=o.modifiers.new('c','BOOLEAN'); m.object=c; m.operation='DIFFERENCE'; m.solver=solver; c.hide_render=True; c['cut']=1
    return o
def apply(o):
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me; return o
def tag(o,i):
    a=o.data.attributes.new('id','FLOAT','FACE'); a.data.foreach_set('value',np.full(len(o.data.polygons),i/64,np.float32)); return o
def frommesh(name,m):
    """lib.Mesh (metres) -> object, welded"""
    me=bpy.data.meshes.new(name); me.from_pydata(m.v.tolist(),[],m.t.tolist()); b=bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-6); b.to_mesh(me); b.free(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); return o
def merge(obs,name,smooth=35):
    for o in list(bpy.data.objects):
        if o.get('cut'): bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; o.name=name; o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool))
    m=o.modifiers.new('w','WEIGHTED_NORMAL'); m.keep_sharp=True; b=bmesh.new(); b.from_mesh(o.data)
    for e in b.edges: e.smooth=not(len(e.link_faces)==2 and e.calc_face_angle(0)>math.radians(smooth))
    b.to_mesh(o.data); b.free(); return o
def unwrap(o,margin=.004,ang=60):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; apply(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(ang),island_margin=margin,area_weight=.0,correct_aspect=True); bpy.ops.object.mode_set(mode='OBJECT')
def bake(o,size,out,aodist=8,samples=12,edge=.45,kinds=('pos','nrm','ao','edge','id')):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=samples; sc.render.threads_mode='FIXED'; sc.render.threads=2; sc.cycles.use_denoising=False; sc.render.bake.margin=6
    mt=bpy.data.materials.new('bake'); mt.use_nodes=True; nt=mt.node_tree; nt.nodes.clear(); O=nt.nodes.new('ShaderNodeOutputMaterial'); E=nt.nodes.new('ShaderNodeEmission'); nt.links.new(E.outputs[0],O.inputs[0]); T=nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active=T; o.data.materials.clear(); o.data.materials.append(mt); G=nt.nodes.new('ShaderNodeNewGeometry'); A=nt.nodes.new('ShaderNodeAmbientOcclusion'); A.inputs['Distance'].default_value=aodist*mm; A.samples=12; B=nt.nodes.new('ShaderNodeBevel'); B.samples=10; B.inputs['Radius'].default_value=edge*mm; D=nt.nodes.new('ShaderNodeVectorMath'); D.operation='DOT_PRODUCT'; nt.links.new(B.outputs[0],D.inputs[0]); nt.links.new(G.outputs['Normal'],D.inputs[1]); I=nt.nodes.new('ShaderNodeAttribute'); I.attribute_name='id'
    src=dict(pos=G.outputs['Position'],nrm=G.outputs['Normal'],ao=A.outputs['AO'],edge=D.outputs['Value'],id=I.outputs['Fac']); r={}
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    for k in kinds:
        im=bpy.data.images.new(k,size,size,float_buffer=True,alpha=True); im.colorspace_settings.name='Non-Color'; im.generated_color=(0,0,0,0); T.image=im; nt.links.new(src[k],E.inputs[0]); sc.cycles.samples=samples if k in('ao','edge') else 1; bpy.ops.object.bake(type='EMIT',margin=6); a=np.empty(size*size*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(size,size,4)[::-1]; r[k]=a[...,:3].copy() if k in('pos','nrm') else a[...,0].copy(); r['mask']=a[...,3].copy()
    me=o.data; me.calc_loop_triangles(); n=len(me.loops); co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); vi=np.empty(n,np.int32); me.loops.foreach_get('vertex_index',vi); nm=np.empty(n*3,np.float32); me.corner_normals.foreach_get('vector',nm); uv=np.empty(n*2,np.float32); me.uv_layers.active.data.foreach_get('uv',uv); uv=uv.reshape(-1,2); uv[:,1]=1-uv[:,1]; t=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('loops',t)
    K=np.c_[co[vi],nm.reshape(-1,3),uv]; q,ix,inv=np.unique(np.round(K,6),axis=0,return_index=True,return_inverse=True); K=K[ix]; np.savez(out,v=K[:,:3],n=K[:,3:6],uv=K[:,6:8],t=inv.ravel()[t].reshape(-1,3),**{k:v.astype(np.float16) if k!='pos' else v for k,v in r.items()}); print(out,len(K),'verts',len(t)//3,'tris')
