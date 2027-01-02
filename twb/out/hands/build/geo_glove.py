"""Step 1: source gloves -> game mesh. The hand shape is Karnaval's glove, made smooth and dense (extra loops at the finger joints), with fresh uvs without stretch;
knuckle shell, finger pads, wrist band, strap, slit with rolled edge, palm patch, pull loop and side label are new pieces built to the storyboard picture (ref-gear).
Writes work/glove_{R,L}.npz in hand space, metres, right-handed shape for both. Q holds for every corner the flat pattern coordinates (metres) of the sewn pieces."""
import sys;sys.path.insert(0,__file__.rsplit('/',1)[0])
import bpy,bmesh,numpy as np,rig
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from src_glove import load
W=__file__.rsplit('/',2)[0]+'/work/'
sst=lambda x:(lambda x:x*x*(3-2*x))(np.clip(x,0,1))
ref=lambda pts:np.array([((x-1421)/58.6,1.5+(1045-y)/47.5) for x,y in pts])*.01      # pixel of the back of the glove in ref-gear (crop 1060,860 x3) -> hand space x,y in metres
SHELL=ref([(1224,655),(1232,612),(1262,583),(1300,573),(1342,580),(1375,562),(1408,556),(1442,567),(1462,580),(1500,578),(1535,592),(1562,612),(1602,622),(1640,645),(1660,682),(1655,735),(1632,768),(1590,778),(1530,770),(1450,755),(1360,738),(1290,715),(1245,688)])
OVALS=[(-.0338,.1325),(-.0080,.1395),(.0172,.1365),(.0400,.1262)]
LOBES=ref([(1292,625),(1400,612),(1503,640),(1603,682)])
def vnorm(P,fs):
    n=np.zeros_like(P);T=np.array([(f[0],f[k],f[k+1]) for f in fs for k in range(1,len(f)-1)]) if not isinstance(fs,np.ndarray) else fs;q=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    for k in range(3): np.add.at(n,T[:,k],q)
    return n/(np.linalg.norm(n,axis=1)[:,None]+1e-15)
def tri(fs,us):
    T=[];V=[]
    for f,u in zip(fs,us):
        for k in range(1,len(f)-1): T.append((f[0],f[k],f[k+1]));V.append((u[0],u[k],u[k+1]))
    return np.array(T,int),np.array(V,float)
def grid(P,uv,flip=False,closed=False):
    a,b=P.shape[:2];F=[];U=[]
    for i in range(a-1):
        for j in range(b if closed else b-1):
            k=(j+1)%b;q=[(i,j),(i,k),(i+1,k),(i+1,j)];w=[(i,j),(i,j+1),(i+1,j+1),(i+1,j)]
            if flip: q=q[::-1];w=w[::-1]
            F.append([x*b+y for x,y in q]);U.append([uv[x,y] for x,y in w])
    return P.reshape(-1,3),F,U
def spline(p,n=8):
    from uvt import spline as s;return s(p,n,True)
