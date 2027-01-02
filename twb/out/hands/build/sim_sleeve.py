"""Step 3: cloth simulation of a sleeve with cloth.c. usage: sim_sleeve.py R|L [time factor]  -> work/sleeve_sim_X.npz (hand space, elbow at rig.REST_ELBOW)
The arm bends and straightens a few times, the cuff is pushed up and turned: the creases of worn cotton come from that history. The cloth is cut longer and wider than the arm; one felled seam runs along the underside and is sewn a little too tight, so it puckers."""
import sys;B=__file__.rsplit('/',1)[0];sys.path.insert(0,B)
import numpy as np,ctypes,os,subprocess,time,rig
EV=lambda k,d:float(os.environ.get(k,d))
W=B.rsplit('/',1)[0]+'/work/';SO=W+'cloth.so'
if not os.path.exists(SO) or os.path.getmtime(SO)<os.path.getmtime(B+'/cloth.c'): subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-fopenmp','-shared','-fPIC','-o',SO,B+'/cloth.c','-lm'])
Lb=ctypes.CDLL(SO);fp=lambda a:a.ctypes.data_as(ctypes.POINTER(ctypes.c_float));F_=ctypes.c_float
Lb.setsoft(F_(EV('PAD',0)),F_(EV('SOFT',0)),F_(EV('WIDE',.35)));side=sys.argv[1];TF=float(sys.argv[2]) if len(sys.argv)>2 else 1.;RES=float(sys.argv[3]) if len(sys.argv)>3 else .5
SEED=int(sys.argv[4]) if len(sys.argv)>4 else dict(R=22,L=32)[side];rng=np.random.default_rng(SEED);CUFF=.030 if side=='R' else .047;LEN=.054
N=int(260*RES)//4*4;R=int(300*RES);wr=rig.WR.astype('f');Lf,Lu=rig.FORE,rig.UP;T=Lf+Lu;c0=CUFF+LEN-.004;ip=np.interp
SUR=EV('SUR',.035)                          # extra length
ss=np.linspace(c0,T-.008,R)                              # place of each row on the arm
CW=EV('CW',1.);GA=EV('GA',0.);CIRC=lambda s:.27+(ip(s,[c0,c0+.02,c0+.06,.18,.265,.34,T],[.292+.030*GA,.322+.030*GA,.348+.014*GA,.372,.392,.410,.440])-.27)*CW        # a snug field jacket: 9 to 12 cm across, not a pillow. GA = cloth that is gathered into the cuff seam
RP=lambda s:CIRC(s)/2/np.pi
nt=40;h=np.linspace(0,1,nt)
rf=np.r_[ip(h*Lf,[0,.08,.12,.20,Lf],[.036,.0405,.0455,.0500,.0500]),ip(h*Lf,[0,.08,.12,.20,Lf],[.030,.0345,.0420,.0480,.0500])].astype('f')*EV('ARM',1.)      # arm with its warm layer under the jacket
ru=np.r_[ip(h*Lu,[0,.08,.2,Lu],[.0500,.0540,.0600,.0640]),ip(h*Lu,[0,.08,.2,Lu],[.0500,.0540,.0600,.0640])].astype('f')*EV('ARM',1.)
RF_=rf.astype('f').copy();RU_=ru.astype('f').copy()
def pinlow(tw,up):      # first rows sit under the cuff band; 9 uneven small pleats
    a=np.linspace(0,2*np.pi,N,endpoint=False);a2=a+PL+np.radians(tw);k=1+(PLEAT if GA else .018*np.cos(9*a+PH));return np.stack([wr[0]+np.cos(a2)*.0440*k,np.full(N,wr[1]-c0-up),wr[2]+np.sin(a2)*.0385*k],1)
PH=rng.uniform(0,6);a_0=np.linspace(0,2*np.pi,N,endpoint=False);PLEAT=sum(rng.uniform(.010,.030)*GA*np.exp(-(np.angle(np.exp(1j*(a_0-c)))/w_)**2) for c,w_ in zip(np.sort(rng.uniform(0,6.28,11)),rng.uniform(.05,.13,11)))-.012*GA;PL=.050*np.sin(9*np.linspace(0,2*np.pi,N,endpoint=False)+rng.uniform(0,6))
def elbow(th): e=wr-np.array([0,Lf,0]);t=np.radians(th);d=np.array([-np.sin(t),-np.cos(t),0]);return e,e+d*Lu,d
def pinhigh(th):
    e,s,d=elbow(th);a=np.linspace(0,2*np.pi,N,endpoint=False);x=np.array([-d[1],d[0],0.]);r=.0715;return e+d*(ss[-1]-Lf)+np.cos(a)[:,None]*x*r+np.sin(a)[:,None]*np.array([0,0,r])
