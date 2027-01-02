"""Version 7: everything into one light glb. python glb7.py out.glb [boot triangles] ; needs low7.npz (mesh7.py), t7_col/nor (paint7.py), boot_R/L.npz (boots.py), data/ground.npy (ground.mjs)."""
import numpy as np,sys,cv2,glb,json,os,base64,subprocess
from pattern import *; from body import *; from tex import field,TILE,UV1; import snowcloth as SC; from mesh7 import quads,cloth_
from scipy.ndimage import gaussian_filter,gaussian_filter1d,binary_dilation,minimum_filter; from scipy.spatial import cKDTree
T='../tmp/'; sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); gl=lambda v:np.stack([v[:,0],v[:,2],-v[:,1]],1)
x,N,I,JI,JG,nT=cloth_(); nr,nc=I.shape[1:]
J=['body','hipR','kneeRjoint','ankleR','hipL','kneeLjoint','ankleL','jacketJoint']; JP=np.array([PEL,HIP['R'],KNEE['R'],ANK['R'],HIP['L'],KNEE['L'],ANK['L'],PEL+[0,-.02,.185]]); PAR=[-1,0,1,2,0,4,5,0]
def legw(y,side):
    side=np.asarray(side); b=np.where(side==ord('R'),1,4); h=sst(.16,.34,y); k=sst(.60,.72,y); a=sst(1.14,1.24,y); j=np.stack([0*b,b,b+1,b+2],1).astype(np.uint8); return j,np.stack([1-h,h*(1-k),h*k*(1-a),h*k*a],1)
def simp(X,n_,uv,f,seen,err=.004,wn=.004,lock=None):
    b=lambda v,t:base64.b64encode(np.ascontiguousarray(v.astype(t)).tobytes()).decode(); json.dump(dict(x=b(X,'f4'),n=b(n_,'f4'),uv=b(uv if uv is not None else np.zeros((len(X),2)),'f4'),seen_v=b(np.zeros(len(X)),'u1'),f=b(f,'u4'),seen=seen,wn=wn,es=err),open(T+'s_in.json','w'))
    subprocess.run(['node','simp.mjs',T+'s_in.json',T+'s_out.json'],check=True,capture_output=True); return np.frombuffer(base64.b64decode(json.load(open(T+'s_out.json'))['f']),np.uint32).reshape(-1,3).astype(np.int64)
