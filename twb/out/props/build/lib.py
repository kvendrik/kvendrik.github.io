"""Shared helpers: tileable noise, painting, normal maps, lathes, tubes and a small glTF writer.
Everything is modelled in Blender axes (x right, y forward, z up, metres); the writer turns it to glTF (x, z, -y)."""
import numpy as np, json, struct, io, os
from PIL import Image, ImageDraw
ROOT='/tmp/twb/out/props/'; W=ROOT+'work/'; SRC=ROOT+'src_dl/'
F=np.float32; mm=1e-3
# ---------- painting ----------
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def mix(a,b,t):
    t=np.asarray(t); 
    if t.ndim==2 and (np.ndim(a)==3 or np.ndim(b)==3 or np.shape(a)==(3,) or np.shape(b)==(3,)): t=t[...,None]
    return np.asarray(a)*(1-t)+np.asarray(b)*t
def hexc(h): return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)],F)   # sRGB 0..1
def fbm(h,w,scale,beta=1.6,seed=0,ax=1,ay=1):
    """tileable noise; scale = largest feature in pixels, beta = falloff; ax/ay stretch. mean 0 std 1"""
    r=np.random.default_rng(seed); f=np.fft.rfft2(r.standard_normal((h,w)).astype(F))
    fy=np.fft.fftfreq(h)[:,None]*ay; fx=np.fft.rfftfreq(w)[None]*ax; k=np.sqrt(fx*fx+fy*fy)*scale
    a=np.where(k>0,1/(1+k**2)**(beta/2)*sm(0,1,k*1.0),0); n=np.fft.irfft2(f*a,s=(h,w)); return ((n-n.mean())/n.std()).astype(F)
def blur(a,s,sy=None):
    sy=s if sy is None else sy
    if a.ndim==3: return np.stack([blur(a[...,i],s,sy) for i in range(a.shape[2])],-1)
    h,w=a.shape; fy=np.fft.fftfreq(h)[:,None]; fx=np.fft.rfftfreq(w)[None]
    return np.fft.irfft2(np.fft.rfft2(a)*np.exp(-2*np.pi**2*((fx*s)**2+(fy*sy)**2)),s=(h,w)).astype(F)
def scratches(h,w,n,length,seed=0,ang=None,spread=np.pi,width=(1,1),curve=.15,wrap=True):
    r=np.random.default_rng(seed); im=Image.new('L',(w,h)); d=ImageDraw.Draw(im); out=np.zeros((h,w),F)
    for i in range(n):
        a=(r.uniform(0,np.pi) if ang is None else ang)+r.normal()*spread*(ang is not None); L=length*r.lognormal(0,.7); x,y=r.uniform(0,w),r.uniform(0,h); c=r.normal()*curve
        k=8; pts=[]
        for j in range(k): pts.append((x,y)); x+=np.cos(a)*L/k; y+=np.sin(a)*L/k; a+=c/k
        v=int(255*r.uniform(.2,1)**1.5); 
        for ox in ((0,-w,w) if wrap else (0,)): d.line([(p+ox,q) for p,q in pts],fill=v,width=int(r.integers(width[0],width[1]+1)))
    return np.asarray(im,F)/255
def specks(h,w,n,rad,seed=0,elong=1,fill=255):
    r=np.random.default_rng(seed); im=Image.new('L',(w*2,h*2)); d=ImageDraw.Draw(im)
    for i in range(n):
        x,y=r.uniform(0,w*2),r.uniform(0,h*2); s=rad*2*r.lognormal(0,.5); k=r.integers(5,9); t=np.sort(r.uniform(0,2*np.pi,k)); q=s*r.uniform(.6,1.2,k); a=r.uniform(0,np.pi); e=r.uniform(1,elong) if elong>1 else 1
        X=np.cos(t)*q*e; Y=np.sin(t)*q; d.polygon([(x+X[j]*np.cos(a)-Y[j]*np.sin(a),y+X[j]*np.sin(a)+Y[j]*np.cos(a)) for j in range(k)],fill=int(fill*r.uniform(.5,1)))
    return np.asarray(im.resize((w,h),Image.BOX),F)/255
