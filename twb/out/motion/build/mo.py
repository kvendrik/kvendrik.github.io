# small motion kit: read capture files, forward kinematics, two-bone legs, writing. Axes: three.js / glTF, y up, the man looks along +z, his left is +x.
import json,struct,numpy as np,os
HERE=os.path.dirname(os.path.abspath(__file__));DL=os.path.join(HERE,'..','dl')
FPS=60
def qmul(a,b):
    ax,ay,az,aw=np.moveaxis(np.asarray(a,float),-1,0);bx,by,bz,bw=np.moveaxis(np.asarray(b,float),-1,0)
    return np.stack([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz],-1)
def qinv(q): return np.asarray(q,float)*np.array([-1,-1,-1,1.])
def qrot(q,v):
    q=np.asarray(q,float);v=np.asarray(v,float);u=q[...,:3];w=q[...,3:];t=2*np.cross(np.broadcast_to(u,np.broadcast_shapes(u.shape,v.shape)),v);return v+w*t+np.cross(u,t)
def qnorm(q): return q/np.maximum(np.linalg.norm(q,axis=-1,keepdims=True),1e-12)
def qax(axis,a):
    axis=np.asarray(axis,float);axis=axis/np.maximum(np.linalg.norm(axis,axis=-1,keepdims=True),1e-12);a=np.asarray(a,float)[...,None]/2;return np.concatenate([axis*np.sin(a),np.cos(a)],-1)
def qfromto(a,b):
    a=a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9);b=b/np.maximum(np.linalg.norm(b,axis=-1,keepdims=True),1e-9);c=np.cross(a,b);d=(a*b).sum(-1,keepdims=True);return qnorm(np.concatenate([c,1+d],-1))
def qcont(q):
    q=q.copy();s=np.sign((q[1:]*q[:-1]).sum(-1));s[s==0]=1;q[1:]*=np.cumprod(s,0)[...,None];return q
def slerp(a,b,t):
    a=np.asarray(a,float);b=np.asarray(b,float);d=(a*b).sum(-1,keepdims=True);b=np.where(d<0,-b,b);d=np.abs(d).clip(0,1);t=np.asarray(t,float);t=t[...,None] if t.ndim==a.ndim-1 else t;th=np.arccos(d);s=np.sin(th);k=s>1e-5;s=np.where(k,s,1);return qnorm(np.where(k,np.sin((1-t)*th)/s*a+np.sin(t*th)/s*b,(1-t)*a+t*b))
def qexp(v): a=np.linalg.norm(v,axis=-1);return np.concatenate([v*(np.where(a>1e-8,np.sin(a/2)/np.maximum(a,1e-8),.5))[...,None],np.cos(a/2)[...,None]],-1)
def qlog(q): q=np.where(q[...,3:]<0,-q,q);n=np.linalg.norm(q[...,:3],axis=-1);a=2*np.arctan2(n,q[...,3]);return q[...,:3]*(np.where(n>1e-8,a/np.maximum(n,1e-8),2))[...,None]
def qmat(m):  # columns x,y,z given as (...,3,3)
    m=np.asarray(m,float);t=m[...,0,0]+m[...,1,1]+m[...,2,2];c=np.stack([np.stack([m[...,2,1]-m[...,1,2],m[...,0,2]-m[...,2,0],m[...,1,0]-m[...,0,1],1+t],-1),np.stack([1+m[...,0,0]-m[...,1,1]-m[...,2,2],m[...,0,1]+m[...,1,0],m[...,0,2]+m[...,2,0],m[...,2,1]-m[...,1,2]],-1),np.stack([m[...,0,1]+m[...,1,0],1-m[...,0,0]+m[...,1,1]-m[...,2,2],m[...,1,2]+m[...,2,1],m[...,0,2]-m[...,2,0]],-1),np.stack([m[...,0,2]+m[...,2,0],m[...,1,2]+m[...,2,1],1-m[...,0,0]-m[...,1,1]+m[...,2,2],m[...,1,0]-m[...,0,1]],-1)],-2);n=(c**2).sum(-1);k=n.argmax(-1);return qnorm(np.take_along_axis(c,k[...,None,None].repeat(4,-1),-2)[...,0,:])
def basis(x,y,z): return qmat(np.stack([x,y,z],-1))
Y=np.array([0,1.,0]);X=np.array([1.,0,0]);Z=np.array([0,0,1.])
unit=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def glb(path):
    b=open(path,'rb').read();n=struct.unpack('<I',b[12:16])[0];return json.loads(b[20:20+n]),b[28+n:]
