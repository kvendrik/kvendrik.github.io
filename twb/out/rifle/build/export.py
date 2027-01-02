# dump.npz + cloth.npz + textures -> rifle.glb. export.py <out.glb>
import sys,os,json,struct; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from texlib import *
K=.3523; Y=lambda u:(1045-u)*K; Z=lambda v:(545-v)*K; ZB,ZS=Z(376),Z(178); G1=lambda u:u-1680
D=np.load(W+'/dump.npz'); CL=np.load(W+'/cloth.npz'); KC=json.load(open(W+'/consts.json')); out=sys.argv[1]
cv=lambda p:np.stack([p[...,0],p[...,2],-p[...,1]],-1)      # Blender axes -> glTF axes
def q_axis(ax,deg): a=np.radians(deg)/2; ax=np.array(ax,float); ax/=np.linalg.norm(ax); return np.r_[ax*np.sin(a),np.cos(a)]
def qm(a,b): x,y,z,w=a; X,Y_,Z_,W_=b; return np.array([w*X+x*W_+y*Z_-z*Y_,w*Y_-x*Z_+y*W_+z*X,w*Z_+x*Y_-y*X+z*W_,w*W_-x*X-y*Y_-z*Z_])
def qr(q,v): u=np.asarray(q[:3]); v=np.asarray(v,float); return v+2*np.cross(u,np.cross(u,v)+q[3]*v)
def q_to(a,b): a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); q=np.r_[np.cross(a,b),1+a@b]; return q/np.linalg.norm(q)
qc=lambda q:np.array([q[0],q[2],-q[1],q[3]])
# pivots in Blender mm
HA=np.radians(14); HX=(np.sin(HA),0,np.cos(HA)); X=16.2; piv=dict(body=(0,0,0),stock=(-28.2,Y(1198),Z(464)),bolt=(0,Y(921),ZB),boltHandle=(0,Y(907),ZB),trigger=(0,Y(868),Z(528)),magazine=(0,Y(615),Z(560)),scope=(0,Y(593),ZS),turret=(0,Y(593),ZS+24),suppressor=(0,Y(G1(620)),ZB),
 bipodL=(-X,Y(G1(1350)),Z(552)),bipodR=(X,Y(G1(1350)),Z(552)),springL=(-X,Y(G1(1441)),Z(505)),springR=(X,Y(G1(1441)),Z(505)),capFront=(34.6,Y(28),ZS),capRear=(28.3*np.cos(HA),Y(1122.5),ZS-28.3*np.sin(HA)))
piv['capMounts']=piv['scope']; HIDDEN=('capFront','capRear','capMounts')      # no caps in the pictures: size 0 at rest, the clip capsOpen brings them in
parent=dict(boltHandle='bolt',turret='scope',capFront='scope',capRear='scope',capMounts='scope')
rot0={}
for n,s in(('springL',-1),('springR',1)): rot0[n]=q_to(np.array([0,1.,0]),np.array([0,Y(G1(1106))-Y(G1(1441)),Z(520)-Z(505)]))
CAPF=q_axis((0,0,1),-268.5); CAPR=q_axis(HX,268.5); rot0['capFront']=CAPF; rot0['capRear']=CAPR
bin_=bytearray(); J=dict(asset=dict(version='2.0',generator='rifle build scripts'),scene=0,scenes=[dict(nodes=[0])],nodes=[],meshes=[],accessors=[],bufferViews=[],materials=[],textures=[],images=[],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],extensionsUsed=['EXT_texture_webp'],extensionsRequired=['EXT_texture_webp'])
def view(b,target=None):
    while len(bin_)%4: bin_.append(0)
    v=dict(buffer=0,byteOffset=len(bin_),byteLength=len(b)); 
    if target:v['target']=target
    bin_.extend(b); J['bufferViews'].append(v); return len(J['bufferViews'])-1
def acc(a,typ,target=None,mm=False):
    ct={np.dtype(np.float32):5126,np.dtype(np.uint16):5123,np.dtype(np.uint32):5125}[a.dtype]; d=dict(bufferView=view(a.tobytes(),target),componentType=ct,count=len(a),type=typ)
    if mm: d['min']=np.atleast_1d(a.min(0)).tolist(); d['max']=np.atleast_1d(a.max(0)).tolist()
    J['accessors'].append(d); return len(J['accessors'])-1
