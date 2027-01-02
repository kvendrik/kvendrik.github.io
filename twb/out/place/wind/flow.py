# how the wind runs round everything at the station, and the nets on which blown snow is drawn: assets/place/wind.bin + wind.json
import numpy as np,json,gzip;from scipy import ndimage as nd;from scipy.sparse import diags,csr_matrix,coo_matrix;from scipy.sparse.linalg import splu;from PIL import Image
O='/tmp/twb/';D=np.load(O+'out/place/wind/topmap.npz');T=.21;CX,CZ=np.cos(T),np.sin(T)
X0,Z0,ST=-96.,-318.,.35;NX,NZ=360,256   # map: 126 x 89.6 m
def down(a,f=np.mean):
    # cell means of the 0.1 m map at the cells of the .35 m map
    x=(X0+(np.arange(NX)+.5)*ST+110)/.1-.5;z=(Z0+(np.arange(NZ)+.5)*ST+320)/.1-.5;zz,xx=np.meshgrid(z,x,indexing='ij');return nd.map_coordinates(f(a),[zz,xx],order=1,mode='nearest')
g0,a0,b0=[np.where(D[k]<-200,np.nan,D[k]).astype(np.float64) for k in 'gab']
ind=nd.distance_transform_edt(np.isnan(g0),return_distances=False,return_indices=True);g0=g0[tuple(ind)];a0=np.fmax(np.nan_to_num(a0,nan=-999),g0);b0=np.fmax(np.nan_to_num(b0,nan=-999),g0)
a0[(a0-g0>3)&(nd.uniform_filter((a0-g0>.5).astype(float),9)<.35)]=-999;a0=np.fmax(a0,g0) # ropes do not count
a0o=nd.grey_opening(a0,(5,5));a0=np.where(a0-a0o>1.2,a0o,a0)
mx=lambda a:nd.maximum_filter(a,3);av=lambda a:nd.uniform_filter(a,3)
g,a,b=down(g0,av),down(a0,mx),down(b0,mx);a=np.fmax(a,g);b=np.fmax(b,g);h=a-g;print('h',np.percentile(h,[50,90,99]))
xs=X0+(np.arange(NX)+.5)*ST;zs=Z0+(np.arange(NZ)+.5)*ST;z,x=np.meshgrid(zs,xs,indexing='ij');s=x*CX+z*CZ;c=z*CX-x*CZ
at=lambda A,X,Z,o=1:nd.map_coordinates(A,[(Z-Z0)/ST-.5,(X-X0)/ST-.5],order=o,mode='nearest')
# shelter: how far something upwind stands above the line that sinks 1:7 behind it
L=np.zeros_like(g)
for da in(-.16,0,.16):
    cx,cz=np.cos(T+da),np.sin(T+da);l=np.zeros_like(g)
    for d in np.concatenate([np.arange(.35,8,.35),np.arange(8,70,.9)]): l=np.maximum(l,np.clip((at(np.minimum(a,g+1.9),x-cx*d,z-cz*d)-g-.10-d*.145)/1.1,0,1)) # behind a house gusts come down to the ground again after a dozen metres
    L+=l/3
L=nd.gaussian_filter(L,.8)
# flow: div(K grad p)=0 and its stream function
K=1/(1+(np.clip(h-.15,0,None)/.45)**2)*(1-.55*L)+.004
def solve(K,bc):
    n=NX*NZ;id=np.arange(n).reshape(NZ,NX);r,cc,v=[],[],[];dg=np.zeros(n)
    for A,B,k in((id[:,:-1],id[:,1:],2*K[:,:-1]*K[:,1:]/(K[:,:-1]+K[:,1:])),(id[:-1],id[1:],2*K[:-1]*K[1:]/(K[:-1]+K[1:]))):
        A,B,k=A.ravel(),B.ravel(),k.ravel();r+=[A,B];cc+=[B,A];v+=[-k,-k];np.add.at(dg,A,k);np.add.at(dg,B,k)
    edge=np.zeros((NZ,NX),bool);edge[[0,-1]]=1;edge[:,[0,-1]]=1;e=edge.ravel();r,cc,v=map(np.concatenate,(r,cc,v));keep=~e[r];r,cc,v=r[keep],cc[keep],v[keep];dg[e]=1
    M=coo_matrix((np.concatenate([v,dg]),(np.concatenate([r,np.arange(n)]),np.concatenate([cc,np.arange(n)]))),shape=(n,n)).tocsc();return splu(M).solve(np.where(e,bc.ravel(),0.)).reshape(NZ,NX)
