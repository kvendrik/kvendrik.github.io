"""laced boot for the men: the scan that out/legs uses (Old Lowa Gore-Tex Boot, inciprocal.com, CC BY 4.0), its marks painted out, made coarse, dirty black leather. Writes charts/boot2.npz (P,N,U,F in metres: toe +z, up +y, sole at 0) and boot2_*.png pictures"""
import numpy as np,cv2,json,struct,os,sys
H=os.path.dirname(os.path.abspath(__file__))+'/';L=H+'../../legs/tmp/dl/lowa/'
import numba as nb
@nb.njit(cache=True)
def _r(U,F,V,n):
    O=np.zeros((n,n,V.shape[1]),np.float32)
    for f in range(len(F)):
        a,b,c=F[f];x0,y0=U[a]*n;x1,y1=U[b]*n;x2,y2=U[c]*n;d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(d)<1e-9:continue
        for y in range(max(0,int(min(y0,y1,y2))-1),min(n,int(max(y0,y1,y2))+2)):
            for x in range(max(0,int(min(x0,x1,x2))-1),min(n,int(max(x0,x1,x2))+2)):
                px=x+.5;py=y+.5;u=((x1-px)*(y2-py)-(x2-px)*(y1-py))/d;v=((x2-px)*(y0-py)-(x0-px)*(y2-py))/d;w=1-u-v
                if u>=-.1 and v>=-.1 and w>=-.1:
                    for q in range(V.shape[1]):O[y,x,q]=u*V[a,q]+v*V[b,q]+w*V[c,q]
    return O
raster=lambda U,F,V,n:_r(U,F,V,n)
def noise3(P,f,seed):
    r=np.random.default_rng(seed);L=r.random((32,32,32));q=P*f+100;i=np.floor(q).astype(int);t=q-i;t=t*t*(3-2*t);o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):o=o+L[(i[:,0]+a)%32,(i[:,1]+b)%32,(i[:,2]+c)%32]*(t[:,0] if a else 1-t[:,0])*(t[:,1] if b else 1-t[:,1])*(t[:,2] if c else 1-t[:,2])
    return o
