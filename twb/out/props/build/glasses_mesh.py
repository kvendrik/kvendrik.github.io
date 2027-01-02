"""Small military field glasses with roof prisms (8 x 30 size), mm, Blender axes: x right, y forward (away from his eyes), z up. Origin in the middle between the two tubes.
The rubber armour with its bridge is melted together from solids (voxels, then smoothed) and carries its soft joints in the normal picture; everything that is turned on a lathe is real geometry.
glasses_mesh.py [size] -> work/glasses.npz : mesh, baked maps of the painter and `tn` (tangent normals, dense form on light net)"""
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from bl import *; from lib import lathe,rounded,Mesh,rot,W
SZ=int(sys.argv[1]) if len(sys.argv)>1 else 2048; X0=32.
# ids: 1 armour, 2 black metal, 3 eyecup rubber, 4 ring with ridges, 5 eye lens, 6 front lens, 7 focus wheel, 8 wheel cap, 9 hinge pin, 10 strap lug, 11 inside of the tubes
reset(); LOW=[]
def turned(name,prof,x=0,z=0,seg=48,r=.4,n=3,flute=None):
    p=rounded(prof,r,n); m=lathe(p*mm,seg); m.v=m.v.astype(float)
    if flute: k,d,a,b=flute; R=np.hypot(m.v[:,0],m.v[:,2]); t=np.arctan2(m.v[:,2],m.v[:,0]); y=m.v[:,1]/mm; q=1-d*(.5+.5*np.cos(t*k))**2*((y>a)&(y<b)); m.v[:,0]*=q; m.v[:,2]*=q
    o=frommesh(name,m); fix(o); o.data.transform(Matrix.Translation(Vector((x,0,z))*mm)); return o
def solid(name,prof,x=0,z=0,seg=96): return turned(name,prof,x,z,seg,.8,5)
A=[]
for s in (-1,1):
    x=s*X0
    A.append(solid('arm',[(0,-31),(17.0,-31),(19.6,-29.6,1.6),(20.9,-24,3),(21.7,-10,8),(21.8,4,8),(20.6,17,8),(19.9,26,8),(20.6,35,5),(22.2,41,2.5),(22.7,49.5,2.),(22.1,54.,1.6),(0,54.)],x))
    # raised pads where the thumbs lie below and the fingers above, and the shoulder over the prism
    b=prism('pad',rrect(x+s*1.,0,33,43.6,15,9),-24,9); bevel(b,5,4); apply(b); A.append(b)
# bridge: broad behind, narrower in front, a flat saddle between them
b=prism('br1',rrect(0,1.5,40,19,8,7),-23.5,-2); bevel(b,3,4); apply(b); A.append(b)
b=prism('br2',rrect(0,.5,40,16,7,7),12,30); bevel(b,3,4); apply(b); A.append(b)
b=prism('br3',rrect(0,-1.5,34,8,3,5),-8,18); bevel(b,1.5,3); apply(b); A.append(b)
for o in bpy.data.objects: o.select_set(o in A)
bpy.context.view_layer.objects.active=A[0]; bpy.ops.object.join(); H=bpy.context.view_layer.objects.active; H.name='armour_dense'
m=H.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=.45*mm; apply(H); m=H.modifiers.new('s','SMOOTH'); m.factor=.5; m.iterations=26; apply(H)
# the tubes are hollow: cut the front recess and the seat of the eyepieces out of the dense form
def tool(prof,x,seg=96): return turned('t',prof,x,0,seg,.3,3)
C=[]
for s in (-1,1): C.append(tool([(0,44.5),(17.4,44.5),(18.3,52.),(19.6,56),(0,56)],s*X0))
cut(H,C); apply(H)
for o in C: bpy.data.objects.remove(o)
print('dense armour',len(H.data.polygons))
L=H.copy(); L.data=H.data.copy(); L.name='armour'; bpy.context.scene.collection.objects.link(L); m=L.modifiers.new('d','DECIMATE'); m.ratio=5000/sum(len(p.vertices)-2 for p in H.data.polygons); m.use_symmetry=True; m.symmetry_axis='X'; apply(L); print('light armour',len(L.data.polygons)); LOW.append(tag(L,1)); H.data.polygons.foreach_set('use_smooth',np.ones(len(H.data.polygons),bool))
P=lambda o,i:LOW.append(tag(o,i))
for s in (-1,1):
    x=s*X0
    P(turned('tube',[(12.5,-30),(15.4,-30.),(15.4,-40.6),(12.5,-40.6)][1:3][::-1],x,seg=36,r=.0),2)
    P(turned('ring',[(15.2,-39.8),(17.0,-39.8,.5),(17.0,-31.6,.5),(15.2,-31.6)],x,seg=36,r=.5,n=2),4 if s>0 else 2)
    # eyecup: turned-up rubber lip, conical inside
    P(turned('cup',[(15.0,-40.4),(16.4,-40.6,.3),(17.3,-41.6,.6),(17.5,-50.4,1.1),(16.7,-52.6,1.2),(14.6,-52.4,1.0),(13.0,-49.6,.5),(12.2,-45.2,.2),(11.2,-45.0)][::-1],x,seg=36,n=2),3)
    P(turned('eye',[(0,-46.2),(4,-46.05,2),(8,-45.65,2),(11.4,-44.9,0)],x,seg=28,r=1.,n=2),5)
    P(turned('fr',[(16.2,45.2),(17.2,45.6,.2),(17.2,46.6,.2),(16.0,46.6)],x,seg=32,r=.2,n=2),2)
    P(turned('obj',[(16.4,45.2,0),(12,46.5,3),(6,47.2,3),(0,47.4)],x,seg=32,r=1.,n=2),6)
    # lugs for the neck strap: a post with a slotted ear, at x 52, z 12, y -35 (what the strap in 11-glasses.js starts from)
    b=prism('lug',rrect(s*49.2,0,9.5,9,3.2,3),-37.5,-32.5); bevel(b,1.1,2); apply(b); c=prism('sl',rrect(s*50.8,0,2.6,14,.9,3),-39,-31); c.data.transform(Matrix.Rotation(math.radians(90),4,'X')) if 0 else None
    b.data.transform(Matrix.Translation(Vector((0,0,9))*mm)); bpy.data.objects.remove(c); P(b,10)
    b=prism('neck',rrect(s*42.,0,12,6.4,2.4,3),-37,-28.5); bevel(b,1.2,2); apply(b); b.data.transform(Matrix.Translation(Vector((0,0,8))*mm)); P(b,1)
