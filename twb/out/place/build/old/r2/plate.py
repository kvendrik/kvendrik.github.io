# the ledge of the storyboard without hands, legs and rifle: the storyboard pictures share one background to half a pixel, so what one hides another shows.
# -> tmp/fg.png (2720x1530, display colours), tmp/fg_known.png (0 = still hidden everywhere, filled from snow of the same distance)
import cv2,numpy as np,sys
sys.path.insert(0,'build')
from scipy.ndimage import gaussian_filter as gf
R='../../ref/'; W,H=2720,1530
poly=lambda *P:np.concatenate([[]]) if not P else P
def mask(L,grow=0):
    m=np.zeros((H,W),np.uint8)
    for p in L: cv2.fillPoly(m,[np.array(p,np.int32)],255)
    return m
hid1=[[(1395,870),(1380,960),(1470,1070),(1560,1100),(1410,1165),(1330,1290),(1275,1390),(1220,1350),(1150,1365),(1100,1420),(1075,1530),(2720,1530),(2720,1380),(2640,1310),(2490,1240),(2370,1130),(2200,1065),(2130,1020),(2050,890),(2020,770),(1860,660),(1720,570),(1720,470),(1540,470),(1460,560),(1395,570),(1330,600),(1330,680),(1430,740),(1440,800),(1530,800),(1460,848)]]
ok1=255-mask(hid1)
ok5=mask([[(1745,480),(2720,480),(2720,1240),(2600,1210),(2420,1110),(2320,1050),(2260,890),(2060,820),(1900,825),(1790,870),(1785,930),(1755,985),(1750,880),(1735,810),(1610,775),(1610,640)],[(1640,1110),(1790,1075),(1790,1105),(1715,1150),(1690,1150)],[(1835,1205),(1875,1160),(1890,1220),(1950,1250),(2040,1240),(2110,1290),(2190,1390),(2220,1420),(2200,1415),(2060,1335),(1930,1262),(1870,1245)],[(1235,1345),(1330,1275),(1385,1375),(1510,1415),(1550,1530),(1200,1530),(1210,1440)]])
ok4=mask([[(1610,640),(2720,520),(2720,1530),(2640,1450),(2630,1160),(2560,1125),(2400,1090),(2350,1010),(2345,930),(2190,890),(2125,800),(2020,815),(1940,830),(1800,765),(1725,765),(1700,860),(1620,800),(1480,785),(1430,800),(1330,810)],[(1300,1190),(1410,1170),(1510,1230),(1455,1290),(1405,1400),(1390,1530),(1335,1530),(1335,1400),(1250,1310),(1180,1290),(1070,1200)]])
ok3=mask([[(2080,650),(2720,560),(2720,1470),(2640,1440),(2420,1260),(2360,1180),(2350,1060),(2200,870),(2000,780),(1910,700),(2050,665)],[(1270,740),(1400,770),(1450,800),(1455,840),(1380,830),(1270,850)],[(1430,1490),(1570,1425),(1690,1420),(1650,1530),(1410,1530)],[(840,1260),(960,1240),(980,1380),(880,1340)]])
okh=mask([[(1900,770),(2000,700),(2720,500),(2720,1530),(2290,1530),(2270,1440),(2200,1390),(2150,1295),(2240,1280),(2350,1210),(2385,1080),(2330,975),(2200,945),(2000,890),(1990,830)],[(1225,1455),(1300,1450),(1345,1400),(1515,1400),(1640,1380),(1630,1440),(1690,1530),(1190,1530)]])
L=lambda n:np.log(cv2.imread(R+n+'.jpg').astype(np.float32)+4)
C=L('open1-smoke'); K=(ok1>0).astype(np.float32)
for n,ok in(('open5-round',ok5),('open4-suppressor',ok4),('open3-unfold',ok3),('hide',okh)):
    S=L(n); o=(ok>0).astype(np.float32); both=(cv2.erode(K,np.ones((9,9)))*cv2.erode(o,np.ones((9,9)))); D=np.clip(C-S,-.4,.4)*(np.abs(C-S).max(-1)<.5)[...,None]*both[...,None]; both=both*(np.abs(C-S).max(-1)<.5)
    num=0;den=0; q=8; ds=lambda a:cv2.resize(a.astype(np.float32),(W//q,H//q),interpolation=cv2.INTER_AREA); D_,b_=ds(D),ds(both)
    for s,w in((45,.3),(140,.02),(400,.0004)): num=num+w*np.dstack([gf(D_[...,i],s/q) for i in range(3)]);den=den+w*gf(b_,s/q)
    S=S+cv2.resize((num/np.maximum(den,1e-9)[...,None]).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
    w=np.clip(cv2.distanceTransform((K>0).astype(np.uint8),cv2.DIST_L2,5)/22,0,1); w=w*w*(3-2*w); w=np.where(o>0,w,1)*(K>0); new=np.clip(K+o,0,1)
    C=np.where((new>0)[...,None],C*w[...,None]+S*(1-w[...,None]),C); K=new
    print(n,'still hidden',int((K[700:]==0).sum()),'pixels')
# ---------- what is hidden in every picture is snow: soft tones carried over from the edges, fine structure sewn together from snow at the same distance
from quilt import sew,solve
B=np.exp(C)-4; l=B@[.114,.587,.299]; rocky=(l<88)|((B[...,2]-B[...,0])>-6)&(l<150); rocky=cv2.morphologyEx(rocky.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3))); big=cv2.dilate(rocky,np.ones((13,13)))
for x_,y_,r_ in((1420,1350,95),(2112,1293,16),(1335,1288,18),(1100,1400,60),(1640,1400,20),(1600,800,24)): cv2.circle(K,(x_,y_),r_,0,-1)
y0,y1,x0,x1=740,1530,820,2720; sl=np.s_[y0:y1,x0:x1]; c=C[sl].copy(); k=K[sl]; yy=np.arange(y0,y1)[:,None]; hole=(k==0)&(yy>786); st=(yy<835)&(np.arange(x0,x1)[None]<1500); ok=(k>0)&(big[sl]==0)&(yy>800)&~((np.arange(x0,x1)[None]>2300)&(np.arange(x0,x1)[None]<2600)&(yy>1230)&(yy<1500)); keep=((big[sl]>0)&(k>0))|(st&(k>0))
# soft tones across the hole, then the fine structure on top
q=8; h_,w_=hole.shape; a_=cv2.resize(ok.astype(np.float32),(w_//q,h_//q),interpolation=cv2.INTER_AREA); f_=cv2.resize(c*ok[...,None],(w_//q,h_//q),interpolation=cv2.INTER_AREA); n=0;e=0
for s_,w in((20,1),(60,.01),(200,.0003)): n=n+w*np.dstack([gf(f_[...,i],s_/q) for i in range(3)]); e=e+w*gf(a_,s_/q)
lo=cv2.resize((n/np.maximum(e,1e-9)[...,None]).astype(np.float32),(w_,h_),interpolation=cv2.INTER_CUBIC); res=c-lo; fill=(k==0)&(yy>780)
oy,ox,o=sew(res,ok,fill,keep=keep&~fill,block=190,step=100,rows=60,seed=3); moved=(oy!=np.mgrid[0:h_,0:w_][0])|(ox!=np.mgrid[0:h_,0:w_][1]); area=cv2.dilate((moved|fill).astype(np.uint8),np.ones((5,5)))>0; area&=~(keep&~fill)
c=solve(res,oy,ox,np.where(fill[...,None],o,res),area,k>0)+lo; C[sl]=np.where(area[...,None],c,C[sl])
np.save('tmp/fg_log.npy',C.astype(np.float32)); cv2.imwrite('tmp/fg_known.png',(K*255).astype(np.uint8)); v=np.exp(C)-4; cv2.imwrite('tmp/fg.png',v.clip(0,255).astype(np.uint8)); cv2.imwrite('tmp/r2/fg0.jpg',v.clip(0,255).astype(np.uint8)[450:],[1,90])
