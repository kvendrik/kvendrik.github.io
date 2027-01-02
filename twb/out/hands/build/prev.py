"""Fast private preview (one second, one core): same meshes, textures and poses as the .glb, simple light. Only for iterating; shot.mjs is the truth."""
import sys;sys.path.insert(0,__file__.rsplit('/',1)[0])
import numpy as np,ctypes,rig
from uvt import *
from PIL import Image
W_=__file__.rsplit('/',2)[0]+'/work/';_T={}
LIM=None      # side length to which pictures are shrunk (saves memory)
def tex(name):
    if name not in _T: i=Image.open(W_+name+'.png').convert('RGB');_T[name]=np.asarray(i.resize((LIM,LIM),3) if LIM and i.size[0]>LIM else i,'f')/255
    return _T[name]
def samp(a,uv):
    h,w=a.shape[:2];x=uv[:,0]*w-.5;y=(1-uv[:,1])*h-.5;x0=np.floor(x).astype(int);y0=np.floor(y).astype(int);fx=(x-x0)[:,None];fy=(y-y0)[:,None];g=lambda i,j:a[(y0+i)%h,(x0+j)%w]
    return (g(0,0)*(1-fx)+g(0,1)*fx)*(1-fy)+(g(1,0)*(1-fx)+g(1,1)*fx)*fy
nz=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
def vnm(P,F):
    n=np.zeros_like(P);f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
    for k in range(3): np.add.at(n,F[:,k],f)
    return nz(n)
def render(objs,eye,to,fov=28,size=(900,900),up=(0,0,1),mode='studio',ss=2):
    """objs: dicts P,F,U,N,tex (texture set name or an rgb/rough tuple)"""
    w,h=size[0]*ss,size[1]*ss;eye=np.array(eye,float);d=nz(np.array(to,float)-eye);r=nz(np.cross(d,up));u=np.cross(r,d);f=h/2/np.tan(np.radians(fov)/2)
    z=np.full(h*w,1e9,'f');ob=-np.ones(h*w,int);out=np.zeros((h*w,3),'f')
    bg=np.array([.42,.46,.46]) if mode=='studio' else np.array([.16,.24,.36]);out[:]=bg
    Ls=[(nz(np.array([-.5,-.6,.9])),2.0*np.ones(3)),(nz(np.array([.7,-.5,.4])),.45*np.ones(3))] if mode=='studio' else [(nz(-.35*d-.8*r+.5*u),1.7*np.ones(3))] if mode=='fold' else [(nz(np.array([-.5,.6,.6])),1.1*np.array([.95,1,1.05])),(nz(np.array([-.3,-.5,-.6])),.5*np.ones(3))] if mode=='cool' else [(nz(np.array([-.62,.55,.16])),1.0*np.array([1,.55,.3])),(nz(np.array([.1,-.4,1])),.30*np.array([.75,.9,1.2]))]
    amb=(np.array([.62,.68,.72]),np.array([.36,.37,.38])) if mode=='studio' else (np.ones(3)*.35,np.ones(3)*.25) if mode=='fold' else (np.array([.50,.55,.62]),np.array([.38,.40,.44])) if mode=='cool' else (np.array([.42,.52,.70]),np.array([.34,.40,.48]))
    for o in objs:
        P=o['P'];q=P-eye;v=np.stack([q@r*f/np.maximum(q@d,1e-3)+w/2,h/2-q@u*f/np.maximum(q@d,1e-3),q@d],1).astype('f');F=np.ascontiguousarray(o['F'],np.int32);tri=-np.ones(h*w,np.int32);a=np.zeros(h*w,'f');b=np.zeros(h*w,'f')
        L.zraster(len(F),ip(F),fp(np.ascontiguousarray(v)),w,h,ip(tri),fp(a),fp(b),fp(z));i=np.where(tri>=0)[0]
        if len(i)==0: continue
        t=tri[i];l1=a[i][:,None];l2=b[i][:,None];l0=1-l1-l2;f3=F[t];p=P[f3[:,0]]*l0+P[f3[:,1]]*l1+P[f3[:,2]]*l2;N=o.get('N');N=vnm(P,F) if N is None else N;n=nz(N[f3[:,0]]*l0+N[f3[:,1]]*l1+N[f3[:,2]]*l2);V=nz(eye-p)
        if isinstance(o['tex'],str):
            U=o['U'][t];uv=U[:,0]*l0+U[:,1]*l1+U[:,2]*l2;c=s2l(samp(tex(o['tex']+'_c'),uv));orm=samp(tex(o['tex']+'_o'),uv);nt=samp(tex(o['tex']+'_n'),uv)*2-1
            e1=P[f3[:,1]]-P[f3[:,0]];e2=P[f3[:,2]]-P[f3[:,0]];A=U[:,1]-U[:,0];B=U[:,2]-U[:,0];det=A[:,0]*B[:,1]-A[:,1]*B[:,0];det=np.where(abs(det)<1e-14,1e-14,det)[:,None];T=(e1*B[:,1:2]-e2*A[:,1:2])/det;Bt=(e2*A[:,:1]-e1*B[:,:1])/det;T=nz(T-n*(T*n).sum(1)[:,None]);Bt=nz(Bt-n*(Bt*n).sum(1)[:,None]);ng=n;n=nz(T*nt[:,:1]+Bt*nt[:,1:2]+n*nt[:,2:]);rg=orm[:,1:2];ao=orm[:,:1];met=orm[:,2:]
        else: c=np.tile(np.array(o['tex'][:3],'f'),(len(i),1));rg=np.full((len(i),1),o['tex'][3]);ao=1;met=0
        n=np.where((n*V).sum(1)[:,None]<0,n-1.0*V*(n*V).sum(1)[:,None],n);nv=np.maximum((n*V).sum(1)[:,None],.02);F0=.04*(1-met)+c*met;col=np.zeros_like(c)
        for l,I in Ls:
            nl=np.maximum(n@l,0)[:,None];H=nz(V+l);nh=np.maximum((n*H).sum(1)[:,None],0);a2=np.maximum(rg**4,1e-4);D=a2/(np.pi*(nh*nh*(a2-1)+1)**2);k=(rg+1)**2/8;Gg=1/((nl*(1-k)+k)*(nv*(1-k)+k)*4);fr=F0+(1-F0)*(1-np.maximum((V*H).sum(1)[:,None],0))**5;col+=(c*(1-met)/np.pi*np.pi*.5+D*Gg*fr*.5)*nl*I*1.6
        hh=.5+.5*n[:,2:3];A_=amb[0]*hh+amb[1]*(1-hh);R=2*(n*V).sum(1)[:,None]*n-V;hr=np.clip(.5+R[:,2:3]*(1.2-rg*.7),0,1);As=amb[0]*hr*1.25+amb[1]*(1-hr);fe=F0+np.maximum(1-rg-F0,0)*(1-nv)**5;col+=(c*(1-met)*A_+As*(fe*(1-.45*rg)+.0))*ao
        out[i]=col
    g=l2s(np.clip(out*(.72 if mode=='studio' else 1.)/(1+out*.18),0,1));y=g*g*(3-2*g);g=g+(y-g)*.4;g=g.reshape(h,w,3).reshape(size[1],ss,size[0],ss,3).mean((1,3));return Image.fromarray((g*255).clip(0,255).astype('uint8'))
