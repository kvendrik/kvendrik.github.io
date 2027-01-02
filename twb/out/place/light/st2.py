# packs the light station -> assets/place/station2.bin/.json.  st1.py has made the forms; here come the next car, the sheet behind the cracks, the far form for the naked eye, the parts only script reads, and the page table of the picture
from kit import *
import subprocess,cv2,sys
from PIL import Image
P=parts(); Z=np.load('tmp_st1.npz'); K=8.78e5; pt=S['points']; out=bytearray()
back=lambda Q:eye+((Q[:,0]/W0-.5)*2*TW/(Q[:,2]/K))[:,None]*X3+((.5-Q[:,1]/H0)*2*TH/(Q[:,2]/K))[:,None]*Y3+(K/Q[:,2])[:,None]*Z3
flat=lambda p:proj(p)*[1,1,K]
def comp(Q,I): u,m=np.unique(I,return_inverse=True); return Q[u],m.reshape(-1,3),u
def simp(name,Q,I,err,lock=None,flags=('ErrorAbsolute','Prune'),update=True):
    Q,I,u=comp(Q,I); open(f'tmp_{name}.bin','wb').write(np.array([len(Q),I.size,0],np.uint32).tobytes()+Q.astype(np.float32).tobytes()+I.astype(np.uint32).tobytes()+(bytes(len(Q)) if lock is None else lock[u].astype(np.uint8).tobytes())); json.dump([dict(name=name,**{'in':f'tmp_{name}.bin'},out=f'tmp_{name}.out',err=err,flags=list(flags),update=update)],open('tmp_j.json','w')); subprocess.run(['node','simp.mjs','tmp_j.json'],check=True)
    b=open(f'tmp_{name}.out','rb').read(); a,m=np.frombuffer(b,np.uint32,2); return np.frombuffer(b,np.float32,a*3,8).reshape(-1,3).astype(float),np.frombuffer(b,np.uint32,m,8+a*12).reshape(-1,3).astype(np.int32),u[np.frombuffer(b,np.uint32,a,8+a*12+m*4)]
def put(a):
    a=np.ascontiguousarray(a); o=len(out); out.extend(a.tobytes()); out.extend(bytes(-len(out)%4)); return [o,int(a.size)]
def part(P_,I,**kw):
    lo=P_.min(0); hi=P_.max(0); q=np.round((P_-lo)/(hi-lo)*65535).astype(np.uint16); I=I[np.argsort(np.linalg.norm(P_[I].mean(1)-eye,axis=1))] if len(I)>500 else I
    return dict(n=len(P_),min=lo.tolist(),max=hi.tolist(),p=put(np.concatenate([q,np.zeros((len(q),1),np.uint16)],1)),i=put(I.astype(np.uint16 if len(P_)<65536 else np.uint32).ravel()),big=len(P_)>=65536,**{k:put(v) for k,v in kw.items()})
def join(L):
    n=0;PP=[];II=[]
    for p,i in L: PP.append(p); II.append(i+n); n+=len(p)
    return np.concatenate(PP),np.concatenate(II)
