"""How the clothes fold when an elbow, a knee or the hips bend: a small cloth simulation from the standing pose into the bent one. The difference to plain skinning is kept
per place of the chart (charts/drape.npz) and becomes a morph target (elbowR, elbowL, kneeR, kneeL, sit). python drape.py [piece,piece] [show]"""
from mesh import *;import store,numba as nb,sys,time
from testpose import turn
@nb.njit(cache=True,fastmath=True)
def run(x,v,w,C,L,A,Ta,Tb,ks,c0a,c1a,c0b,c1b,r0,r1,gi,gj,ncol,step,th,sub,dt,damp,g,off,q0,self_):
    n=len(x);xp=np.empty_like(x)
    for s in range(sub):
        u=(s+1)/sub
        for i in range(n):
            for c in range(3):xp[i,c]=x[i,c]
            if w[i]>0:
                v[i,1]-=g*dt
                for c in range(3):x[i,c]+=v[i,c]*dt
        for it in range(2):
            for q in range(len(C)):
                i=C[q,0];j=C[q,1];ss=w[i]+w[j]
                if ss==0:continue
                a=x[i,0]-x[j,0];b=x[i,1]-x[j,1];c=x[i,2]-x[j,2];d=np.sqrt(a*a+b*b+c*c)+1e-12;al=A[q]
                e=d-L[q]
                if al<0:
                    al=-al
                    if e<0:al=al*60
                k=-e/(ss+al/(dt*dt))/d
                x[i,0]+=w[i]*k*a;x[i,1]+=w[i]*k*b;x[i,2]+=w[i]*k*c;x[j,0]-=w[j]*k*a;x[j,1]-=w[j]*k*b;x[j,2]-=w[j]*k*c
        if self_ and (q0+s)%2==0:
            t2=th*th
            for i in range(n):
                for j in range(i+1,n):
                    a=x[i,0]-x[j,0]
                    if a>th or a<-th:continue
                    b=x[i,1]-x[j,1]
                    if b>th or b<-th:continue
                    c=x[i,2]-x[j,2];d=a*a+b*b+c*c
                    if d>=t2 or d<1e-14:continue
                    di=abs(gi[i]-gi[j]);dj=abs(gj[i]-gj[j]);dj=min(dj,ncol-dj)
                    if (di*di+dj*dj)*step*step<7.*t2:continue
                    ss=w[i]+w[j]
                    if ss==0:continue
                    d=np.sqrt(d);k=.5*(th-d)/d/ss;x[i,0]+=w[i]*k*a;x[i,1]+=w[i]*k*b;x[i,2]+=w[i]*k*c;x[j,0]-=w[j]*k*a;x[j,1]-=w[j]*k*b;x[j,2]-=w[j]*k*c
        for i in range(n):
            if w[i]>0:
                for k in range(len(r0)):
                    p0=c0a[k]*(1-u)+c0b[k]*u;p1=c1a[k]*(1-u)+c1b[k]*u;e0=p1[0]-p0[0];e1=p1[1]-p0[1];e2=p1[2]-p0[2];a=x[i,0]-p0[0];b=x[i,1]-p0[1];c=x[i,2]-p0[2];t=(a*e0+b*e1+c*e2)/(e0*e0+e1*e1+e2*e2);t=min(1.,max(0.,t));a-=t*e0;b-=t*e1;c-=t*e2;d=np.sqrt(a*a+b*b+c*c)+1e-9;p=r0[k]+(r1[k]-r0[k])*t+off-d
                    if p>0:
                        x[i,0]+=a/d*p;x[i,1]+=b/d*p;x[i,2]+=c/d*p;f=.35
                        for q in range(3):x[i,q]-=f*(x[i,q]-xp[i,q])*min(1.,p/.002)*.5
            if ks[i]>0:
                for c in range(3):x[i,c]+=ks[i]*(Ta[i,c]*(1-u)+Tb[i,c]*u-x[i,c])
            for c in range(3):v[i,c]=(x[i,c]-xp[i,c])/dt*damp
def lin(m,x0,rows,cols):
    """constraints of a ring grid: threads, diagonals, stiffness over two cells"""
    I=np.arange(rows*cols).reshape(rows,cols);r=lambda k:np.roll(I,-k,1);P=[];al=[]
    def add(a,b,c):P.append(np.c_[a.ravel(),b.ravel()]);al.append(np.full(a.size,c))
    add(I[:-1],I[1:],-2e-7);add(I,r(1),-2e-7);add(I[:-1],r(1)[1:],4e-6);add(r(1)[:-1],I[1:],4e-6);add(I[:-2],I[2:],m);add(I,r(2),m)
    C=np.concatenate(P);A=np.concatenate(al);k=np.random.default_rng(1).permutation(len(C));C,A=C[k],A[k];return C,np.linalg.norm(x0[C[:,0]]-x0[C[:,1]],axis=1),A