def only(f,*A): us,inv=np.unique(f,return_inverse=True); return [a[us] if a is not None else None for a in A]+[inv.reshape(-1,3)]
one=lambda n,b:(np.tile(np.array([[b,0,0,0]],np.uint8),(n,1)),np.tile([[1.,0,0,0]],(n,1)))
parts={};COL={}
L=np.load(T+'low7.npz'); j,w=legw(L['y'],L['sd']); parts['trousers']=[L['x'],L['n'],L['u'],j,w,L['f']]; X2=L['x']; P2=np.stack([L['u'][:,0],L['u'][:,1]],1)
# the weave tile needs its own coordinates in metres of the pattern
C=json.load(open(T+'charts.json')); ppm=np.array([c['ppm'] for c in C['charts']]+[2000.]); u1=L['u']*C['page']/ppm[L['ch']][:,None]/UV1; EXTRA={'trousers':u1}
# ---- jacket: he never sees it, it only closes the body above the trousers and throws a shadow
cut=int(.455/JLEN*(JG.shape[0]-1))//8*8+1; G=JG[:cut:8,::14]; X=x[G.ravel()];n_=N[G.ravel()]; c0=X.reshape(G.shape+(3,))[0].mean(0); top=X.reshape(G.shape+(3,))[0]; k=len(X); X=np.concatenate([X,c0+(top-c0)*.55+[0,0,.02],np.tile(c0+[0,0,.03],(G.shape[1],1))]); n_=np.concatenate([n_,np.tile([0,0,1.],(2*G.shape[1],1))]); ids=np.concatenate([np.arange(2*G.shape[1]).reshape(2,-1)[::-1]+k,np.arange(G.size).reshape(G.shape)]); yy_=np.concatenate([np.repeat(np.linspace(0,JLEN,JG.shape[0])[:cut:8],G.shape[1]),np.zeros(2*G.shape[1])]); cc=1-.9*sst(.30,.60,yy_); w=np.zeros((len(X),4));w[:,0]=1-cc;w[:,1]=cc; j=np.zeros((len(X),4),np.uint8);j[:,1]=7
cu=C['charts'][0]; uv=np.stack([(np.tile(np.r_[np.linspace(0,1,G.shape[1])],len(ids))*.8+.1)*cu['W']*.5+cu['ax'],(yy_/.56*.2+.05)*cu['H']+cu['ay']],1)/C['page']; parts['jacket']=[X,n_,uv,j,w,quads(ids,True)]; EXTRA['jacket']=uv*C['page']/cu['ppm']/UV1
# ---- boots
HID=None
def tuck(s,q):
    """the boot shaft stays inside the trouser leg: clamp it to just under the cloth above the hem"""
    global HID
    B=frame(ANK[s]-KNEE[s],KNEE[s]-HIP[s]); loc=lambda p:(p-ANK[s])@B; fr,bk=(0,1) if s=='R' else (2,3); rows=np.linspace(0,LEN,nr)>LEN-.24; C_=np.concatenate([x[I[k][rows]] for k in(fr,bk)],1); L_=loc(C_.reshape(-1,3)).reshape(C_.shape); v=loc(q); al=lambda p:np.arctan2(p[...,1],p[...,0])
    na=48; A=((al(L_)+np.pi)/(2*np.pi)*na).astype(int)%na; Lz=L_[...,2]; Rr=np.hypot(L_[...,0],L_[...,1]); zb=np.arange(-.30,.12,.008); zi=np.clip(((Lz+.30)/.008).astype(int),0,len(zb)-1); Tt=np.full((len(zb),na),9.); np.minimum.at(Tt,(zi.ravel(),A.ravel()),Rr.ravel())
    hemz=np.array([np.median(Lz[-1][A[-1]==k_]) if (A[-1]==k_).any() else np.nan for k_ in range(na)]); ok=~np.isnan(hemz); hemz=np.interp(np.arange(na),np.arange(na)[ok],hemz[ok],period=na)
    Tt=minimum_filter(Tt,(3,3),mode=('nearest','wrap')); Tt=np.where(Tt>8,.09,Tt); Tt=gaussian_filter(Tt,1,mode=('nearest','wrap')); a_=((al(v)+np.pi)/(2*np.pi)*na).astype(int)%na; z_=np.clip(((v[:,2]+.30)/.008).astype(int),0,len(zb)-1); lim=Tt[z_,a_]-.007
    depth=hemz[a_]-v[:,2]; r_=np.hypot(v[:,0],v[:,1]); t_=sst(-.012,.010,depth); new=np.where(r_>lim,r_*(1-t_)+np.maximum(lim,.012)*t_,r_); new=np.where(depth>.05,np.minimum(new,.030),new); v[:,:2]*=(new/np.maximum(r_,1e-6))[:,None]; HID=depth>.045; return v@B.T+ANK[s]
