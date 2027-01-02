# listens to voice files and compares with the text. python hear.py <list.json [[file,text]...]> <out.json>
import sys,json,re
from faster_whisper import WhisperModel
L=json.load(open(sys.argv[1]));m=WhisperModel(sys.argv[3] if len(sys.argv)>3 else 'tools/site/sounds-work/m',device='cpu',compute_type='int8',cpu_threads=3,local_files_only=True)
import subprocess,numpy as np
audio=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
norm=lambda s:re.sub(r"[^a-z0-9' ]+",' ',s.lower().replace('’',"'")).split()
out=[]
for f,t in L:
    seg,info=m.transcribe(audio(f),beam_size=5,language='en',condition_on_previous_text=False,word_timestamps=True,temperature=0)
    seg=list(seg);h=' '.join(s.text.strip() for s in seg);p=min([w.probability for s in seg for w in s.words] or [0]);ok=norm(h)==norm(t);out.append([f,t,h,ok,round(p,2),[(w.word.strip(),round(w.start,2),round(w.end,2)) for s in seg for w in s.words]]);print('ok ' if ok else 'DIFF',f.split('/')[-1],'|',t,'|',h if not ok else '','|',round(p,2),flush=True)
json.dump(out,open(sys.argv[2],'w'),indent=0)
