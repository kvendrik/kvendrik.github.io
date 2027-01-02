"""Radio body in millimetres: x right, front faces -y, z up, 0 = underside. Saves work/radio.npz (mesh + baked maps)."""
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from bl import *; from lib import lathe,rounded,Mesh,rot,W
SZ=int(sys.argv[1]) if len(sys.argv)>1 else 2048
reset(); P=[]; A=lambda o,i:P.append(tag(apply(o),i))
# ids: 1 body, 2 front plate, 3 name plate, 4 slot floor, 5 lcd, 6 keys, 7 green key, 8 antenna, 9 knob, 10 collars/metal, 11 side pads, 12 connector, 13 screws, 14 small button
W2,Hh=29.5,122.
body=prism('body',[(-W2+1.5,0),(W2-1.5,0),(W2,5),(W2,Hh-7),(W2-5,Hh),(-W2+5,Hh),(-W2,Hh-7),(-W2,5)],-16,17); A(bevel(body,3.2,4),1)
back=prism('battery',rrect(0,46,54,88,4),14,21); A(bevel(back,2.,3),1)
# front plate with openings
plate=prism('plate',[(-26,3.5),(26,3.5),(26.6,8),(26.6,Hh-13),(23.5,Hh-7),(-23.5,Hh-7),(-26.6,Hh-13),(-26.6,8)],-19.4,-15); bevel(plate,1.3,3); apply(plate)
C=[]; slots=[(103-6.4,43),(103-12.6,45.5),(103-18.8,45.5),(103-25.,45.5),(103-31.2,45.5)]
C.append(prism('n',rrect(0,106.5-1.,42,6.6,1.6),-30,-18.75))
for z,w in slots: C.append(prism('s',rrect(0,z,w,3.2,1.55),-30,-15.6))
LC=(0,55.5+2,43.5,18.2); C.append(prism('l',rrect(*LC[:2],LC[2],LC[3],2),-30,-18.3)); C.append(prism('l2',rrect(0,LC[1]-.2,37.5,13.4,1.),-30,-17.0))
KX=(-14.4,0,14.4); KZ=[41.5,33.6,25.7,17.8,9.9]; 
for z in KZ:
    for x in KX: C.append(prism('k',rrect(x,z,12.6,6.3,2.2),-30,-16.5))
cut(plate,C); bevel(plate,.42,2,32); A(plate,2)
A(prism('np',rrect(0,105.5,41,6.0,1.4),-18.9,-17),3)
A(prism('sf',rrect(0,84,47,34,1),-16.6,-15.5),4)
for z,w in slots:   # speaker cloth bars behind the slots
    pass
A(bevel(prism('lcd',rrect(0,LC[1]-.2,37.3,13.2,.9),-17.6,-16),.15,1),5)
for r,z in enumerate(KZ):
    for c,x in enumerate(KX): A(bevel(prism('key',rrect(x,z,11.9,5.6,2.0),-20.5,-16.5),.75,3,40),7 if (r,c)==(0,0) else 6)
for x,z in ((-23.,8),(23.,8)): 
    s=frommesh('scr',lathe(rounded([(0,0),(.7,0),(.7,.6),(.75,.6),(1.75,.35),(1.9,0)][::-1] if 0 else [(1.9,-.3),(1.9,.2,.2),(.8,.45),(.75,-.2),(0,-.2)],.05,3)*mm,18)); s.data.transform(Matrix.Rotation(math.pi/2*2,4,'Z')); s.data.transform(Matrix.Translation(Vector((x,-19.4,z))*mm)); A(s,13)
def turn(prof,x,y,z,seg=40,flute=0,depth=0,tilt=0,fz=(0,1e9)):
    m=lathe(rounded(prof,.4,4),seg); v=m.v[:,[0,2,1]]*np.array([1,-1,1]) ; r=np.hypot(v[:,0],v[:,1]); a=np.arctan2(v[:,1],v[:,0])
    if flute: k=1-depth*(.5+.5*np.cos(a*flute))**3*((v[:,2]>fz[0])&(v[:,2]<fz[1])); v[:,0]*=k; v[:,1]*=k
    m.v=(v*mm).astype(np.float32); o=frommesh('turn',m); fix(o); o.data.transform(Matrix.Translation(Vector((x,y,z))*mm)); return o
