# turns the clean storyboard picture (tmp/fg.png) into the ledge: real surfaces seen from his eye, each carrying its own piece of the picture as light.
# snow = one height net all round him; rocks = relief in front of it. -> tmp/relief.npz, tmp/S_front|S_left|S_right|R.npy (scene light)
import numpy as np,cv2,sys
sys.path.insert(0,'build'); import ground as G,tone
from quilt import sew,solve
from scipy.ndimage import gaussian_filter as gf,map_coordinates as mc,distance_transform_edt as edt,gaussian_filter1d as g1,maximum_filter1d
PAD=200; W0=2720; W,H=W0+2*PAD,1530; F=1709*2720/2576; CP,SP=np.cos(G.PITCH),np.sin(G.PITCH); EYE=.8; sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def pix2dir(px,py):
    "picture point -> direction x right, y forward, z up (not unit: forward along the lens axis is 1)"
    x=(np.asarray(px,float)-W/2)/F; v=(H/2-np.asarray(py,float))/F; return x,CP+v*SP,v*CP-SP
def dir2pix(x,y,z): d=y*CP-z*SP; return x/d*F+W/2,H/2-(y*SP+z*CP)/d*F
C=np.load('tmp/fg_log.npy'); D=np.load('tmp/dep_b.npy').clip(.05); K=cv2.imread('tmp/fg_known.png',0)
# the picture goes on a little past its left and right edge (turned over, pulled and slanted so that nothing looks mirrored); stones that the edge cuts end there in an outline of their own
_yy,_xx=np.mgrid[0:H,0:W].astype(np.float32); _d=np.maximum(np.maximum(PAD-_xx,_xx-(W0+PAD-1)),0); _q=_d*1.55+.0016*_d*_d+14*np.sin(_yy/47)*np.clip(_d/60,0,1); SX=np.where(_xx<PAD,_q,np.where(_xx>W0+PAD-1,W0-1-_q,_xx-PAD)).astype(np.float32); SY=np.where(_xx<PAD,_yy-_d*.30,_yy-_d*.42*np.clip((_yy-560)/200,0,1)).clip(0,H-1).astype(np.float32)
# past the edge a stone goes on with another piece of itself, not with its mirror image, and its face stays as far away as it was at the edge
_bw=(np.clip((_d-6)/34,0,1)**2*(3-2*np.clip((_d-6)/34,0,1)))[...,None].astype(np.float32); AX=np.where(_xx<PAD,112-_d*.9,2556+_d*.9).astype(np.float32); AY=np.where(_xx<PAD,_yy+6*np.sin(_d/19),_yy-_d*.18+5*np.sin(_yy/31)).clip(0,H-1).astype(np.float32)
def wide(a,i=cv2.INTER_LINEAR,swap=True):
    o=cv2.remap(a,SX,SY,i,borderMode=cv2.BORDER_REPLICATE)
    if a.ndim==3 and swap: k=_bw*(_d>0)[...,None]; o=o*(1-k)+k*cv2.remap(a,AX,AY,i,borderMode=cv2.BORDER_REPLICATE)
    return o.astype(a.dtype)
