"""Garrow's gloves: the hand shape of gloves.py without its knuckle armour, as plain brown leather. The picture is made anew from the place on the hand:
seam along both sides of each finger, three rows of raised stitching on the back, gathered wrist, creases at the joints, grain, wear. python gloves2.py -> look"""
from gloves import *
from hood3 import rast,noise2
from mesh import simple
N_=1024
def weld(P,F):
    k=np.round(P*1e5).astype(np.int64);_,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1);return i,inv,inv[F]
def smooth(P,F,n,lam,mu,wt):
    E=np.unique(np.sort(np.r_[F[:,:2],F[:,1:],F[:,[2,0]]],1),axis=0);d=np.maximum(np.bincount(E.ravel(),minlength=len(P)),1)[:,None]
    for k in range(n):
        for l in(lam,mu):
            S=np.stack([np.bincount(E[:,0],P[E[:,1],c],len(P))+np.bincount(E[:,1],P[E[:,0],c],len(P)) for c in range(3)],1);P=P+(S/d-P)*l*wt
    return P
def local(P,W):
    """for every point: finger (0..4, -1 hand), way along it (m), angle round it (0 = back of the hand), radius"""
    mid=J['middle_01_r'];tb=J['hand_r'];zz=nrm(np.cross(J['index_01_r']-J['pinky_01_r'],mid-tb));zz=zz*np.sign(zz@np.array([-1.,0,0]));O=np.zeros((len(P),4));O[:,0]=-1;best=np.full(len(P),1e9)
    for k,f in enumerate(('thumb','index','middle','ring','pinky')):
        c=[J[f'{f}_0{i}_r'] for i in(1,2,3)]+[J[f'{f}_04_leaf_r']];z=zz if k else nrm(np.cross(np.cross(c[2]-c[0],J['index_01_r']-c[0]),c[2]-c[0]))*-1+.6*zz;s0=0
        for i in range(3):
            y=nrm(c[i+1]-c[i]);L=np.linalg.norm(c[i+1]-c[i]);t=(P-c[i])@y;tt=np.clip(t,-.004 if i==0 else 0,L+(.02 if i==2 else 0));r=P-c[i]-tt[:,None]*y;x=nrm(np.cross(y,z));zf=np.cross(x,y);q=np.linalg.norm(r,axis=1);wf=W[:,[B[f'{f}_0{j}_r'] for j in(1,2,3)]].sum(1);m=(q<best)&(wf>.5)
            O[m]=np.c_[np.full(m.sum(),k),s0+t[m],np.arctan2(r[m]@x,r[m]@zf),q[m]];best=np.where(m,q,best);s0+=L
    return O,zz
def hero(side):
    g=glove('r');i,inv,F=weld(g['P'],g['F']);P=g['P'][i];W=g['W'][i];O,zz=local(P,W);n0=vn_(P,F);back=np.clip((n0@zz-.05)/.4,0,1);hand=np.clip(1-abs((P-J['middle_01_r'])@nrm(J['middle_01_r']-J['hand_r'])+.02)/.065,0,1)
    wt=np.clip(np.maximum(.35,1.6*hand*(.35+.65*back)),0,1)[:,None];Q=smooth(P,F,26,.55,-.42,wt)
    Q=smooth(Q,F,3,.3,-.31,np.ones_like(wt));N=vn_(Q,F);Q=Q+N*(.0009+.0008*(O[:,0]>=0))[:,None];d=dict(g,P=Q[inv],N=vn_(Q,F)[inv])
    # a glove needs seams where the pieces meet; more triangles so the fingers bend round
    if side=='l':
        d['P']=d['P']*[-1,1,1];d['N']=d['N']*[-1,1,1];d['F']=d['F'][:,::-1];W2=np.zeros_like(d['W'])
        for n,k in B.items():
            if n.endswith('_r'):W2[:,B[n[:-2]+'_l']]=d['W'][:,k]
        d['W']=W2
    return d
