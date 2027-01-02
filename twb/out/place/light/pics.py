# the lighter pictures of the place, each made once for a phone (<name>_s) and once for a computer:  python pics.py [pano] [ring] [tread] [stones] [tiles] [wide]
#   pano    the mountains all round as the naked eye sees them, one picture instead of six; finest where he looks
#   ring    the snow of the ledge by direction from his eye (instead of ledge_front/left/right), without what the trodden snow covers
#   tread   the trodden snow round him with its light already in it (snow_tread x broad light), alpha = how much of it is there; finest where he sits and lies
#   stones  ledge_stone with its cut-outs in alpha: 0.7 to 1 = solid stone, 0 to .4 = snow that lies against it, fading out
#   snow_tile, rock_tile   numbers, not colours: scanned snow (r large, g sharp, b grain) and granite, both without seam
from kit import *
import cv2,sys
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
want=set() if __name__!='__main__' else set(sys.argv[1:]) or {'pano','ring','tread','stones','tiles','wide'}; NOW=O+'assets/place/'                # tread and nets are read where THINGS writes them, the rest from the frozen copy
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4).astype(np.float32); srgb=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-9)**(1/2.4)-.055).astype(np.float32)
def rd_(n,srgb_=True,base=SRC): a=np.asarray(Image.open(base+n+'.webp').convert('RGB'),np.float32)/255; return lin(a) if srgb_ else a
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); lum=lambda a:a@np.array([.25,.6,.15],np.float32)
def samp(p,u,v,wrap=False):                                   # like the graphics card: v up, clamped; made smaller first where the points lie closer than they are asked for
    h,w=p.shape[:2]; x=u*w-.5; y=(1-v)*h-.5; return cv2.remap(p,x.astype(np.float32),y.astype(np.float32),cv2.INTER_CUBIC if min(p.shape[:2])>64 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP if wrap else cv2.BORDER_REPLICATE)
