"""Contact solver: bends the fingers until the real glove skin touches a shape. Plain numpy, hand space of the right hand, metres.
Shapes are signed distance functions f(P)->d (negative = inside)."""
import sys;B=__file__.rsplit('/',1)[0];sys.path.insert(0,B)
import numpy as np,rig,export
from rig import FING,cm,nrm
F5=FING+('thumb',)
# ------------------------------------------------ shapes
def cyl(c,ax,r,half,rnd=.0008):
    c=np.array(c,float);ax=nrm(ax)
    def f(P): q=P-c;h=q@ax;R=np.linalg.norm(q-h[:,None]*ax,axis=1);a=R-r+rnd;b=np.abs(h)-half+rnd;return np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-rnd
    f.kind=dict(kind='cyl',c=c.tolist(),axis=ax.tolist(),r=r,half=half);return f
def box(M,size,rnd=.002):
    """M 4x4 (or centre + axes), size full lengths, rounded edges"""
    M=np.array(M,float);h=np.array(size)/2-rnd
    def f(P): q=np.abs((P-M[:3,3])@M[:3,:3])-h;return np.linalg.norm(np.maximum(q,0),axis=1)+np.minimum(q.max(1),0)-rnd
    f.kind=dict(kind='box',M=M.tolist(),size=list(size),rnd=rnd);return f
def ball(c,r):
    c=np.array(c,float);f=lambda P:np.linalg.norm(P-c,axis=1)-r;f.kind=dict(kind='ball',c=c.tolist(),r=r);return f
def union(*fs):
    f=lambda P:np.min([g(P) for g in fs],0);f.kind=dict(kind='union',parts=[g.kind for g in fs]);return f
def basis(y,z,o=(0,0,0)):
    return rig.frame(np.array(o,float),np.array(y,float),np.array(z,float))
# ------------------------------------------------ the hand
class Hand:
    def __init__(s,side='R'):
        m=export.load_part('glove',side);s.P=m['P'];s.N=m['N'];s.wi=m['i'];s.ww=m['w'];s.F=m['F'];w=np.zeros((len(s.P),len(rig.BN)));np.put_along_axis(w,s.wi,s.ww,1)
        s.own={f:np.where(w[:,[i for i,n in enumerate(rig.BN) if f in n and 'palm' not in n]].sum(1)>.5)[0] for f in F5};s.seg={(f,k):np.where(w[:,[rig.BI[f+str(k)]]+[rig.BI[a+f+str(k)] for a in('back.','crease.')]].sum(1)>.5)[0] for f in F5 for k in(1,2,3)}
        allf=np.concatenate(list(s.own.values()));s.palm=np.setdiff1d(np.where((s.P[:,1]>.015)&(s.P[:,2]<-.004))[0],allf)
        # finger pads: patch on the palm side of each bone
        s.pad={}
        for f in F5:
            for k in (1,2,3):
                R=rig.REST[rig.BI[f+str(k)]];L=rig.LEN[rig.BI[f+str(k)]];t=.56 if k<3 else .50;o=R[:3,3]+R[:3,1]*L*t;q=s.P[s.own[f]]-o;z=q@R[:3,2];r=np.hypot(q@R[:3,0],q@R[:3,1]);c=s.own[f][(z<-.003)&(r<.0050)]
                s.pad[f,k]=c
            if f=='thumb':   # the thumb pad looks to where the fingers are
                R=rig.REST[rig.BI['thumb3']];q=s.P[s.own[f]]-(R[:3,3]+R[:3,1]*rig.LEN[rig.BI['thumb3']]*.5);z=q@R[:3,2];r=np.hypot(q@R[:3,0],q@R[:3,1]);s.pad[f,3]=s.own[f][(z<-.003)&(r<.0055)]
    def W(s,p): return rig.fk(rig.turns({k:v for k,v in p.items() if k!='wrist'}))
    def skin(s,ix,W): return rig.skin(s.P[ix],s.wi[ix],s.ww[ix],W)
    def padpt(s,f,k,W): q=s.skin(s.pad[f,k],W);return q.mean(0)
