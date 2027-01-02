# closed, scanned boulders (Poly Haven, CC0) at his sides and behind him, each a different stone, with snow on top and snow banked against the foot; light painted by Cycles.
# reads tmp/net.npz ; writes tmp/net2.npz (snow with the banks), tmp/boulders.npz , tmp/boulders.png (16 bit root of the light). python build/boulders.py [only n]
import bpy,sys,os,time,json,numpy as np
D_=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D_); O=os.path.abspath(D_+'/..')+'/'; os.chdir(O)
from nodes import *; import nodes as q; import matte; from scipy_free import bil; from mathutils import Vector
CELL=768; NC=4
# scan, part of it, azimuth, distance, size, turn, tilt, how deep it sits, height factor
L=[('namaqualand_boulder_04',0,52,3.9,1.35,255,9,.40,.80),('rock_moss_set_02',4,57.5,3.05,.52,200,-6,.36,1.),('namaqualand_boulder_03',0,68,5.4,2.05,205,-5,.38,.86),('rock_moss_set_01',1,79,3.5,.70,120,12,.36,1.),
   ('namaqualand_boulder_06',0,92,4.4,1.45,75,-10,.36,1.1),('stone_01',0,112,3.6,1.05,20,6,.36,1.05),('namaqualand_boulder_02',0,140,4.6,2.1,160,4,.34,1.),('rock_09',0,164,3.7,1.15,75,28,.30,1.25),
   ('namaqualand_boulder_04',0,-168,4.7,1.9,110,5,.36,.9),('rock_moss_set_02',1,-141,3.4,.85,40,-9,.36,1.),('namaqualand_boulder_05',0,-116,3.9,1.35,150,-8,.34,1.3),('rock_moss_set_01',3,-103,3.0,.55,310,8,.36,1.),
   ('namaqualand_boulder_03',0,-90,5.0,1.85,20,9,.40,.95),('stone_01',0,-77,3.7,.92,215,-7,.36,1.),('rock_moss_set_01',0,-64.5,5.0,1.50,190,-10,.34,1.),('rock_moss_set_02',5,-56.5,3.6,.60,95,5,.36,1.)]
z=np.load('tmp/net.npz'); Z0=z['z'].astype(np.float32); az=z['az']; r=z['r']; A,Rr=np.meshgrid(az,r); X,Y=Rr*np.sin(A),Rr*np.cos(A); AZ_=np.append(az,az[0]+2*np.pi)
def H(Z,x,y):
    ZZ=np.concatenate([Z,Z[:,:1]],1); a=np.arctan2(x,y); a=np.where(a<az[0],a+2*np.pi,a); return bil(ZZ,np.interp(np.hypot(x,y),r,np.arange(len(r))),np.interp(a,AZ_,np.arange(len(AZ_))))
def nz(x,y,lam,sd): g=np.random.default_rng(sd).standard_normal((64,64)).astype(np.float32); u,v=(x/lam)%62,(y/lam)%62; return bil(g,v,u)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; t0=time.time(); T={}
def scan(n):
    if n in T: return T[n]
    old=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{O}dl/{n}/{n}.gltf'); new=[o for o in bpy.data.objects if o not in old]; bpy.context.view_layer.update(); out=[]
    for o in new:
        if o.type!='MESH': continue
        o.data.transform(o.matrix_world); im={}
        for nd in o.data.materials[0].node_tree.nodes:
            if nd.type=='TEX_IMAGE' and nd.image: k=(nd.image.name+nd.image.filepath).lower(); im['nor' if 'nor' in k else 'arm' if('arm' in k or 'rough' in k) else 'diff']=nd.image
        out.append((o.data,im))
    for o in new: bpy.data.objects.remove(o)
    T[n]=out; return out
MEAN={}
def mean(im):
    if im.name not in MEAN: px=np.zeros(im.size[0]*im.size[1]*4,np.float32); im.pixels.foreach_get(px); px=px.reshape(-1,4)[::97,:3]; MEAN[im.name]=float((np.where(px<.04,px/12.92,((px+.055)/1.055)**2.4)@np.array([.25,.6,.15])).mean())
    return MEAN[im.name]
