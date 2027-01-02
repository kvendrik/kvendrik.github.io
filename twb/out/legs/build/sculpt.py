"""From the simulated drape (5 mm) to the final cloth (2.5 mm grid, tmp/state2.npz).
The big shape and the bunched folds of the shins are the simulation. This adds what a mass-spring sheet of 5 mm loses: the long pulled folds that run from the kneecap to crotch, hollow of the knee and shin (PULL),
short puckers along the seams, and sharper crests. All folds are real height in the mesh, so they show in the outline."""
import numpy as np
from pattern import *
from scipy.ndimage import gaussian_filter,gaussian_filter1d
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
import folds as F
ss=F.ss
# (panel, points (part of panel width from the outer seam, y from the waist), height, half width, lean -1..1) metres
PULL=[
 # left: over the thigh to the kneecap
 ('FL',[(.97,.430),(.84,.525),(.73,.615),(.66,.690),(.60,.745)],.0110,.0130,.5),('FL',[(.60,.420),(.555,.530),(.52,.620),(.50,.690)],.0070,.0120,-.4),('FL',[(.10,.480),(.17,.590),(.25,.680),(.35,.742)],.0110,.0130,-.5),('FL',[(.36,.520),(.375,.600),(.41,.680)],.0055,.0095,.5),
 # from the hollow of the knee, up over both sides
 ('FL',[(1.0,.672),(.90,.705),(.80,.735),(.72,.755)],.0100,.0105,.5),('FL',[(1.0,.775),(.89,.785),(.77,.788)],.0120,.0130,.5),('FL',[(.0,.700),(.12,.735),(.25,.760)],.0115,.0130,-.5),('FL',[(.0,.800),(.14,.800)],.0110,.0120,-.5),
 # right
 ('FR',[(.97,.400),(.87,.510),(.77,.610),(.69,.690),(.61,.748)],.0105,.0130,.5),('FR',[(.46,.430),(.47,.540),(.49,.630),(.51,.700)],.0065,.0115,-.4),('FR',[(.12,.450),(.19,.570),(.27,.670),(.36,.740)],.0115,.0135,-.5),('FR',[(.66,.520),(.62,.600),(.58,.685)],.0050,.0095,.5),
 ('FR',[(1.0,.695),(.89,.730),(.75,.758)],.0115,.0130,.5),('FR',[(1.0,.795),(.86,.796)],.0110,.0125,.5),('FR',[(.0,.680),(.12,.722),(.26,.755)],.0110,.0130,-.5),('FR',[(.0,.780),(.14,.788)],.0115,.0125,-.5)]
def field(kind,s,Y,W,lines,seed):
    """height (m) of a set of folds; s = part of the width, Y = m from the waist, W = panel width per row"""
    P3=np.zeros(Y.shape); V=np.zeros(Y.shape); X=s*W; r=np.random.default_rng(seed); y0=Y[:,0]; w0=W[:,0]
    for k,pts,A,hw,lean in lines:
        if k!=kind: continue
        q=np.array([(a*np.interp(y,y0,w0),y) for a,y in pts]); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; n=int(t[-1]/.0015)+8; u=np.linspace(0,t[-1],n); Q=np.stack([PchipInterpolator(t,q[:,c])(u) for c in(0,1)],1)
        T=np.gradient(Q,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); m=np.stack([T[:,1],-T[:,0]],1); ph=r.uniform(0,6.3,6)
        Q=Q+m*(.0030*np.sin(u/.034+ph[0])+.0010*np.sin(u/.015+ph[1]))[:,None]
        R=hw*5; i0=np.searchsorted(y0,Q[:,1].min()-R); i1=np.searchsorted(y0,Q[:,1].max()+R); sl=np.s_[i0:i1]
        d,i=cKDTree(Q).query(np.stack([X[sl].ravel(),Y[sl].ravel()],1),distance_upper_bound=R); ok=np.isfinite(d); i=np.where(ok,i,0); d=np.where(ok,d,9.); z=u[i]/t[-1]
        side=np.sign(((np.stack([X[sl].ravel(),Y[sl].ravel()],1)-Q[i])*m[i]).sum(1)); over=np.where((i==0)|(i==n-1),np.abs(((np.stack([X[sl].ravel(),Y[sl].ravel()],1)-Q[i])*T[i]).sum(1)),0)
        ww=hw*(1+.28*np.sin(z*7+ph[2]))*(1+.45*lean*side); amp=A*np.sin(np.pi*np.clip(.06+z*.88,0,1))**.75*(1+.20*np.sin(z*8+ph[3])); b=d/ww
        crest=amp*np.exp(-np.abs(b)**1.55)*np.exp(-(over/.006)**2); val=amp*.42*np.exp(-((b-1.9)/.75)**2)*np.exp(-(over/.006)**2)
        P3[sl]+=(np.maximum(crest,0)**3).reshape(P3[sl].shape); V[sl]=np.maximum(V[sl],val.reshape(V[sl].shape))
    c=np.cbrt(P3); return c-V*(1-np.clip(c/.003,0,1))
