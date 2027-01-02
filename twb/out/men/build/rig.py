"""photo space -> model space, the binding pose (arms down, as in the pictures) on the shared skeleton, and skin weights"""
from chart import *
from skel import Skel,q2m
S0=699.
YM=np.array([[-60,1.946],[30,1.817],[283,1.455],[540,1.089],[752,.800],[786,.762],[905,.598],[1060,.378],[1096,.322],[1225,.114],[1262,.0545],[1300,0.],[1312,-.017]])
SX=np.array([[0,1.],[235,1.],[285,1.04],[752,1.04],[900,1.03],[1100,1.],[1300,1.]])
Z0=.0605
def warp(P):
    from scipy.interpolate import PchipInterpolator as I
    y=-P[...,1];return np.stack([P[...,0]/S0*np.interp(y,SX[:,0],SX[:,1]),I(YM[:,0],YM[:,1],extrapolate=True)(y),P[...,2]/S0-Z0],-1)
sk=Skel();ARM=1.06;CLAV=.94
for s in 'lr':
    for n,k in (('upperarm_',CLAV),('lowerarm_',ARM),('hand_',ARM)):sk.t[sk.ix[n+s]]*=k
REST=sk.world()
def swing(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def bind():
    """world matrices of all bones in the pose of the pictures"""
    q=sk.q.copy();from scipy.spatial.transform import Rotation as R
    def aim(bone,child,d):
        W=sk.world(q);i=sk.ix[bone];a=W[sk.ix[child]][:3,3]-W[i][:3,3];r=swing(a,np.array(d,float));p=W[sk.par[i]][:3,:3];q[i]=R.from_matrix(p.T@r@W[i][:3,:3]).as_quat()
    for s,x in(('l',1),('r',-1)):
        aim('upperarm_'+s,'lowerarm_'+s,(x*.060,-.259,-.012));aim('lowerarm_'+s,'hand_'+s,(x*.040,-.245,.066));aim('thigh_'+s,'calf_'+s,(x*.021,-.4283,.004));aim('calf_'+s,'foot_'+s,(x*.020,-.4555,-.051))
        # the feet stay flat and turn out a little, as in the pictures
        W=sk.world(q);i=sk.ix['foot_'+s];a=np.radians(9*x);T=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]);p=W[sk.par[i]][:3,:3];q[i]=R.from_matrix(p.T@T@REST[i][:3,:3]).as_quat()
    return q
BQ=bind();BIND=sk.world(BQ);IB=np.linalg.inv(BIND);J={n:BIND[i][:3,3] for n,i in sk.ix.items()};B=sk.ix
def blank(n):return np.zeros((n,sk.n),np.float32)
def spine(P):
    """pelvis to neck by height"""
    # the band under the chest panel bends little, so the stiff panel lies on it without cutting in
    y=np.interp(P[:,1],[.95,1.02,1.10,1.30,1.41,2.],[.95,1.02,1.150,1.240,1.41,2.]);W=blank(len(P));k=[('pelvis',.98),('spine_01',1.075),('spine_02',1.19),('spine_03',1.33),('neck_01',1.555),('Head',1.62)];ys=np.array([a[1] for a in k])
    for i,(b,h) in enumerate(k):W[:,B[b]]=np.interp(y,ys,np.eye(len(k))[i])
    return W
def mix(A,W2,t):return A*(1-t)[:,None]+W2*t[:,None]
def one(n,b):W=blank(n);W[:,B[b]]=1;return W
def torso_w(P):
    W=spine(P);x,y,z=P.T;n=len(P)
    for s,sg in(('l',1),('r',-1)):
        X=x*sg;W=mix(W,one(n,'clavicle_'+s),sm((X-.06)/.12)*sm((y-1.30)/.14)*.75);W=mix(W,one(n,'upperarm_'+s),np.maximum(sm((X-.135)/.085)*sm((y-1.25)/.12)*.42,sm((X-.095)/.085)*sm((y-1.10)/.22)*.34))
    # skirt: the front goes with the thighs, the back only half
    d=sm((.985-y)/.15);f=sm((z+.06)/.12);sd=sm((abs(x)-.13)/.07);k=d*(.55+.37*f)
    for s,sg in(('l',1),('r',-1)):
        side=sm(x*sg/.13*.5+.5);W=mix(W,one(n,'thigh_'+s),k*side/np.maximum(1-(k*(1-side) if sg<0 else 0),1e-6))
    return W
def arm_w(P,s):
    x,y,z=P.T;n=len(P);sg=1 if s=='l' else -1;W=one(n,'upperarm_'+s);sh=J['upperarm_'+s];el=J['lowerarm_'+s];wr=J['hand_'+s]
    W=mix(W,one(n,'clavicle_'+s),sm((y-(sh[1]-.055))/.10)*(.25+.45*sm((sh[0]*sg-x*sg)/.06)))
    a=nrm(el-sh);b=nrm(wr-el);m=nrm(a+b)
    # armpit: the inner side of the sleeve hangs on the coat
    u=(P-sh)@a;inn=sm((sh[0]*sg+.035-x*sg)/.06);k=np.clip(sm((.17-u)/.17)*inn*.62,0,1);T=mix(one(n,'clavicle_'+s),one(n,'spine_03'),np.full(n,.55));W=mix(W,T,k);u=(P-el)@m;W=mix(W,one(n,'lowerarm_'+s),sm(u/.13+.5));u=(P-wr)@b;return mix(W,one(n,'hand_'+s),sm((u+.01)/.07)*.35)
def leg_w(P,s):
    x,y,z=P.T;n=len(P);sg=1 if s=='l' else -1;W=one(n,'thigh_'+s);kn=J['calf_'+s];hp=J['thigh_'+s];an=J['foot_'+s]
    u=(y-kn[1]);inner=sm((.06-x*sg)/.09);W=mix(W,one(n,'calf_'+s),sm(-u/.15+.5));W=mix(W,one(n,'pelvis'),sm((y-(.80-.06*inner))/.19));return W
def foot_w(P,s):
    """gaiter and boot"""
    n=len(P);x,y,z=P.T;an=J['foot_'+s];ba=J['ball_'+s];W=one(n,'calf_'+s);W=mix(W,one(n,'foot_'+s),sm((an[1]+.075-y)/.09));R=BIND[B['foot_'+s]][:3,:3];d=ba-an;d[1]=0;d/=np.linalg.norm(d);u=(P-ba)@d
    return mix(W,one(n,'ball_'+s),sm(u/.05+.5)*sm((.12-y)/.04))
def top4(W):
    i=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,i,1);w[w<.01]=0;w/=w.sum(1,keepdims=True);return i,w
def skin(P,N,W,q,t):
    i,w=top4(W);M=sk.world(q,t)@IB;A=np.einsum('nk,nkij->nij',w,M[i]);return np.einsum('nij,nj->ni',A[:,:3,:3],P)+A[:,:3,3],nrm(np.einsum('nij,nj->ni',A[:,:3,:3],N))
if __name__=='__main__':
    for n in ('upperarm_r','lowerarm_r','hand_r','thigh_r','calf_r','foot_r','ball_r','Head','neck_01'):print(n,J[n].round(3))
