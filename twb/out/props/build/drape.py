"""Cloth simulation in Blender for the open canvas and the two pockets. Writes work/drape.npz (mm): sheet (rest plan + settled), pockets (rest + settled).
drape.py [frames]   The canvas starts pushed together by a few per cent in the free areas, so that gravity and the ground make true buckled folds."""
import sys,time; sys.path.insert(0,__file__.rsplit('/',1)[0])
import bpy,numpy as np
from lib import *
from cloth import LX,LY,RC,SUP,MAG,ROUNDS,cornered,axis,ground
K=.02      # mm -> simulation units (50 x life size/1000): Blender cloth dislikes millimetres
from drape_util import flat
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.gravity=(0,0,-9.81); s.render.fps=24; return s
def mesh(name,P,quads,rest=None,pin=None,stiff=None):
    me=bpy.data.meshes.new(name); me.from_pydata(P.reshape(-1,3).tolist(),[],quads.tolist()); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if rest is not None:
        o.shape_key_add(name='Basis'); k=o.shape_key_add(name='rest'); k.data.foreach_set('co',rest.reshape(-1).astype(np.float32)); k.value=0
    for nm,w in (('pin',pin),('stiff',stiff)):
        if w is None: continue
        g=o.vertex_groups.new(name=nm); w=w.ravel()
        for q in np.unique(np.round(w,2)):
            if q>0: g.add(np.nonzero(np.abs(np.round(w,2)-q)<.004)[0].tolist(),float(q),'REPLACE')
    return o
def quads(ny,nx): i=np.arange(ny-1)[:,None]*nx+np.arange(nx-1)[None]; return np.stack([i,i+1,i+nx+1,i+nx],-1).reshape(-1,4)
def cloth(o,rest,pin,stiff,quality=7,mass=.35,bend=1.2,bmax=30.,tens=60.,thick=.02,selfc=False):
    m=o.modifiers.new('c','CLOTH'); c=m.settings; c.quality=quality; c.mass=mass; c.air_damping=1.5; c.bending_model='ANGULAR'; c.tension_stiffness=tens; c.compression_stiffness=tens*.6; c.shear_stiffness=tens*.35; c.bending_stiffness=bend; c.bending_damping=.8; c.tension_damping=c.compression_damping=8; c.shear_damping=8
    if stiff: c.vertex_group_bending='stiff'; c.bending_stiffness_max=bmax
    if pin: c.vertex_group_mass='pin'; c.pin_stiffness=8
    if rest: c.rest_shape_key=o.data.shape_keys.key_blocks['rest']
    k=m.collision_settings; k.collision_quality=3; k.distance_min=thick; k.use_self_collision=selfc; k.self_distance_min=thick; k.damping=.8; return m
def collider(o,t=.02,fr=12): m=o.modifiers.new('k','COLLISION'); o.collision.thickness_outer=t; o.collision.cloth_friction=fr; o.collision.damping=.5
def run(s,o,n,shape,t0,lab):
    s.frame_end=n+1; o.modifiers['c'].point_cache.frame_end=n+1
    for f in range(1,n+1):
        s.frame_set(f)
        if f%20==0: print(lab,f,round(time.time()-t0,1),flush=True)
    d=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(d).to_mesh(); a=np.empty(len(e.vertices)*3,np.float32); e.vertices.foreach_get('co',a); return a.reshape(shape).astype(float)/K
def sheet(n,t0):
    """thick canvas that was rolled up for days: pushed together by some per cent in the free areas, so that it stands up in real rucks between the flat, sewn places; the far end keeps some of its curl"""
    from cloth import samp2
    s=scene(); H=6.5; gx,gy=np.linspace(-LX,LX,int(2*LX/H)+1),np.linspace(-LY,LY,int(2*LY/H)+1); X,Y=np.meshgrid(gx,gy); x,y=cornered(X,Y); rest=np.stack([x,y,0*x],-1); f=flat(x,y,34); e=np.minimum(LX-np.abs(X),LY-np.abs(Y))
    n1=samp2(fbm(256,512,150,2.4,3),x,y); n2=samp2(fbm(256,512,130,2.4,33),x,y); ex=np.clip(.036+.020*n1,0,.09)*(1-f)*(.75+.25*sm(-60,160,x)); ey=np.clip(.026+.020*n2,0,.08)*(1-f)
    ux=np.zeros_like(x); ux[:,1:]=np.cumsum(ex[:,1:]*np.diff(x,axis=1),1); i0=np.argmin(np.abs(gx-MAG['x'])); ux-=ux[:,i0:i0+1]; uy=np.zeros_like(y); uy[1:]=np.cumsum(ey[1:]*np.diff(y,axis=0),0); uy-=uy[np.argmin(np.abs(gy+95))][None]
    for u in (ux,uy): u[:]=blur(np.pad(u,40,'edge').astype(F),2.2)[40:-40,40:-40]
    dg=x*.86+y*.5; r1=np.sin((x+.35*y)/27.+n1*2.2+.9*n2); r2=np.sin((x*.6-y*.8)/29.+n2*2.2)
    z=2+(1-f)*(ground(x,y)*sm(.3,0,f)+8+6*r1.clip(-.2)*sm(-.9,.9,n1+.3)+6*r2.clip(-.2)*sm(-.5,1.3,n2)+3*samp2(fbm(256,512,90,2.4,14),x,y))+22*sm(LX-70,LX,x)**2*(.45+.55*np.sin(y/80+2.2)); P=np.stack([x-ux,y-uy,z],-1); hem=np.exp(-((e-8)/7.)**2)
    o=mesh('sheet',P*K,quads(*x.shape),rest*K,(f>.985)*1.,np.clip(hem,0,1)); cloth(o,True,True,True,quality=8,thick=.02,bend=BEND,bmax=BEND*2.5,tens=90.)
    g=np.linspace(-620,620,83); GX,GY=np.meshgrid(g,g*.62); G=mesh('ground',np.stack([GX,GY,ground(GX,GY)*(1-flat(GX,GY,60))-1.],-1)*K,quads(*GX.shape)); collider(G,fr=25)
    return rest,run(s,o,n,x.shape+(3,),t0,'sheet')
