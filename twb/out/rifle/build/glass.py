# Frost on the rear glass (node frostGlass) and dark dabs that cover what the wiping of the scene leaves at the rim (node frostGone).
# The scene lays its own white disc on the glass and wipes it with the thumb. This layer lies 0.25 mm before it, cut out hard (alpha test) so that it hides the disc behind it:
# rime and feathers from the rim inwards, and dark gaps in the middle through which the glass seems to show. Dark gaps vanish in the dark lens once the disc is wiped.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from texlib import *
from PIL import ImageDraw,ImageFilter
# the glass. Front: a coated disc. Rear: a coated disc deep in the ribbed tube, and a clear front surface that carries only the soft ghosts of the coating.
def disc(n): y,x=np.mgrid[0:n,0:n]/(n-1)*2-1; return x,y,np.hypot(x,y)
def crescent(x,y,cx,cy,R,dx,dy,R2,soft): return (1-ss(R-soft,R,np.hypot(x-cx,y-cy)))*ss(R2-soft,R2+soft*.4,np.hypot(x-cx-dx,y-cy-dy))
def lens(path):
    n=512; x,y,r=disc(n); c=np.zeros((n,n,3))+np.array([.004,.009,.009]); add=lambda m,col:c.__iadd__(m[...,None]*np.array(col))
    # grey-green depth, then the stack of lenses: every element gives a thin bright rim and a soft ghost, each a little further off the middle, green, grey and violet by turns
    add(1-ss(.05,1.0,np.hypot(x-.10,y-.16)),(.012,.030,.027))
    # the sky and the edge of the mountains, small and curved in the first surface
    sx,sy=x+.10,y+.16; hz=.06+.035*np.sin(sx*6.+.6)+.016*np.sin(sx*15.+1.)-.30*sx*sx; win=1-ss(.56,.60,np.hypot(sx,sy*1.02)); sky=win*(1-ss(hz-.03,hz+.03,sy)); add(sky*(.45+.55*ss(-.55,.1,sy)),(.024,.033,.038)); add(win*np.exp(-((sy-hz+.05)/.05)**2)*(1-ss(hz-.03,hz+.03,sy)),(.012,.008,.004)); add(win*ss(hz,hz+.03,sy)*.5,(.010,.016,.016))
    add(crescent(x,y,.02,.04,.86,-.10,-.13,.84,.04),(.016,.062,.050)); add(crescent(x,y,-.03,.05,.82,.07,-.13,.82,.10),(.052,.030,.060)); add(crescent(x,y,.10,.10,.60,-.06,-.07,.60,.06),(.020,.054,.046)); add(crescent(x,y,-.06,-.10,.70,.05,.10,.71,.10),(.030,.030,.046))
    for cx,cy,R_,k in ((.0,.0,.90,.030),(.03,.04,.79,.026),(.06,.08,.66,.022),(-.05,-.07,.57,.020),(.10,.13,.44,.016)): add(np.exp(-((np.hypot(x-cx,y-cy)-R_)/.007)**2)*(.35+.65*ss(-1.,1.,np.cos(np.arctan2(y-cy,x-cx)-.8+R_*3))),(k*.55,k*.62,k*.60))
    for q in(.915,.955): c*=(1-.60*np.exp(-((r-q)/.010)**2))[...,None]
    c*=.80*(1-ss(.93,1.,r))[...,None]; save(srgb(np.clip(c,0,1)),path,94)
def coat(path):
    n=512; x,y,r=disc(n); a=np.zeros((n,n)); c=np.zeros((n,n,3))+.02
    for m,col in((.055*crescent(x,y,0,0,.86,.10,.20,.86,.22),(.50,.62,.66)),(.06*crescent(x,y,.05,.02,.70,-.16,-.10,.70,.20),(.26,.62,.50)),(.03*crescent(x,y,-.06,.10,.60,.12,-.14,.62,.22),(.45,.36,.52)),(.05*(1-ss(.2,.95,r)),(.10,.22,.20))): k=m/np.maximum(a+m,1e-6); c=c*(1-k[...,None])+np.array(col)*k[...,None]; a=a+m
    im=np.dstack([srgb(np.clip(c,0,1)),np.clip(a,0,1)]); Image.fromarray((im*255+.5).astype(np.uint8),'RGBA').save(path,quality=92)