EXT=_d.copy(); C0=C; C,K=wide(C.astype(np.float32)),wide(K,cv2.INTER_NEAREST); D=cv2.remap(D.astype(np.float32),np.clip(_xx-PAD,2,W0-3),SY,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); img=np.clip(np.exp(C)-4,0,255)[...,::-1]/255.
END=[[(PAD+W0-5,560),(PAD+W0+22,612),(PAD+W0+58,640),(PAD+W0+84,690),(PAD+W0+96,742),(PAD+W0+78,790),(PAD+W0+52,832),(PAD+W0+30,850),(PAD+W0-5,900)],[(PAD+5,1050),(PAD-24,1076),(PAD-50,1100),(PAD-66,1132),(PAD-58,1166),(PAD-34,1190),(PAD+5,1215)]]
# ---------- the outline of the ledge in the picture
OUT=[(0,764),(60,768),(110,777),(200,779),(250,780),(300,786),(375,787),(400,776),(430,766),(460,759),(480,768),(500,780),(515,786),(600,770),(650,763),(670,757),(700,754),(735,754),(780,766),(790,770),(820,764),(855,765),(870,772),(890,805),(915,845),(945,895),(980,911),(1010,909),(1030,900),(1050,887),(1065,884),(1090,888),(1115,883),(1135,895),(1150,915),(1160,918),(1200,902),(1300,879),(1420,852),(1430,838),(1450,817),(1470,818),(1463,840),(1470,846),(1540,820),(1600,797),(1620,798),(1612,775),(1630,752),(1690,725),(1695,700),(1705,675),(1715,662),(1760,647),(1860,628),(1965,608),(2000,623),(2085,627),(2160,601),(2250,580),(2288,578),(2300,574),(2330,560),(2345,540),(2370,526),(2450,531),(2520,536),(2545,547),(2600,522),(2650,510),(2720,500)]
LIP=[(-260,770),(-60,762),(0,764),(60,768),(110,777),(200,779),(250,780),(300,786),(515,786),(600,770),(650,763),(700,766),(760,776),(800,800),(880,860),(950,900),(980,911),(1010,910),(1160,918),(1200,902),(1300,879),(1420,852),(1470,846),(1540,820),(1600,797),(1625,795),(1700,745),(1800,690),(1900,655),(2000,624),(2085,627),(2160,601),(2250,580),(2300,575),(2450,560),(2545,547),(2600,522),(2650,510),(2720,500),(2780,488),(2990,450)]
OUT=[(-PAD,770)]+OUT+[(W0+PAD,462)]; OUT=[(x+PAD,y) for x,y in OUT]; LIP=[(x+PAD,y) for x,y in LIP]; led=np.zeros((H,W),np.uint8); cv2.fillPoly(led,[np.array(OUT+[(W,H),(0,H)],np.int32)],1)
def cutline(led):          # move the hand-drawn outline onto the real edge, at most 8 pixels
    gc=np.where(led>0,cv2.GC_PR_FGD,cv2.GC_PR_BGD).astype(np.uint8); gc[cv2.erode(led,np.ones((13,13)))>0]=cv2.GC_FGD; gc[cv2.dilate(led,np.ones((13,13)))==0]=cv2.GC_BGD; u=(img[...,::-1]*255).astype(np.uint8); out=led.copy()
    for x in range(0,W,170):
        a,b=max(x-60,0),min(x+230,W); ys=np.nonzero((gc[:,a:b]==2)|(gc[:,a:b]==3))[0]
        if not len(ys): continue
        y0,y1=max(ys.min()-40,0),min(ys.max()+40,H); g=gc[y0:y1,a:b].copy(); 
        try: cv2.grabCut(u[y0:y1,a:b].copy(),g,None,np.zeros((1,65)),np.zeros((1,65)),3,cv2.GC_INIT_WITH_MASK)
        except cv2.error: continue
        o=((g==1)|(g==3)).astype(np.uint8); out[y0:y1,x:min(x+170,W)]=o[:,x-a:min(x+170,W)-a]
    return cv2.morphologyEx(cv2.morphologyEx(out,cv2.MORPH_OPEN,np.ones((3,3))),cv2.MORPH_CLOSE,np.ones((3,3)))
led=cutline(led); nn,lab,st,_=cv2.connectedComponentsWithStats(led); led=(lab==1+st[1:,4].argmax()).astype(np.uint8)
# ---------- which pixels are rock (stone, lichen, rusty grass)
lu=img@[.299,.587,.114]; dist_=np.abs(lu-0); bl=img[...,2]-img[...,0]; lo=cv2.GaussianBlur(lu.astype(np.float32),(0,0),3)
rock=((lu<.36)|((bl<-.01)&(lu<.62))|((bl<.045)&(lu<.52)))&(led>0); rock=cv2.morphologyEx(rock.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3))); rock=cv2.morphologyEx(rock,cv2.MORPH_CLOSE,np.ones((9,9)))
n,lab,st,_=cv2.connectedComponentsWithStats(rock); rock=np.isin(lab,[i for i in range(1,n) if st[i,4]>260]).astype(np.uint8); hol=cv2.connectedComponentsWithStats(1-rock); rock|=np.isin(hol[1],[i for i in range(1,hol[0]) if hol[2][i,4]<500]).astype(np.uint8)
rock[(K==0)]=0; rock[1290:,1000+PAD:]=0; rock[880:,1200+PAD:2100+PAD]=0; _e=np.zeros((H,W),np.uint8); cv2.fillPoly(_e,[np.array(p,np.int32) for p in END],1); _e[:,PAD:PAD+W0]=1; rock&=_e; _o=cv2.morphologyEx(rock,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25,25))); rock=np.where((_xx<PAD-4)|(_xx>PAD+W0+3),_o,rock).astype(np.uint8); _n,_lb,_s,_=cv2.connectedComponentsWithStats(rock); rock=np.isin(_lb,[i for i in range(1,_n) if _s[i,4]>260]).astype(np.uint8)
A0=np.zeros((H,W),np.uint8); cv2.fillPoly(A0,[np.array([PAD,0])+np.array([(318,1285),(400,1235),(480,1205),(560,1185),(690,1155),(745,1180),(790,1260),(850,1400),(845,1440),(800,1470),(800,1530),(560,1530),(650,1400),(620,1310),(480,1250),(400,1265)],np.int32)],1)