def rockm(im):
    def f():
        P,N,NG=geom(); u=q._n('ShaderNodeUVMap',uv_map='UVMap'); U=V(u.outputs[0],True); d=tex(im['diff'],U); L_=lum(d)*(1/mean(im['diff'])); hue=d*(1/mean(im['diff'])); c=attr('C'); w=noise(P,1.9,5.,.62); w2=noise(P,7.,5.,.66); fine=noise(P,34.,3.,.6)
        nm=q._n('ShaderNodeNormalMap',uv_map='UVMap'); im['nor'].colorspace_settings.name='Non-Color'; q._in(nm.inputs[1],tex(im['nor'],U)); nm.inputs[0].default_value=1.7; NN=V(nm.outputs[0],True)
        L2=L_**1.35; rock=mix(vec(L2,L2,L2),hue*L_**.35,.16)*vec(.148,.148,.143)*(.50+w*1.0); rock=mix(rock,rock*vec(1.18,.98,.74),smooth(.52,.70,w2)*.5); lich=smooth(.63,.70,noise(P,13.,4.,.7)*.6+w*.42)*smooth(.2,.5,N.z+.3); rock=mix(rock,(.235,.232,.205),lich*.45)
        sn=mx(smooth(.44,.56,c.x+(w2-.5)*.75+(fine-.5)*.35),smooth(.045,.015,c.y+(w-.5)*.10+(w2-.5)*.10+(fine-.5)*.05)); sn=mx(sn,smooth(.80,.90,N.z*.5+NN.z*.5+(w2-.5)*.8+(fine-.5)*.4)*.9); snow=mix((.80,.835,.885),(.89,.91,.945),w2); frost_=smooth(.45,.75,NN.z*.6+(fine-.5)*.9+(w2-.5)*.6)*.30
        diffuse(mix(mix(rock,snow,frost_),snow,sn),mix(NN,q.bump(w2*.03+fine*.008,1.,.7),sn))
    return f
