# contact sheet of the rock scans at 8 headings, seen from above at 35 degrees: helps to choose the poses in rocks.py -> tmp/poses.png
import bpy,os,sys,numpy as np
from mathutils import Matrix,Vector
O=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))+'/'
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
for f in('rock_moss_set_01','rock_moss_set_02','namaqualand_boulder_03'): bpy.ops.import_scene.gltf(filepath=f'{O}dl/{f}/{f}.gltf')
S=[o for o in bpy.data.objects if o.type=='MESH' and('_rock' in o.name or 'LOD0' in o.name)]; S.sort(key=lambda o:o.name); print([o.name for o in S]); K=sys.argv[1].split(',') if len(sys.argv)>1 else ['s1r03','s1r06','s2r13','s2r11','s1r02','s1r04','b3']
nm=dict(s1='rock_moss_set_01_rock',s2='rock_moss_set_02_rock'); el=np.radians(35)
for j,k in enumerate(K):
    s=next(o for o in S if (o.name.startswith(nm[k[:2]]+k[3:]) if k[0]=='s' else 'boulder_03' in o.name)); P=np.array([v.co for v in s.data.vertices]); c=(P.max(0)+P.min(0))/2; q=1.7/np.linalg.norm(np.ptp(P,0)[:2])
    for i in range(8):
        o=s.copy(); o.parent=None; sc.collection.objects.link(o); o.matrix_world=Matrix.Translation((i*2,0,0))@Matrix.Translation(Vector((0,-np.sin(el),0))*0+Vector((0,np.sin(el)*0-j*2/np.sin(el),0)))@Matrix.Rotation(np.radians(i*45),4,'Z')@Matrix.Scale(q,4)@Matrix.Translation(-Vector(c)); o.hide_render=False
for s in S: s.hide_render=True
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.45,.6,1)
l=bpy.data.lights.new('s','SUN'); l.energy=3; lo=bpy.data.objects.new('s',l); lo.rotation_euler=(.5,.7,0); sc.collection.objects.link(lo)
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); sc.collection.objects.link(co); c.type='ORTHO'; c.ortho_scale=16; n=len(K); d=Vector((0,np.cos(el),-np.sin(el))); m=Vector((7,-(n-1)/np.sin(el),0)); co.location=m-d*30; co.rotation_euler=(np.pi/2-el,0,0); c.clip_end=100; sc.camera=co
sc.render.engine='CYCLES'; sc.cycles.samples=8; sc.render.threads_mode='FIXED'; sc.render.threads=2; sc.cycles.use_denoising=True; sc.render.resolution_x=1600; sc.render.resolution_y=200*n; sc.render.filepath=O+'tmp/poses.png'; bpy.ops.render.render(write_still=True)
