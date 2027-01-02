# the cable-car station and its snow saddle. local metres: X right, Y away from the player, Z up; 0,0,0 = front corner of the hall at floor height. -> tmp/station.npz
import numpy as np,sys,json,cv2
sys.path.insert(0,'build'); import ground as G,cars,carpaint; from meshkit import Kit,rng
from scipy.ndimage import gaussian_filter as gf,map_coordinates as mc
sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
DIST=float(__import__('os').environ.get('DIST','265')); a,s=G.ray(1030,694); ORG=np.array([DIST*np.sin(a),DIST*np.cos(a),G.EYE+DIST*s]); TH=np.radians(42); cu,su=np.cos(TH),np.sin(TH); print('origin',ORG)
k=Kit(); U=lambda u,v,z=0.:np.array([u*cu-v*su,u*su+v*cu,z])              # building axes: u along the long wall, v along the bay
def hx(grp,p0,p1,c,shift=(0,0),**kw):
    "box in building axes; shift moves the top in u,v (slanted walls)"
    (u0,v0,z0),(u1,v1,z1)=p0,p1; K=[]
    for z,du,dv in((z0,0,0),(z1,*shift)):
        for v in(v0,v1):
            for u in(u0,u1): K.append(U(u+du,v+dv,z))
    k.hexa(grp,K,c,**kw)
def conc(top,base=0.,rust=0.,t=None):
    t=rng.uniform(.2,.8) if t is None else t
    def f(P,N): return np.stack([np.clip((top-P[:,2])/8,0,1),np.clip(1-(P[:,2]-base)/2.2,0,1),np.full(len(P),t),np.full(len(P),rust)],1)
    return f
C=lambda top,base=0.,rust=0.,t=None:dict(c=0,cf=conc(top,base,rust,t))
EX={}                                                                        # parts with their own picture coordinates: group -> [points, normals, triangles, uv, c]
def exadd(grp,P,N,I,UV,c=(0,0,0,0)): EX.setdefault(grp,[]).append((np.asarray(P,float),np.asarray(N,float),cars.orient(np.asarray(P,float),np.asarray(N,float),np.asarray(I,int)),np.asarray(UV,float),np.broadcast_to(np.asarray(c,float),(len(P),4))))
def stain(u,z,w,h,a=.8,v=-.02,kind=0.,face='v'):
    'rust or water that ran down a wall below something iron: a thin sheet just before the wall'
    nu,nz_=5,9; q=[]; cc=[]
    for j in range(nz_):
        for i in range(nu): s_=i/(nu-1); t_=j/(nz_-1); q.append(U(u-w/2+w*s_,v,z-h*t_) if face=='v' else U(v,u+w/2-w*s_,z-h*t_)); cc.append((s_,t_,(u*.37+z*.11)%1,a))
    I=[t for j in range(nz_-1) for i in range(nu-1) for t in((j*nu+i,j*nu+nu+i,j*nu+i+1),(j*nu+i+1,j*nu+nu+i,j*nu+nu+i+1))]; n_=(U(0,-1) if face=='v' else U(-1,0)); k.add('stain',q,np.tile(n_,(len(q),1)),I,np.array(cc))
# ---------------- hall 30 x 24 x 19, bay open to the front left (-u); its front leans out over the bay
H=19.; Lh,Wh=30.,24.; T=1.15
hexw=lambda v0,v1,**kw:k.hexa('concrete',[U(2.6,v0,-3),U(Lh,v0,-3),U(2.6,v1,-3),U(Lh,v1,-3),U(-1.6,v0,H),U(Lh,v0,H),U(-1.6,v1,H),U(Lh,v1,H)],0,cf=conc(H),**kw)
hexw(0,T,step=.7); hexw(Wh-T,Wh)                                             # long walls, front edge slanted
hx('concrete',(Lh-T,T,-3),(Lh,Wh-T,H),**C(H))
hx('concrete',(-1.6,-.25,H-1.5),(Lh+.25,Wh+.25,H+.55),**C(H+.55))            # roof plate
hx('concrete',(2.2,T,-3.4),(12,Wh-T,-.0),**C(0)); hx('concrete',(12,T,-1),(Lh-T,Wh-T,.0),**C(0))
hx('concrete',(14,T,0),(14.8,Wh-T,H-1.5),**C(H))                              # back of the bay
for v in(6.2,17.8):                                                          # each wheel turns between two pillars
    for a0,a1,b0,b1 in((3.9,6.1,4.7,6.1),(8.3,10.6,8.3,9.8)): k.hexa('concrete',[U(a0,v-.95,0),U(a1,v-.95,0),U(a0,v+.95,0),U(a1,v+.95,0),U(b0,v-.5,10.85),U(b1,v-.5,10.85),U(b0,v+.5,10.85),U(b1,v+.5,10.85)],0,cf=conc(11.0))
RU=(.34,.13,.06,.7); DK=(.05,.05,.055,.35); ST=(.20,.20,.20,.45); WH=(.62,.62,.58,.18); GR=(.17,.19,.15,.4)
for v,R in((6.2,4.1),(17.8,4.1)):                                            # the big wheels
    o=U(7.2,v,11.25); d=U(1,.0)-U(0,0); YR=(.46,.20,.065,.62); k.ring('paint',o-d*.17,d,R,.115,YR,64,8); k.ring('paint',o+d*.17,d,R,.115,YR,64,8); k.ring('paint',o,d,R-.17,.14,YR,64,8,1.2); k.cyl('paint',o-d*.55,o+d*.55,.55,YR,20); k.cyl('paint',o-d*2.2,o+d*2.2,.20,ST,12); [k.box('paint',o+d*q_-[.5,.5,.42],o+d*q_+[.5,.5,.25],DK,bev=.04,step=.4) for q_ in(-1.75,1.8)]
    for q in range(8): e=(np.cos(q*np.pi/4+.2)*(U(0,1)-U(0,0))+np.sin(q*np.pi/4+.2)*np.array([0,0,1.])); k.cyl('paint',o+e*.4,o+e*(R-.2),.12,YR,8,.085)
for v in(3.2,9.2,14.8,20.8): hx('paint',(-3.4 if v<10 else -1.2,v-.18,-.42),(13,v+.18,.02),RU,step=2)        # rails sticking out of the bay
for z in(16.4,): hx('paint',(3,T,z),(3.5,Wh-T,z+.55),DK,step=2)
for v in(4.,8.5,12,15.5,20): hx('paint',(3.2,v-.12,15.9),(13.8,v+.12,16.3),DK,step=2)
hx('concrete',(2.2,T,0),(2.6,9.4,.75),**C(.75)); 
for v in np.arange(1.6,9.4,1.5): k.cyl('paint',U(2.4,v,.7),U(2.4,v,1.75),.035,RU,6)
k.tube('paint',[U(2.4,1.4,1.72),U(2.4,9.3,1.72)],.035,RU,6)
k.lump('lamp',U(9.4,3.4,15.2),np.eye(3),(.3,.3,.34),(1,.62,.28,.9),10,7,1.)
# long wall: old window, pipes, electric box, joints
def window(u,v,z,w,h,face,louv=6,lit=False,rust=1):
    "face 'v': in a wall facing -v ; 'u': in a wall facing -u"
    P=(lambda a,b,z:(u+a,v+b,z)) if face=='v' else (lambda a,b,z:(u+b,v+a,z)); bx=lambda g,a0,b0,z0,a1,b1,z1,c,**kw:hx(g,*[tuple(np.minimum(P(a0,b0,z0),P(a1,b1,z1))),tuple(np.maximum(P(a0,b0,z0),P(a1,b1,z1)))],c,**kw)
    if lit:                                                                  # a dirty pane with a bulb somewhere behind it, one half has a rag for a curtain
        o_=np.array(U(*P(w*.62,0,0))); 
        def warm_(Q,N_): d_=np.linalg.norm((Q-[o_[0],o_[1],z+h*.72])*[1,1,1.2],axis=1); side_=np.linalg.norm((Q-U(*P(0,0,0)))[:,:2],axis=1)<w*.40; g_=np.exp(-(d_/.62)**2); return np.stack([np.ones(len(Q)),.54+.16*g_-.06*side_,.17+.16*g_-.04*side_,(.17+.55*g_)*np.where(side_,.55,1)],1)
        bx('lamp',0,-.03,z,w,.02,z+h,0,cf=warm_,step=.14,bev=.002)
    else: bx('glass',0,-.03,z,w,.02,z+h,(.015,.018,.02,0),step=3)
    for a0,z0,a1,z1 in((-.14,z-.14,w+.14,z),(-.14,z+h,w+.14,z+h+.14),(-.14,z,0,z+h),(w,z,w+.14,z+h)): bx('concrete',a0,-.14,z0,a1,.05,z1,(.25,.3,.6,.7*rust),bev=.02)
    for i in range(louv): bx('paint',0,-.09,z+h*(i+.25)/louv,w,-.02,z+h*(i+.62)/louv,(.12,.09,.07,.8),step=3,bev=.01)
    if lit: bx('paint',w/2-.03,-.07,z,w/2+.03,-.02,z+h,DK,step=3,bev=.01); bx('paint',0,-.07,z+h*.5-.03,w,-.02,z+h*.5+.03,DK,step=3,bev=.01)
window(5.2,0,10.6,3.2,1.5,'v',5)
for u,z0,z1 in((20.4,12.6,H+.9),(23.6,12.2,H+1.3)):
    k.tube('paint',[U(u,-.34,z0),U(u,-.34,z1-.3),U(u,-.05,z1)],.11,(.23,.22,.21,.6),10)
    for z in np.arange(z0+.4,z1-.5,1.6): hx('paint',(u-.2,-.4,z),(u+.2,0,z+.09),DK,bev=.01)
