from kit import *
import numpy as np
# picture pixel (960x443, fov 2.4, looking at flag target) -> painting point
import sys
fx,fy,fov=float(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3]); tgt=np.array(json.loads(sys.argv[4]))
f=tgt-eye; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f); t=np.tan(np.radians(fov/2))/221.5
d=f+r*((fx-480)*t)+u*((221.5-fy)*t); p=proj((eye+d*260)[None],s=2,)[0]; print('full',p[:2]); np.save('tmp_d.npy',d/np.linalg.norm(d))
P=parts();N=json.load(open(DST+'station2.json'));b=gzip.decompress(open(DST+'station2.bin','rb').read())
def hit(V,I):
    a,e1,e2=V[I[:,0]]-eye,V[I[:,1]]-V[I[:,0]],V[I[:,2]]-V[I[:,0]]; D=d/np.linalg.norm(d); h=np.cross(D,e2); k=(e1*h).sum(1); k=np.where(abs(k)<1e-12,1e-12,k); s=-a; U=(s*h).sum(1)/k; q=np.cross(s,e1); W=(q@D)/k; T=(e2*q).sum(1)/k; ok=(U>=0)&(W>=0)&(U+W<=1)&(T>1); return sorted(T[ok].round(2))[:3]
for k,q in P.items(): print('old',k,hit(q['P'],q['I']))
for g in('parts','hidden'):
    for k,q in N[g].items():
        p=np.frombuffer(b,np.uint16,q['p'][1],q['p'][0]).reshape(-1,4)[:,:3]/65535.*(np.array(q['max'])-q['min'])+q['min']; I=np.frombuffer(b,np.uint32 if q['big'] else np.uint16,q['i'][1],q['i'][0]).reshape(-1,3).astype(int); print('new',g,k,hit(p,I))
