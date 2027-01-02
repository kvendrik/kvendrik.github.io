# a small language for Blender shader nodes: a+b, a*b, noise(...), tex(...), smooth(a,b,x), mix(a,b,t). Used by matte.py and boulders.py
import bpy
T=None
def use(tree):
    global T; T=tree; T.nodes.clear()
def _n(t,**kw):
    n=T.nodes.new(t)
    for k,v in kw.items(): setattr(n,k,v)
    return n
def _in(s,v):
    if isinstance(v,V): T.links.new(v.s,s)
    elif v is not None:
        if hasattr(s.default_value,'__len__'):
            v=[v]*3 if not hasattr(v,'__len__') else list(v); s.default_value=(v+[1.])[:len(s.default_value)]
        else: s.default_value=v
def isv(x): return (isinstance(x,V) and x.vec) or (not isinstance(x,V) and hasattr(x,'__len__'))
def _m(op,*a,clamp=False):
    if any(isv(x) for x in a) and op in('ADD','SUBTRACT','MULTIPLY','DIVIDE','MINIMUM','MAXIMUM','ABSOLUTE','FLOOR','FRACTION','MODULO'):
        n=_n('ShaderNodeVectorMath',operation=op)
        for s,x in zip(n.inputs,a): _in(s,x if isv(x) or isinstance(x,V) else [x]*3)
        return V(n.outputs[0],True)
    n=_n('ShaderNodeMath',operation=op,use_clamp=clamp)
    for s,x in zip(n.inputs,a): _in(s,x)
    return V(n.outputs[0])
class V:
    def __init__(s,sock,vec=False): s.s=sock; s.vec=vec
    __add__=lambda a,b:_m('ADD',a,b); __radd__=lambda a,b:_m('ADD',b,a); __sub__=lambda a,b:_m('SUBTRACT',a,b); __rsub__=lambda a,b:_m('SUBTRACT',b,a); __mul__=lambda a,b:_m('MULTIPLY',a,b); __rmul__=lambda a,b:_m('MULTIPLY',b,a); __truediv__=lambda a,b:_m('DIVIDE',a,b); __rtruediv__=lambda a,b:_m('DIVIDE',b,a); __neg__=lambda a:_m('MULTIPLY',a,-1.); __pow__=lambda a,b:_m('POWER',a,b); __abs__=lambda a:_m('ABSOLUTE',a)
    def _c(s,i):
        if not hasattr(s,'_x'): n=_n('ShaderNodeSeparateXYZ'); T.links.new(s.s,n.inputs[0]); s._x=n.outputs
        return V(s._x[i])
    x=property(lambda s:s._c(0)); y=property(lambda s:s._c(1)); z=property(lambda s:s._c(2))
vec=lambda x,y,z:(lambda n:([_in(s,v) for s,v in zip(n.inputs,(x,y,z))],V(n.outputs[0],True))[1])(_n('ShaderNodeCombineXYZ'))
floor=lambda a:_m('FLOOR',a); fract=lambda a:_m('FRACT',a) if not isv(a) else _m('FRACTION',a); mn=lambda a,b:_m('MINIMUM',a,b); mx=lambda a,b:_m('MAXIMUM',a,b); sin=lambda a:_m('SINE',a); clamp=lambda a:_m('ADD',a,0.,clamp=True); gt=lambda a,b:_m('GREATER_THAN',a,b); exp=lambda a:_m('EXPONENT',a); sqrt=lambda a:_m('SQRT',a)
def dot(a,b): n=_n('ShaderNodeVectorMath',operation='DOT_PRODUCT'); _in(n.inputs[0],a); _in(n.inputs[1],b); return V(n.outputs['Value'])
def cross(a,b): n=_n('ShaderNodeVectorMath',operation='CROSS_PRODUCT'); _in(n.inputs[0],a); _in(n.inputs[1],b); return V(n.outputs[0],True)
def norm(a): n=_n('ShaderNodeVectorMath',operation='NORMALIZE'); _in(n.inputs[0],a); return V(n.outputs[0],True)
def smooth(a,b,x):
    n=_n('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP',clamp=True); 
    if a>b: a,b=b,a; f=(1.,0.)
    else: f=(0.,1.)
    for s,v in zip(n.inputs,(x,a,b,*f)): _in(s,v)
    return V(n.outputs[0])
def lin(a,b,x,c=0.,d=1.):
    n=_n('ShaderNodeMapRange',clamp=True); [_in(s,v) for s,v in zip(n.inputs,(x,a,b,c,d))]; return V(n.outputs[0])
