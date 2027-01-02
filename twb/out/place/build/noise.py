# small tiling helper picture: r soft clouds, g blotches (lichen, stains), b fine speckle
import numpy as np; from PIL import Image
from scipy.ndimage import gaussian_filter as gf
n=512; R=np.random.default_rng(3)
def fb(a,lo,hi):
    f=np.fft.fftfreq(n)*n; k=np.hypot(*np.meshgrid(f,f)); s=np.where((k>=lo)&(k<hi),np.maximum(k,1)**-a,0); z=np.real(np.fft.ifft2(np.fft.fft2(R.standard_normal((n,n)))*s)); return (z-z.mean())/z.std()
q=lambda z,s=.17:np.clip(.5+z*s,0,1); a=q(fb(1.7,2,128)); b=q(fb(1.2,5,60)+.35*fb(.6,40,250)); c=q(fb(.3,60,256))
Image.fromarray((np.stack([a,b,c],-1)*255).astype(np.uint8)).save('../../assets/place/noise.webp',quality=92,method=5)
