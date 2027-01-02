import numpy as np
def bil(F,y,x):
    "bilinear look-up, clamped"
    h,w=F.shape; y=np.clip(y,0,h-1.001); x=np.clip(x,0,w-1.001); j=y.astype(np.int64); i=x.astype(np.int64); v=(y-j).astype(np.float32); u=(x-i).astype(np.float32); return (F[j,i]*(1-u)+F[j,i+1]*u)*(1-v)+(F[j+1,i]*(1-u)+F[j+1,i+1]*u)*v
