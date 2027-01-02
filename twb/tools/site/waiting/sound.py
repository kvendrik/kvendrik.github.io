# The sound of the film on the phone page, two files that the page plays itself (a phone leaves a gap in the sound each time a film goes round):
#   phone-wind.mp3  wind that goes round without a seam, in its own time (31 s), so that one does not hear it repeat with the picture. Its beginning stands once more at the end, so any LOOP seconds of it make a perfect circle, whatever the mp3 puts before it
#   phone-hand.mp3  the ember that crackles while he draws, his breath out over the valley, his sleeve: as long as the film, silent where the film begins again
# Only the game's own recordings (voice/sound.py).   python3 tools/site/waiting/sound.py <folder>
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
def write(name,a):
    import subprocess;subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','112k',out+'/'+name],input=(np.clip(a,-1,1)*32767).astype('<i2').tobytes(),check=True);print(name,round(len(a)/SR,2),'s',round(os.path.getsize(out+'/'+name)/1e3),'kB, peak',round(20*np.log10(np.abs(a).max()),1),'dB')
LOUD=db(-19-max(kweight(H[:,0]),kweight(H[:,1])));H*=min(LOUD,.6/np.abs(H).max());e=np.ones(n);e[:int(.05*SR)]=np.linspace(0,1,int(.05*SR));q=int(.5*SR);f=int((LEN-X-.55)*SR);e[f:]=0;e[f-q:f]=np.linspace(1,0,q);write('phone-hand.mp3',(H*e[:,None])[:int((LEN-X)*SR)])
LOOP,M,G=31,4,.5;m=int((LOOP+M)*SR);t=np.arange(m)/SR;w=2*np.pi/LOOP;v=.80+.16*np.sin(2*w*t+.4)+.10*np.sin(5*w*t+2.1)+.06*np.sin(9*w*t+4.)   # gusts that are the same again after LOOP seconds
W=np.zeros((m,2));g=s.GAME['wind'];lo=s.GAME['rumble']
for ch,off in((0,0.),(1,5.4)):
    i=(np.arange(m)+int(off*SR))%len(g);fc=np.clip(500+2300*v**1.7,350,9000);W[:,ch]=tv(g[i],lambda F,x:lp(fc[min(m-1,int(x*SR))],1)(F)**2)*db(-15.5+27*np.log10(v)+2)+lo[(np.arange(m)+int(off*SR))%len(lo)]*db(-15+30*np.log10(v))*.7
k=M*SR;L=LOOP*SR;u=np.linspace(0,1,k)[:,None];A=W[:L].copy();A[:k]=W[:k]*np.sin(u*np.pi/2)+W[L:L+k]*np.cos(u*np.pi/2)   # two different stretches of wind over each other: equal power
A*=db(-27-max(kweight(A[:,0]),kweight(A[:,1])));write('phone-wind.mp3',np.concatenate([A,A[:int(G*SR)]]))
