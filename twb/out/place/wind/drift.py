# assets/place/drift.webp, 512x512, repeats both ways; wind runs to the right.  r = fine threads of blown snow, g = broad streamers (snakes), b = torn cloud (smoke, banners, billows)
import numpy as np;from scipy.ndimage import gaussian_filter,map_coordinates;from PIL import Image
N=512;rng=np.random.default_rng(5);G=lambda a,sy,sx:gaussian_filter(a,(sy,sx),mode='wrap')
def nrm(a,lo=.5,hi=99.5): l,h=np.percentile(a,lo),np.percentile(a,hi);return np.clip((a-l)/(h-l),0,1)
def spec(beta,ax=1.,seed=0,lo=1,hi=200): # noise with power law; ax>1 = drawn out along x
    r=np.random.default_rng(seed);f=np.fft.fftfreq(N)*N;fx,fy=np.meshgrid(f*ax,f);k=np.hypot(fx,fy);k[0,0]=1;A=k**-beta*(k>=lo)*(k<=hi);A[0,0]=0;return np.real(np.fft.ifft2(np.fft.fft2(r.normal(size=(N,N)))*A))
def lic(src,ang,L,step=1.): # src smeared along a flow with angle ang (radians from +x), both directions
    y0,x0=np.mgrid[0:N,0:N].astype(float);out=src.copy();w=np.ones_like(src)
    for sg in(1,-1):
        x,y=x0.copy(),y0.copy()
        for i in range(L):
            a=map_coordinates(ang,[y,x],order=1,mode='grid-wrap');x+=sg*np.cos(a)*step;y+=sg*np.sin(a)*step;g=np.cos(min(1,(i+1)/L)*np.pi/2)**2;out+=g*map_coordinates(src,[y,x],order=1,mode='grid-wrap');w+=g
    return out/w
std=lambda a:(a-a.mean())/a.std()
a1=.20*std(spec(1.7,.7,1,1,9));a2=.15*std(spec(1.6,.7,2,1,14))
# fine threads: many short-lived, every one with its own brightness, broken along its way
s=rng.random((N,N))**5;t=lic(G(s,.5,.5),a2,70);t=t/G(t,9,60);br=nrm(spec(1.5,2.2,3,2,60));t=nrm(t,8,99.6)**1.5*(.35+.9*br)
# streamers: few, wide and soft, with threads inside
s=rng.random((N,N))**26;u=lic(G(s,2.0,2.0),a1,150);u=u/(G(u,38,150)+u.mean()*.25);u=nrm(u,22,99.3)**1.25;u=u*(.55+.45*nrm(t))*(.45+.75*nrm(spec(1.8,1.6,4,1,20)))
# torn cloud: folded noise
n=std(spec(1.75,1,7,2,220));wx,wy=std(spec(2.2,1,8,2,40)),std(spec(2.2,1,9,2,40));y,x=np.mgrid[0:N,0:N].astype(float)
for k in(22,9): n=map_coordinates(n,[y+wy*k,x+wx*k],order=1,mode='grid-wrap')
c=nrm(n,1,99)
im=np.stack([nrm(t,0,99.9),nrm(u,0,99.9),c],2);print([(im[...,i].mean().round(3),np.percentile(im[...,i],90).round(3)) for i in range(3)])
Image.fromarray((im*255+.5).astype(np.uint8)).save('assets/place/drift.webp',quality=90,method=6)
Image.fromarray((np.concatenate([im[...,0],im[...,1],im[...,2]],1)*255).astype(np.uint8)).save('out/place/wind/see_drift.png')
