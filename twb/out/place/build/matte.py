# The station as he sees it from the ledge, painted once by Cycles in full detail; the browser lays the picture on the same geometry from the same eye.
# python build/matte.py test <u0,v0,u1,v1 of the master picture> <scale> <samples> <out.png>   |   tiles <layer>   (see all.sh)
import bpy,sys,os,time,json,fcntl,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); O=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))+'/'; os.chdir(O)
import nodes as q; from nodes import *; from mathutils import Vector,Matrix
EYE=np.array([.03,.63,.22]); AZ0,EL0=np.radians(-4.5),np.radians(-15.1); TW,THh=np.tan(np.radians(13.3)),np.tan(np.radians(5.75)); W=8192; H=int(round(W*THh/TW/16))*16   # master picture: looks along AZ0,EL0 ; half width and height as tangents
WIDE=2.4 if len(sys.argv)>1 and sys.argv[1]=='wide' else 0   # wide: the same view, less fine and 2.4 times as wide, for what the naked eye sees beside the painting
FW=np.array([np.sin(AZ0)*np.cos(EL0),np.cos(AZ0)*np.cos(EL0),np.sin(EL0)]); RT=np.array([np.cos(AZ0),-np.sin(AZ0),0.]); UP=np.cross(RT,FW)
class Both:
    "a turn is kept for several small tiles, up to HOLD seconds, instead of queueing for each"
    now=None
    def __init__(s,*f): s.f=f; s.t=time.time(); Both.now=s
    def close(s):
        if time.time()-s.t>float(os.environ.get('HOLD','0')): [x.close() for x in s.f if x]; Both.now=None
