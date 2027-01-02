"""soles.py : where the boots of legs.glb really stand, and how high the snow is there"""
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from light import File; from heights import Snow
import numpy as np
f=File('/tmp/twb/out/props/work/legs_d.glb'); d=f.d; N=d['nodes']; par={c:i for i,n in enumerate(N) for c in n.get('children',[])}
def loc(n):
    M=np.eye(4); x,y,z,w=n.get('rotation',[0,0,0,1]); M[:3,:3]=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]; M[:3,:3]*=np.array(n.get('scale',[1,1,1])); M[:3,3]=n.get('translation',[0,0,0]); return M
def W(i): return loc(N[i]) if i not in par else W(par[i])@loc(N[i])
s=Snow(*sys.argv[1:2])
for i,n in enumerate(N):
    if 'mesh' not in n: continue
    sk=d['skins'][n['skin']]; ib=f.val(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); M=np.array([W(j) for j in sk['joints']])@ib; p=d['meshes'][n['mesh']]['primitives'][0]; a=p['attributes']; P=f.val(a['POSITION']); J=f.acc(a['JOINTS_0']).astype(int); w=f.val(a['WEIGHTS_0']); w=w/w.sum(1,keepdims=True); h=np.c_[P,np.ones(len(P))]; q=sum(w[:,k:k+1]*np.einsum('nij,nj->ni',M[J[:,k]],h)[:,:3] for k in range(4)); print(n['name'],q.min(0).round(3),q.max(0).round(3))
    if n['name'].startswith('boot'):
        lo=q[q[:,1]<q[:,1].min()+.025]; c=lo[:,[0,2]]; e=np.linspace(c[:,1].min(),c[:,1].max(),9)
        for a_,b_ in zip(e[:-1],e[1:]): k=(c[:,1]>=a_)&(c[:,1]<=b_); print('   z',a_.round(3),'x',c[k,0].min().round(3),c[k,0].max().round(3),'sole mm',(lo[k,1].min()*1e3).round(1),'snow',(float(s(c[k,0].mean(),(a_+b_)/2))*1e3).__round__(1))
    if n['name']=='trousers':
        print('underside of the seat, mm (rows z .06 .. -.26, cols x -.24 .. .24)')
        for z in np.arange(.06,-.27,-.04): print(' ',z.round(2),[int((q[k,1].min()*1e3).round()) if k.any() else 999 for x in np.arange(-.24,.25,.06) for k in [(np.abs(q[:,0]-x)<.03)&(np.abs(q[:,2]-z)<.02)]])
