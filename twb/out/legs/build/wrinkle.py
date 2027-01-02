"""Version 9: the folds are grown, not drawn. The draped leg (2.5 mm net round the leg) gets a little more cloth than it has room for, in the directions in which a bent knee really has too much of it, and is let go: it buckles by itself.
Three forces per round: springs along, across and on both diagonals (rest length = length now x (1 + growth in that direction)), stiffness against bending (fourth difference), and the soft ground under it (body and long johns: pulls back a little, and lets nothing sink in deeper than `deep`).
Width of the folds = 2 pi (bend/ground)^(1/4) cells; steepness = 2 sqrt(growth). Because the cloth cannot go inwards, folds become narrow ridges with flat cloth between them, as on a real knee.
wrinkle(G0,n,XS,Y,wf,name) -> G (same net)"""
import numpy as np,time,os
from numba import njit,prange
from scipy.ndimage import gaussian_filter
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
@njit(cache=True,fastmath=True)
def stretch(x,w,La,Lb,Lc,Ld,stiff):
    R,C=w.shape
    for fam in range(4):
        da=(0,1,1,1)[fam];db=(1,0,1,-1)[fam];L=(La,Lb,Lc,Ld)[fam]
        for i in range(R-da):
            for j in range(C):
                k=j+db
                if k<0 or k>=C: continue
                a=w[i,j];b=w[i+da,k];s=a+b
                if s<=0: continue
                d0=x[i,j,0]-x[i+da,k,0];d1=x[i,j,1]-x[i+da,k,1];d2=x[i,j,2]-x[i+da,k,2];d=np.sqrt(d0*d0+d1*d1+d2*d2)+1e-12
                q=(d-L[i,j])/d/s*stiff
                x[i,j,0]-=a*q*d0;x[i,j,1]-=a*q*d1;x[i,j,2]-=a*q*d2;x[i+da,k,0]+=b*q*d0;x[i+da,k,1]+=b*q*d1;x[i+da,k,2]+=b*q*d2
@njit(cache=True,fastmath=True,parallel=True)
def soft(x,g,n,w,D,bend,kn,kt,deep,high):
    R,C=w.shape
    for i in prange(R):
        for j in range(C):
            for c in range(3): D[i,j,c]=x[i,j,c]-g[i,j,c]
    for i in prange(2,R-2):
        for j in range(2,C-2):
            if w[i,j]<=0: continue
            b0=0.;b1=0.;b2=0.
            # 13 point fourth difference
            for c in range(3):
                v=20*D[i,j,c]-8*(D[i-1,j,c]+D[i+1,j,c]+D[i,j-1,c]+D[i,j+1,c])+2*(D[i-1,j-1,c]+D[i-1,j+1,c]+D[i+1,j-1,c]+D[i+1,j+1,c])+D[i-2,j,c]+D[i+2,j,c]+D[i,j-2,c]+D[i,j+2,c]
                if c==0:b0=v
                elif c==1:b1=v
                else:b2=v
            d0=D[i,j,0];d1=D[i,j,1];d2=D[i,j,2];h=d0*n[i,j,0]+d1*n[i,j,1]+d2*n[i,j,2];a=w[i,j]
            x[i,j,0]-=a*(bend*b0+kt*(d0-h*n[i,j,0])+kn[i,j]*h*n[i,j,0]);x[i,j,1]-=a*(bend*b1+kt*(d1-h*n[i,j,1])+kn[i,j]*h*n[i,j,1]);x[i,j,2]-=a*(bend*b2+kt*(d2-h*n[i,j,2])+kn[i,j]*h*n[i,j,2])
            h=(x[i,j,0]-g[i,j,0])*n[i,j,0]+(x[i,j,1]-g[i,j,1])*n[i,j,1]+(x[i,j,2]-g[i,j,2])*n[i,j,2]
            e=0.
            if h<-deep[i,j]: e=-deep[i,j]-h
            elif h>high: e=high-h
            if e!=0:
                x[i,j,0]+=e*n[i,j,0];x[i,j,1]+=e*n[i,j,1];x[i,j,2]+=e*n[i,j,2]
