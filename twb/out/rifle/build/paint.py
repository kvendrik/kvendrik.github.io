# paints the two sheets in texture space. paint.py <size> [A|B|AB]
import sys,os,json,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from texlib import *
from PIL import ImageDraw
N=int(sys.argv[1]); NS=N; which=sys.argv[2] if len(sys.argv)>2 else 'AB'; t0=time.time(); K=.3523
U=lambda P:1045-P[:,1]/K
Vv=lambda P:545-P[:,2]/K
ZB=(545-376)*K; ZS=(545-178)*K; Y=lambda u:(1045-u)*K; Z=lambda v:(545-v)*K; TAU=2*np.pi
D=np.load(W+'/dump.npz'); names=sorted({k.split('|')[0] for k in D.files}); names=[n for n in names if not n.startswith(('glass','lensIn'))]
MATS=['paint','steel','alu','polymer','rubber','bright','inside']
def load(a):
    p_,n_,u_,m_,o_=[],[],[],[],[]
    for i,n in enumerate(names):
        m=D[n+'|m']; s=(m=='paint')==(a=='A'); 
        if s.any(): p_.append(D[n+'|p'][s]); n_.append(D[n+'|n'][s]); u_.append(D[n+'|u'][s]); m_.append(np.array([MATS.index(x) for x in m[s]])); o_.append(np.full(s.sum(),i))
    m_=np.concatenate(m_); o_=np.concatenate(o_); s=Atlas(N,np.concatenate(u_),np.concatenate(p_),np.concatenate(n_),m_); s.obj=o_[s.tri]
    b=np.load(f'{W}/bake_{a}_bevel.npy'); q=s.take(b[...,:3],b[...,3]>0)*2-1; l=np.linalg.norm(q,axis=1,keepdims=True); q=np.where(l>.5,q/np.maximum(l,1e-6),s.Nn); q=np.where((q*s.Nn).sum(1,keepdims=True)<.2,s.Nn,q); s.want=con(q)
    s.de=np.full(s.n,9.,F); s.dc=s.de.copy(); pp=np.concatenate(p_)
    for i in np.unique(o_): q=s.obj==i; A_,B_=edges(pp[o_==i],deg=40 if names[i].startswith('bolt') else 16); s.de[q]=edist(s.P[q],s.Nn[q],A_) if len(A_[0]) else 9; s.dc[q]=edist(s.P[q],s.Nn[q],B_) if len(B_[0]) else 9
    print('edges',f'{time.time()-t0:.0f}s',flush=True)
    f=f'{W}/bake_{a}_ao.npy'
    if os.path.exists(f): b=np.load(f); q=s.take(b[...,:3],b[...,3]>0); s.ao,s.cav,s.ins=q[:,0],q[:,1],q[:,2]; b=np.load(f.replace('_ao','_wide')); q=s.take(b[...,:3],b[...,3]>0); s.in5,s.in10,s.cav5=q[:,0],q[:,1],q[:,2]
    else: s.ao=np.ones(s.n,F); s.cav=s.ins=s.in5=s.in10=s.cav5=s.ao
    print(a,'loaded',s.n,f'{time.time()-t0:.0f}s',flush=True); return s
