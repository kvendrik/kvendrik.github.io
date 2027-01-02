"""THE cloth of the white suit. One recipe for sleeves (out/hands/build) and trousers and jacket (out/legs/build): colour, print, weave, folds, creases, seams, snow.
Everything works in metres of the flat pattern: X across, Y along, both 2D arrays of one picture piece; per = length after which X closes (a sleeve is a tube), or None.
Heights are metres. Run with scratchpad/legsvenv (numpy, scipy, cv2, numba)."""
import numpy as np,cv2; cv2.setNumThreads(2)
from numba import njit,prange
from scipy.spatial import Delaunay,cKDTree
from scipy.interpolate import PchipInterpolator
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x)-a)/(b-a),0,1))
lin=lambda c:np.where(np.asarray(c)/255.<=.04045,np.asarray(c)/255./12.92,((np.asarray(c)/255.+.055)/1.055)**2.4).astype(np.float32)
srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-9)**(1/2.4)-.055)
gb=lambda a,q:cv2.GaussianBlur(a.astype(np.float32),(0,0),float(max(q,.3)))
# ---- colours (sRGB) of the dry cloth: cold off-white cotton, two pale greys of the print, thread, grime, snow
BASE=lin([209,205,196]); GREY1=lin([170,168,163]); GREY2=lin([146,145,143]); THREAD=lin([196,196,190]); GRIME=lin([122,114,101]); SNOW=lin([236,239,244])
PITCH=.00036          # one thread of the weave (m): a fine plain weave that is only seen from very near (round 7; the twill with ribs of 1.3 mm looked like corduroy)

def noise(X,Y,cell,seed,oct=4,gain=.5,per=None):
    """smooth noise with mean 0 and spread 1; same place of the pattern = same value, whatever picture asks. closes round a tube when per is given"""
    r=np.random.default_rng(seed);o=np.zeros(np.shape(X),np.float32);a=1.;t=0
    for k in range(oct):
        c=cell/2**k;ny=int(1.7/c)+10
        if per: nx=max(3,int(round(per/c)));cx=per/nx
        else: nx=int(1.3/c)+10;cx=c
        if ny*nx>3e7: break
        g=r.standard_normal((ny,nx)).astype(np.float32);ox,oy=r.random(2)
        if per: g=np.concatenate([g[:,-3:],g,g[:,:4]],1);x=((X/cx+ox)%nx)+3
        else: x=(X+.45)/cx+ox+2
        o+=a*cv2.remap(g,x.astype(np.float32),((Y+.25)/c+oy+2).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT);t+=a*a;a*=gain
    return o/np.sqrt(t)/.75
# ---- flat facets: cloth that was folded, washed, dried and sat on is a net of small flat faces with straight creases between them
@njit(cache=True,fastmath=True)
def _tri(P,Z,T,H,x0,y0,dx,dy):
    ny,nx=H.shape
    for q in range(len(T)):
        a,b,c=T[q];ax,ay=P[a];bx,by=P[b];cx,cy=P[c];det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
        if abs(det)<1e-14: continue
        i0=max(0,int(np.ceil((min(ay,by,cy)-y0)/dy)));i1=min(ny-1,int(np.floor((max(ay,by,cy)-y0)/dy)));j0=max(0,int(np.ceil((min(ax,bx,cx)-x0)/dx)));j1=min(nx-1,int(np.floor((max(ax,bx,cx)-x0)/dx)))
        for i in range(i0,i1+1):
            y=y0+i*dy
            for j in range(j0,j1+1):
                x=x0+j*dx;u=((x-ax)*(cy-ay)-(cx-ax)*(y-ay))/det;v=((bx-ax)*(y-ay)-(x-ax)*(by-ay))/det
                if u>=-1e-6 and v>=-1e-6 and u+v<=1+1e-6: H[i,j]=Z[a]+u*(Z[b]-Z[a])+v*(Z[c]-Z[a])