BT_=int(sys.argv[2]) if len(sys.argv)>2 else 9000; DUST={}; LA=[];mL=0
for i,s in enumerate('RL'):
    b=dict(np.load(T+f'boot_{s}.npz')); _,i1,w_=np.unique(np.c_[b['x'].round(6),b['uv'].round(5)],axis=0,return_index=True,return_inverse=True); w_=w_.ravel(); nn=np.zeros((len(i1),3)); np.add.at(nn,w_,b['n']); b['n']=nn/np.linalg.norm(nn,axis=1,keepdims=True); b['x'],b['uv'],b['dust'],b['f']=b['x'][i1],b['uv'][i1],b['dust'][i1],w_[b['f']]      # the scan has every point twice
    q=tuck(s,b['x']); f=b['f'][~HID[b['f']].all(1)]; f=f[~(q[f][:,:,2].max(1)<-.006)]      # what is deep in the snow under the sole is left out
    f=simp(q,b['n'],b['uv'],f,BT_,.02,.002); X,n_,uv,d,f=only(f,q,b['n'],b['uv'],b['dust'],f)[:5] if 0 else (lambda r:(r[0],r[1],r[2],r[3],r[4]))(only(f,q,b['n'],b['uv'],b['dust']))
    uv=np.stack([uv[:,0]*.5+.5*i,uv[:,1]],1); j,w=one(len(X),3 if s=='R' else 6); parts['boot'+s]=[X,n_,uv,j,w,f]; DUST[s]=d; print('boot',s,len(f),'triangles, lowest',X[:,2].min().round(4),'toe',X[:,1].max().round(3))
    q=tuck(s,b['lx'].copy()); f=b['lf'][~HID[b['lf']].any(1)]; f=f[np.linalg.norm(q-b['lx'],axis=1)[f].max(1)<.004]; f=simp(b['lx'],b['ln'],None,f,min(len(f),2200),.004,.0002); X,n_,c,f=only(f,b['lx'],b['ln'],b['lc']); j,w=one(len(X),3 if s=='R' else 6); LA.append([X,n_,j,w,f+mL,c,X]); mL+=len(X)
# ---- how much of the sky the trousers take from a point near them
vx=.010; lo_=np.array([-.8,-.4,-.03]); VT=np.zeros((160,150,66),bool); p_=np.concatenate([x[:nT],x[nT:]]); i_=((p_-lo_)/vx).astype(int); k_=((i_>=0)&(i_<VT.shape)).all(1); VT[tuple(i_[k_].T)]=True; ND=72; th_=(np.arange(ND)*2.39996)%(2*np.pi); z_=np.sqrt(1-(np.arange(ND)+.5)/ND); dirs=np.stack([np.sqrt(1-z_*z_)*np.cos(th_),np.sqrt(1-z_*z_)*np.sin(th_),z_],1)
def under(x_,n_,V=VT,far=.30):
    o_=np.zeros(len(x_));w_=np.zeros(len(x_));p0=x_+n_*.010
    for dv in np.concatenate([dirs,dirs*[1,1,-.3]])[::3]:
        dv=dv/np.linalg.norm(dv); c_=np.clip(n_@dv,0,1); hit=np.zeros(len(x_),bool)
        for tt_ in np.arange(.004,far,.010): i_=((p0+dv*tt_-lo_)/vx).astype(int); k_=((i_>=0)&(i_<V.shape)).all(1)&~hit; hit[k_]|=V[tuple(i_[k_].T)]
        o_+=hit*c_; w_+=c_
    return o_/(w_+1e-6)
LA=[np.concatenate(v) for v in zip(*LA)]; parts['laces']=[LA[0],LA[1],None,LA[2],LA[3],LA[4]]; COL['laces']=np.concatenate([LA[5]*np.clip(1-.75*under(LA[0],LA[1]),.12,1)[:,None],np.ones((mL,1))],1)
for s in 'RL': u_=under(parts['boot'+s][0],parts['boot'+s][1]); d_=cKDTree(LA[0]).query(parts['boot'+s][0])[0]; COL['boot'+s]=np.concatenate([np.repeat((np.clip(1-.80*u_,.12,1)*(1-.42*np.exp(-(d_/.0045)**2)))[:,None],3,1),np.ones((len(u_),1))],1)
# ---- loose snow: few grains, each one eight faces; the rest is in the picture
oc=np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],float); fo=np.array([[0,2,4],[2,1,4],[1,3,4],[3,0,4],[2,0,5],[1,2,5],[3,1,5],[0,3,5]]); r=np.random.default_rng(3); DK=np.array([.86,.92,1.0]); K_=[[] for _ in range(6)]; m=0
def grain(p,nn,rad,jw):
    global m
    A=np.linalg.qr(r.normal(size=(3,3)))[0]*r.uniform(.7,1.25,3); fl=fo[4:] if 0 else fo; q_=oc*r.uniform(.62,1.25,(6,1))@A.T; nq=q_/np.linalg.norm(q_,axis=1,keepdims=True); K_[4].append(np.clip(.80+.24*(nq@nn),.45,1)[:,None]**(1.35-.55*DK)); K_[0].append(q_*rad+p);K_[1].append(nq*.8+nn*.5);K_[2].append((fl if np.linalg.det(A)>0 else fl[:,::-1])+m);K_[3].append(np.repeat(jw[0],6,0));K_[5].append(np.repeat(jw[1],6,0)); m+=6