hx('paint',(17.2,-.62,5.4),(18.7,-.0,8.),(.21,.23,.22,.35),bev=.05); hx('snow',(17.1,-.7,8.),(18.8,0,8.22),(1,0,0,0),bev=.1); k.tube('paint',[U(17.7,-.3,8.1),U(17.5,-.25,9.6),U(17.9,-.15,10.8),U(18.,0,11.2)],.035,DK,6); k.tube('paint',[U(18.2,-.3,8.1),U(18.5,-.25,9.4),U(18.2,-.15,10.8),U(18.1,0,11.2)],.035,DK,6)
for u,z,w,h,a_ in((20.4,12.7,.9,4.6,.95),(23.6,12.3,.8,3.8,.9),(5.6,10.5,.7,3.0,.7),(6.9,10.5,1.4,4.2,.9),(8.2,10.5,.6,2.4,.8),(17.4,5.4,.7,3.6,.75),(18.5,5.4,.6,2.6,.7),(12.4,16.8,.5,5.,.5),(14.6,16.8,1.6,6.5,.55),(27.2,16.8,1.2,7.,.6),(2.6,15.2,.8,5.,.5),(29.2,13.,.5,6.,.6)): stain(u,z,w,h,a_)
for u,v0 in((9.5,-.09),(19.3,-.07)): k.hexa('concrete',[U(u+x,v0*0-.012-(.02 if x in(.0,.14) else 0),z) for z in(-2,H-1.5) for y in(0,1) for x in(0,.05)],0,cf=conc(H),bev=.004,step=2) if 0 else None
# broken edges: pieces of the roof plate and of the slanted front are gone, bare gravel and a bent iron shows
# ---------------- annex with the lit door
A0,A1,B0,B1,HA=4.6,15.4,-10.2,0.,5.9
dv=B0+1.5; DW,DH,WT_=1.16,2.28,.38; cq=lambda:C(HA,0,0,.42)                    # door opening 1.16 x 2.28 m, wall 38 cm thick
hx('concrete',(A0,B0,-3),(A1,B0+WT_,HA),bev=.03,step=.6,**cq()); hx('concrete',(A1-WT_,B0+WT_-.01,-3),(A1-.004,B1,HA),bev=.01,**cq()); hx('concrete',(A0-.45,B0-.45,HA-.1),(A1+.45,B1,HA+.42),**C(HA+.42))
hx('concrete',(A0+.004,B0+WT_-.01,-3),(A0+WT_,dv,HA),bev=.006,step=.5,**cq()); hx('concrete',(A0,dv+DW,-3),(A0+WT_,B1,HA),bev=.012,step=.6,**cq()); hx('concrete',(A0,dv,DH),(A0+WT_,dv+DW,HA),bev=.004,step=.5,**cq()); hx('concrete',(A0,dv,-3),(A0+WT_,dv+DW,.05),bev=.004,**cq())
IN=dict(c=(.35,.75,.5,0),step=.45); hx('concrete',(A0+WT_,B0+WT_,-.2),(A0+5.6,dv+3.7,.05),**IN); hx('concrete',(A0+WT_,dv+3.6,0),(A0+5.6,dv+3.75,3.3),**IN); hx('concrete',(A0+5.5,B0+WT_,0),(A0+5.65,dv+3.7,3.3),**IN); hx('concrete',(A0+WT_,B0+WT_,3.2),(A0+5.6,dv+3.7,3.35),**IN)
k.lump('lamp',U(A0+2.7,dv+1.0,2.45),np.eye(3),(.13,.13,.17),(1,.58,.22,1.),10,7,1.); k.cyl('paint',U(A0+2.7,dv+1.0,2.5),U(A0+2.7,dv+1.0,3.2),.012,DK,5); k.cyl('paint',U(A0+2.7,dv+1.0,2.53),U(A0+2.7,dv+1.0,2.66),.20,DK,12,.05)
WO=(.20,.12,.06,.1); hx('paint',(A0+1.1,dv+3.0,.75),(A0+3.0,dv+3.55,.82),WO,bev=.01,step=.4)                                               # a table, a shelf with tins, coats on hooks
for u_ in(1.18,2.88): hx('paint',(A0+u_,dv+3.05,.05),(A0+u_+.07,dv+3.5,.75),WO,bev=.01)
hx('paint',(A0+.9,dv+3.36,1.62),(A0+3.2,dv+3.6,1.66),WO,bev=.01,step=.4)
for i_,u_ in enumerate((1.0,1.2,1.38,1.72,1.9,2.3,2.48,2.9)): h_=.12+.05*(i_%3); k.cyl('paint',U(A0+u_,dv+3.48,1.66),U(A0+u_,dv+3.48,1.66+h_),.065,[(.30,.28,.2,.2),(.35,.07,.05,.3),(.12,.16,.12,.2),(.4,.38,.33,.2)][i_%4],10)
for u_ in(3.6,4.05,4.6): k.lump('canvas',U(A0+u_,dv+3.42,1.15),np.array([U(1,0),U(0,1),[0,0,1.]]),(.42,.24,1.05),(.34,.33,.28,.2),10,7,.8)
hx('paint',(A0+1.6,dv+2.4,.05),(A0+2.0,dv+2.8,.5),WO,bev=.01)
IRON=(.15,.115,.09,.95); 
for v0,v1,z0,z1 in((dv-.13,dv+.03,.0,DH+.12),(dv+DW-.03,dv+DW+.13,.0,DH+.12),(dv-.13,dv+DW+.13,DH-.02,DH+.13)): hx('paint',(A0-.05,v0,z0),(A0+.12,v1,z1),IRON,bev=.015,step=.5)
def leaf(a_deg,hv,hu):                                                       # the steel door, hinged on the left, folded back past a right angle: its inside faces the player
    q=np.radians(a_deg); e=np.array([-np.sin(q),-np.cos(q)]); n=np.array([np.cos(q),-np.sin(q)])   # along the leaf, and out of its inner side, in u,v
    pt=lambda s_,o,z:U(*(np.array([hu,hv])+e*s_+n*o),z)
    bx=lambda g,s0,s1,o0,o1,z0,z1,c,**kw:k.hexa(g,[pt(s_,o,z) for z in(z0,z1) for o in(o0,o1) for s_ in(s0,s1)],c,**kw); W0=DW-.05; G_=(.150,.135,.115,.72)
    wz0,wz1,ws0,ws1=1.45,1.86,.40,.76
    for a0,a1,z0,z1 in((0,W0,.06,wz0),(0,W0,wz1,DH-.05),(0,ws0,wz0,wz1),(ws1,W0,wz0,wz1)): bx('paint',a0,a1,-.022,.022,z0,z1,G_,step=.3,bev=.006)
    for a0,a1,z0,z1 in((0,.09,.06,DH-.05),(W0-.09,W0,.06,DH-.05),(0,W0,.06,.16),(0,W0,DH-.15,DH-.05),(0,W0,.98,1.07)): bx('paint',a0,a1,.022,.060,z0,z1,IRON,step=.4,bev=.01)
    for a0,a1,z0,z1 in((ws0-.05,ws1+.05,wz0-.05,wz0),(ws0-.05,ws1+.05,wz1,wz1+.05),(ws0-.05,ws0,wz0,wz1),(ws1,ws1+.05,wz0,wz1)): bx('paint',a0,a1,-.03,.045,z0,z1,IRON,step=.4,bev=.006)
    bx('lamp',ws0,ws1,-.006,.006,wz0,wz1,(1,.66,.30,.13),step=.3,bev=.001); bx('paint',W0-.16,W0-.06,.05,.10,1.06,1.10,(.3,.3,.3,.3),bev=.008); bx('paint',W0-.17,W0-.05,.05,.065,.98,1.2,DK,bev=.004)
    for z in(.35,1.15,1.95): k.cyl('paint',pt(0,0,z),pt(0,0,z+.16),.03,DK,8)
_g=k.g; k.g={}; leaf(104,dv+DW,A0-.06); _n=k.g; k.g=_g; [k.g.setdefault('L'+a_,[]).extend(b_) for a_,b_ in _n.items()]
stain(dv+DW/2,HA-.1,2.2,1.9,.5,A0-.015,0,'u'); stain(dv+DW+2.5,2.1,1.6,1.7,.75,A0-.015,0,'u'); stain(dv+DW+.1,DH-.1,.35,2.1,.8,A0-.015,0,'u')
window(A0,B0+4.6,2.2,2.2,1.25,'u',0,lit=True,rust=.4); window(A0+3.2,B0,2.7,2.7,1.0,'v',6)
for u,w,h,a_ in((A0+3.5,.6,2.2,.8),(A0+4.7,1.2,2.6,.6),(A0+5.7,.5,1.8,.8)): stain(u,2.6,w,h,a_,B0-.02)
stain(A0+2.1,HA-1.2,.6,3.4,.85,B0-.02); stain(A0+8.6,HA-.1,2.2,2.6,.45,B0-.02)
k.cyl('paint',U(A0,dv+.55,3.05),U(A0-.5,dv+.55,3.15),.04,DK,6); k.lump('lamp',U(A0-.55,dv+.55,2.98),np.eye(3),(.36,.36,.30),(1,.66,.30,1.),10,7,1.); k.cyl('paint',U(A0-.55,dv+.55,3.08),U(A0-.55,dv+.55,3.24),.26,DK,12,.08)
hx('concrete',(A0-1.6,dv-.5,-.6),(A0,dv+1.7,.05),**C(.05)); hx('paint',(A0+2,B0-.5,HA-1.2),(A0+2.12,B0-.05,HA+.1),RU,step=2)
# ---------------- lower annex behind, with railing
hx('concrete',(Lh,2,-3),(Lh+13,16,9.),**C(9.)); hx('concrete',(Lh,1.7,8.7),(Lh+13.3,16.3,9.35),**C(9.35)); window(Lh+3,2,4.6,2.4,1.2,'v',5); window(Lh+8,2,4.6,2.4,1.2,'v',0,lit=True,rust=.5)
for u in np.arange(Lh+.4,Lh+13.4,2.1): k.cyl('paint',U(u,2,9.3),U(u,2,10.5),.04,ST,6)
for z in(9.9,10.5): k.tube('paint',[U(Lh+.4,2,z),U(Lh+13,2,z),U(Lh+13,16,z)],.035,ST,6)
for v in np.arange(4,16.2,2.1): k.cyl('paint',U(Lh+13,v,9.3),U(Lh+13,v,10.5),.04,ST,6)
# roof: whips, vents
for u,v,h in((8,18,5.5),(22,8,3.6),(25.5,3,4.4),(12,3,2.2)): k.cyl('paint',U(u,v,H+.5),U(u,v,H+.5+h),.05,DK,6,.018); hx('concrete',(u-.4,v-.4,H+.5),(u+.4,v+.4,H+.8),**C(H+.8))
hx('concrete',(16,13,H+.5),(18.4,15.4,H+1.7),**C(H+1.7)); 
# ---------------- lattice mast
mo=U(46.5,5); hm=27.; w0,w1=1.7,.62; MC=(.30,.30,.30,.30); cor=[np.array([x,y]) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))]; at=lambda i,z:np.array([*(mo[:2]+cor[i%4]*(w0+(w1-w0)*z/hm)),z])
for i in range(4): k.cyl('paint',at(i,-1.5),at(i,hm),.085,MC,6)
zz=[0]; 
while zz[-1]<hm-1: zz.append(zz[-1]+2*(w0+(w1-w0)*zz[-1]/hm)*.95)
zz[-1]=hm
for j in range(len(zz)-1):
    for i in range(4): k.cyl('paint',at(i,zz[j]),at(i+1,zz[j]),.035,MC,4); k.cyl('paint',at(i,zz[j]) if j%2 else at(i+1,zz[j]),at(i+1,zz[j+1]) if j%2 else at(i,zz[j+1]),.032,MC,4)
k.cyl('paint',[*mo[:2],hm],[*mo[:2],hm+7],.05,MC,6,.02)
def dish(p,d,R): d=np.asarray(d,float);d/=np.linalg.norm(d); k.cyl('paint',p,p+d*.55,R,(.72,.72,.70,.05),24); k.ring('paint',p+d*.55,d,R,.05,(.6,.6,.58,.1),24,6); k.cyl('paint',p-d*.7,p,.1,MC,6)
dish(np.array([mo[0]-1.5,mo[1]-.9,20.5]),(-.75,-.65,0),1.25); dish(np.array([mo[0]+1.4,mo[1]-.8,18.]),(.8,-.6,0),.85); dish(np.array([mo[0]-1.6,mo[1]-.8,14.2]),(-.5,-.85,0),.7); dish(np.array([mo[0]+1.3,mo[1]-1,23.5]),(.25,-.95,0),.6)
# ---------------- generator shed, corrugated
su0,sv0=53.,8.; hx('metal',(su0,sv0,-1),(su0+6.5,sv0+5,3.6),(.33,.35,.35,.45),step=.5,bev=.02); K=[U(su0-.3,sv0-.4,3.55),U(su0+6.9,sv0-.4,3.55),U(su0-.3,sv0+5.4,4.35),U(su0+6.9,sv0+5.4,4.35)]; k.hexa('metal',K+[p+[0,0,.12] for p in K],(.3,.31,.31,.5),step=1)
hx('paint',(su0+2.2,sv0-.05,0),(su0+3.7,sv0+.02,2.3),(.03,.03,.035,.4),step=2); k.tube('paint',[U(su0+5.4,sv0+1.2,3.5),U(su0+5.4,sv0+1.2,6.4)],.2,(.16,.12,.10,.8),12); k.cyl('paint',U(su0+5.4,sv0+1.2,6.3),U(su0+5.4,sv0+1.2,6.75),.33,(.12,.09,.08,.9),12,.05); CH=U(su0+5.4,sv0+1.2,6.8)
hx('paint',(su0-2.6,sv0+.6,0),(su0-.5,sv0+2.2,1.5),(.13,.15,.12,.5),bev=.06)
# ---------------- drums and crates
PROPS=[]; PR=np.random.default_rng(5)
def drum(p,c,ax=None):
    p=np.asarray(p,float); PROPS.append(dict(n='barrel_03' if PR.random()<.7 else 'Barrel_01',at=p.tolist(),yaw=float(PR.uniform(0,6.28)),s=.97,c=list(c[:3]),rust=float(c[3]))); r=[.30,.30,.315,.30,.30,.315,.30,.30,.30]; z=[0,.27,.29,.31,.58,.60,.62,.86,.88]
    k.tube('Xpaint',[p+[0,0,q] for q in z],r,c,18); k.lump('Xsnow',p+[0,0,.90],np.eye(3),(.56,.56,.10),(1,0,0,0),12,5,.8)
cols=[(.055,.075,.06,.35),(.06,.085,.12,.4),(.30,.060,.040,.5),(.11,.12,.085,.4),(.24,.10,.045,.8)]
i=0
for u in(33.2,34.05,34.9,35.75,36.6):
    for v in(-3.2,-2.35,-1.45):
        if rng.random()<.86: drum(U(u+rng.uniform(-.06,.06),v+rng.uniform(-.06,.06)),cols[[0,1,0,3,2,0,4][i%7]]); i+=1
def crate(n_,x_,y_,z_,yaw_,s_,size,tilt=0.):
    'n_: scanned crate; size: its length, width, height'
    c_,q_=np.cos(yaw_),np.sin(yaw_); a_,b_,h_=[v_*s_/2 for v_ in size]; K=[[x_+c_*i*a_-q_*j*b_,y_+q_*i*a_+c_*j*b_,z_+l*2*h_] for l in(0,1) for j in(-1,1) for i in(-1,1)]; k.hexa('Xpaint',K,(.2,.15,.09,.1),step=3,bev=.02); PROPS.append(dict(n=n_,at=[x_,y_,z_],yaw=yaw_,s=s_,c=None,rust=.2))
