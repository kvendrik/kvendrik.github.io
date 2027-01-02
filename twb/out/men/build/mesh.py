"""charts -> low meshes with a normal map each, packed into atlases"""
from rig import *;import pickle
def field(c):
    """smooth normals the vertices get, and the relief left over for the normal map (green = up in the picture)"""
    if hasattr(c,'nm'):return c
    f=(lambda A,k:blur(A,k)) if c.per else (lambda A,k:cv2.GaussianBlur(A.astype(np.float32),(0,0),k,borderType=cv2.BORDER_REPLICATE))
    dv=lambda A:np.gradient(A,axis=0);du=lambda A:((np.roll(A,-1,1)-np.roll(A,1,1))/2 if c.per else np.gradient(A,axis=1))
    D=c.D.astype(np.float32);P1=warp(c.P+c.N*D[...,None]);P0=warp(c.P+c.N*f(D,c.__dict__.get('soft',9.))[...,None]);n1=np.cross(dv(P1),du(P1));n1=nrm(n1);Ns=nrm(np.cross(dv(P0),du(P0)));Ns=nrm(f(Ns.astype(np.float32),5.))
    T=du(P0);Bt=dv(P0);T=nrm(T-Ns*(T*Ns).sum(-1,keepdims=True));Bt=nrm(Bt-Ns*(Bt*Ns).sum(-1,keepdims=True));n=np.stack([(n1*T).sum(-1),-(n1*Bt).sum(-1),np.maximum((n1*Ns).sum(-1),.3)],-1)
    # weave and seams out of the picture
    l=(c.C@np.array([.3,.59,.11])).astype(np.float32);h=(l-f(l,2.2))*c.__dict__.get('fine',5.);n[...,0]-=du(h);n[...,1]+=dv(h);c.nm=nrm(n).astype(np.float32);c.Ns=Ns.astype(np.float32);c.P1=P1;c.P0=P0;c.B0=warp(c.P)
    cav=np.clip(1+(D-f(D,10))*.10,.45,1.);c.ao=cv2.GaussianBlur(cav.astype(np.float32),(0,0),1.);return c
