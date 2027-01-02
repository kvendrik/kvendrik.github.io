"""The scanned boot, cleaned of its brand marks, placed under each shin, snowed on. Writes ../tmp/boot_{R,L}.npz and bo_{R,L}_{col,nor,orm}.png"""
import numpy as np,cv2,glb
from numba import njit
from body import *
from tex import lin,srgb,sst
T='../tmp/'; N=int(__import__('os').environ.get('BN',2048)); SCALE=.97      # 30.5 cm from heel to toe
j,a=glb.read(T+'dl/lowa/lowa.glb'); p=j['meshes'][0]['primitives'][0]; P0=a(p['attributes']['POSITION']).astype(float);U=a(p['attributes']['TEXCOORD_0']).astype(float);F=a(p['indices']).reshape(-1,3).astype(np.int64); N0=a(p['attributes']['NORMAL']).astype(float)
C=cv2.imread(T+'dl/lowa/tex/0.jpeg');NM=cv2.imread(T+'dl/lowa/tex/2.jpeg');AO=cv2.imread(T+'dl/lowa/tex/3.png'); AO=AO[...,2] if AO.ndim==3 else AO
m=np.zeros((1024,1024),np.uint8); k=1024/1288
for x,y,rx,ry,an in ((418,288,52,46,0),(200,375,34,22,25),(197,688,30,15,28),(960,967,46,20,-32)): cv2.ellipse(m,(int(x*k),int(y*k)),(int(rx*k)+1,int(ry*k)+1),an,0,360,255,-1)
C=cv2.inpaint(C,m,4,cv2.INPAINT_TELEA); NM=cv2.inpaint(NM,m,4,cv2.INPAINT_TELEA); r=np.random.default_rng(1); C=np.where(m[...,None]>0,np.clip(C+r.normal(0,5,(1024,1024,1)),0,255),C).astype(np.uint8)
C=cv2.resize(C,(N,N),interpolation=cv2.INTER_CUBIC);NM=cv2.resize(NM,(N,N),interpolation=cv2.INTER_CUBIC);AO=cv2.resize(AO,(N,N))/255.
@njit(cache=True)
def raster(U,F,V,n,k):
    O=np.zeros((n,n,k),np.float32);M=np.zeros((n,n),np.uint8)
    for f in range(len(F)):
        a,b,c=F[f];x0,y0=U[a]*n;x1,y1=U[b]*n;x2,y2=U[c]*n;d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(d)<1e-9: continue
        for y in range(max(0,int(min(y0,y1,y2))-1),min(n,int(max(y0,y1,y2))+2)):
            for x in range(max(0,int(min(x0,x1,x2))-1),min(n,int(max(x0,x1,x2))+2)):
                px=x+.5;py=y+.5;u=((x1-px)*(y2-py)-(x2-px)*(y1-py))/d;v=((x2-px)*(y0-py)-(x0-px)*(y2-py))/d;w=1-u-v;e=-.25 if M[y,x]==0 else -1e-4
                if u>=e and v>=e and w>=e:
                    M[y,x]=1
                    for q in range(k): O[y,x,q]=u*V[a,q]+v*V[b,q]+w*V[c,q]
    return O,M
SINK=dict(R=-.018,L=-.011)      # deepest point of the sole against the snow at height 0
def refine(P,N,U,F,long=.0062,a=.8):
    """round the angular outline: edges longer than `long` get a middle point, pushed out to the curve that the vertex normals describe"""
    N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9); key=np.unique(np.round(P,6),axis=0,return_inverse=True)[1].reshape(-1); A=np.zeros((key.max()+1,3))
    for c in range(3): np.add.at(A[:,c],key,N[:,c])
    A/=np.linalg.norm(A,axis=1,keepdims=True)+1e-9; S=A[key]
    e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,inv=np.unique(e,axis=0,return_inverse=True); inv=inv.reshape(3,-1).T; i,j=u.T; m=(P[i]+P[j])/2; L=np.linalg.norm(P[i]-P[j],axis=1); cut=L>long
    pj=lambda k:m-S[k]*((m-P[k])*S[k]).sum(1,keepdims=True); q=(pj(i)+pj(j))/2; m=np.where(((S[i]*S[j]).sum(1)>.4)[:,None],m+a*(q-m),m); n_=N[i]+N[j]; n_/=np.linalg.norm(n_,axis=1,keepdims=True)+1e-9
    new=np.full(len(u),-1); new[cut]=len(P)+np.arange(cut.sum()); T=[]
    for f,(x,y,z) in zip(F,inv):
        v=list(f); w=[new[x],new[y],new[z]]; s=sum(k>=0 for k in w)
        if s==0: T.append(v); continue
        if s==3: T+= [[v[0],w[0],w[2]],[w[0],v[1],w[1]],[w[2],w[1],v[2]],w]; continue
        r=[k>=0 for k in w].index(True) if s==1 else ([k<0 for k in w].index(True)+1)%3; v=v[r:]+v[:r]; w=w[r:]+w[:r]
        T+= [[v[0],w[0],v[2]],[w[0],v[1],v[2]]] if s==1 else [[v[0],w[0],v[2]],[w[0],w[1],v[2]],[w[0],v[1],w[1]]]
    return np.concatenate([P,m[cut]]),np.concatenate([N,n_[cut]]),np.concatenate([U,((U[i]+U[j])/2)[cut]]),np.array(T,np.int64)
