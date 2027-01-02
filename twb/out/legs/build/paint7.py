"""Version 7: colour and normal picture of the trousers (2048), painted chart by chart (charts.json) with the one cloth of the suit (suit/build/cloth.py).
The normal picture is baked: for every texel the true direction of the fine cloth (2.5 mm net + seams, creases, stitches, snow as heights) seen from the game net, in the frame three.js builds from the texture coordinates.
python paint7.py [over sampling 1|2] [only charts by number]"""
import numpy as np,cv2,sys,json,os; cv2.setNumThreads(3)
from numba import njit
from scipy.ndimage import distance_transform_edt
from pattern import *; from tex import Paint,shaded,field,sst,srgb,lin,SKY,FLAT,weave_tile,TILE; import cloth as CL
from mesh7 import FL,PAD
T='../tmp/'; KY=.660       # where the top of the bent knee lies in the pattern of the front
@njit(cache=True)
def raster(U,F,V,H,W):
    """triangles in texture space: interpolated values V and the two texture directions of every triangle"""
    k=V.shape[1]; O=np.zeros((H,W,k),np.float32); M=np.zeros((H,W),np.uint8); I=np.full((H,W),-1,np.int32)
    for f in range(len(F)):
        a,b,c=F[f]; x0,y0=U[a];x1,y1=U[b];x2,y2=U[c]; d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(d)<1e-9: continue
        for y in range(max(0,int(min(y0,y1,y2))-1),min(H,int(max(y0,y1,y2))+2)):
            for x in range(max(0,int(min(x0,x1,x2))-1),min(W,int(max(x0,x1,x2))+2)):
                px=x+.5;py=y+.5;u=((x1-px)*(y2-py)-(x2-px)*(y1-py))/d;v=((x2-px)*(y0-py)-(x0-px)*(y2-py))/d;w=1-u-v;e=-.02 if M[y,x]==0 else -1e-4
                if u>=e and v>=e and w>=e:
                    M[y,x]=1;I[y,x]=f
                    for q in range(k): O[y,x,q]=u*V[a,q]+v*V[b,q]+w*V[c,q]
    return O,M,I
def pulls(P,i,k,w_):
    """dry pull lines: from both corners of the bent knee up the thigh and across it, shorter ones down the shin, lost ones on the thigh"""
    rv=np.random.default_rng(900+i); ppm=P.ppm
    for q in range(46):
        up_=q%3!=2; sd=1 if q%2 else -1; y_=((KY-.055) if up_ else (KY+.055))+rv.uniform(-.022,.022); x_=.010 if sd>0 else w_(y_)-.010; an=rv.uniform(.15,1.35); L_=rv.uniform(.04,.15 if up_ else .11); st=rv.uniform(.0,.06); m_=st+L_*.5; dx_=sd*np.sin(an); dy_=(-1 if up_ else 1)*np.cos(an)
        CL.pull(P,x_+dx_*m_,y_+dy_*m_,float(np.arctan2(dy_,dx_)),L_,rv.uniform(.0014,.0034),rv.uniform(.0008,.0024),rv.uniform(-4,4),rv.choice([-1,1]))
    for q in range(22): y_=rv.uniform(.24,.56); CL.pull(P,rv.uniform(.02,w_(y_)-.02),y_,rv.choice([-1,1])*rv.uniform(.2,1.2),rv.uniform(.03,.10),rv.uniform(.0014,.0036),rv.uniform(.0006,.0020),rv.uniform(-5,5),rv.choice([-1,1]))