NC=int(os.environ.get('CRUMBS',230))
for k in('FL','FR'):
    for p,nn,y,rad in zip(*SC.crumbs(k,NC)): grain(p,nn,rad*1.35,legw(np.array([y]),np.array([ord(k[1])])))
for sd_,s in enumerate('RL'):
    X,n_,f=parts['boot'+s][0],parts['boot'+s][1],parts['boot'+s][5]; A_=np.linalg.norm(np.cross(X[f[:,1]]-X[f[:,0]],X[f[:,2]]-X[f[:,0]]),axis=1)*(n_[f].mean(1)[:,2]>.2)*(X[f].mean(1)[:,2]<.125); w_=np.clip(DUST[s][f].mean(1),0,1)**1.6*A_; q=np.random.default_rng(50+sd_); pick=q.choice(len(f),130,p=w_/w_.sum()); uvw=q.dirichlet((1,1,1),130); P_=(X[f[pick]]*uvw[...,None]).sum(1);N_=n_[f[pick]].mean(1)
    for p,nn in zip(P_,N_): rad=float(np.clip(.00062*q.lognormal(0,.48),.0004,.0018)); grain(p+nn*rad*.35,nn,rad,one(1,3 if s=='R' else 6))
# ---- the snow gives way under the boots: a low pushed-up rim round each sole, see-through at its edge
GR=np.load('data/ground.npy').astype(np.float32); rm=lambda H,px,py:cv2.remap(H,((np.asarray(px)+.8)/.008).astype(np.float32),((np.asarray(py)+.1)/.008).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); GF=np.maximum(GR,gaussian_filter(GR,5)+.002)
V3=VT.copy()
for s in 'RL': X,f=parts['boot'+s][0],parts['boot'+s][5]; q=np.concatenate([X,X[f].mean(1),(X[f]+np.roll(X[f],1,1)).reshape(-1,3)/2]); i_=((q-lo_)/vx).astype(int); V3[tuple(i_[(i_>=0).all(1)].T)]=True
rx=[];rn=[];ru=[];rf=[];rc=[];m0=0
for s in 'RL':
    b,f_=parts['boot'+s][0],parts['boot'+s][5]; low=b[f_][:,:,2].min(1)<.030; o2=b[:,:2].min(0)-.03; im_=np.zeros((420,420),np.uint8)
    for t_ in ((b[f_[low]][:,:,:2]-o2)/.001*8).astype(np.int32): cv2.fillConvexPoly(im_,t_,1,shift=3)
    im_=cv2.morphologyEx(im_,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); ct=max(cv2.findContours(im_,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0].astype(float)*.001+o2; h=np.vstack([ct,ct[:1]]); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(h,axis=0),axis=1))]; K=130; tt=np.linspace(0,d[-1],K+1); P2=np.stack([np.interp(tt,d,h[:,0]),np.interp(tt,d,h[:,1])],1); sm=lambda A,q_:(lambda B:np.concatenate([B,B[:1]]))(np.stack([gaussian_filter1d(A[:-1,c],q_,mode='wrap') for c in(0,1)],1)); P2=sm(P2,3); tg=np.gradient(P2,axis=0); tg[0]=tg[-1]=tg[0]+tg[-1]; nn_=sm(np.stack([tg[:,1],-tg[:,0]],1),3); nn_/=np.linalg.norm(nn_,axis=1,keepdims=True); nn_*=np.sign(((P2-P2.mean(0))*nn_).sum(1).mean())
    q=np.random.default_rng(ord(s)+3); wv=lambda z,k:(lambda v:np.r_[v,v[:1]]/v.std())(gaussian_filter1d(np.random.default_rng(ord(s)*9+k).normal(0,1,K),z,mode='wrap')); o1=np.r_[-.014,-.007,-.002,np.linspace(.001,.040,13),.050,.062,.078,.095]; o=o1[:,None]; R2=P2[None]+nn_[None]*o1[:,None,None]; fq=lambda c,sd,n_,g_=.6:field((R2[...,0]+.7).astype(np.float32),(R2[...,1]+.1).astype(np.float32),c,sd,n_,g_)
    hi=np.clip(.0080+.0050*wv(12,1)+.0022*wv(5,2),.0004,.020)[None]; wd=np.clip(.036+.014*wv(11,3),.012,.062)[None]; gap=np.clip(.0018+.0014*wv(5,4),.0004,.0055)[None]
    prof=hi*sst(gap-.006,gap+.010,o)*sst(gap+.010+wd,gap+.012,o); lump=.0038*np.clip(fq(.034,61,3),-1,2)+.0013*np.clip(fq(.012,62,2),-1.2,2.4); body_=np.clip(prof/.006,0,1); Z=np.maximum(rm(GR,R2[...,0],R2[...,1]),rm(GF,R2[...,0],R2[...,1])*(o>gap))+.0056*np.exp(-(np.maximum(o-.035,0)/.035)**2)+prof+lump*body_; Z[:,-1]=Z[:,0]
    a_=np.clip(sst(0,.0035,prof+.0012*fq(.006,64,2)*body_)*sst(gap+.012+wd,gap+.006+wd*.45,o)+sst(gap+.004,gap-.002,o),0,1); a_[:,-1]=a_[:,0]; a_[-1]=0
    R3=np.concatenate([R2,Z[...,None]],-1); g1=np.cross(np.gradient(R3,axis=1),np.gradient(R3,axis=0)); g1[:,0]=g1[:,-1]=g1[:,0]+g1[:,-1]; g1/=np.linalg.norm(g1,axis=-1,keepdims=True); fl=g1[...,2].mean()<0; g1=g1*(-1 if fl else 1); cav=gaussian_filter(R3[...,2],(1,1.5),mode=('nearest','wrap'))-R3[...,2]; g1=g1*.75+np.array([0,0,.25]); g1/=np.linalg.norm(g1,axis=-1,keepdims=True)
    oc_=under(R3.reshape(-1,3),np.tile([0,0,1.],(R3[...,0].size,1)),V3,.4).reshape(o.shape[0],-1)
    sh_=np.clip(1-.62*np.exp(-np.clip(o-gap+.001,0,1)/.0065)-.30*np.clip(-(o-gap)/.012,0,1)-.55*np.clip(oc_-.10,0,1)*(o>gap)+.10*fq(.004,66,2)-np.clip(cav,0,.003)*40+np.clip(-cav,0,.002)*30,.13,1.06)[...,None]; tint=np.array([.86,.89,.94]); col_=tint*sh_*(1-(1-sh_)*np.array([.05,.03,.0])); col_[:,-1]=col_[:,0]
    rx.append(R3.reshape(-1,3)); rn.append(g1.reshape(-1,3)); ru.append((R3[...,:2]+[.8,0]).reshape(-1,2)/1.6); rf.append(quads(np.arange(R3[...,0].size).reshape(R3.shape[:2]),fl)+m0); rc.append(np.concatenate([col_,a_[...,None]],-1).reshape(-1,4)); m0+=R3[...,0].size
    for _ in range(150):      # crumbs on and beside the rim
        c_=int(q.integers(0,K)); o_=abs(q.normal(0,.026))+.006; rad=float(np.clip((.0034 if q.random()<.07 else .0010)*q.lognormal(0,.62),.0006,.0034)); u_=P2[c_]+nn_[c_]*o_+q.normal(0,.004,2); i_=np.argmin(np.abs(o1-o_)); zt=max(R3[i_,c_,2] if o_<.045 else -1,float(rm(GR,[[u_[0]]],[[u_[1]]])[0,0])); grain(np.array([*u_,zt+rad*.2]),np.array([0,0,1.]),rad,one(1,0))
