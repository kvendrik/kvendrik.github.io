"""Sewing pattern: trousers from four flat panels, jacket skirt from one tube. Everything is a grid, so UV = pattern and every finer level is a plain resample."""
import numpy as np
# height along the leg (m from waist, on the outseam) -> panel widths
ROWS0,COLS0=128,34     # coarse level: about 1 cm
CROTCH=.262; LEN=1.135
def cur(x,xs,ys):
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(xs,ys)(x)
def panel(kind,nr,nc):
    """2D pattern of a panel: (nr,nc,2) x from outseam (0) to inside, y down from the waist"""
    v=np.linspace(0,LEN,nr)
    yk=[0,.10,.20,CROTCH,.40,.58,.74,.86,.99,LEN]
    SL=float(__import__('os').environ.get('SLIM',.95)); sl_=1-(1-SL)*np.clip((v-.70)/.12,0,1)
    if kind=='F': w=cur(v,yk,[.235,.255,.295,.360,.345,.312,.288,.272,.252,.234]); drop=cur(v,[0,.15,CROTCH,.5,LEN],[.01,.01,.0,.0,.0])
    else: w=cur(v,yk,[.245,.275,.330,.400,.360,.318,.280,.266,.248,.234]); drop=cur(v,[0,.15,CROTCH,.5,LEN],[-.05,-.02,.0,.0,.0])
    WD=float(__import__('os').environ.get('WIDE',1.)); w=w*sl_*(1+(WD-1)*np.clip((v-.22)/.14,0,1)*np.clip((LEN-.02-v)/.20,0,1)); s=np.linspace(0,1,nc)   # version 7: more width from the thigh to the shin, so the cloth hangs instead of being stretched
    x=s[None]*w[:,None]; y=v[:,None]+s[None]*drop[:,None]
    return np.stack([x,y],-1)
PANELS=['FR','BR','FL','BL']
def topology(level):
    nr=(ROWS0-1)*2**level+1; nc=(COLS0-1)*2**level+1
    ids=np.arange(4*nr*nc).reshape(4,nr,nc)
    crow=int(round(CROTCH/LEN*(ROWS0-1)))*2**level
    par=ids.copy()
    F,B,G,H=0,1,2,3
    par[B,:,0]=par[F,:,0]; par[H,:,0]=par[G,:,0]                       # outseams
    par[B,crow:,-1]=par[F,crow:,-1]; par[H,crow:,-1]=par[G,crow:,-1]   # inseams
    par[G,:crow+1,-1]=par[F,:crow+1,-1]; par[H,:crow+1,-1]=par[B,:crow+1,-1]  # centre seams
    c=par[F,crow,-1]
    for p in range(4): par[p,crow,-1]=c
    u,inv=np.unique(par,return_inverse=True); return inv.reshape(4,nr,nc),nr,nc,crow,len(u)
def seams(kind):
    """seam lines inside a panel, pattern metres: list of (points (n,2)); f(v) = inner edge of the panel"""
    if kind!='F': return []
    w=lambda y:np.interp(y,np.linspace(0,LEN,200),panel('F',200,2)[:,1,0]); s=np.linspace(0,1,60); a=[]
    # version 7: with the knee bent this far the top of the knee lies at y .66 of the front. The knee panel (second layer) starts a hand above it on the thigh, as in open1 and open2, and ends a hand below
    y=.602-.024*np.sin(np.pi*s*.92+.12); a.append(np.stack([s*w(y),y],1))                   # top of the knee panel: an arc that bends up the thigh
    y=.800+.016*np.sin(np.pi*s); a.append(np.stack([s*w(y),y],1))                          # foot of the knee panel
    y=np.linspace(.600,.808,60); a.append(np.stack([w(y)*(.80-.05*np.sin((y-.600)/.208*np.pi)),y],1))   # inner side of the knee panel
    y=np.linspace(.690,.704,20); q=np.linspace(.80,1,20); a.append(np.stack([q*w(y),y],1))     # dart behind the knee
    return a
