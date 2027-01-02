"""heights.py [folder with ledge.bin] : the heights of the snow under roll and radio -> build/snow.npz, straight from the net of the ledge (what heights.sh reads out of the running scene, but in a second and without a browser)"""
import sys,json,gzip,numpy as np
O='/tmp/twb/'
class Snow:
    def __init__(s,folder=O+'assets/place/'):
        J=json.load(open(folder+'ledge.json'))['snow']; b=open(folder+'ledge.bin','rb').read(); b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b; g=lambda k,t:np.frombuffer(b,t,J[k][1],J[k][0]).astype(float); s.az,s.r=g('az','<f4'),g('r','<f4'); s.Z=(J['lo']+g('z','<u2')/65535*(J['hi']-J['lo'])).reshape(J['nr'],J['na'])
    def __call__(s,x,z):
        x,z=np.asarray(x,float),np.asarray(z,float); R=np.hypot(x,z); a=np.arctan2(x,-z); a=np.where(a<s.az[0],a+2*np.pi,a); na=len(s.az); i=np.clip(np.searchsorted(s.az,a,'right')-1,0,na-2); j=np.clip(np.searchsorted(s.r,R,'right')-1,0,len(s.r)-2); u=np.clip((a-s.az[i])/(s.az[i+1]-s.az[i]),0,1); v=np.minimum(1,(R-s.r[j])/(s.r[j+1]-s.r[j])); q=lambda j,i:s.Z[j,i%na]
        return (q(j,i)*(1-u)+q(j,i+1)*u)*(1-v)+(q(j+1,i)*(1-u)+q(j+1,i+1)*u)*v
def places(h):
    """C.ROLL, C.RADIO1, C.RADIO2 of src/shots/0-places.js with the heights of this snow"""
    def mat(p,e):
        x,y,z=np.radians(e); X=np.array([[1,0,0],[0,np.cos(x),-np.sin(x)],[0,np.sin(x),np.cos(x)]]); Y=np.array([[np.cos(y),0,np.sin(y)],[0,1,0],[-np.sin(y),0,np.cos(y)]]); Z=np.array([[np.cos(z),-np.sin(z),0],[np.sin(z),np.cos(z),0],[0,0,1]]); M=np.eye(4); M[:3,3]=p; return M,X,Y,Z
    g=max(float(h(.05,-.965)),-.012); r=float(h(.03,-.625)); return dict(ROLL=([.05,g+.014,-.965],[0,0,0]),R1=([.03,r+.052,-.625],[-14,-10,4]),R2=([-.36,g+.014+.052,-1.03],[-10,24,-4])),mat
if __name__=='__main__':
    h=Snow(*[q for q in sys.argv[1:2] if q[:2]!='--']); S=O+'out/props/build/snow.npz'; o=dict(np.load(S))
    if '--form' in sys.argv:      # the net as it was, with what he did to the snow (out/place/build/things.py) put on: before pack.py has run
        sys.path.insert(0,O+'out/place/build'); import things; h0=h
        def h(x,z): x,z=np.broadcast_arrays(np.asarray(x,float),np.asarray(z,float)); k,g,a=things.form(np.atleast_1d(x),-np.atleast_1d(z)); return (np.atleast_1d(h0(x,z))*k+(1-k)*g+a).reshape(x.shape)
    P,mat=places(h); M={}
    for k,(p,e) in P.items():
        _,X,Y,Z=mat(p,e); best=min(((np.abs(R-o[k][:3,:3]).max(),n,R) for n,R in (('XYZ',X@Y@Z),('YXZ',Y@X@Z),('ZYX',Z@Y@X),('ZXY',Z@X@Y),('XZY',X@Z@Y),('YZX',Y@Z@X))),key=lambda t:t[0]); assert best[0]<1e-3,(k,best[:2]); M[k]=np.eye(4); M[k][:3,:3]=o[k][:3,:3]; M[k][:3,3]=p
    G=lambda xs,zs:h(*np.meshgrid(xs,zs)); wide=G(-1.3+np.arange(131)*.02,-1.5+np.arange(141)*.02); I,J=np.meshgrid(-.70+np.arange(131)*.01,.45-np.arange(91)*.01); q=np.stack([I,0*I,J],-1)@M['ROLL'][:3,:3].T+M['ROLL'][:3,3]; roll=h(q[...,0],q[...,2])-M['ROLL'][1,3]; c1,c2=M['R1'][[0,2],3],M['R2'][[0,2],3]; f=lambda c:G(c[0]-.2+np.arange(81)*.005,c[1]-.2+np.arange(81)*.005); n=dict(roll=roll,ROLL=M['ROLL'],R1=M['R1'],R2=M['R2'],c1=c1,c2=c2,wide=wide,r1=f(c1),r2=f(c2))
    if '--check' in sys.argv: print({k:float(np.abs(n[k]-o[k]).max()) for k in o})
    else: np.savez(S,**n); print('snow.npz: roll at y',M['ROLL'][1,3].round(4),'radio',M['R1'][1,3].round(4),M['R2'][1,3].round(4),'snow under the canvas mm',(roll[21:71,18:110]*1e3).min().round(1),(roll[21:71,18:110]*1e3).max().round(1))
