"""pose.py : everything an animator needs to move the two arms of hands.glb. Plain numpy, no Blender needed.

Scene axes are those of SPEC.md: metres, x right, y forward, z up, he sits at the origin. LEFT and RIGHT are used with real scene
coordinates; the mirroring of the left arm happens in here. A 'state' is what one arm does at one moment: dict(turn=..., shift=...).

    import pose as K
    p  = K.named('cigPinch')                                # finger angles, degrees (dict you may change)
    p  = K.blend(K.named('open'),p,.4)                       # between two poses
    s  = K.place('R',p,point,y=to_fingers,z=back_of_hand,at='pinch')    # puts grip / pinch / cig / wrist on a point, solves the arm
    p,s= K.close_on('L',K.named('open'),state,V,F)           # closes the fingers on a mesh (scene coordinates) until they touch
    K.save('out.glb',{'take':([0,.5,1.2],[{'R':s0,'L':l0},{'R':s1,'L':l1},...])})   # copy of hands.glb with these clips instead
"""
import sys;B=__file__.rsplit('/',1)[0];sys.path.insert(0,B)
import numpy as np,json,ctypes,rig
from rig import nrm,BI,FING
MIR=np.array([-1.,1,1]);D=json.load(open(B+'/clips.json'))
SHOULDER=dict(R=np.array([.20,-.05,.57]),L=np.array([-.20,-.05,.57]))
def named(k,side='R'):
    if k=='lighterCup' and side=='L': k='lighterCupL'
    return {a:list(b) for a,b in D[k]['pose'].items()}
def blend(a,b,t,stagger=0.):
    """a -> b. stagger (0..0.3) lets the little finger lead and the index finger come last, like a real hand"""
    o={};lag=dict(pinky=0,ring=.33,middle=.66,index=1.,thumb=.5)
    for k in a:
        u=t if k not in lag or not stagger else np.clip((t-lag[k]*stagger)/(1-stagger),0,1);u=u*u*(3-2*u) if stagger else u;o[k]=[float(x*(1-u)+y*u) for x,y in zip(a[k],b.get(k,a[k]))]
    return o
_G={}
def _hand(side):
    import solve
    if side not in _G: _G[side]=solve.Hand(side)
    return _G[side]
def spot(side,p,at):
    """grip, pinch, cig or wrist for a pose: 4x4 in hand space of the right-handed twin (Y to the fingers, Z back of the hand)"""
    m=np.eye(4)
    if at=='grip': m[:3,3]=rig.EMPTY['grip'][1]
    elif at=='wrist': m[:3,3]=rig.WR
    else:
        H=_hand(side);W=H.W(p)
        if at=='pinch':
            for n in ('roundPinch','cigPinch'):
                if p==D[n]['pose']: return np.array(D[n]['object'])
            a,b=H.padpt('thumb',3,W),H.padpt('index',3,W);m=rig.frame((a+b)/2,nrm(W[BI['index3']][:3,1]+W[BI['thumb3']][:3,1]),b-a)
        elif at=='cig':
            for n in ('cigHold','cigPinch'):
                if p==D[n]['pose']: return np.array(D[n]['object'])
            i,k=W[BI['index3']],W[BI['middle3']];c=.5*(i[:3,3]+i[:3,1]*.004+k[:3,3]+k[:3,1]*.002);m=rig.frame(c,i[:3,2]+k[:3,2],k[:3,3]-i[:3,3])
    return m
def frame_yz(y,z):
    """hand placed with the fingers along y and the back of the hand towards z"""
    y=nrm(np.array(y,float));z=np.array(z,float);z=nrm(z-y*(y@z));m=np.eye(3);m[:,0]=np.cross(y,z);m[:,1]=y;m[:,2]=z;return m
def euler(R):
    b=np.arcsin(np.clip(R[1,0],-1,1));return np.degrees([np.arctan2(-R[2,0],R[0,0]),b,np.arctan2(-R[1,2],R[1,1])])