def acc_q(a,ct,typ,stride):
    # small whole numbers instead of floats (KHR_mesh_quantization)
    ext('KHR_mesh_quantization'); J.setdefault('extensionsRequired',[]); 
    if 'KHR_mesh_quantization' not in J['extensionsRequired']: J['extensionsRequired'].append('KHR_mesh_quantization')
    v=view(a.tobytes(),34962); J['bufferViews'][v]['byteStride']=stride; J['accessors'].append(dict(bufferView=v,componentType=ct,normalized=True,count=len(a),type=typ)); return len(J['accessors'])-1
def tex(path):
    J['images'].append(dict(bufferView=view(open(path,'rb').read()),mimeType='image/webp')); J['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(J['images'])-1)))); return dict(index=len(J['textures'])-1)
def ext(n):
    if n not in J['extensionsUsed']:J['extensionsUsed'].append(n)
MAT={}
LOW=dict(contact=.02)      # userData.contact in the viewer: this model brings its own baked shadows, the screen-space ones only add dots
SPEC=lambda k:dict(KHR_materials_specular=dict(specularFactor=k))
for a,n in(('A','paintedWhite'),('B','darkMetal'),('C','clothTape')):
    o=tex(f'{W}/{a}_orm.webp'); MAT[a]=len(J['materials']); J['materials'].append(dict(name=n,pbrMetallicRoughness=dict(baseColorTexture=tex(f'{W}/{a}_base.webp'),metallicRoughnessTexture=o),occlusionTexture=o,normalTexture=dict(tex(f'{W}/{a}_nrm.webp'),scale=1.),extras=LOW)); ext('KHR_materials_specular')
    if a!='A': J['materials'][-1]['extensions']=SPEC(.18 if a=='C' else .95)
ext('KHR_materials_ior')
MAT['lensin']=len(J['materials']); J['materials'].append(dict(name='lens',extras=LOW,pbrMetallicRoughness=dict(baseColorTexture=tex(W+'/lens.webp'),metallicFactor=0,roughnessFactor=.12),extensions=SPEC(.18)))
MAT['glass']=len(J['materials']); J['materials'].append(dict(name='frontGlass',extras=LOW,alphaMode='BLEND',pbrMetallicRoughness=dict(baseColorFactor=[.02,.07,.06,.13],metallicFactor=0,roughnessFactor=.03),extensions=dict(KHR_materials_ior=dict(ior=1.9))))
MAT['coat']=len(J['materials']); J['materials'].append(dict(name='rearGlass',extras=LOW,alphaMode='BLEND',pbrMetallicRoughness=dict(baseColorTexture=tex(W+'/coat.webp'),metallicFactor=0,roughnessFactor=.25),extensions=SPEC(.3)))
def prim(p,n,u,mat):
    k=np.concatenate([p*1e6,n*2e3,u*1e6],1).round().astype(np.int64); _,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); order=np.argsort(i); rank=np.empty_like(order); rank[order]=np.arange(len(order)); i=i[order]; idx=rank[inv.ravel()]
    t=idx.reshape(-1,3); t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]; idx=t.ravel()
    return dict(attributes=dict(POSITION=acc(con(p[i]),'VEC3',34962,True),NORMAL=acc_q(np.c_[np.round(n[i]*32767),np.zeros(len(i))].astype(np.int16),5122,'VEC3',8),TEXCOORD_0=acc_q(np.round(np.clip(u[i],0,1)*65535).astype(np.uint16),5123,'VEC2',4)),indices=acc(idx.astype(np.uint16 if len(i)<65535 else np.uint32),'SCALAR',34963),material=MAT[mat]),len(t)
NODE={}; tris=0
def node(name,par,pos,q=None,mesh=None,scale=None):
    d=dict(name=name)
    if np.any(np.abs(pos)>1e-9): d['translation']=[float(x) for x in pos]
    if q is not None:d['rotation']=[float(x) for x in q]
    if scale is not None:d['scale']=[float(x) for x in scale]
    if mesh is not None:d['mesh']=mesh
    J['nodes'].append(d); i=len(J['nodes'])-1; NODE[name]=i
    if par: J['nodes'][NODE[par]].setdefault('children',[]).append(i)
    return i
