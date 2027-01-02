import sys;sys.path.insert(0,"/tmp/twb/out/motion/build")
from rb import *
from walk import contacts
for n in ['m-idle-neutral-04','m-gestic-talk-neutral-02','m-idle-neutral-08','m-idle-look-around-03','m-idle-shake-leg-01','m-gestic-listen-relaxed-01','m-idle-waiting-01']:
    c=load_rb(n);P,Q=c.fk()
    for s in SIDES:
        a,y,p,r,t=foot_read(c,P,Q,s);print(n,s,'ankle0',a[0].round(3),'yaw',np.degrees(y[0]).round(1),'pitch',np.degrees(p[0]).round(1),'range',np.ptp(a,axis=0).round(3),'stands',[(round(x/60,1),round(z/60,1)) for x,z in contacts(c,P,Q,h=.03,v=.10)[s]])
    print('  pelvis',P[0,1].round(3),np.ptp(P[:,1],axis=0).round(3))
