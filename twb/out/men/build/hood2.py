"""The hood, sewn and hung: two flat pattern pieces (left, right) with a seam over the crown, a small cloth simulation over the head, once without and once with the goggles pushed up on it.
python hood2.py sim [seed]  -> $MENWORK/hood2_sim.pkl ; python hood2.py tex -> charts/hood2.npz (mesh, UV = pattern, normal map baked from the fine net)"""
import sys,os,pickle,time,numpy as np,numba as nb,cv2
from scipy.spatial import Delaunay,cKDTree
W_=os.environ.get('MENWORK','/tmp/twb-extra/menwork')+'/';HERE=os.path.dirname(os.path.abspath(__file__))+'/'
nrm=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-12);sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
FRONT=[(0,0),(.014,.07),(.052,.155),(.079,.235),(.087,.31),(.086,.392)]                                   # face edge of the side piece, from the chin to the brim
CROWN=[(.086,.392),(.137,.416),(.200,.420),(.260,.397),(.307,.347),(.331,.275),(.337,.185),(.343,.09),(.345,0)]   # its seam with the middle strip: longer than the way over the head, so it sags at the neck
GUS=[(0,.040),(.12,.045),(.45,.045),(.75,.040),(1,.035)]   # half width of the middle strip, from the brim to the collar
def smooth(K,h):
    from scipy.interpolate import splprep,splev
    K=np.array(K,float);t,_=splprep(K.T,s=0,k=3);P=np.stack(splev(np.linspace(0,1,4000),t),-1);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];n=int(round(l[-1]/h));return np.stack([np.interp(np.linspace(0,l[-1],n+1),l,P[:,k]) for k in(0,1)],-1),l[-1]
def pattern(h,seed=0):
    r=np.random.default_rng(seed);S,L=smooth(CROWN,h);F,LF=smooth(FRONT,h);F=F[1:-1];D=S[-1,0];nb_=int(D/h);B=np.stack([np.linspace(0,D,nb_+1)[:-1],np.zeros(nb_)],-1)
    out=np.r_[B,S[::-1],F[::-1]].astype(np.float32)*1000;y,x=np.mgrid[0:int(.5/h/.866)+1,0:int(.42/h)+1];I=np.stack([(x+(y%2)*.5)*h,y*h*.866],-1).reshape(-1,2)+r.normal(size=(x.size,2))*h*.06
    ins=lambda q,m:np.array([cv2.pointPolygonTest(out,(float(a*1000),float(b*1000)),True) for a,b in q])>m*1000
    I=I[ins(I,h*.6)];P=np.r_[S,B,F,I];T=Delaunay(P).simplices;T=T[ins(P[T].mean(1),0)];ar=(P[T[:,1],0]-P[T[:,0],0])*(P[T[:,2],1]-P[T[:,0],1])-(P[T[:,1],1]-P[T[:,0],1])*(P[T[:,2],0]-P[T[:,0],0]);T=T[abs(ar)>h*h*.08];ar=ar[abs(ar)>h*h*.08];T[ar<0]=T[ar<0][:,::-1]
    return dict(P=P,T=T,ns=len(S),nb=len(B),nf=len(F),L=L,LF=LF)
def sdf(parts,off,lo=(-.17,1.36,-.21),hi=(.17,1.90,.23),s=.004):
    """distance field of meshes (dense points with normals)"""
    Q=[];M=[]
    for P,F in parts:
        a,b,c=P[F[:,0]],P[F[:,1]],P[F[:,2]];n=nrm(np.cross(b-a,c-a));k=6;r=np.random.default_rng(1).random((k,len(F),2));r=np.where(r.sum(-1,keepdims=True)>1,1-r,r)
        for q in r:Q.append(a+(b-a)*q[:,:1]+(c-a)*q[:,1:]);M.append(n)
    u=np.random.default_rng(2).normal(size=(60000,3));u=nrm(u);ax=np.array([.082,.120,.098]);Q.append(u*ax+[0,1.698,.006]);M.append(nrm(u/ax));Q=np.concatenate(Q);M=np.concatenate(M);lo=np.array(lo);n=np.round((np.array(hi)-lo)/s).astype(int)+1;G=np.stack(np.meshgrid(*[lo[k]+np.arange(n[k])*s for k in range(3)],indexing='ij'),-1).reshape(-1,3);d,i=cKDTree(Q).query(G,k=5,workers=2);sg=((G[:,None]-Q[i])*M[i]).sum((1,2));D=np.where(sg<0,-d[:,0],d[:,0])-off;return D.reshape(n).astype(np.float32),lo,s
