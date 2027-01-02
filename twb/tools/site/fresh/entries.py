# checks every entry of the Studio list: files there, ids once, labels plain, links known. python3 tools/site/fresh/entries.py [public folder]
import json,os,re,sys,collections
S='tools/site/site/'; pub=sys.argv[1] if len(sys.argv)>1 else None
d=json.load(open(S+'twb.json')); A=d['assets']
parts=sum((json.load(open('tools/site/parts/%s.json'%p)) for p in('moments','sounds')),[])
ids=collections.Counter(a['id'] for a in A); pid=collections.Counter(a['id'] for a in parts)
bad=[]
for k,n in ids.items():
    if n>1: bad.append('id twice '+k)
for k,n in pid.items():
    if n>1: bad.append('part id twice '+k)
    if k not in ids: bad.append('part not in twb.json '+k)
models={a['id'].split(':')[1] for a in A if a['kind']=='model'}
for a in parts:
    if a['kind']=='model': bad.append('model in parts '+a['id'])
    if a['id'].split(':',1)[1] in models: bad.append('same name as a model '+a['id'])
lab=collections.defaultdict(list)
for a in A:
    lab[(a['kind'],a['label'].lower())].append(a['id'])
    for f in('src','thumb','film','poster','frame'):
        v=a.get(f)
        if not v: continue
        p=v.split('?')[0]
        if not p.startswith('/twb/'): bad.append('odd path '+a['id']+' '+v); continue
        p=p[5:]
        here=os.path.exists(S+p) or (p in('moves.html','moment.html','sound.html') and os.path.exists('view/'+p))
        there=pub and os.path.exists(pub+'/twb/'+p)
        if not here: bad.append('no file (site folder) %s %s'%(a['id'],v))
        if pub and not there: bad.append('no file (public) %s %s'%(a['id'],v))
    for r in a.get('related',[]):
        if r not in ids: bad.append('unknown related %s -> %s'%(a['id'],r))
    for c in a.get('actions',[]):
        if c.get('sound') and c['sound'] not in ids: bad.append('unknown sound in action '+a['id'])
    if a['kind']=='voice' and not a.get('transcript'): bad.append('no transcript '+a['id'])
    if re.search(r'[—–]|[\U0001F300-\U0001FAFF]',a['label']): bad.append('dash or emoji '+a['label'])
    if not any(a.get(x) for x in('src','frame')): bad.append('no media '+a['id'])
for a in A:
    for f in a: 
        if f not in('id','kind','label','group','src','thumb','film','poster','frame','related','actions','view','credit','transcript','rotation','control','note','duration'): bad.append('unknown field %s %s'%(a['id'],f))
for k,v in lab.items():
    if len(v)>1: bad.append('label twice %s: %s'%(k[1],v))
# no orphan files
used={a[f].split('?')[0] for a in A for f in('src','thumb','film','poster') if a.get(f)}
for k in('clips','voice','sounds','models'):
    for f in sorted(os.listdir(S+k)):
        if os.path.isfile(S+k+'/'+f) and '/twb/%s/%s'%(k,f) not in used and not f.endswith('.json'): bad.append('file nobody uses %s/%s'%(k,f))
print(len(A),collections.Counter(a['kind'] for a in A)); print(collections.Counter((a['kind'],a.get('group')) for a in A))
print('\n'.join(bad) or 'all fine')