get=lambda n:(Z[n+'/P'],Z[n+'/I'])
parts2={}
for k in('things','snow','concrete','ground'): parts2[k]=part(*join([get(n) for n in(k+'_edge',k+'_mid',k+'_far',*(['truck'] if k=='things' else [])) if n+'/P' in Z.files]))
# ---- the next car: its doors are cut out of it later (families.js), there it keeps every corner
q=P['next']; C=np.array(pt['nextcar']); o=C-[0,1.34,0]; a4=np.radians(4); r_=np.array([np.cos(a4),0,-np.sin(a4)]); n_=np.array([np.sin(a4),0,np.cos(a4)]); d=q['P']-o; a,y,z=d@r_,d[:,1],d@n_; leaf=(np.abs(a)<1.0)&(y>-.05)&(y<2.35)&(z>1.25); seen=np.load('tmp_seen.npz')['next']>0
v=np.zeros(len(q['P']),bool); v[q['I'][seen]]=1; keep=v[q['I']].any(1)|leaf[q['I']].any(1); Q,I,_=simp('next',flat(q['P']),q['I'][keep],.6,leaf); parts2['next']=part(back(Q),I)
for k in('paint','lamp','sign','signiron'): q=P[k]; parts2[k]=part(q['P'],q['I'],**{n:np.concatenate([q[n],np.zeros((len(q[n]),-q[n].shape[1]%4),q[n].dtype)],1) if n!='uv' else q[n] for n in('nor','c','light','uv') if n in q})
# ---- parts nobody can see, kept for the height of the floor (men.js) and for shots
hid={k:part(*get(k+'_hid')) for k in('things','snow','concrete','ground') if k+'_hid/P' in Z.files}
# ---- a sheet with the same painting a little behind everything: closes the hair cracks where two simplified forms meet
M=np.load('tmp_mask.npy'); w=np.load('tmp_w.npy'); g=16; h,l=M.shape[0]//g,M.shape[1]//g; full=M[:h*g,:l*g].reshape(h,g,l,g).min((1,3))>0; wm=np.where(M[:h*g,:l*g]>0,w[:h*g,:l*g],9).reshape(h,g,l,g).min((1,3)); wm=cv2.erode(wm.astype(np.float32),np.ones((3,3),np.uint8)); del w
vw=np.minimum.reduce([np.pad(wm,((a,1-a),(b,1-b)),constant_values=9) for a in(0,1) for b in(0,1)]); vw=np.where(vw>8,1/400,vw)*.985; jj,ii=np.mgrid[0:h+1,0:l+1]; Q=np.stack([ii.ravel()*g-4200.,jj.ravel()*g-420.,vw.ravel()*K],1); j,i=np.nonzero(full); b=j*(l+1)+i; I=np.concatenate([np.stack([b,b+l+1,b+1],1),np.stack([b+1,b+l+1,b+l+2],1)]); Q,I,_=simp('sheet',Q,I,9.); sheet=part(back(Q),I)
# ---- the station for the naked eye: 4 points of the painting are a quarter of a point on his screen
F=[]
for k in('things','snow','concrete','ground'):
    q=P[k]; on=np.load('tmp_seen.npz')[k]>0; c=q['P'][q['I']].mean(1)
    if k=='things':                                          # the truck stands there as itself (men-truck.js); the thin bars of the mast must not go
        on&=~((np.hypot(q['P'][:,0]-pt['cat'][0],q['P'][:,2]-pt['cat'][2])<6.4)&(q['P'][:,1]>-79.7))[q['I']].all(1); mast=np.hypot(c[:,0]-pt['mast'][0],c[:,2]-pt['mast'][2])<7
        Q,I,_=simp('far_mast',flat(q['P']),q['I'][on&mast],1.6,flags=('ErrorAbsolute',)); F.append((back(Q),I)); on&=~mast
    Q,I,_=simp('far_'+k,flat(q['P']),q['I'][on],7*(1.5 if k=='ground' else 1)); F.append((back(Q),I))
far=part(*join(F))
# ---- the naked eye's picture gets the next car too, small, in a corner where there is only sky
for n,w_ in(('wide',2040),('wide_s',1284)):
    im=np.asarray(Image.open(DST+n+'.webp').convert('RGB')).copy(); D=np.asarray(Image.open(SRC+'matte_d.webp').convert('RGB')); hD,wD=D.shape[:2]; u0,v0,u1,v1,x0,y0,x1,y1=E['next']; c=D[round((1-y1)*hD):round((1-y0)*hD),round(x0*wD):round(x1*wD)]; s=w_/E['wide']; tw_=max(8,round((u1-u0)*s)); th_=max(8,round((v1-v0)*s*H0/W0)); px=round(w_*.02); im[px-8:px+th_+8,px-8:px+tw_+8]=cv2.copyMakeBorder(cv2.resize(c,(tw_,th_),interpolation=cv2.INTER_AREA),8,8,8,8,cv2.BORDER_REPLICATE); Image.fromarray(im).save(DST+n+'.webp',quality=95,method=6); H_=im.shape[0]; stamp=[px/w_,1-(px+th_)/H_,(px+tw_)/w_,1-px/H_]; print(n,im.shape,stamp)
    parts2.setdefault('_',{})[n]=stamp
st=parts2.pop('_'); view={k:v for k,v in E.items() if k!='patches'}; view['stamp']=st['wide']; view['stamp_s']=st['wide_s']
pages={}
for n in('scope','scope_s'): t=np.load(f'tmp_{n}_t.npy'); pages[n]={**json.load(open(f'tmp_{n}.json')),'t':put(t)}
open(DST+'station2.bin','wb').write(gzip.compress(bytes(out),9,mtime=0)); json.dump(dict(nor='turned',points=pt,view=view,parts=parts2,hidden=hid,sheet=sheet,far=far,pages=pages),open(DST+'station2.json','w'))
for k,q in list(parts2.items())+[('hid '+k,q) for k,q in hid.items()]+[('sheet',sheet),('far',far)]: print(k,q['i'][1]//3,'corners',q['n'])
print('raw',len(out)//1024,'packed',os.path.getsize(DST+'station2.bin')//1024,'KB')
