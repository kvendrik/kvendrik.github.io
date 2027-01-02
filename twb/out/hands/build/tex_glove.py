"""Step 2: paints the glove textures (colour, occlusion-roughness-metal, normal) in texture space, by place on the hand and by finger coordinates, after the gloves in ref-gear.
usage: tex_glove.py [size]   writes work/tex_glove_{c,o,n}.png"""
import sys,time;B=__file__.rsplit('/',1)[0];sys.path.insert(0,B)
import numpy as np
from PIL import Image
from uvt import *
import rig
W=B.rsplit('/',1)[0]+'/work/';S=int(sys.argv[1]) if len(sys.argv)>1 else 2048;K=S/4096;t0=time.time()
import ast,re,resource
_src=open(__file__).read();_inner={x.id for f in ast.walk(ast.parse(_src)) if isinstance(f,(ast.FunctionDef,ast.Lambda)) for x in ast.walk(f) if isinstance(x,ast.Name)};_lines=_src.split('\n')
def tick(m=''):
    """progress line; also saves memory: big arrays that no later line names are dropped, doubles become floats"""
    g=globals();later=set(re.findall(r'\w+','\n'.join(_lines[sys._getframe(1).f_lineno-1:])))
    for k in [k for k,v in g.items() if isinstance(v,np.ndarray) and v.nbytes>2e7]:
        if k not in later and k not in _inner: del g[k]
        elif g[k].dtype==np.float64: g[k]=g[k].astype('f')
    if m: print('%5.1f %-15s peak %.1f GB'%(time.time()-t0,m,resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/2**20),flush=True)
def vn(P,F):
    n=np.zeros_like(P);f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
    for k in range(3): np.add.at(n,F[:,k],f)
    return n/(np.linalg.norm(n,axis=1)[:,None]+1e-15)
nz=lambda v:v/(np.linalg.norm(v,axis=1)[:,None]+1e-20)
D_=[np.load(W+f'glove_{s}.npz') for s in 'RL'];k0=[0,len(D_[0]['P'])];names=list(D_[0]['names'])
P=np.concatenate([d['P'] for d in D_]);N=np.concatenate([vn(d['P'],d['F']) for d in D_]);F=np.concatenate([d['F']+k for d,k in zip(D_,k0)]);U=np.concatenate([d['U'] for d in D_]);Q_=np.concatenate([d['Q'] for d in D_]);pid=np.concatenate([d['pid']+100*i for i,d in enumerate(D_)]);lab=np.concatenate([d['lab']+100*i*(d['lab']>=0) for i,d in enumerate(D_)]);FD=np.concatenate([d['fold'] for d in D_])
tri_,b1,b2=raster(U,S);M=tri_>=0;ix=np.where(M.ravel())[0];tr=tri_.ravel()[ix];l1=b1.ravel()[ix];l2=b2.ravel()[ix];l0=1-l1-l2;f_=F[tr]
I=lambda A:(A[f_[:,0]]*(l0[:,None] if A.ndim>1 else l0)+A[f_[:,1]]*(l1[:,None] if A.ndim>1 else l1)+A[f_[:,2]]*(l2[:,None] if A.ndim>1 else l2)).astype('f')
p=I(P);n=nz(I(N));fold=I(FD);qx,qy=[(Q_[tr,0,k]*l0+Q_[tr,1,k]*l1+Q_[tr,2,k]*l2).astype('f') for k in (0,1)]
e1=P[F[:,1]]-P[F[:,0]];e2=P[F[:,2]]-P[F[:,0]];a=U[:,1]-U[:,0];b=U[:,2]-U[:,0];det=a[:,0]*b[:,1]-a[:,1]*b[:,0];det=np.where(np.abs(det)<1e-14,1e-14,det)
su=(np.linalg.norm((e1*b[:,1:2]-e2*a[:,1:2])/det[:,None],axis=1)[tr]/S).astype('f');sv=(np.linalg.norm((e2*a[:,0:1]-e1*b[:,0:1])/det[:,None],axis=1)[tr]/S).astype('f');su=np.clip(su,5e-5/K,2.5e-4/K);sv=np.clip(sv,5e-5/K,2.5e-4/K)
part=pid[tr];left=part>=100;part=part%100;PN={k:i for i,k in enumerate(names)};G=part==PN['glove'];sid=left.astype('f');isP=lambda k:part==PN[k]
lz=np.array([N[F[lab==g]].reshape(-1,3)[:,2].mean() if (lab==g).any() else 0 for g in range(200)]);ls=np.bincount(lab[lab>=0],minlength=200);big=[np.argmax(ls[:100]),100+np.argmax(ls[100:])];dors=G&np.isin(lab[tr],big);print('back piece normal',lz[big])
yy,xx=np.divmod(ix,S);yy=yy.astype('f');xx=xx.astype('f')
def full(v,fill=0): a=np.full(S*S,fill,'f');a[ix]=v;return a.reshape(S,S)
def bl(v,r,m=None):   # blur along the surface, r in 4096-texels
    mm=np.zeros(S*S,np.uint8);mm[ix]=1 if m is None else m;return blur(full(v),max(1,r*K),mm.reshape(S,S)).ravel()[ix]
