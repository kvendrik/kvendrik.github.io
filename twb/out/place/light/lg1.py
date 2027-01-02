# the ledge with as few triangles as his eye needs. The space of the simplification is the logarithm of the distance from his head and two angles: one unit = one radian there and one radian of size, wherever a thing is.
from lg0 import *
import subprocess
seen=np.load('tmp_lseen.npz'); C0=np.array([0,.62,-.25]); d=np.array([0,1,-1])/2**.5; h=np.array([0,1,1])/2**.5; x=np.array([1.,0,0])      # pole in the sky before him, the other one in the ground behind him, the seam behind him
def conf(P,az=None):
    q=P-C0; r=np.linalg.norm(q,axis=1); u=q/r[:,None]; s=np.clip(u@d,-.985,.985); lon=np.arctan2(u@x,-(u@h)); 
    if az is not None: lon=np.where(np.abs(az)>179.9,np.sign(az)*np.abs(lon),lon)       # the two edges of the net behind him
    return np.stack([lon,np.arctanh(s),np.log(np.maximum(r,.05))],1),r
jobs=[]; SW=float(os.environ.get('SW','.006'))
def add(name,Q,I,err,At=None,W=None,lock=None,flags=('ErrorAbsolute',)):
    u,m=np.unique(I,return_inverse=True); Q=Q[u]; At=None if At is None else At[u]; ex=float((Q.max(0)-Q.min(0)).max()); lock=np.zeros(len(u),np.uint8) if lock is None else lock[u].astype(np.uint8)
    open(f'tmp_{name}.bin','wb').write(np.array([len(Q),I.size,0 if At is None else At.shape[1]],np.uint32).tobytes()+Q.astype(np.float32).tobytes()+(b'' if At is None else At.astype(np.float32).tobytes())+m.astype(np.uint32).tobytes()+lock.tobytes())
    jobs.append(dict(name=name,**{'in':f'tmp_{name}.bin'},out=f'tmp_{name}.out',err=err,flags=list(flags),update=False,weights=None if At is None else [float(w)/ex for w in W])); return u
ER=float(os.environ.get('LERR','.0016')); U={}
def ring(I,on,n): v=np.zeros(n,bool); v[I[on]]=True; return v[I].any(1)
P,I=SN['P'],SN['I']; on=ring(I,seen['snow']>0,len(P)); c=P[I].mean(1); rr_=np.hypot(c[:,0],c[:,2]); az_=np.degrees(np.arctan2(c[:,0],-c[:,2])); back=(np.abs(az_)>128)&(rr_>1.2)
Q,_=conf(P,SN['see'][:,0]); L=np.concatenate([SN['light'][:,:2],SN['low'][:,:3]],1)/255.; seam=np.abs(SN['see'][:,0])>179.9
I=I[~((I[:,0]==I[:,1])|(I[:,1]==I[:,2])|(I[:,0]==I[:,2]))] if False else I
v=np.zeros(len(P),np.uint8); a=on&~back; b_=on&back; w1=np.zeros(len(P),bool); w1[I[a]]=1; w2=np.zeros(len(P),bool); w2[I[b_]]=1; edge=w1&w2
U['snow']=add('snow_l',Q,I[a],ER,L,[.03,.02,.05,.05,.05],edge); U['snowb']=add('snow_b',P,I[b_],.03,None,None,edge)
for n in ST:
    q=ST[n]; P,I=q['P'],q['I']; on=ring(I,seen[n]>0,len(P)); c=P[I].mean(1); az_=np.degrees(np.arctan2(c[:,0],-c[:,2])); back=np.abs(az_)>128; Q,r=conf(P); uv=q['uv']*[3120/34.*np.pi/180,1050/34.*np.pi/180]; Ax=seeof(P,q['I'],q['uv']); sm_=np.clip((Ax-.018)/.037,0,1); lies=np.clip((Ax*np.linalg.norm(P-[0,.8,0],axis=1)/.8-.15)/.45,0,1); At=np.concatenate([uv,q['deep'][:,None],(sm_*sm_*(3-2*sm_))[:,None],lies[:,None]],1)
    U[n]=add('st_'+n,Q,I[on&~back],ER*float(os.environ.get('SERR','.7')),At,[1,1,.01,SW,SW*.5])
json.dump(jobs,open('tmp_ljob.json','w')); subprocess.run(['node','simp.mjs','tmp_ljob.json'],check=True)
def rdo(n): b=open(f'tmp_{n}.out','rb').read(); a,m=np.frombuffer(b,np.uint32,2); return np.frombuffer(b,np.uint32,m,8+a*12).reshape(-1,3).astype(np.int32),np.frombuffer(b,np.uint32,a,8+a*12+m*4)
o={}
for k,j in zip(U,jobs): I,f=rdo(j['name']); o[k+'/I']=I; o[k+'/v']=U[k][f]
np.savez('tmp_lg1.npz',**o); print('all',sum(len(v) for k,v in o.items() if k.endswith('I')))