WM,OM=(1.24,.52,.46),(.92,.42,.30)
def pile(x_,y_,ya,L):
    for n_,dx_,dy_,z_,da,s_ in L: c_,q_=np.cos(ya),np.sin(ya); crate(n_,x_+c_*dx_-q_*dy_,y_+q_*dx_+c_*dy_,z_,ya+da,s_,WM if n_[0]=='w' else OM)
W_='wooden_military_crate'; B_='wooden_crate_02'
_p=U(39.2,-2.2); pile(_p[0],_p[1],TH,[(W_,0,0,0,.05,1.5),(W_,0,.85,0,-.04,1.5),(W_,.1,.4,.69,.10,1.5),(W_,2.1,.1,0,.3,1.5),(W_,2.0,.2,.69,.16,1.35)])
_p=U(18.6,-2.0); pile(_p[0],_p[1],TH+.1,[(W_,0,0,0,.05,1.4),(W_,.1,.1,.64,-.12,1.3),(W_,1.9,.25,0,1.45,1.3)])
pile(27.0,1.7,.35,[(W_,0,0,0,.0,1.3),(W_,.05,.05,.60,.22,1.2),(W_,-1.0,.95,0,1.2,1.2)])
CARN=np.array([-3.43,-8.3]); DR=[np.array(p) for p in((6.10,-7.60),(12.57,-9.80),(20.97,-7.80),(27.90,-7.10),(35.4,-10.2))]
for i_,p_ in enumerate(DR): drum([*p_,-.03],cols[[2,1,0,4,3][i_]])
# ---------------- tracked snow vehicle
def cat(o,yaw):
    c,s_=np.cos(yaw),np.sin(yaw); M=lambda x,y,z:np.array([o[0]+x*c-y*s_,o[1]+x*s_+y*c,o[2]+z]); WT=(.66,.67,.64,.16); WD=(.50,.50,.47,.30)
    def bx(g,x0,y0,z0,x1,y1,z1,c_,top=(0,0,0,0),**kw):
        "top: x0,x1,y0,y1 moves of the upper face"; k.hexa(g,[M(x0,y0,z0),M(x1,y0,z0),M(x0,y1,z0),M(x1,y1,z0),M(x0+top[0],y0+top[2],z1),M(x1+top[1],y0+top[2],z1),M(x0+top[0],y1+top[3],z1),M(x1+top[1],y1+top[3],z1)],c_,**kw)
    for y0 in(-1.35,.55):                                                   # tracks
        a=np.linspace(0,2*np.pi,73)[:-1]; L,R=2.75,.44; 
        def rim(r): x=np.where(np.abs(np.cos(a))>.0,np.sign(np.cos(a))*L,0)+np.cos(a)*r; return x,.50+np.sin(a)*r
        def loop(r):
            top=np.linspace(-L,L,26); th=np.linspace(np.pi/2,-np.pi/2,9)[1:-1]; X=np.concatenate([top,L+r*np.cos(th),top[::-1],-L-r*np.cos(th)]); Z=np.concatenate([np.full(26,r)-.05*np.sin(np.linspace(0,np.pi*4,26))**2,r*np.sin(th),np.full(26,-r),r*np.sin(th)*-1*-1*-1]); return X,Z+.5
        Xo,Zo=loop(R); Xi,Zi=loop(R-.09); n=len(Xo); bl=(.025,.025,.027,.12)
        ring=np.concatenate([np.stack([M(x,y0,z) for x,z in zip(Xo,Zo)]),np.stack([M(x,y0+.8,z) for x,z in zip(Xo,Zo)]),np.stack([M(x,y0+.8,z) for x,z in zip(Xi,Zi)]),np.stack([M(x,y0,z) for x,z in zip(Xi,Zi)])]); I=[]
        for i in range(n):
            j=(i+1)%n
            for a0,b0 in((0,1),(1,2),(2,3),(3,0)): I+=[(a0*n+i,a0*n+j,b0*n+j),(a0*n+i,b0*n+j,b0*n+i)]
        I=np.array(I)[:,::-1]; tri=ring[I]; fn=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); k.add('paint',tri.reshape(-1,3),np.repeat(fn,3,0),np.arange(len(I)*3).reshape(-1,3),bl)
        for i in range(0,n):                                                 # cleats
            j=(i+1)%n; mx,mz=(Xo[i]+Xo[j])/2,(Zo[i]+Zo[j])/2; t=np.array([Xo[j]-Xo[i],Zo[j]-Zo[i]]); t=t/(np.linalg.norm(t)+1e-9); nn=np.array([-t[1],t[0]]); nn=nn if nn@np.array([mx*0,mz-.5])>=0 or abs(mx)>L and nn[0]*mx>0 else -nn
            q=[np.array([mx,mz])+t*da+nn*db for db in(0,.032) for da in(-.055,.055)]; k.hexa('paint',[M(q[0][0],y0+.01,q[0][1]),M(q[1][0],y0+.01,q[1][1]),M(q[0][0],y0+.79,q[0][1]),M(q[1][0],y0+.79,q[1][1]),M(q[2][0],y0+.01,q[2][1]),M(q[3][0],y0+.01,q[3][1]),M(q[2][0],y0+.79,q[2][1]),M(q[3][0],y0+.79,q[3][1])],(.055,.052,.050,.22),step=9,bev=.012)
        for x in np.linspace(-2.45,2.45,6): 
            for yy in(y0+.06,y0+.74): k.cyl('paint',M(x,yy-.05,.42),M(x,yy+.05,.42),.30,(.10,.10,.10,.3),18); k.cyl('paint',M(x,yy-.075,.42),M(x,yy+.075,.42),.11,(.4,.4,.38,.3),12)
    bx('paint',-3.0,-1.25,.75,3.15,1.25,1.12,(.3,.3,.28,.4),bev=.05)
    bx('paint',1.75,-1.22,1.1,3.35,1.22,1.72,WT,top=(0,-.18,.06,-.06),bev=.10,step=.4)       # bonnet
    bx('paint',.05,-1.28,1.1,1.95,1.28,1.86,WT,bev=.06,step=.5); bx('paint',.05,-1.28,1.86,1.95,1.28,2.72,WT,top=(.05,-.42,.14,-.14),bev=.09,step=.4)     # cab
    bx('glass',1.0,-1.12,1.93,1.985,1.12,2.55,(.02,.03,.04,0),top=(0,-.33,.10,-.10),bev=.02,step=1)
    for sy in(-1,1):
        for x0,x1 in((.22,.95),(1.05,1.62)): bx('glass',x0,sy*1.28-.02,1.95,x1,sy*1.28+.02,2.5,(.02,.03,.04,0),top=(.02,-.13 if x1>1.2 else 0,-sy*.09,-sy*.09),bev=.01,step=1)
        bx('paint',.99,sy*1.29-.015,1.15,1.01,sy*1.29+.015,2.55,DK,top=(0,0,-sy*.1,-sy*.1),bev=.004,step=3); bx('paint',1.75,sy*1.55-.1,2.0,1.81,sy*1.55+.1,2.38,DK,bev=.02); k.cyl('paint',M(1.78,sy*1.28,2.05),M(1.78,sy*1.5,2.15),.02,DK,6)
        k.cyl('lamp',M(3.17,sy*.86,1.42),M(3.27,sy*.86,1.42),.13,(.9,.85,.7,.10),14); k.ring('paint',M(3.26,sy*.86,1.42),M(1,0,0)-M(0,0,0),.145,.025,DK,16,6); bx('paint',1.9,sy*1.32-.12,1.02,3.3,sy*1.32+.12,1.1,DK,bev=.02)
    bx('paint',3.22,-.55,1.2,3.27,.55,1.6,DK,bev=.02); bx('paint',3.3,-1.2,.78,3.5,1.2,1.0,DK,bev=.04); k.cyl('paint',M(.6,.95,2.7),M(.6,.95,3.25),.05,(.1,.08,.07,.8),8); k.cyl('paint',M(.2,-1.,2.75),M(.0,-1.05,4.9),.02,DK,5,.008)
    for y in np.linspace(-.98,.98,6): k.cyl('paint',M(.22,y,2.90),M(1.26,y,2.90),.016,DK,5)
    for x_ in(.22,1.26): k.cyl('paint',M(x_,-1.,2.90),M(x_,1.,2.90),.024,DK,6)
    for y_ in(-1.,1.):
        k.cyl('paint',M(.22,y_,2.90),M(1.26,y_,2.90),.024,DK,6); k.cyl('paint',M(.22,y_,3.04),M(1.26,y_,3.04),.018,DK,6)
        for x_ in(.24,.75,1.24): k.cyl('paint',M(x_,y_,2.66),M(x_,y_,3.04),.018,DK,5)
    # canvas over the load bed, with sag and folds
    nx,na=46,40; X=np.linspace(-3.15,0.0,nx); A=np.linspace(0,1,na); Z=np.zeros((na,nx,3)); fold=gf(rng.standard_normal((na,nx)),(1.2,2.2)); fold/=fold.std()
    for i,x in enumerate(X):
        sag=.035*np.abs(np.sin((x+.0)/.79*np.pi))**.7
        for j,t in enumerate(A):
            th=np.pi*(1-t); c0_=np.cos(th); y=np.sign(c0_)*abs(c0_)**.50*1.34; z=.92+1.80*abs(np.sin(th))**.52; r=1-(sag*1.3+.012*fold[j,i]); lump_=.030*np.exp(-((x+2.2)/.5)**2)+.024*np.exp(-((x+.9)/.45)**2)-.028*np.exp(-((x+1.5)/.35)**2); Z[j,i]=M(x,y*r*(1.04 if t<.06 or t>.94 else 1),.92+(z-.92)*(r+lump_)+(.10*fold[j,i] if j in(0,na-1) else 0))
    k.grid('canvas',Z,(.50,.50,.45,.6))
    for xe,sg in((X[0],1),(X[-1],-1)): 
        E=Z[:,0 if sg>0 else -1]; m_=E.mean(0); P=np.concatenate([E,[m_]]); I=[(j,j+1,len(E)) if sg<0 else (j+1,j,len(E)) for j in range(len(E)-1)]; k.add('canvas',P,np.tile((M(-sg,0,0)-M(0,0,0)),(len(P),1)),I,(.42,.42,.38,.6))
    k.lump('snow',M(1.0,0,2.76),np.eye(3),(1.4,2.0,.14),(1,0,0,0),14,5,.7)