def norms(X,a,b):
    Q=X.reshape(a,b,3);du=np.roll(Q,-1,1)-np.roll(Q,1,1);dv=np.gradient(Q,axis=0);return nrm(np.cross(dv,du)).reshape(-1,3)
def drape(c,wf,pose,caps,pin,step=11,frames=80,settle=50,bend=1.6e-5,th=.0105,g=5.,rows=None,off=.004,show=None):
    """c chart, wf weights, pose(k 0..1)->joint turns, caps(world matrices)->list (p0,p1,r0,r1), pin(X)->0..1 hold on to the skinned place"""
    field(c);h,W0=c.shape;r0,r1=rows or (0,h-1);js=np.unique(np.round(np.linspace(r0,r1,int(round((r1-r0)/step))+1)).astype(int));nc=int(round(W0/step));ic=np.round(np.arange(nc)*W0/nc).astype(int);X0=((c.P1*.6+c.P0*.4)[js][:,ic]).reshape(-1,3);W_=wf(X0);a,b=len(js),nc
    C,L,A=lin(bend,X0,a,b);k=pin(X0);w=np.where(k>=.999,0.,1/.00012);ks=np.where(k>=.999,1.,k**2*.25);st=step*.72/699*1.02;gi,gj=[q.ravel().astype(np.int64) for q in np.mgrid[0:a,0:b]];x=X0.copy();v=np.zeros_like(x);M=0*x;sub=14;t0=time.time()
    def at(k):q=pose(k);T,_=skin(X0,X0,W_,q,sk.t);K=caps(sk.world(q));return T,np.array([z[0] for z in K]),np.array([z[1] for z in K]),np.array([z[2] for z in K]),np.array([z[3] for z in K]),q
    pa=at(0.)
    for f in range(frames+settle):
        pb=at(sm(np.array((f+1)/frames)) if f<frames else 1.);run(x,v,w,C,L,A,pa[0],pb[0],ks,pa[1],pa[2],pb[1],pb[2],pb[3],pb[4],gi,gj,b,st,th,sub,1/60/sub,.992 if f<frames else .97,g,off,f*sub,f>frames*.25);pa=pb
        if f>=frames+settle-6:M+=x/6
    G=M.reshape(a,b,3).astype(np.float32);G=blur(np.pad(G,((3,3),(0,0),(0,0)),mode='edge'),.75)[3:-3];G=np.where((k>=.999).reshape(a,b,1),M.reshape(a,b,3),G);M=G.reshape(-1,3).astype(float);i,wt=top4(W_);Mx=sk.world(pb[5],sk.t)@IB;B_=np.einsum('nk,nkij->nij',wt,Mx[i]);R=np.linalg.inv(B_[:,:3,:3]);Y=np.einsum('nij,nj->ni',R,M-B_[:,:3,3]);n1=nrm(np.einsum('nij,nj->ni',B_[:,:3,:3].transpose(0,2,1),norms(M,a,b)));n0=norms(X0,a,b)
    print('  %d points %.0fs, moves up to %.3f m, mean %.4f'%(len(x),time.time()-t0,np.linalg.norm(Y-X0,axis=1).max(),np.linalg.norm(Y-X0,axis=1).mean()));return dict(js=js,nc=nc,dP=(Y-X0).reshape(a,b,3).astype(np.float32),dN=(n1-n0).reshape(a,b,3).astype(np.float32),x=M,X0=X0,T=pb[0],shape=(a,b))
def turns(L):
    def f(k):
        q=BQ.copy()
        for b,ax,d in L:q=turn(q,b,ax,d*float(k))
        return q
    return f
def flex(q,a,b):
    W=sk.world(q);y=lambda n:W[B[n]][:3,1];return np.degrees(np.arccos(np.clip(y(a)@y(b),-1,1)))
def arm(s):
    sg=1 if s=='l' else -1;P=turns([('upperarm_'+s,(1,0,0),-42),('lowerarm_'+s,(1,0,0),-78),('lowerarm_'+s,(0,1,0),-28*sg)]);j=lambda W,n:W[B[n+s]][:3,3]
    def caps(W):sh,e,h=j(W,'upperarm_'),j(W,'lowerarm_'),j(W,'hand_');return[(sh,e,.060,.052),(e,h,.052,.040),(W[B['spine_03']][:3,3]+[0,.05,0],W[B['pelvis']][:3,3]+[0,.05,0],.135,.15)]
    ax=nrm(J['lowerarm_'+s]-J['upperarm_'+s]);al=nrm(J['hand_'+s]-J['lowerarm_'+s]);pin=lambda X:np.maximum(1-sm(((X-J['upperarm_'+s])@ax-.015)/.10),sm(((X-J['hand_'+s])@al+.055)/.045));return P,caps,pin,('upperarm_'+s,'lowerarm_'+s)
