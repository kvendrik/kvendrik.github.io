import wave,numpy as np,re,sys
from pocketsphinx import Decoder,Config
U='one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty'.split()
g='#JSGF V1.0;\ngrammar n;\npublic <n> = '+' | '.join(U)+' | twenty (one|two|three|four|five|six|seven|eight|nine) | thirty (one|two|three|four|five|six);\n'
from pocketsphinx import get_model_path
import os
P=get_model_path('en-us')
c=Config(hmm=os.path.join(P,'en-us'),dict=os.path.join(P,'cmudict-en-us.dict'),lm=None,logfn='/dev/null');d=Decoder(c);d.add_jsgf_string('n',g);d.activate_search('n')
w=wave.open(sys.argv[1]);x=np.frombuffer(w.readframes(w.getnframes()),np.int16);sr=16000
f=160;y=x/32768;db=np.array([20*np.log10(np.sqrt((y[i:i+f]**2).mean())+1e-6) for i in range(0,len(y)-f,f)]);on=db>-40;seg=[];i=0
while i<len(on):
    if on[i]:
        j=i
        while j<len(on) and on[j:j+19].any(): j+=1
        seg.append((i,j));i=j
    else: i+=1
for k,(a,b) in enumerate(seg):
    p=x[max(0,a-12)*f:(b+12)*f];p=np.concatenate([np.zeros(3200,np.int16),(p*min(4,20000/max(1,abs(p).max()))).astype(np.int16),np.zeros(3200,np.int16)])
    d.start_utt();d.process_raw(p.tobytes(),full_utt=True);d.end_utt();h=d.hyp();print(k+1,round(a*.01,2),round((b-a)*.01,2),h.hypstr if h else '-',end=' | ')
