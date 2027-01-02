# Small tools for sound with nothing but numpy and ffmpeg: load, save, filters, bursts, ringing metal, rooms, measuring.
import numpy as np,subprocess,wave,os
SR=48000
def load(p,ch=1,sr=SR):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac',str(ch),'-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(np.float64)
    return a.copy() if ch==1 else a.reshape(-1,ch).copy()
def wav(p,a,sr=SR):
    a=np.asarray(a);a=a[:,None] if a.ndim==1 else a;w=wave.open(p,'wb');w.setnchannels(a.shape[1]);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(a,-1,1)*32767).round().astype('<i2').tobytes());w.close()
def mp3(p,a,rate='112k',sr=SR):
    wav(p+'.tmp.wav',a,sr);subprocess.run(['ffmpeg','-v','error','-y','-i',p+'.tmp.wav','-b:a',rate,p],check=True);os.remove(p+'.tmp.wav')
db=lambda x:10**(x/20)
def filt(a,f):                       # f(frequencies)->gain: any curve, zero phase
    n=len(a);N=1<<int(np.ceil(np.log2(n*1.5+64)));F=np.fft.rfftfreq(N,1/SR);return np.fft.irfft(np.fft.rfft(a,N)*f(F),N)[:n]
def causal(a,f):                     # the same curve, but with least phase: nothing before the hit
    n=len(a);N=1<<int(np.ceil(np.log2(n*2+4096)));F=np.fft.rfftfreq(N,1/SR);m=np.log(np.maximum(np.abs(f(F)),1e-5));c=np.fft.irfft(m,N);w=np.zeros(N);w[0]=1;w[1:N//2]=2;w[N//2]=1;H=np.exp(np.fft.rfft(c*w,N));return np.fft.irfft(np.fft.rfft(a,N)*H,N)[:n]
def lp(fc,o=2):return lambda F:1/np.sqrt(1+(F/fc)**(2*o))
def hp(fc,o=2):return lambda F:np.where(F>0,1/np.sqrt(1+(fc/np.maximum(F,1e-3))**(2*o)),0)
def bp(a,b,o=2):x,y=hp(a,o),lp(b,o);return lambda F:x(F)*y(F)
def bell(fc,g,q=1):return lambda F:1+(db(g)-1)*np.exp(-.5*(np.log2(np.maximum(F,1)/fc)*q*2)**2)
def mul(*fs):
    def f(F):
        r=1.
        for g in fs:r=r*g(F)
        return r
    return f
def tt(d):return np.arange(int(d*SR))/SR
def noise(d,rng):return rng.standard_normal(int(d*SR))
def decay(d,rise,tau):t=tt(d);return (1-np.exp(-t/max(rise,1e-6)))*np.exp(-t/tau)
def modes(d,list_,rng=None,hit=.0002):  # ringing: [frequency, level dB, seconds to fall 60 dB]
    t=tt(d);o=np.zeros(len(t))
    for f,l,r in list_:o+=db(l)*np.exp(-6.91*t/r)*np.sin(2*np.pi*f*t+(rng.uniform(0,6.28) if rng else 0))
    return o*(1-np.exp(-t/hit))
def mix(*L,d=None):                 # (sound, at seconds, dB) ...
    n=int(d*SR) if d else max(int(round(at*SR))+len(a) for a,at,l in L);o=np.zeros(n)
    for a,at,l in L:
        i=int(round(at*SR));a=a[max(0,-i):];i=max(0,i);a=a[:n-i];o[i:i+len(a)]+=a*db(l)
    return o
def conv(a,b):
    n=len(a)+len(b)-1;N=1<<int(np.ceil(np.log2(n)));return np.fft.irfft(np.fft.rfft(a,N)*np.fft.rfft(b,N),N)[:n]
def smooth(x,k):
    k=max(1,int(k));c=np.concatenate([[0],np.cumsum(x)]);i=np.arange(len(x));a=np.clip(i-k//2,0,len(x));b=np.clip(i-k//2+k,0,len(x));return np.maximum(c[b]-c[a],0)/np.maximum(b-a,1)
def env(a,ms=5):return np.sqrt(smooth(a*a,ms*SR/1000)+1e-14)
def peak(a,l):return a/np.abs(a).max()*db(l)
def fade(a,i=.001,o=.02):
    a=a.copy();n=int(i*SR);m=int(o*SR)
    if n:a[:n]*=np.linspace(0,1,n)
    if m:a[-m:]*=np.linspace(1,0,m)**2
    return a
def res(a,r):                        # another speed: r>1 = shorter and higher
    return np.interp(np.arange(0,len(a)-1,r),np.arange(len(a)),a)
def sat(a,k):return np.tanh(a*k)/np.tanh(k)
def kweight(a):                      # how loud it seems (LUFS): mean of the loudest 400 ms
    def f(F):return hp(38,1)(F)*hp(38,1)(F)*(1+(db(4)-1)*(F**2/(F**2+1500**2)))
    b=filt(np.concatenate([a,np.zeros(int(.4*SR))]),f);return -.691+10*np.log10(max(smooth(b*b,.4*SR).max(),1e-12))
def onset(a,k=.05):
    e=np.abs(a);return int(np.argmax(e>e.max()*k))
def tv(a,g,win=1024):                # a filter that changes in time: g(F,t)->gain (F: list, t: seconds of the middle of the window)
    h=win//4;w=np.hanning(win+1)[:-1];p=np.pad(a,(win,2*win));o=np.zeros(len(p));F=np.fft.rfftfreq(win,1/SR)
    for i in range(0,len(p)-win,h):o[i:i+win]+=np.fft.irfft(np.fft.rfft(p[i:i+win]*w)*g(F,max(0,(i-win/2)/SR)),win)*w
    return o[win:win+len(a)]/1.5
def far(m,wet=0):                    # what cold dry air leaves of a sound after m metres (about 30 dB a kilometre at 4 kHz, with the square of the frequency below, slower above)
    return lambda F:db(-(m/1000)*30*(F/4000)**1.4)*lp(9000,1)(F)
def cut(a,f,l,i=.002,o=.02):x=int(f*SR);return fade(a[x:x+int(l*SR)],i,o)
def nwave(T=.00022):                 # pressure of a supersonic bullet: up at once, straight down, up at once
    n=max(4,int(T*SR*8));x=np.concatenate([np.zeros(16),np.linspace(1,-1,n),np.zeros(16)]);k=np.exp(-.5*(np.arange(-24,25)/8)**2);x=np.convolve(x,k/k.sum(),'same');return x[::8]
def rain(d,when,amp,rng,kern=None):  # many small hits: times (s) and strengths
    o=np.zeros(int(d*SR)+400);i=(np.asarray(when)*SR).astype(int);ok=(i>=0)&(i<int(d*SR));np.add.at(o,i[ok],np.asarray(amp)[ok]);return conv(o,nwave() if kern is None else kern)[:int(d*SR)]
