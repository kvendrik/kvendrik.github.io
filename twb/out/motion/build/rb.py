# Rocketbox capture (Bip01 skeleton, MIT) onto our skeleton: directions of limbs and the turn of the trunk are taken over, feet by two-bone legs
import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
from body import *
def src(name):
    j,b=glb(os.path.join(DL,name+'.glb'));N=j['nodes'];par={c:i for i,x in enumerate(N) for c in x.get('children',[])};J=[]
    def walk(i): J.append(i);[walk(c) for c in N[i].get('children',[])]
    walk([i for i in range(len(N)) if i not in par][0]);A=j['animations'][0];tr={};T=0
    for ch in A['channels']:
        sm=A['samplers'][ch['sampler']];k=acc(j,b,sm['input'])[:,0].astype(float);tr[ch['target']['node'],ch['target']['path']]=(k,acc(j,b,sm['output']).astype(float));T=max(T,k[-1])
    n=int(round(T*FPS))+1
    def fk(anim):
        m=n if anim else 1;t=np.arange(m)/FPS;W={}
        for i in J:
            x=N[i];q=np.repeat(np.array([x.get('rotation',[0,0,0,1])],float),m,0);p=np.repeat(np.array([x.get('translation',[0,0,0])],float),m,0);s=np.array(x.get('scale',[1,1,1]),float)[0]
            if anim:
                for path in('rotation','translation'):
                    if (i,path) in tr:
                        k,v=tr[i,path]
                        if len(k)==1: o=np.repeat(v[:1],m,0)
                        else: a=np.clip(np.searchsorted(k,t,side='right')-1,0,len(k)-2);u=np.clip((t-k[a])/(k[a+1]-k[a]),0,1);o=slerp(v[a],v[a+1],u) if path=='rotation' else v[a]+(v[a+1]-v[a])*u[:,None]
                        if path=='rotation': q=o
                        else: p=o
            if i in par and par[i] in W: P0,Q0,s0=W[par[i]];W[i]=(P0+qrot(Q0,p*s0),qmul(Q0,q),s0*s)
            else: W[i]=(p,q,s)
        return {N[i]['name'].replace('Bip01 ',''):(W[i][0],qnorm(W[i][1])) for i in J}
    return fk(False),fk(True),n
_sk=None
def sk0():
    global _sk
    if _sk is None: _sk=load('Neutral_ID').sk
    return _sk
def load_rb(name):
    B,F,n=src(name);sk=sk0();ix=sk.ix;bP,bQ=bind(sk);h=B['L Thigh'][0][0]-B['R Thigh'][0][0];R=yawq(-np.arctan2(-h[2],h[0]))
    pB={k:(qrot(R,v[0]),qmul(R,v[1])) for k,v in B.items()};pF={k:(qrot(R,v[0]),qmul(R,v[1])) for k,v in F.items()}
    pos=lambda k:pF[k][0];dl=lambda k:qmul(pF[k][1],qinv(pB[k][1]));leg=lambda P,t,c,f:np.linalg.norm(P[t][0][0]-P[c][0][0])+np.linalg.norm(P[c][0][0]-P[f][0][0])
    sc=(.4288+.4588)/leg(pB,'L Thigh','L Calf','L Foot');c=Clip(sk,np.repeat(sk.q[None],n,0),np.zeros((n,3)),np.zeros((n,3)),name)
    gnd=pB['L Foot'][0][0,1];mid=(pos('L Thigh')+pos('R Thigh'))/2;o=np.array([mid[:,0].mean(),0,mid[:,2].mean()])
    pel=(mid-o)*sc;pel[:,1]=(mid[:,1]-gnd)*sc+AH-.0232;pel[:,2]-=.0;c.pel=qrot(qinv(sk.q[0]),pel)
    def setw(k,W):
        P,Q=c.fk();c.rot[:,ix[k]]=qmul(qinv(Q[:,sk.par[ix[k]]]),W)
    setw('pelvis',qmul(dl('Pelvis'),bQ[ix['pelvis']]))
    for a,b in(('spine_01','Spine'),('spine_02','Spine1'),('spine_03','Spine2'),('neck_01','Neck'),('Head','Head')): setw(a,qmul(dl(b),bQ[ix[a]]))
    for s,S in(('l','L'),('r','R')):
        setw('clavicle_'+s,qmul(dl(S+' Clavicle'),bQ[ix['clavicle_'+s]]));u=pos(S+' Forearm')-pos(S+' UpperArm');f=pos(S+' Hand')-pos(S+' Forearm');back=f-(f*u).sum(-1,keepdims=True)*u/(u*u).sum(-1,keepdims=True);w=np.linalg.norm(back,axis=1,keepdims=True)
        # nearly straight arm: the hinge follows the turn of the upper arm in the capture
        h0=pB[S+' Forearm'][0]-pB[S+' UpperArm'][0];f0=pB[S+' Hand'][0]-pB[S+' Forearm'][0];b0=unit(f0-(f0*h0).sum(-1,keepdims=True)*h0/(h0*h0).sum(-1,keepdims=True));alt=qrot(dl(S+' UpperArm'),b0[0]);k=np.clip(w/.06,0,1);back=unit(unit(back)*k+alt*(1-k))
        setw('upperarm_'+s,bone_q(u,back));setw('lowerarm_'+s,bone_q(f,back));m=pos(S+' Finger2')-pos(S+' Hand');z=pos(S+' Finger1')-pos(S+' Finger4');setw('hand_'+s,bone_q(m,z))
        an=(pos(S+' Foot')-o)*sc;an[:,1]=(pos(S+' Foot')[:,1]-gnd)*sc+AH;fq=dl(S+' Foot');kn=pos(S+' Calf')-(pos(S+' Thigh')+pos(S+' Foot'))/2;solve_leg(c,s,an,fq,unit(kn+np.array([0,0,.03])))
    for k in range(len(sk.names)): c.rot[:,k]=qcont(c.rot[:,k])
    return c
if __name__=='__main__':
    import strip
    out=sys.argv[1];rows=[]
    for a in sys.argv[2:]:
        n,*o=a.split('@');c=load_rb(n);t0,t1=(map(float,o[0].split('-')) if o and o[0] else (0,c.n/60-.02));rows.append(strip.draw(c,np.linspace(t0,t1,13),float(o[1]) if len(o)>1 else 30))
    strip.stack(rows,out)
