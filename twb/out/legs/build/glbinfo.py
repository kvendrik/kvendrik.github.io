import json,struct,sys,os
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);o=20+n+8
print(json.dumps({k:v for k,v in j.items() if k not in('bufferViews','accessors')},indent=0)[:3500])
out=sys.argv[2];os.makedirs(out,exist_ok=True)
for i,im in enumerate(j.get('images',[])):
    v=j['bufferViews'][im['bufferView']];s=o+v.get('byteOffset',0);open(f"{out}/{i}.{im['mimeType'].split('/')[1]}",'wb').write(b[s:s+v['byteLength']])
