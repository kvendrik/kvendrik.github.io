import sys;sys.path.insert(0,"/tmp/twb/out/motion/build")
from act import *
for n,a,b in [('Swat_FW',45,51),('Swat_ID',10,14),('80_03-shooting-a-gun',1,6),('79_96-shooting-a-gun',1,6)]:
    c=load(n);P,Q=c.fk();ix=c.sk.ix;k=slice(int(a*60),min(int(b*60),c.n),30);bP,bQ=bind(c.sk);ch=qmul(Q[:,ix['spine_03']],qinv(bQ[ix['spine_03']]))
    pl=P[:,ix['hand_l']]+qrot(Q[:,ix['hand_l']],Act.GRIP['l']);pr=P[:,ix['hand_r']]+qrot(Q[:,ix['hand_r']],Act.GRIP['r'])
    loc=lambda v:qrot(qinv(ch),v);o=P[:,ix['spine_03']]-qrot(ch,bP[ix['spine_03']])
    print(n);print('  grip r',loc(pr-o)[k][::4].round(2).tolist(),'l',loc(pl-o)[k][::4].round(2).tolist());g=unit(pl-pr);print('  gun dir',loc(g)[k][::4].round(2).tolist())
    for s,sg in(('l',1),('r',-1)):
        q=Q[:,ix['hand_'+s]];print('  ',s,'palm',loc(qrot(q,X*sg))[k][::4].round(2).tolist(),'fingers',loc(qrot(q,Y))[k][::4].round(2).tolist(),'elbow',loc(P[:,ix['lowerarm_'+s]]-P[:,ix['upperarm_'+s]])[k][::4].round(2).tolist())
