# python3 views.py <slot> <folder> <option lines ...> -- <view names>   writes slot-<n>.txt
import sys,math,os
r=lambda y,p,o=0:'r:%.5f,%.5f,%.5f'%(math.radians(p),-math.radians(y),math.radians(o)); E='.03,.43,-.67'
V=dict(n06=('.03,.8,-.02',r(5,-21),48),n18=('-.02,.61,-.21',r(-1,-56,-2),45),n30=('-.22,.7,-.31',r(-41,-47,4),54),n57=('0,.8,0',r(-5,-15),48),n72=('-.04,.61,-.31',r(-5,-10,3),48),n60L=('-.05,.6,-.33',r(-60,-20,3),48),n45=('0,.8,0',r(0,-22),48),n85=('-.08,.5,-.55',r(15,-19,2),50),n98=('-.17,.45,-.7',r(34,-22,4),57),n60R=('0,.8,0',r(60,-20),48),nup=(E,r(-5,-10),50),n41=('0,.83,-.05',r(-12,-18),7.3),
 s_terrace=(E,'door+18,1,-6',4.3),s_door=(E,'door+4,1,0',2.6),s_wreck=(E,'wreck',2.5),s_next=(E,'nextcar+0,1.5,0',2.6),s_cat=(E,'cat',1.6),s_steps=(E,'steps+-4,2,0',2.6),s_roof=(E,'mast+-6,-12,0',3.2),s_win=(E,'nextcar',.9),s_left=(E,r(-28,-3),5),s_right=(E,r(16,-4),5),s_lower=(E,r(6,-19),4.5))
a=sys.argv[1:]; i=a.index('--'); O='/tmp/twb/'; os.makedirs(O+a[1],exist_ok=True); L=[a[1]+'/all.jpg','--each',a[1]]+a[2:i]
open(O+f'out/place/light/slot-{a[0]}.txt','w').write('\n'.join(L+[f'{n}|{V[n][0]}|{V[n][1]}|{V[n][2]}|7' for n in a[i+1:]]))
