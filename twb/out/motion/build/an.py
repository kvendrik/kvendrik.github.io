import sys;sys.path.insert(0,"/tmp/twb/out/motion/build")
import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
from mo import *
def yaw_of(d): return np.arctan2(d[...,0],d[...,2])
def info(c):
    P,Q=c.fk();s=c.sk;ix=s.ix;hip=P[:,ix['thigh_l']]-P[:,ix['thigh_r']];hip[:,1]=0;f=np.stack([-hip[:,2],0*hip[:,0],hip[:,0]],1)  # forward from left-hip axis: left x up
    yaw=np.unwrap(yaw_of(f));pel=P[:,ix['pelvis']];v=np.gradient(gf(pel,20,axis=0),axis=0)*FPS
    return P,Q,yaw,pel,v
if __name__=='__main__':
    for n in sys.argv[1:]:
        c=load(n);P,Q,yaw,pel,v=info(c);sp=np.hypot(v[:,0],v[:,2]);ys=gf(yaw,30);w=np.gradient(ys)*FPS*57.3
        print(n,'s',round(c.n/60,1),'speed med',np.median(sp).round(2),'p10/90',np.percentile(sp,[10,90]).round(2),'turn p50',np.median(np.abs(w)).round(0),'pel h',pel[:,1].mean().round(3))
        ok=(np.abs(w)<25)&(sp>np.median(sp)*.7);d=np.diff(np.r_[0,ok,0].astype(int));a=np.where(d==1)[0];b=np.where(d==-1)[0]
        print('  straight pieces >2s:',[(round(x/60,1),round(y/60,1)) for x,y in zip(a,b) if y-x>100][:24])
