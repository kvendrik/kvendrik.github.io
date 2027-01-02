"""Paint the cloth: colour, normal, occlusion/roughness maps for trousers and jacket in pattern space. python tex.py <trousers|jacket> [scale]
Height is one field in metres (fine folds the game mesh misses + seams + stitches + weave + snow), the normal map is its slope."""
import numpy as np,cv2,sys,os; cv2.setNumThreads(2)
import numba as nb
from numba import njit
from scipy.spatial import cKDTree
from pattern import *
import folds
sys.path.append('../../suit/build')
import cloth as CL      # out/suit/build/cloth.py: the one cloth of the suit, the same as on the sleeves
T='../tmp/'; LV=2
lin=lambda c:np.where(np.asarray(c)/255.<=.04045,np.asarray(c)/255./12.92,((np.asarray(c)/255.+.055)/1.055)**2.4).astype(np.float32)
srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-9)**(1/2.4)-.055)
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
S=float(sys.argv[2]) if len(sys.argv)>2 and sys.argv[0].endswith('tex.py') else 1.
# ---- atlas: piece -> panel, first and last y in the pattern (m from the waist), corner in px, px per metre. The parts he sees (knee to hem, front) get the most.
W=int(4096*S); YS=.60
PIECES={'FRl':('FR',YS,LEN,4,4,4200),'FLl':('FL',YS,LEN,1376,4,4200),'BRl':('BR',YS,LEN,2748,4,3000),'BLl':('BL',YS,LEN,2748,2010,3000),'FRu':('FR',.16,YS,4,2806,2850),'FLu':('FL',.16,YS,1050,2806,2850),'BRu':('BR',.16,YS,3752,4,860),'BLu':('BL',.16,YS,3752,400,860)}
PIECES={k:(p,a_,b_,x*S,y*S,q*S) for k,(p,a_,b_,x,y,q) in PIECES.items()}
STEPS={'FRl':(1,1),'FLl':(1,1),'BRl':(1,2),'BLl':(1,2),'FRu':(4,2),'FLu':(4,2),'BRu':(4,4),'BLu':(4,4)}
TILE=.036   # metres that one weave tile covers
UV1=1.3     # metres that the second set of texture coordinates covers
JW=int(2048*S); JY=2980; JCUT=.462; JG_=1.06
def juv(u,y):  # jacket: u 0..1 round the body (0 = his right side, .25 = front). front half large, back half small
    f=np.where(u<=.5,u/.5*1600,1600+(u-.5)/.5*440)+4; return f*S,(4+np.asarray(y)*JY)*S
def rng_field(shape,cell,seed,oct=4,gain=.5):
    r=np.random.default_rng(seed); out=np.zeros(shape,np.float32); a=1.; t=0
    for o in range(oct):
        c=max(cell/2**o,1.); g=r.standard_normal((int(shape[0]/c)+4,int(shape[1]/c)+4)).astype(np.float32)
        M=np.float32([[1/c,0,1+r.random()],[0,1/c,1+r.random()]]); out+=a*cv2.warpAffine(g,M,(shape[1],shape[0]),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REFLECT); t+=a*a; a*=gain
    return out/np.sqrt(t)/.75
def field(X,Y,cell,seed,oct=4,gain=.5):
    """the same noise at the same place of the pattern, whatever piece of the texture asks for it. cell in metres"""
    r=np.random.default_rng(seed); out=np.zeros(X.shape,np.float32); a=1.; t=0
    for o in range(oct):
        c=cell/2**o; n=(int(1.5/c)+8,int(.9/c)+8); 
        if n[0]>6000: break
        g=r.standard_normal(n).astype(np.float32); ox,oy=r.random(2); out+=a*cv2.remap(g,((X+.3)/c+ox+2).astype(np.float32),(Y/c+oy+2).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT); t+=a*a; a*=gain
    return out/np.sqrt(t)/.75
def slub(sh,ppm,seed):
    """uneven yarn: short soft streaks along both threads"""
    r=np.random.default_rng(seed); g=r.standard_normal(sh).astype(np.float32); h=r.standard_normal(sh).astype(np.float32); q=max(.00016*ppm,.35); l=.0022*ppm; a=cv2.GaussianBlur(g,(0,0),sigmaX=q,sigmaY=l); b=cv2.GaussianBlur(h,(0,0),sigmaX=l*.8,sigmaY=q); return a/a.std()*.6+b/b.std()*.5