def cm(c,s,w,cut=0,wall=0.,lip=None,top=None,rows=None,shrink=None,name=None,axis=(0,1,0),wdir=None,morph=None,sharp=None):
    """c chart, s grid step (rows, columns), w weights from places on the base (n,3)->(n,bones). cut: use the outline phi. wall: edge thickness in metres. lip=(in,up): hem turned in at the bottom; top the same at the top"""
    field(c);h,W0=c.shape;sv,su=s if isinstance(s,tuple) else (s,s);r0,r1=(rows[0],rows[-1]) if rows is not None else (0,h-1);js=np.unique(np.round(np.linspace(r0,r1,max(2,int(round((r1-r0)/sv))+1))).astype(int)) if len(rows or (0,1))==2 else np.asarray(rows);k=max(3,int(round(W0/su)));ii=np.round(np.linspace(0,W0 if c.per else W0-1,k+1)).astype(int);ic=ii%W0 if c.per else ii
    # half way between detailed and smooth: the coarse net must not catch single creases
    S=(c.P1+c.P0)/2 if sharp is None else warp(c.P+c.N*(blur if c.per else lambda A,k:cv2.GaussianBlur(A,(0,0),k))(c.D.astype(np.float32),sharp)[...,None]);P=S[js][:,ic];N=c.Ns[js][:,ic];B0=c.B0[js][:,ic];U=np.stack(np.broadcast_arrays((ii[None]+(0. if c.per else .5))/W0,(js[:,None]+.5)/h),-1);vc=np.ones(P.shape[:2]+(3,));vc*=1.
    MP=MN=None
    if morph:
        import drape;D_=drape.load(morph[0])
        if D_:MP,MN=drape.at(D_,c,js,ic,W0)
    if shrink is not None:P=P-N*np.asarray(shrink(B0.reshape(-1,3))).reshape(B0.shape[:2])[...,None]
    def add(j,inn,up,sgn):
        nonlocal P,N,B0,U,vc,MP,MN
        if MP is not None:MP,MN=((np.concatenate([A,A[-1:],A[-1:]]) if sgn>0 else np.concatenate([A[:1],A[:1],A])) for A in(MP,MN))
        e=P[j];n=N[j]*[1,.0,1];n=nrm(n);ax=nrm(np.asarray(axis,float));jj=np.clip(js[j]-sgn*np.array([3,int(up*699/.72*.6)]),0,h-1);R=[];
        a=e-n*inn-ax*.003*sgn;b=a-n*inn*.6+ax*up*sgn;Pn=np.stack([a,b]);Nn=np.stack([nrm(np.array([0,-1.*sgn,0])+n*.2),-n]);Un=np.stack([np.stack([U[j][:,0],np.full(len(e),(q+.5)/h)],-1) for q in jj]);V=np.stack([np.full((len(e),3),.45),np.full((len(e),3),.12)]);Bn=np.stack([B0[j],B0[j]+np.array([0,up*sgn,0])])
        if sgn>0:P,N,U,vc,B0=(np.concatenate([x,y]) for x,y in((P,Pn),(N,Nn),(U,Un),(vc,V),(B0,Bn)))
        else:P,N,U,vc,B0=(np.concatenate([y[::-1],x]) for x,y in((P,Pn),(N,Nn),(U,Un),(vc,V),(B0,Bn)))
    if lip:add(-1,*lip,1)
    if top:add(0,*top,-1)
    a,b=P.shape[:2];i=np.arange(a*b).reshape(a,b);F=np.concatenate([np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)]);d=dict(P=P.reshape(-1,3),N=N.reshape(-1,3),U=U.reshape(-1,2),vc=vc.reshape(-1,3),B0=B0.reshape(-1,3),F=F)
    if MP is not None:d['MP_'+morph[1]]=MP.reshape(-1,3).astype(float);d['MN_'+morph[1]]=MN.reshape(-1,3).astype(float)
    if cut:
        ph=c.phi[js][:,ic].reshape(-1).astype(float);d,e=clip(d,ph);m=len(d['P'])
        if wall and len(e):
            v,inv=np.unique(e,return_inverse=True);inv=inv.reshape(-1,2);q={k:x[v] for k,x in d.items() if k!='F'};a2={k:x.copy() for k,x in q.items()};out=nrm(np.cross(np.eye(3)[0],np.eye(3)[1]))
            # the edge gets corners of its own, looking sideways
            en=np.zeros((len(v),3));t=d['P'][e[:,1]]-d['P'][e[:,0]];sn=np.cross(t,d['N'][e[:,0]]);np.add.at(en,inv[:,0],sn);np.add.at(en,inv[:,1],sn);en=nrm(en);q['N']=nrm(en*.8+q['N']*.4);q['vc']=q['vc']*.8;a2['N']=en;a2['P']=a2['P']-(q0(d['N'][v]) if wdir is None else wdir(d['P'][v]))*wall;a2['vc']=a2['vc']*.30;n=len(v)
            F2=np.r_[np.c_[inv[:,1]+m,inv[:,0]+m,inv[:,0]+m+n],np.c_[inv[:,1]+m,inv[:,0]+m+n,inv[:,1]+m+n]];d={**{k:np.concatenate([d[k],q[k],a2[k]]) for k in d if k!='F'},'F':np.r_[d['F'],F2]}
            g=np.cross(d['P'][F2[:,1]]-d['P'][F2[:,0]],d['P'][F2[:,2]]-d['P'][F2[:,0]]);
            if (g*d['N'][F2[:,0]]).sum()<0:d['F'][-len(F2):]=F2[:,::-1]
        d=tidy(d)
    # faces must look the way the normals do
    g=np.cross(d['P'][d['F'][:,1]]-d['P'][d['F'][:,0]],d['P'][d['F'][:,2]]-d['P'][d['F'][:,0]]);ar=np.linalg.norm(g,axis=1);d['F']=d['F'][ar>1e-10]
    d['W']=w(d['B0']);d['tex']=name;return d
