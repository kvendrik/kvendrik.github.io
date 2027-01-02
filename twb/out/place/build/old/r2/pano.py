# plates p1 (exact reference view) + p2 (wide view) -> two backdrop tiles, one sharp inset behind the station, and the sky/environment picture
# all in scene light (inverse of the finishing in look.js), stored as sRGB(light/GAIN)
import cv2,numpy as np,sys,json
sys.path.insert(0,'build'); import tone
from scipy.ndimage import gaussian_filter
OUT='../../assets/place/'; GAIN=3.2; F=1709*2720/2576; PITCH=np.radians(18); W0,H0=2720,1530
P1=cv2.imread('plates/p1.jpg')[...,::-1].copy(); P2=cv2.imread('plates/p2.jpg')[...,::-1].copy(); H=np.load('plates/H12.npy')
s1=P1.shape[1]/W0
def uv(az,el):
    "world direction (radians) -> pixel in the 2720 wide reference picture"
    A0=np.radians(30.); a=np.clip(az,-A0,A0); over=np.abs(az)-A0
    def pr(a,e):
        x=np.sin(a)*np.cos(e);y=np.sin(e);z=np.cos(a)*np.cos(e); y2=y*np.cos(PITCH)+z*np.sin(PITCH); z2=z*np.cos(PITCH)-y*np.sin(PITCH); z2=np.maximum(z2,.05); return x/z2,y2/z2
    u,v=pr(a,el); u0,_=pr(a,np.full_like(el,np.radians(2.))); t=np.clip(over/np.radians(28),0,1); t=t*t*(3-2*t)
    u=u*(1-t)+u0*t+np.where(over>0,over/.8*np.sign(az),0)
    return u*F+W0/2, H0/2-v*F
def grid(a0,a1,e0,e1,w,h):
    az=np.radians(a0+(np.arange(w)+.5)/w*(a1-a0)); el=np.radians(e1-(np.arange(h)+.5)/h*(e1-e0)); return np.meshgrid(az.astype(np.float32),el.astype(np.float32))
# low frequency colour match of p2 to p1 in the overlap, spread outwards; done in log scene light on small pictures
sw=1360; sc=sw/W0; M=600                                              # margin (small px) around the reference frame
S1=cv2.resize(P1,(sw,765),interpolation=cv2.INTER_AREA)/255.
X,Y=np.meshgrid(np.arange(-M,sw+M,dtype=np.float32),np.arange(-420,765,dtype=np.float32))
def p2at(x,y,src=P2):                                                  # x,y in 2720 reference pixels
    q=H@np.stack([x.ravel()*s1,y.ravel()*s1,np.ones(x.size)]); return (q[0]/q[2]).reshape(x.shape).astype(np.float32),(q[1]/q[2]).reshape(x.shape).astype(np.float32)