tick('raster %d texels'%len(ix));tick()
x,y,zc=p[:,0]*100,p[:,1]*100,p[:,2]*100     # cm
# ------------------------------------------------ finger coordinates: along, round, radius
FN=rig.FING+('thumb',);best=np.full(len(ix),9.,'f');fk=np.zeros(len(ix),np.int8);fs=np.zeros(len(ix),'f');fphi=np.zeros(len(ix),'f');fr=np.zeros(len(ix),'f');JS=[]
for k,f in enumerate(FN):
    q3=rig.J[f];LL=np.r_[0,np.cumsum([np.linalg.norm(q3[i+1]-q3[i]) for i in range(3)])]*100;JS.append(LL)
    for i in range(3):
        m=rig.REST[rig.BI[f+str(i+1)]];d=p-m[:3,3].astype('f');s_=d@m[:3,1].astype('f')*100;L_=LL[i+1]-LL[i];zz=d@m[:3,2].astype('f')*100;xq=d@m[:3,0].astype('f')*100
        dn=rig.nrm(q3[i+1]-q3[i]);m0=rig.nrm(dn+rig.nrm(q3[i]-q3[i-1])) if i else dn;m1=rig.nrm(dn+rig.nrm(q3[i+2]-q3[i+1])) if i<2 else dn;a=(p-q3[i].astype('f'))@m0.astype('f')*100/(dn@m0);b=(q3[i+1].astype('f')-p)@m1.astype('f')*100/(dn@m1);r=np.hypot(zz,xq);ov=np.maximum(np.maximum(-s_,s_-(L_ if i<2 else 9)),0);dd=np.hypot(r,ov);k_=(dd<best)
        best[k_]=dd[k_];fk[k_]=k;c=a+b;sn=np.where(np.abs(c)>.4,L_*a/np.where(np.abs(c)>.4,c,1),s_);fs[k_]=(np.clip(sn,s_-1.2,s_+1.2)+LL[i])[k_];fphi[k_]=np.degrees(np.arctan2(xq,zz))[k_];fr[k_]=r[k_]
JS=np.array(JS);fin=G&(fk<4)&(fs>2.35-.3*(fk==3));th=G&(fk==4)&(best<1.85)&(fs>5.6);aph=np.abs(fphi);tipL=JS[fk][:,3].astype('f');CAP=np.array([JS[0][2]+.05,JS[1][2]+.05,JS[2][2]-.05,JS[3][2]-.15,8.45])
# ------------------------------------------------ height field in metres, thread, dirt and shadow masks
Z=lambda:np.zeros(len(ix),'f');H=Z();thread=Z();dust=Z();dark=Z();leather=G.astype('f')
wo=p+sid[:,None]*.37;nA=fbm(wo,.030,4,1);nB=fbm(wo,.006,4,5);nC=fbm(wo,.0016,3,9)
def stitch(sel,d,t,at,per=.0022,wid=.00026,amp=.00030,vis=1.):
    """a row of thread at distance `at` (metres) from the seam; every stitch dives into its hole"""
    q=np.where(sel&(np.abs(d-at)<.0024))[0];dd=d[q]-at+(nB[q]-.5)*.0003;f=np.mod(t[q]/per+nA[q]*.3,1);al=sm(f,.04,.18)*(1-sm(f,.82,.96));al=al*(.6+.8*np.clip(nA[q]*.5+nC[q]*.6,0,1));sk=dd+(f-.5)*.00010;ac=np.exp(-(sk/wid)**2);tw=.82+.18*np.sin((f*5+sk/.0004)*2*np.pi)
    H[q]+=al*ac*amp*tw-np.exp(-(dd/.0007)**2)*.00024-(1-al)*np.exp(-(dd/.00042)**2)*.00016;thread[q]=np.maximum(thread[q],al*tw*np.exp(-(sk/(wid*1.1))**4)*vis);dust[q]+=.30*np.exp(-(dd/.0009)**2);dark[q]+=(1-al)*np.exp(-(dd/.00035)**2)*.5
def edge(q,dm,t,rows,step=.0006,pucker=.00018,sel=None,D=None,TT=None,vis=1.,**kw):
    """the edge of a sewn-on piece: a step, a groove beside it, a soft roll behind the thread"""
    H[q]+=step*sm(dm,-.00025,.0007)*np.exp(-np.maximum(dm,0)/.007)+pucker*np.sin(t/.0026*2*np.pi+nA[q]*4)*np.exp(-((dm-.0008)/.0013)**2);H[q]-=.0004*np.exp(-((dm+.0004)/.0005)**2)
    if rows: H[q]+=.0004*np.exp(-((dm-(rows[-1]+.0022))/.0015)**2)
    dark[q]+=.75*np.exp(-((dm+.0002)/.00045)**2);dust[q]+=.35*np.exp(-((dm+.0010)/.0011)**2)
def seam(sel,line,closed=False,rows=(.0014,.0031),step=.0006,vis=1.,sp=8,flip=1,pucker=.00018):
    """overlaid leather piece: raised on the left (or inner) side of the line (cm, hand space x,y)"""
    q=np.where(sel)[0];l=spline(np.array(line)*.01,sp,closed);d,t=polydist(p[q,0],p[q,1],l,closed);d=d*flip;D=np.full(len(ix),-1.,'f');D[q]=d;TT=Z();TT[q]=t;en=np.zeros(len(q),bool) if closed else (t<=1e-5)|(t>=t.max()-1e-5);dd_=np.where(en,-1.,d).astype('f');Ds=np.full(len(ix),-1.,'f');Ds[q]=dd_;m=(np.abs(d)<.012)&~en;w=q[m];edge(w,d[m]+(nB[w]-.5)*.0003,t[m],rows,step,pucker)
    for r in rows: stitch(sel,Ds,TT,r,vis=vis)      # nothing runs round the open end of a seam
    return D
