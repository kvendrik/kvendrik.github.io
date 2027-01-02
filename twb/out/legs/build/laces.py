"""Round laces through metal eyelets, laid over the front of a boot. laces(x, n, f, side) -> points, normals, colours (linear), faces. Used by boots.py. Everything in metres, in the frame of the boot: forward, left, up."""
import numpy as np
from numba import njit
from scipy.ndimage import gaussian_filter
from scipy.interpolate import PchipInterpolator
lin=lambda c:np.where(np.asarray(c)/255.<=.04045,np.asarray(c)/255./12.92,((np.asarray(c)/255.+.055)/1.055)**2.4)
@njit(cache=True)
def _top(Q,F,x0,y0,d,H):
    for f in range(len(F)):
        a,b,c=Q[F[f,0]],Q[F[f,1]],Q[F[f,2]];D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(D)<1e-14: continue
        for i in range(max(0,int((min(a[0],b[0],c[0])-x0)/d)),min(H.shape[0],int((max(a[0],b[0],c[0])-x0)/d)+2)):
            for j in range(max(0,int((min(a[1],b[1],c[1])-y0)/d)),min(H.shape[1],int((max(a[1],b[1],c[1])-y0)/d)+2)):
                x=x0+i*d;y=y0+j*d;u=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/D;v=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/D
                if u>=-.02 and v>=-.02 and u+v<=1.04:
                    z=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2])
                    if z>H[i,j]: H[i,j]=z
