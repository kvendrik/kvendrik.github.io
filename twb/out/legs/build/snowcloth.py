"""Snow on the trousers. density() is one soft field in pattern space, 0..1: how much powder lies here. Everything follows it: the painted frost of tex.py (single tiny grains, more of them where it is thick),
crumbs() = loose grains as geometry, mesh() = a low granular heap only in the thickest middle of a patch. So a patch has no edge: it thins out grain by grain."""
import numpy as np,cv2
from pattern import *
T='../tmp/'; sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# patches: (metres from the outer seam, metres from the waist, reach along the leg, reach across, turn in degrees, strength 0..1)
CLUMPS={'FL':[(.100,.588,.021,.032,-14,2.3),(.146,.612,.012,.020,12,1.0),(.215,.668,.010,.018,-20,.80),(.235,.590,.008,.014,10,.45),(.175,.505,.008,.016,-8,.45),(.120,.835,.010,.040,4,.50),(.18,1.06,.012,.045,8,.66)],
        'FR':[(.195,.586,.019,.030,12,2.2),(.160,.606,.010,.018,-16,.9),(.120,.672,.011,.018,20,.75),(.085,.560,.007,.013,0,.42),(.110,.500,.008,.015,15,.42),(.155,.840,.010,.040,-6,.50),(.14,1.062,.012,.045,-8,.66)],'BL':[],'BR':[]}      # version 7: round the top of the bent knee (y .66) and on the side of the thigh he looks at
_c={}
def maps(k):
    if k not in _c:
        import folds as F
        z=np.load(T+'state2.npz'); I=z['I'][PANELS.index(k)]; G=z['x'][I]; n=F.nrm(G); n=-n if PANELS.index(k) in(0,3) else n
        sm=lambda q:np.stack([cv2.GaussianBlur(G[...,c],(0,0),q,borderType=cv2.BORDER_REPLICATE) for c in range(3)],-1); cr=((G-sm(7.))*n).sum(-1); nr,nc=I.shape; p=panel(k[0],nr,nc)
        _c[k]=dict(G=G.astype(np.float32),n=n.astype(np.float32),up=cv2.GaussianBlur(n[...,2],(0,0),2.).astype(np.float32),cr=cr.astype(np.float32),w=p[:,-1,0],drop=p[:,-1,1]-np.linspace(0,LEN,nr),nr=nr,nc=nc)
    return _c[k]
def at(k,name,X,Y,mode=cv2.INTER_LINEAR):
    m=maps(k); yy=np.linspace(0,LEN,m['nr']); w=np.interp(Y,yy,m['w']); s=np.clip(X/w,0,1); r=(Y-s*np.interp(Y,yy,m['drop']))/LEN*(m['nr']-1)
    return cv2.remap(m[name],(s*(m['nc']-1)).astype(np.float32),r.astype(np.float32),mode,borderMode=cv2.BORDER_REPLICATE)
def density(k,X,Y):
    from tex import field
    sd=300+PANELS.index(k)*7; up=at(k,'up',X,Y); cr=at(k,'cr',X,Y); n0=field(X,Y,.024,sd,3,.6); n1=field(X,Y,.0085,sd+1,3,.65); n2=field(X,Y,.0030,sd+2,3,.7); D=np.zeros(X.shape,np.float32); wx=.010*field(X,Y,.022,sd+3,3,.6); wy=.010*field(X,Y,.022,sd+4,3,.6)
    for x,y,a,b,an,h in CLUMPS[k]:
        c,s=np.cos(np.radians(an)),np.sin(np.radians(an)); dx=X+wx-x;dy=Y+wy-y; r=np.sqrt(((c*dx+s*dy)/b)**2+((-s*dx+c*dy)/a)**2); D=np.maximum(D,h*np.exp(-.95*r**1.3))
    D=D*np.clip(.66+.34*n0+.42*n1+.26*n2,.0,1.45)*sst(.02,.45,up)      # broken up into separate clumps and grains (round 7: before it was one crust)
    s_=np.clip(X/.30,0,1); knee=np.exp(-((Y-.668)/.045)**2)*np.exp(-((X-.155)/.085)**2) if k[0]=='F' else 0; D=D+sst(.50,.97,up)*(.035+.42*knee*sst(.60,.93,up))*np.clip(.45+.55*n0+.40*n1+.30*n2,0,1.9)
    if k[0]=='F':        # powder stays lying against the raised seams of the knee
        for q in seams('F')[:2]: d=Y-np.interp(X,q[:,0],q[:,1]); D=D+.42*np.exp(-(np.where(d>0,d/.0030,d/.007))**2)*np.clip(.15+.75*n0+.5*n1,0,1.2)*sst(.25,.7,up)
    D=D+np.clip(-cr/.0030,0,1.2)*sst(.35,.8,up)*.26*np.clip(.5+.9*n0+.5*n1,0,1.5)   # a little lies in the folds that look up
    return np.clip(D*sst(.42,.50,Y),0,1.25).astype(np.float32)
