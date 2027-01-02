# board-marked cast concrete, 6 x 6 metres, repeats: colour (tmp/concrete_d.png) and slope (tmp/concrete_n.png). Boards lie level; fine grain from a scanned wall (Poly Haven concrete_wall_008, CC0)
import numpy as np,cv2
from scipy.ndimage import gaussian_filter as gf,gaussian_filter1d as g1
from PIL import Image
S=2048; M=6.; p=M/S; R=np.random.default_rng(3); wn=lambda sy,sx,seed:(lambda q:(q-q.mean())/q.std())(gf(np.random.default_rng(seed).standard_normal((S,S)),(sy/p,sx/p),mode='wrap')); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
lin=lambda x:np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4); srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-9)**(1/2.4)-.055)
def scan(n):
    d=lin(np.asarray(Image.open(f'dl/{n}/diff.jpg').convert('RGB').resize((1024,1024),3)).astype(float)/255); d=np.tile(d,(2,2,1)); y=d.mean(-1); return y/gf(y,60,mode='wrap')
y_=np.arange(S)*p; NB=40; bh=M/NB; row=(y_/bh).astype(int); f=y_/bh-row; h=np.zeros((S,S)); tone=np.ones((S,S)); x_=np.arange(S)*p
shade=R.normal(0,1,(NB,4)); off=R.normal(0,1,(NB,4)); cuts=[np.sort(R.uniform(0,M,2)) for _ in range(NB)]
grain=wn(.004,.30,11)*.6+wn(.011,.55,12)*.6; pore=wn(.006,.006,13); blot=wn(.10,.22,14); big=wn(.35,.9,15)
for i in range(S):
    r=row[i]; k=np.searchsorted(cuts[r],x_)%2+0; tone[i]=1+.060*shade[r,k]; h[i]=.0016*off[r,k]
    for c in cuts[r]: dx=np.abs((x_-c+M/2)%M-M/2); h[i]+=.0022*np.exp(-(dx/.006)**2); tone[i]*=1-.26*np.exp(-(dx/.007)**2)
wob=.0035*g1(R.standard_normal((NB,S)),.30/p,axis=1,mode='wrap')*np.sqrt(2*np.sqrt(np.pi)*.30/p)   # the boards were never quite straight
ed=np.minimum(np.abs(f[:,None]*bh-wob[row]),np.abs((1-f[:,None])*bh+wob[(row+1)%NB])); fin=np.exp(-(ed/.0095)**2); var=sm(-1.3,1.,g1(R.standard_normal((S,S)),.35/p,axis=1,mode='wrap')/(1/np.sqrt(2*np.sqrt(np.pi)*.35/p))); fv=fin*(.22+.78*var)
h=gf(h,(1.0,1.0),mode='wrap')+.0028*fv+.0006*grain+.0010*blot; pat=wn(.05,.11,41); tone*=(1-.44*fv*sm(-.9,.7,pat)+.10*fv*sm(.2,1.4,-pat))*(1+.085*grain)*(1+.030*blot)*(1+.075*big)*(1-.10*sm(1.25,1.5,wn(.028,.20,42)))*(1+.08*sm(1.3,1.6,wn(.035,.16,43)))
under=np.exp(-((f-.16)/.07)**2)[:,None]; tone*=1-.12*under*var                                   # shade below every fin
hole=sm(2.35,2.75,pore+.35*blot); tone*=1-.55*hole; h-=.004*hole; chip=sm(2.45,2.60,wn(.016,.020,44)+.55*sm(-.2,1.5,wn(.3,.5,45))); tone*=1-.42*chip; h-=.008*chip
for y0 in(1.95,3.98,5.96):                                                      # pour lines: honeycomb and a darker band
    wob=.03*g1(R.standard_normal(S),.5/p,mode='wrap')*np.sqrt(2*np.sqrt(np.pi)*.5/p); d=(y_[:,None]-y0-wob[None]); d=(d+M/2)%M-M/2; band=np.exp(-(d/.035)**2); crack=np.exp(-((d+.010*wn(.02,.05,int(y0*5)))/.011)**2); tone*=(1-.24*band*sm(-.8,.8,wn(.02,.12,int(y0*10))))*(1-.50*crack*sm(-1.2,.4,wn(.04,.25,int(y0*6)))); h-=.003*band*sm(.2,1.2,wn(.012,.02,int(y0*9))); below=sm(0,.02,d)*np.exp(-np.maximum(d,0)/.30); tone*=1-.12*below*sm(-.5,1.2,wn(.25,.05,int(y0*7)))
for x0 in(.02,2.02,4.02): dx=np.abs((x_-x0+M/2)%M-M/2); e=np.exp(-(dx/.011)**2); tone*=1-.56*e[None]*sm(-1.3,.3,wn(.4,.1,int(x0*9)+3)); h+=(.003*e)[None]
for x0 in np.arange(.5,M,1.):                                                    # holes of the form ties, with a little rust below some
    for y0 in(.55,1.45,2.55,3.45,4.55,5.45):
        X,Y=np.meshgrid(x_-x0-R.normal(0,.01),y_-y0-R.normal(0,.01)); r=np.hypot(X,Y); q=sm(.020,.014,r); tone*=1-.8*q; h-=.012*q; ringt=np.exp(-((r-.026)/.006)**2); tone*=1+.12*ringt
        if R.random()<.4: tone*=1-.22*np.exp(-(X/.018)**2)*sm(0,.03,Y)*np.exp(-np.maximum(Y,0)/.35)
sc=np.clip(scan('concrete_wall_008'),.5,1.6)**.8; tone*=sc; tone=np.clip(tone,.12,1.9); wash=sm(1.05,1.45,wn(.60,.10,31)+.25*wn(.05,.025,46)); tone*=1-.13*wash; run=sm(2.1,2.4,wn(.8,.030,47)+.2*wn(.03,.012,48)); tone*=1-.18*run; pale=sm(1.,2.3,wn(.3,.5,32)); tone*=1+.16*pale
warm=.5+.5*np.clip(.5*big+.3*wn(.8,.8,33),-1,1); col=np.stack([.392+.024*warm,.350+.006*warm,.292-.022*warm],-1); rust=sm(1.75,2.5,wn(.45,.035,34)+.4*wn(.02,.02,35)); im=col*tone[...,None]*.86; im=im*(1-.45*rust[...,None])+np.array([.24,.115,.05])*.45*rust[...,None]*tone[...,None]
cv2.imwrite('tmp/concrete_d.png',(srgb(np.clip(im,0,1))*255+.5).astype(np.uint8)[...,::-1])
H=h+.0016*(gf(sc,1,mode='wrap')-1); gy=(np.roll(H,-1,0)-np.roll(H,1,0))/(2*p); gx=(np.roll(H,-1,1)-np.roll(H,1,1))/(2*p); n=np.stack([np.clip(-gx*1.6,-1,1)*.5+.5,np.clip(gy*1.6,-1,1)*.5+.5,np.ones_like(gx)],-1); cv2.imwrite('tmp/concrete_n.png',(n*255+.5).astype(np.uint8)[...,::-1]); print(im.mean((0,1)),np.abs(gx).mean(),np.abs(gy).mean())
