"""The sleeve as a cut and sewn tube with modelled folds (used by out/hands/build/geo_arm.py). Hand space of a right hand: +y towards the fingers, +z back of the hand, elbow bent rig.REST_ELBOW degrees.
base(): clean full tube along the arm, hanging a little. foldset(): the folds, line by line. Row 0 = under the cuff band."""
import sys;B=__file__.rsplit('/',1)[0];sys.path.insert(0,B)
import numpy as np
from cloth import *
def base(rig,cuff,N=130,NR=150,LEN=.054,Rc=.066):
    """(NR,N,3): grid of the tube, column = angle round the arm (0 = +x), row = distance along the arm"""
    wr=rig.WR;Lf,Lu=rig.FORE,rig.UP;T=Lf+Lu;c0=cuff+LEN-.004;s=np.linspace(c0,T-.008,NR);th=np.radians(rig.REST_ELBOW);cut=Rc*np.tan(th/2);arc=Rc*th;sA=Lf-cut            # straight, arc, straight; the arc is a little shorter than the corner, so rows are spread evenly over the new length
    L0=sA-c0;L2=T-.008-Lf-cut;t=np.linspace(0,L0+arc+L2,NR);C=np.zeros((NR,3));X=np.zeros((NR,3))
    for i,q in enumerate(t):
        if q<=L0: p=np.array([0,-(c0+q),0]);f=0.
        elif q<=L0+arc: f=(q-L0)/Rc;p=np.array([0,-sA,0])+Rc*np.array([-(1-np.cos(f)),-np.sin(f),0])
        else: f=th;p=np.array([0,-sA,0])+Rc*np.array([-(1-np.cos(th)),-np.sin(th),0])+(q-L0-arc)*np.array([-np.sin(th),-np.cos(th),0])
        C[i]=wr+p;X[i]=[np.cos(f),-np.sin(f),0]
    a=np.linspace(0,2*np.pi,N,endpoint=False);d=t;r=np.interp(d,[0,.012,.030,.070,.12,L0+arc*.5,L0+arc,T],[.0440,.0490,.0535,.0565,.0580,.0610,.0610,.0640]);k=ss(.01,.09,d)
    sag=.0062*k*ss(L0+arc+.06,L0,d);out=.0075*np.exp(-((d-L0-arc*.5)/.045)**2)          # hangs towards the little finger side; the point of the elbow stands out
    ca=np.cos(a)[None];sa=np.sin(a)[None];rr=r[:,None]*(1+.035*np.cos(2*(a[None]-.4))*k[:,None]);x=ca*rr*(1+.02*k[:,None])+(sag+out)[:,None]*(.55+.45*ca);z=sa*rr*.97-.40*sag[:,None]
    return C[:,None]+x[...,None]*X[:,None]+z[...,None]*np.array([0,0,1.]),d,L0+arc*.5
def foldset(side,C,vE,V1,seed=0):
    """list of folds for cloth.folds; u round the arm (metres, C = once round, .25 C = back of the hand, .5 C = thumb side and inside of the elbow), v along it from the cuff seam"""
    r=np.random.default_rng(seed or dict(R=12,L=27)[side]);U=r.uniform;F=[];rad=np.radians
    def add(pts,A,a,b,sd,prof='mid',lean=.35,wob=.004,p=None):
        q,s=line(pts,int(r.integers(1e6)),wob);t=s/s[-1];e={'mid':np.sin(np.pi*np.clip(.03+.94*t,0,1))**.62,'start':np.clip(1-t,0,1)**.75*ss(-.05,.10,t),'long':ss(0,.16,t)*np.clip(1-t,0,1)**.55}[prof]*(1+.16*np.sin(t*9+U(0,6)));w=.62+.38*e;F.append(dict(q=q,A=A*e,a=a*w,b=b*w,side=sd,lean=lean))
    way=1 if side=='R' else -1
    # gathers: the wide sleeve is sewn into the narrow band
    u=U(0,.02)
    while u<C-.012:
        L=U(.018,.050);th=rad(r.normal(14*way,13));add([(u,.0015),(u+L*np.sin(th),.0015+L*np.cos(th))],U(.0032,.0056),U(.0050,.0070),U(.008,.013),r.choice([-1,1]),'start',.25,.0015);u+=U(.017,.034)
    # long folds that run slanting from the cuff to the elbow
    n=9;u0=U(0,C/n)
    for i in range(n):
        u=u0+i*C/n+r.normal(0,.007);v=U(.004,.050) if i%3 else U(.05,.10);L=U(.085,.165);t0=rad(r.normal(24,7))*way;t1=rad(r.normal(50,9))*way;m=(u+.45*L*np.sin(t0),v+.45*L*np.cos(t0));e=(m[0]+.55*L*np.sin(t1),m[1]+.55*L*np.cos(t1));add([(u,v),m,e],U(.0072,.0125),U(.0085,.0120),U(.017,.027),way*r.choice([1,1,-1]),'long',U(.3,.6),.0045)
    # shorter ones the other way: they branch off and break the row
    for i in range(8):
        u=U(0,C);v=U(.02,vE-.03);L=U(.045,.085);th=-rad(r.normal(48,13))*way;add([(u,v),(u+L*np.sin(th)*.5+U(-.004,.004),v+L*np.cos(th)*.5),(u+L*np.sin(th),v+L*np.cos(th))],U(.0040,.0075),U(.006,.009),U(.011,.018),r.choice([-1,1]),'mid',.35,.003)
    # inside of the elbow: sharp folds that fan out of one place
    for k,h in((-2.1,.0060),(-1.1,.0098),(0.05,.0125),(1.15,.0105),(2.2,.0066)):
        w1,w2=U(.055,.105),U(.055,.105);c=.5*C+r.normal(0,.006);v=vE+k*.0175;sl=k*.20;add([(c-w1,v-abs(sl)*0+sl*w1+r.normal(0,.004)),(c-w1*.4,v+sl*w1*.25),(c,v),(c+w2*.4,v+sl*w2*.25),(c+w2,v+sl*w2+r.normal(0,.004))],h,U(.0075,.0095),U(.011,.016),1 if k>0 else -1,'mid',.45,.002)
    for i in range(3): u=(U(-.05,.05))%C;v=vE+U(-.05,.05);add([(u,v),(u+U(-.02,.02),v+U(.03,.06))],U(.003,.005),.008,.014,r.choice([-1,1]))   # drawn over the point of the elbow
    # upper arm: long and lazy
    v=vE+.055
    for i in range(12):
        u=U(0,C);v=U(vE+.05,V1-.08);L=U(.06,.13);th=-rad(r.normal(34,14))*way;add([(u,v),(u+L*np.sin(th)*.5,v+L*np.cos(th)*.55),(u+L*np.sin(th),v+L*np.cos(th))],U(.0050,.0092),U(.008,.011),U(.015,.024),r.choice([-1,1]),'mid',.4)
    return F