def leg(s):
    P=turns([('thigh_'+s,(1,0,0),-62),('calf_'+s,(1,0,0),88)]);j=lambda W,n:W[B[n+s]][:3,3]
    def caps(W):t,k,f=j(W,'thigh_'),j(W,'calf_'),j(W,'foot_');u=nrm(f-k);return[(t,k,.080,.062),(k,k+u*.16,.064,.062),(k+u*.16,f,.062,.050)]
    pin=lambda X:np.maximum(sm((X[:,1]-.76)/.08),1-sm((X[:,1]-(.345 if s else 0))/.05));return P,caps,pin,('thigh_'+s,'calf_'+s)
def sit():
    P=turns([('spine_01',(1,0,0),9),('spine_02',(1,0,0),9),('spine_03',(1,0,0),7),('thigh_l',(1,0,0),-74),('thigh_r',(1,0,0),-74),('thigh_l',(0,1,0),10),('thigh_r',(0,1,0),-10)]);p=lambda W,n:W[B[n]][:3,3]
    def caps(W):
        o=[];c=p(W,'pelvis')
        for s,x in(('l',1),('r',-1)):o.append((p(W,'thigh_'+s),p(W,'calf_'+s),.095,.075));o.append((p(W,'spine_01')+W[B['spine_01']][:3,:3]@np.array([0,0,0])+[x*.055,0,0],c+[x*.065,-.03,-.01],.118,.122))
        return o
    pin=lambda X:sm((X[:,1]-.995)/.05);return P,caps,pin,('pelvis','thigh_l')
F_=os.path.dirname(os.path.abspath(__file__))+'/charts/drape.npz'
def load(n):
    if not os.path.exists(F_):return None
    z=np.load(F_);return dict(js=z[n+'_js'],nc=int(z[n+'_nc']),dP=z[n+'_dP'].astype(np.float32)*1e-4,dN=z[n+'_dN'].astype(np.float32)/100) if n+'_js' in z else None
def at(D,c,js,ic,W0):
    """difference at the rows and columns of a mesh"""
    k=np.interp(js,D['js'],np.arange(len(D['js'])));u=(np.asarray(ic)%W0)*D['nc']/W0;g=lambda A:cv2.remap(np.concatenate([A,A[:,:2]],1),*[x.astype(np.float32) for x in np.meshgrid(u,k)],cv2.INTER_LINEAR);return g(D['dP']),g(D['dN'])
if __name__=='__main__':
    import men;names=sys.argv[1].split(',') if len(sys.argv)>1 else ['armR','armL','legR','legL','torso'];old=dict(np.load(F_)) if os.path.exists(F_) else {};C={n:men.load_(n) if n not in store.COAT else None for n in names}
    T=pickle.load(open(W+'c_coat.pkl','rb')) if os.path.exists(W+'c_coat.pkl') else [store.load(n) for n in store.COAT];Cc=dict(zip(store.COAT,T));info={}
    import ras
    for n in names:
        s=n[-1].lower();c=Cc[n]
        if n[:3]=='arm':P,caps,pin,bb=arm(s);r=drape(c,lambda X:arm_w(X,s),P,caps,pin)
        elif n[:3]=='leg':P,caps,pin,bb=leg(s);r=drape(c,lambda X:leg_w(X,s),P,caps,pin,rows=(int(np.abs(c.y-640).argmin()),c.shape[0]-1),bend=2e-5)
        else:P,caps,pin,bb=sit();r=drape(c,torso_w,P,caps,pin,bend=2.2e-5,step=13)
        f0,f1=flex(P(0.),*bb),flex(P(1.),*bb);print(n,r['shape'],'flex %.1f -> %.1f'%(f0,f1));old.update({n+'_js':r['js'],n+'_nc':r['nc'],n+'_dP':np.round(np.clip(r['dP']*1e4,-32000,32000)).astype(np.int16),n+'_dN':np.round(np.clip(r['dN'],-2,2)*100).astype(np.int16),n+'_flex':np.array([f0,f1])})
        a,b=r['shape'];i=np.arange(a*b).reshape(a,b);q=np.roll(i,-1,1);F=np.concatenate([np.stack([i[:-1],i[1:],q[1:]],-1).reshape(-1,3),np.stack([i[:-1],q[1:],q[:-1]],-1).reshape(-1,3)]);I=[]
        for X in(r['T'],r['x']):
            m=(X.max(0)+X.min(0))/2;I+=[ras.render([dict(P=X,F=F,U=np.zeros((len(X),2)),N=norms(X,a,b))],az=z,at=m,height=1.15*np.ptp(X,axis=0).max(),size=(420,460),mode='clay') for z in(-60,-100,60)]
        cv2.imwrite(W+f'drape_{n}.jpg',np.vstack([np.hstack(I[:3]),np.hstack(I[3:])])[...,::-1])
    np.savez_compressed(F_,**old)
