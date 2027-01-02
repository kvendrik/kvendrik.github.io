# the station as it is now (old/place-assets), its eye, and helpers. Everything in browser axes (x right, y up, z towards him)
import numpy as np,json,gzip,ctypes,os
O='/tmp/twb/'; SRC=O+'old/place-assets/'; HERE=O+'out/place/light/'; DST=O+'assets/place/'
L=ctypes.CDLL(HERE+'ras.so'); L.ras.argtypes=[ctypes.c_int,ctypes.c_int,ctypes.c_void_p,ctypes.c_void_p,ctypes.c_int,ctypes.c_int,ctypes.c_void_p,ctypes.c_void_p]
def ras(W,H,V,I,Z,D,id0=0): V=np.ascontiguousarray(V,np.float64); I=np.ascontiguousarray(I,np.int32); L.ras(W,H,V.ctypes.data,I.ctypes.data,len(I),id0,Z.ctypes.data,D.ctypes.data)
def rd(n): b=open(SRC+n,'rb').read(); return gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b
S=json.load(open(SRC+'station.json')); E=S['view']; eye=np.array(E['eye']); X3,Y3,Z3=[np.array(E[k]) for k in('right','up','ahead')]; TW,TH=E['tw'],E['th']; W0,H0=8192,3488
def parts():
    b=rd('station.bin'); o={}
    for k,q in S['parts'].items():
        A=lambda t,r:np.frombuffer(b,t,r[1],r[0]); p=A(np.uint16,q['p']).reshape(-1,4)[:,:3]/65535.*(np.array(q['max'])-q['min'])+q['min']; P=np.stack([p[:,0],p[:,2],-p[:,1]],1); I=np.cumsum(A(np.int32,q['i'])).reshape(-1,3).astype(np.int32); o[k]=dict(P=P,I=I,**{n:A(np.uint8 if n in('c','light') else np.int8 if n=='nor' else np.uint16,q[n]).reshape(len(P),-1) for n in('nor','c','light','uv') if n in q})
        if 'nor' in o[k]: n=o[k]['nor'].copy(); n[:,1]=o[k]['nor'][:,2]; n[:,2]=-np.clip(o[k]['nor'][:,1],-127,127); o[k]['nor']=n   # the net itself is turned into browser axes above
    return o
def proj(P,e=eye,s=1.,W=W0,H=H0):
    "place on the painting in its points (x to the right, y down), and 1/depth"
    d=P-e; z=d@Z3; w=np.where(z>1,1/np.maximum(z,1),0); return np.stack([((d@X3)*w/TW*.5+.5)*W*s,(.5-(d@Y3)*w/TH*.5)*H*s,w],1)
