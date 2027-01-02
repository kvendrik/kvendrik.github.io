# do the men still find their way? every place and way that men.js uses on the terrace, against all that stands there (needs tmp/station.npz)
import numpy as np,json,cv2
z=np.load('tmp/station.npz'); J=json.load(open('tmp/station_points.json')); O=np.array([J['origin'][0],-J['origin'][2],J['origin'][1]]); loc=lambda n:np.array([J[n][0]-O[0],-J[n][2]-O[1]])
c=.1; X0,Y0=-30,-45; M=np.zeros((1100,1150),np.uint8)
for g in {k.split('/')[0] for k in z.files}:
    if g in('ground','stain','Mice','NMice','rope'): continue
    P=z[g+'/p']-O; T=P[z[g+'/i']]; T=T[(T[...,2].max(1)>.45)&(T[...,2].min(1)<2.2)]; q=((T[...,:2]-[X0,Y0])/c*8).round().astype(np.int32)
    for t in q: cv2.fillConvexPoly(M,t,255,cv2.LINE_8,3); cv2.polylines(M,[t],True,255,1,cv2.LINE_8,3)
D=cv2.distanceTransform(255-M,cv2.DIST_L2,5)*c
ter,st,fl,door,car,gap=loc('terrace'),loc('stove'),loc('flag'),loc('door'),loc('nextcar'),loc('door')+[7.3,-3.95]; f=lambda b:lambda x,y:(b+np.array([x,-y])); t,s,F,d,C=f(ter),f(st),f(fl),f(door),f(car); G=lambda x,y:gap+np.array([x,-y])
W=dict(stove=[s(.98,.12)],talk=[t(-4.9,-8.6),t(-3.75,-8.35)],pot=[s(-.55,1.15),s(-2.6,3.3),G(1.9,-.1),G(-1.7,.55),G(-5.6,1.6),C(4.2,1.4),C(.5,-2.1),C(3.6,-.9),C(5.2,.9),G(-4.6,1.),G(-.6,.05),G(2.6,-.9),s(-2.1,2.)],slip=[t(9.6,-7.2),t(4,-10.5),t(-3.4,-14.2),t(-.4,-14.9),t(4.6,-11.6),t(10,-9.8),t(11.4,-12.6)],pack=[t(-2,-27),t(3.5,-20.5),t(9.2,-15.6),t(5,-17),t(-3,-17.6),t(-8,-21.5),t(-1,-24.5),t(9.2,-22)],pockets=[t(-10.4,-19),t(-9.6,-13.5),t(-10.2,-7.4),s(-1.3,-1.5),t(-11.6,-11),t(-10.4,-19),t(-5.4,-16.2),t(1.2,-14.6)],wall=[t(17.2,-15.9),t(22.9,-22.6)],garrow=[d(-.75,.55),d(-1.4,2.9),G(-4.2,1.2),G(-.4,.1),G(3,-.6),t(-4,-3.2),t(4,-27),t(9.5,-39.5),t(15,-41.6),fl+[-7,3.1],F(-1.7,-.9)],near=[F(-1.7-10.9-2.2,-.9-4.8-.95),F(-1.7,-.9)])
for n,P in W.items():
    lo=9
    for a,b in zip(P[:-1] or P,P[1:] or P):
        for k in np.linspace(0,1,40): p=a+(b-a)*k; v=D[int((p[1]-Y0)/c),int((p[0]-X0)/c)]; lo=min(lo,v); worst=p.round(1) if v==lo else worst
    print(n,'nearest thing',round(float(lo),2),'m at',worst)
cat=loc('cat'); print('behind the vehicle',[round(float(D[int((q[1]-Y0)/c),int((q[0]-X0)/c)]),2) for q in [cat+[3.6-i*1.7,4.3+(i%2)*1.5] for i in range(5)]])
