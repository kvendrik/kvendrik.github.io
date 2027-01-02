# rifle.blend -> prep.blend : hidden faces out, area-weighted normals, UVs in two atlases (A paint, B dark parts)
import bpy,bmesh,math,os,sys,random,numpy as np,time
from mathutils import Vector; from mathutils.bvhtree import BVHTree
ZB=(545-376)*.3523          # bore axis, as in lib.py
B=os.path.dirname(os.path.abspath(__file__)); W=B+'/../work'; t0=time.time()
bpy.ops.wm.open_mainfile(filepath=W+'/rifle.blend')
G=[o for o in bpy.data.objects if o.type=='MESH' and not o.name.startswith(('glass','lensIn'))]
random.seed(3); rnd=[Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized() for _ in range(4096)]
def tree(names):
    V=[];F=[]
    for n in names:
        o=bpy.data.objects.get(n)
        if not o: continue
        k=len(V); V+=[v.co.copy() for v in o.data.vertices]; F+=[[k+i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(V,F,epsilon=0)
for o in G:
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.dissolve_limit(bm,angle_limit=math.radians(.4),verts=bm.verts,edges=bm.edges,delimit={'MATERIAL'}); bmesh.ops.triangulate(bm,faces=bm.faces,quad_method='BEAUTY',ngon_method='BEAUTY'); bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-3); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3]); bm.to_mesh(o.data); bm.free()
static=['body','scope']
tot=0
for o in G:
    T=tree(static if o.name in static else [o.name]); bm=bmesh.new(); bm.from_mesh(o.data); vis=bm.faces.layers.float.new('vis'); dead=[]; q=0
    for f in bm.faces:
        n=f.normal; vs=[v.co for v in f.verts]; a=f.calc_area(); K=int(min(8,2+a/20)); hits=esc=0; full=70
        for i in range(full*(1 if a<30 else 2)):
            r1,r2=random.random(),random.random(); 
            if r1+r2>1:r1,r2=1-r1,1-r2
            if i%3==0: p=(vs[0]+vs[1]+vs[2])/3
            else: p=vs[0]+(vs[1]-vs[0])*r1+(vs[2]-vs[0])*r2
            q=(q+1)%4096; d=rnd[q]
            if d.dot(n)<0:d=-d
            hits+=1
            if T.ray_cast(p+n*.02+d*.002,d,400)[0] is None: esc+=1
            if esc>=3 and hits>=6: break
        f[vis]=esc/hits
        if esc==0 and not (o.name in('body','suppressor') and all(math.hypot(v.x,v.z-ZB)<5.6 for v in vs)): dead.append(f)      # the bore stays closed
    k=len(bm.faces); bmesh.ops.delete(bm,geom=dead,context='FACES'); bm.to_mesh(o.data); tot+=len(bm.faces); print(f'{o.name} {k} -> {len(bm.faces)}  {time.time()-t0:.0f}s',flush=True); bm.free()
print('kept',tot)
for o in G:
    o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(33))
    m=o.modifiers.new('w','WEIGHTED_NORMAL'); m.keep_sharp=True; m.weight=60; m.mode='FACE_AREA_WITH_ANGLE'
    bpy.context.view_layer.objects.active=o
    with bpy.context.temp_override(object=o,active_object=o): bpy.ops.object.modifier_apply(modifier='w')
# ---- UV
def setmode(sel,m):
    bpy.ops.object.select_all(action='DESELECT')
    for o in sel:o.select_set(True)
    bpy.context.view_layer.objects.active=sel[0]; bpy.ops.object.mode_set(mode=m)
for o in G:
    for l in [l.name for l in o.data.uv_layers if l.name!='own']: o.data.uv_layers.remove(o.data.uv_layers[l])
    o.data.uv_layers.new(name='UVMap'); o.data.uv_layers.active=o.data.uv_layers['UVMap']; o.data.uv_layers['UVMap'].active_render=True
isS=lambda o:o.name.startswith('spring')
# parts right before the eye get more texture than the far end
def density(ob,mat,c):
    n=ob.name; y=c.y
    if n in('bolt','boltHandle','turret','scope'): return 1.45
    if n=='body' and mat in('steel','bright'): return 1.4 if y<Y0 else 1.25 if mat=='bright' else .85
    if n=='body' and mat=='alu': return .8
    if n=='magazine': return .8
    if n=='suppressor' and mat=='steel': return 1.1
    if n=='stock' and mat=='paint' and c.z>(545-412)*.3523 and (1045-1750)*.3523<y<(1045-1325)*.3523: return 1.3      # the cheek piece is nearest to the eye
    if n=='body' and mat=='paint': return .84 if y>(1045-60)*.3523 else 1.12 if y<(1045-820)*.3523 else 1
    return 1