MINE=os.environ.get('MINE')                                                 # a lock file: this painter and the browser pictures of the same builder never run at the same time
def turn():                                                                  # one of the two turns of tools/heavy.sh ; a short wait first, so that the others get theirs between two tiles
    if Both.now: return Both.now
    time.sleep(1.6); mine=open(MINE,'w') if MINE else None; mine and fcntl.flock(mine,fcntl.LOCK_EX)
    while True:
        for i in(1,2):
            f=open(O+f'../../tools/.turn{i}','w')
            try: fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB); return Both(f,mine)
            except OSError: f.close()
        time.sleep(1)
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; z=np.load(O+'tmp/station.npz'); J=json.load(open(O+'tmp/station_points.json')); ORG=np.array([J['origin'][0],-J['origin'][2],J['origin'][1]]); OFF=ORG.copy(); KEY=float(os.environ.get('KEY','2.7'))
    exec(open(O+'build/matte_mats.py').read()); CATG=0. 
    groups=sorted({k.split('/')[0] for k in z.files})
    def add(n,P,N,I,c=None,uv=None,m=None):
        me=bpy.data.meshes.new(n); me.vertices.add(len(P)); me.vertices.foreach_set('co',(P-OFF).astype(np.float32).ravel()); me.loops.add(I.size); me.loops.foreach_set('vertex_index',I.astype(np.int32).ravel()); me.polygons.add(len(I)); me.polygons.foreach_set('loop_start',np.arange(0,I.size,3,dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',np.ones(len(I),bool))
        if N is not None: me.normals_split_custom_set_from_vertices(np.where(np.linalg.norm(N,axis=1,keepdims=True)<.5,[[0,0,1.]],N).tolist())
        if c is not None: me.color_attributes.new('C','FLOAT_COLOR','POINT').data.foreach_set('color',c.astype(np.float32).ravel())
        if uv is not None: me.attributes.new('UVP','FLOAT2','POINT').data.foreach_set('vector',uv.astype(np.float32).ravel())
        me.materials.append(m); o=bpy.data.objects.new(n,me); o.visible_camera=n[0]!='L'; sc.collection.objects.link(o); return o
    t0=time.time(); OB={}
    for g in groups:
        if (g in SKIP and sys.argv[1]!='leaf') or g=='ground' or g[0]=='X': continue
        OB[g]=add(g,z[g+'/p'],z[g+'/n'],z[g+'/i'],z[g+'/c'],z[g+'/uv'] if g+'/uv' in z.files else None,MAT(g))
    build_ground(add); things(sc,OB); print('scene',round(time.time()-t0,1))
    # sky as light, as in bake_station.py, and the first low sun from the right
    l=np.load(O+'tmp/light.npy').astype(np.float32); l=np.roll(l,-l.shape[1]//4,1)[::-1]; im=bpy.data.images.new('w',l.shape[1],l.shape[0],float_buffer=True); im.colorspace_settings.name='Linear Rec.709'; im.pixels.foreach_set(np.dstack([l,np.ones(l.shape[:2],np.float32)]).ravel())
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; t=w.node_tree; e=t.nodes.new('ShaderNodeTexEnvironment'); e.image=im; bg=t.nodes['Background']; t.links.new(e.outputs[0],bg.inputs[0]); lights(sc,OFF)
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.sensor_fit='HORIZONTAL'; cam.sensor_width=2*TW*50*(WIDE or 1); cam.lens=50; cam.clip_start=5; cam.clip_end=3000; M=Matrix([[RT[i],UP[i],-FW[i],(EYE-OFF)[i]] for i in range(3)]+[[0,0,0,1]]); co.matrix_world=M
    r=sc.render; r.engine='CYCLES'; r.threads_mode='FIXED'; r.threads=int(os.environ.get('THREADS','2')); c=sc.cycles; c.max_bounces=6; c.diffuse_bounces=4; c.glossy_bounces=2; c.transmission_bounces=2; c.transparent_max_bounces=16; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.sample_clamp_indirect=4; c.caustics_reflective=c.caustics_refractive=False; r.film_transparent=True; r.use_persistent_data=True; sc.view_settings.view_transform='Raw'; r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_mode='RGBA'; r.image_settings.color_depth='16'; r.use_border=True; r.use_crop_to_border=True; c.pixel_filter_type='BLACKMAN_HARRIS'; c.filter_width=1.3
    def shoot(x0,y0,x1,y1,scale,spp,path,adapt=.02):
        'pixels of the master picture times scale'
        X_,Y_=int(round(W*scale)),int(round(H*scale)); r.resolution_x=X_; r.resolution_y=Y_; r.resolution_percentage=100; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=(x0+.25)/X_,(x1+.25)/X_,(Y_-y1+.25)/Y_,(Y_-y0+.25)/Y_; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=adapt; r.filepath=path; f=turn(); t1=time.time(); bpy.ops.render.render(write_still=True); f.close(); print(path,'rendered in',round(time.time()-t1,1),'s',flush=True)
    a=sys.argv
    if a[1]=='test':
        jobs=[x.split('|') for x in a[2:]]
        layer('main' if not os.environ.get('LAYER') else os.environ['LAYER'],OB)
        for reg,scale,spp,o_ in jobs: scale=float(scale); u0,v0,u1,v1=[float(x) for x in reg.split(',')]; shoot(int(u0*W*scale),int(v0*H*scale),int(u1*W*scale),int(v1*H*scale),scale,int(spp),O+o_)
    elif a[1]=='tiles':                                                      # tiles main <first column> <last column> | tiles <name in fine.json>
        lay=a[2]; layer(lay,OB); D_=O+'tmp/tiles_'+lay; os.makedirs(D_,exist_ok=True); spp=int(os.environ.get('SPP','40'))
        if lay=='main': NX,NY,SC=8,4,1; X0_,Y0_,X1_,Y1_=0,0,W,H; cols=range(int(a[3]),int(a[4])+1)
        else: q_=[p_ for p_ in json.load(open(O+'build/fine.json'))['patches'] if p_['n']==lay][0]; SC=2; X0_,Y0_=round(q_['at'][0]*W*2),round(q_['at'][1]*H*2); X1_,Y1_=X0_+round((q_['at'][2]-q_['at'][0])*W*2),Y0_+round((q_['at'][3]-q_['at'][1])*H*2); NX,NY=2,2; cols=range(NX)
        for i in cols:
            for j in range(NY):
                p=D_+f'/{j}{i}.exr'; b=[X0_+(X1_-X0_)*i//NX,Y0_+(Y1_-Y0_)*j//NY,X0_+(X1_-X0_)*(i+1)//NX,Y0_+(Y1_-Y0_)*(j+1)//NY]
                if not os.path.exists(p): shoot(*b,SC,spp,p); json.dump(b,open(p+'.json','w'))
    elif a[1]=='wide': layer('main',OB); os.makedirs(O+'tmp/tiles_wide',exist_ok=True); [shoot(x_*512,0,(x_+1)*512,int(round(H*.25)),.25,int(os.environ.get('SPP','32')),O+f'tmp/tiles_wide/{x_}.exr') or json.dump([x_*512,0,(x_+1)*512,884],open(O+f'tmp/tiles_wide/{x_}.exr.json','w')) for x_ in range(4)]
    elif a[1]=='leaf':                                                       # light per point for the few things that move: door leaf, ski sign
        res={}; r.bake.target='VERTEX_COLORS'; c.samples=int(os.environ.get('SPP','64')); wh=material('white',lambda:diffuse((.8,.8,.8)))
        for n in('Lpaint','sign','signiron'):
            o=OB[n]; me=o.data; at_=me.color_attributes.new('L','FLOAT_COLOR','POINT'); me.color_attributes.active_color=at_; me.materials[0]=wh; o.visible_camera=True
            for x in bpy.data.objects: x.select_set(x is o)
            bpy.context.view_layer.objects.active=o; f=turn(); bpy.ops.object.bake(type='COMBINED'); f.close(); b=np.zeros(len(me.vertices)*4,np.float32); me.color_attributes['L'].data.foreach_get('color',b); res[n]=b.reshape(-1,4)[:,:3]/.8; print(n,res[n].mean(0))
        np.savez(O+'tmp/leaf_light.npz',**res)
    print('END',round(time.time()-t0,1))
