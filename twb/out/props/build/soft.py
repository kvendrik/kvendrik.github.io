"""soft.py out.jpg views.json a.glb[,b.glb] [WxH] : quick pictures without a browser and without waiting (numpy, one core, some seconds each): true form, pictures, bones, clip; simple light (low sun from the right front, blue sky). For fitting and comparing; the look is judged in the real page.
views as for look.mjs: {only,hide,t,cam,to,fov,floor}. files: unpacked glb (work/props_raw.glb, work/lt.glb)"""
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from light import *
SUN=np.array([.62,.42,-.66]); SUN=SUN/np.linalg.norm(SUN); lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
class Scene:
    def __init__(s,p): s.f=File(p); s.d=s.f.d; s.tex={}
    def pic(s,t):
        if t not in s.tex: im=s.f.image(t); s.tex[t]=np.asarray(im.convert('RGBA' if im.mode in('RGBA','LA','P') else 'RGB'),F)/255
        return s.tex[t]
    def at(s,t,place={},morph={}):
        """[(positions, normals, uv, triangles, material, colour, names)]"""
        d,f=s.d,s.f; N=d['nodes']; par={c:i for i,n in enumerate(N) for c in n.get('children',[])}; T={i:np.array(n.get('translation',[0,0,0]),float) for i,n in enumerate(N)}; R={i:np.array(n.get('rotation',[0,0,0,1]),float) for i,n in enumerate(N)}; Sc={i:np.array(n.get('scale',[1,1,1]),float) for i,n in enumerate(N)}; w={i:np.full(9,morph[n['name']]) for i,n in enumerate(N) if n.get('name') in morph}
        for an in d.get('animations',[]):
            for c in an['channels']:
                q=an['samplers'][c['sampler']]; ti=f.val(q['input'])[:,0]; o=f.val(q['output']); n=c['target']['node']; p=c['target']['path']; i=int(np.clip(np.searchsorted(ti,t,'right')-1,0,len(ti)-1)); j=min(i+1,len(ti)-1); a=0 if j==i else np.clip((t-ti[i])/(ti[j]-ti[i]),0,1)
                if p=='weights': k=len(o)//len(ti); w[n]=o[i*k:i*k+k,0]*(1-a)+o[j*k:j*k+k,0]*a
                else: (T if p=='translation' else R if p=='rotation' else Sc)[n]=o[i]*(1-a)+(o[j] if p!='rotation' or (o[i]*o[j]).sum()>=0 else -o[j])*a
        memo={}
        def W(i):
            if i not in memo:
                x,y,z,u=R[i]/np.linalg.norm(R[i]); M=np.eye(4); M[:3,:3]=np.array([[1-2*(y*y+z*z),2*(x*y-z*u),2*(x*z+y*u)],[2*(x*y+z*u),1-2*(x*x+z*z),2*(y*z-x*u)],[2*(x*z-y*u),2*(y*z+x*u),1-2*(x*x+y*y)]])*Sc[i]; M[:3,3]=T[i]; memo[i]=place.get(N[i].get('name'),np.eye(4))@M if i not in par else W(par[i])@M
            return memo[i]
        out=[]
        for i,n in enumerate(N):
            if 'mesh' not in n: continue
            names=[]; j=i
            while True:
                names.append(N[j]['name'])
                if j not in par: break
                j=par[j]
            for p in d['meshes'][n['mesh']]['primitives']:
                a=p['attributes']; P=f.val(a['POSITION']); Nn=f.val(a['NORMAL']); uv=f.val(a['TEXCOORD_0']); 
                for k,g in enumerate(p.get('targets',[])):
                    if i in w and abs(w[i][k])>1e-6: P=P+w[i][k]*f.val(g['POSITION']); Nn=Nn+(w[i][k]*f.val(g['NORMAL']) if 'NORMAL' in g else 0)
                if 'skin' in n: sk=d['skins'][n['skin']]; ib=f.val(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); M=np.array([W(q) for q in sk['joints']])@ib; J=f.acc(a['JOINTS_0']).astype(int); wt=f.val(a['WEIGHTS_0']); wt=wt/np.maximum(wt.sum(1,keepdims=True),1e-9); MM=(M[J]*wt[...,None,None]).sum(1); P=np.einsum('nij,nj->ni',MM,np.c_[P,np.ones(len(P))])[:,:3]; Nn=np.einsum('nij,nj->ni',MM[:,:3,:3],Nn)
                else: M=W(i); P=P@M[:3,:3].T+M[:3,3]; Nn=Nn@M[:3,:3].T
                out.append((P,Nn/np.maximum(np.linalg.norm(Nn,axis=1,keepdims=True),1e-9),uv,f.acc(p['indices']).astype(int).reshape(-1,3),d['materials'][p['material']],f.val(a['COLOR_0']) if 'COLOR_0' in a else None,names))
        return out
