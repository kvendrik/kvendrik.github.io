"""Render a model to relightable cards (albedo+alpha, view-space normal). usage: cards.py MODEL.gltf OUT_PREFIX "az[,az...]" [RES] [OBJ_INDEX]"""

import sys, math, bpy, mathutils, numpy as np

src, out, azs = sys.argv[1:4]
RES = int(sys.argv[4]) if len(sys.argv) > 4 else 512
only = sys.argv[5] if len(sys.argv) > 5 else ''
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
if src.endswith('.blend'):
    bpy.ops.wm.open_mainfile(filepath=src)
    sc = bpy.context.scene
elif src.endswith('.npz'):  # v, f, c (vertex colour): our own palms
    d = np.load(src)
    me = bpy.data.meshes.new('m')
    me.from_pydata(d['v'].tolist(), [], d['f'].tolist())
    at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', np.c_[d['c'], np.ones(len(d['c']))].astype(np.float32).ravel())
    ma = bpy.data.materials.new('m')
    ma.use_nodes = True
    n = ma.node_tree.nodes.new('ShaderNodeAttribute')
    n.attribute_name = 'Col'
    ma.node_tree.links.new(
        n.outputs[0],
        next(k for k in ma.node_tree.nodes if k.type == 'BSDF_PRINCIPLED').inputs['Base Color'],
    )
    me.materials.append(ma)
    sc.collection.objects.link(bpy.data.objects.new('m', me))
else:
    bpy.ops.import_scene.gltf(filepath=src)
obs = [o for o in sc.objects if o.type == 'MESH']
obs.sort(key=lambda o: o.name)
print('objects', [(o.name, len(o.data.polygons)) for o in obs])
if only:
    keep = [obs[int(i)] for i in only.split('+')]
    for o in obs:
        if o not in keep:
            o.hide_render = True
    obs = keep
bpy.context.view_layer.update()
P = np.array([o.matrix_world @ mathutils.Vector(c) for o in obs for c in o.bound_box])
lo, hi = P.min(0), P.max(0)
c = (lo + hi) / 2
H = hi[2] - lo[2]
Wd = max(hi[0] - lo[0], hi[1] - lo[1])
S = max(H, Wd) * 1.02
print('SIZE', *(np.round(hi - lo, 3)), 'S', round(S, 3), 'base', round(lo[2], 3))
sc.render.engine = 'CYCLES'
cy = sc.cycles
cy.device = 'CPU'
cy.samples = 24
cy.use_denoising = False
cy.max_bounces = 0
cy.transparent_max_bounces = 48
cy.pixel_filter_type = 'BLACKMAN_HARRIS'
sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = RES
sc.view_settings.view_transform = 'Raw'
sc.render.image_settings.file_format = 'OPEN_EXR'
sc.render.image_settings.color_mode = 'RGBA'
sc.render.image_settings.color_depth = '16'
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam)
sc.camera = cam
cam.data.type = 'ORTHO'
cam.data.ortho_scale = S
cam.data.clip_end = 1000
mats = {m for o in obs for m in o.data.materials if m}
info = {}
for m in mats:
    m.use_nodes = True
    nt = m.node_tree
    b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    o = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    em = nt.nodes.new('ShaderNodeEmission')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mx = nt.nodes.new('ShaderNodeMixShader')
    g = nt.nodes.new('ShaderNodeNewGeometry')
    vt = nt.nodes.new('ShaderNodeVectorTransform')
    vt.vector_type = 'NORMAL'
    vt.convert_from = 'WORLD'
    vt.convert_to = 'CAMERA'
    ma = nt.nodes.new('ShaderNodeVectorMath')
    ma.operation = 'MULTIPLY_ADD'
    ma.inputs[1].default_value = (0.5, 0.5, -0.5)
    ma.inputs[2].default_value = (0.5, 0.5, 0.5)
    nt.links.new(g.outputs['Normal'], vt.inputs[0])
    nt.links.new(vt.outputs[0], ma.inputs[0])
    bc, al = b.inputs['Base Color'], b.inputs['Alpha']
    if al.is_linked:
        nt.links.new(al.links[0].from_socket, mx.inputs[0])
    else:
        mx.inputs[0].default_value = al.default_value
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], o.inputs['Surface'])
    col = (bc.links[0].from_socket if bc.is_linked else None, tuple(bc.default_value))
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 1
    ao.inputs['Distance'].default_value = S * 0.22
    info[m] = (nt, em, ma, col, ao)
for a in azs.split(','):
    r = math.radians(float(a))
    cam.location = (c[0] + math.sin(r) * S * 4, c[1] - math.cos(r) * S * 4, lo[2] + S / 2)
    cam.rotation_euler = (math.pi / 2, 0, r)
    for k in sys.argv[6] if len(sys.argv) > 6 else 'cna':
        for nt, em, ma, (sock, val), ao in info.values():
            if k == 'a':
                nt.links.new(ao.outputs['AO'], em.inputs[0])
            elif k == 'n':
                nt.links.new(ma.outputs[0], em.inputs[0])
            elif sock:
                nt.links.new(sock, em.inputs[0])
            else:
                for l in list(em.inputs[0].links):
                    nt.links.remove(l)
                em.inputs[0].default_value = val
        sc.render.filepath = f'{out}_{a}_{k}.exr'
        bpy.ops.render.render(write_still=True)
