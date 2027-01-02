# fine structure of the snow round the station, seen through the scope: a picture that repeats every 5 m. -> tmp/snow_trodden.png, tmp/snow_crust.png
# trodden: clods, crumbs, scuffs; crust: open snow with the sharp little edges the wind leaves. r,g: slope, 128 = level, full scale 1.6; b: height against its surroundings
import numpy as np,cv2
from scipy.ndimage import gaussian_filter as gf,map_coordinates as mc
S=1024; M=5.; p=M/S; X,Y=np.meshgrid(np.arange(S),np.arange(S)); wn=lambda sy,sx,sd:(lambda q:(q-q.mean())/q.std())(gf(np.random.default_rng(sd).standard_normal((S,S)),(sy/p,sx/p),mode='wrap')); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def clods(H,n,lo,hi,sd,flat=.55,dens=None,round_=.12):
    "lumps with broken faces: the lowest of a few tilted planes, cut off at the ground"
    R=np.random.default_rng(sd); k=0
    while k<n:
        cx,cy=R.uniform(0,S,2)
        if dens is not None and R.random()>dens[int(cy)%S,int(cx)%S]: k+=.2; continue
        k+=1; r=lo*(hi/lo)**(R.random()**1.8)/p; w=int(r*1.9)+2; yy,xx=np.mgrid[-w:w+1,-w:w+1]; xx=xx-(cx%1); yy=yy-(cy%1); m=R.integers(5,8); a=R.uniform(0,6.3)+(np.arange(m)+R.uniform(-.32,.32,m))*2*np.pi/m; h=np.full(xx.shape,flat*r*R.uniform(.6,1.1))+(xx*R.normal(0,.16)+yy*R.normal(0,.16))
        for ang in a: h=np.minimum(h,(r*R.uniform(.7,1.05)-(xx*np.cos(ang)+yy*np.sin(ang)))*R.uniform(.8,2.2))
        h=np.maximum(h,0)*p; j,i=(int(cy)+np.arange(-w,w+1))%S,(int(cx)+np.arange(-w,w+1))%S; j,i=np.meshgrid(j,i,indexing='ij'); H[j,i]=np.maximum(H[j,i],h)
    return H
patch=sm(-.6,1.1,wn(.45,.55,1)); H=.016*wn(.10,.12,2)+.010*np.abs(wn(.045,.05,3))+.0035*wn(.016,.018,4)
scuff=wn(.03,.14,5); H-=.014*sm(.9,1.5,scuff)*(1-patch*.5)
C=clods(np.zeros((S,S)),900,.020,.085,6,dens=.12+.88*patch); C=clods(C,5200,.009,.026,7,dens=.2+.8*patch); T=H+.55*gf(C,.6,mode='wrap')+.45*gf(C,1.5,mode='wrap')
crust=wn(.07,.32,8)+.45*wn(.03,.12,9); st=lambda t,w:1/(1+np.exp(-np.clip((crust-t)/w,-30,30))); amp=lambda sd:sm(-.1,1.3,wn(.22,.35,sd)); O_=.017*st(.35,.10)*amp(21)+.014*st(1.1,.08)*amp(22)+.012*st(-.6,.12)*amp(23)+.012*wn(.09,.30,24)+.0050*wn(.024,.055,10)*(.4+.8*amp(25))+.0016*wn(.011,.013,11); O_+=gf(clods(np.zeros((S,S)),260,.008,.022,12),.5,mode='wrap')*.8
def sl(H): return (np.roll(H,-1,1)-np.roll(H,1,1))/(2*p),(np.roll(H,-1,0)-np.roll(H,1,0))/(2*p)
q=lambda v:(np.clip(v/1.6*.5+.5,0,1)*255+.5).astype(np.uint8); cav=lambda H,l:(np.clip(.5+(H-gf(H,l/p,mode='wrap'))/.05,0,1)*255+.5).astype(np.uint8)
for n,H in(('snow_trodden',T),('snow_crust',O_)): a,b=sl(H); cv2.imwrite(f'tmp/{n}.png',np.dstack([q(a),q(b),cav(H,.06)])[...,::-1]); print(n,'mean slope',np.abs(a).mean().round(3))
