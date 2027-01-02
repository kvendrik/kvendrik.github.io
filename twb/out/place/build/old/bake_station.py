# light on the station and its saddle (Cycles, per point): sky plus the small lamps. -> tmp/station_bake.npz . args: samples
import bpy,sys,os,numpy as np,time
O=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))+'/'; SPP=int(sys.argv[1]) if len(sys.argv)>1 else 32
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; z=np.load(O+'tmp/station.npz'); gs=sorted({k.split('/')[0] for k in z.files}-{'stain'}); OFF=z['concrete/p'].mean(0)
ALB=dict(concrete=(.33,.31,.28),paint=(.2,.2,.2),glass=(.02,.02,.02),snow=(.88,.90,.93),ground=(.88,.90,.93),metal=(.3,.3,.3),canvas=(.36,.33,.27),lamp=(.5,.5,.5),rope=(.05,.05,.05),rock=(.22,.20,.18),frost=(.7,.72,.75),cara=(.30,.24,.20),carb=(.26,.21,.18),sign=(.35,.34,.32),signiron=(.15,.13,.12)); obs=[]
def mat(n,a,em=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputMaterial')
    if em: d=t.nodes.new('ShaderNodeEmission'); at=t.nodes.new('ShaderNodeVertexColor'); at.layer_name='C'; t.links.new(at.outputs[0],d.inputs[0]); mu=t.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=em; t.links.new(at.outputs[1],mu.inputs[0]); t.links.new(mu.outputs[0],d.inputs[1])
    else: d=t.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=(*a,1)
    t.links.new(d.outputs[0],o.inputs[0]); return m
for n in gs:
    P=z[n+'/p']-OFF; I=z[n+'/i']; me=bpy.data.meshes.new(n); me.vertices.add(len(P)); me.vertices.foreach_set('co',P.astype(np.float32).ravel()); me.loops.add(I.size); me.loops.foreach_set('vertex_index',I.astype(np.int32).ravel()); me.polygons.add(len(I)); me.polygons.foreach_set('loop_start',np.arange(0,I.size,3,dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',np.ones(len(I),bool)); me.normals_split_custom_set_from_vertices(z[n+'/n'].tolist())
    c=me.color_attributes.new('C','FLOAT_COLOR','POINT'); c.data.foreach_set('color',z[n+'/c'].ravel()); a=me.color_attributes.new('L','FLOAT_COLOR','POINT'); me.color_attributes.active_color=a; me.materials.append(mat(n,ALB[n],26. if n=='lamp' else None)); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); obs.append(o)
l=np.load(O+'tmp/light.npy').astype(np.float32); l=np.roll(l,-l.shape[1]//4,1)[::-1]; im=bpy.data.images.new('w',l.shape[1],l.shape[0],float_buffer=True); im.colorspace_settings.name='Linear Rec.709'; im.pixels.foreach_set(np.dstack([l,np.ones(l.shape[:2],np.float32)]).ravel())
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; t=w.node_tree; e=t.nodes.new('ShaderNodeTexEnvironment'); e.image=im; bg=t.nodes['Background']; t.links.new(e.outputs[0],bg.inputs[0])
su=bpy.data.lights.new('s','SUN'); su.angle=np.radians(24); so=bpy.data.objects.new('s',su); sc.collection.objects.link(so); from mathutils import Vector; D=np.array([.5,.48,.72]); D/=np.linalg.norm(D); so.rotation_euler=Vector(D).to_track_quat('Z','Y').to_euler()
sc.render.engine='CYCLES'; sc.render.threads_mode='FIXED'; sc.render.threads=2; sc.cycles.max_bounces=4; sc.cycles.diffuse_bounces=4; sc.render.bake.target='VERTEX_COLORS'; sc.render.bake.margin=0; tg=[o for o in obs if o.name not in('lamp','glass')]
def go(n):
    sc.cycles.samples=n
    for o in bpy.data.objects: o.select_set(o in tg)
    bpy.context.view_layer.objects.active=tg[0]; bpy.ops.object.bake(type='COMBINED'); out=[]
    for o in tg: b=np.zeros(len(o.data.vertices)*4,np.float32); o.data.color_attributes['L'].data.foreach_get('color',b); out.append(b.reshape(-1,4)[:,:3])
    return out
t0=time.time(); su.energy=0; sky=go(SPP); print('sky',time.time()-t0); su.energy=1; bg.inputs[1].default_value=0; sc.cycles.max_bounces=0; sc.cycles.diffuse_bounces=0
for m in bpy.data.materials:
    if m.name=='lamp': [setattr(n.inputs[1],'default_value',0) or m.node_tree.links.remove(n.inputs[1].links[0]) for n in m.node_tree.nodes if n.type=='EMISSION']
sun=go(max(6,SPP//4)); print('sun',time.time()-t0); out={}
for o,a,b in zip(tg,sky,sun): al=np.array(ALB[o.name]); nl=(z[o.name+'/n']@D).clip(.12,1); out[o.name+'/sky']=(a/al).astype(np.float32); out[o.name+'/sun']=(b[:,1]/al[1]*np.pi/nl).clip(0,1).astype(np.float32); print(o.name,out[o.name+'/sky'].mean(0))
np.savez(O+'tmp/station_bake.npz',**out)
