import json,struct,sys
for p in sys.argv[1:]:
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n])
    print('==',p,'ext',j.get('extensionsUsed'))
    for x in j['nodes']:
        if 'mesh' in x:
            m=j['meshes'][x['mesh']]; ac=[j['accessors'][q['attributes']['POSITION']] for q in m['primitives']]
            lo=[min(a['min'][i] for a in ac) for i in range(3)]; hi=[max(a['max'][i] for a in ac) for i in range(3)]
            print('  ',x['name'],'T',[round(v,3) for v in x.get('translation',[0,0,0])],'R',[round(v,2) for v in x.get('rotation',[])],'S',x.get('scale'),'lo',[round(v,3) for v in lo],'hi',[round(v,3) for v in hi],'morph',m.get('extras'))
