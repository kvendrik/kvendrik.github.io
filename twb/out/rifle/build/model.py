import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import random
bpy.ops.wm.read_factory_settings(use_empty=True)
G1=lambda u:u-1680      # numbers read from the left half of the picture
D=math.pi/180
only=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else None
def part(f): 
    if not only or f.__name__ in only: f()
    return f

def wedge(s,a):
    # 45 degree shoulder along the rear block, fading out towards the action
    tri=lambda y,k:[(s*(a+k),y,Z(395)),(s*(a+k+24),y,Z(395)),(s*(a+k+24),y,Z(395)-24)]
    o=loft([tri(Y(1360),0),tri(Y(1090),0),tri(Y(965),9.5)]); return o
def relief(s):
    # slanted relief over the trigger: from the side wall down to the blade; behind the opening it runs out slowly, so the blade is also seen from the shooter's side
    q=lambda u,k,v=541:[(s*(7.2+17.8*(1-k)),Y(u),Z(v)),(s*30,Y(u),Z(v)),(s*30,Y(u),Z(v)+(30-7.2)*1.08*k)]
    e=lambda t:t*t*(3-2*t); return loft([q(1072-7.5*i,.08+.92*e(i/13)) for i in range(14)]+[q(840-4.5*i,1-.90*e(i/12)) for i in range(13)])
# ---------------------------------------------------------------- chassis (white)
@part
def chassis():
    main=side([(56,419,4),(338,416,1),(338,396,.8),(838,395,1.5),(862,409,4),(1000,414,3),(1163,414,1),(1163,517,1),(1120,518,5),(1100,540,3),(985,540,2),(970,528,2),(800,528,3),(787,545,3),(786,606,3),(440,556,4),(130,518,8),(56,503,4)],-21,21,bev=2.2,seg=3)
    # slanted shoulders on the rear block
    for s in(-1,1):
        main=cut(main,wedge(s,7.4))
    # forend: raised grip panels with finger scallops
    P=[(57,455,3),(424,455,4),(447,476,3),(446,515,3),(434,551,3),(128,517,8),(58,504,3)]
    for s in(-1,1):
        p=side(P,s*17,s*23.6,bev=1.4,seg=3)
        for a,b,v0,v1 in((133,181,484,545),(210,257,489,545),(286,340,488,560)):
            p=cut(p,side([(a,v0,5),(b,v0+3,5),(b+3,v1+20,2),(a-3,v1+20,2)],s*21.2,s*32,bev=1.6,seg=3))
        put('body',p)
        main=cut(main,side([(487,419,5),(722,419,5),(739,434,5),(727,468,8),(728,486,8),(739,512,5),(739,560,5),(716,568,5),(466,531,5),(470,503,8),(481,440,6)],s*17.6,s*32,bev=1.7,seg=3))
        # raised trigger-group panel
        q=side([(748,480,5),(769,458,4),(945,418,14),(998,415,8),(1163,415,1),(1163,516,1),(1117,517,5),(1097,534,3),(985,534,3),(966,522,4),(785,523,5),(750,506,5)],s*18,s*22.9,bev=1.3,seg=3)
        q=cut(q,wedge(s,7.4),lathe([(-40,5.3),(40,5.3)],36,(0,Y(1062),Z(462)),'x'),relief(s))
        put('body',q)
    # well for the magazine and channel for the bolt
    main=cut(main,box(-12.6,12.6,Y(752),Y(478),Z(700),Z(396)),lathe([(Y(1240),12.9),(Y(470),12.9)],40,(0,0,ZB)))
    # notch where the bolt handle comes down on the right side
    main=cut(main,side([(886,380,2),(934,380,2),(934,446,5),(886,446,5)],14.5,30,bev=0))
    main=cut(main,lathe([(-40,5.3),(40,5.3)],36,(0,Y(1062),Z(462)),'x')); main=cut(main,relief(-1),relief(1)); put('body',main)
    # trigger guard
    put('body',side([(765,560,4),(784,608,16),(800,660,42),(964,660,46),(1010,600,18),(1030,545,1),(1030,530,1),(765,530,1)],-8.2,8.2,[[(801,536,17),(970,536,9),(970,641,42),(801,641,42)]],bev=1.6,seg=3))
    # inside of the trigger opening
    put('body',box(-6,6,Y(968),Y(803),Z(536),Z(528),'inside'))
    for s in(-1,1):
        put('body',screw(772,488,s*22.7,3.9,s,collar=1.3),screw(1121,462,s*22.7,4.3,s,collar=1.5))
        # through socket for a sling button
        n=lambda q:[(s*t,r) for t,r in q]
        put('body',lathe(n([(21,8.0),(23.2,8.0),(23.7,7.4),(23.7,5.9),(23.1,5.3),(9,5.2),(8.9,0)]),36,(0,Y(1062),Z(462)),'x','steel',cap=False))
    # magazine catch
    put('body',side([(757,585,1),(771,585,1),(779,625,3),(782,655,2),(774,657,1.5),(766,628,3)],-5,5,bev=.8,seg=2,mat='steel'))

@part
def hinge():
    xh,uh=-28.2,1198
    # body block with an open C on the rear face, lugs above and below
    b=side([(1160,414,1),(1236,414,1),(1236,516,1),(1160,517,1)],-17.8,17.8,bev=1.1,seg=2)
    for s in(-1,1): b=cut(b,wedge(s,7.4))
    b=cut(b,box(-9.5,9.5,Y(1300),Y(1236)+13,Z(490),Z(437),bev=1.5,seg=2))
    b=cut(b,box(-40,-14,Y(1240),Y(1163),Z(489),Z(438)))
    lug=[]
    for v0,v1 in((413,437),(490,516)):
        l=slab([(-6,Y(1163),1),(-26,Y(1163),3),(-37.3,Y(1173),8),(-37.3,Y(1223),8),(-26,Y(1236),4),(-6,Y(1236),1)],Z(v1),Z(v0),bev=1.,seg=2,axis='z'); lug.append(l)
    put('body',b,*lug)
    put('body',lathe([(Z(516)-.3,4.6),(Z(413)+.5,4.6),(Z(413)+1.1,4.0),(Z(413)+1.1,2.3),(Z(413)-1,2.2),(Z(413)-1,0)],24,(xh,Y(uh),0),'z','steel'))
    put('body',box(-6.5,6.5,Y(1236)+9,Y(1236)+14,Z(482),Z(446),'steel',bev=.8), box(-2.2,2.2,Y(1236)+6,Y(1236)+14,Z(470),Z(457),'bright',bev=.6))
    # stock side: middle knuckle and arm
    k=lathe([(Z(489.4),7.6),(Z(488)+.2,8.6),(Z(438)-.2,8.6),(Z(437.6),7.6)],36,(xh,Y(uh),0),'z','paint')
    arm=slab([(-33,Y(1200),2),(-33,Y(1239),1),(-10,Y(1239),0),(-10,Y(1236)-.6,0),(-17,Y(1236)-.6,0),(-20.5,Y(1206),2)],Z(488.5),Z(438.5),bev=.8,seg=2,axis='z')
    k=add(k,arm); k=cut(k,lathe([(Z(500),4.8),(Z(430),4.8)],24,(xh,Y(uh),0),'z')); put('stock',k)
    hb=side([(1237.5,414.5,1),(1308,415,2),(1315,424,2),(1315,517,2),(1237.5,516,1)],-17.8,17.8,bev=1.2,seg=2)
    for s in(-1,1): hb=cut(hb,wedge(s,7.4))
    put('stock',hb,slab([(-33,Y(1238),1),(-10,Y(1238),0),(-10,Y(1309),0),(-17,Y(1309),2),(-33,Y(1262),12)],Z(515),Z(425),bev=.8,seg=2,axis='z'))
    # latch on the stock face: a nose that goes into the C
    put('stock',box(-6,6,Y(1240),Y(1236)+6.5,Z(480),Z(448),'steel',bev=1.2,seg=2),lathe([(0,2.2),(9,2.2),(9.8,1.4),(9.8,0)],14,(0,Y(1238),Z(464)),'y','bright'))

