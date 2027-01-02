# places scanned rocks like the storyboard, writes their world-space meshes and a top-down height map (tmp/rocks.npz); with "look" renders a quick preview from his eye
import bpy,sys,os,numpy as np
from mathutils import Matrix,Vector
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import ground as G
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); O=os.path.abspath(O)+'/'
# name, scan, pixel where it meets the snow (or x,y metres with m:), wanted width in pixels (or metres), yaw, tilt forward, tilt sideways, sunk part, stretch up
T=[('A','s1r03',(560,1462),580,225,0,0,.26,1.35),
('B','b3',(262,1035),250,180,0,0,.30,1.45),('B2','s1r05',(165,1040),150,20,0,0,.25,1.1),
('C1','s2r13',(840,945),225,310,4,6,.22,1.55),('C2','s1r06',(735,1078),340,140,0,0,.30,1.45),
('D','s2r10',(1030,888),145,15,0,0,.25,1.2),('E','s2r09',(110,782),110,40,0,0,.35,1.1),('F','s2r10',(425,748),150,60,0,0,.40,1.1),
('K1','s2r07',(60,1128),170,25,0,0,.2,1.2),('K2','s2r08',(130,1182),180,100,0,6,.2,1.2),('K3','s2r10',(190,1215),170,80,0,0,.35,1.1),
('G','s2r11',(2210,925),380,140,0,0,.32,1.25),('G2','s2r12',(2400,860),170,30,0,0,.3,1.1),
('H','s2r13',(2480,800),460,5,0,0,.28,1.15),('I','s1r02',(2300,612),360,45,0,0,.22,1.5),
('J','s1r05',(2410,1095),150,120,0,0,.2,1.2),('J2','s1r05',(1000,970),60,200,0,0,.5,1.0),
('L','s2r07',(1745,690),200,8,0,-6,.45,.6),('L2','s2r12',(1370,800),60,50,0,0,.2,1.1),
('M1','b3',(-3.4,1.6),1.3,40,0,0,.25,1.0),('M2','s1r01',(-4.4,3.1),1.5,10,0,0,.25,1.0),('M3','s2r11',(-2.6,.2),.7,75,0,0,.3,1.0),('M4','s1r04',(-3.1,-1.3),1.3,120,0,0,.2,1.0),
('N1','b3',(3.3,1.7),1.2,200,0,0,.3,1.0),('N2','s1r02',(4.6,3.2),1.8,60,0,0,.25,1.0),('N3','s2r07',(2.7,.1),.8,30,0,0,.35,1.0),('N4','s1r06',(3.4,-1.4),1.4,10,0,0,.25,1.0),
('W1','f1',(-1.6,-3.9),4.6,175,0,0,.2,1.0),('W2','f2',(1.9,-3.7),4.2,190,0,0,.2,1.0),('W3','s1r01',(.2,-2.7),1.5,30,0,0,.3,1.0),('W4','f1',(5.4,-1.8),4.4,240,0,0,.25,1.0),('W5','f2',(-5.3,-2.2),4.4,120,0,0,.25,1.0)]
SRC={'s1':('rock_moss_set_01','rock_moss_set_01_rock'),'s2':('rock_moss_set_02','rock_moss_set_02_rock'),'b3':('namaqualand_boulder_03','boulder_03_LOD0'),'f1':('rock_face_01','rock_face_01'),'f2':('rock_face_02','rock_face_02')}
FACES={'s':9000,'b':9000,'f':9000}
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
for f in sorted({v[0] for v in SRC.values()}): bpy.ops.import_scene.gltf(filepath=f'{O}dl/{f}/{f}.gltf')
src={o.name:o for o in bpy.data.objects if o.type=='MESH'}
def mesh(key):
    f,n=SRC[key[:2]]; o=src[n+key[3:]] if key[0]=='s' else src[n]; return o
