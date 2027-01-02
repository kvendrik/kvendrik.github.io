# The sound of the film on the phone page: wind, the ember that crackles while he draws, his breath out over the valley, his sleeve. Only the game's own recordings (voice/sound.py).   python3 tools/site/waiting/sound.py <out.wav>
# Same length and same seam as the picture (join.py): the last .8 s goes over into the first.
import sys,os;HERE=os.path.dirname(os.path.abspath(__file__));ROOT=next(r for r in(HERE+'/../../..',HERE+'/../..') if os.path.exists(r+'/voice/sound.py'));out=os.path.abspath(sys.argv[1]);sys.path.insert(0,ROOT+'/voice')
import sound as s;from dsp import *
# film seconds (TIME in film.mjs): hand up 3.0-4.3, he draws 4.5-7.6, hand down 7.4-9.2, he blows 8.9-11
LEN,X=312/24,round(.8*24)/24;n=int(LEN*SR);t=np.arange(n)/SR;rng=np.random.default_rng(11)
s.put(s.piece('draw2',.1,1.6,.25,.35),4.55,-33,.02,bot=150,rate=.74)
for a,b,l in((4.5,7.5,-35.5),):
    c=rain(b-a,rng.random(110)*(b-a),np.exp(rng.normal(0,.9,110)),rng,nwave(.0001));s.put(filt(c,bp(1500,9000,1)),a,l,-.05,env_=([0,.6,b-a-.5,b-a],[0,1,1,0]))
s.put('exhale2',8.8,-29,bot=170,rate=.9)
s.cloth(3.05,1.2,-38,.3);s.cloth(7.7,1.3,-38,.3);s.put(s.thud(120,s=2),9.15,-41,.25)
H=np.stack([s.L[:n],s.R[:n]],1)
# the wind swells before he draws, holds its breath with him and comes back with the smoke
v=np.interp(t,[0,2.6,4.6,7.4,9.4,11.2,LEN],[.62,1,.60,.55,1.05,.80,.62]);W=np.zeros((n,2));g=s.GAME['wind'];lo=s.GAME['rumble']
for ch,off in((0,0.),(1,5.4)):
    i=(np.arange(n)+int(off*SR))%len(g);fc=np.clip(500+2300*v**1.7,350,9000);W[:,ch]=tv(g[i],lambda F,x:lp(fc[min(n-1,int(x*SR))],1)(F)**2)*db(-15.5+27*np.log10(v)+2)+lo[(np.arange(n)+int(off*SR))%len(lo)]*db(-15+30*np.log10(v))*.7
A=H+W*db(-31-max(kweight(W[:,0]),kweight(W[:,1])))
k=int(X*SR);L=n-k;u=np.linspace(0,1,k)[:,None];B=A[:L].copy();B[:k]=A[:k]*np.sin(u*np.pi/2)+A[L:L+k]*np.cos(u*np.pi/2)   # two different stretches of wind: equal power
B*=db(-19-max(kweight(B[:,0]),kweight(B[:,1])));pk=np.abs(B).max();B*=min(1,.7/pk)
import wave
with wave.open(out,'wb') as f:f.setnchannels(2);f.setsampwidth(2);f.setframerate(SR);f.writeframes((np.clip(B,-1,1)*32767).astype('<i2').tobytes())
for a in range(0,int(L/SR)+1):print(a,round(20*np.log10(np.sqrt((B[a*SR:(a+1)*SR]**2).mean())+1e-9),1),end=' | ')
print('peak',round(20*np.log10(np.abs(B).max()),1),'dB',round(L/SR,3),'s')
