import cv2,numpy as np,sys
a=cv2.imread('plates/p1.jpg');b=cv2.imread('plates/p2.jpg')
A=cv2.resize(a,(2720,1530),interpolation=cv2.INTER_AREA);B=cv2.resize(b,(6122,2624),interpolation=cv2.INTER_AREA)
s=cv2.SIFT_create(12000);g=lambda i:cv2.createCLAHE(3,(8,8)).apply(cv2.cvtColor(i,cv2.COLOR_BGR2GRAY))
k1,d1=s.detectAndCompute(g(A)[:900],None);k2,d2=s.detectAndCompute(g(B),None)
m=cv2.BFMatcher().knnMatch(d1,d2,2);m=[x for x,y in m if x.distance<.75*y.distance]
p=np.float32([k1[x.queryIdx].pt for x in m]);q=np.float32([k2[x.trainIdx].pt for x in m])
H,ok=cv2.findHomography(p,q,cv2.RANSAC,6);ok=ok.ravel()>0;print(len(m),ok.sum());print(H/H[2,2])
Af,_=cv2.estimateAffine2D(p[ok],q[ok]);print(Af)
r=cv2.perspectiveTransform(p[ok][None],H)[0]-q[ok];print('rms px in p2/2',np.sqrt((r**2).sum(1).mean()))
print(cv2.perspectiveTransform(np.float32([[[0,0],[2720,0],[2720,900],[0,900]]]),H))
S1=np.diag([2720/a.shape[1]]*2+[1.]);S2=np.diag([b.shape[1]/6122]*2+[1.]);np.save('plates/H12.npy',S2@H@S1)
w=cv2.warpPerspective(B,np.linalg.inv(H),(2720,1530));cv2.imwrite('tmp/reg.jpg',np.vstack([A[:900],w[:900],cv2.addWeighted(A,.5,w,.5,0)[:900]])[::2,::2])
