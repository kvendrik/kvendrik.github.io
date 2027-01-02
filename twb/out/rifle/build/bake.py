# prep.blend -> work/bake_{A,B}_{bevel,ao,edge}.npy  : rounded normals, cavities, exposed edges. bake.py <size> <pass> [samples]
import bpy,os,sys,time,numpy as np
B=os.path.dirname(os.path.abspath(__file__)); W=B+'/../work'; N=int(sys.argv[1]); what=sys.argv[2]; S=int(sys.argv[3]) if len(sys.argv)>3 else 4; t0=time.time()
bpy.ops.wm.open_mainfile(filepath=W+'/prep.blend'); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=S; s.render.threads_mode='FIXED'; s.render.threads=2; s.cycles.use_denoising=False; s.cycles.use_adaptive_sampling=False
s.cycles.max_bounces=0
img={a:bpy.data.images.new('b'+a,N,N,float_buffer=True,alpha=True,is_data=True) for a in 'AB'}
for i in img.values(): i.generated_color=(0,0,0,0)
G=[o for o in bpy.data.objects if o.type=='MESH' and not o.name.startswith(('glass','lensIn'))]
for m in bpy.data.materials:
    nt=m.node_tree or (setattr(m,'use_nodes',True) or m.node_tree); nt.nodes.clear(); L=nt.links.new; n=nt.nodes.new
    out=n('ShaderNodeOutputMaterial'); em=n('ShaderNodeEmission'); L(em.outputs[0],out.inputs[0])
    if what=='bevel':
        b=n('ShaderNodeBevel'); b.samples=8; b.inputs['Radius'].default_value={'paint':.75,'rubber':1.0,'bright':.35,'steel':.45,'alu':.45}.get(m.name,.5)
        v=n('ShaderNodeVectorMath'); v.operation='MULTIPLY_ADD'; v.inputs[1].default_value=(.5,.5,.5); v.inputs[2].default_value=(.5,.5,.5); L(b.outputs[0],v.inputs[0]); L(v.outputs[0],em.inputs[0])
    else:
        a1=n('ShaderNodeAmbientOcclusion'); a1.only_local=True; a1.samples=8; c=n('ShaderNodeCombineColor')
        a2=n('ShaderNodeAmbientOcclusion'); a2.only_local=True; a2.samples=8; a3=n('ShaderNodeAmbientOcclusion'); a3.only_local=True; a3.samples=8
        d=(14,2.5,1.6) if what=='ao' else (2.7,10.,5.); ins=(0,0,1) if what=='ao' else (1,1,0)
        for a,di,i_ in zip((a1,a2,a3),d,ins): a.inputs['Distance'].default_value=di; a.inside=bool(i_)
        for k,a in enumerate((a1,a2,a3)): L(a.outputs['AO'],c.inputs[k])
        L(c.outputs[0],em.inputs[0])
    t=n('ShaderNodeTexImage'); t.image=img['A' if m.name=='paint' else 'B']; nt.nodes.active=t; t.select=True
bpy.ops.object.select_all(action='DESELECT')
for o in G:o.select_set(True)
bpy.context.view_layer.objects.active=G[0]
bpy.ops.object.bake(type='EMIT',margin=0,use_clear=False)
for a,i in img.items():
    p=np.empty(N*N*4,np.float32); i.pixels.foreach_get(p); p=p.reshape(N,N,4); np.save(f'{W}/bake_{a}_{what}.npy',p.astype(np.float16)); print(a,what,'cover',(p[...,3]>0).mean(),f'{time.time()-t0:.0f}s')
