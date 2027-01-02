"""bakes the painted glove onto the small layout of its low version: colour, relief and roughness (1024)"""
from gloves import *
import ras
def bake(S=1024):
    lo=np.load(HB+'work/low_R.npz');hi=np.load(HB+'work/glove_R.npz',allow_pickle=True);P,F,U=lo['P'],lo['F'],lo['U'];HP,HF,Q=hi['P'],hi['F'],hi['Q']
    nr=ras.vnorm(HP,HF);ln=ras.vnorm(P,F);uv=U.reshape(-1,2).copy();uv[:,1]=1-uv[:,1];X,Y=uv[:,0]*S-.5,uv[:,1]*S-.5;f=np.arange(len(uv)).reshape(-1,3)
    z=np.full((S,S),-1e9);ib=np.full((S,S),-1);b1=np.zeros((S,S));b2=np.zeros((S,S));ras._z(X,Y,np.zeros(len(X)),f,S,S,z,ib,b1,b2,0);M=ib>=0;t=ib[M];l1,l2=b1[M][:,None],b2[M][:,None];l0=1-l1-l2
    p=P[F[t,0]]*l0+P[F[t,1]]*l1+P[F[t,2]]*l2;n=nrm(ln[F[t,0]]*l0+ln[F[t,1]]*l1+ln[F[t,2]]*l2);cen=HP[HF].mean(1);cn=nrm(np.cross(HP[HF[:,1]]-HP[HF[:,0]],HP[HF[:,2]]-HP[HF[:,0]]));tr=cKDTree(cen);d,k=tr.query(p,k=6)
    # nearest triangle that faces the same way
    s=(cn[k]*n[:,None]).sum(-1);d=d+np.where(s<.2,1,0);k=k[np.arange(len(k)),d.argmin(1)];a,b,c=(HP[HF[k,i]] for i in range(3));v0,v1,v2=b-a,c-a,p-a;d00,d01,d11,d20,d21=((x*y).sum(1) for x,y in((v0,v0),(v0,v1),(v1,v1),(v2,v0),(v2,v1)));de=d00*d11-d01*d01+1e-20;w1=np.clip((d11*d20-d01*d21)/de,0,1);w2=np.clip((d00*d21-d01*d20)/de,0,1);w0=np.clip(1-w1-w2,0,1);q=Q[k,0]*w0[:,None]+Q[k,1]*w1[:,None]+Q[k,2]*w2[:,None];hn=nrm(nr[HF[k,0]]*w0[:,None]+nr[HF[k,1]]*w1[:,None]+nr[HF[k,2]]*w2[:,None])
    C=cv2.imread(HB+'work/tex_glove_c.webp')[...,::-1].astype(np.float32)/255;O=cv2.imread(HB+'work/tex_glove_o.webp')[...,::-1].astype(np.float32)/255;C=cv2.resize(C,(2048,2048),interpolation=cv2.INTER_AREA);O=cv2.resize(O,(2048,2048),interpolation=cv2.INTER_AREA)
    q=(hi['U'][k,0]*w0[:,None]+hi['U'][k,1]*w1[:,None]+hi['U'][k,2]*w2[:,None])
    sa=lambda T:ras.samp(T,q[:,0],1-q[:,1])
    # tangent frame of the low layout
    p0,p1,p2=(P[F[t,i]] for i in range(3));u0,u1,u2=(uv.reshape(-1,3,2)[t,i] for i in range(3));d1,d2=u1-u0,u2-u0;det=(d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1])[:,None];T=((p1-p0)*d2[:,1:]-(p2-p0)*d1[:,1:])/det;Bt=((p2-p0)*d1[:,:1]-(p1-p0)*d2[:,:1])/det;T=nrm(T-n*(T*n).sum(1)[:,None]);Bt=nrm(Bt-n*(Bt*n).sum(1)[:,None])
    tn=np.stack([(hn*T).sum(1),-(hn*Bt).sum(1),(hn*n).sum(1)],-1);tn=nrm(np.maximum(tn,[-1,-1,.2]))
    def full(v,bg):
        A=np.zeros((S,S,3),np.float32);A[M]=v;m=M.astype(np.float32);
        from chart import pyrfill
        return np.where(M[...,None],A,pyrfill(A,m))
    return full(sa(C),0),full(tn*.5+.5,0),full(sa(O),0)
if __name__=='__main__':
    c,n,o=bake();np.savez_compressed('/tmp/twb-extra/menwork/glovetex.npz',c=c.astype(np.float16),n=n.astype(np.float16),o=o.astype(np.float16));g=glove('r');g['col']=c;g['nor']=n;kw=dict(height=.32,size=(420,520));print(np.median(c[c.sum(-1)>0],0),o.mean((0,1)))
    ras.sheet([ras.render([g],az=a,at=(-.3,.87,.03),**kw) for a in(0,-90,90,180)],'/tmp/twb-extra/menwork/m.png')
