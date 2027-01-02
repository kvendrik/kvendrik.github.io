# headscarf, knitted hat, neck scarf: cloth laid round a head by rays from its middle
from lib import *
def bvh(P,T): return BVHTree.FromPolygons(P.tolist(),T.tolist())
def headscarf(P,T,c,nu=48,nv=22,top=.62,side=.86,chin=1.12,thick=.010,seed=1,puff=1.):
    "tied under the chin. c = middle of the head. a = angle round the face (0 = chin, pi = forehead), th = from the face backwards. top/side/chin: where the rim lies (radians from straight ahead)"
    bv=bvh(P,T); r=np.random.default_rng(seed); a=np.linspace(0,2*np.pi,nu+1); v=np.linspace(0,1,nv); A,Vv=np.meshgrid(a,v); up=-np.cos(A); s_=np.abs(np.sin(A)); rim=np.where(up>0,top*up**2+side*(1-up**2),chin*up**2+side*(1-up**2)); th=rim+(np.pi-rim)*Vv**.85; d=np.stack([np.sin(th)*np.sin(A),np.sin(th)*up,np.cos(th)],-1)
    R=np.array([[far(bv,c,q) for q in row] for row in d]); R=np.where(R<.05,.10,R); down=np.clip(-d[...,1],0,1); R=np.minimum(R,.125+.03*(1-down)); R=blur(R,3); ph=r.uniform(0,6.28,6)
    # folds run from the knot under the chin up and back over the head
    f=.0042*np.sin(A*9+ph[0]+2.1*Vv)*s_+.0030*np.sin(A*15+ph[1]-3*Vv)*(.4+down)+.0035*np.sin(Vv*11+A*2+ph[2])*np.clip(Vv*2,0,1)
    R=R+thick+puff*f+.006*np.exp(-(Vv/.05)**2); m=grid(c+d*R[...,None],np.stack([A/(2*np.pi)*2.,Vv*1.],-1),True)
    # the hem turns in, so that the cloth has an edge
    h=c+d[0]*(R[0]-.016)[:,None]-np.array([0,0,.004]); e=grid(np.stack([h,(c+d*R[...,None])[0]]),np.stack([np.stack([a/(2*np.pi)*2,a*0-.03],-1),np.stack([a/(2*np.pi)*2,a*0],-1)]),True); return join([m,e]),(c+d*R[...,None])[0,0]
def knot(p,seed=1,s=1.,n=2):
    "knot and tails under the chin"
    r=np.random.default_rng(seed); L=[]; u=np.linspace(0,2*np.pi,11); v=np.linspace(0,np.pi,7); U,Vv=np.meshgrid(u,v); q=np.stack([.021*np.sin(Vv)*np.sin(U)*1.25,.021*np.cos(Vv),.018*np.sin(Vv)*np.cos(U)],-1)*s; L.append(grid(p+q,np.stack([U*.05,Vv*.05],-1),True))
    for sd in(-1,1):
        t=np.linspace(0,1,9); w=np.linspace(-1,1,5); X=[]
        for k in t: ce=p+np.array([sd*(.012+.045*k),-.012-.115*k,.010+.016*np.sin(k*2.6)-.02*k])*s; hw=(.010+.026*k)*s; X.append([ce+np.array([z*hw,-.010*abs(z)*k,.006*np.cos(z*3+k*5+sd)]) for z in w])
        X=np.array(X); L+=[grid(X),flip(grid(X.copy()-np.array([0,0,.003])))]
    for m in L[1:]: m['UV']=m['UV']*[.25,.35]
    return join(L)
