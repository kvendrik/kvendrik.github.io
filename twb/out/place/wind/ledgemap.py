import sys;sys.path.insert(0,'/tmp/twb/out/place/light')
from kit import *; from PIL import Image
O_=O;J=json.load(open(O_+'assets/place/ledge2.json'));b=open(O_+'assets/place/ledge2.bin','rb').read();b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b
def net(q,ix):
    p=np.frombuffer(b,np.uint16,q['p'][1],q['p'][0]).reshape(-1,4)[:,:3]/65535.*(np.array(q['max'])-q['min'])+q['min']
    I=[]
    for l in ix:
        if l[1]: I.append(np.frombuffer(b,np.uint32 if q.get('wide_index') else np.uint16,l[1],l[0]).reshape(-1,3))
    return p,np.concatenate(I).astype(np.int32)
P,I=net(J['snow'],J['snow']['i']);print('snow',len(P),len(I),P.min(0),P.max(0))
Q,K=net(J['stones'],J['stones']['solid']);print('stones',len(Q),len(K),Q.min(0),Q.max(0))
def top(P,I,x0,z0,s,W,H):
    Z=np.zeros((H,W),np.float32);D=np.full((H,W),-1,np.int32);V=np.stack([(P[:,0]-x0)/s,(P[:,2]-z0)/s,P[:,1]+300],1);ras(W,H,V,I,Z,D);return np.where(D>=0,Z-300,np.nan)
for nm,x0,z0,s,W,H in(('near',-10,-10,.02,1000,700),('far',-60,-60,.1,1200,800)):
    g=top(P,I,x0,z0,s,W,H);a=top(Q,K,x0,z0,s,W,H)
    np.savez_compressed(O_+f'out/place/wind/ledge_{nm}.npz',g=g,a=a,x0=x0,z0=z0,s=s)
    lo,hi=np.nanpercentile(g,2),np.nanpercentile(g,98);print(nm,lo,hi)
    d=np.nan_to_num(np.clip((a-g)/.6,0,1));hh=np.nan_to_num(np.clip((g-lo)/(hi-lo),0,1))
    Image.fromarray((np.stack([d,hh,hh*0],2)*255).astype(np.uint8)).save(O_+f'out/place/wind/see_ledge_{nm}.png')
    from scipy import ndimage as nd
    lab,n=nd.label(np.nan_to_num(a-g,nan=-1)>.12)
    sz=nd.sum(lab>0,lab,range(1,n+1))*s*s
    for i in np.argsort(-sz)[:14]:
        m=lab==i+1;y,x=np.nonzero(m);print(f"x {x.min()*s+x0:.2f}..{x.max()*s+x0:.2f} z {y.min()*s+z0:.2f}..{y.max()*s+z0:.2f} top {np.nanmax(a[m]):.2f} base {np.nanmedian(g[m]):.2f} area {sz[i]:.2f}")
