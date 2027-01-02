# same.py <old.glb> <new.glb>: names, parents, rest poses and clips must stay the same
import sys,json,struct
def j(f): b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]),len(b)
(a,la),(b,lb)=j(sys.argv[1]),j(sys.argv[2]); N=lambda g:{n['name']:n for n in g['nodes']}; A,B=N(a),N(b)
print('nodes',len(A),len(B),'missing',sorted(set(A)-set(B)),'new',sorted(set(B)-set(A)))
for n in A:
    if n in B:
        for k in('translation','rotation','scale'):
            x,y=A[n].get(k),B[n].get(k)
            if (x is None)!=(y is None) or (x and max(abs(p-q) for p,q in zip(x,y))>1e-4): print('moved',n,k,x,y)
par=lambda g:{g['nodes'][c]['name']:n['name'] for n in g['nodes'] for c in n.get('children',[])}; print('same parents',par(a)==par(b))
cl=lambda g:[(c['name'],len(c['channels']),round(max(g['accessors'][s['input']]['max'][0] for s in c['samplers']),3)) for c in g['animations']]; print('same clips',cl(a)==cl(b),[c[0] for c in cl(b)])
print('materials',[m['name'] for m in b['materials']]==[m['name'] for m in a['materials']],'images',len(b['images']),'MB',round(la/1e6,2),'->',round(lb/1e6,2)); t=lambda g:sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives']); print('triangles',t(a),'->',t(b))
