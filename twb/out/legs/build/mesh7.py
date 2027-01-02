"""Version 7: the game net of the trousers. Fine cloth (state2.npz, 2.5 mm) -> pieces of the picture -> few triangles; the picture carries the difference.
CHARTS: what he can see (vis7.py) gets nearly the whole picture, the rest a small corner. python mesh7.py plan|make"""
import numpy as np,sys,json,base64,subprocess,os,itertools
from pattern import *; from body import *
T='../tmp/'; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x)-a)/(b-a),0,1))
FL=[True,False,False,True]; PAGE=2048; PAD=5
CUTS=[('F',.36,.775,0,1,1.),('F',.775,LEN,.0,1,.86),('B',.775,LEN,.20,1,.86),('B',.30,.775,.62,1,.58),('F',.17,.36,.0,1,.55)]
def quads(G,flip=False):
    a,b,c,d=G[:-1,:-1],G[:-1,1:],G[1:,1:],G[1:,:-1]; t=np.stack([a,b,c,a,c,d],-1).reshape(-1,3); return t[:,::-1] if flip else t
def cloth_():
    z=np.load(T+'state2.npz'); x=z['x'].copy();I=z['I'];JI=z['JI'];nT=int(z['nT']); JG=np.concatenate([JI,JI[:,:1]],1)+nT
    f=np.concatenate([quads(I[k],FL[k]) for k in range(4)]+[quads(JG,True)]); fn=np.cross(x[f[:,1]]-x[f[:,0]],x[f[:,2]]-x[f[:,0]]); N=np.zeros_like(x)
    for c in range(3): np.add.at(N,f[:,c],fn)
    return x,N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12),I,JI,JG,nT
def pack(R,page):
    """places for rectangles (w,h) on a page: best corner first; None when they do not fit"""
    best=None
    for order in itertools.islice(itertools.permutations(sorted(range(len(R)),key=lambda i:-R[i][1])),0,2500):
        free=[(0,0,page,page)];pos={}
        for i in order:
            w,h=R[i]; c=[(q[1]+h,q[0],q) for q in free if q[2]>=w and q[3]>=h]
            if not c: break
            _,_,q=min(c); X,Y=q[0],q[1]; pos[i]=(X,Y); N_=[]
            for a,b,ww,hh in free:
                if X>=a+ww or X+w<=a or Y>=b+hh or Y+h<=b: N_.append((a,b,ww,hh)); continue
                if X>a: N_.append((a,b,X-a,hh))
                if X+w<a+ww: N_.append((X+w,b,a+ww-X-w,hh))
                if Y>b: N_.append((a,b,ww,Y-b))
                if Y+h<b+hh: N_.append((a,Y+h,ww,b+hh-Y-h))
            free=[r for r in set(N_) if not any(r!=s and r[0]>=s[0] and r[1]>=s[1] and r[0]+r[2]<=s[0]+s[2] and r[1]+r[3]<=s[1]+s[3] for s in N_)]
        else: return pos
    return None
def plan(verbose=True):
    """rows and columns of every panel that he can see -> charts.json"""
    V=np.load(T+'vis.npz')['v']; x,N,I,JI,JG,nT=cloth_(); nr,nc=I.shape[1:]; from scipy.ndimage import binary_dilation,binary_opening
    # chosen with vis7.py: (front or back, from y, to y, from and to part of the width (0 = outer seam), share of the sharpness)
    C=[]
    for sd in 'RL':
        for kd,a,b,s0,s1,w in CUTS: C.append(dict(panel=kd+sd,r0=int(round(a/LEN*(nr-1))),r1=int(round(b/LEN*(nr-1))),c0=int(round(s0*(nc-1))),c1=int(round(s1*(nc-1))),w=w))
    tot=(V[I]>.25); cov=np.zeros_like(tot)
    for c in C: cov[PANELS.index(c['panel']),c['r0']:c['r1']+1,c['c0']:c['c1']+1]=1
    print('seen but not in a sharp piece: %.1f %%'%(100*(tot&~cov)[:,int(.17/LEN*nr):].sum()/tot[:,int(.17/LEN*nr):].sum()))
    def size(c,ppm):
        P=panel(c['panel'][0],nr,nc)[c['r0']:c['r1']+1,c['c0']:c['c1']+1]; lo=P.reshape(-1,2).min(0);hi=P.reshape(-1,2).max(0); q=ppm*c['w']; return lo,(int((hi[0]-lo[0])*q)+2*PAD+1,int((hi[1]-lo[1])*q)+2*PAD+1)
    rest=[dict(panel=k,r0=int(.10/LEN*(nr-1)),r1=nr-1,c0=0,c1=nc-1,w=0) for k in PANELS]; RP=110
    def all_(ppm): return [size(c,ppm)[1] for c in C]+[ (int(size(dict(c,w=1.),RP)[1][0]),int(size(dict(c,w=1.),RP)[1][1])) for c in rest]+[(60,60)]
    lo,hi=800,5000
    while hi-lo>8:
        m=(lo+hi)//2; lo,hi=(m,hi) if pack(all_(m),PAGE) else (lo,m)
    pos=pack(all_(lo),PAGE); O=[]
    for i,c in enumerate(C+rest):
        q=lo*c['w'] if i<len(C) else RP; l,(w,h)=size(dict(c,w=1.),q); O.append(dict(c,ppm=float(q),x0=float(l[0]),y0=float(l[1]),ax=pos[i][0],ay=pos[i][1],W=w,H=h,rest=i>=len(C)))
    json.dump(dict(charts=O,dark=[(pos[len(C+rest)][0]+30)/PAGE,(pos[len(C+rest)][1]+30)/PAGE],page=PAGE),open(T+'charts.json','w'),indent=0)
    if verbose:
        for c in O: print(c['panel'],'rest' if c['rest'] else '','y %.2f-%.2f'%(c['r0']/(nr-1)*LEN,c['r1']/(nr-1)*LEN),'cols',c['c0'],c['c1'],'px',c['W'],c['H'],'at',c['ax'],c['ay'],'px/m',round(c['ppm']))
    return O
