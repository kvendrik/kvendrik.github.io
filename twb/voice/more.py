# Lines added after tools/voice.py (27 December): cut, made equal in loudness, Ruth through the radio; also takes the line of the roof guard apart, because the view changes between its two sentences. python3 voice/more.py
import re,os,json,urllib.request,subprocess,wave,numpy as np
G=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));V=G+'/voice/more/';os.makedirs(V,exist_ok=True);SR=44100
T='/tmp/twb-extra/recordings.txt'
NEW=[('YOU','The doors are opening.','6otOMXKooLylszVh3CRp',0,9,'you21'),('RUTH','Count them for me.','fjjI0Wfr9E1f2ISWehjT',3.25,9,'ruth24')]
exec(re.search(r"^def load.*?(?=^def align)",open(G+'/tools/voice.py').read(),re.S|re.M).group(0));exec(re.search(r"^def write.*?(?=^rng)",open(G+'/tools/voice.py').read(),re.S|re.M).group(0))
L=json.load(open(G+'/src/lines.json'));rng=np.random.default_rng(9)
def save(name,b,key):
    write(V+'c.wav',b);subprocess.run(['ffmpeg','-v','error','-y','-i',V+'c.wav','-b:a','96k',f'{G}/sfx/voice/{name}.mp3'],check=True);L[key]=[name,round(len(b)/SR,2)];print(key,L[key])
for w,s,i,x0,x1,name in NEW:
    f=V+name+'.mp3'
    if not os.path.exists(f): u=re.findall(r'(address of the recording)\.com/[^"\\ ]*/'+i+r'/content\.mp3\?Expires=[^"\\ ]*',open(T,encoding='utf8').read())[-1];open(f,'wb').write(urllib.request.urlopen(u,timeout=30).read())
    a=load(f);I=islands(a);print(name,I);J=[(max(p,x0),min(q,x1)) for p,q in I if q>x0 and p<x1];x,y=J[0][0],J[-1][1]
    c=a[max(0,int((x-.04)*SR)):int((y+.14)*SR)].copy();r=np.sqrt((c[np.abs(c)>.1*np.abs(c).max()]**2).mean());c*=.09/r;n=int(.012*SR);c[:n]*=np.linspace(0,1,n);c[-4*n:]*=np.linspace(1,0,4*n);write(V+'a.wav',c)
    subprocess.run(['ffmpeg','-v','error','-y','-i',V+'a.wav','-af',F[w],'-ac','1','-ar',str(SR),V+'b.wav'],check=True);b=load(V+'b.wav');on=np.abs(b)>.02;b*=10**((-17 if w=='RUTH' else -18)/20)/np.sqrt((b[on]**2).mean())
    if w=='RUTH':
        p,q=int(.24*SR),int(.3*SR);n=p+len(b)+q;h=rng.normal(size=n);X=np.fft.rfft(h);fr=np.fft.rfftfreq(n,1/SR);X*=(fr>600)*np.exp(-(fr/3200)**2);h=np.fft.irfft(X,n);h/=h.std();z=np.zeros(n);z[p:p+len(b)]=np.tanh(b*1.15)/1.1;z+=h*.0055;m=int(.035*SR);e=np.exp(-np.linspace(0,7,m))
        for at in(0,n-m):z[at:at+m]+=h[at:at+m]*e*.10
        b=z
    save(name,b,w+': '+s)
old="YOU: Guard on the roof, with field glasses. And the sun's coming down on me."
if old in L:
    a=load(f'{G}/sfx/voice/{L[old][0]}.mp3');I=islands(a,gap=6);print(I);k=max(range(len(I)-1),key=lambda k:I[k+1][0]-I[k][1] if I[k][1]>1 else 0);c=(I[k][1]+I[k+1][0])/2;print('cut at',c)
    for n,s,p in (('you22',"YOU: Guard on the roof, with field glasses.",a[:int(c*SR)]),('you23',"YOU: And the sun's coming down on me.",a[int(c*SR):])):
        p=p.copy();m=int(.02*SR);p[:m]*=np.linspace(0,1,m);p[-m:]*=np.linspace(1,0,m);save(n,p,s)
    del L[old]
for k in ("YOU: One. Two. Three.","YOU: Thirty. Thirty-one."): L.pop(k,None)
said=re.findall(r"\['(RUTH|YOU)','((?:[^'\\]|\\.)*)'\]",open(G+'/src/mission.js').read());print('no voice:',[t for w,t in said if w+': '+t.replace("\\'","'") not in L]);S={w+': '+t.replace("\\'","'") for w,t in said};print('not used:',[k for k in L if k not in S])
json.dump(L,open(G+'/src/lines.json','w'),indent=0,ensure_ascii=False)
