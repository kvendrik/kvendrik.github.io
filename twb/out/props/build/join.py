"""join.py out.glb a.glb b.glb ... : puts top nodes of several files into one. A name that comes again in a later file replaces the earlier one. Copies only what is used."""
import sys,json,struct
def load(p): b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]),b[28+n:]
def join_(out,files):
    want={}; src=[load(p) for p in files]
    for k,(d,_) in enumerate(src):
        for i in d['scenes'][0]['nodes']: want[d['nodes'][i]['name']]=(k,i)
    B=bytearray(); O=dict(asset=src[0][0]['asset'],scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],textures=[],images=[],samplers=src[0][0].get('samplers',[]),accessors=[],bufferViews=[],animations=[],skins=[]); memo={}; used=set(); req=set()
    def put(kind,k,i,f):
        q=(kind,k,i)
        if q in memo: return memo[q]
        O[kind].append(None); j=memo[q]=len(O[kind])-1; O[kind][j]=f(json.loads(json.dumps(src[k][0][kind][i]))); return j
    def view(k,i):
        def f(v):
            while len(B)%4: B.append(0)
            o=v.get('byteOffset',0); v['byteOffset']=len(B); B.extend(src[k][1][o:o+v['byteLength']]); return v
        return put('bufferViews',k,i,f)
    def acc(k,i): return put('accessors',k,i,lambda a:{**a,'bufferView':view(k,a['bufferView'])})
    def img(k,i): return put('images',k,i,lambda a:{**a,'bufferView':view(k,a['bufferView'])})
    def tex(k,i):
        def f(t):
            e=t.get('extensions',{}).get('EXT_texture_webp')
            if e: e['source']=img(k,e['source'])
            if 'source' in t: t['source']=img(k,t['source'])
            return t
        return put('textures',k,i,f)
    def mat(k,i):
        def f(m):
            def walk(x):
                if isinstance(x,dict):
                    for a,b in x.items():
                        if a.endswith('Texture') and isinstance(b,dict): b['index']=tex(k,b['index'])
                        else: walk(b)
            walk(m); return m
        return put('materials',k,i,f)
    def mesh(k,i):
        def f(m):
            for p in m['primitives']:
                p['attributes']={a:acc(k,b) for a,b in p['attributes'].items()}; p['indices']=acc(k,p['indices']); p['material']=mat(k,p['material'])
                if 'targets' in p: p['targets']=[{a:acc(k,b) for a,b in t.items()} for t in p['targets']]
            return m
        return put('meshes',k,i,f)
    def node(k,i):
        def f(n):
            if 'mesh' in n: n['mesh']=mesh(k,n['mesh'])
            if 'children' in n: n['children']=[node(k,c) for c in n['children']]
            return n
        return put('nodes',k,i,f)
    for nm,(k,i) in want.items(): O['scenes'][0]['nodes'].append(node(k,i))
    for k,(d,_) in enumerate(src):
        for i,n in enumerate(d['nodes']):
            if ('nodes',k,i) in memo and 'skin' in n:
                O['nodes'][memo[('nodes',k,i)]]['skin']=put('skins',k,n['skin'],lambda s:{**s,'joints':[memo[('nodes',k,j)] for j in s['joints']],'inverseBindMatrices':acc(k,s['inverseBindMatrices']),**({'skeleton':memo[('nodes',k,s['skeleton'])]} if 'skeleton' in s else {})})
        for a in d.get('animations',[]):
            ch=[c for c in a['channels'] if ('nodes',k,c['target']['node']) in memo]
            if not ch: continue
            S=[]; C=[]
            for c in ch: s=a['samplers'][c['sampler']]; S.append({**s,'input':acc(k,s['input']),'output':acc(k,s['output'])}); C.append(dict(sampler=len(S)-1,target={**c['target'],'node':memo[('nodes',k,c['target']['node'])]}))
            O['animations'].append({**a,'samplers':S,'channels':C})
    t=json.dumps(O)
    for e in ('EXT_texture_webp','KHR_materials_emissive_strength','KHR_materials_clearcoat','KHR_materials_specular','KHR_materials_ior','KHR_materials_transmission','KHR_materials_sheen','KHR_materials_unlit','KHR_texture_transform'):
        if '"'+e+'"' in t: used.add(e)
    for d,_ in src:
        for e in d.get('extensionsUsed',[]): assert e in used or '"'+e+'"' not in t,e
    O={k:v for k,v in O.items() if v!=[]}; O['extensionsUsed']=sorted(used)
    if 'EXT_texture_webp' in used: O['extensionsRequired']=['EXT_texture_webp']
    while len(B)%4: B.append(0)
    O['buffers']=[dict(byteLength=len(B))]; j=json.dumps(O,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
    open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(B))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(B),0x004E4942)+bytes(B)); print(out,round((len(B)+len(j))/1e6,2),'MB',list(want))
if __name__=='__main__': join_(sys.argv[1],sys.argv[2:])
