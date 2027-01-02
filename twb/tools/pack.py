# Puts the game together as a folder of files that an artifact page can serve. Use sh tools/pack.sh, which calls this in short pieces.
#   python3 tools/pack.py jobs            how many nets and pictures still have to be made light
#   python3 tools/pack.py work 50         makes them for about 50 seconds (ends with 3 when there is more to do)
#   python3 tools/pack.py write pack-new  writes the folder
# What gets how light stands in tools/light.json. Everything made is kept in pack-cache/ under a name that follows from what went in, so only what changed is made again.
# Files of the pack: scripts, pictures and sounds as they are; nets and packed pictures as text in .json (one line about what is in it, then lines of 91 different signs): src/lean.js unwraps them while they arrive. Limits of an artifact page: 32 MB a file, 64 MB and 256 files an upload.
import sys,os,io,re,json,struct,base64,shutil,hashlib,gzip,glob,subprocess,time
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
G=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T=G+'/tools'; CACHE=G+'/pack-cache'; os.makedirs(CACHE,exist_ok=True)
CFG=json.load(open(T+'/light.json')); sha=lambda *a:hashlib.sha1(b'|'.join(x if isinstance(x,bytes) else json.dumps(x,sort_keys=True).encode() for x in a)).hexdigest()
files=[l.strip() for l in open(os.environ.get('LIST',T+'/files.txt')) if l.strip()]   # the browser itself told us which files it asked for (tools/files.mjs)
need=[x for x in ('assets/opening/hands.glb','assets/opening/props.glb','assets/place/scope_s.webp','assets/place/scope.webp','out/men/men.glb','src/play.js','vendor/package/build/three.webgpu.js') if x not in files]
if need and not os.environ.get('LIST'): sys.exit('tools/files.txt is not complete, '+need[0]+' is missing: sh tools/heavy.sh node tools/files.mjs tools/files.txt')
files=sorted(set(files+CFG.get('also',[])+['src/lines.json']+[os.path.relpath(x,G) for x in glob.glob(G+'/sfx/voice/*.mp3')]))
rd=lambda f:open(f if f[0]=='/' else G+'/'+f,'rb').read()
# scripts that were added since files.txt was made: whatever a script of the game imports belongs to it
def imports():
    L=[f for f in files if f.startswith('src/') and f.endswith('.js')]+['view/play.html']; done=set(files)
    while L:
        f=L.pop()
        for x in re.findall(r"(?:from|import)\s*\(?\s*'(\.\.?/[^']+\.js)'",rd(f).decode()):
            n=os.path.normpath(os.path.join(os.path.dirname(f),x))
            if n not in done and os.path.exists(G+'/'+n): done.add(n); files.append(n); L.append(n); print('also',n)
imports(); files.sort()
JOBS=[]   # (seconds it may take, key, what, function)
# ---- nets
LIGHTVER=hashlib.sha1(rd('tools/light.mjs')).hexdigest()
def net(f,rule):
    k=sha(rd(f),rule,LIGHTVER); out=f'{CACHE}/n-{k}.glb'
    if not os.path.exists(out):
        def go():
            tmp=out+f'.{os.getpid()}'; r=subprocess.run(['node',T+'/light.mjs',G+'/'+f,tmp,json.dumps(rule)],capture_output=True,text=True)
            if r.returncode: sys.exit(f+'\n'+r.stderr[-2000:])
            os.rename(tmp,out); open(out+'.txt','w').write(r.stdout); print(r.stdout.strip(),flush=True)
        JOBS.append(('net',f,rule,go,out))
    return out
# ---- pictures
def fit(w,h,m,step=12):   # longest side m, both sides a multiple of the blocks of phones (6) and of computers (4)
    k=min(1,m/max(w,h)); a,b=(max(step,round(x*k/step)*step) for x in (w,h)); return a,b
