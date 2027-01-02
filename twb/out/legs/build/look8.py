"""Colour preview of the finished net without a browser: look8.py out.png [views] [scale]. Same light picture, sun, exposure and tone curve as src/look.js; shadows only from the baked light. From all7.npz + the pictures of glb7.py."""
import sys,json,numpy as np,cv2; from numba import njit; from look7 import EYES; from pattern import *; from tex import TILE
T='../tmp/'; A='../../../assets/sky/ledge_light.hdr'
@njit(cache=True,fastmath=True)
def rast(P,F,V,Z,O,Id,TX,TY,U,X,k0):
    H,W=Z.shape
    for f in range(len(F)):
        a,b,c=F[f]
        if P[a,2]<.06 or P[b,2]<.06 or P[c,2]<.06: continue
        x0,y0,x1,y1,x2,y2=P[a,0],P[a,1],P[b,0],P[b,1],P[c,0],P[c,1]; d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if d>=-1e-9: continue
        for y in range(max(0,int(min(y0,y1,y2))),min(H,int(max(y0,y1,y2))+2)):
            for x in range(max(0,int(min(x0,x1,x2))),min(W,int(max(x0,x1,x2))+2)):
                px=x+.5;py=y+.5;u=((x1-px)*(y2-py)-(x2-px)*(y1-py))/d;v=((x2-px)*(y0-py)-(x0-px)*(y2-py))/d;w=1-u-v
                if u<0 or v<0 or w<0: continue
                iz=u/P[a,2]+v/P[b,2]+w/P[c,2]; z=1/iz
                if z<Z[y,x]:
                    Z[y,x]=z;Id[y,x]=k0;u*=z/P[a,2];v*=z/P[b,2];w*=z/P[c,2]
                    for q in range(V.shape[1]): O[y,x,q]=u*V[a,q]+v*V[b,q]+w*V[c,q]
def lin(c): return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def light():
    h=cv2.imread(A,cv2.IMREAD_UNCHANGED)[...,::-1].astype(float); h=cv2.resize(h,(64,32),interpolation=cv2.INTER_AREA); v=(np.arange(32)+.5)/32; u=(np.arange(64)+.5)/64; ph=(u-.5)*2*np.pi; th=(.5-v)*np.pi; c=np.cos(th)[:,None]
    D=np.stack([c*np.cos(ph)[None],np.repeat(np.sin(th)[:,None],64,1),c*np.sin(ph)[None]],-1).reshape(-1,3); w=(np.repeat(c,64,1)*(np.pi/32)*(2*np.pi/64)).ravel(); return D,h.reshape(-1,3)*w[:,None]/np.pi
def agx(c):
    M=np.array([[.856627153315983,.0951212405381588,.0482516061458583],[.137318972929847,.761241990602591,.101439036467562],[.11189821299995,.0767994186031903,.811302368396859]]); R=np.array([[.6274,.3293,.0433],[.0691,.9195,.0113],[.0164,.0880,.8956]]); Ri=np.linalg.inv(R); Mi=np.linalg.inv(M)
    x=c@R.T@M.T; x=np.clip((np.log2(np.maximum(x,1e-10))+12.47393)/(4.026069+12.47393),0,1); x2=x*x;x4=x2*x2; x=15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232; x=np.maximum(x@Mi.T,0)**2.2; return np.clip(x@Ri.T,0,1)
def film(c):
    l=(c@[.2126,.7152,.0722])[...,None]; y=np.clip(l+(c-l)*1.18,0,1); return y+(y*y*(3-2*y)-y)*.55