T=Hh-.4
A(turn([(0,0),(9.4,0),(9.4,2.6,.8),(7.9,4.6,.8),(7.9,5.4),(0,5.4)],-17,0,T),10)
A(turn([(0,4.5),(6.9,4.5),(6.9,6.3,.3),(6.3,6.6),(6.6,7.0),(6.6,12,.4),(6.35,12.4),(6.35,13.1),(6.5,13.5),(5.9,30),(4.6,48),(3.85,62),(3.75,93),(4.05,93.5),(4.75,94.2,.4),(4.75,105.5,2.2),(3.2,107,1.2),(0,107.2)],-17,0,T,48),8)
A(turn([(0,0),(8.2,0),(8.2,1.4,.5),(7.2,2.4),(0,2.4)],4.5,1,T),10)
A(turn([(0,1.8),(6.6,1.8),(6.6,3.6,.3),(5.8,4.4),(5.35,14.6),(4.6,15.6,.9),(0,15.7)],4.5,1,T,120,14,.10,0,(4.6,14.6)),9)
A(turn([(0,0),(8.0,0),(8.0,1.2,.5),(7.0,2.),(0,2.)],21,1,T-1),10)
A(turn([(0,1.4),(6.3,1.4),(6.3,2.6,.3),(6.0,3.),(5.7,12.6),(4.9,13.6,1.),(0,13.7)],21,1,T-1,120,18,.075,0,(3.2,12.4)),9)
A(turn([(0,0),(3.0,0),(3.0,.9,.3),(0,1.0)],13.,-9.5,T-.4,28),10); A(turn([(0,.6),(2.1,.6),(2.1,2.0,.6),(0,2.2)],13.,-9.5,T-.4,28),14)
A(turn([(0,0),(2.5,0),(2.5,.8,.3),(1.8,.8),(0,.3)],-5.3,-10.6,T-.2,28),10)
# talk button and two ribbed pads on the left side
def side(o,x): o.data.transform(Matrix.Translation(Vector((x,0,0))*mm)); return o
def yz(name,cy,cz,w,h,r,x0,x1):
    o=prism(name,rrect(cy,cz,w,h,r),x0,x1); o.data.transform(Matrix(((0,1,0,0),(1,0,0,0),(0,0,1,0),(0,0,0,1)))); fix(o); return o
A(bevel(yz('ptt_f',0,84,17,42,4,-31,-28),.8,2),1); A(bevel(yz('ptt',0,90,12.5,24,3,-32.8,-28),1.,3),11); A(bevel(yz('p2',0,71,12.5,9,3,-32.2,-28),1.,3),11)
for i in range(6): A(bevel(yz('rib',0,82+i*3.2,9,1.1,.5,-33.3,-31),.35,2),11)
# accessory plug on the right side with its strain reliefs
A(bevel(yz('acc_f',-1,78,16,44,3,28,31),.8,2),1)
A(bevel(yz('acc',-1,76,13.5,37,3.,30,41.5),1.8,4),12); A(bevel(yz('acc2',-1,66,11,15,2.5,40,43.5),1.2,3),12); A(turn([(0,0),(3.8,0),(3.8,3,.6),(0,3.2)],0,0,0,28),13)
o=P[-1]; o.data.transform(Matrix.Translation(Vector((41,-1,85))*mm)@Matrix.Rotation(math.pi/2,4,'Y'))
ring=[(0,-2),(4.3,-2),(4.3,1.2,.4)]
for i in range(5): ring+=[(3.6-.12*i,1.6+i*2.4),(4.1-.22*i,2.0+i*2.4,.3),(4.1-.22*i,3.4+i*2.4,.3),(3.6-.12*i,3.8+i*2.4)]
A(turn(ring+[(2.6,14.6,.4),(0,14.7)],36,-1,94.5,28),12)
o=turn(ring+[(2.6,14.6,.4),(0,14.7)],0,0,0,28); o.data.transform(Matrix.Translation(Vector((37,-3,58.5))*mm)@Matrix.Rotation(math.radians(180-28),4,'Y')@Matrix.Rotation(math.radians(0),4,'X')); A(o,12)
o=merge(P,'radio'); unwrap(o); print(len(o.data.polygons)); bake(o,SZ,W+'radio.npz',aodist=7,samples=10,edge=.6)