back=dors&(n[:,2]>-.25)&~fin&~th;pal=G&~dors;ps=sm(-n[:,2],-.40,.45)      # ps: how much a place looks to the palm side
pm=lambda a:[((xi-525)/60,1.6+(1060-yi)/53) for xi,yi in a]
rf=lambda a:[((xi-1421)/58.6,1.5+(1045-yi)/47.5) for xi,yi in a]
xl=lambda pts:(lambda a:np.interp(y,a[:,1],a[:,0]))(np.array(sorted(pts,key=lambda t:t[1])))
# ------------------------------------------------ palm: the padded pieces of the picture
inpalm=pal&(n[:,2]<.35)&~((fk==4)&(fs>6.2)&(best<1.6))&~(fin&(fs>3.4))
d_k=seam(inpalm,pm([(300,470),(292,530),(292,600),(312,620),(380,626),(480,645),(560,668),(700,706),(752,704),(772,678),(772,615),(748,588),(715,594),(690,606),(665,580),(640,530),(602,520),(566,526),(546,546),(528,532),(508,502),(470,492),(440,502),(410,522),(388,508),(372,462),(345,436),(315,440)]),True)
d_t=seam(inpalm,pm([(262,690),(296,712),(326,698),(336,662),(372,662),(422,690),(460,745),(482,830),(472,900),(440,955),(402,988),(352,1010)]),flip=-1)
d_h=seam(inpalm,pm([(548,655),(600,692),(690,732),(757,768),(772,810),(764,890),(752,970),(735,1008),(700,1018),(620,1010),(572,990),(552,962),(541,900),(556,858),(582,828),(592,792),(575,735),(552,690)]),True)
d_m=seam(inpalm&(d_h<-.0005)&(d_k<-.0005),pm([(352,632),(400,642),(450,664),(505,707),(545,760),(578,812)]),rows=(.0012,.0028),step=.0003,flip=-1)
SIDE=pm([(120,600),(150,690),(205,775),(262,885),(318,980),(372,1056),(392,1100)]);ribside=pal&(x<xl(SIDE))&(y<9.8)&~((fk==4)&(fs>CAP[4]));seam(pal,SIDE,rows=(),step=.0004,flip=-1)
tick('palm seams')
# ------------------------------------------------ back: leather yoke with the shell set into it, ribbed cloth below
ARC=rf([(1165,868),(1185,856),(1230,835),(1300,815),(1400,806),(1480,815),(1540,838),(1590,872),(1640,925),(1690,985)]);IDX=[(-2.2,1.2),(-2.65,3.4),(-3.15,5.3),(-3.60,7.4),(-3.95,9.4),(-4.2,11.6),(-4.35,13.0)]
AR=np.array(ARC);SPL=spline(AR,8);ya=np.interp(x,SPL[:,0],SPL[:,1]);xi_=xl(IDX);inside=dors&~th&(x>xi_)
q=np.where(back|(dors&(y<8)))[0];d,t=polydist(p[q,0],p[q,1],(SPL*.01).astype('f'));d=np.abs(d)*np.where(y[q]>ya[q],1,-1);sel=inside&(y<8.5);D=np.full(len(ix),-1.,'f');D[q]=d;TT=Z();TT[q]=t;w=np.abs(d)<.012;w&=sel[q];edge(q[w],d[w]+(nB[q[w]]-.5)*.0003,t[w],(.0016,.0034),.0008);[stitch(sel,D,TT,r) for r in (.0016,.0034)]
yoke=inside&(y>ya);ribback=inside&~yoke&~fin
seam(dors&(y>1.)&(y<12.5)&~fin,IDX,rows=(),step=.0005,flip=-1,pucker=.0001);
web_=dors&(n[:,0]<.6)&(y>5.2)&(y<11.6)&(x<-2.6)&(x>-6.9)&~(th&(fs>CAP[4]))
gd=lambda a:[((xi-1400)/62,1.6+(1060-yi)/52.6) for xi,yi in a]
dw=seam(web_,gd([(985,470),(1000,515),(1012,560),(1030,610),(1040,672),(1068,728),(1112,768),(1146,758),(1160,712),(1172,640),(1172,560)]),flip=1,rows=(.0015,.0033));webp=dw>0
thback=dors&~yoke&~ribback&~fin&~webp&~((fk==4)&(best<1.85)&(fs>CAP[4]))&((y<8.4)|((fk==4)&(best<1.85)))
# shell and finger pads: groove, rolled leather collar, two rings of thread
from geo_glove import SHELL,OVALS
ol=spline(SHELL,6,True);q=np.where(inside&(y>6)&(y<13))[0];d,t=polydist(p[q,0],p[q,1],ol,True);d=-d;D=np.full(len(ix),-1.,'f');D[q]=d;TT=Z();TT[q]=t
H[q]-=.0009*np.exp(-((d-.0004)/.0008)**2);H[q]+=.0007*np.exp(-((d-.0020)/.0011)**2)+.00035*np.exp(-((d-.0062)/.0018)**2);dark[q]+=.85*np.exp(-(np.clip(d-.0002,0,None)/.0006)**2);dust[q]+=.4*np.exp(-((d-.0010)/.0009)**2);[stitch(D>-.0002,D,TT,r) for r in (.0030,.0047)]
g0=D_[0]
for k in range(4):
    v=np.unique(g0['F'][g0['pid']==PN['oval%d'%k]]);c=g0['P'][v].mean(0);q=np.where(G&(np.linalg.norm(p-c.astype('f'),axis=1)<.022)&(n[:,2]>-.2))[0];w=g0['P'][v]-c;ev,ax=np.linalg.eigh(w.T@w);la=ax[:,2];lb=ax[:,1];a_=np.abs(w@la).max()/1.1;b_=np.abs(w@lb).max()/1.1;u=(p[q]-c)@la.astype('f');vv=(p[q]-c)@lb.astype('f');e=np.hypot(u/a_,vv/b_);ang=np.arctan2(vv/b_,u/a_);rad=np.hypot(u,vv);d=rad*(1-1/np.maximum(e,1e-3));D=np.full(len(ix),-1.,'f');D[q]=d;TT=Z();TT[q]=ang*(a_+b_)/2
    H[q]-=.0007*np.exp(-((d-.0006)/.0008)**2);H[q]+=.0006*np.exp(-((d-.0021)/.0010)**2);dark[q]+=.8*np.exp(-(np.clip(d-.0003,0,None)/.0006)**2);dust[q]+=.35*np.exp(-((d-.0012)/.0009)**2);stitch(D>-.5,D,TT,.0032,per=.0022,wid=.00022,vis=.85)