def normal(hm,pxx,pxy=None,k=1,wrap=True):
    """height in metres, metres per pixel -> OpenGL normal map (green up, image row 0 = v 1... here v grows downward like glTF)"""
    pxy=pxy or pxx
    if wrap: dx=(np.roll(hm,-1,1)-np.roll(hm,1,1))/(2*pxx); dy=(np.roll(hm,-1,0)-np.roll(hm,1,0))/(2*pxy)
    else: dy,dx=np.gradient(hm); dx=dx/pxx; dy=dy/pxy
    n=np.stack([-dx*k,dy*k,np.ones_like(dx)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); return n*.5+.5
def im8(a): return Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8))
def orm(ao,ro,me,shape=None):
    s=shape or np.shape(ro); return im8(np.stack([np.broadcast_to(np.asarray(x,F),s) for x in (ao,ro,me)],-1))
def creases(h,w,k,seed,n,free=None,vert=.45):
    """folds that were pressed in: narrow ridges with a sharp top, drawn as strokes that fade at both ends. returns height in mm"""
    r=np.random.default_rng(seed); o=np.zeros((h,w),F)
    for sgn in (1,-1):
        im=Image.new('L',(w,h)); d=ImageDraw.Draw(im)
        for i in range(n):
            x,y=r.uniform(0,w),r.uniform(0,h); a=r.normal(np.pi/2,.22) if r.random()<vert else r.uniform(0,np.pi); L=k*r.lognormal(3.5,.5); m=26; pts=[]; q=r.uniform(-1,1)*.8/m; v=r.uniform(.3,1)
            for j in range(m+1): pts.append((x,y)); a+=q+r.normal()*.09; x+=np.cos(a)*L/m; y+=np.sin(a)*L/m
            for j in range(m): d.line([pts[j],pts[j+1]],fill=int(255*v*np.sin(np.pi*(j+.5)/m)**.8),width=max(1,int(.35*k)))
        a=np.asarray(im,F)/255; o+=sgn*(blur(a,.45*k)*1.0+blur(a,1.3*k)*2.2+blur(a,3.2*k)*3.2)*.42
    return o if free is None else o*free
def worley(h,w,ny,nx,seed):
    """tileable cell noise: distance to the nearest and the second nearest point, in cells"""
    r=np.random.default_rng(seed); P=r.uniform(.05,.95,(ny,nx,2)); yy,xx=np.mgrid[0:h,0:w]; y=(yy+.5)/h*ny; x=(xx+.5)/w*nx; cy=np.floor(y).astype(int); cx=np.floor(x).astype(int); a=np.full((h,w),9.); b=a.copy()
    for dy in (-1,0,1):
        for dx in (-1,0,1): q=P[(cy+dy)%ny,(cx+dx)%nx]; d=np.hypot(cy+dy+q[...,0]-y,cx+dx+q[...,1]-x); b=np.where(d<a,a,np.minimum(b,d)); a=np.minimum(a,d)
    return a.astype(F),b.astype(F)
# ---------- geometry ----------
class Mesh:
    """v,n,uv,t arrays; extra: joints, weights, morphs{name:dv}"""
    def __init__(s,v,t,uv=None,n=None): s.v=np.asarray(v,F).reshape(-1,3); s.t=np.asarray(t,np.uint32).reshape(-1,3); s.uv=np.zeros((len(s.v),2),F) if uv is None else np.asarray(uv,F); s.n=None if n is None else np.asarray(n,F); s.morph={}; s.J=s.Wt=s.c=None
    def normals(s,weld=1e-6):
        q=np.round(s.v/weld).astype(np.int64); _,inv=np.unique(q,axis=0,return_inverse=True); inv=inv.ravel(); a,b,c=(s.v[s.t[:,i]].astype(float) for i in range(3)); f=np.cross(b-a,c-a); N=np.zeros((inv.max()+1,3))
        for i in range(3): np.add.at(N,inv[s.t[:,i]],f)
        n=N[inv]; s.n=(n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-30)).astype(F); return s
    def move(s,R=None,T=(0,0,0)):
        if R is not None: R=np.asarray(R,float); s.v=(s.v@R.T).astype(F); s.n=None if s.n is None else (s.n@R.T).astype(F)
        s.v=s.v+np.asarray(T,F); return s
    def copy(s): m=Mesh(s.v.copy(),s.t.copy(),s.uv.copy(),None if s.n is None else s.n.copy()); m.J=s.J; m.Wt=s.Wt; m.morph=dict(s.morph); return m