def noise3(P,cell,seed):
    q=P/cell+100; i=np.floor(q).astype(np.int64); f=q-i; f=f*f*(3-2*f); o=0
    for dx in(0,1):
        for dy in(0,1):
            for dz in(0,1):
                h=((i[...,0]+dx)*73856093)^((i[...,1]+dy)*19349663)^((i[...,2]+dz)*83492791)^(seed*2654435761); h=(h^(h>>13))*1274126177; h=(h^(h>>16))&0xffff
                o=o+(h/65535.*2-1)*(f[...,0] if dx else 1-f[...,0])*(f[...,1] if dy else 1-f[...,1])*(f[...,2] if dz else 1-f[...,2])
    return o
fb=lambda P,c,s:(noise3(P,c,s)+.6*noise3(P,c/2.1,s+1)+.36*noise3(P,c/4.3,s+2)+.22*noise3(P,c/9,s+3))/1.2
def place(s):
    fwd=n(TOE[s]); up=n(np.array([.02 if s=='R' else -.03,-.012,1.]))   # version 7: flat on the snow, the toes a hair up
    up=n(up-fwd*np.dot(up,fwd)); left=np.cross(up,fwd); return np.stack([fwd,left,up],1)
def dusting(P,Nn,s,ao,crease):
    """0..1: how much powder lies here. Only on top of the toe, on the ledge above the rubber edge, in creases and between the laces, thicker near the ground. Soft everywhere: grains decide the edge"""
    up=np.clip(Nn[...,2],-1,1); low=np.clip(P[...,2],0,1); toe=((P-ANK[s])*place(s)[:,0]).sum(-1); n0=fb(P,.026,5); n1=fb(P,.009,9)
    q=(P-ANK[s])@place(s); lz=q[...,2]; zr=-.0545+.0120*sst(.130,.215,q[...,0])+.010; edge=np.exp(-((lz-zr-.0015)/.0040)**2)*sst(.0,.5,up)      # ledge above the rubber edge, where snow stays packed
    lump=sst(.25,1.25,n0+.45*n1+.55*sst(.10,.195,toe)); mid=np.exp(-(q[...,1]/.020)**2)*sst(.045,.065,q[...,0])*sst(.160,.140,q[...,0])      # in heaps, not like salt; and between the laces
    d=sst(.45,.95,up)*np.clip(.05+.10*n1+.92*lump,0,1)*.80; d=np.maximum(d,edge*np.clip(.62+.55*n0+.25*n1,0,1)); d=np.maximum(d,mid*sst(.2,.8,up)*np.clip(.28+.55*n1+.3*n0,0,.8)); d=d+sst(.10,.7,up)*(np.clip((1-ao)*1.2,0,.42)+.50*crease)*np.clip(.45+.8*n0+.5*n1,0,1.5); d=d+.60*np.exp(-low/.012)*(1+.6*n1)
    return np.clip(d,0,1)
