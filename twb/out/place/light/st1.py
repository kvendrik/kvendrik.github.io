# the station with as few triangles as its picture needs. Worked out in the space of the picture itself: x, y = points of the painting, z = 1/depth scaled so that one point = 8 cm of depth.
# What can be seen of the form is only (1) its outline against the valley, (2) what it hides of the men, (3) the place of their shadows: every surface carries the painting that belongs to its direction, so two forms with one outline give one picture.
from kit import *
import subprocess,sys,cv2
P=parts(); seen=np.load('tmp_seen.npz'); K=8.78e5; pt=S['points']; T=np.array(pt['terrace']); C=np.array(pt['cat'])
FINE,MID,GND,FARG=[float(x) for x in os.environ.get('ERR','.6,1.3,1.8,4').split(',')]
back=lambda Q:eye+((Q[:,0]/W0-.5)*2*TW/(Q[:,2]/K))[:,None]*X3+((.5-Q[:,1]/H0)*2*TH/(Q[:,2]/K))[:,None]*Y3+(K/Q[:,2])[:,None]*Z3
flat=lambda p:proj(p)*[1,1,K]
def ring(I,on,n,k=1):
    for _ in range(k): v=np.zeros(n,bool); v[I[on]]=True; on=on|v[I].any(1)
    return on
def comp(Q,I): u,m=np.unique(I,return_inverse=True); return Q[u],m.reshape(-1,3)
jobs=[]
def add(name,Q,I,err,flags=('ErrorAbsolute',)):
    if not len(I): return
    Q,I=comp(Q,I); open(f'tmp_{name}.bin','wb').write(np.array([len(Q),I.size,0],np.uint32).tobytes()+Q.astype(np.float32).tobytes()+I.astype(np.uint32).tobytes()+bytes(len(Q))); jobs.append(dict(name=name,**{'in':f'tmp_{name}.bin'},out=f'tmp_{name}.out',err=err,flags=list(flags),update=True))
# the outline: which triangles touch a point next to the open valley
X0,Y0,WW,HH=-4200,-420,16600,7400; Z=np.zeros((HH,WW),np.float32); D=np.full((HH,WW),-1,np.int32); off={}; n=0
KS=('things','snow','concrete','ground')
for k in KS: off[k]=n; V=proj(P[k]['P']); V[:,:2]-=[X0,Y0]; ras(WW,HH,V,P[k]['I'],Z,D,n); n+=len(P[k]['I'])
M=(D>=0).astype(np.uint8); band=(cv2.dilate(1-M,np.ones((9,9),np.uint8))>0)&(M>0); edge=np.bincount(D[band],minlength=n)>0; np.save('tmp_mask.npy',M); np.save('tmp_w.npy',Z); del Z,D
in_map=lambda c:(c[:,0]>T[0]-53)&(c[:,0]<T[0]+45)&(c[:,2]>T[2]-61)&(c[:,2]<T[2]+17)
gy=-79.1
for k in KS:
    q=P[k]; p,I=q['P'],q['I']; c=p[I].mean(1); on=ring(I,seen[k]>0,len(p),1); truck=np.zeros(len(I),bool); Q=flat(p); ed=ring(I,edge[off[k]:off[k]+len(I)],len(p))
    if k=='things': tv=(np.hypot(p[:,0]-C[0],p[:,2]-C[2])<6.75)&(p[:,1]>gy-.9); truck=tv[I].all(1)
    stub=np.zeros(len(I),bool) if k=='ground' else (p[I][:,:,0]>-10.6).all(1)&(p[I][:,:,0]<-3.4).all(1)&(p[I][:,:,2]>-284.6).all(1)&(p[I][:,:,2]<-280.6).all(1)&(c[:,1]<T[1]+2.4)
    on|=stub; a=on&~truck; m=in_map(c)
    add(k+'_edge',Q,I[a&ed],.4 if k=='things' else FINE); mid=a&~ed&(m|(k!='ground')); add(k+'_mid',Q,I[mid],GND if k=='ground' else MID,('ErrorAbsolute','Prune')); add(k+'_far',Q,I[a&~ed&~mid],FARG,('ErrorAbsolute','Prune'))
    if truck.any(): add('truck',p,I[truck],.014)
    h=~on&~truck&m
    if h.any(): add(k+'_hid',p,I[h],.02 if k=='ground' else .04,('ErrorAbsolute','Prune'))
json.dump(jobs,open('tmp_job.json','w')); subprocess.run(['node','simp.mjs','tmp_job.json'],check=True)
def rdo(n): b=open(f'tmp_{n}.out','rb').read(); a,m=np.frombuffer(b,np.uint32,2); return np.frombuffer(b,np.float32,a*3,8).reshape(-1,3).astype(float),np.frombuffer(b,np.uint32,m,8+a*12).reshape(-1,3).astype(np.int32)
o={}
for j in jobs: n=j['name']; Q,I=rdo(n); o[n+'/P']=Q if n=='truck' or n.endswith('_hid') else back(Q); o[n+'/I']=I
np.savez('tmp_st1.npz',**o); print('drawn',sum(len(v) for k,v in o.items() if k.endswith('/I') and 'hid' not in k))