def cap(P,T,c,nu=44,nv=18,front=.42,back=-.15,thick=.011,rib=.0022,fold=True,seed=2,pom=0.,tall=1.):
    "knitted hat: from the crown down to a rim, front/back = height of the rim (as sine of the angle) over the middle of the head"
    bv=bvh(P,T); a=np.linspace(0,2*np.pi,nu+1); v=np.linspace(0,1,nv); A,Vv=np.meshgrid(a,v); hz=back+(front-back)*(.5+.5*np.cos(A))**1.2; top=np.pi/2; el=top+(np.arcsin(hz)-top)*Vv; d=np.stack([np.cos(el)*np.sin(A),np.sin(el),np.cos(el)*np.cos(A)],-1); R=np.array([[far(bv,c,q) for q in row] for row in d]); R=np.where(R<.05,.10,R); R[0]=R[0].mean(); R=blur(R,4); R[:,-1]=R[:,0]; r=np.random.default_rng(seed); R=R+thick+.004*np.sin(A*3+1)*np.sin(Vv*5)+rib*np.sin(A*22)*sm(.15,.5,Vv)
    if tall!=1.: R=R*(1+(tall-1)*sm(.75,0,Vv))
    if fold: R+=.009*sm(.62,.68,Vv)
    L=[grid(c+d*R[...,None],np.stack([A/(2*np.pi)*2,Vv*.8],-1),True)]; h=c+d[-1]*(R[-1]-.018)[:,None]; L.append(grid(np.stack([(c+d*R[...,None])[-1],h]),np.stack([np.stack([a*0,a*0],-1)]*2),True)); 
    if pom:
        u=np.linspace(0,2*np.pi,11); w=np.linspace(0,np.pi,7); U,Wv=np.meshgrid(u,w); q=np.stack([np.sin(Wv)*np.sin(U),np.cos(Wv),np.sin(Wv)*np.cos(U)],-1)*(pom*(1+.12*np.sin(U*5)*np.sin(Wv*6)))[...,None]; L.append(grid(c+np.array([0,R[0].mean()+pom*.7,0])+q,np.stack([U*.3,Wv*.3],-1),True))
    return join([flip(x) if False else x for x in L])
def neckscarf(c,rx=.082,rz=.090,h=.085,thick=.030,seed=3,nu=40,nv=14,lay=2,tilt=.25,tail=True):
    "wool scarf wound round the neck, c = middle of the neck"
    r=np.random.default_rng(seed); L=[]; u=np.linspace(0,2*np.pi,nu+1); w=np.linspace(0,2*np.pi,nv+1); U,Wv=np.meshgrid(u,w)
    for k in range(lay):
        ph=r.uniform(0,6.28,3); b=thick*(1+.18*np.sin(U*3+ph[0])+.10*np.sin(U*7+ph[1])); y=(k-(lay-1)/2)*h*.62+tilt*.05*np.cos(U+k)-.030*np.cos(U)*(1-k*.5); fo=1+.09*np.sin(Wv*5+U*2+ph[2]); x=(rx+.010*(1-k)+b*np.cos(Wv)*.8*fo)*np.sin(U); z=(rz+.010*(1-k)+b*np.cos(Wv)*.8*fo)*np.cos(U); L.append(grid(c+np.stack([x,y+b*np.sin(Wv)*1.05*fo,z],-1),np.stack([U/(2*np.pi)*3,Wv/(2*np.pi)*.8],-1),True))
    if tail:
        t=np.linspace(0,1,9); q=np.linspace(-1,1,5); X=np.array([[c+np.array([.045+.01*k+z*.040,-.03-.26*k,rz+thick*.9+.012*np.sin(k*5)+.006*np.cos(z*2.5)-.006*z*z]) for z in q] for k in t]); g=grid(X); g['UV']=g['UV']*[.4,1.2]; L.append(flip(g))
    for m in L[:lay]: pass
    return join(L)
def outward(m,c):
    "turns every triangle so that it looks away from c"
    f=np.cross(m['P'][m['I'][:,1]]-m['P'][m['I'][:,0]],m['P'][m['I'][:,2]]-m['P'][m['I'][:,0]]); g=m['P'][m['I']].mean(1)-c; b=(f*g).sum(1)<0; m['I'][b]=m['I'][b][:,::-1]; m['N']=vnorm(m['P'],m['I']); return m