@nb.njit(cache=True,fastmath=True)
def look(D,lo,s,x,y,z,g):
    a=(x-lo[0])/s;b=(y-lo[1])/s;c=(z-lo[2])/s;i=int(a);j=int(b);k=int(c)
    if a<0 or b<0 or c<0 or i>=D.shape[0]-1 or j>=D.shape[1]-1 or k>=D.shape[2]-1:return 1.
    u=a-i;v=b-j;w=c-k;c00=D[i,j,k]*(1-u)+D[i+1,j,k]*u;c10=D[i,j+1,k]*(1-u)+D[i+1,j+1,k]*u;c01=D[i,j,k+1]*(1-u)+D[i+1,j,k+1]*u;c11=D[i,j+1,k+1]*(1-u)+D[i+1,j+1,k+1]*u
    c0=c00*(1-v)+c10*v;c1=c01*(1-v)+c11*v;g[1]=(c10-c00)*(1-w)+(c11-c01)*w;g[2]=c1-c0;d0=(D[i,j,k]*(1-v)+D[i,j+1,k]*v)*(1-w)+(D[i,j,k+1]*(1-v)+D[i,j+1,k+1]*v)*w;d1=(D[i+1,j,k]*(1-v)+D[i+1,j+1,k]*v)*(1-w)+(D[i+1,j,k+1]*(1-v)+D[i+1,j+1,k+1]*v)*w;g[0]=d1-d0
    l=np.sqrt(g[0]**2+g[1]**2+g[2]**2)+1e-9;g[0]/=l;g[1]/=l;g[2]/=l;return c0*(1-w)+c1*w