def noise2(nr,nc,seed,cell):
    from scipy.ndimage import zoom
    r=np.random.default_rng(seed); g=r.standard_normal((int(LEN/cell)+4,int(.4/cell)+4)); return np.clip(zoom(g,(nr/g.shape[0],nc/g.shape[1]),order=3),-2.2,2.2)
# folds that wear has set into the cloth: along these lines the cloth has some spare width, so it rises there by itself and the simulation decides how.
# (panel, points (part of the panel width 0 outside .. 1 inside, y from the waist), spare width, half width in metres)
CREASE=[('FL',[(.93,.330),(.74,.440),(.60,.560),(.55,.655)],.20,.012),('FL',[(.97,.420),(.86,.520),(.76,.610),(.70,.700)],.17,.010),('FL',[(.30,.400),(.34,.500),(.42,.590),(.44,.680)],.17,.011),('FL',[(.10,.470),(.15,.560),(.24,.640),(.29,.725)],.20,.010),
 ('FL',[(.02,.660),(.12,.705),(.24,.752)],.17,.009),('FL',[(.03,.800),(.14,.780),(.27,.770)],.18,.009),('FL',[(.98,.690),(.88,.725),(.74,.750)],.18,.009),('FL',[(.99,.800),(.87,.785),(.72,.780)],.17,.009),
 ('FL',[(.36,.800),(.28,.870),(.16,.950)],.17,.010),('FL',[(.62,.800),(.66,.880),(.78,.970)],.18,.010),('FL',[(.50,.830),(.47,.920),(.52,1.010)],.14,.009),
 ('FR',[(.95,.320),(.80,.430),(.66,.540),(.58,.660)],.19,.012),('FR',[(.62,.420),(.52,.520),(.47,.600),(.48,.690)],.15,.010),('FR',[(.97,.460),(.88,.560),(.77,.640),(.71,.715)],.18,.010),('FR',[(.12,.430),(.20,.540),(.30,.630),(.34,.700)],.19,.011),
 ('FR',[(.02,.690),(.13,.725),(.26,.760)],.18,.009),('FR',[(.02,.830),(.15,.800),(.28,.782)],.17,.009),('FR',[(.98,.665),(.86,.705),(.73,.738)],.17,.009),('FR',[(.99,.790),(.86,.778),(.72,.770)],.18,.009),
 ('FR',[(.33,.800),(.24,.880),(.20,.960)],.18,.010),('FR',[(.66,.800),(.74,.870),(.88,.940)],.17,.010),('FR',[(.52,.835),(.56,.930),(.50,1.020)],.14,.009),
 ('BL',[(.05,.640),(.25,.700),(.45,.730)],.20,.012),('BL',[(.03,.790),(.25,.770),(.50,.760)],.22,.012),('BL',[(.97,.660),(.75,.710),(.55,.740)],.20,.012),('BL',[(.97,.800),(.75,.790),(.45,.795)],.20,.012),
 ('BR',[(.05,.650),(.25,.705),(.48,.725)],.20,.012),('BR',[(.03,.800),(.28,.775),(.50,.765)],.22,.012),('BR',[(.97,.650),(.72,.715),(.52,.745)],.20,.012),('BR',[(.97,.790),(.70,.795),(.42,.800)],.20,.012)]
