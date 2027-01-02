# python3 look.py out.png a.mp3 b.wav@from+length ...  : for each: loudness per 5 ms (dB, white) over the spectrum in time (40 Hz .. 20 kHz, log)
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
from dsp import *
FT=ImageFont.load_default(13)
def view(a,name,W=620,H=250,span=70):
    L=len(a)/SR;im=np.zeros((H,W,3));fr=np.geomspace(40,20000,H)[::-1];hop=max(1,len(a)/W);S=np.zeros((H,W))
    for win,lo,hi in((8192,0,300),(2048,300,2000),(512,2000,3e4)):
        w=np.hanning(win);p=np.pad(a,(win//2,win));F=np.fft.rfftfreq(win,1/SR);sel=(fr>=lo)&(fr<hi)
        for x in range(W):
            i=int(x*hop);s=np.abs(np.fft.rfft(p[i:i+win]*w))/w.sum()*2;S[sel,x]=np.interp(fr[sel],F,s)
    D=20*np.log10(S+1e-9);v=np.clip((D+100)/80,0,1);im=np.stack([np.clip(v*2.2-.6,0,1),np.clip(v*1.8-.9,0,1)+.0*v,np.clip(1.6*v*(1.15-v),0,1)],2)
    I=Image.fromarray((im*255).astype(np.uint8));d=ImageDraw.Draw(I);e=20*np.log10(env(a,5)+1e-7);pk=np.maximum.reduceat(np.abs(a),(np.arange(W)*hop).astype(int));
    y=lambda q:H-1-(np.clip(q,-span,0)+span)/span*(H-1)
    d.line([(x,y(e[min(len(e)-1,int((x+.5)*hop))])) for x in range(W)],fill=(255,255,255),width=1)
    for f in(100,1000,10000):yy=int(np.argmin(np.abs(fr-f)));d.line([(0,yy),(6,yy)],fill=(120,255,120));d.text((8,yy-7),f'{f}',fill=(120,255,120),font=FT)
    st=next(s for s in(.01,.02,.05,.1,.2,.5,1,2,5) if L/s<=12)
    for k in range(1,int(L/st)+1):x=int(k*st/L*W);d.line([(x,H-6),(x,H)],fill=(255,220,0));d.text((x-10,H-20),f'{k*st:g}',fill=(255,220,0),font=FT)
    rms=np.sqrt((a*a).mean());X=np.abs(np.fft.rfft(a))**2;F=np.fft.rfftfreq(len(a),1/SR);b=lambda p,q:10*np.log10(X[(F>=p)&(F<q)].sum()/X.sum()+1e-9)
    d.text((40,2),f'{name}  {L:.2f}s peak {20*np.log10(np.abs(a).max()+1e-9):.1f} loud {kweight(a):.1f} | <180:{b(0,180):.0f} -500:{b(180,500):.0f} -2k:{b(500,2000):.0f} -6k:{b(2000,6000):.0f} >6k:{b(6000,3e4):.0f}',fill=(255,255,255),font=FT);return I
if __name__=='__main__':
    ims=[]
    for s in sys.argv[2:]:
        p,_,c=s.partition('@');a=load(p)
        if c:
            f,_,l=c.partition('+');i=int(float(f)*SR);a=a[i:i+int(float(l)*SR)] if l else a[i:]
        ims.append(view(a,p.split('/')[-1]+(('@'+c) if c else '')))
    n=len(ims);c=1 if n==1 else 2;r=-(-n//c);O=Image.new('RGB',(c*626,r*256),(70,70,70))
    for i,m in enumerate(ims):O.paste(m,(i%c*626+3,i//c*256+3))
    O.save(sys.argv[1])
