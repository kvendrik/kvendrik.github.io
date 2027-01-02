# the stand-in figure until out/men/men.glb is there: the free library man (Quaternius, CC0) in a thick coat with hood, one mesh, colours per vertex
import json,struct,sys,numpy as np
D='/tmp/twb/out/motion/'
b=open(D+'dl/Neutral_ID.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];ty={5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4',5122:'<i2',5120:'i1'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0);s=np.dtype(ty).itemsize*k
    x=np.frombuffer(B,ty,a['count']*k,o).reshape(-1,k) if st in(0,s) else np.stack([np.frombuffer(B,ty,k,o+q*st) for q in range(a['count'])]);x=x.astype(float) if a.get('normalized') or ty=='<f4' else x
    return x/{'u1':255,'<u2':65535,'<i2':32767,'i1':127}.get(ty,1) if a.get('normalized') else x
m=j['meshes'][2]['primitives'][0];A=m['attributes'];P=acc(A['POSITION']);N=acc(A['NORMAL']);J=acc(A['JOINTS_0']).astype(int);W=acc(A['WEIGHTS_0']);W=W/W.sum(1,keepdims=True);I=acc(m['indices']).reshape(-1,3).astype(int);nm=[j['nodes'][k]['name'] for k in j['skins'][0]['joints']];ibm=acc(j['skins'][0]['inverseBindMatrices'])
g=lambda *k:sum((W*(np.isin(J,[i for i,x in enumerate(nm) if any(x.startswith(q) for q in k)]))).sum(1) for _ in [0])
# one normal per place (the seams of the texture would tear open)
key=np.round(P*1e4).astype(int);_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();S=np.zeros((inv.max()+1,3));np.add.at(S,inv,N);N=S[inv];N/=np.linalg.norm(N,axis=1,keepdims=True)
head=g('Head');neck=g('neck');hand=g('hand','index','middle','ring','pinky','thumb');foot=g('foot','ball');calf=g('calf');thigh=g('thigh');arm=g('upperarm','lowerarm');body=g('spine','clavicle','pelvis')
off=.012+.030*body+.020*arm+.022*thigh+.018*calf+.006*foot+.004*hand-.004*head+.02*neck
low=np.clip((P[:,1]-.78)/.12,0,1)*np.clip((1.0-P[:,1])/.12,0,1);off=off+.035*low*np.clip(thigh+body,0,1)          # hem of the coat
face=(head>.5)&(P[:,2]>.045)&(P[:,1]<1.735);hood=(head+neck>.5)&~face;off=np.where(hood,.036,off);Q=P+N*off[:,None];Q[:,1]=np.where(foot>.5,np.maximum(Q[:,1],0),Q[:,1])
col=np.ones((len(P),3))*[.70,.70,.68];col[(thigh+calf>.5)&(P[:,1]<.80)]=[.58,.58,.56];kn=(np.abs(P[:,1]-.50)<.09)&(thigh+calf>.5)&(P[:,2]>-.05);col[kn]=[.33,.33,.33];col[(foot>.5)|(P[:,1]<.09)]=[.03,.03,.03];col[hand>.5]=[.05,.05,.05];col[face]=[.035,.035,.038]
gog=face&(P[:,1]>1.655)&(P[:,1]<1.715);col[gog]=[.22,.09,.02];Q[gog]+=N[gog]*.018
vest=(body>.6)&(np.abs(P[:,1]-1.17)<.09);col[vest]=[.16,.16,.155];Q[vest]+=N[vest]*.022
# smooth the cloth a little
nv=inv.max()+1;C=np.zeros((nv,3));cnt=np.bincount(inv,minlength=nv)[:,None];np.add.at(C,inv,Q);C/=cnt;E=np.unique(np.sort(np.concatenate([inv[I[:,[0,1]]],inv[I[:,[1,2]]],inv[I[:,[2,0]]]]),1),axis=0);free=np.zeros(nv);np.add.at(free,inv,(1-hand-foot)[:]);free=np.clip(free/cnt[:,0],0,1)[:,None]
for _ in range(5):
    s=np.zeros((nv,3));c=np.zeros((nv,1));np.add.at(s,E[:,0],C[E[:,1]]);np.add.at(s,E[:,1],C[E[:,0]]);np.add.at(c,E[:,0],1);np.add.at(c,E[:,1],1);C=C+(s/np.maximum(c,1)-C)*.5*free
Q=C[inv];T=Q[I];fn=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);S=np.zeros((nv,3))
for k in range(3): np.add.at(S,inv[I[:,k]],fn)
N=(S/np.maximum(np.linalg.norm(S,axis=1,keepdims=True),1e-12))[inv]
bone=np.array([k for k in range(len(j['nodes']))]);keep=j['skins'][0]['joints'];mp={k:i for i,k in enumerate(keep)}
nodes=[]
for i,k in enumerate(keep):
    x=j['nodes'][k];nodes.append({q:x[q] for q in('name','translation','rotation','scale') if q in x});ch=[mp[c] for c in x.get('children',[]) if c in mp]
    if ch: nodes[-1]['children']=ch
root=[i for i in range(len(keep)) if not any(i in x.get('children',[]) for x in nodes)]
out=dict(asset=dict(version='2.0',generator='out/motion/build/standin.py'),scene=0,scenes=[dict(nodes=[len(nodes)+1])],nodes=nodes+[dict(name='body',mesh=0,skin=0),dict(name='standin',children=root+[len(nodes)])],skins=[dict(joints=list(range(len(nodes))),inverseBindMatrices=0)],meshes=[dict(primitives=[dict(attributes=dict(POSITION=1,NORMAL=2,COLOR_0=3,JOINTS_0=4,WEIGHTS_0=5),indices=6,material=0)])],materials=[dict(name='cloth',pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.92))],accessors=[],bufferViews=[],buffers=[])
buf=bytearray()
def put(a,ct,ty,norm=False,mm=False):
    while len(buf)%4: buf.append(0)
    out['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=a.nbytes));d=dict(bufferView=len(out['bufferViews'])-1,componentType=ct,count=len(a),type=ty)
    if norm: d['normalized']=True
    if mm: d['min']=a.min(0).tolist();d['max']=a.max(0).tolist()
    buf.extend(a.tobytes());out['accessors'].append(d)
put(ibm.astype('<f4'),5126,'MAT4');put(Q.astype('<f4'),5126,'VEC3',mm=True);put(N.astype('<f4'),5126,'VEC3');put(np.c_[np.round(col*255),np.full(len(col),255)].astype('u1'),5121,'VEC4',True);put(J.astype('u1'),5121,'VEC4');put(W.astype('<f4'),5126,'VEC4');put(I.reshape(-1,1).astype('<u2') if len(P)<65535 else I.reshape(-1,1).astype('<u4'),5123,'SCALAR')
out['buffers']=[dict(byteLength=len(buf))];js=json.dumps(out,separators=(',',':')).encode();js+=b' '*(-len(js)%4);buf.extend(b'\0'*(-len(buf)%4));open(D+'standin.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+bytes(buf));print(len(P),len(I),'bones',len(keep),'size',len(buf)//1024,'KB','root nodes',root,[nodes[r]['name'] for r in root])