KEYS={f:['mcp','spread','pip','dip'] for f in FING};LO={f:np.array([-20,-15,0,-3.]) for f in FING};HI={f:np.array([92,15,108,75.]) for f in FING}
LO['thumb']=np.array([-28,-36,-30,-18,-22.]);HI['thumb']=np.array([48,42,42,62,82.])
def capsules(W,f):
    o=[]
    for k in (1,2,3): m=W[rig.BI[f+str(k)]];o.append((m[:3,3],m[:3,3]+m[:3,1]*rig.LEN[rig.BI[f+str(k)]]*(1 if k<3 else .72)))
    return o
RAD={'index':(.0122,.0110,.0100),'middle':(.0124,.0112,.0102),'ring':(.0120,.0108,.0099),'pinky':(.0108,.0098,.0090),'thumb':(.0150,.0140,.0125)}
def segseg(a,b,c,d):
    u,v,w=b-a,d-c,a-c;A,B_,C,D,E=u@u,u@v,v@v,u@w,v@w;de=A*C-B_*B_;s=np.clip((B_*E-C*D)/de,0,1) if de>1e-12 else 0.;t=np.clip((B_*s+E)/C,0,1);s=np.clip((B_*t-D)/A,0,1);return np.linalg.norm(w+s*u-t*v)
def solve(H,pose,sdf,touch,free=(),order=None,sig=11.,iters=26,goal=None,near=.0,others=True,wt=1.,verbose=False,starts=5):
    """pose: nominal pose (kept as close as possible). touch: finger -> list of what must touch: 'pad3','pad2','seg3','any' (nearest skin of that part lies on the shape)
    goal: finger -> (what, point, weight) pulls that part towards a point. returns the solved pose"""
    pose={k:list(v) for k,v in pose.items()};order=order or [f for f in ('index','middle','ring','pinky','thumb') if f in touch]
    done=[]
    for f in order:
        x0=np.array(pose[f],float);x=x0.copy();own=H.own[f];sub=own[::2];n=len(x)
        sg=np.array([sig,5.,sig*1.2,sig*1.1]) if f!='thumb' else np.array([sig,sig,sig*.8,sig,sig])
        grp=[]
        for t in touch[f]:
            if t.startswith('pad'): grp.append(H.pad[f,int(t[3])])
            elif t.startswith('seg'): grp.append(H.seg[f,int(t[3])])
            elif t=='any': grp.append(own)
        def res(x):
            q=dict(pose);q[f]=list(x);W=H.W(q);r=[(x-x0)/sg*.55]
            over=np.maximum(0,x-HI[f])+np.maximum(0,LO[f]-x);r.append(over/1.5)
            if f!='thumb': r.append([(x[3]-(.55*x[2]+(x0[3]-.55*x0[2])))/9])
            d=sdf(H.skin(sub,W));dp=np.maximum(0,-d-.0002)/.00030;r.append(dp);r.append([dp.max()*1.5])
            for g in grp:
                dd=np.sort(sdf(H.skin(g,W)));k=min(3,len(dd));r.append([dd[:k].mean()/.00025*wt])
            if goal and f in goal:
                for (w_,pt,wg) in ([goal[f]] if isinstance(goal[f],tuple) else goal[f]): r.append((H.skin(H.pad[f,int(w_[3])],W).mean(0)-np.array(pt))/.004*wg)
            if others:
                c1=capsules(W,f)
                for g in done+([z for z in F5 if z not in order]):
                    for a,(p0,p1) in enumerate(c1):
                        for b,(q0,q1) in enumerate(capsules(W,g)):
                            if a==0 and b==0 and 'thumb' not in(f,g): continue
                            m=(RAD[f][a]+RAD[g][b])*(.90 if 'thumb' not in(f,g) else .92);r.append([max(0,m-segseg(p0,p1,q0,q1))/.0007])
            return np.concatenate([np.atleast_1d(np.asarray(v,float)) for v in r])
        best=None;rng=np.random.default_rng(7)
        for st in range(starts if f!='thumb' else starts*3):
            x=np.clip(x0+(rng.normal(0,1,n)*(np.array([14,3,16,9]) if f!='thumb' else np.array([18,14,16,16,18])) if st else 0),LO[f]+1,HI[f]-1);lam=1e-2;r=res(x);c=r@r
            for it in range(iters):
                J=np.stack([(res(x+e)-r)/.4 for e in np.eye(n)*.4],1);A=J.T@J;g=J.T@r;ok=False
                for _ in range(6):
                    dx=-np.linalg.solve(A+lam*np.diag(np.diag(A)+1e-6),g);dx=np.clip(dx,-14,14);r2=res(x+dx);c2=r2@r2
                    if c2<c: ok=True;break
                    lam*=4
                if not ok: break
                imp=c-c2;x=x+dx;r=r2;c=c2;lam=max(lam*.3,1e-6)
                if imp<1e-3*c+1e-5: break
            if best is None or c<best[0]: best=(c,x.copy())
        c,x=best
        pose[f]=[round(float(v),2) for v in np.clip(x,LO[f],HI[f])];done.append(f)
        if verbose:
            W=H.W(pose);d=sdf(H.skin(own,W));print('  %-6s'%f,pose[f],'touch mm',[round(float(np.sort(sdf(H.skin(g,W)))[:3].mean()*1000),2) for g in grp],'deepest %.2f'%(d.min()*1000),'cost %.1f'%c)
    return pose
