# the wooded valley behind the station, for the scope: slopes laid out by the direction in which the painting shows them, spruces with snow, rendered by Cycles.
# python build/valley.py test az0,az1,el0,el1 scale spp out.exr | tiles
import bpy,sys,os,json,time,numpy as np
D_=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D_); O=os.path.abspath(D_+'/..')+'/'; os.chdir(O)
from nodes import *; import nodes as q; from mathutils import Matrix,Vector; from scipy_free import bil
AZ0,AZ1,EL0,EL1=-15.,13.4,-16.9,-6.2; DEG=.0058; W,H=int((AZ1-AZ0)/DEG),int((EL1-EL0)/DEG); EY=.4                                   # the picture: evenly spaced in azimuth and height angle
R=np.random.default_rng(4); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def nz(X,Y,lam,seed,oct=1,an=1.):                                           # smooth noise at any place
    g=np.random.default_rng(seed); o=0; a=1.
    for k in range(oct): G=g.standard_normal((256,256)).astype(np.float32); G=np.pad(G,((0,1),(0,1)),mode='wrap'); x=(X/lam/an*2**k)%256; y=(Y/lam*2**k)%256; j,i=np.floor(y).astype(int),np.floor(x).astype(int); u,v=x-i,y-j; u=u*u*(3-2*u); v=v*v*(3-2*v); o=o+a*((G[j,i]*(1-u)+G[j,i+1]*u)*(1-v)+(G[j+1,i]*(1-u)+G[j+1,i+1]*u)*v); a*=.5
    return o/1.2
# ---- layers: crest line in the painting (azimuth, height angle), distance at the crest and at the foot
CR_A=np.array([[-24,-4.2],[-20,-4.5],[-16,-5.0],[-12.6,-5.35],[-9.4,-5.9],[-7,-7.0],[-5,-8.2],[-3,-9.6],[-1,-10.8],[1,-11.75],[3,-12.45],[5,-13.0],[7.5,-13.7],[10,-14.5],[14,-15.6],[18,-16.5]])
CR_B=np.array([[-24,-6.],[-10,-6.],[-6,-5.6],[-4,-5.0],[0,-4.2],[6,-3.4],[12,-2.6],[18,-2.]])
RK=[]
def layer(cr,d0,d1,foot,na,nr,rough,seed):
    az=np.linspace(-23,17,na); t=np.linspace(0,1,nr); A,T_=np.meshgrid(az,t); C_=np.interp(A,cr[:,0],cr[:,1]); E=foot+(C_-foot)*T_; d=d0(A)+(d1(A)-d0(A))*T_**1.15; a=np.radians(A); X=d*np.sin(a); Y=d*np.cos(a); Z=d*np.tan(np.radians(E))+EY
    # ribs and gullies run down the slope: along the direction in which it falls
    s=(X*.80-Y*.35); K_=1. if d1(np.array([0.]))[0]<3000 else 2.6; g1=nz(s,(X*.2+Y)*.42,150*K_,seed,2); g2=nz(s,(X*.35+Y)*.40,46*K_,seed+1,2); f=np.sin(np.pi*np.clip(T_*1.02,0,1))**.5
    # ribs of rock with sharp backs, broken into steps, and smooth gullies of snow between them; most of it left of and behind the hall, where the wood is thin
    r1=1-np.abs(nz(s+14*nz(X,Y,60,seed+3,2),(X*.25+Y)*.20,88*K_,seed+4,2))*1.25; r2=1-np.abs(nz(s+8*nz(X,Y,30,seed+5,2),(X*.3+Y)*.26,33*K_,seed+6,2))*1.25; op=(.30+.70*sm(-3.,-8.,A)) if K_==1. else .25; step_=nz(s*.3,Z*1.0,17*K_,seed+7,2); wl=(sm(-5.7,-8.5,A) if K_==1. else 0.); rk=np.clip(sm(.50,.86,r1*.72+r2*.38+.10*step_-.06+wl*(.20+.10*nz(X,Y,70,seed+9,2)))*op*sm(.0,.10,T_),0,1); Z=Z+rough*(26*g1+9*g2+2.2*nz(X,Y,14,seed+2,2)+op*(17*(np.maximum(r1,-.2)-.4)+7*(np.maximum(r2,-.2)-.4))+rk*5.*step_+rk*4.5*nz(s,(X*.3+Y)*.3,16*K_,seed+8,2))*f; RK.append(rk); return X,Y,Z,A,T_,g1,g2
