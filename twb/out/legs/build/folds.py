"""From the simulated drape (5 mm) to the final cloth (2.5 mm grid, state2.npz). The folds are the simulated ones. This only (1) eases spots where the cloth ran through itself,
(2) makes the simulated folds crisper: cotton canvas breaks into ridges, a mass-spring sheet makes them round, (3) sets a few long pulled folds from crotch and knee seam (TENSION)."""
import numpy as np
from pattern import *
from scipy.ndimage import gaussian_filter,gaussian_filter1d
def ridge(X,Y,p0,p1,bow,A,w,skew,r,H):
    p0=np.asarray(p0,float);p1=np.asarray(p1,float); d=p1-p0; L=np.hypot(*d); 
    if L<1e-3: return
    t=d/L; m=np.array([t[1],-t[0]]); R=w*5+abs(bow); x0,x1=min(p0[0],p1[0])-R,max(p0[0],p1[0])+R; y0,y1=min(p0[1],p1[1])-R,max(p0[1],p1[1])+R
    rows=np.where((Y[:,Y.shape[1]//2]>y0)&(Y[:,Y.shape[1]//2]<y1))[0]
    if not len(rows): return
    s=np.s_[rows[0]:rows[-1]+1]; dx=X[s]-p0[0];dy=Y[s]-p0[1]; a=(dx*t[0]+dy*t[1])/L; b=dx*m[0]+dy*m[1]
    ph=r.uniform(0,6.28,3); wob=w*.22*(np.sin(a*L/.10*2.1+ph[0])+.4*np.sin(a*L/.045*2.1+ph[1])); b=b-bow*4*a*(1-a)-wob; ww=w*(1+.30*np.sin(a*5+ph[2])); u=b/np.where(b>0,ww*(1+skew),ww*(1-skew*.55)); ac=np.clip(a,0,1)
    tp=np.where((a>0)&(a<1),np.sin(np.pi*ac**.8)**.8,0); H[s]+=(A*tp*(np.exp(-u*u)-.40*np.exp(-((np.abs(u)-1.75)/.85)**2))).astype(H.dtype)

# long pulled folds: (panel, start, end, bow, height, half width, lean) in pattern metres, x from the outer seam, y from the waist
TENSION=[('FL',(.105,.455),(.160,.690),.010,0.0049,.0066,.5),('FL',(.185,.470),(.205,.700),-.008,0.0032,.0075,-.4),('FL',(.290,.470),(.245,.655),-.010,0.0046,.0062,-.5),('FL',(.040,.500),(.100,.660),.006,0.0049,.0070,.4),
 ('FR',(.120,.450),(.165,.670),.010,0.0049,.0068,.5),('FR',(.225,.480),(.205,.705),-.007,0.0041,.0068,-.4),('FR',(.300,.480),(.250,.660),-.010,0.0038,.0058,-.5),('FR',(.045,.490),(.105,.690),.008,0.0051,.0072,.4),
 ('FL',(.385,.285),(.180,.500),.018,.0050,.0075,.5),('FL',(.375,.300),(.275,.560),.010,.0042,.0065,.4),('FL',(.362,.575),(.235,.592),-.010,.0034,.0058,-.4),('FL',(.366,.610),(.190,.665),-.012,.0034,.0056,-.4),('FL',(.364,.640),(.215,.735),-.010,.0040,.0060,-.4),
 ('FR',(.385,.285),(.150,.470),.022,.0050,.0080,.5),('FR',(.378,.300),(.255,.575),.012,.0042,.0065,.4),('FR',(.350,.350),(.330,.580),-.006,.0034,.0060,.3),('FR',(.362,.575),(.250,.598),-.010,.0032,.0058,-.4),('FR',(.366,.612),(.215,.680),-.012,.0032,.0056,-.4)]
JFOLD=[((-.27,.215),(.10,.255),.022,.0095,.0150,.5),((.03,.225),(.27,.190),.018,.0080,.0135,-.4),((-.20,.285),(.03,.300),.012,.0075,.0120,.5),((-.02,.285),(.26,.262),.020,.0090,.0140,.5),((-.26,.150),(-.10,.205),.014,.0060,.0120,.4),((.25,.130),(.11,.190),-.012,.0055,.0110,-.4),((-.13,.330),(.13,.338),.008,.0050,.0090,.4),((-.08,.130),(-.02,.200),.006,.0035,.0080,.3)]
def height(kind,X,Y,width,fine=False):
    """fold height in metres at pattern places X,Y of panel kind; fine = the short creases that only go into the normal map"""
    H=np.zeros(X.shape,np.float32)
    if not fine:
        r=np.random.default_rng(7)
        for k,a,b,bow,A,w,sk in TENSION:
            if k==kind: ridge(X,Y,a,b,bow,A,w,sk,r,H)
        return H
    r=np.random.default_rng(int(ord(kind[1]))+60+(kind[0]=='B')*5); U=r.uniform
    for i in range(110):   # sparse, in families: a set-in crease rarely comes alone
        x,y=U(.02,.34),U(.30,1.25)
        an=r.normal(0,.5)+(1.1 if y<.5 else 1.3 if y>.95 else 0)
        for q in range(r.integers(1,4)):
            l=U(.02,.085); xx=x+q*U(.004,.012);yy=y+U(-.02,.02); ridge(X,Y,(xx,yy),(xx+np.sin(an)*l,yy+np.cos(an)*l),U(-.004,.004),U(.0002,.0007),U(.0012,.0028),U(-.6,.6),r,H)
    return H
def jheight(X,Y,fine=False):  # X metres from the zip, Y from the neck
    r=np.random.default_rng(33); U=r.uniform; H=np.zeros(X.shape,np.float32)
    if fine:
        for i in range(60): x,y=U(-.26,.26),U(.10,.54); an=r.normal(1.4,.5); l=U(.02,.07); ridge(X,Y,(x,y),(x+np.sin(an)*l,y+np.cos(an)*l),U(-.005,.005),U(.0002,.0006),U(.0014,.0030),U(-.6,.6),r,H)
    return H
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def wide(G,q,wrap=False): return np.stack([gaussian_filter(G[...,a],q,mode=('nearest','wrap') if wrap else 'nearest') for a in range(3)],-1)
def nrm(G,wrap=False):
    du=np.roll(G,-1,1)-np.roll(G,1,1) if wrap else np.gradient(G,axis=1); n=np.cross(du,np.gradient(G,axis=0)); return n/(np.linalg.norm(n,axis=-1,keepdims=True)+1e-12)
def sheet(x,I,a,b):
    """front and back panel side by side round the leg: one strip without a cut at the outer seam"""
    return np.concatenate([x[I[b]][:,::-1],x[I[a]][:,1:]],1)
def ease(G,rows,name,q=6,lim=.60,its=8):
    """places where the cloth folds back on itself or runs through itself are relaxed, only there"""
    y=np.arange(len(G))[:,None]; edge=ss(0,8,np.minimum(np.arange(G.shape[1]),G.shape[1]-1-np.arange(G.shape[1])))[None]
    for it in range(its):
        n=nrm(G); m=wide(n,5); m/=np.linalg.norm(m,axis=-1,keepdims=True)+1e-9; bad=((n*m).sum(-1)<lim)&rows
        if bad.sum()<4: break
        w=np.clip(gaussian_filter(bad.astype(float),q)*6,0,1)*edge; S=wide(G,q); G=G+(S-G)*w[...,None]
    print('ease',name,it,int(bad.sum())); return G
def crisp(G,k,q,cap,mask,wrap=False):
    """relief against the smoothed cloth: ridges higher and narrower, valleys calmer"""
    n=nrm(G,wrap); S=wide(G,q,wrap); d=((G-S)*n).sum(-1); s=np.sign((n*mask[1]).sum(-1).mean()) if mask[1] is not None else 1.; d=d*s; e=np.where(d>0,d*k*(1+d/.0025),d*k*.45); e=cap*np.tanh(e/cap); return G+n*s*(e*mask[0])[...,None]
def cuff(G,Y,nm,Rk,Ok):
    """the trouser end: laid round the boot shaft, a little wider than it, pushed into a few rings where it lands on the instep"""
    b=np.load('../tmp/boot_%s.npz'%nm)['x']; q=(b-Ok)@Rk; NA,z0,dz=72,.28,.006; nz=34
    A=((np.arctan2(q[:,1],q[:,0])+np.pi)/(2*np.pi)*NA).astype(int)%NA; Z=((q[:,2]-z0)/dz).astype(int); k=(Z>=0)&(Z<nz); T=np.zeros((nz,NA)); np.maximum.at(T,(Z[k],A[k]),np.hypot(q[k,0],q[k,1])); from scipy.ndimage import maximum_filter
    top=np.argmax((T>0).sum(1)>NA*.7); T[:top]=T[top+1]*.98; T=maximum_filter(T,(3,3),mode=('nearest','wrap')); T=gaussian_filter(np.minimum(T,.094),(2.2,2.0),mode=('nearest','wrap'))
    C=G[:,:-1]; N=C.shape[1]; p=(C-Ok)@Rk; p=np.stack([gaussian_filter(p[...,c],(5,5),mode=('nearest','wrap')) for c in range(3)],-1)*ss(.94,1.04,Y)[...,None]+p*(1-ss(.94,1.04,Y)[...,None]); th=np.unwrap(np.arctan2(p[...,1],p[...,0]),axis=1); sg=np.sign(th[:,-1]-th[:,0]); sg=np.sign(np.median(sg[-40:])); ev=sg*np.arange(N)*2*np.pi/N; off=np.angle(np.exp(1j*(th-ev)).mean(1,keepdims=True)); off=np.unwrap(off,axis=0); te=ev+off
    t=ss(.90,1.035,Y); te=np.arctan2(p[...,1],p[...,0])+np.angle(np.exp(1j*(te-np.arctan2(p[...,1],p[...,0]))))*t; r0=np.hypot(p[...,0],p[...,1]); hz=p[-1,:,2]; tz=ss(.80,1.05,Y); lm=np.array(p[...,2].mean(1,keepdims=True)); front=np.cos(te-np.angle(np.exp(1j*np.arctan2(q[q[:,2]>.44][:,1],q[q[:,2]>.44][:,0])).mean()))
    z=p[...,2]+(lm-p[...,2])*t; goal=.392 if nm=='R' else .396; z=z+(goal-hz.mean())*tz-.016*front*t+.006*np.sin(3*te+1)*t
    zi=np.clip((z-z0)/dz,0,nz-1.01); ai=(te+np.pi)/(2*np.pi)*NA-.5; from scipy.ndimage import map_coordinates
    rb=map_coordinates(np.concatenate([T,T,T],1),[zi,(ai%NA)+NA],order=1); ring=.0065*np.exp(-((z-goal+.034+.010*np.sin(te+.6)+.007*np.sin(3*te))/.011)**2)*(.5+.5*np.sin(2*te+2+(nm=='L'))); bell=.0045*np.sin(5*te+.7+2*(nm=='L'))+.0050*np.sin(3*te+2)+.0022*np.sin(8*te)
    r1=rb+.0150+ring+bell; r=r0+(r1-r0)*t; low=rb+.0055; w=ss(.80,.86,Y)*ss(z0+top*dz-.035,z0+top*dz-.005,z); r=np.where(r<low,r+(low-r)*w,r)
    P=np.stack([r*np.cos(te),r*np.sin(te),z],-1); P=P@Rk.T+Ok; k=ss(.79,.84,Y)[...,None]; C=C+(P-C)*k; print('cuff',nm,'hem',hz.min().round(3),hz.max().round(3),'shaft top',round(z0+top*dz,3),'r',r[-1].min().round(3),r[-1].max().round(3)); return np.concatenate([C,C[:,:1]],1)
def apply():
    T='../tmp/'; z=np.load(T+'state2_drape.npz'); x=z['x'].copy(); I=z['I'];JI=z['JI'];nT=int(z['nT']); nr,nc=I.shape[1:]; y=np.linspace(0,LEN,nr)
    from body import bones; R,O=bones(1.)
    for a,b,nm,leg in((0,1,'R',1),(2,3,'L',4)):
        G=sheet(x,I,a,b); Y=y[:,None]; G=ease(G,((Y>.12)&(Y<.50)),nm,8,.70,40); G=ease(G,((Y>.50)&(Y<.80)),nm)
        t=np.clip((y-CROTCH)/.40,0,1)[:,None,None]; ax=np.where((y<.665)[:,None,None],O[leg]+R[leg][:,2]*(y[:,None,None]-.21),O[leg+1]+R[leg+1][:,2]*(y[:,None,None]-.66)); out=G-ax; out/=np.linalg.norm(out,axis=-1,keepdims=True)+1e-9
        edge=ss(0,10,np.minimum(np.arange(G.shape[1]),G.shape[1]-1-np.arange(G.shape[1])))[None]; E=edge*ss(.14,.26,Y); G=G+(wide(G,1.3)-G)*E[...,None]; K=.55*ss(.56,.63,Y)*ss(.79,.71,Y)*ss(0,30,np.minimum(np.arange(G.shape[1])-nc*.55,G.shape[1]-12-np.arange(G.shape[1])))[None]; G=G+(wide(G,9)-G)*K[...,None]; G=G+out*(.011*K)[...,None]; G=crisp(G,.30,5,.0018,(E,out)); G=crisp(G,.12,11,.0018,(E*ss(.62,.50,Y),out))
        # behind the knee the cloth is pressed together: open the deep slits there into shallow folds
        c0=G[:,:-1]; s0=np.stack([gaussian_filter(c0[...,c],((13,15) if nm=='R' else (7,9)),mode=('nearest','wrap')) for c in range(3)],-1); q=np.arange(c0.shape[1]); q=np.minimum(q,c0.shape[1]-q); w=(.93 if nm=='R' else .5)*ss(.60,.72,Y)*ss(1.0,.91,Y)*ss(80,35,q)[None]; c0=c0+(s0-c0)*w[...,None]; G=np.concatenate([c0,c0[:,:1]],1)
        G=cuff(G,Y,nm,R[leg+1],O[leg+1])
        n=nrm(G); n*=np.sign((n*out).sum(-1).mean()); f=G[:,nc-1:]; p=panel('F',nr,nc); H=height('F'+nm,p[...,0],p[...,1],None); ed=ss(0,.014,np.minimum(p[...,0]+.02,p[:,-1:,0]-p[...,0])); f=f+n[:,nc-1:]*(H*ed)[...,None]
        back=G[:,:nc][:,::-1]; x[I[a]]=f; x[I[b]]=back
    # the centre seam: both legs meet there without a step
    cr=int(z['crow'])+1
    for a,b in((0,2),(1,3)):
        G=np.concatenate([x[I[a]][:cr],x[I[b]][:cr,::-1][:,1:]],1); q=np.abs(np.arange(G.shape[1])-(nc-1)); s0=np.stack([gaussian_filter(G[...,c],(4,24),mode='nearest') for c in range(3)],-1); s1=np.stack([gaussian_filter(G[...,c],(3,7),mode='nearest') for c in range(3)],-1); w=(np.exp(-(q/34.)**2)[None]*ss(cr-1,cr-22,np.arange(cr))[:,None])[...,None]; G=G+(s0-G)*w; s1=np.stack([gaussian_filter(G[...,c],(3,5),mode='nearest') for c in range(3)],-1); s0=s1; w=(np.exp(-(q/11.)**2)[None]*ss(cr-1,cr-14,np.arange(cr))[:,None])[...,None]; G=G+(s0-G)*w; x[I[a][:cr]]=G[:,:nc]; x[I[b][:cr]]=G[:,nc-1:][:,::-1]
    # jacket: the thick roll over the belly lies flatter, then breaks into a few crooked sitting folds
    G=x[nT+JI]; c=G.mean((0,1)); yj=np.linspace(0,JLEN,len(G))[:,None]; uj=np.arange(JI.shape[1])/JI.shape[1]; Xj=np.broadcast_to((uj-.25)*1.06,JI.shape); Yj=np.broadcast_to(yj,JI.shape); m=(ss(.03,.10,yj)*ss(.47,.36,yj))[...,None]; S=np.stack([gaussian_filter(G[...,a],(26,20),mode=('nearest','wrap')) for a in range(3)],-1); G=G+(S-G)*m*.88
    S=np.stack([gaussian_filter(G[...,a],(9,12),mode=('nearest','wrap')) for a in range(3)],-1); G=G+(S-G)*(.9*ss(.40,.45,yj))[...,None]   # an even hem
    nj=nrm(G,True); nj*=np.sign(((G-c)*nj).sum(-1).mean()); H=np.zeros(JI.shape); r=np.random.default_rng(5)
    for a,b,bow,A,w,sk in JFOLD: ridge(Xj,Yj,a,b,bow,A,w,sk,r,H)
    G=G+nj*H[...,None]
    G=crisp(G,.3,5,.0030,(ss(.02,.12,np.linspace(0,JLEN,len(G)))[:,None],G-c),True); x[nT+JI]=G
    np.savez(T+'state2.npz',x=x,I=I,JI=JI,nT=nT,crow=z['crow']); print('folds on')
if __name__=='__main__': apply()
