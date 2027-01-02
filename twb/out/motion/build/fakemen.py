# a dummy out/men/men.glb after the contract in MEN.md (five men, parts, loose things, empties), to test the automatic switch: python3 -I fakemen.py -> ../tmp/fakemen.glb
import json,struct,copy,numpy as np
D='/tmp/twb/out/motion/';b=open(D+'standin.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);buf=bytearray(b[28+n:]);N0=j['nodes'];o=copy.deepcopy(j);o['nodes']=[];o['skins']=[];roots=[]
def put(a,ct,ty):
    while len(buf)%4: buf.append(0)
    o['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes));d=dict(bufferView=len(o['bufferViews'])-1,componentType=ct,count=len(a),type=ty)
    if ty=='VEC3': d['min']=a.min(0).tolist();d['max']=a.max(0).tolist()
    buf.extend(a.tobytes());o['accessors'].append(d);return len(o['accessors'])-1
def box(parts,name):
    V=[];I=[];Nn=[]
    for (cx,cy,cz),(sx,sy,sz) in parts:
        for ax in range(3):
            for s in(-1,1):
                k=len(V);u,v=[(1,2),(2,0),(0,1)][ax]
                for a,bb in((-1,-1),(1,-1),(1,1),(-1,1)): p=[0,0,0];p[ax]=s;p[u]=a*s;p[v]=bb;V.append([cx+p[0]*sx/2,cy+p[1]*sy/2,cz+p[2]*sz/2]);q=[0,0,0];q[ax]=s;Nn.append(q)
                I+=[k,k+1,k+2,k,k+2,k+3]
    o['meshes'].append(dict(name=name,primitives=[dict(attributes=dict(POSITION=put(np.array(V,'<f4'),5126,'VEC3'),NORMAL=put(np.array(Nn,'<f4'),5126,'VEC3')),indices=put(np.array(I,'<u2'),5123,'SCALAR'),material=0)]));return len(o['meshes'])-1
part=box([((0,.0,.12),(.12,.05,.05))],'part')
for m,name in enumerate(['guardHood','guardHat','guardPack','guardScarf','garrow']):
    base=len(o['nodes']);suf='' if m==0 else f'.{m:03d}'
    for i,x in enumerate(N0[:-1]):
        y=copy.deepcopy(x);y['name']=x['name']+suf;y['extras']={}
        if 'children' in y: y['children']=[c+base for c in y['children']]
        if 'skin' in y: y['skin']=m
        o['nodes'].append(y)
    names=[x['name'] for x in N0];f=lambda q:base+names.index(q)
    def empty(par,nm,t,mesh=None):
        e=dict(name=nm+suf,translation=t);
        if mesh is not None: e['mesh']=mesh
        o['nodes'].append(e);o['nodes'][f(par)].setdefault('children',[]).append(len(o['nodes'])-1)
    empty('hand_r','gripR',[-.04,.09,.01]);empty('hand_l','gripL',[.04,.09,.01]);empty('Head','mouth',[0,.03,.1])
    if name=='garrow': [empty('Head',q,[0,h,.0],part) for q,h in(('mask',.0),('gogglesDown',.07),('gogglesUp',.17),('face',.03))]
    o['skins'].append(dict(joints=[base+i for i in j['skins'][0]['joints']],inverseBindMatrices=0));root=[i for i in range(len(N0)-1) if not any(i in x.get('children',[]) for x in N0[:-1])];o['nodes'].append(dict(name=name,children=[base+i for i in root],translation=[m*1.5,0,0]));roots.append(len(o['nodes'])-1)
# the carbine lies along x here, muzzle to -x, 0 somewhere else
for nm,ps in dict(carbine=[((-.35,1,0),(.36,.02,.02)),((-.05,1,0),(.25,.07,.05)),((.05,.92,0),(.03,.10,.03)),((-.06,.90,0),(.05,.15,.03)),((.23,.98,0),(.2,.11,.04))],fieldGlasses=[((0,0,0),(.14,.05,.12))],pot=[((0,.12,0),(.33,.24,.33)),((.2,.2,0),(.07,.02,.03)),((-.2,.2,0),(.07,.02,.03))],lighterG=[((0,0,0),(.03,.05,.012))],cigaretteG=[((0,0,.04),(.008,.008,.08))],drum=[((0,.4,0),(.6,.9,.6))]).items(): o['nodes'].append(dict(name=nm,mesh=box(ps,nm),translation=[9,0,0]));roots.append(len(o['nodes'])-1)
o['scenes'][0]['nodes']=roots;o['buffers']=[dict(byteLength=len(buf))];js=json.dumps(o,separators=(',',':')).encode();js+=b' '*(-len(js)%4);buf.extend(b'\0'*(-len(buf)%4));open(D+'tmp/fakemen.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+bytes(buf));print('ok',len(buf)//1024,'KB')