def growth(name,X):
    """(nr,nc,3): spare length of the cloth as a tensor xx,yy,xy"""
    from scipy.interpolate import PchipInterpolator
    from scipy.spatial import cKDTree
    E=np.zeros(X.shape[:2]+(3,)); w=X[:,-1,0]; v=np.linspace(0,LEN,len(w)); r=np.random.default_rng(sum(map(ord,name)))
    for k,pts,a,hw in CREASE:
        if k!=name: continue
        q=np.array([(s*np.interp(y,v,w),y) for s,y in pts]); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; u=np.linspace(0,t[-1],160); Q=np.stack([PchipInterpolator(t,q[:,c])(u) for c in(0,1)],1)
        T=np.gradient(Q,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); m=np.stack([T[:,1],-T[:,0]],1); Q=Q+m*(.0035*np.sin(u/.05*2+r.uniform(0,6))+.002*np.sin(u/.021*2+r.uniform(0,6)))[:,None]
        d,i=cKDTree(Q).query(X.reshape(-1,2)); z=u[i]/t[-1]; tp=np.sin(np.pi*np.clip(z,.0,1)**.85)**.6*(1+.35*np.sin(z*9+r.uniform(0,6))); f=(a*tp*np.exp(-(d/(hw*(.8+.5*z)))**2)).reshape(X.shape[:2]); M=m[i].reshape(X.shape); E[...,0]+=f*M[...,0]**2; E[...,1]+=f*M[...,1]**2; E[...,2]+=f*M[...,0]*M[...,1]
    return E
def constraints(level,knee=float(__import__('os').environ.get('KNEEX',.02)),shrink=.984):
    """edges (i,j,rest,kind) kind 0 warp/weft 1 shear 2 bend"""
    I,nr,nc,crow,nv=topology(level); E={}
    P=[panel(k[0],nr,nc) for k in PANELS]
    out=[]
    for p in range(4):
        X=P[p].copy()
        # extra length over the front of the knee (a shaped knee panel) is given to the rest lengths only
        v=np.linspace(0,LEN,nr)[:,None]; s=np.linspace(0,1,nc)[None]
        g=1+(knee if p in(0,2) else -.02)*np.exp(-((v-.665)/.11)**2)*np.sin(np.pi*np.clip(s,0,1))**1.0
        # cloth never relaxes evenly: a few percent of slack here and there gives the soft bumps
        NZ=float(__import__('os').environ.get('NZ',1.)); g=g*(1+NZ*(.010*noise2(nr,nc,11+p,.16)+.006*noise2(nr,nc,31+p,.05))); hh=LEN/(nr-1)
        for q in seams(PANELS[p][0]):
            from scipy.spatial import cKDTree
            D=cKDTree(q).query(X.reshape(-1,2))[0].reshape(nr,nc); g=g*(1-.055*np.exp(-(D/.005)**2))
        Eg=growth(PANELS[p],X); SLIM=float(__import__('os').environ.get('SLIM',.95)); SH=float(__import__('os').environ.get('SHORT',1.)); gy=np.broadcast_to(1-(1-SH)*np.clip((v-.80)/.05,0,1)*np.clip((LEN-.03-v)/.04,0,1),(nr,nc))   # the legs of the trousers are cut shorter than the first version: they break once over the boot instead of lying in thick rolls
        CR=float(__import__('os').environ.get('CREASES',1.))
        def add(a,b,xa,xb,kind,gg,sl=None):
            d=np.linalg.norm((xb-xa),axis=-1); 
            dy=np.abs(xb-xa)[...,1]/np.maximum(d,1e-9); d=d*(gg if kind!=1 else 1+(gg-1)*.8)*(1+((gy[sl] if sl is not None else 1)-1)*dy**2)
            if sl is not None: e_=(xb-xa)/np.maximum(np.linalg.norm(xb-xa,axis=-1,keepdims=True),1e-9); ex=Eg[sl]; d=d*(1+CR*(e_[...,0]**2*ex[...,0]+e_[...,1]**2*ex[...,1]+2*e_[...,0]*e_[...,1]*ex[...,2]))
            out.append(np.stack([a.ravel(),b.ravel(),d.ravel(),np.full(a.size,kind)],1))
        G=lambda sl:np.broadcast_to(g,(nr,nc))[sl]
        add(I[p,:-1,:],I[p,1:,:],X[:-1],X[1:],0,G(np.s_[:-1,:]),np.s_[:-1,:]); add(I[p,:,:-1],I[p,:,1:],X[:,:-1],X[:,1:],0,G(np.s_[:,:-1]),np.s_[:,:-1])
        add(I[p,:-1,:-1],I[p,1:,1:],X[:-1,:-1],X[1:,1:],1,G(np.s_[:-1,:-1]),np.s_[:-1,:-1]); add(I[p,1:,:-1],I[p,:-1,1:],X[1:,:-1],X[:-1,1:],1,G(np.s_[:-1,:-1]),np.s_[:-1,:-1])
        add(I[p,:-2,:],I[p,2:,:],X[:-2],X[2:],2,G(np.s_[1:-1,:]),np.s_[1:-1,:]); add(I[p,:,:-2],I[p,:,2:],X[:,:-2],X[:,2:],2,G(np.s_[:,1:-1]),np.s_[:,1:-1])
    # bending across the seams
    def cross(p,q,col,r):
        a=I[p,r,1 if col==0 else -2]; b=I[q,r,1 if col==0 else -2]
        pa=P[p][r];pb=P[q][r]; e=(lambda X:np.linalg.norm(X[:,1]-X[:,0],axis=-1)) if col==0 else (lambda X:np.linalg.norm(X[:,-1]-X[:,-2],axis=-1))
        out.append(np.stack([a,b,e(pa)+e(pb),np.full(a.size,2)],1))
    al=np.arange(nr); cross(0,1,0,al);cross(2,3,0,al);cross(0,1,-1,al[crow+1:]);cross(2,3,-1,al[crow+1:]);cross(0,2,-1,al[:crow]);cross(1,3,-1,al[:crow])
    C=np.concatenate(out); 
    # merge edges that two panels share, seams are a little shorter than the cloth beside them: that is what puckers
    a=np.minimum(C[:,0],C[:,1]);b=np.maximum(C[:,0],C[:,1]); key=(a*nv+b).astype(np.int64)*3+C[:,3].astype(np.int64)
    u,inv,cnt=np.unique(key,return_inverse=True,return_counts=True); r=np.bincount(inv,C[:,2])/cnt
    k=(u%3).astype(np.int64); ab=u//3; i=(ab//nv).astype(np.int64); j=(ab%nv).astype(np.int64); m=i!=j
    r=np.where((cnt>1)&(k==0),r*shrink,r)
    # knee panel seams, cut as arcs in the front panel, pull too
    return i[m],j[m],r[m],k[m],nv,I,nr,nc,crow,P
