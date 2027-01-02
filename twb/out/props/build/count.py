"""count.py file.glb : triangles per top node and mesh, pictures"""
import sys,json,struct
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; d=json.loads(b[20:20+n]); A=d['accessors']; N=d['nodes']; M=d['materials']
def tri(m): return sum(A[p['indices']]['count']//3 for p in d['meshes'][m]['primitives'])
def walk(i,o):
    if 'mesh' in N[i]: o.append((N[i]['name'],N[i]['mesh']))
    for c in N[i].get('children',[]): walk(c,o)
    return o
for r in d['scenes'][0]['nodes']:
    o=walk(r,[]); print(N[r]['name'],sum(tri(m) for _,m in o))
    if '-v' in sys.argv:
        for nm,m in o: print('    ',nm,tri(m),[(M[p['material']]['name'],A[p['indices']]['count']//3,A[p['attributes']['POSITION']]['count'],len(p.get('targets',[]))) for p in d['meshes'][m]['primitives']])
print('pictures',len(d.get('images',[])),'bones',sum(len(s['joints']) for s in d.get('skins',[])),'nodes',len(N),'size MB',round(len(b)/1e6,2))
