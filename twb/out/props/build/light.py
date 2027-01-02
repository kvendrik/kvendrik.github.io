"""light.py in.glb out.glb : fewer triangles without a visible difference. meshoptimizer takes corners away (it only ever keeps old ones, so picture places, bones and morphs stay right; for skinned things
the form in several moments of the clip counts too), and what the light net no longer has as form goes into the normal picture: both nets lie on the same picture places, so this is computed point by point without any ray.
SPEC: mesh -> material -> (triangles, largest error mm, kind). kind: 'n' = own normal picture is made new, 's' = only fewer triangles, 'l' = small loose lumps"""
import sys,os,json,struct,io,subprocess,tempfile; sys.path.insert(0,__file__.rsplit('/',1)[0])
from lib import *
CT={5120:'i1',5122:'<i2',5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}; NC=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)
x2=lambda a,b:a[:,0]*b[:,1]-a[:,1]*b[:,0]
class File:
    def __init__(s,p):
        b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.d=json.loads(b[20:20+n]); s.b=bytearray(b[28+n:]); s.B0=bytes(s.b)
    def acc(s,i):
        a=s.d['accessors'][i]; v=s.d['bufferViews'][a['bufferView']]; k=NC[a['type']]; return np.frombuffer(s.B0,CT[a['componentType']],a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
    def val(s,i):
        a=s.d['accessors'][i]; x=s.acc(i).astype(float); return x/{5120:127.,5121:255.,5122:32767.,5123:65535.}.get(a['componentType'],1.) if a.get('normalized') else x
    def view(s,data,target=None):
        while len(s.b)%4: s.b.append(0)
        s.d['bufferViews'].append(dict(buffer=0,byteOffset=len(s.b),byteLength=len(data),**({'target':target} if target else {}))); s.b+=data; return len(s.d['bufferViews'])-1
    def put(s,a,like):
        x={k:v for k,v in like.items() if k not in('bufferView','byteOffset','min','max')}; x['count']=len(a) if a.ndim>1 and x['type']!='SCALAR' else a.size; a=np.ascontiguousarray(a); x['bufferView']=s.view(a.tobytes(),34963 if x['type']=='SCALAR' else 34962)
        if x['componentType']==5126: x['min']=a.min(0).tolist(); x['max']=a.max(0).tolist()
        s.d['accessors'].append(x); return len(s.d['accessors'])-1
    def image(s,t):
        e=s.d['textures'][t]['extensions']['EXT_texture_webp']['source']; v=s.d['bufferViews'][s.d['images'][e]['bufferView']]; o=v.get('byteOffset',0); return Image.open(io.BytesIO(s.B0[o:o+v['byteLength']]))
    def tex(s,im,q):
        f=io.BytesIO(); im.save(f,'WEBP',quality=q,method=6 if max(im.size)<=2048 else 4); s.d['images'].append(dict(bufferView=s.view(f.getvalue()),mimeType='image/webp')); s.d['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(s.d['images'])-1)))); return len(s.d['textures'])-1
    def save(s,p):
        while len(s.b)%4: s.b.append(0)
        s.d['buffers']=[dict(byteLength=len(s.b))]; j=json.dumps(s.d,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(p,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(s.b))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(s.b),0x004E4942)+bytes(s.b))
def raster(uv,tri,w,h,cnt=None):
    """which triangle lies on every picture point and where in it. -> id (h,w) or -1, bary (h,w,3). the one that lies deepest inside wins"""
    ID=np.full((h,w),-1,np.int32); BA=np.zeros((h,w,3),F); best=np.full((h,w),-9.,F); p=uv[tri].astype(float)*[w,h]-.5; lo=np.floor(p.min(1)-.7).astype(int); hi=np.ceil(p.max(1)+.7).astype(int); lo=np.maximum(lo,0); hi=np.minimum(hi,[w-1,h-1]); sz=hi-lo+1; ok=(sz>0).all(1); a,b,c=p[:,0],p[:,1],p[:,2]; dt=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]); ok&=np.abs(dt)>1e-9
    kx=np.ceil(np.log2(np.maximum(sz[:,0],1))).astype(int); ky=np.ceil(np.log2(np.maximum(sz[:,1],1))).astype(int)
    for key in np.unique(np.c_[kx,ky][ok],axis=0):
        k=np.flatnonzero(ok&(kx==key[0])&(ky==key[1])); W_,H_=1<<key[0],1<<key[1]
        for s in range(0,len(k),max(1,int(4e6/(W_*H_)))):
            q=k[s:s+max(1,int(4e6/(W_*H_)))]; x=lo[q,0][:,None,None]+np.arange(W_)[None,None]; y=lo[q,1][:,None,None]+np.arange(H_)[None,:,None]; x=np.broadcast_to(x,(len(q),H_,W_)); y=np.broadcast_to(y,(len(q),H_,W_)); A,B_,C_=a[q][:,None,None],b[q][:,None,None],c[q][:,None,None]; d=dt[q][:,None,None]
            l1=((x-A[...,0])*(C_[...,1]-A[...,1])-(y-A[...,1])*(C_[...,0]-A[...,0]))/d; l2=((B_[...,0]-A[...,0])*(y-A[...,1])-(B_[...,1]-A[...,1])*(x-A[...,0]))/d; l0=1-l1-l2; m=np.minimum(np.minimum(l0,l1),l2); sc=np.sqrt(np.abs(d)); mm_=m*sc; g=(mm_>-.75)&(x<w)&(y<h); i=np.nonzero(g)
            if cnt is not None: c_=(mm_>.35)&(x<w)&(y<h); np.add.at(cnt,(y[c_],x[c_]),1)
            X=x[i];Y=y[i];v=np.minimum(mm_[i],.0).astype(F); o=np.argsort(v,kind='stable'); X,Y,v=X[o],Y[o],v[o]; j=tuple(z[o] for z in i); up=v>best[Y,X]; X,Y,v=X[up],Y[up],v[up]; j=tuple(z[up] for z in j); best[Y,X]=v; ID[Y,X]=q[j[0]]; BA[Y,X]=np.stack([l0[j],l1[j],l2[j]],-1)
    return ID,BA