def facets(x,y,cell,seed,per=None,long=1.8,ang=35.,soft=.0009):
    """x,y: the 1D axes of the picture (m). mean 0, about -1..1. long, ang: the faces are longer in this direction (degrees from the length of the cloth)"""
    r=np.random.default_rng(seed);x=np.asarray(x,float);y=np.asarray(y,float);W=per or (x[-1]-x[0]);H=(y[-1]-y[0])+6*cell;y0=y[0]-3*cell;x0=0. if per else x[0]-3*cell;W2=W if per else W+6*cell
    n=int(W2*H/(cell*cell*.72));C=r.random((n*5,2))*[W2,H];keep=[];t=np.tan(np.radians(ang));K=np.array([[1.,0],[0,1./long]])
    G={}
    for p in C:      # even random places (measured in the stretched and slanting frame, so the faces become long and slanting)
        ok=True;g=(int(p[0]//cell),int(p[1]//(cell*long)))
        for i in range(-2,3):
            for j in range(-1,2):
                gx=(g[0]+i)
                for q in G.get((gx%int(np.ceil(W2/cell)) if per else gx,g[1]+j),()):
                    d=p-q;dy_=d[1];d0=d[0]
                    if per: d0=(d0+W/2)%W-W/2
                    s=(d0-dy_*t);
                    if s*s+(dy_/long)**2<cell*cell*.62: ok=False;break
                if not ok: break
            if not ok: break
        if ok: G.setdefault(g,[]).append(p);keep.append(p)
    P=np.array(keep);Z=r.uniform(-1,1,len(P));P=P+[x0,y0]
    if per: P=np.concatenate([P-[W,0],P,P+[W,0]]);Z=np.tile(Z,3)
    S=np.stack([P[:,0]-(P[:,1]-y0)*t*0,P[:,1]],1);T=Delaunay(np.stack([P[:,0]-(P[:,1]-y0)*t,(P[:,1]-y0)/long],1)).simplices.astype(np.int64)
    O=np.zeros((len(y),len(x)),np.float32);dx=(x[-1]-x[0])/(len(x)-1);dy=(y[-1]-y[0])/(len(y)-1);_tri(P.astype(np.float64),Z,T,O,x[0],y[0],dx,dy);return cv2.GaussianBlur(O,(0,0),sigmaX=max(soft/dx,.3),sigmaY=max(soft/dy,.3))
# ---- folds: a fold is a line with a sharp crest; the cloth falls away steeply on one side and slowly on the other and is flat again after that
def line(pts,seed,wob=.004,step=.001):
    """points (x,y) -> smooth uneven line, its length"""
    r=np.random.default_rng(seed);q=np.asarray(pts,float);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];n=max(6,int(d[-1]/step));s=np.linspace(0,d[-1],n);Q=np.stack([PchipInterpolator(d,q[:,k])(s) for k in(0,1)],1) if len(q)>2 else q[0]+(q[-1]-q[0])*(s/d[-1])[:,None]
    T=np.gradient(Q,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-12;m=np.stack([T[:,1],-T[:,0]],1);ph=r.uniform(0,6.3,3);return Q+m*(wob*(np.sin(s/.021+ph[0])*.6+np.sin(s/.0095+ph[1])*.22)*ss(0,.012,s))[:,None],s
def folds(X,Y,F,per=None,p=1.9):
    """F: list of dict(q=line points (n,2), A=height along the line (n,), a=reach of the steep side, b=reach of the other side (m, number or (n,)), side=+1/-1). returns height, and the sideways lean (dx,dy) in metres"""
    H=np.zeros(X.shape,np.float32);LX=np.zeros(X.shape,np.float32);LY=np.zeros(X.shape,np.float32);x1=X[0];y1=Y[:,0]
    for f in F:
        q=f['q'];n=len(q);A=np.broadcast_to(f['A'],(n,));a=np.broadcast_to(f['a'],(n,));b=np.broadcast_to(f['b'],(n,));R=float(max(a.max(),b.max()));T=np.gradient(q,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-12;m=np.stack([T[:,1],-T[:,0]],1)*f.get('side',1);tree=cKDTree(q)
        for sh in ((-per,0,per) if per else (0,)):
            i0,i1=np.searchsorted(y1,[q[:,1].min()-R,q[:,1].max()+R]);j0,j1=np.searchsorted(x1,[q[:,0].min()-R+sh,q[:,0].max()+R+sh])
            if i1-i0<2 or j1-j0<2: continue
            sl=np.s_[i0:i1,j0:j1];Z=np.stack([X[sl].ravel()-sh,Y[sl].ravel()],1);d,i=tree.query(Z,distance_upper_bound=R,workers=2);ok=np.flatnonzero(np.isfinite(d))
            if not len(ok): continue
            i=i[ok];d=d[ok];v=Z[ok]-q[i];sd=(v*m[i]).sum(1);w=np.where(sd>0,a[i],b[i]);t=np.clip(1-d/w,0,1);h=A[i]*t**np.where(sd>0,1.35,p);g=H[sl].ravel();new=np.cbrt(np.maximum(g[ok],0)**3+h**3);k=h/(new+1e-9);g[ok]=new;H[sl]=g.reshape(H[sl].shape)
            for L_,c in((LX,0),(LY,1)): u=L_[sl].ravel();u[ok]=u[ok]*(1-k)+m[i,c]*h*k*f.get('lean',.35);L_[sl]=u.reshape(H[sl].shape)
    return H,LX,LY
# ---- the print
def camo(X,Y,seed,per=None):
    """two masks 0..1: large, pale, washed-out grey patches of 4 to 10 cm, and a few a little darker ones. The ink is rubbed thin inside and the edges are frayed by the threads, not printed sharp"""
    f=lambda c,s,o=4,g=.5:noise(X,Y,c,seed*100+s,o,g,per)
    wx=.0075*f(.026,1,4,.62);wy=.0075*f(.026,2,4,.62);g=lambda c,s,o,gn:noise(X+wx,Y+wy,c,seed*100+s,o,gn,per)
    a=g(.074,3,3,.42);b=g(.052,4,2,.42);fray=.10*f(.0021,12,2,.6);wash=np.clip(.70+.24*f(.024,5,4,.6)+.10*f(.0040,13,2,.6),.25,1)
    def ink(v,t,e): return np.clip(ss(t-e,t+e,v+fray)*wash,0,1)
    return ink(a,.42,.17),ink(b-.10*np.abs(a-1.),.98,.17)
# ---- the weave
def weave(X,Y,ppm,seed,per=None):
    """heavy cotton twill: each warp thread goes over two and under one, one step further in every row, so fine slanting ribs run over the cloth. Threads are thick and thin. returns height (0..1) and tone (mean 1)"""
    n3=(int(round(per/PITCH/3))*3/per) if per else 1/PITCH;x=X*n3+.40*noise(X,Y,.028,seed+1,2,.5,per);y=Y/PITCH+.40*noise(X,Y,.028,seed+2,2,.5,per);i=np.floor(x).astype(np.int64);j=np.floor(y).astype(np.int64);r=np.random.default_rng(seed)
    pi=int(round(per*n3)) if per else 4095;wa=np.clip(r.normal(1,.10,4096),.6,1.4).astype(np.float32);we=np.clip(r.normal(1,.10,4096),.6,1.4).astype(np.float32);A=wa[(i%pi)%4095];B=we[j%4095]
    warp=np.abs(np.sin(np.pi*x)).astype(np.float32)**.6;weft=np.abs(np.sin(np.pi*y)).astype(np.float32)**.6;fade=float(ss(1.5,2.8,ppm*PITCH))      # too few pixels per thread: only the uneven yarn stays, so no false stripes appear
    slub=1+.16*noise(X,Y,.0050,seed+3,3,.6,per);h=np.where((i+j)%2==0,warp*(.45+.55*weft)*A,weft*(.45+.55*warp)*B)*slub;h=(.5+(np.clip(h,0,1.4)-float(h.mean()))*fade+.18*(slub-1)).astype(np.float32);tone=(1+.13*(h-.5)+.05*(A*warp+B*weft-1)*fade*.5).astype(np.float32);return h,tone
# ---- crumbs of snow
@njit(cache=True)
def splat(H,px,py,rad,hei,asp,ang,flat):
    for i in range(len(px)):
        r=rad[i]; R=int(np.ceil(r*1.5))+1; x0=int(px[i]);y0=int(py[i]);c=np.cos(ang[i]);s=np.sin(ang[i])
        for y in range(max(0,y0-R),min(H.shape[0],y0+R+1)):
            for x in range(max(0,x0-R),min(H.shape[1],x0+R+1)):
                dx=x-px[i];dy=y-py[i];a=(c*dx+s*dy)/(r*asp[i]);b=(-s*dx+c*dy)*asp[i]/r;e=(abs(a)**2.3+abs(b)**2.3)
                if e<1:
                    h=hei[i]*(1-e)**flat[i]
                    if h>H[y,x]: H[y,x]=h
def crumbs(D,ppm,seed,many=1.):
    """D = how much snow lies here (0..1). Mostly powder: grains of .2 to .5 mm that thin out one by one; soft clumps only in the middle of a thick patch. returns height (m)"""
    r=np.random.default_rng(seed);H=np.zeros(D.shape,np.float32);area=D.size/ppm**2;B=cv2.GaussianBlur(D.astype(np.float32),(0,0),max(.004*ppm,.5))
    for lo,hi,den,pw,k,F_ in((.0010,.0021,1.5e4,3.2,.50,B),(.00045,.0010,2.6e5,2.0,.60,B),(.00020,.00046,2.4e6,1.45,.70,D)):
        n=int(area*den*many);px=r.uniform(0,D.shape[1]-1,n);py=r.uniform(0,D.shape[0]-1,n);v=np.clip(F_[py.astype(int),px.astype(int)],0,1);v=np.where((lo>.0009)&(v<.42),0,v);ok=r.random(n)<v**pw;px=px[ok];py=py[ok];n=len(px);rad=r.uniform(lo,hi,n);splat(H,px,py,rad*ppm,rad*r.uniform(.5,.9,n)*k*1.5,r.uniform(.72,1.35,n),r.uniform(0,3.14,n),r.uniform(.45,.8,n))
    return H
class Paint:
    """one piece of a picture: pattern places X,Y (m), pixels per metre, height, darkness, thread, grime"""
    def __init__(s,X,Y,ppm,seed,per=None):
        s.X=X;s.Y=Y;s.ppm=ppm;s.per=per;s.sh=X.shape;s.seed=seed;s.H=np.zeros(s.sh,np.float32);s.dark=np.ones(s.sh,np.float32);s.thread=np.zeros(s.sh,np.float32);s.grime=np.zeros(s.sh,np.float32)
    def rows(s,X_,Y_,m,al,D,rows,h=.00040,w=.00036,pitch=.0032):
        """rows of stitches at distances `rows` from the line: single round threads that sink into the cloth"""
        H=np.zeros_like(D);th=np.zeros_like(D);dk=np.ones_like(D)
        for o in rows:
            ph=((al/pitch+o*300)%1);e=np.maximum(np.abs(D-o)/w,np.abs(ph-.5)/.37);st=np.clip(1.25-e**3,0,1);H-=.00034*np.exp(-((D-o)/.0011)**2);H+=h*np.sqrt(st);th=np.maximum(th,st);dk-=.20*np.exp(-((D-o)/.0008)**2)*(1-st)
        return H,th,dk
    def seam(s,P,side=1,rows=(.0018,),band=.0085,raise_=.00055,pucker=1.,groove=1.,reach=1.,wob=1.,only=None):
        """felled seam along the pattern line P: groove, thicker band on one side, stitches, and the cloth on both sides drawn up in short sharp puckers of uneven length"""
        d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];n=max(8,int(d[-1]/.0004));a=np.linspace(0,d[-1],n);Q=np.stack([np.interp(a,d,P[:,0]),np.interp(a,d,P[:,1])],1);r=np.random.default_rng(s.seed*7+n);k_=np.arange(0,d[-1]+.05,.012);w=np.interp(a,k_,r.normal(0,.00025,len(k_)))*wob
        t=np.gradient(Q,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-12;N=np.stack([t[:,1],-t[:,0]],1)*side;Q=Q+N*w[:,None];R=.034*reach
        x0,y0=Q.min(0)-R;x1,y1=Q.max(0)+R;c0=max(0,np.searchsorted(s.X[0],x0));c1=np.searchsorted(s.X[0],x1);r0=np.searchsorted(s.Y[:,0],y0);r1=np.searchsorted(s.Y[:,0],y1)
        if c1<=c0 or r1<=r0: return
        sl=np.s_[r0:r1,c0:c1];X=s.X[sl];Y=s.Y[sl];m=np.zeros(X.shape,np.uint8);pts=((Q-[X[0,0],Y[0,0]])*[(X.shape[1]-1)/max(X[0,-1]-X[0,0],1e-9),(X.shape[0]-1)/max(Y[-1,0]-Y[0,0],1e-9)]).astype(np.int32);cv2.polylines(m,[pts],False,1,int(2*R*s.ppm));m=m>0
        if not m.any(): return
        dist,k=cKDTree(Q[::2]).query(np.stack([X[m],Y[m]],1),workers=2);k=np.minimum(k*2,n-1);v=np.stack([X[m],Y[m]],1)-Q[k];sg=(v*N[k]).sum(1);D=dist*np.where(sg>=0,1,-1);al=a[k]+(v*t[k]).sum(1);end=((k==0)|(k>=n-2))&(np.abs((v*t[k]).sum(1))>.0004)
        h=raise_*ss(-.0003,.0009,D)*(1-ss(band-.0002,band+.0012,D));h-=groove*.00055*np.exp(-(D/.0006)**2);dk=1-.40*groove*np.exp(-((D+.0002)/.00055)**2)-.07*np.exp(-(np.maximum(np.abs(D-band/2)-band/2,0)/.0022)**2)
        # puckers: places along the seam, each a small tent with its own length on each side
        g=np.cumsum(r.uniform(.0052,.0135,int(d[-1]/.0052)+4))-.01;am=r.uniform(.15,1.,len(g))**1.4*.00105*pucker;l1=r.uniform(.006,.030,len(g))*reach;l2=r.uniform(.006,.030,len(g))*reach;sk=r.normal(0,.35,len(g));i=np.searchsorted(g,al);pk=np.zeros_like(D);out=np.where(D>band,D-band,np.where(D<0,-D,0));up=D>band*.5
        for q in(-1,0,1):
            j=np.clip(i+q,0,len(g)-1);e=np.abs(al+sk[j]*out*np.where(up,1,-1)-g[j]);l=np.where(up,l1[j],l2[j]);wd=.0040+.10*out;pk=np.maximum(pk,am[j]*np.clip(1-e/wd,0,1)**1.5*np.clip(1-out/l,0,1)**1.3)
        h=h+pk*np.clip(.35+out/.003,0,1);H,th,dq=s.rows(X,Y,m,al,D,rows);h+=H;dk=dk*dq-.05*(pk<.0001)*np.exp(-(out/.004)**2)
        ok=~end
        if only is not None: ok&=only[sl][m]
        A=s.H[sl];A[m]+=h*ok;A=s.dark[sl];A[m]*=np.where(ok,np.clip(dk,.3,1),1);A=s.thread[sl];A[m]=np.maximum(A[m],th*ok);A=s.grime[sl];A[m]+=.5*np.exp(-(D/.008)**2)*ok
    def patch(s,poly,h=.0016,edge=.0012,rows=(.0035,)):
        """a piece of cloth sewn on: polygon in pattern metres"""
        m=np.zeros(s.sh,np.uint8);p=((np.asarray(poly)-[s.X[0,0],s.Y[0,0]])*s.ppm);cv2.fillPoly(m,[p.astype(np.int32)],1);D=np.where(m>0,cv2.distanceTransform(m,cv2.DIST_L2,5),-cv2.distanceTransform(1-m,cv2.DIST_L2,5)).astype(np.float32)/s.ppm;s.H+=h*ss(-.0002,edge,D)*(1-.35*ss(.001,.006,D));s.H-=.0003*np.exp(-((D+.0004)/.0006)**2)
        s.dark*=1-.38*np.exp(-((D+.0004)/.0009)**2)-.09*np.exp(-(np.minimum(D,0)/.004)**2)*(D<0);s.grime+=.35*np.exp(-(D/.006)**2);q=np.asarray(poly,float);q=np.vstack([q,q[:1]]);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];a=np.linspace(0,d[-1],int(d[-1]/.0004));Q=np.stack([np.interp(a,d,q[:,0]),np.interp(a,d,q[:,1])],1)
        for o in rows:
            z=np.abs(D-o)<.0028
            if z.any(): k=cKDTree(Q).query(np.stack([s.X[z],s.Y[z]],1),workers=2)[1];H,th,dk=s.rows(None,None,None,a[k],D[z],(o,));s.H[z]+=H.astype(np.float32);s.thread[z]=np.maximum(s.thread[z],th.astype(np.float32));s.dark[z]*=dk.astype(np.float32)
        return D
def creases(P,x,y,seed,per=None,amount=1.,where=1.):
    """the small creases every part of the suit has: flat faces of 2 cm and of 8 mm. x,y = 1D axes of the picture. adds to P.H"""
    a=facets(x,y,.021,seed+1,per,2.2,38);b=facets(x,y,.0095,seed+2,per,1.7,-30,.0007);mask=np.clip(.55+.60*noise(P.X,P.Y,.05,seed+3,2,.5,per),.10,1.5);P.H+=(amount*where*(.00125*a*mask+.00040*b*np.clip(1.3-mask,.15,1.2))).astype(np.float32);return a
def pull(P,cx,cy,a,L,w,h,bend=0.,side=1,per=None):
    """one sharp dry pull line in P.H: middle (cx,cy), angle a against x, length L, narrow edge w with one steep and one long side, height h, all in metres"""
    X,Y=P.X,P.Y;ext=L*.5+.03;j=np.flatnonzero(np.abs(Y[:,0]-cy)<ext)
    if len(j)<2: return
    j=slice(j[0],j[-1]+1);dx=X[j]-cx;dx=(dx+per/2)%per-per/2 if per else dx;dy=Y[j]-cy;t=dx*np.cos(a)+dy*np.sin(a);d=(-dx*np.sin(a)+dy*np.cos(a)-bend*t*t)*side;tp=np.clip(1-(np.abs(t)/(L*.5))**2,0,1)**.8
    P.H[j]+=(h*tp*(np.where(d>0,np.exp(-d/w),np.exp(d/(w*2.6)))-.35*np.exp(-((d-w*2.6)/(w*1.3))**2))).astype(np.float32)
def cloth(P,seed,cr=0.,grime=0.,print_=1.,wv=None):
    """colour (light, linear) and roughness of the dry cloth. cr = how high this place stands above its surroundings in metres (crest +, hollow -)"""
    X,Y,per=P.X,P.Y,P.per;f=lambda c,s,o=4,g=.5:noise(X,Y,c,seed*100+s,o,g,per);h,tone=weave(X,Y,P.ppm,seed*100+60,per) if wv is None else wv
    col=np.ones(P.sh+(3,),np.float32)*BASE;m1,m2=camo(X,Y,seed,per);k=lambda m,c:(m*print_*(.90+.10*np.clip(h,0,1)))[...,None]*(c-col);col=col+k(m1*.92,GREY1);col=col+k(m2*.90,GREY2)
    # wear: rubbed in along seams and crests, a few old washed stains; never brown all over
    d=np.clip(P.grime*.30*np.clip(.55+.55*f(.018,8,3),0,1.3)+grime*np.clip(.35+.5*f(.03,6,4,.62),0,1)+.07*np.clip(f(.075,7,4),0,2)+.10*ss(1.1,1.9,f(.036,9,4,.6)),0,.55)[...,None];col=col*(1-d)+GRIME*d
    col=col*(1+np.clip(cr*42,-.19,.10))[...,None]*tone[...,None]*(1+.034*f(.0028,10,3,.6))[...,None]*P.dark[...,None];t=P.thread[...,None]*.75;col=col*(1-t)+THREAD*t;P.H+=.00007*(h-.5)*(1-P.thread);return np.clip(col,.015,.9),np.clip(.96+.03*f(.02,11,2),.88,1.)
def snowed(P,col,rough,D,seed,wet=0.,many=1.):
    """snow on the cloth: a breath of powder that greys the threads, grains, clumps, and a melted rim round them (darker, a little shiny). D 0..1. returns colour, roughness, cover"""
    S=crumbs(D,P.ppm,seed,many);cover=ss(.00002,.00030,S);near=gb(cover,.0012*P.ppm);wide=gb(np.clip(D,0,1)*(D>.10),.0060*P.ppm);w=np.clip(ss(.06,.55,near)*.40+.62*ss(.10,.6,wide)*np.clip(.6+.5*noise(P.X,P.Y,.011,seed+5,3,.6,P.per),0,1)+wet,0,1)*(1-cover)
    col=col*(1-.20*w[...,None]*np.array([.98,.99,1.],np.float32));fz=noise(P.X,P.Y,.0011,seed+7,3,.75,P.per);film=np.clip(ss(.10,.95,gb(np.clip(D,0,1),.0012*P.ppm)+.17*fz)*.34+.40*ss(.55,1.0,gb(np.clip(D,0,1),.0022*P.ppm)+.22*fz),0,.80);col=col*(1-film[...,None])+SNOW*.93*film[...,None]      # powder between the threads: no edge anywhere
    sh=np.clip(.66+.34*ss(0,.0008,S)+.10*fz,.50,1.05);col=col*(1-cover[...,None])+(SNOW*(1-(1-sh[...,None])*np.array([1.,.92,.80],np.float32)))*cover[...,None];P.H+=S+film*.00012*(1+fz);return col,rough*(1-.20*w)*(1-cover)+.80*cover,cover
def slope(H,dx,dy):
    """height -> slopes along the picture's x (right) and y (down)"""
    return cv2.Sobel(H,cv2.CV_32F,1,0,ksize=3)/8/dx,cv2.Sobel(H,cv2.CV_32F,0,1,ksize=3)/8/dy
def normalmap(sx,sy,top=1.4):
    """slopes (y down) -> normal map 0..1, steep places softly limited"""
    m=np.hypot(sx,sy);k=np.where(m>1e-6,top*np.tanh(m/top)/np.maximum(m,1e-6),1);sx=sx*k;sy=sy*k;q=1/np.sqrt(1+sx*sx+sy*sy);return np.stack([-sx*q,sy*q,q],-1)*.5+.5
@njit(parallel=True,fastmath=True,cache=True)
def _sky(P,N,wrap,reach,nd,ns,out):
    R,C=P.shape[:2]
    for i in prange(R):
        for j in range(C):
            occ=0.
            for d in range(nd):
                a=2*np.pi*(d+.5*(((i*7+j*13)%5)/5.))/nd;ca=np.cos(a);sa=np.sin(a);best=0.
                for s in range(1,ns+1):
                    r=reach*(s/ns)**1.6;ii=i+int(round(sa*r));jj=j+int(round(ca*r))
                    if ii<0 or ii>=R: break
                    if jj<0 or jj>=C:
                        if wrap: jj%=C
                        else: break
                    x=P[ii,jj,0]-P[i,j,0];y=P[ii,jj,1]-P[i,j,1];z=P[ii,jj,2]-P[i,j,2];l=np.sqrt(x*x+y*y+z*z)+1e-9;e=(x*N[i,j,0]+y*N[i,j,1]+z*N[i,j,2])/l
                    e=e*(1-(s/(ns+1.))**3)
                    if e>best: best=e
                occ+=best
            out[i,j]=1-occ/nd
def skyopen(P,N,reach=40,wrap=True,nd=14,ns=9):
    """how open to the sky each point of a fine cloth grid is, seen past the folds next to it (0..1)"""
    o=np.zeros(P.shape[:2],np.float32);_sky(P.astype(np.float32),N.astype(np.float32),wrap,float(reach),nd,ns,o);return o
