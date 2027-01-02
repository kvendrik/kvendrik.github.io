# cable cars, ski sign, snow truck, crates and sandbags of the station as plain GLB files, from the same pieces the game's station is painted from (out/place/tmp/station.npz)
import numpy as np,json,struct,io,sys
from PIL import Image
OUT='tools/site/raw/'; import os; os.makedirs(OUT,exist_ok=True)
Z=np.load('out/place/tmp/station.npz'); names={k.split('/')[0] for k in Z.files}
def piece(g,lo=None,hi=None):
    P=Z[g+'/p'];N=Z[g+'/n'];I=Z[g+'/i'];C=Z[g+'/c'];U=Z[g+'/uv'] if g+'/uv' in Z.files else None
    if lo is not None: c=P[I].mean(1); I=I[((c>np.array(lo))&(c<np.array(hi))).all(1)]
    if not len(I): return None
    u,inv=np.unique(I,return_inverse=True); return [P[u],N[u],inv.reshape(-1,3),C[u],None if U is None else U[u]]
rng=np.random.default_rng(4)
def noise(P,f):                                                  # cheap smooth noise in space
    r=np.zeros(len(P))
    for s in range(7): d=rng.standard_normal(3);d/=np.linalg.norm(d); k=f*(.6+.35*s); r+=np.sin(P@d*k+rng.uniform(0,6.28))/(1+.35*s)
    return .5+.5*np.tanh(r*.7)
def painted(C,P): a=C[:,3:4]; ru=np.clip((noise(P,3.1)[:,None]*.55+noise(P,9.)[:,None]*.45)-(1-a)*.75,0,.5)*2; rust=np.array([.19,.075,.03]); return C[:,:3]*(.75+.3*noise(P,2.)[:,None])*(1-ru)+rust*ru
GREY=lambda v:(lambda C,P:np.tile(v,(len(P),1)))
# material: colour function, roughness, metalness, picture, opacity, emission
MAT={'paint':(painted,.62,.25),'cat':(painted,.5,.15),'metal':(painted,.5,.6),'signiron':(painted,.7,.5),'glass':(GREY((.03,.04,.05)),.08,.0),'lamp':(lambda C,P:C[:,:3],.4,0,None,1,1),'tarp':(lambda C,P:C[:,:3]*(.8+.3*noise(P,4.)[:,None]),.9,0),'net':(lambda C,P:C[:,:3]*(.75+.35*noise(P,7.)[:,None]),.95,0),'canvas':(lambda C,P:C[:,:3]*(.75+.4*noise(P,8.)[:,None]),.95,0),
 'snow':(lambda C,P:np.array([.80,.84,.90])*(.92+.1*noise(P,5.)[:,None]),.75,0),'Mice':(GREY((.72,.82,.92)),.12,0,None,.72),'frost':(GREY((.62,.68,.76)),.35,0,None,.62),'concrete':(lambda C,P:np.array([.42,.40,.36])*(.75+.35*noise(P,1.6)[:,None]),.92,0)}
