# small modelling kit: everything is built in millimetres, x right, y forward, z up.
# Side-view numbers (u,v) are pixels of the reference side view, so an outline can be read straight off the picture.
import bpy, bmesh, math, numpy as np
from mathutils import Matrix, Vector
K=.3523; U0,V0=1045,545
Y=lambda u:(U0-u)*K
Z=lambda v:(V0-v)*K
ZB=Z(376)          # bore axis
ZS=Z(178)          # scope axis
MATS=['paint','steel','alu','polymer','rubber','bright','inside','glass','cloth']
NODES={}           # node name -> list of finished objects

def mats(ob,name):
    ob.data.materials.clear(); m=bpy.data.materials.get(name) or bpy.data.materials.new(name); ob.data.materials.append(m)
    for p in ob.data.polygons:p.material_index=0
def new(me,name='p'):
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o
def from_np(v,f,name='p'):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(map(float,q)) for q in v],[],[tuple(int(i) for i in q) for q in f]); me.update(); return new(me,name)
def drop(o): bpy.data.objects.remove(o,do_unlink=True)
def ev(o):
    "apply modifiers and transform"
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg); me.transform(o.matrix_world)
    n=new(me,o.name); drop(o); return n
def clean(o,d=1e-4,recalc=True):
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=d); bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=d); 
    if recalc: bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bm.to_mesh(o.data); bm.free(); return o

def fillet(pts,seg=5,scale=1.):
    "polygon [(a,b,radius)] with rounded corners"
    P=[np.array(p[:2],float) for p in pts]; R=[(p[2] if len(p)>2 else 0) for p in pts]; out=[]; n=len(P)
    for i in range(n):
        a,b,c=P[i-1],P[i],P[(i+1)%n]; r=R[i]
        if r<=0: out.append(b); continue
        d1=a-b; d2=c-b; l1,l2=np.linalg.norm(d1),np.linalg.norm(d2); d1/=l1; d2/=l2
        ang=math.acos(np.clip(d1@d2,-1,1))
        if ang>math.pi-.03: out.append(b); continue
        t=min(r/math.tan(ang/2),l1*.49,l2*.49); r=t*math.tan(ang/2)
        bis=(d1+d2); bis/=np.linalg.norm(bis); cc=b+bis*(r/math.sin(ang/2))
        p1,p2=b+d1*t-cc,b+d2*t-cc; th=math.acos(np.clip(p1@p2/(r*r),-1,1)); k=max(1,round(seg*th/(math.pi/2)))
        for j in range(k+1):
            s=j/k; q=(p1*math.sin((1-s)*th)+p2*math.sin(s*th))/math.sin(th) if th>1e-4 else p1
            out.append(cc+q)
    return np.array(out)*scale
def uv(pts): return [(Y(p[0]),Z(p[1]),*(p[2:])) for p in pts]

def slab(outer,h0,h1,holes=(),bev=.6,seg=1,axis='x',mat='paint',cs=5):
    """flat outline with thickness and rounded edges. axis x: outline is (y,z); axis y: outline is (x,z); axis z: outline is (x,y)"""
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'
    for pl in [outer,*holes]:
        pl=fillet(pl,cs); s=cu.splines.new('POLY'); s.points.add(len(pl)-1); s.use_cyclic_u=True
        s.points.foreach_set('co',np.c_[pl,np.zeros(len(pl)),np.ones(len(pl))].astype(np.float32).ravel())
    h0,h1=min(h0,h1),max(h0,h1); H=h1-h0; bev=min(bev,H*.49); cu.extrude=H/2-bev; cu.bevel_depth=bev; cu.bevel_resolution=seg-1; cu.offset=-bev
    o=bpy.data.objects.new('slab',cu); bpy.context.collection.objects.link(o)
    m=(h0+h1)/2
    M={'x':Matrix(((0,0,1,m),(1,0,0,0),(0,1,0,0),(0,0,0,1))),'y':Matrix(((1,0,0,0),(0,0,-1,m),(0,1,0,0),(0,0,0,1))),'z':Matrix(((1,0,0,0),(0,1,0,0),(0,0,1,m),(0,0,0,1)))}[axis]
    o.matrix_world=M; o=clean(ev(o)); mats(o,mat); return o
def side(pts,x0,x1,holes=(),**k): return slab(uv(pts),x0,x1,[uv(h) for h in holes],axis='x',**k)

def box(x0,x1,y0,y1,z0,z1,mat='paint',bev=0,seg=1):
    x0,x1=sorted((x0,x1));z0,z1=sorted((z0,z1))
    if bev: return slab([(x0,z0,bev),(x1,z0,bev),(x1,z1,bev),(x0,z1,bev)],y0,y1,bev=bev,seg=seg,axis='y',mat=mat,cs=max(1,seg))
    return slab([(x0,z0),(x1,z0),(x1,z1),(x0,z1)],y0,y1,bev=0,axis='y',mat=mat)