def zraster(xy,z,tri,w,h):
    ID=np.full(h*w,-1,np.int32); ZB=np.full(h*w,np.inf); L1=np.zeros(h*w,F); L2=np.zeros(h*w,F); p=xy[tri]; q=z[tri]; ok=(q>.003).all(1); lo=np.maximum(np.ceil(p.min(1)-.5).astype(int),0); hi=np.minimum(np.floor(p.max(1)+.5).astype(int),[w-1,h-1]); sz=hi-lo+1; ok&=(sz>0).all(1); a,b,c=p[:,0],p[:,1],p[:,2]; dt=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]); ok&=np.abs(dt)>1e-9; kx=np.ceil(np.log2(np.maximum(sz[:,0],1))).astype(int); ky=np.ceil(np.log2(np.maximum(sz[:,1],1))).astype(int)
    for key in np.unique(np.c_[kx,ky][ok],axis=0):
        k=np.flatnonzero(ok&(kx==key[0])&(ky==key[1])); W_,H_=1<<key[0],1<<key[1]; st=max(1,int(3e6/(W_*H_)))
        for s in range(0,len(k),st):
            t=k[s:s+st]; x=np.broadcast_to(lo[t,0][:,None,None]+np.arange(W_)[None,None],(len(t),H_,W_)); y=np.broadcast_to(lo[t,1][:,None,None]+np.arange(H_)[None,:,None],(len(t),H_,W_)); A,B,C_=(v[t][:,None,None] for v in (a,b,c)); d=dt[t][:,None,None]; l1=((x-A[...,0])*(C_[...,1]-A[...,1])-(y-A[...,1])*(C_[...,0]-A[...,0]))/d; l2=((B[...,0]-A[...,0])*(y-A[...,1])-(B[...,1]-A[...,1])*(x-A[...,0]))/d; l0=1-l1-l2; g=(l0>=-1e-5)&(l1>=-1e-5)&(l2>=-1e-5)&(x<w)&(y<h)
            iz=l0/q[t,0][:,None,None]+l1/q[t,1][:,None,None]+l2/q[t,2][:,None,None]; i=np.nonzero(g)
            if not len(i[0]): continue
            Zz=1/iz[i]; px=y[i]*w+x[i]; o=np.lexsort((Zz,px)); px,Zz=px[o],Zz[o]; f1=np.r_[True,px[1:]!=px[:-1]]; o=o[f1]; px=px[f1]; Zz=Zz[f1]; m=Zz<ZB[px]; o=o[m]; px=px[m]; ZB[px]=Zz[m]; j=tuple(v[o] for v in i); ID[px]=t[j[0]]; L1[px]=(l1[j]/q[t[j[0]],1]*Zz[m]); L2[px]=(l2[j]/q[t[j[0]],2]*Zz[m])
    return ID,ZB,L1,L2
def tap(im,uv):
    h,w=im.shape[:2]; x=uv[:,0]*w-.5; y=uv[:,1]*h-.5; x0=np.floor(x).astype(int); y0=np.floor(y).astype(int); fx=(x-x0)[:,None]; fy=(y-y0)[:,None]; g=lambda j,i:im[j%h,i%w]; return (g(y0,x0)*(1-fx)+g(y0,x0+1)*fx)*(1-fy)+(g(y0+1,x0)*(1-fx)+g(y0+1,x0+1)*fx)*fy
