import json,struct,sys
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; d=json.loads(b[20:20+n]); bv=d['bufferViews']; T=lambda t:d['textures'][t['index']]['extensions']['EXT_texture_webp']['source']
im=0
for m in d['materials']:
    r=[]
    for k,t in (('base',m['pbrMetallicRoughness'].get('baseColorTexture')),('nrm',m.get('normalTexture')),('orm',m['pbrMetallicRoughness'].get('metallicRoughnessTexture')),('em',m.get('emissiveTexture'))):
        if t: s=bv[d['images'][T(t)]['bufferView']]['byteLength']; im+=s; r.append(f'{k} {s//1024}K')
    print(m['name'],r)
print('images',im//1024,'K rest',(len(b)-im)//1024,'K')