def lathe(prof,n=48,at=(0,0,0),axis='y',mat='steel',mod=None,shear=0.,close=False,cap=True,face=None):
    """prof [(t,r)] turned round an axis through `at`. mod(theta,t,r)->r. shear: thread pitch"""
    prof=[tuple(p) for p in prof]; V=[];F=[]; m=len(prof); idx=[]
    for (t,r) in prof:
        if r<=1e-6: idx.append([len(V)]*n); V.append((0,t,0))
        else:
            row=[]
            for j in range(n):
                th=2*math.pi*j/n; rr=mod(th,t,r) if mod else r; row.append(len(V)); V.append((rr*math.cos(th),t+shear*j/n,rr*math.sin(th)))
            idx.append(row)
    seq=list(range(m-1))+([m-1] if close else [])
    for i in seq:
        a,b=idx[i],idx[(i+1)%m]
        for j in range(n):
            k=(j+1)%n; q=[a[j],a[k],b[k],b[j]]; q=[x for x,y in zip(q,q[1:]+q[:1]) if x!=y]
            if len(q)>=3:F.append(q)
    if cap and not close:
        for row in (idx[0],idx[-1]):
            if len(set(row))>1:F.append(list(row))
    o=from_np(V,F); M={'y':Matrix(),'z':Matrix.Rotation(math.pi/2,4,'X'),'x':Matrix.Rotation(-math.pi/2,4,'Z')}[axis]   # local +y goes to axis
    open_=not close and not cap and not (prof[0][1]<=1e-6 and prof[-1][1]<=1e-6)
    if open_:
        # an open shell: keep the direction of the profile, turned so that its widest ring looks outwards (face=-1: inwards; 't+' / 't-': along the axis)
        me=o.data; me.update(); R=max(r for _,r in prof); acc=0
        for q in me.polygons:
            c=q.center; r=math.hypot(c.x,c.z)
            if isinstance(face,str): acc+=q.normal.y*q.area*(1 if face=='t+' else -1)
            elif r>R*.93: acc+=(q.normal.x*c.x+q.normal.z*c.z)/r*q.area
        if acc*(face if isinstance(face,int) else 1)<0: me.flip_normals()
    o.data.transform(Matrix.Translation(at)@M); clean(o,recalc=not open_); mats(o,mat); return o
def ring_prof(prof): return prof

def sweep(path,r,n=8,mat='steel',closed=False,caps=True):
    P=np.array(path,float); m=len(P); r=np.broadcast_to(np.asarray(r,float),(m,)); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    a=np.array([0,0,1.]) if abs(T[0][2])<.9 else np.array([1.,0,0]); N=np.cross(T[0],a); N/=np.linalg.norm(N); V=[];F=[]
    for i in range(m):
        N=N-T[i]*(N@T[i]); N/=np.linalg.norm(N); B=np.cross(T[i],N)
        for j in range(n):
            t=2*math.pi*j/n; V.append(P[i]+r[i]*(math.cos(t)*N+math.sin(t)*B))
    for i in range(m-1):
        for j in range(n): k=(j+1)%n; F.append((i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j))
    if caps:F+= [tuple(range(n))[::-1],tuple((m-1)*n+j for j in range(n))]
    o=from_np(V,F); clean(o); mats(o,mat); return o
def smooth_path(pts,k=6):
    P=np.array(pts,float); P=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); out=[]
    for i in range(1,len(P)-2):
        for s in np.linspace(0,1,k,endpoint=False):
            a,b,c,d=P[i-1:i+3]; out.append(.5*((2*b)+(-a+c)*s+(2*a-5*b+4*c-d)*s*s+(-a+3*b-3*c+d)*s**3))
    out.append(P[-2]); return np.array(out)
def loft(rings,mat='paint',cap=True):
    n=len(rings[0]); V=np.vstack(rings); F=[]
    for i in range(len(rings)-1):
        for j in range(n): k=(j+1)%n; F.append((i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j))
    if cap:F+=[tuple(range(n)),tuple((len(rings)-1)*n+j for j in range(n))]
    o=from_np(V,F); clean(o); mats(o,mat); return o

def join(obs):
    obs=[o for o in obs if o]; 
    if len(obs)==1:return obs[0]
    with bpy.context.temp_override(active_object=obs[0],selected_editable_objects=obs,selected_objects=obs): bpy.ops.object.join()
    return obs[0]
def manifold(o):
    bm=bmesh.new(); bm.from_mesh(o.data); ok=all(e.is_manifold for e in bm.edges); v=bm.calc_volume(signed=True); bm.free(); return ok,v