# focus wheel on the bridge behind, its cap, the hinge pin in front
P(turned('wheel',[(0,-35.5),(10.6,-35.5),(12.3,-34.9,.7),(12.5,-24.5,.7),(10.9,-23.9),(0,-23.9)],0,4.5,seg=44,r=.6,n=2),7)
P(turned('cap',[(0,-37.2),(7.4,-37.2,.5),(8.2,-36.4,.4),(8.2,-35.2,0)],0,4.5,seg=28,r=.4,n=2),8)
P(turned('pin',[(0,-26),(6.2,-26),(6.2,31.2,.8),(5.2,32,.4),(0,32)],0,3.2,seg=20,r=.6,n=2),9)
P(turned('pin2',[(0,31),(4.4,31),(4.4,33.0,.5),(3.9,33.4,.3),(0,33.4)],0,3.2,seg=16,r=.4,n=2),2)
o=merge(LOW,'glasses',smooth=38); unwrap(o,margin=.005,ang=62); nt=len(o.data.polygons); print('faces',nt,'triangles',sum(len(p.vertices)-2 for p in o.data.polygons))
# tangent normals: the soft joints of the dense armour on the light net. Only where the light net is armour; elsewhere flat
def tangent(o,H,size,extr=1.2):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=4; mt=bpy.data.materials.new('tn'); mt.use_nodes=True; T=mt.node_tree.nodes.new('ShaderNodeTexImage'); im=bpy.data.images.new('tn',size,size,float_buffer=True,alpha=True); im.colorspace_settings.name='Non-Color'; im.generated_color=(.5,.5,1,0); T.image=im; mt.node_tree.nodes.active=T; o.data.materials.clear(); o.data.materials.append(mt)
    bpy.ops.object.select_all(action='DESELECT'); H.hide_render=False; H.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.bake(type='NORMAL',normal_space='TANGENT',use_selected_to_active=True,cage_extrusion=extr*mm,max_ray_distance=2.6*mm,margin=6)
    a=np.empty(size*size*4,np.float32); im.pixels.foreach_get(a); return a.reshape(size,size,4)[::-1].copy()
tn=tangent(o,H,SZ); bpy.data.objects.remove(H); bake(o,SZ,W+'glasses.npz',aodist=9,samples=10,edge=.6)
z=dict(np.load(W+'glasses.npz')); z['tn']=tn.astype(np.float16); np.savez(W+'glasses.npz',**z); print('range',z['v'].min(0)*1e3,z['v'].max(0)*1e3)
