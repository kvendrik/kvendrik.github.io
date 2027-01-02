import json,struct,sys,collections
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; d=json.loads(b[20:20+n]); V=d['bufferViews']
sz=lambda v:v.get('extensions',{}).get('EXT_meshopt_compression',v).get('byteLength',v['byteLength']); o=collections.Counter(); own={}
for m in d['meshes']:
    for i,p in enumerate(m['primitives']):
        for k,a in list(p['attributes'].items())+[('idx',p['indices'])]+[('T_'+k,a) for t in p.get('targets',[]) for k,a in t.items()]: own.setdefault(d['accessors'][a].get('bufferView'),set()).add((m['name'],i,k))
for i,im in enumerate(d.get('images',[])): own[im['bufferView']]={('image',i,im.get('name') or '')}
for bv,s in own.items():
    if bv is None: continue
    for q in s: o[q]+=sz(V[bv])/len(s)
rest=sum(sz(v) for i,v in enumerate(V) if i not in own); print('total',len(b),'anim etc',rest)
for q,s in o.most_common(28): print(q,int(s))
print({m['name']:sum(d['accessors'][p['indices']]['count']//3 for p in m['primitives']) for m in d['meshes']})