a=np.linspace(0,2*np.pi,N,endpoint=False);A,S=np.meshgrid(a,ss);r=RP(ss)[:,None]
P=np.stack([wr[0]+np.cos(A)*r*1.02,wr[1]-S,wr[2]+np.sin(A)*r*.98],-1);th0=15.;e,s_,d=elbow(th0)
# lay the straight tube along the slightly bent arm
sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1));q=S-Lf;tt=np.radians(th0)*sm((q+.05)/.1);x=np.array([1.,0,0]);cy=np.cumsum(np.r_[0,-np.cos(np.radians(th0)*sm((ss[1:]-Lf+.05)/.1))*np.diff(ss)]);cx=np.cumsum(np.r_[0,-np.sin(np.radians(th0)*sm((ss[1:]-Lf+.05)/.1))*np.diff(ss)])
ca,sa=np.cos(tt),np.sin(tt);P=np.stack([wr[0]+cx[:,None]+np.cos(A)*r*ca,wr[1]-c0+cy[:,None]-np.cos(A)*r*sa*1.0,wr[2]+np.sin(A)*r],-1)
nz=np.zeros((R,N))
for k in range(60): nz+=rng.normal()*np.cos(rng.integers(0,7)*A+rng.uniform(12,85)*S*rng.choice([-1,1])+rng.uniform(0,6.28))/np.sqrt(60)
P+=np.stack([np.cos(A),0*A,np.sin(A)],-1)*(nz*.0022*np.clip((S-c0)/.02,0,1))[...,None]
P=np.ascontiguousarray(P.reshape(-1,3),'f');P[:N]=pinlow(0,0);P[-N:]=pinhigh(th0);V=np.zeros_like(P);Q=P.copy();w=np.ones(R*N,'f');w[:2*N]=0;w[-N:]=0
TWF=EV('TWF',0.);FSUR=EV('FSUR',0.)      # turn that stays in the cloth at the cuff (degrees), and extra length of the forearm: together they give soft slanting folds
ds=np.diff(ss)*(1+SUR+FSUR*(1-sm((ss[1:]-Lf+.03)/.06))+EV('ELX',.05)*np.exp(-((ss[1:]-Lf)/.07)**2)+EV('UPX',.03)*sm((ss[1:]-Lf)/.1));lw=np.tile(ds[:,None],(1,N)).astype('f')
# the seam (under the arm) with uneven thread tension
SC=.72;cs=(a/2/np.pi-SC+.5)%1-.5;seam=np.exp(-(cs*CIRC(.25)/.0045)**2).astype('f');ten=.045*(.6+.8*rng.random(R-1));ten=np.convolve(ten,np.ones(5)/5,'same');lw*=(1-seam[None]*ten[:,None]).astype('f')
lw=np.r_[lw,lw[-1:]].astype('f');lc=(CIRC(ss)/N).astype('f').copy();lc[:2]*=.86
rb1=np.zeros(R*N,'f');rb1[:(R-1)*N]=(lw[:-1]*2).ravel();rb2=np.repeat(lc*2,N).astype('f').copy()
zax=np.array([0,0,1.],'f');dt=1/600;THK=EV('THK',.0019/min(RES,1));t0=time.time()
def go(n,th0,th1,tw0,tw1,up0,up1,g=(1.6,0,-.5),creep=.02,fric=.35,damp=.997,kb=EV('KB',.30)):
    global P
    n=int(n*TF);b=20
    for i in range(0,n,b):
        k=(i+b)/n;th=th0+(th1-th0)*k;P[:N]=pinlow(tw0+(tw1-tw0)*k,up0+(up1-up0)*k);P[N:2*N]=P[:N]+np.array([0,-lw[0,0]*.97,0]);P[-N:]=pinhigh(th);e,s,d=elbow(th)
        Lb.run(N,R,fp(P),fp(V),fp(w),fp(lw),fp(lc),fp(rb1),fp(rb2),F_(kb),F_(.86),F_(creep),fp(wr),fp(e.astype('f')),fp(s.astype('f')),fp(zax),fp(RF_),fp(RU_),nt,b,F_(dt),fp(np.array(g,'f')),F_(THK),F_(fric),F_(damp),fp(Q),fp(seam))
RE=rig.REST_ELBOW;z=-1. if side=='R' else 1.;wind=lambda k:rng.normal(0,1,3)*np.array([1,.5,1])*k
# bend, stretch, turn the cuff, push it up: like a man who has worn the jacket for a day
for a0,a1,t0_,t1_,u0,u1,n in ((15,15,0,20*z,-.004,-.010,600),(15,70,20*z,-18*z,-.010,.002,800),(70,RE+20,-18*z,22*z,.002,-.012,600),(RE+20,50,22*z,-14*z,-.012,-.002,700),(50,RE+15,-14*z,14*z,-.002,-.022,800),(RE+15,RE-10,14*z,16*z,-.022,-.018,300),(RE-10,RE,16*z,TWF*z,-.018,0,700)):
    m=4
    for k in range(m): L_=lambda x,y,q:x+(y-x)*sm(q/m);go(n//m,L_(a0,a1,k),L_(a0,a1,k+1),L_(t0_,t1_,k),L_(t0_,t1_,k+1),L_(u0,u1,k),L_(u0,u1,k+1),g=wind(3.)+np.array([.8,0,-.3]),creep=.03,fric=.25)
go(500,RE,RE,TWF*z,TWF*z,0,0,g=np.array([1.6,0,-.9])*EV('GR',1.) if side=='R' else np.array([1.4,.2,.7 if EV('GR',1.)==1. else -.7])*EV('GR',1.),damp=.985,creep=0.)
X=P.reshape(R,N,3).astype(float);bad=np.isnan(X).any();print('%.0fs nan'%(time.time()-t0),bad,X.min((0,1)),X.max((0,1)))
OUT_=W+(f'cand_{side}{SEED}.npz' if len(sys.argv)>4 else f'sleeve_sim_{side}.npz');np.savez(OUT_,P=X,rb1=rb1,rb2=rb2,lw=lw,lc=lc,ss=ss,c0=c0,cuff=CUFF,tw=TWF*z,seam=SC,N=N,NR=R)