# ---------- the broad shape of the ground
_lx,_lz=np.array(LIP,float).T; _x,_y,_z=pix2dir(_lx,_lz); LA=np.arctan2(_x,_y); LS=_z/np.hypot(_x,_y)
AZ=np.radians(np.arange(-180,180,.25)); inn=(AZ>LA[0])&(AZ<LA[-1])
_o=np.array([[-180,.35,5],[-140,.30,5],[-110,.02,5.5],[-80,-.12,6.2],[-55,-.20,6.5]]); _p=np.array([[55,-.02,10],[80,.10,9],[110,.22,7],[140,.33,5.5],[180,.35,5]])
sl=np.interp(AZ,np.concatenate([np.radians(_o[:,0]),LA,np.radians(_p[:,0])]),np.concatenate([_o[:,1],LS,_p[:,1]])); rough=g1(sl,6,mode='wrap'); w_=np.clip(np.minimum(AZ-LA[0],LA[-1]-AZ)/np.radians(1.5)+1,0,1); sl=np.where(inn,sl,sl*w_+rough*(1-w_))
_bx=np.array([-60,150,400,650,780,900,1000,1150,1320,1480,1600,1700,1850,2050,2250,2420,2600]); _bd=np.array([6.5,6.5,6.5,6.5,6.9,7.6,8.1,8.4,8.6,8.7,8.6,8.4,8.1,8.0,8.3,8.9,9.5]); _ba=G.ray(_bx,np.full(17,800.))[0]   # _bd: far enough that lying down he looks over the edge at the station
dl=g1(np.interp(AZ,np.concatenate([np.radians(_o[:,0]),_ba,np.radians(_p[:,0])]),np.concatenate([_o[:,2],_bd,_p[:,2]])),8,mode='wrap')
def rect(x0,x1,y0,y1):     # how far the level place reaches in every direction
    s_,c_=np.sin(AZ),np.cos(AZ); f=lambda v,a,b:np.where(np.abs(v)<1e-6,99,np.where(v>0,b,a)/np.where(np.abs(v)<1e-6,1,v)); return np.minimum(f(s_,x0,x1),f(c_,y0,y1))
r0=np.maximum(rect(-1.32,.82,-.68,1.06),rect(-.60,.40,-.68,1.30)); r0=g1(maximum_filter1d(r0,3,mode='wrap'),3,mode='wrap')
def base(az,r):
    i=lambda t:np.interp(az,AZ,t,period=2*np.pi); d,s_,q=i(dl),i(sl),i(r0); hl=EYE+d*s_; u=np.clip((r-q)/(d-q),0,1); inner=hl*np.where(hl<0,1-(1-u)**1.45,u**1.3)
    over=np.maximum(r-d,0); front=1-sm(np.radians(75),np.radians(110),np.abs(az)); fall=np.where(over>1.2,1.2*.25+1.2**2*.45+(over-1.2)*1.33,over*.25+over**2*.45); sink=.022*sm(1.08,1.30,r*np.cos(az))*sm(np.radians(40),np.radians(20),np.abs(az)); return inner-sink-fall*front+(1-front)*over*.45
def cast(az,s_,n=1400):    # where a ray (azimuth, slope dz per metre along the ground) meets the broad ground
    r=np.geomspace(.3,16,n); out=np.full(az.shape,np.nan); 
    for j in range(az.shape[0]):
        B=base(az[j][:,None],r[None]); h=EYE+s_[j][:,None]*r[None]-B; k=(h<0).argmax(1); ok=(h<0).any(1); k=np.maximum(k,1); a=h[np.arange(len(k)),k-1]; b=h[np.arange(len(k)),k]; f=np.clip(a/np.maximum(a-b,1e-9),0,1); out[j]=np.where(ok,r[k-1]+(r[k]-r[k-1])*f,np.nan)
    return out
