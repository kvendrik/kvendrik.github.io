# a picture of the light ledge without a browser, with the same sums as the shader: python soft.py out.jpg _s|'' WxH "x,y,z|yaw,pitch,roll|fov" ...
from kit import *
import cv2,sys
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
out,PH,wh=sys.argv[1:4]; W,H=map(int,wh.split('x')); J=json.load(open(DST+'ledge2.json')); D=gzip.decompress(open(DST+'ledge2.bin','rb').read()); A=lambda t,r:np.frombuffer(D,t,r[1],r[0]); LO=J['layout']; G0=J['gain']
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4).astype(np.float32); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def load(n,srgb):
    a=np.asarray(Image.open(DST+n+'.webp'),np.float32)/255; a=np.concatenate([lin(a[...,:3]),a[...,3:]],-1) if srgb else a; m=[a]
    while min(m[-1].shape[:2])>4: m.append(cv2.resize(m[-1],(m[-1].shape[1]//2,m[-1].shape[0]//2),interpolation=cv2.INTER_AREA))
    return m
T={n:load(n+PH,s) for n,s in(('ring',1),('tread',1),('stones',1),('snow_tile',0),('rock_tile',0),('pano',1))}
def tex(n,u,v,wrap=False,lod=None,bias=0):       # v up
    m=T[n]; h,w=m[0].shape[:2]; X,Y=u*w,(1-v)*h
    if lod is None:
        g=lambda q:np.minimum(np.abs(np.diff(q,axis=0,append=q[-1:])),np.abs(np.diff(q,axis=0,prepend=q[:1])))**2; k=lambda q:np.minimum(np.abs(np.diff(q,axis=1,append=q[:,-1:])),np.abs(np.diff(q,axis=1,prepend=q[:,:1])))**2
        a,b=np.sqrt(k(X)+k(Y)),np.sqrt(g(X)+g(Y)); lod=np.log2(np.maximum(np.minimum(np.maximum(a,b),8*np.minimum(a,b))*.0+np.maximum(np.maximum(a,b)/8,np.minimum(a,b)),1e-3))+bias      # 8 taps along the long side
    lod=np.clip(lod,0,len(m)-1.001); o=np.zeros(u.shape+(m[0].shape[2],),np.float32); l0=np.floor(lod).astype(int); f=lod-l0
    for l in range(l0.min(),l0.max()+2):
        wt=np.where(l0==l,1-f,0)+np.where(l0+1==l,f,0)
        if wt.max()<=0: continue
        p=m[l]; hh,ww=p.shape[:2]; x=u*ww-.5; y=(1-v)*hh-.5
        if wrap: x%=ww; y%=hh
        s=cv2.remap(p,x.astype(np.float32),y.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP if wrap else cv2.BORDER_REPLICATE); o+=s.reshape(o.shape)*wt[...,None]
    return o
def net(q,keys):
    P=A(np.uint16,q['p']).reshape(-1,4)[:,:3]/65535.*(np.array(q['max'])-q['min'])+q['min']; return P,{k:A(t,q[k]).reshape(len(P),-1)/(127. if t is np.int8 else np.iinfo(t).max) for k,t in keys.items()}
SP,SA=net(J['snow'],dict(ring=np.uint16,nor=np.int8,plain=np.uint8,wide=np.uint8)); IT=np.uint32 if J['snow']['wide_index'] else np.uint16; SI=np.concatenate([A(IT,x).reshape(-1,3) for x in J['snow']['i']]).astype(np.int32)
RP,RA=net(J['stones'],dict(uv=np.uint16,nor=np.int8,see=np.uint16,wide=np.uint8)); RI=np.concatenate([A(np.uint16,x).reshape(-1,3) for x in J['stones']['solid']]).astype(np.int32)
if os.environ.get('DENSE'):
    import lg0; from lg0 import ST as ST_,seeof
    def nrm_(P,I): f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); n=np.zeros_like(P); [np.add.at(n,I[:,k],f) for k in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
    q=ST_['rocks']; RP=q['P']; RI=q['I']; RA=dict(uv=np.stack([q['uv'][:,0],1-q['uv'][:,1]],1),nor=nrm_(RP,RI),see=np.stack([seeof(RP,RI,q['uv']),q['deep']],1),wide=np.full((len(RP),4),.5))
wp=lambda b,p,x:np.interp(x,b,np.concatenate([[0],np.cumsum(p)])/sum(p))
def agx(c):
    c=np.maximum(c*1.05,0)@np.array([[.856627153315983,.137318972929847,.11189821299995],[.0951212405381588,.761241990602591,.0767994186031903],[.0482516061458583,.101439036467562,.811302368396859]]); c=np.clip((np.log2(np.maximum(c,1e-10))+12.47393)/(4.026069+12.47393),0,1); x=c; x2=x*x; x4=x2*x2; c=15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232
    c=c@np.array([[1.1271005818144368,-.1413297634984383,-.14132976349843826],[-.11060664309660323,1.157823702216272,-.11060664309660294],[-.016493938717834573,-.016493938717834257,1.2519364065950405]]); return np.clip(np.maximum(c,0),0,1)
def shot(eye_,rot,fov):
    y,p,r=np.radians(rot); y=-y; cy,sy,cp,sp,cr,sr=np.cos(y),np.sin(y),np.cos(p),np.sin(p),np.cos(r),np.sin(r); R=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cp,-sp],[0,sp,cp]])@np.array([[cr,-sr,0],[sr,cr,0],[0,0,1]]); f=H/2/np.tan(np.radians(fov/2)); Z=np.zeros((H,W),np.float32); I=np.full((H,W),-1,np.int32); cam=np.array(eye_)
    pr=lambda P:(lambda d:np.stack([W/2+d[:,0]/np.maximum(-d[:,2],1e-3)*f,H/2-d[:,1]/np.maximum(-d[:,2],1e-3)*f,np.where(d[:,2]<-.03,1/np.maximum(-d[:,2],1e-3),0)],1))((P-cam)@R)
    yy,xx=np.mgrid[0:H,0:W]; ray=np.stack([(xx+.5-W/2)/f,-(yy+.5-H/2)/f,-np.ones((H,W))],-1)@R.T; img=np.zeros((H,W,3),np.float32); az=np.degrees(np.arctan2(ray[...,0],-ray[...,2])); el=np.degrees(np.arctan2(ray[...,1],np.hypot(ray[...,0],ray[...,2]))); l=LO['pano']; img[:]=tex('pano',wp(l['x'],l['px'],az),wp(l['y'],l['py'],el))[...,:3]*3.2
    def hit(P,At,Ix,ids):
        t=Ix[np.maximum(ids,0)]; a,b,c=P[t[...,0]],P[t[...,1]],P[t[...,2]]; n=np.cross(b-a,c-a); d=(((a-cam)*n).sum(-1)/np.where(np.abs((ray*n).sum(-1))<1e-12,1e-12,(ray*n).sum(-1)))[...,None]; X=cam+ray*d; v0,v1,v2=b-a,c-a,X-a; d00,d01,d11,d20,d21=[(x*y).sum(-1) for x,y in((v0,v0),(v0,v1),(v1,v1),(v2,v0),(v2,v1))]; q=np.maximum(d00*d11-d01*d01,1e-18); v=(d11*d20-d01*d21)/q; w=(d00*d21-d01*d20)/q; return X,{k:x[t[...,0]]*(1-v-w)[...,None]+x[t[...,1]]*v[...,None]+x[t[...,2]]*w[...,None] for k,x in At.items()}
    ras(W,H,pr(SP),SI,Z,I); on=I>=0; X,V=hit(SP,SA,SI,I); T_=LO['tread']; x,yh,z=X[...,0],X[...,1],X[...,2]
    dC=np.linalg.norm(X-cam,axis=-1); v0=X-[0,.8,0]; v1=X-cam; n2=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-6); a0,a1=n2(v0[...,[0,2]]),n2(v1[...,[0,2]]); s0=np.maximum(np.abs(v0[...,1])/np.linalg.norm(v0,axis=-1),.05); s1=np.abs(v1[...,1])/np.maximum(dC,.01)
    skew=sm(.16,.62,np.abs(a0[...,0]*a1[...,1]-a0[...,1]*a1[...,0])/s0+np.maximum(s1/s0-1.35,0)*.5); prone=sm(.60,.34,cam[1])*sm(6.5,2.8,dC); r=np.hypot(x,z); low=np.maximum(prone,skew*sm(.55,1.1,r))
    tr=tex('tread',wp(T_['x'],T_['px'],x),wp(T_['y'],T_['py'],-z)); al=tr[...,3]; inner=al>.5; t1=tex('snow_tile',x/1.7,-z/1.7,True)*2; tb=tex('snow_tile',(x*.34-z*.94)/4.6+.31,(x*.94+z*.34)/4.6+.31,True)*2; ti=tex('snow_tile',(x*.8-z*.6)/.62+.31,(x*.6+z*.8)/.62+.31,True)*2; t2=np.where(inner[...,None],ti,tb); seam=np.clip(np.abs(al-.5)*5,0,1)
    crumbs=((t1[...,0]-1)*(sm(9,2.2,dC)*.55+.45)+1)*((t2[...,0]-1)*seam*(.5+.12*prone)+1); own=V['plain'][...,3:]; broad=V['wide'][...,:3]**2*1.5
    O_=(tex('ring',V['ring'][...,0],V['ring'][...,1])*G0*((t1[...,1]-1)*sm(4.6,1,dC)*.55+1)[...,None]*(1-low[...,None])+broad*crumbs[...,None]*low[...,None])*own; In=tr[...,:3]*G0*(((t2[...,1]-1)*seam*sm(3.6,.8,dC)*.6+1)*((t1[...,0]-1)*sm(1.7,.45,dC)*.75+1))[...,None]
    L=O_*(1-al[...,None])+In*al[...,None]; gr=(np.where(inner,ti[...,2],t1[...,2])-1)*sm(3.2,.5,dC)*.75; L=L*np.clip(1+gr,.6,2)[...,None]; img[on]=L[on]
    if os.environ.get('ONLY')!='snow':
        q=RP-cam; dd=np.linalg.norm(q,axis=1); near=RP-q/dd[:,None]*np.minimum(dd*.02,.05)[:,None]; I2=np.full((H,W),-1,np.int32); ras(W,H,pr(near),RI,Z,I2); s_=I2>=0; X,V=hit(RP,RA,RI,I2); d=np.linalg.norm(X-cam,axis=-1); n=n2(V['nor'][...,:3]); an=np.abs(n); u=np.where((an[...,1]>np.maximum(an[...,0],an[...,2]))[...,None],X[...,[0,2]],np.where((an[...,0]>an[...,2])[...,None],X[...,[2,1]],X[...,[0,1]]))*.9
        rk=tex('rock_tile',u[...,0],u[...,1],True,np.maximum(np.log2(d/f*.9*T['rock_tile'][0].shape[0])-.4,0))*3; pic=tex('stones',V['uv'][...,0],V['uv'][...,1]); see=V['see']; sd=sm(2.4,5.5,np.abs((n*(X-cam)).sum(-1)/d)/np.maximum(see[...,0],.02)); L=pic[...,:3]*G0*(1-sd[...,None])+V['wide'][...,:3]**2*1.5*np.clip(rk,.12,3)*sd[...,None]; L*=((rk[...,1]-1.158)*.16*sm(4,.9,d)*(1-sd)+1)[...,None]
        lies=see[...,0]*np.linalg.norm(X-[0,.8,0],axis=-1)/.8; behind=sm(.55,.2,lies)*sm(.06,.4,np.linalg.norm(cam-[0,.8,0])); y=see[...,1]; gone=np.maximum(sd,behind)*np.clip(1-(y+(np.clip(rk[...,1]*.43,0,1)-.5)*2.2*y*(1-y)),0,1); a=np.where(np.clip((pic[...,3]-.4)/.6,0,1)*(1-gone)>.5,1,np.clip(pic[...,3]*2.5,0,1)*(1-np.maximum(sd*.85,np.maximum(gone,behind)))*np.maximum(sm(.018,.055,see[...,0]),y))[...,None]*s_[...,None]; img=img*(1-a)+L*a
        if os.environ.get('UVOUT'): np.savez(os.environ['UVOUT'],uv=V['uv'],s=s_,X=X,pic=pic,L=L,a=a,img=img)
        if os.environ.get('DBG'): Image.fromarray(np.concatenate([np.stack([a[...,0],s_*.5,sd],-1),np.stack([y,see[...,0]*3,np.clip(pic[...,3],0,1)],-1)]).clip(0,1).__mul__(255).astype(np.uint8)).save(os.environ['DBG'])
    return (agx(img)*255).astype(np.uint8)
o=[]
for v in sys.argv[4:]: e,r,f=v.split('|'); o.append(shot([float(t) for t in e.split(',')],[float(t) for t in r.split(',')],float(f)))
Image.fromarray(np.concatenate(o)).save(out,quality=93)