p=solve(K,s);q=solve(1/K,c);gz,gx=np.gradient(p,ST);vx,vz=K*gx,K*gz;sp=np.hypot(vx,vz);print('speed',np.percentile(sp,[1,10,50,90,99]))
# time a flake needs (in metres of free wind): dT/dway = 1/speed, followed upwind for 45 m
TT=np.zeros_like(s);X,Z=x.copy(),z.copy();H=.35;way=0
for i in range(170):
    ux,uz=at(vx,X,Z),at(vz,X,Z);v=np.maximum(np.hypot(ux,uz),.45);k=np.hypot(ux,uz)+1e-6;TT+=H/v;X-=ux/k*H;Z-=uz/k*H
TT+=X*CX+Z*CZ;dT=TT-s;dT=nd.gaussian_filter(dT,1.6);dT-=np.median(dT);dT=9*np.tanh(dT/9);dC=nd.gaussian_filter(q-c,.6);print('dT',np.percentile(dT,[0,5,50,95,100]),'dC',np.percentile(dC,[0,5,50,95,100]))
# sun: is the air just above the ground in the light?
S=np.array(json.load(open(O+'assets/place/station2.json'))['view']['sun']);S/=np.linalg.norm(S);hv=np.hypot(S[0],S[2]);sun=np.ones_like(g)
for d in np.concatenate([np.arange(.3,10,.3),np.arange(10,110,.8)]): sun=np.minimum(sun,np.clip((g+.25+d*S[1]/hv-at(a,x+S[0]/hv*d,z+S[2]/hv*d))/(.1+.03*d)+.5,0,1))
free=np.clip(1-h/.6,0,1)
dl=lambda a,k,t:np.diff(np.round(a*k).astype(np.int32),axis=1,prepend=0).astype(t)   # fixed point, every row as steps from point to point: packs well
half=b''.join([dl(dT,40,np.int16).tobytes(),dl(dC,40,np.int16).tobytes(),dl(np.clip(1-L,0,1)*np.clip(sp,0,1.55),160,np.uint8).tobytes(),dl(sun,60,np.uint8).tobytes()])
# ---- nets
V=[];A=[];I=[]
def grid(m,step): # net over a mask m (cells of the map), step in cells; gives index of points
    zi,xi=np.arange(0,NZ,step),np.arange(0,NX,step);return zi,xi
def add(P,F,at4): n=sum(len(v) for v in V);V.append(P);A.append(at4);I.append(F+n)
def mesh(H,alpha,step,layers,kind):
    zi,xi=np.arange(1,NZ,step),np.arange(1,NX,step);ZI,XI=np.meshgrid(zi,xi,indexing='ij');ak=alpha[ZI,XI];hh=H[ZI,XI];px,pz=x[ZI,XI],z[ZI,XI];nr,nc=ZI.shape
    id=np.arange(nr*nc).reshape(nr,nc);f=np.concatenate([np.stack([id[:-1,:-1],id[1:,:-1],id[:-1,1:]],2).reshape(-1,3),np.stack([id[:-1,1:],id[1:,:-1],id[1:,1:]],2).reshape(-1,3)]);f=f[ak.ravel()[f].max(1)>.02]
    use=np.unique(f);re=np.full(nr*nc,-1);re[use]=np.arange(len(use))
    for l,(up,k) in enumerate(layers): lift=up(ZI,XI) if callable(up) else np.full(ZI.shape,up);P=np.stack([px,hh+lift,pz],2).reshape(-1,3)[use];add(P,re[f],np.stack([ak.ravel()[use]*k,np.full(len(use),l/max(1,len(layers)-1) if len(layers)>1 else 0.),np.full(len(use),kind),lift.ravel()[use]/3],1));print(kind,l,len(use),len(f))