@nb.njit(cache=True,fastmath=True)
def step(x,v,w,C,L,A,U0,tgt,ks,D,lo,s,dt,sub,g,damp,th,press,nrmv,rx,off2,so,sp,sw,sr,sk):   # rx: way to the chin flap, there the cloth is held and does not collide
    n=len(x);xp=np.empty_like(x);gr=np.zeros(3);cell=th
    for q_ in range(sub):
        for i in range(n):
            for c in range(3):xp[i,c]=x[i,c]
            if w[i]>0:
                v[i,1]-=g*dt
                for c in range(3):v[i,c]+=press*nrmv[i,c]*dt;x[i,c]+=v[i,c]*dt
        for it in range(3):
            for q in range(len(C)):
                i=C[q,0];j=C[q,1];ss=w[i]+w[j]
                if ss==0:continue
                a=x[i,0]-x[j,0];b=x[i,1]-x[j,1];c=x[i,2]-x[j,2];d=np.sqrt(a*a+b*b+c*c)+1e-12;e=d-L[q];al=A[q]
                if al<0:
                    if e>0:continue
                    al=-al
                k=-e/(ss+al/(dt*dt))/d
                x[i,0]+=w[i]*k*a;x[i,1]+=w[i]*k*b;x[i,2]+=w[i]*k*c;x[j,0]-=w[j]*k*a;x[j,1]-=w[j]*k*b;x[j,2]-=w[j]*k*c
        # cloth against itself
        if q_%3==0:
            N=20011;head=np.full(N,-1,np.int64);nxt=np.full(n,-1,np.int64);t2=th*th
            for i in range(n):
                a=int(np.floor(x[i,0]/cell));b=int(np.floor(x[i,1]/cell));c=int(np.floor(x[i,2]/cell))
                for da in(-1,0,1):
                    for db in(-1,0,1):
                        for dc in(-1,0,1):
                            hh=(((a+da)*73856093)^((b+db)*19349663)^((c+dc)*83492791))%N;j=head[hh]
                            while j>=0:
                                p=x[i,0]-x[j,0];q=x[i,1]-x[j,1];r=x[i,2]-x[j,2];d=p*p+q*q+r*r
                                if d<t2 and d>1e-14:
                                    u0=U0[i,0]-U0[j,0];u1=U0[i,1]-U0[j,1];same=U0[i,2]==U0[j,2];rest=u0*u0+u1*u1
                                    if (same and rest>5*t2) or ((not same) and (U0[i,3]+U0[j,3])>2.5*th):
                                        ss=w[i]+w[j]
                                        if ss>0:
                                            d=np.sqrt(d);k=.5*(th-d)/d/ss;x[i,0]+=w[i]*k*p;x[i,1]+=w[i]*k*q;x[i,2]+=w[i]*k*r;x[j,0]-=w[j]*k*p;x[j,1]-=w[j]*k*q;x[j,2]-=w[j]*k*r
                                j=nxt[j]
                hh=((a*73856093)^(b*19349663)^(c*83492791))%N;nxt[i]=head[hh];head[hh]=i
        for i in range(n):
            if w[i]>0:
                d=look(D,lo,s,x[i,0],x[i,1],x[i,2],gr)-off2
                if d<0 and rx[i,0]>.0:
                    for c in range(3):x[i,c]-=gr[c]*d
                    for c in range(3):x[i,c]-=.45*(x[i,c]-xp[i,c])
                # strap and goggles press from outside: inside the slab the cloth stays within the ring
                if sk>0:
                    a=x[i,0]-so[0];b=x[i,1]-so[1];c=x[i,2]-so[2];h=b*sp[1]+c*sp[2];zz=-b*sp[2]+c*sp[1];an=np.arctan2(a,zz);f=(an/np.pi*.5+.5)*len(sr);k0=int(f)%len(sr);k1=(k0+1)%len(sr);f-=int(f);R=sr[k0]*(1-f)+sr[k1]*f;W=sw[k0]*(1-f)+sw[k1]*f;e=abs(h)-W
                    if e<.016:
                        soft=max(0.,e)/.016;R=R+sk+.030*soft*soft;r=np.sqrt(a*a+zz*zz)+1e-9
                        if r>R and d+off2>.0115+sk+.030*soft*soft:
                            k=(R/r-1)*.25;a*=k;zz*=k;x[i,0]+=a;x[i,1]+=-zz*sp[2];x[i,2]+=zz*sp[1]
            if ks[i]>0:
                for c in range(3):x[i,c]+=ks[i]*(tgt[i,c]-x[i,c])
            for c in range(3):v[i,c]=(x[i,c]-xp[i,c])/dt*damp
STIFF=(3e-4,8e-4);RIM=.10;PUFF=10.
def vn(P,F):
    f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);n=np.zeros_like(P)
    for k in range(3):n+=np.stack([np.bincount(F[:,k],f[:,c],len(P)) for c in range(3)],-1)
    return nrm(n)
def curve(K,n):
    from scipy.interpolate import PchipInterpolator as I
    K=np.array(K,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(K,axis=0),axis=1))];t/=t[-1];return I(t,K)(n)
# strap: plane through SO, normal in the y-z plane (leans: lower at the back)
SO=np.array([0,1.772,.012]);SA=np.radians(17.);SP=np.array([0,np.cos(SA),-np.sin(SA)])
def ring(D,lo,s,gap,n=96):
    """convex ring round the head in the plane of the strap, 'gap' outside the head"""
    from scipy.spatial import ConvexHull
    pts=[];g=np.zeros(3)
    for a in np.linspace(-np.pi,np.pi,181)[:-1]:
        d=np.array([np.sin(a),-np.cos(a)*SP[2],np.cos(a)*SP[1]]);r=.02
        while look(D,lo,s,*(SO+d*r),g)<gap and r<.2:r+=.0005
        pts.append((np.sin(a)*r,np.cos(a)*r))
    pts=np.array(pts);H=pts[ConvexHull(pts).vertices];an=np.arctan2(H[:,0],H[:,1]);t=(np.arange(n)/n*2-1)*np.pi;R=[]
    for a in t:   # ray against the hull
        d=np.array([np.sin(a),np.cos(a)]);b=0
        for i in range(len(H)):
            p,q=H[i],H[(i+1)%len(H)];e=q-p;m=np.array([[d[0],-e[0]],[d[1],-e[1]]])
            if abs(np.linalg.det(m))<1e-12:continue
            r,u=np.linalg.solve(m,p)
            if -1e-6<=u<=1+1e-6 and r>b:b=r
        R.append(b)
    R=np.array(R);k=np.exp(-.5*(np.arange(-6,7)/2.2)**2);k/=k.sum();return t,np.convolve(np.r_[R[-6:],R,R[:6]],k,'valid')
