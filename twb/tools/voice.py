# The spoken lines of the mission: fetches the two recordings, cuts them where the text says a new line starts, gives Ruth the radio, writes sfx/voice/*.mp3 and src/lines.json (text -> file, seconds)
import re,os,sys,json,wave,urllib.request,subprocess,numpy as np
G=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));V=G+'/voice/';SR=44100
T='/tmp/twb-extra/recordings.txt'
REC={'RUTH':'351ctNO3pddaL9ljB1Qa','YOU':'CJb85tpXcez2wMY6Hz6M'};MORE={'YOU2':'Ok00SbCYB2rag2pLnHiU'}
# checked with a speech recogniser (asr/hear2.py): Ruth first reads a bit of the stage direction aloud, and his recording goes its own way after 28 s, so his places are written down here
CUT={'RUTH':{0:(3.37,12.91)},'YOU':{0:(.16,1.23),1:(2.04,2.81),2:(3.62,5.40),3:(6.29,12.16),4:(13.18,16.16),5:(17.14,21.47),6:(22.46,24.25),7:(24.92,25.60),8:(26.33,27.89),9:('YOU2',5.7,8.64),10:(41.48,42.15),11:(43.03,44.00),12:(44.83,46.66),13:(47.46,48.76),14:('YOU2',4.4,5.3),15:('YOU2',0,3.5),16:(57.25,58.78),17:(59.57,61.83),18:(62.68,64.56),19:(71.87,73.96)}}
src=open(G+'/src/mission.js').read();said=[(a,b.replace("\\'","'")) for a,b in re.findall(r"\['(RUTH|YOU)','((?:[^'\\]|\\.)*)'\]",src)]
ORDER={'RUTH':["Before you look","What's the flag","Then use mark","Half flag, mark","Now see if","It should be empty","Then he's inside","Then he'll see","Good. Now","With that leg","Then another man","When families","That's what Garrow","Then he isn't","That's him","Not while","Go on, Martin","Don't let him","Stop him","Right.","Let the truck","How many","Last time"],
'YOU':["Wind took","Straight out","Hit. Flag","The next cable","That's all","Guard on","Flag's out","Roof's clear","You never","Ruth. There","Left leg","Lighter","Half flag. Mark","Missed","Down.","Five to","Nobody left","One. Two","Thirty. Thirty","Thirty-one. All"]}
def full(w,a):
    m=[t for x,t in said if x==w and t.startswith(a)]; assert len(m)==1,(w,a,m); return m[0]
if not os.path.exists(V+'YOU2.mp3'):
    s=open(T,encoding='utf8').read()
    for w,i in {**REC,**MORE}.items(): u=re.search(r'https://elevenlabsusercontent\.com/[^"\\ ]*/'+i+r'/content\.mp3\?Expires=[^"\\ ]*',s).group(0); open(V+w+'.mp3','wb').write(urllib.request.urlopen(u,timeout=30).read())
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
def islands(a,gap=9):
    h=SR//100;n=len(a)//h;e=np.sqrt((a[:n*h].reshape(n,h)**2).mean(1));on=e>max(e.max()*.02,.0015);out=[];st=None;q=0
    for i,o in enumerate(on):
        if o:
            if st is None:st=i
            q=0
        elif st is not None:
            q+=1
            if q>=gap:out.append((st,i-q+1));st=None
    if st is not None:out.append((st,n))
    return [(s/100,e/100) for s,e in out if e-s>=5]
def align(a,S):
    I=islands(a);n,m=len(I),len(S);ch=np.array([len(s) for s in S],float);rate=sum(e-s for s,e in I)/ch.sum();D=np.full((n+1,m+1),1e9);K=np.zeros((n+1,m+1),int);D[0,0]=0
    for j in range(1,m+1):
        for i in range(1,n+1):
            for k in range(j-1,i):
                if D[k,j-1]>=1e9:continue
                L=sum(e-s for s,e in I[k:i]);ex=ch[j-1]*rate;gap=(I[k][0]-I[k-1][1]) if k else 1;inner=max([I[x+1][0]-I[x][1] for x in range(k,i-1)] or [0])
                c=D[k,j-1]+((L-ex)/(.25+.3*ex))**2-1.6*min(gap,1.4)+1.8*inner
                if c<D[i,j]:D[i,j]=c;K[i,j]=k
    seg=[];i=n
    for j in range(m,0,-1):k=K[i,j];seg.append((I[k][0],I[i-1][1]));i=k
    return seg[::-1]
def write(p,a): 
    w=wave.open(p,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(a,-1,1)*32767).astype(np.int16).tobytes());w.close()
F={'RUTH':'highpass=f=280,highpass=f=280,acompressor=threshold=-26dB:ratio=5:attack=4:release=90:makeup=6dB,lowpass=f=3600,lowpass=f=4200','YOU':'highpass=f=70,acompressor=threshold=-28dB:ratio=3:attack=6:release=140:makeup=4dB'}
rng=np.random.default_rng(4);out={}
for w in REC:
    a=load(V+w+'.mp3');S=[full(w,x) for x in ORDER[w]];seg=align(a,S) if w=='RUTH' else [None]*len(S);prev=0
    for k,(s,xy) in enumerate(zip(S,seg)):
        xy=CUT[w].get(k,xy);src_=a
        if len(xy)==3:
            src_=load(V+xy[0]+'.mp3');J=[(max(p,xy[1]),min(q,xy[2])) for p,q in islands(src_) if q>xy[1] and p<xy[2]];xy=(J[0][0],J[-1][1])
        x,y=xy;c=src_[max(0,int((x-.04)*SR)):int((y+.14)*SR)].copy();r=np.sqrt((c[np.abs(c)>.1*np.abs(c).max()]**2).mean());c*=.09/r;f=int(.012*SR);c[:f]*=np.linspace(0,1,f);c[-4*f:]*=np.linspace(1,0,4*f);write(V+'a.wav',c)
        subprocess.run(['ffmpeg','-v','error','-y','-i',V+'a.wav','-af',F[w],'-ac','1','-ar',str(SR),V+'b.wav'],check=True);b=load(V+'b.wav');on=np.abs(b)>.02;b*=10**((-17 if w=='RUTH' else -18)/20)/np.sqrt((b[on]**2).mean())
        if w=='RUTH':
            p,q=int(.24*SR),int(.3*SR);n=p+len(b)+q;h=rng.normal(size=n);X=np.fft.rfft(h);fr=np.fft.rfftfreq(n,1/SR);X*=(fr>600)*np.exp(-(fr/3200)**2);h=np.fft.irfft(X,n);h/=h.std();z=np.zeros(n);z[p:p+len(b)]=np.tanh(b*1.15)/1.1;z+=h*.0055;L=int(.035*SR);e=np.exp(-np.linspace(0,7,L))
            for at in(0,n-L):z[at:at+L]+=h[at:at+L]*e*.10
            b=z
        name=f'{w.lower()}{k+1:02d}';write(V+'c.wav',b);subprocess.run(['ffmpeg','-v','error','-y','-i',V+'c.wav','-b:a','96k',f'{G}/sfx/voice/{name}.mp3'],check=True);out[w+': '+s]=[name,round(len(b)/SR,2)]
        print(f'{w} {x:6.2f}-{y:6.2f} gap {x-prev:4.2f} {len(s)/(y-x):5.1f} letters/s  {s[:60]}');prev=y
miss=[t for x,t in said if x+': '+t not in out];print('no voice yet:',miss);json.dump(out,open(G+'/src/lines.json','w'),indent=0,ensure_ascii=False)
