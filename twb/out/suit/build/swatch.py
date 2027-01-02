"""a flat piece of the cloth lit from the side, 1 px = .4 mm (what he sees at half a metre), next to the same size of the storyboard"""
import numpy as np,cv2,cloth as CL
ppm=5000;w=int(.22*ppm);X,Y=np.meshgrid(np.arange(w,dtype=np.float32)/ppm,np.arange(w,dtype=np.float32)/ppm+.3);P=CL.Paint(X,Y,ppm,3);CL.creases(P,X[0],Y[:,0],5,None,.35,1.);P.seam(np.array([(.0,.36),(.10,.352),(.21,.365)]),rows=(.0018,.0085),band=.0125,raise_=.0014,groove=1.5)
c,r=CL.cloth(P,31,P.H-CL.gb(P.H,.004*ppm),.12);D=np.clip(1.15*np.exp(-(((X-.13)/.035)**2+((Y-.46)/.022)**2)*(1+.35*CL.noise(X,Y,.012,9)))+.35*np.exp(-((Y-.365)/.006)**2)*np.clip(.5+CL.noise(X,Y,.02,4),0,1),0,1).astype(np.float32);c,r,_=CL.snowed(P,c,r,D,7);sx,sy=CL.slope(P.H,1/ppm,1/ppm);n=np.stack([-sx,-sy,np.ones_like(sx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
l=np.array([-.55,-.35,.76]);l/=np.linalg.norm(l);sh=.45+.62*np.clip(n@l,0,1);o=np.clip(CL.srgb(np.clip(c*.55*sh[...,None],0,1)),0,1)*255;o=cv2.resize(o,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)[...,::-1]
a=cv2.imread('../../../ref/open2-tin.jpg')[700:1250,300:850];o=np.clip(o*[1.22,1.10,1.0],0,255);cv2.imwrite('../r5/sw.jpg',np.hstack([o,a]),[1,92])
