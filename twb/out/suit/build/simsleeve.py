"""simsleeve.py R|L out.npz : lets the modelled folds of sleevecloth.py settle as real cloth (solver: out/hands/build/cloth.c).
The cloth is cut to the size of the folded tube, so it has spare width exactly where a fold belongs; then the man bends and stretches the arm, turns the cuff and pushes it up, and the cloth decides the final shape."""
import sys,os,ctypes,time,subprocess;S=__file__.rsplit('/',1)[0];HB='/tmp/twb/out/hands/build';sys.path[:0]=[S,HB]
import numpy as np,rig,sleevecloth as SC
from cloth import *
from crumple import refine,tubenormal,flat
EV=lambda k,d:float(os.environ.get(k,d));side,OUT=sys.argv[1:3];CUFF=dict(R=.030,L=.047)[side];LEN=.054;SO=HB+'/../work/cloth.so'
if not os.path.exists(SO) or os.path.getmtime(SO)<os.path.getmtime(HB+'/cloth.c'): subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-fopenmp','-shared','-fPIC','-o',SO,HB+'/cloth.c','-lm'])
Lb=ctypes.CDLL(SO);fp=lambda a:a.ctypes.data_as(ctypes.POINTER(ctypes.c_float));F_=ctypes.c_float;Lb.setsoft(F_(EV('PAD',.006)),F_(EV('SOFT',.03)),F_(EV('WIDE',.3)))
N=int(EV('N',240));NR=int(EV('NR',300));B,_,vE=SC.base(rig,CUFF,130,150,LEN);P0=refine(B,NR,N);u,v,C=flat(P0);V1=v.max();keep=ss(.002,.012,v)*ss(V1-.01,V1-.06,v)
rng=np.random.default_rng(int(EV('SEED',3)))
def even(X,n=1):
    for _ in range(n): Y=.25*np.roll(X,1,1)+.5*X+.25*np.roll(X,-1,1);X=np.concatenate([X[:1],.25*Y[:-2]+.5*Y[1:-1]+.25*Y[2:],X[-1:]])
    return X
if os.environ.get('FROM'): P1=refine(even(np.load(os.environ['FROM'])['P'].astype(float),2),NR,N)       # second pass on a finer net: only sharper creases, the shape stays
else: P1,H=SC.drape(P0,tubenormal,side,u,v,C,vE,keep*EV('AMP',1.),int(EV('SEED',0)))
lw=np.linalg.norm(np.diff(P1,axis=0),axis=2)*(1+EV('SUR2',0)*ss(vE+.04,vE+.12,v[:-1]));lc=np.linalg.norm(np.roll(P1,-1,1)-P1,axis=2)
lw=gb(np.concatenate([lw,lw[-1:]]),1.5)*(1+EV('SUR',.02));lcr=(lc.mean(1)*(1+EV('SURC',.01))).astype('f');lcr[:3]=lc[:3].mean(1)
P=np.ascontiguousarray(P1.reshape(-1,3),'f').copy();V=np.zeros_like(P);Q=P.copy();w=np.ones(N*NR,'f');w[:2*N]=0;w[-2*N:]=0;LW=np.ascontiguousarray(lw,'f').ravel().copy()
rb1=np.zeros(N*NR,'f');rb1[:(NR-2)*N]=(lw[:-2]+lw[1:-1]).ravel();rb2=np.repeat(lcr*2,N).astype('f').copy()
wr=rig.WR.astype('f');Lf,Lu=rig.FORE,rig.UP;nt=40;h=np.linspace(0,1,nt);k=EV('ARM',1.);ip=np.interp
rf=(np.r_[ip(h*Lf,[0,.07,.10,.14,Lf],[.034,.038,.0475,.0520,.0535]),ip(h*Lf,[0,.07,.10,.14,Lf],[.030,.036,.0455,.0500,.0530])]*k).astype('f');ru=(np.r_[ip(h*Lu,[0,Lu],[.0535,.0590]),ip(h*Lu,[0,Lu],[.0530,.0580])]*k).astype('f');zax=np.array([0,0,1.],'f')
E=wr-np.array([0,Lf,0],'f');low=P[:2*N].copy();top=P[-2*N:].copy();RE=rig.REST_ELBOW;seam=np.exp(-(((np.arange(N)/N-.72+.5)%1-.5)*C/.0045)**2).astype('f');t0=time.time();cen=np.array([wr[0],0,wr[2]],'f')
def rotz(p,o,a): a=np.radians(a);c,s=np.cos(a),np.sin(a);q=p-o;return np.stack([c*q[:,0]-s*q[:,1],s*q[:,0]+c*q[:,1],q[:,2]],1).astype('f')+o
def roty(p,a): a=np.radians(a);c,s=np.cos(a),np.sin(a);q=p-cen;return np.stack([c*q[:,0]+s*q[:,2],q[:,1],-s*q[:,0]+c*q[:,2]],1).astype('f')+cen
def go(n,f0,f1,t0_,t1_,u0,u1,g,creep=.02,fric=.3,damp=.995,kb=EV('KB',.10)):
    b=20
    for i in range(0,n,b):
        q=(i+b)/n;q=q*q*(3-2*q);f=f0+(f1-f0)*q;P[:2*N]=roty(low,t0_+(t1_-t0_)*q)+np.array([0,-(u0+(u1-u0)*q),0],'f');P[-2*N:]=rotz(top,E,-f);th=np.radians(RE+f);s=E+np.array([-np.sin(th),-np.cos(th),0])*Lu
        Lb.run(N,NR,fp(P),fp(V),fp(w),fp(LW),fp(lcr),fp(rb1),fp(rb2),F_(kb),F_(EV('YIELD',.86)),F_(creep),fp(wr),fp(E.astype('f')),fp(s.astype('f')),fp(zax),fp(rf),fp(ru),nt,b,F_(1/600),fp(np.array(g,'f')),F_(EV('THK',.0014)),F_(fric),F_(damp),fp(Q),fp(seam))
G=EV('GR',2.);g=np.array([.8,0,-.45])*G;T=EV('TF',1.);z=1 if side=='R' else -1;TW=EV('TW',8.)*z
if EV('MOVE',1):
  for a in ((200,0,0,0,0,0,0),(300,0,-28,0,TW,0,-.003),(300,-28,14,TW,-TW*.5,-.003,.007),(300,14,0,-TW*.5,TW*.6,.007,.003)): go(int(a[0]*T),*a[1:],g=g+rng.normal(0,.6,3))
go(int(300*T),0,0,*((TW*.6,TW*.6,.003,.003) if EV('MOVE',1) else (0,0,0,0)),g=g,damp=EV('DAMP',.98),creep=EV('CREEP',0))
X=P.reshape(NR,N,3);print('%.0fs'%(time.time()-t0),'bad',np.isnan(X).any(),'moved mm',(np.linalg.norm(X-P1,axis=2).mean()*1000).round(1));np.savez(OUT,P=X,vE=vE,side=side,tw=TW*.6)