@part
def grip():
    vs=np.array([528,545,565,590,615,635,652,668,684,700,716,732,748,764,780,795,806,813])
    fv=[528,600,625,640,665,688,706,722,742,762,783,800,813]; fu=[990,985,984,996,1002,1009,1026,1030,1025,1038,1034,1034,1046]
    rv=[528,560,600,650,700,750,780,795,813]; ru=[1104,1107,1118,1138,1160,1181,1193,1197,1190]
    from numpy import interp
    f=interp(np.arange(520,820),fv,fu); r=interp(np.arange(520,820),rv,ru)
    ker=np.hanning(15); ker/=ker.sum(); f=np.convolve(np.pad(f,7,'edge'),ker,'valid'); r=np.convolve(np.pad(r,7,'edge'),ker,'valid')
    W=lambda v:interp(v,[528,560,600,660,730,790,806,813],[15.6,14.6,13.9,14.6,15.4,15.2,14.4,12.4])
    N=44
    def rings(grow=0,vv=vs):
        out=[]
        for v in vv:
            a,b=Y(f[int(v)-520]),Y(r[int(v)-520]); c=(a+b)/2; L=abs(a-b)/2+grow; w=W(v)+grow; R=[]
            for j in range(N):
                t=2*math.pi*j/N; ct,st=math.cos(t),math.sin(t); e=2/2.7
                R.append((w*abs(st)**e*np.sign(st),c+L*abs(ct)**e*np.sign(ct),Z(v)+ (0 if v<806 else (ct*1.0))))
            out.append(R)
        return out
    fine=np.r_[np.arange(528,806,9),806,813]
    g=loft(rings(0,fine)); 
    ins=loft(rings(.55,np.r_[np.arange(546,806,10),804,811]),'polymer')
    O=[(1026,551,3),(1099,548,2),(1230,770,3),(1230,830,1),(1112,830,1),(1108,752,4),(1092,712,10),(1070,704,8),(1052,640,10),(1026,592,8)]
    ins=both(ins,side(O,-30,30,bev=0)); 
    # moulded panels in the insert
    for s in(-1,1):
        for q in([(1078,606,2),(1092,596,2),(1110,602,2),(1124,640,3),(1106,646,3),(1086,634,3)],[(1096,652,3),(1124,646,3),(1142,690,3),(1116,698,3),(1106,690,3)],[(1118,706,3),(1146,697,3),(1162,742,3),(1134,748,3)]):
            for o_ in [q]:
                ins=cut(ins,side(q,s*13.9,s*30,bev=.8,seg=2)) if False else ins
    put('body',g,ins)
    for s in(-1,1): put('body',screw(1087,733,s*15.3,3.7,s,collar=1.9,h=1.4))

@part
def handguard():
    H=[(-12.4,25.2,1.2),(12.4,25.2,1.2),(25.6,9.6,1.5),(25.6,-10.2,1.5),(13.5,-25.8,1.5),(-13.5,-25.8,1.5),(-25.6,-10.2,1.5),(-25.6,9.6,1.5)]
    I=[(-11,22,1),(11,22,1),(22.4,8.6,1),(22.4,-9,1),(12,-22.4,1),(-12,-22.4,1),(-22.4,-9,1),(-22.4,8.6,1)]
    f=lambda P:[(a,b+ZB,r) for a,b,r in P]
    y0,y1=Y(335),Y(G1(1165))
    h=slab(f(H),y0,y1,[f(I)],bev=.7,seg=2,axis='y',cs=3)
    tools=[]
    def slot(uc,L,z,x,ang,s,w=7.6):
        o=slab([(-w/2,-L/2,w/2),(w/2,-L/2,w/2),(w/2,L/2,w/2),(-w/2,L/2,w/2)],-4,9,bev=0,axis='z',cs=4)
        rot(o,ang,'Y'); move(o,x,Y(uc),ZB+z); 
        if s>0: return o
        q=mirror(o); drop(o); return q
    aT=math.degrees(math.atan2(9.6-25.2,25.6-12.4)); aT=90+aT   # outward normal angle from vertical
    aB=90+(-aT) ; aB=180-math.degrees(math.atan2(25.6-13.5,-10.2+25.8))-90
    nT=math.degrees(math.atan2(15.6,13.2)); nB=180-math.degrees(math.atan2(15.6,12.1))
    top=[1257,1388,1518,1651,1785]; mid=[1190,1325,1461,1583,1715]; bot=[1254,1388,1518,1651,1785]
    for s in(-1,1):
        for u in top: tools.append(slot(G1(u),36,17.4,19,nT,s))
        for u in mid: tools.append(slot(G1(u),36,-.6,25.6,90,s,8.6))
        tools.append(slot(136,16,-.6,25.6,90,s,8.6))
        for u in bot: tools.append(slot(G1(u),36,-18,19.55,nB,s))
        for u in (1322,1453,1585,1718): tools.append(slot(G1(u),2.8,17.4,19,nT,s,2.8)); tools.append(slot(G1(u),2.8,-18,19.55,nB,s,2.8))
        for u in (1257,1393,1522,1649): tools.append(slot(G1(u),3.2,-.6,25.6,90,s,3.2))
        tools.append(slot(98,3.4,-.6,25.6,90,s,3.4))
    h=cut(h,join(tools)); put('body',h)
    # collar that carries the handguard, seen through the slots
    put('body',lathe([(Y(335)-1,20),(Y(200),20),(Y(196),18.5),(Y(170),18.5),(Y(168),12.2)],32,(0,0,ZB),mat='inside'))
    # back plate: nothing shows through between handguard and receiver
    put('body',slab([(a*1.01,b*1.01+ZB,q) for a,b,q in I],y0+1.2,y0+3.2,bev=0,axis='y',mat='inside',cs=2))
    # bipod rail under the front
    lo=[(-10.6,-3.2,.4),(-10.6,-4.6,.4),(-7.6,-7.6,.4),(7.6,-7.6,.4),(10.6,-4.6,.4),(10.6,-3.2,.4),(7.8,-.2,.3),(7.8,2,0),(-7.8,2,0),(-7.8,-.2,.3)]
    r=slab([(a,b+ZB-25.8,q) for a,b,q in lo],Y(G1(1486)),Y(G1(1172)),bev=.4,axis='y',mat='alu',cs=2)
    r=cut(r,join([box(-14,14,Y(G1(u))-2.6,Y(G1(u))+2.6,ZB-25.8-9,ZB-25.8-5.2) for u in range(1205,1480,28)])); put('body',r)
    # short side rail
    sr=[(1.2,-9.4,.8),(1.2,9.4,.8),(-3.2,9.4,.8),(-6.4,6.6,.6),(-6.4,-6.6,.6),(-3.2,-9.4,.8)]
    q=slab([(a-26.4,b+ZB-.6,c) for a,b,c in sr],Y(G1(1415)),Y(G1(1167)),bev=.9,seg=2,axis='y',mat='alu',cs=2)
    q=cut(q,join([box(-40,-29.6,Y(G1(u))-2.4,Y(G1(u))+2.4,ZB-14,ZB+14) for u in (1235,1263,1291,1319,1347)]))
    q=cut(q,join([box(-40,-29.8,Y(G1(u))-4.4,Y(G1(u))+4.4,ZB-14,ZB+14) for u in (1190,1386)])); put('body',q)
    for u in(1200,1377): put('body',screw(G1(u),378,-29.6,3.7,-1,'steel',h=1.3))

