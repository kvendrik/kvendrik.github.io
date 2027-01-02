"""what the men carry on the chest: A = panel with pouches (Garrow and the hooded guard), B = magazines and belt (guards); straps are ribbons of their own"""
from pieces import *;import pickle,sys
from scipy.interpolate import PchipInterpolator as PI
lum=lambda c:c.C@np.array([.3,.59,.11]);big=lambda m,n:cv2.dilate(m.astype(np.uint8),np.ones((n,n)))>0
class FMirror(View):
    """a front or back picture turned over left to right"""
    def __init__(s,v):
        s.__dict__.update(v.__dict__);s.R=v.R.copy();s.R[0]*=-1;s.N=v.N*np.array([-1,1,1],np.float32);s.ok=v.ok.copy()
def tz(T,x,y,back=False,d=5):
    j=int(np.abs(T.y-y).argmin());P=T.P[j]+T.N[j]*np.clip(cv2.GaussianBlur(T.D.astype(np.float32),(0,0),12)[j],-4,8)[:,None];m=(T.N[j,:,2]<0) if back else (T.N[j,:,2]>0);q=P[m];o=np.argsort(q[:,0]);return float(np.interp(x,q[o,0],q[o,2]))+(-d if back else d)
def ribbon(pts,step=.72):
    """pts: (X,row,Z,normal,half width) along the strap: up the back, over the shoulder, down the front"""
    P=np.array([(p[0],-p[1],p[2]) for p in pts],float);n=nrm(np.array([p[3] for p in pts],float));w=np.array([p[4] for p in pts],float);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];q=np.linspace(0,s[-1],int(s[-1]/step)+1)
    C=PI(s,P)(q);C=np.stack([cv2.GaussianBlur(C[:,i:i+1].astype(np.float32),(0,0),6,borderType=cv2.BORDER_REPLICATE)[:,0] for i in range(3)],-1);n=nrm(PI(s,n)(q));h=PI(s,w)(q);t=nrm(np.gradient(C,axis=0));a=nrm(np.cross(n,t));k=int(2*w.max()/step)//4*4;u=np.linspace(-1,1,k);return Chart.grid(C[:,None]+a[:,None]*(h[:,None]*u[None])[...,None])