@njit(cache=True)
def splat(H,px,py,rad,hei,asp,ang,flat):
    for i in range(len(px)):
        r=rad[i]; R=int(np.ceil(r*1.5))+1; x0=int(px[i]);y0=int(py[i]);c=np.cos(ang[i]);s=np.sin(ang[i])
        for y in range(max(0,y0-R),min(H.shape[0],y0+R+1)):
            for x in range(max(0,x0-R),min(H.shape[1],x0+R+1)):
                dx=x-px[i];dy=y-py[i];a=(c*dx+s*dy)/(r*asp[i]);b=(-s*dx+c*dy)*asp[i]/r
                e=(abs(a)**2.6+abs(b)**2.6)
                if e<1:
                    h=hei[i]*(1-e)**flat[i]
                    if h>H[y,x]: H[y,x]=h
class Paint(CL.Paint):
    """CL.Paint with the seams of the trousers and what the fine simulated cloth gives"""
    def seam(s,P,side=1,double=True,band=.0085,raise_=.00055,pucker=.00062,closed=False,groove=1.,wob=1.):
        super().seam(np.asarray(P,float),side,(.0018,band-.0016) if double else (.0022 if band<.004 else band-.0018,),band,raise_,pucker/.00062*1.25,groove,1.,wob)
    def pocket(s,poly,h=.0016,edge=.0012): return s.patch(poly,h,edge,rows=(.0026,.0082))
    def fold_map(s,G,rowf,colf,step):
        """G: fine grid of the sim (nr,nc,3). returns position, normal, residual height against the game mesh (every step-th point) and a crease measure, all at texture size"""
        nr,nc=G.shape[:2]; mx=colf.astype(np.float32);my=rowf.astype(np.float32)
        du=np.gradient(G,axis=1);dv=np.gradient(G,axis=0); n=np.cross(du,dv); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-12
        low=G[::step[0],::step[1]].astype(np.float32); yy,xx=np.meshgrid(np.arange(nr)/step[0],np.arange(nc)/step[1],indexing='ij')
        L=cv2.remap(low,xx.astype(np.float32),yy.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); res=((G-L)*n).sum(-1)
        sm=lambda g,q:cv2.GaussianBlur(g.astype(np.float32),(0,0),q); cr=((G-sm(G,3.0))*n).sum(-1); cr2=((G-sm(G,9.0))*n).sum(-1)
        r=lambda g,i=cv2.INTER_CUBIC:cv2.remap(np.ascontiguousarray(g.astype(np.float32)),mx,my,i,borderMode=cv2.BORDER_REPLICATE)
        # normals of the fine cloth seen from the smooth shading of the game mesh
        nl=n[::step[0],::step[1]].astype(np.float32); NL=cv2.remap(nl,xx.astype(np.float32),yy.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); NL/=np.linalg.norm(NL,axis=-1,keepdims=True)+1e-9
        tu=du-NL*(du*NL).sum(-1,keepdims=True); tu/=np.linalg.norm(tu,axis=-1,keepdims=True)+1e-9; tv=dv-NL*(dv*NL).sum(-1,keepdims=True); tv/=np.linalg.norm(tv,axis=-1,keepdims=True)+1e-9; q=np.maximum((n*NL).sum(-1),.3); s.slope=(r(np.clip(-(n*tu).sum(-1)/q,-1,1)),r(np.clip(-(n*tv).sum(-1)/q,-1,1)))
        return r(G,1),r(n,1),r(res),r(cr),r(cr2)
def shaded(col,G,nr,row,colf,N,ao,up=np.float32([0,-.25,.97]),flip=1.):
    """the shade of the folds, the same way as on the sleeves (hands/build/tex_arm.py): how open each place is to the sky, and a lighter side that looks up"""
    G=G.astype(np.float32); n=np.cross(np.gradient(G,axis=1),np.gradient(G,axis=0)); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-12; n=n*flip; op=.45*CL.skyopen(G,n,14,False)+.55*CL.skyopen(G,n,6,False); nb=np.stack([cv2.GaussianBlur(n[...,c],(0,0),7) for c in range(3)],-1); d=((n-nb)@up); b=np.stack([cv2.GaussianBlur(G[...,c],(0,0),2.) for c in range(3)],-1); cr=((G-b)*n).sum(-1)
    r=lambda g:cv2.remap(np.ascontiguousarray(g.astype(np.float32)),colf.astype(np.float32),row.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); op=np.clip((r(op)-.50)/.47,0,1); d=r(d);cr=r(cr); big=np.clip(ao*1.25,0,1); a=np.clip(op*1.04,0,1)**1.1*np.clip(.35+.70*big,0,1)
    k=(LO+(1-LO)*a)*(1-.13*CL.ss(0,.0010,-cr)+.05*CL.ss(.0002,.0014,cr))*np.clip(1+.26*d+.10*(N@up-.4),.60,1.22); return col*np.clip(k,.03,1.25)[...,None]**np.float32([1.02,1.,.97])