def behind(H0,mask,sink,reach): # surface that leaves an edge with the wind and sinks slowly; gives its height and the way from the edge
    best=np.where(mask,H0,-999.);way=np.where(mask,0.,0.)
    for d in np.arange(.35,reach,.35):
        m=at(mask.astype(float),x-CX*d,z-CZ*d)>.5;hh=np.where(m,at(H0,x-CX*d,z-CZ*d)-sink(d),-999);u=hh>best;best=np.where(u,hh,best);way=np.where(u,d,way)
    return best,way
tall=nd.binary_dilation(nd.binary_opening(b-g>2.4,iterations=1),iterations=1)
# ground and low walls
low=np.where(tall,g,np.minimum(b,g+2.2));env=low.copy()
for d in np.arange(.35,14,.35): env=np.maximum(env,np.where(at(tall.astype(float),x-CX*d,z-CZ*d)>.3,-999,at(low,x-CX*d,z-CZ*d)-.05*d-.02*d*d)) # behind a wall or an edge it goes on through the air
for d in np.arange(.35,3,.35): env=np.maximum(env,at(low,x+CX*d,z+CZ*d)-.55*d)
env=np.where(tall,g,env);sm=nd.gaussian_filter(env,2.2);ground=np.maximum(sm,nd.gaussian_filter(nd.maximum_filter(g,5),1.8)) # smooth everywhere: a kink in the skin is a kink in every streak on it
e=env-g;al=np.clip(1-tall.astype(float),0,1);al=nd.gaussian_filter(nd.binary_erosion(al>.5,iterations=1).astype(float),1.);air=np.clip(e-.5,0,None);al*=np.exp(-air*.28)
bx=np.minimum.reduce([x-X0,X0+NX*ST-x,z-Z0,Z0+NZ*ST-z])/8;al*=np.clip(bx,0,1);al*=nd.gaussian_filter((g>-92).astype(float),4)
# what his eye cannot see of it is left out: behind the houses and below the near brow
eye=np.array([.03,.22,-.63]);seen=np.zeros_like(g,bool);dx,dz=x-eye[0],z-eye[2];R=np.hypot(dx,dz);P=ground+.5;vis=np.ones_like(g,bool)
for d in np.arange(.7,60,.35):
    f=1-d/R;hx=at(a,eye[0]+dx*f,eye[2]+dz*f);ins=(eye[2]+dz*f<Z0+NZ*ST-.5);line=eye[1]+(P-eye[1])*f;vis&=~(ins&(hx>line+.3))
