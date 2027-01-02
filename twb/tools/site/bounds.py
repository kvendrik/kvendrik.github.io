import json,struct,sys,numpy as np
for f in sys.argv[1:]:
    b=open(f,'rb').read(); n,=struct.unpack('<I',b[12:16]); J=json.loads(b[20:20+n])
    for m in J['meshes']:
        for p in m['primitives']:
            a=J['accessors'][p['attributes']['POSITION']]; print(f.split('/')[-1],m['name'],[round(x,1) for x in a['min']],[round(x,1) for x in a['max']])
            v=J['bufferViews'][a['bufferView']]; P=np.frombuffer(b,np.float32,count=a['count']*3,offset=28+n+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3); print(np.percentile(P,[2,10,25,50,75,90,98],axis=0).round(1).tolist())