if __name__=='__main__':
  P0,N0,U,F=refine(P0,N0,U,F); print('boot',len(F),'tris'); from tex import splat
  for s in 'RL':
    B=P0.copy(); Q0=N0.copy(); fc=F.copy()
    if s=='L': B[:,1]*=-1; Q0[:,1]*=-1; fc=fc[:,::-1]
    R=place(s); L=(B-[-.075,0,.100])*SCALE-[.017,0,0]; sh=R.T@n(KNEE[s]-ANK[s]); th=min(np.arctan2(-sh[0],sh[2]),.66); ro=np.arctan2(sh[1],sh[2])*.5
    w=sst(-.045,.075,L[:,2]+.25*np.minimum(L[:,0],0)); a=-th*w; c_,s_=np.cos(a),np.sin(a); sq=1-.10*sst(.03,.11,L[:,2])   # the leather shaft follows the shin, the ankle folds
    def bend(v): return np.stack([c_*v[:,0]+s_*v[:,2],v[:,1],-s_*v[:,0]+c_*v[:,2]],1)
    # the leather breaks where the toes bend: two crooked creases across the vamp, in the shape itself
    def dent(q): 
        t=q[...,0]-.098-.10*np.abs(q[...,1])+.004*np.sin(q[...,1]*170); f=sst(-.055,-.020,q[...,2])*sst(.050,.034,np.abs(q[...,1])); return f*(-.0022*np.exp(-(t/.0040)**2)+.0011*np.exp(-((t-.009)/.006)**2)-.0017*np.exp(-((t+.019+.05*q[...,1])/.0036)**2)+.0010*np.exp(-((t+.010)/.0055)**2))
    L2=L+Q0*dent(L)[:,None]; L2[:,:2]*=sq[:,None]; Lr=L.copy(); L=bend(L2); L[:,1]+=np.tan(ro)*np.maximum(L[:,2],0)*w; Q0=bend(Q0); X=L@R.T+ANK[s]; Nn=Q0@R.T; X[:,2]+=SINK[s]-X[:,2].min(); X[:,2]=np.where(X[:,2]<-.010,-.010-.006*np.tanh((-.010-X[:,2])/.006),X[:,2])   # the soles are sunk in the snow: what is under it is pressed flat
    O,M=raster(U,fc,np.concatenate([X,Nn,Lr],1).astype(np.float32),N,9); pos=O[...,:3];nn=O[...,3:6]; loc=O[...,6:]; nn/=np.linalg.norm(nn,axis=-1,keepdims=True)+1e-9
    nm=NM[...,::-1].astype(np.float32)/127.5-1; ppm=N/.62; src=C.astype(np.float32); src=np.clip(src+1.0*(src-cv2.GaussianBlur(src,(0,0),2.0)),0,255)
    c=lin(src[...,::-1]); lum=c.mean(-1); sat=(c.max(-1)-c.min(-1))/(c.max(-1)+1e-4)
    # rubber: the dark, almost colourless parts low on the boot (edge round the toe, sole)
    zr=-.0545+.0120*sst(.130,.215,loc[...,0])+.004*sst(-.03,-.08,loc[...,0])+.0006*fb(pos,.02,77); rub=sst(.0006,-.0006,loc[...,2]-zr)*M   # black rubber edge all round, higher at the toe
    lip=np.exp(-((loc[...,2]-zr)/.0011)**2)*M; ribs=sst(.35,.75,np.abs(((loc[...,2]-zr)/.0052)%1-.5)*2)*rub*sst(-.004,-.009,loc[...,2]-zr)
    lace=sst(1.10,1.5,lum/(cv2.GaussianBlur(lum,(0,0),14)+1e-4))*sst(-.02,.0,loc[...,2])
    n1=fb(pos,.0045,71); n2=fb(pos,.030,73); fine=noise3(pos,.0013,72)
    leather=lin([71,66,50])*(lum/.075)[...,None]**.85; leather=leather*.92+c*.16; leather*=(1+.10*n1+.20*n2+.05*fine)[...,None]
    worn=sst(.35,1.1,fb(pos*[1,1,2.],.012,75)+.9*sst(.10,.19,((pos-ANK[s])*R[:,0]).sum(-1)))*(1-rub); leather=leather*(1-.44*worn[...,None])+lin([124,116,97])*(.44*worn*(.7+.3*fine))[...,None]
    dn=dent(loc); cr=np.clip(-dn/.0022,0,1); leather*=(1-.42*cr)[...,None]
    rubber=lin([47,47,48])*(np.clip(lum/.022,.5,1.9)**.5*(1+.14*n1))[...,None]; c=leather*(1-rub[...,None])+rubber*rub[...,None]; c*=(1-.75*lip-.62*ribs)[...,None]; c=np.clip(c,.005,.42)
    ao=np.clip(AO,0,1); d=dusting(pos,nn,s,ao,cr)*M; wet=np.clip(cv2.GaussianBlur(d.astype(np.float32),(0,0),14)*1.6,0,1)*(1-.6*rub); c*=(1-.38*wet)[...,None]
    # powder: tiny grains whose share follows d, no haze and no patches; then crumbs of 1 to 3 mm where it is thick
    r=np.random.default_rng(4+ord(s)); nz=lambda q,k:(lambda z:z/z.std())(cv2.GaussianBlur(np.random.default_rng(ord(s)*7+k).standard_normal((N,N)).astype(np.float32),(0,0),max(q*ppm,.5)))
    g=.55*nz(.0003,1)+.60*nz(.0006,2)+.45*nz(.0014,3)+.25*nz(.0035,4); g/=g.std(); film=sst(.0,.55,g+(d-.60)*3.4)*sst(.03,.14,d)*np.clip(.55+.5*d,0,.92)
    n_=90000; px=r.integers(0,N,n_);py=r.integers(0,N,n_); ok=(r.random(n_)<np.clip(d[py,px],0,1)**1.7*.34)&(M[py,px]>0)&(nn[py,px,2]>-.05); k=ok.sum(); Gs=np.zeros((N,N),np.float32); rad=np.clip(.00042*r.lognormal(0,.50,k),.0003,.0015); splat(Gs,px[ok]*1.,py[ok]*1.,rad*ppm,rad*.8,r.uniform(.7,1.4,k),r.uniform(0,3,k),r.uniform(.4,.8,k)); cg=sst(.00006,.0004,Gs); cov=np.maximum(film,cg)*M
    sn=lin([244,247,251]); shade=np.clip(1+(Gs-cv2.GaussianBlur(Gs,(0,0),4))*160,.80,1.05)[...,None]; c=c*(1-cov[...,None])+sn*shade*cov[...,None]
    hide=dn*M; H=.9*Gs+film*.00022*(1+.5*g)+hide*.0; HH=cv2.GaussianBlur(H.astype(np.float32),(0,0),.8)+((noise3(pos,.0019,71)+.6*noise3(pos,.0009,72))*.00007*(1-cov)*M).astype(np.float32)-.0003*cr.astype(np.float32)+(.0012*rub-.0007*lip-.0010*ribs).astype(np.float32); dx=cv2.Sobel(HH,cv2.CV_32F,1,0)/8*ppm;dy=cv2.Sobel(HH,cv2.CV_32F,0,1)/8*ppm; q=np.hypot(dx,dy); kk=np.where(q>1e-6,1.0*np.tanh(q/1.0)/np.maximum(q,1e-6),1); kn=1-.7*cov; nx=nm[...,0]*1.15*kn-dx*kk; ny=nm[...,1]*1.15*kn+dy*kk; nz_=np.maximum(nm[...,2],.3); l=np.sqrt(nx*nx+ny*ny+nz_*nz_); out=np.stack([nx/l,ny/l,nz_/l],-1)*.5+.5
    rough=np.clip(.66-.16*wet+.12*n1-.06*rub+.14*lace,.3,1)*(1-cov)+.85*cov
    def fill(A):  # bleed over the chart edges
        A=(np.clip(A,0,1)*255+.5).astype(np.uint8); b=A.copy(); mm=M.copy()
        for _ in range(8):
            w=cv2.blur(mm.astype(np.float32),(3,3)); z=cv2.blur(b.astype(np.float32)*mm[...,None],(3,3))/np.maximum(w,1e-6)[...,None]; e=(mm==0)&(w>0); b[e]=z[e]; mm[e]=1
        b[mm==0]=A[M>0].mean(0); return b
    for nme,A in(('col',srgb(c)),('nor',out),('orm',np.stack([np.clip(ao**1.2*(1-cov)+cov,0,1),rough,0*rough],-1))): cv2.imwrite(T+f'bo_{s}_{nme}.png',fill(A)[...,::-1])
    dv=dusting(X,Nn,s,np.ones(len(X)),np.clip(-dent(Lr)/.0022,0,1)); from laces import laces; la=laces(X,fc,s,R,ANK[s]); np.savez(T+f'boot_{s}.npz',x=X,n=Nn,uv=U,f=fc,dust=dv,lx=la[0],ln=la[1],lc=la[2],lf=la[3]); print('laces',len(la[3]),'tris'); print(s,X.min(0).round(3),X.max(0).round(3),'snow share',cov[M>0].mean().round(2),'rubber',rub[M>0].mean().round(2))
