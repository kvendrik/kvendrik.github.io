"""Step 5: paints the sleeve atlas (left half = right arm, right half = left arm) with the one cloth recipe of the suit (out/suit/build/cloth.py). usage: legsvenv/bin/python tex_arm.py [size] -> work/tex_sleeve_{c,o,n}.png
Pieces in one half: sleeve (v 0...798), cuff band (v .80...8955), tab and velcro strip (v above .90)."""
import sys,time;B=__file__.rsplit('/',1)[0];sys.path[:0]=[B.rsplit('/',2)[0]+'/suit/build',B]
from cloth import *
from PIL import Image
W=B.rsplit('/',1)[0]+'/work/';S=int(sys.argv[1]) if len(sys.argv)>1 else 4096;HS=S//2;t0=time.time()
C_=np.full((S,S,3),.5,np.float32);O_=np.zeros((S,S,3),np.float32)+np.float32([1,.95,0]);N_=np.zeros((S,S,3),np.float32)+np.float32([.5,.5,1])
def rect(v0,v1,u0=0.,u1=1.):
    """texel rows and columns of a piece in one half, and their u,v"""
    r0,r1=int(np.floor((1-v1)*S)),int(np.ceil((1-v0)*S));c0,c1=int(np.floor(u0*HS)),int(np.ceil(u1*HS));return r0,min(r1,S),c0,c1,((np.arange(c0,c1)+.5)/HS).astype('f'),(1-(np.arange(r0,min(r1,S))+.5)/S).astype('f')
wrap=lambda a:np.concatenate([a[:,-3:],a,a[:,:4]],1).astype(np.float32)
def pick(G,row,col): return cv2.remap(wrap(G),(col+3).astype(np.float32),row.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def nrm(a): return a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-12)
def write(sd,r,col,rg,sx,sy,oc,mask=None):
    r0,r1,c0,c1=r[:4];o=HS*sd;s=np.s_[r0:r1,c0+o:c1+o];n=normalmap(sx,sy);orm=np.stack([oc,rg,0*rg],-1).astype('f');c=srgb(np.clip(col,0,1))
    if mask is not None: m=mask[...,None];c=np.where(m,c,C_[s]);orm=np.where(m,orm,O_[s]);n=np.where(m,n,N_[s])
    C_[s]=c;O_[s]=orm;N_[s]=n
TINT=np.float32([1.02,1.0,.97])          # the light of the scene is blue already, so the shade of the folds stays grey
UP=np.float32([-.72,.05,.69]);LIGHT=.62      # dusk light comes from all sides; the side of a fold that looks up is painted a little lighter than the other one
TURN=dict(R=np.float32([1.38,1.32,1.25]),L=np.float32([.95,.985,1.03]))      # the right arm shows its shadow side all the time: a little lighter and warmer it matches the left one
def shade(col,a): return col*TURN[side]*np.clip(a,.03,1.25)[...,None]**TINT
def pulls(P,X,Y,C,seed,n,y0,y1,k=1.):
    """round 7: sharp dry pull lines from the elbow down the forearm and up the upper arm: a narrow edge, one steep and one long side, never two alike"""
    rv=np.random.default_rng(seed);ys=Y[:,0]
    for i in range(n):
        cu,cv=rv.uniform(0,C),rv.uniform(y0,y1);a=rv.choice([-1,1])*rv.uniform(.25,1.05);L=k**.6*rv.uniform(.030,.085);w=k*rv.uniform(.0016,.0034);h=k*rv.uniform(.0010,.0026);cu_=rv.uniform(-5,5);ext=L*.5*abs(np.sin(a))+.03;j=np.flatnonzero(np.abs(ys-cv)<ext)
        if len(j)<2: continue
        j=slice(j[0],j[-1]+1);dx=(X[j]-cu+C/2)%C-C/2;dy=Y[j]-cv;t=dx*np.cos(a)+dy*np.sin(a);d=-dx*np.sin(a)+dy*np.cos(a)-cu_*t*t;tp=np.clip(1-(np.abs(t)/(L*.5))**2,0,1)**.8;sg=rv.choice([-1,1]);d=d*sg;pr=np.where(d>0,np.exp(-d/w),np.exp(d/(w*2.6)))-.35*np.exp(-((d-w*2.6)/(w*1.3))**2)
        P.H[j]+=(h*tp*pr).astype(np.float32)
    P.H[:]=gb(P.H,.00030*P.ppm)