def panels(h,seed):
    """three pieces of cloth; U pattern (x,y) per corner, piece number, J corner -> point of the sewn hood"""
    p=pattern(h,seed);P=p['P'];n=len(P);ns=p['ns'];L=p['L'];t=np.linspace(0,L,ns);g=lambda t:np.interp(t/L,*np.array(GUS).T);r=np.random.default_rng(seed+9)
    y,x=np.mgrid[0:int(L/h/.866)+1,-14:15];I=np.stack([(x+(y%2)*.5)*h,y*h*.866],-1).reshape(-1,2)+r.normal(size=(x.size,2))*h*.06;I=I[(abs(I[:,0])<g(I[:,1])-h*.6)&(I[:,1]>h*.6)&(I[:,1]<L-h*.6)]
    ends=[np.stack([np.linspace(-g(y_),g(y_),int(2*g(y_)/h)+1)[1:-1]]+[np.full(int(2*g(y_)/h)-1,y_)],-1) for y_ in(0,L)];G=np.r_[np.c_[g(t),t],np.c_[-g(t),t],ends[0],ends[1],I];T=Delaunay(G).simplices;c=G[T].mean(1);T=T[abs(c[:,0])<g(c[:,1])];ar=(G[T[:,1],0]-G[T[:,0],0])*(G[T[:,2],1]-G[T[:,0],1])-(G[T[:,1],1]-G[T[:,0],1])*(G[T[:,2],0]-G[T[:,0],0]);k=abs(ar)>h*h*.08;T,ar=T[k],ar[k];T[ar<0]=T[ar<0][:,::-1]
    m=len(G);J=np.r_[np.arange(n),n+np.arange(n),np.arange(ns),n+np.arange(ns),2*n+np.arange(m-2*ns)];U=np.r_[P,P,G];pc=np.r_[np.zeros(n,int),np.ones(n,int),np.full(m,2)];Ti=np.r_[p['T'],p['T'][:,::-1]+n,T+2*n]
    return dict(U=U,pc=pc,J=J,T=Ti,N=2*n+m-2*ns,n=n,ns=ns,nb=p['nb'],nf=p['nf'],L=L,LF=p['LF'],e0=len(ends[0]),e1=len(ends[1]),m=m)
