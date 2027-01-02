"""random search for a thumb that lies along the front of the tube (screwGrip); called by poses.py"""
import numpy as np,rig
from rig import BI
def search(H,p,f,goal,along,lo,hi,n=2600,seed=3,wd=1.):
    rng=np.random.default_rng(seed);own=H.own['thumb'][::3];pad=H.pad['thumb',3];best=[]
    def cost(x):
        q=dict(p);q['thumb']=list(x);W=H.W(q);d=f(H.skin(own,W));m=d.min();a=W[BI['thumb3']][:3,1];c=H.skin(pad,W).mean(0);e=(max(0,-m-.0004)/.0006)**2+(max(0,m-.0002)/.0015)**2+(np.linalg.norm(c-goal)/.007)**2*wd+(1-a@along)*9+.35*((x[4]-14)/22)**2+.3*((x[3]-10)/20)**2+.15*(x[2]/22)**2;return e
    lo=np.array(lo,float);hi=np.array(hi,float);X=lo+(hi-lo)*rng.random((n,5));E=np.array([cost(x) for x in X]);o=np.argsort(E)[:12];X,E=X[o],E[o];s=(hi-lo)*.10
    for k in range(60):
        Y=np.clip(X+rng.normal(0,1,X.shape)*s*.955**k,lo,hi);G=np.array([cost(y) for y in Y]);i=G<E;X[i]=Y[i];E[i]=G[i]
    i=E.argmin();return X[i].round(2).tolist(),float(E[i])