for sd,side in enumerate('RL'):
    f=np.load(W+f'sleevefine_{side}.npz');Pf,Nf,vv,L,C=f['P'].astype('f'),f['N'].astype('f'),f['vv'],f['L'],float(f['C']);S1,ri=f['S1'].astype('f'),f['ri'];NR,NC=Pf.shape[:2];R2,N2=S1.shape[:2];m=np.load(W+f'sleeve_{side}.npz');ao=np.load(W+f'ao_sleeve_{side}.npy');tag=m['tag'];aos=ao[tag=='sleeve'].reshape(R2,-1)[:,:N2]
    # ---- the sleeve
    r=rect(0.,.798);u,v=r[4:];row=np.interp(-v,-vv,np.arange(NR));y=np.interp(row,np.arange(NR),L).astype('f');x=(u*C).astype('f');X,Y=np.meshgrid(x,y);COL,ROW=np.meshgrid((u*NC).astype('f'),row.astype('f'));ppm=HS/C;sd_=41+30*sd;P=Paint(X,Y,ppm,sd_,C)
    # normals of the game mesh against normals of the fine cloth
    n1=nrm(np.cross(np.roll(S1,-1,1)-np.roll(S1,1,1),np.gradient(S1,axis=0)));n1*=np.sign((n1*Nf[ri.astype(int)][:,(np.arange(N2)*NC//N2)]).sum());r1=np.interp(ROW[:,0],ri,np.arange(R2))[:,None]+0*COL;c1=COL*N2/NC
    n=nrm(pick(Nf,ROW,COL));N1=nrm(pick(n1,r1,c1));tu=pick(np.roll(S1,-1,1)-np.roll(S1,1,1),r1,c1);tu=nrm(tu-N1*(tu*N1).sum(-1,keepdims=True));tv=pick(np.gradient(S1,axis=0),r1,c1);tv=nrm(tv-N1*(tv*N1).sum(-1,keepdims=True));q=np.maximum((n*N1).sum(-1),.35);fx=np.clip(-1.25*(n*tu).sum(-1)/q,-1.6,1.6);fy=np.clip(-1.25*(n*tv).sum(-1)/q,-1.6,1.6);tU=(tu@UP).astype('f');tV=(tv@UP).astype('f');del tu,tv
    # height above the surroundings and openness to the sky, from the fine cloth
    b=lambda A,s:np.stack([cv2.GaussianBlur(np.concatenate([A[:,-30:,k],A[:,:,k],A[:,:30,k]],1),(0,0),s)[:,30:-30] for k in range(3)],-1);cr=pick(((Pf-b(Pf,4.5))*Nf).sum(-1),ROW,COL);op=np.clip((pick(f['hol'].astype('f'),ROW,COL)-.50)/.47,0,1);big=np.clip(pick(aos.astype('f'),r1,c1),0,1);print(side,'open to the sky',np.percentile(op,[2,20,50,80]).round(2),'mesh',np.percentile(big,[2,20,50,80]).round(2),flush=True)
    creases(P,x,y,sd_*3,C,.42,ss(.006,.02,Y)*(1-.5*ss(.0,.004,cr))*(1+1.5*ss(.13,.26,Y)));pulls(P,X,Y,C,sd_*7+1,46,.10,float(L[-1])-.03);pulls(P,X,Y,C,sd_*7+2,44,.25,float(L[-1])-.03,1.9)
    xs=np.linspace(-.01,C+.01,900);P.seam(np.stack([xs,0*xs+.0052],1),side=-1,rows=(-.0022,-.0052),band=.0045,raise_=.0004,pucker=1.5,groove=1.3,wob=.4)             # cuff seam: the full sleeve is sewn into the band
    ys=np.linspace(0,float(L[-1]),1500);P.seam(np.stack([0*ys+.715*C+.0015*np.sin(ys*31),ys],1),side=1,rows=(.0018,.0078),band=.0096,raise_=.0009,pucker=1.25,groove=1.4,reach=1.1)       # felled seam under the arm
    ys=np.linspace(.0,.36,900);P.seam(np.stack([.18*C+.10*C*ss(0,.30,ys)+0*ys,ys],1),side=-1,rows=(.0018,),band=.0060,raise_=.0006,pucker=.9,groove=1.2)                         # second seam over the back of the forearm to the elbow patch
    dirt=.15+.60*np.exp(-Y/.012)+.75*ss(.80,.35,op)+.42*np.exp(-((Y-.215)/.055)**2)*np.clip(.6+.6*noise(X,Y,.03,sd_+77,3,.6,C),0,1.3);col,rg=cloth(P,sd_,cr,dirt)
    # snow: what the wind left on the side that looks up, thick in the hollows of the folds
    up=(n*np.float32([-.72,.05,.69])).sum(-1);D=np.zeros_like(X);rs=np.random.default_rng(5+sd)
    for cu,cv,a,s_ in ((.50,.105,.030,.95),(.36,.062,.020,.75),(.43,.175,.030,.80),(.58,.150,.022,.62),(.30,.150,.024,.70),(.46,.030,.012,.55),(.40,.27,.034,.75),(.55,.34,.034,.7)):
        cu+=rs.normal(0,.03);cv+=rs.normal(0,.010);dx=(X/C-cu+.5)%1-.5;D=np.maximum(D,s_*np.exp(-((dx*C/a)**2+((Y-cv)/(a*.72))**2)))
    D=D*np.clip(.75+.55*noise(X,Y,.011,sd_+9,3,.6,C),0,1.5)+.30*ss(.35,.9,up)*np.clip(noise(X,Y,.020,sd_+10,3,.6,C)-.35,0,1);D=np.clip(D*ss(-.1,.45,up)*(.72+.55*ss(.95,.5,op)),0,1);col,rg,cov=snowed(P,col,rg,D,sd_+11)
    sx,sy=slope(P.H,C/HS,float(np.median(np.abs(np.diff(y)))))
    Hs=gb(P.H,.0007*P.ppm);qx_,qy_=slope(Hs,C/HS,float(np.median(np.abs(np.diff(y)))));tl=np.clip(-(qx_*tU+qy_*tV),-.7,.7);col=col*np.clip(1+(.55+.45*ss(.22,.32,Y))*tl-.30*np.clip(gb(P.H,.006*P.ppm)-Hs,0,.0016)/.0016,.62,1.24)[...,None];del Hs,qx_,qy_,tl
    a=np.clip(op*1.04,0,1)**1.1*np.clip(.25+.80*big,0,1);col=shade(col,(.40+.60*a)*(1-.13*ss(.0,.0010,-cr)+.05*ss(.0002,.0014,cr))*np.clip(1+LIGHT*((n-N1)*UP).sum(-1)+.10*(n@UP-.4),.55,1.32));oc=np.clip(.16+.84*a,0,1)*np.clip(1-60*np.maximum(gb(P.H,5)-P.H,0),.6,1);write(sd,r,col,rg,fx+sx,fy+sy,oc);del P,X,Y,n,N1,fx,fy
    # ---- the band of the cuff
    r=rect(.7985,.8965);u,v=r[4:];x=(u*.255).astype('f');y=((.8925-v)/.0855*.0585).astype('f');X,Y=np.meshgrid(x,y);per=.255;P=Paint(X,Y,HS/.255,sd_+1,per);creases(P,x,y,sd_*3+7,per,.5);xs=np.linspace(-.01,.265,700)
    for y_,rw,pk in((.0018,(.0022,),2.1),(.0560,(-.0078,-.0050),2.4)): P.seam(np.stack([xs,0*xs+y_],1),side=1,rows=rw,band=.0008,raise_=.0001,pucker=pk,groove=.3,wob=.3)
    acu=ao[tag=='cuff'];Pc=m['P'][tag=='cuff'];k=len(acu)//128;ac=acu.reshape(k,128);# rows of the band mesh -> place in the picture
    Uc=np.zeros(k);F=m['F'];Uf=m['U'];idx=np.flatnonzero(tag=='cuff');inv=np.full(len(tag),-1);inv[idx]=np.arange(len(idx));sel=(inv[F]>=0).all(1);vr=np.zeros(len(idx));vr[inv[F[sel]].ravel()]=Uf[sel][...,1].ravel();vr=vr.reshape(k,128).mean(1);o=np.argsort(-vr);rowm=np.interp(-v,-vr[o],o.astype(float)) if 0 else np.interp(v,vr[o][::-1],np.arange(k)[o][::-1]);aoc=pick(ac.astype('f'),np.repeat(rowm[:,None],len(u),1),np.repeat((u*128)[None],len(v),0));aoc=np.clip(gb(aoc,3),0,1)
    cr=P.H-gb(P.H,.004*P.ppm);dirt=.16+.75*np.exp(-np.abs(Y)/.0022)+.25*np.exp(-np.maximum(Y,0)/.012);col,rg=cloth(P,sd_,cr,dirt);D=np.clip(.55*np.clip(noise(X,Y,.016,sd_+14,3,.6,per)-.55,0,1)*ss(-.2,.5,np.cos((X/per-.45)*2*np.pi)),0,.8);col,rg,cov=snowed(P,col,rg,D,sd_+15);sx,sy=slope(P.H,.255/HS,.0585/.0855/S)
    a=np.clip(.20+.85*aoc,0,1);inside=ss(.0004,-.0016,Y);col=shade(col,(.32+.68*a)*(1-.80*inside));write(sd,r,col,rg,sx,sy,np.clip((.2+.8*a)*(1-.8*inside),0,1));del P
    # ---- tab and velcro strip
    for nm,(v0,v1,u0,u1),fxy,Ln,h,rc in (('tab',(.900,.998,0.,.345),lambda u,v:((u-.01)/.325*.0797,(v-.949)/.094*.051),.0797,.051,.0125),('velcro',(.903,.992,.35,.96),lambda u,v:((u-.36)/.59*.1434,(v-.9475)/.085*.030),.1434,.030,.002)):
        r=rect(v0,v1,u0,u1);u,v=r[4:];x=fxy(u,0*u)[0].astype('f');y=-fxy(0*v,v)[1].astype('f');X,Y=np.meshgrid(x,y);ppm=1/float(x[1]-x[0]);P=Paint(X,Y,ppm,sd_+3);dx=np.minimum(X,Ln-X);dy=h/2-np.abs(Y);cx=np.maximum(rc-dx,0);cy=np.maximum(rc-dy,0);De=np.where((dx<rc)&(dy<rc),rc-np.hypot(cx,cy),np.minimum(dx,dy));al=np.where(dy<dx,X,Y);aot=float(np.median(ao[tag==nm]));e=np.exp(-np.maximum(De,0)/.0010)
        if nm=='tab':
            creases(P,x,y,sd_*3+17,None,.8);P.H+=(.00055*np.exp(-((De-.0011)/.0008)**2)).astype('f');H,th,dk=P.rows(None,None,None,al,De,(.0036,));P.H+=H.astype('f');P.thread=np.maximum(P.thread,th.astype('f'));P.dark*=dk.astype('f');pk=np.clip(noise(X,Y,.006,sd_+20,2,.5),-1,1)*np.exp(-np.maximum(De-.003,0)/.004);P.H+=(.00030*pk).astype('f')
            col,rg=cloth(P,sd_+(7 if side=='R' else 12),P.H-gb(P.H,.004*ppm),.14+.55*np.exp(-np.maximum(De,0)/.0025));D=np.clip(.5*(noise(X,Y,.014,sd_+22,3,.6)-.7),0,.6);col,rg,cov=snowed(P,col,rg,D,sd_+23);col=col*(1-.35*np.exp(-((De-.0020)/.00035)**2))[...,None];oc=.95-.25*e
        else:       # loops: a mat of fine crossing hairs, matt, darker than the cloth
            q=np.zeros_like(X);rv=np.random.default_rng(sd_+31);k_=int(X.size/ppm**2*1.5e6);px=rv.uniform(0,X.shape[1],k_);py=rv.uniform(0,X.shape[0],k_);an=rv.uniform(0,3.14,k_);ln=rv.uniform(.0007,.0020,k_)*ppm;hh=rv.uniform(.35,1.,k_)
            for i in range(k_): x0,y0=px[i],py[i];x1,y1=x0+np.cos(an[i])*ln[i],y0+np.sin(an[i])*ln[i];cv2.line(q,(int(x0*8),int(y0*8)),(int(x1*8),int(y1*8)),float(hh[i]),1,cv2.LINE_AA,3)
            q=gb(q,.45);P.H+=.00050*q+.00035*noise(X,Y,.004,sd_+32,3,.6);col=np.ones(X.shape+(3,),'f')*lin([186,184,176])*(.50+.70*np.clip(q,0,1.2))[...,None]*(1+.10*noise(X,Y,.010,sd_+33,3))[...,None];lint=ss(1.35,1.9,noise(X,Y,.0016,sd_+34,2))*.5;col=col*(1-lint[...,None])+lin([214,216,216])*lint[...,None];H,th,dk=P.rows(None,None,None,al,De,(.0018,));P.H+=H.astype('f');col=col*dk[...,None]*(1-th[...,None]*.7)+THREAD*(th*.7)[...,None];rg=np.full(X.shape,.97,'f');D=np.clip(.55*(noise(X,Y,.012,sd_+35,3,.6)-.5),0,.6);col,rg,cov=snowed(P,col,rg,D,sd_+36);oc=.70+.3*np.clip(q,0,1)
        sx,sy=slope(P.H,1/ppm,float(abs(y[1]-y[0])));col=shade(col,np.full(X.shape,.45+.55*min(1.,aot*1.1),'f'));write(sd,r,col,rg,sx,sy,np.clip(oc,0,1))
    print('side',side,'%.0fs'%(time.time()-t0),flush=True)
for a,n in((C_,'c'),(O_,'o'),(N_,'n')): Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8')).save(W+f'tex_sleeve_{n}.png',compress_level=1)
print('written %.0fs'%(time.time()-t0))
