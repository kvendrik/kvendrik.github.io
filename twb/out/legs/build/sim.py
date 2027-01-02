"""Dress the man: python sim.py <level> . level 0: he stands, then sits down, 1 cm cloth. level 1, 2: finer cloth, folds settle. State in ../tmp/state<level>.npz"""
import numpy as np,sys,time,os
from body import *; from pattern import *; import solver as S
from scipy.ndimage import zoom
T=os.environ.get('SIMT','../tmp/'); lev=int(sys.argv[1]); t00=time.time()
CFG=dict(offT=.004,offJ=.010,ground=-.012)
CR=float(os.environ.get('CREASES',[.35,.5,.5][lev] if not os.environ.get('SCULPT') else 0.)); os.environ['CREASES']=str(CR)
i,j,r,k,nT,I,nr,nc,crow,P=constraints(lev); ji,jj,jr,jk,nJ,JI,jnr,jnc=jacket_constraints(lev)
h=.01/2**lev; N=nT+nJ
I_=np.concatenate([i,ji+nT]);J_=np.concatenate([j,jj+nT]);L=np.concatenate([r,jr]);K=np.concatenate([k,jk])
# elastic waist and ankle hem
hem=set(I[:,-1,:].ravel()); m=np.array([a in hem and b in hem for a,b in zip(I_,J_)]); L=np.where(m&(K==0),L*.74,L)
X0=np.zeros((N,3)); lay=np.zeros(N,np.int64)
for p in range(4):
    X0[I[p].ravel(),:2]=P[p].reshape(-1,2)*[1 if p%2==0 else -1,1]+[0 if p<2 else 5,0]
lay[I[2:].ravel()]=1; lay[I[:2].ravel()]=0; lay[nT:]=2
vv,cc=np.meshgrid(np.linspace(0,JLEN,jnr),np.arange(jnc)/jnc*2*np.pi,indexing='ij'); X0[nT:,0]=(np.cos(cc)*.18).ravel();X0[nT:,1]=vv.ravel();X0[nT:,2]=(np.sin(cc)*.18).ravel()
rho=.38; MS=4.**lev; mass=np.full(N,rho*h*h*MS)  # finer cloth keeps the point mass of the coarse one, with less gravity: same rest shape, no jitter
w=1/mass; CW=float(os.environ.get('CW',[1.,1.,1.][lev]))
pin=I[:,0,:].ravel(); w[pin]=0; jp=nT+JI[:3].ravel(); w[jp]=0
kind_c=np.array([2.5e-4,1.2e-2,0.])   # give: warp/weft, shear
A=kind_c[K]; bend=.55*h*h*4/ (h*h) if False else None
# bending as a spring over two cells: stiffness B/h^2 (N/m) for bending rigidity B (N m)
B=float(os.environ.get('BEND',['0.8e-4','0.5e-4','0.55e-4'][lev])); A=np.where(K==2,h*h/B/4,A); A=np.where(K==0,-A,A)
pb,p0,p1,r0,r1=prims(lev>0); BL=None; rq0,rq1=r0.copy(),r1.copy(); off=np.where(np.arange(N)<nT,CFG['offT'],CFG['offJ']); skip=np.zeros(N,np.int64); lo=int((LEN-.20)/LEN*(nr-1)); skip[I[:2,lo:].ravel()]=2; skip[I[2:,lo:].ravel()]=5
def ring_start():
    x=np.zeros((N,3)); R,O=bones(0.)
    v=np.linspace(0,LEN,nr); s=np.linspace(0,1,nc)
    for p in range(4):
        sg=1 if p<2 else -1; fr=1 if p%2==0 else -1; b=1 if p<2 else 4
        w_=np.linalg.norm(P[p][:,-1]-P[p][:,0],axis=-1)
        for a in range(nr):
            th=s*np.pi  # 0 lateral, pi medial
            rad=(np.linalg.norm(P[0][a,-1]-P[0][a,0])+np.linalg.norm(P[1][a,-1]-P[1][a,0]))/(2*np.pi)
            c=O[b]+R[b][:,2]*((v[a]-CROTCH)*(.86-.075)/(LEN-CROTCH)+.075 if v[a]>CROTCH else v[a]-CROTCH+.075)
            X=c+np.outer(np.cos(th)*rad*sg,[1,0,0])+np.outer(np.sin(th)*rad*fr,R[b][:,1])
            if v[a]<CROTCH:
                q=O[0]+SPINE*(CROTCH-v[a]-.085); t2=s*np.pi/2; Y=q+np.outer(np.cos(t2)*.19*sg,[1,0,0])+np.outer(np.sin(t2)*.15*fr,R[0][:,1]); f=np.clip((CROTCH-v[a])/.10,0,1); X=X*(1-f)+Y*f
            x[I[p,a]]=X
    for a in range(jnr):
        va=a*JLEN/(jnr-1); hgt=np.interp(va,[0,.04,.10,.17,JLEN],[.595,.590,.565,.51,.51-(JLEN-.17)]); t=np.arange(jnc)/jnc*2*np.pi; q=O[0]+SPINE*hgt+R[0][:,1]*.01
        rr=jw(np.array([va]))[0]/(2*np.pi); x[nT+JI[a]]=q+np.outer(np.cos(t)*rr*1.12,[1,0,0])+np.outer(np.sin(t)*rr*.88,R[0][:,1])
    return x