CAT=np.array([47.6,21.8,0.]); CSC=1.24; _g=k.g; k.g={}; cat([0,0,0],np.radians(-156)); _n=k.g; k.g=_g; [k.g.setdefault(g_,[]).append((P*CSC+CAT,N,I,c)) for g_,L_ in _n.items() for P,N,I,c in L_]
# ---------------- terrace: low parapet of cast blocks, steps, flag
PT=[np.array(p,float) for p in((16.5,-8.5),(29.5,-25.5),(45.2,-6.6),(52.0,5.2),(64.5,23.6),(58.,38.))]; PB=[np.array(p,float) for p in((58.,38.),(47.5,41.),(43.6,42.2),(38.6,43.6))]   # corner points X,Y ; steps between 2 and 3
RUB=[]
def wall(p,q,top=1.25,bot=-7.,th=.55,brk=()):
    "two courses of cast blocks with open joints; the upper one stands back a little, snow lies on the step and on top"
    d=q-p; L=np.linalg.norm(d); d/=L; n=np.array([-d[1],d[0]]); m=max(1,int(round(L/2.6))); X0=-.24
    def blk(a_,b_,z0,tl,tr,o0,o1,bev=.045): k.hexa('concrete',[[*(a_+n*o0),z0],[*(b_+n*o0),z0],[*(a_+n*o1),z0],[*(b_+n*o1),z0],[*(a_+n*o0),tl],[*(b_+n*o0),tr],[*(a_+n*o1),tl],[*(b_+n*o1),tr]],0,cf=conc(max(tl,tr),-2.5),step=.55,bev=bev)
    def cap(a_,b_,z,o0,o1,h,nx=13,ny=7):
        S_=np.linspace(-.03,1.03,nx); O_=np.linspace(0,1,ny); q_=np.zeros((ny,nx,3)); f_=gf(rng.standard_normal((ny,nx)),(1.,1.4)); f_/=f_.std()+1e-9; ln_=np.linalg.norm(b_-a_); hole=sm(.9,1.9,gf(rng.standard_normal(nx),1.6)/.42)
        for j,o in enumerate(O_):
            for i,s_ in enumerate(S_): pr=(1-abs(2*o-1)**3.5)**.6*min(1,(max(min(s_,1-s_)*ln_+.078,0)+.05)/.16)**.5; jx=(.03*f_[j,i] if j in(0,ny-1) else 0); q_[j,i]=[*(a_+(b_-a_)*s_+n*(o0+(o1-o0)*o+jx)),z+h*(1+.45*f_[j,i])*pr*(1-hole[i])-.025]
        k.grid('snow',q_,(1,0,0,0))
    for i in range(m):
        a_,b_=p+d*(L*i/m+.022),p+d*(L*(i+1)/m-.022); w=rng.uniform(-.025,.025); t=top+rng.uniform(-.012,.012); z1=t-rng.uniform(.80,.86)
        if i in brk:                                                          # a shell took a bite: the block ends in a ragged slope
            K_=6; e_=np.linspace(0,1,K_+1); hh=np.array([.0,.10,.42,.66,.60,.35,.16])+rng.uniform(-.05,.05,7)
            for j in range(K_): p0,p1=a_+(b_-a_)*e_[j],a_+(b_-a_)*e_[j+1]; blk(p0,p1,z1,t-max(hh[j],0),t-max(hh[j+1],0),X0+w+rng.uniform(-.02,.02),th+w,.02)
            for _ in range(3): x_=rng.uniform(.3,.7); k.tube('paint',[[*(a_+(b_-a_)*x_+n*rng.uniform(-.1,.4)),t-.6],[*(a_+(b_-a_)*(x_+rng.uniform(-.05,.05))+n*rng.uniform(-.2,.4)),t-.15+rng.uniform(-.1,.15)]],.011,(.2,.09,.05,.9),5)
            for _ in range(9): o_=rng.uniform(-1.6,-.3); x_=rng.uniform(.1,.9); r_=rng.uniform(.12,.38); RUB.append((a_+(b_-a_)*x_+n*(o_-.35),r_))
        else:
            sg=rng.uniform(-.006,.006); blk(a_,b_,z1,t+sg,t-sg,X0+w,th+w); cap(a_,b_,t,X0+w,th+w,rng.uniform(.05,.13))
        w2=rng.uniform(-.02,.02); blk(a_,b_,z1-1.05,z1-.02,z1-.02,X0-.05+w2,th); blk(a_,b_,bot,z1-1.09,z1-1.09,X0-.03+w2*.5,th)
        cap(a_,b_,z1-.02,X0-.06+w2,X0+w+.05,.05,9,5)
wall(PT[0],PT[1],brk=(5,)); wall(PT[1],PT[2],brk=(6,)); wall(PT[3],PT[4],brk=(3,)); wall(PT[4],PT[5],brk=(3,)); wall(PB[0],PB[1],top=1.35,brk=(1,3)); wall(PB[2],PB[3],top=1.3,brk=(0,))
d=PT[3]-PT[2]; L=np.linalg.norm(d); d/=L; n=np.array([d[1],-d[0]])            # n points outwards (to the player's right front)
ns=13
def snowstep(a_,b_,z,i):
    'snow blown against the riser, trodden away in the middle'
    nx,ny=60,6; f_=gf(rng.standard_normal((ny,nx)),(.8,1.6)); f_/=f_.std(); g_=gf(rng.standard_normal(nx),3.); g_/=g_.std(); q_=np.zeros((ny,nx,3)); e_=b_-a_
    for x in range(nx):
        s_=x/(nx-1); depth=np.clip(.30+.09*g_[x]-.16*np.exp(-((s_-.52)/.17)**2),.05,.52)
        for y in range(ny): t_=y/(ny-1); q_[y,x]=[*(a_+e_*s_+n*(.005+depth*t_)),z-.02+(.16*(1-t_)**1.5+.035)*(1-t_**4)*(1+.22*f_[y,x])*(1-.5*np.exp(-((s_-.52)/.17)**2))]
    k.grid('snow',q_[::-1],(1,0,0,0))
for i in range(ns): a_=PT[2]+n*(i*.52); b_=PT[3]+n*(i*.52); z=-.02-i*.29; k.hexa('concrete',[[*a_,z-1.2],[*b_,z-1.2],[*(a_+n*.56),z-1.2],[*(b_+n*.56),z-1.2],[*a_,z],[*b_,z],[*(a_+n*.56),z],[*(b_+n*.56),z]],0,cf=conc(z,z-.4),step=1.2,bev=.03); snowstep(a_,b_,z,i)
for p in(PT[2]-d*.55,PT[3]): 
    e_=n*(ns*.52+.4); K=[]
    for z0 in(0,1):
        for w in(0,.55):
            for t in(0,1): K.append([*(p+d*w+e_*t),(-7 if z0==0 else (1.1 if t==0 else 1.1-ns*.29-.1))])
    k.hexa('concrete',K,0,cf=conc(1.1,-4),bev=.05)
FL=PT[4]-(PT[4]-PT[3])/np.linalg.norm(PT[4]-PT[3])*1.0+np.array([-.9,.5]); FH=10.5
k.cyl('paint',[*FL,-1],[*FL,FH],.075,(.33,.33,.32,.25),10,.05); k.lump('paint',[*FL,FH+.06],np.eye(3),(.2,.2,.2),(.3,.25,.1,.2),10,7,1.); hx_=.35; k.hexa('concrete',[[FL[0]+x*hx_,FL[1]+y*hx_,z] for z in(-.5,.35) for y in(-1,1) for x in(-1,1)],0,cf=conc(.35))
# ---------------- sandbags: curved low walls before the bay
def bag(o,dd,size,col,tilt=0.,roll=0.,n=14,m=8):
    "a filled sack: flat below, full in the middle, thin sewn ends, creases"
    a=np.arange(n)/n*2*np.pi; b=np.linspace(-np.pi/2,np.pi/2,m); A,B=np.meshgrid(a,b,indexing='ij'); sp=lambda x,e:np.sign(x)*np.abs(x)**e; r1,r2,r3=rng.uniform(0,6.28,3); L,W,T_=size
    x=sp(np.cos(A),.50)*sp(np.cos(B),.34); y=sp(np.sin(A),.58)*sp(np.cos(B),.40); z=sp(np.sin(B),.62); z=np.where(z<0,z*.90,z*(.92+.10*np.sin(2.2*x+r3)))
    pin=np.clip((np.abs(x)-.80)/.20,0,1); th=(1-.42*pin**1.4)*(1-.12*np.abs(y)**5); wy=1-.10*pin**1.5+.05*np.sin(3*x+r1); z=z*th*(1+.10*np.sin(2.6*x+r2)*np.cos(1.7*y+r3)); z=z-.10*np.abs(x)**3+.06*np.sin(7*x+r1)*np.abs(y)+.05*np.sin(9*y+r2)*pin; q=np.stack([x*L/2,y*wy*W/2,z*T_/2],-1).reshape(-1,3)
    c_,s_=np.cos(tilt),np.sin(tilt); e1=np.array([dd[0]*c_,dd[1]*c_,s_]); e2=np.array([-dd[1],dd[0],0.]); e3=np.cross(e1,e2); c2,s2=np.cos(roll),np.sin(roll); e2,e3=e2*c2+e3*s2,-e2*s2+e3*c2; R_=np.stack([e1,e2,e3]); P=np.asarray(o)+q@R_
    i,j=np.mgrid[0:n,0:m-1]; kk=lambda i,j:((i%n)*m+j).ravel(); I=np.concatenate([np.stack([kk(i,j),kk(i+1,j),kk(i+1,j+1)],1),np.stack([kk(i,j),kk(i+1,j+1),kk(i,j+1)],1)]); t=P[I]; fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); N=np.zeros_like(P); [np.add.at(N,I[:,w_],fn) for w_ in range(3)]
    for j_ in(0,m-1): ix=np.arange(n)*m+j_; N[ix]=N[ix].sum(0)
    k.add('canvas',P,N,I,col)
def bags(path,rows=6):
    "wall of sacks: long sides out, every third course the short ends, set by hand; top course gappy, some slid down"
    path=np.asarray(path,float); seg=np.linalg.norm(np.diff(path,axis=0),axis=1); cum=np.concatenate([[0],np.cumsum(seg)]); at_=lambda t:np.array([np.interp(t,cum,path[:,i]) for i in(0,1)]); dz=.222; lean=gf(rng.standard_normal(200),8); lean/=np.abs(lean).max(); low=gf(rng.standard_normal(200),10); low/=np.abs(low).max()
    for r_ in range(rows):
        t=(r_%2)*.45-.1
        while t<cum[-1]-.25:
            head=(r_%3==2); L=rng.uniform(.86,1.04) if not head else .52; w_=int(t/cum[-1]*199); t0=t; t+=L*.93
            if r_==rows-1 and (rng.random()<.35 or low[w_]<-.35): continue
            if r_==rows-2 and low[w_]<-.62: continue
            p=at_(t0+L/2); q=at_(t0+L/2+.1); dd=q-p; dd/=np.linalg.norm(dd)+1e-9; nn=np.array([-dd[1],dd[0]]); z=.10+r_*dz+.03*np.sin(t0*.9+r_)+rng.uniform(-.02,.02)-.03*r_*max(0,-low[w_])
            for sd in((0.,) if r_>=rows-1 else ((0.,) if head else (-.24,.24))):
                ya=rng.normal(0,.10); d2=np.array([dd[0]*np.cos(ya)-dd[1]*np.sin(ya),dd[0]*np.sin(ya)+dd[1]*np.cos(ya)]); d2=nn if head else d2; b_=rng.uniform(.72,1.12); warm=rng.uniform(-.03,.03); far_=sd>0 and not head
                bag([*(p+nn*(sd+rng.normal(0,.045)+.05*lean[w_]*r_)),z-.06],d2,((1.0 if head else L*1.06)*rng.uniform(.92,1.06),(.62 if head else .54)*rng.uniform(.92,1.12),.335*rng.uniform(.84,1.10)),((.47+warm)*b_,(.385+warm*.4)*b_,(.240-warm*.5)*b_,.2),rng.normal(0,.075),rng.normal(0,.10),*((14,8) if far_ else (22,11)))
        if r_==rows-1:
            for t in np.arange(.2,cum[-1]-.1,.62):
                w_=int(t/cum[-1]*199)
                if rng.random()<.45 and low[w_]>-.30: p=at_(t); k.lump('snow',[*(p+rng.normal(0,.04,2)),.10+(rows-1)*dz+.05+rng.uniform(-.03,.02)],np.eye(3),(rng.uniform(.6,1.0),rng.uniform(.45,.62),rng.uniform(.16,.24)),(1,0,0,0),12,6,.95)
    for _ in range(int(cum[-1]/3)): t=rng.uniform(0,cum[-1]); p=at_(t); dd=at_(t+.1)-p; dd/=np.linalg.norm(dd)+1e-9; o_=rng.choice([-1,1])*rng.uniform(.7,1.3); a=rng.uniform(0,3.1); bag([*(p+np.array([-dd[1],dd[0]])*o_),.02+rng.uniform(0,.08)],(np.cos(a),np.sin(a)),(.95,.5,.28),(.42,.34,.23,.2),rng.normal(0,.12),rng.normal(0,.15))
BAGP=[]
al=np.radians(np.linspace(75,218,24)); BAGP.append(np.stack([-19+13*np.cos(al)*1.05,-4+17*np.sin(al)*.75],1)); al=np.radians(np.linspace(238,318,20)); BAGP.append(np.stack([-3+18*np.cos(al)*1.15,-3+17*np.sin(al)],1)); BAGP.append(np.array([(12.5,-12.5),(15.8,-10.5),(16.4,-8.6)])); [bags(b_,r_) for b_,r_ in zip(BAGP,(6,6,5))]
for i in range(6): a_=np.array([9.5+i*.0,-19.5]); hx_=1.4; z=-.05-i*.24; k.hexa('concrete',[[10.6+x*1.2+i*.12,-15.2-i*.5+y*.27,zz_] for zz_ in(z-1.6,z) for y in(-1,1) for x in(-1,1)],0,cf=conc(z,z-.3),step=1,bev=.03)
# fence stakes and wire on the left and behind, cables down into the valley
CAB=[]; CD=np.array([-.253,-.967]); LROPE=6.55                                    # direction of the ropes on the ground plan; height of the rope over the floor of the next car
for v,z in((6.2,10.0),(17.8,10.0)):                                       # in line with the two wheels, out through the open front
    for o_ in(-.28,.28):
        p=U(7.2,v,z)+np.array([o_,0,0]); L_=260.; t=np.linspace(0,1,70)**1.35; d_=t*L_; q=np.stack([p[0]+CD[0]*d_,p[1]+CD[1]*d_,z-.200*d_+.00036*d_**2],1); k.tube('rope',q,.019,(.06,.052,.048,.1),5); CAB.append(q)
