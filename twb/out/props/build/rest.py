import json,struct,sys
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; d=json.loads(b[20:20+n]); print('json',n//1024)
for m in d['meshes']: print(m['name'],[d['accessors'][p['indices']]['count']//3 for p in m['primitives']],[d['accessors'][p['attributes']['POSITION']]['count'] for p in m['primitives']])
