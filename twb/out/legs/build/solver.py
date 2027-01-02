import numpy as np, numba as nb
from numba import njit,prange
@njit(cache=True,fastmath=True)
def solve(x,w,I,J,L,A,dt2,rev,cw=1.):
    n=len(I)
    for q in range(n):
        k=n-1-q if rev else q
        i=I[k];j=J[k];wi=w[i];wj=w[j];s=wi+wj
        if s==0: continue
        dx=x[i,0]-x[j,0];dy=x[i,1]-x[j,1];dz=x[i,2]-x[j,2];d=np.sqrt(dx*dx+dy*dy+dz*dz)+1e-12
        c=(d-L[k])
        al=A[k]
        if al<0: # unilateral-ish: cloth under light compression buckles, so push back weaker than pull
            al=-al
            if c<0: al=al*cw
        l=-c/(s+al/dt2)/d
        x[i,0]+=wi*l*dx;x[i,1]+=wi*l*dy;x[i,2]+=wi*l*dz;x[j,0]-=wj*l*dx;x[j,1]-=wj*l*dy;x[j,2]-=wj*l*dz
@njit(cache=True,fastmath=True)
def collide(x,xp,w,R0,O0,R1,O1,pb,p0,p1,r0,r1,off,mu,ground,gmu,skip,cand):
    n=len(x)
    for i in prange(n):
        if w[i]==0: continue
        best=1e9;bn0=0.;bn1=0.;bn2=1.;bb=0
        for kk in range(cand.shape[1]):
            k=cand[i,kk]
            if k<0: break
            b=pb[k]
# into bone space
            a0=x[i,0]-O1[b,0];a1=x[i,1]-O1[b,1];a2=x[i,2]-O1[b,2]
            l0=R1[b,0,0]*a0+R1[b,1,0]*a1+R1[b,2,0]*a2;l1=R1[b,0,1]*a0+R1[b,1,1]*a1+R1[b,2,1]*a2;l2=R1[b,0,2]*a0+R1[b,1,2]*a1+R1[b,2,2]*a2
            e0=p1[k,0]-p0[k,0];e1=p1[k,1]-p0[k,1];e2=p1[k,2]-p0[k,2]
            q0=l0-p0[k,0];q1=l1-p0[k,1];q2=l2-p0[k,2];ee=e0*e0+e1*e1+e2*e2
            t=(q0*e0+q1*e1+q2*e2)/ee;t=min(1.,max(0.,t))
            q0-=t*e0;q1-=t*e1;q2-=t*e2;d=np.sqrt(q0*q0+q1*q1+q2*q2)+1e-12;s=d-(r0[k]+(r1[k]-r0[k])*t)
            if s<best: best=s;bb=b;bn0=q0/d;bn1=q1/d;bn2=q2/d
        pen=off[i]-best
        if pen>0:
            b=bb
            n0=R1[b,0,0]*bn0+R1[b,0,1]*bn1+R1[b,0,2]*bn2;n1=R1[b,1,0]*bn0+R1[b,1,1]*bn1+R1[b,1,2]*bn2;n2=R1[b,2,0]*bn0+R1[b,2,1]*bn1+R1[b,2,2]*bn2
            x[i,0]+=pen*n0;x[i,1]+=pen*n1;x[i,2]+=pen*n2
            # where did the skin under this point come from
            a0=x[i,0]-O1[b,0];a1=x[i,1]-O1[b,1];a2=x[i,2]-O1[b,2]
            l0=R1[b,0,0]*a0+R1[b,1,0]*a1+R1[b,2,0]*a2;l1=R1[b,0,1]*a0+R1[b,1,1]*a1+R1[b,2,1]*a2;l2=R1[b,0,2]*a0+R1[b,1,2]*a1+R1[b,2,2]*a2
            s0=R0[b,0,0]*l0+R0[b,0,1]*l1+R0[b,0,2]*l2+O0[b,0];s1=R0[b,1,0]*l0+R0[b,1,1]*l1+R0[b,1,2]*l2+O0[b,1];s2=R0[b,2,0]*l0+R0[b,2,1]*l1+R0[b,2,2]*l2+O0[b,2]
            v0=(x[i,0]-xp[i,0])-(x[i,0]-s0);v1=(x[i,1]-xp[i,1])-(x[i,1]-s1);v2=(x[i,2]-xp[i,2])-(x[i,2]-s2)
            vn=v0*n0+v1*n1+v2*n2;v0-=vn*n0;v1-=vn*n1;v2-=vn*n2;vt=np.sqrt(v0*v0+v1*v1+v2*v2)+1e-12
            f=min(1.,mu*pen/vt);x[i,0]-=f*v0;x[i,1]-=f*v1;x[i,2]-=f*v2
        if skip[i]>0:   # the cuff hooks on the boot collar: it cannot slide down over the foot
            b=skip[i];a0=x[i,0]-O1[b,0];a1=x[i,1]-O1[b,1];a2=x[i,2]-O1[b,2];l1=R1[b,0,1]*a0+R1[b,1,1]*a1+R1[b,2,1]*a2;l2=R1[b,0,2]*a0+R1[b,1,2]*a1+R1[b,2,2]*a2;e=l2-(.415+.25*l1)
            if e>0: x[i,0]-=e*R1[b,0,2];x[i,1]-=e*R1[b,1,2];x[i,2]-=e*R1[b,2,2]
        g=ground-x[i,2]
        if g>0:
            x[i,2]=ground;v0=x[i,0]-xp[i,0];v1=x[i,1]-xp[i,1];vt=np.sqrt(v0*v0+v1*v1)+1e-12;f=min(1.,gmu*g/vt);x[i,0]-=f*v0;x[i,1]-=f*v1
