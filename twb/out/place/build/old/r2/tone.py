# the picture finishing of src/look.js in numpy, and its inverse: turns a finished photograph back into scene light, so that a painted plate comes out of look.js looking exactly like the photograph
import numpy as np
EXPOSURE=1.05; SAT=1.18; S=.55          # keep equal to look.js
A=np.array([[.6274,.3293,.0433],[.0691,.9195,.0113],[.0164,.0880,.8956]])
B=np.array([[1.6605,-.5876,-.0728],[-.1246,1.1329,-.0083],[-.0182,-.1006,1.1187]])
I=np.array([[.856627153315983,.0951212405381588,.0482516061458583],[.137318972929847,.761241990602591,.101439036467562],[.11189821299995,.0767994186031903,.811302368396859]])
O=np.array([[1.1271005818144368,-.11060664309660323,-.016493938717834573],[-.1413297634984383,1.157823702216272,-.016493938717834257],[-.14132976349843826,-.11060664309660294,1.2519364065950405]])
srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-9)**(1/2.4)-.055)
lin=lambda x:np.where(x<=.04045,x/12.92,((np.maximum(x,0)+.055)/1.055)**2.4)
def film(x):
    l=(x*[.2126,.7152,.0722]).sum(-1,keepdims=True); y=np.clip(l+(x-l)*SAT,0,1); return y+(y*y*(3-2*y)-y)*S
def forward(c,soft=False):
    x=(c*EXPOSURE)@A.T@I.T; x=np.log2(np.maximum(x,1e-10)); x=(x+12.47393)/16.5; x=np.clip(x,0,1)
    x2=x*x;x4=x2*x2; x=15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232
    x=np.maximum(x@O.T,0)**2.2@B.T
    return film(srgb(np.clip(x,0,1)))
_lut=None
def lut(n=33):
    global _lut
    if _lut is not None: return _lut
    g=np.linspace(0,1,n); T=np.stack(np.meshgrid(g,g,g,indexing='ij'),-1).reshape(-1,3)
    u=np.log(lin(T)*.6+.004); lam=1e-3
    for k in range(140):
        f=forward(np.exp(u))-T; J=np.stack([(forward(np.exp(u+np.eye(3)[i]*.01))-T-f)/.01 for i in range(3)],-1)
        M=np.einsum('nki,nkj->nij',J,J)+lam*np.eye(3); d=np.linalg.solve(M,np.einsum('nki,nk->ni',J,f)[...,None])[...,0]
        u=np.clip(u-np.clip(d,-.5,.5),-9,4)
    _lut=np.exp(u).reshape(n,n,n,3); return _lut
def inverse(img):
    "img: float 0..1 display picture -> linear scene light"
    from scipy.ndimage import map_coordinates
    L=np.log(lut()); n=L.shape[0]; c=[img[...,i]*(n-1) for i in range(3)]
    return np.exp(np.stack([map_coordinates(L[...,i],c,order=1,mode='nearest') for i in range(3)],-1)).astype(np.float32)
if __name__=='__main__':
    r=np.random.rand(20000,3)*.25+np.random.rand(20000,1)*.7; e=np.abs(forward(inverse(r))-r); print('mean err',e.mean()*255,'p99',np.quantile(e,.99)*255)
    for s in([152,167,190],[184,188,201],[115,142,170],[217,189,165],[225,213,199],[24,55,82],[13,13,14],[196,189,182],[130,170,205]): print(s,inverse(np.array([[s]])/255.)[0,0].round(4))