def snowm(): P,N,NG=geom(); diffuse((.86,.885,.925))
Z=Z0.copy(); inst=[]; only=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 and sys.argv[1]=='only' else None; META=[]   # only 0,14: paint just these again and put them in place of the old ones
for i,(n,part,a,dist,size,yaw,tilt,sink,up) in enumerate(L):
    me,im=scan(n)[part]; me=me.copy(); P=np.zeros(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',P); P=P.reshape(-1,3).astype(np.float64); a_,b_=P.min(0),P.max(0); P-=(a_+b_)/2; s=size/max((b_-a_)[:2]); c,s_=np.cos(np.radians(yaw)),np.sin(np.radians(yaw)); ct,st=np.cos(np.radians(tilt)),np.sin(np.radians(tilt)); M=np.array([[c,-s_,0],[s_,c,0],[0,0,1]])@np.array([[1,0,0],[0,ct,-st],[0,st,ct]]); P=(P@M.T)*s*[1,1,up]; h=np.ptp(P[:,2]); x0,y0=dist*np.sin(np.radians(a)),dist*np.cos(np.radians(a)); foot=float(H(Z0,np.array([x0]),np.array([y0]))[0]); P+=[x0,y0,foot+h*(.5-sink)]
    me.vertices.foreach_set('co',P.astype(np.float32).ravel()); me.update(); META.append((x0,y0,foot,size)); inst.append(dict(me=me,im=im,x=x0,y=y0,size=size,h=h*(1-sink),P=P[::7]))
    # snow banks up round the foot, more on the side away from the wind and uphill, with a hollow blown out in front
    from math import pi
    near=np.hypot(X-x0,Y-y0)<size*2.2; q_=P[np.abs(P[:,2]-foot-.02)<.06*size+.03][:,:2]; q_=q_[::max(1,len(q_)//500)]
    if len(q_): xx,yy=X[near],Y[near]; d=np.sqrt(((xx[:,None]-q_[None,:,0])**2+(yy[:,None]-q_[None,:,1])**2).min(1)); side_=((xx-x0)*.8+(yy-y0)*.35)/(np.hypot(xx-x0,yy-y0)+1e-6); g=.15*size**.7*np.exp(-(d/(.26*size+.06))**1.2)*(.62+.5*side_+.35*nz(xx,yy,.35,i)); Z[near]+=np.clip(g,0,.3).astype(np.float32)
np.savez('tmp/net2.npz',z=Z,az=az,r=r,nf=z['nf']); print('snow banks',round(float((Z-Z0).max()),3))
# the snow round him, for shade and thrown light
nr,na=Z.shape; ZZ=np.concatenate([Z,Z[:,:1]],1); XX=np.concatenate([X,X[:,:1]],1); YY=np.concatenate([Y,Y[:,:1]],1); i=np.arange(nr*(na+1)).reshape(nr,na+1); a,b,c,d=i[:-1,:-1].ravel(),i[:-1,1:].ravel(),i[1:,1:].ravel(),i[1:,:-1].ravel(); I=np.concatenate([np.stack([a,c,b],1),np.stack([a,d,c],1)]); me=bpy.data.meshes.new('snow'); me.from_pydata(np.stack([XX,YY,ZZ],-1).reshape(-1,3).tolist(),[],I.tolist()); me.materials.append(material('snow',snowm)); sc.collection.objects.link(bpy.data.objects.new('snow',me))
l=np.load(O+'tmp/light.npy').astype(np.float32); l=np.roll(l,-l.shape[1]//4,1)[::-1]; im=bpy.data.images.new('w',l.shape[1],l.shape[0],float_buffer=True); im.colorspace_settings.name='Linear Rec.709'; im.pixels.foreach_set(np.dstack([l,np.ones(l.shape[:2],np.float32)]).ravel())
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; t=w.node_tree; e=t.nodes.new('ShaderNodeTexEnvironment'); e.image=im; bg=t.nodes['Background']; t.links.new(e.outputs[0],bg.inputs[0]); su=bpy.data.lights.new('s','SUN'); su.angle=np.radians(24); su.energy=.5; su.color=(1,.766,.61); so=bpy.data.objects.new('s',su); sc.collection.objects.link(so); so.rotation_euler=Vector((.5,.48,.72)).to_track_quat('Z','Y').to_euler()
objs=[]
for k,q_ in enumerate(inst):
    me=q_['me']; me.materials.clear(); me.materials.append(material(f'r{k}',rockm(q_['im']))); o=bpy.data.objects.new(f'b{k}',me); sc.collection.objects.link(o); n=len(me.polygons); want=int(3200+4200*min(1,q_['size']/1.6)); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,want/n); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); m2=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=m2; me=m2
    nv=len(me.vertices); P=np.zeros(nv*3,np.float32); me.vertices.foreach_get('co',P); P=P.reshape(-1,3); N=np.zeros(nv*3,np.float32); me.vertices.foreach_get('normal',N); N=N.reshape(-1,3); E_=np.zeros(len(me.edges)*2,np.int32); me.edges.foreach_get('vertices',E_); E_=E_.reshape(-1,2)
    # a cap of snow on all that looks up: the faces there rise and grow smooth
    cap=np.clip((N[:,2]-.48)/.30,0,1); 
    for _ in range(3): acc=cap.copy(); cn=np.ones(nv); np.add.at(acc,E_[:,0],cap[E_[:,1]]); np.add.at(acc,E_[:,1],cap[E_[:,0]]); np.add.at(cn,E_[:,0],1); np.add.at(cn,E_[:,1],1); cap=acc/cn
    cap*=np.clip(.75+.55*nz(P[:,0],P[:,1],.28,50+k),0,1.2); Q=P.copy()
    for _ in range(4): acc=Q.copy(); np.add.at(acc,E_[:,0],Q[E_[:,1]]); np.add.at(acc,E_[:,1],Q[E_[:,0]]); Q=Q+(acc/cn[:,None]-Q)*(np.clip(cap,0,1)*.7)[:,None]
    Q[:,2]+=(.035+.040*q_['size'])*np.clip(cap,0,1.2)**.8*(1+.25*nz(P[:,0],P[:,1],.12,90+k)); me.vertices.foreach_set('co',Q.ravel()); me.update(); up=Q[:,2]-H(Z,Q[:,0],Q[:,1]); at_=me.color_attributes.new('C','FLOAT_COLOR','POINT'); at_.data.foreach_set('color',np.c_[np.clip(cap,0,1),np.clip(up,0,1),np.zeros(nv),np.ones(nv)].astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
    # what lies deep under the snow is not needed
    import bmesh; bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[v for v,u_ in zip(bm.verts,up) if u_<-.10],context='VERTS'); bm.to_mesh(me); bm.free(); me.uv_layers[0].name='UVMap'; me.uv_layers.new(name='B'); me.uv_layers['B'].active=True; me.uv_layers['B'].active_render=False; me.uv_layers['UVMap'].active_render=True
    for o_ in bpy.data.objects: o_.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=np.radians(70),island_margin=.006,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); objs.append(o)
print('forms',round(time.time()-t0,1),flush=True)
r_=sc.render; r_.engine='CYCLES'; r_.threads_mode='FIXED'; r_.threads=2; sc.cycles.samples=int(os.environ.get('SPP','48')); sc.cycles.max_bounces=3; sc.cycles.diffuse_bounces=3; r_.bake.margin=10; r_.bake.use_clear=True
AT=np.zeros((CELL*NC,CELL*NC,3),np.float32); out=dict(p=[],u=[],i=[],n=[]); base=0
for k,o in enumerate(objs):
    if only is not None and k not in only: continue
    img=bpy.data.images.new(f'bake{k}',CELL,CELL,float_buffer=True); img.colorspace_settings.name='Linear Rec.709'; nt=o.data.materials[0].node_tree; nd=nt.nodes.new('ShaderNodeTexImage'); nd.image=img; nt.nodes.active=nd
    for n_ in nt.nodes: n_.select=n_==nd
    for o_ in bpy.data.objects: o_.select_set(o_ is o)
    bpy.context.view_layer.objects.active=o; o.data.uv_layers['B'].active=True; f=matte.turn(); bpy.ops.object.bake(type='COMBINED'); f.close(); px=np.zeros(CELL*CELL*4,np.float32); img.pixels.foreach_get(px); y,x=divmod(k,NC); AT[y*CELL:(y+1)*CELL,x*CELL:(x+1)*CELL]=px.reshape(CELL,CELL,4)[::-1,:,:3]
    me=o.data; me.calc_loop_triangles(); tl=np.array([t.loops for t in me.loop_triangles]); vi=np.zeros(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',vi); uv=np.zeros(len(me.loops)*2,np.float32); me.uv_layers['B'].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); P=np.array([v.co for v in me.vertices]); N=np.array([v.normal for v in me.vertices]); key=np.stack([vi,(uv[:,0]*4096).astype(int),(uv[:,1]*4096).astype(int)],1); un,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); out['p'].append(P[vi[ix]]); out['n'].append(N[vi[ix]]); out['u'].append(np.stack([(x+uv[ix,0])/NC,(y+1-uv[ix,1])/NC],1)); out['i'].append(inv.ravel()[tl]+base); base+=len(ix); print(k,L[k][0],len(tl),'triangles',round(time.time()-t0,1),flush=True)
new={k:np.concatenate(v).astype(np.float32 if k!='i' else np.uint32) for k,v in out.items()}
if only is not None:                                                          # which stone a point belongs to follows from its place in the picture
    old=np.load('tmp/boulders.npz'); cell=lambda u:np.floor(np.clip(u[:,1],0,.99999)*NC).astype(int)*NC+np.floor(np.clip(u[:,0],0,.99999)*NC).astype(int); keep=~np.isin(cell(old['u']),only); m=np.cumsum(keep)-1; I=old['i'][keep[old['i']].all(1)]; A2=np.load('tmp/boulders_light.npy').astype(np.float32)
    for k in only: y,x=divmod(k,NC); A2[y*CELL:(y+1)*CELL,x*CELL:(x+1)*CELL]=AT[y*CELL:(y+1)*CELL,x*CELL:(x+1)*CELL]
    AT=A2; n0=int(keep.sum()); new=dict(p=np.concatenate([old['p'][keep],new['p']]),u=np.concatenate([old['u'][keep],new['u']]),n=np.concatenate([old['n'][keep],new['n']]),i=np.concatenate([m[I],new['i']+n0]).astype(np.uint32))
new['meta']=np.array(META); np.savez('tmp/boulders.npz',**new); np.save('tmp/boulders_light.npy',AT.astype(np.float16)); print('END',AT.max(),np.median(AT[AT>0]))