tick('back')
# ------------------------------------------------ fingers: ribbed panel on the back, leather cap, leather inside, thin dark cloth between the fingers
S0=np.array([4.02,4.42,4.30,3.62]);WID=np.array([.98,1.0,.98,.84]);fk4=np.minimum(fk,3);lat=np.radians(fphi)*np.maximum(fr,.6)
lo=fs-S0[fk4];hi=CAP[fk4]-fs;wdt=WID[fk4]-np.abs(lat);D=np.where(fin,np.minimum(np.minimum(lo,hi),wdt),-1.)*.01;D=D.astype('f');TT=np.where(wdt<np.minimum(lo,hi),fs,lat).astype('f')*.01;ribf=fin&(D>0)&(aph<100);q=np.where(fin&(np.abs(D)<.010)&(aph<120))[0]
edge(q,-D[q]+(nB[q]-.5)*.0003,TT[q],(.0014,),.0006)
Dc=np.where(fin&(aph<100)&(wdt>-.15),fs-CAP[fk4],-1.).astype('f')*.01;[stitch(fin&(Dc>0),Dc,lat*.01,r,per=.0024) for r in (.0014,.0031)]     # double row above the cross seam
Dl=np.where(fin&(aph<75)&(fs<S0[fk4]),S0[fk4]-fs,-1.).astype('f')*.01;stitch(fin&(Dl>0),Dl,lat*.01,.0014)
for s0,am in ((.16,1.),(.42,.8),(.70,.5)): g=(lo-s0-.04*np.cos(lat*2))/.075;H+=ribf*am*(.00050*np.exp(-((g-1.8)/1.2)**2)-.00055*np.exp(-g*g)).astype('f');dark+=(ribf*am*.55*np.exp(-g*g)).astype('f')      # the panel is bunched at its lower seam
send=tipL-.10;rc=.95;lim=.0118*np.where(fk==3,.84,1.);fp=180-aph;cap=np.clip((fs-(send-rc))/rc,0,None);e=np.hypot(cap,np.radians(fp)*fr*.01/lim);Dp=np.where(fin,(1-e)*lim,-1.).astype('f');q=np.where(fin&(np.abs(Dp)<.006))[0]
H[q]+=.0005*sm(Dp[q],-.0003,.0007)*np.exp(-np.maximum(Dp[q],0)/.004);H[q]-=.0004*np.exp(-((Dp[q]+.0003)/.0005)**2);dark[q]+=.42*np.exp(-((Dp[q]+.0003)/.0006)**2);dust[q]+=.3*np.exp(-((Dp[q]-.0004)/.0009)**2);stitch(fin&(fs>2.9),Dp,fs*.01,.0015,per=.0022,wid=.0002,amp=.0002,vis=.4)      # quiet: close to the lips a strong outline reads as the sole of a shoe
for kf,ph in ((0,-90.),(3,90.)):
    sd_=fin&(fk==kf)&(fs>2.7)&(fs<tipL-.75);dq=(np.degrees(np.angle(np.exp(1j*np.radians(fphi-ph))))*np.pi/180*np.maximum(fr,.6)*.01).astype('f');q=np.where(sd_&(np.abs(dq)<.006))[0];H[q]+=.0005*sm(dq[q],-.0003,.0006)*np.exp(-np.maximum(dq[q],0)/.004)-.0004*np.exp(-((dq[q]+.0003)/.0005)**2);dark[q]+=.6*np.exp(-((dq[q]+.0003)/.0005)**2);dust[q]+=.3*np.exp(-((dq[q]+.001)/.001)**2);stitch(sd_,dq,fs*.01,.0015,per=.0024,wid=.0002,amp=.0002,vis=.8)