def ktx(src,m,srgb,normal,q,wrap,block=None,exact=False,flip=False,name='',levels=0,filt=None):
    im=Image.open(io.BytesIO(src)); w,h=im.size
    if exact: W,H=w,h; block=block or ('6x6' if w%6==0 and h%6==0 and w%4==0 and h%4==0 else '4x4' if w%4==0 and h%4==0 else None)
    elif max(w,h)<=320 and w%4==0 and h%4==0: W,H=w,h; block=block or '4x4'
    else: W,H=fit(w,h,m); block=block or '6x6'
    if not block: sys.exit(f'{name}: {w} x {h} is not a multiple of 4')
    k=sha(src,[W,H,srgb,normal,q,wrap,block,'v3']+(['flip'] if flip else [])+([levels,filt] if levels or filt else [])); out=f'{CACHE}/p-{k}.ktx2'
    if not os.path.exists(out):
        def go():
            p=Image.open(io.BytesIO(src)); p=p.convert('RGBA' if 'A' in p.getbands() else 'RGB')
            if (W,H)!=p.size:
                e=16*max(1,round(p.size[0]/W)); a=np.asarray(p); a=np.pad(a,((e,e),(e,e),(0,0)),mode='wrap' if wrap else 'edge'); p2=Image.fromarray(a); p=p2.resize((W,H),Image.LANCZOS,box=(e,e,e+p.size[0],e+p.size[1]))
                if normal: a=np.asarray(p).astype(np.float32)/127.5-1; a/=np.maximum(1e-6,np.linalg.norm(a[...,:3],axis=2,keepdims=True)); p=Image.fromarray(np.clip(np.round((a[...,:3]+1)*127.5),0,255).astype(np.uint8))
            if flip: p=p.transpose(Image.FLIP_TOP_BOTTOM)   # a compressed picture cannot be turned while loading: v goes up, as with TextureLoader
            tmp=out+f'.{os.getpid()}'; t=f'{CACHE}/{k}.{os.getpid()}.png'; p.save(t,compress_level=1); c=[T+'/basis/basisu',f'-ldr_{block}i','-quality',str(q),'-xuastc_zstd','-effort','3' if W*H<1.5e6 else '1','-mipmap','-max_threads','4']+([] if wrap else ['-mip_clamp'])+(['-mip_smallest',str(max(W,H)>>levels-1)] if levels else [])+(['-mip_filter',filt] if filt else [])+([] if srgb else ['-tl','-mip_linear'])+(['-normal_map','-mip_renorm'] if normal else [])+[t,'-output_file',tmp]
            r=subprocess.run(c,capture_output=True,text=True); os.remove(t)
            if r.returncode or not os.path.exists(tmp): sys.exit(name+'\n'+(r.stdout+r.stderr)[-1500:])
            os.rename(tmp,out); print(name,(w,h),'->',(W,H),block,f'{len(src)/1e3:.0f} -> {os.path.getsize(out)/1e3:.0f} KB',flush=True)
        JOBS.append(('pic',name,(W,H),go,out))
    return out
def webp(src,m,srgb,normal,q,wrap,exact=False,name=''):   # for computers: a picture as webp, pressed by the graphics card while loading (src/press.js). A normal map becomes a grey picture twice as wide: x left, y right
    im=Image.open(io.BytesIO(src)); w,h=im.size; W,H=(w,h) if exact or (max(w,h)<=320 and w%4==0 and h%4==0) else fit(w,h,m)
    if W%4 or H%4: sys.exit(f'{name}: {w} x {h} is not a multiple of 4')
    alpha='A' in im.getbands() and not normal and im.getchannel('A').getextrema()[0]<255; facts={'k':'img',**({'pair':1} if normal else {}),**({'alpha':1} if alpha else {})}
    if exact and im.format=='WEBP' and not normal: return None,facts
    k=sha(src,[W,H,srgb,normal,q,wrap,'w1']); out=f'{CACHE}/w-{k}.webp'
    if not os.path.exists(out):
        def go():
            a=np.asarray(Image.open(io.BytesIO(src)).convert('RGBA' if alpha else 'RGB')); h_,w_=a.shape[:2]
            if (W,H)!=(w_,h_): e=16*max(1,round(w_/W)); a=np.asarray(Image.fromarray(np.pad(a,((e,e),(e,e),(0,0)),mode='wrap' if wrap else 'edge')).resize((W,H),Image.LANCZOS,box=(e,e,e+w_,e+h_)))
            if normal: a=a.astype(np.float32)/127.5-1; a/=np.maximum(1e-6,np.linalg.norm(a[...,:3],axis=2,keepdims=True)); a=np.clip(np.round((a+1)*127.5),0,255).astype(np.uint8); a=np.concatenate([a[...,0],a[...,1]],1)
            tmp=out+f'.{os.getpid()}'; Image.fromarray(a).save(tmp,'WEBP',quality=q,method=5,**({} if normal else {'use_sharp_yuv':True}),**({'alpha_quality':95,'exact':True} if alpha else {})); os.rename(tmp,out); print(name,(w,h),'->',(W,H),f'webp {len(src)/1e3:.0f} -> {os.path.getsize(out)/1e3:.0f} KB',flush=True)
        JOBS.append(('pic',name,(W,H),go,out))
    return out,facts
