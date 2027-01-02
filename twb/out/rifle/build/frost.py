# Snow on the upper sides of the scope: a lumpy crust that sinks into the cloth where it thins out (no cut-out edges) and loose crumbs in clusters round it. Own nodes (frostScope, frostTurret), so it can be switched off.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from texlib import *
K=.3523; Y=lambda u:(1045-u)*K; ZS=(545-178)*K; rng=np.random.default_rng(5); TAU=2*np.pi; C=np.load(W+'/cloth.npz'); TILE=16.
unit=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
# ---- a tile of packed snow grains: colour and relief
n=512; pmm=n/TILE; H=np.zeros((n,n),F); hue=np.ones((n,n),F)
for i in range(6500):
    R=rng.choice([.16,.24,.36,.55],p=[.40,.32,.20,.08])*pmm*rng.uniform(.8,1.25); cx,cy=rng.uniform(0,n,2); q=int(R*1.3)+2; a,b=np.meshgrid(np.arange(-q,q+1)+int(cx),np.arange(-q,q+1)+int(cy)); dx,dy=a-cx,b-cy; t=rng.uniform(0,np.pi); ex=dx*np.cos(t)+dy*np.sin(t); ey=(-dx*np.sin(t)+dy*np.cos(t))*rng.uniform(1,1.5)
    z=np.sqrt(np.clip(1-(ex*ex+ey*ey)/R**2,0,1))*R/pmm+rng.uniform(0,.16); z=np.where(ex*ex+ey*ey<R*R,z,0); j,l=b%n,a%n; up=z>H[j,l]; H[j,l]=np.where(up,z,H[j,l]); hue[j,l]=np.where(up,rng.uniform(.93,1.0),hue[j,l])
gx,gy=(np.roll(H,-1,1)-np.roll(H,1,1))*pmm*.5,(np.roll(H,-1,0)-np.roll(H,1,0))*pmm*.5; N3=unit(np.dstack([-gx*.55,gy*.55,np.ones_like(H)])); save(N3*.5+.5,W+'/S_nrm.webp',82)
low=ss(.02,.34,H); col=hue[...,None]*(lin(np.array([188,202,222])/255.)*(1-low[...,None])+lin(np.array([246,248,250])/255.)*low[...,None]); save(srgb(col),W+'/S_base.webp',84)
# ---- crumbs
OV=np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],float); OF=np.array([(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)])
g_=(1+5**.5)/2; IV=unit(np.array([(-1,g_,0),(1,g_,0),(-1,-g_,0),(1,-g_,0),(0,-1,g_),(0,1,g_),(0,-1,-g_),(0,1,-g_),(g_,0,-1),(g_,0,1),(-g_,0,-1),(-g_,0,1)],float)); IF=np.array([(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)])
G={'frostScope':[[],[],[],[],[],0],'frostTurret':[[],[],[],[],[],0]}
def put(g,P,N_,U_,Cc,I): g[0].append(P); g[1].append(N_); g[2].append(U_); g[3].append(Cc); g[4].append(I+g[5]); g[5]+=len(P)
def patch(node,Pf,A,B,dens,lump,seed,crumbs=1.,big=1.,nz=.40):
    "Pf(a,b,h): the surface raised by h, in mm. dens(a,b,P): how much snow lies there, 0 none, 1 thick"
    a,b=np.meshgrid(A,B,indexing='ij'); P0=Pf(a,b,0*a); q=con(P0.reshape(-1,3)); no=lambda f,o,s:fbm(q,f,o,.6,seed*5+s).reshape(a.shape); l1,l2,l3=no(1/7.,3,0),no(1/2.3,3,1),no(1/1.0,2,2)
    d=dens(a,b,P0)+nz*(.40*l1+.20*l2); thick=np.clip(d-.44,-1,1.2); h=lump*(np.where(thick>0,thick**.75*1.9,thick*2.6)+(.34*l2+.24*l3)*ss(-.12,.30,thick)); h=np.maximum(h,-.7); P=Pf(a,b,h)
    fa,fb=np.gradient(P,axis=0),np.gradient(P,axis=1); nn=unit(np.cross(fa,fb)); ref=unit(Pf(a,b,h+1.)-P); s=np.sign((nn*ref).sum(-1,keepdims=True)+1e-9); nn=unit(nn*s*.8+ref*.2)
    m,k=a.shape; i=np.arange(m*k).reshape(m,k); i0,i1,i2,i3=i[:-1,:-1].ravel(),i[1:,:-1].ravel(),i[1:,1:].ravel(),i[:-1,1:].ravel(); t=np.concatenate([np.stack([i0,i1,i2],1),np.stack([i0,i2,i3],1)]); t=t[h.ravel()[t].max(1)>.01]
    if len(t):
        use=np.unique(t); mp=np.full(m*k,-1); mp[use]=np.arange(len(use)); v=np.clip(.90+.16*l2+.12*l3+.10*np.clip(thick,0,.5),.70,1.); ua,ub=(P0[...,0],P0[...,1]) if node=='frostTurret' else (a,b)
        put(G[node],P.reshape(-1,3)[use],nn.reshape(-1,3)[use],np.stack([ua.ravel()/TILE+seed*.137,ub.ravel()/TILE+seed*.291],1)[use],v.ravel()[use],mp[t])
    # crumbs: in clusters, most where the crust thins out, a few on top of it
    w=np.exp(-((d-.40)/.17)**2)*ss(-.35,.55,l1+.7*l3)+.22*(d>.55); w*=(d>.16); area=float(np.median(np.linalg.norm(fa,axis=-1)*np.linalg.norm(fb,axis=-1))); cnt=int(crumbs*w.sum()*area*.34)
    if w.sum()<=0: return
    for j in rng.choice(m*k,cnt,p=(w/w.sum()).ravel()):
        ja,jb=j//k,j%k; aa=a[ja,jb]+rng.uniform(-.7,.7)*(A[1]-A[0]); bb=b[ja,jb]+rng.uniform(-.7,.7)*(B[1]-B[0]); rs=big*min(.95,.125*np.exp(abs(rng.normal(0,.66)))); one=lambda x:np.array([[x]]); hh=max(0,h[ja,jb])
        p0=Pf(one(aa),one(bb),one(hh+rs*.42))[0,0]; up=unit(Pf(one(aa),one(bb),one(hh+rs+1.))[0,0]-p0); bv,bf=(IV,IF) if rs>.36 else (OV,OF); M=np.linalg.qr(rng.normal(size=(3,3)))[0]; e=(bv*rng.uniform(.72,1.22,(len(bv),1))*np.array([1,rng.uniform(.7,1.),rng.uniform(.6,1.)]))@M*rs
        put(G[node],p0+e,unit(unit(e)*.62+up*.38),np.array([rng.uniform(0,1),rng.uniform(0,1)])+e[:,:2]/TILE,np.clip(.93+.10*(e@up)/rs,.80,1.),bf)