q0=lambda n:n
def lining(c,s,w,off=.009,name=None,rows=None,dark=.22,top=0.):
    """inner side of an open piece (hood): turned round, dark; joined to the rim"""
    field(c);h,W0=c.shape;d=cm(c,s,w,name=name,rows=rows);n=len(d['P']);sm_=dict(d);P=d['P']-d['N']*(off+top*sm((d['P'][:,1:2]-d['P'][:,1].max()+.10)/.05));r0,r1=(rows[0],rows[-1]) if rows is not None else (0,h-1);js=np.unique(np.round(np.linspace(r0,r1,max(2,int(round((r1-r0)/(s if not isinstance(s,tuple) else s[0])))+1))).astype(int)) if len(rows or (0,1))==2 else np.asarray(rows);a=len(js);b=n//a;i=np.arange(n).reshape(a,b)
    o=dict(P=np.r_[P,d['P'][i[:,0]],d['P'][i[:,-1]],P[i[:,0]],P[i[:,-1]]],N=np.r_[-d['N'],d['N'][i[:,0]],d['N'][i[:,-1]],-d['N'][i[:,0]]*.2,-d['N'][i[:,-1]]*.2]);ix=lambda A:np.r_[A,A[i[:,0]],A[i[:,-1]],A[i[:,0]],A[i[:,-1]]]
    shut=np.linalg.norm(d['P'][i[:,0]]-d['P'][i[:,-1]],axis=1)<.016;mid=(P[i[:,0]]+P[i[:,-1]])/2;o['P'][i[shut,0]]=mid[shut];o['P'][i[shut,-1]]=mid[shut];o['N'][i[shut,0]]=o['N'][i[shut,-1]]=nrm(-(d['N'][i[shut,0]]+d['N'][i[shut,-1]]))
    # the two rims look forwards
    for q,j in((n,0),(n+a,-1)):
        side=nrm(d['P'][i[:,j]]-d['P'][i[:,1 if j==0 else -2]]);o['N'][q:q+a]=nrm(side+d['N'][i[:,j]]*.6);o['N'][q+2*a:q+3*a]=nrm(side-d['N'][i[:,j]]*.5)
    for k in('U','B0','W'):o[k]=ix(d[k])
    v=np.full((n,3),dark);v[i[:,0]]=v[i[:,-1]]=.55;v[i[:,1]]=v[i[:,-2]]=.38;o['vc']=np.r_[v,np.full((2*a,3),.95),np.full((2*a,3),.6)];F=[d['F'][:,::-1]]
    for q,rev in((n,0),(n+a,1)):
        A=np.arange(a-1);A=A[~(shut[:-1]&shut[1:])];f=np.r_[np.c_[q+A,q+2*a+A,q+2*a+A+1],np.c_[q+A,q+2*a+A+1,q+A+1]];F.append(f[:,::-1] if rev else f)
    o['F']=np.concatenate(F);g=np.cross(o['P'][o['F'][:,1]]-o['P'][o['F'][:,0]],o['P'][o['F'][:,2]]-o['P'][o['F'][:,0]]);bad=(g*o['N'][o['F'][:,0]]).sum(1)<0;k=np.arange(len(g))>=len(d['F']);o['F'][bad&k]=o['F'][bad&k][:,::-1];o['F']=o['F'][np.linalg.norm(g,axis=1)>1e-11];o['tex']=name;return o
def ceiling(c,s,w,off=.016,name=None,rows=None,dark=.2):
    """inner side of a part that is closed all round (top of the hood)"""
    d=cm(c,s,w,name=name,rows=rows);d['P']=d['P']-d['N']*off;d['N']=-d['N'];d['F']=d['F'][:,::-1];d['vc']=np.full_like(d['vc'],dark);return d
def tuck(d,h,gap=.0035,reach=.045,skip=None):
    """lining stays under the outer cloth: points that came out through it go back inside; what still shows outside is left away"""
    from embreex import rtcore_scene as rs;from embreex.mesh_construction import TriangleMesh
    s=rs.EmbreeScene();TriangleMesh(s,h['P'][h['F']].astype(np.float32));out=-d['N'];c=np.array([0,h['P'][:,1].max()-.13,.02]);P=d['P'];n=len(P) if skip is None else skip
    def cut(X):
        v=X-c;L=np.linalg.norm(v,axis=1);u=v/L[:,None];t=s.run(np.tile(c,(len(X),1)).astype(np.float32),u.astype(np.float32),query='DISTANCE');return u,L,np.where(t>1e5,9.,t)
    up=P[:n,1]>c[1];u,L,t=cut(P[:n]);over=up&(L>t-gap);P=P.copy();P[:n][over]=(c+u*(t-gap)[:,None])[over];d['P']=P
    F=d['F'];X=P[F];keep=np.ones(len(F),bool);top=(X[:,:,1]>c[1]).all(1)&(F<n).all(1)
    for w in((1/3,1/3,1/3),(.5,.5,0),(.5,0,.5),(0,.5,.5)):
        m=(X*np.array(w)[None,:,None]).sum(1);u,L,t=cut(m);keep&=~(top&(L>t+.0002)&(t<9))
    print('  lining: tucked',int(over.sum()),'left away',int((~keep).sum()));d['F']=F[keep];return d
