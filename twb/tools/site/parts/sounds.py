# All sounds and spoken lines of the game as single pieces for the Studio, made again from the game's own files.   sh tools/heavy.sh python3 tools/site/parts/sounds.py
#   -> tools/site/parts/sounds.json (entries for the manifest), tools/site/site/sound.html, site/voice/*.mp3, site/sounds/*.mp3 (all of site/ belongs into public/twb/)
#   python3 tools/site/parts/sounds.py check   only compares and reports: texts, files that nobody plays, recordings that are there twice
# From: view/sound.html (list of the pieces that the game's sound desk plays), src/lines.json + sfx/voice (lines on the ledge), src/count.js, assets/opening/cues.json + voice/opening (the recordings of the opening, ready as voice/mix.py leaves them), voice/sound.py (the hands of the opening).
import sys,os,re,json,shutil,subprocess,hashlib,glob,wave
import numpy as np
G=os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))));SITE=G+'/tools/site/site/';HERE=G+'/tools/site/parts/';B='/twb/'
rd=lambda f:open(G+'/'+f,encoding='utf8').read();js=lambda f:json.loads(rd(f))
def load(p,sr=44100,ch=1):a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac',str(ch),'-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float);return a if ch==1 else a.reshape(-1,ch)
def mp3(p,a,sr,rate):
    a=np.asarray(a);ch=1 if a.ndim==1 else a.shape[1];os.makedirs(os.path.dirname(p),exist_ok=True);subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac',str(ch),'-i','-','-map_metadata','-1','-b:a',rate,p],input=a.astype(np.float32).tobytes(),check=True)
def soft(a,sr,i=.008,o=.03):a=np.array(a,float);n,m=int(i*sr),int(o*sr);w=np.ones(len(a));w[:n]=np.linspace(0,1,n);w[-m:]=np.minimum(w[-m:],np.linspace(1,0,m));return a*(w if a.ndim==1 else w[:,None])
peak=lambda a:20*np.log10(np.abs(a).max()+1e-9);short=lambda s,n=46:s if len(s)<=n else s[:n].rsplit(' ',1)[0].rstrip(',.')+' …'
# ---- what the game says: the script of the mission (src/mission.js), in its order; texts of the opening; the text of the story
SAID=[(a,b.replace("\\'","'")) for a,b in re.findall(r"\['(RUTH|YOU)','((?:[^'\\]|\\.)*)'\]",rd('src/mission.js'))];LINES=js('src/lines.json');CUES=js('assets/opening/cues.json')
ONES='One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen Twenty'.split();word=lambda n:ONES[n-1] if n<21 else('Twenty' if n<30 else 'Thirty')+('' if n%10==0 else '-'+ONES[n%10-1].lower())   # as word() in src/mission.js
COUNT=len(json.loads(re.search(r'COUNT=(\[.*?\])',rd('src/count.js')).group(1)));COUNTED=' '.join(word(n)+'.' for n in range(1,COUNT+1))