def join(ms):
    o=0; v=[];t=[];u=[];n=[]
    for m in ms:
        if m.n is None: m.normals()
        v.append(m.v);n.append(m.n);u.append(m.uv);t.append(m.t+o);o+=len(m.v)
    return Mesh(np.concatenate(v),np.concatenate(t),np.concatenate(u),np.concatenate(n))
def rot(axis,a):
    c,s=np.cos(a),np.sin(a); return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[axis],float)
def grid(nu,nv,flip=False):
    """triangles for (nv+1)x(nu+1) vertices, row major, u fastest"""
    i=np.arange(nv)[:,None]*(nu+1)+np.arange(nu)[None]; a,b,c,d=i,i+1,i+nu+2,i+nu+1; t=np.stack([a,b,c,a,c,d],-1).reshape(-1,3); return t[:,::-1] if flip else t
def lathe(prof,seg=64,u=(0,1),v=(0,1),vs=None):
    """profile rows (r,y) from the start to the end; axis = +y. outward normals when y grows. uv: u round, v along arc length"""
    p=np.asarray(prof,float); k=len(p); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; d=d/d[-1] if vs is None else np.asarray(vs,float)
    a=np.linspace(0,2*np.pi,seg+1); r=p[:,0][:,None]; y=p[:,1][:,None]
    V=np.stack([r*np.cos(a),np.broadcast_to(y,(k,seg+1)),-r*np.sin(a)],-1); g=np.zeros_like(p); e=np.diff(p,axis=0); e/=np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-12); g[:-1]+=e; g[1:]+=e; g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-12)
    nr=g[:,1][:,None]; ny=-g[:,0][:,None]; N=np.stack([nr*np.cos(a),np.broadcast_to(ny,(k,seg+1)),-nr*np.sin(a)],-1)
    U=np.stack([np.broadcast_to(u[0]+(u[1]-u[0])*a/(2*np.pi),(k,seg+1)),np.broadcast_to((v[0]+(v[1]-v[0])*d)[:,None],(k,seg+1))],-1)
    return Mesh(V.reshape(-1,3),grid(seg,k-1),U.reshape(-1,2),N.reshape(-1,3))
def rounded(pts,r,n=5):
    """profile with round corners: pts [(r,y,(radius))]"""
    out=[]; P=[np.array(p[:2],float) for p in pts]
    for i,p in enumerate(P):
        q=pts[i][2] if len(pts[i])>2 else r
        if i in(0,len(P)-1) or q<=0: out.append(p); continue
        a=P[i-1]-p; b=P[i+1]-p; la,lb=np.linalg.norm(a),np.linalg.norm(b); q=min(q,la*.49,lb*.49); A=p+a/la*q; B=p+b/lb*q
        for t in np.linspace(0,1,n): out.append((1-t)**2*A+2*t*(1-t)*p+t*t*B)
    return np.array(out)
def tube(path,rad,seg=12,cap=True,u=(0,1),v=(0,1)):
    P=np.asarray(path,float); k=len(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); R=np.broadcast_to(rad,(k,)); n=np.cross(T[0],[0,0,1.]); n=np.cross(T[0],[1.,0,0]) if np.linalg.norm(n)<.1 else n; n/=np.linalg.norm(n); a=np.linspace(0,2*np.pi,seg+1); V=[];N=[]
    for i in range(k):
        n=n-T[i]*(n@T[i]); n/=np.linalg.norm(n); b=np.cross(T[i],n); o=np.cos(a)[:,None]*n+np.sin(a)[:,None]*b; N.append(o); V.append(P[i]+o*R[i])
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; d/=d[-1]
    U=np.stack([np.broadcast_to(u[0]+(u[1]-u[0])*a/(2*np.pi),(k,seg+1)),np.broadcast_to((v[0]+(v[1]-v[0])*d)[:,None],(k,seg+1))],-1); m=Mesh(np.array(V).reshape(-1,3),grid(seg,k-1),U.reshape(-1,2),np.array(N).reshape(-1,3))
    if not cap: return m
    ms=[m]
    for i,s in ((0,-1),(k-1,1)):
        ring=np.array(V[i][:-1]); c=Mesh(np.r_[ring,[P[i]]],[(j,(j+1)%seg,seg)[::s] for j in range(seg)],np.tile([(u[0]+u[1])/2,v[0] if s<0 else v[1]],(seg+1,1)),np.tile(T[i]*s,(seg+1,1))); ms.append(c)
    return join(ms)
