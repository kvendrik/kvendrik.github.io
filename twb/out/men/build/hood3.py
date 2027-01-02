"""The sewn hood (hood2.py) as pieces for men.py: outer cloth with its own picture (UV = the pattern), rolled brim, lining, cords; and the ski goggles that are pushed up on it, with their strap.
python hood3.py [seed] -> charts/hood3.npz (everything men.py needs) and a look at it"""
import sys,os,pickle,numpy as np,cv2
from hood2 import *;import ras
PX=1500.;SP_=.012
def noise2(h,w,cell,seed,o=4,p=.55):
    r=np.random.default_rng(seed);A=np.zeros((h,w),np.float32);k=1.
    for i in range(o):c=max(cell/2**i,1.);n=r.normal(size=(int(h/c)+3,int(w/c)+3)).astype(np.float32);A+=k*cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC);k*=p
    return A/A.std()
def layout(L):
    D=CROWN[-1][0]+.0;w=2*D+3*SP_;g=.050;h=2*g+.425+3*SP_;return dict(D=D,g=g,w=max(w,L+2*SP_),h=h)
def uvof(U,pc,Y,L):
    x=np.where(pc==0,SP_+U[:,0],np.where(pc==1,2*SP_+2*Y['D']-U[:,0],SP_+U[:,1]));y=np.where(pc<2,2*Y['g']+2*SP_+.425-U[:,1],SP_+Y['g']+U[:,0]);return np.stack([x/Y['w'],y/Y['h']],-1)
def rast(UV,T,vals,W,H):
    """corner values -> picture, spread over the border"""
    X=UV[:,0]*W-.5;Yy=UV[:,1]*H-.5;zb=np.full((H,W),-1e9);ib=np.full((H,W),-1);b1=np.zeros((H,W));b2=np.zeros((H,W));ras._z(X,Yy,np.zeros(len(X)),T.astype(np.int64),W,H,zb,ib,b1,b2,0);M=ib>=0;t=T[ib[M]];a,b=b1[M][:,None],b2[M][:,None];O=[]
    from scipy.ndimage import distance_transform_edt as edt
    i=edt(~M,return_distances=False,return_indices=True)
    for v in vals:v=v.reshape(len(v),-1);o=np.zeros((H,W,v.shape[1]),np.float32);o[M]=v[t[:,0]]*(1-a-b)+v[t[:,1]]*a+v[t[:,2]]*b;O.append(o[i[0],i[1]])
    return M,O
def ease(P,T,n=3,k=.5,keep=None):
    E=edges(T);d=np.bincount(E.ravel(),minlength=len(P))[:,None]
    for _ in range(n):
        S=np.zeros_like(P)
        for c in range(3):S[:,c]=np.bincount(E[:,0],P[E[:,1],c],len(P))+np.bincount(E[:,1],P[E[:,0],c],len(P))
        Q=P+(S/np.maximum(d,1)-P)*k;P=Q if keep is None else np.where(keep[:,None],P,Q)
    return P