def growth(XS,Y,wf,nm):
    """symmetric 2x2 map: how much longer the cloth is than its room, by direction (x across, y down the leg)"""
    from tension import warp
    KY=.660; r=np.random.default_rng(dict(R=5,L=9)[nm]); W=np.interp(Y,Y[:,0],wf); cx=(.47 if nm=='R' else .45)*np.interp(KY,Y[:,0],wf); N=lambda c,s:warp(XS.shape,.0025,c,1.,s+dict(R=100,L=200)[nm])
    dx=XS-cx;dy=(Y-KY)*.92; q=np.hypot(dx,dy)+1e-6; ang=np.arctan2(dx,-dy)          # 0 = up the thigh
    F=XS>-.004; E11=np.zeros(XS.shape);E12=E11.copy();E22=E11.copy()
    def put(a,e):                                                              # folds that RUN along a (angle from the leg axis, x = sin, y = cos): cloth too long across that
        nonlocal E11,E12,E22; tx=np.cos(a);ty=-np.sin(a); E11=E11+e*tx*tx;E12=E12+e*tx*ty;E22=E22+e*ty*ty
    side=np.abs(dx)/q; mod=np.clip(.95+1.05*N(.020,1),.0,2.8); mod2=np.clip(.9+1.1*N(.026,2),.0,2.9); G=float(os.environ.get('GR',1.1))
    ring=ss(.022,.060,q)*ss(.185,.115,q); a=np.arctan2(dx,dy)+.50*N(.022,3)                                # rays round the kneecap
    put(a,.074*ring*(.10+1.0*side**1.6)*mod)
    u=np.clip(XS/W,0,1); th=ss(.25,.33,Y)*ss(.60,.52,Y)*F; c=(u-.5)*2; put(-.85*c+.60*N(.030,4),.062*th*mod2*(.16+1.0*ss(.10,.38,np.abs(u-.5))))               # thigh: from both corners of the knee towards the middle of the hip
    put(.95+.35*N(.04,5),.030*ss(.22,.28,Y)*ss(.46,.36,Y)*ss(.45,.85,u)*F*mod)                                                # out of the crotch over the thigh
    sh=ss(.74,.80,Y)*ss(1.10,1.02,Y); put((.55*c+.5*N(.05,6))*np.where(F,1,-1),.034*sh*mod2)                                  # shin: hangs from the knee
    for d_,w_,y_,e_ in ((.30,.10,-.035,.030),(-.35,.10,-.030,.030),(0,.5,-.075,.022)): put(np.pi/2+.8*d_*dx/.08+.35*N(.03,11),e_*ss(.030,.012,np.abs(dy-y_-.10*(dx)**2/.05-.012*N(.03,12)))*np.clip(.6+N(.03,13),0,2)*.30*ss(.13,.08,np.abs(dx))*F)      # low crescents over the top of the knee: the cloth slides up there when he sits down
    bk=ss(.0,-.05,XS)*ss(.52,.58,Y)*ss(.86,.74,Y); put(np.pi/2+.35*N(.03,7),.045*bk*mod)                                     # hollow of the knee: across the leg
    e=.0055*np.clip(1+.9*N(.016,8),0,2.6); E11+=e;E22+=e; t=ss(1.0,1.6,N(.012,9)); E22+=.018*t*F; E11+=.014*ss(1.0,1.6,N(.012,10))*F                # a little everywhere: cotton that has been worn
    return E11*G,E12*G,E22*G
from tension import warp
def wrinkle(G0,n,XS,Y,wf,nm,its=int(os.environ.get('WI',1400)),bend=.014):
    t0=time.time(); R,C=XS.shape; Yy=Y if Y.shape==XS.shape else np.broadcast_to(Y,XS.shape); E11,E12,E22=growth(XS,Yy,wf,nm)
    def rest(da,db):
        sl=np.zeros((R,C)); i=np.arange(R-da); js=np.arange(C); j=js[(js+db>=0)&(js+db<C)]; A=G0[np.ix_(i,j)];B=G0[np.ix_(i+da,j+db)]; L=np.linalg.norm(A-B,axis=-1); dx=XS[np.ix_(i+da,j+db)]-XS[np.ix_(i,j)];dy=np.full_like(dx,.0025*da); m=np.hypot(dx,dy)+1e-12; dx/=m;dy/=m; e=E11[np.ix_(i,j)]*dx*dx+2*E12[np.ix_(i,j)]*dx*dy+E22[np.ix_(i,j)]*dy*dy; sl[np.ix_(i,j)]=L*(1+np.clip(e,-.02,.12)); return sl
    La,Lb,Lc,Ld=rest(0,1),rest(1,0),rest(1,1),rest(1,-1); q=np.minimum(np.arange(C),C-1-np.arange(C)); w=(ss(.235,.275,Yy)*ss(1.095,1.05,Yy)*ss(1,9,q)[None]); w[w<.02]=0
    lam=float(os.environ.get('LAM',.85))*(.0235+.011*ss(.56,.45,Yy)+.010*ss(.80,.92,Yy))*(1+.35*ss(.22,.42,np.abs(np.clip(XS/np.interp(Yy,Yy[:,0],wf),0,1)-.5)))*np.exp(.28*warp(XS.shape,.0025,.03,1.,dict(R=77,L=78)[nm])); kn=bend*(2*np.pi/(lam/.0025))**4; KYd=np.hypot(XS-.46*np.interp(.66,Yy[:,0],wf),Yy-.66); deep=.0004+.0012*ss(.06,.16,KYd)+.002*ss(.80,.9,Yy); D=np.zeros_like(G0); r=np.random.default_rng(3); h=gaussian_filter(r.normal(0,1,(R,C)),2.2); x=G0+n*(h/h.std()*.0003*w)[...,None]; xp=x.copy()
    Z=[np.zeros((R,C)) for _ in range(4)]; fam=((0,1),(1,0),(1,1),(1,-1)); full=[La,Lb,Lc,Ld]
    for z,(da,db) in zip(Z,fam): js=np.arange(C); j=js[(js+db>=0)&(js+db<C)]; i=np.arange(R-da); z[np.ix_(i,j)]=np.linalg.norm(G0[np.ix_(i,j)]-G0[np.ix_(i+da,j+db)],axis=-1)
    for k in range(its):
        if k%20==0: f=min(1,(k+20)/(its*.55)); cur=[z*(1-f)+l*f for z,l in zip(Z,full)]                       # the cloth grows slowly: folds find their place and run together
        m=.90 if k<its*.8 else .6; x,xp=x+(x-xp)*m*(w>0)[...,None],x; stretch(x,w,*cur,.8); soft(x,G0,n,w,D,bend,kn,.004,deep,.016)
    h=((x-G0)*n).sum(-1); print('wrinkle',nm,round(time.time()-t0,1),'s, height mm',(np.percentile(h,[1,50,90,99,100])*1000).round(1)); return x