def make(seen=62000,hidden=6000):
    J=json.load(open(T+'charts.json')); C=J['charts']; V=np.load(T+'vis.npz')['v']; x,N,I,JI,JG,nT=cloth_(); nr,nc=I.shape[1:]; ys=np.linspace(0,LEN,nr); from scipy.ndimage import binary_dilation
    X=[];NN=[];UV=[];CH=[];YY=[];SEEN=[];F=[];SD=[]; base=0
    def add(p,n_,uv,ch,y,seen_,f,sd):
        nonlocal base; X.append(p);NN.append(n_);UV.append(uv);CH.append(np.full(len(p),ch));YY.append(y);SEEN.append(seen_);SD.append(np.full(len(p),sd));F.append(f+base); base+=len(p)
    for p,k in enumerate(PANELS):
        P=panel(k[0],nr,nc); sv=binary_dilation(V[I[p]]>.25,iterations=4); own=np.full((nr-1,nc-1),-1); ids=[i for i,c in enumerate(C) if c['panel']==k]
        for i in ids:
            if C[i]['rest']: rest=i; continue
            c=C[i]; q=own[c['r0']:c['r1'],c['c0']:c['c1']]; q[q<0]=i
        q=own[C[rest]['r0']:C[rest]['r1']]; q[q<0]=rest
        for i in ids:
            c=C[i]; m=own==i
            if not m.any(): continue
            g=np.arange(nr*nc).reshape(nr,nc); a,b,c_,d=g[:-1,:-1][m],g[:-1,1:][m],g[1:,1:][m],g[1:,:-1][m]; f=np.concatenate([np.stack([a,b,c_],1),np.stack([a,c_,d],1)]); f=f[:,::-1] if FL[p] else f; us,inv=np.unique(f,return_inverse=True)
            r,cc=us//nc,us%nc; vid=I[p].ravel()[us]; uv=np.stack([(P[r,cc,0]-c['x0'])*c['ppm']+c['ax']+PAD,(P[r,cc,1]-c['y0'])*c['ppm']+c['ay']+PAD],1)/PAGE; add(x[vid],N[vid],uv,i,ys[r],sv[r,cc]&(not c['rest']),inv.reshape(-1,3),ord(k[1]))
        # the hem: turned in, then closed against the boot, so there is no slit to look into. Its last rows are dark
        s=k[1]; e=x[I[p][-1]];en=N[I[p][-1]]; d=e-x[I[p][-3]]; d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; ax_=n(ANK[s]-KNEE[s]); c=ANK[s]+np.array([0,.012,0]); q=e-c; inw=-(q-np.outer(q@ax_,ax_)); il=np.linalg.norm(inw,axis=1,keepdims=True); inw/=il+1e-9; m=nc
        last=[i for i in ids if not C[i]['rest'] and C[i]['r1']==nr-1]; cc=C[last[0] if last else rest]; uv=np.stack([(P[-1,:,0]-cc['x0'])*cc['ppm']+cc['ax']+PAD,(P[-1,:,1]-cc['y0'])*cc['ppm']+cc['ay']+PAD],1)/PAGE; dk=np.tile(J['dark'],(m,1))
        R=[(e,en,uv),(e-en*.0008+d*.0011,d,uv),(e-en*.0024+d*.0004,-en,dk),(e-en*.0036-d*.0040,-en,dk),(e+inw*np.minimum(il*.25,.012)-d*.008,d,dk),(e+inw*il*.62-d*.012,d,dk)]
        sn=sv[-1]&bool(last); g=np.arange(len(R)*m).reshape(len(R),m); f=quads(g,FL[p]); add(np.concatenate([r[0] for r in R]),np.concatenate([r[1] for r in R]),np.concatenate([r[2] for r in R]),-1,np.full(len(R)*m,LEN),np.tile(sn,len(R)),f,ord(k[1]))
    X,NN,UV=[np.concatenate(v).astype(np.float32) for v in(X,NN,UV)]; CH=np.concatenate(CH);YY=np.concatenate(YY);SEEN=np.concatenate(SEEN).astype(np.uint8);SD=np.concatenate(SD);F=np.concatenate(F).astype(np.uint32)
    b=lambda v:base64.b64encode(v.tobytes()).decode(); json.dump(dict(x=b(X),n=b(NN),uv=b(UV),seen_v=b(SEEN),f=b(F),hidden=hidden,seen=seen,wn=float(os.environ.get('WN',.004))),open(T+'simp_in.json','w'))
    print(subprocess.run(['node','simp.mjs',T+'simp_in.json',T+'simp_out.json'],capture_output=True,text=True).stdout)
    f=np.frombuffer(base64.b64decode(json.load(open(T+'simp_out.json'))['f']),np.uint32).reshape(-1,3).astype(np.int64); us,inv=np.unique(f,return_inverse=True); np.savez(T+'low7.npz',x=X[us],n=NN[us],u=UV[us],ch=CH[us],y=YY[us],sd=SD[us],seen=SEEN[us],f=inv.reshape(-1,3)); print('trousers',len(us),'points',len(f),'triangles')
if __name__=='__main__': {'plan':plan,'make':lambda:make(int(os.environ.get("SEEN",56000)),int(os.environ.get("HIDDEN",6000)))}[sys.argv[1]]()
