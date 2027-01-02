import sys;sys.path.insert(0,"/tmp/twb/out/motion/build")
# cut a steady piece of walking out of a capture that goes round in a small room, straighten it, make it loop, put the feet down without sliding
from body import *
from an import info
def lowpass(x,s): return gf(x,s)
def contacts(c,P,Q,h=.045,v=.45,minl=8):
    "for each foot: list of (on,off) frames in which heel or ball stands"
    out={}
    for s in SIDES:
        a,yaw,pi,ro,toe=foot_read(c,P,Q,s);f=np.stack([np.sin(yaw)*np.cos(pi),np.sin(pi),np.cos(yaw)*np.cos(pi)],-1);up=np.stack([-np.sin(yaw)*np.sin(pi),np.cos(pi),-np.cos(yaw)*np.sin(pi)],-1)
        hl=a-up*AH-f*HEEL;bl=a-up*AH+f*BALL;g=np.percentile(np.minimum(hl[:,1],bl[:,1]),4);on=np.zeros(c.n,bool)
        for q in(hl,bl): sp=np.linalg.norm(np.gradient(gf(q,1.2),axis=0),axis=1)*FPS;on|=(q[:,1]-g<h)&(sp<v)
        d=np.diff(np.r_[0,on,0].astype(int));A,B=np.where(d==1)[0],np.where(d==-1)[0];L=[[x,y] for x,y in zip(A,B)];M=[]
        for x in L:
            if M and x[0]-M[-1][1]<7: M[-1][1]=x[1]
            else: M.append(x)
        out[s]=[tuple(x) for x in M if x[1]-x[0]>=minl]
    return out
class Walk: pass
def extract(name,t0,t1,cycles=None,sig=None,start='l',v=.45,h=.045,minl=8,fit=0):
    c=load(name).cut(int(t0*FPS),int(t1*FPS));P,Q,yaw,pel,_=info(c);C=contacts(c,P,Q,v=v,h=h,minl=minl);on=[a for a,b in C[start] if a>10]
    T=np.median(np.diff(on));sig=sig or T*.55;ctr=gf(pel*[1,0,1],sig) if not fit else np.stack([np.polyval(np.polyfit(np.arange(c.n),pel[:,k],fit),np.arange(c.n))*(k!=1) for k in range(3)],1);d=np.gradient(ctr,axis=0);hd=np.unwrap(np.arctan2(d[:,0],d[:,2]));hd=gf(hd,sig*.5);sp=np.linalg.norm(d,axis=1)*FPS
    k=len(on)-1 if cycles is None else cycles;a,b=on[0],on[k];return c,P,Q,C,ctr,hd,sp,a,b,on
