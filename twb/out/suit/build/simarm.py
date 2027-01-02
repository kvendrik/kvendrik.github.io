"""simarm.py R|L out.npz : the sleeve as a wide, heavy cotton tube over a real arm, with the solver that also dresses the legs (out/legs/build/solver.py): 8 mm, then 4 mm cloth.
Nothing is drawn: he bends the arm twice, turns and pushes the cuff, and the spare width falls into a few large folds. Result: grid (rows, around, 3) in hand space, as geo_arm.py wants it."""
import sys,os,time;S=__file__.rsplit('/',1)[0];O_=S.rsplit('/',2)[0];sys.path[:0]=[S,O_+'/hands/build',O_+'/legs/build']
import numpy as np,rig,sleevecloth as SC,solver as V
from scipy.ndimage import zoom,gaussian_filter
EV=lambda k,d:float(os.environ.get(k,d)); side,OUT=sys.argv[1:3]; CUFF=dict(R=.030,L=.047)[side]; LEN=.054; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); z_=1 if side=='R' else -1
Lf,Lu,WR,RE=rig.FORE,rig.UP,rig.WR,rig.REST_ELBOW; ELB=WR+np.array([0,-Lf,0]); rng=np.random.default_rng(int(EV('SEED',3)))
def rz(a): c,s=np.cos(np.radians(a)),np.sin(np.radians(a)); return np.array([[c,-s,0],[s,c,0],[0,0,1.]])
def ry(a): c,s=np.cos(np.radians(a)),np.sin(np.radians(a)); return np.array([[c,0,s],[0,1,0],[-s,0,c.item() if hasattr(c,'item') else c]])
g_=np.array([EV('GX',.75),0,EV('GZ',-.55)]); g_/=np.linalg.norm(g_); e1=np.array([0,1.,0]); e2=np.cross(-g_,e1); RG=np.stack([e2,e1*1.,-g_]); RG[1]=np.cross(RG[2],RG[0])      # rows: hand space -> gravity along -z
c0=CUFF+LEN-.004; TT=Lf+Lu-.008-c0; vE=Lf-c0                      # length along the bone from the cuff seam to the shoulder end, and place of the elbow
B0,_,_=SC.base(rig,CUFF,130,150,LEN); rb,rt=B0[0],B0[-1]           # rings at both ends
WC=EV('CC',.335); W0=EV('CF',.385); W1=EV('CU',.425)               # width round: at the cuff seam, forearm, upper arm
def cloth(h):
    nc=int(round(W0/h/2))*2; nr=int(round(TT*1.03/h))+1; v=np.linspace(0,TT,nr); a=np.arange(nc)/nc*2*np.pi; w=np.interp(v,[0,.03,.09,vE,TT],[WC,W0*.97,W0,(W0+W1)/2,W1]); I=np.arange(nr*nc).reshape(nr,nc)
    el=np.exp(-((v-vE)/.060)**2); el=el/(el.sum()*(v[1])); dv=v[1]*(1+EV('SL',.045)+np.outer(el,np.cos(a))*EV('CUT',.030))           # a sleeve is cut with a little bend in it
    nb=lambda k:np.roll(I,-k,1); D=lambda q:(q[:-1]+q[1:])/2; du=(w/nc)[:,None]+0*dv; i_=[];j_=[];l_=[];k_=[]
    def add(i,j,l,k): i_.append(i.ravel());j_.append(j.ravel());l_.append(np.broadcast_to(l,i.shape).ravel());k_.append(np.full(i.size,k))
    add(I,nb(1),du,0); add(I[:-1],I[1:],D(dv),0); dg=np.hypot(D(dv),D(du)); add(I[:-1],nb(1)[1:],dg,1); add(nb(1)[:-1],I[1:],dg,1); add(I,nb(2),2*du,2); add(I[:-2],I[2:],dv[:-2]+dv[1:-1]*1.,2)
    X0=np.stack([np.cos(a)[None]*w[:,None]/6.283,v[:,None]+0*a[None],np.sin(a)[None]*w[:,None]/6.283],-1).reshape(-1,3); return np.concatenate(i_).astype(np.int64),np.concatenate(j_).astype(np.int64),np.concatenate(l_).astype(float),np.concatenate(k_),I,X0,v,a
K=EV('ARM',1.); pr=[(0,(0,-.02,0),(0,-.10,0),.029,.036),(0,(0,-.10,0),(0,-Lf*.62,0),.036,.0465),(0,(0,-Lf*.62,0),(0,-Lf,0),.0465,.047),(1,(0,0,0),(0,-.10,0),.049,.052),(1,(0,-.10,0),(0,-Lu,0),.052,.056),(1,(.006,.004,0),(.004,-.03,0),.047,.047)]      # arm in its warm layer
pb=np.array([p[0] for p in pr],np.int64); p0=np.array([p[1] for p in pr],float); p1=np.array([p[2] for p in pr],float); r0=np.array([p[3] for p in pr])*K; r1=np.array([p[4] for p in pr])*K
def bones(f): return np.stack([RG,RG@rz(-f)]),np.stack([RG@WR,RG@ELB])
def ends(f,tw,up):
    c=np.array([WR[0],0,WR[2]]); a=(rb-c)@ry(tw).T+c-np.array([0,up,0]); b=(rt-ELB)@rz(RE-f).T+ELB; return a@RG.T,b@RG.T