vis=nd.binary_dilation(vis,iterations=5);al*=vis
Image.fromarray((np.stack([al,1-L,sun],2)*255).clip(0,255).astype(np.uint8)).resize((1080,768)).save(O+'out/place/wind/see_flow1.png')
def skin(H,alpha,step,layers,want): # the same as mesh, but with as few triangles as the form of the ground needs; never under the ground
    import fast_simplification as fs
    zi,xi=np.arange(1,NZ,step),np.arange(1,NX,step);ZI,XI=np.meshgrid(zi,xi,indexing='ij');ak=alpha[ZI,XI];nr,nc=ZI.shape;id=np.arange(nr*nc).reshape(nr,nc)
    f=np.concatenate([np.stack([id[:-1,:-1],id[1:,:-1],id[:-1,1:]],2).reshape(-1,3),np.stack([id[:-1,1:],id[1:,:-1],id[1:,1:]],2).reshape(-1,3)]);f=f[ak.ravel()[f].max(1)>.02];use=np.unique(f);re=np.full(nr*nc,-1);re[use]=np.arange(len(use));f=re[f]
    # the share counts as a third of a height, so that its edges keep their points
    P=np.stack([x[ZI,XI],H[ZI,XI]*1.6+ak*1.1,z[ZI,XI]],2).reshape(-1,3)[use];Q,F=fs.simplify(P.astype(np.float32),f.astype(np.int32),target_count=want,agg=9);X,Z=Q[:,0].astype(float),Q[:,2].astype(float);Y=at(H,X,Z);K_=at(alpha,X,Z)
    w=np.array([(i,j,6-i-j) for i in range(7) for j in range(7-i)])/6.
    for _ in range(4):
        short=at(H,w@X[F].T,w@Z[F].T)-w@Y[F].T-.03;need=np.clip(short,0,.8).max(0);up_=np.zeros(len(Y));[np.maximum.at(up_,F[:,c],need*.7) for c in range(3)];Y+=up_
    print('skin',len(f),'->',len(F),'under the ground',round(float((short>.05).mean()),4))
    for l,(up,k) in enumerate(layers): add(np.stack([X,Y+up,Z],1),F,np.stack([K_*k,np.full(len(X),float(l)),np.zeros(len(X)),np.full(len(X),up/3)],1))
skin(ground,al,3,[(.07,1.),(.30,.75)],4600)
# roofs: powder that runs over them and leaves their edges on the lee side, as clean strips: u along the edge, v with the wind. [from, to, height]
def strip(P,al,lift,ly=1.): # P [u,v,3]
    nu,nv=P.shape[:2];id=np.arange(nu*nv).reshape(nu,nv);f=np.concatenate([np.stack([id[:-1,:-1],id[1:,:-1],id[:-1,1:]],2).reshape(-1,3),np.stack([id[:-1,1:],id[1:,:-1],id[1:,1:]],2).reshape(-1,3)]);add(P.reshape(-1,3),f,np.stack([al.ravel(),np.full(nu*nv,ly),np.ones(nu*nv),np.clip(lift.ravel()/3,0,1)],1));return len(f)
way=np.array([-6,-3,-1,0,.7,1.8,3.4,5.6,8.2,11.5]);nt=0
for (x0,z0),(x1,z1),y,k in(((-35.2,-300.1),(-18.8,-281.8),-59.15,1.),((-18.8,-281.8),(-42.4,-260.5),-59.15,1.),((-19.8,-302.6),(-10.4,-292.),-69.4,1.),((-10.4,-292.),(-20,-283.4),-69.4,1.),((-27.9,-272.8),(-21.3,-265.7),-71.75,.9),((-21.3,-265.7),(-31,-256.9),-71.75,.9),((-1.2,-304.7),(3.2,-299.6),-74.3,.8),((3.2,-299.6),(-2.9,-294.1),-74.3,.8)):
    n=max(6,int(np.hypot(x1-x0,z1-z0)/2.1));U=np.linspace(0,1,n+1)[:,None];w=way[None];wob=.5*np.sin(U*n*1.9)+.3*np.sin(U*n*.83+2)
    on=np.clip(1+w/6,0,1);out=np.exp(-(np.clip(w,0,None)/6.5)**1.35)*(w<11);al=k*np.where(w<0,on**1.4,out)*np.ones_like(U);al*=np.clip(np.minimum(U,1-U)*n/1.5+.0,0,1)
    for l,(a0,a1,kk) in enumerate(((.05,.02,1.),(.10,.13,.8),(.16,.30,.5))):
        d=np.clip(w,0,None);lift=a0+a1*d+np.zeros_like(U);yy=y+lift-.05*d-.006*d*d+(.02*d*wob if l else 0)
        nt+=strip(np.stack([x0+(x1-x0)*U+CX*w,np.broadcast_to(yy,(n+1,len(way))),z0+(z1-z0)*U+CZ*w],2),al*kk,lift,l*.4)