@part
def rail():
    t=Z(286)
    S=[(-8.6,0,.3),(8.6,0,.3),(11.6,-3,.35),(11.6,-4.4,.35),(8.6,-7.4,.3),(8.6,-11,0),(-8.6,-11,0),(-8.6,-7.4,.3),(-11.6,-4.4,.35),(-11.6,-3,.35)]
    r=slab([(a,b+t,c) for a,b,c in S],Y(864),Y(G1(1172)),bev=.45,seg=1,axis='y',cs=2)
    teeth=[]; u=G1(1172)+6
    y=Y(G1(1172))-3.2
    while y>Y(864)+3: teeth.append(box(-15,15,y-5.3,y,t-3.1,t+3)); y-=10
    r=cut(r,join(teeth)); put('body',r)
    # riser that carries the rail over the receiver, with a window
    b=side([(336,311,0),(864,311,0),(864,327,1),(846,336,1),(336,336,0)],-9.4,9.4,[[(503,314,2),(714,314,2),(722,322,2),(714,331,2),(503,331,2),(495,322,2)]],bev=.5,seg=1); put('body',b); put('body',box(-2,2,Y(724),Y(494),Z(333),Z(312),'inside'))
    put('body',lathe([(Y(200),19.6),(Y(G1(1172)),19.6),(Y(G1(1172)),12.4)],40,(0,0,ZB),mat='alu',cap=False))

@part
def receiver():
    R=[(-10.5,15.2,.8),(10.5,15.2,.8),(19.6,5.8,.8),(19.6,-9,.5),(15,-17,1),(-15,-17,1),(-19.6,-9,.5),(-19.6,5.8,.8)]
    r=slab([(a,b+ZB,c) for a,b,c in R],Y(886),Y(330),bev=.8,seg=2,axis='y',mat='steel',cs=2)
    # tang: a cradle behind the action that ends in a point
    t=side([(880,352,1),(894,384,2),(1002,412,1),(1002,440,0),(880,440,0)],-20,20,bev=.7,seg=1,mat='steel')
    t=both(t,slab([(-19.8,Y(870)),(19.8,Y(870)),(19.4,Y(930),2),(9,Y(1000),1),(-9,Y(1000),1),(-19.4,Y(930),2)],-60,120,bev=0,axis='z'))
    r=add(r,t)
    r=cut(r,lathe([(Y(1100),12.9),(Y(880),12.9),(Y(878),10.7),(Y(474),10.7)],40,(0,0,ZB),mat='steel'))
    # loading port, right side and part of the top, and the slot for the magazine below
    r=cut(r,slab([(5.5,ZB+22,0),(30,ZB+22,0),(30,ZB-5.5,0),(5.5,ZB-5.5,0)],Y(764),Y(484),bev=0,axis='y',mat='steel'))
    r=cut(r,box(-10.7,10.7,Y(752),Y(486),ZB-30,ZB-4,'steel'))
    # race for the handle root and the slot in the tang
    r=cut(r,box(-2.4,2.4,Y(985),Y(948),Z(440),Z(396),'steel',bev=1.5,seg=2))
    r=cut(r,side([(880,340),(936,340),(936,425),(880,425)],8,30,bev=0,mat='steel'))
    put('body',r)
    # stop catch on the left
    put('body',side([(792,364,2),(866,364,2),(866,383,2),(845,383,2),(842,379,1),(792,379,2)],-22.4,-19,bev=.7,seg=2,mat='steel'),side([(846,363,2),(869,363,2),(869,384,2),(846,384,2)],-24.6,-19,bev=.9,seg=2,mat='steel'))
    # safety lever on the right
    put('body',side([(938,398,2),(962,398,2),(966,412,2),(940,410,2)],14,22.5,bev=.8,seg=2,mat='steel'))
    # chamber face with its cone
    put('body',lathe([(Y(470),10.9),(Y(476),10.9),(Y(477.4),9.6),(Y(477.4),8.2),(Y(470),7.35),(Y(330),7.0),(Y(329),0)],36,(0,0,ZB),mat='bright',cap=False,face='t-'))
    # wall that closes the magazine well at the front, feed ramp
    put('body',box(-10.6,10.6,Y(487),Y(470),ZB-20,ZB-10.6,'steel'))
    put('body',lathe([(Y(335),13.6),(Y(300),13.6),(Y(298),12.6)],32,(0,0,ZB),mat='steel',cap=False))

@part
def barrel():
    u0,u1=G1(1230),G1(624.5); y0,y1=Y(u0),Y(u1); R=11.55
    ys=np.r_[np.linspace(y0,Y(G1(700)),10),np.linspace(Y(G1(700)),Y(G1(664)),12)[1:],Y(G1(650)),Y(G1(626)),Y(G1(623))]
    ya,yb=y0-50,Y(G1(676))
    def mod(th,t,r):
        if t>yb or t<ya:return r
        d=2.3; e=yb-t
        k=min(1,math.sqrt(max(0,1-(1-min(e,14)/14)**2)))
        c=max(0,math.cos(6*th)*1.25-.2)/1.05
        return r-d*(k*c**.8 if c>0 else 0)
    prof=[(y,R) for y in ys]; prof[-1]=(prof[-1][0],R-1)
    put('body',lathe(prof,96,(0,0,ZB),mat='steel',mod=mod,cap=False))
    put('body',lathe([(y0,R),(Y(300),12.5)],32,(0,0,ZB),mat='steel',cap=False))
    # shoulder ring (suppressor origin), thread, and in front of it the muzzle brake with three slots on each side. The suppressor slides over the brake and screws on behind it
    s=Y(G1(620)); ye=Y(G1(623)); n0=s-11; e=s+19.5; f=s+66
    put('body',lathe([(n0-3,11.4),(n0-1.2,11.0),(n0-.4,10.9),(n0,10.9),(n0+.5,13.0),(n0+1.1,13.5),(s-3.4,13.5),(s-2.9,13.1),(s-2.6,12.5),(s-1.9,12.5),(s-1.6,13.4),(s-1.1,14.6),(s-.3,14.6),(s,14.1),(s+.1,12.95)],96,(0,0,ZB),mat='steel',cap=False))
    put('body',lathe([(s+.05,12.99),(s+1.3,12.99),(e+.4,12.99)],96,(0,0,ZB),mat='bright',cap=False))
    put('body',thread(s+.9,e,2.,14.15,12.97,48,(0,0,ZB)))
    b=lathe([(s-2,8.),(s-2,12.9),(e+.2,12.9),(e+.9,12.3),(e+1.9,12.3),(e+2.8,13.25),(f-3.2,13.25),(f-.9,12.4),(f,11.),(f,7.2),(f-1.4,5.6),(f-1.6,5.5),(f-5,5.5),(f-5.1,8.2),(e+3.6,8.2),(e+3.5,5.5),(e,5.4),(e-1,4.4),(e-3,4.35)],64,(0,0,ZB),mat='steel',close=True)
    # slots: slanted backwards, rounded ends, cut through both walls; between them the ribs keep the full thickness
    for k in range(3):
        y=e+8.4+k*11.3; pl=[(y-1.7,-8.4,2.6),(y+3.3,-8.4,2.6),(y+5.9,10.4,2.6),(y+.9,10.4,2.6)]
        b=cut(b,slab([(q,z+ZB,r) for q,z,r in pl],-20,20,bev=0,axis='x',mat='steel',cs=6))
    b=cut(b,lathe([(e+3.7,8.15),(f-5.2,8.15)],48,(0,0,ZB),mat='inside'))
    put('body',b)
    put('body',lathe([(e-2.9,4.4),(e-30,4.3),(e-30.1,0)],40,(0,0,ZB),mat='bright',cap=False,face=-1))
    global MUZ; MUZ=f

