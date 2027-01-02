"""grey pictures from his own eyes in the new layout: look7.py <state npz or name,...> out.png [ABCDEF]"""
import sys,os,numpy as np,cv2; import clay
# name: eye (x right, y forward, z up), yaw (left +), pitch, picture angle
EYES=dict(A=((0,0,.80),-6,-16,48),B=((-.01,.02,.79),0,-35,48),C=((0,.28,.68),0,-56,48),D=((0,.40,.70),0,-48,50),E=((0,-.02,.80),12,-19,48),F=((-.05,.2,.75),30,-50,48),G=((.05,.2,.75),-30,-50,48),
 X=((1.1,1.2,.7),180-42,-22,40),Y=((-1.1,1.1,.7),180+45,-22,40),Z=((0,1.9,.6),180,-12,36))
def cam(x,n,F,e,W=960,H=540):
    c,yaw,pit,fov=EYES[e]; c=np.array(c,float); a,b=np.radians(yaw),np.radians(pit); f=np.array([-np.sin(a)*np.cos(b),np.cos(a)*np.cos(b),np.sin(b)]); r=np.cross(f,[0,0,1.]); r/=np.linalg.norm(r); u=np.cross(r,f); s=(H/2)/np.tan(np.radians(fov/2)); d=x-c; z=d@f
    P=np.stack([W/2+d@r/np.maximum(z,1e-3)*s,H/2-d@u/np.maximum(z,1e-3)*s,z],1); Z=np.full((H,W),1e9);O=np.zeros((H,W,3)); clay.rast(P,n,F,W,H,Z,O); return clay.shade(O,Z,f,r,u,s,W,H)
if __name__=='__main__':
    V=sys.argv[3] if len(sys.argv)>3 else 'ABDEXY'; R=[]; names=sys.argv[1].split(',')
    for nm in names:
        x,n,F=clay.load(nm); R.append([cam(x,n,F,e) for e in V])
    if len(R)==1: r=R[0]; r=r+[r[0]*0]*(len(r)%2); im=np.vstack([np.hstack(r[i:i+2]) for i in range(0,len(r),2)]) if len(r)>1 else r[0]
    else: im=np.vstack([np.hstack([b[i] for b in R]) for i in range(len(V))])
    cv2.imwrite(sys.argv[2],im)