def arm(side,p,HM,swivel=None,shoulder=None,lean=.10):
    """two-bone solve. HM: 4x4, hand space -> scene of the right-handed twin. returns state(turn,shift,info)"""
    S=(SHOULDER[side] if shoulder is None else np.array(shoulder,float))*(MIR if side=='L' else 1);w=HM[:3,:3]@rig.WR+HM[:3,3];d=w-S;L=np.linalg.norm(d);mx=(rig.UP+rig.FORE)*.992;sh=np.zeros(3)
    if L>mx: sh=nrm(d)*min(L-mx,lean);S=S+sh;d=w-S;L=min(np.linalg.norm(d),mx)
    L=max(L,.12);u=nrm(d);x=(rig.UP**2-rig.FORE**2+L*L)/(2*L);r=np.sqrt(max(rig.UP**2-x*x,1e-8));dn=np.array([.0,0,-1.]);dn=nrm(dn-u*(dn@u)) if abs(u[2])<.97 else nrm(np.array([0,-1.,0])-u*(-u[1]));ou=np.cross(u,dn);ou=ou*np.sign(ou[0]+1e-9)
    best=None
    for f in ([swivel] if swivel is not None else np.arange(-30,121,5.)):
        a=np.radians(f);E=S+u*x+r*(np.cos(a)*dn+np.sin(a)*ou);y0=nrm(E-S);y1=nrm(w-E);n=np.cross(y0,y1);n=nrm(n) if np.linalg.norm(n)>1e-5 else np.array([1.,0,0]);F=np.stack([np.cross(y1,n),y1,n],1);ro,b,c=euler(F.T@HM[:3,:3]);fl,dv=-c,-b
        co=(ro/60)**2+(max(0,abs(ro)-75)/10)**2+(dv/22)**2+(max(0,abs(dv)-22)/6)**2+((fl+8)/45)**2+(max(0,abs(fl)-60)/8)**2+((f-22)/55)**2+(max(0,.14-E[0])/.05)**2+(max(0,E[1]+.0)/.25 if False else 0)
        if best is None or co<best[0]: best=(co,f,E,y0,y1,n,ro,fl,dv)
    co,f,E,y0,y1,n,ro,fl,dv=best;t=rig.turns({**{k:v for k,v in p.items() if k!='wrist'},'wrist':[fl,dv,ro]});R0=rig.WORLD[:3,:3]@rig.REST[0][:3,:3];U=np.stack([np.cross(y0,n),y0,n],1);t['upper']=R0.T@U;Fm=np.stack([np.cross(y1,n),y1,n],1);t['forearm']=(U@rig.LOC[BI['forearm']][:3,:3]).T@Fm
    s0=(rig.WORLD@np.r_[rig.SH,1])[:3];return dict(turn=t,shift=(S-s0),info=dict(swivel=float(f),roll=float(ro),flex=float(fl),dev=float(dv),elbow=E*(MIR if side=='L' else 1),lean=float(np.linalg.norm(sh)),cost=float(co)),pose=p)
def place(side,p,point,y,z,at='grip',**k):
    """at 'grip','pinch','cig','wrist' sits on point; y = scene direction of the fingers, z = scene direction of the back of the hand"""
    f=MIR if side=='L' else 1;R=frame_yz(np.array(y,float)*f,np.array(z,float)*f);HM=np.eye(4);HM[:3,:3]=R;HM[:3,3]=np.array(point,float)*f-R@spot(side,p,at)[:3,3];return arm(side,p,HM,**k)
def place_object(side,name,OM,p=None,**k):
    """the hand of clip `name` around an object that stands in the scene at OM (4x4, axes as in RIG.md)"""
    q=obj(name,side);T=np.diag([-1.,1,1,1]) if side=='L' else np.eye(4);M=T@np.array(OM,float)
    if side=='L': M=M@np.diag([-1.,1,1,1])
    return arm(side,p or named(name,side),M@np.linalg.inv(q),**k)
def obj(name,side='R'):
    """where the thing sits in the hand for a clip: 4x4 in hand space of the right-handed twin"""
    return np.array(D[name]['object'],float)
