"""gloves of the hands builder (Karnaval, CC BY 4.0, repainted) laid on the finger bones of the shared skeleton in the binding pose"""
from rig import *;import importlib.util,pickle,cv2
from scipy.spatial import cKDTree
HB=os.path.dirname(os.path.abspath(__file__))+'/../../hands/' if '__file__' in globals() else ''
import os
HB=os.path.dirname(os.path.abspath(__file__))+'/../../hands/'
sp=importlib.util.spec_from_file_location('handrig',HB+'build/rig.py');hr=importlib.util.module_from_spec(sp);sp.loader.exec_module(hr)
def fr(o,y,z):
    y=nrm(np.asarray(y,float));x=nrm(np.cross(y,z));z=np.cross(x,y);m=np.eye(4);m[:3,0]=x;m[:3,1]=y;m[:3,2]=z;m[:3,3]=o;return m
def glove(side='r'):
    lo=np.load(HB+'work/low_R.npz');hi=np.load(HB+'work/glove_R.npz',allow_pickle=True);wg=np.load(HB+'work/wglove_R.npz');P,F,U=lo['P'],lo['F'],lo['U']
    _,ix=cKDTree(hi['P']).query(P,k=4);names=hr.BN;W0=np.zeros((len(hi['P']),len(names)));np.add.at(W0,(np.arange(len(W0))[:,None].repeat(wg['i'].shape[1],1),wg['i']),wg['w']);w=W0[ix].mean(1)
    # helper bones count for the bone they sit on, palm and arm for the hand
    M={};
    for n in names:
        b=hr.HELP.get(n,n);M[n]='hand' if b in('palm.ring','palm.pinky','upper','forearm','twist','hand') else b
    tb=J['hand_r'];mid=J['middle_01_r'];up=np.array([-1,0,0.]);w0=J['index_01_r']-J['pinky_01_r'];zz=nrm(np.cross(w0,mid-tb));zz=zz*np.sign(zz@up);SC=1.10
    src={'hand':fr(hr.WR,[0,1,0],[0,0,1.])};dst={'hand':fr(tb,mid-tb,zz)};sc={'hand':np.array([1.16,np.linalg.norm(mid-tb)/.112,1.12])}
    for f in('index','middle','ring','pinky','thumb'):
        for i in range(3):
            b=f+str(i+1);R=hr.REST[hr.BI[b]];a=J[f'{f}_0{i+1}_r'];e=J[f'{f}_0{i+2}_r' if i<2 else f'{f}_04_leaf_r'];z=zz
            if f=='thumb':z=nrm(np.cross(np.cross(J['thumb_03_r']-J['thumb_01_r'],J['index_01_r']-J['thumb_01_r']),J['thumb_03_r']-J['thumb_01_r']));z=-z;z=nrm(z+.6*zz)
            src[b]=R;dst[b]=fr(a,e-a,z);sc[b]=np.array([SC,np.linalg.norm(e-a)/hr.LEN[hr.BI[b]],SC])
    A={b:dst[b]@np.diag([*sc[b],1.])@np.linalg.inv(src[b]) for b in src};Q=np.zeros_like(P);W=blank(len(P));tw=w.sum(1)
    for k,n in enumerate(names):
        if w[:,k].max()<=0:continue
        b=M[n];m=A[b];Q+=(w[:,k]/tw)[:,None]*(P@m[:3,:3].T+m[:3,3]);W[:,B['hand_r' if b=='hand' else f'{b[:-1]}_0{b[-1]}_r']]+=w[:,k]/tw
    # the cuff goes with the lower arm
    y=(P[:,1]-hr.WR[1]);t=sm((-y-.005)/.05);W=mix(W,one(len(P),'lowerarm_r'),t*.6)
    N=np.zeros_like(Q);fn=np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]]);[np.add.at(N,F[:,k],fn) for k in range(3)];N=nrm(N)
    key=np.c_[F.reshape(-1,1),np.round(U.reshape(-1,2)*8192)].astype(int);u,i0,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);v=F.reshape(-1)[i0];uv=U.reshape(-1,2)[i0].copy();uv[:,1]=1-uv[:,1]
    d=dict(P=Q[v],N=N[v],U=uv,F=inv.reshape(-1,3),W=W[v])
    c=np.einsum('ij,ij->i',np.cross(d['P'][d['F'][:,1]]-d['P'][d['F'][:,0]],d['P'][d['F'][:,2]]-d['P'][d['F'][:,0]]),d['N'][d['F'][:,0]]);
    if side=='l':
        d['P']=d['P']*[-1,1,1];d['N']=d['N']*[-1,1,1];d['F']=d['F'][:,::-1];W2=np.zeros_like(d['W'])
        for n,i in B.items():
            if n.endswith('_r'):W2[:,B[n[:-2]+'_l']]=d['W'][:,i]
        d['W']=W2
    return d
if __name__=='__main__':
    import ras;W_='/tmp/twb-extra/menwork/';col=cv2.imread(HB+'work/tex_glove_c.webp')[...,::-1].astype(np.float32)/255;print(col.shape)
    g=glove('r');g['col']=col;h=glove('l');h['col']=col;kw=dict(height=.32,size=(420,520))
    I=[ras.render([g],az=a,at=(-.3,.87,.03),**kw) for a in(0,-90,90,180)]+[ras.render([h],az=0,at=(.3,.87,.03),**kw)]
    g2=dict(g)
    import poses
    q=BQ.copy()
    for f in('index','middle','ring','pinky'):
        for k in range(3):i=sk.ix[f'{f}_0{k+1}_r'];from scipy.spatial.transform import Rotation as R;q[i]=(R.from_quat(q[i])*R.from_rotvec(np.radians(60)*np.array(poses.FAX['r']))).as_quat()
    p,n=skin(g['P'],g['N'],g['W'],q,sk.t);I.append(ras.render([dict(g,P=p,N=n)],az=60,at=(-.3,.87,.03),**kw));ras.sheet(I,W_+'m.png')