def voices():
    A=[];D=SITE+'voice/';shutil.rmtree(D,ignore_errors=True);os.makedirs(D);rows={'RUTH':[], 'YOU':[]}
    # the opening: Ruth through her radio and him, as they lie in the mix (voice/mix.py leaves r.npy and y.npy, voice/sound.py adds them to the sound of the opening at .985, with a squelch where the radio opens and shuts)
    SR=44100;r=np.load(G+'/voice/opening/r.npy').astype(float)*.985;y=np.load(G+'/voice/opening/y.npy').astype(float)*.985;clicks=js('voice/opening/clicks.json');q=squelch(clicks,len(r));n={'RUTH':0,'YOU':0}
    for k,c in enumerate(CUES):
        w=c['who'];n[w]+=1;a,b=c['start'],c['end'];before=max([p['end'] for p in CUES[:k]] or [0]);after=min([p['start'] for p in CUES[k+1:]] or [118]);f=max(a-.10,(before+a)/2);t=min(b+.22,(after+b)/2+.05)
        if w=='RUTH':
            for x in clicks:
                if a-.32<x<a:f=x-.02           # the radio opens
                if b<x<b+.40:t=x+.20           # and shuts
        s=(r+q if w=='RUTH' else y)[int(f*SR):int(t*SR)];name=f"{w.lower()}-opening-{n[w]:02d}";mp3(D+name+'.mp3',soft(s,SR),SR,'96k');rows[w].append(dict(id='voice:'+name,kind='voice',label=short(c['text']),group='Ruth, opening' if w=='RUTH' else 'You',src=B+f'voice/{name}.mp3',transcript=c['text']))
    # on the ledge: the files of the game as they are, in the order in which they are said
    seen=set()
    for w,t in SAID:
        l=LINES.get(w+': '+t)
        if not l or l[0] in seen:continue
        seen.add(l[0]);name=re.sub(r'(\d+)',r'-\1',l[0]);shutil.copyfile(f'{G}/sfx/voice/{l[0]}.mp3',D+name+'.mp3');rows[w].append(dict(id='voice:'+name,kind='voice',label=short(t),group='Ruth, on the ledge' if w=='RUTH' else 'You',src=B+f'voice/{name}.mp3',transcript=t))
    shutil.copyfile(G+'/sfx/voice/count.mp3',D+'count.mp3');return rows['RUTH']+rows['YOU']+[dict(id='voice:count',kind='voice',label='He counts the people, one to thirty-one',group='Count',src=B+'voice/count.mp3',transcript=COUNTED)]

# ---- the hands of the opening: voice/sound.py itself is run up to the voices, with three stems kept apart (wind and cloth, hands, radio clicks). Nothing of it is written
STEM={}
def opening():
    if STEM:return STEM
    s=rd('voice/sound.py');old=os.getcwd();os.chdir(G+'/voice');ns={'__file__':G+'/voice/sound.py','__name__':'studio'}
    head,body=s.split("if __name__=='__main__':\n");body='\n'.join(l[4:] if l.startswith('    ') else l for l in body.split('\n'))
    assert body.count('# ---- 0 to 25.5')==1 and body.count('# ---- voices')==1 and body.count('for c in json.load(open(\'opening/clicks.json\')):put(')==1
    a,b=body.split('# ---- 0 to 25.5');b,c=b.split('# ---- voices');clicks=next(l for l in c.split('\n') if l.startswith('for c in json.load'))
    try:
        sys.argv=[sys.argv[0]];exec(compile(head,'sound.py','exec'),ns);exec(compile(a,'sound.py wind','exec'),ns);ns['L'][:]=0;ns['R'][:]=0
        exec(compile('#'+b,'sound.py hands','exec'),ns);STEM['hands']=np.stack([ns['L'],ns['R']],1).copy();ns['L'][:]=0;ns['R'][:]=0
        exec(compile(clicks,'sound.py clicks','exec'),ns);STEM['clicks']=np.stack([ns['L'],ns['R']],1).copy();STEM['sr']=ns['SR']
    finally:os.chdir(old)
    return STEM
def squelch(clicks,n):   # mono, 44100
    S=opening();a=S['clicks'].mean(1);return np.pad(np.interp(np.arange(0,len(a)-1,S['sr']/44100),np.arange(len(a)),a),(0,n))[:n]