def save(a,n,q=90,data=False):
    a=np.clip(a,0,1); a=a if data else np.concatenate([srgb(a[...,:3]),a[...,3:]],-1); h=np.random.default_rng(1).random(a.shape[:2]+(1,))-.5; b=np.clip(a*255+h*.8+.5,0,255).astype(np.uint8); Image.fromarray(b).save(DST+n+'.webp',quality=q,method=6,alpha_quality=95,exact=True); print(n,b.shape,os.path.getsize(DST+n+'.webp')//1024,'KB')
def axis(br,px):
    "places (in points 0..n) for values: breaks and points per piece -> value of every point's middle"
    c=np.concatenate([[0],np.cumsum(px)]); return np.interp(np.arange(c[-1])+.5,c,br)
def shrinks(a,f): return cv2.resize(a,(a.shape[1]//f,a.shape[0]//f),interpolation=cv2.INTER_AREA)
LAY=json.load(open('layout.json')); DEG=np.pi/180
def grid(l,over): k=l['s'][0]*over; X=axis(l['x'],[p*over*2 for p in l['px']]); Y=axis(l['y'],[p*over*2 for p in l['py']]); return np.meshgrid(X,Y[::-1])   # computer form, `over` times too fine
if 'pano' in want:
    l=LAY['pano']; A,Ea=grid(l,1); B=json.load(open(SRC+'backdrop.json')); acc=np.zeros(A.shape+(3,),np.float32); al=np.zeros(A.shape,np.float32)
    for n in('left2','right2','left','right','inset','valley'):
        a0,a1,e0,e1=B[n]; u=(A-a0)/(a1-a0); v=(Ea-e0)/(e1-e0); ins=(u>0)&(u<1)&(v>0)&(v<1); p=rd_(n); c=samp(p,u,v)
        if n=='valley': m=np.ones_like(u)
        elif n=='inset': e=lambda t:np.clip((1-np.abs(t-.5)*2)*12,0,1); m=e(u)*e(v)
        else: x=u if n.startswith('left') else 1-u; m=(sm(0,.03,x) if n.endswith('2') else 1)                        # the soft upper end stays in the shader, over the sky
        m=(m*ins).astype(np.float32); acc=acc*(1-m[...,None])+c*m[...,None]; al=al*(1-m)+m; print(n)
    bad=(al<.98).astype(np.uint8); print('bare',bad.mean()); acc/=np.maximum(al,.02)[...,None]
    save(acc,'pano',88); save(shrinks(acc,2),'pano_s',90)
S_=None
def net():
    global S_
    if S_ is None:
        J=json.load(open(NOW+'ledge.json')); b=open(NOW+'ledge.bin','rb').read(); b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b; s=J['snow']; A=lambda t,r:np.frombuffer(b,t,r[1],r[0]); S_=dict(az=A(np.float32,s['az']),r=A(np.float32,s['r']),z=(s['lo']+A(np.uint16,s['z'])/65535.*(s['hi']-s['lo'])).reshape(s['nr'],s['na']).astype(np.float32),light=A(np.uint8,s['light']).reshape(s['nr'],s['na'],4)/255.,low=A(np.uint8,s['low']).reshape(s['nr'],s['na'],4)/255.)
    return S_
def ringcol(A,El,blur=0):
    "the snow by direction (degrees), linear, before gain"
    F,R,L_=[rd_('ledge_'+n) for n in('front','right','left')]
    if blur:
        f=lambda p:cv2.GaussianBlur(shrinks(p,8),(0,0),blur/8*.6)
        F,R,L_=f(F),f(R),f(L_)
    v=(El+62)/84; s=np.where((A>0)[...,None],samp(R,(A-42)/138,v),samp(L_,(A+180)/138,v)); w=(sm(45.5,42.3,np.abs(A))*sm(-2.2,-3.6,El))[...,None]; return (s*(1-w)+samp(F,(A+46)/92,(El+62)/60)*w).astype(np.float32)
if 'ring' in want: A,El=grid(LAY['ring'],1); c=ringcol(A,El); save(c,'ring',88); save(shrinks(c,2),'ring_s',90)
if 'tread' in want:
    l=LAY['tread']; X,Zm=grid(l,1); Zz=-Zm; T=rd_('snow_tread',False,NOW); n=T.shape[0]                         # Zm = away from him
    u=(X+2.2)/5.2; v=1-(Zz+4)/5.2; g=T[...,1]; mm=lambda x:x/(5200/n)
    s1=np.clip(g/np.maximum(cv2.GaussianBlur(g,(0,0),mm(3.4)),.08),.5,1.7)**.62*np.clip(g/np.maximum(cv2.GaussianBlur(g,(0,0),mm(13)),.08),.5,1.7)**.35
    t=(T*2)**1.08; y=(t@np.array([.3,.6,.1],np.float32))[...,None]; t=(y*.65+t*.35)*np.array([1.10,1.04,.97],np.float32)*s1[...,None]; t=samp(t,u,v)
    N=net(); R_=np.hypot(X,Zz); Az=np.arctan2(X,-Zz); Az=np.where(Az<N['az'][0],Az+2*np.pi,Az); i=np.interp(Az,N['az'],np.arange(len(N['az']))); j=np.interp(R_,N['r'],np.arange(len(N['r']))); at=lambda a:cv2.remap(a.astype(np.float32),i.astype(np.float32),j.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    lo=at(N['low'][...,:3]); lr=at(N['light'][...,0]); z=at(N['z']); plain=lo*lo*1.2; El=np.degrees(np.arctan2(z-.8,np.maximum(R_,1e-3))); A=np.degrees(np.arctan2(X,-Zz)); br=ringcol(A,El,56)*1.5
    c=(plain*(1-.2275)+br*.2275)*t*lr[...,None]/1.5; no=rd_('noise',False)[...,0]; tu=u; tv=(Zz+4)/5.2; e=np.minimum(np.minimum(tu,1-tu),np.minimum(tv,1-tv)); a=sm(0,.16,e+(samp(no,X*.55,Zz*.55,True)-.5)*.10)
    print('light',np.percentile(c,[1,50,99,99.9]).round(3)); c=np.concatenate([c,a[...,None].astype(np.float32)],-1); save(c,'tread',88); h=cv2.resize(c,(l['s'][0],l['s'][1]),interpolation=cv2.INTER_AREA); save(h,'tread_s',90)
if 'stones' in want:
    c=rd_('ledge_stone'); m=rd_('ledge_mask',False); m=cv2.resize(m,(c.shape[1],c.shape[0])); a=(.4*np.maximum(m[...,0],m[...,2])+.6*m[...,2]).astype(np.float32); c=np.concatenate([c,a[...,None]],-1)
    for n,s in(('stones',(3072,1032)),('stones_s',(1800,600))): save(cv2.resize(c,s,interpolation=cv2.INTER_AREA),n,90)
def periodic(a,s): p=int(4*s)+2; b=cv2.copyMakeBorder(a,p,p,p,p,cv2.BORDER_WRAP); return cv2.GaussianBlur(b,(0,0),s)[p:-p,p:-p]
if 'tiles' in want:
    s=rd_('snow_near',False); y=s@np.array([.3,.6,.1],np.float32); fine=np.clip(s[...,1]/np.maximum(periodic(s[...,1],20.),.05),.4,1.8); g=rd_('snow_grain',False); g=np.tile(g[...,0]+g[...,1]-1,(2,2)); print('crumb',y.mean(),y.std(),'grain',g.std())
    t=np.stack([y,fine*.5,np.clip(g*.9+.5,0,1)],-1); size=lambda a,n:cv2.resize(a.astype(np.float32),(n,n),interpolation=cv2.INTER_AREA); save(size(t,2040),'snow_tile',92,True); t2=size(t,1020); t2[...,2]=np.clip((t2[...,2]-.5)*1.7+.5,0,1); save(t2,'snow_tile_s',92,True)
    r=rd_('rock_near',False); g=np.tile(shrinks(r,4)[...,1],(4,4)); k=r*2.5*(g[...,None]*1.25+.5); print('rock',k.mean((0,1)),np.percentile(k,99)); k=k/3; save(size(k,1020),'rock_tile',90,True); save(size(k,504),'rock_tile_s',92,True)
if 'wide' in want:
    c=rd_('matte_w'); save(cv2.resize(c,(2040,876),interpolation=cv2.INTER_AREA),'wide',93); save(cv2.resize(c,(1284,540),interpolation=cv2.INTER_AREA),'wide_s',93)