def rule_for(f,keys):
    for t in (CFG['size'].get(f,{}),CFG['size']['*']):
        for r,v in t.items():
            if any(re.search(r,k) for k in keys): return {**{'q':75},**v}
def pictures(f,z):   # the pictures inside a model: [(file, facts)]
    b=rd(f); n,=struct.unpack('<I',b[12:16]); J=json.loads(b[20:20+n]); B=b[28+n:]; use={}; L=[]
    def ref(t,k,m):
        if t is None: return
        X=J['textures'][t['index']]; i=X.get('extensions',{}).get('EXT_texture_webp',{}).get('source',X.get('source')); s=J['samplers'][X['sampler']] if 'sampler' in X else {}
        u=use.setdefault(i,{'k':[],'wrap':[s.get('wrapS',10497),s.get('wrapT',10497)],'later':False}); u['k'].append(k+':'+m); u['later']|=bool(t.get('texCoord',0) or 'KHR_texture_transform' in t.get('extensions',{}))
    for m in J.get('materials',[]):
        p=m.get('pbrMetallicRoughness',{}); q=m.get('name','')
        ref(p.get('baseColorTexture'),'C',q); ref(p.get('metallicRoughnessTexture'),'R',q); ref(m.get('normalTexture'),'N',q); ref(m.get('occlusionTexture'),'O',q); ref(m.get('emissiveTexture'),'E',q)
        for e in m.get('extensions',{}).values():
            for k,v in e.items():
                if isinstance(v,dict) and 'index' in v: ref(v,'C' if 'olor' in k else 'N' if 'ormal' in k else 'R',q)
    for i,im in enumerate(J.get('images',[])):
        v=J['bufferViews'][im['bufferView']]; o=v.get('byteOffset',0); d=B[o:o+v['byteLength']]; u=use.get(i) or {'k':['O:unused'],'wrap':[10497,10497],'later':False}; r=rule_for(f,u['k']); K={x[0] for x in u['k']}; srgb=bool(K&{'C','E'})
        nm=f'{os.path.basename(f)} {i} {u["k"][0]}'; p,fact=webp(d,r[z],srgb,K=={'N'},CFG['webp']['q'],u['wrap'][0]==10497,name=nm) if z in CFG['webp']['for'] else (ktx(d,r[z],srgb,K=={'N'},r['q'],u['wrap'][0]==10497,r.get('block'),name=nm),{'k':'pic'})
        L.append((p,{**fact,'name':u['k'][0],'srgb':srgb,'wrap':u['wrap'],**({'later':True} if u['later'] else {})}))
    return L
# ---- the sky that is seen: 8 bits, with a little noise so that no steps show, times gain
def hdr(b):
    i=b.index(b'\n\n')+2; e=b.index(b'\n',i); d=b[i:e].split(); H,W=int(d[1]),int(d[3]); o=e+1; out=np.zeros((H,W,4),np.uint8)
    for y in range(H):
        o+=4
        for c in range(4):
            x=0
            while x<W:
                n=b[o]; o+=1
                if n>128: out[y,x:x+n-128,c]=b[o]; o+=1; x+=n-128
                else: out[y,x:x+n,c]=np.frombuffer(b[o:o+n],np.uint8); o+=n; x+=n
    x=out.astype(np.float32); return x[...,:3]*np.exp2(x[...,3:4]-136)*(x[...,3:4]>0)
def sky(f,r):
    k=sha(rd(f),r['gain'],'sky3'); c=f'{CACHE}/s-{k}.png'
    if not os.path.exists(c):
        a=np.clip(hdr(rd(f))/r['gain'],0,1); s=np.where(a<=.0031308,a*12.92,1.055*np.power(np.maximum(a,1e-9),1/2.4)-.055)*255; Image.fromarray(np.clip(np.round(s),0,255).astype(np.uint8)).save(c)
    return rd(c)