# jacket
JR0,JC0=57,112; JLEN=.56
def jw(v): return cur(v,[0,.04,.10,.17,.28,.42,.50,JLEN],[.46,.62,.92,1.06,1.07,1.04,1.03,.96])
def jacket_constraints(level):
    nr=(JR0-1)*2**level+1; nc=JC0*2**level; v=np.linspace(0,JLEN,nr); w=jw(v)/nc; dv=JLEN/(nr-1)
    I=np.arange(nr*nc).reshape(nr,nc); R=np.roll; out=[]
    from scipy.ndimage import zoom
    z=np.random.default_rng(5).standard_normal((14,24)); z=np.concatenate([z,z[:,:3]],1); z=np.clip(zoom(z,(nr/14,(nc*27/24)/27),order=3)[:nr,:nc],-2,2); z=z*np.linspace(0,1,nr)[:,None]**.5
    def add(a,b,d,k): out.append(np.stack([a.ravel(),b.ravel(),np.broadcast_to(d,a.shape).ravel().astype(float)*(1+.022*z[:a.shape[0]].ravel()),np.full(a.size,k)],1))
    add(I[:-1],I[1:],dv,0); add(I,R(I,-1,1),w[:,None],0); dg=np.hypot(dv,(w[1:]+w[:-1])/2)[:,None]
    add(I[:-1],R(I,-1,1)[1:],dg,1); add(I[1:],R(I,-1,1)[:-1],dg,1); add(I[:-2],I[2:],2*dv,2); add(I,R(I,-2,1),2*w[:,None],2)
    C=np.concatenate(out); return C[:,0].astype(np.int64),C[:,1].astype(np.int64),C[:,2],C[:,3].astype(np.int64),nr*nc,I,nr,nc
