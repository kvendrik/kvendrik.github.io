# nearness of every pixel of tmp/fg.png as a network sees it (Depth Anything V2 Small, Apache-2.0): whole picture for the big shapes, tiles for the small ones -> tmp/dep.npy (relative 1/distance)
import numpy as np,cv2,onnxruntime as ort
so=ort.SessionOptions(); so.intra_op_num_threads=3; S=ort.InferenceSession('dl/depth_model/model.onnx',so,providers=['CPUExecutionProvider']); inp=S.get_inputs()[0].name
def run(rgb,h,w):
    x=cv2.resize(rgb,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255; x=(x-[.485,.456,.406])/[.229,.224,.225]; return S.run(None,{inp:x.transpose(2,0,1)[None].astype(np.float32)})[0][0]
A=cv2.imread('tmp/fg.png')[...,::-1]; H,W=A.shape[:2]; P=cv2.imread('plates/p1.jpg')[...,::-1]; P=cv2.resize(P,(W,H),interpolation=cv2.INTER_AREA)
A[480:700,1380:1740]=P[480:700,1380:1740]
a=cv2.resize(run(A,518,924),(W,H),interpolation=cv2.INTER_CUBIC); b=cv2.resize(run(A,1036,1848),(W,H),interpolation=cv2.INTER_CUBIC)
np.save('tmp/dep_a.npy',a); np.save('tmp/dep_b.npy',b); v=lambda d:(np.clip((d-d.min())/(d.max()-d.min()),0,1)*255).astype(np.uint8)
cv2.imwrite('tmp/r2/dep.jpg',np.vstack([v(a),v(b)])[::2,::2]); print(a.min(),a.max(),b.min(),b.max())
