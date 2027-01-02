"""test poses out of the real clips"""
import os
from rig import *
D=os.path.dirname(os.path.abspath(__file__))+'/../dl/'
def get(f,t):
    c=sk.clip(D+f'e_{f}.glb');q,tr=sk.pose(c,t);
    for i,n in enumerate(sk.names):
        if n not in('root','pelvis'):tr[i]=sk.t[i]   # own bone lengths
    return q,tr
def curl(q,s,a=(18,28,18),thumb=12):
    from scipy.spatial.transform import Rotation as R
    for f in('index','middle','ring','pinky'):
        for k in range(3):
            i=sk.ix[f'{f}_0{k+1}_{s}'];e=a[k]*(1+.12*('index','middle','ring','pinky').index(f));q[i]=(R.from_quat(sk.q[i])*R.from_euler('x',0)*R.from_euler('z' ,0)).as_quat() if 0 else (R.from_quat(sk.q[i])*R.from_rotvec(np.radians(e)*np.array(FAX[s]))).as_quat()
    return q
# axis that closes a finger, in the finger bone's own frame
def fax(s):
    i=sk.ix['index_01_'+s];w=REST[i][:3,:3];h=1 if s=='l' else -1;return w.T@np.array([0,0,-h])
FAX={s:fax(s) for s in 'lr'}
if __name__=='__main__':
    print(FAX);c=sk.clip(D+'e_LimpLeft_FW.glb');print(len(c[0]),len(c[1]),list(c[0])[:5])