def cloth(r,kind,seed,frost=.6,snap=True):
    """mesh + picture of the outer side. kind 'a' plain, 'b' with the strap of the goggles"""
    from mesh import simple
    J,T,pc,U,TS=(r[k] for k in('J','T','pc','U','TS'));L=r['L'];Y=layout(L);UV=uvof(U,pc,Y,L);W,H=int(Y['w']*PX),int(Y['h']*PX);out={}
    rimv=np.zeros(len(r['a']),bool);rimv[r['rim']]=1;X={k:ease(r[k],TS,3,.5,rimv) for k in 'ab'}
    for k in 'ab':X[k][r['rim']]=(lambda R:np.r_[R[:1],(R[:-2]+2*R[1:-1]+R[2:])/4,R[-1:]])(X[k][r['rim']])
    N={k:vn(X[k],TS) for k in 'ab'};P=X[kind];E=edges(TS);dg=np.bincount(E.ravel(),minlength=len(P));lap=np.zeros_like(P)
    for c in range(3):lap[:,c]=np.bincount(E[:,0],P[E[:,1],c]-P[E[:,0],c],len(P))+np.bincount(E[:,1],P[E[:,0],c]-P[E[:,1],c],len(P))
    cu=-(lap/dg[:,None]*N[kind]).sum(1)/.0042**2*4;cu=ease(cu[:,None].repeat(3,1),TS,2)[:,0]   # + ridge, - hollow (1/m)
    d=dict(P=P[J],N=N[kind][J],U=UV,F=T,B0=X['a'][J]);o='b' if kind=='a' else 'a';d['Q']=X[o][J]-P[J];d['QN']=N[o][J]-N[kind][J]
    M,(nh,cv,uu,pp)=rast(UV,T,[d['N'],cu[J],np.c_[r['ds'],r['df'],r['db']],np.c_[U,pc]],W,H);nh=nrm(cv2.GaussianBlur(nh,(0,0),1.6));ds,df,db=(uu[...,k] for k in range(3));cv=cv2.GaussianBlur(cv[...,0],(0,0),1.5)
    # way along seams and along the brim for the stitches
    ts=np.zeros((H,W),np.float32);hs=np.zeros((H,W),np.float32);yy,xx=np.mgrid[0:H,0:W];xm=(xx+.5)/PX;ym=(yy+.5)/PX;top=ym>2*Y['g']+1.5*SP_;left=xm<1.5*SP_+Y['D'];a=np.where(left,xm-SP_,2*SP_+2*Y['D']-xm);b=2*Y['g']+2*SP_+.425-ym;cr,_=smooth(CROWN,.001);fr,_=smooth(FRONT,.001);q=np.stack([a,b],-1)
    ts=np.where(top,cKDTree(cr).query(q)[1]*.001,xm-SP_);hs=np.where(top,cKDTree(fr).query(q)[1]*.001,.40+np.where(ym<SP_+Y['g'],0,.05)+(ym-SP_-Y['g']));gus=~top
    # relief in metres: felled seam, stitches, hem with two rows, horizontal seam at the height of the ears, weave
    rng=np.random.default_rng(seed);h=np.zeros((H,W),np.float32);stitch=np.zeros((H,W),np.float32);groove=np.zeros((H,W),np.float32)
    def row(dist,s,w=.0009,p=.0042,depth=.0005):
        nonlocal h
        on=((s/p)%1<.72);g=np.exp(-(dist/w)**2);h-=depth*g;h+=depth*1.5*np.exp(-(dist/(w*.62))**2)*on;stitch[:]=np.maximum(stitch,np.exp(-(dist/(w*.7))**2)*on);groove[:]=np.maximum(groove,g*.8)
    wob=noise2(H,W,30,seed+3,3)*.0004
    h+=.0011*sm((.0095-ds)/.0012)*gus;h-=.0010*np.exp(-(ds/.0010)**2);groove=np.maximum(groove,np.exp(-(ds/.0012)**2));row(ds-.0022+wob*.5,ts);row(ds-.0078+wob,ts+.002)
    row(np.where(top,ds,9)-.0025+wob*.5,ts)
    h+=.0014*sm((.0150-df)/.0014);row(df-.0135+wob,hs);row(df-.0028+wob,hs+.001);k_=.262;band=np.where(top,b-k_,9.);tb=np.where(gus,ts-L*.565,9.)
    h+=.0008*sm((.006-np.abs(band-.006))/.001);row(band-.0005+wob,a);row(band-.0115+wob,a+.002);h+=.0009*sm((.0125-np.abs(tb))/.001);row(tb-.0112+wob,ym);row(tb+.0112+wob,ym)
    pk=noise2(H,W,16,seed+4,2);near=np.maximum(np.maximum(np.exp(-(np.maximum(ds-.004,0)/.012)**2),np.exp(-((df-.017)/.010)**2)*.8),np.exp(-((band-.006)/.016)**2)*.5);h+=cv2.GaussianBlur(pk,(0,0),2.2)*.00042*near     # cloth pulled together by the thread
    h+=noise2(H,W,60,seed+5,4,.6)*.00010+noise2(H,W,7,seed+6,2)*.00003;wv=.00003*(np.sin(xm*2*np.pi/.0021)+np.sin(ym*2*np.pi/.0021)+rng.normal(size=(H,W)).astype(np.float32)*.8);h+=wv
    # eyelet and press studs
    st=np.zeros((H,W,3),np.float32);sm_=np.zeros((H,W),np.float32)
    def disc(x0,y0,r0,r1,col,up):
        nonlocal h
        for si in(0,1):
            X0=SP_+x0 if si==0 else 2*SP_+2*Y['D']-x0;Y0=2*Y['g']+2*SP_+.425-y0;r=np.hypot(xm-X0,ym-Y0);k=sm((r1-r)/.0006)*(sm((r-r0)/.0006) if r0 else 1);h=h+up*k*(1-(r/r1)**2*.4);sm_[:]=np.maximum(sm_,k);st[:]=st*(1-k[...,None])+np.array(col)*k[...,None]
            if r0:k=sm((r0-r)/.0005);st[:]=st*(1-k[...,None])+np.array([.02,.018,.015])*k[...,None];sm_[:]=np.maximum(sm_,k)
    i=int(np.argmin(abs(fr[:,1]-.150)));eye=fr[i]+[.0085,0];disc(*eye,.0022,.0046,(.13,.12,.10),.0012)
    if snap:disc(.020,.030,0,.0056,(.15,.135,.115),.0016);disc(.034,.085,0,.0056,(.15,.135,.115),.0016)
    # zip along the flap: tape and teeth
    zp=(hs<.118)&top;tee=((hs/.0030)%1<.55);zk=sm((.0060-df)/.0004)*zp;tk=sm((.0022-np.abs(df-.0030))/.0003)*zp
    gx=-np.gradient(h,axis=1)*PX;gy=np.gradient(h,axis=0)*PX   # y up
    # colour: the photographed canvas of the coat, dirt in hollows and on edges, light on ridges
    ref=pickle.load(open(W_+'hoodref.pkl','rb'));tc=ref['torso'].C;th,tw=tc.shape[:2];pt=tc[int(th*.18):int(th*.60),int(tw*.02):int(tw*.30)].astype(np.float32);pt=pt/cv2.GaussianBlur(pt,(0,0),30);pt=cv2.resize(pt,None,fx=PX/971,fy=PX/971,interpolation=cv2.INTER_CUBIC);R=np.concatenate([np.concatenate([pt,pt[:,::-1]],1),np.concatenate([pt[::-1],pt[::-1,::-1]],1)]);R=np.tile(R,(H//R.shape[0]+1,W//R.shape[1]+1,1))[:H,:W]
    base=np.array([.725,.708,.662],np.float32);C=base*np.clip(R,.7,1.25)**.8;n1=noise2(H,W,150,seed+7,5,.6);n2=noise2(H,W,60,seed+8,4,.65);C*=(1+.030*n1+.018*n2)[...,None]
    hol=np.tanh(np.clip(-cv-4,0,None)/70);rid=np.tanh(np.clip(cv-3,0,None)/80);dirt=np.clip(.42*hol*(.7+.3*np.clip(n2,-1,1))+.26*sm((n2-.4)/1.4)*sm((n1+.2)/1.2)+.50*np.exp(-(df/.010)**2)*(.55+.45*sm((n2+.6)/1.2))+.42*groove+.25*np.exp(-(np.maximum(ds-.003,0)/.006)**2)*sm((n2+.5)/1.)+.35*sm((.07-db)/.07)*sm((n1+.7)/1.),0,1)[...,None]
    C=C*(1-dirt)+C*np.array([.70,.635,.54])*dirt;C*=(1+.07*rid)[...,None];C*=(1-.10*np.clip(-wv/.00006,-.6,1))[...,None];C=C*(1-stitch[...,None]*.55)+np.array([.60,.56,.47])*stitch[...,None]*.55
    # frost where breath and snow settle: on the brim, the seams, the top
    if frost:
        fine=noise2(H,W,5,seed+11,2,.8);big=noise2(H,W,45,seed+12,3);up=cv2.GaussianBlur(nh[...,1],(0,0),4);k=np.clip(np.exp(-(df/.012)**2)*.95+.55*sm((up-.55)/.4)+.45*np.exp(-(ds/.006)**2)*sm((up-.2)/.5),0,1.2)*(hs>.13);fz=sm((fine*.55+big*.8+2.1*k-2.15)/.9)*frost;C=C*(1-fz[...,None])+np.array([.93,.945,.965])*fz[...,None];gx+=-np.gradient(cv2.GaussianBlur(fz,(0,0),.8),axis=1)*.8;gy+=np.gradient(cv2.GaussianBlur(fz,(0,0),.8),axis=0)*.8
    else:fz=np.zeros((H,W),np.float32)
    zc=np.where(tee,1.,.25)[...,None]*np.array([.36,.30,.20]);C=C*(1-zk[...,None])+np.array([.17,.165,.13])*zk[...,None];C=C*(1-tk[...,None])+zc*tk[...,None];gx+=tk*np.gradient(tee.astype(np.float32),axis=1)*1.2;gy-=tk*np.gradient(tee.astype(np.float32),axis=0)*1.2;C=C*(1-sm_[...,None])+st*sm_[...,None]
    rough=np.clip(.90+.04*n2-.03*rid+.05*fz,.5,1);rough=rough*(1-sm_)+.42*sm_;rough=rough*(1-tk)+.45*tk;ao=np.clip(1-.50*hol-.30*groove,.35,1)
    # fewer triangles, then the fine net goes into the normal map of the coarse one
    lo=simple(dict(d),r.get('want',6200),.02,(.12,.12,.12,.02,.02));Tq=lo['F'];p=lo['P'];uv=lo['U']*[Y['w'],Y['h']];e1,e2=p[Tq[:,1]]-p[Tq[:,0]],p[Tq[:,2]]-p[Tq[:,0]];d1,d2=uv[Tq[:,1]]-uv[Tq[:,0]],uv[Tq[:,2]]-uv[Tq[:,0]];de=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1];de=np.where(abs(de)<1e-12,1e-12,de);tg=(e1*d2[:,1:]-e2*d1[:,1:])/de[:,None];X_=np.full((H,W),-1);zb=np.full((H,W),-1e9);b1=np.zeros((H,W));b2=np.zeros((H,W));ras._z(lo['U'][:,0]*W-.5,lo['U'][:,1]*H-.5,np.zeros(len(p)),Tq.astype(np.int64),W,H,zb,X_,b1,b2,0);M2=X_>=0;t=Tq[X_[M2]];a_,b_=b1[M2][:,None],b2[M2][:,None];nl=nrm(lo['N'][t[:,0]]*(1-a_-b_)+lo['N'][t[:,1]]*a_+lo['N'][t[:,2]]*b_);tl=nrm(tg)[X_[M2]];tl=nrm(tl-nl*(tl*nl).sum(1,keepdims=True));bl=np.cross(nl,tl)   # up in the picture
    n=np.zeros((H,W,3),np.float32);n[...,2]=1;q=nh[M2];z=np.maximum((q*nl).sum(1),.35);n[M2]=np.stack([(q*tl).sum(1)/z,(q*bl).sum(1)/z,np.ones(len(z))],-1);n[...,0]+=gx;n[...,1]+=gy;n=nrm(n)
    print('hood',kind,len(p),'points',len(Tq),'triangles, picture',(H,W));lo['eye']=eye
    return lo,dict(C=np.clip(C,0,1).astype(np.float32),nm=n.astype(np.float32),orm=np.stack([ao,rough,np.zeros_like(ao)],-1).astype(np.float32)),X,N,Y
def brim(r,X,N,Y,k,o,thick=.0065,seg=3,every=1):
    """rolled edge from the outer cloth to the lining"""
    i=r['rim'];sel=np.r_[np.arange(0,len(i)-1,every),len(i)-1];P,Q=X[k][i],X[o][i];n=N[k][i];t=nrm(np.gradient(P,axis=0));side=nrm(np.cross(n,t));cen=X[k].mean(0);inn=(X[k][r['rim']]*0);
    # outwards over the edge = away from the cloth
    nb_=np.array([0.]);E=edges(r['TS']);m=np.zeros_like(P);ix={v:j for j,v in enumerate(i)};c=np.zeros(len(i))
    for a,b in E:
        if a in ix and b not in ix:m[ix[a]]+=X[k][b];c[ix[a]]+=1
        if b in ix and a not in ix:m[ix[b]]+=X[k][a];c[ix[b]]+=1
    out=nrm(P-m/np.maximum(c,1)[:,None]);out=nrm(out-n*(out*n).sum(1,keepdims=True));out=nrm(cv2.GaussianBlur(out.astype(np.float32),(1,9),0));P,Q,n,out,i=P[sel],Q[sel],n[sel],out[sel],i[sel];A=np.linspace(0,np.pi,seg+2);h=thick/2;rows=[];nn=[]
    for a in A:rows.append(P-n*h*(1-np.cos(a))+out*h*1.15*np.sin(a));nn.append(n*np.cos(a)+out*np.sin(a))
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];R=len(rows);m_=len(P);tex=[]
    for j in range(R):
        # along the hem of the side piece in the picture
        l=np.linspace(0,1,m_);h_=np.where(l<.5,l,1-l)*2;f,_=smooth(FRONT,.001);q=np.stack([np.interp(h_,np.linspace(0,1,len(f)),f[:,c]) for c in(0,1)],-1)+[.0010+.0035*j/R,0];tex.append(uvof(q,np.zeros(m_,int),Y,r['L']))
    F=np.arange(R*m_).reshape(R,m_);F=np.concatenate([np.stack([F[:-1,:-1],F[1:,:-1],F[1:,1:]],-1).reshape(-1,3),np.stack([F[:-1,:-1],F[1:,1:],F[:-1,1:]],-1).reshape(-1,3)]);P2=np.concatenate(rows);N2=nrm(np.concatenate(nn));g=np.cross(P2[F[:,1]]-P2[F[:,0]],P2[F[:,2]]-P2[F[:,0]]);bad=(g*N2[F[:,0]]).sum(1)<0;F[bad]=F[bad][:,::-1];D=Q-P
    # leave out the join of the two flaps in the picture (one long step in u)
    d=dict(P=P2,N=N2,U=np.concatenate(tex),F=F,B0=np.tile(X['a'][i],(R,1)),Q=np.tile(D,(R,1)),QN=np.zeros_like(P2),vc=np.repeat(np.linspace(1,.72,R),m_)[:,None]*np.ones(3));u=d['U'][F][:,:,0];d['F']=F[np.ptp(u,axis=1)<.1];return d