def paint(SS=1,only=None):
    J=json.load(open(T+'charts.json')); C=J['charts']; PG=J['page']; z=np.load(T+'state2.npz'); x=z['x'];I=z['I']; nr,nc=I.shape[1:]; L=np.load(T+'low7.npz'); yy=np.linspace(0,LEN,nr); tw=weave_tile(); wm=float(tw.mean()); cv2.imwrite(T+'weave.png',(np.repeat(tw[...,None],3,2)*255).astype(np.uint8))
    COL=np.zeros((PG,PG,3),np.uint8)+np.uint8([40,40,42]); NOR=np.zeros((PG,PG,3),np.uint8)+np.uint8([128,128,255])
    if only is not None and not os.environ.get('FRESH'): COL=cv2.imread(T+'t7_col.png')[...,::-1].copy();NOR=cv2.imread(T+'t7_nor.png')[...,::-1].copy()
    AO=cv2.imread(T+'ao7.png',0) if os.path.exists(T+'ao7.png') else None
    for ci,c in enumerate(C):
        if only is not None and ci not in only: continue
        s=SS if not c['rest'] else 1; k=c['panel'];i=PANELS.index(k); ppm=c['ppm']*s; W_,H_=c['W']*s,c['H']*s
        X,Y=np.meshgrid((((np.arange(W_)+.5)/s-PAD)/c['ppm']+c['x0']).astype(np.float32),(((np.arange(H_)+.5)/s-PAD)/c['ppm']+c['y0']).astype(np.float32))
        p2=panel(k[0],nr,nc); wid=np.interp(Y[:,0],yy,p2[:,-1,0]).astype(np.float32); u=X/wid[:,None]; drop=np.interp(Y[:,0],yy,p2[:,-1,1]-yy).astype(np.float32); row=(Y-np.clip(u,0,1)*drop[:,None])/LEN*(nr-1); colf=np.clip(u,0,1)*(nc-1); w_=lambda q:float(np.interp(q,yy,p2[:,-1,0]))
        G=x[I[i]]*1.; P=Paint(X,Y,ppm,17+i); pos,N,_,cr,cr2=P.fold_map(G,row,colf,(1,1)); sg=-1. if FL[i] else 1.; N=N*sg; P.slope=None; up=N[...,2]
        CL.creases(P,X[0],Y[:,0],60+i*7,None,.85,1.); P.H+=(.0016*CL.facets(X[0],Y[:,0],.052,160+i*7,None,2.3,32,.0010)+.0009*CL.facets(X[0],Y[:,0],.030,170+i*7,None,1.9,-38,.0008)).astype(np.float32)
        P.H+=(.00014*field(X,Y,.014,1200+i,3,.5)+.00002*field(X,Y,.0050,1300+i,2,.6)).astype(np.float32)      # cotton is never quite flat between its folds
        if k[0]=='F': pulls(P,i,k,w_)
        P.H[:]=CL.gb(P.H,.00030*ppm)
        # seams: outer and inner seam, centre seam, knee panel, hem
        ys=np.linspace(.10,LEN,300); wy=np.interp(ys,yy,p2[:,-1,0]); P.seam(np.stack([0*ys,ys],1),side=-1 if k[0]=='F' else 1,double=k[0]=='F',wob=0); cy=ys<CROTCH+.004; P.seam(np.stack([wy,ys],1)[~cy],side=1 if k[0]=='F' else -1,double=False,band=.006,wob=0); P.seam(np.stack([wy,ys],1)[cy],side=1,double=True,band=.0135,raise_=.0011,pucker=.0010,groove=1.3)
        for a_,q in enumerate(seams(k[0])): P.seam(q,side=-1 if a_==0 else 1,band=.0125 if a_<2 else .009,raise_=.0015 if a_<2 else .0010,pucker=.0010,groove=1.7)
        xs=np.linspace(0,.34,40); P.seam(np.stack([xs,0*xs+LEN-.0262],1),side=1,double=True,band=.0085,raise_=.0010,pucker=.0011,groove=1.6); P.dark*=(1-.30*sst(LEN-.004,LEN-.0005,Y)); P.grime+=1.1*sst(LEN-.05,LEN,Y).astype(np.float32)
        if k[0]=='F': sm=seams('F'); yt=np.interp(X,sm[0][:,0],sm[0][:,1]); yb=np.interp(X,sm[1][:,0],sm[1][:,1]); P.H+=(.0006*sst(-.0004,.0008,Y-yt)*sst(-.0004,.0008,yb-Y)*(X<np.interp(Y,sm[2][:,1],sm[2][:,0]))).astype(np.float32)
        PO=POCKET
        if X.max()<-.01 or Y.max()<PO or Y.min()>PO+.18 or X.min()>.10: pass
        elif k[0]=='F': P.pocket([(-.03,PO),(.092,PO+.002),(.098,PO+.010),(.101,PO+.150),(.098,PO+.163),(.088,PO+.171),(-.03,PO+.174)],h=.0026,edge=.0008)
        else: P.pocket([(-.03,PO-.006),(.092,PO),(.096,PO+.174),(-.03,PO+.174)])
        knee=(np.exp(-((Y-KY)/.065)**2)*np.exp(-((u-.48)/.26)**2) if k[0]=='F' else 0*Y); low=sst(LEN-.16,LEN,Y)
        col,rough=CL.cloth(P,31+i,P.H-CL.gb(P.H,.004*ppm)+cr*.6,.11+.20*knee*(.45+.9*np.clip(field(X,Y,.007,1700+i,4,.7),0,1.4))+.38*low,PRINT,FLAT); col=col*WARM
        if not c['rest']:      # uneven yarns, lengthwise and across: the only part of the weave that is large enough for this picture (the threads themselves are in the small repeating one)
            y1=np.clip(field(X,Y*.085,.00085,1400+i,2,.6),-2,2.4); y2=np.clip(field(X*.085,Y,.00085,1500+i,2,.6),-2,2.4); mo=np.clip(1+.5*field(X,Y,.03,1600+i,2,.6),.3,1.8); yn=(y1+y2)*mo; col=col*(1+YARN*yn)[...,None]; P.H+=(.000022*yn).astype(np.float32); del y1,y2,mo,yn
        D,wet=snow(P,k,X,Y,pos,up,i)
        ao=np.ones(X.shape,np.float32)
        if AO is not None: q=AO.shape[0]/PG; ao=cv2.remap(AO.astype(np.float32)/255,(((np.arange(W_)+.5)/s+c['ax'])[None]*q-.5+0*X).astype(np.float32),(((np.arange(H_)+.5)/s+c['ay'])[:,None]*q-.5+0*X).astype(np.float32),cv2.INTER_CUBIC)
        hs=CL.gb(P.H,.0007*ppm); hx,hy=CL.slope(hs,1/ppm,1/ppm); LD=np.float32([-.45,.45,.77]); tX=np.gradient(pos,1/ppm,axis=1)@LD; tY=np.gradient(pos,1/ppm,axis=0)@LD; tl=CL.gb(np.clip(-(hx*tX+hy*tY),-.7,.7),.0003*ppm); col=col*np.clip(1+.80*tl-.55*np.clip(CL.gb(P.H,.0060*ppm)-hs,0,.0016)/.0016*.30,.60,1.28)[...,None]**np.float32([1.05,1.,.93]); del hs,hx,hy,tX,tY,tl
        col=shaded(col,G,nr,row,colf,N,ao,flip=sg); col=col*folded(G,sg,row,colf); col,rough,cover=CL.snowed(P,col,rough,D,41+i,wet); hx,hy=CL.slope(P.H,1/ppm,1/ppm)
        # ---- normal picture
        ch=np.flatnonzero(L['ch']==ci); low_n=None
        U=(L['u']*PG-[c['ax'],c['ay']])*s; f=L['f']; sel=(L['ch'][f]==ci).any(1); f=f[sel]; f=f[(L['ch'][f]>=0).all(1)|(L['ch'][f].max(1)==ci)]
        us,inv=np.unique(f,return_inverse=True); f2=inv.reshape(-1,3).astype(np.int64); nl,m,idx=raster(U[us].astype(np.float64),f2,np.asarray(L['n'][us],np.float64),H_,W_)
        q=distance_transform_edt(m==0,return_distances=False,return_indices=True); nl=nl[q[0],q[1]]; idx=idx[q[0],q[1]]; nl/=np.linalg.norm(nl,axis=-1,keepdims=True)+1e-9
        XL=L['x'][us]; e1=XL[f2[:,1]]-XL[f2[:,0]];e2=XL[f2[:,2]]-XL[f2[:,0]]; d1=L['u'][us][f2[:,1]]-L['u'][us][f2[:,0]];d2=L['u'][us][f2[:,2]]-L['u'][us][f2[:,0]]      # q0,q1,st0,st1 of three.js, counter-clockwise from outside
        bake(COL,NOR,c,s,nl,idx,e1.astype(np.float32),e2.astype(np.float32),d1.astype(np.float32),d2.astype(np.float32),N,G,sg,row,colf,hx,hy,col,wm)
        print(ci,k,(H_,W_),'snow',round(float(cover.mean()),3),flush=True)
        for n_,A in(('col',COL),('nor',NOR)): cv2.imwrite(T+f't7_{n_}.png',A[...,::-1])
