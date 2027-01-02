# quick look at src/wind-tarp.js without a browser: python3 out/wind/tarpsee.py out.png
import re,sys,numpy as np
from PIL import Image
s=open('src/wind-tarp.js').read();g=lambda k:[float(x) for x in re.search(k+r':\[([^\]]*)\]',s).group(1).split(',')]
c=int(re.search(r'cols:(\d+)',s).group(1));r=int(re.search(r'rows:(\d+)',s).group(1));P=np.array(g('p')).reshape(-1,3)/1000
print('hem below the rope, front/back/left/right (m):',*[round(float(np.median(-P[ix,1])),2) for ix in [[(r-1)*c+i for i in range(6,c-6)],[i for i in range(6,c-6)],[j*c for j in range(4,r-4)],[j*c+c-1 for j in range(4,r-4)]]],'highest',P[:,1].max().round(2))
W=420;H=300;out=[]
for az,el in [(-8,12),(28,12),(-50,12),(172,12)]:
    a=np.radians(az);e=np.radians(el);R=np.array([[np.cos(a),0,np.sin(a)],[np.sin(a)*np.sin(e),np.cos(e),-np.cos(a)*np.sin(e)],[-np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]]);Q=P@R.T;S=170;X=W/2+Q[:,0]*S;Y=H*.35-Q[:,1]*S;Z=Q[:,2];im=np.full((H,W),40,np.uint8);zb=np.full((H,W),-9.)
    for j in range(r-1):
        for i in range(c-1):
            k=j*c+i
            for t in((k,k+c,k+1),(k+c,k+c+1,k+1)):
                x,y,z=X[list(t)],Y[list(t)],Z[list(t)];d=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0])
                if abs(d)<1e-6:continue
                n=np.cross(Q[t[1]]-Q[t[0]],Q[t[2]]-Q[t[0]]);n/=np.linalg.norm(n)+1e-9;n=n*np.sign(n[2]+1e-9);v=int(60+170*max(0,n@np.array([.6,.55,.58])))
                x0,x1,y0,y1=int(max(0,x.min())),int(min(W-1,x.max()+1)),int(max(0,y.min())),int(min(H-1,y.max()+1))
                if x1<=x0 or y1<=y0:continue
                gx,gy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));b=((gx-x[0])*(y[2]-y[0])-(x[2]-x[0])*(gy-y[0]))/d;q=((x[1]-x[0])*(gy-y[0])-(gx-x[0])*(y[1]-y[0]))/d;m=(b>=-.01)&(q>=-.01)&(b+q<=1.01);zz=z[0]+b*(z[1]-z[0])+q*(z[2]-z[0]);s_=zb[y0:y1+1,x0:x1+1];m&=zz>s_;s_[m]=zz[m];im[y0:y1+1,x0:x1+1][m]=v
    out.append(im)
Image.fromarray(np.vstack([np.hstack(out[:2]),np.hstack(out[2:])])).save(sys.argv[1])
