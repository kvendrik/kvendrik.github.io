# sews texture together from pieces of an example: the joint between two pieces runs where they agree best (minimum cut), then the whole is solved from its slopes so that no joint can show
import numpy as np,cv2,maxflow,scipy.sparse as S,scipy.sparse.linalg as SL
def sew(img,ok,fill,block=260,step=120,rows=60,seed=0,tries=1200,keep=None,wrap=False):
    """fills `fill` of img (h,w,c) with pieces from where ok. rows: a piece comes from at most this many rows away. returns (offsets y, offsets x): where each pixel was taken from"""
    R=np.random.default_rng(seed); h,w=fill.shape; oy,ox=np.mgrid[0:h,0:w].astype(np.int32); out=img.astype(np.float32).copy(); known=~fill; inte=cv2.integral(ok.astype(np.uint8)); bl=block; used=[]
    free=lambda y,x:inte[y+bl,x+bl]-inte[y,x+bl]-inte[y+bl,x]+inte[y,x]>=bl*bl*lim
    lim=.995
    while True:
        # next piece: where most is missing next to something known
        todo=(~known); 
        if not todo.any(): break
        near=cv2.boxFilter(known.astype(np.float32),-1,(step,step))*todo; near[near>.75]=near[near>.75]*.5+.4; j=int(near.argmax()); cy,cx=divmod(j,w)
        if near.max()<=0: cy,cx=[int(v) for v in np.argwhere(todo)[0]]
        y=int(np.clip(cy-bl//2+R.integers(-20,21),0,h-bl)); x=int(np.clip(cx-bl//2+R.integers(-20,21),0,w-bl)); T=out[y:y+bl,x:x+bl]; kn=known[y:y+bl,x:x+bl]; C=[]
        for mul in(1,2,4,99):
            for _ in range(tries):
                b=int(np.clip(y+R.integers(-rows*mul,rows*mul+1),0,h-bl)); a=int(R.integers(0,w-bl+1))
                if free(b,a) and all(abs(b-u)+abs(a-v)>26 for u,v in used[-14:]): C.append((b,a))
            if len(C)>12: break
        if not C: lim-=.03; assert lim>.6; continue
        kk=cv2.erode(kn.astype(np.uint8),np.ones((3,3)))[::4,::4]; Tq=cv2.GaussianBlur(T*kn[...,None],(0,0),1.5)[::4,::4]; best=[]
        for b,a in C:
            P=img[b:b+bl:4,a:a+bl:4]; best.append((((P-Tq)**2).sum(-1)*kk).sum()/max(kk.sum(),1))
        i=np.argsort(best)[:3]; b,a=C[i[int(R.integers(0,len(i)))]]; used.append((b,a)); P=img[b:b+bl,a:a+bl].astype(np.float32)
        d=np.sqrt(((P-T)**2).sum(-1))+1e-3; d=cv2.GaussianBlur(d,(0,0),1.); g=maxflow.Graph[float](); n=g.add_grid_nodes((bl,bl))
        g.add_grid_edges(n,weights=d,structure=np.array([[0,0,0],[0,0,1],[0,0,0]]),symmetric=True); g.add_grid_edges(n,weights=d,structure=np.array([[0,0,0],[0,0,0],[0,1,0]]),symmetric=True)
        rim=np.zeros((bl,bl),bool); rim[0]=rim[-1]=True; rim[:,0]=rim[:,-1]=True; old=(rim&kn); 
        if keep is not None: old|=keep[y:y+bl,x:x+bl]
        g.add_grid_tedges(n,np.where(old,1e6,0),np.where(~kn,1e6,0)); g.maxflow(); new=g.get_grid_segments(n)|~kn
        T[new]=P[new]; yy,xx=np.mgrid[0:bl,0:bl]; oy[y:y+bl,x:x+bl][new]=(yy+b)[new]; ox[y:y+bl,x:x+bl][new]=(xx+a)[new]; known[y:y+bl,x:x+bl]=True
    return oy,ox,out
def solve(img,oy,ox,base,area,good):
    """img: example, base: picture with the right values outside `area`; inside, the slopes come from the pieces"""
    h,w=area.shape; idx=-np.ones((h,w),np.int64); idx[area]=np.arange(area.sum()); n=int(area.sum()); Y,X=np.nonzero(area); A_d=np.zeros(n); rows=[];cols=[];vals=[]; B=np.zeros((n,img.shape[2]))
    def G(y,x,dy,dx):          # slope from the example, at the place this pixel came from
        b,a=oy[y,x],ox[y,x]; b2,a2=np.clip(b+dy,0,img.shape[0]-1),np.clip(a+dx,0,img.shape[1]-1); return img[b2,a2]-img[b,a],(good[b2,a2]&good[b,a]).astype(np.float32)[:,None]
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
        y2,x2=Y+dy,X+dx; ins=(y2>=0)&(y2<h)&(x2>=0)&(x2<w); y2c,x2c=np.clip(y2,0,h-1),np.clip(x2,0,w-1); g1,m1=G(Y,X,dy,dx); g2,m2=G(y2c,x2c,-dy,-dx); g=(g1*m1-g2*m2)/np.maximum(m1+m2,1); k=np.nonzero(ins)[0]; A_d[k]+=1; B[k]-=g[k]
        j=idx[y2c,x2c]; e=ins&(j>=0); q=np.nonzero(e)[0]; rows.append(q);cols.append(j[q]);vals.append(-np.ones(len(q))); f=np.nonzero(ins&(j<0))[0]; B[f]+=base[y2c[f],x2c[f]]
    A=S.csr_matrix((np.concatenate(vals+[A_d]),(np.concatenate(rows+[np.arange(n)]),np.concatenate(cols+[np.arange(n)]))),(n,n)); out=base.astype(np.float32).copy(); lu=SL.splu(A.tocsc(),permc_spec='MMD_AT_PLUS_A',options=dict(SymmetricMode=True),diag_pivot_thresh=0.)
    for c in range(img.shape[2]): out[...,c][area]=lu.solve(B[:,c])
    return out
