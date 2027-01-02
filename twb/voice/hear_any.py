import sys,os,subprocess,wave,numpy as np
from pocketsphinx import Decoder,Config,get_model_path
P=get_model_path('en-us');d=Decoder(Config(hmm=os.path.join(P,'en-us'),dict=os.path.join(P,'cmudict-en-us.dict'),lm=os.path.join(P,'en-us.lm.bin'),logfn='/dev/null'))
for f in sys.argv[1:]:
    x=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout;d.start_utt();d.process_raw(b'\0'*9600+x+b'\0'*9600,full_utt=True);d.end_utt();print(os.path.basename(f),d.hyp().hypstr if d.hyp() else '-')