lens(W+'/lens.webp'); coat(W+'/coat.webp')
n=320; S=4; R=20.5; rng=np.random.default_rng(3); y,x=np.mgrid[0:n,0:n]; X=(x+.5)/n*2*R-R; Y=R-(y+.5)/n*2*R; r=np.hypot(X,Y); th=np.arctan2(Y,X)     # X to his right, Y up, mm
def noise(f,o,sd,q=None): q=np.stack([X,Y,0*X],-1) if q is None else q; return fbm(con(q.reshape(-1,3)),f,o,.6,sd).reshape(n,n)
L_=lin(np.asarray(Image.open(W+'/lens.webp').convert('RGB')).astype(F)/255)
def through(eye):
    "colour of the lens behind the glass where the eye (mm, scope axes) looks through each point of this layer"
    x_,y_=X.copy(),Y.copy()
    for _ in range(6): z=176.15+3.6*np.clip(1-(x_*x_+y_*y_)/18.7**2,0,1); s=(z-eye[2])/(183.7-eye[2]); x_,y_=eye[0]+(X-eye[0])*s,eye[1]+(Y-eye[1])*s
    ii,jj=np.clip(((1-y_/18.7)/2*511).astype(int),0,511),np.clip(((x_/18.7+1)/2*511).astype(int),0,511); return np.where((np.hypot(x_,y_)<18.6)[...,None],L_[ii,jj],0.)
# --- feathers: a stem that bends, side branches at 55 degrees, smaller ones on those
im=Image.new('L',(n*S,n*S),0); d=ImageDraw.Draw(im); px=lambda p:((p[0]+R)/(2*R)*n*S,(R-p[1])/(2*R)*n*S)
def grow(p,a,l,w,dep):
    p=np.array(p,float); m=max(3,int(l/.35)); bend=rng.normal(0,.05)
    for i in range(m):
        q=p+np.array([np.cos(a),np.sin(a)])*l/m; f=1-i/m; d.line([px(p),px(q)],fill=int(150+105*rng.random()),width=max(1,int(w*f*S*n/(2*R)))); p=q; a+=bend+rng.normal(0,.05)
        if dep and i>0 and rng.random()<.85:
            for s in(-1,1):
                if rng.random()<.8: grow(p,a+s*np.radians(rng.uniform(48,62)),l*f*rng.uniform(.22,.42),w*.62,dep-1)
for i in range(88):
    t=rng.uniform(0,2*np.pi); long=rng.random()<.38; grow((R*np.cos(t),R*np.sin(t)),t+np.pi+rng.normal(0,.42),rng.uniform(6,13) if long else rng.uniform(2,5.5),rng.uniform(.30,.46),2)
for i in range(90): t,q=rng.uniform(0,2*np.pi),13.5*rng.random()**.6; grow((q*np.cos(t),q*np.sin(t)),t+np.pi+rng.normal(0,1.),rng.uniform(2.5,7.5),rng.uniform(.26,.40),2)
fe=np.asarray(im.resize((n,n),Image.LANCZOS)).astype(F)/255
fine=noise(1/.45,2,1); mid=noise(1/1.6,4,2); big=noise(1/6.,3,3)
rime=ss(-.25,.25,(r-17.6)/1.7+.55*mid+.45*big)                       # closed crust at the rim, ragged inwards
crystal=np.clip(np.maximum(fe*1.25,rime*(.72+.22*fine+.15*mid)),0,1); white=crystal>.40
gap=(.50*mid+.42*fine+.42*big-1.2*fe+.80*np.clip(1-r/15.5,0,1)-.10)>.20; gap&=~white&(r<18.4)
m=np.ones((n,n)); K_=[[82.6,-.012,.012],[83.6,.010,.010],[84.4,-.010,.000],[85.3,.011,-.004],[86.2,-.009,-.012],[87.0,.010,-.013]]
def path(u):
    for a,b in zip(K_,K_[1:]):
        if u<=b[0]: q=(u-a[0])/(b[0]-a[0]); q=max(q,0); q=q*q*(3-2*q); return a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q
