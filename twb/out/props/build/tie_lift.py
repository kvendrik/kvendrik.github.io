"""tie_lift.py file.glb : the strap round the closed bundle lies on the cloth, not in it. Measures in the closed pose how high the outer cloth stands under the strap and lifts the strap's points outwards (morph flat_00, which goes to nothing as soon as the flap opens). Changes the file itself (unpacked glb, float morphs)."""
import sys,struct; sys.path.insert(0,__file__.rsplit('/',1)[0])
from soft import *
fn=sys.argv[1]; sc=Scene(fn); f=sc.f; d=sc.d; N=d['nodes']; I=sc.at(0.); ni=[i for i,n in enumerate(N) if n.get('name')=='roll_canvas'][0]; sk=d['skins'][N[ni]['skin']]; nm=[N[j]['name'] for j in sk['joints']]; C=[q for q in I if q[6][0]=='roll_canvas']; back=next(q for q in C if q[4]['name']=='canvas_back'); part=next(q for q in C if q[4]['name']=='canvas_parts')
prim=next(p for p in d['meshes'][N[ni]['mesh']]['primitives'] if d['materials'][p['material']]['name']=='canvas_parts'); a=prim['attributes']; J=f.acc(a['JOINTS_0']).astype(int); W_=f.val(a['WEIGHTS_0']); ti=np.array([int(n[4:6]) if n[:4]=='tie_' else -1 for n in nm]); share=(W_*(ti[J]>=0)).sum(1); S=(W_*np.maximum(ti[J],0)).sum(1)/np.maximum(share,1e-6); on=share>.9
P=part[0]; B=back[0]; T=back[3]; z0,z1=P[on,2].min()-.004,P[on,2].max()+.004; c=B[T].reshape(-1,3); near=(B[:,2]>z0-.03)&(B[:,2]<z1+.03); mid=(B[near][:,:2].max(0)+B[near][:,:2].min(0))/2; print('strap points',on.sum(),'middle of the bundle',mid.round(3),'strap z',z0.round(3),z1.round(3))
# outer radius of the cloth by direction and place along the bundle: points spread over every triangle
t=T[near[T].any(1)]; u=np.array([(i/6,j/6,(6-i-j)/6) for i in range(7) for j in range(7-i)]); Q=(B[t][:,None]*u[None,...,None]).sum(2).reshape(-1,3); pol=lambda p:(np.degrees(np.arctan2(p[:,1]-mid[1],p[:,0]-mid[0]))%360,np.hypot(p[:,0]-mid[0],p[:,1]-mid[1])); A,R=pol(Q); zi=((Q[:,2]-z0)/.001).astype(int); nz=int((z1-z0)/.001)+1; g=(zi>=0)&(zi<nz); M=np.zeros((360,nz)); np.maximum.at(M,(A[g].astype(int)%360,zi[g]),R[g])
Ap,Rp=pol(P); s_=S[on]; o=np.argsort(s_); print('joint  direction  r strap  cloth under it mm')
bins=np.arange(0,ti.max()+.01,.25); lo_=np.full(len(bins),np.nan); need=np.zeros(len(bins)); 
for k,b in enumerate(bins):
    q=on&(np.abs(S-b)<.2)
    if not q.any(): continue
    ang=np.unwrap(np.radians(Ap[q])); am=np.degrees(np.median(ang)); inner=np.percentile(Rp[q],10); w=[int(am+i)%360 for i in range(-4,5)]; zm=P[q][:,2].mean(); i0,i1=int((zm-.0085-z0)/.001),int((zm+.0085-z0)/.001); m=M[w][:,i0:i1+1]; lo_[k]=np.percentile(m[m>0],88); need[k]=lo_[k]+.0004-inner
    if k%2==0: print(round(b,2),round(am%360),(inner*1e3).round(1),(lo_[k]*1e3).round(1),'z',P[q][:,2].min().round(3),P[q][:,2].max().round(3))
bk=[q for q in I if 'roll_buckle_tie' in q[6]][0]; ab,rb=pol(bk[0]); print('buckle directions',np.percentile(ab,[1,99]).round(),'r',(np.percentile(rb,[1,50,99])*1e3).round(1),'morph weight at 0',[ (n.get('weights') or [])[:2] for n in N if n.get('name')=='roll_canvas'])
fl=P[on]; print('radial thickness of the strap mm',((np.percentile(Rp[on&(np.abs(S-8)<.3)],[5,95]))*1e3).round(1))
if '--look' in sys.argv: sys.exit()
ok=~np.isnan(lo_); nd=np.interp(bins,bins[ok],np.maximum(need[ok],0)); k_=np.exp(-.5*(np.arange(-8,9)/3.)**2); k_/=k_.sum(); mx=np.array([nd[max(0,i-2):i+3].max() for i in range(len(nd))]); nd=np.convolve(np.pad(mx,8,'edge'),k_,'valid'); lift=np.interp(S,bins,nd)*(share>.5)*np.clip(share*2-1,0,1); print('lift mm: mean',round(float(nd.mean()*1e3),2),'most',round(float(nd.max()*1e3),2))
if nd.max()<.0006: print('nothing to do'); sys.exit()
dr=np.zeros_like(P); dr[:,:2]=P[:,:2]-mid; dr/=np.maximum(np.linalg.norm(dr,axis=1,keepdims=True),1e-9); dw=dr*lift[:,None]
# back through the bones into the space of the morph
par={c:i for i,n in enumerate(N) for c in n.get('children',[])}; TR={i:[np.array(n.get('translation',[0,0,0]),float),np.array(n.get('rotation',[0,0,0,1]),float)] for i,n in enumerate(N)}
for c in d['animations'][0]['channels']:
    if c['target']['path'] in('translation','rotation'): q=d['animations'][0]['samplers'][c['sampler']]; TR[c['target']['node']][0 if c['target']['path']=='translation' else 1]=f.val(q['output'])[0]
def rot3(i):
    x,y,z,u=TR[i][1]/np.linalg.norm(TR[i][1]); R=np.array([[1-2*(y*y+z*z),2*(x*y-z*u),2*(x*z+y*u)],[2*(x*y+z*u),1-2*(x*x+z*z),2*(y*z-x*u)],[2*(x*z-y*u),2*(y*z+x*u),1-2*(x*x+y*y)]]); return R if i not in par else rot3(par[i])@R
ib=f.val(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); L=np.array([rot3(j) for j in sk['joints']])@ib[:,:3,:3]; K=(L[J]*W_[...,None,None]).sum(1); dl=np.linalg.solve(K,dw[...,None])[...,0]; m0=prim['targets'][0]['POSITION']; ac=d['accessors'][m0]; assert ac['componentType']==5126 and 'sparse' not in ac and [n for n in d['meshes'][N[ni]['mesh']].get('extras',{}).get('targetNames',['flat_00'])][0]=='flat_00'
raw=bytearray(open(fn,'rb').read()); n0=struct.unpack('<I',raw[12:16])[0]; bv=d['bufferViews'][ac['bufferView']]; o0=20+n0+8+bv.get('byteOffset',0)+ac.get('byteOffset',0); assert bv.get('byteStride',12)==12; v=np.frombuffer(raw,'<f4',ac['count']*3,o0).reshape(-1,3).copy(); v+=dl.astype('<f4'); raw[o0:o0+v.nbytes]=v.astype('<f4').tobytes(); open(fn,'wb').write(raw); print('written')