rx=np.concatenate(rx);rn=np.concatenate(rn);rc=np.clip(np.concatenate(rc),0,1); j,w=one(len(rx),0); parts['snowrim']=[rx,rn,np.concatenate(ru),j,w,np.concatenate(rf)]; COL['snowrim']=rc
cn=np.concatenate(K_[1]); cn/=np.linalg.norm(cn,axis=1,keepdims=True)+1e-9; parts['crumbs']=[np.concatenate(K_[0]),cn,None,np.concatenate(K_[3]),np.concatenate(K_[5]),np.concatenate(K_[2])]; COL['crumbs']=np.concatenate([np.concatenate(K_[4]),np.ones((m,1))],1)
np.savez(T+'all7.npz',**{f'{k}_{q}':v for k,p in parts.items() for q,v in zip('xnujwf',p) if v is not None},**{k+'_c':v for k,v in COL.items()})
# ---- pictures and materials
from PIL import Image
g=glb.Glb(); g.j['extensionsUsed']=['KHR_texture_transform']
def img(name,im,q): f=T+name+'.webp'; im.save(f,quality=q,method=5); return g.image(f)
op=lambda n:Image.open(T+n+'.png').convert('RGB'); pair=lambda k,s:(lambda o:(o.paste(op(f'bo_R_{k}').resize((s,s),Image.LANCZOS),(0,0)),o.paste(op(f'bo_L_{k}').resize((s,s),Image.LANCZOS),(s,0)),o)[2])(Image.new('RGB',(2*s,s)))
WV=img('weave',op('weave').resize((512,512)),82); tc,tn=img('t7_col',op('t7_col'),int(os.environ.get('QC',86))),img('t7_nor',op('t7_nor'),int(os.environ.get('QN',88))); bc,bn,bo=img('b7_col',pair('col',1024),82),img('b7_nor',pair('nor',1024),80),img('b7_orm',pair('orm',512),70)
im=cv2.resize(cv2.imread(T+'fab/snow_02-nor_gl.jpg'),(256,256),interpolation=cv2.INTER_AREA); cv2.imwrite(T+'sn_n.png',im); sn=img('sn_n',op('sn_n'),78)
def mat(**k): c=k.pop('contact'); g.j['materials'].append(dict(k,extras=dict(contact=c))); return len(g.j['materials'])-1
M={}; wv=dict(index=WV,strength=1,extensions=dict(KHR_texture_transform=dict(scale=[C['page']/C['charts'][0]['ppm']/TILE]*2)))      # the threads: a small repeating picture on the same coordinates; M={}
M['trousers']=mat(name='trousers',pbrMetallicRoughness=dict(baseColorTexture=dict(index=tc),metallicFactor=0,roughnessFactor=.95),normalTexture=dict(index=tn),occlusionTexture=wv,contact=.55)
M['jacket']=mat(name='jacket',doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=tc),metallicFactor=0,roughnessFactor=.95),contact=.7)
# 'with snow' in the name: src/contact.js then leaves the boots out of its blue shade; their own grey one is in the snow rim
M['bootR']=M['bootL']=mat(name='boots with snow',pbrMetallicRoughness=dict(baseColorTexture=dict(index=bc),metallicRoughnessTexture=dict(index=bo),metallicFactor=0,roughnessFactor=1),normalTexture=dict(index=bn),occlusionTexture=dict(index=bo),contact=.85)
SN=[.88,.935,.99]; M['crumbs']=mat(name='snow',pbrMetallicRoughness=dict(baseColorFactor=[v*.985 for v in SN]+[1],metallicFactor=0,roughnessFactor=.75),emissiveFactor=[.022,.028,.038],contact=.12)
M['snowrim']=mat(name='snow rim',alphaMode='BLEND',pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],metallicFactor=0,roughnessFactor=.95),normalTexture=dict(index=sn,scale=.8,extensions=dict(KHR_texture_transform=dict(scale=[16,16]))),contact=.01)
M['laces']=mat(name='laces with snow',pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],metallicFactor=0,roughnessFactor=.72),contact=.8)
g.j['samplers'][0].update(wrapS=10497,wrapT=10497)
# ---- joints, meshes
root=dict(name='legs',children=[]); g.j['nodes'].append(root); n0=1; rest=gl(JP)
for i,k in enumerate(J): g.j['nodes'].append(dict(name=k,translation=(rest[i]-(rest[PAR[i]] if PAR[i]>=0 else 0)).tolist()))
for i in range(len(J)):
    ch=[n0+c for c in range(len(J)) if PAR[c]==i]
    if ch: g.j['nodes'][n0+i]['children']=ch