@njit(cache=True)
def grid(x,h,ts,start,ent):
    n=len(x);start[:]=0
    H=np.empty(n,np.int64)
    for i in range(n):
        a=int(np.floor(x[i,0]/h));b=int(np.floor(x[i,1]/h));c=int(np.floor(x[i,2]/h));k=((a*92837111)^(b*689287499)^(c*283923481))%ts;H[i]=k;start[k+1]+=1
    for k in range(ts): start[k+1]+=start[k]
    fill=start[:-1].copy()
    for i in range(n): ent[fill[H[i]]]=i;fill[H[i]]+=1
@njit(cache=True,fastmath=True)
def selfcol(x,xp,w,X0,lay,th,ts,start,ent,D,mu):
    """Jacobi: pushes points of different places in the cloth apart. X0 = pattern place, lay = piece id"""
    n=len(x);h=th
    for i in prange(n):
        d0=0.;d1=0.;d2=0.;m=0
        a=int(np.floor(x[i,0]/h));b=int(np.floor(x[i,1]/h));c=int(np.floor(x[i,2]/h))
        for da in range(-1,2):
            for db in range(-1,2):
                for dc in range(-1,2):
                    k=(((a+da)*92837111)^((b+db)*689287499)^((c+dc)*283923481))%ts
                    for q in range(start[k],start[k+1]):
                        j=ent[q]
                        if j==i: continue
                        e0=x[i,0]-x[j,0];e1=x[i,1]-x[j,1];e2=x[i,2]-x[j,2];dd=e0*e0+e1*e1+e2*e2
                        if dd>=th*th or dd<1e-16: continue
                        if lay[i]==lay[j]:
                            r=(X0[i,0]-X0[j,0])**2+(X0[i,1]-X0[j,1])**2+(X0[i,2]-X0[j,2])**2
                            if r<2.6*th*th: continue
                        d=np.sqrt(dd);s=(th-d)/d*w[i]/(w[i]+w[j]+1e-9)
                        d0+=s*e0;d1+=s*e1;d2+=s*e2
                        # friction between layers
                        u0=(x[i,0]-xp[i,0])-(x[j,0]-xp[j,0]);u1=(x[i,1]-xp[i,1])-(x[j,1]-xp[j,1]);u2=(x[i,2]-xp[i,2])-(x[j,2]-xp[j,2])
                        d0-=mu*.5*u0;d1-=mu*.5*u1;d2-=mu*.5*u2;m+=1
        D[i,0]=d0/max(1,m);D[i,1]=d1/max(1,m);D[i,2]=d2/max(1,m)
    for i in prange(n): x[i,0]+=D[i,0];x[i,1]+=D[i,1];x[i,2]+=D[i,2]
@njit(cache=True,fastmath=True)
def integrate(x,xp,v,w,dt,g,damp):
    for i in prange(len(x)):
        for c in range(3):
            xp[i,c]=x[i,c]
            if w[i]>0:
                if c==2: v[i,c]-=g*dt
                x[i,c]+=v[i,c]*dt
@njit(cache=True,fastmath=True)
def finish(x,xp,v,w,dt,damp,vmax):
    for i in prange(len(x)):
        s=0.
        for c in range(3): v[i,c]=(x[i,c]-xp[i,c])/dt*damp;s+=v[i,c]**2
        s=np.sqrt(s)
        if s>vmax:
            for c in range(3): v[i,c]*=vmax/s
