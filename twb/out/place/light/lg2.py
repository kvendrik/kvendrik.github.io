# packs the light ledge: nets of lg1.py + what the cheap shader needs at every corner -> assets/place/ledge2.bin/.json
from lg0 import *
from pics import ringcol,rd_,LAY,samp,lin
import cv2
N=np.load('tmp_lg1.npz'); LO=json.load(open('layout.json')); out=bytearray(); J2=dict(layout=LO,sh=J['sh'],gain=J['gain'])
def put(a):
    a=np.ascontiguousarray(a); o=len(out); out.extend(a.tobytes()); out.extend(bytes(-len(out)%4)); return [o,int(a.size)]
def quant(P): lo=P.min(0); hi=P.max(0); q=np.round((P-lo)/(hi-lo)*65535).astype(np.uint16); return dict(min=lo.tolist(),max=hi.tolist(),p=put(np.concatenate([q,np.zeros((len(q),1),np.uint16)],1)))
def normals(P,I,same=None):
    f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); n=np.zeros_like(P); [np.add.at(n,I[:,k],f) for k in range(3)]
    if same is not None: a,b=same; s=n[a]+n[b]; n[a]=s; n[b]=s
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
i8=lambda n:np.concatenate([np.round(n*127).astype(np.int8),np.zeros((len(n),1),np.int8)],1); root8=lambda c,g:np.round(np.sqrt(np.clip(c/g,0,1))*255).astype(np.uint8)
def warp(l,x,ax): c=np.concatenate([[0],np.cumsum(l['p'+ax])]); return np.interp(x,l[ax],c/c[-1])
def order(P,I): return I[np.lexsort((np.round(np.hypot(*P[I].mean(1)[:,[0,2]].T),1),))]                 # near ones first: what lies behind is then not coloured
# ---- snow
P,I0=SN['P'],SN['I']; nrm=normals(P,I0,(np.arange(nr)*na,np.arange(nr)*na+na-1)); I=[]; back=N['snowb/v'][N['snowb/I']]; I=np.concatenate([N['snow/v'][N['snow/I']],back]); u,m=np.unique(I,return_inverse=True); I=m.reshape(-1,3); p=P[u]; AzD=SN['see'][u,0]; El=SN['see'][u,1]; A2=np.where(AzD>180,AzD-360,AzD); br=ringcol(A2[None],El[None],56)[0]*1.5; low=SN['low'][u,:3]/255.; plain=low**2*1.2
c=p[I].mean(1); r=np.hypot(c[:,0],c[:,2]); a=np.degrees(np.arctan2(c[:,0],-c[:,2])); W_=[-180,-75,-12,55,180]; pc=[I[r<1.6]]+[I[(r>=1.6)&(a>=x)&(a<y)] for x,y in zip(W_,W_[1:])]; s=J['snow']
A2=np.where((A2==180)&(AzD<0),-180.,A2); a2=SN['see'][u,0]; a2=np.where(a2>180.0001,a2-360,a2); k=len(u)
J2['snow']=dict(n=k,**quant(p),ring=put(np.round(np.stack([warp(LO['ring'],a2,'x'),warp(LO['ring'],El,'y')],1)*65535).astype(np.uint16)),nor=put(i8(nrm[u])),
  plain=put(np.concatenate([root8(plain,1.2),SN['light'][u,:1]],1)),wide=put(np.concatenate([root8(plain*.35+br*.65,1.5),SN['light'][u,1:2]],1)),i=[put(order(p,x).astype(np.uint16 if k<65536 else np.uint32).ravel()) for x in pc],wide_index=k>=65536)
J2['height']=dict(nr=nr,na=na,lo=s['lo'],hi=s['hi'],az=put(az),r=put(rr),z=put(A(np.uint16,s['z'])))
print('snow',k,[len(x) for x in pc])
# ---- stones: how the picture saw them (`see`, as ledge.js worked it out until now), the blurred colour, and which pieces need the soft layer
S0=rd_('ledge_stone'); hS,wS=S0.shape[:2]; M=rd_('ledge_mask',False); M=cv2.resize(M,(wS,hS)); B0=cv2.GaussianBlur(S0,(0,0),30.); safe=cv2.erode((M[...,2]>.98).astype(np.uint8),np.ones((9,9),np.uint8)); some=cv2.dilate((M[...,0]>.01).astype(np.uint8),np.ones((9,9),np.uint8)); V=[];n0=0;solid=[];soft=[]
for n in('rocks','copies'):
    q=ST[n]; P,I,uv=q['P'],q['I'],q['uv']; nr_=normals(P,I); A_=seeof(P,I,uv,wS,hS)
    J_=N[n+'/v'][N[n+'/I']]; w=[(1,0,0),(0,1,0),(0,0,1),(.5,.5,0),(0,.5,.5),(.5,0,.5),(1/3,1/3,1/3)]; T=np.stack([sum(uv[J_[:,k]]*g[k] for k in range(3)) for g in w],1); X=np.clip((T[...,0]*wS).astype(int),0,wS-1); Y=np.clip((T[...,1]*hS).astype(int),0,hS-1)
    vis=some[Y,X].any(1); whole=safe[Y,X].all(1)&(q['deep'][J_].min(1)>.85); J_,whole=J_[vis],whole[vis]; u,m=np.unique(J_,return_inverse=True); m=m.reshape(-1,3)+n0
    V.append(np.concatenate([P[u],uv[u],nr_[u],A_[u,None],q['deep'][u,None],samp(B0,uv[u,0][None],1-uv[u,1][None])[0]*1.5],1)); solid.append(m); soft.append(m[~whole]); n0+=len(u); print(n,len(N[n+'/I']),'seen',len(m),'soft',len(m)-whole.sum())
V=np.concatenate(V); solid=np.concatenate(solid); soft=np.concatenate(soft); 
def sect(I): c=V[I][:,:,:3].mean(1); a=np.degrees(np.arctan2(c[:,0],-c[:,2])); return [order(V[:,:3],I[(a>=x)&(a<y)]) for x,y in((-180,-60),(-60,0),(0,180))]
J2['stones']=dict(n=len(V),**quant(V[:,:3]),uv=put(np.round(np.stack([V[:,3],1-V[:,4]],1)*65535).astype(np.uint16)),nor=put(i8(V[:,5:8])),see=put(np.round(np.clip(V[:,8:10],0,1)*65535).astype(np.uint16)),wide=put(np.concatenate([root8(V[:,10:13],1.5),np.zeros((len(V),1),np.uint8)],1)),solid=[put(x.astype(np.uint16).ravel()) for x in sect(solid)],soft=[put(x.astype(np.uint16).ravel()) for x in sect(soft)]); assert len(V)<65536
open(DST+'ledge2.bin','wb').write(gzip.compress(bytes(out),9,mtime=0)); json.dump(J2,open(DST+'ledge2.json','w')); print('stones',len(V),[a[1]//3 for a in J2['stones']['solid']],[a[1]//3 for a in J2['stones']['soft']],'raw',len(out)//1024,'KB packed',os.path.getsize(DST+'ledge2.bin')//1024,'KB')