def boolean(a,tools,op='DIFFERENCE',keep=False,solver=None):
    if not isinstance(tools,(list,tuple)):tools=[tools]
    for t in tools:
        t.data.materials.clear()
        for m in a.data.materials:t.data.materials.append(m)
        ka,va=manifold(a); kt,vt=manifold(t)
        if va<0:a.data.flip_normals()
        if vt<0:t.data.flip_normals()
        best=None
        for sv in ([solver] if solver else ['MANIFOLD','EXACT','FLOAT'] if ka and kt else ['EXACT','FLOAT']):
            c=dup(a); m=c.modifiers.new('b','BOOLEAN'); m.object=t; m.operation=op; m.solver=sv; c=ev(c); k,v=manifold(c)
            good=v>1e-6 and (v>=max(abs(va),0)*.999 if op=='UNION' else v<=abs(va)*1.001)
            if good and op=='UNION':
                bb=lambda o:np.array([v.co[:] for v in o.data.vertices]); A,T_,C=bb(a),bb(t),bb(c); lo=np.minimum(A.min(0),T_.min(0)); hi=np.maximum(A.max(0),T_.max(0))
                good=np.abs(C.min(0)-lo).max()<.05 and np.abs(C.max(0)-hi).max()<.05 and v>=max(abs(va),abs(vt))*.999
                if good: # every piece must still be there: the added volume must be plausible
                    from mathutils.bvhtree import BVHTree
                    bm=bmesh.new(); bm.from_mesh(c.data); tr=BVHTree.FromBMesh(bm); bm.free()
                    good=np.mean([ (tr.find_nearest(p.co)[3] or 0)<.02 or tr.ray_cast(p.co,Vector((.123,.456,.88)))[0] is not None for p in t.data.vertices])>.97
            if good and (k or sv!='MANIFOLD'): best=c; break
            drop(c)
        if best is None: print('!!! boolean failed',op,ka,kt,va,vt); best=dup(a)
        drop(a); a=clean(best)
        if not keep: drop(t)
    return a
def cut(a,*t,**k): return boolean(a,list(t),'DIFFERENCE',**k)
def add(a,*t,**k): return boolean(a,list(t),'UNION',**k)
def both(a,*t,**k): return boolean(a,list(t),'INTERSECT',**k)
def dup(o): n=new(o.data.copy()); n.matrix_world=o.matrix_world.copy(); return n
def move(o,x=0,y=0,z=0): o.data.transform(Matrix.Translation((x,y,z))); return o
def rot(o,deg,axis,at=(0,0,0)): o.data.transform(Matrix.Translation(at)@Matrix.Rotation(math.radians(deg),4,axis)@Matrix.Translation(-Vector(at))); return o
def mirror(o):
    n=dup(o); n.data.transform(Matrix.Scale(-1,4,(1,0,0))); clean(n); return n
def bevel(o,w=.5,seg=2,ang=35):
    m=o.modifiers.new('v','BEVEL'); m.width=w; m.segments=seg; m.limit_method='ANGLE'; m.angle_limit=math.radians(ang); m.use_clamp_overlap=True; return ev(o)
def put(node,*obs):
    for o in obs: NODES.setdefault(node,[]).append(o)

def screw(u,v,x,r=3.6,s=-1,mat='steel',h=1.6,hexr=None,collar=0):
    "button screw with a hex socket on the left (s=-1) or right side; x is the surface it sits on"
    hexr=hexr or r*.48; at=(x,Y(u),Z(v)); ax='x'
    if s<0: P=lambda q:[(-t,rr) for t,rr in q]
    else: P=lambda q:q
    b=lathe(P([(-1.5,r),(h*.45,r),(h*.8,r*.93),(h,r*.8),(h,hexr*1.08),(h-.25,hexr)]),28,at,ax,mat,cap=False)
    s2=lathe(P([(h-.25,hexr),(h-1.7,hexr*.98),(h-1.75,0)]),6,at,ax,mat,cap=False,face=-1)
    out=[b,s2]
    if collar: out.append(lathe(P([(-1.5,r+collar),(.25,r+collar),(.55,r+collar*.7),(.55,r+.35),(-.6,r+.2),(-.6,0)]),32,at,ax,mat,cap=False))
    return join(out)
def scallop(n,d,sharp=2.2):
    return lambda th,t,r: r-d*max(0,math.cos(n*th))**sharp

def set_uv(o,f):
    "own texture layout, kept by prep.py: f(face, vertex index, co) -> (u,v) in mm, or None"
    me=o.data; l=me.uv_layers.new(name='own')
    for q in me.polygons:
        for li in q.loop_indices: l.data[li].uv=f(q,me.loops[li].vertex_index,me.vertices[me.loops[li].vertex_index].co)
    return o