A_=layer(CR_A,lambda a:np.interp(a,[-24,-10,0,8,18],[1150,1250,1360,1500,1600]),lambda a:np.interp(a,[-24,-12,-2,6,18],[1700,1750,1650,1700,1900]),-18.5,1300,520,1.,20)
B_=layer(CR_B,lambda a:np.interp(a,[-24,16],[4700,4200]),lambda a:np.interp(a,[-24,0,16],[6000,5500,5100]),-15.6,1200,700,2.4,40)
def forest_a(X,Y,A,T_,g1,g2):
    "how dense the wood is on the near spur, 0..1: strips of snow in the gullies, open slope at the top left"
    k=sm(-.35,.5,-g1*.8+g2*.4+.62+.5*nz(X,Y,70,61,2)); k*=1-.75*sm(-9.,-13.,A)*sm(.35,.7,T_); return np.clip(k,0,1)*sm(1.0,.985,T_)*(1-.93*RK[0])
def forest_b(X,Y,A,T_,g1,g2): return np.clip(sm(-.5,.45,-g1*.55+g2*.5+.85-1.25*sm(.62,1.1,T_)+.55*nz(X,Y,160,62,2)),0,1)
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; t0=time.time()
    def haze(col,nrm=None):
        o=q._n('ShaderNodeOutputMaterial'); b=q._n('ShaderNodeBsdfDiffuse'); q._in(b.inputs[0],col); (q._in(b.inputs['Normal'],nrm) if nrm is not None else None); lp=q._n('ShaderNodeLightPath'); cd=q._n('ShaderNodeCameraData'); f=(1.-exp(V(cd.outputs['View Distance'])*(-1/9500.)))*V(lp.outputs['Is Camera Ray']); e=q._n('ShaderNodeEmission'); q._in(e.inputs[0],(.058,.080,.112)); m=q._n('ShaderNodeMixShader'); q._in(m.inputs[0],f); q.T.links.new(b.outputs[0],m.inputs[1]); q.T.links.new(e.outputs[0],m.inputs[2]); q.T.links.new(m.outputs[0],o.inputs[0])
    def ground():
        P,N,NG=geom(); w=noise(P,.02,6.,.62); w2=noise(P,.12,5.,.65); s_=P.x*.80-P.y*.35; w3=noise(vec(s_*.075,(P.x*.35+P.y*.94)*.012,P.z*.030),1.,6.,.68); led=noise(vec(s_*.020,P.y*.014,P.z*.26+w*3.),1.,5.,.66); fi=noise(P,.55,5.,.72); rk=attr('C').x; ro=mx(smooth(.46,.36,N.z+(w-.5)*.45+(w2-.5)*.30),smooth(.47,.53,rk*.52+(w3-.5)*1.05+(w2-.5)*.55+(fi-.5)*.45+.02)*smooth(.60,.50,led+(fi-.5)*.35)*smooth(.02,.25,rk)); col=mix(mix((.70,.75,.83),(.86,.89,.94),w2),mix((.045,.043,.043),(.27,.235,.20),clamp(w2*.7+w3*.7+fi*.8-.62)),ro); brush=smooth(.56,.66,noise(P,.30,4.,.7)); col=mix(col,(.05,.052,.045),brush*.55); haze(col,bump(w2*3.+w*9.+(w3*9.+led*4.+fi*1.6)*clamp(rk*2.),1.,1.))
    GM=material('g',ground)
    def leafm():
        P,N,NG=geom(); c=attr('C'); i=q._n('ShaderNodeObjectInfo'); r=V(i.outputs['Random']); sn=c.x; g=mix((.014,.022,.013),(.030,.040,.022),r)*(.6+c.y*.9); haze(mix(g,(.74,.79,.86),sn))
    LM=material('l',leafm)
    def mesh(n,P,I,c=None,m=None):
        me=bpy.data.meshes.new(n); P=np.asarray(P,np.float32); I=np.asarray(I,np.int32); me.vertices.add(len(P)); me.vertices.foreach_set('co',P.ravel()); me.loops.add(I.size); me.loops.foreach_set('vertex_index',I.ravel()); me.polygons.add(len(I)); me.polygons.foreach_set('loop_start',np.arange(0,I.size,3,dtype=np.int32)); me.update(calc_edges=True)
        if c is not None: me.color_attributes.new('C','FLOAT_COLOR','POINT').data.foreach_set('color',np.asarray(c,np.float32).ravel())
        me.materials.append(m); return me
    for n,(X,Y,Z,A,T_,g1,g2) in(('a',A_),('b',B_)):
        h,w=X.shape; i=np.arange(h*w).reshape(h,w); a,b,c,d=i[:-1,:-1].ravel(),i[:-1,1:].ravel(),i[1:,1:].ravel(),i[1:,:-1].ravel(); me=mesh(n,np.stack([X,Y,Z],-1).reshape(-1,3),np.concatenate([np.stack([a,b,c],1),np.stack([a,c,d],1)]),np.c_[(RK[0] if n=='a' else RK[1]).ravel(),np.zeros((X.size,2)),np.ones(X.size)],GM); me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool)); sc.collection.objects.link(bpy.data.objects.new(n,me))
    # ---- spruces: whorls of hanging boughs, each a fringed blade, snow lying on it
    def spruce(seed,full):
        r=np.random.default_rng(seed); Ht=1.; P=[];I=[];C=[]; nb=0; z=.05; wd=r.uniform(.125,.18); lean=r.normal(0,.012,2); gap=r.uniform(.8,1.2)
        def tri(p,i,c):
            nonlocal nb; P.append(p); I.append(np.asarray(i)+nb); C.append(c); nb+=len(p)
        a=np.arange(5)/5*6.283; ring=np.stack([np.cos(a),np.sin(a)],1); tr=np.concatenate([np.c_[ring*.010,np.full(5,-.05)],[[0,0,1.]]]); tri(tr,[(i,(i+1)%5,5) for i in range(5)],np.tile([0.,.9,0,1],(6,1)))
        while z<.985:
            k=1-z; rad=wd*(k**.80)*(.75+.35*r.random())*(1.-.35*np.exp(-((z-.06)/.05)**2)); n=int(r.integers(5,8)) if k>.12 else 4; a0=r.uniform(0,6.28)
            for j in range(n):
                an=a0+j*6.283/n+r.normal(0,.25); L=rad*r.uniform(.62,1.18)+.006; droop=r.uniform(.35,.75)*(.5+.8*k); up=.18*(1-k); e=np.array([np.cos(an),np.sin(an),0]); s_=np.array([-e[1],e[0],0]); m=5 if full else 3; t=np.linspace(0,1,m+1); ax=e*(L*t)[:,None]+np.array([0,0,1.])*(z+L*(up*t-droop*t**1.6+.10*t**3))[:,None]; wdt=L*.42*np.sin(np.pi*np.clip(t*.86+.10,0,1))**.8
                sag=L*.20*r.uniform(.6,1.3); lft=ax+s_*(wdt*r.uniform(.75,1.2,m+1))[:,None]-[0,0,sag]*(np.sin(np.pi*t*.9+.2)[:,None]); rgt=ax-s_*(wdt*r.uniform(.75,1.2,m+1))[:,None]-[0,0,sag]*(np.sin(np.pi*t*.9+.2)[:,None]); p=np.concatenate([ax,lft,rgt]); q_=m+1; f=[]
                for u in range(m): f+=[(u,u+1,q_+u),(2*q_+u,u+1,u)]                                                 # gaps between the twigs: only every other triangle
                for u in range(m-1): f+=[(q_+u,u+1,q_+u+1)] if r.random()<.55 else []; f+=[(2*q_+u,2*q_+u+1,u+1)] if r.random()<.55 else []
                shade_=np.clip(np.r_[t*.9+.1,np.full(2*q_,.75)],0,1); tri(p,f,np.c_[np.zeros(len(p)),shade_,np.zeros(len(p)),np.ones(len(p))])
                if r.random()<full_snow: b_=r.uniform(.35,.85); ps=np.concatenate([ax,ax*(1-b_)+lft*b_,ax*(1-b_)+rgt*b_])+[0,0,.0035+.004*r.random()]; g_=[]; i0=0 if r.random()<.5 else 1; [g_.extend([(u,u+1,q_+u),(q_+u,u+1,q_+u+1),(2*q_+u,u+1,u),(2*q_+u,2*q_+u+1,u+1)]) for u in range(i0,m)]; tri(ps,g_,np.tile([1.,1,0,1],(len(ps),1)))
            z+=gap*(.013+.026*k**.8)*r.uniform(.8,1.25)
        P=np.concatenate(P); P[:,:2]+=lean*P[:,2:]**2; return mesh(f't{seed}',P,np.concatenate(I),np.concatenate(C),LM)
    T_near=[]; T_far=[]
    for s_ in range(9): full_snow=[.75,.55,.9,.35,.65,.8,.5,.7,.6][s_]; T_near.append(spruce(100+s_,True)); T_far.append(spruce(200+s_,False))
    print('spruce',len(T_near[0].polygons),len(T_far[0].polygons))
    holder=[]; nt=0
    def plant(L,F,n,cell,trees,hmin,hmax,seed,alive=.93):
        global nt
        X,Y,Z,A,T_,g1,g2=L; r=np.random.default_rng(seed); h,w=X.shape; dn=F(X,Y,A,T_,g1,g2); da=np.hypot(np.gradient(X,axis=1),np.gradient(Y,axis=1))*np.hypot(np.hypot(np.gradient(X,axis=0),np.gradient(Y,axis=0)),np.gradient(Z,axis=0)); pr=(dn**1.5*da).ravel(); N=int(pr.sum()/cell); pick=r.choice(h*w,min(N,n),p=pr/pr.sum()); jy,jx=np.divmod(pick,w); fy=np.clip(jy+r.uniform(-.5,.5,len(pick)),0,h-1.01); fx=np.clip(jx+r.uniform(-.5,.5,len(pick)),0,w-1.01); pos=np.stack([bil(K.astype(np.float32),fy,fx) for K in(X,Y,Z)],-1); d_=dn.ravel()[pick]; Ht=(hmin+(hmax-hmin)*np.clip(r.normal(.45,.22,len(pick)),0,1))*(.55+.45*d_)
        a=np.degrees(np.arctan2(pos[:,0],pos[:,1])); keep=(a>AZ0-1)&(a<AZ1+1)
        for p,H_ in zip(pos[keep],Ht[keep]): o=bpy.data.objects.new('t',trees[int(r.integers(len(trees)))]); o.location=p-[0,0,.03*H_]; o.scale=(H_*r.uniform(.85,1.2),H_*r.uniform(.85,1.2),H_); o.rotation_euler=(0,0,r.uniform(0,6.28)); sc.collection.objects.link(o); nt+=1
    plant(A_,forest_a,40000,15.,T_near,9,21,7); plant(B_,forest_b,90000,42.,T_far,11,25,8); print('trees',nt,round(time.time()-t0,1))
    l=np.load(O+'tmp/light.npy').astype(np.float32); l=np.roll(l,-l.shape[1]//4,1)[::-1]; im=bpy.data.images.new('w',l.shape[1],l.shape[0],float_buffer=True); im.colorspace_settings.name='Linear Rec.709'; im.pixels.foreach_set(np.dstack([l,np.ones(l.shape[:2],np.float32)]).ravel())
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; t=w.node_tree; e=t.nodes.new('ShaderNodeTexEnvironment'); e.image=im; bg=t.nodes['Background']; t.links.new(e.outputs[0],bg.inputs[0])
    su=bpy.data.lights.new('s','SUN'); su.angle=np.radians(3); su.energy=float(os.environ.get('KEY','.35')); su.color=(1.,.80,.64); so=bpy.data.objects.new('s',su); sc.collection.objects.link(so); so.rotation_euler=Vector((.80,-.45,.42)).to_track_quat('Z','Y').to_euler()
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.type='PANO'; cam.panorama_type='EQUIRECTANGULAR'; cam.latitude_min,cam.latitude_max,cam.longitude_min,cam.longitude_max=[float(np.radians(x)) for x in(EL0,EL1,AZ0,AZ1)]; cam.clip_start=300; cam.clip_end=20000; co.location=(0,0,EY); co.rotation_euler=(np.pi/2,0,0)
    r=sc.render; r.engine='CYCLES'; r.threads_mode='FIXED'; r.threads=2; c=sc.cycles; c.max_bounces=3; c.diffuse_bounces=3; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; r.film_transparent=True; r.use_persistent_data=True; sc.view_settings.view_transform='Raw'; r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_mode='RGBA'; r.use_border=True; r.use_crop_to_border=True; vl=bpy.context.view_layer; vl.use_pass_z=True; c.adaptive_threshold=.03; c.filter_width=1.3; c.pixel_filter_type='BLACKMAN_HARRIS'
    import matte
    def shoot(b,scale,spp,path):
        r.resolution_x=int(W*scale); r.resolution_y=int(H*scale); r.resolution_percentage=100; r.border_min_x,r.border_max_x=(b[0]-AZ0)/(AZ1-AZ0),(b[1]-AZ0)/(AZ1-AZ0); r.border_min_y,r.border_max_y=(b[2]-EL0)/(EL1-EL0),(b[3]-EL0)/(EL1-EL0); c.samples=spp; r.filepath=path; f=matte.turn(); t1=time.time(); bpy.ops.render.render(write_still=True); f.close(); print(path,'rendered in',round(time.time()-t1,1),flush=True)
    if sys.argv[1]=='test':
        for k_ in range(2,len(sys.argv),4): shoot([float(x) for x in sys.argv[k_].split(',')],float(sys.argv[k_+1]),int(sys.argv[k_+2]),O+sys.argv[k_+3])
    else:
        os.makedirs(O+'tmp/tiles_valley',exist_ok=True); nx,ny=6,3; k=0
        for j in range(ny):
            for i in range(nx):
                p=O+f'tmp/tiles_valley/{k:03d}.exr'; b=(AZ0+(AZ1-AZ0)*i/nx,AZ0+(AZ1-AZ0)*(i+1)/nx,EL1-(EL1-EL0)*(j+1)/ny,EL1-(EL1-EL0)*j/ny); k+=1
                if not os.path.exists(p): shoot(b,1.,int(os.environ.get('SPP','40')),p); json.dump(b,open(p+'.json','w'))
    print('END')