def _noise(shape,cell,seed,oct=3):
    from scipy.ndimage import zoom
    r=np.random.default_rng(seed); o=np.zeros(shape); a=1.
    for q in range(oct):
        g=r.standard_normal((int(shape[0]*.0025/cell)+4,int(shape[1]*.0025/cell)+4)); o+=a*zoom(g,(shape[0]/g.shape[0],shape[1]/g.shape[1]),order=3)[:shape[0],:shape[1]]; a*=.5; cell/=2
    return o
def pucker(kind,s,Y,W,nm):
    """seams are a little short: the cloth beside them rises in short waves, thread by thread different"""
    H=np.zeros(Y.shape); X=s*W; r=np.random.default_rng(ord(nm))
    for q in seams(kind)[:3]:
        t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; u=np.linspace(0,t[-1],int(t[-1]/.001)); Q=np.stack([np.interp(u,t,q[:,c]) for c in(0,1)],1); d,i=cKDTree(Q).query(np.stack([X.ravel(),Y.ravel()],1),distance_upper_bound=.05); ok=np.isfinite(d); i=np.where(ok,i,0); d=np.where(ok,d,9)
        ph=np.cumsum(r.uniform(.7,1.5,len(u)))*.001/.0155*2*np.pi; am=np.interp(u,np.arange(0,t[-1]+.03,.02),r.uniform(.0,1.4,len(np.arange(0,t[-1]+.03,.02)))); le=np.interp(u,np.arange(0,t[-1]+.03,.013),r.uniform(.008,.026,len(np.arange(0,t[-1]+.03,.013))))
        H+=(.00042*am[i]*np.sin(ph[i])*np.exp(-(d/(le[i]*.72))**2)-.0010*np.exp(-(d/.0035)**2)).reshape(Y.shape)
    return H
def crinkle(kind,X,Y,nm):
    """creases that wear has set into the cotton: thin straight ridges in families that fan out from knee and hem, hardly any on the tight knee"""
    r=np.random.default_rng(dict(R=400,L=431)[nm]+(kind=='B')*9); U=r.uniform; H=np.zeros(X.shape,np.float32)
    for i in range(70):
        x=U(.01,.33); y=U(.34,LEN-.02); far=np.hypot((x-.15)/.12,(y-.735)/.075)
        if far<1 and U(0,1)>.25: continue
        an=np.arctan2(x-.15,(y-.735)*1.0)+r.normal(0,.35) if y>.60 else r.normal(.3 if x<.17 else -.5,.45)   # away from the knee; on the thigh along the leg
        if y>LEN-.10: an=1.45+r.normal(0,.2)
        A=U(.0003,.0010)*(.6 if far<1.4 else 1); w=U(.0026,.0058); L=U(.030,.095)
        for q in range(r.integers(1,4)): dx=q*U(.008,.018); l=L*U(.5,1.1); x0=x+np.cos(an)*dx; y0=y-np.sin(an)*dx+U(-.02,.02); F.ridge(X,Y,(x0,y0),(x0+np.sin(an)*l,y0+np.cos(an)*l),U(-.007,.007),A*U(.5,1.),w,U(-.6,.6),r,H)
    return H
