# find the camera of a scene picture from known points of the model, then show what it sees of the trigger opening (ray casting only, no renderer)
import sys,os,numpy as np,math
sys.path.insert(0,'/tmp/twb/out/rifle/build')
K=.3523; Y=lambda u:(1045-u)*K; Z=lambda v:(545-v)*K
C1=lambda x,y:(900+x*.6,660+y*.6); C2=lambda x,y:(700+x*.6,320+y*.6)
P3=np.array([(-24,Y(772),Z(488)),(-23.7,Y(1062),Z(462)),(-24,Y(1121),Z(462)),(-22.9,Y(909),Z(464)),(0,Y(593),Z(178)+49),(-45,Y(593),Z(173))],float)
P2=np.array([C1(143,122),C1(385,272),C1(449,325),C1(240,167),C2(410,42),C2(272,235)],float)
def rot(w): 
    t=np.linalg.norm(w)+1e-12; k=w/t; X=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]); return np.eye(3)+math.sin(t)*X+(1-math.cos(t))*X@X
def base(eye,to): f=to-eye; f/=np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); return np.stack([r,np.cross(r,f),f])
def proj(q,R0): R=rot(q[3:6])@R0; c=(P3-q[:3])@R.T; f=540/math.tan(math.radians(q[6])/2); return np.stack([960+f*c[:,0]/c[:,2],540-f*c[:,1]/c[:,2]],1)
best=None
for e0 in((-150,-300,330),(-60,-330,300),(-250,-250,300)):
    R0=base(np.array(e0,float),np.array([0,60,60.])); q=np.r_[e0,0,0,0,44].astype(float); lam=1e-2
    err=lambda q:np.r_[(proj(q,R0)-P2).ravel(),(q[6]-46)*.4]; r=err(q)
    for _ in range(400):
        J=np.array([(err(q+d)-r)/h for h,d in((h,np.eye(7)[i]*h) for i,h in enumerate((.1,.1,.1,1e-4,1e-4,1e-4,1e-2)))]).T; A=J.T@J; st=np.linalg.solve(A+lam*np.diag(np.diag(A)+1e-9),-J.T@r); r2=err(q+st)
        if r2@r2<r@r: q,r,lam=q+st,r2,lam*.4
        else: lam*=3
        if lam>1e9: break
    if best is None or r@r<best[0]: best=(r@r,q,R0)
c,q,R0=best; print('error px',np.sqrt(c/6).round(2),'eye mm',q[:3].round(1),'fov',q[6].round(1))
import bpy; from mathutils import Vector; from mathutils.bvhtree import BVHTree
bpy.ops.wm.open_mainfile(filepath='/tmp/twb/out/rifle/work/rifle.blend'); V=[];F=[];M=[]
COL=dict(paint=(215,212,205),steel=(60,60,64),inside=(8,8,8),polymer=(40,40,44)); 
for n in('body','trigger','magazine'):
    o=bpy.data.objects[n]; k=len(V); V+=[v.co.copy() for v in o.data.vertices]
    for p in o.data.polygons: F.append([k+i for i in p.vertices]); M.append((220,40,30) if n=='trigger' else COL.get(o.data.materials[p.material_index].name,(90,90,90)))
T=BVHTree.FromPolygons(V,F); R=rot(q[3:6])@R0; f=540/math.tan(math.radians(q[6])/2); x0,y0,x1,y1=1000,740,1140,920; s=2; im=np.zeros(((y1-y0)*s,(x1-x0)*s,3),np.uint8)+150; hit=0
for j in range(im.shape[0]):
    for i in range(im.shape[1]):
        d=np.array([(x0+(i+.5)/s-960)/f,-(y0+(j+.5)/s-540)/f,1.])@R; h=T.ray_cast(Vector(q[:3]),Vector(d).normalized())
        if h[0] is not None: c=np.array(M[h[2]]); hit+=(M[h[2]]==(220,40,30)); im[j,i]=np.clip(c*(.45+.55*abs(h[1].dot(Vector(d).normalized()))),0,255)
from PIL import Image; Image.fromarray(im).resize((im.shape[1]*3,im.shape[0]*3),0).save(sys.argv[1]); print('trigger pixels seen (1920 wide picture)',hit/s/s)