# ---- the arms of this project
def arms(turn,sides='RL',place=None,parts=('glove','sleeve','skin','watch')):
    """turn: dict of turns or side->dict; place: side->4x4 scene matrix of the hand (hand space -> scene of the right-handed twin)"""
    import export;o=[]
    for s in sides:
        t=turn[s] if s in turn else turn;MW=rig.fk(t)
        if place is not None: h=rig.BI['hand'];MW=place[s]@np.linalg.inv(MW[h]@rig.IREST[h])@MW
        else: MW=rig.WORLD@MW
        for k in parts:
            m=export.load_part(k,s)
            if m is None: continue
            P=rig.skin(m['P'],m['i'],m['w'],MW);F=m['F'];
            if s=='L': P=P*[-1,1,1];F=F[:,::-1]
            o.append(dict(P=P,F=F,U=m['U'][:,::-1] if s=='L' else m['U'],tex=m['tex']))
    return o
def disp(side):
    m=np.eye(4)
    if side=='R': m[:3,:3]=np.array([[1,0,0],[0,0,-1],[0,1,0.]])
    else: m[:3,:3]=np.array([[-1,0,0],[0,0,1],[0,1,0.]])
    m[:3,3]=[.082 if side=='R' else .095,0,.4];return m
if __name__=='__main__':
    from v3poses import POSES
    k=sys.argv[1] if len(sys.argv)>1 else 'sheet';o=arms(rig.turns(POSES[k]),place={s:disp(s) for s in 'RL'});a=render(o,(0,-.95,.485),(0,0,.485),20,(1100,1000));b=render(o,(0,-.95,.485),(0,0,.485),20,(1100,1000),mode='dawn');w=Image.new('RGB',(2200,1000));w.paste(a,(0,0));w.paste(b,(1100,0));w.save(W_+'p1.png')