def frame(P,N,uv,tri,ID,BA,M):
    """three.js' way: N from the corners, T and B = gradients of u and v in the face, both divided by the longer one"""
    i=ID[M]; w=BA[M][...,None]; t=tri[i]; n=(N[t]*w).sum(1); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); a=P[t[:,0]]; e1=P[t[:,1]]-a; e2=P[t[:,2]]-a; ua=uv[t[:,0]]; d1=uv[t[:,1]]-ua; d2=uv[t[:,2]]-ua; dt=d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]; s=np.where(dt<0,-1.,1.)[:,None]
    q1p=np.cross(e2,n); q0p=np.cross(n,e1); T=(q1p*d1[:,:1]+q0p*d2[:,:1]); B=(q1p*d1[:,1:]+q0p*d2[:,1:]); f=np.sign((np.cross(e1,e2)*n).sum(1))[:,None]; f=np.where(f==0,1,f); T*=f; B*=f; k=np.sqrt(np.maximum((T*T).sum(1),(B*B).sum(1)))[:,None]; return T/np.maximum(k,1e-12),B/np.maximum(k,1e-12),n
def rebake(old,P,N,uv,tri,tri2,scale=1.,maxslope=1.6):
    """old: normal picture (h,w,3 0..1). returns the new one"""
    h,w=old.shape[:2]; cn=np.zeros((h,w),np.int32); I1,B1=raster(uv,tri,w,h,cn); I2,B2=raster(uv,tri2,w,h); two=cn>1      # places that several parts share (stitches) keep the old picture
    for ax in (0,1): two=two|np.roll(two,1,ax)|np.roll(two,-1,ax)
    M=(I1>=0)&(I2>=0)&~two; T,B,n=frame(P,N,uv,tri,I1,B1,M); o=old[M]*2-1; o[:,:2]*=scale; want=T*o[:,:1]-B*o[:,1:2]+n*o[:,2:3]; want/=np.maximum(np.linalg.norm(want,axis=1,keepdims=True),1e-9)
    T2,B2_,n2=frame(P,N,uv,tri2,I2,B2,M); K=np.stack([T2,-B2_,n2],-1); g=np.linalg.det(K); bad=np.abs(g)<1e-3; K[bad]=np.eye(3); r=np.linalg.solve(K,want[...,None])[...,0]; r[bad]=o[bad]; r[:,2]=np.maximum(r[:,2],.05); sl=np.linalg.norm(r[:,:2],axis=1)/r[:,2]; r[:,:2]*=np.minimum(1,maxslope/np.maximum(sl,1e-9))[:,None]; r/=np.linalg.norm(r,axis=1,keepdims=True)
    out=old.copy(); out[M]=r*.5+.5; d=np.degrees(np.arccos(np.clip((n*n2).sum(1),-1,1))); fill=M.copy(); acc=np.where(M[...,None],out,0)      # a margin of a few points
    for _ in range(5):
        c=np.zeros((h,w),F); s=np.zeros_like(acc)
        for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)): c+=np.roll(fill,(dy,dx),(0,1)); s+=np.roll(acc,(dy,dx),(0,1))
        new=(~fill)&(c>0)&(I1<0)&~two; acc[new]=s[new]/c[new][:,None]; fill|=new
    out=np.where(fill[...,None],acc,out); return out,(float(np.percentile(d,50)),float(np.percentile(d,95))),float(M.mean()),float((two&(I1>=0)).mean())