def lining(r,X,N,k,o,off=.0065,n=1000):
    from mesh import simple
    J=np.arange(len(X['a']));Pi=X[k]-N[k]*off;d=dict(P=Pi,N=-N[k],U=np.zeros((len(Pi),2)),F=r['TS'][:,::-1],B0=X['a'],Q=X[o]-X[k],QN=np.zeros_like(Pi));up=r['db'];dd=np.full(len(Pi),9.);np.minimum.at(dd,r['J'],r['df']);d['vc']=(.55-.33*sm(dd/.035))[:,None]*np.array([.80,.79,.66])
    d=simple(d,n,.05,(.05,.05,.05,.0,.0));b=d['B0'];an=np.arctan2(b[:,0],b[:,2]+.02);d['U']=np.stack([.5+an/np.pi*.45,np.clip((b[:,1]-1.45)/.40,.02,.98)],-1);return d
def tube(C,rad,vc,n=6):
    C=np.asarray(C,float);t=nrm(np.gradient(C,axis=0));u=nrm(np.cross(t,[0,0,1.]));w=np.cross(t,u);th=np.arange(n+1)/n*2*np.pi;rad=np.broadcast_to(rad,len(C));P=(C[:,None]+rad[:,None,None]*(np.cos(th)[None,:,None]*u[:,None]+np.sin(th)[None,:,None]*w[:,None])).reshape(-1,3);N=(np.cos(th)[None,:,None]*u[:,None]+np.sin(th)[None,:,None]*w[:,None]).reshape(-1,3);i=np.arange(len(P)).reshape(len(C),n+1);F=np.concatenate([np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)]);g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);b=(g*N[F[:,0]]).sum(1)<0;F[b]=F[b][:,::-1];return dict(P=P,N=N,F=F,U=np.full((len(P),2),.5),vc=np.ones((len(P),3))*vc,B0=P.copy())
