import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
# numbers of a walk clip (degrees, cm) for comparing Garrow with a normal walk: python3 -I lm.py limp walkA ...
from clips import *
def nums(A):
    c=A.c;P,Q=c.fk();ix=c.sk.ix;bP,bQ=bind(c.sk);d=lambda k:qmul(Q[:,ix[k]],qinv(bQ[ix[k]]));D_=180/np.pi;o={}
    for k in('pelvis','spine_03','Head'):
        u=qrot(d(k),Y);f=qrot(d(k),Z);o[k]=dict(side=(np.arcsin(u[:,0])*D_),fwd=np.arcsin(u[:,2])*D_,turn=np.arctan2(f[:,0],f[:,2])*D_,nod=np.arcsin(f[:,1])*D_)
    h=P[:,ix['Head']];p=P[:,ix['pelvis']];r=lambda v:f'{v.min():6.1f}..{v.max():5.1f} (mean {v.mean():5.1f})'
    g=hasattr(c,'dur');print(f"== {A.name}",f"{c.dur:.2f} s speed {c.speed:.2f}" if g else '')
    for k,v in o.items(): print('  ',k.ljust(9),' | '.join(f'{n} {r(x)}' for n,x in v.items()))
    print('   head up/down cm',r(h[:,1]*100),' side',r(h[:,0]*100),' pelvis up',r(p[:,1]*100),' side',r(p[:,0]*100))
    for s in 'lr':
        a=P[:,ix['foot_'+s]];ha=P[:,ix['hand_'+s]]-c.root;e=P[:,ix['lowerarm_'+s]];u=P[:,ix['upperarm_'+s]];w=P[:,ix['hand_'+s]];el=np.degrees(np.arccos((unit(e-u)*unit(w-e)).sum(-1).clip(-1,1)))
        print('   ',s,'foot x cm',r(a[:,0]*100),'ankle h',r(a[:,1]*100),'knee',r(knee_angle(c,s)),'hand x',r(ha[:,0]*100),'z',r(ha[:,2]*100),'elbow',r(el))
        if g: C=sorted(c.contacts[s]);print('      stands',[f'{e[0]:.2f}-{e[1]:.2f}' for e in C[:3]],'x',[round(e[2]*100,1) for e in C[:3]],'yaw',[round(e[4]*D_) for e in C[:3]],'share',round(np.mean([(e[1]-e[0]) for e in C])*len(C)/c.dur,3))
if __name__=='__main__':
    for n in sys.argv[1:]: nums(CL[n]())
