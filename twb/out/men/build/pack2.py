"""the white pack: a soft load pressed against the back, heavier below, held by three straps"""
from bands import *
def pack(p,c,st,cap,b,W):
    n=len(p['P']);cap(p,c,st,True);cap(p,c,st,True,bottom=True);P=p['P'];y=P[:,1];ym,yM=y.min(),y.max();u=(y-ym)/(yM-ym);c0=np.array([0,0,(P[:,2].min()+P[:,2].max())/2]);X=P-c0;a,bb=np.abs(X[:n,0]).max(),np.abs(X[:n,2]).max()
    # round -> soft box
    th=np.arctan2(X[:,2]/bb,X[:,0]/a);r=np.hypot(X[:,0]/a,X[:,2]/bb);q=3.1;k=(np.abs(np.cos(th))**q+np.abs(np.sin(th))**q)**(-1/q);end=np.maximum(sm((u-.90)/.10)*.34,sm((.07-u)/.07)*.20);sag=np.interp(u,[0,.12,.35,.7,.9,1.],[1.0,1.10,1.07,.96,.90,.80]);tie=1-.055*sum(np.exp(-((u-h)/.022)**2) for h in(.27,.56,.83))+.022*np.sin(u*46+np.cos(th*2)*1.4)
    R=(r*k*(1-end)*sag*tie);R[n:]=0;x=np.cos(th)*R*a*.98;z=np.sin(th)*R*bb*np.interp(u,[0,.3,1],[1.0,.96,.80]);ny=ym+(yM-ym)*u*.93-.012*np.exp(-((u)/.12)**2)*np.maximum(-np.sin(th),0);lump=.006*np.sin(th*3+u*9)+.005*np.sin(th*5-u*17+1);x=x*(1+lump/.18);z=z*(1+lump/.14)
    # front lies on the back of the coat
    xx=np.clip(x,-.17,.17);s=b.back(xx,np.clip(ny,.86,1.46));s=np.where(s>5,-.17,s);s0=b.back(np.zeros(len(x)),np.clip(ny,.86,1.46));s0=np.where(s0>5,-.17,s0);dep=2*bb*.90;Z=s0+.055-dep*.5+z;Z=np.where(z>0,np.minimum(Z,np.minimum(s,-.10)+.022),Z);p['P']=np.c_[x,ny,Z]
    from ras import vnorm
    key=np.round(p['P'],5);_,i=np.unique(key,axis=0,return_inverse=True);i=i.reshape(-1);N=np.zeros((i.max()+1,3));V=vnorm(p['P'],p['F']);np.add.at(N,i,V);N=nrm(N[i]);sgn=np.sign((N*(p['P']-p['P'].mean(0))).sum(1).mean());p['N']=N*sgn;p['n']='pack';O=[p]
    # straps over it
    T=p['P'][p['F']];c1=p['P'].mean(0)
    for h in(.27,.56,.83):
        yy=ym+(yM-ym)*h*.93;Q=section(T,np.array([0,yy,0]),np.array([0,1.,0]));H=hull(Q[:,[0,2]]);H=H[(np.arange(len(H)))];D,_=spaced(np.r_[H,H[:1]],.02);C=np.c_[D[:,0],np.full(len(D),yy),D[:,1]];nr=nrm(C-c1*[1,0,1]-[0,yy,0]);C=C+nr*.002;m=C[:,2]<C[:,2].max()-.02;i0=np.argmax(~m);m=np.roll(m,-i0);C=np.roll(C,-i0,0);nr=np.roll(nr,-i0,0);C,nr=C[m],nr[m];O.append(band(C,nr,.024,.002,W,tex='webg'));O.append(slab(C[len(C)//3]+nr[len(C)//3]*.002,C[len(C)//3+1]-C[len(C)//3-1],nr[len(C)//3],(.034,.030,.007),W,.18))
    return O