def pic(e,sc=1.,pan=None):
    a=np.load(T+'all7.npz'); W,H=int(1280*sc),int(720*sc); c,yaw,pit,fov=EYES[e] if isinstance(e,str) else e; c=np.array(c,float); q,b=np.radians(yaw),np.radians(pit); f=np.array([-np.sin(q)*np.cos(b),np.cos(q)*np.cos(b),np.sin(b)]); r=np.cross(f,[0,0,1.]); r/=np.linalg.norm(r); up=np.cross(r,f); s=(H/2)/np.tan(np.radians(fov/2))
    Z=np.full((H,W),1e9);O=np.zeros((H,W,12));Id=np.zeros((H,W),np.int32); z=np.zeros(1)
    for k,nm in enumerate(('trousers','jacket','bootR','bootL','laces','crumbs','snowrim'),1):
        x=a[nm+'_x'];n=a[nm+'_n'];uv=a[nm+'_u'] if nm+'_u' in a else np.zeros((len(x),2)); co=a[nm+'_c'] if nm+'_c' in a else np.ones((len(x),4)); d=x-c; zz=d@f; P=np.stack([W/2+d@r/np.maximum(zz,1e-3)*s,H/2-d@up/np.maximum(zz,1e-3)*s,zz],1); rast(P,a[nm+'_f'],np.c_[n,uv,co,x],Z,O,Id,z,z,z,z,k)
    if 1:       # snow ground
        yy,xx=np.mgrid[0:H,0:W]; dr=f+((xx+.5-W/2)/s)[...,None]*r-((yy+.5-H/2)/s)[...,None]*up; t=np.where(dr[...,2]<-1e-4,-c[2]/np.minimum(dr[...,2],-1e-4),1e9); g=(t<Z)&(t<6); Id[g]=8; O[g]=0; O[g,2]=1; O[g,5:9]=1; Z[g]=t[g]
    N=O[...,:3]/np.maximum(np.linalg.norm(O[...,:3],axis=-1,keepdims=True),1e-9); uv=O[...,3:5].astype(np.float32); X=O[...,9:12]; col=np.ones((H,W,3)); im=lambda n_,fl=cv2.IMREAD_COLOR:cv2.imread(T+n_,fl)[...,::-1].astype(np.float32)/255
    def samp(t,uv,mask):      # sharp enough without mip levels: 2x over sampling is done by the caller
        h_,w_=t.shape[:2]; return cv2.remap(t,(uv[...,0]*w_-.5).astype(np.float32),(uv[...,1]*h_-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
    def bump(m,ntex,s_=1.):
        global N_
        dx=lambda q:np.gradient(q,axis=1); dy=lambda q:-np.gradient(q,axis=0); q0,q1=dx(X),dy(X); s0,s1=dx(uv.astype(float)),dy(uv.astype(float)); q1p=np.cross(q1,N); q0p=np.cross(N,q0); S=q1p*s0[...,:1]+q0p*s1[...,:1]; Tt=q1p*s0[...,1:]+q0p*s1[...,1:]; de=np.maximum((S*S).sum(-1),(Tt*Tt).sum(-1)); k=np.where(de>0,1/np.sqrt(np.maximum(de,1e-30)),0)[...,None]; mp=ntex*2-1; n2=S*k*mp[...,:1]*s_-Tt*k*mp[...,1:2]*s_*-1*-1+N*mp[...,2:]; n2/=np.maximum(np.linalg.norm(n2,axis=-1,keepdims=True),1e-9); return np.where(m[...,None],n2,N)
    m=(Id==1)|(Id==2); C=json.load(open(T+'charts.json')); wv=samp(im('weave.png'),uv*(C['page']/C['charts'][0]['ppm']/TILE),m)
    ao_=np.ones((H,W,1))
    if m.any(): col=np.where(m[...,None],lin(samp(im('t7_col.png'),uv,m)),col); N=bump(Id==1,samp(im('t7_nor.png'),uv,m)); ao_=np.where((Id==1)[...,None],wv[...,:1],ao_)
    for i,k in((0,3),(1,4)):
        m=Id==k
        if m.any(): u2=uv.copy(); u2[...,0]=(u2[...,0]-.5*i)*2; s_='RL'[i]; col=np.where(m[...,None],lin(samp(im(f'bo_{s_}_col.png'),u2,m)),col); N=bump(m,samp(im(f'bo_{s_}_nor.png'),u2,m)); ao_=np.where(m[...,None],samp(im(f'bo_{s_}_orm.png'),u2,m)[...,:1],ao_)
    vc=O[...,5:8]; col=col*np.where((Id>=3)[...,None],vc,1); col=np.where((Id==6)[...,None],vc*[.88*.985,.935*.985,.975],col); col=np.where((Id==7)[...,None],col*O[...,8:9]+(1-O[...,8:9])*[.80,.83,.88],col); col=np.where((Id==8)[...,None],[.80,.83,.88],col)
    D,E=light(); n3=np.stack([N[...,0],N[...,2],-N[...,1]],-1); G=np.zeros((H,W,3)); fl=n3.reshape(-1,3); q=np.round(fl*24).astype(int); un,inv=np.unique(q,axis=0,return_inverse=True); un=un/np.maximum(np.linalg.norm(un,axis=1,keepdims=True),1e-9); ir=np.maximum(un@D.T,0)@E; G=ir[inv.ravel()].reshape(H,W,3); sd=np.array([.5,.72,-.48]);sd/=np.linalg.norm(sd); sun=np.maximum(n3@sd,0)[...,None]*lin(np.array([1,227/255,205/255]))*.5/np.pi
    o=film(np.clip(np.where(1,(lambda c_:np.where(c_<=.0031308,c_*12.92,1.055*np.maximum(c_,1e-9)**(1/2.4)-.055))(agx(col*(G*ao_+sun)*1.05)),0),0,1)); o[Id==0]=[.45,.55,.7]; return (np.clip(o,0,1)*255).astype(np.uint8)[...,::-1]
if __name__=='__main__':
    V=sys.argv[2] if len(sys.argv)>2 else 'BC'; sc=float(sys.argv[3]) if len(sys.argv)>3 else 1.; R=[cv2.resize(pic(e,2*sc),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA) for e in V]; cv2.imwrite(sys.argv[1],np.vstack([np.hstack(R[i:i+2]) for i in range(0,len(R)//2*2,2)]) if len(R)>1 else R[0])