# name, label, from and to in the opening (seconds)
HANDS=[('drag','Draws on the cigarette',.55,3.15),('blow','Breathes the smoke out',3.85,6.45),('press-out','Presses the cigarette out',18.0,18.98),('tin-open','The tin opens',20.02,20.75),('stub','The stub falls into the tin',22.1,22.45),('tin-shut','The tin shuts',22.6,23.49),('canvas-straps','The straps of the canvas',28.2,29.25),('canvas-open','The canvas rolls open',29.25,32.05),('rifle-lift','Lifts the rifle out of the snow',41.25,43.55),('stock','The stock swings round and locks',44.6,46.6),('suppressor-on','Sets the suppressor on the barrel',49.85,52.75),('suppressor-turn','Screws the suppressor on',52.85,57.3),('suppressor-last','The last turn of the suppressor',61.45,62.75),('bipod','Folds the bipod down',64.55,65.99),('feet','Lifts the rifle and sets it on its feet',67.2,69.4),('radio','Puts the radio beside the rifle',69.85,71.25),('lie-down','Lies down behind the rifle',71.3,73.65),('out-of-breath','Out of breath',73.65,80.1),('cap','The lens cap flips up',81.2,82.58),('frost','Rubs the frost off the lens',82.6,87.2),('bolt-open','Opens the bolt',92.35,93.86),('round-out','Takes a round out of the canvas',94.55,95.1),('round-in','Pushes the round in',97.4,99.1),('bolt-shut','Shuts the bolt',101.3,103.1)]
# as loud as they are in the opening, with the same rounding of the loudest knocks as at the end of voice/sound.py
def hands():
    S=opening();SR=S['sr'];h=S['hands'];D=SITE+'sounds/';shutil.rmtree(D,ignore_errors=True);A=[]
    for n,label,a,b in HANDS:
        s=soft(h[int(a*SR):int(b*SR)],SR,.02,.06);s=np.sign(s)*np.where(np.abs(s)<.62,np.abs(s),.62+.27*np.tanh((np.abs(s)-.62)/.27));print(f'{n:16s} {b-a:5.2f} s  loudest {peak(s):6.1f} dB');assert peak(s)>-45,n
        mp3(D+f'opening-{n}.mp3',s,SR,'112k');A.append(dict(id='sound:opening-'+n,kind='sound',label=label,group='Sounds of the opening',src=B+f'sounds/opening-{n}.mp3'))
    return [dict(id='sound:opening',kind='sound',label='The whole sound of the opening',group='Sounds of the opening',src=B+'assets/opening/sound.mp3')]+A
def desk():
    L=json.loads(re.search(r'<script type="application/json" id="pieces">(.*?)</script>',rd('view/sound.html'),re.S).group(1));os.makedirs(SITE,exist_ok=True);shutil.copyfile(G+'/view/sound.html',SITE+'sound.html')
    A=[dict(id='sound:'+n,kind='sound',label=l,group=g,frame=B+'sound.html?play='+n) for n,g,l,_ in L];I={a['id'] for a in A}
    for a in A:
        r=['sound:'+x for x in REL.get(a['id'][6:],'').split()];assert set(r)<=I,r
        if r:a['related']=r
    return A
REL={'shot':'round garrow bolt near','round':'shot bolt hit-sign','garrow':'shot hit-man heartbeat','bolt':'bolt-up bolt-back bolt-forward bolt-down case','bolt-back':'case bolt','case':'bolt-back','reload':'magazine-out magazine-in magazine-tap reload-last','reload-last':'bolt magazine-out magazine-in magazine-tap reload','near':'near-snow their-rifle','near-snow':'near','their-rifle':'near','breath':'breath-out breath-in breath-strain breath-gasp heartbeat','wind':'rumble whistle cloth flag-rope flag ski-sign sheet tarpaulin ice','flag':'tarpaulin flag-rope','people':'window door'}

