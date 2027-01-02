# the snow of the ledge: height pictures (metres), the polar mesh and the fine slope map. needs tmp/rocks.npz. usage: snow.py [fast]
import numpy as np,sys,cv2
sys.path.insert(0,'build'); import ground as G
from scipy.ndimage import gaussian_filter as gf,map_coordinates as mc,distance_transform_edt as edt
FAST='fast' in sys.argv; rng=np.random.default_rng(7)
sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def noise(n,size,lam,aniso=1,beta=0,seed=0,oct=1,top=2048):
    "band-limited noise picture n x n covering `size` metres; feature size lam (along y), lam*aniso along x; unit variance"
    r=np.random.default_rng(seed); m=min(n,top); f=np.fft.fftfreq(m,size/m); fx,fy=np.meshgrid(f*aniso,np.fft.fftfreq(m,size/m)); k=np.hypot(fx,fy)*lam
    s=np.exp(-((np.log(np.maximum(k,1e-6)))/.55)**2) if oct==1 else np.where(k>.7,np.maximum(k,.7)**(-1.5-beta),0)*(k<.7*2**oct)
    z=np.real(np.fft.ifft2(np.fft.fft2(r.standard_normal((m,m)))*s)); z/=z.std(); return z.astype(np.float32) if m==n else cv2.resize(z.astype(np.float32),(n,n),interpolation=cv2.INTER_CUBIC)
smax=lambda a,b,k:np.maximum(a,b)+np.maximum(k-np.abs(a-b),0)**2/(4*k)
# ---------- wide picture 28 m, 2048
n=2048; S=28.; X0,Y0=-14.,-12.; px=S/n; g=(np.arange(n)+.5)*px; X,Y=np.meshgrid(g+X0,g+Y0); H=G.base(X,Y).astype(np.float32); Rr=np.hypot(X,Y)
z=np.load('tmp/rocks.npz',allow_pickle=True); top=z['top']; rn=top.shape[0]
Rt=mc(np.where(top<-50,-9,top),[(Y+5)/12*rn-.5,(X+6)/12*rn-.5],order=1,cval=-9).astype(np.float32); on=mc((top>-50).astype(float),[(Y+5)/12*rn-.5,(X+6)/12*rn-.5],order=1)>.5
calm=sm(.5,1.6,Rr)
drift=.045*noise(n,S,1.6,1.5,seed=1)+.018*noise(n,S,.55,2.2,seed=2); H+=drift*calm
q=noise(n,S,.34,5,seed=3); sas=1-np.abs(q)*.9; H+=.016*np.clip(sas,-1,1)*calm*sm(-.3,.8,noise(n,S,2.2,seed=4))
P=np.where(on,np.maximum(Rt-H,0),0)
# drifts: snow leans on the windward (left) side of every rock and climbs onto it; short steep banks in front and behind, a hollow in the lee
D=np.minimum(P,np.where(Y>2.45,.20,.33))*(.95+.10*noise(n,S,.40,seed=6)); fs=lambda k:k*px
for i in range(n-2,-1,-1): D[:,i]=np.maximum(D[:,i],D[:,i+1]-fs(.27))
for sl,rg,o in((.7,range(1,n),-1),(1.5,range(n-2,-1,-1),1)):
    for j in rg: D[j]=np.maximum(D[j],D[j+o]-fs(sl))