def geo(names_,pv,q=None,scale_xy=None):
    "primitives for one node, moved to its pivot"
    global tris; G={}
    for n in names_:
        m=D[n+'|m']; p_,n_,u_=(D[n+'|'+k] for k in'pnu')
        for kind in set(m):
            a='A' if kind=='paint' else 'coat' if n=='glassRear' else kind if kind in('glass','lensin') else 'B'; s=m==kind; u=u_[s].reshape(-1,2).copy(); u[:,1]=1-u[:,1]; P=p_[s].reshape(-1,3)
            if kind=='lensin' or a=='coat': R=np.hypot(P[:,0],P[:,2]-ZS).max(); sg=1 if 'Front' in n else -1; u=np.stack([.5-sg*P[:,0]/R/2,.5-(P[:,2]-ZS)/R/2],1).astype(F)
            G.setdefault(a,[]).append((P,n_[s].reshape(-1,3),u))
    if 'scope' in names_: i=CL['I'].ravel(); u=CL['UV'][i].copy(); u[:,1]=1-u[:,1]; G['C']=[(CL['V'][i],CL['NR'][i],u)]
    pr=[]
    for a,l in sorted(G.items()):
        P,Nn,u=(np.concatenate(x) for x in zip(*l)); P=P-np.array(pv)
        if q is not None: iq=np.r_[-np.array(q[:3]),q[3]]; P=qr_all(iq,P); Nn=qr_all(iq,Nn)
        Nn=Nn/np.linalg.norm(Nn,axis=1,keepdims=True); d,t=prim(cv(P).astype(F)*F(.001),cv(Nn).astype(F),u.astype(F),a); pr.append(d); tris+=t
    J['meshes'].append(dict(name=names_[0],primitives=pr)); return len(J['meshes'])-1
def qr_all(q,v): u=np.array(q[:3]); t=2*np.cross(u,v); return v+q[3]*t+np.cross(u,t)
node('rifle',None,(0,0,0)); mm=lambda p:cv(np.array(p,float))*.001
order=['body','scope','stock','bolt','boltHandle','trigger','magazine','turret','capMounts','capFront','capRear','suppressor','bipodL','bipodR','springL','springR']
for n in order:
    par=parent.get(n,'rifle'); pp=np.array(piv.get(par,(0,0,0)),float); q=rot0.get(n) if n.startswith('spring') else None
    names_=[n]+(['glassFront','glassRear','lensInFront','lensInRear'] if n=='scope' else [])
    node(n,par,mm(np.array(piv[n])-pp),qc(rot0[n]) if n in rot0 else None,geo(names_,piv[n],q),(0,0,0) if n in HIDDEN else None)
ease=lambda t:t*t*(3-2*t)
def track(keys,t):
    "keys [(time,value,shape)]: shape of the move that ends at this key: io ease in-out, i in (accelerates), o out, l linear"
    if t<=keys[0][0]: return keys[0][1]
    for (t0,a,*_),(t1,b,s) in zip(keys,keys[1:]):
        if t<=t1: x=(t-t0)/(t1-t0); x=dict(io=ease(x),i=x**2.2,o=1-(1-x)**2.2,l=x)[s]; return a+(b-a)*x
    return keys[-1][1]
FO=[(0,0,'l'),(.05,0,'l'),(.34,46,'i'),(.50,84,'l'),(.55,88,'o'),(.60,85.4,'io'),(.68,86,'io'),(1.,86,'l')]
SP=[(0,0,'l'),(.42,0,'l'),(.70,15,'i'),(.80,18.6,'o'),(.86,17.6,'io'),(.93,18,'io'),(1.,18,'l')]
def leg(s,dt=0.):
    def f(t): t=np.clip(t-dt,0,1); return qm(q_axis((0,1,0),-s*track(SP,t)),q_axis((1,0,0),-track(FO,t)))
    return f