inner=((fk==0)&(fphi>0))|(fk==1)|(fk==2)|((fk==3)&(fphi<0));four=fin&(Dp<-.0004)&(aph>74)&(fs<tipL-1.1)&inner
crot=G&~fin&(fk<4)&(y>11.4)&(n[:,1]>.72)&(np.abs(n[:,2])<.6);four|=crot
# folds of the leather on the inside: dark bottom, polished top (their shape is in the mesh)
valley=sm(-fold*1000,.10,.75)*(aph>75)*(fk<5)*(fin|th|pal);ridge=sm(fold*1000,.10,.40)*(fin|th|pal)*(aph>75);dark+=.55*valley;dust+=.35*sm(-fold*1000,.05,.3)*(1-valley)*(aph>75)
# thumb: worn leather over the whole tip down to one cross seam; ribs below it on the outside
capt=G&(fk==4)&(best<1.9)&(fs>CAP[4]-.14*np.cos(np.radians(fphi)*1.));D=np.where(G&(fk==4)&(best<1.9),fs-CAP[4]+.14*np.cos(np.radians(fphi)),-1.).astype('f')*.01;an=(np.radians(fphi)*np.maximum(fr,.7)*.01).astype('f');q=np.where(G&(fk==4)&(best<1.9)&(np.abs(D)<.010))[0];edge(q,D[q],an[q],(.0015,.0033),.0006);[stitch(capt,D,an,r,per=.0024) for r in (.0015,.0033)]
sid_=G&(fk==4)&(best<1.9)&(D>.0045);d2=np.abs(np.degrees(np.angle(np.exp(1j*np.radians(fphi+92)))))*np.pi/180*fr*.01;q=np.where(sid_&(d2<.004))[0];d2=d2.astype('f');H[q]-=.0003*np.exp(-(d2[q]/.0004)**2);dark[q]+=.6*np.exp(-(d2[q]/.0004)**2);stitch(sid_,d2,fs*.01,.0013,per=.0024,vis=.6)      # side seam of the cap
tick('fingers')
ribt=(ribside|thback)&~capt
q=np.where(ribt)[0];cres=np.array([(7.6,.35),(6.6,.55),(5.5,.35),(4.5,-.25),(3.75,-1.15),(3.45,-2.2),(3.75,-3.25),(4.6,-4.2),(5.7,-5.0),(6.8,-5.7)])*.01;l=spline(cres,8);d,t=polydist(p[q,1],p[q,2],l);c0_=polydist(np.array([.062],'f'),np.array([-.022],'f'),l)[0];d=d*np.sign(c0_[0]);en=(t<=1e-5)|(t>=t.max()-1e-5);D=np.full(len(ix),-1.,'f');D[q]=np.where(en,-1.,d);TT=Z();TT[q]=t;w=(np.abs(d)<.012)&~en;edge(q[w],d[w]+(nB[q[w]]-.5)*.0003,t[w],(.0015,.0034),.0007);[stitch(ribt,D,TT,r,per=.0025) for r in (.0015,.0034)]
panel=ribt&(D>-.0002);capd=np.where(ribt&(fk==4),CAP[4]-fs,9.).astype('f');pribs=np.where(panel,sm(-capd,-2.3,-1.0),1.).astype('f')      # smooth cloth in the middle, ribs again below the cap
cloth=(ribf|ribback|ribt|four)&G;leather=np.where(G,bl((~cloth).astype('f'),1.5,G),0);clothm=np.where(G,1-leather,0)
# ------------------------------------------------ ribbed cloth: round cords with narrow grooves
td=rig.nrm(rig.J['thumb'][2]-rig.WR).astype('f');wv=(fbm(wo+.3,.016,3,61)-.5);wv2=(fbm(wo*np.array([1.,.45,1.],'f')+.7,.030,3,62)-.5)
co=np.where(ribf,fs*.01/.00130,np.where(ribback,(p[:,1]-.05*p[:,0]+.0012*wv+.0020*wv2)/.00140,(p@td+.0010*wv+.0016*wv2)/.00140));pc=co-np.floor(co);cord=(np.abs(np.sin(np.pi*pc))**.55).astype('f');lng=np.where(ribf,lat*.01,np.where(ribback,p[:,0],p[:,2]));knit=.5+.5*np.sin((lng/.00062+.5*np.floor(co))*2*np.pi);rb=(ribf|ribback|ribt).astype('f');rb=bl(rb,2,G)
rk=np.where(ribt,1.05*pribs+.05,np.where(ribf,1.,1.15)).astype('f');sagk=np.where(ribf,1.,.55+.75*sm(fbm(wo+2.3,.012,3,63),.34,.64)).astype('f');H+=rb*rk*sagk*(cord*.00017+cord*knit.astype('f')*.000060);groove=rb*rk*sagk*(1-sm(cord,.22,.68))*.80
# soft bunches of the ribbed back above the strap (big ones are in the mesh)
bw=1-np.abs(2*fbm(wo*np.array([.30,1.3,.4],'f'),.013,3,66)-1);bz=((ribback|ribt)*sm(y,.6,1.8)*(1-sm(y,5.0,7.4))).astype('f');H+=bz*sm(bw,.35,1.)*.0024;dark+=bz*(1-sm(bw,.12,.55))*.34
tick()
# ------------------------------------------------ scanned leather and cloth
PH=W+'ph/'
def tile(name,mode,rotate=False,size_cm=50.):
    a=np.asarray(Image.open(PH+name).convert(mode));h=a.shape[0];f=h/size_cm/96./K;X=(xx*f+sid*977);Y=(yy*f+sid*411)
    X0=np.floor(X).astype(np.int32);Y0=np.floor(Y).astype(np.int32);fx=(X-X0).astype('f')[:,None];fy=(Y-Y0).astype('f')[:,None];a=a if a.ndim==3 else a[...,None];h_,w_=a.shape[:2]
    g=lambda i,j:a[(Y0+i)%h_,(X0+j)%w_].astype('f')/255
    r=(g(0,0)*(1-fx)+g(0,1)*fx)*(1-fy)+(g(1,0)*(1-fx)+g(1,1)*fx)*fy;return r if r.shape[1]>1 else r[:,0]