def wrap(H,pose,sdf,fingers=FING,ratio=None,step=1.5):
    """closes fingers joint by joint until each part meets the shape (power grip). pose = open start pose"""
    pose={k:list(v) for k,v in pose.items()}
    for f in fingers:
        x=np.array(pose[f],float);stop=[False]*3;own=H.own[f][::2];rt=np.array((ratio or {}).get(f,[1,1.15,.65]),float)
        parts=[H.own[f],np.r_[H.seg[f,2],H.seg[f,3]],H.seg[f,3]]
        for _ in range(140):
            mv=False
            for j,i in enumerate((0,2,3)):
                if stop[j]: continue
                y=x.copy();y[i]+=step*rt[j]
                if y[i]>(HI[f][i] if i<3 else .62*x[2]+8): stop[j]=(i<3) or stop[1];continue
                q=dict(pose);q[f]=list(y);W=H.W(q);d=sdf(H.skin(parts[j][::2],W)).min()
                if d<-.0003: stop[j]=True
                else: x=y;mv=True
            if not mv: break
        pose[f]=[float(v) for v in x]
    return pose
def seat(H,pose,make,axis,ix=None,lo=-.03,hi=.05,sink=.0004):
    """moves a shape along axis until the palm just touches it. make(t)->sdf"""
    W=H.W(pose);P=H.skin(H.palm if ix is None else ix,W)
    for _ in range(40):
        m=(lo+hi)/2
        if make(m)(P).min()<-sink: lo=m
        else: hi=m
    return hi
def report(H,pose,sdf,name=''):
    W=H.W(pose);o={}
    for f in F5: d=sdf(H.skin(H.own[f],W))*1000;o[f]=round(float(d.min()),2)
    o['palm']=round(float(sdf(H.skin(H.palm,W)).min()*1000),2);print(name,'nearest skin to shape, mm:',o);return o
def moved(sdf,c,v):
    """the same shape shifted by v[:3] mm and turned by v[3:] degrees about c"""
    a=np.radians(v[3:]);t=np.linalg.norm(a);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);R=np.eye(3)+(np.sin(t)/t*K+(1-np.cos(t))/t**2*K@K if t>1e-9 else 0);d=np.array(v[:3])*.001;f=lambda P:sdf((P-c-d)@R+c)
    def k(q):
        q=dict(q);g=lambda p:(R@(np.array(p)-c)+c+d).tolist()
        if q['kind']=='union': q['parts']=[k(x) for x in q['parts']]
        elif q['kind']=='box': M=np.array(q['M']);N=M.copy();N[:3,:3]=R@M[:3,:3];N[:3,3]=g(M[:3,3]);q['M']=N.tolist()
        else:
            q['c']=g(q['c'])
            if 'axis' in q: q['axis']=(R@np.array(q['axis'])).tolist()
        return q
    f.kind=k(sdf.kind);f.R=R;f.at=lambda p:R@(np.array(p)-c)+c+d;return f