# ---------- distance of every 4th pixel
Q=4; px_=np.arange(0,W+1,Q); py_=np.arange(480,H+1,Q); PX,PY=np.meshgrid(px_,py_); dx,dy,dz=pix2dir(PX,PY); hy=np.hypot(dx,dy); az=np.arctan2(dx,dy); slp=dz/hy
S=lambda a:mc(a.astype(np.float32),[np.clip(PY,0,H-1),np.clip(PX,0,W-1)],order=1)
rk=S(rock)>.5; le=S(led)>.5; a0=S(A0)>.5
Rg=cast(az,slp); bad=~np.isfinite(Rg)
Rg[bad]=np.interp(az[bad],AZ,dl)*1.02; tb=Rg/hy                                  # t: how many lens lengths
lD=np.log(S(D)); snowp=le&~rk; 
xe=S(EXT); grass=snowp&(xe<2)&~(cv2.dilate(rk.astype(np.uint8),np.ones((5,5)))>0)
def nconv(a,m,sg): return gf(np.where(m,a,0),sg)/np.maximum(gf(m.astype(float),sg),1e-6)
# net = seen nearness against the nearness of the broad ground; the slow part of the difference is the network's own bend and is dropped
E=lD+np.log(tb); slow=nconv(E,grass,46); slow_=nconv(E,grass,24); eps=E-slow_; ef=nconv(eps,grass,1.2); has=gf(grass.astype(float),1.2)>.02
near_,ix=edt(~has,return_indices=True)[0],edt(~has,return_indices=True)[1]; ef=np.where(has,ef,ef[ix[0],ix[1]]); ef=np.where(cv2.dilate(rk.astype(np.uint8),np.ones((3,3)))>0,np.minimum(gf(ef,4),.02),ef)
flatw=sm(0.0,.5,Rg-np.interp(az,AZ,r0)); ef=np.clip(ef,-.16,.16)*flatw*(1-sm(0,70,xe)); tS=tb*np.exp(-ef)
# rocks: nearer than the snow round them by what the network sees, taken from inside the outline
core=cv2.erode(rk.astype(np.uint8),np.ones((3,3)))>0; e2=E-slow; e2=np.where(core,e2,0); ed,ei=edt(~core,return_indices=True); er=gf(e2[ei[0],ei[1]],.8); er=np.clip(er,-.03,.45)
_far=S(cv2.distanceTransform(1-rock,cv2.DIST_L2,5)); _w=sm(2,20,_far); eR=np.maximum(er,ef+.010)*(1-_w)+(ef+.004)*_w; 
# every stone stands ON the snow: along its lower edge it touches, the rest of the stone moves with it (its own shape stays)
_rl=cv2.connectedComponents(rk.astype(np.uint8))[1]; _lowe=rk&~np.roll(rk,-1,0); _lowe[-1]=False; _gap=eR-ef; _fix=np.zeros_like(eR)
for i in range(1,_rl.max()+1):
    m_=_rl==i; j_,i_=np.nonzero(m_); b_=np.s_[max(j_.min()-12,0):j_.max()+13,max(i_.min()-12,0):i_.max()+13]; l_=(_lowe&m_)[b_].astype(float)
    if l_.sum()==0: continue
    # snow that lies on top of the stone (its lower edge with more stone further down) counts less than its foot
    foot=np.zeros_like(l_); js,is_=np.nonzero(l_); mb=m_[b_]
    for j,i2 in zip(js,is_): foot[j,i2]=1. if not mb[j+3:j+40,i2].any() else .06
    n_=0;d_=0
    for sg,w in((4,1.),(14,.03),(45,.001)): n_=n_+w*gf(np.where(l_>0,_gap[b_]*foot,0),sg); d_=d_+w*gf(foot,sg)
    _fix[b_]=np.where(cv2.dilate(mb.astype(np.uint8),np.ones((9,9)))>0,np.maximum(_fix[b_],n_/np.maximum(d_,1e-12)),_fix[b_])
eR=np.maximum(eR-_fix+.006,ef+.006); tR=tb*np.exp(-eR)
alpha=cv2.GaussianBlur(rock.astype(np.float32),(0,0),1.1)
# snow close to a stone belongs to it as well where it lies at the same distance (caps, banks), fading out
full=edt(1-rock); fade=np.clip(1-(full-4)/30,0,1); fade=fade*fade*(3-2*fade)*(1-sm(0,12,EXT)); lDf=np.log(D); ii=edt(1-cv2.erode(rock,np.ones((5,5))),return_indices=True)[1]; same=np.exp(-(np.maximum(np.abs(lDf-lDf[ii[0],ii[1]])-.02,0)/.05)**2)
alpha=np.maximum(np.clip((alpha-.25)/.5,0,1),fade*same); alpha*=np.clip(cv2.GaussianBlur(led.astype(np.float32),(0,0),.9)*2-.75,0,1); 
aA=np.zeros((H,W),np.float32); cap=np.zeros((H,W),np.uint8); cv2.fillPoly(cap,[np.array([PAD,0])+np.array([(300,1300),(400,1238),(520,1200),(700,1150),(780,1200),(870,1400),(830,1450),(800,1530),(380,1530),(300,1420)],np.int32)],1); _l=cv2.connectedComponents(rock)[1]; _u=np.unique(_l[1230:1440,PAD+680:PAD+740]); isA=np.isin(_l,_u[_u>0])
aA=np.where(cap>0,np.maximum(np.where(isA,1,0),np.where(edt(cap)>1,np.clip(edt(cap)/70,0,1),0)*same),0); aA=np.where(isA,np.maximum(alpha,0),aA*(cv2.GaussianBlur((1-rock).astype(np.float32),(0,0),1)))
right=np.zeros((H,W),bool); 
alphaN=np.where(cv2.dilate(((cap>0)|isA).astype(np.uint8),np.ones((61,61)))>0,0,alpha); alphaN[:1120]=alpha[:1120]
_h=cv2.connectedComponentsWithStats(1-rock,connectivity=4); _hol=np.isin(_h[1],[i for i in range(1,_h[0]) if _h[2][i,4]<14000]); solid=cv2.morphologyEx((rock|_hol).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5))); alphaN=np.where(cv2.dilate(((cap>0)|isA).astype(np.uint8),np.ones((61,61)))>0,alphaN,np.maximum(alphaN,np.clip((cv2.GaussianBlur(solid.astype(np.float32),(0,0),1.1)-.25)/.5,0,1)*(led>0)))
core=np.clip((cv2.GaussianBlur(solid.astype(np.float32),(0,0),1.1)-.25)/.5,0,1)*np.clip(cv2.GaussianBlur(led.astype(np.float32),(0,0),.9)*2-.75,0,1)   # stone alone, without the snow that lies against it