LEG=leg; FEET={}
# snow: its own nodes, solid; the vertex colour darkens the hollows a little
SN=np.load(W+'/frost.npz'); MAT['S']=len(J['materials']); J['materials'].append(dict(name='snowFrost',extras=LOW,pbrMetallicRoughness=dict(baseColorTexture=tex(W+'/S_base.webp'),metallicFactor=0,roughnessFactor=.78),normalTexture=dict(tex(W+'/S_nrm.webp'),scale=.9)))
for n,par in(('frostScope','scope'),('frostTurret','turret'),('snowFootL','rifle'),('snowFootR','rifle')):
    P,Nn,u,a_,I=(SN[n+'|'+k] for k in 'VNUAI'); g=np.clip(a_,0,1)[:,None]; col=np.full((len(P),4),255,np.uint8); col[:,:3]=np.round(255*g**np.array([1.25,1.12,1.])); tris+=len(I)
    ci=acc_q(col,5121,'VEC4',4); u=u-np.floor(u.min(0))
    J['meshes'].append(dict(name=n,primitives=[dict(attributes=dict(POSITION=acc(con(cv(P-np.array(piv.get(par,(0,0,0)),float))*.001),'VEC3',34962,True),NORMAL=acc_q(np.c_[np.round(cv(Nn)*32767),np.zeros(len(P))].astype(np.int16),5122,'VEC3',8),TEXCOORD_0=acc(con(u),'VEC2',34962),COLOR_0=ci),indices=acc(con(I.ravel(),np.uint32) if len(P)>65535 else np.ascontiguousarray(I.ravel(),np.uint16),'SCALAR',34963),material=MAT['S'])]))
    if n.startswith('snowFoot'):
        # on level ground, 24 mm above the sole of the standing foot, while the barrel points PITCH degrees down
        PITCH=14.5; sg=-1 if n[-1]=='L' else 1; pv=np.array(piv['bipod'+n[-1]],float); sole=qr(LEG(sg)(1.),np.array([sg*X,Y(G1(876.4)),Z(567)])-pv)+pv; up=np.array([0,-np.sin(np.radians(PITCH)),np.cos(np.radians(PITCH))])
        FEET[n]=sole; node(n,par,mm(sole+up*24.),qc(q_axis((1,0,0),PITCH)),len(J['meshes'])-1,(0,0,0))
    else: node(n,par,(0,0,0),None,len(J['meshes'])-1)
GL=np.load(W+'/glass.npz')
for n,im,zz in (('frostGlass','G_frost',183.75),('frostGone','G_gone',183.64)):
    MAT[n]=len(J['materials']); J['materials'].append(dict(name=n,extras=LOW,alphaMode='MASK',alphaCutoff=.5,pbrMetallicRoughness=dict(baseColorTexture=tex(W+'/'+im+'.webp'),metallicFactor=0,roughnessFactor=.8 if n=='frostGlass' else .22),extensions=SPEC(.4 if n=='frostGlass' else .5)))
    t=np.linspace(0,2*np.pi,97)[:-1]; R_=20.4; Q=np.r_[[[0,0]],np.c_[R_*np.cos(t),R_*np.sin(t)]]; I_=np.array([(0,1+a,1+(a+1)%96) for a in range(96)]); P_=np.c_[Q,np.full(97,zz)]
    pr=[dict(attributes=dict(POSITION=acc(con(P_*.001),'VEC3',34962,True),NORMAL=acc(con(np.tile([0,0,1.],(97,1))),'VEC3',34962),TEXCOORD_0=acc(con(np.c_[.5+Q[:,0]/41,.5-Q[:,1]/41]),'VEC2',34962)),indices=acc(np.ascontiguousarray(I_.ravel(),np.uint16),'SCALAR',34963),material=MAT[n])]; tris+=96
    if n=='frostGlass': k=len(GL['V']); pr.append(dict(attributes=dict(POSITION=acc(con(GL['V']*.001),'VEC3',34962,True),NORMAL=acc(con(GL['N']),'VEC3',34962),TEXCOORD_0=acc(con(GL['U']),'VEC2',34962)),indices=acc(np.ascontiguousarray(GL['I'].ravel(),np.uint16),'SCALAR',34963),material=MAT['S'])); tris+=len(GL['I'])
    J['meshes'].append(dict(name=n,primitives=pr)); node(n,'frostScope',(0,0,0),None,len(J['meshes'])-1,(0,0,0))
def empty(n,p,par='rifle',q=None): node(n,par,mm(np.array(p,float)-np.array(piv.get(par,(0,0,0)))),q)
empty('muzzle',(0,KC['MUZ'],ZB)); empty('suppressorMuzzle',(0,Y(G1(43)),ZB),'suppressor'); empty('chamber',(0,Y(477),ZB)); empty('gripR',(0,Y(1085),Z(650))); empty('gripL',(0,Y(215),Z(510))); empty('gripForend',(0,Y(G1(1560)),Z(450)))
empty('boltKnob',KC['KNOB'],'boltHandle'); empty('eye',(0,Y(1122.5)-88,ZS)); empty('stockHinge',piv['stock']); empty('scopeFront',(0,Y(28),ZS),'scope')
# ---- clips
A_=[]
def clip(name,dur,chans,fps=60):
    ts=np.linspace(0,dur,int(round(dur*fps))+1).astype(F); ti=acc(ts,'SCALAR',None,True); a=dict(name=name,samplers=[],channels=[])
    for nd,path,fn in chans:
        v=con(np.array([fn(float(t)) for t in ts]))
        if path=='rotation':
            for i in range(1,len(v)):
                if v[i]@v[i-1]<0:v[i]*=-1
        a['samplers'].append(dict(input=ti,output=acc(v,'VEC4' if path=='rotation' else 'VEC3'),interpolation='LINEAR')); a['channels'].append(dict(sampler=len(a['samplers'])-1,target=dict(node=NODE[nd],path=path)))
    A_.append(a)
