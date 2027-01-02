from kit import *
import cv2
o=np.load('tmp_st1.npz'); X0,Y0,WW,HH=-4200,-420,16600,7400; Z=np.zeros((HH,WW),np.float32); D=np.full((HH,WW),-1,np.int32); n=0
for k in sorted({k.split('/')[0] for k in o.files}):
    if k.endswith('_hid'): continue
    V=proj(o[k+'/P']); V[:,:2]-=[X0,Y0]; ras(WW,HH,V,o[k+'/I'],Z,D,n); n+=len(o[k+'/I'])
A=np.load('tmp_mask.npy')>0; B=D>=0; W=np.load('tmp_w.npy'); print('outline: lost',(A&~B).sum(),'new',(B&~A).sum(),'of',A.sum()); d=(1/np.maximum(Z,1e-9)-1/np.maximum(W,1e-9))[A&B]; print('depth error m, percentiles',np.percentile(np.abs(d),[50,80,95,99]).round(3))
lost=(A&~B).astype(np.uint8); e=cv2.erode(A.astype(np.uint8),np.ones((9,9),np.uint8)); print('lost inside the outline',(lost&e).sum())
v=np.zeros((HH,WW,3),np.uint8); v[A&B]=60; v[A&~B]=(0,0,255); v[B&~A]=(0,255,0); y0,y1,x0,x1=[int(x) for x in os.environ.get('CROP','420,2200,5600,9400').split(',')]; cv2.imwrite('tmp_mask.png',v[y0:y1,x0:x1])
