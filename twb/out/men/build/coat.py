"""the white suit: torso, sleeves, trousers, hood"""
from pieces import *;import pickle,sys
STRSL=[(125,250),(207,250),(207,402),(125,402)]
def suit():
    V=views();T,A,A2=coat(V);L=legs(V);lum=lambda c:c.C@np.array([.3,.59,.11]);big=lambda m,n:cv2.dilate(m.astype(np.uint8),np.ones((n,n)))>0
    H=[];X,Y=T.P[...,0],-T.P[...,1];h=T.wc<.05;h|=(Y>395)&(Y<528);h|=(lum(T)<.42)&(Y<420)&(abs(X)>70);h|=(abs(X)>120)&(Y>552)&(abs(T.N[...,0])>.80);h|=(Y>520)&(Y<560)&(lum(T)<.45);h|=(Y>738)&(big(lum(T)<.36,5)|(Y>749));H.append(big(h,15))
    for c,s in((A,-1),(A2,1)):
        X,Y=c.P[...,0]*s,-c.P[...,1];l=lum(c);h=c.wc<.05;h|=(X<142)&(Y<345)&(c.N[...,2]>.12);h|=(X<113)&(Y<345);h|=big((l<.52)&(X<150)&(Y<420),9);h|=big((l<.30)&(Y>350)&(Y<690)&(c.N[...,0]*s<-.3),13);h|=big((c.N[...,0]*s<-.93)&(Y<640),5);h|=(Y>640)&big(l<.27,7);H.append(big(h,11))
    for c in L:
        # the shadow of the coat on the thighs is taken out: that comes from the light in the game
        w=(c.wc>.05).astype(np.float32);bl=lambda A:cv2.GaussianBlur(A.astype(np.float32),(0,0),38,sigmaY=11);l=bl(lum(c)*w)/np.maximum(bl(w),1e-3);Y=-c.P[...,1];m=np.median(lum(c)[(Y>830)&(Y<890)&(w>0)]);c.C=np.clip(c.C*(np.clip(m/np.maximum(l,.05),1,1.9)**(.75*np.clip((850-Y)/60,0,1)))[...,None],0,1)
    for c in L:s=np.sign(c.P[...,0].mean());h=c.wc<.05;h|=(c.N[...,0]*s<-.86);h|=(-c.P[...,1]<759);h|=(-c.P[...,1]>1066)&big(lum(c)<.24,7);H.append(big(h,9))
    return (T,A,A2,*L),H
def hooded(T):
    V=gviews(views());c=hood(V);yg=(998-(1300-c.y)/K)[:,None];w=c.shape[1];col=np.arange(w)[None]
    h=c.wc<.05;h|=(yg>172)&(col>140)&(col<w-140)&((col<300)|(col>w-300));h|=(yg>196)&(col>130)&(col<w-130);h|=(yg<46);h|=(yg>60)&(yg<83)&((col<14)|(col>w-15))
    ref=np.median(T.C[60:360][T.wc[60:360]>.2],0);m=np.median(c.C[100:480].reshape(-1,3),0);c.C=np.clip(c.C*(ref/m)*1.02,0,1).astype(np.float32);return c,cv2.dilate(h.astype(np.uint8),np.ones((7,7)))>0
NAMES=['torso','armR','armL','legR','legL','hood']
if __name__=='__main__':
    f=lambda L,H:np.hstack([np.pad(i,((0,H-i.shape[0]),(0,6),(0,0))) for i in L])
    if sys.argv[1]=='1':
        C,H=suit();T=C[0];c,h=hooded(T);C=[*C,c];H.append(h);box=(605,695,15,205);T0=T.C.copy()
        for c,h,n in zip(C,H,NAMES):patch(c,h,'c_'+n);print(n,h.mean().round(2))
        pickle.dump(C,open(W+'c_coat1.pkl','wb'))
    else:
        C=pickle.load(open(W+'c_coat1.pkl','rb'))
        for c,n in zip(C,NAMES):relief(c,'c_'+n,.6 if n=='hood' else .72,**dict(torso=dict(L=40,lim=8,gm=.8),hood=dict(L=45,lim=9,gm=1.5)).get(n,dict(L=50,lim=13,gm=1.6)))
        pickle.dump(C,open(W+'c_coat.pkl','wb'))
        G=[(np.clip(c.D*6+128,0,255)).astype(np.uint8)[...,None].repeat(3,-1) for c in C];cv2.imwrite(W+'m3.jpg',np.vstack([f([G[0],G[5]],832)[:,:1970],f(G[1:5],720)[:,:1970]]))
    I=[(c.C[...,::-1]*255).astype(np.uint8) for c in C];cv2.imwrite(W+'m.jpg',f([I[0],I[5]],832));cv2.imwrite(W+'m2.jpg',f(I[1:5],720))