F,Bk,Up=(0,.12,1),(0,.12,-1),(0,1,0)
def gear(V,T):
    O={};lit=lambda v,g=1.:(setattr(v,'lit',np.clip(v.im*g,0,1)),v)[1]
    # A: panel
    f=inside(V['tf'],[RIGF2],.62);b=inside(V['tb'],RIGB2,.62);r=inside(V['tr'],[RIGS2],.62);l=Mirror(r)
    c=piece(RIGBAND,.72,{391:2.6,420:3.4,532:3.4,543:2.8});sd=lambda P,N:sm((abs(N[...,0])-.80)/.1);c.look([(f,1),(b,1),(r,.5,sd),(l,.5,sd)],power=1.5);c.folds(L=45,lim=16)
    m=(c.wc>.06).astype(np.uint8);m=cv2.morphologyEx(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((13,13))),cv2.MORPH_OPEN,np.ones((9,9)));c.phi=cv2.GaussianBlur(m.astype(np.float32),(0,0),2.5)-.5;finish(c,None,hp=30,er=3);c.C=np.where((c.seen<.5)[...,None],pyrfill(c.C*c.seen[...,None],c.seen),c.C).astype(np.float32);O['rigA']=c
    # shoulder straps, his left one; the right one is its mirror
    def shoulder(xs,hw,views,name):
        bk=[(x,y,tz(T,x,y,True),Bk,w) for x,y,w in xs[0]];up=[(x,y,z,Up,w) for x,y,z,w in xs[1]];fr=[(x,y,tz(T,x,y),F,w) for x,y,w in xs[2]];c=ribbon(bk+up+fr);c.look(views,power=1.);c.folds(L=16,lim=3);h=(c.wc<.08)|(lum(c)>.60);return c,big(h,5)
    fr=copy(V['tf']);fr.erase([[(355,225),(385,225),(385,240),(376,268),(371,284),(355,290),(340,296),(330,300),(330,225)]]);sr=lit(copy(V['tr']));m=np.zeros(sr.a.shape,np.uint8);cv2.fillPoly(m,[np.array(STRS2,np.int32)],1);sr.ok=m.astype(np.float32);sl=Mirror(sr);lit(fr)
    O['strapA']=shoulder(([(84,300,15),(92,272,18),(98,256,18)],[(101,241,-6,18),(102,241,8,18)],[(101,254,18),(97,272,18.5),(91,296,19),(87,325,19),(84,345,18),(82,356,15),(79,375,13.5),(77,404,13)]),19,[(fr,1.),(sl,.8,lambda P,N:N[...,1]>.35)],'A')
    fg0=lit(copy(V['gf']));fg=copy(V['gf']);fg.erase([[(255,170),(276,170),(272,200),(275,232),(273,250),(262,250),(255,215)],[(255,257),(302,257),(302,274),(255,274)]]);lit(fg);sg=copy(V['gl']);m=np.zeros(sg.a.shape,np.uint8);cv2.fillPoly(m,[np.array([(128,268),(133,240),(150,212),(172,190),(195,180),(215,181),(235,195),(256,225),(256,245),(235,215),(212,195),(192,193),(172,205),(155,228),(147,255),(145,275)],np.int32)],1);sg.ok=m.astype(np.float32);lit(sg)
    y=lambda g:float(g2t(g));x=lambda v:(v-208)*K
    O['strapB']=shoulder(([(88,275,20),(96,258,22)],[(101,241,-6,24),(102,241,8,25)],[(103,254,26),(x(285),y(205),26),(x(284),y(225),26),(x(281),y(245),25),(x(279),y(258),24),(x(271),y(272),16),(x(268),y(285),13.5),(x(269),y(305),14),(x(268),y(322),13),(x(268),y(338),13)]),26,[(fg,1.),(sg,.8,lambda P,N:N[...,1]>.35)],'B')
    # yoke on the back and the straps below it: one chart on the back of the coat
    gb=lit(copy(V['gb']));st={k:v for k,v in TORSO.items() if k<=550};c=piece(grow(st,6),.72,{232:2.,300:2.2,400:2.5,550:2.55});c0=198
    poly=[[(107,196),(118,186),(140,177),(147,180),(168,199),(228,199),(249,180),(256,177),(277,187),(288,196),(276,205),(260,227),(248,235),(215,236),(180,236),(150,235),(138,222),(124,204)],[(146,230),(164,230),(152,280),(139,360),(131,398),(117,392),(127,340),(136,280)],[(233,230),(250,230),(260,280),(270,340),(280,390),(267,402),(260,370),(247,290)],[(98,370),(124,392),(131,412),(124,412),(98,384)],[(301,370),(276,392),(266,412),(272,412),(301,386)]]
    X=c0-c.P[...,0]/K;Yg=998-(1300+c.P[...,1])/K;d=coarse(lambda a,b:polydist(poly,a,b),X,Yg);c.phi=np.where(c.P[...,2]<-6,d,np.where(c.P[...,2]<10,d-(c.P[...,2]+6)*.6,-9)).astype(np.float32);c.look([(gb,1.)],power=.6);c.folds(L=16,lim=4);c.wc=np.where(c.phi>0,c.wc,0);O['yoke']=(c,big((c.wc<.08)|(c.phi<1)|(lum(c)>.60),3))
    # B: pouches with magazines, belt with two boxes
    s=View('g_scarf','front',175,['g_scarf_0'],True);t={y(g):(-a*K,a*K,z0,z1) for g,(a,z0,z1) in {312:(92,-70,142),324:(98,-70,150),340:(101,-70,163),352:(103,-70,171),362:(104,-70,175),400:(105,-70,176),432:(105,-70,174),442:(102,-70,166)}.items()}
    c=piece(t,.72,3.0);sg=copy(V['gl']);m=np.zeros(sg.a.shape,np.uint8);cv2.fillPoly(m,[np.array([(100,336),(150,350),(164,362),(164,432),(100,430)],np.int32)],1);sg.ok=m.astype(np.float32);lit(sg);c.look([(lit(s),1.),(sg,1.,lambda P,N:sm((N[...,0]-.8)/.1))],power=.8);c.folds(L=40,lim=12);X=c.P[...,0]/K+175;Yg=998-(1300+c.P[...,1])/K
    poly=[[(70,372),(82,356),(112,352),(112,333),(121,330),(125,338),(129,338),(131,330),(165,326),(169,335),(176,335),(178,331),(188,326),(193,322),(196,330),(217,328),(220,347),(250,352),(272,360),(276,392),(278,436),(264,441),(230,441),(220,444),(180,443),(170,446),(135,445),(125,440),(95,438),(76,434),(69,420)]]
    d=coarse(lambda a,b:polydist(poly,a,b),X,Yg);sz=np.interp(-c.P[...,1],[y(350),y(360),y(435),y(442)],[-1,3,3,-1]);c.phi=np.where(c.N[...,2]>.25,d,np.minimum(np.where(c.P[...,2]>52,8,(c.P[...,2]-44)),sz*3)).astype(np.float32)
    sc=(X<118)&(Yg<405)|((X<105)&(Yg<440)&(X>60));c.wc=np.where(sc,0,c.wc);O['rigB']=(c,(X,Yg))
    t={y(g):(-a*K,a*K,z0,z1) for g,(a,z0,z1) in {437:(104,-81,150),447:(108,-81,152),470:(111,-80,154),484:(112,-80,155),500:(113,-80,156),508:(112,-79,155)}.items()};c=piece(t,.72,2.7);gb2=copy(V['gb']);gb2.im,gb2.ok,gb2.N=(np.roll(A,37,0) for A in(gb2.im,gb2.ok,gb2.N));lit(gb2)
    back=lambda P,N:1.;c.look([(s,1.),(gb2,1.)],power=.8);c.folds(L=30,lim=8);X=c.P[...,0]/K+175;Xb=198-c.P[...,0]/K;Yg=998-(1300+c.P[...,1])/K
    pf=[[(55,443),(92,447),(120,452),(165,456),(210,455),(262,447),(297,443),(297,474),(262,478),(210,480),(165,483),(120,480),(92,474),(55,472)],[(62,450),(70,443),(86,444),(90,456),(88,500),(80,503),(62,497)],[(252,450),(260,443),(278,446),(290,456),(291,492),(286,505),(266,504),(255,488)]]
    # belt sits a little lower in the back picture of the other man: moved
    d=coarse(lambda a,b:polydist(pf,a,b),X,Yg);c.phi=np.where(c.N[...,2]>.2,d,6-np.abs(Yg-464)*.52).astype(np.float32);O['belt']=(c,(X,Yg));
    # strap across the chest, radio, scarf
    x0=lambda v:(v-208)*K;Y0=y(267);c=ribbon([(x0(136),Y0,tz(T,x0(136),Y0,d=9),F,9.5),(x0(170),Y0,tz(T,x0(170),Y0,d=9),F,9.5),(x0(208),Y0,tz(T,x0(208),Y0,d=9),F,9.5),(x0(250),Y0,tz(T,x0(250),Y0,d=9),F,9.5),(x0(300),Y0,tz(T,x0(300),Y0,d=9),F,9.5)]);c.look([(fg0,1.)],power=.5);c.folds(L=16,lim=3);O['sternum']=c
    xs=np.linspace(216,274,150);ys=np.arange(y(146),y(290),.72);zt=lambda Y,X:tz(T,95,360)+20+(Y-360)*.06;X,Yq=np.meshgrid((xs-175)*K,ys);c=Chart.grid(np.stack([X,-Yq,zt(Yq,X)-((X-90)/40)**2*3],-1));c.look([(s,1.)],power=.2);c.folds(L=25,lim=7)
    c.phi=coarse(lambda a,b:polydist([[(228,283),(227,262),(234,226),(238,212),(243,211),(263,214),(268,222),(262,284),(245,287)],[(242,214),(254,151),(259,149),(260,154),(249,214)]],a,b),c.P[...,0]/K+175,998-(1300+c.P[...,1])/K,2);O['radio']=c
    t={y(g):(-a*K,a*K,z0,z1) for g,(a,z0,z1) in {136:(44,-24,112),146:(50,-34,126),158:(60,-44,140),172:(68,-52,150),190:(69,-56,155),208:(68,-58,157),226:(66,-60,156),242:(64,-60,150),250:(62,-60,142)}.items()};c=piece(t,.72,2.1);s2=copy(s);m=np.zeros(s2.a.shape,np.uint8);cv2.fillPoly(m,[np.array([(130,142),(122,165),(119,190),(128,215),(150,240),(185,246),(212,240),(232,226),(240,214),(258,195),(258,175),(250,158),(228,141),(222,160),(200,176),(175,182),(150,176),(136,160)],np.int32)],1);s2.ok=m.astype(np.float32);c.look([(s2,1.)],power=.7);c.folds(L=35,lim=9)
    X=c.P[...,0]/K+175;Yg=998-(1300+c.P[...,1])/K;fz=sm((c.P[...,2]-40)/60);top=np.where(c.P[...,2]>60,np.interp(X,[106,130,142,155,175,198,212,226,244],[136,143,158,172,180,175,160,142,136]),136+4*0);c.phi=np.minimum(Yg-top,(196+fz*(47-((X-178)/60)**2*30))-Yg).astype(np.float32);O['scarf']=(c,(X,Yg))
    xs=np.linspace(60,130,190);ys=np.arange(y(205),y(396),.72);X,Yq=np.meshgrid((xs-175)*K,ys);zz=np.array([tz(T,-108,q) for q in ys]);zz=np.maximum(cv2.GaussianBlur(zz[:,None].astype(np.float32),(0,0),20)[:,0],np.interp(ys,[y(300),y(345),y(400)],[100,172,184]));zz=cv2.GaussianBlur(zz[:,None].astype(np.float32),(0,0),12)[:,0]+8
    c=Chart.grid(np.stack([X,-Yq,zz[:,None]-((X+104)/46)**2*9],-1));c.look([(s,1.)],power=.2);c.folds(L=30,lim=7);g=coarse(lambda a,b:polydist([[(122,205),(126,235),(122,270),(119,310),(118,352),(120,388),(112,384),(100,386),(90,380),(80,384),(66,386),(66,360),(73,330),(76,290),(84,250),(96,222)]],a,b),c.P[...,0]/K+175,998-(1300+c.P[...,1])/K,2);c.phi=g;O['scarfend']=c;return O
