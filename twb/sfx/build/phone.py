# how much of a sound is left on a phone (nothing below 180 Hz, soft above 9 kHz)
import sys;from dsp import *
PH=mul(hp(230,3),lp(12000,1))
if __name__=='__main__':
    for p in sys.argv[1:]:
        a=load(p);b=filt(a,PH);print(f'{p.split("/")[-1]:16s} loud {kweight(a):6.1f} peak {20*np.log10(np.abs(a).max()):5.1f} | phone {kweight(b):6.1f} peak {20*np.log10(np.abs(b).max()):5.1f}')