for i in range(1,n): D[:,i]=np.maximum(D[:,i],D[:,i-1]-fs(1.3))
D=gf(D,.028/px); lee=sum(np.roll(gf(P,.09/px),int(k/px),1) for k in(.12,.22))/2; D=np.maximum(D-.012,0); H=(H+D-.16*np.clip(lee-.8*D,0,.35)).astype(np.float32)
# ---------- near picture 6.4 m, 4096
m=2048 if FAST else 4096; s=6.4; x0,y0=-3.2,-1.2; p=s/m; gg=(np.arange(m)+.5)*p; x,y=np.meshgrid(gg+x0,gg+y0); h=mc(H,[(y-Y0)/px-.5,(x-X0)/px-.5],order=3).astype(np.float32); h=gf(h,.006/p)
r=np.hypot(x,y); wob=noise(m,s,.35,seed=10); edge=np.minimum(np.minimum(x-x0,x0+s-x),np.minimum(y-y0,y0+s-y)); win=sm(0,.5,edge)
# where he has moved about: soft, broken, lumpy. elsewhere: wind crust
path=np.maximum(np.exp(-((x-.12)/.62)**2-((y-.75)/.85)**2),.9*np.exp(-((x-.02-.12*np.sin(y*2.2))/.33)**2)*sm(3.4,1.6,y)*sm(-1.3,-.4,y)); path=np.maximum(path,.75*np.exp(-((x-.95)/.35)**2-((y-1.75)/.4)**2)); path=sm(.30,.62,path+.10*wob+.07*noise(m,s,.12,seed=11))
step=lambda c,t,w:1/(1+np.exp(-np.clip((c-t)/w,-30,30))); puff=lambda l,k,an=1:np.minimum(np.abs(noise(m,s,l,an,seed=k)),1.6)-.8      # rounded tops, narrow creases between them
c1=noise(m,s,.95,2.4,seed=12)+.22*noise(m,s,.2,1.6,seed=17); fade=sm(-.2,.9,noise(m,s,.7,seed=18)); crust=.020*step(c1,.55,.03+.25*(1-fade))
h+=win*(1-path)*(crust+.011*noise(m,s,.26,1.7,seed=19)+.0050*puff(.13,14,1.6)*sm(-1,1,noise(m,s,.9,seed=15))+.0014*puff(.045,16,1.2))
h-=win*path*.030
# old footprints, softened by the wind
def print_(cx,cy,a,d=.055,L=.33,B=.14):
    c,sn=np.cos(a),np.sin(a); u=(x-cx)*c+(y-cy)*sn; v=-(x-cx)*sn+(y-cy)*c; w=B/2*(1+.14*np.cos(v/L*6.3+.6)); return (np.maximum(np.abs(u)/w,0)**2.4+(np.abs(v)/(L/2))**2.4)**(1/2.4)+W1*.10+W2*.05
W1=noise(m,s,.09,seed=41); W2=noise(m,s,.03,seed=42)
for cx,cy,a,d in((.42,1.55,.25,.058),(-.10,1.95,-.15,.055),(.30,2.45,.12,.052),(-.22,2.95,-.3,.045),(.98,1.72,.9,.045),(-.38,.72,.5,.045),(.62,.66,-.4,.045)):
    e=print_(cx,cy,a); h+=win*(-d*.85*sm(1.45,.45,e)+.012*np.exp(-((e-1.42)/.24)**2)); path=np.maximum(path,.7*sm(1.9,1.2,e))
# trodden and thrown-up snow: big soft puffs, smaller ones on them, few hard edges
near=sm(4.2,1.4,r); soft=path*(.45+.55*sm(-.7,.6,noise(m,s,.33,seed=20)))
h+=win*soft*(.022*noise(m,s,.30,seed=21)+.0075*noise(m,s,.13,seed=22)+.0038*puff(.055,23)+.0021*puff(.026,24)+.0017*puff(.012,25))
def lumps(nr,r0,r1,dens,sink,seed,el=1.3):
    R=np.random.default_rng(seed); L=np.zeros((m,m),np.float32); cx=R.uniform(0,m,nr*4).astype(int);cy=R.uniform(0,m,nr*4).astype(int); keep=R.random(nr*4)<dens[cy,cx]; cx,cy=cx[keep][:nr],cy[keep][:nr]; U=R.random(len(cx)); rad=r0*(r1/r0)**(U**.6)
    for a,b,q in zip(cx,cy,rad):
        t=R.uniform(0,np.pi); e=R.uniform(1,el); k=int(q*e/p*1.4)+2; i0,i1,j0,j1=max(a-k,0),min(a+k,m),max(b-k,0),min(b+k,m)
        if i1<=i0 or j1<=j0: continue
        yy,xx=np.mgrid[j0:j1,i0:i1]; xx=(xx-a)*p;yy=(yy-b)*p; u=(xx*np.cos(t)+yy*np.sin(t))/(q*e); v=(-xx*np.sin(t)+yy*np.cos(t))/(q/e**.5); w=1+.2*np.sin(3*np.arctan2(v,u)+a); d=(u*u+v*v)*w; L[j0:j1,i0:i1]=np.maximum(L[j0:j1,i0:i1],q*R.uniform(.5,.8)*np.maximum(1-d,0)**.8)
    return L