k.tube('paint',[U(17.8,-.2,10.9),U(17,-6,8.4),U(15,-9.9,6.1)],.03,DK,5)
# stove and bottle on the terrace (its flame is made in ledge.js)
ST0=np.array([24.5,-2.5]); k.cyl('paint',[*ST0,0],[*ST0,.55],.22,(.35,.37,.38,.2),16); k.cyl('paint',[*ST0,.55],[*ST0,.7],.08,DK,8); k.cyl('paint',[*ST0,.7],[*ST0,.78],.26,DK,16); k.cyl('paint',[ST0[0]-.75,ST0[1]-.1,0],[ST0[0]-.75,ST0[1]-.1,.6],.13,(.25,.08,.05,.5),12,.11)
# ---------------- roof snow
def roof(u0,u1,v0,v1,z,t,bare=(),seed=0,step=.5):
    nu,nv=int((u1-u0)/step)+1,int((v1-v0)/step)+1; uu,vv=np.meshgrid(np.linspace(u0,u1,nu),np.linspace(v0,v1,nv)); R=np.random.default_rng(seed); nz=gf(R.standard_normal(uu.shape),2.2/step,mode='nearest'); nz/=nz.std()+1e-9; nf=gf(R.standard_normal(uu.shape),.7/step,mode='nearest'); nf/=nf.std()+1e-9
    ed=np.minimum(np.minimum(uu-u0,u1-uu),np.minimum(vv-v0,v1-vv)); h=t*(1+.30*nz+.12*nf)*np.sqrt(np.clip(ed/.5,0,1)); 
    for bu,bv,br in bare: h-=t*2.2*np.exp(-((uu-bu)**2+(vv-bv)**2)/br**2)*(1+.5*nf)
    k.grid('snow',np.stack([uu*cu-vv*su,uu*su+vv*cu,z+h-.03],-1),(1,0,0,0))
roof(-1.4,Lh+.1,-.1,Wh+.1,H+.55,.20,[(9,17,3.4),(24,5,2.2)],1); roof(A0-.45,A1+.45,B0-.45,-.05,HA+.42,.42,(),2,.4); roof(Lh+.05,Lh+13.2,1.8,16.2,9.35,.24,[(Lh+9,9,2)],3)
nu,nv=14,12; uu,vv=np.meshgrid(np.linspace(su0-.3,su0+6.9,nu),np.linspace(sv0-.4,sv0+5.4,nv)); ed=np.minimum(np.minimum(uu-su0+.3,su0+6.9-uu),np.minimum(vv-sv0+.4,sv0+5.4-vv)); k.grid('snow',np.stack([uu*cu-vv*su,uu*su+vv*cu,3.67+(vv-sv0+.4)/5.8*.8+.2*np.sqrt(np.clip(ed/.6,0,1))-.02],-1),(1,0,0,0))
# ================= the snow saddle
def inside(P,x,y):
    r=np.zeros(x.shape,bool); n=len(P)
    for i in range(n):
        a_,b_=P[i],P[(i+1)%n]; c_=((a_[1]>y)!=(b_[1]>y))&(x<(b_[0]-a_[0])*(y-a_[1])/(b_[1]-a_[1]+1e-12)+a_[0]); r^=c_
    return r
def nz2(size,n,lam,an,seed,ang=0):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(n,size/n); fx,fy=np.meshgrid(f,f); c_,s_=np.cos(ang),np.sin(ang); K=np.hypot((fx*c_+fy*s_)*an,(-fx*s_+fy*c_))*lam; z=np.real(np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*np.exp(-(np.log(np.maximum(K,1e-6))/.55)**2))); return (z/z.std()).astype(np.float32)
SZ=512.; NN=2048; px=SZ/NN; X0,Y0=-256+20,-256+0; gx=(np.arange(NN)+.5)*px; X,Y=np.meshgrid(gx+X0,gx+Y0)
ex=(X-22)/66; ey=(Y-14)/48; e=np.hypot(ex,ey); dn=np.maximum(e-.80,0)*56; an=np.arctan2(Y-14,X-22); left=sm(.3,1,-np.cos(an)); front=sm(.2,1,-np.sin(an)); back=sm(.25,.8,np.sin(an)); right=sm(.5,1,np.cos(an))
sl=.52*left+.20*front+.95*back+.10*right; Zt=-sl*dn*(dn/(dn+9)); Zt+=.10*np.maximum(X-95,0)*sm(-60,40,Y)-.0
big=1.5*nz2(SZ,NN,34,1.6,1)+.55*nz2(SZ,NN,11,2.0,2,.15); sas=nz2(SZ,NN,3.2,4.5,3,.12); away=sm(.72,1.25,e)
floor=np.array([PT[0],PT[1],PT[2],PT[3],PT[4],PT[5],(42,50),(-20,44),(-30,20),(-28,-10),(-5,-20),(10,-14)]); fl=gf(inside(floor,X,Y).astype(np.float32),2.0/px)
Zt=Zt+big*away+.16*(1-np.abs(sas))*sm(-.5,.8,nz2(SZ,NN,14,1,4))*sm(.6,.95,e)
Zt=Zt*(1-fl)+(.05*nz2(SZ,NN,2.4,1.3,5)-.03)*fl
# the ground outside the parapet lies lower, with drifts leaning on it
def seg(p,q): d=q-p; t=np.clip(((X-p[0])*d[0]+(Y-p[1])*d[1])/(d@d),0,1); return np.hypot(X-p[0]-t*d[0],Y-p[1]-t*d[1]),t
In=inside(np.array([PT[0],PT[1],PT[2],PT[3],PT[4],PT[5],(40,60),(0,60),(0,0)]),X,Y)
for (p,q,dp) in((PT[0],PT[1],3.9),(PT[1],PT[2],4.5),(PT[2],PT[3],4.0),(PT[3],PT[4],3.4),(PT[4],PT[5],1.2)):
    dd,t=seg(p,q); pile=.5+.5*np.sin(t*9+p[0]); low=np.where(In,0,-(dp+.7*nz2(SZ,NN,5,1,int(p[0]))*.5)*np.exp(-(dd/13)**2)+1.25*pile**3*np.sin(np.pi*np.clip(t,0,1))*np.exp(-(dd/3.0)**2)); Zt=np.where(In,Zt,np.minimum(Zt,.4)+low*(1-np.clip(fl*1.25,0,1))); 
mo_=~(In|(fl>.5)); wt=gf(mo_.astype(np.float32),1.0/px); Zt=np.where(mo_,gf(np.where(mo_,Zt,0).astype(np.float32),1.0/px)/np.maximum(wt,.05),Zt)     # smooth the outside only, so the step stays inside the wall
Is=mo_.copy()
for _ in range(2):                                                          # carry the outside 0.5 m into the wall
    t_=np.where(Is,Zt,-99); q_=np.maximum.reduce([np.roll(t_,1,0),np.roll(t_,-1,0),np.roll(t_,1,1),np.roll(t_,-1,1)]); add=(~Is)&(q_>-90)&In; Zt=np.where(add,q_,Zt); Is|=add; inn=In|(fl>.5)
# heaps of cleared snow by the walls and door
HM=np.zeros_like(X)
for hx0,hy0,hw,hh in((U(9,-12)[0],U(9,-12)[1],3.2,1.3),(U(13,-11.6)[0],U(13,-11.6)[1],2.6,1.0),(U(24,-1.5)[0],U(24,-1.5)[1],3.8,1.2),(29.6,-22.5,2.2,.55),(43.6,-6.2,2.2,.5),(59.5,20.5,2.6,.7),(55.5,35.5,3.,.8),(36.5,41.,3.,.9),(U(-2,6)[0],U(-2,6)[1],3.,.5),(-24,8,4,.9),(U(50,-3)[0],U(50,-3)[1],3,.8)): g_h=np.exp(-((X-hx0)**2+(Y-hy0)**2)/hw**2); HM=np.maximum(HM,sm(.12,.6,g_h)); Zt+=hh*sm(0,1,g_h*1.15)*(1+.15*nz2(SZ,NN,2.6,1,9)+.05*nz2(SZ,NN,1.2,1,10))
# snow blown against the inner foot of the walls, uneven; banks on both sides of the sacks
def bank(p_,q_,h_,w_,sd_,side=None):
    global Zt
    p_,q_=np.asarray(p_,float),np.asarray(q_,float); dd_,t_=seg(p_,q_); d_=q_-p_; inn_=(-(X-p_[0])*d_[1]+(Y-p_[1])*d_[0])>0; f_=h_*np.clip(.55+.55*nz2(SZ,NN,4.5,1,sd_),.08,1.6)*np.exp(-(dd_/w_)**2); Zt=Zt+(f_ if side is None else np.where(inn_==(side>0),f_,0))
for i_,(p_,q_) in enumerate(((PT[0],PT[1]),(PT[1],PT[2]),(PT[3],PT[4]),(PT[4],PT[5]),(PB[0],PB[1]),(PB[2],PB[3]))): bank(p_,q_,.42,1.15,400+i_,1)
bank(PB[0],PB[1],.6,1.6,410,-1); bank(PB[2],PB[3],.6,1.6,411,-1); bank(U(16,-.1)[:2],U(30,-.1)[:2],.5,1.3,412); bank(U(30.5,1.9)[:2],U(43,1.9)[:2],.5,1.3,413); bank(U(5.,-10.4)[:2],U(15,-10.4)[:2],.4,1.1,414); bank(U(43.2,2)[:2],U(43.2,16)[:2],.6,1.6,415)
for B_i,B_ in enumerate(BAGP):
    for j_ in range(len(B_)-1): dd_,t_=seg(np.asarray(B_[j_]),np.asarray(B_[j_+1])); BK=dd_ if B_i+j_==0 else np.minimum(BK,dd_)
Zt+=np.clip(.34+.16*nz2(SZ,NN,3.,1,420),.12,.7)*np.exp(-(np.maximum(BK-.35,0)/.85)**2)
# the shoulder of the mountain behind the flag: an open slope that climbs to the right, seen by him between the flag and the rocks
gxw,gyw=X+ORG[0]-.03,Y+ORG[1]-.63; azw,rw=np.degrees(np.arctan2(gxw,gyw)),np.hypot(gxw,gyw); elc=np.interp(azw,[1.8,3.2,4.4,5.2,6.,7.,8.,9.,10.,11.,12.5,24.],[-15.4,-14.95,-14.45,-14.15,-13.9,-13.72,-13.72,-13.95,-14.45,-15.2,-16.6,-20.]); rc_=np.interp(azw,[2,5,9,14,20],[322,338,356,380,410]); r0_=np.interp(azw,[2,5,7,10,14,20],[306,300,286,270,262,255]); zc_=rc_*np.tan(np.radians(elc))+.22-ORG[2]; tt_=np.clip((rw-r0_)/(rc_-r0_),0,1); ws_=sm(1.2,4.2,azw)*sm(19,11.5,azw)*(gyw>0)
hill=zc_*tt_**1.25-np.maximum(rw-rc_,0)*.42+(1.0*nz2(SZ,NN,30,1.5,430)+.35*nz2(SZ,NN,9,2.2,431,.5))*np.sin(np.pi*np.clip(tt_,0,1))*.8; Zt=np.where(rw>r0_,Zt*(1-ws_*sm(0,.18,tt_))+hill*ws_*sm(0,.18,tt_)+Zt*0,Zt)
# keep snow out of the bay
q0=np.array([U(2.2,1)[:2],U(30,1)[:2],U(30,23)[:2],U(2.2,23)[:2]]); Zt=np.where(inside(q0,X,Y),-1.2,Zt)
# ================= story things: the next car, the wreck, the ski sign behind its shoulder of rock, stones that look out of the snow
Zat=lambda x,y,w=.6:float(mc(gf(Zt,w/px),[[(y-Y0)/px-.5],[(x-X0)/px-.5]],order=1)[0])
gauss=lambda x,y,rx,ry,a=0.:np.exp(-((((X-x)*np.cos(a)+(Y-y)*np.sin(a))/rx)**2+((-(X-x)*np.sin(a)+(Y-y)*np.cos(a))/ry)**2)); lum_=nz2(SZ,NN,1.9,1.5,77,.3)
class Place:                                                                 # the kit, seen from an object that stands somewhere, turned
    def __init__(s,o,R_): s.pre=''; s.o,s.R=np.asarray(o,float),np.asarray(R_,float)
    def pt(s,P): return np.asarray(P,float)@s.R.T+s.o
    def __getattr__(s,name):
        def f(*a,**kw):
            old=k.g; k.g={}; getattr(k,name)(*a,**kw); new=k.g; k.g=old
            for g_,L_ in new.items():
                for P,N,I,c in L_: k.g.setdefault(g_ if g_[:1]=='N' else s.pre+g_,[]).append((P@s.R.T+s.o,N@s.R.T,I,c))
        return f
    def ex(s,grp,m,c=(0,0,0,0)): P,N,I,Q=m; I=cars.orient(P,N,np.asarray(I,int)); exadd(s.pre+grp,P@s.R.T+s.o,N@s.R.T,I,Q,c)
