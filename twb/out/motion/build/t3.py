import sys;sys.path.insert(0,"/tmp/twb/out/motion/build")
from walk import *; import strip
R=[]
for a in [('Neutral_FW',64,76),('Heavyset_FW',72,82.5),('Depressed_FW',84,94),('HandsInPockets_FW',46,56)]:
    r=make_loop(*a,out=a[0]);e=legs(r);print('  err',np.round(e,3),'knee',[ (knee_angle(r,s).min().round(1),knee_angle(r,s).max().round(1)) for s in SIDES]);R.append(strip.draw(r,np.linspace(1,2.4,13),60,rel=0,label=a[0]))
r=make_loop('16_35-run-jog',0,1.4,start='r',v=1.2,h=.06,minl=4,fit=3,cycles=1,out='run');e=legs(r);print(e,r.contacts,[ (knee_angle(r,s).min().round(1),knee_angle(r,s).max().round(1)) for s in SIDES]);R.append(strip.draw(r,np.linspace(0,r.dur-.02,13),80,rel=0))
strip.stack(R,'../tmp/s9.png')
