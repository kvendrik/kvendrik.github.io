# writes the ledge for the browser: assets/place/ledge.bin + ledge.json and its pictures. usage: pack.py [nopics]
import numpy as np,json,sys,os,cv2
sys.path.insert(0,'build'); import tone
from scipy.ndimage import gaussian_filter as gf
from scipy.spatial import cKDTree
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
OUT=os.environ.get('OUT','../../assets/place/'); COP='copies' in sys.argv; net=np.load('tmp/net.npz' if COP else 'tmp/net2.npz'); BO=np.load('tmp/boulders.npz'); rel=np.load('tmp/relief.npz'); buf=bytearray(); GAIN=1.5; J={'gain':GAIN}
enc=lambda l:(np.sqrt(np.clip(l,0,1.2)/1.2)*255+.5).astype(np.uint8)
def put(a):
    while len(buf)%4: buf.append(0)
    o=len(buf); buf.extend(a.tobytes()); return [o,int(a.size)]
if COP:                                                                       # one copy, behind him on the left, falls apart when it is made larger: left out
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    rel=dict(rel); P,I,U=rel['copies/p'],rel['copies/i'].astype(int),rel['copies/uv']; e=np.concatenate([I[:,[0,1]],I[:,[1,2]]]); l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(P),)*2),directed=False)[1]; t=l[I[:,0]]; az_=np.array([np.degrees(np.arctan2(np.median(P[l==c][:,0]),np.median(P[l==c][:,1]))) for c in range(l.max()+1)]); n_=np.bincount(l); I=I[~((np.abs(az_[t]+120)<8)|(n_[t]<60))]; u_=np.unique(I); m_=np.zeros(len(P),int); m_[u_]=np.arange(len(u_)); rel['copies/p'],rel['copies/uv'],rel['copies/i']=P[u_],U[u_],m_[I].astype(np.uint32)
KEEP=[]   # scanned walls behind him, for instance ['R_'+n for n in('W1','W2','W3','W4','W5','M4','N4')]
if KEEP: b=np.load('tmp/bake.npz'); rk=np.load('tmp/rocks.npz',allow_pickle=True)
def lumps(az,r):
    "the form of the scanned near snow (nearsnow.py), at most 9 mm up or down where things rest, so that lumps hide what lies behind them when he lies"
    h=np.load('tmp/snow_near_h.npy'); n=h.shape[0]; A,R=np.meshgrid(az,r); X,Y=R*np.sin(A),R*np.cos(A); from scipy.ndimage import map_coordinates; w=np.clip((R-.12)/.15,0,1)*np.clip((4.2-R)/2,0,1); s=.012/max(np.abs(np.percentile(h,[1,99])).max(),1e-6); o=map_coordinates(h,[(-Y/1.7*n-.5)%n,(X/1.7*n-.5)%n],order=1,mode='grid-wrap')*min(s,1.)-.001
    if os.path.exists('tmp/snow_tread_h.npy'):                                # where the picture of the trodden place lies (nearfield.py), the net follows its forms
        t=np.load('tmp/snow_tread_h.npy'); t=gf(t,3)-gf(t,.28/5.2*t.shape[0]); k=t.shape[0]; tu,tv=(X+2.2)/5.2,(4.0-Y)/5.2; e=np.clip(np.minimum(np.minimum(tu,1-tu),np.minimum(tv,1-tv))/.10,0,1); o=o*(1-e)+e*(map_coordinates(t,[tv*k-.5,tu*k-.5],order=1,mode='nearest')*.62-.001)
    return (np.clip(o,-.012,.009)*w).astype(np.float32)