def body(g):
    """dense smooth quads with seams, uvs in metres"""
    me=bpy.data.meshes.new('t');me.from_pydata(g['P'].tolist(),[],g['F'].tolist());uv=me.uv_layers.new(name='u');uv.data.foreach_set('uv',np.asarray(g['U']).ravel().astype('f'))
    bm=bmesh.new();bm.from_mesh(me);l=bm.loops.layers.uv.active
    for e in bm.edges:          # borders of the author's uv pieces stay the seams
        if len(e.link_loops)==2:
            a,b=e.link_loops;c,d=b.link_loop_next,a.link_loop_next
            if (a[l].uv-c[l].uv).length>1e-4 or (b[l].uv-d[l].uv).length>1e-4: e.seam=True
        else: e.seam=True
    bmesh.ops.join_triangles(bm,faces=bm.faces,angle_face_threshold=.6,angle_shape_threshold=.7,cmp_seam=True)
    # the folded triangles in the thumb web: relax them
    wb=np.array([-.046,.087,-.018]);vs=[v for v in bm.verts if (np.array(v.co)-wb)@(np.array(v.co)-wb)<.017**2]
    for _ in range(14): bmesh.ops.smooth_vert(bm,verts=vs,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.to_mesh(me);bm.free();o=bpy.data.objects.new('t',me);bpy.context.scene.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
    def sub(keep):
        n=len(o.data.vertices);P0=np.empty(n*3,'f');o.data.vertices.foreach_get('co',P0);P0=P0.reshape(-1,3).astype(float);Q=P0.copy();m=o.modifiers.new('s','SUBSURF');m.levels=1;m.uv_smooth='PRESERVE_CORNERS';m.boundary_smooth='PRESERVE_CORNERS'
        for _ in range(4):
            o.data.vertices.foreach_set('co',Q.ravel().astype('f'));o.data.update();d=bpy.context.evaluated_depsgraph_get();d.update();e=o.evaluated_get(d).to_mesh();c=np.empty(len(e.vertices)*3,'f');e.vertices.foreach_get('co',c);Q+=(P0-c.reshape(-1,3)[:n])*keep
        bpy.ops.object.modifier_apply(modifier='s')
    sub(.7)
    # extra loops round every finger joint
    bm=bmesh.new();bm.from_mesh(o.data);bm.verts.ensure_lookup_table();P=np.array([v.co[:] for v in bm.verts]);E=[]
    for f,q in rig.J.items():
        for i in (1,2):
            d1=rig.nrm(q[i]-q[i-1]);d2=rig.nrm(q[i+1]-q[i]);d=rig.nrm(d1+d2)
            for e in bm.edges:
                a,b=P[e.verts[0].index],P[e.verts[1].index];m=(a+b)/2-q[i];t=(b-a);tl=np.linalg.norm(t)
                if tl>.0021 and abs(t@d)/tl>.75 and abs(m@d)<.0098 and np.linalg.norm(m-d*(m@d))<.0175: E.append(e)
    bmesh.ops.subdivide_edges(bm,edges=list(set(E)),cuts=1,smooth=.25,use_grid_fill=True);bm.to_mesh(o.data);bm.free()
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.unwrap(method='MINIMUM_STRETCH',iterations=40,margin=.002,correct_aspect=False);bpy.ops.object.mode_set(mode='OBJECT')
    sub(.55);me=o.data;P=np.empty(len(me.vertices)*3,'f');me.vertices.foreach_get('co',P);P=P.reshape(-1,3).astype(float);ul=me.uv_layers[0].data
    fs=[list(p.vertices) for p in me.polygons];us=[[tuple(ul[l].uv) for l in p.loop_indices] for p in me.polygons];bpy.data.objects.remove(o);return P,fs,us
def islands(fs,us):
    """uv pieces: label per face"""
    ed={};lab=-np.ones(len(fs),int);adj=[[] for _ in fs]
    for i,(f,u) in enumerate(zip(fs,us)):
        n=len(f)
        for k in range(n):
            a=(f[k],round(u[k][0],5),round(u[k][1],5));b=(f[(k+1)%n],round(u[(k+1)%n][0],5),round(u[(k+1)%n][1],5));e=tuple(sorted((a,b)))
            if e in ed: j=ed[e];adj[i].append(j);adj[j].append(i)
            else: ed[e]=i
    c=0
    for i in range(len(fs)):
        if lab[i]>=0: continue
        st=[i];lab[i]=c
        while st:
            x=st.pop()
            for y in adj[x]:
                if lab[y]<0: lab[y]=c;st.append(y)
        c+=1
    return lab
def folds(P,N):
    """soft folds that are part of the shape: cloth above the strap, creases on the inside of the finger joints, wrinkles on the thumb"""
    D=np.zeros(len(P))
    x,y,z=P.T*100;dors=sst((N[:,2]+.15)/.5)
    # three or four bunched folds over the back of the wrist, deepest on the little finger side
    for y0,a,sl,x0,wx,w in ((2.35,1.25,.10,1.3,3.4,.26),(3.05,1.35,.16,1.9,3.0,.27),(3.75,1.05,.05,.4,2.8,.28),(4.45,.7,.20,2.2,2.4,.28)):
        t=(y-(y0+sl*(x-x0)+.10*np.sin(x*1.3+y0*5)))/w;D+=1.75*dors*a*np.exp(-((x-x0)/wx)**4)*(np.exp(-t*t)-.55*np.exp(-((t+1.75)/.8)**2))*.001
    for f,q in rig.J.items():
        th=f=='thumb'
        for i in (1,2):
            m=rig.REST[rig.BI[f+str(i+1)]];dn=rig.nrm(rig.nrm(q[i]-q[i-1])+rig.nrm(q[i+1]-q[i]));d=P-q[i];s=d@dn*1000;zz=m[:3,2]-dn*(m[:3,2]@dn);zz/=np.linalg.norm(zz);u=d@zz;v=d@np.cross(dn,zz);r=np.hypot(u,v);near=(r<.0165)&(np.abs(s)<14);ph=np.abs(np.degrees(np.arctan2(v,-u)));pal=1-sst((ph-52)/42)
            am=(.80 if i==1 else .62)*(1 if not th else .8);per=(4.6 if i==1 else 4.0)
            t=s+1.0*np.cos(np.radians(ph))-.6;env=np.exp(-(t/(5.6 if i==1 else 4.4))**4);c=.5+.5*np.cos(2*np.pi*t/per);D+=np.where(near,pal*env*am*(-(1-c)**2.2*.75+c*.35)*.001,0)     # valleys at half periods, so one full roll sits in the middle
            bk=1-sst((180-ph-40)/45);D+=np.where(near,bk*np.exp(-(s/7.5)**2)*.0007,0)       # the joint itself is thicker than the bones next to it
    return D
def wrist_shape(src):
    P=src['strap']['P'];F=src['strap']['F'];c=np.array([.0035,-.0052]);b=BVHTree.FromPolygons([Vector(p) for p in P],F.tolist());th=np.linspace(0,2*np.pi,96,endpoint=False);R=[]
    for t in th:
        d=Vector((np.cos(t),0,np.sin(t)));best=[]
        for y in (.002,.005,.008): y=y+.11*(np.cos(t)*.033);h=b.ray_cast(Vector((c[0],y,c[1]))+d*.09,-d);best.append(.09-h[3] if h[0] else np.nan)
        R.append(np.nanmean(best))
    f=np.fft.rfft(np.array(R));f[5:]=0;co=f[:5]/96
    return (lambda t:(co[0].real+2*sum((co[i]*np.exp(1j*i*np.asarray(t))).real for i in range(1,5)))-.0022),c
SLITA=np.radians(150)
def build(src,side):
    rng=np.random.default_rng(3 if side=='R' else 8);rad,c=wrist_shape(src);parts=[]
    def surf(t,y,off): r=rad(t)+off+np.clip((y-.004)*.10,-.0005,.004);x=c[0]+np.cos(t)*r;z=c[1]+np.sin(t)*r;return np.stack([x,y+.10*x,z],-1)
    P,fs,us=body(src['glove']);N=vnorm(P,fs)
    tk=sst((-P[:,0]-.040)/.016)*sst((P[:,1]-.040)/.02)*(P[:,1]<.135)*sst((-P[:,2]-.006)/.01);P=P+N*np.maximum(.0014*sst((P[:,1]-.108)/.026),.0021*tk)[:,None]      # padded winter fingers
    N=vnorm(P,fs);FD=folds(P,N);P=P+N*FD[:,None]
    keep=[i for i,f in enumerate(fs) if (P[f][:,1]-.10*P[f][:,0]).max()>.0085];fs=[fs[i] for i in keep];us=[us[i] for i in keep];bv=BVHTree.FromPolygons([Vector(p) for p in P],fs)
    def onglove(p,off=0.): h=bv.find_nearest(Vector(p));return np.array(h[0])+np.array(h[1])*off,np.array(h[1])
    # --- slit: a drop shaped opening at the thumb side of the back, 24 mm long, wide at the top, closed by the strap below
    L_=[(0,.0345),(.0021,.0341),(.0036,.0328),(.0043,.0307),(.0041,.0280),(.0034,.0245),(.0027,.0205),(.0022,.0160),(.0019,.0105)];LL=[(-a,b) for a,b in L_[1:]][::-1]+L_;LL=np.array(LL)
    from uvt import spline as sp;LL=sp(LL,4);slit=np.array([onglove(surf(np.array(SLITA+w/.033),np.array(yy),0.))[0] for w,yy in LL])
    for _ in range(14): slit[1:-1]=(slit[:-2]+2*slit[1:-1]+slit[2:])/4
    # flat coordinates round the slit, to cut the hole and to lay the edge
    o0=slit.mean(0);ny=onglove(o0)[1];ay=np.array([0,1.,0]);ay=rig.nrm(ay-ny*(ay@ny));ax=np.cross(ay,ny);flat=lambda p:np.stack([(p-o0)@ax,(p-o0)@ay],-1);pl=flat(slit)
    from uvt import polydist
    fc=np.array([P[f].mean(0) for f in fs]);fl=flat(fc);near=np.linalg.norm(fc-o0,axis=1)<.022;dd,_=polydist(fl[:,0],fl[:,1],pl,True);cut=near&(dd>.0002)
    P2=P.copy();vs=np.unique(np.concatenate([fs[i] for i in np.where(near)[0]]));dv,_=polydist(flat(P[vs])[:,0],flat(P[vs])[:,1],pl,True);inn=np.unique(np.concatenate([fs[i] for i in np.where(cut)[0]]));rim=np.setdiff1d(np.intersect1d(inn,np.unique(np.concatenate([fs[i] for i in np.where(~cut&near)[0]]))),[])
    for v in rim:
        q=flat(P[v]);k=np.argmin(np.linalg.norm(pl-q,axis=1))
        if np.linalg.norm(pl[k]-q)<.0035: P2[v]=slit[k]
    P=P2;fs=[f for f,z in zip(fs,cut) if not z];us=[u for u,z in zip(us,cut) if not z]
    e=np.exp(-(np.abs(np.where(np.arange(len(P))>=0,0,0)))**2)     # (kept for clarity) the cloth rises a little to the edge
    parts.append(['glove',P,fs,us,None])
    tb=[];n=len(slit)
    for i,p in enumerate(slit):
        d=slit[min(i+1,n-1)]-slit[max(i-1,0)];d/=np.linalg.norm(d);nn=onglove(p)[1];s=np.cross(d,nn);s/=np.linalg.norm(s);nn=np.cross(s,d);r=.00165*(1+.04*np.sin(i*.9))
        tb.append([p+nn*.0006+(np.cos(a)*s*1.05+np.sin(a)*nn*.92)*r for a in np.linspace(0,2*np.pi,13)[:-1]])
    Ls=np.r_[0,np.cumsum(np.linalg.norm(np.diff(slit,axis=0),axis=1))];S,T=np.meshgrid(Ls,np.linspace(0,.0104,13),indexing='ij');q=np.stack([S,T],-1);p,f,u=grid(np.array(tb),q,flip=True,closed=True);parts.append(['pipe',p,f,u,u])
    # --- band: soft hook-and-loop cloth round the wrist
    n=112;th=np.linspace(0,2*np.pi,n,endpoint=False);prof=[(.0150,-.0032),(.0147,-.0014),(.0140,-.0003),(.0125,.0002),(.010,.0003),(.006,.0001),(.002,.0),(-.002,.0),(-.006,.0),(-.0098,.0002),(-.0118,.0003),(-.0132,-.0001),(-.0139,-.0009),(-.0138,-.0019),(-.0125,-.0025),(-.006,-.0028),(.002,-.003)];w1,w2=rng.uniform(0,6.28,2);G=[]
    for y,o in prof: wob=.0006*np.sin(3*th+w1)+.0004*np.sin(7*th+w2);G.append(surf(th,np.full(n,y)+wob*(y<0)*1.2,np.full(n,o)+wob*.6))
    G=np.array(G);push=np.zeros(n)
    for j in range(n):
        for i in range(2,8):
            ay_=G[i,j]*[0,1,0]+[c[0],0,c[1]];d=G[i,j]-ay_;r=np.linalg.norm(d);d/=r;h=bv.ray_cast(Vector(ay_),Vector(d))
            if h[0]: push[j]=max(push[j],h[3]+.0013-r)
    push=np.maximum(push,np.maximum(np.roll(push,1),np.roll(push,-1)))
    for _ in range(4): push=(np.roll(push,1)+2*push+np.roll(push,-1))/4
    for i in range(len(prof)): fall=1 if i<7 else max(0,1-(i-6)/5);ay_=G[i]*[0,1,0]+[c[0],0,c[1]];d=G[i]-ay_;d/=np.linalg.norm(d,axis=1)[:,None];G[i]+=d*(push*fall)[:,None]
    pushf=lambda a:np.interp(np.mod(a,2*np.pi),np.r_[th,2*np.pi],np.r_[push,push[0]]);ln=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.array(prof),axis=0),axis=1))]
    S,T=np.meshgrid(np.linspace(0,.220,n+1),ln,indexing='xy');q=np.stack([S,T],-1);p,f,u=grid(G,q,closed=True);parts.append(['band',p,f,u,u])
    def strap(name,a0,a1,wd,y0,rc0,rc1,ns,off=.0008,th_=.0016,lift=0.,tilt=0.):
        L=abs(a1-a0)*.0345;s=np.linspace(0,1,ns);s=.5-.5*np.cos(np.pi*s)*.9-.05*np.cos(np.pi*s);tt=np.array([-1.,-1.,-.95,-.84,-.6,-.2,.2,.6,.84,.95,1.,1.]);hh=np.array([0,.5,.9,1.08,1,1,1,1,1.08,.9,.5,0.]);Q=np.zeros((ns,12,3));q=np.zeros((ns,12,2))
        for i,si in enumerate(s):
            x=si*L;h=wd/2
            for rc,dst in ((rc0,x),(rc1,L-x)):
                if dst<rc: h=min(h,wd/2-rc+np.sqrt(max(rc*rc-(rc-dst)**2,0)))
            h=max(h,wd*.12);e=max(0,min(1,min(x,L-x)/.0009))**.5
            for j,(t,z) in enumerate(zip(tt,hh)):
                a=a0+(a1-a0)*si;zz=off+th_*z*e+lift*si**3*(1+.5*t*t)-(.0024 if j in(0,11) or i in(0,ns-1) else 0);yy=y0+t*h+tilt*(si-.5);Q[i,j]=surf(np.array(a),np.array(yy),zz+pushf(a)*np.clip(.5+yy/.012,0,1));q[i,j]=(x,t*h*(1 if 0<j<11 else 1.05))
        p,f,u=grid(Q,q,flip=a1<a0);parts.append([name,p,f,u,u])
    strap('tab',np.radians(163),np.radians(52),.0212,.0004,.004,.0102,52,lift=.0013,tilt=.0015)
    strap('patch',np.radians(-38),np.radians(-100),.0232,-.0002,.004,.004,24,off=.0006,th_=.0015,lift=.0004)
    a=np.radians(-80);ww=.0062/.033;Q=np.zeros((16,7,3));q=np.zeros((16,7,2))
    for i,si in enumerate(np.linspace(0,1,16)):
        ang=si*np.pi;y=-.0112-.0078*np.sin(ang);o=.00095*np.cos(ang)+.0012
        for j,t in enumerate(np.linspace(-1,1,7)): Q[i,j]=surf(np.array(a+ww*t),np.array(y),o+.0002*(1-t*t));q[i,j]=(si*.024,t*.0062)
    def tape(name,Q,q,flip,th_=.00055):
        p,f,u=grid(Q,q,flip=flip);n0=len(p);nn=vnorm(p,f);a_,b_=Q.shape[:2];pt=[tuple(x) for x in q.reshape(-1,2)];ff=f+[[x+n0 for x in r_[::-1]] for r_ in f];uu=u+[r_[::-1] for r_ in u];B=[(i*b_+j,(i+1)*b_+j) for j in (0,b_-1) for i in range(a_-1)]+[(j,j+1) for j in range(b_-1)]+[((a_-1)*b_+j,(a_-1)*b_+j+1) for j in range(b_-1)]
        for x,y in B: w=[x,y,y+n0,x+n0];v=[pt[x],pt[y],pt[y],pt[x]];ff+=[w,w[::-1]];uu+=[v,v[::-1]]
        parts.append([name,np.r_[p+nn*th_,p-nn*th_],ff,uu,uu])
    tape('loop',Q,q,True)
    # small ribbed label in the seam at the little finger side; no writing on it
    Q=np.zeros((8,5,3));q=np.zeros((8,5,2));e0,_=onglove(np.array([.060,.021,-.006]));e1,_=onglove(np.array([.060,.043,-.006]));out_=rig.nrm(np.array([1.,-.08,.22]))
    for i,si in enumerate(np.linspace(0,1,8)):
        for j,t in enumerate(np.linspace(0,1,5)): Q[i,j]=e0+(e1-e0)*si+out_*(-.0025+.0078*t)+np.array([0,0,1])*(.0009*t*t*np.sin(si*4)-.0014*t*t);q[i,j]=(si*.021,t*.0078)
    tape('label',Q,q,True,.0005)
    # --- knuckle shell: closed outline from the picture, four domes
    ol=spline(SHELL,6);Lc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[ol,ol[:1]],axis=0),axis=1))];m=108;t=np.linspace(0,Lc[-1],m,endpoint=False);ol=np.stack([np.interp(t,Lc,np.r_[ol[:,k],ol[0,k]]) for k in (0,1)],1);cen=ol.mean(0)
    from uvt import polydist as pd;from mathutils.geometry import delaunay_2d_cdt
    bx=np.array([(x,y) for x in np.linspace(-.030,.041,15) for y in np.linspace(.070,.112,10)]);bz=np.array([bv.ray_cast(Vector((x,y,.08)),Vector((0,0,-1)))[0][2] for x,y in bx]);pf=lambda q:np.stack([(q[:,0]*20)**a*((q[:,1]-.09)*20)**b for a in range(5) for b in range(4) if a+b<5],1);cf=np.linalg.lstsq(pf(bx),bz,rcond=None)[0]
    t_=np.roll(ol,-1,0)-np.roll(ol,1,0);t_/=np.linalg.norm(t_,axis=1)[:,None];inn=np.stack([t_[:,1],-t_[:,0]],1);inn*=np.sign(((cen-ol)*inn).sum(1).mean());off=(-.0003,.0,.0004,.0009,.0016,.0025,.0037);X=[ol+inn*o for o in off];lay=np.repeat(np.arange(len(off)),m)
    g=np.array([(x+(k%2)*.0008,y) for k,y in enumerate(np.arange(.055,.125,.00140)) for x in np.arange(-.045,.055,.0016)]);dg,_=pd(g[:,0],g[:,1],ol,True);X=np.concatenate(X+[g[dg>.0047]]);dd,_=pd(X[:,0],X[:,1],ol,True);dd[:m]=-.0003
    ed=[(k*m+j,k*m+(j+1)%m) for k in range(len(off)) for j in range(m)];r_=delaunay_2d_cdt([Vector(x) for x in X],ed,[],0,1e-7);X2=np.array([v[:] for v in r_[0]]);T_=np.array(r_[2]);assert len(X2)==len(X),(len(X2),len(X))
    ct=X2[T_].mean(1);dc,_=pd(ct[:,0],ct[:,1],ol,True);T_=T_[dc>-.0003];T_=T_[(T_<m).sum(1)<3]
    zg=np.array([bv.ray_cast(Vector((x,y,.08)),Vector((0,0,-1)))[0][2] for x,y in X2]);kk=sst(dd/.004);z=zg*(1-kk)+(pf(X2)@cf)*kk;g_=np.clip(dd,0,None);e=np.sqrt(np.clip(1-(1-np.clip(g_/.0052,0,1))**2,0,1))
    a_=(X2[:,1:2]-LOBES[None,:,1])*.18;dome=np.sum([np.exp(-((X2[:,0]-a-(X2[:,1]-b)*.18)/.0068)**2-((X2[:,1]-b)/.0150)**2) for a,b in LOBES],0);h=.0009+e*(.0030+.0050*dome);h[:m]=-.0014;p=np.c_[X2,z+h]
    q=X2+0;gr=np.zeros_like(q);k_=np.clip(.0052-g_,0,None);dq,_=pd(X2[:,0]+1e-5,X2[:,1],ol,True);dr_,_=pd(X2[:,0],X2[:,1]+1e-5,ol,True);gr=np.stack([dq-dd,dr_-dd],1)/1e-5;q=q-gr*(k_*.45)[:,None]
    f=[list(map(int,t)) for t in T_];nn=vnorm(p,f)
    if nn[:,2].mean()<0: f=[t[::-1] for t in f]
    u=[[tuple(q[x]) for x in t] for t in f];parts.append(['guard',p,f,u,[[tuple(X2[x]) for x in t] for t in f]])
    # --- raised pads at the finger roots
    for k,(x,y) in enumerate(OVALS):
        h=bv.ray_cast(Vector((x,y,.08)),Vector((0,0,-1)));p0,vn=np.array(h[0]),np.array(h[1]);vn=rig.nrm(vn+np.array([0,0,.5]));fd=rig.nrm(rig.J[rig.FING[k]][1]-rig.J[rig.FING[k]][0]);ax_=rig.nrm(fd-vn*(fd@vn));bx=np.cross(ax_,vn);la,lb=(.0090,.0048) if k<3 else (.0080,.0042);n=32;t=np.linspace(0,2*np.pi,n,endpoint=False);rr=np.r_[1.12,1.07,1.0,.95,.88,.76,.6,.42,.22,.003];hh=np.r_[-.0012,-.0002,.0008,.0014,.0019,.0024,.0028,.0031,.0032,.0032];Q=np.zeros((10,n,3))
        for i in range(10):
            for j in range(n): b=p0+ax_*la*rr[i]*np.sin(t[j])+bx*lb*rr[i]*np.cos(t[j])*(1-.10*np.sin(t[j]));bs,_=onglove(b);Q[i,j]=.75*bs+.25*b+vn*hh[i]
        t1=np.linspace(0,2*np.pi,n+1);q=np.stack([np.outer(rr,np.cos(t1))*lb*1.2,np.outer(rr,np.sin(t1))*la*1.1],-1);p,f,u=grid(Q,q,closed=True);parts.append(['oval%d'%k,p,f,u,u])
    return parts,dict(slit=slit,fold=FD)