LO=.60      # version 9: the folds have their own shape and normals now, so less of their shade is painted (was .40)
def put(A,B,x,y): A[int(y):int(y)+B.shape[0],int(x):int(x)+B.shape[1]]=B[:A.shape[0]-int(y),:A.shape[1]-int(x)]
def aomap(name): 
    f=T+name; return cv2.imread(f,0).astype(np.float32)/255 if os.path.exists(f) else None
STEP={'J':(4,8)}
def weave_tile(n=512,k=96):
    """the twill of cloth.py (.63 mm threads, ribs of 1.3 mm), k threads across TILE metres. Goes into the occlusion slot with its own repeating coordinates, so the threads stay fine however small the main picture is"""
    q=(np.arange(n,dtype=np.float32)+.5)/n*TILE; X,Y=np.meshgrid(q,q); r=np.random.default_rng(2); x=X/TILE*k; y=Y/TILE*k; i=np.floor(x).astype(int)%k; j=np.floor(y).astype(int)%k; A=np.clip(r.normal(1,.09,k),.7,1.3)[i]; B=np.clip(r.normal(1,.09,k),.7,1.3)[j]
    a=np.abs(np.sin(np.pi*x))**.6; b=np.abs(np.sin(np.pi*y))**.6; h=np.where((i+j)%2==0,a*(.45+.55*b)*A,b*(.45+.55*a)*B); return np.clip(.72+.28*h/h.max(),.2,1).astype(np.float32)      # plain weave, quiet: from 40 cm it is only a matt surface