import sys as _s; _s.path.append(__file__.rsplit('/',1)[0]+'/../../suit/build' if '/' in __file__ else '../../suit/build')
def stars(Xs,Y,wf,wb,nm):
    """the sharp folds of cotton that is bent and pushed together: fans out of the hollow of the knee, a star at the crotch, gathers and broken rings above the boot. Xs = metres round the leg from the outer seam (front +, back -), wf, wb = panel widths at each y"""
    import cloth as CL
    r=np.random.default_rng(dict(R=61,L=88)[nm]); U=r.uniform; F_=[]; W=lambda y:np.interp(y,Y[:,0],wf); B=lambda y:np.interp(y,Y[:,0],wb)
    def add(pts,A,a,b,sd,kind='start',wob=.0022):
        q,s=CL.line(pts,int(r.integers(1e6)),wob,.0012); t=s/s[-1]; e={'start':np.clip(1-t,0,1)**.7*CL.ss(-.10,.14,t),'mid':np.sin(np.pi*np.clip(.04+.92*t,0,1))**.6}[kind]*(1+.15*np.sin(t*8+U(0,6))); w=.6+.4*e; F_.append(dict(q=q,A=A*e,a=a*w,b=b*w,side=sd,lean=0))
    for y0,n,span in((.752,6,1.),):      # out of the hollow of the knee, round both sides of the leg to the front
        for i in range(n):
            f=(i+.5)/n*2-1+r.normal(0,.07); L=U(.085,.150)*(1.1-.35*abs(f)); a=f*np.radians(58); y=y0+f*.030
            add([(-.035,y-.4*f*.03),(-.035+.5*L*np.cos(a),y+.42*L*np.sin(a)),(-.035+L*np.cos(a*1.12),y+L*np.sin(a*1.12))],U(.0040,.0082),U(.0048,.0062),U(.012,.019),1 if f>0 else -1)
            f=(i+.5)/n*2-1+r.normal(0,.07); L=U(.075,.140)*(1.1-.35*abs(f)); a=f*np.radians(55); y=y0+f*.028; w=W(y)
            add([(w-.004,y),(w-.5*L*np.cos(a),y+.42*L*np.sin(a)),(w-L*np.cos(a*1.12),y+L*np.sin(a*1.12))],U(.0036,.0074),U(.0046,.0060),U(.011,.018),1 if f<0 else -1)
    for i in range(7):                   # star at the crotch
        f=i/6; w=W(.33); L=U(.14,.23); a=np.radians(20+62*f+r.normal(0,4)); add([(w-.006,.300+.05*f),(w-.45*L*np.cos(a),.300+.05*f+.45*L*np.sin(a)),(w-L*np.cos(a*1.08),.300+.05*f+L*np.sin(a*1.08))],U(.0034,.0062),U(.0050,.0066),U(.012,.020),r.choice([-1,1]))
    x=-B(LEN)+.01                        # gathers over the drawcord of the hem
    while x<W(LEN)-.008: L=U(.018,.075); a=r.normal(0,.28); add([(x,LEN-.020),(x+.5*L*np.sin(a),LEN-.020-.5*L),(x+L*np.sin(a*1.3),LEN-.020-L)],U(.0016,.0042)*(.6+L/.09),U(.0034,.0046),U(.007,.012),r.choice([-1,1]),wob=.0012); x+=U(.011,.024)
    for i in range(6):                   # broken rings: the leg is longer than it needs to be and lands on the boot
        x=U(-B(1.05)+.03,W(1.05)-.06); y=U(LEN-.155,LEN-.050); L=U(.05,.115); a=r.normal(0,.30)*1.; add([(x-.5*L*np.cos(a),y-.5*L*np.sin(a)),(x,y+U(-.007,.007)),(x+.5*L*np.cos(a),y+.5*L*np.sin(a))],U(.0040,.0075),U(.0050,.0066),U(.011,.018),r.choice([-1,1]),'mid')
    for i in range(9):                   # shin and thigh: a few long slanting ones, each with a short branch
        y=U(.48,.66) if i%2 else U(.83,1.0); x=U(-.12,W(y)-.02); L=U(.08,.16); a=r.choice([-1,1])*U(.35,1.0); m=(x+.5*L*np.sin(a),y+.5*L*np.cos(a)); A=U(.0024,.0050); add([(x,y),(m[0]+U(-.004,.004),m[1]),(x+L*np.sin(a*1.15),y+L*np.cos(a*1.15))],A,U(.0044,.0060),U(.011,.018),r.choice([-1,1]),'mid')
        if i%3==0: add([m,(m[0]-.6*L*np.sin(a)*.6,m[1]+.5*L*np.cos(a))],A*.7,.0042,.010,r.choice([-1,1]))
    import cv2; d=.00125; X_,Y_=np.meshgrid(np.arange(-.43,.43,d).astype(np.float32),np.arange(.2,LEN+.01,d).astype(np.float32)); H,_,_=CL.folds(X_,Y_,F_,None,1.8); return cv2.remap(H,((Xs+.43)/d).astype(np.float32),((Y-.2)/d).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
def layers(kind,X,Y):
    """cloth on cloth: the cargo pocket with its flap and the second layer on the knee, in metres"""
    import cv2; H=np.zeros(X.shape); h=LEN/(X.shape[0]-1); u=np.arange(-.05,.40,.001); v=np.arange(0,LEN,.001)
    def poly(P,t,e):
        m=np.zeros((len(v),len(u)),np.uint8); cv2.fillPoly(m,[((np.array(P)-[u[0],0])/.001).astype(np.int32)],1); d=(cv2.distanceTransform(m,cv2.DIST_L2,5)-.5*(m>0))*.001; return cv2.remap((t*ss(0,e,d)).astype(np.float32),((X-u[0])/.001).astype(np.float32),(Y/.001).astype(np.float32),cv2.INTER_LINEAR)
    if kind=='F': H+=poly([(-.03,.458),(.092,.460),(.098,.468),(.101,.632),(.098,.645),(.088,.653),(-.03,.656)],.0032,.0045)
    else: H+=poly([(-.03,.452),(.092,.458),(.096,.656),(-.03,.656)],.0032,.0045)+poly([(-.03,.580),(.098,.580),(.100,.662),(-.03,.662)],.0022,.004)
    return H
def side(G,y,O,R,leg,q=2.2):
    n=F.nrm(F.wide(G,q)); ax=np.where((y<.665)[:,None,None],O[leg]+R[leg][:,2]*np.clip(y[:,None,None]-.225,0,.44),O[leg+1]+R[leg+1][:,2]*np.clip((y[:,None,None]-.67)*.9,0,.42)); out=G-ax; return n*np.sign((n*out).sum(-1).mean()),out
def pull(x,I,nr,nc,amount=1.):
    """draw the pulled folds into the drape (any level)"""
    from body import bones; R,O=bones(1.); y=np.linspace(0,LEN,nr); h=LEN/(nr-1)
    for a,b,nm,leg in((0,1,'R',1),(2,3,'L',4)):
        G=F.sheet(x,I,a,b); n,_=side(G,y,O,R,leg,3); H=np.zeros(G.shape[:2]); Y=np.broadcast_to(y[:,None],(nr,nc)); p=panel('F',nr,nc); W=np.repeat(p[:,-1:,0],nc,1); s=np.broadcast_to(np.linspace(0,1,nc),(nr,nc))
        H[:,nc-1:]=amount*field('F'+nm,s,Y,W,PULL,7+a); e=ss(0,.012,np.minimum(np.arange(G.shape[1]),G.shape[1]-1-np.arange(G.shape[1]))*h)[None]; G=G+n*(H*e)[...,None]; x[I[a]]=G[:,nc-1:]; x[I[b]]=G[:,:nc][:,::-1]
    return x
def hem(G,Y,nm):
    """the drawcord in the hem: the last centimetres close round the boot instead of standing open"""
    from scipy.ndimage import uniform_filter1d
    t=cKDTree(np.load('../tmp/boot_%s.npz'%nm)['x']); r=np.flatnonzero(Y[:,0]>LEN-.10); C=G[r][:,:-1]; d,i=t.query(C.reshape(-1,3)); d=d.reshape(C.shape[:2]); to=(t.data[i].reshape(C.shape)-C)/(d[...,None]+1e-9); w=ss(LEN-.085,LEN-.012,Y[r]); wave=.0045+.0022*np.sin(np.arange(C.shape[1])/C.shape[1]*2*np.pi*7+ord(nm))
    D=to*(np.clip(d-(wave+.012*(1-w)),0,.06)*w)[...,None]; D=np.stack([gaussian_filter(D[...,c],(2.5,5),mode=('nearest','wrap')) for c in range(3)],-1); C=C+D; G=G.copy(); G[r]=np.concatenate([C,C[:,:1]],1); print('hem',nm,'gap before',d[-1].mean().round(4),d[-1].max().round(4),'after',t.query(C[-1])[0].max().round(4)); return G
def apply(src='state2_drape',dst='state2'):
    """2.5 mm: ease, puckers at the seams, sharper crests"""
    T='../tmp/'; z=np.load(T+src+'.npz'); x=z['x'].copy(); I=z['I'];JI=z['JI'];nT=int(z['nT']); nr,nc=I.shape[1:]; y=np.linspace(0,LEN,nr)
    from body import bones; R,O=bones(1.)
    for a,b,nm,leg in((0,1,'R',1),(2,3,'L',4)):
        G=F.sheet(x,I,a,b); Y=y[:,None]; G=F.ease(G,(Y>.12)&(Y<LEN),nm,5,.55,10); n,out=side(G,y,O,R,leg); p=panel('F',nr,nc); W=np.repeat(p[:,-1:,0],nc,1); s=np.broadcast_to(np.linspace(0,1,nc),(nr,nc))
        q=np.abs(np.arange(G.shape[1])-(nc-1)); w=(ss(26,8,q)[None]*ss(.45,.55,Y)*ss(1.0,.9,Y))[...,None]*.9; G=G+(F.wide(G,3.2)-G)*w   # the outer seam came out of the simulation like a string of beads
        G=hem(G,Y,nm)
        H=np.zeros(G.shape[:2]); YY=np.broadcast_to(Y,(nr,nc)).astype(np.float32); H[:,nc-1:]=pucker('F',s,YY,W,nm)+layers('F',s*W,YY)+crinkle('F',(s*W).astype(np.float32),YY,nm); pb=panel('B',nr,nc); H[:,:nc-1]+=(layers('B',np.array(pb[...,0]),YY)+crinkle('B',pb[...,0].astype(np.float32),YY,nm))[:,::-1][:,:-1]; XS=np.concatenate([-np.array(pb[...,0])[:,::-1],(s*W)[:,1:]],1); H+=stars(XS,YY[:,:1].repeat(XS.shape[1],1),p[:,-1,0],pb[:,-1,0],nm); e0=H[:,nc-1:nc]*0; e=ss(0,.012,np.minimum(np.arange(G.shape[1]),G.shape[1]-1-np.arange(G.shape[1]))*.0025)[None]; H*=e; G=G+n*H[...,None]; G=F.crisp(G,.42,4.5,.0022,(ss(.2,.35,Y)*e,out)); x[I[a]]=G[:,nc-1:]; x[I[b]]=G[:,:nc][:,::-1]
    # the centre seam: both legs meet there without a step
    cr=int(z['crow'])+1
    for a,b in((0,2),(1,3)):
        G=np.concatenate([x[I[a]][:cr],x[I[b]][:cr,::-1][:,1:]],1); q=np.abs(np.arange(G.shape[1])-(nc-1)); s0=np.stack([gaussian_filter(G[...,c],(4,24),mode='nearest') for c in range(3)],-1); s1=np.stack([gaussian_filter(G[...,c],(3,7),mode='nearest') for c in range(3)],-1); w=(np.exp(-(q/34.)**2)[None]*F.ss(cr-1,cr-22,np.arange(cr))[:,None])[...,None]; G=G+(s0-G)*w; s1=np.stack([gaussian_filter(G[...,c],(3,5),mode='nearest') for c in range(3)],-1); s0=s1; w=(np.exp(-(q/11.)**2)[None]*F.ss(cr-1,cr-14,np.arange(cr))[:,None])[...,None]; G=G+(s0-G)*w; x[I[a][:cr]]=G[:,:nc]; x[I[b][:cr]]=G[:,nc-1:][:,::-1]
    # jacket: the thick roll over the belly lies flatter, then breaks into a few crooked sitting folds
    G=x[nT+JI]; c=G.mean((0,1)); yj=np.linspace(0,JLEN,len(G))[:,None]; uj=np.arange(JI.shape[1])/JI.shape[1]; Xj=np.broadcast_to((uj-.25)*1.06,JI.shape); Yj=np.broadcast_to(yj,JI.shape); m=(F.ss(.03,.10,yj)*F.ss(.47,.36,yj))[...,None]; S=np.stack([gaussian_filter(G[...,a],(26,20),mode=('nearest','wrap')) for a in range(3)],-1); G=G+(S-G)*m*.88
    S=np.stack([gaussian_filter(G[...,a],(9,12),mode=('nearest','wrap')) for a in range(3)],-1); G=G+(S-G)*(.9*F.ss(.40,.45,yj))[...,None]   # an even hem
    nj=F.nrm(G,True); nj*=np.sign(((G-c)*nj).sum(-1).mean()); H=np.zeros(JI.shape); r=np.random.default_rng(5)
    for a,b,bow,A,w,sk in F.JFOLD: F.ridge(Xj,Yj,a,b,bow,A,w,sk,r,H)
    G=G+nj*H[...,None]
    G=F.crisp(G,.3,5,.0030,(F.ss(.02,.12,np.linspace(0,JLEN,len(G)))[:,None],G-c),True); x[nT+JI]=G
    J_=x[nT:]; J_[:,1]-=.24*np.maximum(J_[:,2]-.27,0)**1.0; x[nT:]=J_   # he leans back a little: looking down he sees chest and hem, not his own collar
    np.savez(T+dst+'.npz',x=x,I=I,JI=JI,nT=nT,crow=z['crow'])
if __name__=='__main__': apply(); print('sculpted')
