import sys;sys.path.insert(0,"/tmp/twb/out/motion/build")
from act import *
def an(P,Q,ix,side):
    iu,il,ih=[ix[k+side] for k in('upperarm_','lowerarm_','hand_')];u=P[...,il,:]-P[...,iu,:];f=P[...,ih,:]-P[...,il,:];l1=np.linalg.norm(u,axis=-1,keepdims=True)
    back=f-(f*u).sum(-1,keepdims=True)*u/(l1*l1);bu=unit(back);cs=(unit(f)*unit(u)).sum(-1,keepdims=True);sn=np.sqrt(np.clip(1-cs*cs,0,1));qf=bone_q(f,cs*bu-sn*unit(u));fy=unit(f);b=Q[...,ih,:];hz=qrot(b,Z);hz=unit(hz-(hz*fy).sum(-1,keepdims=True)*fy);fz=qrot(qf,Z)
    fz2=qrot(Q[...,il,:],Z);g=lambda a,b:np.degrees(np.arctan2((np.cross(a,b)*fy).sum(-1),(a*b).sum(-1)))
    flex=np.degrees(np.arccos(np.clip((unit(u)*fy).sum(-1),-1,1)));return g(fz,hz),g(fz2,hz),flex
b,_=base_clip('m-idle-neutral-04');bP,bQ=bind(b.sk);ix=b.sk.ix
for s in SIDES:
    print('bind',s,[np.round(x,0) for x in an(bP[None],bQ[None],ix,s)]);
for n in ['m-idle-neutral-04','m-gestic-talk-neutral-02','m-wave-01','m-take-picture','m-work-table','m-idle-touch-face-02','80_03-shooting-a-gun','80_28-drinking-and-smoking','Swat_FW','Neutral_FW']:
    c=base_clip(n)[0];P,Q=c.fk()
    for s in SIDES:
        a,g,f=an(P,Q,ix,s);m=f>40;print(n[:22],s,'geom z->hand z pct',np.percentile(a[m],[2,25,50,75,98]).round(0) if m.sum()>5 else '-','flex',f.min().round(0),f.max().round(0))