def drape(P,tubenormal,side,u,v,C,vE,keep,seed=0):
    """folds and faces on the fine grid P (rows, around, 3). keep = 0..1 where folds may be (none under the band and at the closed end)"""
    x=u[0];y=v[:,0];Xf=u.astype(np.float32);Yf=v.astype(np.float32);H,lx,ly=folds(Xf,Yf,foldset(side,C,vE,float(v.max()),seed),C,1.7);dx=C/P.shape[1];dy=float(np.median(np.diff(y)))
    def blur(a,q): return cv2.GaussianBlur(np.concatenate([a[:,-40:],a,a[:,:40]],1),(0,0),sigmaX=q/dx,sigmaY=q/dy)[:,40:-40]
    sharp=blur(H,.0011);soft=blur(H,.0034);k=ss(.0,.0005,sharp-soft);H=soft+(sharp-soft)*(.35+.65*k)                                            # the crest stays sharp, the hollow is round
    far=ss(0,.004,H);big=facets(x,y,.044,5 if side=='R' else 8,C,1.7,30*(1 if side=='R' else -1),.0030)*.0020+facets(x,y,.022,15 if side=='R' else 18,C,1.8,-35*(1 if side=='R' else -1),.0015)*.0009*(1-.4*far)
    lx=blur(lx,.004);ly=blur(ly,.004);n=tubenormal(P);tu=np.roll(P,-1,1)-np.roll(P,1,1);tu/=np.linalg.norm(tu,axis=2)[...,None]+1e-12;tv=np.gradient(P,axis=0);tv/=np.linalg.norm(tv,axis=2)[...,None]+1e-12;keep=np.asarray(keep)[...,None]
    return P+keep*(n*(H+big-.0022)[...,None]+tu*lx[...,None]+tv*ly[...,None]),H

def gathers(P,tubenormal,side,u,v,C,seed=3,long=1):
    """what the simulation cannot hold: the crisp gathers where the full sleeve is sewn into the band, some of them running out into long thin creases. On the fine grid; returns the new grid"""
    r=np.random.default_rng(seed+dict(R=0,L=50)[side]);U=r.uniform;F=[];way=1 if side=='R' else -1;x=0.
    while x<C-.006:
        big=r.random()<(.33 if long else .15);L=U(.050,.095) if big else U(.014,.038);t0=np.radians(r.normal(10,12))*way;t1=np.radians(r.normal(38,12))*way;q,s=line([(x,.0008),(x+.4*L*np.sin(t0),.0008+.4*L*np.cos(t0)),(x+.4*L*np.sin(t0)+.6*L*np.sin(t1),.0008+.4*L*np.cos(t0)+.6*L*np.cos(t1))],int(r.integers(1e6)),.0012,.0008);t=s/s[-1];e=np.clip(1-t,0,1)**.8*ss(-.12,.10,t);w=.6+.4*e
        F.append(dict(q=q,A=e*(U(.0034,.0050) if big else U(.0016,.0034)),a=w*(.0050 if big else .0034),b=w*(U(.009,.013) if big else U(.005,.008)),side=int(r.choice([-1,1])),lean=.2));x+=U(.011,.021)
    n=(9 if side=='R' else 5)*long                                                   # pulled folds over the forearm on the side the player sees (back of the hand and thumb side)
    for i in range(n):
        c=C*U(.12,.62);y=U(.028,.185);L=U(.060,.125);t0=np.radians(r.normal(34,9))*(way if i%4 else -way);q,s=line([(c-.5*L*np.sin(t0),y-.5*L*np.cos(t0)),(c+U(-.005,.005),y),(c+.5*L*np.sin(t0*1.25),y+.5*L*np.cos(t0*1.25))],int(r.integers(1e6)),.0022,.0008);t=s/s[-1];e=np.sin(np.pi*np.clip(.05+.92*t**.8,0,1))**.7*(1+.15*np.sin(t*9+U(0,6)));w=.62+.38*e
        F.append(dict(q=q,A=e*U(.0040,.0066),a=w*.0050,b=w*U(.012,.018),side=int(r.choice([-1,1])),lean=.2))
    H,_,_=folds(u.astype(np.float32),v.astype(np.float32),F,C,1.8);return P+tubenormal(P)*(H-.0006*ss(.06,.0,v))[...,None]