def finish(s,a,base,metal,rough,h,ao):
    s.bump(s.want,h)
    if os.environ.get('PREV'):      # only look, write no files. PREV=<name>
        V=dict(A=[((-150,-230,260),(10,-60,20),52),((-420,250,160),(0,290,55),30),((-330,-120,60),(-15,60,20),40),((-140,-200,190),(-10,-210,60),40)],B=[((-150,-120,230),(0,60,60),44),((-260,900,150),(0,820,60),34),((-200,60,190),(-5,130,75),34),((-260,330,40),(0,450,-10),36)])[a]
        quick(s,base,metal,rough,s.want,f"{W}/{os.environ['PREV']}_{a}.jpg",V); print('looked',f'{time.time()-t0:.0f}s'); return
    code=s.encode(s.want)
    save(srgb(s.image(base)),f'{W}/{a}_base.webp',89); save(s.image(code*.5+.5),f'{W}/{a}_nrm.webp',85,NS); save(s.image(np.stack([ao,rough,metal],1)),f'{W}/{a}_orm.webp',84,NS if a=='B' else 2048)
    print(a,{f:os.path.getsize(f'{W}/{a}_{f}.webp')//1024 for f in('base','nrm','orm')},f'{time.time()-t0:.0f}s',flush=True)
def poly(u,v,pts):
    "signed distance in picture pixels, negative inside"
    d=np.full(len(u),1e9,F); inside=np.zeros(len(u),bool); n=len(pts)
    for i in range(n):
        (x0,y0),(x1,y1)=pts[i][:2],pts[(i+1)%n][:2]; ex,ey=x1-x0,y1-y0; wx,wy=u-x0,v-y0; t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1); d=np.minimum(d,(wx-ex*t)**2+(wy-ey*t)**2)
        c=((y0<=v)!=(y1<=v))&(u<(x1-x0)*(v-y0)/((y1-y0) or 1e-9)+x0); inside^=c
    d=np.sqrt(d); return np.where(inside,-d,d)
def scratches(P,Nn,seed,n=5,f=1.0,thin=.10):
    "long thin lines: noise stretched along a few directions, only where the surface faces them"
    out=np.zeros(len(P),F); r=np.random.default_rng(seed)
    for k in range(n):
        ax=np.argmax(np.abs(Nn),1); a=r.uniform(-.5,.5)+(np.pi/2 if k%3==2 else 0); x=np.where(ax==1,P[:,0],P[:,1]); y=np.where(ax==2,P[:,0],P[:,2]); u=x*np.cos(a)+y*np.sin(a); v=-x*np.sin(a)+y*np.cos(a)
        q=con(np.stack([u,v,np.full(len(u),k*31.7+ax*7.1)],1)); l=fbm(q,(.018*f,.55*f,1.),2,.6,seed*7+k); m=fbm(q,(.05*f,.05*f,1.),2,.5,seed*7+50+k)
        out=np.maximum(out,(1-ss(0,thin,np.abs(l)))*ss(.55,1.1,m)*r.uniform(.6,1))
    return out
C=lambda *v:lin(np.array(v)/255.)[None]

WR=np.load(W+'/wear.npz')
def cub(im,x,y):
    "Catmull-Rom"
    x=np.clip(x,1,im.shape[1]-3.001); y=np.clip(y,1,im.shape[0]-3.001); a,b=np.floor(x).astype(np.int32),np.floor(y).astype(np.int32); fx,fy=(x-a).astype(F),(y-b).astype(F); w=lambda t:(((-.5*t+1)*t-.5)*t,(1.5*t-2.5)*t*t+1,((-1.5*t+2)*t+.5)*t,(.5*t-.5)*t*t); wx,wy=w(fx),w(fy); o=np.zeros(len(x),F); q=im.ravel(); n=im.shape[1]
    for m in range(4):
        r=np.zeros(len(x),F)
        for k in range(4): r+=q[(b+m-1)*n+a+k-1]*wx[k]
        o+=r*wy[m]
    return o
def lines(P,Nn,sel,k,seed,L=(8,40),w=(.06,.16),along=None,spread=.5):
    "k single scratches: straight, tapered, only on the face they start on"
    out=np.zeros(len(P),F); r=np.random.default_rng(seed); idx=np.nonzero(sel)[0]
    if not len(idx): return out
    for q in range(k):
        i=idx[r.integers(len(idx))]; c,nn=P[i],Nn[i]; d=np.array(along,float)+r.normal(0,spread,3) if along is not None else r.normal(size=3); d-=nn*(d@nn); d/=np.linalg.norm(d)+1e-9; l=r.uniform(*L); wd=r.uniform(*w); b=np.cross(nn,d)
        s=np.nonzero(np.abs(P[:,1]-c[1])<l*.5+1)[0]; R=P[s]-c; s2=np.abs(R@nn.astype(F))<3.; s=s[s2]; R=R[s2]; t=(R@d.astype(F))/(l*.5); e=np.abs(R@b.astype(F)+.02*l*(t*t)*r.uniform(-1,1)); ok=(np.abs(t)<1)&((Nn[s]@nn.astype(F))>.6)
        v=(1-ss(wd*.5,wd,e))*(1-np.abs(t)**3)*ok*r.uniform(.45,1); out[s]=np.maximum(out[s],v)
    return out

def cells(P,size,seed,warp=.45):
    "angular flakes: warped cells of about `size` mm. Returns a random number per cell and the distance to the border of the cell (in cells)"
    q=np.empty_like(P)
    for k in range(3): q[:,k]=P[:,k]+warp*size*fbm(P,1.35/size,3,.6,seed*13+k)*.55
    a,b,c=worley(q,1/size,seed); return c,b-a
def flakes(P,Nn,pick,k,seed,R=(.7,3.2),e=.0):
    "k places where one flake of paint has come off, with a few small ones beside it: polygons with straight sides and sharp corners, a little uneven. -> 0..1 inside, and a value that falls off round them"
    out=np.zeros(len(P),F); near=np.zeros(len(P),F); r=np.random.default_rng(seed); idx=np.nonzero(pick)[0]
    if not len(idx): return out,near
    wob=.10*fbm(P,1/.9,3,.6,seed+3)+.07*fbm(P,1/.33,2,.6,seed+4)
    for q in range(k):
        i=idx[r.integers(len(idx))]; c0,nn=P[i].astype(float),Nn[i].astype(float); t1=np.cross(nn,[.3,.2,.93]); t1/=np.linalg.norm(t1)+1e-9; t2=np.cross(nn,t1); big=R[0]*(R[1]/R[0])**r.beta(1.1,2.2); rot=r.uniform(0,np.pi); m=r.integers(1,5)
        for z in range(m+1):
            Rz=big if z==0 else big*r.uniform(.12,.42); off=np.zeros(2) if z==0 else r.normal(size=2)*big*1.15; c=c0+t1*off[0]+t2*off[1]; g=np.nonzero(np.abs(P[:,1]-c[1])<Rz*2.4)[0]; d=P[g]-c.astype(F); ok=(np.abs(d@nn.astype(F))<1.2)&((Nn[g]@nn.astype(F))>.55); g,d=g[ok],d[ok]
            if not len(g): continue
            x,y=d@t1.astype(F),d@t2.astype(F); x,y=x*np.cos(rot)+y*np.sin(rot),-x*np.sin(rot)+y*np.cos(rot); y=y*r.uniform(1.2,2.3); n=r.integers(6,11); a=np.sort(r.uniform(0,TAU,n)); v=r.uniform(.45,1.15,n)*Rz
            if np.diff(np.r_[a,a[0]+TAU]).max()>2.6: a=np.linspace(0,TAU,n,endpoint=False)+r.uniform(-.25,.25,n)
            a=np.sort(a%TAU); vx,vy=v*np.cos(a),v*np.sin(a); th=np.arctan2(y,x)%TAU; w=(np.searchsorted(a,th)-1)%n; w2=(w+1)%n; ex,ey=vx[w2]-vx[w],vy[w2]-vy[w]; cr=ex*(y-vy[w])-ey*(x-vx[w]); L_=np.hypot(ex,ey)+1e-6; sd=cr/L_/Rz+wob[g]; out[g]=np.maximum(out[g],ss(-.06/max(Rz,.5),.06/max(Rz,.5),sd)); near[g]=np.maximum(near[g],np.exp(-(np.maximum(-sd*Rz,0)/.35)**2))
    return out,near
SCREWS=[(768,484),(1060,463),(1121,463),(1334,463),(1658,463),(1622,649),(1088,736),(-482,380),(-302,380)]

def sheetA():
    s=load('A'); P,Nn=s.P,s.Nn; u,v=U(P),Vv(P); ob=np.array(names)[s.obj]; stock=ob=='stock'; s.in5=s.cav5=None
    n1=fbm(P,1/38,4,.55,1); n2=fbm(P,1/11,5,.6,2); n3=fbm(P,1/3.2,4,.6,3); n4=fbm(P,1/1.1,3,.6,4); n5=fbm(P,1/70,3,.5,5); n6=fbm(P,1/.42,2,.6,6)
    occ=1-s.ao; cav=np.clip((1-s.cav)*1.6,0,1); ax=np.abs(Nn[:,0]); up=Nn[:,2]; de,dc=s.de,s.dc
    # --- wear read from the picture, for everything that can be seen from the side: how likely the paint is gone there
    X_,Y_=(u+1680)/2-.5,v/2-.5; rat=cub(WR['paint'],X_+.30*n3,Y_+.30*n4); conf=np.clip(cub(WR['paint_ok'],X_,Y_),0,1)*ss(.52,.80,ax)*(v>303); rgt=Nn[:,0]>0
    dk=.82-rat-np.where(rgt,.14*ss(-.2,.9,n2*.7+n1*.6),0); low=1-.85*ss(.05,.45,-up); pic=ss(.19,.36,dk)*conf*low*(.45+.55*ss(-.5,.7,n2+.5*n3)); picring=ss(.10,.24,dk)*conf*low
    # --- where hands, sling, rock and bag have been: heavy places
    g=lambda cu,cv,su,sv,a:a*np.exp(-((u-cu)/su)**2-((v-cv)/sv)**2)
    hot=g(1070,418,95,34,.85)+g(1205,425,80,45,.9)+g(880,400,60,25,.5)+g(90,520,70,30,.6)+g(1420,340,60,25,.35)+g(1700,345,60,40,.6)*stock+g(1720,770,60,20,.7)+g(1810,560,30,220,.35)+g(870,310,30,30,.6)+g(-330,380,60,80,.45)+g(1270,460,60,70,.45)+g(345,360,40,50,.5)+g(-460,360,40,60,.55)+g(620,416,260,13,.42)+g(655,565,120,22,.45)+g(522,492,13,62,.38)+g(783,480,13,60,.42)+g(930,430,150,14,.30)
    rail=(v<366)&(u>-520)&(u<900)&~stock; teeth=rail&(up>.35); hot=hot+.18*rail
    for a,b in SCREWS: d=np.hypot(u-a,v-b); hot=hot+.75*np.exp(-((d-17)/9)**2)*(ax>.6)
    chk=stock&(v<412)&(u>1324)&(u<1750)
    # Paint comes off in runs: most edges are clean, some stretches have lost it in one ragged band down to the metal. No specks, no dotted lines.
    G_=.95*fbm(P,1/46,3,.5,81)+.42*fbm(P,1/15,3,.55,82)+1.25*hot-.20+.42*chk; run=ss(.42,1.15,G_)          # 0 on most edges
    a1,_=cells(P,1.25,101,.5); a2,_=cells(P,3.1,102,.6); e=np.maximum(de+.16*n3+.10*n4,0); inner_side=ss(.10,.35,s.ao)
    w_=run*(.30+1.15*a2*a2*(.4+run)+.55*a1*run)*(1+.9*ss(1.0,2.0,G_)); w_=np.where(teeth|rail,w_*.75,w_)*inner_side; band=ss(.045,-.045,e-w_)*(w_>.16)
    # single flakes: few, at worn places and corners; bigger ones on the flat sides
    face0=(s.ao>.45)&~chk; f1,g1=flakes(P,Nn,face0&(hot>.42)&(de<9)&(v>300),34,201,(.8,3.4)); f2,g2=flakes(P,Nn,face0&(de>2.)&(hot>.12)&(v>366),16,202,(.7,2.6)); f3,g3=flakes(P,Nn,face0&(de<1.6)&(run>.25)&(v>300),46,203,(.7,3.0))
    # what the picture shows on the side: the same patches at the same places, but not as a line along every edge
    pc=ss(.225,.30,dk+.035*n3+.03*n4)*conf*low*np.where(de<1.6,ss(-.35,.25,G_+.5*n2),1.); pc=pc*ss(.30,.52,s.blur(pc,.55,1)); pc=pc*(ss(.10,.35,s.ao))
    chip=np.maximum.reduce([band,f1,f2,f3,pc]); near=np.maximum.reduce([g1,g2,g3])
    if chk.any():        # cheek piece: smooth paint, one worn place far back where the jaw rubs, its front lip, a few flakes
        rear=np.exp(-((u-1602)/66)**2)*np.exp(-((P[:,0]+3)/12)**2); lip=np.exp(-((u-1330)/20)**2)*np.exp(-e/3.0); sk_=con(np.stack([P[:,0]*.92+P[:,1]*.38,(P[:,1]*.92-P[:,0]*.38)*.30,P[:,2]],1)); strk=.72*fbm(sk_,1/4.2,4,.60,86)+.40*fbm(con(np.stack([P[:,0]*1.4,P[:,1]*.16,P[:,2]*1.4],1)),1/1.7,3,.60,88)*ss(-.4,1.0,n1); jaw=np.exp(-((u-1568)/62)**2)*ss(.10,.80,up); wq=1.05*rear+.95*lip+.36*fbm(P,1/6.5,4,.6,84)+.10*strk+.10*n4+.16*n6*rear; patch_=np.maximum(ss(.80,.86,wq),ss(.80,.87,.72*jaw+.46*fbm(con(P*np.array([1,.6,1],F)),1/8,5,.62,89)+.10*strk+.09*n4+.05*n6)); f4,g4=flakes(P,Nn,chk&(s.ao>.5)&((de<2.6)|(rear>.2)|(jaw>.45)),44,204,(.4,3.0)); chip=np.where(chk,np.maximum.reduce([band,patch_,f4]),chip); near=np.where(chk,np.maximum(g4,ss(.66,.82,wq)*.6),near)
    a3,_=cells(P,.62,131,.6); nk=ss(.02,-.02,a3-(.04+.30*ss(.2,1.3,G_))*np.exp(-(e/(.55+1.1*run))**1.3)*ss(-.35,.5,n3+.4*n2))*inner_side*(e>.02); chip=np.maximum(chip,nk*np.where(chk,.9,1.)); del a3
    # round a chip the coat is thin: a narrow broken border
    ring=np.maximum.reduce([chip,ss(.12,-.10,e-w_*1.12-.10)*(w_>.16)*ss(-.5,.6,n4+.5*n3),.55*near*ss(-.3,.7,n4+.4*n3)])
    print('chips: edges',float(band.mean()),'flakes',float(np.maximum.reduce([f1,f2,f3]).mean()),'picture',float(pc.mean()))
    del a1,a2,f1,f2,f3,g1,g2,g3,near
    big=s.blur(chip,.55,2); inner=ss(.62,.97,big)*chip
    # hairline cracks in the pocket over the magazine and beside the biggest chips
    pk=np.exp(-((u-655)/60)**2-((v-490)/50)**2)+.7*np.exp(-((u-245)/40)**2-((v-378)/18)**2)+.45*hot; c1=np.abs(fbm(P,1/7.5,5,.62,21)); crack=(1-ss(.012,.042,c1))*ss(.62,1.0,pk+.28*n2+.12*n1)*(1-chip)*(s.ao>.5)
    # --- camouflage: two greys sprayed over the white, soft at the rim of a patch but clearly there
    cm1=fbm(con(np.stack([P[:,0]*1.2,P[:,1]*.75,P[:,2]*1.2],1)),1/30,3,.48,91)+.10*n3; pock=np.exp(-((u-575)/60)**2-((v-490)/55)**2); camo=ss(.40,.50+.12*ss(-.5,1.,n5),cm1+.85*pock); camo2=ss(.98,1.10,cm1+.6*pock*n2)
    # --- scratches: thin, straight, dark where they reach the metal, pale where they only mark the paint
    face=(de>1.0)&(s.ao>.55)
    sa=np.maximum(lines(P,Nn,face&~chk&(v>300),30,77,(14,75),(.07,.16),(0,1,.1),.30),lines(P,Nn,face&~chk&(hot>.3),26,71,(5,26),(.08,.17),(0,1,0),.9)); sb=lines(P,Nn,face&~chk&(hot>.25),30,78,(2,9),(.07,.14)); sc_=np.maximum(lines(P,Nn,chk&(s.ao>.5),64,79,(10,90),(.08,.26),(0,1,0),.20),lines(P,Nn,chk&(s.ao>.5),70,80,(3,20),(.07,.20),(.6,.6,.3),.8)); sm=scratches(P,Nn,5,3,1.8,.05)*ss(.3,1.3,n1+hot)
    lg=ss(-.7,.7,n2+.5*n1); cut=np.maximum(np.maximum(sa*lg,sb*.8),sc_*lg*.9); pale=np.maximum(sm*.7,np.maximum(sa,sb)*(1-lg))
    # --- colour
    tops=ss(.55,.97,up)[:,None]; tone_=ss(-1.2,1.2,n5+.3*n1)[:,None]; white=lerp(lerp(C(238,227,202),C(224,211,184),tone_),lerp(C(234,226,207),C(219,210,189),tone_),tops)*(1+.018*n3+.020*n4+.024*n6)[:,None]
    camo=camo*(1-.35*chk); camo2=camo2*(1-.6*chk); col=lerp(white,C(170,166,154)*(1+.03*n3+.02*n6)[:,None],(camo*.80)[:,None]); col=lerp(col,C(139,136,126)*(1+.03*n3)[:,None],(camo2*.80)[:,None])
    soft=np.clip(rat,.80,1.03); col=col*lerp(np.ones(s.n,F),soft,conf*.55*low*(1-ring)*(1-.6*(~stock&(u<345))))[:,None]
    # dirt: rubbed-in grey in places, never a line along every edge. A thin dark joint only where two parts meet
    stain=ss(.10,1.5,.8*n1+.55*n2+.22*n3+.55*hot)*.55; film=ss(-.5,1.2,.8*n5+.6*n1+.3*n2)*.26; pits=np.zeros(s.n,F)
    if chk.any():      # where cheek and glove lie: grime rubbed in along the length, wiped lighter in between
        clo=fbm(con(np.stack([P[:,0],P[:,1]*.45,P[:,2]],1)),1/14,4,.60,87); stain=np.where(chk,np.clip(ss(-.25,1.35,.90*clo+.26*strk+.45*jaw)*.60+.09*ss(.0,1.2,strk),0,.75),stain); film=np.where(chk,film*.8,film)
    for a,b in SCREWS: d=np.hypot(u-a,v-b); stain=np.maximum(stain,.62*np.exp(-(np.maximum(d-13,0)/7)**1.5)*(ax>.6)*ss(-1.,.6,n2+.5*n3))
    stain=np.maximum(stain,.55*ss(.10,.60,occ+.25*n3*occ)*ss(-1.2,.4,n2)); grit=ss(.35,1.4,n4+.6*n6+.5*n2)*ss(.1,.6,stain)*.22
    joint=np.exp(-(dc/.20)**2)*ss(-.6,.7,n3+.5*n2)*.42; pool=np.clip(occ*1.05-.16,0,1)*ss(-1.1,.9,n2+.35*n3)*.78+cav*.30*ss(-.6,.8,n3)      # light dust in the recesses
    col=lerp(col,col*C(156,148,127)/C(230,230,230),np.clip(stain+film+pool+grit,0,.92)[:,None]); col=lerp(col,C(66,60,51),(np.clip(joint*1.5,0,.8)*(1-chip))[:,None])
    # the rail: white teeth, dark gaps between them
    zt=(545-286)*K; gap=rail&(P[:,2]<zt-1.2)&(P[:,2]>zt-3.6)&(np.abs(P[:,0])<12.2); gw=np.where(gap,np.where(up>.5,.74,(np.abs(Nn[:,1])>.6)*(.55*ss(zt-.6,zt-3.0,P[:,2])+.12)),0)*(1+.16*n3); teeth_=rail&(P[:,2]>=zt-3.6); col=col*(1-.20*teeth_*ss(-.8,.6,n2+.6*n3))[:,None]; col=lerp(col,C(58,55,50)*(1+.12*n3)[:,None],np.clip(gw,0,1)[:,None])
    spot=np.zeros(s.n,F)
    # bare metal: dark neutral grey, scuffed bright where it is rubbed
    a6=fbm(P,1/1.6,4,.62,66); bare=C(70,64,56)*(1+.16*a6+.10*n4)[:,None]; bare=lerp(bare,C(138,132,121),(inner*ss(-.1,1.2,a6+.5*n2+.8*hot)*.75)[:,None])
    shine=np.clip(np.exp(-(de/.28)**2)*ss(-.3,.8,n3*.5+.6*n2+.7*hot)+.8*sm*inner,0,1)*chip; shine=shine*ss(.15,.9,hot+.4*n2); bare=lerp(bare,C(190,185,174),(shine*.75)[:,None])
    prim=C(136,128,110)*(1+.07*n3)[:,None]; soft_=s.blur(chip,.20,1); lipo=ss(.06,.32,soft_)*(1-chip); lipi=chip*(1-ss(.45,.85,soft_))
    col=lerp(col,prim,(ring*.34)[:,None]); col=lerp(col,C(250,245,232),(lipo*.62*ss(-.9,.4,n3))[:,None]); col=lerp(col,C(243,240,230),(pale*.35*(1-ring))[:,None]); col=lerp(col,C(100,95,87),(np.clip(cut,0,1)*np.where(chk,.92,.80)*(1-ring))[:,None]); col=lerp(col,C(80,77,71),(crack*.85)[:,None])
    col=lerp(col,bare*(1-.42*lipi)[:,None],chip[:,None])
    m=np.clip(chip*(.14+.62*shine+.18*inner),0,1)
    r=.50+.05*n3+.07*n2+.045*n4+.03*n6+.20*np.clip(stain+pool,0,1)+.10*camo-.10*hot-np.where(chk,.13*ss(-.2,.9,strk+.5*jaw)*(1-stain),0); r=lerp(r,.70,ring); r=lerp(r,.43+.09*a6,chip); r=lerp(r,.30+.05*n3,shine); r=np.clip(r+.10*pale+.12*cut,.24,1); r=lerp(r,.88,np.clip(gw,0,1))
    # height: paint is a skin 0.08 mm thick with a slight orange peel
    h=-.115*chip-.022*(ring-chip)+.018*lipo-.05*crack-.05*cut+.008*n4+.010*n6+.009*n3-.03*spot-.012*pits+np.where(chk,.006*strk,0)
    if chk.any():        # a few dents in the cheek piece and the flat sides
        dn=np.zeros(s.n,F); r_=np.random.default_rng(12); pick=np.nonzero(chk&(Nn[:,2]>-.2)&(de>2.5))[0]; pick2=np.nonzero(~chk&(ax>.8)&(de>4)&(s.ao>.7))[0]
        for q_ in range(26):
            i_=pick[r_.integers(len(pick))] if q_<9 else pick2[r_.integers(len(pick2))]; R_=r_.uniform(.8,2.6); g_=np.nonzero(np.abs(P[:,1]-P[i_,1])<R_*2.4)[0]; d_=np.linalg.norm((P[g_]-P[i_])*np.array([1,r_.uniform(.6,1.),1],F),axis=1)/R_; dn[g_]+=(np.exp(-d_**2*1.6)-.22*np.exp(-((d_-1.35)/.4)**2))*R_*r_.uniform(.03,.06)
        h-=dn
    pit=ss(.74,.92,occ); col=lerp(col,C(34,33,31),(pit*.92)[:,None]); m=m*(1-pit)      # bottoms of screw sockets and deep holes
    # emblem: a plain ring with a peak, half worn away (invented)
    du,dv=(u-909),(v-464); rr=np.hypot(du,dv); side=ss(.7,.9,ax)*(~stock)
    em=np.maximum(1-ss(1.2,2.4,np.abs(rr-24)),np.maximum(1-ss(1.,2.,np.abs(rr-18)),(1-ss(1.3,2.6,np.abs(poly(du,dv,[(-13,8),(0,-11),(13,8)]))))*(rr<18)))*side*(rr<30)
    keep=ss(-.9,.4,n2+.5*n3); h=h-.16*em; col=lerp(col,C(118,98,82),(em*keep*.9*(1-chip))[:,None]); r=lerp(r,.8,em*.5)
    inw=np.zeros(s.n,F)
    if stock.any():
        for pl in ([(1366,467),(1421,408),(1574,408),(1593,424),(1593,530),(1577,547),(1441,547),(1366,483)],[(1346,495),(1363,488),(1440,551),(1441,566),(1420,569),(1348,508)],[(1600,564),(1702,564),(1702,594),(1600,594)]): inw=np.maximum(inw,ss(4.,.5,np.abs(poly(u,v,pl)))*ss(.75,.35,ax)*(np.abs(P[:,0])<13.2)*stock)
        pn=(poly(u,v,[(1449,561),(1582,561),(1582,598),(1465,598),(1449,580)])<0)&stock&(np.abs(P[:,0])<9.6); inw=np.maximum(inw,.55*pn)
    col=col*(1-.42*inw)[:,None]; occ=np.maximum(occ,.5*inw)
    col=col*(1-.30*occ)[:,None]; ao=np.clip(1-.88*occ-.35*cav,.10,1)
    print('worn edge share',float((run[(de<.4)&(s.ao>.4)]>.05).mean()),'chipped share',float(chip.mean()),'ring',float(ring.mean()),'camo',float(camo.mean()),'texels per mm',float(np.sqrt(np.median(s.den))))
    finish(s,'A',col,m,r,h,ao)

# digits as an engraving machine cuts them: single strokes in a box 0.6 wide, 1 high
def arc(cx,cy,rx,ry,a,b): t=np.radians(np.linspace(a,b,22)); return [(cx+rx*np.cos(q),cy+ry*np.sin(q)) for q in t]
STROKE={'0':[arc(.3,.3,.3,.3,180,360)+arc(.3,.7,.3,.3,0,180)+[(0,.3)]],'1':[[(.08,.2),(.34,0),(.34,1)]],'2':[arc(.3,.29,.29,.29,190,395)+[(0,1),(.6,1)]],'3':[arc(.28,.26,.28,.26,200,450)+arc(.28,.75,.32,.25,-90,160)],
 '4':[[(.46,1),(.46,0),(0,.68),(.62,.68)]],'5':[[(.56,0),(.09,0),(.04,.44)]+arc(.28,.68,.32,.32,-140,150)],'6':[[(.46,0)]+arc(.3,.68,.3,.32,200,560)],'7':[[(0,0),(.6,0),(.2,1)]],'8':[arc(.3,.25,.25,.25,90,450),arc(.3,.74,.3,.26,-90,270)],'9':[arc(.3,.32,.3,.32,20,380)+[(.14,1)]]}
def digits(d,cx,y,h,t):
    w=.6*h; adv=.86*h; x=cx-(adv*(len(t)-1)+w)/2; lw=max(1,int(h*.13)); r=lw/2
    for c in t:
        for l in STROKE[c]:
            q=[(x+a*h,y+b*h) for a,b in l]; d.line(q,fill=255,width=lw,joint='curve')
            for a,b in(q[0],q[-1]): d.ellipse([a-r,b-r,a+r,b+r],fill=255)
        x+=adv
def dial_top():
    q=40; w=int(round(TAU*18.1*q)); im=Image.new('L',(w*3,int(13.2*q)),0); d=ImageDraw.Draw(im); H_=im.height
    for i in range(300):
        x=i/100*w; L_=3.6 if i%10==0 else 2.6 if i%5==0 else 1.6; d.rectangle([x-.11*q,H_-(L_+.9)*q,x+.11*q,H_-.9*q],fill=255)
    for i in range(30): x=i/10*w; digits(d,x,H_-9.2*q,2.9*q,str((10-i)%10))
    return np.asarray(im)[:,w-2:2*w+2]/255.,q
def dial_side():
    q=40; w=int(round(TAU*17.8*q)); im=Image.new('L',(int(10*q),w*3),0); d=ImageDraw.Draw(im); W_=im.width
    for i in range(240):
        y=(i+.5)/80*w; L_=2.6 if i%10==5 else 1.5; d.rectangle([W_-(L_+.6)*q,y-.1*q,W_-.6*q,y+.1*q],fill=255)
    for i in range(24): y=(i*10+5.5)/80*w; t=str((3*(i%8))%24); digits(d,W_-3.9*q-(.6+.86*(len(t)-1))*1.15*q,y-1.15*q,2.3*q,t)
    return np.asarray(im)[w-2:2*w+2]/255.,q
def look(im,x,y):
    x=np.clip(x,0,im.shape[1]-1.001); y=np.clip(y,0,im.shape[0]-1.001); a,b=x.astype(int),y.astype(int); fx,fy=x-a,y-b; return ((im[b,a]*(1-fx)+im[b,a+1]*fx)*(1-fy)+(im[b+1,a]*(1-fx)+im[b+1,a+1]*fx)*fy).astype(F)

def sheetB():
    s=load('B'); s.in5=s.in10=s.cav5=None; P,Nn=s.P,s.Nn; u,v=U(P),Vv(P); ob=np.array(names)[s.obj]; M=lambda n:s.mat==MATS.index(n)
    n1=fbm(P,1/30,4,.55,31); n2=fbm(P,1/9,5,.6,32); n3=fbm(P,1/2.6,4,.6,33); n4=fbm(P,1/.7,2,.6,34)
    edge=np.clip((1-s.ins)*2.2-.08,0,1.4); e1=s.blur(edge,.25,2); e2=s.blur(edge,.9,2); cav=np.clip((1-s.cav)*1.6,0,1); cavw=s.blur(cav,.8); occ=1-s.ao
    steel,alu,pol,rub,bri,ins=(M(x) for x in('steel','alu','polymer','rubber','bright','inside'))
    supp=ob=='suppressor'; h=np.zeros(s.n,F); col=np.zeros((s.n,3),F); m=np.zeros(s.n,F); r=np.full(s.n,.6,F); body=ob=='body'; g=u+1680; de=s.de; ex=np.clip((1-s.ins)*2.2-.08,0,1.4)
    pod=np.isin(ob,['bipodL','bipodR'])|(body&steel&(g>1240)&(g<1540)&(v>470)); barrel=body&steel&(g<1600)&~pod; recv=body&steel&~pod&~barrel; bh=np.isin(ob,['bolt','boltHandle'])&steel; mag=ob=='magazine'; stk=(ob=='stock')&steel; trig=ob=='trigger'
    sc=scratches(P,Nn,15,3,1.6,.06)*ss(.2,1.2,n1+.4*n2); wearN=ss(-.3,.9,n2*.8+.35*n3); n5=fbm(P,1/.38,2,.6,35)
    # which edges are rubbed bright: most of them a little, in broken runs, and strongly where hands, bag and sling touch
    G=lambda cu,cv,su,sv,a:a*np.exp(-((u-cu)/su)**2-((v-cv)/sv)**2)
    hot=G(880,370,30,40,.45)+G(975,376,22,30,.55)*(ob=='bolt')+G(860,373,20,14,.5)+.45*bh+.30*trig+G(615,652,150,18,.45)*mag+G(-430,376,60,40,.35)+.35*supp*np.exp(-((g-580)/60)**2)+G(1000,430,25,30,.3)+.25*pod+.2*(ob=='turret')
    run=.55*n1+.50*n2+.30*n3+hot; gate=ss(.75,1.55,run); strong=ss(1.0,2.0,run)
    ocul=(ob=='scope')&(u>1112)&(np.hypot(P[:,0],P[:,2]-ZS)<22.7); calm=np.where(ocul,.0,np.where((ob=='bolt')&(Nn[:,1]<-.35),.55,np.where((ob=='scope')&(u>1084),.55,1.)))
    dj=de*np.clip(1+.40*n4+.25*n3,.35,2.); a1,_=cells(P,.45,111); a2,_=cells(P,1.2,112)
    line=np.exp(-(dj/(.16+.16*strong))**2)*gate*ss(-.5,.7,n3+.6*n4)                                           # the edge itself: thin and bright
    fray=np.maximum(ss(-.02,.02,.85*np.exp(-(dj/(.30+.35*strong))**1.5)*(.25+.75*strong)*gate-a1),ss(-.012,.012,.55*np.exp(-(dj/(.6+.7*strong))**1.6)*strong-a2))    # the coat has come off next to it in small ragged pieces
    halo=np.exp(-(de/1.6)**1.4)*(.12+.60*gate); edge_w=np.clip(np.maximum(line,.62*fray),0,1)*calm; halo=halo*calm; fray=fray*calm
    nick=ss(-.004,.004,.0008+.009*strong-a1)*(s.ao>.4)*calm                                # single small nicks on the faces
    along=fbm(con(np.stack([P[:,0]*1.6,P[:,1]*.05,P[:,2]*1.6],1)),1.,4,.6,71)              # rub marks that run with the barrel
    cloud=ss(-1.3,1.5,.75*n1+.7*n2+.25*n3); rubbed=ss(.25,1.5,.75*n2+.55*n1+.35*n3+.6*hot)*(s.ao>.35)   # handling: large areas polished a little, others still dull
    dust=np.clip(cavw*.8+.30*occ,0,1)*ss(-.6,.9,n2)
    # coat colour, metal, roughness, variation, rub marks along the part. All greys lean a little to the warm side: the sky that lights them is blue
    # black, but with a clear mirror of the sky: little light from inside the coat, more from its surface; every part a little different
    kinds=[(recv,(106,106,105),.20,.33,.8,.05),(barrel,(112,113,113),.50,.27,.6,.09),(pod,(74,73,72),.30,.42,.8,.04),(bh,(92,92,91),.42,.26,.6,.03),(mag&steel,(84,84,83),.20,.40,.8,.04),(stk,(80,79,77),.36,.37,.7,.04),(trig&steel,(72,72,72),.45,.26,.5,.02),(supp&steel,(74,74,73),.12,.40,.8,.05),(alu&(ob=='turret'),(86,86,85),.16,.34,.7,.02),(alu&(ob!='turret'),(82,82,81),.16,.38,.7,.02)]
    rest=steel&~(recv|barrel|pod|bh|mag|stk|trig|supp); kinds.append((rest,(60,59,58),.44,.44,.7,.03)); up_=ss(.55,.95,Nn[:,2])[:,None]; tint=lerp(np.array([1.20,1.,.78],F)[None],np.array([.44,.56,.74],F)[None],up_)
    for q,(sel,c0,mm,rr,va,al) in enumerate(kinds):
        if not sel.any(): continue
        a=C(*c0)*(lerp(.88,1.12,cloud)+.03*n3+.035*n4+.03*n5+al*along)[:,None]; a=lerp(a,C(92,91,88),(rubbed*.17*va)[:,None]); a=lerp(a,C(100,99,96),(halo*.22)[:,None])
        a=lerp(a,C(154,150,142),(nick*.55)[:,None]); a=lerp(a,C(146,144,139),(fray*.60)[:,None]); w=np.clip(line*calm,0,1); a=lerp(a,C(196,193,187),(w*.72)[:,None]); a=lerp(a,C(104,102,98),(dust*.10)[:,None]); a=a*(1-.30*cav)[:,None]
        a=a*(np.array([1.04,1.,.95],F)[None] if q==3 else np.array([1.0,.985,.95],F)[None] if q==7 else lerp(np.array([1.12,1.,.86],F)[None],np.array([.56,.68,.84],F)[None],up_)*(1-.55*np.clip(cavw*1.6,0,1))[:,None] if q==1 else tint); col[sel]=a[sel]; b_=np.maximum(np.maximum(w,.8*fray),.5*nick); m[sel]=np.clip(lerp(mm,.95,b_)+.10*rubbed-.35*dust,0,1)[sel]
        r[sel]=(rr+.055*(1-cloud)*va-.075*rubbed*va+.035*n3+.03*n4+.05*al*10*along*.3-.06*halo+.16*dust+.02*n5)[sel]; h[sel]=(.0045*n4+.003*n5+.002*n3-.014*fray-.010*nick)[sel]
    col[ocul]=(C(66,65,63)*(1+.06*n3+.05*n4+.10*n2)[:,None])[ocul]; m[ocul]=.22; r[ocul]=(.40+.05*n3+.05*n2)[ocul]
    dull=ss(.80,.97,Nn[:,2])*(steel|alu)*~bh*~supp*(1-.6*barrel); m=m*(1-.75*dull); r=lerp(r,np.maximum(r,.60+.04*n3),dull)
    # single scratches: long hairlines and short marks; more where parts slide
    for sel,k,sd,L_,al,sp in((recv,46,3,(6,60),(0,1,0),.4),(alu&(ob=='scope'),26,4,(3,16),None,.5),(barrel,40,5,(8,70),(0,1,0),.15),(pod,60,6,(4,30),(0,1,0),.6),(mag&steel,50,7,(6,40),(0,.3,1),.7),(bh,34,8,(3,16),(0,1,0),.5),(ob=='turret',24,9,(2,9),None,.5),(rest,24,10,(3,14),None,.5)):
        l=lines(P,Nn,sel&(s.ao>.45),k,sd,L_,(.05,.13),al,sp)*sel*ss(-1.1,.3,n4+.6*n3+.3); col=lerp(col,C(140,138,133),(l*.50)[:,None]); m=lerp(m,.9,l*.5); r=lerp(r,.34,l*.5); h-=.012*l
    # suppressor: matt coat, fine cut pattern on the rear half, scuffs, long scratches, clusters of small bare flecks
    th=np.arctan2(P[:,2]-ZB,P[:,0]); rad=np.hypot(P[:,2]-ZB,P[:,0]); tube=supp&steel&(rad>21)
    kn=tube&(g>326)&(g<536); a_,b_=th*22.3/1.1,P[:,1]/1.1; k=np.abs(((a_+b_)%1)-.5)+np.abs(((a_-b_)%1)-.5); fade=ss(326,331,g)*ss(536,531,g)*(1-.5*ss(.2,1.2,n2+.4*n1)); h[kn]-=(.07*(k-.5)*2*fade)[kn]; col[kn]*=(1+.16*(.5-k)*fade)[kn][:,None]
    cyl=con(np.stack([th*22.3,P[:,1],np.zeros(s.n,F)],1)); sw=ss(.35,1.5,fbm(cyl,(.10,.022,1.),4,.6,72)+.4*n2)*tube; sf2=ss(.55,1.5,fbm(cyl,(.05,.16,1.),4,.62,73)+.35*n1)*tube       # long shiny wipes, and dull rubbed bands round the tube
    col=lerp(col,C(100,102,104),(sw*.34)[:,None]); r=r-.13*sw; m=m+.12*sw; col=lerp(col,C(86,88,90),(sf2*.24)[:,None]); r=r+.06*sf2
    l=np.maximum(lines(P,Nn,tube,34,21,(9,44),(.16,.42),(.7,.5,.7),.6),.85*lines(P,Nn,tube,110,22,(2,12),(.10,.24))); l*=ss(-1.0,.3,n4+.5*n3+.35); col=lerp(col,C(206,200,189),(l*.80)[:,None]); r=lerp(r,.36,l*.5); m=lerp(m,.85,l*.5); h-=.02*l
    cl=np.zeros(s.n,F)
    for gg,tt,R_ in((262,2.75,9.),(208,.9,8.),(430,1.9,6.),(120,2.1,8.),(300,-.6,5.),(500,2.9,6.),(160,1.35,6.),(390,1.2,7.),(560,2.2,6.),(90,2.9,7.),(230,2.3,8.)): d=np.hypot((g-gg)*K,((th-tt+np.pi)%TAU-np.pi)*22); cl=np.maximum(cl,np.exp(-(d/R_)**2))
    fl=np.maximum(ss(-.01,.01,.42*cl*ss(-.6,.8,n3)-a1),ss(-.006,.006,.30*cl*ss(-.2,.9,n3)-a2))*tube; col=lerp(col,C(188,181,168),(fl*.75)[:,None]); m=lerp(m,.8,fl*.7); r=lerp(r,.38,fl*.7); h-=.02*fl
    rim=supp&steel&((g<64)|(np.abs(g-319.5)<2.2)); col=lerp(col,C(150,146,138),(rim*edge_w*.6)[:,None]); m=lerp(m,.8,rim*edge_w*.5)
    # worn rings: the coat rubbed thin beside every edge that runs round the tube, and one long polished stripe where gloves and case touch it
    rg=supp&steel; rb_=np.exp(-(de/1.3)**1.2)*ss(-.5,.9,n2+.6*n3)*rg; col=lerp(col,C(122,118,110),(rb_*.42)[:,None]); m=m+.22*rb_; r=r-.07*rb_; hand=ss(.1,1.3,.8*n1+.5*n2+.3*n3)*tube; r=r-.075*hand; col=lerp(col,C(92,91,88),(hand*.22)[:,None])
    warm=None; del a1,a2,fray,nick,halo,cloud,rubbed,sw,sf2,cyl
    # bare steel: thread, bolt body, chamber, springs, hooks
    thr=(body&bri&(P[:,1]>700)); bb=(ob=='boltHandle')&bri; spr=np.isin(ob,['springL','springR'])
    rb=ss(-1.6,1.6,along*.8+.5*n2); a=lerp(C(104,102,98),C(130,128,123),rb[:,None])*(1+.03*n3+.02*n4)[:,None]; a=lerp(a,C(206,201,191),(np.clip(edge_w+.4*np.exp(-(de/.4)**2),0,1)*.6)[:,None]); a=lerp(a,C(30,28,26),(np.clip(cavw*1.4,0,1)*.72)[:,None])
    col[bri]=a[bri]; m[bri]=(1-.6*np.clip(cavw*1.3,0,1))[bri]; r[bri]=(.27+.05*(1-rb)+.04*n2+.03*n3+.25*cavw)[bri]; h[bri]=(.0030*np.sin(P[:,1]*TAU/.5+n3)*(~bb)+.002*n4)[bri]
    l=lines(P,Nn,bb,40,31,(12,80),(.06,.16),(0,1,0),.05); col=lerp(col,C(196,194,188),(l*.45*bb)[:,None]); h-=.010*l*bb
    # thread: bright crests, oil and dirt in the root
    q=ss(13.1,14.05,rad); a=lerp(C(46,46,45),C(134,133,129),q[:,None])*(1+.05*n3)[:,None]; col[thr]=a[thr]; m[thr]=(.75+.25*q)[thr]; r[thr]=(.40-.14*q+.03*n3)[thr]; h[thr]=(.002*n4)[thr]
    a=lerp(C(112,109,104),C(172,168,160),(.75*ss(.3,1.2,n2*.7+.5*n3)*ss(.1,.6,s.ao))[:,None]); col[spr]=a[spr]; m[spr]=.45; r[spr]=(.34+.05*n3)[spr]
    # knurled knob: tips rubbed bright, grease and dirt between them
    KC=json.load(open(W+'/consts.json')); kx,ko=np.array(KC['KAX'],F),np.array(KC['KO'],F); rel=P-ko; t=rel@kx; R=np.linalg.norm(rel-t[:,None]*kx,axis=1); kz=(ob=='boltHandle')&steel&(t>12.95)&(t<24.55)&(R<13)
    R0_=np.interp(t,[12.9,16,19,22,24.6],[11.15,11.75,11.95,11.75,11.2]); tip=np.clip((R-R0_)/.40,0,1); a=lerp(C(46,45,44),C(82,81,80),ss(.0,.5,tip)[:,None]); a=lerp(a,C(196,192,184),(ss(.55,1.,tip)*(.35+.5*ss(-.6,.8,n1+n2*.5)))[:,None]); col[kz]=a[kz]; m[kz]=.9; r[kz]=(.36-.08*tip)[kz]; h[kz]=0; s.want[kz]=(lambda q:q/np.linalg.norm(q,axis=1,keepdims=True))(s.want[kz]*.35+Nn[kz]*.65)
    dome=(ob=='boltHandle')&steel&(t>24.6)&(R<13); a=lerp(C(78,77,76),C(150,147,141),(.55*ss(-.2,1.2,n1+.6*n2+.3*n3))[:,None]); col[dome]=a[dome]; r[dome]=(.27+.05*n3)[dome]
    del dust,along,rb,edge_w,l,fl,cl,line
    # moulded polymer: fine grain, polished where the hand sits
    a=lerp(C(84,82,77),C(74,72,68),ss(-1,1,n1)[:,None])*(1+.05*n3+.04*n4)[:,None]; w=np.clip(e1*.8*ss(-.4,.8,n2),0,1); a=lerp(a,C(112,109,103),(w*.5+sc*.35)[:,None]); a=lerp(a,C(84,80,74),(np.clip(cavw*.9+.16*ss(-.2,1.5,n1+.3*n2),0,1)*.45)[:,None])
    d1,_,_=worley(P,1/.55,41); col[pol]=a[pol]; r[pol]=(.62+.06*n2-.05*w)[pol]; h[pol]=(-.035*d1-.012*sc)[pol]
    # panels moulded into the grip
    gp=pol&(ob=='body')
    if gp.any():
        uu,vv=u[gp],v[gp]; hh=np.zeros(gp.sum(),F); dk=np.zeros(gp.sum(),F)
        for pl in([(1056,604),(1088,594),(1108,601),(1122,641),(1106,648),(1066,640)],[(1072,654),(1108,655),(1126,648),(1143,690),(1118,699),(1082,692)],[(1090,706),(1118,707),(1146,699),(1161,739),(1138,748),(1104,742)],[(1112,756),(1140,755),(1164,748),(1181,788),(1120,796)]):
            d=poly(uu,vv,pl)*K; hh=np.maximum(hh,.55*(1-ss(-.7,.1,d))); dk=np.maximum(dk,1-ss(.0,.7,np.abs(d-.15)))
        h[gp]+=hh; c=col[gp]; col[gp]=lerp(c,c*.55,(dk*.7)[:,None])
    # rubber: chalky, scuffed
    a=lerp(C(82,80,75),C(72,70,66),ss(-1,1,n1+.4*n2)[:,None])*(1+.07*n3)[:,None]; sf=ss(.5,1.3,n2+.4*n3)*.5+sc*.5; a=lerp(a,C(106,103,97),(np.clip(sf*.50+e2*.25*wearN,0,1))[:,None]); a=lerp(a,C(98,93,84),(np.clip(cavw+.3*occ,0,1)*.4)[:,None])
    d2,_,_=worley(P,1/1.1,43); col[rub]=a[rub]; r[rub]=(.86+.04*n3)[rub]; h[rub]=(-.05*d2-.02*sc+.02*n3)[rub]
    # shallow V moulded into the butt pad
    bp=rub&(ob=='stock'); 
    if bp.any(): d=np.abs(poly(u[bp],v[bp],[(1846,470),(1880,540),(1846,612)]))*K; e=np.abs(poly(u[bp],v[bp],[(1846,600),(1900,520),(1900,760),(1846,690)]))*K; h[bp]-=(.22*(1-ss(.25,.6,np.minimum(d,e)))); col[bp]*=(1-.3*(1-ss(.2,.7,np.minimum(d,e))))[:,None]
    a=C(17,17,18)*(1+.15*n3)[:,None]; col[ins]=a[ins]; r[ins]=.72; m[ins]=.0
    del a,d1,d2,sf,w,cavw,edge,e1
    # rubbed places of pad and grip read from the picture
    so=(pol|rub)&np.isin(ob,['stock','body']); q=cub(WR['soft'],(u+1680)/2-.5+.3*n3,v/2-.5+.3*n4); k=np.clip(cub(WR['soft_ok'],(u+1680)/2-.5,v/2-.5),0,1)*ss(.6,.85,np.abs(Nn[:,0])); col[so]*=lerp(np.ones(s.n,F),np.clip(q,.6,1.3)**1.5,k)[so][:,None]
    # white figures on the knobs
    wn=ss(-1.5,-.7,n3+.3*n2)*.9
    im,q=dial_top(); t=(ob=='turret')&alu; rel=P-np.array([0,Y(593),ZS+24.8],F); rd=np.hypot(rel[:,0],rel[:,1]); t&=(np.abs(rd-18.1)<.5)&(np.abs(Nn[:,2])<.4)
    ang=np.arctan2(rel[t,0],-rel[t,1])      # 0 faces the shooter, grows to his right
    x=((ang/TAU+.5+.02)%1)*(im.shape[1]-4)+2; y=(13.2-rel[t,2])*q; d=look(im,x,y); col[t]=lerp(col[t],C(214,212,204),(d*wn[t])[:,None]); m[t]*=1-d*.9; r[t]=lerp(r[t],.6,d); h[t]-=.05*d
    im,q=dial_side(); rel=P-np.array([-23.6,Y(593),Z(173)],F); rd=np.hypot(rel[:,1],rel[:,2]); t=(ob=='scope')&alu&(np.abs(rd-17.8)<.4)&(rel[:,0]<-.1)&(rel[:,0]>-10)
    ang=np.arctan2(rel[t,2],-rel[t,1]); y=((.5-ang/TAU)%1)*(im.shape[0]-4)+2; x=im.shape[1]+rel[t,0]*q; d=look(im,x,y); col[t]=lerp(col[t],C(214,212,204),(d*wn[t])[:,None]); m[t]*=1-d*.9; r[t]=lerp(r[t],.6,d); h[t]-=.05*d
    # marks on the fixed sleeve behind the zoom ring, index lines
    rel=P-np.array([0,0,ZS],F); rd=np.hypot(rel[:,0],rel[:,2]); t=(ob=='scope')&alu&(u>927)&(u<943)&(np.abs(rd-23.8)<.4); ang=np.arctan2(rel[t,2],rel[t,0])/TAU*28; d=(np.abs(ang-np.round(ang))*TAU*23.8/28<.16)&(np.abs(u[t]-(934 if True else 0))<np.where(np.round(ang)%4==0,5.5,2.5)); d=d.astype(F); col[t]=lerp(col[t],C(200,198,190),(d*wn[t])[:,None]); m[t]*=1-d*.8
    # punched proof marks on the action: dots only
    t=(ob=='body')&steel&(u>400)&(u<760)&(v<392)&(P[:,0]<-15)
    if t.any():
        uu,vv=u[t],v[t]; d=np.full(t.sum(),9.,F)
        r_=np.random.default_rng(8)
        for cx in(430,437,447,452,560,566,577,590):      # punch dots in loose groups: nothing that can be read as letters
            for dy in(-3.4,0,3.4):
                if r_.random()<.62: d=np.minimum(d,np.abs(np.hypot(uu-cx-r_.normal(0,.5),vv-378-dy-r_.normal(0,.4))-.35))
        e=1-ss(.45,1.1,d); h[t]-=.12*e; col[t]=lerp(col[t],C(120,118,112),(e*.4*ss(-.5,.6,n3[t]))[:,None])
    # breath of frost on cold metal: upward faces, broken up
    cold=(steel|alu|bri)&~ins; fr=ss(.1,.95,Nn[:,2])*ss(-.4,1.6,.8*n4+.6*n3+.3*n2)*cold; fr=fr*(.02+.04*supp)*~np.isin(ob,['bolt','boltHandle']); col=lerp(col,C(196,203,210),fr[:,None]); m=m*(1-.8*fr); r=np.clip(lerp(r,.88,fr*.9),.2,1)
    col=col*(1-.30*occ)[:,None]; ao=np.clip(1-.9*occ-.35*cav,.06,1); finish(s,'B',col,np.clip(m,0,1),r,h,ao)
if 'A' in which: sheetA()
if 'B' in which: sheetB()