if __name__=='__main__':
    V=gviews(views());T=pickle.load(open(W+'c_coat1.pkl','rb'))[0];O=gear(V,T)
    for n,v in O.items():
        c,h=v if isinstance(v,tuple) else (v,None);print(n,c.shape);pickle.dump(c,open(W+f'c_{n}.raw','wb'))
        if n=='yoke':patch(c,h,'c_'+n)
        elif n in('strapA','strapB'):
            ok=(~h).astype(np.float32);v=ok.mean(1)>.55;j=np.where(v)[0];r0=j[j>len(v)*.3].min()+4;B=pyrfill(np.where(h[...,None],0,c.C),ok);w=cv2.GaussianBlur(ok,(0,0),2)[...,None]*ok[...,None];C=c.C*w+B*(1-w);D=c.D*ok;L=60
            for r in range(r0-1,-1,-1):q=(r0-r)%(2*L);q=q if q<L else 2*L-q;C[r]=C[r0+q];D[r]=D[r0+q]
            c.C=C.astype(np.float32);c.D=D.astype(np.float32)
        elif n in('rigB','belt'):
            X,Yg=h;l=lum(c);bad=(c.wc<.05)
            if n=='rigB':
                t=(1-sm((X-114)/6))[...,None];M=lambda A:A[:,::-1];bad=np.where(X<118,M(bad),bad);c.C=c.C*(1-t)+M(c.C)*t;c.D=c.D*(1-t[...,0])+M(c.D)*t[...,0];c.phi=(c.phi*(1-t[...,0])+M(c.phi)*t[...,0]).astype(np.float32)
            else:bad|=(c.phi<.5)
            c.wc=np.where(bad,0,1.);finish(c,None,hp=12,er=3,mirror=True)
        elif n=='scarf':
            X,Yg=h;c.wc=np.where((c.phi>1),c.wc,0);finish(c,None,hp=25,er=3);c.C=np.where((c.seen<.3)[...,None],pyrfill(c.C,(c.phi>0).astype(np.float32)),c.C)
        c.wc=np.ones(c.shape);pickle.dump(c,open(W+f'c_{n}.pkl','wb'))