# ---- the list
ONLYS={}  # pictures that only a phone (s) or only a computer (b) asks for
LIST={}   # name -> {s:(parts,facts), b:(...)}; a part is (bytes or file, facts)
def plan():
    for f in files:
        e=f.rsplit('.',1)[-1]
        if not re.search(os.environ.get('ONLY','.'),f): continue   # for trials
        if e=='glb':
            N=CFG['nets'].get(f,{'s':{},'b':{}}); LIST[f]={}
            for z in N:
                P=pictures(f,z); LIST[f][z]=([(net(f,N[z]),{'k':'net'})]+P,{'glb':1,**({'pics':len(P),'ktx':sum(h['k']=='pic' for _,h in P)} if P else {})})
        elif e in('bin',): LIST[f]={'b':([(G+'/'+f,{'k':'raw'})],{})}
        elif e=='hdr':
            r=CFG['sky'].get(f)
            if r: d=sky(f,r); LIST[f]={z:([(ktx(d,r[z],True,False,r['q'],True,r.get('block'),flip=True,name=f,levels=1),{'k':'pic','srgb':True})],{'gain':r['gain']}) for z in (('b',) if r['s']==r['b'] else ('s','b'))}
            else: LIST[f]={'b':([(G+'/'+f,{'k':'raw'})],{})}
        elif e in('webp','png'):
            if f.startswith('assets/place/') and b'TextureLoader' in rd('src/ledge.js'): continue   # as long as the place loads its pictures itself (not with picture() of lean.js) they stay as they are
            r=next((v for k,v in CFG['pictures'].items() if f.startswith(k) and not v.get('plain')),None)
            if r is None: continue
            srgb=r.get('srgb'); data=re.search(CFG.get('data','(noise|snow_tile|rock_tile|mask|_t)(_s)?\\.'),f); srgb=not data if srgb is None else srgb; b=rd(f); w,h=Image.open(io.BytesIO(b)).size
            if not r.get('all') and (w%4 or h%4): continue
            z='s' if re.search(r'_s\.\w+$',f) else 'b'; ONLYS[f]=z if z=='s' or re.sub(r'(\.\w+)$',r'_s\1',f) in files else ''
            if (z if ONLYS[f] else 'b') in CFG['webp']['for'] and ONLYS[f] and f.endswith('.webp'):   # only a computer asks for it: the webp goes along as it is
                _,fact=webp(b,0,srgb,False,0,False,True,name=f); fact.pop('k'); LIST[f]={'b':([(G+'/'+f,{'k':'webp'})],{'webp':{**fact,'flip':1,**({'levels':r['levels']} if r.get('levels') else {})}})}; continue
            LIST[f]={'b':([(ktx(b,0,srgb,False,r.get('q',75),r.get('wrap',bool(re.search('tile|noise|grain|drift',f))),r.get('block'),True,True,name=f,levels=r.get('levels',0),filt=r.get('filter')),{'k':'pic','srgb':srgb})],{})}
