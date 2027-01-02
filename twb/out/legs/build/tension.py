"""Version 8: the folds he looks at all the time. A bent knee holds the cloth: from its two corners long pulled folds run up the thigh to the hip and the crotch, short ones down the shin, a few low crescents lie over the kneecap.
tension(XS,Y,wf,name): height in metres on the strip back + front round the leg (XS: x of the pattern, back negative). Every fold has a narrow edge, one steep and one long side, and dies out; the pattern is bent by a slow noise so that no line is straight."""
import numpy as np,cv2,cloth as CL
from pattern import LEN
from scipy.ndimage import gaussian_filter
KY=.660
def warp(sh,d,cell,amp,seed): r=np.random.default_rng(seed); g=gaussian_filter(r.normal(0,1,sh),cell/d,mode='reflect'); return (g/g.std()*amp).astype(np.float32)
def lines(nm,W):
    r=np.random.default_rng(dict(R=211,L=307)[nm]); U=r.uniform; L=[]
    def add(p,A,a,b,wob=.0022,side=None,pw=.7):
        q,s=CL.line(p,int(r.integers(1e6)),wob,.0012); t=s/s[-1]; e=np.sin(np.pi*np.clip(.03+.94*t,0,1)**U(.75,1.3))**pw*(1+.22*np.sin(t*U(5,11)+U(0,6))); L.append(dict(q=q,A=A*e,a=a*(.65+.35*e),b=b*(.65+.35*e),side=side or r.choice([-1,1]),lean=0))
    def fan(x0,y0,dx0,dy0,x1,y1,dx1,dy1,n,A,b,bow=.012,st=0.):
        for i in range(n):
            t=(i+.5)/n-.5; p=np.array([x0+dx0*t+U(-.004,.004),y0+dy0*t+U(-.004,.004)]); q=np.array([x1+dx1*t+U(-.012,.012),y1+dy1*t+U(-.012,.012)]); k=U(.55,1.); s0=U(0,.18)+st; q=p+(q-p)*k; p=p+(q-p)*s0; m=(p+q)/2; v=q-p; nrm=np.array([v[1],-v[0]])/np.hypot(*v); bw=U(-1,1)*bow
            add([tuple(p),tuple(m+nrm*bw),tuple(q)],U(*A),U(.0035,.0060),U(*b))
    k=1 if nm=='L' else -1
    fan(W(.60)-.030,.600,.03,.060, .045,.335,.13,-.05, 5,(.0022,.0042),(.013,.022))          # inner corner of the knee -> outer hip
    fan(.030,.605,-.02,.070, .235,.360,.12,.05, 5,(.0020,.0040),(.012,.021))                 # outer corner -> inside of the thigh
    fan(W(.29)-.012,.290,.0,.05, .165,.470,.16,-.09, 5,(.0026,.0046),(.013,.022),.016)       # crotch -> over the thigh
    fan(W(.70)-.018,.690,.015,.06, .150,.860,.16,-.05, 4,(.0016,.0034),(.010,.018))          # down the shin
    fan(.022,.700,-.01,.06, .220,.850,.16,.05, 4,(.0016,.0034),(.010,.018))
    for i in range(7):                                                                       # crescents over and just above the kneecap, more at its two sides
        y=KY+(-.115,-.092,-.066,-.050,.046,.066,.088)[i]+U(-.006,.006); sd=i%3; w=W(y); c=(.30,.70,.50)[sd]*w+U(-.02,.02); h=U(.040,.085); bo=(.010 if y<KY else -.010)*U(.5,1.2); add([(c-h,y+bo),(c,y),(c+h*U(.7,1),y+bo+U(-.006,.006))],U(.0014,.0030),U(.0035,.0055),U(.010,.017),.0018)
    cx=W(KY)*(.47 if nm=='R' else .45); star=[]                                               # star round the kneecap: pulled lines that begin at its rim and run away from it, close together at the two sides and towards him
    for i in range(24):
        g=(i+U(-.35,.35))/24*2*np.pi; ux,uy=np.sin(g),np.cos(g); side_=abs(ux); r0=.030+.016*side_+U(-.006,.008); l=U(.030,.065)+.045*side_*U(.2,1)+(.02 if uy<0 else 0); cv=U(-.5,.5); p0=np.array([cx+ux*r0*1.15,KY-.006+uy*r0]); v=np.array([np.sin(g+cv*.5),np.cos(g+cv*.5)])*l; v2=np.array([np.sin(g+cv),np.cos(g+cv)])*l*.5
        add([tuple(p0),tuple(p0+v*.5),tuple(p0+v*.5+v2)],U(.0010,.0027)*(.75+.5*side_),U(.0032,.0052),U(.009,.016),.0018,pw=.8)
    for i in range(26):                                                                      # small ones between them, in the same directions
        y=U(.33,.90); w=W(y); x=U(.03,w-.03); l=U(.022,.060); a=(1 if x<w*.5 else -1)*(1 if y<KY else -1)*U(.35,1.15)+r.normal(0,.15); add([(x,y),(x+.5*l*np.sin(a)+U(-.003,.003),y-.5*l*np.cos(a)),(x+l*np.sin(a*1.1),y-l*np.cos(a*1.1))],U(.0006,.0016),U(.0028,.0045),U(.007,.012),.0012)
    return L
def tension(XS,Y,wf,nm,amt=1.):
    d=.00125; W=lambda y:float(np.interp(y,Y[:,0],wf)); X_,Y_=np.meshgrid(np.arange(-.43,.43,d).astype(np.float32),np.arange(.2,LEN+.01,d).astype(np.float32)); s=dict(R=5,L=9)[nm]
    X2=X_+warp(X_.shape,d,.030,.0055,s)+warp(X_.shape,d,.009,.0013,s+50); Y2=Y_+warp(X_.shape,d,.030,.0055,s+1)+warp(X_.shape,d,.009,.0013,s+51)
    H=np.zeros(X_.shape,np.float32); F=lines(nm,W)
    # CL.folds wants straight axes: draw on the straight net, then bend the picture
    H,_,_=CL.folds(X_,Y_,F,None,1.75); H=cv2.GaussianBlur(H.astype(np.float32),(0,0),.0011/d); H=H-.55*cv2.GaussianBlur(H,(0,0),.016/d); H=cv2.remap(H,((X2+.43)/d).astype(np.float32),((Y2-.2)/d).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    return amt*cv2.remap(H,((XS+.43)/d).astype(np.float32),((Y-.2)/d).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
