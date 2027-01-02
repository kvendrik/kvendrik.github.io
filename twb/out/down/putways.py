import json,re
O='/tmp/twb/'
W={}
for f in ('w2','w3','w4','w5'):
    try: W.update(json.load(open(O+f'out/down/{f}.json')))
    except FileNotFoundError: pass
want=['L64.6','L66.2','R67','L69.75','L71.5','L76.2','R81','R82.6','R88.7','R92.4','R94.62','R99.45','R103.8']
out=[]
for k in want:
    w=W[k];v=w['v'];f=w['f']
    a='last(%r,%s)'%(k[0],'63.3') if k=='L64.6' else str(f[0])
    out.append(f"    '{k}':{{f:[{a},{f[1]}],off:{v[0:3]},near:{v[3:6]},open:{v[6]},close:{v[7]},mid:{v[8:11]},rot:{v[11:13]}"+(f",lead:{w['lead']}" if w.get('lead') else '')+(",via:C.mixPose(PRESS,C.pose('ready'),.3)" if k=='L76.2' else '')+'}')
    print(k,'worst',w['worst'],'cost',w['c'])
B="""  // --- the ways between the holds, fitted round rifle, radio, canvas and knees (out/down/ways.mjs); 10-ways.js puts them in ---
  const last=(s,t)=>[...C.fingers[s]].filter(k=>k.t<=t).sort((a,b)=>a.t-b.t).pop()?.t;
  if(!globalThis.NOWAYS)Object.assign(WAYS,{
"""+',\n'.join(out).replace(' ','')+"\n  });\n  // --- end of the ways ---\n"
B=B.replace("via:C.mixPose","via:C.mixPose")
p=O+'src/shots/8-round.js';s=open(p).read()
if '// --- the ways between' in s:
    i=s.index('  // --- the ways between');e='  // --- end of the ways ---\n';j=s.index(e)+len(e);s=s[:i]+B+s[j:]
else:
    j=s.rindex('};');s=s[:j]+B+s[j:]
if "import {WAYS}" not in s: s="import {WAYS} from './10-ways.js';import {PRESS} from './6-down.js';\n"+s
open(p,'w').write(s)
p=O+'src/shots/6-down.js';s=open(p).read()
if '\nexport const PRESS' not in s: s=s.replace('\nconst PRESS=','\nexport const PRESS=');open(p,'w').write(s)