plan(); JOBS.sort(key=lambda j:(j[0]!='net',j[2][0]*j[2][1] if j[0]=='pic' else 0))   # nets, then the small pictures: the phone is ready first
ABC=np.frombuffer(bytes(c for c in range(33,127) if chr(c) not in '"\\\\,'),np.uint8)   # 91 signs that a .json string may hold as they are
def base91(b):   # 13 bits in two signs: 23 % more than the bytes, base64 is 33 % more
    b+=bytes(-len(b)%13); a=np.frombuffer(b,np.uint8).reshape(-1,13).astype(np.uint32); o=np.zeros((len(a),16),np.uint8)
    for i in range(8):
        p=i*13; j=p//8; v=a[:,j]>>(p%8); n=8-p%8
        while n<13: j+=1; v=v|a[:,j]<<n; n+=8
        v=v&8191; o[:,i*2]=ABC[v%91]; o[:,i*2+1]=ABC[v//91]
    return o.tobytes().decode()
def text(parts,d):   # one line about the parts, then their bytes as text (base91) in lines
    D=[]; H=[]
    for p,h in parts:
        b=rd(p) if isinstance(p,str) else p
        if h['k'] in('raw','net') and b[:2]!=b'\x1f\x8b':
            g=gzip.compress(b,9,mtime=0)
            if len(g)<.93*len(b): b=g; h={**h,'z':1}
        D.append(b); H.append({**{k:v for k,v in h.items() if v not in(False,None)},'n':len(b)})
    t=base91(b''.join(D)); os.makedirs(os.path.dirname(d),exist_ok=True)
    with open(d,'w') as o: o.write('['+json.dumps({'parts':H},separators=(',',':'))+',\n'+',\n'.join('"'+t[i:i+400000]+'"' for i in range(0,len(t),400000))+']')
    return sum(map(len,D)),os.path.getsize(d)
def mini(s,name):   # smaller scripts, nothing renamed that another file asks for
    r=subprocess.run([next(x for x in(T+'/lib/esbuild',G+'/node_modules/.bin/esbuild') if os.path.exists(x)),'--minify','--format=esm','--target=es2022','--legal-comments=inline','--loader=js'],input=s.encode(),capture_output=True)
    if r.returncode: sys.exit(name+'\n'+r.stderr.decode()[-1500:])
    return r.stdout.decode()
def write(OUT):
    OUT=G+'/'+OUT; tmp=OUT+'.tmp'; shutil.rmtree(tmp,ignore_errors=True); os.makedirs(tmp); size={'s':{},'b':{}}; kind=lambda z,k,n: size[z].__setitem__(k,size[z].get(k,0)+n); total={'s':0,'b':0}; P={}
    both=lambda k,n:(kind('s',k,n),kind('b',k,n))
    for f,Z in LIST.items():
        P[f]={}
        for z,(parts,facts) in Z.items():
            n=f if 'webp' in facts else f+('.s.json' if z=='s' else '.json')
            if 'webp' in facts: x=rd(f); os.makedirs(os.path.dirname(tmp+'/'+n),exist_ok=True); open(tmp+'/'+n,'wb').write(x); raw=sz=len(x)
            else: raw,sz=text(parts,tmp+'/'+n)
            P[f][z]={'f':n,**facts}
            for y in ('s','b'):
                if (y==z or y not in Z) and ONLYS.get(f,'') in('',y): total[y]+=raw; kind(y,f.rsplit('/',1)[1],sz)
    S=[f for f in files if f.startswith('sfx/')]; at={}; b=b''
    for f in S: x=rd(f); at[f[4:-4]]=[len(b),len(x)]; b+=x
    open(tmp+'/sfx.mp3','wb').write(b); both('sounds',len(b))
    raw,sz=text([(gzip.compress(rd('tools/basis/unpack.wasm'),9,mtime=0),{'k':'raw','z':1})],tmp+'/vendor/basis/unpack.json'); both('unpacker',sz)
    for y in total: total[y]+=raw
    w=rd('vendor/rapier/dist/rapier_wasm3d_bg.wasm'); raw,sz=text([(w,{'k':'raw'})],tmp+'/vendor/rapier/dist/rapier.bin.json'); both('physics',sz); P['vendor/rapier/dist/rapier.bin']={'b':{'f':'vendor/rapier/dist/rapier.bin.json'}}; W=base64.b64encode(w).decode()
    for y in total: total[y]+=raw
    for f in files:
        if f in LIST or f.startswith('sfx/'): continue
        d=tmp+'/'+f; e=f.rsplit('.',1)[-1]; x=rd(f)
        if e in('js','mjs'):
            t=x.decode()
            if f.endswith('rapier.mjs'):
                m=re.search(r'\w+\.toByteArray\("'+re.escape(W)+r'"\)\.buffer',t); assert m,'rapier looks different'; t=t.replace(m.group(0),"fetch(new URL('./rapier.bin',import.meta.url).href).then(r=>r.arrayBuffer())"); t=re.sub(r'\n//# sourceMappingURL.*','',t)
            t=t.replace("rapier.mjs'","rapier.js'"); d=d[:-4]+'.js' if e=='mjs' else d; x=mini(t,f).encode(); both('scripts',len(x))
        else: both({'mp3':'sounds','json':'lists'}.get(e,f.rsplit('/',1)[1]),len(x))
        os.makedirs(os.path.dirname(d),exist_ok=True); open(d,'wb').write(x)
    # licences and credits of what is in the game
    for a,b_ in (('out/families/LICENSE-Rocketbox.md','credits/LICENSE-Rocketbox.md.html'),('out/families/credits.json','credits/credits.json'),('tools/basis/LICENSE','credits/LICENSE-BasisUniversal.html'),('vendor/rapier/LICENSE','credits/LICENSE-Rapier.html'),('tools/lib/LICENSE.md','credits/LICENSE-meshoptimizer.html'),('vendor/package/LICENSE','credits/LICENSE-three.html')):
        if os.path.exists(G+'/'+a): os.makedirs(tmp+'/credits',exist_ok=True); x=rd(a).decode(); open(tmp+'/'+b_,'w').write(x if b_.endswith('.json') else '<!DOCTYPE html><meta charset="utf-8"><title>Licence</title><pre>'+x.replace('&','&amp;').replace('<','&lt;')+'</pre>')   # .txt is no file type of an artifact page
    h=open(G+'/view/play.html').read().replace("'../src/","'./src/").replace("'../assets/","'./assets/").replace('"/vendor/','"./vendor/')
    h=re.sub(r'url\(\.\./assets/type/(\w+\.woff2)\)',lambda m:'url(data:font/woff2;base64,'+base64.b64encode(rd('assets/type/'+m.group(1))).decode()+')',h); assert '../assets/type' not in h   # the letters lie in the page itself: no text ever waits for them, and an artifact page serves no fonts
    PACK={'files':P,'total':total,'basis':'vendor/basis/unpack.json','sfx':{'f':'sfx.mp3','at':at}}
    HEAD='<meta name="claude:search" content="They Waved Back, a realistic sniping game in the browser. You sit on a snowy ledge, smoke, set up a rifle while your boss Ruth talks on the radio, then look through the scope at a mountain station, read the wind from a red flag and find the man who limps.">\n<script>window.PACK='+json.dumps(PACK,separators=(',',':'))+'</script>'
    a='<title>They Waved Back</title>'; assert a in h; h=h.replace(a,a+HEAD,1); open(tmp+'/index.html','w').write(h); both('page',len(h))
    if os.path.exists(OUT): shutil.rmtree(OUT)
    os.rename(tmp,OUT); A=[(os.path.getsize(os.path.join(p,f)),f) for p,_,q in os.walk(OUT) for f in q]
    for z,n in (('s','phone'),('b','computer')): print(n,f'{sum(size[z].values())/1e6:.1f} MB:',', '.join(f'{k} {v/1e6:.2f}' for k,v in sorted(size[z].items(),key=lambda x:-x[1]) if v>5e4))
    print('folder',f'{sum(a for a,_ in A)/1e6:.1f} MB in {len(A)} files, largest',max(A)); assert max(A)[0]<32e6 and len(A)<=256,'too big for an artifact page'; bad=[f for _,f in A if f.rsplit('.',1)[-1] not in 'html js css json png jpg webp svg mp3'.split()]; assert not bad,f'not served by an artifact page: {bad}'
c=sys.argv[1] if len(sys.argv)>1 else 'jobs'
if c=='jobs': print(len(JOBS),'to make:',', '.join(sorted({f'{j[0]} {j[1]}' for j in JOBS}))[:1500]); sys.exit(3 if JOBS else 0)
if c=='work':
    t0=time.time(); end=float(sys.argv[2]) if len(sys.argv)>2 else 50; only=sys.argv[3] if len(sys.argv)>3 else ''; seen=set(); J=[j for j in JOBS if only in j[1]]
    for k,j in enumerate(J):
        if k and time.time()-t0>end: print(len(J)-k,'more'); sys.exit(3)
        if os.path.exists(j[4]): continue
        lock=j[4]+'.lock'   # several of us may work at the same time
        try: o=os.open(lock,os.O_CREAT|os.O_EXCL|os.O_WRONLY); os.write(o,str(os.getpid()).encode()); os.close(o)
        except FileExistsError:
            try: os.kill(int(open(lock).read() or 0),0); continue
            except (ProcessLookupError,ValueError,FileNotFoundError): pass
        try: j[3]()
        finally:
            if os.path.exists(lock): os.remove(lock)
if c=='write':
    if JOBS: sys.exit(f'{len(JOBS)} nets or pictures are missing: sh tools/pack.sh makes them')
    write(sys.argv[2] if len(sys.argv)>2 else 'pack-new')
