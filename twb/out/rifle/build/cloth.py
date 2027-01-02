# The gauze round the scope. Every turn is its own strip with a thick rolled edge that stands on the turn below it, so the outline has real steps.
# One sheet (angle x length) carries the coarse weave, the folds, the stains and the hairy edge; fringe, loose threads and two torn tape ends are geometry.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from texlib import *
K=.3523; Y=lambda u:(1045-u)*K; ZS=(545-178)*K; N=int(os.environ.get('CLOTH','2048')); rng=np.random.default_rng(23); TAU=2*np.pi
def gb(a,sy,sx):
    "gaussian blur, wraps round in x"
    def k1(a,s,ax,wrap):
        if s<.3:return a
        r=int(3*s+1); k=np.exp(-.5*(np.arange(-r,r+1)/s)**2); k/=k.sum(); a=np.moveaxis(a,ax,-1); q=np.pad(a,[(0,0)]*(a.ndim-1)+[(r,r)],mode='wrap' if wrap else 'edge')
        n=q.shape[-1]; m=1<<int(np.ceil(np.log2(n+2*r+1))); o=np.fft.irfft(np.fft.rfft(q,m)*np.fft.rfft(k,m),m)[...,2*r:2*r+a.shape[-1]]; return np.moveaxis(o,-1,ax).astype(F)
    return k1(k1(a,sx,1,True),sy,0,False)
def n2(x,y,fx,fy,seed,oct=4,circ=None):
    "noise that closes round the tube"
    th=x/circ*TAU; R=circ/TAU; P=np.stack([np.cos(th)*R*fx,np.sin(th)*R*fx,np.broadcast_to(y*fy,np.broadcast(x,y).shape)],-1).reshape(-1,3).astype(F); return fbm(con(P),1.,oct,.5,seed).reshape(np.broadcast(x,y).shape)
R1=lambda u:np.interp(u,[70,205,235,395,420],[28.0,27.9,27.0,16.9,16.9]); cy=lambda r:(lambda u:np.full_like(u,r)); A=lambda *l:list(l)
# start, end (picture units), radius, turns [(where the rear edge lies mm from the front, tilt mm, turn angle)] from the shooter's side forwards, strip width, depth of the folds
# wide strips wound at an angle: neighbours lean different ways, so their edges run diagonally and some cross
SEG=[(75,419,R1,A((121,0,0),(107,9,.5),(89,-12,.8),(74,14,.35),(55,-10,1.0),(41,13,.6),(23,9,.2),(11.5,-5,.7)),34,.70),
     (473,526,cy(17.0),A((18.5,0,0),(9.5,5.0,.6)),26,.50),(661,717,cy(17.0),A((19.5,0,0),(10.5,-5.4,.8)),26,.50),(772,850,cy(17.0),A((27.,0,0),(17.5,6.5,.5),(9.,-4.5,.6)),24,.55),
     (948,1088,cy(22.3),A((49,0,0),(34.,11,.45),(19.,-10,.9),(12,5,.3)),34,.66)]
TH=[1.32,1.10,1.10,1.15,1.32]
PT=196; PL=226; pad=10; tot=sum((b-a)*K for a,b,*_ in SEG); free=N-PL-2*pad*len(SEG); pxmm=free/tot; row=PL
V=[];I=[];UV=[];NR=[]; WALL=[]; nv=0; TOP={}; base=np.zeros((N,N,3),F); rough=np.zeros((N,N),F); ao=np.ones((N,N),F); want=np.zeros((N,N,3),F); want[...,2]=1
surf=lambda phi,y,r: np.stack([r*np.cos(phi),y+0*r,ZS+r*np.sin(phi)],-1)
unit=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
def grid(G,U,Nn,wall=False):
    global nv
    if wall: WALL.append((len(I),len(I)+2*(G.shape[0]-1)*(G.shape[1]-1)))
    m,n=G.shape[:2]; i=np.arange(m*n).reshape(m,n)+nv; a,b,c,d=i[:-1,:-1].ravel(),i[1:,:-1].ravel(),i[1:,1:].ravel(),i[:-1,1:].ravel()
    I.extend(np.stack([a,b,c],1).tolist()); I.extend(np.stack([a,c,d],1).tolist()); V.append(G.reshape(-1,3)); UV.append(U.reshape(-1,2)); NR.append(Nn.reshape(-1,3)); nv+=m*n