def empty(side,p,e):
    """the empty grip/pinch/cig as a matrix inside the hand bone of that side. pinch and cig follow the clip's object when the pose is one that holds one"""
    m=np.linalg.inv(rig.REST[BI['hand']])@spot(side,p,e)
    if side=='L': f=np.diag([-1.,1,1,1]);m=f@m@f     # hand bone frame of the left arm is the mirror picture with x turned
    return m
def world(side,s):
    """world matrices (scene axes) of all bones of one arm in a state; real side"""
    r=np.eye(4);r[:3,3]=s['shift'];W=rig.fk(s['turn'],r@rig.WORLD);return np.array([rig.side_mat(m,side) for m in W])
def hand_space(side,s):
    r=np.eye(4);r[:3,3]=s['shift'];W=rig.fk(s['turn'],r@rig.WORLD);m=W[BI['hand']]@rig.IREST[BI['hand']]
    return m   # hand space -> scene of the right-handed twin
# ------------------------------------------------ closing on a mesh
def mesh_sdf(V,F):
    """signed distance to a closed mesh (inside negative). Fast enough for some thousand triangles near the hand"""
    from uvt import L,fp,ip
    T=np.ascontiguousarray(np.array(V,'d')[np.array(F)].reshape(-1,9));L.trisdf.argtypes=[ctypes.c_int,ctypes.c_void_p,ctypes.c_int,ctypes.c_void_p,ctypes.c_void_p]
    def f(P): P=np.ascontiguousarray(np.array(P,'d'));o=np.zeros(len(P));L.trisdf(len(T),T.ctypes.data,len(P),P.ctypes.data,o.ctypes.data);return o
    f.kind=dict(kind='mesh');return f
def close_on(side,p,s,V,F,fingers=FING,thumb=True,refine=True,near=.13):
    """fingers close joint by joint until their skin touches the mesh; then a small least-squares step makes the pads sit exactly. returns (pose,state)"""
    import solve;H=_hand(side);iM=np.linalg.inv(hand_space(side,s));V=np.array(V,float)*(MIR if side=='L' else 1);V=V@iM[:3,:3].T+iM[:3,3];F=np.array(F);F=F if side=='R' else F[:,::-1]
    c=V[F].mean(1);k=np.linalg.norm(c-[0,.10,-.03],axis=1)<near
    F=F[k] if k.sum()>200 and len(F)>20000 else F;f=mesh_sdf(V,F);p=solve.wrap(H,p,f,fingers)
    if refine: p=solve.solve(H,p,f,{k:['seg3','seg2'] for k in fingers},sig=9,starts=2)
    if thumb: p=solve.solve(H,p,f,{'thumb':['pad3']},sig=16,starts=2)
    t=dict(s['turn']);n=rig.turns({k:v for k,v in p.items() if k!='wrist'});t.update(n);return p,dict(s,turn=t,pose=p)
def mix(a,b,t):
    """between two states of one arm: joint turns as quaternions, shoulder in a straight line"""
    from glbw import quat;o={}
    for k in set(a['turn'])|set(b['turn']):
        def g(s): m=s['turn'].get(k,np.eye(3));return np.asarray(m)[:3,:3]
        o[k]=slerp(g(a),g(b),t)
    return dict(turn=o,shift=a['shift']*(1-t)+b['shift']*t,pose=blend(a['pose'],b['pose'],t))
def slerp(A,B_,t):
    R=A.T@B_;c=np.clip((np.trace(R)-1)/2,-1,1);h=np.arccos(c)
    if h<1e-6: return A
    x=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]])/(2*np.sin(h));q=h*t;K=np.array([[0,-x[2],x[1]],[x[2],0,-x[0]],[-x[1],x[0],0]]);return A@(np.eye(3)+np.sin(q)*K+(1-np.cos(q))*K@K)
def save(out,clips,src=None):
    """clips: name -> (times, [ {'R':state,'L':state}, ... ]). Writes a copy of hands.glb whose clips are replaced"""
    import export;export.clips_into(src or B.rsplit('/',1)[0]+'/hands.glb',out,clips)