def laces(x,f,side,place,ank,rad=.00185):
    R=place;q=(x-ank)@R;d=.001;x0,y0=-.02,-.062;H=np.full((270,125),-9.);_top(q,f.astype(np.int64),x0,y0,d,H);ok=H>-1;H=np.where(ok,H,-.09);H=gaussian_filter(H,2.6)
    from scipy.ndimage import map_coordinates
    at=lambda X,Y:map_coordinates(H,[(np.atleast_1d(np.asarray(X,float))-x0)/d,(np.atleast_1d(np.asarray(Y,float))-y0)/d],order=1,mode='nearest').reshape(np.shape(X))
    def nrm(X,Y): e=.003;g=np.stack([-(at(X+e,Y)-at(X-e,Y))/(2*e),-(at(X,Y+e)-at(X,Y-e))/(2*e),np.ones(np.shape(X))],-1);return g/np.linalg.norm(g,axis=-1,keepdims=True)
    r=np.random.default_rng(ord(side));V=[];N=[];C=[];F=[];m=0;lace=lin([139,131,110]);iron=lin([150,147,138]);snow=lin([232,238,247])
    def tube(P,ra,col,sides=8,twist=True,closed=False):
        nonlocal m
        P=np.asarray(P);T=np.roll(P,-1,0)-np.roll(P,1,0) if closed else np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-12;s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];up=nrm(P[:,0],P[:,1]);a=np.cross(T,up);a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-12;b=np.cross(a,T);k=np.arange(sides)/sides*2*np.pi
        O=a[:,None]*np.cos(k)[None,:,None]+b[:,None]*np.sin(k)[None,:,None];h=np.cos(2*k[None]-s[:,None]/.0042*2*np.pi) if twist else np.zeros((len(P),sides));X=P[:,None]+O*(np.broadcast_to(ra,(len(P),))[:,None]*(1+.10*h))[...,None]
        c=col*(1+(.20*h if twist else 0)+r.normal(0,.05,(len(P),sides)))[...,None]*(np.clip(.40+.66*O@np.array([.2,0,1.]),.10,1.06))[...,None];w=np.clip((O@np.array([0,0,1.])-.55)*2.2,0,1)*(r.random((len(P),sides))<.16)*.85;c=c*(1-w[...,None])+snow*w[...,None]
        n=len(P);i,j=np.meshgrid(np.arange(n if closed else n-1),np.arange(sides),indexing='ij');A=i*sides+j;B=i*sides+(j+1)%sides;E=((i+1)%n)*sides+(j+1)%sides;G=((i+1)%n)*sides+j;fc=np.concatenate([np.stack([A,G,E],-1).reshape(-1,3),np.stack([A,E,B],-1).reshape(-1,3)])
        V.append(X.reshape(-1,3));N.append(O.reshape(-1,3));C.append(np.clip(c,.004,.9).reshape(-1,3));F.append(fc+m);m+=n*sides
    def lay(pts,lift,n):
        """a lace on the leather through these places (forward, left), lifted by `lift` along the way"""
        p=np.asarray(pts,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];s=np.linspace(0,t[-1],n);X=PchipInterpolator(t,p[:,0])(s) if len(p)>2 else np.interp(s,t,p[:,0]);Y=PchipInterpolator(t,p[:,1])(s) if len(p)>2 else np.interp(s,t,p[:,1]);L=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(lift)),lift)
        X=X+.0007*np.sin(s/.011+r.uniform(0,6));P=np.stack([X,Y,at(X,Y)],1);return P+nrm(X,Y)*L[:,None]
    row=[];K=7
    for i in range(K):
        X=.150-.0138*i;w=.0150+.0013*i
        for sg in(-1,1):
            c=np.array([X,sg*w]);n0=nrm(c[0],c[1]);t=np.cross(n0,[1.,0,0]);t/=np.linalg.norm(t);b=np.cross(n0,t);k=np.arange(14)/14*2*np.pi;tube(np.array([c[0],c[1],float(at(*c))])+n0*.0007+(t*np.cos(k)[:,None]+b*np.sin(k)[:,None])*.0034,.00105,iron,6,False,True)
        row.append((X,w))
    e=rad*.55;tube(lay([(row[0][0],-row[0][1]),(row[0][0]+.001,0),(row[0][0],row[0][1])],[-.001,e+.0014,e+.0016,e+.0014,-.001],16),rad,lace)
    for i in range(K-1):
        (Xa,wa),(Xb,wb)=row[i],row[i+1]
        for q_,sg in enumerate((1,-1) if i%2 else (-1,1)): o=.0036*q_;j=r.normal(0,.0008,2);tube(lay([(Xa,sg*wa),(.5*(Xa+Xb)+j[0],j[1]),(Xb,-sg*wb)],[-.0012,e+.0010,e+.0012+o*.6,e+.0014+o,e+.0012+o*.6,e+.0010,-.0012],18),rad,lace)
    X,w=row[-1]                                                                # knot, two loops and two loose ends
    for sg in(-1,1):
        tube(lay([(X,sg*w),(X+.002,sg*w*.5),(X+.004,0)],[-.001,e+.002,e+.004],10),rad,lace)
        tube(lay([(X+.004,0),(X+.010,sg*.014),(X+.022,sg*.029),(X+.031,sg*.031),(X+.026,sg*.022),(X+.013,sg*.009),(X+.005,0)],[e+.004,e+.006,e+.0045,e+.0022,e+.0022,e+.0045,e+.0045],34),rad,lace)
        tube(lay([(X+.005,0),(X+.016+.004*sg,sg*.012),(X+.024,sg*.030),(X+.040+.006*sg,sg*.036)],[e+.004,e+.0045,e+.0012,e+.0008],24),np.r_[np.full(20,rad),np.linspace(rad,rad*.72,4)],lace)
    k=np.arange(12)/12*2*np.pi;c=np.array([X+.0045,0]);n0=nrm(*c);t=np.array([0,1.,0]);b=np.cross(n0,t);tube(np.array([c[0],c[1],float(at(*c))])+n0*(e+.0046)+t*np.cos(k)[:,None]*.0030+b*np.sin(k)[:,None]*.0024,.0021,lace,7,True,True)
    V=np.concatenate(V);N=np.concatenate(N);return V@R.T+ank,N@R.T,np.concatenate(C),np.concatenate(F)