# the low wall of the terrace: what runs over the snow there is thrown over it and sinks outside
way=np.array([-1.6,-.7,-.1,.7,1.9,3.6,5.8,10.5])
for (x0,z0),(x1,z1) in(((-12.1,-236.4),(3.6,-254.8)),((10.9,-267.4),(23.2,-285.2)),((23.2,-285.2),(16.9,-299.6)),((3.4,-255.2),(10.8,-267.2))):
    y=-77.72;n=max(6,int(np.hypot(x1-x0,z1-z0)/1.9));U=np.linspace(0,1,n+1)[:,None];w=way[None];wob=.5*np.sin(U*n*1.7)+.3*np.sin(U*n*.77+2);d=np.clip(w,0,None)
    al=np.where(w<0,np.clip(1+w/1.6,0,1),np.exp(-(d/5)**1.4)*(w<10))*np.ones_like(U)*np.clip(np.minimum(U,1-U)*n/1.5+.25,0,1)
    for l,(a0,a1,kk) in enumerate(((.04,.03,1.),(.12,.12,.8),(.22,.26,.5))):
        lift=a0+a1*d+np.zeros_like(U);yy=y+lift-.10*d-.014*d*d+np.where(w<0,w*.45,0)+(.03*d*wob if l else 0)
        sx,sz=x0+(x1-x0)*U+CX*w,z0+(z1-z0)*U+CZ*w;yy=np.broadcast_to(yy,sx.shape);over=np.where(w>.4,np.clip((yy-at(a,sx,sz))/.9,0,1),1.) # thins out where it comes near the drifts outside
        nt+=strip(np.stack([sx,yy,sz],2),al*kk*over,lift,l*.4)
print('roofs',nt)
# brows of the ground as he sees them: curtains that stand a little over the line, the snow runs along it
import sys;sys.path.insert(0,O+'out/place/light');from kit import parts,ras
q=parts()['ground'];gx0,gz0,gs,GW,GH=-130.,-430.,.4,800,520;ZB=np.zeros((GH,GW),np.float32);DD=np.full((GH,GW),-1,np.int32);ras(GW,GH,np.stack([(q['P'][:,0]-gx0)/gs,(q['P'][:,2]-gz0)/gs,q['P'][:,1]+300],1),q['I'],ZB,DD);GG=np.where(DD>=0,ZB-300,-400.)
A_=np.radians(np.arange(-20,24,.16));rows=[]
for A0 in A_:
    r=np.arange(225,420,.4);X,Z=eye[0]+r*np.sin(A0),eye[2]-r*np.cos(A0);ix,iz=((X-gx0)/gs).astype(int),((Z-gz0)/gs).astype(int);ok=(ix>=0)&(ix<GW)&(iz>=0)&(iz<GH);Y=np.where(ok,GG[iz.clip(0,GH-1),ix.clip(0,GW-1)],-400);e=(Y-eye[1])/r;k=np.argmax(e);rows.append((X[k],Y[k],Z[k],r[k],np.degrees(np.arctan(e[k]))))
R_=np.array(rows);print('brow',[(round(float(np.degrees(a)),1),round(float(v[3])),round(float(v[4]),1)) for a,v in list(zip(A_,R_))[::25]])
cut=[0]+[i+1 for i in range(len(R_)-1) if abs(R_[i+1,3]-R_[i,3])>9]+[len(R_)];nt=0
up=np.array([-.25,.05,.35,.8,1.5,2.6]);ual=np.array([0,1,.72,.42,.18,0])
for a0,a1 in zip(cut,cut[1:]):
    if a1-a0<8: continue
    L_=R_[a0:a1].copy();n=len(L_);rs=nd.gaussian_filter1d(nd.median_filter(L_[:,3],9),5);AA=A_[a0:a1];L_=np.stack([eye[0]+rs*np.sin(AA),eye[1]+rs*np.tan(np.radians(nd.uniform_filter1d(L_[:,4],3))),eye[2]-rs*np.cos(AA)],1);e=np.clip(np.minimum(np.arange(n),n-1-np.arange(n))/4,0,1)
    o_=np.unique(np.r_[np.arange(0,n,2),n-1]);L_=L_[o_];e=e[o_];n=len(o_)
    for off,kk in((0.,1.),(3.,.7)):
        P=np.stack([L_[:,0][:,None]+np.zeros(6),L_[:,1][:,None]+up*(1+off*.15),L_[:,2][:,None]-off+np.zeros(6)],2);nt+=strip(P,e[:,None]*ual*kk*.9,np.broadcast_to(np.clip(up,0,None),(n,6)))