def glb(p):
    b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bb=b[28+n:]
    def a(i):x=j['accessors'][i];v=j['bufferViews'][x['bufferView']];o=v.get('byteOffset',0)+x.get('byteOffset',0);T={5126:'<f4',5123:'<u2',5125:'<u4'}[x['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[x['type']];return np.frombuffer(bb,T,x['count']*k,o).reshape(-1,k)
    return j,a
if __name__=='__main__':
    j,a=glb(L+'lowa.glb');p=j['meshes'][0]['primitives'][0];P=a(p['attributes']['POSITION']).astype(float);U=a(p['attributes']['TEXCOORD_0']).astype(float);F=a(p['indices']).reshape(-1,3).astype(np.int64);N=a(p['attributes']['NORMAL']).astype(float);print(P.min(0),P.max(0),len(F),U.min(0),U.max(0))
    C=cv2.imread(L+'tex/0.jpeg');NM=cv2.imread(L+'tex/2.jpeg');AO=cv2.imread(L+'tex/3.png');AO=AO[...,2] if AO.ndim==3 else AO;print(C.shape,NM.shape,AO.shape)
    m=np.zeros((1024,1024),np.uint8);k=1024/1288
    for x,y,rx,ry,an in((418,288,52,46,0),(200,375,34,22,25),(197,688,30,15,28),(960,967,46,20,-32)):cv2.ellipse(m,(int(x*k),int(y*k)),(int(rx*k)+1,int(ry*k)+1),an,0,360,255,-1)
    C=cv2.inpaint(C,m,4,cv2.INPAINT_TELEA);NM=cv2.inpaint(NM,m,4,cv2.INPAINT_TELEA);C=C[...,::-1].astype(np.float32)/255;NM=NM[...,::-1].astype(np.float32)/255;AO=AO.astype(np.float32)/255
    # toe +z, left +x, up +y; turned out 9 degrees, under the ankle of the right foot
    Q=np.stack([P[:,1],P[:,2]-P[:,2].min(),P[:,0]],1)*1.03;M=np.stack([N[:,1],N[:,2],N[:,0]],1);c=(Q[:,[0,2]].max(0)+Q[:,[0,2]].min(0))/2;Q[:,0]-=c[0];Q[:,2]-=c[1]
    y=Q[:,1];k=1-.13*np.clip((y-.095)/.05,0,1);Q[:,0]*=k;Q[:,2]=(Q[:,2]+.055)*k-.055
    pos=raster(U,F,np.c_[Q,M].astype(np.float32),1024);ok=pos[...,:3].any(-1);py=np.where(ok,pos[...,1],.05);pz=pos[...,2];ny=pos[...,4]
    # brown leather -> old black leather: dark ground, worn edges and dust stay light and a little brown
    r=np.random.default_rng(4);fb=lambda s:sum(cv2.GaussianBlur(r.normal(size=(1024,1024)).astype(np.float32),(0,0),s/2**i)*(s/2**i)*3.5*.6**i for i in range(4))
    l=C@np.array([.3,.59,.11],np.float32);md=np.median(l[ok]);t=np.clip(l/md,0,3)[...,None];gray=l[...,None]*np.array([1.03,1.,.95],np.float32);col=np.where(1,.165*t**1.35,0)*(gray*.72+C*.28)/np.maximum(l[...,None],.02);b=cv2.GaussianBlur(l,(0,0),20);d=((l-b)/(b+.1))[...,None];col=col*(1+.5*np.clip(d,-.5,.8));col=.40*np.tanh(col/.40)
    n3=lambda s,q:noise3(pos[...,:3].reshape(-1,3)*[1,1.6,1]*1.,s,q).reshape(1024,1024);big=n3(38,1)
    dust=np.clip(.55*big+.55*np.clip((.075-py)/.065,0,1)-.18,0,1)[...,None]*.55;col=col*(1-dust)+np.array([.33,.30,.255])*dust*(.7+.3*t)
    sn=np.clip((n3(75,3)*.35+n3(190,5)*.35+n3(420,6)*.30+.46*np.clip((.028-py)/.024,0,1)+.10*np.clip(ny,0,1)*np.clip((pz-.03)/.08,0,1)-.10*np.clip((py-.05)/.02,0,1)-.77)/.13,0,1)[...,None]*.88;col=col*(1-sn)+np.array([.80,.83,.88])*sn
    rough=np.clip(.66-.14*np.clip(t[...,0]-.8,0,1.)+.25*dust[...,0]*2+.3*sn[...,0],.35,.95);nm=NM*2-1;nm=nm*(1-sn*.6)+np.array([0,0,1.])*sn*.6;nm/=np.linalg.norm(nm,axis=-1,keepdims=True)
    fill=lambda A:cv2.inpaint((np.clip(A,0,1)*255+.5).astype(np.uint8),cv2.erode((~ok).astype(np.uint8),np.ones((3,3)))*0+(~ok).astype(np.uint8)*cv2.dilate(ok.astype(np.uint8),np.ones((13,13))),3,cv2.INPAINT_TELEA)
    a=np.radians(-9);R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]);Q=Q@R.T+np.array([-.161,-.013,-.0015]);M=M@R.T
    # the part inside the gaiter is not needed
    F=F[(Q[F][:,:,1]<.158).any(1)];keep=np.linalg.norm(Q[F].mean(1)*[1,0,1]-[-.150,0,-.085],axis=1)>0;F=F[keep]
    ix=np.unique(np.round(np.c_[Q*20000,U*4096,M*20]),axis=0,return_index=True,return_inverse=True);F=ix[2].reshape(-1)[F];Q,M,U=Q[ix[1]],M[ix[1]],U[ix[1]];print('points',len(Q))
    np.savez_compressed(H+'charts/boot2.npz',P=Q.astype(np.float32),N=M.astype(np.float32),U=U.astype(np.float32),F=F.astype(np.int32),C=fill(col),nm=fill(nm*.5+.5),orm=fill(np.stack([.35+.65*AO,rough,0*rough],-1)));print('boot2',len(F),os.path.getsize(H+'charts/boot2.npz')>>10,'KB')
