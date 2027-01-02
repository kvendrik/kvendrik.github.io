# Bakes the dust sheet out/fall/puffs.png: 4 x 2 clouds of powder, made by us from random numbers.
# R = light from the right, G = light from the left, B = light from above, A = how thick. The light is really followed through the cloud.
import numpy as np, sys
from PIL import Image
N=256; D=160; rng=np.random.default_rng(11)
def noise(shape,beta,seed):
    r=np.random.default_rng(seed); w=np.fft.rfftn(r.standard_normal(shape).astype(np.float32))
    k=[np.fft.fftfreq(n)*n/shape[1]*256 for n in shape[:2]]+[np.fft.rfftfreq(shape[2])*256]
    K=np.sqrt(k[0][:,None,None]**2+k[1][None,:,None]**2+k[2][None,None,:]**2); K[0,0,0]=1
    f=np.where(K<2.2,0,K**(-beta/2)*np.exp(-(K/70)**2)); x=np.fft.irfftn(w*f,s=shape).astype(np.float32); return x/x.std()
tiles=[]
for t in range(8):
    y,x,z=np.meshgrid(np.linspace(1,-1,N,dtype=np.float32),np.linspace(-1,1,N,dtype=np.float32),np.linspace(1,-1,D,dtype=np.float32),indexing='ij')
    n=noise((N,N,D),3.75,100+t); a=rng.uniform(0,6.28); e=rng.uniform(.0,.22)
    # a few overlapping balls, so the outline is never a circle
    f=np.full_like(x,-9)
    for i in range(6):
        c=rng.normal(0,.21,3); r=rng.uniform(.30,.50); f=np.maximum(f,1-np.sqrt((x-c[0])**2+(y-c[1])**2+(z-c[2])**2)/r)
    d=np.clip(f*1.05+n*.30-.10,0,1); edge=np.clip((1-np.maximum(abs(x),abs(y)))/.16,0,1); d=d*d*(3-2*d)*edge
    s=9.0/ N*2   # density per step
    tr=lambda ax,flip: np.exp(-s*1.1*(np.flip(np.cumsum(np.flip(d,ax),ax),ax) if flip else np.cumsum(d,ax)))
    R=tr(1,True); L=tr(1,False); T=tr(0,False)
    sz=9.0/D*2; view=np.exp(-sz*np.cumsum(d,2)); w=np.concatenate([np.ones((N,N,1),np.float32),view[:,:,:-1]],2)*(1-np.exp(-sz*d))
    A=w.sum(2); q=np.maximum(A,1e-4); tiles.append(np.stack([(w*R).sum(2)/q,(w*L).sum(2)/q,(w*T).sum(2)/q,A],2))
for t in tiles:   # colour under the empty parts: keep it even, so that small pictures do not bleed dark edges
    m=(t[...,3]>.02); 
    for c in range(3): t[...,c]=np.where(m,t[...,c],t[...,c][m].mean())
sheet=np.concatenate([np.concatenate(tiles[:4],1),np.concatenate(tiles[4:],1)],0)
Image.fromarray((np.clip(sheet,0,1)*255+.5).astype(np.uint8),'RGBA').save(sys.argv[1],optimize=True)