# ---- goggles pushed up on the hood
OUTL=[(0,.0400),(.030,.0412),(.058,.0402),(.076,.0335),(.0858,.016),(.0868,-.006),(.0815,-.027),(.066,-.0400),(.049,-.0425),(.035,-.0375),(.022,-.0245),(.010,-.0135),(0,-.0105)]
def closed(K,n):
    from scipy.interpolate import splprep,splev
    A=np.array(K)*[1,.94];A=np.r_[A,(A[1:-1]*[-1,1])[::-1]];A=np.r_[A,A[:1]];t,_=splprep(A.T,s=2e-6,per=1);P=np.stack(splev(np.linspace(0,1,2000),t),-1);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];return np.stack([np.interp(np.linspace(0,l[-1],n+1),l,P[:,k]) for k in(0,1)],-1)
class Base:
    """smooth surface over the hood where the foam of the goggles rests: r(phi,psi) from a point inside the head"""
    def __init__(s,X,TS,C0=(0,1.788,-.012),el=3.5,R=.150):
        from embreex import rtcore_scene as rs;from embreex.mesh_construction import TriangleMesh
        s.C=np.array(C0);s.el=np.radians(el);s.R=R;sc=rs.EmbreeScene();TriangleMesh(sc,X[TS].astype(np.float32));a,b=np.meshgrid(np.linspace(-.72,.72,61),np.linspace(-.34,.34,31));D=s.dir(a,b).reshape(-1,3);o=np.tile(s.C+0.,(len(D),1));far=o+D*.4
        t=sc.run(far.astype(np.float32),(-D).astype(np.float32),query='DISTANCE');r=.4-t;ok=(t<.4)&(r>.05);a,b=a.ravel(),b.ravel();s.f=lambda a,b:np.stack([np.ones_like(a),a*a,a**4,b,b*b,a*a*b],-1);w=ok*1.
        for _ in range(12):c=np.linalg.lstsq(s.f(a,b)*w[:,None],np.where(ok,r,0)*w,rcond=None)[0];e=np.where(ok,r-s.f(a,b)@c,0);w=ok*np.where(e>0,1.,.25)   # rests on the highest folds
        s.c=c;s.R=float(c[0])+.012;print('goggles rest: rms %.4f highest %.4f'%(np.sqrt((e[ok]**2).mean()),e[ok].max()))
    def dir(s,a,b):b=b+s.el;return np.stack([np.sin(a)*np.cos(b),np.sin(b),np.cos(a)*np.cos(b)],-1)
    def at(s,u,v,h):
        a=np.asarray(u)/s.R;b=np.asarray(v)/s.R;r=s.f(a,b)@s.c;return s.C+s.dir(a,b)*(r+h)[...,None]