def smooth_path(pts,n):
    """Catmull-Rom through the points, evenly spaced"""
    P=np.asarray(pts,float); P=np.r_[[2*P[0]-P[1]],P,[2*P[-1]-P[-2]]]; o=[]
    for i in range(1,len(P)-2):
        for t in np.linspace(0,1,40,endpoint=False): a,b,c,d=P[i-1:i+3]; o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    o=np.array(o+[P[-2]]); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(o,axis=0),axis=1))]; q=np.linspace(0,s[-1],n); return np.stack([np.interp(q,s,o[:,i]) for i in range(3)],-1)
# ---------- glTF ----------
C=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)   # Blender -> glTF
def quat(R):
    R=np.asarray(R,float); t=np.trace(R)
    if t>0: s=2*np.sqrt(t+1); q=[(R[2,1]-R[1,2])/s,(R[0,2]-R[2,0])/s,(R[1,0]-R[0,1])/s,s/4]
    else:
        i=int(np.argmax(np.diag(R))); j,k=(i+1)%3,(i+2)%3; s=2*np.sqrt(max(1e-12,1+R[i,i]-R[j,j]-R[k,k])); q=[0]*4; q[i]=s/4; q[3]=(R[k,j]-R[j,k])/s; q[j]=(R[j,i]+R[i,j])/s; q[k]=(R[k,i]+R[i,k])/s
    q=np.array(q); return q/np.linalg.norm(q)