def make_loop(name,t0,t1,cycles=None,start='l',v=.45,fade=16,out='',first=0,quiet=False,**kw):
    c,P,Q,C,ctr,hd,sp,a,b,on=extract(name,t0,t1,None,start=start,v=v,**kw);a=on[first];b=on[first+cycles] if cycles else on[-1];n=b-a;sk=c.sk;ix=sk.ix;V=sp[a:b].mean();spd=V/FPS
    Ri=yawq(-hd);S=lambda t:(np.asarray(t)-a)*spd       # frame of the path; travel at even speed
    # body in the frame of the path
    pel=qrot(Ri,P[:,ix['pelvis']]-ctr);W=qmul(Ri[:,None],Q)
    dr=(pel[b-3:b+4].mean(0)-pel[a-3:a+4].mean(0))*[1,0,1]/n;pel=pel-np.outer(np.arange(len(pel))-a,dr)   # drift over the whole loop
    lr=pel[a:b,0].mean();pel[:,0]-=lr
    # loop: the last frames flow into what came before the first
    if fade>a: fade=a
    def close(x,quat=False):
        y=x[a:b].copy();w=soft(np.arange(1,fade+1)/(fade+1));i=np.arange(n-fade,n);y[i]=slerp(y[i],x[a-fade:a],w) if quat else y[i]*(1-w[:,None] if y.ndim>1 else 1-w)+x[a-fade:a]*(w[:,None] if y.ndim>1 else w);return y
    pelL=close(pel);r=Clip(sk,np.repeat(sk.q[None],n,0),np.zeros((n,3)),np.zeros((n,3)),out or name)
    loc=c.rot.copy();loc[:,ix['pelvis']]=qmul(qinv(np.broadcast_to(sk.q[0],(c.n,4))),W[:,ix['pelvis']])
    for k in range(len(sk.names)): r.rot[:,k]=close(qcont(loc[:,k]),True)
    r.rot[:,0]=sk.q[0];r.root[:,2]=S(np.arange(a,b));r.pel=qrot(qinv(sk.q[0]),pelL)
    # feet: one place per stand, taken in the middle of the stand; every swing keeps its own curve between the two places (see build_feet)
    r.speed=float(V);r.dur=n/FPS;r.dist=float(V*n/FPS);r.stands={};r.swings={}
    for s in SIDES:
        an,yw,pi,ro,toe=foot_read(c,P,Q,s);L=[]
        for x,y in C[s]:
            lo,hi=x+int((y-x)*.3),max(x+int((y-x)*.3)+3,x+int((y-x)*.62));q=qrot(Ri[lo:hi],an[lo:hi]-ctr[lo:hi]);q[:,2]+=S(np.arange(lo,hi));q=q-np.outer(np.arange(lo,hi)-a,dr);fy=(yw-hd)[lo:hi];m=slice((hi-lo)//2-1,(hi-lo)//2+2);t=np.arange(x,y);u=(t-x)/(y-x);PI=pi[x:y]*(1-soft((u-.06)/.14)*soft((.62-u)/.16))
            L.append(dict(on=x,off=y,p=np.array([q[m,0].mean()-lr,0,q[m,2].mean()]),yaw=float((fy[m].mean()+np.pi)%(2*np.pi)-np.pi),pitch=PI,toe=toe[x:y]*0))
        ins=[k for k,e in enumerate(L) if a-2<=e['on']<b-2];Ls=[dict(L[k]) for k in ins];sw=[]
        for q,k in enumerate(ins):
            k0=k if L[k]['off']<b and k+1<len(L) else ins[0]-1;x0,x1=L[k0]['off']-1,L[k0+1]['on'];t=np.arange(x0,x1+1);w0,w1=an[x0],an[x1];d=(w1-w0)*[1,0,1];D=np.linalg.norm(d);d=d/D;nr=np.array([d[2],0,-d[0]]);rel=an[t]-w0
            sw.append(dict(g=rel@d/D,l=rel@nr,h=an[t,1]-np.percentile(an[:,1],3)+AH,pitch=np.r_[L[k0]['pitch'][-1:],pi[t[1:-1]],L[k0+1]['pitch'][:1]],yaw=(yw-hd)[t],roll=ro[t]*np.sin(np.linspace(0,np.pi,len(t)))*.7,toe=toe[t]*np.sin(np.linspace(0,np.pi,len(t))),off=(x0-a)/FPS if k0==k else (x0-a+n)/FPS,on=(x1-a)/FPS if k0==k else (x1-a+n)/FPS))
            if L[k]['off']>=b: Ls[q]['off']=sw[-1]['off']*FPS+a+1; # the stand over the seam ends where the first swing begins
        for q,e in enumerate(Ls): e['on']=(e['on']-a)/FPS;e['off']=(e['off']-1-a)/FPS
        # the seam: average the two sightings of the same stand
        if L[ins[-1]]['off']>=b: e0=L[ins[0]-1];Ls[-1]['p']=(Ls[-1]['p']+e0['p']+[0,0,r.dist])/2
        r.stands[s]=Ls;r.swings[s]=sw
    # slow drift against the even travel is taken out of hips and plants alike
    wp=qrot(sk.q[0],r.pel);nc=len([x for x in on if a<=x<b]);sg=n/nc*.7;LP=gf(np.concatenate([wp]*3),sg)[n:2*n]*[1,0,1];r.pel=qrot(qinv(sk.q[0]),wp-LP)
    for s in SIDES:
        for e in r.stands[s]: tm=(e['on']+e['off'])/2*FPS;i=int(tm)%n;e['p']=e['p']-LP[i]*[1,0,1]
    build_feet(r)
    if not quiet: print(name,'loop',round(n/FPS,2),'s',len([x for x in on if a<=x<b]),'cycles  speed',round(V,2),'m/s  stride',round(V*n/FPS/len([x for x in on if a<=x<b]),2),'m  pelvis',round(float(pelL[:,1].mean()),3))
    return r
def build_feet(r,fn=None):
    n=r.n;r.feet={};t=np.arange(n)/FPS;L=n/FPS;r.contacts={}
    for s in SIDES:
        St,Sw=r.stands[s],r.swings[s];A=np.zeros((n,3));FY=np.zeros(n);PI=np.zeros(n);RO=np.zeros(n);TO=np.zeros(n);m=len(St);r.contacts[s]=[[float(e['on']),float(e['off']),float(e['p'][0]),float(e['p'][2]),float(e['yaw'])] for e in St]
        for i,e in enumerate(St):
            nx=St[(i+1)%m];wr=0 if i+1<m else 1;q=Sw[i];on2=nx['on']+wr*L;p2=nx['p']+[0,0,wr*r.dist]
            for lap in(-1,0,1):
                k=np.where((t+lap*L>=e['on']-1e-6)&(t+lap*L<=e['off']+1e-6))[0]
                if len(k): tt=t[k]+lap*L;u=(tt-e['on'])/(e['off']-e['on']);pp=np.interp(u,np.linspace(0,1,len(e['pitch'])),e['pitch']);PI[k]=pp;FY[k]=e['yaw'];A[k]=stance_ankle(np.broadcast_to(e['p']-[0,0,lap*r.dist],(len(k),3)),np.full(len(k),e['yaw']),pp);TO[k]=np.maximum(0,-pp)
                k=np.where((t+lap*L>e['off']+1e-6)&(t+lap*L<on2-1e-6))[0]
                if len(k):
                    tt=t[k]+lap*L;u=(tt-e['off'])/(on2-e['off']);I=lambda v:np.interp(u,np.linspace(0,1,len(v)),v);w=soft(u);p0,p1=e['pitch'][-1],nx['pitch'][0];pq=q['pitch'];pp=I(pq)+(p0-pq[0])*(1-w)+(p1-pq[-1])*w
                    a0=stance_ankle(e['p'],np.array(e['yaw']),np.array(p0));a1=stance_ankle(p2,np.array(nx['yaw']),np.array(p1));d=(a1-a0)*[1,0,1];nr=np.array([d[2],0,-d[0]])/np.linalg.norm(d);h=I(q['h'])
                    B=a0*[1,0,1]+I(q['g'])[:,None]*d+I(q['l'])[:,None]*nr;B[:,1]=h+(a0[1]-q['h'][0])*(1-w)+(a1[1]-q['h'][-1])*w;B-=np.array([0,0,lap*r.dist])*1.;fy=q['yaw']-np.round((q['yaw'][0]-e['yaw'])/(2*np.pi))*2*np.pi
                    A[k]=B;FY[k]=I(fy)+(e['yaw']-fy[0])*(1-w)+(nx['yaw']-fy[-1])*w;PI[k]=pp;RO[k]=I(q['roll']);TO[k]=I(q['toe'])*.5+np.maximum(0,-p0)*(1-soft(u/.35))
        r.feet[s]=dict(ankle=A,yaw=FY,pitch=PI,roll=RO,toe=TO)
    return r
def legs(r,fit=True):
    rep=[]
    if fit: r.drop=fit_pelvis(r,{s:r.feet[s]['ankle'] for s in SIDES})
    for s in SIDES:
        F=r.feet[s];fq=footq(r.sk,F['yaw'],F['pitch'],F['roll']);k=r.sk.ix;kd=None;e,_=solve_leg(r,s,F['ankle'],fq,None,F['toe']);rep.append(e.max())
    return rep
