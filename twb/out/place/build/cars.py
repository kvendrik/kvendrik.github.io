# cable car as a mesh with picture coordinates, whole or wrecked; ski sign. local: x along the car, y away from its door side, z up from the underside of the floor
import numpy as np
import carpaint as T
A_,B_,RC=T.LX/2,T.LY/2,.38; H=2.62; sm=T.sm
_seg=[2*(A_-RC),RC*np.pi/2,2*(B_-RC),RC*np.pi/2]*2; _cum=np.concatenate([[0],np.cumsum(_seg)]); PER=_cum[-1]
def loop(s):
    "a point on the plan outline and its outward direction; s=0 at the front left corner, going right along the front"
    s=np.asarray(s,float)%PER; k=np.clip(np.searchsorted(_cum,s,'right')-1,0,7); t=s-_cum[k]; x=np.zeros_like(s);y=np.zeros_like(s);nx=np.zeros_like(s);ny=np.zeros_like(s); a,b,r=A_,B_,RC
    for i,(px,py,dx,dy) in enumerate(((-a+r,-b,1,0),(a-r,-b+r,0,0),(a,-b+r,0,1),(a-r,b-r,0,0),(a-r,b,-1,0),(-a+r,b-r,0,0),(-a,b-r,0,-1),(-a+r,-b+r,0,0))):
        m=k==i
        if i%2==0: x[m]=px+dx*t[m];y[m]=py+dy*t[m];nx[m]=dy;ny[m]=-dx
        else: an=-np.pi/2+(i//2)*np.pi/2+t[m]/r; x[m]=px+r*np.cos(an);y[m]=py+r*np.sin(an);nx[m]=np.cos(an);ny[m]=np.sin(an)
    return x,y,nx,ny
def prof(z):               # how far the wall steps in at height z, and the slope of that
    z=np.asarray(z,float); lo=np.clip((.30-z)/.30,0,1); hi=np.clip((z-2.27)/.35,0,1); return .26*(1-np.sqrt(np.clip(1-lo**2,0,1)))+.30*(1-np.sqrt(np.clip(1-hi**2,0,1)))+.035*np.clip((z-1.)/1.4,0,1)
def P3(s,z,off=0.):
    x,y,nx,ny=loop(s); i=prof(z); e=1e-3; d=(prof(np.asarray(z)+e)-prof(np.asarray(z)-e))/(2*e); d=np.clip(d,-6,6); l=np.sqrt(1+d*d); n=np.stack([nx/l,ny/l,d/l],-1); return np.stack([x-nx*i,y-ny*i,np.broadcast_to(z,x.shape)],-1)+n*np.asarray(off)[...,None],n
def uvw(s,z):              # where the paint of a wall point is
    s=np.asarray(s,float)%PER; x,y,_,_=loop(s); k=np.clip(np.searchsorted(_cum,s,'right')-1,0,7); front=np.isin(k,(0,7,1)); back=np.isin(k,(4,3,5)); end=np.isin(k,(2,6)); u=np.where(front,x,np.where(back,-x,np.where(k==2,y,-y))); R=T.C if False else None
    L=np.where(end,T.LY,T.LX); X0=np.where(end,T.C[0],T.A[0]); W=np.where(end,T.C[2],T.A[2]); px=X0+np.clip((u/L+.5),.004,.996)*W; py=np.clip((T.LZ-np.minimum(z,T.LZ-.01))*T.Q,2,T.A[3]-2); return np.stack([px/T.S,1-py/T.S],-1)
S0=lambda x:x+A_-RC        # x on the front wall -> s
def openings():
    o=[dict(s0=S0(a),s1=S0(b),z0=T.WZ[0],z1=T.WZ[1],r=.12,k='win',n=f'f{i}') for i,(a,b) in enumerate(T.WX)]; a,b,z0,z1=T.DOOR; o.append(dict(s0=S0(a),s1=S0(b),z0=z0,z1=z1,r=.06,k='door',n='door'))
    for i,(a,b) in enumerate(T.WX+[(-.68,-.04),(.04,.68)]): c=_cum[4]; o.append(dict(s0=c+(A_-RC)-b,s1=c+(A_-RC)-a,z0=T.WZ[0],z1=T.WZ[1],r=.12,k='win',n=f'b{i}'))
    for q,c in((2,_cum[2]),(6,_cum[6])):
        for i,(a,b) in enumerate(T.EW): m=c+(B_-RC); o.append(dict(s0=m+a,s1=m+b,z0=T.WZ[0],z1=T.WZ[1],r=.12,k='win',n=f'e{q}{i}'))
    return o
def rr(o,n=7,ins=0.):      # rounded outline of an opening, counter clockwise seen from outside
    r=o['r']; a,b,c,d=o['s0']+ins,o['s1']-ins,o['z0']+ins,o['z1']-ins; P=[]
    for cx,cz,t0 in((b-r,c+r,-90),(b-r,d-r,0),(a+r,d-r,90),(a+r,c+r,180)):
        for t in np.radians(np.linspace(t0,t0+90,n)): P.append((cx+r*np.cos(t),cz+r*np.sin(t)))
    return np.array(P)
def lines(lo,hi,step,cuts):
    c=sorted({round(v,5) for v in [lo,hi]+[q for q in cuts if lo<q<hi]}); o=[]
    for a,b in zip(c[:-1],c[1:]): n=max(1,int(round((b-a)/step))); o+=list(np.linspace(a,b,n+1)[:-1])
    return np.array(o+[hi])
class M:                   # points, normals, triangles, picture coordinates
    def __init__(s): s.L=[]
    def add(s,P,N,I,U): s.L.append((np.asarray(P,float),np.asarray(N,float),np.asarray(I,int),np.asarray(U,float)))
    def done(s):
        b=0;o=[[],[],[],[]]
        for P,N,I,U in s.L: o[0].append(P);o[1].append(N);o[2].append(I+b);o[3].append(U);b+=len(P)
        return [np.concatenate(q) for q in o]
def body(step=.13):
    m=M(); O=openings(); sl=lines(0,PER,step,[q for o in O for q in(o['s0'],o['s1'])]+list(_cum)); zl=lines(0,H,step,[q for o in O for q in(o['z0'],o['z1'])]+[.05,.1,.16,.22,2.3,2.38,2.46,2.53,2.58]); SS,ZZ=np.meshgrid(sl,zl); P,N=P3(SS,ZZ); h,w=SS.shape; sc,zc=(sl[1:]+sl[:-1])/2,(zl[1:]+zl[:-1])/2; keep=np.ones((h-1,w-1),bool)
    for o in O: keep[np.ix_((zc>o['z0'])&(zc<o['z1']),(sc>o['s0'])&(sc<o['s1']))]=False
    j,i=np.nonzero(keep); k=j*w+i; U=uvw(np.minimum(SS,PER-1e-6),ZZ)
    # a point on the border between two walls belongs to both pictures: give every quad its own corners there
    q=np.stack([k,k+1,k+w+1,k+w],1); Pq=P.reshape(-1,3)[q]; Nq=N.reshape(-1,3)[q]; mid=np.repeat(sc[i][:,None],4,1); sq=SS.ravel()[q]; zq=ZZ.ravel()[q]; Uq=uvw(mid+(sq-mid)*.999,zq); n=len(q); a=np.arange(n)*4
    m.add(Pq.reshape(-1,3),Nq.reshape(-1,3),np.concatenate([np.stack([a,a+1,a+2],1),np.stack([a,a+2,a+3],1)]),Uq.reshape(-1,2))
    for o in O:                                                              # the rounded corners of the openings
        c=rr(o,7)
        for q,(cs,cz) in enumerate(((o['s1'],o['z0']),(o['s1'],o['z1']),(o['s0'],o['z1']),(o['s0'],o['z0']))):
            f=np.concatenate([[[cs,cz]],c[q*7:q*7+7]]); p,nn=P3(f[:,0],f[:,1]); m.add(p,nn,[(0,i+1,i) for i in range(1,7)],uvw(f[:,0],f[:,1]))
    rings=[0,.25,.5,.75,.94,1.]; s_=sl[:-1]; x,y,_,_=loop(s_); n=len(s_); ii=prof(H); x,y=x*(1-ii/A_),y*(1-ii/B_)
    for up in(1,0):                                                          # roof and underside
        i0=0 if up else prof(0.)-prof(H); X=[];Zz=[]
        for t in rings: X.append(np.stack([x*t,y*t],1)); Zz.append(np.full(n,(H+.05*(1-t*t)) if up else 0.))
        X=np.concatenate(X); Zz=np.concatenate(Zz); R=T.D if up else T.E; u=np.stack([(R[0]+(X[:,0]/T.LX+.5)*R[2])/T.S,1-(R[1]+(.5-X[:,1]/T.LY*(1 if up else .85))*R[3])/T.S],1); I=[]
        for r in range(len(rings)-1):
            for i in range(n): a,b=r*n+i,r*n+(i+1)%n; I+=[(a,b+n,b),(a,a+n,b+n)] if up else [(a,b,b+n),(a,b+n,a+n)]
        m.add(np.c_[X,Zz],np.tile([0,0,1. if up else -1.],(len(X),1)),I if up is None else [t[::-1] if up else t[::-1] for t in I],u)
    return m.done()
def leaf(side,gap=0.,off=.035):
    "one half of the sliding door with its window, 3.5 cm in front of the wall; gap = slid open by that much"
    a,b,z0,z1=T.DOOR; w=(b-a)/2+.03; s0=S0(0. if side>0 else -w)+gap*side; s1=s0+w; o=dict(s0=s0+.11,s1=s1-.11,z0=T.WZ[0],z1=T.WZ[1],r=.10,k='win'); zz0,zz1=z0+.01,z1+.02; m=M(); sl=lines(s0,s1,.12,[o['s0'],o['s1']]); zl=lines(zz0,zz1,.12,[o['z0'],o['z1']]); SS,ZZ=np.meshgrid(sl,zl); P,N=P3(SS,ZZ,np.full(SS.shape,off)); h,w_=SS.shape; keep=np.ones((h-1,w_-1),bool); sc,zc=(sl[1:]+sl[:-1])/2,(zl[1:]+zl[:-1])/2; keep[np.ix_((zc>o['z0'])&(zc<o['z1']),(sc>o['s0'])&(sc<o['s1']))]=False; j,i=np.nonzero(keep); k=j*w_+i; back=-gap*side
    m.add(P.reshape(-1,3),N.reshape(-1,3),np.concatenate([np.stack([k,k+1,k+w_+1],1),np.stack([k,k+w_+1,k+w_],1)]),uvw(SS+back,ZZ).reshape(-1,2)); c=rr(o,7)
    for q,(cs,cz) in enumerate(((o['s1'],o['z0']),(o['s1'],o['z1']),(o['s0'],o['z1']),(o['s0'],o['z0']))): f=np.concatenate([[[cs,cz]],c[q*7:q*7+7]]); p,nn=P3(f[:,0],f[:,1],np.full(8,off)); m.add(p,nn,[(0,i+1,i) for i in range(1,7)],uvw(f[:,0]+back,f[:,1]))
    e=np.array([(s0,zz0),(s1,zz0),(s1,zz1),(s0,zz1),(s0,zz0)])                  # its edge
    for (sa,za),(sb,zb) in zip(e[:-1],e[1:]):
        ss=np.linspace(sa,sb,6); z_=np.linspace(za,zb,6); p1,n1=P3(ss,z_,np.full(6,off)); p0,_=P3(ss,z_,np.full(6,.0)); t=(p1[-1]-p1[0]); nn=np.cross(t,n1[0]); nn/=np.linalg.norm(nn); m.add(np.concatenate([p1,p0]),np.tile(nn,(12,1)),[q for i in range(5) for q in((i,i+6,i+7),(i,i+7,i+1))],np.concatenate([uvw(ss+back,z_)]*2))
    return m.done(),o,off
def pane(o,off=-.02):
    c=rr(o,7,.004); mid=np.array([[(o['s0']+o['s1'])/2,(o['z0']+o['z1'])/2]]); f=np.concatenate([mid,mid+(c-mid)*.62,c]); p,n=P3(f[:,0],f[:,1],np.full(len(f),off)); k=len(c); I=[]
    for i in range(k): j=(i+1)%k; I+=[(0,1+i,1+j),(1+i,1+k+i,1+k+j),(1+i,1+k+j,1+j)]
    u=(f-np.array([[o['s0'],o['z0']]])); d=np.concatenate([[1.],np.full(k,.62),np.zeros(k)]); return p,n,np.array(I),np.c_[u,d]        # u: metres from the corner, third: 1 in the middle, 0 at the rubber
def trims(K,O,door_open=False,off=0.):
    "rubber round the windows, bumper rail, roof gear"
    RB=(.028,.028,.03,.05)
    for o in O:
        if o['k']=='door': continue
        c=rr(o,5); c=np.concatenate([c,c[:1]]); p,_=P3(c[:,0],c[:,1],np.full(len(c),.012+o.get('off',0))); K.tube('paint',p,.030,RB,6,cap=False)
def gear(K,L,bent=False):  # hanger and running gear above the roof; L = height of the rope over the floor
    ST=(.20,.21,.20,.45); DK=(.05,.05,.055,.35)
    for x in(-1.5,1.5): K.box('paint',(x-.09,-1.1,H-.03),(x+.09,1.1,H+.13),ST,bev=.02,step=.8)
    K.box('paint',(-1.7,-.14,H+.10),(1.7,.14,H+.30),ST,bev=.02,step=.8); K.box('paint',(-.7,-.75,H+.02),(-.2,-.35,H+.2),DK,bev=.02)
    if bent: P=[(0,0,H+.2),(.05,.3,H+1.),(.35,.9,H+1.7),(1.1,1.4,H+2.05),(1.9,1.5,H+2.1)]; K.tube('paint',P,[.13,.12,.11,.10,.09],ST,8); return
    K.tube('paint',[(-.34,0,H+.25),(-.10,0,H+1.7),(0,0,L-.35)],[.10,.09,.09],ST,8); K.tube('paint',[(.34,0,H+.25),(.10,0,H+1.7),(0,0,L-.35)],[.10,.09,.09],ST,8)
    K.box('paint',(-.12,-1.25,L-.42),(.12,1.25,L-.12),ST,bev=.03,step=.8)
    for y in(-1.05,-.55,.55,1.05): K.cyl('paint',(-.09,y,L+.02),(.09,y,L+.02),.17,DK,14)
    for z in(H+.7,H+1.5,H+2.3): K.cyl('paint',(-.27+.1*(z-H-.7),0,z),(.27-.1*(z-H-.7),0,z),.03,ST,6)
def sign_disc():
    m=M(); n=48; a=np.arange(n)/n*2*np.pi; r=np.array([0,.25,.42,.485,.5]); y=np.array([0,0,0,-.006,.008]); R=T.SG; P=[];U=[]
    for q,yy in zip(r,y): P.append(np.stack([np.cos(a)*q,np.full(n,yy),np.sin(a)*q],1)); U.append(np.stack([(R[0]+(np.cos(a)*q*.985+.5)*R[2])/T.S,1-(R[1]+(.5-np.sin(a)*q*.985)*R[3])/T.S],1))
    P=np.concatenate(P);U=np.concatenate(U); I=[t for k in range(len(r)-1) for i in range(n) for t in((k*n+i,k*n+n+(i+1)%n,k*n+(i+1)%n),(k*n+i,k*n+n+i,k*n+n+(i+1)%n))]; m.add(P,np.tile([0,-1.,0],(len(P),1)),I,U)
    B=P.copy(); B[:,1]=.022; Ub=np.tile([(T.D[0]+300)/T.S,1-(T.D[1]+300)/T.S],(len(P),1))+P[:,[0,2]]*.1; m.add(B,np.tile([0,1.,0],(len(P),1)),[t[::-1] for t in I],Ub); e=P[-n:]; f=B[-n:]; m.add(np.concatenate([e,f]),np.tile(np.stack([np.cos(a),0*a,np.sin(a)],1),(2,1)),[t for i in range(n) for t in((i,i+n,(i+1)%n+n),(i,(i+1)%n+n,(i+1)%n))],np.concatenate([Ub[-n:]]*2)); return m.done()
def orient(P,N,I):         # triangles run the way their normals point
    t=P[I]; f=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); b=(f*N[I].mean(1)).sum(1)<0; I=I.copy(); I[b]=I[b][:,::-1]; return I
