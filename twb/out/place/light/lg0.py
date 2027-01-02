# what of the ledge can be seen at all, from every place where his eye is during the game. -> tmp_lseen.npz
from kit import *
import time; J=json.load(open(DST+'ledge.json')); b=open(DST+'ledge.bin','rb').read(); b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b; A=lambda t,r:np.frombuffer(b,t,r[1],r[0]); s=J['snow']; az,rr=A(np.float32,s['az']),A(np.float32,s['r']); Zs=(s['lo']+A(np.uint16,s['z'])/65535.*(s['hi']-s['lo'])).reshape(s['nr'],s['na']); nr,na=Zs.shape
AZ,R=np.meshgrid(az,rr); PS=np.stack([R*np.sin(AZ),Zs,-R*np.cos(AZ)],-1).reshape(-1,3); j,i=np.meshgrid(np.arange(nr-1),np.arange(na-1),indexing='ij'); a=(j*na+i).ravel(); IS=np.stack([a,a+1,a+na+1,a,a+na+1,a+na],1).reshape(-1,3).astype(np.int32)
SN=dict(P=PS,I=IS,see=np.stack([np.degrees(AZ),np.degrees(np.arctan2(Zs-.8,np.maximum(R,1e-4)))],-1).reshape(-1,2),light=A(np.uint8,s['light']).reshape(-1,4),low=A(np.uint8,s['low']).reshape(-1,4)); ST={}
for n in('rocks','copies'):
    q=J['relief'][n]; p=A(np.uint16,q['p']).reshape(-1,4)[:,:3]/65535.*(np.array(q['max'])-q['min'])+q['min']; ST[n]=dict(P=np.stack([p[:,0],p[:,2],-p[:,1]],1),I=np.cumsum(A(np.int32,q['i'])).reshape(-1,3).astype(np.int32),uv=A(np.uint16,q['uv']).reshape(-1,2)/65535.,deep=A(np.uint8,q['deep'])/255.)
EYES=[(x,y,z) for x,y,z in [(0,.8,0),(.03,.79,-.03),(0,.65,-.17),(-.02,.6,-.22),(-.2,.72,-.28),(-.12,.75,-.12),(.03,.81,.02),(-.05,.6,-.33),(-.09,.55,-.46),(-.1,.52,-.54),(-.17,.46,-.7),(-.15,.5,-.61),(.03,.43,-.67),(0,.7,-.4),(.1,.7,-.3),(.03,.3,-.65),(-.25,.55,-.3),(.12,.55,-.5),(0,.9,.05)]]
def seeof(P,I,uv,wS=3120,hS=1050):
    "how openly the picture saw every corner of a stone (`see`.x in ledge.js): the narrow side of the picture's points on the surface, metres to points"
    U=np.stack([uv[:,0],1-uv[:,1]],1); a,b,c=I.T; e=P[b]-P[a]; f=P[c]-P[a]; l=np.linalg.norm(e,axis=1)+1e-9; x=(e*f).sum(1)/l; y=np.sqrt(np.maximum(1e-12,(f*f).sum(1)-x*x)); u1=(U[b,0]-U[a,0])*wS; v1=(U[b,1]-U[a,1])*hS; u2=(U[c,0]-U[a,0])*wS; v2=(U[c,1]-U[a,1])*hS
    p=u1/l; r=v1/l; s=(u2-p*x)/y; t=(v2-r*x)/y; E_=p*p+r*r+s*s+t*t; dt=np.abs(p*t-r*s); R_=np.sqrt(np.maximum(0,E_*E_/4-dt*dt)); z=np.sqrt(np.maximum(0,E_/2-R_)/np.maximum(1e-9,E_/2+R_)); A_=np.zeros(len(P)); C=np.zeros(len(P))
    for k in range(3): np.add.at(A_,I[:,k],z); np.add.at(C,I[:,k],1)
    A_/=np.maximum(1,C)
    for _ in range(2):
        s=A_[I].sum(1)/3; B_=A_.copy(); C=np.ones(len(P)); [(np.add.at(B_,I[:,k],s),np.add.at(C,I[:,k],1)) for k in range(3)]; A_=B_/C
    return A_
def solid_(n):
    "triangles of a stone that always cover what is behind them: wholly solid in the picture and deep enough inside it that they never dissolve"
    import cv2
    from PIL import Image
    q=ST[n]; I,uv=q['I'],q['uv']; M=np.asarray(Image.open(SRC+'ledge_mask.webp').convert('RGB')); h,w=M.shape[:2]; safe=cv2.erode((M[...,2]>250).astype(np.uint8),np.ones((9,9),np.uint8)); g=[(1,0,0),(0,1,0),(0,0,1),(.5,.5,0),(0,.5,.5),(.5,0,.5),(1/3,1/3,1/3)]
    T=np.stack([sum(uv[I[:,k]]*x[k] for k in range(3)) for x in g],1); X=np.clip((T[...,0]*w).astype(int),0,w-1); Y=np.clip(((1-T[...,1])*h).astype(int),0,h-1); return safe[Y,X].all(1)&(q['deep'][I].min(1)>.9)
if __name__=='__main__':
    # first the snow with the solid insides of the stones, then the soft rest of the stones against that: it hides nothing. The stones stand up to 5 cm nearer, as the shader draws them
    N=1100; K=list(ST); hard={n:solid_(n) for n in K}; cnt=dict(snow=np.zeros(len(SN['I']),np.int64),**{n:np.zeros(len(ST[n]['I']),np.int64) for n in K}); t0=time.time(); F=[np.array(f,float) for f in([[1,0,0],[0,1,0],[0,0,-1]],[[0,0,1],[0,1,0],[1,0,0]],[[0,0,-1],[0,1,0],[-1,0,0]],[[-1,0,0],[0,1,0],[0,0,1]],[[1,0,0],[0,0,-1],[0,-1,0]])]
    for e in EYES:
        near={}
        for n in K: q=ST[n]['P']-e; dd=np.linalg.norm(q,axis=1); near[n]=ST[n]['P']-q/np.maximum(dd,1e-6)[:,None]*np.minimum(dd*.02,.05)[:,None]
        for f in F:
            def pr(P): d=(P-e)@f.T; w=np.where(d[:,2]>.03,1/np.maximum(d[:,2],.03),0); return np.stack([(d[:,0]*w*.5+.5)*N,(.5-d[:,1]*w*.5)*N,w],1)
            Z=np.zeros((N,N),np.float32); D=np.full((N,N),-1,np.int32); V={n:pr(near[n]) for n in K}; ras(N,N,pr(SN['P']),SN['I'],Z,D,0); o=[0,len(SN['I'])]
            for n in K: ras(N,N,V[n],ST[n]['I'][hard[n]],Z,D,o[-1]); o.append(o[-1]+int(hard[n].sum()))
            d=np.bincount(D[D>=0],minlength=o[-1]); cnt['snow']+=d[:o[1]]
            for k,n in enumerate(K): cnt[n][hard[n]]+=d[o[k+1]:o[k+2]]
            for n in K:
                Z2=Z.copy(); D[:]=-1; ras(N,N,V[n],ST[n]['I'][~hard[n]],Z2,D,0); cnt[n][~hard[n]]+=np.bincount(D[D>=0],minlength=int((~hard[n]).sum()))
    print(round(time.time()-t0,1),'s'); np.savez_compressed('tmp_lseen.npz',**cnt)
    for n,c in cnt.items(): print(n,len(c),(c>0).sum())