def mix(a,b,t):
    if isv(a) or isv(b): n=_n('ShaderNodeMix',data_type='RGBA'); _in(n.inputs[0],t); _in(n.inputs[6],a if isv(a) or isinstance(a,V) else [a]*3); _in(n.inputs[7],b if isv(b) or isinstance(b,V) else [b]*3); return V(n.outputs[2],True)
    n=_n('ShaderNodeMix',data_type='FLOAT'); _in(n.inputs[0],t); _in(n.inputs[2],a); _in(n.inputs[3],b); return V(n.outputs[0])
def noise(p,scale=1.,detail=2.,rough=.5,dist=0.,color=False,lac=2.):
    n=_n('ShaderNodeTexNoise',noise_dimensions='3D'); _in(n.inputs['Vector'],p); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=detail; n.inputs['Roughness'].default_value=rough; n.inputs['Lacunarity'].default_value=lac; n.inputs['Distortion'].default_value=dist; return V(n.outputs[1 if color else 0],color)
def cells(p,scale=1.,feature='F1',rand=1.,out='Distance'): n=_n('ShaderNodeTexVoronoi',feature=feature); _in(n.inputs['Vector'],p); n.inputs['Scale'].default_value=scale; n.inputs['Randomness'].default_value=rand; return V(n.outputs[out],out=='Color')
def white(p): n=_n('ShaderNodeTexWhiteNoise',noise_dimensions='3D'); _in(n.inputs[0],p); return V(n.outputs[0])
def attr(name,alpha=False): n=_n('ShaderNodeAttribute',attribute_name=name); return V(n.outputs['Alpha'] if alpha else n.outputs['Color'],not alpha)
def geom(): n=_n('ShaderNodeNewGeometry'); return V(n.outputs['Position'],True),V(n.outputs['Normal'],True),V(n.outputs['True Normal'],True)
_im={}
def image(path,srgb=True):
    k=(path,srgb)
    if k not in _im: i=bpy.data.images.load(path,check_existing=False); i.colorspace_settings.name='sRGB' if srgb else 'Non-Color'; _im[k]=i
    return _im[k]
def tex(path,p,srgb=True,box=None,alpha=False):
    n=_n('ShaderNodeTexImage',interpolation='Linear'); n.image=image(path,srgb) if isinstance(path,str) else path; _in(n.inputs[0],p)
    if box is not None: n.projection='BOX'; n.projection_blend=box
    return V(n.outputs[1],False) if alpha else V(n.outputs[0],True)
lum=lambda c:dot(c,(.25,.6,.15))
def bump(h,dist,strength=1.,normal=None): n=_n('ShaderNodeBump'); n.inputs['Strength'].default_value=strength; n.inputs['Distance'].default_value=dist; _in(n.inputs['Height'],h); _in(n.inputs['Normal'],normal); return V(n.outputs[0],True)
def tilt(N,dx,dy,dz=0.): return norm(N+vec(dx,dy,dz))
def out(color,rough=.8,normal=None,spec=.3,metal=0.,disp=None,sss=0.,emit=None,alpha=None):
    o=_n('ShaderNodeOutputMaterial'); b=_n('ShaderNodeBsdfPrincipled'); _in(b.inputs['Base Color'],color); _in(b.inputs['Roughness'],rough); _in(b.inputs['Specular IOR Level'],spec); _in(b.inputs['Metallic'],metal)
    if normal is not None: _in(b.inputs['Normal'],normal)
    if emit is not None: _in(b.inputs['Emission Color'],emit); b.inputs['Emission Strength'].default_value=1.
    if alpha is not None: _in(b.inputs['Alpha'],alpha)
    T.links.new(b.outputs[0],o.inputs[0]); return b
def diffuse(color,normal=None):
    o=_n('ShaderNodeOutputMaterial'); b=_n('ShaderNodeBsdfDiffuse'); _in(b.inputs[0],color); 
    if normal is not None: _in(b.inputs['Normal'],normal)
    T.links.new(b.outputs[0],o.inputs[0]); return b
def emission(color,k=1.): o=_n('ShaderNodeOutputMaterial'); b=_n('ShaderNodeEmission'); _in(b.inputs[0],color); _in(b.inputs[1],k); T.links.new(b.outputs[0],o.inputs[0]); return b
def material(name,f):
    m=bpy.data.materials.new(name); m.use_nodes=True; use(m.node_tree); f(); return m