# snow: heights on rings round him. first column repeated at the end
Z=net['z'];az=net['az'];r=net['r']; Z=np.concatenate([Z,Z[:,:1]],1); az=np.append(az,az[0]+2*np.pi).astype(np.float32); Z=Z+lumps(az,r); nr,na=Z.shape; _A,_R=np.meshgrid(az,r); import things; _k,_h,_a=things.form((_R*np.sin(_A)).astype(np.float32),(_R*np.cos(_A)).astype(np.float32)); Z=(Z*_k+(1-_k)*(_h+np.clip(lumps(az,r),-.003,.003)*(_h==np.float32(things.LEVEL)))+_a).astype(np.float32); lo,hi=float(Z.min()),float(Z.max()); A,R=np.meshgrid(az,r); X,Y=R*np.sin(A),R*np.cos(A)
st=np.concatenate([rel['copies/p'][::4] if COP else BO['p'][::2]]+[rk[n+'/p'][::3] for n in KEEP]); d=cKDTree(st).query(np.stack([X,Y,Z],-1).reshape(-1,3),distance_upper_bound=.8)[0].reshape(Z.shape); shade=1-.22*np.exp(-np.minimum(d,9)/.12); L=np.repeat((shade*255).astype(np.uint8)[...,None],4,2)
# where the fine contact shadow of look.js may work on the snow: near him, not against the stones
_ds=cKDTree(np.concatenate([rel['rocks/p'][::2],rel['copies/p'][::4] if COP else BO['p'][::2]])).query(np.stack([X,Y,Z],-1).reshape(-1,3),distance_upper_bound=.6)[0].reshape(Z.shape); L[...,1]=(np.clip((np.minimum(_ds,9)-.10)/.15,0,1)*np.clip((2.3-R)/.5,0,1)*255).astype(np.uint8)
# the same light without any small thing in it, per point: what the picture still says when he lies (the small things then come from nearsnow.py)
def lowlight():
    a=np.degrees(np.where(A>np.pi,A-2*np.pi,A)); el=np.degrees(np.arctan2(Z-.8,np.maximum(R,1e-4))); S={n:np.load(f'tmp/S_{n}.npy',mmap_mode='r') for n in('front','left','right')}
    def look(n,u,v): T=S[n]; h,w=T.shape[:2]; k=max(1,h//700); T=np.asarray(T[::k,::k],np.float32); T=gf(T,(3,3,0)); return np.exp(np.stack([cv2.remap(T[...,c],(u*T.shape[1]-.5).astype(np.float32),((1-v)*T.shape[0]-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE) for c in range(3)],-1))
    ss=lambda a_,b_,x:(lambda t:t*t*(3-2*t))(np.clip((x-a_)/(b_-a_),0,1)); F=look('front',(a+46)/92,(el+62)/60); Rr=look('right',(a-42)/138,(el+62)/84); Lf=look('left',(a+180)/138,(el+62)/84); N=look('front',X*.36+.5,1-(Y*.5+1-.36)); wf=(ss(45.5,42.3,np.abs(a))*ss(-2.2,-3.6,el))[...,None]; wn=ss(.62,.40,R)[...,None]
    o=np.where((a>0)[...,None],Rr,Lf); o=o*(1-wf)+F*wf; o=o*(1-wn)+N*wn; l=np.log(np.maximum(o,1e-3)); out=l.copy()
    for s0 in(.30,): l=np.stack([gf(l[...,c],(s0/np.median(np.diff(r)/np.maximum(r[1:],.05)),s0/(2*np.pi/(na-1))*.8),mode=('nearest','wrap')) for c in range(3)],-1)     # blurred over about a third of its distance
    return np.exp(l)
_lo=lowlight(); print('light without small things',_lo[R<2].mean(0).round(3)); L2=np.concatenate([enc(_lo),np.zeros(Z.shape+(1,),np.uint8)],-1)
J['snow']=dict(low=put(L2),nr=nr,na=na,nf=int(net['nf']),lo=lo,hi=hi,az=put(az),r=put(r),z=put(((Z-lo)/(hi-lo)*65535).astype(np.uint16)),light=put(L))
def pos(P): a,e=P.min(0),P.max(0); return dict(n=len(P),min=a.tolist(),max=e.tolist(),p=put(np.concatenate([((P-a)/(e-a)*65535),np.zeros((len(P),1))],1).astype(np.uint16)))
idx=lambda I:put(np.diff(I.astype(np.int32).ravel(),prepend=0).astype(np.int32))
# stones cut out of the picture. `deep`: how far inside the outline of its stone a point lies (0 at the outline and outside, 1 from 16 picture points on); flanks near the outline dissolve when he looks at them from elsewhere
J['relief']={}; _R=np.load('tmp/R.npy',mmap_mode='r'); _core=(np.maximum(_R[...,5],_R[...,6])>.5).astype(np.uint8); _dt=np.clip((cv2.distanceTransform(_core,cv2.DIST_L2,5)-3)/16,0,1)
for n in('rocks','front')+(('copies',) if 'copies' in sys.argv else ()):
    P,I,U=rel[n+'/p'],rel[n+'/i'],rel[n+'/uv']
    q=pos(P); q.update(uv=put((U*65535).round().clip(0,65535).astype(np.uint16)),i=idx(I),deep=put((_dt[(U[:,1]*(_dt.shape[0]-1)).round().astype(int).clip(0,_dt.shape[0]-1),(U[:,0]*(_dt.shape[1]-1)).round().astype(int).clip(0,_dt.shape[1]-1)]*255).astype(np.uint8))); J['relief'][n]=q; print(n,len(I),'triangles')
# scanned boulders beside and behind him (boulders.py)
SKIPB=(11,13)   # all but buried: left out
_c=np.floor(BO['u'][:,1].clip(0,.99999)*4).astype(int)*4+np.floor(BO['u'][:,0].clip(0,.99999)*4).astype(int); _I=BO['i'][~np.isin(_c[BO['i']],SKIPB).any(1)]; _u=np.unique(_I); _m=np.zeros(len(_c),int); _m[_u]=np.arange(len(_u)); P,I,U,N=BO['p'][_u],_m[_I].astype(np.uint32),(BO['u']*[1,-1]+[0,1])[_u],BO['n'][_u]; q=pos(P); q.update(uv=put((U*65535).round().clip(0,65535).astype(np.uint16)),i=idx(I),nor=put(np.concatenate([N*127,np.zeros((len(P),1))],1).round().clip(-127,127).astype(np.int8))); 
if not COP: J['boulders']=q; print('boulders',len(I),'triangles')
# scanned walls behind him
sets={}
for n in KEEP: sets.setdefault(str(rk[n+'/set']),[]).append(n)
J['rocks']={}
for s,ns in sets.items():
    P=[];N=[];U=[];I=[];C=[];o=0
    for n in ns:
        p=rk[n+'/p']; P.append(p);N.append(rk[n+'/n']);U.append(rk[n+'/uv']);I.append(rk[n+'/i']+o);o+=len(p); Lk=b[n+'/sky'].astype(np.float64); C.append(np.concatenate([enc(Lk),(b[n+'/sun'].clip(0,1)*255).astype(np.uint8)[:,None]],1))
    P,N,U,I,C=map(np.concatenate,(P,N,U,I,C)); from scipy.interpolate import RegularGridInterpolator as RI
    up=P[:,2]-RI((r,az),Z,bounds_error=False,fill_value=None)(np.stack([np.hypot(P[:,0],P[:,1]).clip(0,r[-1]),(np.arctan2(P[:,0],P[:,1])-az[0])%(2*np.pi)+az[0]],1)); up=np.clip(up,0,1); u0,u1=U.min(0),U.max(0); q=pos(P); q.update(umin=u0.tolist(),umax=u1.tolist(),nor=put(np.concatenate([N*127,up[:,None]*127],1).round().astype(np.int8)),uv=put(((U-u0)/(u1-u0)*65535).astype(np.uint16)),i=idx(I),light=put(C)); J['rocks'][s]=q; print(s,len(I),'triangles')
# soft light as nine numbers per colour, to turn baked light with fine slopes
l=np.load('tmp/light.npy').astype(np.float64); h,w,_=l.shape; A,E=np.meshgrid(np.radians((np.arange(w)+.5)/w*360-180),np.radians(90-(np.arange(h)+.5)/h*180)); X,Y,Z3=np.sin(A)*np.cos(E),np.sin(E),-np.cos(A)*np.cos(E); W=np.cos(E)*(np.pi/h)*(2*np.pi/w)
B=[.282095+0*X,.488603*Y,.488603*Z3,.488603*X,1.092548*X*Y,1.092548*Y*Z3,.315392*(3*Z3*Z3-1),1.092548*X*Z3,.546274*(X*X-Y*Y)]; K=[1]+[2/3]*3+[.25]*5; J['sh']=[[float((l[...,c]*q*W).sum()*k) for c in range(3)] for q,k in zip(B,K)]
for f in('rock_face_01','rock_face_02','rock_moss_set_01'):
    for k in('_d','_n'):
        if f not in sets and os.path.exists(OUT+f+k+'.webp'): os.remove(OUT+f+k+'.webp')
if not COP and ('nopics' not in sys.argv or 'boulders' in sys.argv):
    B_=np.load('tmp/boulders_light.npy').astype(np.float32); SL,SR=np.load('tmp/S_left.npy',mmap_mode='r'),np.load('tmp/S_right.npy',mmap_mode='r'); nc=B_.shape[0]//768
    for k,(x_,y_,f_,s_) in enumerate(BO['meta']):                            # the snow on a stone gets the colour of the painted snow round it; the stone itself the grey of the stones in the picture
        r_=np.hypot(x_,y_); a_=np.degrees(np.arctan2(x_,y_)); e_=np.degrees(np.arctan2(f_-.8,r_)); T_=SR if a_>0 else SL; h_,w_=T_.shape[:2]; u_=((a_-42)/138 if a_>0 else (a_+180)/138)*w_; v_=(22-e_)/84*h_; d_=int(5/138*w_); q=np.exp(np.asarray(T_[int(max(v_-d_*.3,0)):int(v_+d_*1.3),int(np.clip(u_-d_,0,w_-9)):int(np.clip(u_+d_,9,w_))],np.float32)).reshape(-1,3); tg=np.median(q,0)
        yy,xx=divmod(k,nc); C_=B_[yy*768:(yy+1)*768,xx*768:(xx+1)*768]; l_=(C_*[.25,.6,.15]).sum(-1,keepdims=True); br=np.quantile(l_[l_>.02],.88); ws=np.clip((l_/br-.46)/.16,0,1); sn=np.median(C_[(l_[...,0]>br*.85)&(l_[...,0]<br*1.15)],0); k_=tg*1.03/np.maximum(sn,1e-3); g_=l_+(C_-l_)*.85; C_[:]=C_*k_*ws+g_*k_.mean()**.8*np.array([1.,1.,1.])*(1-ws)
        if k<3 or k>12: print('stone',k,'snow',sn.round(3),'->',tg.round(3))
    u8=(tone.srgb(np.clip(B_/GAIN,0,1))*255+np.random.default_rng(1).random(B_.shape)*.99).clip(0,255).astype(np.uint8); Image.fromarray(u8).save(OUT+'ledge_boulders.webp',quality=84,method=6); print('ledge_boulders',u8.shape,os.path.getsize(OUT+'ledge_boulders.webp')//1024,'KB')
import gzip; open(OUT+'ledge.bin','wb').write(gzip.compress(bytes(buf),9,mtime=0)); json.dump(J,open(OUT+'ledge.json','w')); print('ledge.bin',len(buf)//1024,'KB, packed',os.path.getsize(OUT+'ledge.bin')//1024)
def save(n,a,q): Image.fromarray(a).save(OUT+n+'.webp',quality=q,method=5); print(n,a.shape,os.path.getsize(OUT+n+'.webp')//1024,'KB')
rgb=lambda L_:(tone.srgb(np.clip(np.exp(L_)/GAIN,0,1))*255+np.random.default_rng(1).random(L_.shape)).clip(0,255).astype(np.uint8)
if 'stone' in sys.argv:
    R_=np.load('tmp/R.npy'); save('ledge_stone',rgb(R_[...,:3]),88); a=(np.dstack([R_[...,3],R_[...,4],np.maximum(R_[...,5],R_[...,6])])*255).clip(0,255).astype(np.uint8); save('ledge_mask',a,90)
elif 'nopics' not in sys.argv:
    R_=np.load('tmp/R.npy'); print('brightest',np.exp(R_[...,:3]).max(), np.quantile(np.exp(R_[...,:3]),.999)); save('ledge_stone',rgb(R_[...,:3]),88); a=(np.dstack([R_[...,3],R_[...,4],np.maximum(R_[...,5],R_[...,6])])*255).clip(0,255).astype(np.uint8); save('ledge_mask',a,90)
    save('ledge_front',rgb(np.load('tmp/S_front.npy')),86)
    for n in('left','right'): save('ledge_'+n,rgb(np.load(f'tmp/S_{n}.npy')),80)
    d=np.asarray(Image.open('dl/snow_02/nor.jpg').convert('RGB').resize((1024,1024),3)); save('snow_grain',d,86)
    lin=tone.lin; srgb=tone.srgb
    for st_,k in(('rock_face_01',1024),('rock_face_02',1024),('rock_moss_set_01',1024),('namaqualand_boulder_03',1024)):
        if st_ not in sets: continue
        T='dl/%s/textures/%s_'%(st_,st_); f=lambda n:[T+n+q for q in('_4k.jpg','_2k.jpg') if os.path.exists(T+n+q)][0]
        a=lin(np.asarray(Image.open(f('diff')).convert('RGB').resize((k,k),3))/255.); y=(a*[.2126,.7152,.0722]).sum(-1,keepdims=True); lo_=gf(y[...,0],k/16)[...,None]; y2=y*(np.median(y)/np.maximum(lo_,.01))**.45; m=np.median(y2); c=(a/np.maximum(y,1e-4)); c=1+(c-1)*.35; o=.150*(np.maximum(y2,1e-4)/m)**1.12*c*np.array([1.03,1.0,.95]); save(st_+'_d',(srgb(np.clip(o,0,1))*255).astype(np.uint8),84); save(st_+'_n',np.asarray(Image.open(f('nor_gl')).convert('RGB').resize((k,k),3)),86)
    for f in('snow_slope','rock_moss_set_02_d','rock_moss_set_02_n','namaqualand_boulder_03_d','namaqualand_boulder_03_n','rock_moss_set_01_d','rock_moss_set_01_n'):
        if f[:-2] not in sets and os.path.exists(OUT+f+'.webp'): os.remove(OUT+f+'.webp'); print('no longer used:',f)
