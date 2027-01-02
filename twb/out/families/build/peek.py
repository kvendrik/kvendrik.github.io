import bpy,sys,glob,os
for f in sys.argv[1:]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f)
    print('==',os.path.basename(f))
    for o in bpy.data.objects:
        if o.type=='MESH':
            m=o.data; print(o.name,len(m.vertices),len(m.polygons),[ (s.material.name if s.material else None) for s in o.material_slots],'keys',len(m.shape_keys.key_blocks) if m.shape_keys else 0,[round(v,3) for v in o.dimensions], 'uv',[u.name for u in m.uv_layers])
        elif o.type=='ARMATURE': print('ARM',o.name,[b.name for b in o.data.bones][:90], [round(v,3) for v in o.scale],[round(v,3) for v in o.rotation_euler])
    for i in bpy.data.images: print('img',i.name,i.size[:])
    if f==sys.argv[1]:
        for o in bpy.data.objects:
            if o.type=='MESH' and o.data.shape_keys: print([k.name for k in o.data.shape_keys.key_blocks]);break