h+=lumps(420,.022,.010,np.clip(soft*.8+.015,0,1)*near,.3,22)+lumps(6000,.0085,.0035,np.clip(soft*.7+.05*sm(.2,1.2,wob),0,1)*near,.2,23)
h=.45*h+.55*gf(h,.0030/p); grain=.00125*noise(m,s,.055,1.15,seed=30,oct=4.4,top=4096)*(.75+.5*sm(-1,1,noise(m,s,.4,seed=31))); h+=grain*win
# round his seat the snow is level (height 0 to within a centimetre), and carries the print of seat and boots made with the legs (out/legs/snowpress.png)
w1=sm(1.30,.80,r); h=h-w1*gf(h,.045/p)
import os
if os.path.exists('../legs/snowpress.png'):
    q=(cv2.imread('../legs/snowpress.png',0).astype(np.float32)-128)*.0005; q=gf(q,1.2); h+=mc(q,[(1-y)/2*q.shape[0]-.5,(x+1)/2*q.shape[1]-.5],order=1,cval=0).astype(np.float32); print('pressed with out/legs/snowpress.png',q.min(),q.max())
np.save('tmp/near.npy',h); np.save('tmp/wide.npy',H)
# ---------- polar mesh
def heights(xx,yy,blur=0):
    a=mc(H,[(yy-Y0)/px-.5,(xx-X0)/px-.5],order=1,mode='nearest'); hh=NS; b=mc(hh,[(yy-y0)/p-.5,(xx-x0)/p-.5],order=1,mode='nearest'); e=np.minimum(np.minimum(xx-x0,x0+s-xx),np.minimum(yy-y0,y0+s-yy)); w=sm(.02,.3,e); return a*(1-w)+b*w
NS=gf(h,.0075/p); fr=np.radians(np.arange(-64,64.01,.25 if not FAST else .4)); bk=np.radians(np.arange(64.8,296,.9)); az=np.concatenate([fr,bk]); rr=np.concatenate([[.0],np.geomspace(.10,15.5,430 if not FAST else 260)])
A,RR=np.meshgrid(az,rr); xx=RR*np.sin(A); yy=RR*np.cos(A); zz=heights(xx,yy); np.savez('tmp/polar.npz',z=zz.astype(np.float32),az=az.astype(np.float32),r=rr.astype(np.float32),nf=len(fr))
# ---------- slope map of the near picture, relative to the smooth mesh: r=dh/dx g=dh/dy b=hollow
gy,gx=np.gradient(h,p); cav=np.clip(.5+(h-gf(h,.012/p))/.012*.5,0,1); q=lambda v:np.clip(v/1.6*.5+.5,0,1); out=np.stack([q(gx),q(gy),cav],-1); np.save('tmp/slope.npy',(out*255+rng.random(out.shape)*1).clip(0,255).astype(np.uint8))
# grey preview
l=np.array([.45,.35,.6]); nn=np.stack([-gx,-gy,np.ones_like(h)],-1); nn/=np.linalg.norm(nn,axis=-1,keepdims=True); sh=np.clip(nn@l/np.linalg.norm(l),0,1); cv2.imwrite('tmp/snowmap.jpg',cv2.resize((sh[::-1]*255).astype(np.uint8),(1400,1400),interpolation=cv2.INTER_AREA)); print('mesh',zz.shape,'near',h.shape)