def gnorm(G,ra):
    fw=np.roll(G[:,:-1],-1,1)-np.roll(G[:,:-1],1,1); fw=np.concatenate([fw,fw[:,:1]],1); v=unit(np.cross(fw,np.gradient(G,axis=0))); return v*np.sign((v*ra).sum(-1,keepdims=True)+1e-9)
def thread(pts,rad,up,taper=.55):
    "a thin three-sided thread; texels come from the plain strip at the edge of the sheet"
    global nv
    pts=np.array(pts); T_=unit(np.gradient(pts,axis=0)); px=rng.uniform(.02,.95); m=len(pts); vs=[];nn=[];uu=[]
    for a in range(m):
        b1=unit(np.cross(T_[a],up)); b2=np.cross(b1,T_[a])
        for b in range(3): g=TAU*b/3+np.pi/2; dv=np.cos(g)*b1+np.sin(g)*b2; vs.append(pts[a]+dv*rad*(1-taper*a/(m-1))); nn.append(dv*.55+up*.45); uu.append((px+b*.004,1-(12+a*36/m)/N))
    V.append(np.array(vs)); NR.append(unit(np.array(nn))); UV.append(np.array(uu))
    for a in range(m-1):
        for b in range(3): i0,i1,j0,j1=nv+a*3+b,nv+a*3+(b+1)%3,nv+a*3+3+b,nv+a*3+3+(b+1)%3; I.extend([(i0,j1,j0),(i0,i1,j1)])
    nv+=len(vs)
