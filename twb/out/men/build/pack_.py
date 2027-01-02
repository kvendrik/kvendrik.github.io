"""white pack of guardPack: a soft bundle; the strip of it that the guard sheet shows is laid round it and the rest painted on"""
from pieces import *;import pickle,sys
TAB={205:(-60,60,-190,-110),215:(-92,92,-222,-92),240:(-112,112,-246,-82),300:(-122,122,-262,-78),400:(-126,126,-270,-76),500:(-126,126,-268,-76),600:(-122,122,-256,-78),640:(-112,112,-238,-82),662:(-88,88,-215,-95),672:(-55,55,-190,-115)}
def pack():
    v=View('g_pack','front',150,['g_pack_0'],True);ref=.80;c=piece(TAB,1.0,{205:2.4,300:2.8,600:2.8,672:2.4},seam=180);h,w=c.shape
    yy=np.array([143,160,175,200,250,300,330,360,420,450,470,487]);R=np.interp(np.arange(h),np.linspace(0,h-1,len(yy)),[296,335,344,351,363,369,369,369,366,357,346,300]);
    gy=143+(np.arange(h)+.5)/h*(487-143);R=np.interp(gy,yy,[290,335,344,351,363,369,369,369,366,357,346,300])-3;L=np.interp(gy,[143,150,200,250,300,330,360,420,440,460,487],[262,275,308,331,341,344,345,341,330,316,302])+2
    n=int(64);t=(np.arange(n)+.5)/n;X=(L[:,None]+(R-L)[:,None]*t[None]).astype(np.float32);Y=np.broadcast_to(gy[:,None],X.shape).astype(np.float32);S=cv2.remap(v.im,X,Y,cv2.INTER_CUBIC);l=S@np.array([.3,.59,.11],np.float32);S=S*(ref/np.maximum(cv2.GaussianBlur(l,(0,0),45),.2))[...,None]**.8
    C=np.zeros((h,w,3),np.float32);hole=np.ones((h,w),bool)
    for k,(x0,fl,fv) in enumerate(((int(w*.05),0,0),(int(w*.30),0,1),(int(w*.55),1,0),(int(w*.79),0,1))):
        a=S[:,::-1] if fl else S;a=np.roll(a[::-1],40,0) if fv else a;C[:,x0:x0+n]=a;hole[:,x0:x0+n]=False
    hole[:20]=hole[-20:]=True;c.C=np.clip(C,0,1);c.wc=(~hole).astype(float);c.D=np.zeros((h,w),np.float32);c.g0=(c.D,c.D);patch(c,hole,'c_pack');c.seen=np.zeros((h,w),np.float32);return c
if __name__=='__main__':
    if sys.argv[1:]==['relief']:c=pickle.load(open(W+'c_pack.pkl','rb'));relief(c,'c_pack',1.,L=50,lim=12,gain=1.8);pickle.dump(c,open(W+'c_pack.pkl','wb'))
    else:c=pack();print(c.shape);cv2.imwrite(W+'m.jpg',(c.C[...,::-1]*255).astype(np.uint8));pickle.dump(c,open(W+'c_pack.pkl','wb'))