COPIES=[([(2450,720)],-86,1,1.15),([(230,1265)],-94,1,1.9),([(2430,600)],-104,0,1.05),([(250,1000)],-128,1,1.45),([(2560,1080)],-92,0,1.3),([(2450,720)],81,1,1.3),([(2560,1080)],19,0,1.55),([(2430,600)],98,1,1.4),([(2450,720)],62,0,1.5),([(1080,905)],74,1,1.0),
  ([(230,1265)],-178,0,1.7),([(2560,1080)],128,1,1.5),([(250,1000)],152,1,1.75),([(1080,905)],-139,0,1.2),([(2430,600)],171,0,1.5)]   # the last five stand behind him
light=lambda im,py,px:tone.inverse(np.clip(im/(1-.35*((px/W0-.5)**2+(py/H-.5)**2))[...,None],0,1).astype(np.float32))
def main(step):
  yy,xx=np.mgrid[0:H,0:W].astype(np.float32); _y0,_x0=np.mgrid[0:H,0:W0].astype(np.float32); Limg=wide(np.log(np.maximum(light(np.clip(np.exp(C0)-4,0,255)[...,::-1]/255.,_y0,_x0),1e-4)).astype(np.float32))
  if step=='net':
    P=lambda t:(dx*t,dy*t,EYE+dz*t); xs,ys,zs=P(tS); xr,yr,zr=P(tR)
    for n,(u,v) in dict(A=(830,1400),B=(335,1090),K2=(200,1240),K3=(200,1288),C2=(840,1115),G=(2250,980),J=(2600,1160)).items(): print(n,[round(float(mc(a,[[(v-480)/Q],[(u+PAD)/Q]],order=1)[0]),2) for a in P(tR)])
    # snow net: rings round him, fine in front
    fr=np.radians(np.arange(-46,46.01,.2)); bk=np.radians(np.arange(47,314,1.)); na_=np.concatenate([fr,bk]); nr_=np.concatenate([[0.],np.geomspace(.10,15.5,330)]); A,R=np.meshgrid(na_,nr_); A_=(A+np.pi)%(2*np.pi)-np.pi; Z=base(A_,R)
    # height differences found in the picture, put back on the broad ground
    m=le&(PY<=H)&np.isfinite(tS); rr=np.hypot(xs,ys)[m]; aa=np.arctan2(xs,ys)[m]; dh=(zs-base(np.arctan2(xs,ys),np.hypot(xs,ys)))[m]
    from scipy.interpolate import griddata
    f=griddata((aa*2,np.log(rr)),dh,(A_*2,np.log(np.maximum(R,.05))),method='linear'); f=np.where(np.isfinite(f),f,0); wgt=gf((np.abs(A_)<np.radians(38)).astype(float),(0,5))*sm(.95,1.25,R); f=gf(f,(.7,.7))*wgt
    flat=1-sm(0,.35,R-np.interp(A_,AZ,r0,period=2*np.pi)); lim=.010*flat+.25*(1-flat); Z=Z+np.clip(f,-lim,lim)
    R_=np.random.default_rng(5); X,Y=R*np.sin(A),R*np.cos(A)
    def bumps(lam,sd,n=1024,S_=34.):
        q=np.random.default_rng(sd); k=np.hypot(*np.meshgrid(np.fft.fftfreq(n,S_/n),np.fft.fftfreq(n,S_/n)))*lam; z=np.real(np.fft.ifft2(np.fft.fft2(q.standard_normal((n,n)))*np.exp(-(np.log(np.maximum(k,1e-6))/.55)**2))); z/=z.std(); return mc(z,[(Y+17)/S_*n,(X+17)/S_*n],order=1,mode='wrap')
    side=1-wgt*(R>1.2); far=sm(1.4,2.6,R); Z+=side*far*(.05*bumps(1.5,1)+.02*bumps(.5,2)); Z+=.004*np.clip(bumps(.22,3),-2,2)*flat
    import os
    if os.path.exists('../legs/snowpress.png'):
        q=(cv2.imread('../legs/snowpress.png',0).astype(np.float32)-128)*.0005; q=gf(q,2); Z+=.6*mc(q,[(1-Y)/2*q.shape[0]-.5,(X+1)/2*q.shape[1]-.5],order=1,cval=0); print('pressed with out/legs/snowpress.png')
    lip_=Z[:,:]; Z[0]=Z[1].mean()
    # under every stone and the snow that belongs to it the net stays behind, so that it never cuts through
    aM=cv2.dilate(np.maximum(alphaN,aA),np.ones((9,9)))[np.clip(py_,0,H-1)][:,np.clip(px_,0,W-1)]; tr_=np.where(S(cap)>.5,np.minimum(tR,tS*.985),tR); low_=np.zeros_like(Z); Z0_=Z.copy()
    for _ in range(6):
        d_=Y*CP-(Z-EYE)*SP; f_=d_>.2; u_=np.where(f_,X/np.where(f_,d_,1)*F+W/2,-9); v_=np.where(f_,H/2-(Y*SP+(Z-EYE)*CP)/np.where(f_,d_,1)*F,-9); in_=f_&(u_>2)&(u_<W-3)&(v_>484)&(v_<H-2); g_=[(v_-480)/Q,u_/Q]
        al_=np.where(in_,mc(aM,g_,order=1,mode='nearest'),0); want=mc(tr_,g_,order=1,mode='nearest')*1.010+.006; miss=np.where(al_>.02,np.clip(want-d_,0,.4),0); print('net in front of stone:',int((miss>.002).sum()),round(float(miss.max()),3)); Z=Z-np.minimum(miss*np.abs(Z-EYE)/np.maximum(R,.3)*1.15,.12)*np.clip(al_*4,0,1)
    # the hollow under a stone that runs out of the picture goes on beyond the picture's edge and fades; cut off there it left a fold in the snow (azimuth 41)
    dip=Z0_-Z; dg=np.degrees(A_)
    ex=np.zeros_like(Z)
    for j in range(len(Z)):
        c_=np.nonzero(in_[j,:len(fr)])[0]
        if len(c_)<9: continue
        for e_,s_ in((c_[-1]-1,1),(c_[0]+1,-1)):
            v=dip[j,max(e_-2,0):e_+3].max(); q=(dg[j]-dg[j,e_])*s_; k=(q>-3)&(q<18); ex[j,k]=np.maximum(ex[j,k],v*np.exp(-(np.maximum(q[k],0)/6.)**2))
    Z=Z0_-np.maximum(dip,gf(ex,(7,1.5)))
    # shade that the loose rocks beside and behind him throw on the snow
    np.savez('tmp/net.npz',z=Z.astype(np.float32),az=na_.astype(np.float32),r=nr_.astype(np.float32),nf=len(fr)); print('net',Z.shape)
    q=(R<1.45)&(np.abs(X)<2); print('level part',Z[(Y>-.6)&(Y<1)&(X>-1.25)&(X<.75)&(R>0)].min(),Z[(Y>-.6)&(Y<1)&(X>-1.25)&(X<.75)].max(),'| legs of the rifle',Z[(Y>1)&(Y<1.4)&(X>-.55)&(X<.35)].min(),Z[(Y>1)&(Y<1.4)&(X>-.55)&(X<.35)].max())
    # what he sees lying down
    from scipy.interpolate import RegularGridInterpolator as RI
    I=RI((nr_,na_[:len(fr)]),Z[:,:len(fr)],bounds_error=False,fill_value=None)
    for a_ in(-14,-11,-8,-5,-2,1,4,7,9):
        t=np.linspace(.3,7,300); x_=.03+t*np.sin(np.radians(a_)); y_=.63+t*np.cos(np.radians(a_)); h_=I(np.stack([np.hypot(x_,y_),np.arctan2(x_,y_)],1)); s_=(h_-.22)/t; k=s_.argmax(); print('lying, azimuth',a_,'free above',round(float(np.degrees(np.arctan(s_[k]))),1),'deg, limit at',round(float(t[k]),2),'m')
    # rock relief: one mesh in picture space
    def patch(al,t):
        a_=cv2.dilate(al,np.ones((5,5)))[np.clip(py_,0,H-1)][:,np.clip(px_,0,W-1)]>.01; h_,w_=a_.shape; q=a_[:-1,:-1]|a_[1:,:-1]|a_[:-1,1:]|a_[1:,1:]; j,i=np.nonzero(q); k=j*w_+i; I=np.concatenate([np.stack([k,k+w_,k+w_+1],1),np.stack([k,k+w_+1,k+1],1)]); u,inv=np.unique(I,return_inverse=True)
        P=np.stack([dx*t,dy*t,EYE+dz*t],-1).reshape(-1,3)[u]; uv_=np.stack([PX/W,(PY-480)/(H-480)],-1).reshape(-1,2)[u]; return P.astype(np.float32),uv_.astype(np.float32),inv.reshape(-1,3).astype(np.uint32)
    o={}
    for n,al,t in(('rocks',alphaN,tR),('front',aA,np.where(S(cap)>.5,np.minimum(tR,tS*.985),tR))):
        p_,u_,i_=patch(al,t); o[n+'/p'],o[n+'/uv'],o[n+'/i']=p_,u_,i_; print(n,len(p_),'points',len(i_),'triangles')
    # the same stones once more where the picture ends: turned round him, some mirrored, set down on the ground there
    P_,U_,I_=o['rocks/p'],o['rocks/uv'],o['rocks/i']; add=[]; grp=cv2.connectedComponents((cv2.dilate(rock,np.ones((25,25)))>0).astype(np.uint8))[1]; fr_=lambda x,y:base(np.arctan2(x,y),np.hypot(x,y))
    def group(px,py): return grp[int(py),int(px+PAD)]
    for pts,turn,mir,far_ in COPIES:
        ids_=[group(*p) for p in pts]; assert all(ids_),pts; reach=cv2.dilate(np.isin(grp,ids_).astype(np.uint8),np.ones((31,31)))>0; u_=(U_[:,0]*W).round().astype(int).clip(0,W-1); v_=(U_[:,1]*(H-480)+480).round().astype(int).clip(0,H-1); k=reach[v_,u_]
        t_=I_[k[I_].all(1)]; ids,inv=np.unique(t_,return_inverse=True); q=P_[ids].astype(float).copy(); uu=U_[ids]; t_=inv.reshape(-1,3).astype(np.uint32); up=q[:,2]-fr_(q[:,0],q[:,1])      # height above the snow stays the same, so the bank round the stone lies on the snow there too
        if mir: q[:,0]*=-1; t_=t_[:,::-1]
        an=np.radians(turn); x_=(q[:,0]*np.cos(an)+q[:,1]*np.sin(an))*far_; y_=(-q[:,0]*np.sin(an)+q[:,1]*np.cos(an))*far_; q=np.stack([x_,y_,fr_(x_,y_)+up*far_],1)
        rad=np.hypot(x_,y_); azi=np.arctan2(x_,y_); print('copy at azimuth',round(float(np.degrees(np.median(azi)))),'distance',round(float(np.median(rad)),1),'height',round(float(np.quantile(up,.98)*far_),2)); add.append((q.astype(np.float32),uu,t_))
    b_=0; Pp=[];Uu=[];Ii=[]
    for q,uu,t_ in add: Pp.append(q);Uu.append(uu);Ii.append(t_+b_);b_+=len(q)
    o['copies/p'],o['copies/uv'],o['copies/i']=np.concatenate(Pp),np.concatenate(Uu),np.concatenate(Ii); print('copies',len(o['copies/i']),'triangles')
    np.savez('tmp/relief.npz',**o)
    # their picture: stone colour spread outwards so that no snow edge shines through; alpha of both
    np.save('tmp/R.npy',np.dstack([Limg[480:],alphaN[480:],aA[480:],np.where(isA,0,core)[480:],np.where(isA,core,0)[480:]]).astype(np.float32))
  if step=='snow':        # the picture of the snow alone: stones taken out, sewn over with snow from the same distance
    st=(cv2.dilate(rock,cv2.getStructuringElement(2,(41,41)))>0)|(cap>0)|(cv2.dilate(isA.astype(np.uint8),np.ones((41,41)))>0); st=st|(cv2.erode(led,np.ones((7,7)))==0); st[:490]=True
    # everything in the map azimuth/elevation of his eye
    f=32.; A0_,A1_,E0_,E1_=-46,46,-62,-2; w_,h_=int((A1_-A0_)*f),int((E1_-E0_)*f); a_=np.radians(A0_+(np.arange(w_)+.5)/f); e_=np.radians(E1_-(np.arange(h_)+.5)/f); aa,ee=np.meshgrid(a_,e_); u_,v_=dir2pix(np.sin(aa)*np.cos(ee),np.cos(aa)*np.cos(ee),np.sin(ee)); u_=u_.astype(np.float32); v_=v_.astype(np.float32)
    T=cv2.remap(Limg,u_,v_,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); ins=(u_>PAD+3)&(u_<PAD+W0-4)&(v_>483)&(v_<H-4); sn=ins&(cv2.remap(st.astype(np.float32),u_,v_,cv2.INTER_LINEAR)<.01)
    np.savez('tmp/front0.npz',T=T,sn=sn); print('front',T.shape,sn.mean())
    fill=~sn; lo,res=split(T,sn); oy,ox,o=sew(res,sn,fill,block=230,step=120,rows=40,seed=11,tries=500,keep=edt(sn)>26); np.savez('tmp/front1.npz',lo=lo,res=res,oy=oy,ox=ox,o=o,sn=sn)
  if step=='snow2':
    z=np.load('tmp/front1.npz'); out=join(z['res'],z['oy'],z['ox'],z['o'],~z['sn'],z['sn'])+z['lo']; np.save('tmp/S_front.npy',out.astype(np.float32)); show(out,'tmp/r2/S_front.jpg')
  if step in('left','right'):
    F_=np.load('tmp/S_front.npy'); sn=np.load('tmp/front0.npz')['sn']; f=22.; q=lambda a,i=cv2.INTER_AREA:cv2.resize(a,(int(92*f),int(60*f)),interpolation=i); Fs,ss=q(F_),q(sn.astype(np.float32))>.98
    # canvas: 92 degrees of example and 138 to fill, overlapping by 4 at the picture's edge; elevation -62..+22
    top=int(24*f); wf=int(138*f); hh=Fs.shape[0]+top; W2=Fs.shape[1]+wf; T=np.zeros((hh,W2,3),np.float32); kn=np.zeros((hh,W2),bool); x0=wf if step=='left' else 0; T[top:,x0:x0+Fs.shape[1]]=Fs; kn[top:,x0:x0+Fs.shape[1]]=True; good=kn.copy(); good[top:top+int(9*f)]=False
    good[:, x0+(0 if step=='left' else 0):]=good[:, x0:]; T[:top]=T[top:top+1] ; lo,res=split(T,good); need=~kn; need[:top]=True; good2=good
    # high above the picture only smooth snow: pieces come from the upper rows
    oy,ox,o=sew(res,good2,need,block=200,step=105,rows=36,seed=5 if step=='left' else 6,tries=350,keep=edt(kn)>30); out=join(res,oy,ox,o,need,good2)+lo
    k=int(4*f); cut=out[:,:wf+k] if step=='left' else out[:,Fs.shape[1]-k:]; np.save(f'tmp/S_{step}.npy',cut.astype(np.float32)); show(cut,f'tmp/r2/S_{step}.jpg'); print(step,cut.shape)