BEND=420.
def smin(a,b,k): return -np.log(np.exp(-a/k)+np.exp(-b/k))*k
def boxed(P,kind,seed):
    """sewn pocket with boxed bottom corners: flat face, walls, and a tuck folded into each lower corner. Grid of points (y up the pocket, x across), local to the middle of the bottom seam"""
    w,l,d,e=P['w'],P['l'],P['d'],P['e']; st=2.6; nx=int(w/st/2)*2+1; ny=int(l/st)+1; x=np.linspace(-w/2,w/2,nx); y=np.linspace(0,l,ny); X,Y=np.meshgrid(x,y); n=samp(seed,X,Y,90); m=samp(seed+9,X,Y,45); H=d+4.2
    ax=w/2-np.abs(X); left=X<0
    if kind=='tube': R=d/2+1.8; xx=np.abs(X); arc=np.where(xx<R*.86,R+np.sqrt(np.clip(R*R-xx*xx,0,None))+1.,R+R*np.sqrt(1-.86**2)+1.-(xx-R*.86)*1.55); S=np.where(xx<R*.86,arc,np.maximum(arc,ax*1.9)); face=S.max(); run=e-6.
    else: S=H*np.clip(ax/16.5,0,None)**.85*1.0; S=np.where(ax>16.5,H+(ax-16.5)*.02,S); face=H; run=e-5.
    B=face*np.clip((Y+.0)/run,0,None)**.80; B=np.where(Y>run,face+(Y-run)*.35,B); S=S*(1-.10*sm(l*.75,l,Y)*(ax<16)); z=smin(S,B,1.5)+1.05; z=np.maximum(z*(np.minimum(ax,Y)>0),0)
    for sd in (-1,1):     # the tuck: a sharp valley beside the corner ridge, with a lip of doubled cloth over it
        cx,cy=sd*w/2,0.; fx,fy=sd*(w/2-(15.5 if kind=='box' else 17.)),run-1.; D=np.array([fx-cx,fy-cy]); L=np.linalg.norm(D); D/=L; Nn=np.array([-D[1],D[0]])*(1 if sd>0 else -1); t=((X-cx)*D[0]+(Y-cy)*D[1])/L; q=(X-cx)*Nn[0]+(Y-cy)*Nn[1]   # q>0 towards the side wall
        q=q+ (3.4 if sd<0 else 2.6)+1.2*np.sin(t*5+seed); fall=sm(.0,.16,t)*sm(1.12,.72,t); dep=(8.5 if kind=='box' else 9.5)*fall*np.clip(1.15-t*.75,0,None); z=z-dep*np.where(q<0,np.exp(-(np.abs(q)/3.0)**1.25),np.exp(-(q/1.9)**2)); z=z+2.6*fall*np.exp(-((q-3.6)/2.2)**2)+1.6*fall*np.exp(-((q+7.5)/3.4)**2)
    inn=sm(2,9,np.minimum(ax,Y)); z=z+inn*(1.1*n+.35*m)
    # drag folds: from the lower corners over the face, and across below the mouth where the gear goes in
    r=np.random.default_rng(seed); F_=[(-.27,.32,50,34,2.4),(.27,.36,126,38,2.6),(.16,.84,-10,36,1.7),(-.24,.78,16,30,1.5),(.02,.24,80,22,1.4)]
    for u,v,a,L,h in F_: a=np.radians(a+r.normal()*8); px=(X-u*w)*np.cos(a)+(Y-v*l)*np.sin(a); py=-(X-u*w)*np.sin(a)+(Y-v*l)*np.cos(a)+px*px*.004*r.choice([-1,1])+n*1.6; k=py/6.; z=z+inn*h*np.exp(-np.abs(px/L*1.6)**2.4)*np.where(k<0,np.exp(-(k/2.)**2),np.exp(-np.abs(k/.55)**1.3))
    # puckers where the thread pulls the wall
    s=np.where(ax<Y,Y,X); dd=np.minimum(ax,Y); z=z+(np.sin(s/2.3+n*1.4)*.5+np.sin(s/4.1+m)*.5)*1.1*np.exp(-((dd-5)/4.)**2)
    xo=X.copy(); 
    if kind=='box': xo=X+np.sign(X)*2.2*np.exp(-((ax-9)/6.)**2)*sm(6,24,Y)       # the full walls bulge a little over their seam
    z=np.where((ax<1e-6)|(Y<1e-6),1.05,np.maximum(z,1.6)); return X,Y,np.stack([xo,Y,z],-1)