for si,(u0,u1,Rf,lay,wid,wr_) in enumerate(SEG):
    Lm=(u1-u0)*K; rows=int(round(Lm*pxmm)); rr=np.arange(-pad,rows+pad); s=(rr+.5)/pxmm; r0=Rf(u0+s/K).astype(F); circ=float(TAU*(r0.max()+2)); x=(np.arange(N)+.5)/N*circ; X,S=np.meshgrid(x,s); X=X.astype(F);S=S.astype(F); th=X/circ*TAU; sy,sx=pxmm,N/circ
    T=TH[si]; h=np.full(X.shape,.15,F); lid=np.full(X.shape,-1,np.int16); D=np.full(X.shape,99.,F); full=np.zeros(X.shape,F); shade=np.zeros(X.shape,F); weave=np.zeros(X.shape,F); fil=np.zeros(X.shape,F); Hk=[];Ek=[]
    fuzz=n2(X,S,2.2,2.2,540+si,3,circ=circ); nth=int(round(circ/.70)); per=.66; one=lambda f,seed,o=3:n2(x[None,:],0*x[None,:],f,0,seed,o,circ=circ)[0]
    for k,(c,tilt,ph) in enumerate(lay):
        jag=.30*one(.10,200+si*20+k)+.16*one(1.1,220+si*20+k,2)+.10*one(3.,230+si*20+k,1); t1=x/circ*TAU
        e=(c+tilt*np.sin(t1+ph)+.22*tilt*np.sin(2*t1+ph*1.7)+jag) if k else (Lm-.55-.5*np.abs(jag)*1.4)
        Ek.append(np.minimum(e,Lm-.4).astype(F))
    for k,(c,tilt,ph) in enumerate(lay):
        e=Ek[k]; t1=x/circ*TAU;  d=e[None,:]-S; ins=(d>0)&((d<wid)|(S>(Ek[k+1][None,:]-6 if k+1<len(lay) else -9.))); dp=np.maximum(d,0); under=gb(h,1.7*sy,1.7*sx)
        # tension folds: long, nearly parallel to the strip, a few run together; small puckers start at the edge and die out
        ask=d+(5.5 if k%2 else -5.5)*np.sin(t1[None,:]*1.+k*1.7)+2.2*np.sin(2*t1[None,:]+k); q1=n2(X,ask,.020,.15,300+si*20+k,2,circ=circ); q2=n2(X,ask,.040,.27,320+si*20+k,2,circ=circ); pk=n2(X+.6*d,d,.24,.07,340+si*20+k,3,circ=circ); big=n2(X,d,.05,.06,360+si*20+k,2,circ=circ)
        rg=np.maximum(0,1-np.abs(q1)*2.7)**1.6*(.55+.6*ss(-.4,.6,q2)); fold=wr_*(.95*rg+.40*np.maximum(0,1-np.abs(q2)*3.2)**1.5+.24*pk*np.exp(-dp/5.5)+.35*big)*ss(.3,2.6,d)
        tk=T*np.clip(1.+.32*one(.05,240+si*20+k,2),.62,1.4); hem=.80*np.clip(1.+.75*one(.09,260+si*20+k,2),.30,1.9)*np.exp(-((dp-1.0)/.95)**2); hem=hem+(np.clip(.9+1.3*one(.045,280+si,2),0,2.2)*np.exp(-dp/2.6) if (k==0 and si in(0,4)) else 0); top=under+tk+fold+hem-.16*np.exp(-dp/.28)
        # coarse gauze: uneven threads both ways, some thick, some pulled apart
        wv=.16*n2(X,d,.20,.20,380+si*20+k,2,circ=circ); a_=d/per+wv+.05*fuzz; b_=X/circ*nth+wv*1.3; ia,ib=np.floor(a_).astype(int),np.floor(b_).astype(int)%nth; H=np.random.default_rng(700+si*20+k); ta,tb=H.normal(0,1,400).astype(F),H.normal(0,1,nth+1).astype(F); wa,wb=ta[ia%400],tb[ib]
        ca,cb=np.abs((a_%1)-.5)*2,np.abs((b_%1)-.5)*2; pa,pb=np.sqrt(np.clip(1-(ca/(.90+.10*np.clip(wa,-1.5,1.5)))**2,0,1)),np.sqrt(np.clip(1-(cb/(.88+.10*np.clip(wb,-1.5,1.5)))**2,0,1)); over=(ia+ib)%2==0
        we=np.where(over,np.maximum(pa,.55*pb),np.maximum(pb,.55*pa)); tone=np.where(np.where(over,pa>=.55*pb,.55*pa>pb),wa,wb)
        f_=top+.085*we*(.8+.25*np.clip(wa+wb,-2,2)*.5)+.035*fuzz; full=np.where(ins,f_,full); weave=np.where(ins,we,weave); fil=np.where(ins,tone,fil); lid=np.where(ins,k,lid); D=np.where(ins,np.minimum(d,99),D); Hk.append(gb(top,.4*sy,.4*sx))
        o=np.maximum(-d,0); shade=np.where(ins,0,np.maximum(shade,(d<=0)*(.55*np.exp(-o/.7)+.45*np.exp(-o/2.6)))); h=np.where(ins,top,h)
    # true surface normal turn by turn, so that the step itself stays in the mesh
    phi=-np.pi/2+th; rad=np.stack([np.cos(phi),0*phi,np.sin(phi)],-1); nimg=rad.astype(F).copy()
    for k in range(len(lay)):
        m_=lid==k
        if not m_.any(): continue
        g=np.where(m_,full,Hk[k]); Pp=surf(phi,Y(u0)-S,(r0[:,None]+g).astype(F)).astype(F); n=unit(np.cross(np.roll(Pp,-1,1)-np.roll(Pp,1,1),np.gradient(Pp,axis=0))); n*=np.sign((n*rad).sum(-1,keepdims=True)+1e-9); nimg=np.where(m_[...,None],n,nimg)
    # colour: washed-out cotton, beige-brown where it is touched and where wet dirt has dried along the edges
    A0=n2(X,S,.030,.038,600+si,4,circ=circ); A1=n2(X,S,.10,.12,610+si,4,circ=circ); A2=n2(X,S,.55,.55,620+si,3,circ=circ); low=.5-.5*np.sin(phi)
    hb=gb(full,2.6*sy,2.6*sx); rel=(full-hb)*(shade<.03); cav=np.clip(-rel*1.7,0,1); crest=np.clip(rel*.9,0,1); edge=np.exp(-(np.clip(D,0,30)/2.6)**1.3); tide=np.exp(-((np.clip(D,0,30)-3.2-1.6*A1)/1.1)**2)*ss(.0,.9,A0+.4*A1)
    A3=n2(X,np.clip(D,0,30)+3*A1,.020,.13,630+si,3,circ=circ)      # streaks that run along the strip
    st=.36*ss(-.3,1.0,A0+.35*A1)+.44*ss(-.3,.9,A3+.25*A2)+.20*low+.34*edge*ss(-.8,.6,A1+.5*A0)+.10*tide+.60*gb(cav,.5*sy,2.2*sx)+.45*shade-.25*crest; spot=ss(1.1,1.5,.7*A1+.55*A2+.5*A0)
    c0,c1,c2,c3=(lin(np.array(v)/255.) for v in((231,225,213),(196,188,174),(150,143,130),(104,98,89)))
    col=lerp(c0,c1,ss(.12,.62,st)[...,None]); col=lerp(col,c2,(ss(.50,1.10,st)*.85)[...,None]); col=lerp(col,c3,(spot*.18+ss(1.0,1.5,st)*.5)[...,None])
    col=col*(1+.035*np.clip(fil,-2,2)+.03*A2)[...,None]*(.87+.15*weave)[...,None]*(1-.05*(lid%2==1)+.03*(lid%3==0))[...,None]; hair=np.exp(-(np.clip(D,0,9)/.45)**2); col=lerp(col,c1*.92,(hair*.35*(.6+.4*fuzz))[...,None]); col*=(1-.36*shade)[...,None]
    Aoc=np.clip(1-.60*cav-.72*shade-.14*(1-weave),.22,1); a0=row; sl=slice(a0,a0+rows+2*pad); base[sl]=col; rough[sl]=np.clip(.97-.02*fuzz,0,1); ao[sl]=Aoc; want[sl]=nimg
    # ---- mesh, strip by strip: a lip of four rings, then rows every two millimetres
    nt=80 if si==4 else 72 if si==0 else 56; tj=np.arange(nt+1)/nt; js=(tj*N).round().astype(int)%N; ph_=-np.pi/2+tj*TAU; ra=np.stack([np.cos(ph_),0*ph_,np.sin(ph_)],-1)
    def smp(H,sv): iy=np.clip(sv*pxmm+pad-.5,0,rows+2*pad-1.001); i=iy.astype(int); f=iy-i; return H[i,js]*(1-f)+H[i+1,js]*f
    ruv=lambda sv:1-(a0+np.clip(sv*pxmm+pad,0,rows+2*pad))/N; R0=lambda sv:np.interp(sv,s,r0); mid=gb(full,.45*sy,.45*sx); hgt=lambda sv,j:float(full[int(np.clip(sv*pxmm+pad,0,rows+2*pad-1)),j%N])
    for k,(c,tilt,ph) in enumerate(lay):
        e=Ek[k][js]; nx=(Ek[k+1][js] if k+1<len(lay) else None); far=(e-nx+2.5) if nx is not None else np.minimum(wid,e); far=np.maximum(np.minimum(far,e),2.2); lo=np.full(js.shape,-9.)
        if k: # what it lies on: the topmost earlier strip just behind the edge
            for q in range(k): dq=Ek[q][js]-(e+.4); ok=(dq>0)&(dq<wid); lo=np.where(ok,smp(Hk[q],e+.4),lo)
        lo=np.where(lo<-1,-.10,lo-.15); tp=smp(Hk[k],e-.45)
        G=[surf(ph_,Y(u0)-(e+.02),R0(e)+lo),surf(ph_,Y(u0)-(e+.42),R0(e)+lo+(tp-lo)*.42),surf(ph_,Y(u0)-(e+.34),R0(e)+lo+(tp-lo)*.80),surf(ph_,Y(u0)-(e-.10),R0(e)+tp*1.0-.03)]; U=[np.stack([tj,ruv(e-v)],-1) for v in(.12,.20,.32,.50)]
        n_=max(3,int(round(float((far-1.1).max())/2.6))); ds=[np.full(js.shape,.62),np.full(js.shape,1.15)]+[1.15+(far-1.15)*q for q in np.linspace(0,1,n_+1)[1:]]
        for q in ds: sv=e-q; G.append(surf(ph_,Y(u0)-sv,R0(sv)+smp(Hk[k],sv)+.08)); U.append(np.stack([tj,ruv(sv)],-1))
        if nx is None: # front end of the wrap, thickness seen from the front
            sv=e-ds[-1]
            for a_,b_ in((-.25,.75),(-.2,-.2)): G.append(surf(ph_,Y(u0)-sv-a_,R0(sv)+smp(Hk[k],sv+.3)*b_)); U.append(np.stack([tj,ruv(sv+.4)],-1))
        G=np.array(G);U=np.array(U); vn=gnorm(G,ra[None]); vn[0]=unit(ra*.25+np.array([0,-1.,0])*.97); vn[1]=unit(ra*.45+np.array([0,-1.,0])*.9); vn[2]=unit(ra*.8+np.array([0,-1.,0])*.6); vn[3]=unit(vn[4]*.75+np.array([0,-1.,0])*.25)
        if nx is None: vn[-3]=vn[-4]; vn[-2]=unit(ra*.72+np.array([0,1.,0])*.7); vn[-1]=unit(ra*.15+np.array([0,1.,0])*.98)
        Uw=U[:5].copy(); Uw[...,0]=tj*circ/153.*.62+.19*rng.random(); Uw[...,1]=1-(PT+3+np.array([0,8.,15.,20.,24.])[:,None])/N
        grid(G[:5],Uw,vn[:5],True); grid(G[4:],U[4:],vn[4:])
        # fringe: short hairs that leave the edge backwards, most lie down on the turn below, some stand off
        seen=lambda j,sv:not any(Ek[q][j%N]>sv-.15 and Ek[q][j%N]-sv<wid for q in range(k+1,len(lay)))
        for j in rng.integers(0,N,int(circ/(1.7 if k else 1.1))):
            ee=float(Ek[k][j]); p0=-np.pi/2+j/N*TAU
            if np.sin(p0)<-.55 or not seen(j,ee): continue
            ln=rng.gamma(2.2,.72)+.35; cu=rng.normal(0,.9); lift=rng.uniform(.0,.55) if rng.random()<.45 else 0.; r_=float(np.interp(ee,s,r0)); t0_=hgt(ee-.35,j); pts=[]
            for q in(0,.4,1.): sv=ee-.25+ln*q; jj=int(j+cu*ln*q*q/circ*N); g=(hgt(min(sv,Lm-.5),jj)+.10) if sv<Lm-.3 else t0_-.5*(sv-Lm+.3); pts.append(surf(np.float64(p0+cu*ln*q*q/r_),np.float64(Y(u0)-sv),np.float64(r_+max(g*(q)+t0_*(1-q)*.75,g)+lift*q)))
            thread(pts,.075*rng.uniform(.8,1.4),np.array([np.cos(p0),0,np.sin(p0)]))
        # loose threads pulled out of the weave
        for _ in range((3 if si in(0,4) else 1) if k<6 else 0):
            for tr in range(40):
                j=int(rng.integers(0,N)); ee=float(Ek[k][j]); p0=-np.pi/2+j/N*TAU
                if np.sin(p0)>-.1 and seen(j,ee): break
            else: continue
            ln=rng.uniform(5,15); a0_=rng.normal(0,.7); cu=rng.normal(0,.16); r_=float(np.interp(ee,s,r0)); pos=np.array([0.,ee-.4]); dr=a0_ if rng.random()<.5 else a0_+np.pi/2*rng.choice([-1,1]); pts=[]; amp=rng.uniform(.3,1.6)
            for q in range(9):
                f=q/8; j_=int(j+pos[0]/circ*N); sv=min(pos[1],Lm-.4); r2=float(np.interp(sv,s,r0)); pts.append(surf(np.float64(p0+pos[0]/r2),np.float64(Y(u0)-pos[1]),np.float64(r2+hgt(sv,j_)+.12+amp*np.sin(np.pi*min(1,f*1.15))**2*(.4+.6*f)))); dr+=cu+rng.normal(0,.16); pos=pos+np.array([np.sin(dr),np.cos(dr)])*ln/8; pos[1]=np.clip(pos[1],1,Lm+.8)
            thread(pts,.135*rng.uniform(.8,1.2),np.array([np.cos(p0),0,np.sin(p0)]),.35)
    # torn tape ends, tucked in and come loose: one on the eyepiece, one on the front bell
    for (sc,p_s,ln,wd,dirn) in ({4:[(35.5,np.radians(168),19.,14.,-1)],0:[(97.,np.radians(176),32.,17.,-1)]}).get(si,[]):
        m,n=17,9; G=np.zeros((m,n,3));U=np.zeros((m,n,2)); r_=float(np.interp(sc,s,r0)); tear=rng.normal(0,.9,n); tear=np.convolve(np.pad(tear,1,'edge'),[.25,.5,.25],'valid')
        for a in range(m):
            for b in range(n):
                f,w=a/(m-1),b/(n-1)*2-1; al=f*(ln+tear[b]*1.6); sv=np.clip(sc+w*wd/2+2.2*f*f,.5,Lm-.5); p=p_s+dirn*al/r_; j=int(((p+np.pi/2)/TAU%1)*N); r2=float(np.interp(sv,s,r0)); base_=float(gb(full[max(0,int(sv*pxmm)-16):int(sv*pxmm)+36,:],1.2*sy,1.2*sx)[16,j]) if False else float(mid[int(sv*pxmm+pad),j])
                up=(.80*(1-abs(w)**5)+.42*np.exp(-((abs(w)-.86)/.10)**2))*ss(0,.10,np.float64(f+.02))+.55*np.sin(w*4+f*5)*.35+.75*f**3*(1+.45*w)-(.9 if abs(w)>.99 else 0)
                G[a,b]=surf(np.float64(p),np.float64(Y(u0)-sv),np.float64(r2+base_+up)); U[a,b]=((((p+np.pi/2)/TAU+.31)%1)*.86+.07,1-(64+PT)/2/N-w*(PT-64-14)/2/N)
        U[...,0]=U[0,0,0]+np.linspace(0,ln/circ,m)[:,None] if U[0,0,0]+ln/circ<.98 else U[0,0,0]-np.linspace(0,ln/circ,m)[:,None]
        fu,fv=np.gradient(G,axis=0),np.gradient(G,axis=1); vn=unit(np.cross(fu,fv)); rd=unit(G*np.array([1,0,1])-np.array([0,0,ZS])); vn*=np.sign((vn*rd).sum(-1,keepdims=True)+1e-9); grid(G,U,vn,True)
        for b in np.linspace(0,n-1,22):
            i0=int(min(b,n-2)); f=b-i0; p=G[-1,i0]*(1-f)+G[-1,i0+1]*f; q=G[-3,i0]*(1-f)+G[-3,i0+1]*f; dv=unit(p-q); r3=unit(p*np.array([1,0,1])-np.array([0,0,ZS])); ln_=rng.uniform(1.5,6.5); sd=rng.normal(0,.35); pts=[p-dv*.6]; 
            for z in range(1,5): dv=unit(dv+np.array([0,sd*.35+rng.normal(0,.12),0])-r3*rng.uniform(-.05,.16)); pts.append(pts[-1]+dv*ln_/4)
            thread(pts,.12*rng.uniform(.8,1.4),r3,.4)
    TOP[f'R{si}']=(r0[:,None]+mid).astype(F)[::4,::8]; TOP[f's{si}']=np.array([Y(u0),Lm,pad,pxmm]); row+=rows+2*pad