out={}; objs=[]
for (name,key,at,wide,yaw,tx,ty,sink,up) in T:
    o=mesh(key).copy(); o.data=o.data.copy(); o.parent=None; sc.collection.objects.link(o); o.name='R_'+name
    n=len(o.data.polygons); lim=FACES[key[0]]*(1.6 if name in('A','B','C1','C2') else 1 if name in 'GHI' else .45)
    if n>lim: m=o.modifiers.new('d','DECIMATE'); m.ratio=lim/n
    o.matrix_world=Matrix(); bpy.context.view_layer.update()
    P=np.array([v.co for v in o.data.vertices]); c=(P.max(0)+P.min(0))/2
    if at[0]>20: x,y,r=G.hit(*at); az=np.arctan2(x,y); w=wide/G.F*np.hypot(r,G.EYE)
    else: x,y=at; az=np.arctan2(x,y); r=np.hypot(x,y); w=wide
    R=Matrix.Rotation(-az+np.radians(yaw),3,'Z')@Matrix.Rotation(np.radians(tx),3,'X')@Matrix.Rotation(np.radians(ty),3,'Y')
    Q=(P-c)@np.array(R).T; e=np.array([np.cos(az),-np.sin(az)]); s=w/np.ptp(Q[:,:2]@e); Q=Q*s*[1,1,up]; h=np.ptp(Q[:,2]); f=np.array([np.sin(az),np.cos(az)]); dep=-(Q[:,:2]@f).min()
    x+=f[0]*dep*.75; y+=f[1]*dep*.75; z=min(G.base(x,y),G.base(x-f[0]*dep*.6,y-f[1]*dep*.6))+h*(.5-sink)
    M=Matrix.Translation((x,y,z))@Matrix.Diagonal((s,s,s*up,1))@R.to_4x4()@Matrix.Translation(-Vector(c)); o.matrix_world=M; objs.append((o,key)); print(name,key,'at',round(x,2),round(y,2),'width',round(w,2),'high',round(h,2))
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
for o,key in objs:
    ev=o.evaluated_get(dg); me=ev.to_mesh(); me.calc_loop_triangles(); W=np.array(o.matrix_world); P=np.array([v.co for v in me.vertices])@W[:3,:3].T+W[:3,3]
    N=np.array([v.normal for v in me.vertices])@np.linalg.inv(W[:3,:3]); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    tri=np.array([t.vertices for t in me.loop_triangles]); tl=np.array([t.loops for t in me.loop_triangles]); uv=np.array([u.uv for u in me.uv_layers[0].data])[tl]
    # split where the texture seams are
    k=np.concatenate([tri.reshape(-1,1),np.round(uv.reshape(-1,2)*8192).astype(int)],1); u,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); vi=u[:,0]
    out[o.name+'/p']=P[vi].astype(np.float32); out[o.name+'/n']=N[vi].astype(np.float32); out[o.name+'/uv']=uv.reshape(-1,2)[ix].astype(np.float32); out[o.name+'/i']=inv.reshape(-1,3).astype(np.uint32); out[o.name+'/set']=np.array(SRC[key[:2]][0])
# top-down height of the rocks: 12 x 12 m from (-6,-5)
from mathutils.bvhtree import BVHTree
V=[];I=[];b=0
for o,_ in objs: V.append(out[o.name+'/p']); I.append(out[o.name+'/i']+b); b+=len(V[-1])
bv=BVHTree.FromPolygons(np.concatenate(V).tolist(),np.concatenate(I).tolist()); n=1200; g=(np.arange(n)+.5)/n*12; top=np.full((n,n),-99.,np.float32); d=Vector((0,0,-1))
if 'look' not in sys.argv:
    P=np.concatenate(V); occ=np.zeros((n,n),bool); ii=np.clip(((P[:,:2]-[-6,-5])/12*n).astype(int),0,n-1); occ[ii[:,1],ii[:,0]]=1
    from numpy import roll
    for _ in range(6): occ=occ|roll(occ,1,0)|roll(occ,-1,0)|roll(occ,1,1)|roll(occ,-1,1)
    for j,i in zip(*np.nonzero(occ)):
        h=bv.ray_cast(Vector((g[i]-6,g[j]-5,20)),d)
        if h[0] is not None: top[j,i]=h[0].z
    out['top']=top; np.savez(O+'tmp/rocks.npz',**out); print('saved',sum(len(v) for k,v in out.items() if k.endswith('/i')),'triangles')
else:
    a=np.radians(np.arange(-180,180,2)); r=np.geomspace(.1,14,120); A,Rr=np.meshgrid(a,r); X=Rr*np.sin(A);Y=Rr*np.cos(A);Z=G.base(X,Y); vs=np.stack([X,Y,Z],-1).reshape(-1,3).tolist(); fs=[(j*180+i,j*180+(i+1)%180,(j+1)*180+(i+1)%180,(j+1)*180+i) for j in range(119) for i in range(180)]
    me=bpy.data.meshes.new('g'); me.from_pydata(vs,[],fs); go=bpy.data.objects.new('g',me); sc.collection.objects.link(go); m=bpy.data.materials.new('s'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.8,.85,.95,1); me.materials.append(m)
    for o in src.values(): o.hide_render=True
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.45,.6,.95,1)
    s=bpy.data.lights.new('s','SUN'); s.energy=1; s.angle=.6; so=bpy.data.objects.new('s',s); so.rotation_euler=(-.6,.6,0); sc.collection.objects.link(so)
    c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); sc.collection.objects.link(co); co.location=(0,0,.8); co.rotation_euler=(np.radians(72),0,0); c.sensor_fit='VERTICAL'; c.angle=np.radians(45.95); c.clip_start=.02; sc.camera=co
    sc.render.engine='CYCLES'; sc.cycles.samples=16; sc.cycles.use_denoising=True; sc.render.threads_mode='FIXED'; sc.render.threads=2; sc.render.resolution_x=1288; sc.render.resolution_y=725; sc.render.filepath=O+'tmp/look.png'; bpy.ops.render.render(write_still=True)