S0=-float(os.environ.get('STOCK0','160')); SF=[(0,S0,'l'),(.05,S0,'l'),(.55,-62 if S0<-130 else S0*.46,'i'),(.80,-3,'l'),(.835,0,'l'),(.875,-1.5,'o'),(.925,0,'i'),(.95,-.35,'o'),(1.,0,'io')]
clip('stockFold',1.,[('stock','rotation',lambda t:qc(q_axis((0,0,1),track(SF,t))))])      # starts half open, as in open3: butt away from the receiver, magazine and trigger free
SF2=[(0,-180,'l'),(.05,-180,'l'),(.55,-62,'i'),*SF[3:]]; clip('stockFoldFull',1.,[('stock','rotation',lambda t:qc(q_axis((0,0,1),track(SF2,t))))])      # the whole way, from flat against the receiver
UP=[(0,0,'l'),(.04,0,'l'),(.20,-56,'i'),(.26,-60,'o'),(1.04,-60,'l'),(1.20,-4,'io'),(1.24,0,'l'),(1.27,-1.2,'o'),(1.32,0,'io'),(1.4,0,'l')]
BK=[(0,0,'l'),(.25,0,'l'),(.30,6,'i'),(.50,101,'l'),(.545,105,'o'),(.57,103.6,'io'),(.68,104,'io'),(.80,72,'i'),(.98,3,'l'),(1.03,0,'o'),(1.4,0,'l')]
b0=np.array(piv['bolt'],float)
clip('boltCycle',1.4,[('bolt','translation',lambda t:mm(b0-np.array([0,track(BK,t),0]))),('boltHandle','rotation',lambda t:qc(q_axis((0,1,0),track(UP,t)))),
 ('frostGlass','scale',lambda t:np.array([1,1,1])*(1+.06*ease(t/.2) if t<.2 else 1e-4)),('frostGone','scale',lambda t:np.array([1,1,1.])*(1e-4 if t<.01 else 1.065-.065*ease(min(1,t/.22))))])
ch=[]
for n,s,dt in(('L',-1,0.),('R',1,.045)):
    f=leg(s,dt); pv=np.array(piv['bipod'+n]); S=np.array(piv['spring'+n]); hook=np.array([s*X,Y(G1(1106)),Z(520)])-pv; L0=np.linalg.norm(hook+pv-S)
    ch+=[('bipod'+n,'rotation',lambda t,f=f:qc(f(t))),('spring'+n,'rotation',lambda t,f=f,pv=pv,S=S,hook=hook:qc(q_to(np.array([0,1.,0]),qr(f(t),hook)+pv-S))),('spring'+n,'scale',lambda t,f=f,pv=pv,S=S,hook=hook,L0=L0:np.array([1,1,np.linalg.norm(qr(f(t),hook)+pv-S)/L0]))]
clip('bipodOpen',1.,ch)
CP=[(0,0,'l'),(.03,0,'l'),(.22,150,'i'),(.40,267,'l'),(.43,269,'o'),(.48,261,'io'),(.53,268.6,'io'),(.56,266.5,'io'),(.6,268.2,'io')]
one=lambda t:np.ones(3)
clip('capsOpen',.6,[(n,'scale',one) for n in HIDDEN]+[('capFront','rotation',lambda t:qc(q_axis((0,0,1),-track(CP,t)))),('capRear','rotation',lambda t:qc(q_axis(HX,track(CP,max(0,t-.02)/.58*.6))))])
clip('footSnow',.4,[(n,'scale',lambda t:np.ones(3)*max(1e-4,ease(t/.4))) for n in FEET])
J['animations']=A_
while len(bin_)%4: bin_.append(0)
J['buffers']=[dict(byteLength=len(bin_))]; js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4)
open(out,'wb').write(struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(bin_))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(bin_),b'BIN\0')+bin_)
print(out,round(os.path.getsize(out)/1e6,2),'MB',tris,'triangles'); json.dump(J['nodes'],open(W+'/nodes.json','w'),indent=0)