ln=tile('fabric_leather_02_nor_gl_4k.jpg','RGB')*2-1;lsl=ln[:,:2]/np.maximum(ln[:,2:],.3);del ln;lc=tile('fabric_leather_02_Diffuse_4k.jpg','L');lcb=blur(full(lc),24*K,M).ravel()[ix];crack=np.clip(lc/np.maximum(lcb,.02)-1,-.6,1.2);del lc,lcb
fnm=tile('scuba_suede_nor_gl_2k.jpg','RGB',size_cm=14.)*2-1;fsl=fnm[:,:2]/np.maximum(fnm[:,2:],.3);del fnm
vnm=tile('terry_cloth_nor_gl_2k.jpg','RGB',size_cm=17.)*2-1;vsl=vnm[:,:2]/np.maximum(vnm[:,2:],.3);del vnm;vc=tile('terry_cloth_Diffuse_2k.jpg','L',size_cm=17.);vcr=vc/np.maximum(blur(full(vc),20*K,M).ravel()[ix],.02)-1;del vc
tick('scans');tick()
# where a finger bends the leather breaks into three or four fine creases across it
for j_ in (1,2):
    for of_,am_ in ((-.24,.55),(-.07,1.),(.09,.85),(.27,.5)): g=(fs-JS[fk][:,j_]-of_-.05*np.sin(lat*3.1+fk*1.7+of_*20))/.026;w_=(fin&(leather>.4))*am_*np.exp(-g*g);H-=(w_*.00017).astype('f');dark+=(w_*.30).astype('f')
# fine wrinkles of soft goat leather, stronger in the palm; pores
lw=leather*G;w1=1-np.abs(2*fbm(wo*np.array([1.6,.8,1.],'f'),.012,3,31)-1);w2=1-np.abs(2*fbm(wo*np.array([.8,1.6,1.],'f'),.0065,3,37)-1);pw=np.where(webp|pal,.65+.35*sm(-n[:,2],-.4,.45),.65);wr=lw*pw*(sm(w1,.80,1.)*.00022+sm(w2,.82,1.)*.00012);wb=1-np.abs(2*fbm(wo*np.array([1.1,.7,1.],'f'),.021,3,43)-1);H-=wr*1.5;H+=lw*pw*(sm(wb,.55,1.)**1.5*.00075)*(~capt)*np.where(fin,.5,1.);crk=lw*pw*np.maximum(sm(w1,.93,1.),sm(w2,.94,1.)*.7);dark+=crk*.12;H+=lw*(nB-.5)*.0005
# ------------------------------------------------ strap pieces, band, loop, label (flat pattern coordinates in metres)
band,tab,patch,loop,pipe,guard,label=[isP(k) for k in ('band','tab','patch','loop','pipe','guard','label')];oval=np.isin(part,[PN['oval%d'%k] for k in range(4)]);rubber=guard|oval
def box(sel,Ln,h,r0,r1):
    s=np.clip(qx,0,Ln);t=np.abs(qy);rcn=np.where(s<Ln/2,r0,r1);dx=np.minimum(s,Ln-s);ax_=np.maximum(rcn-dx,0);ay_=np.maximum(t-(h/2-rcn),0);d=np.where((ax_>0)&(ay_>0),rcn-np.hypot(ax_,ay_),np.minimum(dx,h/2-t));return np.where(sel,d,-1.).astype('f'),np.where(h/2-t<dx,s,qy).astype('f')
LT=np.radians(111)*.0345;D,TT=box(tab,LT,.0212,.004,.0102);stitch(tab,D,TT,.0019,per=.0025,wid=.00022,vis=.65);H+=tab*.0004*np.exp(-((D-.0040)/.0014)**2)
for off in (.0215,.0165):          # two pressed slanting lines at the rounded end
    dl=np.where(tab,(qx-(LT-off))-qy*.62,-1.).astype('f')*.85;stitch(tab&(D>.0036),dl,qy.astype('f'),0.,per=.0026,wid=.00020,amp=.00016,vis=.35);H-=tab*(D>.003)*.00022*np.exp(-(dl/.0006)**2)