ts=4*N+1; start=np.zeros(ts+1,np.int64); ent=np.zeros(N,np.int64); PI=np.zeros(N*24,np.int64); PJ=PI.copy(); cand=np.zeros((N,7),np.int64)
MU=[.65,1.1,1.1][lev]; STAGE=0; CK=T+f'ck{lev}.npz'; ck=np.load(CK) if os.path.exists(CK) else None
def run(x,frames,sub,tfun,damp,th,g=9.81,ground=None,vmax=6.,selfevery=1,log=30):
    g=g/MS; v=np.zeros_like(x); xp=x.copy(); dt=1/60/sub; q=0; R0,O0=bones(tfun(0)); M=np.zeros_like(x)
    global STAGE,ck; STAGE+=1; f0=0; np0=None; EV=8
    if ck is not None:                                            # a turn on the machine lasts about 50 s: go on where the last one stopped
        if int(ck['stage'])>STAGE: return x
        x=ck['x'].copy();v=ck['v'].copy();M=ck['M'].copy();f0=int(ck['f']);R0,O0=bones(tfun(f0/frames)); ck=None
    for f in range(f0,frames):
        if lev>0: k_=min(1,(f+1)/25) if lev==1 else 1.; r0[pb==7]=rq0[pb==7]*k_-.03*(1-k_); r1[pb==7]=rq1[pb==7]*k_-.03*(1-k_)
        if time.time()-t00>72: np.savez(CK,x=x,v=v,M=M,f=f,stage=STAGE); print('pause',STAGE,f,flush=True); sys.exit(3)
        for s in range(sub):
            u=(f+(s+1)/sub)/frames; R1,O1=bones(tfun(u)); gr=ground(u)
            S.integrate(x,xp,v,w,dt,g,damp); S.solve(x,w,I_,J_,L,A,dt*dt,False,CW)
            if q%EV==0 or np0 is None: S.grid(x,th*1.7,ts,start,ent); np0=S.pairs(x,w,X0,lay,th,th*1.7,ts,start,ent,PI,PJ); S.near(x,R1,O1,pb,p0,p1,r0,r1,cand,.05)
            S.apart(x,xp,w,PI,PJ,np0,th,.10)
            S.collide(x,xp,w,R0,O0,R1,O1,pb,p0,p1,r0,r1,off,MU,gr,.7,skip,cand)
            S.finish(x,xp,v,w,dt,damp,vmax); R0,O0=R1,O1; q+=1
            if f>=frames-4: S.addto(M,x)
        if f%log==0: print(f,round(time.time()-t00,1),'v',round(float(np.sqrt((v**2).sum(1)).mean()),4),flush=True)
    return M/(4*sub)   # mean of the last moments: takes the solver's shiver out
sm=lambda u:u*u*(3-2*u)
if lev==0:
    x=ring_start()
    x=run(x,25,20,lambda u:0.,.98,.007,g=2.,ground=lambda u:-5.,vmax=2.)
    sit=lambda u:float(np.interp(u,[0,.62,.68,.80,.86,1],[0,1.10,1.10,.95,.95,1.0])) if u>.62 else 1.10*sm(u/.62)   # he drops into it, shifts, settles: that sets the folds
    x=run(x,200,20,sit,.995,.008,ground=lambda u:(-1.2+1.2*sm(min(1,u/.62))+CFG['ground']))
    x=run(x,60,20,lambda u:1.,.985,.008,ground=lambda u:CFG['ground'])
elif os.environ.get('SCULPT'):
    # the pulled folds of sculpt.py are drawn into the drape, then the cloth settles once more with their extra length: so they get the shape that real cloth takes
    import sculpt; z=np.load(T+'state1_drape.npz'); ln=lambda q:np.linalg.norm(q[I_]-q[J_],axis=1); x=z['x']; d0=ln(x); x=sculpt.pull(x.copy(),I,nr,nc,float(os.environ['SCULPT'])); L=np.where((I_<nT)&(K<2),L*np.clip(ln(x)/d0,1,1.6),L)
    x=run(x,int(os.environ.get('FR',30)),18,lambda u:1.,.97,.0042,ground=lambda u:CFG['ground'],vmax=1.,log=10)
else:
    z=np.load(T+f'state{lev-1}.npz'); x=np.zeros((N,3)); Ic=z['I']; Jc=z['JI']; xc=z['x']; nTc=int(z['nT']); cnt=np.zeros(N)
    for p in range(4):
        G=xc[Ic[p]]; G=np.stack([zoom(G[...,c],(nr/G.shape[0],nc/G.shape[1]),order=3,mode='nearest',grid_mode=False) for c in range(3)],-1)
        np.add.at(x,I[p].ravel(),G.reshape(-1,3)); np.add.at(cnt,I[p].ravel(),1)
    G=xc[nTc+Jc]; G=np.concatenate([G[:,-4:],G,G[:,:5]],1); n0=G.shape[1]
    G=np.stack([zoom(G[...,c],(jnr/G.shape[0],((n0-1)*2+1)/n0),order=3,mode='nearest') for c in range(3)],-1)[:,8:8+jnc]
    x[nT+JI.ravel()]=G.reshape(-1,3); cnt[nT:]=1; x/=cnt[:,None]
    if lev==2: np.savez(T+'state2_drape.npz',x=x,I=I,JI=JI,nT=nT,crow=crow); print('resampled'); sys.exit()   # a run at 2.5 mm creeps and loses the folds, so the last level is only a resample
    fr,sub=(80,18) if lev==1 else (int(os.environ.get('FR2',26)),16)
    x=run(x,fr,sub,lambda u:1.,.985 if lev==1 else .97,[0,.0042,.0021][lev],ground=lambda u:CFG['ground'],vmax=1.5,log=10,selfevery=1 if lev==1 else 2)
os.path.exists(CK) and os.remove(CK)
np.savez(T+f'state{lev}.npz' if lev!=1 or os.environ.get('SCULPT') else T+'state1_drape.npz',x=x,I=I,JI=JI,nT=nT,crow=crow)
print('done',N,len(I_),round(time.time()-t00,1),'s')
