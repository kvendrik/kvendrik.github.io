"""texture-space tools built on fast.c"""
import ctypes,numpy as np,os,subprocess
H_=__file__.rsplit('/',2)[0];SO=H_+'/work/fast.so'
if not os.path.exists(SO): subprocess.check_call(['gcc','-O3','-march=native','-shared','-fPIC','-o',SO,H_+'/build/fast.c','-lm'])
L=ctypes.CDLL(SO);fp=lambda a:a.ctypes.data_as(ctypes.POINTER(ctypes.c_float));ip=lambda a:a.ctypes.data_as(ctypes.POINTER(ctypes.c_int));bp=lambda a:a.ctypes.data_as(ctypes.POINTER(ctypes.c_ubyte))
def raster(U,S,Sy=None):
    Sy=Sy or S;u=np.ascontiguousarray(U,'f').reshape(-1);t=-np.ones(S*Sy,np.int32);a=np.zeros(S*Sy,'f');b=np.zeros(S*Sy,'f');L.raster(len(U),fp(u),S,Sy,ip(t),fp(a),fp(b));return t.reshape(Sy,S),a.reshape(Sy,S),b.reshape(Sy,S)
def polydist(x,y,line,closed=False):
    x=np.ascontiguousarray(x,'f');y=np.ascontiguousarray(y,'f');l=np.asarray(line,'f');px=np.ascontiguousarray(l[:,0]);py=np.ascontiguousarray(l[:,1]);d=np.empty_like(x);t=np.empty_like(x)
    L.polydist(ctypes.c_long(x.size),fp(x),fp(y),len(l),fp(px),fp(py),int(closed),fp(d),fp(t));return d,t
def blur(a,r,m=None,n=3):
    a=np.array(a,'f',order='C');mm=None if m is None else np.ascontiguousarray(m,np.uint8);L.mblur(a.shape[1],a.shape[0],None if mm is None else bp(mm),fp(a),max(1,int(r)),n);return a
def grow(a,m,n=24):
    a=np.array(a,'f',order='C');c=1 if a.ndim==2 else a.shape[2];m=np.array(m,np.uint8,order='C');L.grow(a.shape[1],a.shape[0],bp(m),fp(a),c,n);return a,m
def spline(p,n=8,closed=False):
    p=np.asarray(p,float);m=len(p);o=[]
    for i in range(m if closed else m-1):
        g=lambda k:p[k%m] if closed else p[min(max(k,0),m-1)]
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for k in range(n): t=k/n;o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    if not closed: o.append(p[-1])
    return np.array(o)
_g={}
def vnoise(x,y,z=None,seed=0):
    """smooth value noise, 0..1; x,y,z arrays in cells"""
    r=np.random.default_rng(seed);T=_g.setdefault(seed,r.random((64,64,64),'f'))
    f=lambda a:(np.floor(a).astype(np.int32),)
    X=np.floor(x).astype(np.int32);Y=np.floor(y).astype(np.int32);u=(x-X).astype('f');v=(y-Y).astype('f');u=u*u*(3-2*u);v=v*v*(3-2*v);X&=63;Y&=63;X1=(X+1)&63;Y1=(Y+1)&63
    if z is None: a=T[0];return (a[Y,X]*(1-u)+a[Y,X1]*u)*(1-v)+(a[Y1,X]*(1-u)+a[Y1,X1]*u)*v
    Z=np.floor(z).astype(np.int32);w=(z-Z).astype('f');w=w*w*(3-2*w);Z&=63;Z1=(Z+1)&63
    q=lambda Z:(T[Z,Y,X]*(1-u)+T[Z,Y,X1]*u)*(1-v)+(T[Z,Y1,X]*(1-u)+T[Z,Y1,X1]*u)*v
    return q(Z)*(1-w)+q(Z1)*w
def fbm(P,scale,oct=4,seed=0,gain=.5):
    """P (n,3) metres, scale = size of the biggest spots in metres"""
    s=np.zeros(len(P),'f');a=1.;t=0
    for i in range(oct): q=P/scale*2**i+17.3*i;s+=a*vnoise(q[:,0],q[:,1],q[:,2],seed+i);t+=a;a*=gain
    return s/t
def sm(x,a=0.,b=1.): x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
s2l=lambda c:np.where(np.asarray(c)<=.04045,np.asarray(c)/12.92,((np.asarray(c)+.055)/1.055)**2.4)
l2s=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,None)**(1/2.4)-.055)