def pack(B):
    """all uv pieces of both gloves into one square; every piece in the same scale"""
    fs=[];us=[];n=0;pcs=[];c=0;who=[]
    for s in 'RL':
        for i,(nm,p,f,u,q) in enumerate(B[s][0]):
            l=islands(f,u) if nm=='glove' else np.zeros(len(f),int)
            if nm=='glove': B[s][1]['lab']=np.repeat(l,[len(a)-2 for a in f])
            for g in range(l.max()+1):
                ix=np.where(l==g)[0];T,V=tri([f[a] for a in ix],[u[a] for a in ix]);a3=np.linalg.norm(np.cross(p[T[:,1]]-p[T[:,0]],p[T[:,2]]-p[T[:,0]]),axis=1).sum();e1=V[:,1]-V[:,0];e2=V[:,2]-V[:,0];a2=np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]).sum();k=(a3/a2)**.5 if nm=='glove' else {'band':.60,'loop':.6,'label':.8,'pipe':.7}.get(nm,.95)
                seen=set()
                for a in ix:
                    w=np.array(u[a],float)*k;ar=abs(sum(w[x,0]*w[(x+1)%len(w),1]-w[(x+1)%len(w),0]*w[x,1] for x in range(len(w))));ke=tuple(sorted(f[a]))
                    if ar<1e-13 or ke in seen or len(set(map(tuple,np.round(w,7))))<len(w): continue
                    seen.add(ke);fs.append([n+x for x in range(len(w))]);n+=len(w);us.append(w+[c*.5,0]);who.append(c)
                pcs.append((s,i,ix,k));c+=1
    me=bpy.data.meshes.new('p');me.from_pydata([(x[0],x[1],0) for w in us for x in w],[],fs);X0=np.concatenate(us);me.uv_layers.new(name='u').data.foreach_set('uv',X0.astype('f').ravel());nf=len(fs)
    bm=bmesh.new();bm.from_mesh(me);tag=bm.faces.layers.int.new('id');[f.__setitem__(tag,f.index) for f in bm.faces];bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-7);bm.to_mesh(me);bm.free()
    o=bpy.data.objects.new('p',me);bpy.context.scene.collection.objects.link(o);[x.select_set(False) for x in bpy.data.objects];o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM',rotate=True,rotate_method='ANY',scale=True,margin_method='FRACTION',margin=.0035,shape_method='CONCAVE');bpy.ops.object.mode_set(mode='OBJECT')
    ul=me.uv_layers[0].data;A=[[] for _ in pcs];Bb=[[] for _ in pcs]
    for pl,t in zip(me.polygons,me.attributes['id'].data):
        g=who[t.value]
        for l,x in zip(pl.loop_indices,us[t.value]): A[g].append([x[0]-g*.5,x[1],1]);Bb[g].append(ul[l].uv[:])
    for (s,i,ix,k),a,b in zip(pcs,A,Bb):
        a=np.array(a);b=np.array(b);m=np.linalg.lstsq(a,b,rcond=None)[0];er=np.abs(a@m-b).max();nm=B[s][0][i][0]
        if er>2e-4: print('uv fit',nm,er)
        U=B[s][0][i][3]=list(B[s][0][i][3])
        for f in ix: w=np.array(U[f],float)*k;U[f]=[tuple(x) for x in np.c_[w,np.ones(len(w))]@m]
    print('texels per mm at 4096: %.1f'%(np.sqrt(abs(np.linalg.det(m[:2])))*4.096))
if __name__=='__main__':
    d=load();B={s:build(d[s],s) for s in 'RL'};pack(B)
    for s in 'RL':
        parts,x=B[s];V=[];F=[];U=[];FQ=[];Qs=[];pid=[];names=[];n=0
        for i,(nm,p,f,u,q) in enumerate(parts):
            t,uu=tri(f,u);qq=tri(f,q)[1] if q is not None else np.zeros((len(t),3,2));used=np.unique(t);FQ.append(x['fold'][used] if nm=='glove' else np.zeros(len(used)));re=-np.ones(len(p),int);re[used]=np.arange(len(used));p=p[used];t=re[t];V.append(p);F.append(t+n);U.append(uu);Qs.append(qq);pid+=[i]*len(t);names.append(nm);n+=len(p);print(s,nm,len(p),len(t))
        np.savez(W+f'glove_{s}.npz',P=np.concatenate(V),F=np.concatenate(F),U=np.concatenate(U),Q=np.concatenate(Qs),pid=np.array(pid),names=np.array(names),slit=x['slit'],fold=np.concatenate(FQ),lab=np.r_[x['lab'],-np.ones(len(pid)-len(x['lab']),int)])
