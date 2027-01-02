"""Fast grey pictures of a simulated state without the browser: clay.py <state name> out.png [views abcdef]"""
import numpy as np,sys,cv2
from numba import njit
@njit(cache=True)
def rast(P,N,F,W,H,Z,O):
    for f in range(len(F)):
        a,b,c=F[f]
        if P[a,2]<.02 or P[b,2]<.02 or P[c,2]<.02: continue
        x0,y0,x1,y1,x2,y2=P[a,0],P[a,1],P[b,0],P[b,1],P[c,0],P[c,1]; d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(d)<1e-9: continue
        for y in range(max(0,int(min(y0,y1,y2))),min(H,int(max(y0,y1,y2))+2)):
            for x in range(max(0,int(min(x0,x1,x2))),min(W,int(max(x0,x1,x2))+2)):
                u=((x1-x)*(y2-y)-(x2-x)*(y1-y))/d;v=((x2-x)*(y0-y)-(x0-x)*(y2-y))/d;w=1-u-v
                if u>=-1e-6 and v>=-1e-6 and w>=-1e-6:
                    z=1/(u/P[a,2]+v/P[b,2]+w/P[c,2])
                    if z<Z[y,x]:
                        Z[y,x]=z
                        for q in range(3): O[y,x,q]=u*N[a,q]+v*N[b,q]+w*N[c,q]
VIEWS=dict(a=((0,0,.8),(0,1,-.392),60),b=((0,0,.8),(.21,.6,.35),45),c=((0,0,.8),(0,.8,.3),56),d=((0,0,.8),(0,.15,0),60),e=((0,0,.8),(-.25,.45,.3),34),f=((.55,1.25,.62),(-.03,.4,.2),36),h=((.35,1.05,.35),(.15,.62,.12),26),i=((0,.55,.5),(-.35,.62,.12),30),j=((0,.0,.8),(0,.12,.2),40),R=((.05,.2,.55),(.24,.66,.10),26),L=((-.05,.2,.55),(-.262,.66,.10),26),M=((-.7,1.0,.35),(-.25,.55,.15),30),N=((.75,1.0,.35),(.25,.55,.15),30))
def view(x,n,F,cam,to,fov,W=1200,H=675):
    c=np.array(cam,float);f=np.array(to,float)-c;f/=np.linalg.norm(f);r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f);d=x-c;s=2*(H/2)/np.tan(np.radians(fov/2))/2
    z=d@f; P=np.stack([W/2+d@r/np.maximum(z,1e-3)*s,H/2-d@u/np.maximum(z,1e-3)*s,z],1); Z=np.full((H,W),1e9);O=np.zeros((H,W,3)); rast(P,n,F,W,H,Z,O)
    yy,xx=np.mgrid[0:H,0:W]; v=f[None,None]+((xx-W/2)/s)[...,None]*r-((yy-H/2)/s)[...,None]*u; O/=np.linalg.norm(O,axis=-1,keepdims=True)+1e-9; O*=np.where((O*v).sum(-1)>0,-1,1)[...,None]
    l=np.array([.5,.48,.72]);l/=np.linalg.norm(l); dif=np.clip((O@l)*.8+.2,0,1); sky=.5+.5*O[...,2]; col=.12+.42*sky[...,None]*np.array([1.,.95,.9])+.50*dif[...,None]*np.array([.85,.95,1.05]); g=cv2.GaussianBlur(np.minimum(Z,3),(0,0),9); m=Z<1e8
    col*=(1-.45*np.clip((np.minimum(Z,3)-g)/.05,0,1))[...,None]; return np.where(m[...,None],np.clip(col,0,1),[.85,.80,.76])*255
import json,os
BOOTS=os.environ.get('BOOTS')
def scene(x,n,F,t,W=960,H=540):
    """the same grey picture through the camera of the opening at time t"""
    o={q['t']:q for q in json.load(open('data/arms.json'))}[t]; M=np.array(o['cam']).reshape(4,4).T; R=M[:3,:3]; c=M[:3,3]; g=lambda v:np.array([v[0],-v[2],v[1]]); f=-g(R[:,2]); r=g(R[:,0]); u=g(R[:,1]); c=g(c); s=(H/2)/np.tan(np.radians(o['fov']/2)); d=x-c; z=d@f
    P=np.stack([W/2+d@r/np.maximum(z,1e-3)*s,H/2-d@u/np.maximum(z,1e-3)*s,z],1); Z=np.full((H,W),1e9);O=np.zeros((H,W,3)); rast(P,n,F,W,H,Z,O); return shade(O,Z,f,r,u,s,W,H)
def shade(O,Z,f,r,u,s,W,H):
    yy,xx=np.mgrid[0:H,0:W]; v=f[None,None]+((xx-W/2)/s)[...,None]*r-((yy-H/2)/s)[...,None]*u; O/=np.linalg.norm(O,axis=-1,keepdims=True)+1e-9; O*=np.where((O*v).sum(-1)>0,-1,1)[...,None]
    l=np.array([.5,.48,.72]);l/=np.linalg.norm(l); dif=np.clip((O@l)*.8+.2,0,1); sky=.5+.5*O[...,2]; col=.12+.42*sky[...,None]*np.array([1.,.95,.9])+.50*dif[...,None]*np.array([.85,.95,1.05]); g=cv2.GaussianBlur(np.minimum(Z,3),(0,0),9); m=Z<1e8
    col*=(1-.45*np.clip((np.minimum(Z,3)-g)/.05,0,1))[...,None]; return np.where(m[...,None],np.clip(col,0,1),[.85,.80,.76])*255
def load(name):
    z=np.load(name if '/' in name else f'../tmp/{name}.npz'); x=z['x'];I=z['I'];J=z['JI'];nT=int(z['nT'])
    def q(G): a,b,c,d=G[:-1,:-1],G[:-1,1:],G[1:,1:],G[1:,:-1]; return np.stack([a,b,c,a,c,d],-1).reshape(-1,3)
    F=[q(I[k])[:,::-1] if k in(0,3) else q(I[k]) for k in range(4)]+[q(np.concatenate([J,J[:,:1]],1)+nT)]; F=np.concatenate(F); n=np.zeros_like(x);fn=np.cross(x[F[:,1]]-x[F[:,0]],x[F[:,2]]-x[F[:,0]])
    for c in range(3): np.add.at(n,F[:,c],fn)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
    if BOOTS:
        for s in 'RL': b=np.load(f'../tmp/boot_{s}.npz'); F=np.concatenate([F,b['f']+len(x)]); x=np.concatenate([x,b['x']]); n=np.concatenate([n,b['n']])
    return x,n,F
if __name__=='__main__':
    ims=[]
    for nm in sys.argv[1].split(','):
        x,n,F=load(nm); ims.append([scene(x,n,F,float(k)) if k[0].isdigit() else view(x,n,F,*VIEWS[k],W=960,H=540) for k in (sys.argv[3].split(',') if len(sys.argv)>3 else list('abcdef'))])
    if len(ims)==1: r=ims[0]; r=r+[r[0]*0]*(len(r)%2); im=np.vstack([np.hstack(r[i:i+2]) for i in range(0,len(r),2)]) if len(r)>1 else r[0]
    else: im=np.vstack([np.hstack([b[i] for b in ims]) for i in range(len(ims[0]))])
    cv2.imwrite(sys.argv[2],im)
