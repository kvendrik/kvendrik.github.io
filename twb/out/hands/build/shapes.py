"""simple meshes of the test shapes (for pictures)"""
import numpy as np,rig
def mesh(k):
    if k is None: return None
    if k['kind']=='union':
        Ps=[];Fs=[];n=0
        for q in k['parts']: P,F=mesh(q);Ps.append(P);Fs.append(F+n);n+=len(P)
        return np.concatenate(Ps),np.concatenate(Fs)
    if k['kind']=='cyl':
        a=rig.nrm(k['axis']);b=rig.nrm(np.cross(a,[.3,.5,.81]));c=np.cross(a,b);n=40;t=np.linspace(0,2*np.pi,n,endpoint=False);r=k['r'];h=k['half'];R=[(0,-h),(r-.0006,-h),(r,-h+.0006),(r,h-.0006),(r-.0006,h),(0,h)];P=np.concatenate([np.array(k['c'])+a*z+q*(np.cos(t)[:,None]*b+np.sin(t)[:,None]*c) for q,z in R])
    elif k['kind']=='ball':
        n=32;t=np.linspace(0,2*np.pi,n,endpoint=False);R=[(np.sin(x),-np.cos(x)) for x in np.linspace(0,np.pi,17)];P=np.concatenate([np.array(k['c'])+k['r']*np.stack([q*np.cos(t),q*np.sin(t),np.full(n,z)],1) for q,z in R])
    else:
        M=np.array(k['M']);h=np.array(k['size'])/2;rn=k['rnd'];n=48;t=(np.arange(n)+.5)/n*2*np.pi;q=np.stack([np.cos(t),np.sin(t)],1);out=np.sign(q)*(h[:2]-rn)+q*rn;R=[(0,-h[2]),(None,-h[2],rn),(None,-h[2]+rn,0),(None,h[2]-rn,0),(None,h[2],rn),(0,h[2])];P=[]
        for x in R:
            if x[0]==0: P.append(np.c_[np.zeros((n,2)),np.full(n,x[1])])
            else: P.append(np.c_[np.sign(q)*(h[:2]-rn)+q*(rn-x[2]+1e-5),np.full(n,x[1])])
        P=np.concatenate(P)@M[:3,:3].T+M[:3,3];
        if np.linalg.det(M[:3,:3])<0: P=P
    m=len(P)//n;i=np.arange(n);F=np.concatenate([np.r_[np.c_[a*n+i,a*n+(i+1)%n,a*n+n+(i+1)%n],np.c_[a*n+i,a*n+n+(i+1)%n,a*n+n+i]] for a in range(m-1)]);c=P.mean(0);w=P[F];v=np.einsum('ij,ij->i',w[:,0]-c,np.cross(w[:,1]-c,w[:,2]-c)).sum();return P,F if v>0 else F[:,::-1]