for i in range(int(82.6*30)+1,87*30+1): p=path(i/30); e=np.hypot(X-p[0]*1000*21.2/21,Y-p[1]*1000*21.2/21)/21.2*128; t=np.clip((e-20)/42,0,1); m*=1-.42*(1-t)**2
near=((m>.10+.05*fine)&(r>14.2))|(r>19.1+.35*mid+.8*big)                 # path and brush copied from src/shots/7-frost.js: after the wipe only what sits at the rim may still be white: feathers further in are drawn as gaps between crystals of the disc
half=(m+.10*mid+.06*fine>.10)&(m>.03)&(r>13.2)&~(r>18.6+.5*mid+.8*big); fern=(fe>.20)|(fine+.7*mid>.75); keep=np.where(half,fern,white&near); al=(keep|gap|(half&(m>.07+.05*fine)))&(r<20.35); hue=np.clip(.80+.10*fine+.10*mid+.12*fe,.55,1.)[...,None]
col=np.where(keep[...,None],lin(np.array([214,224,234])/255.)*hue**1.6*np.where(half,.50,1.)[...,None],np.where(half[...,None],lin(np.array([56,70,76])/255.)*(1+.45*mid+.3*big)[...,None],through((-140,58,480))+lin(np.array([26,33,36])/255.)*(1+.45*mid+.3*big)[...,None]))
# soft: the crust is thick and white at the rim and gets thin and grey inwards; its border runs out in the colour of the dark lens, so that the cut-out edge itself is never seen
ke=np.exp(-(np.arange(-8,9)/2.2)**2/2); ke/=ke.sum(); gb=lambda a,k:np.apply_along_axis(lambda q:np.convolve(np.pad(q,8,'edge'),ke,'valid'),0,np.apply_along_axis(lambda q:np.convolve(np.pad(q,8,'edge'),ke,'valid'),1,a.astype(float)))
dark=through((-140,58,480))+.0012; kw=gb(np.where(keep,1.,0.),2.2); thick=np.clip(ss(12.5,19.8,r+.9*mid+.7*big),0,1)*.75+.25; body=np.clip(kw*1.15*(.62+.38*np.clip(fe*1.2+.30*fine+.35,0,1))*thick,0,1)[...,None]; ice=lin(np.array([206,217,229])/255.)*np.clip(.86+.10*fine+.12*mid,.6,1.1)[...,None]
soft_=dark*(1-body)+ice*body; col=np.where((kw>.05)[...,None],soft_,col); al=(al|(kw>.05))&(r<20.35)
out=np.dstack([srgb(np.clip(col,0,1)),al]); Image.fromarray((out*255+.5).astype(np.uint8),'RGBA').save(W+'/G_frost.webp',lossless=True)
# --- what the thumb leaves of the disc covered with near black
dab=(m>.03)&(r<20.35); c2=through((-182,63,391))+.0016*(1+.2*mid)[...,None]      # near black is not enough: it takes the colour that his eye sees through this point
Image.fromarray((np.dstack([srgb(np.clip(c2,0,1)),dab])*255+.5).astype(np.uint8),'RGBA').save(W+'/G_gone.webp',lossless=True)
# --- grains of rime that stand up in the corner between glass and tube
g_=(1+5**.5)/2; unit=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9); IV=unit(np.array([(-1,g_,0),(1,g_,0),(-1,-g_,0),(1,-g_,0),(0,-1,g_),(0,1,g_),(0,-1,-g_),(0,1,-g_),(g_,0,-1),(g_,0,1),(-g_,0,-1),(-g_,0,1)],float)); IF=np.array([(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)])
V=[];N_=[];I=[];U=[];k=0
for i in range(150):
    t=rng.uniform(0,2*np.pi); lowp=.5-.5*np.sin(t); t=t if rng.random()<.35 else 3.5+rng.normal(0,.75); q=19.6-abs(rng.normal(0,.6+.8*lowp)); a=min(.62,.12*np.exp(abs(rng.normal(0,.6)))*(.8+.6*lowp)); M=np.linalg.qr(rng.normal(size=(3,3)))[0]; e=(IV*rng.uniform(.7,1.25,(12,1))*np.array([1,.8,rng.uniform(.6,1.6)]))@M*a; c=np.array([q*np.cos(t),q*np.sin(t),183.72+a*.5])
    V.append(c+e); N_.append(unit(unit(e)*.6+np.array([0,.25,.5]))); U.append(rng.uniform(0,1,2)+e[:,:2]/16.); I.append(IF+k); k+=12
np.savez(W+'/glass.npz',V=np.concatenate(V).astype(F),N=np.concatenate(N_).astype(F),U=np.concatenate(U).astype(F),I=np.concatenate(I)); 
def show(m_): # as the scene shows it: disc behind, lens behind that
    lens=np.zeros((n,n,3))+np.array([.012,.04,.035])*(r<15.5)[...,None]+.004; disc=np.array([.62,.69,.77]); b=lens*(1-.94*m_[...,None])+disc*.94*m_[...,None]; b=np.where(al[...,None],col*.8,b); return srgb(np.clip(b,0,1))
Image.fromarray((np.hstack([show(np.ones((n,n))),show(m),srgb(np.where(dab[...,None],c2,lin(show(m))))])*255).astype(np.uint8)).resize((1500,500),3).save(W+'/glass_prev.png'); print('frost on glass',al.mean(),dab.mean())
