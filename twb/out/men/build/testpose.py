"""hard poses made by hand: python testpose.py kind out.jpg [mode]"""
from rig import *;import ras,look,sys;from scipy.spatial.transform import Rotation as R
def turn(q,bone,ax,deg):
    """turn a bone and what hangs on it round an axis of the world"""
    W=sk.world(q);i=sk.ix[bone];p=W[sk.par[i]][:3,:3];q=q.copy();q[i]=R.from_matrix(p.T@R.from_rotvec(np.radians(deg)*np.array(ax,float)).as_matrix()@W[i][:3,:3]).as_quat();return q
def poses_():
    b=BQ.copy();o={}
    q=b
    for s,k in(('l',1),('r',-1)):q=turn(q,'clavicle_'+s,(0,0,1),18*k);q=turn(q,'upperarm_'+s,(0,0,1),72*k);q=turn(q,'lowerarm_'+s,(0,0,1),75*k)
    o['up']=q;q=b
    for s,k in(('l',1),('r',-1)):q=turn(q,'upperarm_'+s,(1,0,0),-80);q=turn(q,'lowerarm_'+s,(1,0,0),-30)
    o['front']=q;q=b
    for s,k in(('l',1),('r',-1)):q=turn(q,'upperarm_'+s,(0,0,1),45*k);q=turn(q,'lowerarm_'+s,(0,1,0),-95*k)
    o['out']=q;q=b
    q=turn(q,'spine_01',(1,0,0),15);q=turn(q,'spine_02',(1,0,0),15);q=turn(q,'spine_03',(1,0,0),10);q=turn(q,'thigh_l',(1,0,0),-80);q=turn(q,'calf_l',(1,0,0),85);q=turn(q,'thigh_r',(1,0,0),10);q=turn(q,'calf_r',(1,0,0),70);q=turn(q,'neck_01',(1,0,0),-10);q=turn(q,'Head',(0,1,0),40);o['kneel']=q;return o
if __name__=='__main__':
    k=sys.argv[1];O,T=look.load();I=[];names=sys.argv[4].split(',') if len(sys.argv)>4 else None
    for n,q in poses_().items():
        if names and n not in names:continue
        M=look.group(O[k],T,('gogglesUp','face'),(q,sk.t))
        for az in((0,-90) if n!='up' else (0,180)):I.append(ras.render(M,az=az,at=(0,1.2,0) if n!='kneel' else (0,.95,0.05),height=1.5 if n!='kneel' else 1.8,size=(480,560),mode=sys.argv[3] if len(sys.argv)>3 else 'full'))
    ras.sheet(I,sys.argv[2])
