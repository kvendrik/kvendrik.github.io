import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
# does anybody hold his head or chest crooked? mean and range (degrees) of side tilt, turn, nod for every clip
from clips2 import *
def row(A):
    c=A.c;P,Q=c.fk();ix=c.sk.ix;bP,bQ=bind(c.sk);o=[]
    for k in('pelvis','spine_03','Head'):
        q=qmul(Q[:,ix[k]],qinv(bQ[ix[k]]));u=qrot(q,Y);f=qrot(q,Z);a=np.degrees(np.arcsin(u[:,0]));y=np.degrees(np.unwrap(np.arctan2(f[:,0],f[:,2])));y=y-round(y.mean()/360)*360;w=np.degrees(np.arctan2(u[:,2],u[:,1]));o.append(f'{k[:6]:6s} side {a.mean():5.1f}+-{a.std():4.1f} turn {y.mean():6.1f}+-{y.std():4.1f} fwd {w.mean():5.1f}')
    print(A.name.ljust(13),'%4.1fs'%A.t[-1],(f"{A.extra['speed']:.2f} m/s {len(c.contacts['l'])*120/c.dur:.0f}/min" if A.extra.get('gait') else '').ljust(16),' | '.join(o))
if __name__=='__main__':
    for n in sys.argv[1:] or list(CL): row(CL[n]())
