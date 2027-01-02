# the snow under his chin when he lies: scanned snow (Poly Haven, CC0) lit by the painted sky (tmp/light.npy). -> assets/place/snow_near.webp : how much of the light on level snow reaches each point (0.5 = level), square tile of T metres;
# tmp/snow_near_h.npy : its heights in metres, which pack.py adds to the net. python build/nearsnow.py [sheet]
import numpy as np,cv2,sys,os
sys.path.insert(0,'build'); from PIL import Image
OUT=os.environ.get('OUT','../../assets/place/')
def read(n,k): return cv2.imread(f'dl/{n}/{k}',cv2.IMREAD_UNCHANGED)
def heights(n,size):
    h=read(n,'disp.png').astype(np.float32); h=h if h.ndim==2 else h[...,0]; h=cv2.resize(h,(size,size),interpolation=cv2.INTER_AREA); lo,hi=np.percentile(h,[1,99]); return (h-h.mean())/(hi-lo)
def wrap(a,s):                                                             # soft blur of a tile that repeats
    n=a.shape[0]; fx=np.fft.rfftfreq(n); fy=np.fft.fftfreq(n)[:,None]; return np.fft.irfft2(np.fft.rfft2(a)*np.exp(-2*(np.pi*s)**2*(fx*fx+fy*fy)),a.shape).astype(np.float32)
l=np.load('tmp/light.npy').astype(np.float64); LH,LW,_=l.shape    # rows from straight up to straight down, columns from -180 to 180 degrees (0 = ahead)
def shade(H,cell,NA=12,far=.12,bounce=.55):
    "light on the height field H (metres, row 0 = far edge, column = right) under that sky, relative to level open snow, with what neighbouring snow throws back"
    H=H.astype(np.float32); n=H.shape[0]; gy=(np.roll(H,1,0)-np.roll(H,-1,0))/(2*cell); gx=(np.roll(H,-1,1)-np.roll(H,1,1))/(2*cell); nz=1/np.sqrt(1+gx*gx+gy*gy); nx,ny=-gx*nz,-gy*nz; E=np.zeros(H.shape+(3,),np.float32); E0=np.zeros(3); steps=np.unique(np.round(np.geomspace(1,far/cell,11)).astype(int)); el=np.radians(90-(np.arange(LH)+.5)/LH*180); up=el>0
    bands=np.linspace(0,np.pi/2,7); V=np.zeros(H.shape,np.float32)
    for k in range(NA):
        a=-np.pi+(k+.5)/NA*2*np.pi; dx,dy=np.sin(a),np.cos(a); hor=np.full(H.shape,-.2,np.float32)
        for s in steps: hor=np.maximum(hor,(np.roll(H,(int(round(dy*s)),-int(round(dx*s))),(0,1))-H)/(np.hypot(round(dy*s),round(dx*s))*cell+1e-9).astype(np.float32))
        hor=np.arctan(hor).astype(np.float32); side_=(nx*np.float32(dx)+ny*np.float32(dy)).astype(np.float32); c0,c1=int(k/NA*LW),int((k+1)/NA*LW); col=l[:,c0:c1].mean(1)
        for b in range(6):
            m=(el>=bands[b])&(el<bands[b+1]); e=(bands[b]+bands[b+1])/2; w=(col[m]*np.cos(el[m])[:,None]).sum(0)*(np.pi/LH)*(2*np.pi/NA); ce,se,b1=np.float32(np.cos(e)),np.float32(np.sin(e)),np.float32(bands[1]); vis=np.clip((e-hor)/b1+np.float32(.5),0,1); c=vis*np.clip(side_*ce+nz*se,0,None)
            for i in range(3): E[...,i]+=c*np.float32(w[i])
            E0+=np.sin(e)*w; V+=vis*se*ce
    V/=V.max(); r=E/E0; q=bounce*(1-V)[...,None]; return r+q*np.stack([wrap(r[...,i],.02/cell) for i in range(3)],-1)
if __name__=='__main__' and 'sheet' in sys.argv:
    S=[]
    for n in('snow_01','snow_02','snow_03','snow_04','snow_05','snow_field_aerial'):
        T=1.6; s=768; H=heights(n,s)*.035; r=shade(H,T/s); S.append((np.clip(r*np.array([.36,.45,.60]),0,1)**(1/2.2)*255).astype(np.uint8)); print(n,r.mean((0,1)),r.std((0,1)),flush=True)
    Image.fromarray(np.concatenate([np.concatenate(S[:3],1),np.concatenate(S[3:],1)])).save('tmp/w/ns.jpg',quality=88)
elif __name__=='__main__':
    T,s=1.7,2048; g=lambda seed,lam:(lambda a:a/a.std())(wrap(np.random.default_rng(seed).standard_normal((512,512)),lam/T*512)); up=lambda a:cv2.resize(np.pad(a,1,'wrap'),(int(s*514/512),)*2,interpolation=cv2.INTER_CUBIC)[4:4+s,4:4+s]
    crust,smooth,grain=heights('snow_03',s)*.036,heights('snow_02',s)*.022,heights('snow_field_aerial',s); fine=grain-wrap(grain,.012/T*s)
    m=np.clip(up(g(3,.11))*.62+.55+.25*up(g(4,.035)),0,1); m=m*m*(3-2*m); H=crust*m+smooth*(1-m)+fine*.010*(1-.5*m)+up(g(5,.09))*.0035    # trodden crust with smooth places between
    H-=wrap(H,.30/T*s)*.6; r=np.zeros((s,s,3)); q=s//2
    r=shade(H,T/s,far=.16); a=np.asarray(Image.fromarray(cv2.cvtColor(read('snow_03','diff.jpg'),cv2.COLOR_BGR2RGB)).resize((s,s),3),np.float32)/255.; y=a.mean(-1); y=np.clip(1+(y/wrap(y,.05/T*s)-1)*.35*m,.8,1.2)[...,None]    # (the scan's own small dark spots, faint)
    r*=y; r/=np.median(r,(0,1)); q_=r.mean(-1,keepdims=True); r*=q_**.55; r/=np.median(r,(0,1));   # a little deeper, as light that comes low over the edge draws it
    print('light',r.mean((0,1)).round(3),r.std((0,1)).round(3),np.percentile(r[...,1],[1,10,50,90,99]).round(2)); Image.fromarray((np.clip(r*.5,0,1)*255+np.random.default_rng(1).random(r.shape)).clip(0,255).astype(np.uint8)).save(OUT+'snow_near.webp',quality=90,method=6)
    h=wrap(H,.006/T*s)[::4,::4].astype(np.float32); np.save('tmp/snow_near_h.npy',h); print('heights',np.percentile(h,[0,1,50,99,100]).round(4),os.path.getsize(OUT+'snow_near.webp')//1024,'KB')
