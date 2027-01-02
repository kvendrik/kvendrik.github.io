import json,numpy as np,gzip,sys
from PIL import Image
A='/tmp/twb/assets/place/'
j=json.load(open(A+'station.json'));b=open(A+'station.bin','rb').read()
if b[:2]==b'\x1f\x8b': b=gzip.decompress(b)
def part(k):
    q=j['parts'][k];p=np.frombuffer(b,np.uint16,q['p'][1],q['p'][0]).reshape(-1,4)[:,:3]/65535
    mn,mx=np.array(q['min']),np.array(q['max']);p=mn+p*(mx-mn)
    P=np.stack([p[:,0],p[:,2],-p[:,1]],1);i=np.cumsum(np.frombuffer(b,np.int32,q['i'][1],q['i'][0])).reshape(-1,3);return P,i
if __name__=='__main__':
    X0,X1,Z0,Z1=-66,36,-312,-240;R=.1;W=int((X1-X0)/R);H=int((Z1-Z0)/R)
    out={}
    tot=np.full((H,W),-1e9)
    for k in ['ground','snow','concrete','canvas','paint','metal']:
        P,I=part(k);h=np.full((H,W),-1e9);T=P[I]
        n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);
        for t in T:
            x=(t[:,0]-X0)/R;z=(t[:,2]-Z0)/R
            a,b2=int(max(0,np.floor(x.min()))),int(min(W-1,np.ceil(x.max())));c,d=int(max(0,np.floor(z.min()))),int(min(H-1,np.ceil(z.max())))
            if a>b2 or c>d: continue
            den=(z[1]-z[2])*(x[0]-x[2])+(x[2]-x[1])*(z[0]-z[2])
            if abs(den)<1e-9: continue
            gx,gz=np.meshgrid(np.arange(a,b2+1)+.5,np.arange(c,d+1)+.5)
            l0=((z[1]-z[2])*(gx-x[2])+(x[2]-x[1])*(gz-z[2]))/den;l1=((z[2]-z[0])*(gx-x[2])+(x[0]-x[2])*(gz-z[2]))/den;l2=1-l0-l1
            m=(l0>=-1e-6)&(l1>=-1e-6)&(l2>=-1e-6);y=l0*t[0,1]+l1*t[1,1]+l2*t[2,1]
            s=h[c:d+1,a:b2+1];s[m]=np.maximum(s[m],y[m])
        out[k]=h;tot=np.maximum(tot,h);print(k,len(I),flush=True)
    np.savez_compressed('../tmp/top.npz',tot=tot,**out)
