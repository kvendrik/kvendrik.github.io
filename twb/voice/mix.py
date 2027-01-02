import json,wave,numpy as np,subprocess,sys
sys.path.insert(0,'.'); import align
SR=44100; T=118; take=sys.argv[1] if len(sys.argv)>1 else 'B'
seg,_=align.align(f'opening/ruth{take}.wav'); R,_=align.load(f'opening/ruth{take}.wav'); Y,_=align.load('opening/youA.wav')
YOU=[("One.",.36,1.30),("Just me.",1.62,3.0),("The man who waved had a bad leg.",4.38,6.95),("The left one doesn't bend.",7.40,9.12)]
# start of the first sentence of each of her beats, and the pause before every next sentence
START=[8.6,18.6,29.4,40.0,50.0,71.6,82.0,93.2,108.2]
GAP=[[.7,.6],[.55],[1.5,.7],[.6,.55],[.6,.7],[.7,.6],[.45,.55],[.45,1.0],[.9]]
# sentences that were recorded again later: old text -> new text, file, from, to
C,_=align.load('opening/ruthC.wav'); NEW={'Halfway down, he stopped it.':('Just outside the station, he stopped it.',5.55,7.85),"That's him.":('Find him.',16.62,17.2)}
cues=[]; t=0; seen={}
ruth=np.zeros(T*SR); you=np.zeros(T*SR); radio=np.zeros(T*SR); clicks=[]
def put(dst,src,a,b,at,g=1.0):
    s=src[max(0,int((a-.03)*SR)):int((b+.10)*SR)].copy(); rms=np.sqrt((s[np.abs(s)>.1*np.abs(s).max()]**2).mean()); s*=(.09/rms)**.8; f=int(.012*SR); s[:f]*=np.linspace(0,1,f); s[-f*3:]*=np.linspace(1,0,f*3); i=int((at-.03)*SR); dst[i:i+len(s)]+=s*g
for (b,s),(a,e) in zip(align.S,seg):
    k=seen.get(b,0); t=START[b] if k==0 else t+GAP[b][k-1]; seen[b]=k+1
    if k==0: clicks.append(t-.28); first=t
    src=R
    if s in NEW: s,a,e=NEW[s]; src=C
    put(ruth,src,a,e,t); cues.append(dict(who='RUTH',text=s,start=round(t,2),end=round(t+e-a,2))); t+=e-a
    if k==len(align.BEATS[b])-1: clicks.append(t+.32); radio[int((first-.28)*SR):int((t+.32)*SR)]=1
for (s,a,e),at in zip(YOU,[58.9,60.1,64.6,67.7]):
    put(you,Y,a,e,at); cues.append(dict(who='YOU',text=s,start=at,end=round(at+e-a,2)))
cues.sort(key=lambda c:c['start'])
for p,q in zip(cues,cues[1:]): assert q['start']>p['end'],(p,q)
def save(p,a):
    w=wave.open(p,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a,-1,1)*32767).astype(np.int16).tobytes()); w.close()
def ff(i,o,f): subprocess.run(['ffmpeg','-v','error','-y','-i',i,'-af',f,'-ac','1','-ar',str(SR),o],check=True); return align.load(o)[0]
def level(a,db):
    on=np.abs(a)>.02; r=np.sqrt((a[on]**2).mean()); return a*(10**(db/20)/r)
save('tmp_r.wav',ruth); save('tmp_y.wav',you)
r=ff('tmp_r.wav','tmp_r2.wav','highpass=f=280,highpass=f=280,acompressor=threshold=-26dB:ratio=5:attack=4:release=90:makeup=6dB,lowpass=f=3600,lowpass=f=4200')
y=ff('tmp_y.wav','tmp_y2.wav','highpass=f=70,acompressor=threshold=-28dB:ratio=3:attack=6:release=140:makeup=4dB')
r=level(np.pad(r,(0,T*SR))[:T*SR],-17); y=level(np.pad(y,(0,T*SR))[:T*SR],-18)
rng=np.random.default_rng(4); n=T*SR
def band(lo,hi,seed):
    F=np.fft.rfft(np.random.default_rng(seed).normal(size=n)); f=np.fft.rfftfreq(n,1/SR); F*=(f>lo)*np.exp(-(f/hi)**2); a=np.fft.irfft(F,n); return a/np.sqrt((a**2).mean())
hiss=band(600,3200,1); m=np.convolve(radio,np.ones(400)/400,'same'); r=np.tanh(r*1.15)/1.1+hiss*m*.0055
for c in clicks:
    i=int(c*SR); L=int(.035*SR); e=np.exp(-np.linspace(0,7,L)); r[i:i+L]+=hiss[i:i+L]*e*.10
slow=lambda s,p: np.interp(np.arange(n)/SR,np.arange(0,T+p,p),np.random.default_rng(s).random(int(np.ceil((T+p)/p))))
wind=band(60,330,2)*(.35+.65*slow(5,2.7))+.16*band(500,1100,3)*slow(6,1.6)**2
np.save('opening/r.npy',r.astype(np.float32)); np.save('opening/y.npy',y.astype(np.float32)); json.dump([round(c,3) for c in clicks],open('opening/clicks.json','w'))
out=r+y+wind*.0085
save('opening/voice.wav',out); json.dump(cues,open('opening/cues.json','w'),indent=1)
subprocess.run(['ffmpeg','-v','error','-y','-i','opening/voice.wav','-b:a','128k',f'opening/voice-{take}.mp3'],check=True)
db=lambda a:20*np.log10(np.sqrt((a**2).mean())+1e-9)
print('peak',np.abs(out).max().round(3)); 
for c in cues: print(f"{c['start']:6.2f}-{c['end']:6.2f} {db(out[int(c['start']*SR):int(c['end']*SR)]):6.1f} dB {c['who']}: {c['text']}")
print('quiet 0-7 s',db(out[:7*SR]).round(1),' 36-39 s',db(out[36*SR+20000:39*SR]).round(1))