class Glb:
    def __init__(s): s.b=bytearray(); s.d=dict(asset=dict(version='2.0',generator='props build'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],textures=[],images=[],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],accessors=[],bufferViews=[],buffers=[{}],animations=[],skins=[]); s.ext=set(); s.mats={}; s.mc={}
    def view(s,data,target=None):
        while len(s.b)%4: s.b.append(0)
        v=dict(buffer=0,byteOffset=len(s.b),byteLength=len(data)); 
        if target: v['target']=target
        s.b+=data; s.d['bufferViews'].append(v); return len(s.d['bufferViews'])-1
    def acc(s,a,target=None,norm=False):
        a=np.ascontiguousarray(a); ty={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}[1 if a.ndim==1 else a.shape[1]]; ct={'f4':5126,'u4':5125,'u2':5123,'i2':5122,'u1':5121}[a.dtype.str[1:]]
        x=dict(bufferView=s.view(a.tobytes(),target),componentType=ct,count=len(a),type=ty); 
        if a.dtype==F: x['min']=np.atleast_1d(a.min(0)).tolist(); x['max']=np.atleast_1d(a.max(0)).tolist()
        if norm: x['normalized']=True
        s.d['accessors'].append(x); return len(s.d['accessors'])-1
    def tex(s,im,q=86,lossless=False):
        if isinstance(im,int): return im
        f=io.BytesIO(); im.save(f,'WEBP',quality=q,alpha_quality=35,method=6 if max(im.size)<=2048 else 4,lossless=lossless); s.d['images'].append(dict(bufferView=s.view(f.getvalue()),mimeType='image/webp')); s.d['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(s.d['images'])-1)))); s.ext.add('EXT_texture_webp'); return len(s.d['textures'])-1
    def material(s,name,base=None,color=(1,1,1),nrm=None,nscale=1,mr=None,rough=1,metal=0,emis=None,ecol=None,estr=None,double=False,q=(84,86,80),alpha=None,ext=None,half=()):
        if 'mr' in half: mr=mr.resize((mr.width//2,mr.height//2),Image.BOX)
        if 'nrm' in half: nrm=nrm.resize((nrm.width//2,nrm.height//2),Image.BOX)
        if 'base' in half: base=base.resize((base.width//2,base.height//2),Image.BOX)
        if 'base34' in half: base=base.resize((base.width*3//4,base.height*3//4),Image.LANCZOS)
        if 'nrm34' in half: nrm=nrm.resize((nrm.width*3//4,nrm.height*3//4),Image.LANCZOS)
        if name in s.mats: return s.mats[name]
        p=dict(baseColorFactor=[*map(float,color),1] if len(color)==3 else [*map(float,color)],roughnessFactor=float(rough),metallicFactor=float(metal)); m=dict(name=name,pbrMetallicRoughness=p)
        if base is not None: p['baseColorTexture']=dict(index=s.tex(base,q[0]))
        if mr is not None: i=s.tex(mr,q[2]); p['metallicRoughnessTexture']=dict(index=i); m['occlusionTexture']=dict(index=i); p['metallicFactor']=float(metal or 1)
        if nrm is not None: m['normalTexture']=dict(index=s.tex(nrm,q[1]),scale=float(nscale))
        if emis is not None: m['emissiveTexture']=dict(index=s.tex(emis,88))
        if ecol is not None: m['emissiveFactor']=[*map(float,ecol)]
        if estr: m['extensions']=dict(KHR_materials_emissive_strength=dict(emissiveStrength=float(estr))); s.ext.add('KHR_materials_emissive_strength')
        if ext: m.setdefault('extensions',{}).update(ext); s.ext.update(ext)
        if double: m['doubleSided']=True
        if alpha: m.update(alpha)
        s.d['materials'].append(m); s.mats[name]=len(s.d['materials'])-1; return s.mats[name]
    def mesh(s,name,prims):
        """prims = [(Mesh, material index)]"""
        if name in s.mc: return s.mc[name]
        P=[]; mn=[]
        for m,mat in prims:
            if m.n is None: m.normals()
            gr=32768. if m.J is not None else 131072.; at=dict(POSITION=s.acc((np.round(m.v@C.T*gr)/gr).astype(F),34962),NORMAL=s.acc((m.n@C.T).astype(F),34962),TEXCOORD_0=s.acc(m.uv.astype(F),34962))
            if getattr(m,'c',None) is not None: at['COLOR_0']=s.acc(np.clip(m.c,0,1).astype(F),34962)
            if m.J is not None: at['JOINTS_0']=s.acc(m.J.astype(np.uint16 if m.J.max()>255 else np.uint8),34962); at['WEIGHTS_0']=s.acc(np.clip(m.Wt.astype(F),0,1),34962)
            p=dict(attributes=at,indices=s.acc(m.t.astype(np.uint32).ravel() if len(m.v)>65535 else m.t.astype(np.uint16).ravel(),34963),material=mat)
            if m.morph: mn=list(m.morph); gm=8192. if m.J is not None else gr; p['targets']=[dict(POSITION=s.acc((np.round(d@C.T*gm)/gm).astype(F))) for d in m.morph.values()]
            if m.morph and getattr(m,'morphn',None):
                for q_,d in zip(p['targets'],m.morphn.values()): q_['NORMAL']=s.acc((np.round(d@C.T*127)/127).astype(F))
            P.append(p)
        x=dict(name=name,primitives=P)
        if mn: x['extras']=dict(targetNames=mn); x['weights']=[0]*len(mn)
        s.d['meshes'].append(x); s.mc[name]=len(s.d['meshes'])-1; return s.mc[name]
    def node(s,name,mesh=None,T=None,R=None,parent=None,skin=None):
        n=dict(name=name)
        if mesh is not None: n['mesh']=mesh
        if T is not None: n['translation']=(C@np.asarray(T,float)).tolist()
        if R is not None: n['rotation']=quat(C@np.asarray(R,float)@C.T).tolist()
        if skin is not None: n['skin']=skin
        s.d['nodes'].append(n); i=len(s.d['nodes'])-1
        if parent is None: s.d['scenes'][0]['nodes'].append(i)
        else: s.d['nodes'][parent].setdefault('children',[]).append(i)
        return i
    def save(s,path):
        d={k:v for k,v in s.d.items() if v!=[]}; d['extensionsUsed']=sorted(s.ext); r=[e for e in s.ext if e=='EXT_texture_webp']
        if r: d['extensionsRequired']=r
        while len(s.b)%4: s.b.append(0)
        d['buffers']=[dict(byteLength=len(s.b))]; j=json.dumps(d,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
        open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(s.b))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(s.b),0x004E4942)+bytes(s.b)); print(path,round(os.path.getsize(path)/1e6,2),'MB')