def samp(seed,X,Y,sc):
    from cloth import samp2
    return samp2(fbm(256,256,sc,1.7,seed),X+300,Y+100,.8)
def pocket(P,kind,n,t0,seed):
    s=scene(); d=P['d']; X,Y,A=boxed(P,kind,seed); ny,nx=X.shape; a=np.linalg.norm(np.diff(A,axis=1),axis=2); u=np.zeros((ny,nx)); u[:,1:]=np.cumsum(a,1); u-=u[:,nx//2:nx//2+1]; b=np.linalg.norm(np.diff(A,axis=0),axis=2); v=np.zeros((ny,nx)); v[1:]=np.cumsum(b,0); u=blur(np.pad(u,((30,30),(30,30)),'reflect',reflect_type='odd').astype(F),1.6)[30:-30,30:-30]; v=blur(np.pad(v,((30,30),(30,30)),'reflect',reflect_type='odd').astype(F),1.6)[30:-30,30:-30]
    pin=((np.abs(X)>P['w']/2-1e-6)|(Y<1e-6))*1.; rest=A.copy(); c=np.array([0,P['l']*.5,0]); rest=(rest-c)*np.array([1.012,1.015,1.012])+c
    o=mesh('p',A*K,quads(ny,nx),rest*K,pin,np.clip(sm(Y.max()-13,Y.max()-9,Y)+.0,0,1)); cloth(o,True,True,True,quality=9,mass=.3,bend=9.,bmax=60,thick=.012,selfc=True)
    G=mesh('g',np.array([[[-150,-60,0],[150,-60,0]],[[-150,300,0],[150,300,0]]],float)*K,quads(2,2)); collider(G,.012)
    if kind=='tube': bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=d/2*K,depth=P['len']*K,location=(0,(P['e']+P['len']/2)*K,(d/2+1)*K),rotation=(np.pi/2,0,0))
    else: bpy.ops.mesh.primitive_cube_add(size=1,location=(0,(P['e']+P['ml']/2)*K,(d/2+1)*K)); bpy.context.object.scale=(P['mw']*K,P['ml']*K,d*K)
    b=bpy.context.object; bpy.ops.object.transform_apply(location=False,rotation=True,scale=True); m=b.modifiers.new('b','BEVEL'); m.width=(3. if kind=='box' else 1.5)*K; m.segments=2; collider(b,.012,6)
    q=run(s,o,n,X.shape+(3,),t0,kind) if n else A.copy(); q[...,0]+=P['x']; q[...,1]+=P['y0']; return np.stack([u,v,0*u],-1),q
if __name__=='__main__':
    NP=int(sys.argv[2]) if len(sys.argv)>2 else 26; t=time.time(); what=sys.argv[1] if len(sys.argv)>1 else 'all'; o=dict(np.load(W+'drape.npz')) if what!='all' else {}
    if what in('all','sheet'): o['rest'],o['sheet']=sheet(int(sys.argv[3]) if len(sys.argv)>3 else 50,t)
    if what in('all','pockets'): o['sup_r'],o['sup']=pocket(SUP,'tube',NP,t,5); o['mag_r'],o['mag']=pocket(MAG,'box',NP,t,6)
    np.savez(W+'drape.npz',**o)
    def relief(P,s):
        n=np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0)); n/=np.linalg.norm(n,axis=-1,keepdims=True); L=np.clip(n@np.array([-.6,.35,.55]),0,1); return Image.fromarray((L[::-1]*255).astype(np.uint8)).resize((int(P.shape[1]*s),int(P.shape[0]*s)),3)
    I=Image.new('L',(1700,1500)); I.paste(relief(o['sheet'],1700/o['sheet'].shape[1]),(0,0)); I.paste(relief(o['sup'],12),(0,940)); I.paste(relief(o['mag'],12),(700,940)); I.save(W+'cloth.png'); print({k:(v.shape,v.min((0,1)).round(1).tolist(),v.max((0,1)).round(1).tolist()) for k,v in o.items()})