def check():
    import difflib
    print('\n== texts');T={w+': '+t for w,t in SAID};files={os.path.basename(f)[:-4] for f in glob.glob(G+'/sfx/voice/*.mp3')};used={v[0] for v in LINES.values()}
    print('said, but no recording:',sorted(T-set(LINES)) or 'none');print('recorded and listed, but never said:',sorted(set(LINES)-T) or 'none');print('listed, but the file is missing:',sorted(used-files) or 'none');print('files nobody plays:',', '.join(f'{f} ({os.path.getsize(f"{G}/sfx/voice/{f}.mp3")//1000} KB)' for f in sorted(files-used-{'count'})) or 'none')
    for k,(f,s) in LINES.items():
        d=len(load(f'{G}/sfx/voice/{f}.mp3'))/44100
        if abs(d-s)>.12:print('length differs',f,s,round(d,2))
    norm=lambda s:re.sub(r'\s+',' ',s).strip();story=norm(' '.join(x for b in js('story.json')['beats'] for x in re.findall(r'(?:RUTH|YOU)[^:\n]*: "([^"]*)"',b['heard'])))
    for w,t in [(c['who'],c['text']) for c in CUES]+SAID:
        if norm(t) not in story:print('not in story.json word for word:',w,'|',t,'| nearest:',(difflib.get_close_matches(t,re.split(r'(?<=[.?!]) ',story),1,.3) or ['-'])[0])
    said=' '.join(t for _,t in [(c['who'],c['text']) for c in CUES]+SAID);print('in story.json, never said:',[x for x in re.split(r'(?<=[.?!]) ',story) if x not in said and not x.startswith('(')] or 'none')
    a,b=js('voice/opening/cues.json'),CUES;print('cues.json of the mix and of the game:','the same' if a==b else 'DIFFERENT')
    print('\n== the same recording twice (compared sample by sample at the best shift, 1 = identical)');SR=16000;P={};S=json.loads('{'+re.sub(r'(\w+):\[',r'"\1":[',re.search(r'SFX=\{(.*?)\};',rd('src/sfx.js'),re.S).group(1)).replace('[.','[0.')+'}');g=load(G+'/sfx/game.mp3',SR)
    for n,v in S.items():P['game/'+n]=g[int((v[0])*SR):int((v[0]+min(v[1],4))*SR)]
    for f in sorted(glob.glob(G+'/sfx/voice/*.mp3')+glob.glob(SITE+'voice/*-opening-*.mp3')+glob.glob(SITE+'sounds/*.mp3')):P[os.path.relpath(f,G)]=load(f,SR)[:SR*4]
    N=1<<17;K=list(P);F={k:np.fft.rfft(P[k],N) for k in K};E={k:np.sqrt((P[k]**2).sum()) for k in K};hit=0
    for i,a in enumerate(K):
        for b in K[i+1:]:
            if not .5<len(P[a])/max(1,len(P[b]))<2:continue
            c=np.abs(np.fft.irfft(F[a]*np.conj(F[b]),N)).max()/(E[a]*E[b]+1e-9)
            if c>.8:hit+=1;print(f'  {a}  =  {b}   {c:.3f}')
    print('pairs:',hit);H={}
    for f in glob.glob(G+'/sfx/**/*.mp3',recursive=True)+glob.glob(G+'/voice/**/*.mp3',recursive=True):H.setdefault(hashlib.sha1(open(f,'rb').read()).hexdigest(),[]).append(os.path.relpath(f,G))
    print('same bytes:',[v for v in H.values() if len(v)>1])
    play=rd('src/play.js');t=rd('src/play-sound.js');q=lambda x:set(re.findall(r"'([a-z]\w*)'",x));names=q(re.search(r'SOUND=\{[^}]*\}',play).group(0)).union(*(q(x) for x in re.findall(r'(?:sound(?:\?\.)?|tell)\(([^)]*)\)',play+rd('src/mission.js')+rd('src/marksman.js'))))
    HIT=dict(re.findall(r"(\w+):'(\w+)'",re.search(r'const HIT=\{(.*?)\}',t).group(1)));PLAY=set(re.findall(r'(?:^|[,{])\s*(\w+):\(',re.search(r'const PLAY=\{(.*?)\};\n',t,re.S).group(1)));sayd={HIT[n] for n in names if n in HIT}
    print('\n== names of the desk that the game never calls:',', '.join(sorted(PLAY-names|{n for n,v in HIT.items() if v not in sayd})),'| second names for the same sound:',', '.join(sorted(n for n,v in HIT.items() if v in sayd and n not in names)));print('called, but the desk does not know them:',', '.join(sorted(names-PLAY-set(HIT)-{'count','in','out'})) or 'none')
if __name__=='__main__':
    if 'check' not in sys.argv:
        A=desk()+hands()+voices();assert len({a['id'] for a in A})==len(A)
        for a in A:
            f=a.get('src') or a['frame'];f=f.split('?')[0].replace(B,'');assert os.path.exists(SITE+f) or os.path.exists(G+'/'+f),f
        json.dump(A,open(HERE+'sounds.json','w'),indent=1,ensure_ascii=False);print(len(A),'pieces:',{g:sum(a['group']==g for a in A) for g in dict.fromkeys(a['group'] for a in A)})
        print('site/voice',round(sum(os.path.getsize(f) for f in glob.glob(SITE+'voice/*'))/1e6,2),'MB, site/sounds',round(sum(os.path.getsize(f) for f in glob.glob(SITE+'sounds/*'))/1e6,2),'MB')
    else:check()