def glb(name,parts,center=True,turn=0.,tilt=None):
    A=np.concatenate([p[1][0] for p in parts]); c=np.array([(A[:,0].min()+A[:,0].max())/2,(A[:,1].min()+A[:,1].max())/2,A[:,2].min()]); R=np.array([[np.cos(turn),-np.sin(turn),0],[np.sin(turn),np.cos(turn),0],[0,0,1]])
    b=bytearray(); J=dict(asset=dict(version='2.0',generator='They Waved Back'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=name,children=[])],meshes=[],materials=[],accessors=[],bufferViews=[],buffers=[{}],textures=[],images=[],samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9987)]); tex={}
    def view(x,target=None):
        while len(b)%4: b.append(0)
        v=dict(buffer=0,byteOffset=len(b),byteLength=len(x)); b.extend(x)
        if target: v['target']=target
        J['bufferViews'].append(v); return len(J['bufferViews'])-1
    def acc(a,t,norm=False,mm=False):
        ct={np.dtype('float32'):5126,np.dtype('uint32'):5125,np.dtype('uint8'):5121}[a.dtype]; d=dict(bufferView=view(a.tobytes(),34963 if t=='SCALAR' else 34962),componentType=ct,count=len(a),type=t)
        if norm: d['normalized']=True
        if mm: d['min']=a.min(0).tolist();d['max']=a.max(0).tolist()
        J['accessors'].append(d); return len(J['accessors'])-1
    for label,(P,N,I,C,U),kind in [(p[0],p[1],p[2]) for p in parts]:
        Q=((P-c)@R.T)[:,[0,2,1]]*[1,1,-1]; M=(N@R.T)[:,[0,2,1]]*[1,1,-1]; M=M/np.maximum(np.linalg.norm(M,axis=1,keepdims=True),1e-9)
        f=np.cross(Q[I[:,1]]-Q[I[:,0]],Q[I[:,2]]-Q[I[:,0]]); s=(f*M[I].mean(1)).sum(1)<0; I=I.copy(); I[s]=I[s][:,::-1]
        at=dict(POSITION=acc(Q.astype('f4'),'VEC3',mm=True),NORMAL=acc(M.astype('f4'),'VEC3')); m=dict(name=label,doubleSided=True)
        if isinstance(kind,str) and kind.endswith('.png'):
            if kind not in tex:
                w=io.BytesIO(); Image.open(kind).convert('RGB').save(w,'WEBP',quality=90); J['images'].append(dict(mimeType='image/webp',bufferView=view(w.getvalue()))); J['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(J['images'])-1)))); tex[kind]=len(J['textures'])-1; J['extensionsUsed']=['EXT_texture_webp'];J['extensionsRequired']=['EXT_texture_webp']
            at['TEXCOORD_0']=acc(np.c_[U[:,0],1-U[:,1]].astype('f4'),'VEC2'); m['pbrMetallicRoughness']=dict(baseColorTexture=dict(index=tex[kind]),roughnessFactor=.6,metallicFactor=.1)
        else:
            fn,ro,me,*x=MAT[kind]; col=np.clip(fn(C,P),0,1); a=(x[1] if len(x)>1 else 1); at['COLOR_0']=acc((np.c_[col,np.full(len(P),a)]*255).round().astype('u1'),'VEC4',norm=True); m['pbrMetallicRoughness']=dict(roughnessFactor=ro,metallicFactor=me)
            if a<1: m['alphaMode']='BLEND'
            if len(x)>2: m['emissiveFactor']=[.9,.55,.2]
        J['materials'].append(m); J['meshes'].append(dict(name=label,primitives=[dict(attributes=at,indices=acc(I.astype('u4').ravel(),'SCALAR'),material=len(J['materials'])-1)])); J['nodes'].append(dict(name=label,mesh=len(J['meshes'])-1)); J['nodes'][0]['children'].append(len(J['nodes'])-1)
    J['buffers'][0]['byteLength']=len(b); J={k:v for k,v in J.items() if v!=[]}; j=json.dumps(J).encode(); j+=b' '*(-len(j)%4); b+=b'\0'*(-len(b)%4)
    open(OUT+name+'.glb','wb').write(b'glTF'+struct.pack('<II',2,28+len(j)+len(b))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(b),b'BIN\0')+b); print(name,sum(len(p[1][2]) for p in parts),'triangles',len(b)//1000,'kB','size',(A.max(0)-A.min(0)).round(1))
def part(label,g,kind,lo=None,hi=None): q=piece(g,lo,hi); return [] if q is None else [(label,q,kind)]
T='out/place/tmp/'; t=np.radians(4)
glb('next-cable-car',part('body','Ncara',T+'car_next.png')+part('windows','Nfrost','frost')+part('iron','Npaint','paint')+part('ice','NMice','Mice')+part('snow','Nsnow','snow'),turn=0)
lo,hi=(-61,232.5,-83),(-49.5,240.5,-76)
glb('wrecked-cable-car',part('body','carb',T+'car_wreck.png',lo,hi)+part('iron','paint','paint',lo,hi)+part('snow','snow','snow',lo,hi))
glb('ski-sign',part('sign','sign',T+'car_next.png')+part('iron','signiron','signiron')+part('post','paint','paint',(-69.5,242,-84),(-66,245,-74)))
lo,hi=(2,277,-79.2),(14,285,-71)
glb('snow-truck',part('truck','cat','cat',lo,hi)+part('tarpaulin','tarp','tarp',lo,hi)+part('net','net','net',lo,hi)+part('windows','glass','glass',lo,hi)+part('lamps','lamp','lamp',lo,hi),turn=np.radians(166))
glb('sandbags',part('bags','canvas','canvas',(-40,241,-80),(-29,247,-76))+part('snow','snow','snow',(-40,241,-80),(-29,247,-76)))
