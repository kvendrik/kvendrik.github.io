"""poke.py [times...]: which sewn-on parts stick out through the rolled canvas. Casts a ray from every vertex away from the middle of the bundle; no canvas on the way = outside. Reads work/roll.glb, or the file named in GLB (unpacked, e.g. GLB=work/props_raw.glb)"""
import sys,os; os.chdir(__file__.rsplit('/',1)[0]+'/..'); sys.path.insert(0,'build'); from skin import *
def outside(S,tri,P,step=3.,lim=212):
    c=S.mean(0)[[0,2]]; A=S[tri]; out=np.zeros(len(P),bool); far=np.zeros(len(P))
    for y in np.arange(-lim,lim+1e-6,step):
        k=np.flatnonzero(np.abs(P[:,1]-y)<=step/2)
        if not len(k): continue
        s=A[:,:,1]-y; m=(s.min(1)<0)&(s.max(1)>=0); T=A[m]; s=s[m]; e=[]
        for i,j in ((0,1),(1,2),(2,0)): w=(s[:,i]<0)!=(s[:,j]<0); f=np.where(w,s[:,i]/np.where(w,s[:,i]-s[:,j],1),0); e.append((w,(T[:,i]+(T[:,j]-T[:,i])*f[:,None])[:,[0,2]]))
        a=np.where(e[0][0][:,None],e[0][1],e[1][1]); b=np.where(e[2][0][:,None],e[2][1],e[1][1]); p=P[k][:,[0,2]]; d=p-c; d/=np.linalg.norm(d,axis=1,keepdims=True); u=b-a
        den=d[:,None,0]*u[None,:,1]-d[:,None,1]*u[None,:,0]; q=a[None]-p[:,None]; den=np.where(np.abs(den)<1e-9,1e-9,den); r=(q[...,0]*u[None,:,1]-q[...,1]*u[None,:,0])/den; v=(q[...,0]*d[:,None,1]-q[...,1]*d[:,None,0])/den; ok=(v>=-1e-3)&(v<=1.001); hit=((r>0)&ok).any(1); back=np.where(ok&(r<=0),-r,1e9).min(1); out[k]=~hit; far[k]=np.where(hit,0,back)
    return out,far
if __name__=='__main__':
    d,acc=load(os.environ.get('GLB','work/roll.glb'))
    for t in map(float,sys.argv[1:] or ['0']):
        o=pose(d,acc,t); nf=len(o[0][0]); S=(np.r_[o[0][0],o[1][0]],0,0,np.r_[o[0][3],o[1][3]+nf])
        for nm,P in (('parts',o[2]),('frost',o[3]),('bank',o[4]),('clods',o[5])):
            m,f=outside(S[0],S[3],P[0]); m&=P[1][:,0]>-526; x=P[1][m]; print(t,nm,m.sum(),end=' ')
            if m.sum(): k=np.round(x[:,:2]/20).astype(int); u,n=np.unique(k,axis=0,return_counts=True); j=np.argsort(-n)[:12]; print([(tuple(int(q) for q in u[i]*20),int(n[i]),round(float(f[m][(k==u[i]).all(1)].max()),1)) for i in j])
            else: print()
