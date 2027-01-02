"""crumple(u,v,...): height (metres) of cotton that was folded, sat on and lain in: flat facets, short sharp creases that die out, all sizes from 6 cm to 8 mm. u around (metres, closed at length C), v along (metres)."""
import numpy as np
def sm(x,a,b): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def crumple(u,v,C,seed,n=150,scale=1.):
    """sum of short creases: each is a soft roof |d| that fades out along its own line and to both sides, so the sheet stays flat between them"""
    rng=np.random.default_rng(seed);H=np.zeros(np.shape(u),'f');V0,V1=float(v.min()),float(v.max())
    for k in range(n):
        L=scale*np.exp(rng.uniform(np.log(.012),np.log(.075)));w=L*rng.uniform(.16,.34);a=rng.normal(0,.75)+(np.pi/2 if rng.random()<.18 else 0)    # mostly across the arm and slanting
        cu,cv=rng.uniform(0,C),rng.uniform(V0-.01,V1+.01);du=(u-cu+C/2)%C-C/2;dv=v-cv;near=(np.abs(du)<L*1.5)&(np.abs(dv)<L*1.5)
        if not near.any(): continue
        x=du[near]*np.cos(a)+dv[near]*np.sin(a);y=-du[near]*np.sin(a)+dv[near]*np.cos(a);y=y-rng.normal(0,.25)*x*x/L-rng.normal(0,.05)*L*np.sin(x/L*6+rng.uniform(0,6))
        r=rng.uniform(.0004,.0014)+w*.05;side=rng.uniform(.5,1.6);yy=np.where(y>0,y*side,y/side);s=np.sqrt(yy*yy+r*r)-r                        # the sharp roof, one flank steeper than the other
        f=np.exp(-(x/(L*.55))**2-(np.abs(x)/(L*.9))**6);amp=w*rng.uniform(.10,.26)*(1 if rng.random()<.62 else -.8)
        H[near]+=(amp*f*np.exp(-(s/w)**1.15*1.9)).astype('f')
    return H
def folds(u,v,C,seed,n=54,top=.30,amp=1.):
    """the broad soft folds of a loose sleeve (metres): ridges 4 to 11 cm long that run slanting round the arm, one flank steep, a shallow trough beside it; most of them between cuff and elbow, small gathers right behind the band"""
    rng=np.random.default_rng(seed);H=np.zeros(np.shape(u),'f');V1=float(v.max())
    for k in range(n):
        g=k<14;cv=rng.uniform(.006,.022) if g else (rng.uniform(.03,top) if rng.random()<.72 else rng.uniform(top,V1*.85));L=rng.uniform(.018,.04) if g else rng.uniform(.038,.105);w=rng.uniform(.0035,.0065) if g else rng.uniform(.0065,.0135)
        a=rng.normal(1.15,.25)*rng.choice([-1,1]) if g else (np.radians(rng.normal(36,13))*(1 if rng.random()<.76 else -1));cu=rng.uniform(0,C);du=(u-cu+C/2)%C-C/2;dv=v-cv;near=(np.abs(du)<L*1.6)&(np.abs(dv)<L*1.6)
        if not near.any(): continue
        x=du[near]*np.cos(a)+dv[near]*np.sin(a);y=-du[near]*np.sin(a)+dv[near]*np.cos(a);y=y-rng.normal(0,.35)*x*x/L-rng.normal(0,.09)*L*np.sin(x/L*4+rng.uniform(0,6));ww=w*(1+.55*np.clip(x/L,-1,1)*rng.uniform(-1,1));st=rng.uniform(.45,.8)*(1 if rng.random()<.5 else -1)
        yy=np.where(y*np.sign(st)>0,y/abs(st),y);f=np.exp(-(x/(L*.62))**2-(np.abs(x)/(L*1.05))**6);A=w*rng.uniform(.34,.55)*amp
        H[near]+=(A*f*(np.exp(-(yy/ww)**2)-.38*np.exp(-((yy+1.55*ww*np.sign(st))/(1.1*ww))**2))).astype('f')
    return H
def _cr(X,t):
    """Catmull-Rom along axis 0 at places t (rows)"""
    n=len(X);i=np.clip(np.floor(t).astype(int),0,n-2);f=(t-i).reshape((-1,)+(1,)*(X.ndim-1));g=lambda k:X[np.clip(i+k,0,n-1)]
    return .5*((2*g(0))+(-g(-1)+g(1))*f+(2*g(-1)-5*g(0)+4*g(1)-g(2))*f*f+(-g(-1)+3*g(0)-3*g(1)+g(2))*f**3)
def refine(P,R2,N2):
    """grid of a tube (rows, around, 3) on a finer grid"""
    R,N=P.shape[:2];Q=_cr(P,np.linspace(0,R-1,R2));Q=np.concatenate([Q[:,-3:],Q,Q[:,:4]],1).swapaxes(0,1);return _cr(Q,np.arange(N2)*N/N2+3).swapaxes(0,1)
def tubenormal(P):
    n=np.cross(np.roll(P,-1,1)-np.roll(P,1,1),np.gradient(P,axis=0));n/=np.linalg.norm(n,axis=2)[...,None]+1e-15;return -n if ((P-P.mean(1,keepdims=True))*n).sum()<0 else n
def flat(P):
    """flat pattern of the tube: u around, v along, and its mean length round"""
    R,N=P.shape[:2];C=float(np.linalg.norm(np.roll(P,-1,1)-P,axis=2).sum(1).mean());L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=2).mean(1))];u,v=np.meshgrid(np.arange(N)/N*C,L);return u,v,C
