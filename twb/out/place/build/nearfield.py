# the trodden snow round his place, one picture without repeats: crumbly crust, boot prints, loose clumps, soft hollows, lit by the same painted sky as snow_near.webp. -> assets/place/snow_tread.webp (0.5 = level open snow)
# covers x -2.2..3.0 , z -4.0..1.2 (three.js metres; row 0 = far edge z -4). ledge.js lays it on the net there, whatever way he looks. python build/nearfield.py [size]
import numpy as np,cv2,sys,os
sys.path.insert(0,'build'); from nearsnow import heights,wrap,shade,read; import things; from PIL import Image; from scipy.ndimage import gaussian_filter as gf
OUT=os.environ.get('OUT','../../assets/place/'); s=int(sys.argv[1]) if len(sys.argv)>1 else 4096; T=5.2; c=T/s; X0,Y1=-2.2,4.0; xs=(np.arange(s)+.5)*c+X0; ys=Y1-(np.arange(s)+.5)*c; X,Y=np.meshgrid(xs.astype(np.float32),ys.astype(np.float32)); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); R=np.random.default_rng(77)
def noise(lam,seed,an=1.,ang=0.):
    n=512; f=np.fft.fftfreq(n,8./n); fx,fy=np.meshgrid(f,f); C,S=np.cos(ang),np.sin(ang); K=np.hypot((fx*C+fy*S)*an,-fx*S+fy*C)*lam; z=np.real(np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).standard_normal((n,n)))*np.exp(-(np.log(np.maximum(K,1e-6))/.55)**2))); z=(z/z.std()).astype(np.float32); return cv2.GaussianBlur(cv2.remap(z,(X+4)/8*n,(Y+4)/8*n,cv2.INTER_CUBIC,borderMode=cv2.BORDER_WRAP),(0,0),.0125/c)   # (cv2 counts in 1/32 points: without the blur its steps show as a weave)
def scan(n,size_m,ang,ox,oy):
    h=heights(n,2048); C,S=np.cos(ang),np.sin(ang); u=((X*C+Y*S)/size_m+ox)%1*2048; v=((-X*S+Y*C)/size_m+oy)%1*2048; h=np.pad(h,2,'wrap'); return cv2.GaussianBlur(cv2.remap(h,u.astype(np.float32)+1.5,v.astype(np.float32)+1.5,cv2.INTER_LINEAR),(0,0),.8)
# two takes of the same scan, turned, joined where a slow noise says so: no eye finds the repeat
k=sm(-.35,.35,noise(.9,1)); crust=scan('snow_03',1.75,.0,.1,.2)*k+scan('snow_03',1.95,2.2,.6,.4)*(1-k); smooth=scan('snow_02',1.6,.7,.3,.1)*k+scan('snow_02',1.9,2.9,.8,.5)*(1-k); g=scan('snow_field_aerial',1.7,.4,0,0); fine=gf(g,.0014/c)-gf(g,.012/c)
near=np.exp(-((X-.20)/.70)**4-((Y-.48)/.98)**4)                              # where he sat down, unrolled the canvas, turned round
D=np.zeros((s,s),np.float32); flat=np.zeros((s,s),np.float32); rim=np.zeros((s,s),np.float32)
def boot(x,y,a,d,left,L=.305):
    n=int(.27/c); i,j=int((x-X0)/c),int((Y1-y)/c)
    if i<-n or j<-n or i>s+n or j>s+n: return
    i0,i1,j0,j1=max(i-n,0),min(i+n,s),max(j-n,0),min(j+n,s)
    if i1-i0<4 or j1-j0<4: return
    b=np.s_[j0:j1,i0:i1]; dx,dy=X[b]-x,Y[b]-y; u=dx*np.sin(a)+dy*np.cos(a); v=(dx*np.cos(a)-dy*np.sin(a))*(1 if left else -1); u=u/L*.30; wob=.0045*noiseA[b]+.003*noiseB[b]
    w=np.interp(u,[-.150,-.142,-.12,-.08,-.03,.02,.07,.11,.138,.150],[0,.024,.039,.041,.039,.045,.051,.047,.027,0]); mid=np.interp(u,[-.15,0,.15],[0,.004,-.010]); sd=np.maximum(np.abs(v-mid)-w,np.abs(u)-.150)+wob; ins=sm(.013,-.016,sd); lug=(np.sin(u*2*np.pi/.031+3*np.abs(v)/.05)>.1)*(np.abs(v-mid)<w-.008)*1.
    D[b]=np.minimum(D[b]*(1-.0*ins),-d*ins*(1+.25*u/.15)+.0022*gf(lug.astype(np.float32),.0022/c)*ins*np.clip(.5+.9*noiseB[b],0,1)); flat[b]=np.maximum(flat[b],ins); rim[b]=np.maximum(rim[b],np.exp(-((sd-.020)/.018)**2)*(1-ins)*np.clip(.55+.6*noiseB[b],0,1.6))
noiseA,noiseB=noise(.06,11),noise(.08,12)
def trail(P,seed,st=.52,d=.036,wide=.10):
    r=np.random.default_rng(seed); P=np.asarray(P,float); q=np.linalg.norm(np.diff(P,axis=0),axis=1); cs=np.concatenate([[0],np.cumsum(q)])
    for i,t in enumerate(np.arange(.1,cs[-1],st)): p=np.array([np.interp(t,cs,P[:,k_]) for k_ in(0,1)]); e=np.array([np.interp(t+.15,cs,P[:,k_]) for k_ in(0,1)])-np.array([np.interp(t-.15,cs,P[:,k_]) for k_ in(0,1)]); a=np.arctan2(e[0],e[1]); sd=1 if i%2 else -1; p=p+np.array([np.cos(a),-np.sin(a)])*wide*sd+r.normal(0,.03,2); boot(p[0],p[1],a+.14*sd+r.normal(0,.08),d*r.uniform(.7,1.35),sd<0)
