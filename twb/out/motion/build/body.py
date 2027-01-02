import sys;sys.path.insert(0,"/tmp/twb/out/motion/build")
# the man: sizes, legs, arms, feet. everything over all frames at once (numpy)
from mo import *
AH=.0865;BALL=.1422;HEEL=.075;TOE=.079   # ankle height over the sole, ball in front of the ankle, heel behind it, toe length
SIDES=('l','r')
def bind(sk):
    r=Clip(sk,sk.q[None],np.zeros((1,3)),sk.t[1][None]);P,Q=r.fk();return P[0],Q[0]
def yawq(a): return qax(Y,np.asarray(a,float))
def footq(sk,yaw,pitch,roll=0,B=None):
    "world rotation of the foot bone; pitch>0 = toes up"
    b=B if B is not None else bind(sk)[1];n=np.broadcast(yaw,pitch,roll).shape
    q=qmul(yawq(np.broadcast_to(yaw,n)),qmul(qax(X,-np.broadcast_to(pitch,n)),qax(Z,np.broadcast_to(roll,n))));return q
def foot_read(c,P,Q,s):
    "ankle place, yaw, pitch, roll, toe bend of a foot, frame by frame"
    sk=c.sk;bP,bQ=bind(sk);k=sk.ix['foot_'+s];R=qmul(Q[:,k],qinv(bQ[k]));f=qrot(R,Z);l=qrot(R,X);yaw=np.arctan2(f[:,0],f[:,2]);pitch=np.arcsin(f[:,1].clip(-1,1));roll=np.arcsin(l[:,1].clip(-1,1))
    kb=sk.ix['ball_'+s];f2=qrot(qmul(Q[:,kb],qinv(bQ[kb])),Z);return P[:,k],np.unwrap(yaw),pitch,roll,np.arcsin(f2[:,1].clip(-1,1))-pitch
def stance_ankle(p,yaw,pitch):
    "ankle place of a planted foot: p = point on the snow under the ankle when the foot is flat; heel or ball stays exactly where it is"
    f=np.stack([np.sin(yaw),0*yaw,np.cos(yaw)],-1);c,s=np.cos(pitch)[...,None],np.sin(pitch)[...,None];up=Y*np.ones_like(f)
    piv=np.where(pitch[...,None]>0,-HEEL,BALL);a=-piv*f+AH*up   # from pivot to ankle when flat
    al,hh=-piv,AH;fw=al*c-hh*s;u=al*s+hh*c;return p+piv*f+fw*f+u*up
def two_bone(A,T,l1,l2,pole,lim=.9995):
    "middle joint between A and T; pole = direction in which it bends (for the point), returns joint and the reachable end"
    d=T-A;D=np.linalg.norm(d,axis=-1,keepdims=True);u=d/np.maximum(D,1e-9);R=np.clip(D,abs(l1-l2)+.02,(l1+l2)*lim);pp=pole-(pole*u).sum(-1,keepdims=True)*u;pp=unit(pp);a=(l1*l1-l2*l2+R*R)/(2*R);h=np.sqrt(np.maximum(l1*l1-a*a,0));return A+u*a+pp*h,A+u*R
def bone_q(ydir,zdir):
    y=unit(ydir);z=unit(zdir-(zdir*y).sum(-1,keepdims=True)*y);x=np.cross(y,z);return basis(x,y,z)
def solve_leg(c,s,ankle,fq,kneedir=None,toe=None,B=None):
    "set thigh, calf, foot, toe of clip c so that the ankle is at `ankle` with foot rotation fq (relative to standing). returns reach error"
    sk=c.sk;ix=sk.ix;P,Q=c.fk();bP,bQ=bind(sk);H=P[:,ix['thigh_'+s]];l1=np.linalg.norm(sk.t[ix['calf_'+s]]);l2=np.linalg.norm(sk.t[ix['foot_'+s]])
    f=qrot(fq,Z);hip=qrot(qmul(Q[:,ix['pelvis']],qinv(bQ[ix['pelvis']])),Z)
    if kneedir is None: kneedir=unit(f*[1,.0,1]+hip*[.6,0,.6])
    K,T=two_bone(H,ankle,l1,l2,kneedir);k1,k2,k3,k4=[ix[n+s] for n in('thigh_','calf_','foot_','ball_')]
    bend=T-K;back=bend-((K-H)*bend).sum(-1,keepdims=True)*(K-H)/l1**2;sm=np.linalg.norm(back,axis=-1,keepdims=True)<1e-3;back=np.where(sm,-kneedir,back)
    bu=unit(back);u1=unit(K-H);u2=unit(T-K);cs=(u1*u2).sum(-1,keepdims=True);sn=np.sqrt(np.clip(1-cs*cs,0,1));q1=bone_q(K-H,back);q2=bone_q(T-K,cs*bu-sn*u1);q3=qmul(fq,np.broadcast_to(bQ[k3],fq.shape))
    c.rot[:,k1]=qmul(qinv(Q[:,ix['pelvis']]),q1);c.rot[:,k2]=qmul(qinv(q1),q2);c.rot[:,k3]=qmul(qinv(q2),q3)
    t=np.zeros(c.n) if toe is None else toe;q4=qmul(qmul(fq,qax(X,-t)),np.broadcast_to(bQ[k4],fq.shape));c.rot[:,k4]=qmul(qinv(q3),q4)
    return np.linalg.norm(ankle-T,axis=-1),K
def knee_angle(c,s,P=None):
    P=c.fk()[0] if P is None else P;ix=c.sk.ix;a=P[:,ix['calf_'+s]]-P[:,ix['thigh_'+s]];b=P[:,ix['foot_'+s]]-P[:,ix['calf_'+s]];return np.degrees(np.arccos(((unit(a)*unit(b)).sum(-1)).clip(-1,1)))
def mj(u): u=np.clip(u,0,1);return u*u*u*(u*(u*6-15)+10)
def soft(u): u=np.clip(u,0,1);return u*u*(3-2*u)
LEG=.4288+.4588
def fit_pelvis(c,ank,k=.006,R=LEG*.9975,sides=SIDES):
    "lower the hips softly where a leg would not reach its foot"
    ix=c.sk.ix;P,Q=c.fk();dn=np.zeros(c.n)
    for s in sides: H=P[:,ix['thigh_'+s]];a=ank[s];d2=(H[:,0]-a[:,0])**2+(H[:,2]-a[:,2])**2;x=(H[:,1]-a[:,1]-np.sqrt(np.maximum(R*R-d2,.01)))/k;dn=np.maximum(dn,k*np.logaddexp(0,x))
    dn=np.maximum(dn-0*k,0);c.pel[:,2]-=dn;return dn.max()