def coil(path,r,n=8,turn=16,mat='bright',tag=4):
    """round wire along a path of equal steps. All turns share one strip of texture: u runs over `tag` turns, v round the wire (units: turns, turns+10 as a mark)"""
    P=np.array(path,float); m=len(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.cross(T[0],[0,0,1.]); N/=np.linalg.norm(N); V=[];F=[]
    for i in range(m):
        N=N-T[i]*(N@T[i]); N/=np.linalg.norm(N); B=np.cross(T[i],N)
        for j in range(n): a=2*math.pi*j/n; V.append(P[i]+r*(math.cos(a)*N+math.sin(a)*B))
    for i in range(m-1):
        for j in range(n): k=(j+1)%n; F.append((i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j))
    F+=[tuple(range(n))[::-1],tuple((m-1)*n+j for j in range(n))]
    o=from_np(V,F); me=o.data; l=me.uv_layers.new(name='own')
    for q in me.polygons:
        ii=[me.loops[a].vertex_index for a in q.loop_indices]; i0=min(i//n for i in ii); w=any(i%n==n-1 for i in ii) and any(i%n==0 for i in ii)
        for a,i in zip(q.loop_indices,ii): l.data[a].uv=(((i0%(turn*tag))+(i//n-i0))/(turn*tag)+10,((i%n) or (n if w else 0))/n) if len(ii)==4 else (10+.001*(i%n%3),.5+.001*(i%n))
    if manifold(o)[1]<0: me.flip_normals()
    mats(o,mat); return o
def thread(t0,t1,p,ro,ri,n=48,at=(0,0,0),mat='bright',inner=False):
    "true V thread round the y axis: one groove that winds, runs out at both ends"
    fr=[(0.,0.),(.45,1.),(.55,1.)]; m=int(math.ceil((t1-t0)/p))+2; rows=[]
    for i in range(m+1):
        for a,h in fr: rows.append((t0+(i-1+a)*p,h))
    V=[];U=[]; R=len(rows)
    for t,h in rows:
        for j in range(n+1):
            q=t+p*j/n; c=min(max(q,t0),t1); s=lambda x:max(0,min(1,x)); f=s((c-t0)/(.9*p))*s((t1-c)/(.5*p)); r=ri+(ro-ri)*h*f; w=2*math.pi*j/n; V.append((r*math.cos(w),c,r*math.sin(w))); U.append((ro*w,q*1.55))
    F=[]
    for i in range(R-1):
        for j in range(n):
            q=[i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j]
            if max(V[k][1] for k in q)-min(V[k][1] for k in q)<1e-6 and (abs(V[q[0]][1]-t0)<1e-6 or abs(V[q[0]][1]-t1)<1e-6): continue
            F.append(q)
    o=from_np(V,F); me=o.data; l=me.uv_layers.new(name='own')
    for q in me.polygons:
        for a in q.loop_indices: l.data[a].uv=U[me.loops[a].vertex_index]
    me.update(); acc=sum((q.normal.x*q.center.x+q.normal.z*q.center.z)*q.area for q in me.polygons)
    if (acc<0)!=inner: me.flip_normals()
    me.transform(Matrix.Translation(at)); clean(o,recalc=False); mats(o,mat); return o
def knurl(prof,t0,t1,n,h,mat='steel'):
    "diamond knurling as real little pyramids round the y axis; prof [(t,r)] is the base shape"
    tt=[p[0] for p in prof]; rr=[p[1] for p in prof]; R=lambda t:float(np.interp(t,tt,rr)); dl=2*math.pi/n; step=R((t0+t1)/2)*dl/2; m=max(2,round((t1-t0)/step)); T=np.linspace(t0,t1,m+1); V=[];F=[]
    for i,t in enumerate(T):
        for j in range(n): a=(j+.5*(i%2))*dl; V.append((R(t)*math.cos(a),t,R(t)*math.sin(a)))
    low=lambda i,j:i*n+j%n
    for i in range(m+1):
        for j in range(n):
            a=(j+.5*(i%2)+.5)*dl; k=1 if 0<i<m else .0; r=R(T[i])+h*k; c=len(V); V.append((r*math.cos(a),T[i],r*math.sin(a))); jj=j+(i%2)
            L,G=low(i,j),low(i,j+1); 
            if i<m: up=low(i+1,jj); F+=[(L,c,up),(c,G,up)]
            if i>0: dn=low(i-1,jj); F+=[(c,L,dn),(G,c,dn)]
    o=from_np(V,F); me=o.data; me.update()
    if sum(q.normal.x*q.center.x+q.normal.z*q.center.z for q in me.polygons)<0: me.flip_normals()
    mats(o,mat); return o