def acc(j,bn,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=CT[a['componentType']];c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0);s=np.dtype(dt).itemsize*c
    if st and st!=s: return np.stack([np.frombuffer(bn,dt,c,o+k*st) for k in range(a['count'])])
    return np.frombuffer(bn,dt,a['count']*c,o).reshape(a['count'],c)
class Skel:
    def __init__(s,j):
        N=j['nodes'];par={c:i for i,x in enumerate(N) for c in x.get('children',[])};J=[];
        def walk(i): J.append(i);[walk(c) for c in N[i].get('children',[])]
        walk([i for i,x in enumerate(N) if x.get('name')=='root'][0]);s.names=[N[i]['name'] for i in J];s.ix={n:k for k,n in enumerate(s.names)};s.par=[s.ix.get(N[par[i]]['name'],-1) if i in par else -1 for i in J];s.par[0]=-1
        s.t=np.array([N[i].get('translation',[0,0,0]) for i in J],float);s.q=qnorm(np.array([N[i].get('rotation',[0,0,0,1]) for i in J],float))
class Clip:
    "rot: frames x bones x 4 (local), root: frames x 3 (ground path), pel: frames x 3 (pelvis place inside root, z up as in the file)"
    def __init__(s,sk,rot,root,pel,name=''): s.sk=sk;s.rot=rot;s.root=root;s.pel=pel;s.name=name
    @property
    def n(s): return len(s.rot)
    def cut(s,a,b): return Clip(s.sk,s.rot[a:b].copy(),s.root[a:b].copy(),s.pel[a:b].copy(),s.name)
    def fk(s,names=None):
        sk=s.sk;n=s.n;Q=np.zeros((n,len(sk.names),4));P=np.zeros((n,len(sk.names),3))
        for k,p in enumerate(sk.par):
            t=s.root if k==0 else s.pel if sk.names[k]=='pelvis' else np.broadcast_to(sk.t[k],(n,3));q=s.rot[:,k]
            if p<0: Q[:,k]=q;P[:,k]=t
            else: Q[:,k]=qmul(Q[:,p],q);P[:,k]=P[:,p]+qrot(Q[:,p],t)
        return P,Q
    def set_world(s,name,W,Q):
        "local rotation of a bone from a wanted world rotation; Q = world rotations of all bones"
        k=s.sk.ix[name];s.rot[:,k]=qnorm(qmul(qinv(Q[:,s.sk.par[k]]),W))
def load(name,sk=None):
    f=os.path.join(DL,name+'.glb');c=os.path.join(HERE,'..','tmp','npz',name+'.npz');j,b=glb(f);s=sk or Skel(j);A=j['animations'][0];T=0;tr={}
    for ch in A['channels']:
        nn=j['nodes'][ch['target']['node']]['name'];sm=A['samplers'][ch['sampler']];tr[nn,ch['target']['path']]=(acc(j,b,sm['input'])[:,0].astype(float),acc(j,b,sm['output']).astype(float));T=max(T,tr[nn,ch['target']['path']][0][-1])
    n=int(round(T*FPS))+1;t=np.arange(n)/FPS;rot=np.repeat(s.q[None],n,0);root=np.zeros((n,3));pel=np.repeat(s.t[s.ix['pelvis']][None],n,0)
    def smp(k,rotp):
        a,v=k;i=np.clip(np.searchsorted(a,t,side='right')-1,0,max(len(a)-2,0));
        if len(a)==1: return np.repeat(v[:1],n,0)
        u=np.clip((t-a[i])/np.maximum(a[i+1]-a[i],1e-9),0,1);return slerp(v[i],v[i+1],u) if rotp else v[i]+(v[i+1]-v[i])*u[:,None]
    for (nn,p),k in tr.items():
        if nn not in s.ix: continue
        if p=='rotation': rot[:,s.ix[nn]]=smp(k,True)
        elif nn=='root': root=smp(k,False)
        elif nn=='pelvis': pel=smp(k,False)
    return Clip(s,rot,root,pel,name)
def gf(x,s,axis=0,mode='reflect'):
    "gaussian smoothing over frames"
    x=np.asarray(x,float);r=int(4*s+.5);k=np.exp(-.5*(np.arange(-r,r+1)/s)**2);k/=k.sum();x=np.moveaxis(x,axis,0);n=len(x)
    i=np.arange(-r,n+r);i=i%n if mode=='wrap' else np.abs(((i+n-1)%(2*n-2) if n>1 else i*0)-(n-1)) if False else (np.where(i<0,-i-1,np.where(i>=n,2*n-1-i,i))).clip(0,n-1)
    p=x[i];o=np.zeros_like(x)
    for a,w in enumerate(k): o+=w*p[a:a+n]
    return np.moveaxis(o,0,axis)