def uniq_uv(uv,tri,w=512):
    a=np.abs(x2(uv[tri[:,1]]-uv[tri[:,0]],uv[tri[:,2]]-uv[tri[:,0]])).sum()/2; I,_=raster(uv,tri,w,w); return a/max((I>=0).mean(),1e-9)
def poses(f,node,prim,times):
    """form of a skinned, morphing thing at moments of its clip, in metres"""
    d=f.d; nd=d['nodes'][node]; an=d['animations'][0]; T={};R={};wt=None; S={}
    for i,n in enumerate(d['nodes']): T[i]=np.array(n.get('translation',[0,0,0]),float); R[i]=np.array(n.get('rotation',[0,0,0,1]),float)
    par={c:i for i,n in enumerate(d['nodes']) for c in n.get('children',[])}; sk=d['skins'][nd['skin']]; ib=f.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float); a=prim['attributes']; V=f.acc(a['POSITION']).astype(float); G=[f.acc(t['POSITION']).astype(float) for t in prim.get('targets',[])]; J=f.acc(a['JOINTS_0']).astype(int); Wt=f.val(a['WEIGHTS_0']).astype(float); out=[]
    Rm=lambda q:(lambda x,y,z,w:np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]))(*(q/np.linalg.norm(q)))
    for t in times:
        t_,r_=dict(T),dict(R); w=None
        for c in an['channels']:
            s=an['samplers'][c['sampler']]; ti=f.val(s['input'])[:,0]; o=f.val(s['output']); i=min(max(np.searchsorted(ti,t,'right')-1,0),len(ti)-1); n=c['target']['node']; p=c['target']['path']
            if p=='translation': t_[n]=o[i].astype(float)
            elif p=='rotation': r_[n]=o[i].astype(float)
            elif n==node: k=len(o)//len(ti); w=o[i*k:(i+1)*k,0]
        def world(j):
            M=np.eye(4); M[:3,:3]=Rm(r_[j]); M[:3,3]=t_[j]; return M if j not in par else world(par[j])@M
        M=np.array([world(j) for j in sk['joints']])@ib; v=V.copy()
        for k,g in enumerate(G): v+=(0 if w is None else w[k])*g
        h=np.c_[v,np.ones(len(v))]; q=0
        for k in range(4): q=q+Wt[:,k:k+1]*np.einsum('nij,nj->ni',M[J[:,k]],h)[:,:3]
        out.append(q)
    return out
