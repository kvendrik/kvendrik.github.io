"""LaMa (Apache-2.0, ONNX by Carve) paints cloth where no picture shows it. usage: inpaint(rgb 0..1, hole mask, per)"""
import numpy as np,cv2,onnxruntime as ort
from chart import W
_s=None
def _run(a,m):
    global _s
    if _s is None:
        o=ort.SessionOptions();o.intra_op_num_threads=3;_s=ort.InferenceSession(W+'hf/lama/lama_fp32.onnx',o,providers=['CPUExecutionProvider'])
    r=_s.run(None,{'image':a.transpose(2,0,1)[None].astype(np.float32),'mask':m[None,None].astype(np.float32)})[0][0].transpose(1,2,0);return np.clip(r/255 if r.max()>2 else r,0,1)
def inpaint(C,hole,per=True,scale=.5,pad=64):
    h,w=hole.shape;H,Q=int(round(h*scale)),int(round(w*scale));a=cv2.resize(C.astype(np.float32),(Q,H),interpolation=cv2.INTER_AREA);m=cv2.resize(hole.astype(np.float32),(Q,H),interpolation=cv2.INTER_AREA)>.05
    # seen colours next to holes must not bleed in while shrinking
    g=(~hole).astype(np.float32)[...,None];a0=cv2.resize(C.astype(np.float32)*g,(Q,H),interpolation=cv2.INTER_AREA);b0=cv2.resize(g,(Q,H),interpolation=cv2.INTER_AREA)[...,None];a=np.where(b0>.2,a0/np.maximum(b0,1e-3),a)
    p=pad if per else 0;A=np.concatenate([a[:,-p:],a,a[:,:p]],1) if p else a.copy();M=np.concatenate([m[:,-p:],m,m[:,:p]],1) if p else m.copy()
    ph=max(512-A.shape[0],0);pw=max(512-A.shape[1],0);A=np.pad(A,((0,ph),(0,pw),(0,0)),mode='symmetric' if ph<A.shape[0] else 'edge');M=np.pad(M,((0,ph),(0,pw)),mode='symmetric' if ph<A.shape[0] else 'edge')
    X=list(range(0,A.shape[1]-511,320));X=X if X[-1]==A.shape[1]-512 else X+[A.shape[1]-512];Y=list(range(0,A.shape[0]-511,320));Y=Y if Y[-1]==A.shape[0]-512 else Y+[A.shape[0]-512]
    for y in Y:
        for x in X:
            q=M[y:y+512,x:x+512]
            if not q.any():continue
            o=_run(A[y:y+512,x:x+512],q);A[y:y+512,x:x+512]=np.where(q[...,None],o,A[y:y+512,x:x+512]);
            # leave a strip next to an open border to the next window
            q=q.copy();k=np.zeros_like(q)
            if x<X[-1]:k[:,512-96:]=True
            if y<Y[-1]:k[512-96:]=True
            M[y:y+512,x:x+512]=q&k
    if p:
        A=A[:H,:Q+2*p];f=np.linspace(0,1,p)[None,:,None];o=A[:,p:p+Q].copy();o[:,:p]=np.where(m[:,:p,None],o[:,:p]*f+A[:,p+Q:p+Q+p]*(1-f),o[:,:p]);A=o   # join the two ends
    else:A=A[:H,:Q]
    return cv2.resize(A,(w,h),interpolation=cv2.INTER_CUBIC)