def vn_(P,F):
    N=np.zeros_like(P);f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
    for k in range(3):np.add.at(N,F[:,k],f)
    return nrm(N)
def bump(x,w):return np.exp(-(x/w)**2)
def picture(seed=3):
    d=hero('r');UV=d['U'];M,(P,N,W)=rast(UV,d['F'],[d['P'],d['N'],d['W']],N_,N_);h=w=N_;p=P.reshape(-1,3).astype(float);O,zz=local(p,W.reshape(-1,W.shape[-1]));O=O.reshape(h,w,4);N=nrm(N);P=P.astype(float)
    fi,t,a,r=(O[...,k] for k in range(4));mid=J['middle_01_r'];tb=J['hand_r'];yy=nrm(mid-tb);xx=nrm(J['index_01_r']-J['pinky_01_r']);xx=nrm(xx-yy*(xx@yy));py=(P-tb)@yy;px=(P-mid)@xx;pz=N@zz;LH=np.linalg.norm(mid-tb);fg=fi>=0
    # noise bound to the place, not to the picture: sum of sines in three directions with random phase
    rg=np.random.default_rng(seed)
    def n3(f,n=14):
        A=np.zeros((h,w))
        for i in range(n):k=nrm(rg.normal(size=3))*f*rg.uniform(.6,1.5)*2*np.pi;A+=np.sin(P@k+rg.uniform(0,6.28))
        return A/np.sqrt(n/2)
    big,mids,fine=n3(28),n3(110),n3(420,24);warp=n3(70)
    H=np.zeros((h,w));D=np.zeros((h,w));wear=np.zeros((h,w))
    # sides of the fingers: two edges sewn together, thread standing on it
    s=(np.abs(np.abs(a)-1.75))*np.maximum(r,.006);on=fg&(t>-.004);seam=np.where(on,bump(s,.0011),0);H+=seam*.0011;D+=np.where(on,bump(s-.0016,.0007)*.55,0);st=(np.sin(t*2*np.pi/.0032)>-.1)*np.where(on,bump(s-.0002,.00055),0);H+=st*.0004;thread=st
    # back of the hand: three raised lines from between the knuckles
    for x0,x1 in((.021,.010),(.000,.000),(-.021,-.010)):
        u=np.clip((py-.030)/(LH-.034),0,1);q=np.abs(px-(x1+(x0-x1)*u)-.0006*warp);o=(pz>.25)&(py>.034)&(py<LH-.008)&((~fg)|(t<0));l=np.where(o,bump(q,.0010),0);H+=l*.0010;D+=np.where(o,bump(q-.0017,.0008)*.5,0);sx=np.where(o,bump(q,.0006),0)*(np.sin(py*2*np.pi/.0034)>-.1);H+=sx*.00035;thread=np.maximum(thread,sx)
    # joints: creases across, deep on the inner side, fine on the back
    for k,f in enumerate(('thumb','index','middle','ring','pinky')):
        c=[J[f'{f}_0{i}_r'] for i in(1,2,3)]+[J[f'{f}_04_leaf_r']];L=np.cumsum([0]+[np.linalg.norm(c[i+1]-c[i]) for i in range(3)]);m=fi==k
        for i in(0,1,2):
            if k and i==0:continue
            z=t-L[i]+.0012*warp;inn=np.clip(-np.cos(a),0,1);out=np.clip(np.cos(a),0,1);g=np.where(m,1.,0)
            for o_,dp,wd in((0,.0011,.0012),(.0042,.0006,.0009),(-.0040,.0006,.0009)):H-=g*inn*dp*bump(z-o_,wd);D+=g*inn*dp/.0011*.55*bump(z-o_,wd)
            H+=g*out*.00042*np.sin(z*2*np.pi/.0046+.6*mids)*bump(z,.0085);wear+=g*out*bump(z,.007)*.8
        wear+=np.where(m,np.clip((t-L[3]+.012)/.014,0,1),0)*.7
    # knuckles of the hand and slack over the palm
    kn=(~fg)|(t<.008);H+=np.where(kn&(pz>0),.00034*np.sin((py-LH)*2*np.pi/.0062+.9*mids+.6*big)*bump(py-LH+.004,.011),0);wear+=np.where(kn&(pz>.2),bump(py-LH,.012),0)*.75
    fold=np.clip(1-np.abs(mids+.5*big)/.22,0,1);pal=np.clip(-pz+.1,0,1);H-=fold*(.00022+.00050*pal);D+=fold*(.10+.22*pal)
    # wrist: gathered on elastic, then a bound edge
    wr=bump(py+.004,.0075);H+=.0011*wr*np.sin((np.arctan2((P-tb)@xx,(P-tb)@zz)*9+.8*warp))+0;D+=.35*bump(py+.004,.0022);H-=.0007*bump(py+.004,.0016)
    # grain
    cell=np.abs(np.sin(P@np.array([1900.,700,300])+1.3*fine)*np.sin(P@np.array([-500.,1500,1200])+1.3*n3(380,20)));H+=.00006*fine+.00005*cell+.0003*big*.35
    # normal in the picture: slopes along the picture axes; texel size from the places
    G=cv2.GaussianBlur(H.astype(np.float32),(0,0),.7);dx=np.linalg.norm(np.roll(P,-1,1)-np.roll(P,1,1),axis=-1);dy=np.linalg.norm(np.roll(P,-1,0)-np.roll(P,1,0),axis=-1);ok=lambda v:np.where((v>1e-5)&(v<.004),v,np.median(v[M]));gx=(np.roll(G,-1,1)-np.roll(G,1,1))/ok(dx);gy=(np.roll(G,-1,0)-np.roll(G,1,0))/ok(dy);nm=nrm(np.stack([-np.clip(gx,-1.2,1.2),np.clip(gy,-1.2,1.2),np.ones_like(gx)],-1))
    cu=cv2.GaussianBlur(G,(0,0),5)-G;cu=np.clip(cu/.00035,-1,1.4);wear=np.clip(wear*(.45+.55*np.clip(.5+.5*mids,0,1)),0,1)
    l=np.clip(1+.10*big+.07*mids+.035*fine-.42*np.clip(D,0,1)-.22*np.clip(cu,0,1.4)+.16*np.clip(-cu,0,1)+.42*wear,.3,1.9)[...,None];C=np.array([.250,.188,.146])*l**1.05;C=C+np.clip(wear-.35,0,1)[...,None]*np.array([.075,.065,.055]);C=C*(1-thread[...,None]*.5)+np.array([.36,.29,.22])*thread[...,None]*.5
    ro=np.clip(.60-.13*wear+.05*mids+.12*np.clip(D,0,1),.36,.85);ao=np.clip(1-.35*np.clip(D,0,1)-.18*np.clip(cu,0,1),.4,1);return dict(C=np.clip(C,0,1).astype(np.float32),nm=nm.astype(np.float32),orm=np.stack([ao,ro,np.zeros_like(ro)],-1).astype(np.float32))
if __name__=='__main__':
    t=picture();cv2.imwrite('../shots/x/glt.jpg',(np.concatenate([t['C'],t['nm']*.5+.5],1)[...,::-1]*255));g=hero('r');g['col']=t['C'];g['nrm']=t['nm'];kw=dict(height=.25,size=(420,420));I=[ras.render([g],az=a,at=(-.3,.86,.03),**kw) for a in(-90,-45,90,0)] if 'ras' in globals() else []
    import ras;I=[ras.render([g],az=a,at=(-.3,.86,.03),**kw) for a in(-90,-45,90,0)];ras.sheet(I,'../shots/x/gl.jpg');print(len(g['F']))
