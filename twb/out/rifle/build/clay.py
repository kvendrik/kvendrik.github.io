# quick clay pictures of work/rifle.blend: clay.py out.png view [w h] ; view = side | "cx,cy,cz,tx,ty,tz,fov" in mm
import bpy,sys,os,math; from mathutils import Vector
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','work')
bpy.ops.wm.open_mainfile(filepath=W+'/rifle.blend')
hide=os.environ.get('HIDE','').split(',')
C=dict(paint=(.62,.62,.58),steel=(.07,.07,.075),alu=(.05,.05,.055),polymer=(.04,.04,.045),rubber=(.03,.03,.03),bright=(.3,.3,.3),inside=(.01,.01,.01),glass=(.02,.1,.08),lensin=(.0,.05,.04),cloth=(.6,.58,.54))
for m in bpy.data.materials:
    m.use_nodes=True; b=m.node_tree.nodes.get('Principled BSDF'); c=C.get(m.name,(1,0,1)); b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=.45
for o in bpy.data.objects:
    if o.name in hide:o.hide_render=True
    if o.type=='MESH' and not o.data.has_custom_normals:
        o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(32))
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=int(os.environ.get('S','12')); s.cycles.use_denoising=False; s.render.threads_mode='FIXED'; s.render.threads=2
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera=cam; cam.data.clip_end=1e5; cam.data.clip_start=1
v=sys.argv[2]; w,h=(int(sys.argv[3]),int(sys.argv[4])) if len(sys.argv)>4 else (1600,900)
if v in('side','right'):
    K=.3523; cu,cv=(1045-(1913-1637)/2,545-376+100) ; sg=-1 if v=='side' else 1
    cam.data.type='ORTHO'; cam.data.ortho_scale=3640*K; cam.location=(sg*2000,(1045-140)*K,(545-430)*K); t=Vector((0,(1045-140)*K,(545-430)*K))
else:
    a=[float(x) for x in v.split(',')]; cam.location=a[:3]; t=Vector(a[3:6]); cam.data.angle=math.radians(a[6])
cam.rotation_euler=(t-cam.location).to_track_quat('-Z','Y').to_euler()
w_=bpy.data.worlds.new('w'); s.world=w_; w_.use_nodes=True; w_.node_tree.nodes['Background'].inputs[0].default_value=(.45,.46,.47,1); w_.node_tree.nodes['Background'].inputs[1].default_value=.9
l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN')); l.data.energy=3; l.data.angle=.25; l.rotation_euler=(math.radians(-35),math.radians(-45),0); s.collection.objects.link(l)
s.view_settings.view_transform='AgX'; s.render.resolution_x=w; s.render.resolution_y=h; s.render.filepath=os.path.abspath(sys.argv[1]); bpy.ops.render.render(write_still=True)