rs=lambda q,n:np.stack([np.interp(np.arange(n)/n*len(q),np.arange(len(q)+1),np.r_[q[:,c],q[:1,c]]) for c in range(3)],-1)
def run(x,fr,sub,mov,h,damp,g,lev,vmax=4.,smooth=False):
    N=len(x); MS=(.008/h)**2; mass=.40*h*h*MS; w=np.full(N,1/mass); w[I[0]]=0; w[I[-1]]=0; g=g/MS; ts=4*N+1; st=np.zeros(ts+1,np.int64); en=np.zeros(N,np.int64); PI=np.zeros(N*24,np.int64); PJ=PI.copy(); cand=np.zeros((N,7),np.int64); th=max(.0030,min(.0065,h*.92)); lay=np.zeros(N,np.int64); off=np.full(N,.004); skip=np.zeros(N,np.int64)
    v=np.zeros_like(x); xp=x.copy(); dt=1/60/sub; A=np.array([2.5e-4,1.0e-2,h*h/EV('BEND',2.2e-4)/4])[Kd]; A=np.where(Kd==0,-A,A); f,tw,up=mov(0); R0,O0=bones(f); q=0; M=np.zeros_like(x); t0=time.time(); nc=I.shape[1]
    for F in range(fr):
        for s in range(sub):
            f,tw,up=mov((F+(s+1)/sub)/fr); R1,O1=bones(f); V.integrate(x,xp,v,w,dt,g,damp); a,b=ends(f,tw,up); x[I[0]]=rs(a,nc); x[I[-1]]=rs(b,nc); V.solve(x,w,Ii,Jj,L,A,dt*dt,False,1.)
            if q%8==0: V.grid(x,th*1.7,ts,st,en); n=V.pairs(x,w,X0,lay,th,th*1.7,ts,st,en,PI,PJ); V.near(x,R1,O1,pb,p0,p1,r0,r1,cand,.05)
            V.apart(x,xp,w,PI,PJ,n,th,.10); V.collide(x,xp,w,R0,O0,R1,O1,pb,p0,p1,r0,r1,off,EV('MU',.45),-50.,.7,skip,cand); V.finish(x,xp,v,w,dt,damp,vmax); R0,O0=R1,O1; q+=1
            if F>=fr-4: M+=x
    print(lev,fr,'%.0fs'%(time.time()-t0),'v',round(float(np.sqrt((v**2).sum(1)).mean()),4),flush=True); return M/(4*sub)
sm=lambda u:u*u*(3-2*u); TW=EV('TW',10.)*z_
def key(T,F): T=np.array(T);F=np.array(F,float); return lambda u:tuple(float(np.interp(sm(min(1,max(0,(u-T[i])/(T[i+1]-T[i])))),[0,1],[F[i,c],F[i+1,c]])) for i in [min(len(T)-2,int(np.searchsorted(T,u,side='right')-1))] for c in range(3))
h=.008; Ii,Jj,L,Kd,I,X0,v,a=cloth(h); nr,nc=I.shape; A0,B_=ends(0,0,0); f=np.linspace(0,1,nr)[:,None,None]; x=(rs(A0,nc)[None]*(1-f)+rs(B_,nc)[None]*f); cen=x.mean(1,keepdims=True); x=(cen+(x-cen)*(1+.10*np.sin(np.pi*f)**.5)).reshape(-1,3); x[I[1:-1].ravel()]+=rng.normal(0,.0006,(nc*(nr-2),3)); x=np.ascontiguousarray(x)
UP=EV('PUSH',.012); BD=EV('OVER',32)
x=run(x,int(170*EV('TF',1.)),16,key([0,.10,.38,.55,.75,.88,1],[(0,0,0),(0,0,0),(RE+BD,TW,-UP*.2),(RE-22,-TW*.5,UP*.8),(RE+BD*.6,TW,UP*.3),(RE,TW*.6,UP*.55),(RE,TW*.6,UP*.55)]),h,.994,9.81,0)
x=run(x,40,16,lambda u:(RE,TW*.6,UP*.55),h,.98,9.81,0)
G=x.reshape(nr,nc,3); h=.0042; Ii,Jj,L,Kd,I,X0,v,a=cloth(h); n1,n2=I.shape; GG=np.concatenate([G[:,-4:],G,G[:,:5]],1); G=np.stack([zoom(GG[...,c],(n1/nr,1),order=3,mode='nearest') for c in range(3)],-1); from scipy.ndimage import map_coordinates
yy,xx=np.meshgrid(np.arange(n1),np.arange(n2)/n2*nc+4,indexing='ij'); G=np.stack([map_coordinates(G[...,c],[yy,xx],order=3,mode='nearest') for c in range(3)],-1); x=np.ascontiguousarray(G.reshape(-1,3))
x=run(x,int(70*EV('TF2',1.)),16,lambda u:(RE,TW*.6,UP*.55),h,.984,9.81,1,1.5)
X=x.reshape(n1,n2,3)@RG
for _ in range(1): X=np.stack([gaussian_filter(X[...,c],(.8,.8),mode=('nearest','wrap')) for c in range(3)],-1)      # shiver of the net
np.savez(OUT,P=X,vE=vE,side=side,tw=TW*.6); print('bad',np.isnan(X).any(),X.shape)
