"""gaiters: gathered at the ankle and at the top, a strap with a buckle round the ankle (and below the knee), a strap under the boot"""
from bands import *;import boots3
def sp6(p,n,step):
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];t=np.linspace(0,s[-1],max(3,int(round(s[-1]/step))+1));f=lambda a:np.stack([np.interp(t,s,a[:,k]) for k in range(3)],1);return f(p),nrm(f(n))
def ring(P,F,y,nr=.0):
    """closed line round a leg at the height y, outermost points"""
    X=section(P[F],np.array([0,y,0.]),np.array([0,1.,0]));H=hull(X[:,[0,2]]);c=H.mean(0);H=H[np.argsort(np.arctan2(H[:,1]-c[1],H[:,0]-c[0]))];H=np.r_[H,H[:1]];d,_=spaced(np.c_[H[:,0],np.full(len(H),y),H[:,1]],.003);return d,np.array([c[0],y,c[1]])
def shape(g,leg,white,seed=1):
    P=g['P'];y=P[:,1];yy=np.linspace(y.min(),y.max(),24);cx,cz=(np.array([np.median([P[np.abs(y-v)<.03,k].min(),P[np.abs(y-v)<.03,k].max()]) for v in yy]) for k in(0,2));C=np.c_[np.interp(y,yy,cx),np.interp(y,yy,cz)];d=P[:,[0,2]]-C;r=np.linalg.norm(d,axis=1);u=d/np.maximum(r,1e-6)[:,None];th=np.arctan2(u[:,1],u[:,0]);r0=r.copy()
    rp=lambda k,q:.5+.5*np.sin(k*th+q+.8*np.sin(2*th+q))
    a=np.exp(-((y-.142)/.020)**2);r=r-a*(.0135-.0060*rp(11,seed));b=sm((.112-y)/.03);r=r+b*(.0035+.004*rp(5,2.)*b)
    low=np.exp(-((y-.200)/.035)**2);r=r+low*.004*(rp(4,1.)-.3)
    if white:
        L=leg['P'];m=(L[:,1]>.36)&(L[:,1]<.50);from scipy.spatial import cKDTree
        q=np.c_[np.arctan2(L[m][:,2]-np.interp(L[m][:,1],yy,cz),L[m][:,0]-np.interp(L[m][:,1],yy,cx)),L[m][:,1]*12];rl=np.linalg.norm(np.c_[L[m][:,0]-np.interp(L[m][:,1],yy,cx),L[m][:,2]-np.interp(L[m][:,1],yy,cz)],axis=1);Dd,i=cKDTree(q).query(np.c_[th,y*12],k=6);tr=rl[i].mean(1);t=sm((y-.395)/.035);in_=g['vc'][:,0]<.45;r=r*(1-t)+t*(np.minimum(r,tr+.0085+.0045*rp(13,seed+1)-np.where(in_,.004,0)))
    P=P.copy();P[:,0]=C[:,0]+u[:,0]*r;P[:,2]=C[:,1]+u[:,1]*r;g['P']=P;g['B0']=P.copy();f=g['F'];N=np.zeros_like(P);G=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]])
    from scipy.spatial import cKDTree
    for k in range(3):np.add.at(N,f[:,k],G)
    _,j,=np.unique(np.round(P*2e4),axis=0,return_inverse=True)[:2] if 0 else (0,np.unique(np.round(P*2e4),axis=0,return_inverse=True)[1].reshape(-1));S=np.zeros((j.max()+1,3));np.add.at(S,j,N);Nn=nrm(S[j]);thin=(Nn*g['N']).sum(1)<.2;Nn=np.where(thin[:,None],g['N'],Nn);g['N']=nrm(.55*Nn+.45*g['N']);g['vc']=g['vc']*(1-.30*a*(1-rp(11,seed)))[:,None];return g
def straps(g,W,white):
    O=[]
    def loop(y,w,dark,tilt=0.):
        p,c=ring(g['P'],g['F'],y);p=smooth(p,10);n=nrm((p-c)*[1,0,1]);k=int(np.argmin(p[:,0]*1.-p[:,2]*.6));p=np.roll(p[:-1],-k,0);n=np.roll(n[:-1],-k,0);p=np.r_[p,p[:1]];n=np.r_[n,n[:1]];p[:,1]+=tilt*(p[:,2]-c[2]);q,n=sp6(p,n,.022);O.append(band(q+n*.0022,n,w,.0022,W,tex='webg',dark=dark,n='gaiter'));m=1;O.append(slab(q[m]+n[m]*.0035,q[m+1]-q[m-1],n[m],(w*1.35,.024,.0045),lambda P,c=q[m]:W(np.repeat(c[None],len(P),0)),.30,'gaiter'));e=q[1:5]+n[1:5]*np.array([.005,.006,.0075,.010])[:,None]-np.array([0,1,0])*np.array([0,.002,.006,.013])[:,None];O.append(band(e,n[1:5],w*.96,.0018,W,tex='webg',dark=dark*1.05,n='gaiter'))
    loop(.142,.017,.62,.10)
    if white:loop(.418,.019,.62)
    # under the boot, in front of the heel
    a=np.array([[.0580,.122],[.0545,.085],[.0475,.050],[.0440,.032],[.0425,.016],[.0360,.0050],[.018,.0035],[0,.0035]]);p=np.r_[a,(a*[-1,1])[::-1][1:]];n=nrm(np.gradient(np.c_[p[:,0],p[:,1]],axis=0));n=np.c_[-n[:,1],n[:,0]];n=n if n[0,0]>0 else -n;P=boots3.place(np.c_[p[:,0],p[:,1],-.012+.0*p[:,0]+np.clip(p[:,1]-.03,0,1)*-.10]);R=boots3.place(np.c_[n[:,0],n[:,1],0*n[:,0]])-boots3.OFF;q=np.concatenate(sp6(P,R,.020),1);O.append(band(q[:,:3],nrm(q[:,3:]),.018,.0024,foot_w_,tex='webg',dark=.50,n='gaiter'));i=2
    for i in(2,len(q)-3):O.append(slab(q[i,:3]+nrm(q[i,3:])*.001,q[i+1,:3]-q[i-1,:3],nrm(q[i,3:]),(.026,.022,.0045),foot_w_,.28,'gaiter'))
    return O
foot_w_=lambda P:foot_w(P,'r')