def goggles(X,TS,n=68):
    B=Base(X,TS);O=closed([(x*.945,-.003+y*.875+.004*min(1,abs(x)/.05)*(1 if y>.02 else 0)) for x,y in OUTL],n);O[-1]=O[0];t=nrm(np.roll(O[:-1],-1,0)-np.roll(O[:-1],1,0));t=np.r_[t,t[:1]];inn=np.stack([t[:,1],-t[:,0]],-1);inn=inn if (inn[0]@[0,-1.])>0 else -inn
    # profile: way inwards, height over the hood, shade, roughness row
    pr=[(.0045,-.003,.10),(.0010,.000,.16),(.0004,.0045,.20),(.0014,.0085,.18),(.0002,.0092,.80),(-.0014,.0115,1.),(-.0012,.0190,1.),(.0000,.0230,1.05),(.0026,.0252,1.1),(.0068,.0256,1.08),(.0090,.0246,.95),(.0096,.0222,.55),(.0096,.0210,.40)]
    # nose arch and brow are a little deeper than the sides
    P=[];U=[];V=[];l=np.linspace(0,1,n+1);dome=lambda o:.0035*(1-(o[:,0]/.086)**2)
    for k,(i,h,c) in enumerate(pr):o=O+inn*i;P.append(B.at(o[:,0],o[:,1],h+dome(o)*(h>.009)));U.append(np.stack([l,np.full(n+1,.02+.46*k/(len(pr)-1))],-1));V.append(np.full((n+1,3),c))
    R=len(pr);P=np.array(P);du=np.gradient(P,axis=1);du[:,0]=du[:,-1]=P[:,1]-P[:,-2];dv=np.gradient(P,axis=0);N=nrm(np.cross(du,dv));c_=B.at(np.zeros(1),np.zeros(1),np.array([.012]))[0]
    if (N[5]*(P[5]-c_)).sum()<0:N=-N
    i=np.arange(R*(n+1)).reshape(R,n+1);F=np.concatenate([np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)]);fr=dict(P=P.reshape(-1,3),N=N.reshape(-1,3),F=F,U=np.concatenate(U),vc=np.concatenate(V));g=np.cross(fr['P'][F[:,1]]-fr['P'][F[:,0]],fr['P'][F[:,2]]-fr['P'][F[:,0]]);b=(g*fr['N'][F[:,0]]).sum(1)<0;F[b]=F[b][:,::-1]
    # lens: a net of rings towards the middle line
    o=O[:-1]+inn[:-1]*.0092;Q=[];cx=np.clip(o[:,0],-.058,.058);cy=np.interp(abs(cx),[0,.03,.058],[.013,.006,.000]);cc=np.stack([cx,cy],-1)
    for k in np.linspace(0,1,6):Q.append(o*(1-k)+cc*k)
    Q=np.array(Q);m=len(o);p=Q.reshape(-1,2);P2=B.at(p[:,0],p[:,1],.0212+dome(p)+.0030*np.repeat(np.linspace(0,1,6)**.5,m));e=1e-3;A=B.at(p[:,0]+e,p[:,1],.021+dome(p+[e,0]))-B.at(p[:,0]-e,p[:,1],.021+dome(p-[e,0]));C=B.at(p[:,0],p[:,1]+e,.021+dome(p+[0,e]))-B.at(p[:,0],p[:,1]-e,.021+dome(p-[0,e]));N2=nrm(np.cross(A,C));i=np.arange(6*m).reshape(6,m);j=np.roll(i,-1,1);F=np.concatenate([np.stack([i[:-1],i[1:],j[1:]],-1).reshape(-1,3),np.stack([i[:-1],j[1:],j[:-1]],-1).reshape(-1,3)]);g=np.cross(P2[F[:,1]]-P2[F[:,0]],P2[F[:,2]]-P2[F[:,0]]);b=(g*N2[F[:,0]]).sum(1)<0;F[b]=F[b][:,::-1];F=F[np.linalg.norm(g,axis=1)>1e-9]
    le=dict(P=P2,N=N2,F=F,U=np.stack([.02+.46*(p[:,0]/.172+.5),.98-.44*((p[:,1]+.04)/.082)],-1),vc=np.ones((len(P2),3)));return fr,le,B