D,TT=box(patch,np.radians(62)*.0345,.0232,.004,.004);stitch(patch,D,TT,.0018,per=.0025,wid=.00022,vis=.7)
H+=band*(-.0004*np.exp(-((qy-.030)/.0005)**2));sB=np.where(band,np.abs(qy-.0302),1.).astype('f');stitch(band,sB,qx,.0011,vis=.35)
H+=loop*.00012*np.sin(qy/.0011*2*np.pi)+label*.00022*np.abs(np.sin(qx/.0014*np.pi));lb=np.where(label,np.minimum(np.abs(qx-.0022),np.abs(qx-.0188)),1.).astype('f');stitch(label,lb,qy,.0,per=.0018,wid=.0002,vis=.5)
H+=pipe*.00010*np.sin((qx+qy*.8)/.0011*2*np.pi);D=np.where(pipe,np.abs(qy-.0036),1.).astype('f');stitch(pipe,D,qx,0.,per=.0024,vis=.35)
# ------------------------------------------------ frozen grains: they sit where something holds them, in seams, grooves and on the finger tips
fz=fbm(wo+.2,.013,3,71);hold=np.clip(.55*np.clip(dust,0,1)+.10*groove+.35*np.clip(thread,0,1)+.25*crk+.6*(part==PN['band'])*0+.12*band+.12*patch+.22*valley,0,1);ex=np.where(fin|th,sm(fs,JS[fk][:,1]-.4,JS[fk][:,3]-.3),0)*sm(n[:,2],-.7,.4);pr=np.clip(sm(fz+.10*(ex>.05)*((fk==0)|(fk==4)),.46,.64)*(hold*1.0+.95*ex*sm(fk==4,0,1)*G+.85*ex*(fk==0)*G+.45*ex*G)+.16*hold*G,0,1)
g1=fbm(wo,.00075,2,75);g2=fbm(wo+.11,.0015,4,79,.62);g3=fbm(wo+.23,.0005,2,83);g4=fbm(wo+.37,.0026,3,87,.55);grain=np.maximum(sm(g1,.90-.26*pr,1.02-.26*pr),np.maximum(sm(g2,.84-.24*pr,.96-.24*pr),sm(g4,.86-.25*pr,.93-.25*pr)*(.55+.45*sm(g1,.3,.6))))*(pr>.02)*(.45+.9*sm(g3,.35,.65));grain=np.clip(grain,0,1).astype('f');H+=grain*(.00030+.00045*g3)
tick('grains')
# ------------------------------------------------ slopes; steep and fine ones are taken back and go into the roughness, so nothing glitters
rn=fbm(p,.0010,2,21)-.5;H=np.where(rubber,rn*.00005,H).astype('f')
if True:
    q=np.where(guard)[0];cr=np.array(rf([(1235,650),(1262,640),(1300,640),(1345,652),(1380,645),(1410,640),(1450,645),(1475,662),(1500,672),(1540,668),(1572,690),(1610,694),(1652,698)]))*.01;dcr,_=polydist(qx[q],qy[q],spline(cr,6));H[q]-=.00025*np.exp(-(dcr/.00040)**2);cl=np.zeros(len(ix),'f');cl[q]=np.exp(-(dcr/.0005)**2);scr=Z();rng=np.random.default_rng(4)
    for i in range(100):
        lf=rng.random()<.5;c=np.array([rng.uniform(-.034,.045),rng.uniform(.066,.115)]);a=rng.normal(.4,.8);ln_=rng.exponential(.0032)+.0008;l=np.array([c,c+ln_*np.array([np.cos(a),np.sin(a)])]);qq=q[(left[q]==lf)&(np.abs(qx[q]-c[0])<ln_+.001)&(np.abs(qy[q]-c[1])<ln_+.001)]
        if len(qq): dq,_=polydist(qx[qq],qy[qq],l);scr[qq]=np.maximum(scr[qq],np.exp(-(dq/rng.uniform(.00008,.00018))**2)*rng.uniform(.15,.6))
    H-=scr*.00007
HF,_=grow(full(H),M,3);gy,gx=np.gradient(HF);SL=np.stack([-gx.ravel()[ix]/su,gy.ravel()[ix]/sv],1);del gx,gy,HF
SL=SL*np.where(rubber,1.,.85)[:,None].astype('f')+lsl*(leather*(.52+.10*ps+.34*fin*(aph>60))*G+.22*tab)[:,None].astype('f')+fsl*(clothm*np.where(four|ribt,.35,.22)+.5*(pipe|loop|label))[:,None].astype('f')+vsl*(band*.55+patch*.45)[:,None].astype('f')
m_=np.linalg.norm(SL,axis=1);SL*=(1/np.maximum(1,m_/.95))[:,None];var=bl(np.minimum(m_,1)**2,3);nt=nz(np.c_[SL,np.ones(len(ix),'f')]);cav=sm(m_,.25,.9);tick('normals')
# ------------------------------------------------ where the hand itself sticks out and rubs
def curv():
    c=np.zeros(len(P));w=np.zeros(len(P))
    for a,b in ((0,1),(1,2),(2,0)): i,j=F[:,a],F[:,b];e=P[j]-P[i];l=np.linalg.norm(e,axis=1)+1e-9;k=((N[j]-N[i])*e).sum(1)/l**2;np.add.at(c,i,k);np.add.at(c,j,k);np.add.at(w,i,1);np.add.at(w,j,1)
    return c/np.maximum(w,1)
cv=sm(I(curv()),40,190);dust=np.clip(dust,0,1.3);dark=np.clip(dark,0,1.2)
# ------------------------------------------------ colour
C=lambda r,g,b:s2l(np.array([r,g,b])/255.).astype('f');TI=lambda c:np.tile(c,(len(ix),1))
mix=lambda a,b,t:(a+(b-a)*np.asarray(t,'f')[:,None]).astype('f')
m1=sm(nA*.6+nB*.4,.36,.66);bk=np.where(webp|(pal&~fin&~capt),1-ps,np.where(dors&~capt,1.,0.)).astype('f')      # palm colour runs over into the back between thumb and index
col=mix(mix(TI(C(62,61,53)),C(87,85,74),m1*.75),mix(TI(C(66,65,57)),C(94,91,78),m1*.7),bk);col*=(1+np.clip(crack,-.35,.7)*np.where(bk>0,.30,.48))[:,None]
capf=(fin&(Dc>0))|capt;pads=sm(d_k,.001,.012)*.65+sm(d_h,.001,.014)*.85+np.where(webp,.85,sm(d_t,.001,.010)*.95*inpalm)*ps+np.where(fin,sm(Dp,.001,.006)*(.45+.55*sm(fs-JS[fk][:,2],-.3,.9)),0)+capt*.95+.65*capf*bk+.30*ps*(G&~fin&(leather>.5))
rubn=fbm(wo+.7,.018,5,81,.62);wear=np.clip(pads,0,1)*(.25+.75*sm(rubn+.10*ridge+.05*cv-.10*valley,.36,.66));wear=np.clip(wear,0,1).astype('f');scuff=sm(crack*.5+nC*.6,.18,.55)
# fine light scratches of long use, all ways, thicker in the palm and on the ball of the thumb
sa=np.zeros(len(ix),'f')
for j,(a0,b0) in enumerate(((.9,.1),(-.35,.95),(.55,-.8),(1.,.55))):
    u_=wo[:,0]*a0+wo[:,1]*b0;v_=-wo[:,0]*b0+wo[:,1]*a0;t_=1-np.abs(2*fbm(np.stack([u_*.10,v_,wo[:,2]*.6],1).astype('f'),.0021,2,101+j)-1);sa=np.maximum(sa,sm(t_,.965,.998)*sm(fbm(wo+j*.13,.007,3,111+j),.55,.70))