def split(T,ok):
    q=8; h,w=ok.shape; sz=(max(w//q,1),max(h//q,1)); a=cv2.resize(ok.astype(np.float32),sz,interpolation=cv2.INTER_AREA); f=cv2.resize(T*ok[...,None],sz,interpolation=cv2.INTER_AREA); n=0;e=0
    for s_,w0 in((9,1),(30,.004),(120,.0001)): n=n+w0*np.dstack([gf(f[...,i],s_) for i in range(3)]); e=e+w0*gf(a,s_)
    lo=cv2.resize((n/np.maximum(e,1e-12)[...,None]).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC); 
    # far from anything known the tone settles at the ring average
    d=cv2.distanceTransform((1-ok.astype(np.uint8)),cv2.DIST_L2,5); m=(T*ok[...,None]).sum((0,1))/max(ok.sum(),1); k=np.clip(d/900,0,1)[...,None]; return (lo*(1-k)+m*k).astype(np.float32),(T-lo*(1-k)-m*k).astype(np.float32)
def join(res,oy,ox,o,need,good):
    "removes the joints: solved at a quarter of the size, the fine structure stays"
    q=4; h,w=need.shape; H4,W4=h//q,w//q; ex=o.copy(); gx=np.zeros_like(o); 
    # slopes at full size from where the pieces came, averaged to the small grid
    def step_(dy,dx):
        b2=np.clip(oy+dy,0,h-1);a2=np.clip(ox+dx,0,w-1); g=res[b2,a2]-res[oy,ox]; ok=(good[b2,a2]&good[oy,ox]); g[~ok]=0; return g
    GX,GY=step_(0,1),step_(1,0); s=lambda a:cv2.resize(a[:H4*q,:W4*q],(W4,H4),interpolation=cv2.INTER_AREA); X4,Y4,O4=s(GX)*q,s(GY)*q,s(o); n4=cv2.resize(need[:H4*q,:W4*q].astype(np.float32),(W4,H4),interpolation=cv2.INTER_AREA)>.02
    import scipy.sparse as SP_,scipy.sparse.linalg as SL
    idx=-np.ones((H4,W4),int); idx[n4]=np.arange(n4.sum()); Y_,X_=np.nonzero(n4); n=len(Y_); di=np.full(n,2e-3); B=2e-3*0*O4[n4]; r=[];c=[];v=[]
    gxm=np.zeros_like(X4); gxm[:,:-1]=.5*(X4[:,:-1]+X4[:,1:]); gym=np.zeros_like(Y4); gym[:-1]=.5*(Y4[:-1]+Y4[1:])
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
        y2,x2=Y_+dy,X_+dx; I=(y2>=0)&(y2<H4)&(x2>=0)&(x2<W4); k=np.nonzero(I)[0]; y2,x2=y2[k],x2[k]; g=(gxm[Y_[k],X_[k]] if dx==1 else -gxm[y2,x2] if dx==-1 else gym[Y_[k],X_[k]] if dy==1 else -gym[y2,x2]); di[k]+=1; B[k]-=g; j=idx[y2,x2]; e=j>=0; r.append(k[e]);c.append(j[e]);v.append(-np.ones(e.sum())); e=~e; B[k[e]]+=O4[y2[e],x2[e]]
    A=SP_.csc_matrix((np.concatenate(v+[di]),(np.concatenate(r+[np.arange(n)]),np.concatenate(c+[np.arange(n)]))),(n,n)); lu=SL.splu(A,permc_spec='MMD_AT_PLUS_A',options=dict(SymmetricMode=True),diag_pivot_thresh=0.); N4=O4.copy()
    for i in range(3): N4[...,i][n4]=lu.solve(B[:,i])
    d=cv2.resize(N4-O4,(w,h),interpolation=cv2.INTER_CUBIC); return o+d
def show(L_,f): cv2.imwrite(f,(tone.forward(np.exp(L_[::2,::2]))*255).clip(0,255).astype(np.uint8)[...,::-1],[1,88])
if __name__=='__main__':
    for a in sys.argv[1:]: main(a)
