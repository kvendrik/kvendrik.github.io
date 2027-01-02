"""men.pkl (men.py) + things.pkl (things.py, if there) -> ../men_raw.glb -> pack.mjs -> ../men.glb
One node per man in the rest pose of the shared library skeleton; the clothes are bound in the pose of the pictures (inverse bind matrices of rig.py)."""
from rig import *;import json,struct,pickle,cv2,os,sys,subprocess
from skel import m2q
W_=__import__('os').environ.get('MENWORK','/tmp/twb-extra/menwork')+'/';OUTD=os.path.dirname(os.path.abspath(__file__))+'/../'
NODES=[];MESH=[];ACC=[];BV=[];BUF=bytearray();MAT=[];TEX=[];IMG=[];SKIN=[]
def view(b):
    while len(BUF)%4:BUF.append(0)
    BV.append(dict(buffer=0,byteOffset=len(BUF),byteLength=len(b)));BUF.extend(b);return len(BV)-1
def acc(a,ct,ty,norm=False,mm=False):
    d=dict(bufferView=view(a.tobytes()),componentType=ct,count=len(a),type=ty)
    if norm:d['normalized']=True
    if mm:d['min']=[float(x) for x in a.min(0)];d['max']=[float(x) for x in a.max(0)]
    ACC.append(d);return len(ACC)-1
