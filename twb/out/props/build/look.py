"""look.py t cam to fov out : quick grey picture of the skinned roll without the browser (numpy, no turn needed). cam/to in glTF metres"""
import sys,os; os.chdir(__file__.rsplit('/',1)[0]+'/..'); sys.path.insert(0,'build'); from skin import *; from PIL import Image
def picture(tris,cam,to,fov,W=960,H=540,cols=None):
    cam,to=np.array(cam,float),np.array(to,float); f=to-cam; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f); k=H/2/np.tan(np.radians(fov/2)); Z=np.full(W*H,1e9); C=np.zeros((W*H,3)); L=np.array([.55,.6,.58]); L/=np.linalg.norm(L)
    for (P,T),c in zip(tris,cols):
        q=P-cam; x,y,z=q@r,q@u,q@f; X=W/2+x/z*k; Y=H/2-y/z*k; a=T; A=np.stack([X,Y,z],-1)[a]; n=np.cross(P[a[:,1]]-P[a[:,0]],P[a[:,2]]-P[a[:,0]]); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12); n*=np.sign(-(n*(P[a[:,0]]-cam)).sum(1,keepdims=True)); s=(.30+.55*np.clip(n@L,0,1)+.15*np.clip(n[:,1],0,1))[:,None]*np.array(c); size=np.maximum(np.ptp(A[...,0],1),np.ptp(A[...,1],1)); N=np.clip(np.ceil(size*1.5),1,60).astype(int)
        for m in np.unique(N):
            j=N==m; t=(np.arange(m)+.5)/m; uu,vv=np.meshgrid(t,t); uu,vv=uu.ravel(),vv.ravel(); fl=uu+vv>1; uu=np.where(fl,1-uu,uu); vv=np.where(fl,1-vv,vv); B=A[j]; p=B[:,None,0]+(B[:,1]-B[:,0])[:,None]*uu[None,:,None]+(B[:,2]-B[:,0])[:,None]*vv[None,:,None]; xi=np.floor(p[...,0]).astype(int); yi=np.floor(p[...,1]).astype(int); ok=(xi>=0)&(xi<W)&(yi>=0)&(yi<H)&(p[...,2]>0); i=(yi*W+xi)[ok]; zz=p[...,2][ok]; cc=np.broadcast_to(s[j][:,None],p.shape)[ok]; o=np.argsort(-zz,kind='stable'); i,zz,cc=i[o],zz[o],cc[o]; w=zz<Z[i]; Z[i[w]]=zz[w]; C[i[w]]=cc[w]
    return Image.fromarray((np.clip(C,0,1).reshape(H,W,3)*255).astype(np.uint8))
if __name__=='__main__':
    d,acc=load(); g=np.array([[-3,-.012,-3],[3,-.012,-3],[3,-.012,3],[-3,-.012,3]],float); out=sys.argv[2]; cams=[eval('['+a+']') for a in sys.argv[3:]]; ims=[]
    for t in map(float,sys.argv[1].split(',')):
        o=pose(d,acc,t); tr=[(np.stack([q[:,0],q[:,2],-q[:,1]],1)/1e3,T) for q,_,_,T,_,_ in o]
        for c in cams: ims.append(picture([(g,np.array([[0,2,1],[0,3,2]]))]+tr,c[:3],c[3:6],c[6],cols=[(.62,.68,.78),(.92,.86,.74),(.80,.72,.58),(1,1,1)]))
    n=len(cams); w,h=ims[0].size; I=Image.new('RGB',(w*n,h*(len(ims)//n))); [I.paste(m,(i%n*w,i//n*h)) for i,m in enumerate(ims)]; I.save(out)