def cyl(R): # a = along the scope from y0 backwards, b = arc from the top
    def f(a,b,h): y,r=R(a,b); t=b/np.median(r); q=r+h; return np.stack([q*np.sin(t),y,ZS+q*np.cos(t)],-1)
    return f
def updens(lo,hi,k,lean=.10): return lambda a,b,P:k*ss(lo,hi,((P[...,2]-ZS)-lean*P[...,0])/np.hypot(P[...,0],P[...,2]-ZS))
# wraps: on top of the real gauze
for si,(k,lo,cr) in enumerate(((.41,.45,3.4),(.43,.55,3.0),(.42,.55,3.0),(.43,.55,3.0),(.45,.35,3.8))):
    R,(y0,L,pad,px)=C[f'R{si}'],C[f's{si}']; rows,cols=R.shape
    def Rf(a,b,R=R,y0=y0,pad=pad,px=px):
        t=b/np.median(R); ph=(np.pi-t)%TAU; c=ph/TAU*cols; i=np.clip((a*px+pad)/4,0,rows-1.01); i0=i.astype(int); fi=i-i0; c0=c.astype(int)%cols; fc=c-np.floor(c); g=lambda i_,c_:R[i_,c_%cols]      # texture angle 0 is straight down, turning over +x
        return y0-a,(g(i0,c0)*(1-fc)+g(i0,c0+1)*fc)*(1-fi)+(g(i0+1,c0)*(1-fc)+g(i0+1,c0+1)*fc)*fi
    st=1.2 if si==4 else 2. if si==0 else 1.4; w=np.median(R)*1.10; patch('frostScope',cyl(Rf),np.arange(.4,L-.2,st),np.arange(-w,w+.1,st),updens(lo,.98,k),.80 if si==4 else .72,30+si*7,cr,1.,.80)
const=lambda y0,r:(lambda a,b:(y0-a,np.full_like(a,r)))
for u0,u1,r,k,lo,sd,cr in((31,69,30.95,.24,.70,81,3.4),(858,918,24.9,.18,.70,83,4.6),(924,946,23.85,.25,.70,85,3.2),(1089,1120,25.05,.26,.66,87,3.6)): patch('frostScope',cyl(const(Y(u0),r)),np.arange(.4,(u1-u0)*K-.2,1.3),np.arange(-r*.95,r*.95,1.3),updens(lo,1.,k),.42,sd,cr)
# saddle ball round the foot of the turret
def ball(a,b,h): y=Y(593)+a; q=np.clip(a/(62*K),-.99,.99); r=19.4+4.6*np.cos(np.arcsin(q))**.8+h; t=b/22.; return np.stack([r*np.sin(t),y,ZS+r*np.cos(t)],-1)
patch('frostScope',ball,np.arange(-22.5,23,1.4),np.arange(-24,24.1,1.4),lambda a,b,P:.46*ss(.55,.98,(P[...,2]-ZS)/24)*ss(19.5,21,np.hypot(P[...,0],P[...,1]-Y(593)))+.10*(a<0)-.08,.55,91,2.)
for u0,u1,sd in((416,476,93),(714,776,97)): # caps of the two rings
    top=lambda a,b,h,y0=Y(u0):np.stack([b,y0-a,ZS+h+21.05-np.maximum(np.abs(b)-10.4,0)*1.14],-1); patch('frostScope',top,np.arange(.8,(u1-u0)*K-.7,1.3),np.arange(-15,15.1,1.3),lambda a,b,P:.17*ss(14.,6.,np.abs(b))+.02,.50,sd,7.5)