def picture(sc,v,w,h,ss=2):
    w*=ss; h*=ss; Zs=np.load(__file__.rsplit('/',1)[0]+'/snow.npz') if 'world' in v else {}; pl={} if 'world' not in v else dict(roll=Zs['ROLL'],radio=Zs['R%d'%v['world']]); I=sc.at(v.get('t',2.2),pl,v.get('morph',{})); on=lambda nm:(not v.get('only') or any(q in v['only'] for q in nm)) and not any(q in v.get('hide',[]) for q in nm); I=[q for q in I if on(q[6])]; e=np.array(v['cam'],float); fw=np.array(v['to'],float)-e; fw/=np.linalg.norm(fw); r=np.cross(fw,[0,1.,0]); r/=np.linalg.norm(r); u=np.cross(r,fw); fl=h/2/np.tan(np.radians(v.get('fov',30))/2)
    def lit(P,N,al,ro,me,ao,sh,eye):
        V=eye-P; V/=np.linalg.norm(V,axis=1,keepdims=True); nl=np.clip(N@SUN,0,1)[:,None]*sh; up=(N[:,1:2]*.5+.5); sky=np.array([.42,.53,.74])*(.35+.65*up); H=V+SUN; H/=np.linalg.norm(H,axis=1,keepdims=True); nh=np.clip((N*H).sum(1),0,1)[:,None]; a2=np.maximum(ro,.06)**4; D=a2/(np.pi*(nh*nh*(a2-1)+1)**2); nv=np.clip((N*V).sum(1),.02,1)[:,None]; f0=.04*(1-me)+al*me; fr=f0+(1-f0)*(1-np.clip((V*H).sum(1),0,1)[:,None])**5; Rf=2*(N*V).sum(1)[:,None]*N-V; env=np.array([.40,.50,.70])*(.25+.75*sm(-.25,.6,Rf[:,1:2]))+np.array([.9,.6,.35])*np.clip(Rf@SUN,0,1)[:,None]**(2/np.maximum(ro**2,.02))*.8; F2=f0+(np.maximum(1-ro,f0)-f0)*(1-nv)**5; return (al*(1-me)*(sky*ao+np.array([1.55,1.05,.66])*nl/1.6)+fr*np.minimum(D,40)*.25/np.maximum(nv,.25)*nl*np.array([1.5,1.0,.65])+env*F2*ao*.9)
    # one shadow picture from the sun
    q=I+([] if 'floor' not in v else []); sx=np.cross(SUN,[0,1.,0]); sx/=np.linalg.norm(sx); sy=np.cross(sx,SUN); c0=np.array(v['to'],float); k=v.get('k',.7); SN=1100; SD=np.full(SN*SN,np.inf); pr=lambda P:(np.stack([((P-c0)@sx/k*.5+.5)*SN-.5,((P-c0)@sy/k*.5+.5)*SN-.5],1),5-(P-c0)@SUN)
    for P,N,uv,t,m,c,nm in I:
        if m.get('alphaMode')=='BLEND': continue
        xy,zz=pr(P); _,zb,_,_=zraster(xy,zz,t,SN,SN); SD=np.minimum(SD,zb)
    def shade(P,N):
        xy,zz=pr(P+N*.0012); o=0
        for dx,dy in ((-.6,-.6),(.6,-.6),(0,0),(-.6,.6),(.6,.6)): i=np.clip(np.round(xy+[dx,dy]).astype(int),0,SN-1); o=o+(zz<SD[i[:,1]*SN+i[:,0]]+.0015)
        return (o/5)[:,None]
    img=np.zeros((h*w,3)); Z=np.full(h*w,np.inf); yy,xx=np.mgrid[0:h,0:w]; ray=fw+((xx.ravel()-w/2+.5)/fl)[:,None]*r+(-(yy.ravel()-h/2+.5)/fl)[:,None]*u; img[:]=np.array([.30,.36,.46])
    if 'floor' in v: t_=(v['floor']-e[1])/ray[:,1]; g=(ray[:,1]<0)&(t_<30); P=e+ray[g]*t_[g][:,None]; N=np.tile([0,1.,0],(len(P),1)); img[g]=lit(P,N,np.full((len(P),3),[.74,.79,.86]),np.full((len(P),1),.95),0*P[:,:1],1.,shade(P,N),e); Z[g]=t_[g]
    order=sorted(I,key=lambda q:(q[4].get('alphaMode')=='BLEND'))
    for P,N,uv,t,m,c,nm in order:
        d=P-e; z=d@fw; xy=np.stack([d@r/np.maximum(z,1e-6)*fl+w/2-.5,-(d@u)/np.maximum(z,1e-6)*fl+h/2-.5],1)
        if not m.get('doubleSided'): fn=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]); t=t[((P[t[:,0]]-e)*fn).sum(1)<0]
        if not len(t): continue
        ID,zb,l1,l2=zraster(xy,z,t,w,h); g=np.flatnonzero((ID>=0)&(zb<Z+(2e-4 if m.get('alphaMode')=='BLEND' else 0)))
        if not len(g): continue
        T=t[ID[g]]; b=np.stack([1-l1[g]-l2[g],l1[g],l2[g]],1)[...,None]; pp=(P[T]*b).sum(1); n=(N[T]*b).sum(1); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); U=(uv[T]*b).sum(1); pm=m['pbrMetallicRoughness']; al=np.tile(np.array(pm.get('baseColorFactor',[1,1,1,1])[:3],float),(len(g),1)); A=np.full((len(g),1),pm.get('baseColorFactor',[1,1,1,1])[3]); ro=np.full((len(g),1),pm.get('roughnessFactor',1.)); me=np.full((len(g),1),pm.get('metallicFactor',1.)); ao=1.
        if 'baseColorTexture' in pm: x=tap(sc.pic(pm['baseColorTexture']['index']),U); al*=lin(x[:,:3]); A=A*x[:,3:4] if x.shape[1]==4 else A
        if m['name'] in v.get('paint',{}): al=al*0+np.array(v['paint'][m['name']])
        if c is not None: x=(c[T]*b).sum(1); al*=x[:,:3]; A=A*x[:,3:4] if x.shape[1]==4 else A
        if 'metallicRoughnessTexture' in pm: x=tap(sc.pic(pm['metallicRoughnessTexture']['index']),U); ro=ro*x[:,1:2]; me=me*x[:,2:3]; ao=x[:,:1]
        if 'normalTexture' in m:
            TT,BB,_=frame(P,N,uv,t,ID[g],np.stack([1-l1[g]-l2[g],l1[g],l2[g]],1),slice(None)); x=tap(sc.pic(m['normalTexture']['index']),U)[:,:3]*2-1; sl=m['normalTexture'].get('scale',1.); n=TT*x[:,:1]*sl-BB*x[:,1:2]*sl+n*x[:,2:3]; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
        if m.get('doubleSided'): n=np.where((((e-pp)*n).sum(1)<0)[:,None],-n,n)
        col=lit(pp,n,al,ro,me,ao,shade(pp,n),e)
        if 'emissiveTexture' in m: col=col+lin(tap(sc.pic(m['emissiveTexture']['index']),U)[:,:3])*np.array(m.get('emissiveFactor',[1,1,1]))*m.get('extensions',{}).get('KHR_materials_emissive_strength',{}).get('emissiveStrength',1.)
        if m.get('alphaMode')=='BLEND': img[g]=img[g]*(1-A)+col*A
        else: img[g]=col; Z[g]=zb[g]
    x=1.25*img; x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14); x=srgb(np.clip(x,0,1)).reshape(h,w,3); return x.reshape(h//ss,ss,w//ss,ss,3).mean((1,3))
if __name__=='__main__':
    out,vf,ms=sys.argv[1:4]; w,h=map(int,(sys.argv[4] if len(sys.argv)>4 else '800x500').split('x')); V=json.load(open(vf)) if vf[-5:]=='.json' else json.loads(vf); M=[Scene(p) for p in ms.split(',')]; I=[im8(picture(s,v,w,h)) for v in V for s in M]; c=len(M) if len(M)>1 else min(2,len(V)); S=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))
    for i,x in enumerate(I): S.paste(x,((i%c)*w,(i//c)*h))
    S.save(out,quality=92); print(out,S.size)
