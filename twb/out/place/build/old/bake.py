# light on the ledge, computed once in Cycles: per point of the snow and of every rock. -> tmp/bake.npz . args: samples
import bpy,sys,os,numpy as np,time
O=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))+'/'; SPP=int(sys.argv[1]) if len(sys.argv)>1 else 48
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; z=np.load(O+'tmp/rocks.npz',allow_pickle=True); pl=np.load(O+'tmp/polar.npz')
def mat(n,a):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); d=t.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=(*a,1); o=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(d.outputs[0],o.inputs[0]); return m
SN=(.90,.92,.95); RK=(.19,.19,.19); ms,mr=mat('s',SN),mat('r',RK)
def add(n,P,I,m):
    me=bpy.data.meshes.new(n); me.vertices.add(len(P)); me.vertices.foreach_set('co',P.astype(np.float32).ravel()); me.loops.add(I.size); me.loops.foreach_set('vertex_index',I.astype(np.int32).ravel()); me.polygons.add(len(I)); me.polygons.foreach_set('loop_start',np.arange(0,I.size,I.shape[1],dtype=np.int32)); me.update(calc_edges=True); me.validate(); me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool)); me.materials.append(m)
    o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); a=me.color_attributes.new('L','FLOAT_COLOR','POINT'); me.color_attributes.active_color=a; return o
Z=pl['z']; az=pl['az']; r=pl['r']; nr,na=Z.shape; A,R=np.meshgrid(az,r); P=np.stack([R*np.sin(A),R*np.cos(A),Z],-1).reshape(-1,3); j,i=np.mgrid[0:nr-1,0:na]; k=(i+1)%na; I=np.stack([j*na+i,j*na+k,(j+1)*na+k,(j+1)*na+i],-1).reshape(-1,4)
obs=[add('snow',P,I,ms)]; names=sorted({k.split('/')[0] for k in z.files if '/' in k}); obs+=[add(n,z[n+'/p'],z[n+'/i'],mr) for n in names]
l=np.load(O+'tmp/light.npy').astype(np.float32); l=np.roll(l,-l.shape[1]//4,1)[::-1]; im=bpy.data.images.new('w',l.shape[1],l.shape[0],float_buffer=True); im.colorspace_settings.name='Linear Rec.709'; im.pixels.foreach_set(np.dstack([l,np.ones(l.shape[:2],np.float32)]).ravel())
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; t=w.node_tree; e=t.nodes.new('ShaderNodeTexEnvironment'); e.image=im; bg=t.nodes['Background']; t.links.new(e.outputs[0],bg.inputs[0])
su=bpy.data.lights.new('s','SUN'); su.angle=np.radians(24); so=bpy.data.objects.new('s',su); sc.collection.objects.link(so); from mathutils import Vector; D=np.array([.5,.48,.72]); D/=np.linalg.norm(D); so.rotation_euler=Vector(D).to_track_quat('Z','Y').to_euler()
sc.render.engine='CYCLES'; sc.cycles.use_denoising=False; sc.render.threads_mode='FIXED'; sc.render.threads=2; sc.cycles.max_bounces=4; sc.cycles.diffuse_bounces=4; sc.render.bake.target='VERTEX_COLORS'; sc.render.bake.margin=0
def go(n):
    sc.cycles.samples=n
    for o in bpy.data.objects: o.select_set(o in obs)
    bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.bake(type='COMBINED'); out=[]
    for o in obs: b=np.zeros(len(o.data.vertices)*4,np.float32); o.data.color_attributes['L'].data.foreach_get('color',b); out.append(b.reshape(-1,4)[:,:3])
    return out
t0=time.time(); su.energy=0; sky=go(SPP); print('sky',time.time()-t0); su.energy=1; bg.inputs[1].default_value=0; sc.cycles.max_bounces=0; sc.cycles.diffuse_bounces=0; sun=go(max(16,SPP//3)); print('sun',time.time()-t0)
out={}
for o,a,b in zip(obs,sky,sun):
    alb=np.array(SN if o.name=='snow' else RK); N=np.zeros(len(o.data.vertices)*3,np.float32); o.data.vertices.foreach_get('normal',N); nl=(N.reshape(-1,3)@D).clip(.12,1); out[o.name+'/sky']=(a/alb).astype(np.float32); out[o.name+'/sun']=(b[:,1]/alb[1]*np.pi/nl/1).clip(0,1).astype(np.float32)   # sky: light/pi arriving; sun: how much of the sun is seen
np.savez(O+'tmp/bake.npz',**out); s=out['snow/sky']; print('snow',s.shape,s.mean(0),np.quantile(s[:,1],[.01,.1,.5,.9,.99]),'sun',out['snow/sun'].mean())