SKY=np.float32([.935,.915,.895])      # the legs lie open under the sky, the arms do not: this much darker and cooler the same cloth has the same brightness in the picture
FLAT=(np.float32(.5),np.float32([[1.]]))      # no weave in the big picture: the repeating tile has it
def trousers():
    from snowcloth import cover_at
    z=np.load(T+f'state{LV}.npz'); x=z['x'];I=z['I']; nr,nc=I.shape[1:]; C=np.zeros((W,W,3),np.uint8)+150;Nm=np.zeros((W,W,3),np.uint8)+np.uint8([128,128,255]);O=np.zeros((W,W,3),np.uint8)+np.uint8([255,235,0]); AO=aomap('ao_trousers.png'); tw=weave_tile(); cv2.imwrite(T+'weave.png',(np.repeat(tw[...,None],3,2)*255).astype(np.uint8)); wm=float(tw.mean()); print('weave mean',wm)
    only=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else None
    if only: C=cv2.imread(T+'tr_col.png')[...,::-1].copy();Nm=cv2.imread(T+'tr_nor.png')[...,::-1].copy();O=cv2.imread(T+'tr_orm.png')[...,::-1].copy()
    for key,(k,y0,y1,ax,ay,ppm) in PIECES.items():
        if only and key not in only: continue
        i=PANELS.index(k); w=int((panel(k[0],400,2)[int(y0/LEN*399):,-1,0].max()+.005)*ppm);h=int((y1-y0+.004)*ppm); X,Y=np.meshgrid(((np.arange(w)+.5)/ppm-.002).astype(np.float32),((np.arange(h)+.5)/ppm+y0-.002).astype(np.float32))
        p2=panel(k[0],nr,nc); yy=np.linspace(0,LEN,nr); wid=np.interp(Y[:,0],yy,p2[:,-1,0]).astype(np.float32); s=X/wid[:,None]; drop=np.interp(Y[:,0],yy,p2[:,-1,1]-yy).astype(np.float32); row=(Y-np.clip(s,0,1)*drop[:,None])/LEN*(nr-1); colf=np.clip(s,0,1)*(nc-1)
        G=x[I[i]]*1.; P=Paint(X,Y,ppm,17+i); pos,N,res,cr,cr2=P.fold_map(G,row,colf,STEPS[key])
        if i in(0,3): N=-N;P.slope=(-P.slope[0],-P.slope[1])
        if STEPS[key]==(1,1): P.slope=None
        up=N[...,2]; fine=k[0]=='F' or key[-1]=='l'; CL.creases(P,X[0],Y[:,0],60+i*7,None,.62,1.); P.H+=(.0034*CL.facets(X[0],Y[:,0],.052,160+i*7,None,2.3,32,.0010)+.0014*CL.facets(X[0],Y[:,0],.030,170+i*7,None,1.9,-38,.0008)).astype(np.float32)
        if k[0]=='F':          # round 7: pulled from both corners of the bent knee up the thigh and across it, and shorter ones down the shin. The same lines whatever piece of the front they fall on
            rv=np.random.default_rng(900+i); w_=lambda yq:float(np.interp(yq,yy,p2[:,-1,0]))
            for q in range(40):
                up_=q%3!=2; sd=1 if q%2 else -1; y_=(.670 if up_ else .790)+rv.uniform(-.018,.018); x_=.012 if sd>0 else w_(y_)-.012; an=rv.uniform(.15,1.35); L_=rv.uniform(.05,.17 if up_ else .11); st=rv.uniform(.0,.06); m_=st+L_*.5; dx_=sd*np.sin(an); dy_=(-1 if up_ else 1)*np.cos(an)
                CL.pull(P,x_+dx_*m_,y_+dy_*m_,float(np.arctan2(dy_,dx_)),L_,rv.uniform(.0016,.0040),rv.uniform(.0012,.0036),rv.uniform(-4,4),rv.choice([-1,1]))
            for q in range(16):      # and lost ones over the thigh
                y_=rv.uniform(.28,.62); CL.pull(P,rv.uniform(.02,w_(y_)-.02),y_,rv.choice([-1,1])*rv.uniform(.2,1.2),rv.uniform(.04,.11),rv.uniform(.0018,.0042),rv.uniform(.0010,.0028),rv.uniform(-5,5),rv.choice([-1,1]))
            P.H[:]=CL.gb(P.H,.00030*ppm)
        print(key,(w,h),'up',up.mean().round(3),flush=True)
        ys=np.linspace(.10,LEN,300); wy=np.interp(ys,yy,p2[:,-1,0]); P.seam(np.stack([0*ys,ys],1),side=-1 if k[0]=='F' else 1,double=k[0]=='F',wob=0); cy=ys<CROTCH+.004; P.seam(np.stack([wy,ys],1)[~cy],side=1 if k[0]=='F' else -1,double=False,band=.006,wob=0); P.seam(np.stack([wy,ys],1)[cy],side=1,double=True,band=.0135,raise_=.0011,pucker=.0010,groove=1.3)
        for a_,q in enumerate(seams(k[0])): P.seam(q,side=-1 if a_==0 else 1,band=.0125 if a_<2 else .009,raise_=.0015 if a_<2 else .0010,pucker=.0010,groove=1.7)
        xs=np.linspace(0,.30,40); P.seam(np.stack([xs,0*xs+LEN-.0262],1),side=1,double=True,band=.0085,raise_=.0010,pucker=.0011,groove=1.6); P.dark*=(1-.30*sst(LEN-.004,LEN-.0005,Y)); P.grime+=1.1*sst(LEN-.05,LEN,Y).astype(np.float32)
        # the knee is a second layer of cloth
        if k[0]=='F': sm=seams('F'); yt=np.interp(X,sm[0][:,0],sm[0][:,1]); yb=np.interp(X,sm[1][:,0],sm[1][:,1]); P.H+=(.0006*sst(-.0004,.0008,Y-yt)*sst(-.0004,.0008,yb-Y)*(X<np.interp(Y,sm[2][:,1],sm[2][:,0]))).astype(np.float32)
        if k[0]=='F': P.pocket([(-.03,.458),(.092,.460),(.098,.468),(.101,.632),(.098,.645),(.088,.653),(-.03,.656)],h=.0026,edge=.0008)
        else: P.pocket([(-.03,.452),(.092,.458),(.096,.656),(-.03,.656)]); P.pocket([(-.03,.580),(.098,.580),(.100,.662),(-.03,.662)],h=.0022)
        knee=(np.exp(-((Y-.745)/.060)**2)*np.exp(-((s-.48)/.26)**2) if k[0]=='F' else 0*Y); low=sst(LEN-.16,LEN,Y); col,rough=CL.cloth(P,31+i,P.H-CL.gb(P.H,.004*ppm)+cr*.6,.13+.42*knee+.40*low,1.,FLAT)
        D=cover_at(k,X,Y); wide_=np.clip(1.5*cv2.GaussianBlur(D,(0,0),.011*ppm),0,1); near=np.exp(-np.clip(pos[...,2]+.01,0,1)/.020); wetn=field(X,Y,.05,900+i,4)
        D=np.clip(D*.95+near*.55*sst(-.9,.8,wetn)+.24*sst(.35,.9,up)*np.clip(field(X,Y,.020,940+i,3)-.35,0,1)*(1. if k[0]=='F' else .4)+P.grime*sst(.2,.8,up)*.16*np.clip(field(X,Y,.018,930+i,3),0,1),0,1)
        ao=np.ones(X.shape,np.float32)
        if AO is not None: q=AO.shape[0]/W; ao=cv2.remap(AO,((np.arange(w)[None]+.5+ax)*q-.5+0*X).astype(np.float32),((np.arange(h)[:,None]+.5+ay)*q-.5+0*X).astype(np.float32),cv2.INTER_CUBIC)
        # shade of the creases that only the picture has: dusk light has no direction in the scene, so the side of a crease that looks to the pale sky in front of him is painted lighter, the other one darker
        hs=CL.gb(P.H,.0007*ppm); hx,hy=CL.slope(hs,1/ppm,1/ppm); LD=np.float32([-.45,.45,.77]); sg=-1. if i in(0,3) else 1.; tX=np.gradient(pos,1/ppm,axis=1)@LD; tY=np.gradient(pos,1/ppm,axis=0)@LD; tl=CL.gb(np.clip(-(hx*tX+hy*tY),-.7,.7),.0003*ppm); col=col*np.clip(1+.62*tl-.55*np.clip(CL.gb(P.H,.0060*ppm)-hs,0,.0016)/.0016*.30,.66,1.24)[...,None]**np.float32([1.05,1.,.93]); del hs,hx,hy,tX,tY,tl
        col=shaded(col,G,nr,row,colf,N,ao,flip=-1. if i in(0,3) else 1.); col,rough,cover=CL.snowed(P,col,rough,D,41+i,.55*np.clip(near*sst(-.6,.6,wetn+.3),0,1)); sx,sy=CL.slope(P.H,1/ppm,1/ppm)
        if P.slope is not None: sx=sx+P.slope[0];sy=sy+P.slope[1]
        c=srgb(np.clip(col*SKY/wm,0,1)); n=CL.normalmap(sx,sy); o=np.stack([np.ones_like(rough),rough,0*rough],-1)
        for A,B in((C,c),(Nm,n),(O,o)): put(A,(np.clip(B,0,1)*255+.5).astype(np.uint8),ax,ay)
    for n,A in(('col',C),('nor',Nm),('orm',O)): cv2.imwrite(T+f'tr_{n}.png',A[...,::-1])
