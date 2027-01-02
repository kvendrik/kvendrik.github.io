# The spoken count: 31 numbers cut out of one recording (it says 21 to 25 twice: the second time is left out) and set to the pace in which people climb out.
# writes sfx/voice/count.mp3 and src/count.js:  python3 voice/count/make.py
import subprocess,numpy as np,re,os
G=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));SR=44100
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
x=load(G+'/voice/count/count.mp3');f=SR//100;db=np.array([20*np.log10(np.sqrt((x[i:i+f]**2).mean())+1e-6) for i in range(0,len(x)-f,f)]);on=db>-40;seg=[];i=0
while i<len(on):
    if on[i]:
        j=i
        while j<len(on) and on[j:j+19].any(): j+=1
        seg.append((i,j));i=j
    else: i+=1
assert len(seg)==36,len(seg)
seg=seg[:25]+seg[30:]                                   # 1..25, 26..31
step=[1.25,1.15,1.0,.92,.88]+[.82]*4+[.78]*11+[.80]*6+[.86,.95,1.35,1.55]   # from one number to the next
assert len(step)==30
at=[0]
for k,s in enumerate(step): at.append(at[-1]+max(s,(seg[k][1]-seg[k][0])*.01+.11))
out=np.zeros(int((at[-1]+1.4)*SR),np.float32);PRE=int(.06*SR)
for (a,b),t in zip(seg,at):
    p=x[max(0,a*f-PRE):b*f+int(.10*SR)].copy();n=int(.03*SR);p[:n]*=np.linspace(0,1,n);p[-n:]*=np.linspace(1,0,n);o=int(t*SR);out[o:o+len(p)]+=p[:len(out)-o]
def lufs(a):
    r=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af','ebur128','-f','null','-'],input=a.astype(np.float32).tobytes(),capture_output=True).stderr.decode();return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1])
other=np.concatenate([load(f'{G}/sfx/voice/you{i:02d}.mp3') for i in range(1,21)]);g=lufs(other)-lufs(out)-1;out*=10**(g/20);pk=abs(out).max();print('gain',round(g,1),'peak',round(float(pk),2));out=np.tanh(out*1.0) if pk>.95 else out
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','80k',G+'/sfx/voice/count.mp3'],input=out.tobytes(),check=True)
T=[round(t+PRE/SR,2) for t in at]
T=[round(t-T[0],2) for t in T]
open(G+'/src/count.js','w').write('// The spoken count at the end (made by voice/count/make.py, do not change by hand): second at which each number begins, counted from the first number. One number, one person through the door.\n'
 f'export const COUNT={T};\n// seconds from families(T) (the doors of the cable car begin to open) to the first number\nexport const FIRST=6.5;\n// length of the recording sfx/voice/count.mp3; the first number begins {round(PRE/SR,2)} s after its start\nexport const LONG={round(len(out)/SR,2)},LEAD={round(PRE/SR,2)};\n'.replace(' ','') if False else
 '// The spoken count at the end (made by voice/count/make.py, do not change by hand): second at which each number begins, counted from the first number. One number, one person through the door.\nexport const COUNT='+str(T).replace(' ','')+';\n// seconds from families(T) to the first number\nexport const FIRST=6.5;\n// length of the recording sfx/voice/count.mp3, and where its first number begins\nexport const LONG=%.2f,LEAD=%.2f;\n'%(len(out)/SR,PRE/SR))
print(T)
