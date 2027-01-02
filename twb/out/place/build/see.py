# show pictures of matte.py as the game would show them: see.py out.jpg a.exr [b.exr ...]   (tone of look.js, haze of ledge.js)
import os,sys,OpenEXR,cv2,numpy as np; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import tone
def load(f):
    with OpenEXR.File(f) as x: a=x.channels()['RGBA'].pixels.astype(np.float32)
    return a[...,:3],a[...,3]
def show(f):
    c,a=load(f); c=c*.88+np.array([.0055,.010,.018])*1; c=c*a[...,None]+(1-a[...,None])*np.array([.02,.045,.085]); return (tone.forward(c)*255).clip(0,255).astype(np.uint8)
if __name__=='__main__':
    I=[show(f) for f in sys.argv[2:]]; h=max(i.shape[0] for i in I); I=[np.pad(i,((0,h-i.shape[0]),(0,0),(0,0))) for i in I]; cv2.imwrite(sys.argv[1],np.concatenate(I,1)[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,90])