root['children'].append(n0); tot=0
for k in('trousers','jacket','bootR','bootL','laces','crumbs','snowrim'):
    X,nn,uv,jj,ww,f=parts[k]; X=gl(X).astype(np.float32)-(rest[7] if k=='jacket' else 0).astype(np.float32) if k=='jacket' else gl(X).astype(np.float32)
    at=dict(POSITION=g.acc(X,'VEC3',mm=True,target=34962),NORMAL=g.acc(gl(nn).astype(np.float32),'VEC3',target=34962))
    if uv is not None: at['TEXCOORD_0']=g.acc(uv.astype(np.float32),'VEC2',target=34962)
    if k in COL: at['COLOR_0']=g.acc((np.clip(COL[k],0,1)*65535+.5).astype(np.uint16),'VEC4',norm=True,target=34962)
    g.j['meshes'].append(dict(name=k,primitives=[dict(attributes=at,indices=g.acc(f.astype(np.uint32).ravel(),'SCALAR',target=34963),material=M[k])])); g.j['nodes'].append(dict(name=k,mesh=len(g.j['meshes'])-1)); (g.j['nodes'][n0+7].setdefault('children',[]) if k=='jacket' else root['children']).append(len(g.j['nodes'])-1); tot+=len(f); print(k,len(X),'points',len(f),'triangles')