def thickness(k,X,Y,D=None):
    from tex import field
    D=density(k,X,Y) if D is None else D; sd=360+PANELS.index(k)*7; return (.0052*sst(.66,1.18,cv2.GaussianBlur(D.astype(np.float32),(0,0),2.5)+.13*field(X,Y,.007,sd,3,.7))).astype(np.float32)
def cover_at(k,X,Y):
    """the density for the painter, computed at a coarser step"""
    q=4 if X.shape[0]>1500 else 2; t=density(k,X[::q,::q],Y[::q,::q]) if k[0]=='F' else np.zeros_like(X[::q,::q]); return cv2.resize(t,(X.shape[1],X.shape[0]),interpolation=cv2.INTER_LINEAR)
def mesh(k,step=.00125):
    """the granular heap in the middle of the thickest patches (position, normal, pattern place, faces)"""
    from tex import field,splat
    m=maps(k); X,Y=np.meshgrid(np.arange(.004,m['w'].max()-.004,step).astype(np.float32),np.arange(.56,LEN-.012,step).astype(np.float32)); inside=X<np.interp(Y,np.linspace(0,LEN,m['nr']),m['w'])-.003; D=density(k,X,Y)*inside; t=thickness(k,X,Y,D)*inside; r=np.random.default_rng(5+PANELS.index(k))
    g=np.zeros(X.shape,np.float32); q_=int(X.size*step*step*3.4e6); px=r.uniform(0,X.shape[1]-1,q_);py=r.uniform(0,X.shape[0]-1,q_); soft=np.clip((D-.16)/.84,0,1)**1.9*.80; ok=r.random(q_)<soft[py.astype(int),px.astype(int)]; px=px[ok];py=py[ok]; n_=len(px)
    rad=np.clip(.00062*r.lognormal(0,.42,n_),.00052,.0019); splat(g,px,py,rad/step,rad*r.uniform(.6,1.15,n_),r.uniform(.75,1.3,n_),r.uniform(0,3.1,n_),np.full(n_,.6)); g=g*inside
    G=at(k,'G',X,Y,cv2.INTER_CUBIC); n=at(k,'n',X,Y,cv2.INTER_CUBIC); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9; h=g*.95+t*(g>0); on=g>.00022; hh=np.where(on,h,-.0006); P=G+n*hh[...,None]
    q=on[:-1,:-1]|on[1:,:-1]|on[:-1,1:]|on[1:,1:]; ids=np.arange(X.size).reshape(X.shape); a,b,c,d=ids[:-1,:-1][q],ids[:-1,1:][q],ids[1:,1:][q],ids[1:,:-1][q]; f=np.concatenate([np.stack([a,b,c],1),np.stack([a,c,d],1)])
    P=P.reshape(-1,3); fn=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]); 
    if (fn*n.reshape(-1,3)[f[:,0]]).sum()<0: f=f[:,::-1]; fn=-fn
    N=np.zeros_like(P)
    for i_ in range(3):
        for c_ in range(3): np.add.at(N[:,c_],f[:,i_],fn[:,c_])
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12; N=N*.85+n.reshape(-1,3)*.15; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12; u,inv=np.unique(f,return_inverse=True); return P[u],N[u],np.stack([X.ravel()[u],Y.ravel()[u]],1),inv.reshape(-1,3),np.clip(.50+.50*np.clip(g.ravel()[u]/.0010,0,1),0,1)
def crumbs(k,n=1500):
    """loose grains, as many as the density says: position, normal, y, radius"""
    m=maps(k); r=np.random.default_rng(90+PANELS.index(k)); X=r.uniform(.006,m['w'].max()-.006,(500,800)).astype(np.float32);Y=r.uniform(.44,LEN-.015,(500,800)).astype(np.float32); D=density(k,X,Y); t=thickness(k,X,Y,D)
    pr=np.clip(D,0,1)**1.25*(X<np.interp(Y,np.linspace(0,LEN,m['nr']),m['w'])-.006); ok=np.flatnonzero(r.random(pr.size)<pr.ravel()/pr.sum()*n); X=X.ravel()[ok][None];Y=Y.ravel()[ok][None]; t=t.ravel()[ok]; d=D.ravel()[ok]; G=at(k,'G',X,Y,cv2.INTER_CUBIC)[0]; N=at(k,'n',X,Y)[0]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    rad=np.clip(.00034*r.lognormal(0,.42,len(ok))*(1+.4*d),.00022,.0010); return G+N*(t*.9+rad*.35)[:,None],N,Y[0],rad
if __name__=='__main__':
    for k in('FL','FR'): P,N,U,f,_=mesh(k); print(k,len(f),'tris',len(P)); print(len(crumbs(k)[0]))