def run(src,dst,SPEC,only=None):
    f=File(src); d=f.d; tmp=tempfile.mkdtemp(); jobs=[]; todo=[]; node_of={n['mesh']:i for i,n in enumerate(d['nodes']) if 'mesh' in n}; tot=lambda:{d['nodes'][r]['name']:0 for r in d['scenes'][0]['nodes']}
    for mi,m in enumerate(d['meshes']):
        nm=d['nodes'][node_of[mi]]['name']
        for pi,p in enumerate(m['primitives']):
            mat=d['materials'][p['material']]['name']; sp=SPEC.get((nm,mat)) or SPEC.get((m['name'],mat)) or SPEC.get((nm,'*'))
            if not sp or (only and nm not in only): continue
            target,err,kind=sp[:3]; opt=sp[3] if len(sp)>3 else {}; I=f.acc(p['indices']).ravel().astype(np.uint32); a=p['attributes']; P=f.acc(a['POSITION']).astype(F); N=f.acc(a['NORMAL']).astype(F); U=f.acc(a['TEXCOORD_0']).astype(F); E=float((P.max(0)-P.min(0)).max()); A=[]; w=[]
            e1=np.cross(P[I[1::3]]-P[I[0::3]],P[I[2::3]]-P[I[0::3]]); ar=np.linalg.norm(e1,axis=1).sum(); u1=np.abs(x2(U[I[1::3]]-U[I[0::3]],U[I[2::3]]-U[I[0::3]])).sum(); per=np.sqrt(ar/max(u1,1e-12))      # metres per unit of the picture
            A+=[U]; w+=[per*opt.get('uv',.5)/E]*2; nw=opt.get('n',{'n':.10,'s':.35,'l':.5}[kind]); A+=[N]; w+=[nw*1e-3/E]*3
            if 'COLOR_0' in a: q=f.acc(a['COLOR_0']).astype(F); A+=[q]; w+=[opt.get('c',.4)*1e-3/E]*3+[opt.get('alpha',2.)*1e-3/E]*(q.shape[1]-3)
            if 'JOINTS_0' in a and nm!='cord':
                first=len(w)
                for q in poses(f,node_of[mi],p,opt.get('t',(0,.5,.9,1.3))): A.append(q.astype(F)); w+=[opt.get('pose',.5)*(opt.get('closed',1.) if len(w)==first else 1.)/E]*3
                if opt.get('closed') and p.get('targets') and 'NORMAL' in p['targets'][0]: q=f.acc(a['NORMAL']).astype(F)+sum(f.acc(t['NORMAL']).astype(F) for t in p['targets']); A.append(q/np.maximum(np.linalg.norm(q,axis=1,keepdims=True),1e-6)); w+=[opt.get('n0',1.)*1e-3/E]*3
            elif p.get('targets'):
                for t in p['targets'][:3]: A.append(f.acc(t['POSITION']).astype(F)); w+=[.7/E]*3
            A=np.concatenate(A,1).astype(F); A=np.ascontiguousarray(A); k=len(jobs); fn=lambda s:f'{tmp}/{k}.{s}'; I.astype('<u4').tofile(fn('i')); P.astype('<f4').tofile(fn('p')); A.astype('<f4').tofile(fn('a')); lock=None
            if opt.get('lock'):
                q=np.unique(np.round(P/1e-6).astype(np.int64),axis=0,return_inverse=True)[1].ravel(); T=q[I].reshape(-1,3); e=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1); u,n=np.unique(e,axis=0,return_counts=True); b=np.zeros(q.max()+1,bool); b[u[n==1].ravel()]=True; b[q]; lock=fn('l'); b[q].astype(np.uint8).tofile(lock)
            jobs.append(dict(name=f'{nm} {mat}',idx=fn('i'),pos=fn('p'),att=fn('a'),lock=lock,na=A.shape[1],w=w,target=target,error=err*1e-3/E,flags=opt.get('flags',[]),out=fn('o'))); todo.append((mi,pi,nm,mat,kind,opt,I,P,N,U))
    json.dump(jobs,open(tmp+'/job.json','w'),default=float); print(subprocess.run(['node',__file__.rsplit('/',1)[0]+'/simp.mjs',tmp+'/job.json'],capture_output=True,text=True,check=True).stdout,flush=True); pics={}
    for j,(mi,pi,nm,mat,kind,opt,I,P,N,U) in zip(jobs,todo):
        p=d['meshes'][mi]['primitives'][pi]; O=np.fromfile(j['out'],'<u4').reshape(-1,3); T1=I.reshape(-1,3)
        if kind=='n':
            M=d['materials'][p['material']]; key=(p['material']); im=pics.get(key)
            if im is None: im=np.asarray(f.image(M['normalTexture']['index']).convert('RGB'),F)/255; z=opt.get('size'); im=im if not z else np.asarray(Image.fromarray((im*255+.5).astype(np.uint8)).resize(z,Image.LANCZOS),F)/255
            new,dg,cov,ov=rebake(im,P,N,U,T1.astype(int),O.astype(int),1.,opt.get('slope',1.6)); pics[key]=new; print(f'   {nm} {mat}: normals of the light net off by {dg[0]:.1f} deg (half of the points), {dg[1]:.1f} (95 %), now in the picture; covers {cov:.2f}, shared {ov:.3f}',flush=True)
        used=np.unique(O); re=np.full(len(P),-1,np.int64); re[used]=np.arange(len(used))
        for a in list(p['attributes']): i=p['attributes'][a]; p['attributes'][a]=f.put(f.acc(i)[used],d['accessors'][i])
        for t in p.get('targets',[]):
            for a in list(t): i=t[a]; t[a]=f.put(f.acc(i)[used],d['accessors'][i])
        i=p['indices']; q=re[O].ravel(); L=dict(d['accessors'][i]); L['componentType']=5123 if len(used)<65536 else 5125; p['indices']=f.put(q.astype(np.uint16 if len(used)<65536 else np.uint32),L)
    for k,im in pics.items(): M=d['materials'][k]; M['normalTexture']={**M['normalTexture'],'index':f.tex(im8(im),78)}
    by={m['name']:m for m in d['materials']}
    if 'canvas' in by and 'canvas_back' in by: by['canvas_back']['normalTexture']['index']=by['canvas']['normalTexture']['index']      # one picture for both sides, as before
    f.save(dst); return f
