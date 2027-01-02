"""gaiters (dark ones of the target sheet, white ones of the guards) and boot: right foot, the left one is its mirror"""
from pieces import *;import pickle,sys
lum=lambda c:c.C@np.array([.3,.59,.11]);big=lambda m,n:cv2.dilate(m.astype(np.uint8),np.ones((n,n)))>0
GAITR={1066:(-128,-52,-46,48),1082:(-134,-50,-50,56),1097:(-141,-47,-54,59),1112:(-140,-45,-56,57),1127:(-139,-46,-58,57),1141:(-138,-52,-59,54),1155:(-133,-52,-55,52),1168:(-137,-49,-52,54),1185:(-138,-49,-57,56),1200:(-135,-53,-59,55),1215:(-136,-55,-59,56),1230:(-137,-57,-60,58),1240:(-137,-58,-61,58)}
BOOTR={1196:(-139,-61,-54,46),1210:(-142,-62,-56,54),1222:(-145,-66,-58,64),1231:(-147,-68,-60,75),1238:(-149,-69,-61,92),1245:(-150,-69,-62,107),1252:(-151,-69,-63,122),1259:(-152,-68,-64,134),1268:(-152,-67,-65,142),1277:(-152,-67,-65,144),1290:(-151,-68,-62,141),1299:(-148,-71,-56,132),1303:(-140,-80,-45,115)}
GAITW={float(g2t(k)):v for k,v in {780:(-154,-38,-62,58),786:(-156,-38,-63,58),800:(-157,-38,-63,56),825:(-154,-41,-62,54),850:(-151,-46,-61,50),862:(-146,-51,-58,46),872:(-142,-56,-54,44),890:(-146,-52,-55,48),910:(-147,-53,-60,53),930:(-148,-57,-62,60),945:(-149,-59,-63,64),957:(-150,-60,-64,66)}.items()}
def feet(V,step=.72):
    f,b,r=(copy(V[k]) for k in('tf','tb','tr'));O={}
    for v in(f,b,r):v.lit=np.clip(v.im*1.25,0,1)
    r.ok[:,188:]*=(np.arange(r.ok.shape[0])>1224)[:,None];r.ok[1200:1252,190:]*=(np.arange(1200,1252)[:,None]>1232+np.maximum(0,np.arange(190,r.ok.shape[1])-200)*.42-1)
    Y=lambda P:-P[...,1];g=lambda P,N:sm((Y(P)-1093)/3)*sm((1240-Y(P))/3)
    c=piece(GAITR,step,2.1,seam=90);c.look([(f,1,lambda P,N:g(P,N)*sm((1214-Y(P))/3)),(b,1,lambda P,N:g(P,N)*sm((1236-Y(P))/2)),(r,1.,g)]);c.folds(L=50);O['gaitD']=(c,big((c.wc<.05)|(c.N[...,0]>.80),7))
    fb=Tilt(f,.12,128);bb=Tilt(b,.12,62);h=lambda P,N:sm((Y(P)-1212)/6);fb.erase([[(0,1100),(533,1100),(533,1219),(0,1219)]]);bb.erase([[(0,1100),(533,1100),(533,1241),(0,1241)]])
    c=piece(BOOTR,step,{1196:2.1,1245:2.3,1277:2.8,1303:2.8},seam=0,shear=(-.15,40));c.look([(fb,1.,h),(bb,1,h),(r,1.,lambda P,N:sm((Y(P)-1232)/4))],power=2);c.folds(L=40,lim=8)
    hl=(c.wc<.05)|((c.N[...,0]>.70)&(c.P[...,2]<70))|(np.abs(c.N[...,1])>.85)&(Y(c.P)>1290);O['boot']=(c,big(hl,7))
    f,b,l=(copy(V[k]) for k in('gf','gb','gl'));ts=float(g2t(787));
    # the left foot of the side view stands for the right one
    m=Mirror(l);m.erase([[(0,0),(280,0),(280,1045),(0,1045)]]);w=l.im.shape[1];l.ok[:,:]*=0;yy,xx=np.mgrid[0:l.ok.shape[0],0:w];ed=np.interp(yy,[786,800,850,875,900,930,946,960],[166,166,166,176,168,160,146,175]);l.ok=((xx>ed)&(yy>789)&(yy<np.interp(xx,[140,190,245],[942,962,950]))&(l.a>.6)).astype(np.float32);m.ok=l.ok[:,::-1].copy()
    e=lambda P,N:sm((Y(P)-ts)/3);bot=float(g2t(935));bb=float(g2t(955))
    c=piece(GAITW,step,2.1,seam=90);c.look([(f,1,lambda P,N:e(P,N)*sm((bot-Y(P))/3)),(b,1,lambda P,N:e(P,N)*sm((bb-Y(P))/3)),(m,1.,e)]);c.folds(L=50);O['gaitW']=(c,big((c.wc<.05)|(c.N[...,0]>.86)|(lum(c)<.30)&(Y(c.P)<1040),7));return O
if __name__=='__main__':
    if sys.argv[1:]==['relief']:
        for n in('gaitD','gaitW','boot'):
            c=pickle.load(open(W+f'c_{n}.pkl','rb'));relief(c,'c_'+n,L=50,lim=10,gm=1.5);pickle.dump(c,open(W+f'c_{n}.pkl','wb'))
    else:
        V=gviews(views())
        for n,(c,h) in feet(V).items():patch(c,h,'c_'+n);c.wc=np.ones(c.shape);print(n,c.shape,h.mean().round(2));pickle.dump(c,open(W+f'c_{n}.pkl','wb'))