Y0=(1045-330)*.3523
isA=lambda o:{i for i,m in enumerate(o.data.materials) if m.name=='paint'}
for atlas in 'AB':
    obs=[]
    for o in G:
        a=isA(o); sel=np.array([(p.material_index in a)==(atlas=='A') for p in o.data.polygons]); 
        o['_t']=1
        if sel.any() and not isS(o): obs.append((o,sel))
    for o,sel in obs:
        o.data.vertices.foreach_set('select',np.zeros(len(o.data.vertices),bool)); o.data.edges.foreach_set('select',np.zeros(len(o.data.edges),bool)); o.data.polygons.foreach_set('select',sel); o.data.update()
    O=[o for o,_ in obs]
    bpy.context.scene.tool_settings.use_uv_select_sync=True
    for ob,sel in obs:
        setmode([ob],'OBJECT'); ob.data.polygons.foreach_set('select',sel); bpy.ops.object.mode_set(mode='EDIT'); bpy.context.tool_settings.mesh_select_mode=(False,False,True)
        bpy.ops.uv.smart_project(angle_limit=math.radians(50),island_margin=0,area_weight=0,correct_aspect=True,scale_to_bounds=False)
        bpy.ops.object.mode_set(mode='OBJECT')
        own=ob.data.uv_layers.get('own')
        if own:
            uvm=ob.data.uv_layers['UVMap']
            for q in ob.data.polygons:
                if sel[q.index]:
                    ll=[own.data[a].uv for a in q.loop_indices]
                    if any(x.length>1e-6 for x in ll):
                        for a,x in zip(q.loop_indices,ll): uvm.data[a].uv=(x[0]*.001+3,x[1]*.001+3)
    print('unwrapped',atlas,time.time()-t0,flush=True)
    # true size for every island, hidden ones small
    for ob,sel in obs:
        bm=bmesh.new(); bm.from_mesh(ob.data); uvl=bm.loops.layers.uv.active; vis=bm.faces.layers.float['vis']; bm.faces.ensure_lookup_table()
        S={i for i in np.nonzero(sel)[0]}; seen=set()
        for i in S:
            if i in seen: continue
            st=[bm.faces[i]]; seen.add(i); isl=[]
            while st:
                f=st.pop(); isl.append(f)
                for l in f.loops:
                    for l2 in l.edge.link_loops:
                        g=l2.face
                        if g.index in seen or g.index not in S or g is f: continue
                        a,b=l[uvl].uv,l.link_loop_next[uvl].uv; c,d=l2[uvl].uv,l2.link_loop_next[uvl].uv
                        if l2.vert==l.vert: c,d=d,c
                        if (a-d).length<1e-6 and (b-c).length<1e-6: seen.add(g.index); st.append(g)
            A3=sum(f.calc_area() for f in isl); Au=0; V=0; mat=ob.data.materials[isl[0].material_index].name
            for f in isl:
                u=[l[uvl].uv for l in f.loops]; Au+=abs((u[1]-u[0]).cross(u[2]-u[0]))/2; V+=f[vis]*f.calc_area()
            V/=max(A3,1e-9); k=math.sqrt(A3/max(Au,1e-12))/1000
            k*=density(ob,mat,isl[0].calc_center_median()); k*= .22 if V<.05 else .45 if V<.12 else .7 if V<.22 else 1
            if mat=='inside': k*=.35
            if ob.name.startswith('cap'): k*=.6
            for f in isl:
                for l in f.loops: l[uvl].uv=l[uvl].uv*k
        bm.to_mesh(ob.data); bm.free()
    for ob,sel in obs: ob.data.polygons.foreach_set('select',sel)
    setmode(O,'EDIT'); bpy.context.tool_settings.mesh_select_mode=(False,False,True)
    bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM',rotate=True,rotate_method='ANY',scale=True,margin_method='FRACTION',margin=.0009,shape_method='CONCAVE' if len(sys.argv)<2 else sys.argv[1])
    bpy.ops.object.mode_set(mode='OBJECT'); print('packed',atlas,time.time()-t0,flush=True)
    if atlas=='B':
        # a strip along the bottom edge: all turns of both springs lie on it
        for ob,sel in obs:
            for q in ob.data.polygons:
                if sel[q.index]:
                    for a in q.loop_indices: u=ob.data.uv_layers['UVMap'].data[a].uv; ob.data.uv_layers['UVMap'].data[a].uv=(u[0]*.9875,.0122+u[1]*.9875)
        for ob in [o for o in G if isS(o)]:
            own=ob.data.uv_layers['own'].data; uvm=ob.data.uv_layers['UVMap'].data
            for a in range(len(own)): u=own[a].uv; uvm[a].uv=(.004+(u[0]-10)*.24,.0018+u[1]*.0088)
    A=0;A3=0
    for ob,sel in obs:
        uv=np.empty(len(ob.data.loops)*2,np.float32); ob.data.uv_layers['UVMap'].data.foreach_get('uv',uv); uv=uv.reshape(-1,3,2)[sel]; e,f=uv[:,1]-uv[:,0],uv[:,2]-uv[:,0]; A+=np.abs(e[:,0]*f[:,1]-e[:,1]*f[:,0]).sum()/2; LO=uv.min((0,1)); HI=uv.max((0,1)); assert LO.min()>-.001 and HI.max()<1.001,(ob.name,LO,HI)
        A3+=sum(p.area for p,s in zip(ob.data.polygons,sel) if s)
    print('fill',atlas,round(float(A),3),'area cm2',A3/100)
bpy.ops.wm.save_as_mainfile(filepath=W+'/prep.blend')
# ---- plain arrays for the painter and the exporter
D={}
for o in bpy.data.objects:
    if o.type!='MESH': continue
    me=o.data; n=len(me.polygons); bm=None
    if any(len(p.vertices)!=3 for p in me.polygons):
        b=bmesh.new(); b.from_mesh(me); bmesh.ops.triangulate(b,faces=b.faces); b.to_mesh(me); b.free(); me.shade_smooth(); n=len(me.polygons)
    co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); vi=np.empty(n*3,np.int32); me.loops.foreach_get('vertex_index',vi)
    nr=np.empty(n*9,np.float32); me.corner_normals.foreach_get('vector',nr); mi=np.empty(n,np.int32); me.polygons.foreach_get('material_index',mi)
    uv=np.zeros(n*6,np.float32); 
    if me.uv_layers: me.uv_layers['UVMap'].data.foreach_get('uv',uv)
    names=np.array([m.name for m in me.materials]); D[o.name+'|p']=co[vi].reshape(n,9); D[o.name+'|n']=nr.reshape(n,9); D[o.name+'|u']=uv.reshape(n,6); D[o.name+'|m']=names[mi]
np.savez(W+'/dump.npz',**D); print('dumped')