S2=cv2.resize(P2,(P2.shape[1]//4,P2.shape[0]//4),interpolation=cv2.INTER_AREA)
qx,qy=p2at(X/sc,Y/sc); B=cv2.remap(S2,qx/4,qy/4,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)/255.
def shade(img,x=None):
    "the painter left some sun on p2's snow and rocks: warm bright pixels become blue shade"
    l=(img*[.3,.59,.11]).sum(-1,keepdims=True); warm=np.clip(((img[...,:1]-img[...,2:3])+.13)/.13,0,1)*np.clip((l-.30)/.22,0,1)
    k=np.clip((l-.35)/.35,0,1); cool=np.clip(l*(.95-.22*k),0,1)*np.array([.89,1.0,1.16]); return (img*(1-warm)+cool*warm).astype(np.float32)
elB=np.degrees(np.arctan2(765/2-Y,F*sc))-18; gB=np.clip((26-elB)/10,0,1)[...,None]*(1-np.clip((B[...,2:3]-.45)/.1,0,1)*np.clip((elB[...,None]-2)/3,0,1)); LB=np.log(tone.inverse(shade(B)*gB+B*(1-gB))); L1=np.log(tone.inverse(S1)); D=np.zeros_like(LB); m=np.zeros(LB.shape[:2])
c=8; D[420+c:420+500,M+c:M+sw-c]=(L1-LB[420:420+765,M:M+sw])[c:500,c:-c]; m[420+c:420+500,M+c:M+sw-c]=1
num=0;den=0
for sg,w in((12,1.),(40,.05),(130,.0025),(300,.0001)): num=num+w*np.stack([gaussian_filter(D[...,i],sg) for i in range(3)],-1); den=den+w*gaussian_filter(m,sg)
CM=(num/np.maximum(den,1e-9)[...,None]); gm=CM.mean(-1,keepdims=True); CM=np.clip(gm,-.45,.45)+np.clip(CM-gm,-.12,.12); far=np.maximum(np.maximum(-X,X-sw)/300,np.maximum(-Y,0)/400).clip(0,1)[...,None]; mean=np.median(D[m>0],0); print('p2->p1 median log gain',mean)
CM=(CM*(1-far)+mean*far).astype(np.float32)
# the sky above the top edge of p2: its own colour there, going to a deep blue overhead
YT=-816.; _az=np.radians(np.arange(-72,73,2.,dtype=np.float32)); _x,_=uv(_az,np.full_like(_az,np.radians(20.))); _q=p2at(_x[None],np.full_like(_x[None],YT+70)); SK=tone.inverse(cv2.remap(cv2.GaussianBlur(S2,(0,0),12),_q[0]/4,_q[1]/4,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)/255.)[0]*np.exp(mean); SK=np.stack([gaussian_filter(SK[:,i],5,mode='nearest') for i in range(3)],-1); ZEN=SK.mean(0)*np.array([.50,.62,.78]); print('sky at top edge',SK.mean(0),'zenith',ZEN)
def skyabove(a,e):
    d=np.degrees(a); s=np.stack([np.interp(d,np.arange(-72,73,2.),SK[:,i]) for i in range(3)],-1); b=np.clip((np.abs(d)-60)/60,0,1)[...,None]; s=s*(1-b)+SK.mean(0)*b
    z=np.clip((np.degrees(e)-20)/70,0,1)[...,None]; z=z*(2-z); return s*(1-z)+ZEN*z
from scipy.ndimage import minimum_filter1d
CR=None; _t=P1[:60].astype(np.float32).mean(0)/255.; _ok=np.nonzero(minimum_filter1d((_t[:,2]>.55).astype(np.uint8),601))[0]; print('sky columns',_ok.min(),_ok.max(),len(_ok),'of',len(_t))
_t=np.stack([gaussian_filter(np.interp(np.arange(len(_t)),_ok,_t[_ok,i]),350,mode='nearest') for i in range(3)],-1); P1T=np.repeat(_t[None],2,0).astype(np.float32)
def render0(g,ss=1):
    az,el=g; out=np.zeros(az.shape+(3,),np.float32); N=az.shape[0]
    for y0 in range(0,N,256):
        a,e=az[y0:y0+256],el[y0:y0+256]; x,y=uv(a,e)
        q=p2at(x,y); im2=cv2.remap(P2,q[0],q[1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)/255.; im1=cv2.remap(P1,(x*s1).astype(np.float32),(y*s1).astype(np.float32),cv2.INTER_AREA if 0 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)/255.
        k=np.minimum(np.minimum(x,W0-x)/110,y/90).clip(0,1)[...,None]; k=k*k*(3-2*k)
        cm=cv2.remap(CM,(x*sc+M).astype(np.float32),(y*sc+420).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        el_=np.degrees(e)[...,None]; gnd=np.clip((26-el_)/10,0,1)       # leave the sky and the pink summits alone
        im2s=shade(im2)*gnd+im2*(1-gnd); sky=np.clip((im2[...,2:3]-.45)/.1,0,1)*np.clip((el_-2)/3,0,1); im2s=im2s*(1-sky)+im2*sky
        l2=np.exp(np.log(tone.inverse(im2s.astype(np.float32)))+cm); l1=tone.inverse(im1.astype(np.float32)) if k.max()>0 else l2
        w=np.clip((YT+620-y)/560,0,1)[...,None]; w=w*w*(3-2*w); l2=l2*(1-w)+skyabove(a,e)*w
        # above the top edge of p1 its own sky colour goes on and fades out slowly, so that no straight line shows in the sky
        up=np.clip(1-np.maximum(-y,0)/560,0,1)[...,None]; up=up*up*(3-2*up); le=tone.inverse(cv2.remap(P1T,(x*s1).astype(np.float32),np.zeros_like(x,np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).astype(np.float32))
        me=up*np.clip((im2[...,2:3]-.45)/.1,0,1)*np.clip((el_-2)/3,0,1)*(lambda h:h*h*(3-2*h))(np.clip((np.minimum(x,W0-x)+100)/900,0,1))[...,None]; l2=np.exp(np.log(np.maximum(l2,1e-5))*(1-me)+np.log(np.maximum(le,1e-5))*me)
        out[y0:y0+256]=np.exp(np.log(np.maximum(l1,1e-5))*k+np.log(np.maximum(l2,1e-5))*(1-k))
    if CR is not None:
        x,y=uv(az,el); q=cv2.remap(CR,(x*1288/W0).astype(np.float32),(np.maximum(y,0)*725/H0).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0); up=np.clip(1-np.maximum(-y,0)/560,0,1)[...,None]; up=up*up*(3-2*up); far=np.clip(-y/220,0,1)[...,None]; q2=cv2.remap(CT,(x*1288/W0).astype(np.float32),np.zeros_like(x,np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); q=(q*(1-far)+q2*far)*up; out=out*np.exp(q)
    return out
enc=lambda l:(tone.srgb(np.clip(l/GAIN,0,1))*255+np.random.rand(*l.shape)).clip(0,255).astype(np.uint8)
def save(n,l,q=86):
    from PIL import Image; Image.fromarray(enc(l)).save(OUT+n+'.webp',quality=q,method=5); import os; print(n,l.shape,os.path.getsize(OUT+n+'.webp')//1024,'KB')
# last touch: the light of the storyboard picture itself (its pink summits and deep blue walls), as a soft colour correction wherever hand, station and ledge do not cover the mountains
import ground as GR
px_,py_=np.meshgrid((np.arange(1288)+.5)*2,(np.arange(725)+.5)*1449/725); a_,s_=GR.ray(px_,py_); L0=render0((a_.astype(np.float32),np.arctan(s_).astype(np.float32)))
rf=cv2.resize(cv2.imread('../../ref/open1-smoke.jpg')[...,::-1],(1288,725),interpolation=cv2.INTER_AREA)/255.; d2=((px_/2576-.5)**2+(py_/1449-.5)**2)[...,None]; rf=np.clip(rf/(1-.35*d2),0,1).astype(np.float32); rd=np.log(np.maximum(tone.inverse(rf),1e-4))-np.log(np.maximum(L0,1e-4))
ok=(py_<590)&~((px_>1290)&(px_<1880)&(py_>370))&~((px_>1200)&(px_<1330)&(py_>390))&~((px_>1850)&(py_>480)); ok=ok.astype(np.float32); wt=0;num=0
for sg,w in((5,1.),(20,.03),(60,.001)): num=num+w*np.stack([gaussian_filter(np.clip(rd[...,i],-1.2,1.2)*ok,sg,mode='nearest') for i in range(3)],-1); wt=wt+w*gaussian_filter(ok,sg,mode='nearest')
ed=np.clip(np.minimum(np.minimum(px_,2576-px_)/160,1),0,1)*np.clip((900-py_)/250,0,1)*np.clip(gaussian_filter(ok,30)*1.6+.25,0,1); CR=(num/np.maximum(wt,1e-6)[...,None]*ed[...,None]).astype(np.float32); CT=np.repeat(gaussian_filter(CR[4:12].mean(0),(90,0),mode='constant')[None],2,0).astype(np.float32); print('storyboard colour',CR.mean((0,1)),np.abs(CR).max())
# ================= one smooth sky for everything, and the two side plates (pl = 83 degrees to the left, pr = 88 to the right)
def skymask(im,tol=(5,5,5)):
    "1 where ground, 0 where sky, from a flood that starts at the top edge"
    k=max(1,im.shape[1]//3000); q=cv2.resize(im,(im.shape[1]//k,im.shape[0]//k),interpolation=cv2.INTER_AREA); b=cv2.bilateralFilter(q,7,14,3); h,w=b.shape[:2]; m=np.zeros((h+2,w+2),np.uint8); b=b.copy()
    for x in range(0,w,w//60):
        for y in(2,h//30,h//12):
            p=b[y,x].astype(int)
            if p[2]>p[0]-30 and p.sum()>230 and p[2]>95 and m[y+1,x+1]==0: cv2.floodFill(b,m,(x,y),0,(2,2,2),(2,2,2),cv2.FLOODFILL_MASK_ONLY|(255<<8)|4)
    sk=(m[1:-1,1:-1]>0).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(sk); g=(~np.isin(l,[i for i in range(1,n) if st[i,4]>.02*sk.size])).astype(np.uint8); g=cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((3,3))); n,l,st,_=cv2.connectedComponentsWithStats(g); g=(l==1+st[1:,4].argmax()).astype(np.uint8); return cv2.GaussianBlur(cv2.erode(g,np.ones((3,3))).astype(np.float32),(0,0),.9)
Pl=cv2.imread('plates/pl.jpg')[...,::-1].copy(); Pr=cv2.imread('plates/pr.jpg')[...,::-1].copy(); M1,M2,Ml,Mr=[skymask(q) for q in(P1,P2,Pl,Pr)]
for n,m in(('M1',M1),('M2',M2),('Ml',Ml),('Mr',Mr)): cv2.imwrite('tmp/w/'+n+'.jpg',cv2.resize(m*255,(1200,int(1200*m.shape[0]/m.shape[1]))))
FS=6122/np.radians(110.); CL,CRR=np.radians(-82.7),np.radians(87.9)
def side(a,e,I,M,c):
    x=(a-c)*FS+3061; y=1312-np.tan(e)*FS; f=lambda im,s,q=cv2.INTER_CUBIC:cv2.remap(im,(x*s).astype(np.float32),(y*s).astype(np.float32),q,borderMode=cv2.BORDER_REFLECT_101); return f(I,1.).clip(0,255)/255.,f(M,M.shape[1]/6122,cv2.INTER_LINEAR)*(y>40)
def mainmask(a,e):
    x,y=uv(a,e); q=p2at(x,y); m2=cv2.remap(M2,q[0]*M2.shape[1]/P2.shape[1],q[1]*M2.shape[1]/P2.shape[1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); m1=cv2.remap(M1,(x*M1.shape[1]/W0).astype(np.float32),(y*M1.shape[1]/W0).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); k=np.minimum(np.minimum(x,W0-x)/110,y/90).clip(0,1); k=k*k*(3-2*k); return m1*k+m2*(1-k),k
# --- the sky: every plate says what it knows, levelled to the storyboard plate, then the smoothest surface through it all
sa=np.radians(np.arange(-144,145,2.)); se=np.radians(np.arange(-3,40,1.)); SA,SE=[q.astype(np.float32) for q in np.meshgrid(sa,se)]
lg=lambda im:np.log(np.maximum(tone.inverse(im.astype(np.float32)),1e-5)); T={}
x,y=uv(SA,SE); T['1']=(lg(cv2.remap(cv2.GaussianBlur(P1,(0,0),9),(x*s1).astype(np.float32),(y*s1).astype(np.float32),cv2.INTER_LINEAR)/255.),(x>60)&(x<W0-60)&(y>12)&(cv2.remap(cv2.dilate(M1,np.ones((15,15))),(x*M1.shape[1]/W0).astype(np.float32),(y*M1.shape[1]/W0).astype(np.float32),cv2.INTER_LINEAR)<.02))
q=p2at(x,y); T['2']=(lg(cv2.remap(S2,q[0]/4,q[1]/4,cv2.INTER_LINEAR)/255.),(q[1]>40)&(q[0]>60)&(q[0]<P2.shape[1]-60)&(np.abs(SA)<np.radians(72))&(cv2.remap(cv2.dilate(M2,np.ones((13,13))),q[0]*M2.shape[1]/P2.shape[1],q[1]*M2.shape[1]/P2.shape[1],cv2.INTER_LINEAR)<.02))
for n,I,Mk,c in(('l',Pl,Ml,CL),('r',Pr,Mr,CRR)):
    im,_=side(SA,SE,cv2.GaussianBlur(I,(0,0),6),Mk,c); m=side(SA,SE,I,cv2.dilate(Mk,np.ones((13,13))),c)[1]; X_=(SA-c)*FS+3061; Y_=1312-np.tan(SE)*FS; T[n]=(lg(im),(m<.02)&(X_>40)&(X_<6080)&(Y_>30))
def level(a,b,lim=None):
    o=T[a][1]&T[b][1]; d=np.median((T[a][0]-T[b][0])[o],0); print('sky',b,'to',a,o.sum(),d.round(3)); T[b]=(T[b][0]+d,T[b][1])
level('1','2'); level('2','l'); level('2','r')
import scipy.sparse as sp,scipy.sparse.linalg as spl
nh,nw=SA.shape; W_=np.zeros((nh,nw)); V_=np.zeros((nh,nw,3))
for n,w in(('1',60.),('2',.5),('l',.35),('r',.35)): m=T[n][1]*w; W_+=m; V_+=m[...,None]*np.nan_to_num(T[n][0])
d2=lambda n:sp.diags([np.ones(n-2),-2*np.ones(n-2),np.ones(n-2)],[0,1,2],shape=(n-2,n)); Ih,Iw=sp.identity(nh),sp.identity(nw); Rg=20*sp.kron(Ih,d2(nw)).T@sp.kron(Ih,d2(nw))+.6*sp.kron(d2(nh),Iw).T@sp.kron(d2(nh),Iw); A_=sp.csc_matrix(sp.diags(W_.ravel()+1e-9)+Rg); lu_=spl.splu(A_); SKY=np.stack([lu_.solve(V_[...,i].ravel()).reshape(nh,nw) for i in range(3)],-1).astype(np.float32); print('sky fit off by',[round(float(np.abs(np.exp(SKY-T[n][0])-1)[T[n][1]].mean()),3) for n in T])
def skyat(a,e):
    u=(np.degrees(a)+144)/2; v=np.degrees(e)+3; s=np.exp(cv2.remap(SKY,u.astype(np.float32),v.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)); z=np.clip((np.degrees(e)-30)/60,0,1)[...,None]; b=np.clip((np.abs(np.degrees(a))-120)/60,0,1)[...,None]; mid=np.exp(.5*(np.log(np.maximum(s,1e-5))+cv2.remap(SKY,((144-np.degrees(a))/2).astype(np.float32),v.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE))); s=s*(1-b)+mid*b; ze=np.exp(SKY[-4:].mean((0,1)))*np.array([.62,.72,.85]); z=z*(2-z); return (s*(1-z)+ze*z).astype(np.float32)
# --- the side plates in the tone of the shaded walls of the storyboard plate
def stat(l,m): v=np.log(np.maximum(l[m>.98],1e-4)); y=v.mean(-1); return y.mean(),y.std(),(v-y[:,None]).mean(0)
g_=grid(-37,-18,0,16,700,560); sL=stat(render0(g_),mainmask(*g_)[0]); g_=grid(26,60,2,14,900,400); sR=stat(render0(g_),mainmask(*g_)[0]); ST={}
for n,I,Mk,c,t_,w_ in(('l',Pl,Ml,CL,sL,(-120,-45)),('r',Pr,Mr,CRR,sR,(70,125))): g_=grid(w_[0],w_[1],0,15,1200,300); im,m=side(*g_,I,Mk,c); s_=stat(tone.inverse(im.astype(np.float32)),m); ST[n]=(s_,t_); print('plate',n,'has',[np.round(v,2) for v in s_],'wants',[np.round(v,2) for v in t_])
def sidelight(a,e,n):
    I,M,c={'l':(Pl,Ml,CL),'r':(Pr,Mr,CRR)}[n]; im,m=side(a,e,I,M,c); l=np.log(np.maximum(tone.inverse(im.astype(np.float32)),1e-5)); (m0,d0,c0),(m1,d1,c1)=ST[n]; y=l.mean(-1,keepdims=True); k=np.clip(d1/d0,.8,1.25); return np.exp((y-m0)*k+m1+(l-y)*.92+(c1-c0*.92)*1.),m
SEAM={}
def main_(a,e):
    L=render0((a,e)); m,k=mainmask(a,e); m=1-(1-m)*(1-k); return np.exp(np.log(np.maximum(L,1e-5))*m[...,None]+np.log(np.maximum(skyat(a,e),1e-5))*(1-m[...,None]))
def side_(a,e,n):
    l,m=sidelight(a,e,n); return np.exp(np.log(np.maximum(l,1e-5))*m[...,None]+np.log(np.maximum(skyat(a,e),1e-5))*(1-m[...,None]))
for n,b0,b1 in(('l',-49,-39.5),('r',60,71.5)):      # the joint runs where both agree best
    w,h=int((b1-b0)*24),int(58*24); g_=grid(b0,b1,-26,32,w,h); d=(np.abs(np.log(np.maximum(main_(*g_),1e-4))-np.log(np.maximum(side_(*g_,n),1e-4))).sum(-1)); d=gaussian_filter(d,1.5)+.02; C=d.copy()
    for y in range(1,h): p_=np.pad(C[y-1],1,constant_values=9e9); C[y]+=np.minimum(np.minimum(p_[:-2],p_[2:]),p_[1:-1])
    x=int(C[-1].argmin()); Q_=[x]
    for y in range(h-2,-1,-1): lo=max(x-1,0); x=lo+int(C[y,lo:x+2].argmin()); Q_.append(x)
    SEAM[n]=np.radians(b0+(gaussian_filter(np.array(Q_[::-1],float),2)+.5)/w*(b1-b0)); print('joint',n,'mean difference',round(float(C[-1].min()/h),2),np.degrees(SEAM[n]).min().round(1),np.degrees(SEAM[n]).max().round(1))
def render(g):
    az,el=g; out=np.zeros(az.shape+(3,),np.float32)
    for y0 in range(0,az.shape[0],256):
        a,e=az[y0:y0+256],el[y0:y0+256]; v=np.clip((32-np.degrees(e))/58*len(SEAM['l'])-.5,0,len(SEAM['l'])-1); f=np.radians(.12); q=lambda n:np.interp(v,np.arange(len(SEAM[n])),SEAM[n]); wl=np.clip((q('l')-a)/f+.5,0,1); wr=np.clip((a-q('r'))/f+.5,0,1); wm=1-wl-wr; o=0
        for w_,fn in((wm,lambda:main_(a,e)),(wl,lambda:side_(a,e,'l')),(wr,lambda:side_(a,e,'r'))):
            if w_.max()>0: o=o+w_[...,None]*fn()
        out[y0:y0+256]=o
    return out
P={'gain':GAIN,'left':[-72,0,-26,32],'right':[0,72,-26,32],'inset':[-20,14,-21,3],'left2':[-144,-71.5,-26,32],'right2':[71.5,144,-26,32]}
k_=.25 if 'fast' in sys.argv else 1
for n,w,h in(('left',4096,3300),('right',4096,3300),('inset',4096,2891),('left2',2560,2048),('right2',2560,2048)):
    if 'only' in sys.argv and n not in sys.argv: continue
    save(n,render(grid(*P[n],int(w*k_),int(h*k_))),88 if n=='inset' else 84)
json.dump(P,open(OUT+'backdrop.json','w'))
# whole sphere, soft: what is seen outside the tiles (behind him the side walls go on, turned over)
w,h=2048,1024; az,el=grid(-180,180,-90,90,w,h); A=np.degrees(az); E=np.degrees(el); az2=np.where(np.abs(A)>140,np.sign(az)*(np.radians(280)-np.abs(az)),az).astype(np.float32); L=render((az2,np.clip(el,np.radians(-24),np.radians(32)))); bl=np.clip((np.abs(A)-168)/12,0,1)[...,None]; L=L*(1-.5*bl)+L[:,::-1]*.5*bl
t=np.clip((E-29)/3,0,1)[...,None]; L=L*(1-t)+skyat(az,el)*t; g=np.clip((-14-E)/8,0,1)[...,None]; L=L*(1-g)+np.array([.30,.37,.52])*g
np.save('tmp/env.npy',L.astype(np.float32))
cv2.imwrite('tmp/env.jpg',(tone.forward(L[300:640])*255).clip(0,255).astype(np.uint8)[...,::-1],[1,92])
def hdr(fn,img):
    m=img.max(-1); e=np.ceil(np.log2(np.maximum(m,1e-9)));s=256/2**e; r=np.dstack([np.clip(img*s[...,None],0,255),e+128]).astype(np.uint8)
    with open(fn,'wb') as f:
        f.write(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n'%(img.shape[0],img.shape[1]))
        for y in range(img.shape[0]):
            f.write(bytes([2,2,img.shape[1]>>8,img.shape[1]&255]))
            for c in range(4):
                row=r[y,:,c]; i=0;n=len(row)
                while i<n:
                    j=i+1
                    while j<n and j-i<127 and row[j]==row[i]: j+=1
                    if j-i>=4: f.write(bytes([128+j-i,row[i]])); i=j; continue
                    k=i
                    while k<n and k-i<128 and not(k+3<n and row[k]==row[k+1]==row[k+2]==row[k+3]): k+=1
                    f.write(bytes([k-i])+row[i:k].tobytes()); i=k
# three.js reads an equirect picture with -z at u=.25: roll so that az=0 lands there
ROLL=lambda i:np.roll(i,-i.shape[1]//4,axis=1)
hdr('../../assets/sky/ledge_dawn.hdr',ROLL(L))
if 'light' not in sys.argv: sys.exit()      # the light on everything is baked; it only changes on purpose
# the light picture: same sky, but balanced like the reference photographs are developed: snow in the open must reach SNOW (measured from open1-smoke.jpg), with the glow in front right kept warm
SNOW=np.array([.300,.362,.500]); ALB=np.array([.90,.92,.95])
l=cv2.resize(L,(512,256),interpolation=cv2.INTER_AREA).astype(np.float64); az,el=grid(-180,180,-90,90,512,256); d=np.degrees
glow=np.exp(-((d(az)-32)/38)**2-((d(el)-9)/13)**2)[...,None]*np.array([1.15,1.05,.95])*1.0; skyw=np.clip((d(el)-2)/6,0,1)[...,None]
soft=np.exp(-((d(az)-35)/75)**2-((d(el)-45)/40)**2)[...,None]*np.array([1,1,1.05])*.35
l=l+(glow+soft)*skyw; W=np.cos(el)*(np.pi/256)*(2*np.pi/512); up=(l*(np.maximum(np.sin(el),0)*W)[...,None]).sum((0,1))/np.pi
gain=SNOW/ALB/up; print('irradiance/pi up',up,'gain',gain); l=np.where(el[...,None]>0,l*gain,l)
l=np.where((d(el)<-14)[...,None],SNOW*.72,l); np.save('tmp/light.npy',l.astype(np.float32)); hdr('../../assets/sky/ledge_light.hdr',ROLL(l.astype(np.float32)))
from PIL import Image; Image.fromarray((tone.forward(L)*255).clip(0,255).astype(np.uint8)).save('tmp/env.jpg')
for n in('left','right','inset'): pass