def tex(img,q,size=None):
    """picture 0..1 rgb -> WebP texture"""
    a=np.asarray(img,np.float32)
    if size:a=cv2.resize(a,size,interpolation=cv2.INTER_AREA)
    ok,b=cv2.imencode('.webp',(np.clip(a,0,1)[...,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q]);IMG.append(dict(bufferView=view(b.tobytes()),mimeType='image/webp'));TEX.append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(IMG)-1))));print('  picture',a.shape[:2],len(b)//1024,'KB');return len(TEX)-1
def node(**k):NODES.append(k);return len(NODES)-1
def prim(D,mat,skin=True):
    n=[len(d['P']) for d in D];o=np.r_[0,np.cumsum(n)[:-1]];cat=lambda k:np.concatenate([d[k] for d in D]);P=cat('P').astype('<f4');F=np.concatenate([d['F']+a for d,a in zip(D,o)]).astype(np.int64)
    A=dict(POSITION=acc(P,5126,'VEC3',mm=True),NORMAL=acc(nrm(cat('N')).astype('<f4'),5126,'VEC3'));vc=np.clip(cat('vc'),0,1);A['COLOR_0']=acc(np.c_[np.round(vc*65535),np.full(len(vc),65535)].astype('<u2'),5123,'VEC4',True)
    if 'UA' in D[0]:A['TEXCOORD_0']=acc(cat('UA').astype('<f4'),5126,'VEC2')
    if skin:
        i,w=top4(cat('W').astype(float));i=RE[i];i[w==0]=0;w=np.round(w*255).astype(int);w[np.arange(len(w)),w.argmax(1)]+=255-w.sum(1);A['JOINTS_0']=acc(i.astype('u1'),5121,'VEC4');A['WEIGHTS_0']=acc(w.astype('u1'),5121,'VEC4',True)
    names=sorted({k[3:] for d in D for k in d if k[:3]=='MP_'});T=[]
    for m in names:c=lambda k:np.concatenate([d.get(k+m,np.zeros((len(d['P']),3))) for d in D]).astype('<f4');T.append(dict(POSITION=acc(c('MP_'),5126,'VEC3',mm=True),NORMAL=acc(c('MN_'),5126,'VEC3')))
    big=len(P)>65535;TARGETS.append(names);return dict(attributes=A,indices=acc(F.reshape(-1,1).astype('<u4' if big else '<u2'),5125 if big else 5123,'SCALAR'),material=mat,**(dict(targets=T) if T else {}))
TARGETS=[]
JN=[i for i,n in enumerate(sk.names) if 'leaf' not in n];RE=np.zeros(sk.n,int);RE[JN]=np.arange(len(JN))
def grip(s):
    """middle of a handle in the closed hand, in the space of the hand bone"""
    from gloves import glove
    g=glove(s);M=np.linalg.inv(BIND[B['hand_'+s]]);Q=g['P']@M[:3,:3].T+M[:3,3];sg=1 if s=='l' else -1;k=g['W'][:,B['hand_'+s]]>.8;q=Q[k&(abs(Q[:,1]-.085)<.012)&(abs(Q[:,2])<.02)];x=(q[:,0]*sg).max();print('  palm',s,'at',round(float(x),4));return [float(sg*(x+.012)),.088,.004]
def main():
    OUT,T=pickle.load(open(W_+'men.pkl','rb'));SLUNG=pickle.load(open(W_+'slung.pkl','rb'));mats={}
    for k,(c,n,o) in T.items():
        MAT.append(dict(name=k,pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=1,baseColorTexture=dict(index=tex(c,88)),metallicRoughnessTexture=dict(index=tex(o,80,(o.shape[1]//2,o.shape[0]//2)))),normalTexture=dict(index=tex(n,90))));MAT[-1]['occlusionTexture']=dict(index=MAT[-1]['pbrMetallicRoughness']['metallicRoughnessTexture']['index']);mats[k]=len(MAT)-1
    ibm=acc(np.stack([IB[i].T.reshape(16) for i in JN]).astype('<f4'),5126,'MAT4');GR={s:grip(s) for s in 'rl'};top=[];HEAD=REST[B['Head']];H2=np.linalg.inv(BIND[B['Head']])
    for m,(kind,O) in enumerate(OUT.items()):
        base=len(NODES);ch=[[] for _ in range(sk.n)]
        for i,p in enumerate(sk.par):
            if p>=0:ch[p].append(i)
        for i,n in enumerate(sk.names):
            q=sk.q[i];d=dict(name=n,translation=[float(x) for x in sk.t[i]],rotation=[float(x) for x in q/np.linalg.norm(q)]);c=[base+x for x in ch[i]]
            if c:d['children']=c
            node(**d)
        at=lambda par,n,t:NODES[base+B[par]].setdefault('children',[]).append(node(name=n,translation=[float(x) for x in t]))
        at('hand_r','gripR',GR['r']);at('hand_l','gripL',GR['l'])
        if kind in SLUNG:
            R,t,fl=SLUNG[kind]
            if fl:R=R*np.array([[-1.],[1.],[1.]]);R[:,0]=np.cross(R[:,1],R[:,2]);t=t*[-1,1,1]
            M=np.linalg.inv(BIND[B['spine_03']]);at('spine_03','slung',M[:3,:3]@t+M[:3,3]);NODES[-1]['rotation']=[float(x) for x in m2q(M[:3,:3]@R)]
        for n,p in(('mouth',MOUTH),('eyes',EYES)):at('Head',n,(H2@np.r_[p,1.])[:3])
        SKIN.append(dict(name=kind,joints=[base+i for i in JN],inverseBindMatrices=ibm,skeleton=base));kids=[base]
        for part in dict.fromkeys(p for p,_ in O):
            by={}
            for p,d in O:
                if p==part:by.setdefault(d['at'],[]).append(d)
            for q,(k,D) in enumerate(by.items()):   # one mesh per picture set: only the clothes have folds that come with the pose
                TARGETS.clear();pr=prim(D,mats[k]);nm=part if q==0 else part+'_'+k;MESH.append(dict(name=f'{kind}_{nm}',primitives=[pr],**(dict(extras=dict(targetNames=TARGETS[0]),weights=[0.]*len(TARGETS[0])) if TARGETS[0] else {})))
                if q==0:top_=node(name=part,mesh=len(MESH)-1,skin=m);kids.append(top_)
                else:NODES[top_].setdefault('children',[]).append(node(name=nm,mesh=len(MESH)-1,skin=m))
        top.append(node(name=kind,children=kids,translation=[1.3*(m-2),0,0]))
    f=W_+'things.pkl'
    if os.path.exists(f):
        TH,TT=pickle.load(open(f,'rb'));MAT.append(dict(name='things',pbrMetallicRoughness=dict(metallicFactor=1,roughnessFactor=1,baseColorTexture=dict(index=tex(TT[0],88)),metallicRoughnessTexture=dict(index=tex(TT[2],84))),normalTexture=dict(index=tex(TT[1],90))));x=-2.6
        for n,d in TH.items():MESH.append(dict(name=n,primitives=[prim([d],len(MAT)-1,False)]));top.append(node(name=n,mesh=len(MESH)-1,translation=[x,0,1.6]));x+=.9
    out=dict(asset=dict(version='2.0',generator='out/men/build/glb.py'),scene=0,scenes=[dict(name='men',nodes=top)],nodes=NODES,meshes=MESH,skins=SKIN,materials=MAT,textures=TEX,images=IMG,samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],accessors=ACC,bufferViews=BV,buffers=[dict(byteLength=len(BUF))],extensionsUsed=['EXT_texture_webp'],extensionsRequired=['EXT_texture_webp'])
    js=json.dumps(out,separators=(',',':')).encode();js+=b' '*(-len(js)%4);BUF.extend(b'\0'*(-len(BUF)%4));raw=W_+'men_raw.glb';open(raw,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(BUF))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(BUF),b'BIN\0')+bytes(BUF));print('raw',os.path.getsize(raw)//1024,'KB')
    r=subprocess.run(['node',os.path.dirname(os.path.abspath(__file__))+'/pack.mjs',raw,os.environ.get('MENOUT',OUTD+'men.glb')],capture_output=True,text=True);print(r.stdout[-600:],r.stderr[-1500:]);print('men.glb',os.path.getsize(os.environ.get('MENOUT',OUTD+'men.glb'))//1024,'KB')
MOUTH=[0,1.598,.110];EYES=[0,1.684,.098]
if __name__=='__main__':main()