@part
def suppressor():
    s=Y(G1(620)); L=lambda g:Y(G1(g))
    c=[(L(548),18.6),(L(546.5),20.75),(L(541),21.4),(L(538),22.3),(L(322),22.3),(L(320.5),21.6),(L(318.5),21.6),(L(317),22.0),(L(63),22.0),(L(62),21.6),(L(59.5),21.6),(L(58.5),21.9),(L(48),21.9),(L(43.5),20.4),(L(43),19.6),(L(43),13.5),(L(45),12.8),(L(45),7.6),(L(43.6),6.9),(L(43.6),5.4),(L(46),4.9),(L(120),4.9),(L(121),0)]
    put('suppressor',lathe(c,72,(0,0,ZB),mat='steel',cap=False))
    # wrench nut
    nut=lathe([(s+.05,14.8),(s+.05,17.4),(L(612),20.4),(L(608),21.7),(L(602),22.3),(L(560),22.3),(L(556),21.6),(L(553),20.4),(L(545),20.4)],96,(0,0,ZB),mat='steel')
    for i in range(8): nut=cut(nut,rot(slab([(-14,L(607),3),(14,L(607),3),(14,L(561),3),(-14,L(561),3)],ZB+20.2,ZB+30,bev=.9,seg=2,axis='z',cs=4),45*i+12,'Y',(0,0,ZB)))
    nut=cut(nut,lathe([(s-5,14.7),(s+.1,14.7),(s+1,14.25),(s+36,14.25)],40,(0,0,ZB),mat='bright')); put('suppressor',nut)
    p=2.; put('suppressor',thread(s+.9,s+22,p,13.05,14.3,40,(0,0,ZB),inner=True))
    e=s+21; put('suppressor',lathe([(e,14.35),(e+52,14.3),(e+56,5),(e+80,5),(e+80.1,0)],40,(0,0,ZB),mat='inside',cap=False,face=-1))

@part
def magazine():
    # tilted a little, like the picture. MB: how much further it sticks out than in the first version
    MB=44
    m=side([(486,440,1),(743,440,1),(743,664+MB,2),(486,636+MB,2)],-11.4,11.4,bev=1.4,seg=3,mat='steel')
    m=cut(m,side([(492,400),(737,400),(737,640+MB,0),(492,612+MB,0)],-9.9,9.9,bev=0,mat='inside'))
    # two ribs pressed inwards on each side, a shallow step along the bottom, a seam at the back
    for s in(-1,1):
        for u in(566,664): m=cut(m,side([(u,560,5),(u+17,560,5),(u+17,618+MB+(u-566)*.11,5),(u,616+MB+(u-566)*.11,5)],s*10.35,s*20,bev=.9,seg=3,mat='steel'))
        m=cut(m,side([(470,627+MB),(760,659+MB),(760,700+MB),(470,700+MB)],s*10.95,s*20,bev=0,mat='steel'))
    put('magazine',m)
    put('magazine',side([(480,634+MB,3),(748,664+MB,3),(748,674+MB,3),(480,644+MB,3)],-12.7,12.7,bev=1.1,seg=3,mat='steel'))
    # feed lips, follower
    for s in(-1,1): put('magazine',slab([(s*11.4,Z(440)-2,0),(s*11.4,Z(430),1.5),(s*7,Z(424),1),(s*6.4,Z(427),.5),(s*10,Z(433),1),(s*10,Z(440)-2,0)],Y(700),Y(560),bev=.2,axis='y',mat='steel',cs=3))
    put('magazine',slab([(-9.4,Z(446),0),(-9.4,Z(438),3),(-3,Z(432),3),(3,Z(436),3),(9.4,Z(443),2),(9.4,Z(446),0)],Y(730),Y(500),bev=.4,axis='y',mat='polymer',cs=3))