# left knob and the turret top
patch('frostScope',lambda a,b,h:np.stack([-35.4-a,Y(593)+(19.2+h)*np.sin(b/19.2),(545-173)*K+(19.2+h)*np.cos(b/19.2)],-1),np.arange(.2,8.2,1.2),np.arange(-15,15.1,1.2),lambda a,b,P:.25*ss(13,2,np.abs(b)),.40,101,3.4,.9)
patch('frostTurret',lambda a,b,h:np.stack([a*np.cos(b),Y(593)+a*np.sin(b),ZS+49.05+h],-1),np.linspace(.3,17.6,15),np.linspace(0,TAU,64),lambda a,b,P:.50+.10*ss(6,16,a)-.26*ss(16.4,17.6,a),.34,103,5.0,.66,.46)
# heaps round the two feet of the bipod: for the scene to show once the rifle stands (clip footSnow). Flat ground lies at height 0 here, export.py puts them in place
G['snowFootL']=[[],[],[],[],[],0]; G['snowFootR']=[[],[],[],[],[],0]
for nme,sd in(('snowFootL',121),('snowFootR',127)):
    a,b=np.meshgrid(np.linspace(.5,46,34),np.linspace(0,TAU,61),indexing='ij'); x,y=a*np.cos(b),a*(1+.18*np.cos(b-1.9))*np.sin(b); q=con(np.stack([x,y,0*x],-1).reshape(-1,3)); no=lambda f,o,k:fbm(q,f,o,.55,sd+k).reshape(a.shape); l1,l2,l3=no(1/21.,3,0),no(1/7.,3,1),no(1/2.4,2,2)
    lump=ss(-.55,.65,l1+.5*l2); h=13.*lump*np.exp(-((a-17-3*l1)/8.)**2)+(3.2*l2+1.1*l3)*np.exp(-(a/30.)**2)-16.*ss(17,40,a+9.*l1+4.*l2)+2.5*np.exp(-(a/8.)**2); P=np.stack([x,y,h],-1); nn=unit(np.cross(np.gradient(P,axis=0),np.gradient(P,axis=1))); nn*=np.sign(nn[...,2:]+1e-9)
    m,k=a.shape; i=np.arange(m*k).reshape(m,k); i0,i1,i2,i3=i[:-1,:-1].ravel(),i[1:,:-1].ravel(),i[1:,1:].ravel(),i[:-1,1:].ravel(); put(G[nme],P.reshape(-1,3),nn.reshape(-1,3),np.stack([x.ravel()/TILE,y.ravel()/TILE],1)+sd,np.clip(.93+.05*l2+.03*l3-.16*np.exp(-(a/10.)**2),.7,1.).ravel(),np.concatenate([np.stack([i0,i1,i2],1),np.stack([i0,i2,i3],1)]))
    for z in range(70):
        r_,t_=rng.uniform(12,30),rng.uniform(0,TAU); rs=min(3.6,.7*np.exp(abs(rng.normal(0,.75)))); ia=int(np.argmin(np.abs(a[:,0]-r_))); ib=int(np.argmin(np.abs(b[0]-t_))); p0=P[ia,ib]+np.array([0,0,rs*.35]); M=np.linalg.qr(rng.normal(size=(3,3)))[0]; e=(IV*rng.uniform(.75,1.2,(12,1))*np.array([1,.85,.75]))@M*rs; put(G[nme],p0+e,unit(unit(e)*.6+np.array([0,0,.4])),rng.uniform(0,1,2)+e[:,:2]/TILE,np.clip(.92+.10*e[:,2]/rs,.78,1.),IF)
out={}
for nme,(p_,nn,uu,dd,ii,_) in G.items():
    P,Q,U,D_,I=np.concatenate(p_),np.concatenate(nn),np.concatenate(uu),np.concatenate(dd),np.concatenate(ii); f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); bad=(f*Q[I].mean(1)).sum(1)<0; I[bad]=I[bad][:,::-1]; Q=unit(Q)
    out[nme+'|V'],out[nme+'|N'],out[nme+'|U'],out[nme+'|A'],out[nme+'|I']=P.astype(F),Q.astype(F),U.astype(F),D_.astype(F),I; print(nme,len(I),'triangles',len(P),'points')
np.savez(W+'/frost.npz',**out)
