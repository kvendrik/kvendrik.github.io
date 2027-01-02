# where the mountains end against the sky, in degrees (from assets/place/pano.webp): python skyline.py a0 a1 step
import numpy as np,sys,json;from PIL import Image;from scipy import ndimage as nd
O='/tmp/twb/';L=json.load(open(O+'assets/place/ledge2.json'))['layout']['pano'];I=np.asarray(Image.open(O+'assets/place/pano.webp').convert('L')).astype(float);H,W=I.shape
xs=np.interp(np.arange(W),np.concatenate([[0],np.cumsum(L['px'])])*W/sum(L['px']),L['x']);py=np.concatenate([[0],np.cumsum(L['py'])])*H/sum(L['py']);ys=H-1-np.interp(np.arange(-26,32,.02),L['y'],py) # row for every elevation
def sky(a):
    x=int(np.interp(a,xs,np.arange(W)));c=np.interp(ys,np.arange(H),I[:,max(0,x-2):x+3].mean(1)) ;el=np.arange(-26,32,.02)[::-1];c=c[::-1]
    d=np.abs(nd.gaussian_filter1d(c,2,order=1));k=np.argmax((d>1.1)&(el<28));return el[k]
if __name__=='__main__':
    a=np.arange(float(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3]));print([[round(float(q),1),round(float(sky(q)),2)] for q in a])