sa=(sa*leather*G*(.35+.65*np.clip(pads,0,1))).astype('f');H-=sa*.00004
col=mix(col,C(122,118,104),wear*(.20+.46*scuff)*leather);col=mix(col,C(104,97,84),wear*sm(rubn,.58,.72)*.18*leather*(1-.6*bk));col=mix(col,C(132,129,117),(.26*ridge+.52*cv*sm(nB,.30,.65))*leather);col=mix(col,C(120,118,108),sa*.24);dst=sm(fbm(wo+1.9,.022,5,131,.6),.50,.74)*sm(n[:,2]*.5+.5,.15,.8);col=mix(col,C(128,127,122),dst*(.10+.16*nB)*leather)
rough=(.335+(nB-.5)*.22+(nA-.5)*.16+.16*scuff*wear-.10*np.clip(pads,0,1)*sm(rubn,.35,.6)-.05*capf-.07*cv+.16*sa).astype('f');rough=np.where(ridge>.3,rough-.06,rough)+.13*fin*sm(aph,50,80)*(leather>.5)
tick()
cc=mix(TI(C(49,49,51)),C(65,65,66),nB*.8);cc=mix(cc,C(30,30,31),groove*.62);cc=mix(cc,C(104,104,104),rb*rk*sm(cord,.75,1.)*(.06+.20*sm(rubn,.45,.65)));cc=np.where((four)[:,None],mix(TI(C(38,38,40)),C(49,49,50),nB),cc);cc=mix(cc,C(112,111,107),sm(rubn,.55,.72)*.13+dst*.10);col=mix(col,cc,clothm);rough=rough*(1-clothm)+.93*clothm
col*=(1-.60*np.clip(dark,0,1))[:,None]*(1-.10*np.clip(leather,0,1)*G)[:,None];col=mix(col,C(122,121,114),np.clip(dust*(.2+.7*nB),0,1)*.26*G);col=mix(col,C(112,111,106),sm(nA*.5+nB*.5,.55,.8)*.10*G)
tick()
vel=mix(TI(C(48,48,50)),C(82,82,82),np.clip(.35+vcr*1.6,0,1));vel=mix(vel,C(122,121,117),sm(nB*.6+nC*.4,.60,.78)*.35)
col=np.where(band[:,None],vel*.62,col);col=np.where(patch[:,None],vel*1.05,col);rough=np.where(band|patch,.95,rough)
tb=mix(TI(C(50,51,53)),C(72,72,71),sm(nA,.4,.8)*.5+np.clip(crack,0,1)*.35+cv*.4);tb*=(1-.5*np.clip(dark,0,1))[:,None];col=np.where(tab[:,None],tb,col);rough=np.where(tab,.62+(nB-.5)*.12,rough)
col=np.where((pipe|loop|label)[:,None],cc*np.where(label|loop,1.05,.80)[:,None],col);rough=np.where(pipe|loop|label,.92,rough)
gu=mix(TI(C(40,41,43)),C(80,80,79),np.clip(sm(rubn,.50,.74)*.30+scr*.85+cv*.62*sm(nB,.30,.6)+cl*.25,0,1));gu=mix(gu,C(122,118,107),sm(rubn*.6+nC*.4,.54,.70)*.36);col=np.where(rubber[:,None],gu,col);rough=np.where(rubber,np.clip(.44+(nA-.5)*.16+(nB-.5)*.12+scr*.2+.10*sm(rubn,.5,.7),.34,.8),rough)
col=mix(col,C(134,127,107),np.clip(thread*1.1,0,1)*(.50+.55*nB));rough=np.where(thread>.3,.88,rough)
col=mix(col,C(214,219,226),np.clip(grain*1.25,0,1)*.90);rough=rough*(1-grain)+.62*grain
rough=np.sqrt(np.clip(rough,.05,1)**2+.10*var*(~rubber));ao=np.clip(1-.50*np.clip(dark,0,1)-.35*groove-.12*cav,.25,1);ao=np.maximum(ao,grain*.9)
# the glove is dark inside: triangles that look inwards share these texels, so the edge of the opening gets a deep shadow
tick('colour')
def out(a,name,fill):
    f=np.zeros((S*S,3),'f');f[:]=fill;f[ix]=a;f,_=grow(f.reshape(S,S,3),M,int(24*K)+4);Image.fromarray((np.clip(f,0,1)*255+.5).astype('uint8')).save(W+name,compress_level=1)
out(l2s(np.clip(col,.004,1)),'tex_glove_c.png',.25);out(np.stack([ao,np.clip(rough,.05,1),np.zeros_like(ao)],1),'tex_glove_o.png',(1,.8,0));out(nt*.5+.5,'tex_glove_n.png',(.5,.5,1));tick('written')
