import json,struct,sys
for p in sys.argv[1:]:
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); N=j.get('nodes',[])
    print('==',p,round(len(b)/1e6,1),'MB; clips',[a.get('name') for a in j.get('animations',[])]); print('  ',[ (x.get('name'),[round(v,3) for v in x['translation']] if 'translation' in x else '') for x in N][:70])