@part
def trigger():
    # full curved blade: straight down from the housing, sweeps back and comes forward again at the tip
    p=smooth_path([(0,Y(872),Z(524)),(0,Y(884),Z(546)),(0,Y(901),Z(566)),(0,Y(912),Z(588)),(0,Y(911),Z(612)),(0,Y(896),Z(634))],6)
    w=np.interp(np.linspace(0,1,len(p)),[0,.35,.75,.95,1],[4.8,3.6,2.9,2.2,1.4])
    T=np.gradient(p,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.c_[T[:,0]*0,-T[:,2],T[:,1]]
    pts=[(*(p[i]+N[i]*w[i])[1:],0) for i in range(len(p))]+[(*(p[i]-N[i]*w[i])[1:],0) for i in range(len(p))][::-1]
    put('trigger',slab(pts,-5.2,5.2,bev=1.3,seg=3,axis='x',mat='steel'))
    put('trigger',box(-3.4,3.4,Y(894),Y(852),Z(536),Z(516),'steel'))

@part
def bolt():
    y=Y
    prof=[(y(480),8.7),(y(481.5),9.5),(y(500),9.5)]
    yy=list(np.linspace(y(512),y(540),6))+list(np.linspace(y(560),y(800),6))+list(np.linspace(y(815),y(840),6))
    prof=[(t,9.5) for t in [y(505)]+yy+[y(893)]]
    def flute(th,t,r):
        a,b=y(840),y(512); e=min(t-a,b-t)
        if e<=0:return r
        k=math.sqrt(max(0,1-(1-min(e,7)/7)**2)); c=max(0,math.cos(6*th+.6)*1.3-.3); return r-1.7*k*min(1,c)**.7
    put('boltHandle',lathe(prof,60,(0,0,ZB),mat='bright',mod=flute,cap=False))
    # head: three lugs, recessed face
    lug=lambda th,t,r: 10.4 if math.cos(3*th)>.25 else 8.6
    put('boltHandle',lathe([(y(505),9.5),(y(504.5),8.5),(y(499),8.5)],48,(0,0,ZB),mat='bright',cap=False,face='t+'),
        lathe([(y(499),8.5),(y(498.8),10.3),(y(483),10.3),(y(481),9.6),(y(481),7.7)],60,(0,0,ZB),mat='bright',mod=lambda th,t,r:r if r<9 else r-(0 if math.cos(3*th)>.1 else 1.7),cap=False),
        lathe([(y(481),7.7),(y(486),7.5),(y(486.2),1.2),(y(485.8),0)],40,(0,0,ZB),mat='bright',cap=False,face='t+'))
    # collar with the handle root, stem and knurled knob. Built pointing right, then turned to the closed angle.
    put('boltHandle',lathe([(y(892),9.5),(y(893),11.6),(y(894.5),12.3),(y(919),12.3),(y(920.5),11.6),(y(920.5),9)],48,(0,0,ZB),mat='steel',cap=False))
    root=slab([(8,y(894),1),(17.5,y(894),1.5),(22,y(899),2.5),(22,y(915),2.5),(17.5,y(920),1.5),(8,y(920),1)],-5.4,5.4,bev=1,seg=2,axis='z',mat='steel')
    path=smooth_path([(15,y(907),0),(24,y(908),0),(34,y(911),0),(46,y(917),0),(56,y(923),0)],5)
    rr=np.interp(path[:,0],[15,22,30,45,56],[5.6,5.2,4.5,4.4,5.2]); st=sweep(path,rr,18,'steel')
    d=Vector(path[-1]-path[-4]).normalized(); 
    base=[(-1,4.6),(1,5.3),(4,6.6),(8,8.7),(11,10.2),(12.3,10.8),(12.9,11.15),(16,11.75),(19,11.95),(22,11.75),(24.6,11.2)]
    kb=join([lathe(base[:6]+[(12.7,10.7),(12.9,11.0)],64,mat='steel',cap=False),knurl(base,12.9,24.6,48,.42),lathe([(24.6,11.2),(24.8,10.75),(25.4,10.6),(26.8,9.9),(28.1,8.6),(29.1,6.8),(29.8,4.4),(30.1,2),(30.15,0)],64,mat='steel',cap=False)])
    q=Vector((0,1,0)).rotation_difference(d); kb.data.transform(Matrix.Translation(path[-1])@q.to_matrix().to_4x4())
    h=join([root,st,kb]); move(h,0,0,ZB)
    rot(h,33,'Y',(0,0,ZB))      # closed: 33 degrees below the horizontal
    global KAX,KO; m_=Matrix.Rotation(33*D,4,'Y'); KAX=tuple(m_@d); KO=tuple(m_@Vector(path[-1])+Vector((0,0,ZB)))
    global KNOB; v=Matrix.Rotation(33*D,4,'Y')@(Vector(path[-1])+d*17); KNOB=(v.x,v.y,v.z+ZB)
    put('boltHandle',h)
    # shroud and cocking piece
    put('bolt',lathe([(y(920.8),10.5),(y(921),11.9),(y(923),12.5),(y(938),12.5),(y(944),12.2),(y(953),10.2),(y(956),9.9),(y(971),9.9),(y(975.5),8.7),(y(976),8.2),(y(976),6.4),(y(975),6.1),(y(975),5.7),(y(976.4),5.3),(y(976.8),0)],56,(0,0,ZB),mat='steel',cap=False))
    put('bolt',lathe([(y(925),6),(y(500),6)],12,(0,0,ZB),mat='inside'))

def tube(prof,n=48,at=(0,0,ZS),mat='alu',**k): return lathe(prof,n,at,mat=mat,cap=False,**k)
@part
def scope():
    y=Y
    # objective ring and the bell under the tape; inside is blackened with baffle steps
    put('scope',tube([(y(100),27.2),(y(74),27.4),(y(70),30.),(y(68),30.6),(y(56),30.9),(y(54),30.5),(y(51),30.5),(y(49),31),(y(31.5),31),(y(28.6),30.2),(y(28),29.2),(y(28),27.8),(y(30),27.2)],72))
    put('scope',tube([(y(30),27.2),(y(44),27),(y(44),26.4),(y(58),26.2),(y(58),25.6),(y(75),25.4)],72,mat='inside',face=-1))
    put('scope',tube([(y(100),27.2),(y(215),26.8),(y(400),16.4),(y(405),16.9)],40))
    put('scope',tube([(y(405),17),(y(520),17)],40),tube([(y(660),17),(y(852),17)],40))
    # centre saddle: a soft ball between the turrets
    prof=[(y(518),17),(y(523),18.2),(y(531),19.4)]+[(y(593+62*math.sin(a)),19.4+4.6*math.cos(a)**.8) for a in np.linspace(-1.35,1.35,13)]+[(y(655),19.4),(y(662),18.2),(y(667),17)]
    put('scope',tube(prof,56))
    put('scope',lathe([(14,20),(23.4,19.6),(24.6,18.9),(24.6,15)],48,(0,y(593),ZS),'z','alu',cap=False))
    for s in(-1,1): put('scope',lathe([(s*14,19.4),(s*22.4,18.8),(s*23.4,18.2),(s*23.4,14)],48,(0,y(593),Z(173)),'x','alu',cap=False))
    # left focus knob
    f=scallop(20,1.1)
    put('scope',lathe([(-23.2,17.4),(-23.7,17.8),(-33.6,17.8),(-34,17.4)],56,(0,y(593),Z(173)),'x','dial' if 0 else 'alu',cap=False))
    put('scope',lathe([(-34,16.8),(-34.1,18.6),(-35,19.2),(-35.2,19.2),(-43.6,19.2),(-44.6,18.5)],120,(0,y(593),Z(173)),'x','alu',mod=lambda th,t,r:r if t>-35.1 else f(th,t,r),cap=False))
    put('scope',lathe([(-44.6,18.5),(-45,17.6),(-45,14.6),(-44.7,14.3),(-44.7,7.4),(-44.3,7.1),(-44.3,0)],56,(0,y(593),Z(173)),'x','alu',cap=False))
    put('scope',rot(box(-44.9,-43.9,y(593)-6,y(593)+6,Z(173)-.9,Z(173)+.9,'inside'),-52,'X',(0,y(593),Z(173))))
    # right windage knob, smaller
    put('scope',lathe([(23.2,14.6),(23.7,15),(31,15),(31.3,14.6)],48,(0,y(593),Z(173)),'x','alu',cap=False))
    put('scope',lathe([(31.3,14.6),(31.4,16),(32.2,16.6),(32.4,16.6),(39,16.6),(40,15.9),(40.2,15),(40.2,0)],96,(0,y(593),Z(173)),'x','alu',mod=lambda th,t,r:scallop(18,1)(th,t,r) if 32.3<t<39.9 else r,cap=False))
    # zoom ring and eyepiece
    f2=scallop(26,1.5,1.4)
    put('scope',tube([(y(846),17),(y(849),19.5),(y(853),22.),(y(856),23.6)],72),
        tube([(y(856),23.6),(y(858),24.6),(y(862),25.),(y(866),25.),(y(914),25),(y(918),24.7),(y(922),23.6)],156,mod=lambda th,t,r:f2(th,t,r) if y(916)<t<y(864) else r),
        tube([(y(922),23.6),(y(926),23.8),(y(944),23.8),(y(947),23.2),(y(948),21.9),(y(1084),21.9),(y(1086),24.4),(y(1091),25.),(y(1109),25.),(y(1111),24.6),(y(1113),24.6),(y(1115),25.2),(y(1119),25.2),(y(1121.6),24.7),(y(1122.4),23.9),(y(1122.5),23.3),(y(1122.2),22.6),(y(1121.2),22.2)],72),
        tube([(y(1121.2),22.2),(y(1118.6),21.9),(y(1118.3),21.75),(y(1118.1),21.2),(y(1117.8),21.0),(y(1115.6),20.8),(y(1115.4),20.6),(y(1115.2),20.05),(y(1114.9),19.85)],72,face='t-'))
    put('scope',tube([(y(1114.9),19.85),(y(1113.4),19.75),(y(1106),19.65)]+[q for k in range(3) for q in ((y(1105-6*k),19.5-.2*k),(y(1104.6-6*k),18.9-.2*k),(y(1102.6-6*k),18.8-.2*k),(y(1102.2-6*k),19.4-.2*k))],64,mat='inside',face=-1))
    put('scope',lathe([(24,2.6),(26,2.6),(26.8,2),(26.8,0)],16,(0,y(868),ZS),'z','alu',cap=False))

@part
def turret():
    y=Y; f=scallop(20,1.15)
    a=(0,y(593),ZS)
    put('turret',lathe([(23.8,17.4),(24.8,18.1),(38,18.1),(38.4,17.6)],64,a,'z','alu',cap=False))
    put('turret',lathe([(38.4,17.2),(38.5,18.8),(39.4,19.4),(39.6,19.4),(47.6,19.4),(48.7,18.6)],120,a,'z','alu',mod=lambda th,t,r:f(th,t,r) if t>39.5 else r,cap=False))
    put('turret',lathe([(48.7,18.6),(49.2,17.6),(49.2,14.9),(48.9,14.6),(48.9,4.6),(48.5,4.4),(48.5,0)],56,a,'z','alu',cap=False))

@part
def mount():
    y=Y
    b=side([(414,260,1),(776,260,1),(776,300,1.5),(414,300,1.5)],-15.5,15.5,bev=.7,seg=2,mat='alu')
    b=cut(b,box(-9.2,9.2,y(690),y(498),Z(320),Z(240)))
    # dovetail underneath
    b=cut(b,slab([(-8.6,Z(286)+.05),(8.6,Z(286)+.05),(11.7,Z(286)-3),(11.7,Z(286)-9),(-11.7,Z(286)-9),(-11.7,Z(286)-3)],y(790),y(400),bev=0,axis='y'))
    put('scope',b)
    for u0,u1 in((416,476),(714,776)):
        c=(u0+u1)/2
        # clamp blocks left and right and the knurled nuts
        put('scope',box(-18.6,-12,y(u1),y(u0),Z(301),Z(259),'alu',bev=1,seg=2),box(12,18.2,y(u1),y(u0),Z(301),Z(259),'alu',bev=1,seg=2))
        put('scope',lathe([(-18.4,4),(-19.6,4),(-19.6,6.3),(-20.2,6.9),(-26,6.9),(-26.7,6.2),(-26.7,4.4),(-26,4.1),(-26,2.9),(-26.6,2.7),(-26.6,0)],72,(0,y(c),Z(280)),'x','alu',mod=lambda th,t,r:scallop(12,.8,1.5)(th,t,r) if r>6 else r,cap=False))
        put('scope',lathe([(18,4.6),(20,4.6),(20.4,4),(20.4,0)],6,(0,y(c),Z(280)),'x','alu',cap=False))
        # ring: lower half with its post, upper cap with slanted shoulders, two screws a side
        z=ZS; 
        lo=[(-22.3,z-.3,1),(22.3,z-.3,1),(22.3,z-9,2),(17.5,z-19,5),(14.5,z-23,3),(15.5,Z(262),0),(-15.5,Z(262),0),(-14.5,z-23,3),(-17.5,z-19,5),(-22.3,z-9,2)]
        up=[(-22.3,z+.3,1),(-22.3,z+7.5,1.5),(-10.5,z+21,2.5),(10.5,z+21,2.5),(22.3,z+7.5,1.5),(22.3,z+.3,1)]
        bore=lathe([(y(u1)-5,17.7),(y(u0)+5,17.7)],56,(0,0,z),mat='alu')
        for pl,vtop in((lo,0),(up,1)):
            h=slab(pl,y(u1)+.4,y(u0)-.4,bev=.9,seg=2,axis='y',mat='alu',cs=3); h=cut(h,dup(bore))
            if not vtop:
                h=cut(h,box(-9.5,9.5,y(u1)-3,y(u0)+3,Z(262)-3,Z(250),bev=0)) if False else h
            else:
                T=[]
                for s in(-1,1):
                    for u in(c-14,c+14):
                        n=Vector((s*13.5,0,11.8)).normalized(); o=lathe([(-6,3.3),(9,3.3)],20,(0,0,0),'z',mat='alu'); o.data.transform(Matrix.Translation((s*16.6,y(u),z+14))@Vector((0,0,1)).rotation_difference(n).to_matrix().to_4x4()); T.append(o)
                        k=lathe([(-5,3),(-2.6,3),(-2.2,2.5),(-2.2,1.6),(-3.8,1.5),(-3.8,0)],12,(0,0,0),'z',mat='steel',cap=False); k.data.transform(Matrix.Translation((s*16.6,y(u),z+14))@Vector((0,0,1)).rotation_difference(n).to_matrix().to_4x4()); put('scope',k)
                h=cut(h,join(T))
            put('scope',h)
        drop(bore)
    # recoil lug between the posts
    put('scope',box(-8,8,y(704),y(696),Z(290),Z(262),'alu',bev=.5))

@part
def caps():
    # closed position; hinge on the right. Opened they lie back along the side of the scope. Hidden at rest (export.py): the pictures show the scope without caps.
    for node,u,R,sg in(('capFront',28,31.2,1),('capRear',1122.5,25.4,-1)):
        y0=Y(u); f=lambda q:[(y0+sg*a,r) for a,r in q]
        put(node,lathe(f([(-2.6,R+.22),(-2.8,R+.5),(-2.6,R+.8),(.7,R+.8),(1.3,R+.45),(1.45,R-.5),(1.45,R*.80),(1.15,R*.785),(1.15,R*.30),(1.45,R*.285),(1.45,0)]),48,(0,0,ZS),mat='polymer',cap=False),
            lathe(f([(-2.6,R+.22),(.0,R+.12),(.45,R-.5),(.5,R*.93),(-.35,R*.925),(-.5,R*.905),(-.35,R*.885),(.5,R*.88),(.55,R*.56),(.15,R*.55),(.15,R*.52),(.55,R*.51),(.55,R*.16),(.2,R*.15),(.2,0)]),48,(0,0,ZS),mat='polymer',cap=False,face=-1))
        hx=R+(3.4 if sg>0 else 2.9); P_=[box(R-1,hx+1.,y0+sg*-1.6,y0+sg*1.4,ZS-5.5,ZS+5.5,'polymer',bev=.6),lathe([(-5.5,1.8),(5.5,1.8)],14,(hx,y0,ZS),'z','polymer'),slab([(-R-3.4,ZS-5,2),(-R+1,ZS-7,0),(-R+1,ZS+7,0),(-R-3.4,ZS+5,2)],y0+sg*.2,y0+sg*1.4,bev=.4,axis='y',mat='polymer')]
        Q_=[box(R-1,hx+1.4,y0+sg*-4.5,y0+sg*1.4,ZS+z-2.4,ZS+z+2.4,'polymer',bev=.8,seg=2) for z in(-8.4,8.4)]
        if sg<0:
            for o_ in P_+Q_: rot(o_,14,'Y',(0,0,ZS))        # hinge low on the right: the open cap hides behind the eyepiece
        put(node,*P_); put('capMounts',*Q_,lathe(f([(-7.5,R-.05),(-7.5,R+.45),(-7.2,R+.7),(-3.3,R+.7),(-3.,R+.45),(-3.,R-.05)]),48,(0,0,ZS),mat='polymer',cap=False))

@part
def stock():
    F=[(1300,416,2),(1352,430,5),(1396,396,6),(1600,396,2),(1712,430,3),(1712,625,2),(1440,627,7),(1312,518,6)]
    win=[(1366,467,5),(1421,408,6),(1574,408,5),(1593,424,5),(1593,530,5),(1577,547,5),(1441,547,7),(1366,483,5)]
    dia=[(1346,495,8),(1363,488,8),(1440,551,8),(1441,566,8),(1420,569,8),(1348,508,8)]
    wh=[(1600,564,1.5),(1702,564,1.5),(1702,594,1.5),(1600,594,1.5)]
    f=side(F,-12.6,12.6,[win,dia,wh],bev=1.5,seg=3)
    for s in(-1,1): f=cut(f,side([(1392,380,6),(1602,380,2),(1602,640,2),(1434,640,8),(1404,560,8)],s*8.4,s*30,bev=0))      # slim struts round the window
    for s in(-1,1):
        f=cut(f,side([(1449,561,6),(1582,561,6),(1582,598,6),(1465,598,6),(1449,580,6)],s*5.6,s*20,bev=1,seg=2))
        # raised rims along the window and the lower web
        put('stock',cut(side([(1606,404,3),(1702,404,3),(1702,540,3),(1690,548,3),(1606,548,3)],s*11,s*14.2,bev=1,seg=2),lathe([(s*10,3.4),(s*30,3.4)],20,(0,Y(1656),Z(503)),'x')))
    put('stock',cut(f,lathe([(-10,3.4),(-30,3.4)],20,(0,Y(1656),Z(503)),'x'),lathe([(10,3.4),(30,3.4)],20,(0,Y(1656),Z(503)),'x')))
    # thumb wheel
    f3=lambda th,t,r:r-(.7 if (int(round(th/(2*math.pi)*72))%2) else 0) if r>16.9 else r
    put('stock',lathe([(Z(591),14),(Z(591),16),(Z(588.5),17),(Z(569.5),17),(Z(567),16),(Z(567),14)],72,(0,Y(1651),0),'z','steel',mod=f3))
    # lower hook
    h=side([(1452,630,3),(1712,630,1),(1712,728,1),(1752,732,3),(1752,764,3),(1742,772,4),(1612,775,8),(1576,762,8),(1580,738,8),(1604,716,8),(1596,684,12),(1566,664,4),(1470,664,4)],-11.6,11.6,bev=2.2,seg=3)
    h=cut(h,*[side([(u,650,.8),(u+7,650,.8),(u+3,670,0),(u-4,670,0)],-20,20,bev=0) for u in(1496,1512,1528,1544)]); put('stock',h)
    for s in(-1,1):
        put('stock',side([(1612,690,3),(1712,690,1),(1712,722,1),(1640,722,4),(1618,712,4)],s*10,s*12.6,bev=.8,seg=2))
        put('stock',screw(1620,649,s*11.5,3.6,s,collar=1),screw(1335,467,s*12.4,3.8,s,collar=1.2))
    # cheek piece: a thin saddle
    top=Z(324); hw=21.5
    se=lambda w,h,z0,n,k:[(w*np.sign(math.cos(a))*abs(math.cos(a))**(2/k),z0+h*math.sin(a)**(2/k),0) for a in np.linspace(0,math.pi,n)]
    arc=[(hw,top-60,0)]+se(hw,33,top-33,33,2.35)+[(-hw,top-60,0)]
    ina=[(-hw+3.1,top-60,0)]+se(hw-3.1,29.8,top-33,21,2.35)[::-1]+[(hw-3.1,top-60,0)]
    c=slab(arc+ina,Y(1745),Y(1325),bev=0,axis='y')
    c=both(c,side([(1328,322,4),(1744,322,4),(1736,347,4),(1716,402,5),(1704,411,4),(1612,411,5),(1592,388,8),(1420,387,6),(1380,384,8),(1356,352,10),(1328,344,3)],-40,40,bev=0))
    c=bevel(c,.9,2,40); put('stock',c)
    put('stock',box(-8.5,8.5,Y(1700),Y(1400),Z(396),Z(372),'paint',bev=1.5))
    # posts, clamp knob, small screws
    put('stock',lathe([(Z(443),4.4),(Z(441),5),(Z(414),5)],20,(0,Y(1498),0),'z','steel'),lathe([(Z(440),2.6),(Z(414),2.6)],14,(0,Y(1560),0),'z','steel'))
    s=-1
    put('stock',lathe([(-14,11),(-15.2,11),(-15.6,10.4),(-15.6,8)],40,(0,Y(1660),Z(461)),'x','steel',cap=False),lathe([(-15.5,9),(-20.6,9),(-21.4,8.2),(-21.4,5.6),(-20.4,5.2),(-20.4,3.2),(-21.8,2.8),(-21.8,0)],6*8,(0,Y(1660),Z(461)),'x','steel',mod=lambda th,t,r:(r*math.cos(math.pi/6)/math.cos((th%(math.pi/3))-math.pi/6)*1.06 if r>8 else r),cap=False))
    put('stock',screw(1660,461,14,5,1,collar=2))
    for s in(-1,1): put('stock',lathe([(s*13,4.2),(s*14.5,4.2),(s*14.6,3.4),(s*13,3.3),(s*10.2,3.3),(s*10.2,0)],20,(0,Y(1656),Z(503)),'x','inside',cap=False))
    # rods to the butt
    for v,r in((463,5.2),(576,6.2),(650,5.2)): put('stock',lathe([(Y(1765),r),(Y(1700),r)],24,(0,0,Z(v)),mat='steel',cap=False),lathe([(Y(1722),r+1),(Y(1712),r+1)],24,(0,0,Z(v)),mat='steel'))
    put('stock',side([(1742,434,10),(1754,420,6),(1782,420,4),(1782,752,4),(1757,752,6),(1757,600,8),(1742,560,8)],-14.5,14.5,bev=1.8,seg=3),
        side([(1771,384,6),(1786,369,5),(1848,369,1),(1848,752,1),(1790,752,6),(1779,740,5)],-18.8,18.8,bev=2.2,seg=3))
    b=side([(1846,373,1),(1892,371,6),(1908,385,6),(1901,440,30),(1893,520,60),(1897,610,60),(1912,700,30),(1915,752,6),(1904,767,6),(1846,750,1)],-18.3,18.3,bev=4.2,seg=4,mat='rubber'); put('stock',b)
    # height wheel in the butt
    put('stock',lathe([(Z(619),13),(Z(619),18.4),(Z(616),19.6),(Z(514),19.6),(Z(511),18.4),(Z(511),13)],72,(0,Y(1812)-1.2,0),'z','steel',mod=lambda th,t,r:r-(.7 if (int(round(th/(2*math.pi)*72))%2) else 0) if r>19 else r)) if 0 else None
    for s in(-1,1):
        q=side([(1822,512,1),(1846,512,1),(1846,618,1),(1822,618,1)],s*15,s*20.4,bev=.6,seg=1,mat='steel'); q=cut(q,join([side([(1816,v),(1850,v),(1850,v+4.5),(1816,v+4.5)],s*19.6,s*25,bev=0,mat='steel') for v in range(520,612,9)])); put('stock',q)

@part
def bipod():
    y=lambda g:Y(G1(g))
    # clamp on the rail
    put('body',side([(G1(1238),458,1),(G1(1390),458,1),(G1(1390),488,2),(G1(1238),488,2)],-14,14,bev=1,seg=2,mat='alu'),
        lathe([(-14,5.4),(-15.5,5.4),(-15.7,4.8),(-19.4,4.8),(-20,4.2),(-20,2.4),(-19.2,2.2),(-19.2,0)],24,(0,y(1310),Z(471)),'x','steel',cap=False),
        side([(G1(1244),462,2),(G1(1386),462,2),(G1(1386),482,2),(G1(1244),482,2)],-15.6,-13,bev=.7,mat='alu'),
        side([(G1(1392),459,1),(G1(1480),459,1),(G1(1488),466,1),(G1(1470),476,2),(G1(1392),476,1)],-9,9,bev=.8,mat='alu'))
    # head: pressed steel yoke
    put('body',box(-15,15,y(1398),y(1240),Z(500),Z(487),'steel',bev=1.5,seg=2),side([(G1(1300),498,3),(G1(1420),498,3),(G1(1420),625,4),(G1(1352),625,4),(G1(1352),560,4),(G1(1300),540,4)],-7,7,bev=1,mat='steel'))
    ear=[(G1(1292),541,4),(G1(1392),535,2),(G1(1404),545,3),(G1(1404),622,2),(G1(1392),634,2),(G1(1358),634,2),(G1(1356),610,3),(G1(1322),598,12),(G1(1296),566,10)]
    arm_=[(G1(1384),545,3),(G1(1424),497,5),(G1(1452),496,5),(G1(1455),510,5),(G1(1410),572,4),(G1(1384),575,3)]
    for s in(-1,1):
        n_='bipodL' if s<0 else 'bipodR'
        put(n_,side(ear,s*24.4,s*26.1,bev=.35,seg=1,mat='steel',cs=6),screw(G1(1350),552,s*26,4.6,s,'steel',h=1.8,hexr=2),lathe([(s*16,3),(s*25,3)],14,(0,y(1350),Z(552)),'x','steel'))
        put(n_,side([(G1(1356),624,1),(G1(1404),624,1),(G1(1404),634,1),(G1(1356),634,1)],s*15,s*25.6,bev=.4,mat='steel'))
        put('body',side(arm_,s*20.8,s*22.4,bev=.35,seg=1,mat='steel',cs=6))
        put('body',lathe([(s*8,2.4),(s*22,2.4)],14,(0,y(1441),Z(505)),'x','steel'),lathe([(s*22.2,3.6),(s*24.2,3.6),(s*24.6,3),(s*24.6,0)],18,(0,y(1441),Z(503)),'x','bright',cap=False))
        put('body',lathe([(s*14,3.4),(s*21,3.4),(s*21.4,2.8),(s*21.4,0)],14,(0,y(1420),Z(612)),'x','steel',cap=False),lathe([(s*8,3),(s*23,3)],12,(0,y(1384),Z(622)),'x','steel'))
    put('body',box(-22.2,22.2,y(1412),y(1398),Z(615),Z(545),'steel',bev=1.5,seg=2))
    # tilt lock with its lever
    put('body',lathe([(y(1400),9),(y(1448),9),(y(1449),6.4),(y(1478),6.4),(y(1479),7.6),(y(1512),7.6),(y(1516),6.6),(y(1516),0)],24,(0,0,Z(549)),mat='steel',cap=False))
    lv=side([(G1(1482),533,5),(G1(1512),533,5),(G1(1516),552,5),(G1(1534),640,4),(G1(1532),662,3),(G1(1514),662,3),(G1(1510),640,4),(G1(1484),560,6)],-5,5,bev=1.6,seg=3,mat='steel'); put('body',lv)
    # legs. Each leg hangs on its own bolt; rest position is folded, pointing at the muzzle
    for node,s in(('bipodL',-1),('bipodR',1)):
        X=s*16.2; at=(X,0,Z(567))
        put(node,lathe([(y(1385),7.8),(y(1383),8.6),(y(1290),8.6),(y(1288),8.0),(y(1224),8.0),(y(1221),7.1),(y(1060),7.1),(y(1058),8.6),(y(1032),8.6),(y(1030),7.1),(y(985),7.1),(y(985),6),(y(964),6)],32,at,mat='steel',cap=False))
        put(node,side([(G1(1328),534,4),(G1(1372),534,4),(G1(1384),570,4),(G1(1366),592,4),(G1(1328),592,4)],X-6.6 if s>0 else X-6.9,X+6.9,bev=1.2,seg=2,mat='steel'))
        # height screw, stop
        put(node,lathe([(Z(600),2.4),(Z(586),2.4)],14,(X,y(1277),0),'z','steel'),lathe([(Z(636),7.6),(Z(634),8.6),(Z(622),8.6),(Z(620),7.6),(Z(619),3.4),(Z(598),3.4)],48,(X,y(1277),0),'z','steel',mod=lambda th,t,r:scallop(14,.7,1.5)(th,t,r) if r>8 else r))
        put(node,lathe([(Z(622),3.2),(Z(588),3.2)],12,(X,y(1322),0),'z','steel'))
        # extension catch
        put(node,side([(G1(985),541,2),(G1(1054),541,2),(G1(1054),556,1),(G1(985),556,1)],X-4.4,X+4.4,bev=.8,seg=2,mat='steel'),side([(G1(1006),517,3),(G1(1062),517,3),(G1(1062),530,1),(G1(1052),530,1),(G1(1048),524,1),(G1(1012),524,1),(G1(1012),545,1),(G1(1006),545,1)],X-5,X+5,bev=.5,seg=1,mat='steel'))
        a=np.linspace(-.2,2*math.pi-.6,26); put(node,sweep([(X+8.9*math.sin(t),y(1033),Z(567)+8.9*math.cos(t)) for t in a],1.15,8,'steel'))
        # foot
        put(node,lathe([(y(966),2.5),(y(966),7.4),(y(965),10.8),(y(963),11.6),(y(916),11.8),(y(912),10.4),(y(908),10.4),(y(907.5),13.6),(y(906),15.2),(y(903),16.),(y(899),16.1)]+[(y(897.5-.0-20.5*(1-(q/15.6)**2)**.62)+(.0 if k%2 else -.75),q) for k,q in enumerate(np.linspace(15.4,1.4,15))]+[(y(876.4),0)],48,at,mat='rubber',cap=False))
        put(node,lathe([(-0.5,1.8),(.4,1.8),(.4,0)],10,(X+s*11.5,y(938),Z(566)),'x','inside',cap=False) if s>0 else lathe([(.5,1.8),(-.4,1.8),(-.4,0)],10,(X-11.5,y(938),Z(566)),'x','inside',cap=False))
        # hook round the leg
        t=np.linspace(-2.2,2.5,22); hk=[(X+8.4*math.sin(q),y(1082)-1.2*(q),Z(567)+8.4*math.cos(q)) for q in t]
        hk=[(X+s*3.5,y(1104)+1,Z(524)),(X+s*3,y(1090),Z(530)),(X+s*0.5,y(1086),Z(540))]+[p for p in hk if False]
        lo=[(X-6,y(1082),Z(544)),(X-8.6,y(1080),Z(567)),(X-5.8,y(1078),Z(588)),(X,y(1077),Z(593)),(X+5.8,y(1078),Z(588)),(X+8.6,y(1080),Z(567)),(X+6,y(1084),Z(545)),(X+1.5,y(1092),Z(530)),(X,y(1101),Z(519)),(X+.5,y(1109),Z(517)),(X+.6,y(1110),Z(524)),(X,y(1103),Z(526))]
        put(node,sweep(smooth_path(lo,4),1.05,8,'bright'))
        # spring: its own node, pinned at the head (origin) and reaching to the hook
        S=(X+s*0,y(1441),Z(505)); E_=(X,y(1106),Z(520)); LL=(Vector(E_)-Vector(S)).length
        n=36; R_=4.0; L0,L1=16.5,LL-8.5; hx=[]; m_=n*11
        for i in range(m_+1): a=2*math.pi*i/11; hx.append((R_*math.cos(a),L0+(L1-L0)*i/m_,R_*math.sin(a)))
        # the wire leaves the first and the last coil in a half turn towards the middle and ends in an open eye
        st=smooth_path([(1.6,-1.9,0),(-.6,-2.6,0),(-2.5,-.8,0),(-2.3,1.7,0),(-.4,3.2,0),(.2,6,-.3),(.1,L0-5,-.6),(-.6,L0-2.2,-2.6),(1.6,L0-.75,-3.75)],5)[:-1]
        en=smooth_path([(R_*math.cos(.55),L1+.25,R_*math.sin(.55)),(1.2,L1+1.3,3.6),(-1.2,L1+3.,1.8),(-.6,L1+5.2,.2),(0,LL-1.9,.0),(0,LL-.6,1.9),(0,LL+1.5,1.3),(0,LL+1.9,-.6),(0,LL+.5,-1.8)],5)
        sp=coil([*st,*hx,*en],.8,6,11)
        q=Vector((0,1,0)).rotation_difference(Vector(E_)-Vector(S)); sp.data.transform(Matrix.Translation(S)@q.to_matrix().to_4x4()); put('springL' if s<0 else 'springR',sp)

@part
def lens():
    y=Y
    def dome(y0,r,b,node,mat='glass',face='t+'):
        put(node,lathe([(y0+b*(1-(q/r)**2),q) for q in np.linspace(r,0,6)],36,(0,0,ZS),mat=mat,cap=False,face=face))
    dome(y(58),25.6,2.2,'glassFront'); dome(y(1110.6),19.7,-1.0,'glassRear',face='t-')
    put('scope',lathe([(y(75),25.4),(y(100),22),(y(101),0)],48,(0,0,ZS),mat='inside',cap=False,face='t+'),lathe([(y(1073),19),(y(1070),18),(y(1070),0)],48,(0,0,ZS),mat='inside',cap=False,face='t-'))
    dome(y(90),23.5,2.5,'lensInFront','lensin'); dome(y(1093),18.7,-3.6,'lensInRear','lensin','t-')