def rot(yaw,pitch=0.,roll=0.):
    a,b,c=yaw,pitch,roll; Rz=np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]); Ry=np.array([[np.cos(b),0,np.sin(b)],[0,1,0],[-np.sin(b),0,np.cos(b)]]); Rx=np.array([[1,0,0],[0,np.cos(c),-np.sin(c)],[0,np.sin(c),np.cos(c)]]); return Rz@Ry@Rx
def shell(grp,F,uv_=(1500,1700)): P,N,I,Q=cars.body(.3); keep=P[:,2]>-1; F.ex(grp,(P-N*.05,-N,I,np.tile([uv_[0]/2048,1-uv_[1]/2048],(len(P),1))+P[:,:2]*.004))
OP=cars.openings()
# ---- the next car, on two sleepers at the left end of the terrace, long side to the player
LIFT=.66; LROPE-=LIFT-.34; CF=Place([*CARN,LIFT],rot(np.radians(4))); CF.pre='N'; CF.ex('cara',cars.body()); SEAL=(.028,.028,.03,.05)
def panes(F,L_,seed):
    for j,o_ in enumerate(L_): P,N,I,q=cars.pane(o_[0],o_[1]); P=P@F.R.T+F.o; N=N@F.R.T; k.add(F.pre+'frost',P,N,cars.orient(P,N,I),np.c_[q[:,0]/1.5,q[:,1]/1.5,q[:,2],np.full(len(q),((j*37+seed)%97)/97)])
panes(CF,[(o,-.012) for o in OP if o['k']=='win'],5); cars.trims(CF,[o for o in OP if o['k']=='win'])
for sd in(-1,1): m_,o_,off_=cars.leaf(sd,0.); CF.ex('cara',m_); o_['off']=off_; panes(CF,[(o_,off_-.012)],11+sd); cars.trims(CF,[o_],off=off_)
cars.gear(CF,LROPE)
LD=Place([*CARN,0],rot(np.radians(4))); PL=(.20,.15,.10,.12)
for i_ in range(9): LD.box('paint',(-1.55+i_*.345,-3.02+.03*np.sin(i_*2.1),.46),(-1.23+i_*.345,-1.78,.52),PL,bev=.01,step=.6)      # planks, legs, a step
for x_ in(-1.45,0.,1.42):
    for y_ in(-2.92,-1.88): LD.box('paint',(x_-.06,y_-.06,-.5),(x_+.06,y_+.06,.46),PL,bev=.01)
LD.box('paint',(-1.5,-2.96,.34),(1.5,-2.88,.46),PL,bev=.01); LD.box('paint',(-.62,-3.44,.16),(.62,-3.06,.22),PL,bev=.01); LD.box('paint',(-.6,-3.40,-.3),(-.5,-3.1,.16),PL); LD.box('paint',(.5,-3.40,-.3),(.6,-3.1,.16),PL)
IC=np.random.default_rng(77)
def icicles(F,a_,b_,n_,lo_,hi_,grp='Mice'):
    a_,b_=np.asarray(a_,float),np.asarray(b_,float); c_=0.
    for t_ in np.sort(IC.uniform(0,1,n_)): c_=.7*c_+.3*IC.random(); L_=lo_+(hi_-lo_)*IC.random()**2.2*(.4+1.2*c_); p_=a_+(b_-a_)*t_; F.tube(grp,[p_+[0,0,.02],p_-[0,0,L_*.55],p_-[0,0,L_]],[.012+.022*L_,.007+.012*L_,.001],(.7,.8,.9,0),5)
for y_ in(-1.38,1.38): icicles(CF,(-2.3,y_,.03),(2.3,y_,.03),34,.05,.42,'NMice')
for x_ in(-2.36,2.36): icicles(CF,(x_,-1.2,.03),(x_,1.2,.03),16,.05,.38,'NMice')
icicles(CF,(-2.35,-1.36,2.3),(2.35,-1.36,2.3),26,.03,.20,'NMice')
def topsnow(F,z,hx_,hy_,h,seed,grp='snow'):
    ny,nx=26,38; R_=np.random.default_rng(seed); f_=gf(R_.standard_normal((ny,nx)),(2.6,3.2)); f_/=f_.std(); g_=gf(R_.standard_normal((ny,nx)),1.); g_/=g_.std(); xx,yy=np.meshgrid(np.linspace(-1,1,nx),np.linspace(-1,1,ny)); r_=(np.abs(xx)**8+np.abs(yy)**8)**(1/8); m_=np.maximum(np.abs(xx),np.abs(yy)); sc=np.where(r_>1,1/np.maximum(r_,1e-6),1); d_=np.clip(1-np.minimum(r_,1),0,1); hh=h*np.sqrt(np.clip(d_/.16,0,1))*(1+.28*f_+.09*g_); P=np.stack([xx*sc*hx_,yy*sc*hy_,z+hh-.03],-1); F.grid(grp,P,(1,0,0,0))
topsnow(CF,cars.H,2.37,1.37,.20,21)
Zt+=.26*gauss(CARN[0]+.2,CARN[1]+2.1,3.2,.8)*(1+.35*lum_)-.14*gauss(CARN[0],CARN[1],2.4,1.2)+.30*gauss(CARN[0]-1.9,CARN[1]-2.6,.7,1.0)*(1+.4*lum_)+.22*gauss(CARN[0]+2.,CARN[1]-2.5,.7,.9)*(1+.4*lum_)
# ---- the wreck: rolled away from the player, half drifted in, snow inside
WP=np.array([-12.6,-24.4]); g0=Zat(*WP,1.5); WA=np.radians(24); WR=rot(WA,np.radians(7),np.radians(-60)); Zt=Zt*(1-gauss(*WP,6.,4.5,WA))+gauss(*WP,6.,4.5,WA)*g0
mid=WR@np.array([0,.2,1.2]); WF=Place([WP[0]-mid[0],WP[1]-mid[1],g0+.55],WR); front_=WR@np.array([0,-1,0]); fr=np.array([np.sin(WA),-np.cos(WA)]); al_=np.array([np.cos(WA),np.sin(WA)])   # fr: level, towards the player
sag_=lum_*.22+1; fr_3=np.array([fr[0],fr[1],0.])
Zt+=(.85*gauss(*(WP+fr*2.5+al_*1.3),3.9,1.5,WA)+.8*gauss(*(WP+fr*1.9-al_*2.6),1.3,1.0,WA)+.95*gauss(*(WP-fr*2.0),3.6,1.2,WA)-.5*gauss(*(WP-al_*3.6+fr*.2),1.0,1.5,WA))*sag_+.75*gauss(*(WP+al_*4.4),1.7,2.2,WA)*sag_-.35*gauss(*(WP+fr*5.5-al_*1.),6.5,1.6,WA)
WF.ex('carb',cars.body()); shell('carb',WF); cars.trims(WF,[o for o in OP if o['k']=='win'][:-1]); cars.gear(WF,6.,True)
m_,o_,off_=cars.leaf(1,.42); WF.ex('carb',m_)                                     # one half of the door still hangs in its rail, open; the other lies in the snow
m_,o_,off_=cars.leaf(-1,0.); P,N,I,Q=m_; c_=P.mean(0); lp=WP+fr*4.9+al_*3.9; F2=Place([*lp,Zat(*lp,.4)+.16],rot(np.radians(-38),np.radians(9),np.radians(-52))); F2.ex('carb',(P-c_,N,I,Q)); F2.ex('carb',(P-c_-N*.03,-N,I,np.full_like(Q,.0)+[1500/2048,1-1700/2048])); Zt+=.22*gauss(*(lp+fr*.5),1.1,.5,.2)
# snow inside: a sloping level through the car, cut by its walls
ns_,nt_=44,16; R_=np.random.default_rng(8); f_=gf(R_.standard_normal((nt_,ns_)),(1.4,2.4)); f_/=f_.std(); G_=np.zeros((nt_,ns_,3)); up=WR.T@np.array([0,0,1.]); 
mw=WR.T@(np.array([0,0,1.])+fr_3*.40)                                            # the level rises towards the far side (the roof)
for i_,x_ in enumerate(np.linspace(-2.5,2.5,ns_)):
    lev=.60+.22*np.sin(x_*1.3+.6)-.12*x_; pts=[]; ys,zs=(-1.50,1.50),(.07,2.50)     # where the level cuts the inside of the car (y,z)
    for y_ in ys:
        z_=(lev-mw[0]*x_-mw[1]*y_)/mw[2]
        if zs[0]<=z_<=zs[1]: pts.append((y_,z_))
    for z_ in zs:
        y_=(lev-mw[0]*x_-mw[2]*z_)/mw[1]
        if ys[0]<=y_<=ys[1]: pts.append((y_,z_))
    pts=sorted(set((round(a_,4),round(b_,4)) for a_,b_ in pts)); p0,p1=np.array(pts[0]),np.array(pts[-1])
    for j_ in range(nt_): t_=j_/(nt_-1); G_[j_,i_]=[x_,*(p0+(p1-p0)*t_)]; G_[j_,i_]+=up*(.09*f_[j_,i_]*np.sin(np.pi*t_)+.22*np.sin(np.pi*t_)**2)
