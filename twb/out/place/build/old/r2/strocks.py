# scanned cliffs and boulders (Poly Haven, CC0) for the snow round the station: fewer triangles, colour per point -> tmp/strocks.npz
import bpy,os,numpy as np
O=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))+'/'; out={}
for f,n in(('namaqualand_cliff_01',14000),('namaqualand_cliff_02',16000),('namaqualand_boulder_03',2800),('namaqualand_boulder_04',2800),('rock_face_02',5000)):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{O}dl/{f}/{f}.gltf'); ob=max((o for o in bpy.data.objects if o.type=='MESH'),key=lambda o:len(o.data.polygons)); im=[i for i in bpy.data.images if 'diff' in i.name or 'diff' in i.filepath][0]; w,h=im.size; px=np.zeros(w*h*4,np.float32); im.pixels.foreach_get(px); px=px.reshape(h,w,4)[...,:3]
    from numpy import cumsum
    k=8; q=px[:h//k*k,:w//k*k].reshape(h//k,k,w//k,k,3).mean((1,3))
    m=ob.modifiers.new('d','DECIMATE'); m.ratio=min(1,n/len(ob.data.polygons)); bpy.context.view_layer.update(); e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=e.to_mesh(); me.calc_loop_triangles(); MW=np.array(ob.matrix_world); P=np.array([v.co for v in me.vertices]); P=P@MW[:3,:3].T+MW[:3,3]; N=np.array([v.normal for v in me.vertices])@np.linalg.inv(MW[:3,:3]); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    I=np.array([t.vertices for t in me.loop_triangles]); uv=np.zeros(len(me.loops)*2,np.float32); me.uv_layers.active.data.foreach_get('uv',uv); uv=uv.reshape(-1,2)%1; vi=np.array([l.vertex_index for l in me.loops]); c=q[(uv[:,1]*(h//k)).astype(int).clip(0,h//k-1),(uv[:,0]*(w//k)).astype(int).clip(0,w//k-1)]; C=np.zeros((len(P),3)); cnt=np.zeros(len(P)); np.add.at(C,vi,c); np.add.at(cnt,vi,1); C/=np.maximum(cnt,1)[:,None]
    out[f+'/p'],out[f+'/n'],out[f+'/i'],out[f+'/c']=P.astype(np.float32),N.astype(np.float32),I.astype(np.uint32),C.astype(np.float32); print(f,len(P),len(I),P.min(0).round(2),P.max(0).round(2),C.mean(0).round(3))
np.savez(O+'tmp/strocks.npz',**out)