# helper points: top of the right knee, lap
kx=x[:nT]; m_=(kx[:,0]>.05)&(kx[:,1]>.2); top=kx[m_][kx[m_][:,2].argmax()]; print('right knee top',top.round(3)); m_=(kx[:,0]<-.05)&(kx[:,1]>.2); print('left knee top',kx[m_][kx[m_][:,2].argmax()].round(3)); lap=np.array([0,.22,.33])
for nm,p,b in(('kneeR',top,2),('lap',lap,0)): g.j['nodes'].append(dict(name=nm,translation=(gl(p[None])[0]-rest[b]).tolist())); g.j['nodes'][n0+b].setdefault('children',[]).append(len(g.j['nodes'])-1)
g.j['scenes'][0]['nodes']=[0]
# breathing: 4 s, in quicker than out
t=np.linspace(0,4,33); ph=t/4; br=np.where(ph<.42,.5-.5*np.cos(np.pi*ph/.42),.5+.5*np.cos(np.pi*(ph-.42)/.58)); ti=g.acc(t.astype(np.float32),'SCALAR',mm=True); ch=[];sa=[]
def chan(node,path,v,typ): sa.append(dict(input=ti,output=g.acc(v.astype(np.float32),typ),interpolation='LINEAR')); ch.append(dict(sampler=len(sa)-1,target=dict(node=node,path=path)))
qx=lambda a,ax:np.concatenate([np.outer(np.sin(np.radians(a)/2),ax),np.cos(np.radians(a)/2)[:,None]],1)
jt=np.array(g.j['nodes'][n0+7]['translation']); chan(n0+7,'translation',jt+np.outer(br,[0,.0030,-.0042]),'VEC3'); chan(n0+7,'scale',1+np.outer(br,[.010,.004,.022]),'VEC3')
g.j['animations']=[dict(name='breathe',samplers=sa,channels=ch)]; g.save(sys.argv[1]); print('total',tot,'triangles',os.path.getsize(sys.argv[1])//1000,'kB before packing')