def solve_joint(H,pose,sdf,c,touch,sig=12.,sigo=(6,6,6,10,10,10),iters=40,starts=4,flat=.35,thumb_sig=(12,12,12,9,8),keep=None,verbose=False):
    """fingers and shape find each other: every finger angle and the place of the shape may change a little"""
    fs=[f for f in F5 if f in touch];pose={k:list(v) for k,v in pose.items()};x0=np.concatenate([np.array(pose[f],float) for f in fs]+[np.zeros(6)]);n=len(x0);ix=[];k=0
    for f in fs: ix.append(slice(k,k+len(pose[f])));k+=len(pose[f])
    sg=np.concatenate([np.array([sig,5,sig,sig*.8]) if f!='thumb' else np.array(thumb_sig,float) for f in fs]+[np.array(sigo,float)]);lo=np.concatenate([LO[f] for f in fs]+[np.full(6,-40.)]);hi=np.concatenate([HI[f] for f in fs]+[np.full(6,40.)])
    grp={f:[H.pad[f,int(t[3])] if t.startswith('pad') else H.seg[f,int(t[3])] if t.startswith('seg') else H.own[f][::2] for t in touch[f]] for f in fs};sub={f:H.own[f][::2] for f in fs};oth=[f for f in F5 if f not in fs];osub=np.concatenate([H.own[f][::3] for f in oth]+[H.palm[::3]])
    def res(x):
        q=dict(pose)
        for f,s in zip(fs,ix): q[f]=list(x[s])
        W=H.W(q);g=moved(sdf,c,x[-6:]);r=[(x-x0)/sg*.55,(np.maximum(0,x-hi)+np.maximum(0,lo-x))/1.5,do:=np.maximum(0,-g(H.skin(osub,W))-.0002)/.0004,[do.max()*1.5]]
        for f,s in zip(fs,ix):
            dp=np.maximum(0,-g(H.skin(sub[f],W))-.0002)/.0003;r.append(dp);r.append([dp.max()*1.5])
            if f!='thumb': a=x[s];b=x0[s];r.append([(a[3]-b[3]-.55*(a[2]-b[2]))/9])
            for t,gg in zip(touch[f],grp[f]):
                dd=np.sort(g(H.skin(gg,W)));r.append([dd[:3].mean()/.00025])
                if t.startswith('pad'): r.append([max(0,dd.mean()-.0009)/.001*flat])
        cp={f:capsules(W,f) for f in F5}
        for i,f in enumerate(F5):
            for h in F5[i+1:]:
                if f in oth and h in oth: continue
                for a,(p0,p1) in enumerate(cp[f]):
                    for b,(q0,q1) in enumerate(cp[h]):
                        if a==0 and b==0 and h!='thumb': continue
                        r.append([max(0,(RAD[f][a]+RAD[h][b])*.90-segseg(p0,p1,q0,q1))/.0007])
        return np.concatenate([np.atleast_1d(np.asarray(v,float)) for v in r])
    best=None;rng=np.random.default_rng(3)
    for st in range(starts):
        x=x0+(rng.normal(0,.6,n)*sg if st else 0);x=np.clip(x,lo+1,hi-1);lam=1e-2;r=res(x);C_=r@r
        for it in range(iters):
            J=np.stack([(res(x+e)-r)/.4 for e in np.eye(n)*.4],1);A=J.T@J;g=J.T@r;ok=False
            for _ in range(6):
                dx=np.clip(-np.linalg.solve(A+lam*np.diag(np.diag(A)+1e-6),g),-10,10);r2=res(x+dx);c2=r2@r2
                if c2<C_: ok=True;break
                lam*=4
            if not ok: break
            imp=C_-c2;x=x+dx;r=r2;C_=c2;lam=max(lam*.3,1e-6)
            if imp<2e-3*C_+1e-5: break
        if best is None or C_<best[0]: best=(C_,x.copy())
    x=best[1]
    for f,s in zip(fs,ix): pose[f]=[round(float(v),2) for v in np.clip(x[s],LO[f],HI[f])]
    if verbose: print('   joint cost %.1f'%best[0],'shape moved',x[-6:].round(1))
    return pose,moved(sdf,c,x[-6:])