base[:64]=lin(np.array((206,197,180))/255.)*(1+.07*rng.normal(size=(64,N,1))); rough[:PL]=.97
yy,xx=np.mgrid[64:PL,0:N].astype(F); q=(xx/13.4,(yy-64)/pxmm); fz=n2(xx/N*153.,yy/pxmm,.8,.8,801,3,circ=153.); wx,wy=q[0]/.70+.10*fz,q[1]/.70+.12*fz; over=(np.floor(wx)+np.floor(wy))%2==0; pa,pb=np.abs(np.sin(np.pi*wx)),np.abs(np.sin(np.pi*wy)); we=np.where(over,np.maximum(pa,.55*pb),np.maximum(pb,.55*pa)); st_=n2(xx/N*153.,yy/pxmm,.05,.10,803,4,circ=153.); rim_=np.exp(-(np.maximum(yy-64,0)*np.maximum(PT-yy,0)/(PT-64)/9.)**1.5)*(yy<PT)
base[64:PL]=(lerp(lin(np.array((226,219,206))/255.),lin(np.array((186,177,162))/255.),(.55*ss(-.4,1.,st_)+.35*rim_)[...,None])*(.86+.16*we)[...,None]*(1+.05*fz)[...,None]); hh=np.zeros((N,N),F); hh[64:PL]=.07*we+.10*n2(xx/N*153.,yy/pxmm,.10,.30,805,3,circ=153.)
base[PT:PL]*=(.34+.66*ss(1.,20.,yy[PT-64:]-PT))[...,None]
first=np.zeros(len(I),bool)
for a_,b_ in WALL: first[a_:b_]=True
I=[*np.array(I)[first],*np.array(I)[~first]]      # edges first: the surfaces decide what the texels mean
V,UV,NR,I=np.vstack(V).astype(F),np.vstack(UV).astype(F),np.vstack(NR).astype(F),np.array(I)
fn=np.cross(V[I[:,1]]-V[I[:,0]],V[I[:,2]]-V[I[:,0]]); keep=np.linalg.norm(fn,axis=1)>1e-9; I=I[keep]; fn=fn[keep]; bad=(fn*NR[I].mean(1)).sum(1)<0; I[bad]=I[bad][:,::-1]
A=Atlas(N,UV[I].reshape(-1,6),V[I].reshape(-1,9),NR[I].reshape(-1,9),np.zeros(len(I),int),grow=5)
w=con(want[::-1].reshape(-1,3)[A.ix]); th_=A.ix//N>=N-PL; w[th_]=A.Nn[th_]; A.bump(w,con(hh[::-1].reshape(-1)[A.ix]))
code=A.encode(w); fb=lambda im:np.ascontiguousarray(im[::-1].reshape(N*N,-1)[A.ix])
save(srgb(A.image(fb(base))),W+'/C_base.webp',88); save(A.image(code*.5+.5),W+'/C_nrm.webp',84); save(A.image(fb(np.stack([ao,rough,0*rough],-1))),W+'/C_orm.webp',80,1024)
Image.open(W+'/C_base.webp').resize((1024,1024)).save(W+'/C_prev.png')
np.savez(W+'/cloth.npz',V=V,UV=UV,NR=NR,I=I,**TOP); print('cloth',len(I),'triangles',{f:os.path.getsize(W+f'/C_{f}.webp')//1024 for f in('base','nrm','orm')})