def bake(COL,NOR,c,s,nl,idx,e1,e2,d1,d2,N,G,sg,row,colf,hx,hy,col,wm):
    tan=lambda a:(lambda d:d/(np.linalg.norm(d,axis=-1,keepdims=True)+1e-12))(np.gradient(G,axis=a)).astype(np.float32); r=lambda g:cv2.remap(np.ascontiguousarray(g.astype(np.float32)),colf.astype(np.float32),row.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    tX,tY=r(tan(1)),r(tan(0)); nf=N-hx[...,None]*tX-hy[...,None]*tY; mm=np.hypot(hx,hy); nf/=np.linalg.norm(nf,axis=-1,keepdims=True)+1e-9; nf=nf.astype(np.float32); del tX,tY,mm
    q0,q1,s0,s1=e1[idx],e2[idx],d1[idx],d2[idx]; a=np.cross(q1,nl).astype(np.float32);b=np.cross(nl,q0).astype(np.float32); TT=a*s0[...,:1]+b*s1[...,:1]; BB=a*s0[...,1:]+b*s1[...,1:]; del a,b,q0,q1,s0,s1
    dt=np.maximum((TT*TT).sum(-1),(BB*BB).sum(-1)); k=1/np.sqrt(np.maximum(dt,1e-20)); TT*=k[...,None];BB*=k[...,None]
    # nf = a TT + b BB + c nl ; TT and BB lie in the plane of nl
    tt=(TT*TT).sum(-1);bb=(BB*BB).sum(-1);tb=(TT*BB).sum(-1);nt=(nf*TT).sum(-1);nb=(nf*BB).sum(-1);de=np.maximum(tt*bb-tb*tb,1e-6); x=(nt*bb-nb*tb)/de; y=(nb*tt-nt*tb)/de; z=np.maximum((nf*nl).sum(-1),.12)
    o=np.stack([x,-y,z],-1); m=np.hypot(o[...,0],o[...,1])/o[...,2]; o[...,:2]*=(np.minimum(1,2.2/np.maximum(m,1e-6)))[...,None]; o/=np.linalg.norm(o,axis=-1,keepdims=True)
    if s>1: col=cv2.resize(col.astype(np.float32),(c['W'],c['H']),interpolation=cv2.INTER_AREA); o=cv2.resize(o.astype(np.float32),(c['W'],c['H']),interpolation=cv2.INTER_AREA); o/=np.linalg.norm(o,axis=-1,keepdims=True)+1e-9
    sl=np.s_[c['ay']:c['ay']+c['H'],c['ax']:c['ax']+c['W']]; COL[sl]=(np.clip(srgb(np.clip(col*SKY/wm,0,1)),0,1)*255+.5).astype(np.uint8); NOR[sl]=(np.clip(o*.5+.5,0,1)*255+.5).astype(np.uint8)
def folded(G,sg,row,colf):
    """version 9: in the flat light before sunrise a fold is seen by the thin dark line at its foot and the lighter side that looks to the sky. Both come from the grown folds themselves (2.5 mm net), at two sizes"""
    G=G.astype(np.float32); bl=lambda A,q:np.stack([cv2.GaussianBlur(A[...,c],(0,0),q,borderType=cv2.BORDER_REPLICATE) for c in range(3)],-1); n=np.cross(np.gradient(G,axis=1),np.gradient(G,axis=0)); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-12; n=n*sg; nb=bl(n,9); nb/=np.linalg.norm(nb,axis=-1,keepdims=True)+1e-9
    h1=((bl(G,1.6)-G)*n).sum(-1)*1000; h2=((bl(G,4.)-G)*nb).sum(-1)*1000; L1=np.float32([-.62,.25,.55]); d=(bl(n,.7)-nb)@L1
    k=(1-.24*np.clip(h1/.40,0,1)**1.4-.06*np.clip(h2/1.6,0,1)+.06*np.clip(-h1/.4,0,1))*np.clip(1+.22*d,.76,1.18)
    return np.clip(cv2.remap(np.ascontiguousarray(k.astype(np.float32)),colf.astype(np.float32),row.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),.40,1.3)[...,None]**np.float32([1.06,1.,.90])
POCKET=.352; YARN=.024
PRINT=.62; WARM=np.float32([1.09,1.055,.995])      # version 8: paler print, a warmer and lighter cotton than the snow behind it
def snow(P,k,X,Y,pos,up,i):
    from snowcloth import cover_at
    D=cover_at(k,X,Y); near=np.exp(-np.clip(pos[...,2]+.01,0,1)/.020); wetn=field(X,Y,.05,900+i,4)
    D=np.clip(D*.62+near*.55*sst(-.9,.8,wetn)+.11*sst(.35,.9,up)*np.clip(field(X,Y,.020,940+i,3)-.35,0,1)*(1. if k[0]=='F' else .4)+P.grime*sst(.2,.8,up)*.16*np.clip(field(X,Y,.018,930+i,3),0,1),0,1)
    return D,.55*np.clip(near*sst(-.6,.6,wetn+.3),0,1)
if __name__=='__main__': a=sys.argv[1:]; paint(int(a[0]) if a else 1,[int(v) for v in a[1].split(',')] if len(a)>1 else None)
