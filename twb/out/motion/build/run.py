# the run, posed by hand from the usual numbers of running at 3.2 m/s in heavy clothes: each foot stands 0.24 s of a cycle of 0.70 s, two short flights, hips lowest in the middle of a stand and highest in flight
import sys;sys.path.insert(0,"/tmp/twb/out/motion/build")
from act import *; from walk import *
def PC(x,y):
    "smooth curve through points without overshoot (Fritsch-Carlson)"
    h=np.diff(x);d=np.diff(y)/h;m=np.zeros(len(x));ok=d[1:]*d[:-1]>0;w1=2*h[1:]+h[:-1];w2=h[1:]+2*h[:-1];m[1:-1][ok]=((w1+w2)[ok])/(w1[ok]/d[:-1][ok]+w2[ok]/d[1:][ok]);m[0]=d[0]*1.2;m[-1]=d[-1]*.6
    def f(u): i=np.clip(np.searchsorted(x,u,side='right')-1,0,len(h)-1);s=(u-x[i])/h[i];return (1+2*s)*(1-s)**2*y[i]+s*(1-s)**2*h[i]*m[i]+s*s*(3-2*s)*y[i+1]+s*s*(s-1)*h[i]*m[i+1]
    return f
def make_run(V=3.2,T=.70,st=.24,name='runCarbine',low=0):
    'low=1: bent forward, hips and head low, as one runs when somebody shoots'
    from mo import load
    sk=load('Neutral_FW').sk if 'sk' not in _S else _S['sk'];_S['sk']=sk;ix=sk.ix;n=int(round(T*FPS));T=n/FPS;t=np.arange(n)/FPS;c=Clip(sk,np.repeat(sk.q[None],n,0),np.zeros((n,3)),np.zeros((n,3)),name);c.root[:,2]=V*t;D0=V*T;W=lambda x,k=1:2*np.pi*k*(t-x)/T
    U=np.linspace(0,1,11);REL=np.array([-.38,-.47,-.47,-.36,-.17,.05,.24,.36,.385,.34,.265]);H=np.array([.0,.19,.275,.325,.33,.29,.215,.14,.08,.035,.0]);PQ=np.array([-55,-85,-100,-100,-88,-68,-45,-20,-2,7,8.])*D
    F={};c.stands={};G=(REL-REL[0]+V*(T-st)*U)/(REL[-1]-REL[0]+V*(T-st));fg,fh,fp=PC(U,G),PC(U,H),PC(U,PQ);pon,poff=8*D,-55*D
    for s,on,xx,yaw in(('r',0.,-.052,-7*D),('l',T/2,.055,8*D)):
        A=np.zeros((n,3));PI=np.zeros(n);FY=np.full(n,yaw);TO=np.zeros(n);E=[dict(on=on+i*T,off=on+i*T+st,p=np.array([xx,0,(.265+.045*low)+V*(on+i*T)]),yaw=yaw) for i in(-1,0,1)]
        for e,g in zip(E,E[1:]+[None]):
            k=(t>=e['on']-1e-9)&(t<=e['off']+1e-9)
            if k.any(): u=t[k]-e['on'];PI[k]=pon*(1-soft(u/.055))+poff*soft((u-.095)/(st-.095))**1.25;A[k]=stance_ankle(np.broadcast_to(e['p'],(k.sum(),3)),np.full(k.sum(),yaw),PI[k]);TO[k]=np.maximum(0,-PI[k])
            if g is None: continue
            k=(t>e['off']+1e-9)&(t<g['on']-1e-9)
            if k.any():
                u=(t[k]-e['off'])/(g['on']-e['off']);a0=stance_ankle(e['p'],np.array(yaw),np.array(poff));a1=stance_ankle(g['p'],np.array(yaw),np.array(pon));w=soft(u);B=a0*[1,0,1]+fg(u)[:,None]*((a1-a0)*[1,0,1]);B[:,0]+=(.02 if s=='l' else -.02)*np.sin(np.pi*u);B[:,1]=a0[1]*(1-w)+a1[1]*w+fh(u)*(1-.25*w);A[k]=B;PI[k]=fp(u);TO[k]=np.maximum(0,-poff)*(1-soft(u/.3))
        F[s]=dict(ankle=A,yaw=FY,pitch=PI,roll=np.zeros(n),toe=TO);c.stands[s]=[e for e in E if -1e-6<=e['on']<T-1e-6]
    bP,bQ=bind(sk);y1=6*D*np.cos(W(0.));r1=-4*D*np.cos(W(.12));q=lambda y,p,r:qmul(yawq(y),qmul(qax(X,np.broadcast_to(p,(n,)).copy()),qax(Z,np.broadcast_to(r,(n,)).copy())))
    y=.903-.090*low-.021*np.cos(W(.125,2));x=-.013*np.cos(W(.12));c.pel=qrot(qinv(sk.q[0]),np.stack([x,y,.012*np.sin(W(.05,2))],1))
    def setw(k,Wq): P,Q=c.fk();c.rot[:,ix[k]]=qmul(qinv(Q[:,sk.par[ix[k]]]),qmul(Wq,np.broadcast_to(bQ[ix[k]],(n,4))))
    jolt=1.6*D*np.cos(W(.09,2));L_=(23,31,40,47,28,-8) if low else (8,11,14,17,11,3);setw('pelvis',q(y1,L_[0]*D,r1))
    for k,yy,p,r in(('spine_01',.45,L_[1]*D,.5),('spine_02',-.1,L_[2]*D,.1),('spine_03',-.75,L_[3]*D,-.25)): setw(k,q(y1*yy,p+jolt*(.6 if k=='spine_03' else .3),r1*r))
    setw('neck_01',q(-y1*.3,L_[4]*D+jolt*.5,0*r1));setw('Head',q(0*y1,L_[5]*D-jolt*.3,.15*r1))
    c.feet=F;c.dist=D0;c.speed=V;c.dur=T;c.swings={};c.contacts={s:[[float(e['on']),float(e['off']),float(e['p'][0]),float(e['p'][2]),float(e['yaw'])] for e in c.stands[s]] for s in SIDES};return c
_S={}