def jacket():
    z=np.load(T+f'state{LV}.npz'); x=z['x'];nT=int(z['nT']);JI=z['JI']; G=x[nT+JI]; nr,nc=JI.shape; G=np.concatenate([G,G[:,:1]],1)
    w=JW; px=(np.arange(w)+.5)/S-4; u=np.where(px<1600,px/1600*.5,.5+(px-1600)/440*.5).astype(np.float32); y=((np.arange(w)+.5)/S-4)/JY
    ppm=JY*S; U,Y=np.meshgrid(u,y.astype(np.float32)); X=(U-.25)*JG_; P=Paint(X,Y,ppm,77)  # metres from the zip
    pos,N,res,cr,cr2=P.fold_map(G,np.clip(Y/JLEN,0,1)*(nr-1),np.clip(U,0,1)*nc,STEP['J']); ux_=np.linspace(-.27,.80,w); q_=CL.Paint(np.broadcast_to(ux_.astype(np.float32),X.shape),Y,ppm,78); CL.creases(q_,ux_,Y[:,0],91,None,1.1,1.); P.H+=cv2.remap(q_.H,((X+.27)/1.07*(w-1)).astype(np.float32),np.broadcast_to(np.arange(w,dtype=np.float32)[:,None],X.shape).copy(),cv2.INTER_LINEAR); up=N[...,2]; print('jacket up',up.mean(),flush=True)
    N=-N;up=-up
    body_=(Y<.474).astype(np.float32); P.slope=(-P.slope[0]*body_,-P.slope[1]*body_); cr*=body_;cr2*=body_; up=np.where(body_>0,up,.6)
    ys=np.linspace(-.01,JCUT+.01,200); xs=np.linspace(-.28,.28,120)
    P.seam(np.stack([0*ys-.034,ys],1),side=1,double=True,band=.009,groove=.8); P.seam(np.stack([0*ys+.034,ys],1),side=-1,double=True,band=.010,raise_=.0020,groove=1.6,pucker=.0009)   # storm flap over the zip
    P.seam(np.stack([xs,0*xs+JCUT-.021],1),double=True,band=.007,groove=.5); P.seam(np.stack([xs,0*xs+.345+.005*np.cos(xs*9)],1),double=True,band=.018,groove=.8,pucker=.0013); P.seam(np.stack([xs,0*xs+.120+.10*xs*xs],1),double=True,groove=1.2)
    for sg in(-1,1):
        P.pocket([(sg*.075,.150),(sg*.205,.150),(sg*.205,.292),(sg*.195,.300),(sg*.085,.300),(sg*.075,.292)],h=.0020); P.pocket([(sg*.070,.142),(sg*.210,.142),(sg*.210,.196),(sg*.140,.208),(sg*.070,.196)],h=.0024)
        pass
    for yb in(.06,.17,.28,.39): q=np.hypot(X-.0,Y-yb); P.H-=.0006*np.exp(-(q/.007)**2)     # press studs under the flap
    # collar (Y .478-.565) and the knitted neck warmer (Y .575-.685)
    ux=np.linspace(-.27,.80,400); P.seam(np.stack([ux,0*ux+.5205],1),double=True,band=.006,groove=1.); P.seam(np.stack([ux,0*ux+.488],1),double=True,band=.006,groove=.8); kn=sst(.569,.573,Y); rib=np.abs(np.sin(X/.0042*np.pi)); P.H=P.H*(1-kn)+kn*(.0012*rib**.7+.00025*np.sin(Y/.0024*2*np.pi)*rib); P.dark=P.dark*(1-kn)+kn*(.55+.45*rib)
    P.grime*=1-.75*sst(JCUT-.07,JCUT-.02,Y)
    wm=float(weave_tile().mean()); col,rough=CL.cloth(P,37,P.H-CL.gb(P.H,.004*ppm),.10,1.,FLAT); dust=(sst(.35,1.,up)*.20+sst(.34,.47,Y)*.10)*body_; col=col*(1-kn[...,None])+(lin([176,174,170])*P.dark[...,None])*kn[...,None]; AO=aomap('ao_jacket.png'); ao=cv2.resize(AO,(w,w),interpolation=cv2.INTER_CUBIC) if AO is not None else np.ones(X.shape,np.float32)
    col=col*np.where(kn>.5,np.clip(.15+.85*ao,0,1)**.85,1)[...,None]; sh=shaded(col,G,nr,np.clip(Y/JLEN,0,1)*(nr-1),np.clip(U,0,1)*nc,N,ao,flip=-1.); col=col*kn[...,None]+sh*(1-kn[...,None]); col,rough,cover=CL.snowed(P,col,rough,np.clip(dust*1.4*np.clip(.4+field(X,Y,.02,955,3),0,1.5)+.2*P.grime*sst(0,.7,up)*body_,0,1).astype(np.float32),55); sx,sy=CL.slope(P.H,1/ppm,1/ppm); c=srgb(np.clip(col*SKY/wm,0,1)); n=CL.normalmap(sx+P.slope[0],sy+P.slope[1]); o=np.stack([np.ones_like(rough),rough,0*rough],-1)
    for nme,A in(('col',c),('nor',n),('orm',o)): cv2.imwrite(T+f'ja_{nme}.png',(np.clip(A,0,1)*255+.5).astype(np.uint8)[...,::-1])
if __name__=='__main__': {'trousers':trousers,'jacket':jacket}[sys.argv[1]]()