def simple(d,n,err=.05,w=None,flags=()):
    """fewer triangles, same vertices; result is kept in the work folder"""
    import json,subprocess,hashlib;q=dict(P=np.round(d['P'],6).ravel().tolist(),N=np.round(d['N'],4).ravel().tolist(),U=np.round(d['U'],5).ravel().tolist(),F=np.asarray(d['F']).ravel().tolist(),n=int(n),err=err,flags=list(flags),**(dict(w=list(w)) if w else {}));t=json.dumps(q);f=os.path.join(W if isinstance(W,str) else '/tmp','simple_'+hashlib.md5(t.encode()).hexdigest()[:12]+'.json')
    if not os.path.exists(f):open(f+'.in','w').write(t);r=subprocess.run(['node',os.path.dirname(os.path.abspath(__file__))+'/simplify.mjs',f+'.in'],capture_output=True,text=True);assert r.returncode==0,r.stderr[-800:];open(f,'w').write(r.stdout);os.remove(f+'.in')
    o=json.load(open(f));d=dict(d);d['F']=np.array(o['F']).reshape(-1,3);return tidy(d)
def mirror(d,swap=True):
    d=dict(d);d['P']=d['P']*[-1,1,1];d['N']=d['N']*[-1,1,1];d['B0']=d.get('B0',d['P'])*[1,1,1];d['F']=d['F'][:,::-1];W=np.zeros_like(d['W'])
    for n,i in B.items():
        m=n[:-2]+'_l' if n.endswith('_r') else n[:-2]+'_r' if n.endswith('_l') else n;W[:,B[m]]=d['W'][:,i]
    d['W']=W
    for k in [k for k in d if k[:3] in('MP_','MN_')]:
        v=d.pop(k)*[-1,1,1];d['m'+k[:-1]+{'R':'L','L':'R'}.get(k[-1],k[-1])]=v
    for k in [k for k in d if k[0]=='m' and k[1:4] in('MP_','MN_')]:d[k[1:]]=d.pop(k)
    return d
class Atlas:
    def __init__(s,size):s.size=size;s.items={}
    def add(s,name,col,nor,orm,scale=1.,per=False):s.items[name]=(col,nor,orm,scale,per)
    def pack(s,pad=6):
        import rectpack
        H,Q=s.size if isinstance(s.size,tuple) else (s.size,s.size);lo,hi=.2,1.6;best=None
        for _ in range(18):
            k=(lo+hi)/2;p=rectpack.newPacker(rotation=False,sort_algo=rectpack.SORT_LSIDE);p.add_bin(Q,H)
            for n,(c,_,_,z,_) in s.items.items():p.add_rect(int(np.ceil(c.shape[1]*z*k))+2*pad,int(np.ceil(c.shape[0]*z*k))+2*pad,n)
            p.pack()
            if len(p.rect_list())==len(s.items):best=(k,p.rect_list());lo=k
            else:hi=k
        k,R=best;s.k=k;A=[np.zeros((H,Q,3),np.float32) for _ in range(3)];A[1][:]=[.5,.5,1];A[2][:]=[1,.9,0];s.box={};used=0
        for _,x,y,w,h,n in R:
            c=s.items[n];w0,h0=w-2*pad,h-2*pad;used+=w*h
            for a,t in zip(A,c[:3]):
                f=cv2.INTER_AREA if c[3]*k<1 else cv2.INTER_CUBIC;t=cv2.resize(t.astype(np.float32),(w0,h0),interpolation=f);t=cv2.copyMakeBorder(t,pad,pad,0,0,cv2.BORDER_REPLICATE);t=cv2.copyMakeBorder(t,0,0,pad,pad,cv2.BORDER_WRAP if c[4] else cv2.BORDER_REPLICATE);a[y:y+h,x:x+w]=t
            s.box[n]=(x+pad,y+pad,w0,h0)
        n=A[1]*2-1;A[1]=nrm(np.where(np.abs(n).sum(-1,keepdims=True)<1e-6,[0,0,1],n))*.5+.5;print('atlas',(H,Q),'scale %.2f'%k,'filled %.0f%%'%(100*used/H/Q),{n:round(k*c[3],2) for n,c in s.items.items()});s.img=[np.clip(a,0,1) for a in A];return s
    def uv(s,name,U):
        x,y,w,h=s.box[name];H,Q=s.img[0].shape[:2];return np.stack([(x+U[:,0]*w)/Q,(y+U[:,1]*h)/H],-1)