@njit(cache=True)
def addto(M,x):
    for i in prange(len(x)):
        for c in range(3): M[i,c]+=x[i,c]

@njit(cache=True,fastmath=True)
def near(x,R1,O1,pb,p0,p1,r0,r1,cand,reach):
    """the few body cones each point can touch in the next moments"""
    K=cand.shape[1]; ds=np.empty(K)
    for i in range(len(x)):
        m=0
        for k in range(len(pb)):
            b=pb[k]; a0=x[i,0]-O1[b,0];a1=x[i,1]-O1[b,1];a2=x[i,2]-O1[b,2]
            l0=R1[b,0,0]*a0+R1[b,1,0]*a1+R1[b,2,0]*a2;l1=R1[b,0,1]*a0+R1[b,1,1]*a1+R1[b,2,1]*a2;l2=R1[b,0,2]*a0+R1[b,1,2]*a1+R1[b,2,2]*a2
            e0=p1[k,0]-p0[k,0];e1=p1[k,1]-p0[k,1];e2=p1[k,2]-p0[k,2]
            q0=l0-p0[k,0];q1=l1-p0[k,1];q2=l2-p0[k,2];ee=e0*e0+e1*e1+e2*e2
            t=(q0*e0+q1*e1+q2*e2)/ee;t=min(1.,max(0.,t)); q0-=t*e0;q1-=t*e1;q2-=t*e2; s=np.sqrt(q0*q0+q1*q1+q2*q2)-(r0[k]+(r1[k]-r0[k])*t)
            if s>reach: continue
            c=min(m,K-1)
            if m>=K and s>=ds[K-1]: continue
            while c>0 and ds[c-1]>s: ds[c]=ds[c-1]; cand[i,c]=cand[i,c-1]; c-=1
            ds[c]=s; cand[i,c]=k; m=min(K,m+1)
        for c in range(m,K): cand[i,c]=-1
@njit(cache=True,fastmath=True)
def pairs(x,w,X0,lay,th,rad,ts,start,ent,PI,PJ):
    """places of the cloth that lie close together in space but not in the pattern. grid cell = rad"""
    n=len(x);m=0;M=len(PI);h=rad
    for i in range(n):
        a=int(np.floor(x[i,0]/h));b=int(np.floor(x[i,1]/h));c=int(np.floor(x[i,2]/h))
        for da in range(-1,2):
            for db in range(-1,2):
                for dc in range(-1,2):
                    k=(((a+da)*92837111)^((b+db)*689287499)^((c+dc)*283923481))%ts
                    for q in range(start[k],start[k+1]):
                        j=ent[q]
                        if j<=i: continue
                        e0=x[i,0]-x[j,0];e1=x[i,1]-x[j,1];e2=x[i,2]-x[j,2]
                        if e0*e0+e1*e1+e2*e2>=rad*rad: continue
                        if lay[i]==lay[j]:
                            r=(X0[i,0]-X0[j,0])**2+(X0[i,1]-X0[j,1])**2+(X0[i,2]-X0[j,2])**2
                            if r<3.2*th*th: continue
                        if m<M: PI[m]=i;PJ[m]=j;m+=1
    return m
@njit(cache=True,fastmath=True)
def apart(x,xp,w,PI,PJ,m,th,mu):
    for q in range(m):
        i=PI[q];j=PJ[q]; e0=x[i,0]-x[j,0];e1=x[i,1]-x[j,1];e2=x[i,2]-x[j,2];dd=e0*e0+e1*e1+e2*e2
        if dd>=th*th or dd<1e-16: continue
        s=w[i]+w[j]
        if s==0: continue
        d=np.sqrt(dd); c=(th-d)/d*.6/s; wi=w[i];wj=w[j]
        u0=(x[i,0]-xp[i,0])-(x[j,0]-xp[j,0]);u1=(x[i,1]-xp[i,1])-(x[j,1]-xp[j,1]);u2=(x[i,2]-xp[i,2])-(x[j,2]-xp[j,2]); f=mu/s
        x[i,0]+=wi*(c*e0-f*u0);x[i,1]+=wi*(c*e1-f*u1);x[i,2]+=wi*(c*e2-f*u2);x[j,0]-=wj*(c*e0-f*u0);x[j,1]-=wj*(c*e1-f*u1);x[j,2]-=wj*(c*e2-f*u2)