print('brows',nt,len(cut)-1)
Image.fromarray((np.stack([(dT+9)/18,(dC+12)/24,sp/1.6],2)*255).clip(0,255).astype(np.uint8)).resize((1080,768)).save(O+'out/place/wind/see_flow3.png')
# ---- his own ledge: the same skin over the snow from two to nine metres round him (nearer than that it is WINDNEAR's), 8 cm a cell
far3=(V,A,I);V,A,I=[],[],[]
N_=np.load(O+'out/place/wind/ledge_near.npz');q_=.08;nx,nz=250,163;k4=4
fl=lambda a,f:f.reduceat(f.reduceat(a[:nz*k4,:nx*k4],np.arange(0,nz*k4,k4),0),np.arange(0,nx*k4,k4),1)
gn=N_['g'].copy();gn=np.where(np.isnan(gn),-9,gn);an=np.where(np.isnan(N_['a']),-9,N_['a']);gl=fl(gn,np.maximum);al_=np.maximum(fl(an,np.maximum),gl)
xl,zl=-10+(np.arange(nx)+.5)*q_,-10+(np.arange(nz)+.5)*q_;ZL,XL=np.meshgrid(zl,xl,indexing='ij');atl=lambda A,X,Z:nd.map_coordinates(A,[(Z+10)/q_-.5,(X+10)/q_-.5],order=1,mode='nearest')
Ll=np.zeros_like(gl)
for da in(-.2,0,.2):
    l=np.zeros_like(gl)
    for d in np.arange(.08,4,.08): l=np.maximum(l,np.clip((atl(al_,XL-np.cos(T+da)*d,ZL-np.sin(T+da)*d)-gl-.03-d*.16)/.25,0,1))
    Ll+=l/3
Ll=nd.gaussian_filter(Ll,2);el=gl.copy()
for d in np.arange(.08,2.4,.08): el=np.maximum(el,atl(gl,XL-CX*d,ZL-CZ*d)-.10*d-.06*d*d)
el=np.maximum(nd.gaussian_filter(el,2.5),nd.maximum_filter(gl,3)+.004);up_=el-gl
ku=(XL+2.2)/4.4;kv=(ZL+3.2)/3.7;theirs=np.clip(np.minimum(np.minimum(1,5*ku),5*(1-ku)),0,1)*np.clip(np.minimum(np.minimum(1,5*kv),5*(1-kv)),0,1)
bd=np.clip(np.minimum.reduce([XL+10,10-XL,ZL+10,3-ZL])/1.5,0,1);an_=(1-theirs)*bd*np.exp(-np.clip(up_-.10,0,None)*2.2)*(gl>-8);an_*=1-np.clip(nd.maximum_filter(nd.gaussian_filter((al_-gl>.05).astype(float),1.5),5)*1.6,0,.93);st_=4 # it goes round the rocks, not through them
ii,jj=np.arange(1,nz,st_),np.arange(1,nx,st_);II,JJ=np.meshgrid(ii,jj,indexing='ij')
for l,(lf,kk) in enumerate(((.018,1.),(.085,.7))):
    f=strip(np.stack([XL[II,JJ],el[II,JJ]+lf,ZL[II,JJ]],2),an_[II,JJ]*kk,np.zeros(II.shape));A[-1][:,1]=l;A[-1][:,2]=0;A[-1][:,3]=1-Ll[II,JJ].ravel()
    F_=I[-1];I[-1]=F_[(A[-1][:,0][F_-F_.min()].max(1)>.03)]