def strap(r,B,X,wid=.0165,n=72):
    """elastic band: from the sides of the frame round the hood; lies on the cloth"""
    from embreex import rtcore_scene as rs;from embreex.mesh_construction import TriangleMesh
    sc=rs.EmbreeScene();TriangleMesh(sc,X[r['TS']].astype(np.float32));ang,R,_=r['R'];th=np.linspace(np.radians(50),np.radians(310),n);U_=[];rows=[-1,-.55,0,.55,1];P=np.zeros((len(rows),n,3));d3=lambda a:np.stack([np.sin(a),-np.cos(a)*SP[2],np.cos(a)*SP[1]],-1);side=lambda s,v:B.at(np.array([s*.0835]),np.array([v]),np.array([.0125]))[0]
    for i,w in enumerate(rows):
        o=SO+SP*w*wid;D=d3(th);t=sc.run((o+D*.3).astype(np.float32),(-D).astype(np.float32),query='DISTANCE');rr=np.where(t<.3,.3-t,np.nan);P[i]=np.nan_to_num(rr)[:,None];
    rr=P[:,:,0];rr=np.where(rr<.05,np.nan,rr);ww=np.array(list(rows));k=np.exp(-.5*(np.arange(-5,6)/2.)**2);k/=k.sum();con=lambda v:np.convolve(np.r_[v[:1].repeat(5),v,v[-1:].repeat(5)],k,'valid')
    # the band lies flat: its upper and its lower edge both reach the cloth, so it leans where the hood gets narrower
    lo_,hi_=(con(np.nanpercentile(rr[m],70,axis=0)) for m in(ww<=.05,ww>=-.05));mm=con(np.nanpercentile(rr,60,axis=0));sl=np.clip((hi_-lo_)*1.0,-.016,.016)
    for i,w in enumerate(rows):
        P[i]=SO+SP*w*wid+d3(th)*(mm+sl*w+.0022-.0010*abs(w)**3)[:,None]
        for s,e in((1,0),(-1,1)):   # runs into the buckle at the frame
            a=side(s,.001+w*.0155);x=np.clip(np.arange(n)/9.,0,1) if e==0 else np.clip((n-1-np.arange(n))/9.,0,1);q=(1-sm(x))[:,None];P[i]=P[i]*(1-q)+a*q
    dn=np.gradient(P,axis=1);dw=np.gradient(P,axis=0);N=nrm(np.cross(dn,dw));c=P.mean((0,1));N=N if (N[2]*(P[2]-c)).sum()>0 else -N;l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P[2],axis=0),axis=1))];O=dict(P=P.reshape(-1,3),N=N.reshape(-1,3),U=np.stack([np.tile(l/.7,(len(rows),1)),np.repeat(np.linspace(0,1,len(rows)),n).reshape(len(rows),n)],-1).reshape(-1,2),vc=np.ones((len(rows)*n,3)))
    # edge towards the cloth
    e=[];I=np.arange(len(rows)*n).reshape(len(rows),n);F=[np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:]],-1).reshape(-1,3),np.stack([I[:-1,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,3)];base=len(rows)*n
    for i,s in((0,-1),(len(rows)-1,1)):
        q=I[i];nn=nrm(SP*s+N[i]*.3);A=dict(P=np.r_[O['P'][q],O['P'][q]-N[i]*.0030],N=np.r_[nn,nn],U=np.r_[O['U'][q],O['U'][q]],vc=np.r_[np.full((n,3),.8),np.full((n,3),.35)]);j=np.arange(n)+base
        for k in A:O[k]=np.r_[O[k],A[k]]
        F+=[np.c_[j[:-1],j[:-1]+n,j[1:]+n],np.c_[j[:-1],j[1:]+n,j[1:]]];base+=2*n
    F=np.concatenate(F);g=np.cross(O['P'][F[:,1]]-O['P'][F[:,0]],O['P'][F[:,2]]-O['P'][F[:,0]]);b=(g*O['N'][F[:,0]]).sum(1)<0;F[b]=F[b][:,::-1];O['F']=F;return O
def gogtex(W=1024,H=512,seed=4):
    """upper half: the frame unrolled (u way round, v from the foam to the lens); lower half: lens (left), strap (right)"""
    C=np.zeros((H,W,3),np.float32);N=np.zeros((H,W),np.float32);O=np.zeros((H,W,3),np.float32);O[...,0]=1;v,u=np.mgrid[0:H,0:W];v=(v+.5)/H;u=(u+.5)/W;a=noise2(H,W,60,seed,5,.6);b=noise2(H,W,9,seed+1,3,.7);h2=H//2
    k=np.clip((v-.02)/.46,0,1);C[:]=np.array([.265,.270,.245])*(1+.07*a+.05*b)[...,None];foam=k<.28;C[foam]=(np.array([.10,.10,.095])*(1+.25*b)[...,None])[foam];wear=np.exp(-((k-.66)/.07)**2)*sm((a+b*.6-.1)/1.4);C=C*(1-wear[...,None]*.55)+np.array([.52,.51,.47])*wear[...,None]*.55
    dust=sm((a*.6+b*.5+.4)/1.6)*np.exp(-((k-.42)/.10)**2);C=C*(1-dust[...,None]*.5)+np.array([.60,.58,.53])*dust[...,None]*.5;rg=np.where(foam,.97,.62-.12*wear+.2*dust)
    # air slots along the brow and below
    for c0 in np.r_[np.linspace(-.13,.13,8)%1,np.linspace(.40,.47,3),np.linspace(.53,.60,3)]:
        d=np.minimum(abs(u-c0),1-abs(u-c0));s=sm((.0085-d)/.0015)*sm((.035-abs(k-.50))/.012);C*=(1-.88*s)[...,None];N-=s*2.
    N+=b*.12+a*.1;low=v>.5
    # lens: brown amber, darker below, a little dust; the light it mirrors comes from the scene
    L=low&(u<.5);g=np.clip((v-.54)/.44,0,1);cl=(np.array([.105,.052,.026])*(1-g)[...,None]+np.array([.060,.036,.024])*g[...,None]);C[L]=(cl*(1+.05*a)[...,None])[L];sp=sm((b*1.+a*.5-2.9)/.7)*.7;C[L]=(C*(1-sp[...,None]*.5)+np.array([.6,.6,.62])*sp[...,None]*.5)[L];
    # what a curved pane holds of the sky: a pale upper edge, one slanting streak and its thin twin
    x_=(u-.02)/.46;q_=x_*1.0-g*.55;sky=sm((g*-1+.42)/.42)*.55;stk=np.exp(-((q_-.02)/.055)**4)*.85+np.exp(-((q_-.135)/.012)**4)*.5+np.exp(-((q_-.62)/.035)**4)*.28;mix_=np.clip(sky+stk*(1-.5*g),0,1)[...,None]*.62;C[L]=(C*(1-mix_)+np.array([.40,.43,.47])*mix_)[L]
    rg=np.where(L,.055+.05*sm((a+.3)/1.8)+.4*sp,rg);N[L]=0
    # strap: ribbed elastic with two dark stripes
    S=low&(u>=.5);x=(u-.5)*2;y=np.clip((v-.52)/.46,0,1);rib=np.sin(x*2*np.pi*150);cs=np.array([.275,.280,.250])*(1+.06*a+.10*rib+.05*b)[...,None];st=np.exp(-((abs(y-.5)-.27)/.05)**4);cs=cs*(1-.42*st[...,None]);C[S]=cs[S];N[S]=(rib*.35+np.sin(y*2*np.pi*26)*.12)[S];rg=np.where(S,.90,rg)
    n=np.stack([-np.gradient(N,axis=1)*.6,np.gradient(N,axis=0)*.6,np.ones_like(N)],-1);n[h2-2:h2+2]=[0,0,1];O[...,1]=rg;return dict(C=np.clip(C,0,1),nm=nrm(n).astype(np.float32),orm=O.astype(np.float32))
def cords(eyes,N0,B0=None):
    """drawstring out of each eyelet, hangs down over the flap, knot at the end"""
    O=[]
    for s,(p,n) in enumerate(zip(eyes,N0)):
        sg=1 if p[0]>0 else -1;l=.095 if sg>0 else .080;t=np.linspace(0,1,12);x=p[0]+sg*(.004*np.sin(t*2.2)+.006*t);y=p[1]-l*t;z=p[2]+.004+n[2]*.004+.030*np.minimum(t*1.4,1)+0*t;C=np.stack([x,y,z],-1);C[0]=p;O.append((C,sg))
    return O
def guard(seed=0,want=2100):
    r=sewn(seed);r['want']=want;lo,T,X,N,Y=cloth(r,'a',seed+31,frost=.55);lo['vc']=np.ones_like(lo['P']);ed=brim(r,X,N,Y,'a','b',seg=1,every=3);li=lining(r,X,N,'a','b',n=620);li['U'][:]=[.30,.10];li['vc']=li['vc']*[.42,.42,.33]
    ey=[];ny=[]
    for s in(0,1):k=np.where(r['pc']==s)[0];j=k[np.linalg.norm(r['U'][k]-lo['eye'],axis=1).argmin()];ey.append(X['a'][r['J'][j]]);ny.append(N['a'][r['J'][j]])
    return dict(hood=lo,brim=ed,lining=li,cords=[tube(c[::2],np.r_[np.full(4,.0022),.0046,.0024],np.array([.80,.76,.66]),4) for c,_ in cords(ey,ny)],tex=T)
KEEP=('U','T','J','pc','TS','ns','nb','nf','n','a','b','L','ds','df','db','hf','rim')
def pack(seed):
    r=pickle.load(open(W_+f'hood2_sim{seed}.pkl','rb'));z={k:np.asarray(r[k]) for k in KEEP};z['R0'],z['R1'],z['R2']=r['R']
    for k in z:
        if z[k].dtype==np.float64:z[k]=z[k].astype(np.float32)
        if z[k].dtype==np.int64 and z[k].ndim:z[k]=z[k].astype(np.int32)
    np.savez_compressed(HERE+f'charts/hood2_{seed}.npz',**z)
def sewn(seed):
    f=HERE+f'charts/hood2_{seed}.npz'
    if not os.path.exists(f):pack(seed)
    z=np.load(f);r={k:(z[k].astype(np.float64) if z[k].dtype==np.float32 else z[k].astype(np.int64) if z[k].ndim else z[k].item()) for k in KEEP};r['L']=float(r['L']);r['R']=(z['R0'].astype(float),z['R1'].astype(float),z['R2'].astype(float));return r
def garrow(seed=0,want=4300):
    """hood with the raised goggles (as built) and the difference to the hood without them; goggles, strap, cords, lining"""
    r=sewn(seed);r['want']=want;lo,T,X,N,Y=cloth(r,'b',seed+20);lo['vc']=np.ones_like(lo['P']);ed=brim(r,X,N,Y,'b','a');li=lining(r,X,N,'b','a');fr,le,B=goggles(X['b'],r['TS']);st=strap(r,B,X['b'])
    ey=[];ny=[]
    for s in(0,1):
        k=np.where(r['pc']==s)[0];j=k[np.linalg.norm(r['U'][k]-lo['eye'],axis=1).argmin()];ey.append(X['b'][r['J'][j]]);ny.append(N['b'][r['J'][j]])
    return dict(hood=lo,brim=ed,lining=li,frame=fr,lens=le,strap=st,cords=[tube(c,np.r_[np.full(9,.0019),.0042,.0044,.0024],np.array([1.,1,1])) for c,_ in cords(ey,ny)],tex=T,gog=gogtex())
if __name__=='__main__':
    s=int(sys.argv[1]) if len(sys.argv)>1 else 0;g=garrow(s);pickle.dump(g,open(W_+'hood3.pkl','wb'));OUT,TX=pickle.load(open(W_+'men.pkl','rb'));t,q=g['tex'],g['gog'];ht=dict(col=t['C'],nor=t['nm']*.5+.5);gt=dict(col=q['C'],nor=q['nm']*.5+.5)
    M=[{**{k:g[n][k] for k in('P','N','F','U','vc')},**ht} for n in('hood','brim')]+[dict({k:g['lining'][k] for k in('P','N','F','U')},vc=g['lining']['vc']*[.35,.35,.26])]+[{**{k:c[k] for k in('P','N','F','U')},'vc':c['vc']*[.75,.70,.58]} for c in g['cords']]
    f=dict(g['frame']);l=dict(g['lens']);b=dict(g['strap']);b['U']=np.stack([.5+(b['U'][:,0]*1.%1.)*.5,.52+b['U'][:,1]*.46],-1);M+=[{**x,**gt} for x in(f,l,b)]
    M+=[dict(P=d['P'],F=d['F'],U=d['UA'],N=d['N'],col=TX[d['at']][0],nor=TX[d['at']][1],vc=d['vc']) for p,d in OUT['garrow'] if (p=='face' or d['n'] in('torso','strap'))];I=[]
    for z,e in((0,0),(38,4),(90,0),(-40,0),(170,8)):I.append(ras.render(M,az=z,el=e,at=(0,1.65,0),height=.44,size=(500,560),mode='full'))
    cv2.imwrite(HERE+'../shots/x/hood3.jpg',np.hstack(I)[...,::-1]);cv2.imwrite(HERE+'../shots/x/hood3t.jpg',np.vstack([t['C'],t['nm']*.5+.5])[...,::-1]*255);cv2.imwrite(HERE+'../shots/x/gogt.jpg',q['C'][...,::-1]*255)