# he came from behind on the right, went forward to look over the edge, came back, knelt and shuffled about
trail([(3.1,-.6),(2.2,-.1),(1.45,.5),(1.05,1.1)],1); trail([(1.0,1.2),(1.15,2.0),(1.0,2.8),(.55,3.5),(.2,4.2)],2); trail([(.30,4.1),(.32,3.3),(.62,2.5),(.92,1.75)],3); trail([(1.2,1.5),(1.9,1.9),(2.6,2.6),(3.2,3.0)],4)
for x_,y_,a_,l_ in((.70,1.46,-.7,1),(.84,1.22,-.3,0),(1.02,.62,2.6,1),(1.18,.35,2.9,0),(1.35,.05,.4,1)): boot(x_,y_,a_,R.uniform(.024,.040),l_)
KEEP,FORM,ADD=things.form(X,Y); BEDD=things.bed(X,Y); inb=sm(.02,-.03,BEDD); flat=np.maximum(flat*(1-inb),inb*.9); rim*=1-inb; D*=1-inb      # the bed for the canvas, his seat, his boots (things.py)
trod=np.clip(gf(flat,.16/c)*2.2+near*.75,0,1)
# loose clumps, thrown out of the prints and lying about
CL=np.zeros((s,s),np.float32); dens=(.10+.9*gf(np.maximum(rim,0),.10/c)+.35*near); dens=dens*(1-flat); q=cv2.resize(dens,(512,512),interpolation=cv2.INTER_AREA).ravel().astype(float); at=R.choice(512*512,2600,p=q/q.sum())
for a in at:
    j,i=divmod(int(a),512); i=int((i+R.random())*s/512); j=int((j+R.random())*s/512); r=.004*(8.0**(R.random()**2.0)); n=int(r*1.9/c)+2
    if i<n or j<n or i+n+1>s or j+n+1>s: continue
    b=np.s_[j-n:j+n+1,i-n:i+n+1]; yy,xx=np.mgrid[-n:n+1,-n:n+1].astype(np.float32)*c; h=np.full(xx.shape,r*R.uniform(.55,.95),np.float32)+xx*R.normal(0,.25)+yy*R.normal(0,.25); m_=R.integers(5,8)
    for an in R.uniform(0,6.3)+(np.arange(m_)+R.uniform(-.3,.3,m_))*2*np.pi/m_: h=np.minimum(h,(r*R.uniform(.7,1.05)-(xx*np.cos(an)+yy*np.sin(an)))*R.uniform(.9,2.2))
    CL[b]=np.maximum(CL[b],np.maximum(h,0))
CL=(gf(CL,.0024/c)*1.12+.0011*np.abs(noise(.012,61))*(CL>.0015))*(1-.97*inb)
m=np.clip(noise(.34,21)*.42+.42+.55*trod+.18*noise(.09,22),0,1); m=m*m*(3-2*m)
wind=.010*np.abs(noise(.55,31,3.2,.5))+.006*noise(.16,32,2.6,.45)
H=crust*(.030+.016*trod)*m*(1-.55*flat)+smooth*.020*(1-m)+wind*(1-m)*(1-trod*.6)+fine*.010*(1-.45*m)+.018*noise(.62,41)+.024*noise(1.25,42)+.007*noise(.22,43)+D+rim*(.014+.35*np.abs(crust)*.03)+CL
# swept with the forearm and pressed with the flat hand: low strokes in one direction, a few finger lines, nothing loose
arc=lambda lam,seed,an,ang,k:noise(lam,seed,an,ang)*np.clip(.35+.9*noise(k,seed+30),0,1.5)
sw=.0024*arc(.026,51,8.,.30,.30)+.0017*arc(.040,53,7.,-.42,.34)+.0010*arc(.013,57,10.,.12,.22)+.0045*noise(.24,55)+.0035*noise(.10,56)+smooth*.007+fine*.004
H=H*KEEP+(1-KEEP)*(sw+FORM-things.LEVEL+.35*gf(H,.045/c)*inb)+ADD*(1+.35*crust)
r=shade(H,c,far=.30); a=np.asarray(Image.fromarray(cv2.cvtColor(read('snow_03','diff.jpg'),cv2.COLOR_BGR2RGB)).resize((1024,1024),3),np.float32).mean(-1)/255.; y=a/wrap(a,30); y=cv2.remap(y,((X/1.75+.1)%1*1023).astype(np.float32),((Y/1.75+.2)%1*1023).astype(np.float32),cv2.INTER_LINEAR); r*=np.clip(1+(y-1)*.3*m*(1-.85*np.maximum(inb,1-KEEP)),.85,1.15)[...,None]
M=np.median(r,(0,1)); r/=M; r*=np.clip(r.mean(-1,keepdims=True),.05,3)**.34; lo=gf(r.mean(-1),.55/c); r/=(lo/lo.mean())[...,None]**.55; r/=np.median(r,(0,1)); print('light',r.std((0,1)).round(3),np.percentile(r[...,1],[1,10,50,90,99]).round(2))
np.save('tmp/snow_tread_h.npy',H[::4,::4]); Image.fromarray((np.clip(r*.5,0,1)*255+np.random.default_rng(1).random(r.shape)).clip(0,255).astype(np.uint8)).save(OUT+'snow_tread.webp',quality=86,method=6); print(os.path.getsize(OUT+'snow_tread.webp')//1024,'KB')