# and the brow of his ledge: a low curtain of blown snow on the line where he sees it end against the valley
ec=np.array([0,.8,0]);rows=[];A_=np.radians(np.arange(-64,76,1.1))
for a0 in A_:
    r=np.arange(3,13,.04);X,Z=r*np.sin(a0),-r*np.cos(a0);ix,iz=((X+10)/.02).astype(int),((Z+10)/.02).astype(int);ok=(ix>=0)&(ix<1000)&(iz>=0)&(iz<700);Y=np.where(ok,gn[iz.clip(0,699),ix.clip(0,999)],-9);e=(Y-ec[1])/r;k=np.argmax(np.where(Y>-8,e,-9));rows.append((X[k],Y[k],Z[k],r[k]))
R_=np.array(rows);cut=[0]+[i+1 for i in range(len(R_)-1) if abs(R_[i+1,3]-R_[i,3])>.9]+[len(R_)];up=np.array([-.10,.02,.08,.17,.30,.50]);ual=np.array([0,1,.66,.36,.15,0]);print('brow of the ledge',cut,R_[:,3].round(1)[::8])
for a0,a1 in zip(cut,cut[1:]):
    if a1-a0<5: continue
    L_=R_[a0:a1].copy();n=len(L_);e=np.clip(np.minimum(np.arange(n),n-1-np.arange(n))/3,0,1);sl=nd.uniform_filter1d((L_[:,1]-ec[1])/L_[:,3],3);rs=nd.gaussian_filter1d(nd.median_filter(L_[:,3],7),2.5)-.1;AA=A_[a0:a1];L_=np.stack([rs*np.sin(AA),ec[1]+rs*sl,-rs*np.cos(AA)],1)
    strip(np.stack([L_[:,0][:,None]+np.zeros(6),L_[:,1][:,None]+up,L_[:,2][:,None]+np.zeros(6)],2),e[:,None]*ual*.9,np.broadcast_to(np.clip(up,0,None),(n,6)))
print('ledge',sum(map(len,V)),sum(map(len,I)))
near3=(V,A,I)
Image.fromarray((np.stack([an_,1-Ll,np.clip(up_*3,0,1)],2)*255).clip(0,255).astype(np.uint8)).resize((1000,652)).save(O+'out/place/wind/see_flow4.png')
o=0;J=dict(map=dict(o=0,w=NX,h=NZ,x0=X0,z0=Z0,sx=NX*ST,sz=NZ*ST));blob=half
for nm,(V,A,I) in(('far',far3),('near',near3)):
    V,A,I=np.concatenate(V),np.concatenate(A),np.concatenate(I);use=np.unique(I);re=np.zeros(len(V),int);re[use]=np.arange(len(use));V,A,I=V[use],A[use],re[I];lo,hi=V.min(0),V.max(0);assert len(V)<65536
    pv=np.zeros((len(V),4),np.uint16);pv[:,:3]=np.round((V-lo)/(hi-lo)*65535);blob+=b'\0'*(-len(blob)%4);e=dict(n=len(V),p=[len(blob),len(V)*4],min=lo.tolist(),max=hi.tolist());blob+=pv.tobytes();e['k']=[len(blob),len(V)*4];blob+=(np.clip(A,0,1)*255+.5).astype(np.uint8).tobytes();e['i']=[len(blob),I.size];blob+=I.astype(np.uint16).tobytes();J[nm]=e;print(nm,'points',len(V),'triangles',len(I))
z=gzip.compress(blob,9);open(O+'assets/place/wind.bin','wb').write(z);json.dump(J,open(O+'assets/place/wind.json','w'));print('file',len(z))