ap=WP+al_*4.9+fr*1.2; AF=Place([*ap,Zat(*ap,.5)+.42],rot(WA+np.radians(-38),np.radians(-13),np.radians(28))); AST=(.24,.245,.235,.62); ADK=(.07,.07,.072,.5)
AF.tube('paint',[(-1.75,-.34,0),(.3,-.16,.02),(1.0,-.02,.10),(1.75,.10,.32)],[.10,.09,.085,.08],AST,10); AF.tube('paint',[(-1.75,.34,0),(.3,.14,.02),(1.0,.05,.10),(1.75,.12,.32)],[.10,.09,.085,.08],AST,10)
for x_,w_ in((-1.2,.29),(-.5,.23),(.2,.16)): AF.cyl('paint',(x_,-w_,.0),(x_,w_,.0),.035,AST,8)
AF.box('paint',(1.66,-1.22,.20),(1.90,1.32,.46),AST,bev=.03,step=.6); AF.box('paint',(-1.92,-.5,-.08),(-1.72,.5,.08),AST,bev=.02)
for y_ in(-1.0,-.5,.6,1.1): AF.cyl('paint',(1.70,y_,.62),(1.86,y_,.62),.27,ADK,20); AF.ring('paint',(1.78,y_,.62),(1,0,0),.26,.04,ADK,20,6); AF.cyl('paint',(1.64,y_,.62),(1.92,y_,.62),.05,AST,8)
Zt+=.42*gauss(*(ap+al_*.3-fr*.3),1.7,.8,WA)*sag_+.30*gauss(*(ap-al_*1.2+fr*.4),.7,.5,WA)
Gw=WF.pt(G_.reshape(-1,3)).reshape(G_.shape); nn_=np.cross(Gw[nt_//2,-1]-Gw[nt_//2,0],Gw[-1,ns_//2]-Gw[0,ns_//2]); k.grid('snow',Gw if nn_[2]>0 else Gw[::-1],(1,0,0,0))
STK=[(-33,10),(-31,17),(-27,24),(-21,31),(-13,36),(74,38),(80,46),(87,53),(95,58)]; WG=[]
for x,y in STK: z_=Zat(x,y,.4); t_=np.random.default_rng(int(abs(x*7+y))).uniform(-.12,.12,2); k.cyl('paint',[x,y,z_-1],[x+t_[0],y+t_[1],z_+1.25],.04,RU,6); WG.append([x+t_[0]*.8,y+t_[1]*.8,z_+1.05])
for A_ in(WG[:5],WG[5:]):
    for dz_ in(0,-.42):
        for p_,q_ in zip(A_[:-1],A_[1:]): t_=np.linspace(0,1,9)[:,None]; w_=np.array(p_)*(1-t_)+np.array(q_)*t_+[0,0,dz_]; w_[:,2]-=.22*np.sin(np.pi*t_[:,0]); k.tube('paint',w_,.008,RU,4)
WRECK=WF.pt([0,-1.1,1.2]); print('wreck',WRECK,'ground',g0)
SF=(PT[2]+PT[3])/2+n*(ns*.52+.7); SA_=np.arctan2(d[1],d[0]); Zt=np.maximum(Zt,-ns*.29+.12-.20*np.clip(np.hypot(X-SF[0],Y-SF[1])-4.,0,30)-1e3*(In|(((X-PT[2][0])*n[0]+(Y-PT[2][1])*n[1])<ns*.52-.55))); Zt+=.35*gauss(*(SF-d*5.6+n*-1.5),1.6,2.4,SA_)*sag_+.4*gauss(*(SF+d*6.6-n*2.),1.7,3.,SA_)*sag_
for p_,r_ in RUB: k.lump('concrete',[*p_,Zat(*p_,.3)+r_*.12],np.linalg.qr(rng.standard_normal((3,3)))[0],(r_*1.5,r_*1.2,r_*.9),(.2,.2,.7,0),8,5,.35)
# ---- stones: scanned cliffs and boulders, Zt gives their foot
RK=np.load('tmp/strocks.npz')
ROCKS=[]
def rock(n,x,y,size,yaw,sink=.35,up_=1.,tilt=0.,lit=1.,drift=.6):
    P,N,I,c_=[RK[n+'/'+q] for q in 'pnic']; P=P.astype(float); a_,b_=P.min(0),P.max(0); P=P-(a_+b_)/2; s_=size/np.ptp(P[:,:2],axis=0).max(); R_=rot(yaw,0,tilt); Q_=(P*[1,1,up_])@R_.T*s_; h_=np.ptp(Q_[:,2]); z_=Zat(x,y,1.)+h_*(.5-sink)
    g_=c_.mean(1,keepdims=True); col=np.clip((g_+(c_-g_)*.55)*lit*.62,.01,.6); lo_=Q_[:,2]+z_; keepz=lo_>Zat(x,y,1.)-2.2; ok_=keepz[I].all(1); use=np.unique(I[ok_]); mp=np.zeros(len(P),int); mp[use]=np.arange(len(use)); ROCKS.append(dict(n=n,at=[float(x),float(y),float(z_)],c=((a_+b_)/2).tolist(),R=R_.tolist(),up=up_,s=float(s_))); k.add('Xrock',Q_[use]+[x,y,z_],(N/np.array([1,1,up_]))[use]@R_.T,mp[I[ok_]],np.c_[col[use],np.full(len(use),(x*.37+y*.61)%1)])
    global Zt
    vis=h_*(1-sink); dep=np.ptp(Q_[:,1]); open_=n not in('namaqualand_boulder_03','namaqualand_boulder_04')
    Zt=Zt+(gauss(x,y+dep*.55,size*.62,dep*.75)*vis*.80 if open_ else 0)+gauss(x,y+size*.1,size*.75,size*.70)*vis*.20+drift*(gauss(x-size*.35,y-size*.42,size*.42,size*.26)*.8+gauss(x+size*.48,y-size*.1,size*.33,size*.42))*(1+.3*lum_)*min(1.,vis/2.)
SGP=np.array([-26.5,-18.5]); rock('namaqualand_cliff_02',-18.4,-13.4,17.5,np.radians(9),.13,.92,0,.95,.35); rock('namaqualand_boulder_03',-27.4,-14.2,1.9,np.radians(115),.45,.9,.1,.9,.5); rock('namaqualand_boulder_04',-13.8,-16.9,1.6,np.radians(95),.45,.85,0,.95,.4)
for n_,x_,y_,z_,ya,sk,u_ in(('rock_face_02',71,-33,5.5,25,.30,1.),('namaqualand_boulder_03',77,-27,3.6,20,.45,.9),('namaqualand_boulder_04',66,-41,2.6,120,.45,.9),('namaqualand_cliff_01',87,-39,9.,18,.34,.9),('namaqualand_boulder_04',80,-47,3.4,300,.5,.9),('namaqualand_boulder_03',58,-55,2.4,80,.5,.8),('namaqualand_boulder_04',48,-58,1.7,10,.5,.8),('namaqualand_boulder_03',12,-50,2.2,140,.55,.8),
  ('namaqualand_boulder_04',-39,-27,4.2,60,.42,1.),('namaqualand_boulder_03',-44,-23,5.,200,.4,1.),('namaqualand_boulder_04',-34,-35,2.2,20,.5,.9),('rock_face_02',-52,-34,6.5,-12,.32,1.),('namaqualand_boulder_03',99,-22,5.,100,.45,.9),('namaqualand_boulder_04',104,-33,4.,260,.45,1.),('namaqualand_boulder_03',93,-56,5.5,330,.45,1.),('namaqualand_boulder_04',30,-66,2.8,45,.5,.9),('namaqualand_boulder_03',-20,-58,3.2,250,.5,.9)): rock(n_,x_,y_,z_,np.radians(ya),sk,u_,0,.95,.6)
# the yard round the next car stays open: no drift in front of it
_m=sm(.22,.62,gauss(CARN[0]+.4,CARN[1]-1.2,6.2,4.6)); Zt=Zt*(1-_m)+np.minimum(Zt,.06+.05*lum_+.20*gauss(CARN[0]+.2,CARN[1]+2.1,3.2,.8)+.16*gauss(CARN[0]-1.9,CARN[1]-2.6,.7,1.)*(1+.4*lum_))*_m
# ---- the ski sign on a dead pole of the old drag lift
SY=np.array([.955,.297]); SG_=Place([*SGP,0],np.array([[SY[0],-SY[1],0],[SY[1],SY[0],0],[0,0,1.]])); gz=Zat(*SGP,.6); PH=5.0; GAL=(.24,.25,.25,.5); lean_=Place([*SGP,gz],SG_.R@rot(0,np.radians(2.6),np.radians(-1.8)))
lean_.tube('paint',[(-.62,0,-1.2),(-.62,0,2.4),(-.62,0,PH+.35)],[.105,.098,.085],GAL,12); lean_.lump('snow',(-.62,0,PH+.36),np.eye(3),(.26,.26,.22),(1,0,0,0),10,6,.9); lean_.cyl('paint',(-.72,0,PH),(.72,0,PH),.034,GAL,8); lean_.cyl('paint',(-.60,0,PH-.62),(.02,0,PH-.02),.02,GAL,6)
lean_.box('paint',(-.74,-.12,PH-.12),(-.50,.12,PH+.06),GAL,bev=.015); lean_.ring('paint',(-.62,-.32,PH-1.55),(1,0,0),.17,.035,RU,20,6); lean_.cyl('paint',(-.62,-.32,PH-1.55),(-.62,0,PH-1.55),.03,DK,6); lean_.cyl('paint',(-.72,-.32,PH-1.55),(-.52,-.32,PH-1.55),.045,RU,8); lean_.box('paint',(-.70,-.16,1.1),(-.54,-.09,1.65),(.16,.18,.17,.6),bev=.01)
for z_ in np.arange(.6,PH-1.9,.42): lean_.cyl('paint',(-.78,0,z_),(-.46,0,z_),.014,GAL,5)
SPIV=lean_.pt([.09,0,PH]); P,N,I,Q=cars.sign_disc(); P=P+[0,0,-.70]; EX['sign']=[(P@lean_.R.T,N@lean_.R.T,cars.orient(P@lean_.R.T,N@lean_.R.T,I),Q,np.zeros((len(P),4)))]; KS=k.g; k.g={}; F3=Place([0,0,0],lean_.R)
for x_ in(-.27,.27): F3.tube('signiron',[(x_,0,.034),(x_,0,-.30)],.011,RU,5); F3.ring('signiron',(x_,0,0),(1,0,0),.045,.010,RU,12,5); F3.cyl('signiron',(x_,-.02,-.31),(x_,.035,-.31),.018,RU,6)
F3.tube('signiron',[(-.40,.03,-.62),(.40,.03,-.62)],.014,RU,5); SI=k.g; k.g=KS; k.g.update(SI); Zt+=.55*gauss(SGP[0]-.6,SGP[1],1.1,1.0); print('sign',SPIV,'ground',gz)
# fine picture 150 m, 4096: tracks, footpaths, ripples
M=4096; S=150.; p=S/M; fx0,fy0=-52.,-72.; gg=(np.arange(M)+.5)*p; x,y=np.meshgrid((gg+fx0).astype(np.float32),(gg+fy0).astype(np.float32)); samp=lambda F,o=1:mc(F,[(y-Y0)/px-.5,(x-X0)/px-.5],order=o,mode='nearest').astype(np.float32)
z=samp(Zt); z=gf(z,.10/p); flo=samp(fl); nn=lambda l,a_,s_,g_=0:cv2.resize(nz2(S,2048,l,a_,s_,g_),(M,M),interpolation=cv2.INTER_CUBIC)
D=np.zeros((M,M),np.float32); wk=np.zeros((M,M),np.float32)
def stroke(P,w,d,soft=.12,every=None,lug=0,seed=0):
    "press a track along a polyline"
    P=np.asarray(P,float); L=np.linalg.norm(np.diff(P,axis=0),axis=1).sum(); n=int(L/.12); t=np.linspace(0,1,len(P)); from numpy import interp; tt=np.linspace(0,1,n); cx=interp(tt,t,P[:,0]); cy=interp(tt,t,P[:,1]); cx=np.convolve(np.pad(cx,12,'edge'),np.ones(25)/25,'valid'); cy=np.convolve(np.pad(cy,12,'edge'),np.ones(25)/25,'valid')
    im=np.zeros((M,M),np.uint8); pts=np.stack([(cx-fx0)/p,(cy-fy0)/p],1).round().astype(np.int32); cv2.polylines(im,[pts],False,255,max(1,int(w/p)),cv2.LINE_AA); f=gf(im.astype(np.float32)/255,soft/p/3); D[:]=np.minimum(D,-d*f); wk[:]=np.maximum(wk,f)
    if lug: u=x*np.cos(.6)+y*np.sin(.6); D[:]+=f*lug*np.sign(np.sin((x+y)*2*np.pi/.26))*.5
def steps(P,seed,st=.72,d=.13):
    R=np.random.default_rng(seed); P=np.asarray(P,float); sg=np.linalg.norm(np.diff(P,axis=0),axis=1); c_=np.concatenate([[0],np.cumsum(sg)]); 
    for i,t in enumerate(np.arange(0,c_[-1],st)):
        q=np.array([np.interp(t,c_,P[:,j]) for j in(0,1)]); r_=np.array([np.interp(t+.1,c_,P[:,j]) for j in(0,1)])-q; r_/=np.linalg.norm(r_)+1e-9; q=q+np.array([-r_[1],r_[0]])*(.13 if i%2 else -.13)+R.normal(0,.05,2); im=(q[0]-fx0)/p,(q[1]-fy0)/p; k_=8; i0,j0=int(im[0])-k_,int(im[1])-k_
        if i0<0 or j0<0 or i0+2*k_>=M or j0+2*k_>=M: continue
        yy,xx=np.mgrid[0:2*k_,0:2*k_]; xx=(xx-k_)*p; yy=(yy-k_)*p; a_=xx*r_[0]+yy*r_[1]; b_=-xx*r_[1]+yy*r_[0]; e_=np.sqrt((a_/.19)**2+(b_/.09)**2); D[j0:j0+2*k_,i0:i0+2*k_]+=-d*np.exp(-e_**4)+.045*np.exp(-((e_-1.42)/.30)**2)*(1+.5*np.cos(2*np.arctan2(b_,a_)))
c0=CAT[:2]
for o in(-1.0,1.0):
    base=[(c0[0]+2,c0[1]+1),(c0[0]-10,c0[1]-6),(34,-4),(22,-9)]; stroke(np.array(base)+[o*.5,-o*.85],.8,.10,lug=.03)
    base=[(c0[0]+3,c0[1]+1),(62,26),(72,44),(86,60),(97,76)]; stroke(np.array(base)+[o*.8,-o*.6],.8,.16,lug=.04)
def pol(a_,r_): return (r_*np.sin(np.radians(a_))-ORG[0]+.03,r_*np.cos(np.radians(a_))-ORG[1]+.63)
SKI=[[(1.5,315),(3.2,309),(5.2,311),(6.6,318),(8.5,330),(10.5,345)],[(2.2,330),(3.4,322),(5.2,318),(7.2,322),(9.8,335)],[(9.6,346),(8.3,335),(7.9,325),(6.4,316),(5.4,305)],[(9.1,347),(7.4,336),(7.2,326),(5.6,317),(5.0,306)]]
for i,P in enumerate(SKI):
    P=np.array([pol(*q_) for q_ in P]); t_=np.linspace(0,1,len(P)); T_=np.linspace(0,1,40); from numpy.polynomial import polynomial as _pp; P=np.stack([np.interp(T_,t_,P[:,0]),np.interp(T_,t_,P[:,1])],1); P=np.stack([gf(P[:,0],2.6,mode='nearest'),gf(P[:,1],2.6,mode='nearest')],1); nv_=np.gradient(P,axis=0); nv_=np.stack([-nv_[:,1],nv_[:,0]],1)/(np.linalg.norm(nv_,axis=1,keepdims=True)+1e-9)
    if i<2: [stroke(P+nv_*o_,.55,.13,soft=.22,lug=.012) for o_ in(-.85,.85)]
    else: [stroke(P+nv_*o_,.15,.085,soft=.05) for o_ in(-.17,.17)]
for i,P in enumerate([[(10,-7),(20,-3),(30,-10),(40,-6),(49,-1),(53,-5),(58,-12),(66,-20),(74,-34),(80,-60)],[(8,-10),(14,-16),(12,-26),(2,-34),(-14,-44),(-30,-52)],[(24,-3),(30,6),(38,14),(48,22),(60,30)],[(24,-3),(16,-6),(8,-9)],[(50,0),(57,-9),(52,-24),(40,-44),(34,-70)],[(-5,-10),(-16,-12),(-24,-2),(-22,8)],[(33,-17),(29,-21),(22,-12),(31,-12),(39,-10),(35,-16),(31,-20)],[(66,28),(74,30),(84,24),(96,20)],[(40,-20),(46,-26),(58,-30),(76,-30),(97,-26)],[(31,-37),(22,-46),(6,-52),(-16,-50),(-48,-40)],[(9,-9),(22,-5),(36,2),(49,10),(57,16)],[(20,-10),(27,-20),(31,-31)],[(35,-4),(42,0),(50,4)],[(-3,-8),(4,-9),(10,-8)]]): steps(P,40+i); steps(np.array(P)+rng.normal(0,.5,(len(P),2)),60+i,.78)
R0=np.random.default_rng(91)                                                # where everybody walks every day: many short ways, each a line of prints
hub=[(24.5,-4),(8.2,-4.5),(30,-12),(40,-10),(50,-6),(20,-12),(33,-24),(14,-9.5),(57,-10),(38,2),(47,6),(3,-12),(-4,-13),(-9,-6),(60,18),(28,-16),(44,-3),(34,-6)]
for i in range(58):
    a_,b_=R0.choice(len(hub),2,replace=False); p_,q_=np.array(hub[a_],float),np.array(hub[b_],float); n_=np.array([-(q_-p_)[1],(q_-p_)[0]])*.12; c1,c2=p_+(q_-p_)*.33+n_*R0.normal(0,1.2),p_+(q_-p_)*.66+n_*R0.normal(0,1.2); steps([p_+R0.normal(0,1.4,2),c1,c2,q_+R0.normal(0,1.4,2)],200+i,R0.uniform(.62,.82),R0.uniform(.07,.15))
for i,P in enumerate([[(-14,-20),(-13,-22),(-8,-28),(-2,-31),(8,-30),(14,-24),(13,-17)],[(-24,-9),(-25,-16),(-22,-21),(-15,-22)],[(-6,-28),(-9,-29.5),(-14,-28.5),(-17,-25)]]): steps(P,300+i,.74,.15)
wx,wy=[.022/p*nn(.13,1,q_)+.045/p*nn(.45,1,q_+1) for q_ in(81,83)]; jj,ii=np.meshgrid(np.arange(M,dtype=np.float32),np.arange(M,dtype=np.float32),indexing='ij'); D=mc(D,[jj+wy,ii+wx],order=1,mode='nearest'); D*=1+.45*np.clip(nn(.5,1,85),-1.5,1.5)
# lumps with broken faces: on the heaps, along the ways of the snow vehicle, and here and there
def clods(n,lo,hi,sd,dens):
    H=np.zeros((M,M),np.float32); R_=np.random.default_rng(sd); d_=dens.ravel().astype(np.float64); at=R_.choice(M*M,n,p=d_/d_.sum())
    for a_ in at:
        cy,cx=divmod(int(a_),M); r=lo*(hi/lo)**(R_.random()**1.7)/p; w=int(r*1.9)+2
        if cx<w or cy<w or cx+w+1>=M or cy+w+1>=M: continue
        yy,xx=np.mgrid[-w:w+1,-w:w+1].astype(np.float32); m=R_.integers(5,8); h=np.full(xx.shape,r*R_.uniform(.45,.85))+xx*R_.normal(0,.2)+yy*R_.normal(0,.2)
        for ang in R_.uniform(0,6.3)+(np.arange(m)+R_.uniform(-.32,.32,m))*2*np.pi/m: h=np.minimum(h,(r*R_.uniform(.7,1.05)-(xx*np.cos(ang)+yy*np.sin(ang)))*R_.uniform(.8,2.))
        b_=np.s_[cy-w:cy+w+1,cx-w:cx+w+1]; H[b_]=np.maximum(H[b_],np.maximum(h,0)*p)
    return H
hm_=np.clip(samp(HM),0,1); edge_=np.clip(gf(wk,.5/p)-.6*wk,0,1)
CL=np.maximum(clods(5200,.04,.19,5,hm_**1.3+1e-6)*.62,clods(6500,.030,.085,6,.35*hm_+.9*edge_+.02*flo+1e-6)*.8)
tr=flo*sm(-1.4,.4,nn(7,1,31)); rough=(.014*nn(.62,1,32)+.015*np.abs(nn(.30,1.1,33))+.007*nn(.15,1,34))*(.12+.95*sm(-.2,1.4,nn(4.8,1,51)+.4*nn(1.3,1,52))); wild=(1-flo)
crust=nn(3.6,3.2,35,.1)+.35*nn(.9,2,36,.1); st=lambda c_,t,w:1/(1+np.exp(-np.clip((c_-t)/w,-30,30))); 
zf=z+.85*D+tr*rough+wild*(.10*st(crust,.4,.10)+.06*st(crust,-.7,.10)+.035*nn(.8,3.5,37,.1)*sm(-.5,1,nn(9,1,38))+.012*nn(.3,2,39,.1))
zf=zf+CL+hm_*(.030*nn(.9,1,71)+.008*nn(.34,1,72)+.004*nn(.13,1,73))+wild*(.016*np.abs(nn(.24,1.6,74,.1))+.007*nn(.11,1.3,75)); zf=.8*zf+.2*gf(zf,.05/p); gy,gx_=np.gradient(zf,p); q=lambda v:np.clip(v/2.4*.5+.5,0,1); cav=np.clip(.5+(zf-gf(zf,.35/p))/.22*.5,0,1); np.save('tmp/st_slope.npy',(np.stack([q(gx_),q(gy),cav],-1)*255+np.random.default_rng(1).random((M,M,3))).clip(0,255).astype(np.uint8))
# dirt: trodden brown snow by the door, the bay and the drums
dirt=np.zeros_like(X); 
for (dx,dy),r_,a_ in((U(3.2,-8)[:2],4.,.9),(U(0,4)[:2],6,.55),(U(35,-3)[:2],3.5,.6),(ST0,2.2,.5),(U(1.6,-9.4)[:2],3.2,.75),(CARN+[0,-2.4],2.4,.35),(CAT[:2],4,.45),((30,2),9,.22)): dirt=np.maximum(dirt,a_*np.exp(-((X-dx)**2+(Y-dy)**2)/r_**2))
dirt=np.clip(dirt*(1+.5*nz2(SZ,NN,1.8,1,50)),0,1)
# mesh: fine in the middle, coarse outside
def axis(c0,c1,lo,hi,fine): 
    a_=np.arange(c0,c1+1e-6,fine).tolist(); st_=fine
    while a_[-1]<hi: st_=min(st_*1.09,6); a_.append(a_[-1]+st_)
    st_=fine; b_=[c0]
    while b_[-1]>lo: st_=min(st_*1.09,6); b_.append(b_[-1]-st_)
    return np.array(b_[:0:-1]+a_)
ax=axis(-32,78,-215,236,.42); ay=axis(-40,46,-215,150,.42); XX,YY=np.meshgrid(ax,ay); zm=mc(gf(Zt,.25/px),[(YY-Y0)/px-.5,(XX-X0)/px-.5],order=1,mode='nearest'); zz2=mc(gf(zf,.16/p),[(YY-fy0)/p-.5,(XX-fx0)/p-.5],order=1,mode='nearest'); ed=np.minimum(np.minimum(XX-fx0,fx0+S-XX),np.minimum(YY-fy0,fy0+S-YY)); w=sm(0,6,ed); zm=zm*(1-w)+zz2*w; di=mc(dirt,[(YY-Y0)/px-.5,(XX-X0)/px-.5],order=1,mode='nearest')
TD=np.clip(flo*(.30+.55*sm(-.6,.9,nn(3.2,1,87)))+.9*hm_+1.3*gf(np.abs(np.minimum(D,0)),.25/p)/.10+.7*gf(wk,.3/p),0,1); td=mc(gf(TD,.2/p),[(YY-fy0)/p-.5,(XX-fx0)/p-.5],order=1,mode='nearest')*w   # how much the snow is trodden and dug here
k.grid('ground',np.stack([XX,YY,zm],-1),np.stack([di,w,td,di*0],-1)); print('ground',XX.shape)
o=k.done(); out={}; UVS={}
for g,L in EX.items():
    b_=0; Q_=[[],[],[],[],[]]
    for P,N,I,q_,c_ in L: Q_[0].append(P);Q_[1].append(N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9));Q_[2].append(I+b_);Q_[3].append(c_);Q_[4].append(q_);b_+=len(P)
    P,N,I,c_,q_=[np.concatenate(x_) for x_ in Q_]; o[g]=[P,N,I,c_]; UVS[g]=q_
for g in('sign','signiron'): o[g][0]=o[g][0]+SPIV
P=o['Xrock'][0]; hz=P[:,2]-mc(zm,[np.interp(P[:,1],ay,np.arange(len(ay))),np.interp(P[:,0],ax,np.arange(len(ax)))],order=1); o['Xrock'][3]=np.array(o['Xrock'][3]); o['Xrock'][3][:,3]=np.clip(hz/1.5,0,1)

for g,(P,N,I,Cc) in o.items(): out[g+'/p']=(P+ORG).astype(np.float32); out[g+'/n']=N.astype(np.float32); out[g+'/i']=I.astype(np.uint32); out[g+'/c']=Cc.astype(np.float32); print(g,len(P),'points',len(I),'triangles')
for g,q_ in UVS.items(): out[g+'/uv']=q_.astype(np.float32)
np.savez('tmp/station.npz',**out); np.savez('tmp/st_fine.npz',zf=zf.astype(np.float32),fx0=fx0,fy0=fy0,S=S,ax=ax,ay=ay,zm=zm.astype(np.float32),dirt=dirt.astype(np.float32),X0=X0,Y0=Y0,px=px,TD=TD.astype(np.float16),wk=wk.astype(np.float16),hm=hm_.astype(np.float16))
w3=lambda p:[float(p[0]+ORG[0]),float(p[2]+ORG[2]),float(-(p[1]+ORG[1]))]      # three.js axes
json.dump(dict(rocks=ROCKS,props=PROPS),open('tmp/station_props.json','w')); json.dump(dict(origin=w3([0,0,0]),flag=w3([*FL,FH]),flagH=FH,door=w3(U(A0-.4,dv+.55,1.2)),lamp=w3(U(A0-.55,dv+.55,2.95)),windows=[w3(U(A0-.2,B0+5.7,2.8)),w3(U(Lh+9.2,1.8,5.2))],hall=w3(U(4,5,9)),bay=w3(U(2,10,8)),mast=w3([*mo[:2],hm]),chimney=w3(CH),terrace=w3([34,-8,0]),cat=w3([*CAT[:2],1.4]),steps=w3([*(PT[2]+PT[3])/2,-1]),stove=w3([*ST0,.8]),wreck=w3(WRECK),nextcar=w3([*CARN,0]),nextcarHang=w3(CF.pt([0,0,LROPE])),ropeAxis=[float(CD[0]),-.2,float(-CD[1])],nextcarWindows=w3(CF.pt([0,-1.6,1.55])),sign=w3(SPIV+lean_.R@np.array([0,0,-.70])),signPivot=w3(SPIV),signAxis=[float(lean_.R[0,0]),float(lean_.R[2,0]),float(-lean_.R[1,0])],drums=[w3([*p_,0]) for p_ in DR],station=w3([26,-2,5]),slope=dict(x0=fx0+float(ORG[0]),y0=fy0+float(ORG[1]),size=S)),open('tmp/station_points.json','w'))