def edges(T):return np.unique(np.sort(np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]],1),axis=0)
def sim(seed=0,h=.0042):
    t0=time.time();ref=pickle.load(open(W_+'hoodref.pkl','rb'));c=ref['hood'];OUT=pickle.load(open(W_+'men.pkl','rb'))[0]['garrow'];part=lambda *n:[(d['P'],d['F']) for p,d in OUT if d['n'] in n and p in('mask','face')]
    f_=W_+'hood_sdf.npz'
    if not os.path.exists(f_):D,lo,s=sdf(part('face','fleece')+[(d['P'],d['F']) for p,d in OUT if d['n']=='torso'],.0);np.savez(f_,D=D,lo=lo,s=s)
    z=np.load(f_);D,lo,s=z['D'],z['lo'],float(z['s'])
    q_=panels(h,seed);U,J,T,pc,n,ns,nb_,nf,N,L_=(q_[k] for k in('U','J','T','pc','n','ns','nb','nf','N','L'));TS=J[T];Kc=cKDTree(smooth(CROWN,.0008)[0]);Kf=cKDTree(smooth(FRONT,.0008)[0]);gw=lambda t:np.interp(t/L_,*np.array(GUS).T)
    ds=np.where(pc<2,Kc.query(U)[0],gw(U[:,1])-abs(U[:,0]));df=np.where(pc<2,Kf.query(U)[0],U[:,1]);db=np.where(pc<2,U[:,1],L_-U[:,1])   # way to the seam, to the face edge, to the collar
    hf=np.where(pc<2,U[:,1],9.);hf=np.where((pc==2)&(U[:,1]<.1),.40,hf)   # height along the face edge
    # where the edges are to go (left half: x>0)
    fr_=curve([(.004,1.448,.128),(.034,1.468,.134),(.072,1.494,.124),(.099,1.534,.098),(.106,1.580,.074),(.109,1.632,.074),(.106,1.682,.094),(.091,1.720,.124),(.056,1.747,.150),(.0,1.756,.159)],np.linspace(0,1,800));ll=np.r_[0,np.cumsum(np.linalg.norm(np.diff(fr_,axis=0),axis=1))]
    k=np.interp(np.r_[np.linspace(0,q_['LF'],nf+2)[1:-1],q_['LF']]*(ll[-1]-GUS[0][1])/q_['LF'],ll,np.arange(800));front=np.stack([np.interp(k,np.arange(800),fr_[:,c_]) for c_ in range(3)],-1)
    top=curve([(0,1.754,.158),(0,1.815,.125),(0,1.853,.050),(0,1.846,-.030),(0,1.795,-.100),(0,1.70,-.128),(0,1.58,-.122),(0,1.500,-.128),(0,1.452,-.132)],np.linspace(0,1,ns))
    R0=c.P0[700];x_l=R0[::-1] if R0[len(R0)//4,0]<0 else R0;hl=np.r_[0,np.cumsum(np.linalg.norm(np.diff(x_l,axis=0),axis=1))];m=np.argmin(x_l[:,2]);print('ring half',hl[m].round(3),'seam',round(L_,3),'front',round(q_['LF']+GUS[0][1],3),'to go',ll[-1].round(3))
    q=np.linspace(0,1,nb_+1)*(hl[m]-GUS[-1][1]);bot=np.stack([np.interp(q,hl,x_l[:,k]) for k in range(3)],-1);bot[:,1]=bot[:,1]*.4+1.455*.6
    from scipy.sparse import coo_matrix,diags;from scipy.sparse.linalg import splu
    seamL=top+np.c_[gw(np.linspace(0,L_,ns)),0*top[:,1:]];tt=np.linspace(0,1,ns)[:,None];seamL=np.where(tt>.85,seamL*(1-(tt-.85)/.15)+bot[-1]*(tt-.85)/.15,seamL);seamL[0]=front[-1]
    X0=np.zeros((N,3));fx=np.zeros(N,bool);i=np.arange(ns);X0[i]=seamL;fx[i]=1;i=ns+np.arange(nb_);X0[i]=bot[:-1];fx[i]=1;i=ns+nb_+np.arange(nf);X0[i]=front[:-1];fx[i]=1;X0[n:2*n]=X0[:n]*[-1,1,1];fx[n:2*n]=fx[:n]
    G=np.where(pc==2)[0][2*ns:];g_=G[:q_['e0']+q_['e1']];w_=U[G,0]/gw(U[G,1]);tG=U[G,1]/L_*(ns-1);lerp=lambda A:np.stack([np.interp(tG,np.arange(ns),A[:,k]) for k in range(3)],-1);X0[J[G]]=lerp(seamL)*((1+w_)/2)[:,None]+lerp(seamL*[-1,1,1])*((1-w_)/2)[:,None];fx[J[G]]=1
    Es=edges(TS);A_=coo_matrix((np.ones(len(Es)*2),(np.r_[Es[:,0],Es[:,1]],np.r_[Es[:,1],Es[:,0]])),(N,N)).tocsr();La=diags(np.asarray(A_.sum(1)).ravel())-A_;X0[~fx]=splu(La[~fx][:,~fx].tocsc()).solve(-(La[~fx][:,fx]@X0[fx]))
    # constraints: threads, bending over each edge; hem stiff, cord and seams a little shorter than the cloth
    E=edges(T);Le=np.linalg.norm(U[E[:,0]]-U[E[:,1]],axis=1);mx=lambda a:np.maximum(a[E[:,0]],a[E[:,1]]);b0=hf[E].mean(1);Le=Le*(1-.03*np.exp(-(mx(ds)/.004)**2))*(1-.07*(mx(df)<.011)*(mx(df)>.004)*sm((b0-.06)/.03)*sm((.25-b0)/.05))
    dic={}
    for t in range(len(T)):
        for a,b,c_ in((0,1,2),(1,2,0),(2,0,1)):u,v=TS[t][a],TS[t][b];dic.setdefault((min(u,v),max(u,v)),[]).append((T[t][a],T[t][b],T[t][c_]))
    Bq=np.array([v for v in dic.values() if len(v)==2]);ha=[]
    for k in(0,1):
        e0,e1,o=(U[Bq[:,k,j]] for j in range(3));sw=(J[Bq[:,k,0]]>J[Bq[:,k,1]])[:,None];e0,e1=np.where(sw,e1,e0),np.where(sw,e0,e1);ex=nrm(e1-e0);d=o-e0;ha.append((abs(d[:,0]*ex[:,1]-d[:,1]*ex[:,0]),(d*ex).sum(1)))
    flat=np.sqrt((ha[0][0]+ha[1][0])**2+(ha[0][1]-ha[1][1])**2);cross=pc[Bq[:,0,0]]!=pc[Bq[:,1,0]];Bp=J[Bq[:,:,2]];hem=np.maximum(df[Bq[:,0,2]],df[Bq[:,1,2]])<.028;Lb=flat*np.where(cross,.97,1.);Ab=np.where(cross,1e-4,np.where(hem,5e-6,6e-5))
    # thick cloth: threads over three and six cells keep folds round
    far=[]
    for rr,mm,al_ in((.0145,4,STIFF[0]),(.029,3,STIFF[1])):
        U3=np.c_[U,pc*9.];q=cKDTree(U3).query_pairs(rr*1.12,output_type='ndarray');d=np.linalg.norm(U3[q[:,0]]-U3[q[:,1]],axis=1);k=d>rr*.9;q,d=q[k],d[k];k=np.random.default_rng(5).permutation(len(q))[:mm*N];q,d=q[k],d[k];far.append((J[q],d,np.where(np.maximum(df[q[:,0]],df[q[:,1]])<.028,al_*.1,al_)))
    KU=cKDTree(np.c_[U,pc*9.]);cs=smooth(CROWN,(p_l:=L_)/(ns-1)/1.0)[0];cs=U[:ns];tn=nrm(np.gradient(cs,axis=0));inn=np.c_[tn[:,1],-tn[:,0]];t_=np.linspace(0,L_,ns)
    for o_ in(.012,.022):   # the seam is flat-felled: it bends over like the cloth, not like a fold in paper
        for sd in(0,1):q1=KU.query(np.c_[cs+inn*o_,np.full(ns,sd*9.)])[1];q2=KU.query(np.c_[(gw(t_)-o_)*(1 if sd==0 else -1),t_,np.full(ns,18.)])[1];d1=Kc.query(U[q1])[0];d2=ds[q2];ok=(abs(d1-o_)<.004)&(abs(d2-o_)<.004);far.append((np.c_[J[q1],J[q2]][ok],((d1+d2)*.975)[ok],np.full(ok.sum(),2e-5)))
    # the wire in the brim: from chin to chin
    i=ns+nb_+np.arange(nf);e_=J[np.where(pc==2)[0][2*ns:2*ns+q_['e0']]];rim=np.r_[[ns],i,[0],e_[np.argsort(-X0[e_,0])],[n],(i+n)[::-1],[n+ns]];w3=np.array([(rim[a],rim[a+g_]) for g_ in(4,8) for a in range(len(rim)-g_)])
    C=np.r_[J[E],Bp,np.concatenate([q[0] for q in far]),w3];L=np.r_[Le,Lb,np.concatenate([q[1] for q in far]),np.linalg.norm(X0[w3[:,0]]-X0[w3[:,1]],axis=1)];A=np.r_[np.full(len(E),2e-7),Ab,np.concatenate([q[2] for q in far]),np.full(len(w3),-3e-6)]
    k=np.random.default_rng(3).permutation(len(C));C,L,A=C[k].astype(np.int64),L[k],A[k]
    put=lambda a,fn=np.minimum:(lambda o:(fn.at(o,J,a),o)[1])(np.full(N,9. if fn is np.minimum else -9.));Df,Db,Ds,Hf=put(df),put(db),put(ds),put(hf,np.maximum);sd=np.sign(X0[:,0])
    w=np.full(N,1/.0045);tgt=X0.copy();ks=sm((.022-Db)/.012)*.6;w[Db<.004]=0;ks[Db<.004]=1.;isf=Df<1e-3;ks=np.where(isf&(ks<1),RIM+.25*sm((.07-Hf)/.04),ks)
    # the left flap lies over the right one at the chin
    tgt[:,2]+=np.where(sd>0,.007,.001)*sm((.06-Hf)/.03)*(Df<.05);tgt[:,0]+=-.006*sm((.04-Hf)/.03)*(Df<.05)
    NC=np.ones((N,3));NC[(Df<.03)&(Hf<.135)]=-1;ks=np.where((Df<.012)&(Hf<.10),np.maximum(ks,.25),ks)
    U0=np.zeros((N,4));U0[J]=np.c_[U,pc,ds];x=X0.copy();v=0*x;print(N,'points',len(C),'threads')
    ang,R=ring(D,lo,s,.0085);ff=np.cos(ang);wd=np.where(ff>.35,.030,.0125);wd=np.convolve(np.r_[wd[-4:],wd,wd[:4]],np.ones(9)/9,'valid');OUTS={}
    def go(x,v,fr0,fr1,fn):
        for f in range(fr0,fr1):
            pr,g,da,k_=fn(f);step(x,v,w,C,L,A,U0,tgt,ks,D,lo,s,1/60/12,12,g,da,.0052,pr,vn(x,TS),NC,.0055,SO,SP,wd,R,k_)
    go(x,v,0,45,lambda f:(9.*(1-f/45),2.,.985,0.));go(x,v,45,140,lambda f:(PUFF,7.,.996,0.));go(x,v,140,175,lambda f:(PUFF,7.,.96,0.));a=x.copy();print('hung %.0fs'%(time.time()-t0))
    go(x,v,0,50,lambda f:(PUFF,7.,.99,.034*(1-f/50)+1e-5));go(x,v,50,90,lambda f:(PUFF,7.,.97,1e-5));print('strapped %.0fs'%(time.time()-t0),'moved',np.linalg.norm(x-a,axis=1).max().round(3))
    r=dict(U=U,T=T,J=J,pc=pc,TS=TS,ns=ns,nb=nb_,nf=nf,n=n,a=a,b=x,R=(ang,R,wd),L=L_,ds=ds,df=df,db=db,hf=hf,rim=rim);pickle.dump(r,open(W_+f'hood2_sim{seed}.pkl','wb'));return r
def show(r,o,extra=True):
    import ras;OUT,TX=pickle.load(open(W_+'men.pkl','rb'));I=[]
    for k in 'ab':
        M=[dict(P=r[k],F=r['TS'],U=np.zeros((len(r[k]),2)),N=vn(r[k],r['TS']))]
        M+=[dict(P=d['P'],F=d['F'],U=d['UA'],N=d['N'],col=TX[d['at']][0],vc=d['vc']) for p,d in OUT['garrow'] if (p=='face' or d['n'] in('torso','strap'))]
        for z in(0,40,90,150,-50):I.append(ras.render(M,az=z,at=(0,1.64,0),height=.46,size=(420,460),mode='full'))
    cv2.imwrite(o,np.vstack([np.hstack(I[:5]),np.hstack(I[5:])])[...,::-1])
if __name__=='__main__':
    if sys.argv[1]=='sim':
        s=int(sys.argv[2]) if len(sys.argv)>2 else 0;show(sim(s),HERE+'../shots/x/hood_sim.jpg')
