"""The man inside the clothes: bones with round-cone flesh, posed from standing to sitting. Blender axes (x right, y forward, z up), metres."""
import numpy as np
EYE=np.array([0,0,.80])
n=lambda v:v/np.linalg.norm(v)
# version 7 (BLOCKING.md): he sits with his knees up, feet flat. The same joints as C.SEAT in src/shots/0-places.js (there x right, y up, z towards him; here x right, y forward, z up)
HIP={'R':np.array([.10,.12,.11]),'L':np.array([-.10,.12,.11])}
KNEE={'R':np.array([.18,.35,.48]),'L':np.array([-.21,.34,.46])}
ANK={'R':np.array([.16,.53,.09]),'L':np.array([-.18,.52,.09])}
LT_={s:float(np.linalg.norm(KNEE[s]-HIP[s])) for s in 'RL'}; LS_={s:float(np.linalg.norm(ANK[s]-KNEE[s])) for s in 'RL'}
TOE={'R':np.array([.085,1.,.0]),'L':np.array([-.10,1.,.0])}   # way the foot points: flat on the snow, a little outwards
PEL=np.array([0,.085,.103]); SPINE=n(np.array([0,-.32,1.]))
def frame(z,fwd):  # columns x,y,z ; z along the bone (from the body outwards), y = front side
    z=n(z); y=n(fwd-z*np.dot(fwd,z)); return np.stack([np.cross(y,z),y,z],1)
def slerp(A,B,t):
    R=A.T@B; c=np.clip((np.trace(R)-1)/2,-1,1); a=np.arccos(c)
    if a<1e-6: return A
    k=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]])/(2*np.sin(a)); K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]])
    s=a*t; return A@(np.eye(3)+np.sin(s)*K+(1-np.cos(s))*K@K)
PALM=[]
BONES=['pelvis','thighR','shinR','footR','thighL','shinL','footL']
def bones(t):
    """t 0 = standing (seen from the final pelvis), 1 = sitting. Returns (7,3,3) frames and (7,3) origins."""
    R=[];O=[]; fw=n(np.cross(np.array([1.,0,0]),SPINE))*-1; fw=fw if fw[1]>0 else -fw
    R.append(frame(SPINE,fw));O.append(PEL)
    for s,sg in (('R',1),('L',-1)):
        th1=KNEE[s]-HIP[s]; sh1=ANK[s]-KNEE[s]; Lt=np.linalg.norm(th1); Ls=np.linalg.norm(sh1)
        # front of the thigh = away from the shin, in the plane of the leg
        f1=-(sh1-th1*np.dot(sh1,th1)/np.dot(th1,th1))
        T1=frame(th1,f1); S1=frame(sh1,th1); F1=frame(TOE[s],np.array([0,0,1.]))
        d0=n(-SPINE+np.array([.13*sg,0,0])); T0=frame(d0,fw); S0=T0; F0=frame(fw+np.array([.15*sg,0,0]),-d0)
        w_=float(np.sin(np.pi*np.clip(t,0,1)))*(.16*sg); cw,sw=np.cos(w_),np.sin(w_)
        T=slerp(T0,T1,t); T=T@np.array([[cw,-sw,0],[sw,cw,0],[0,0,1.]]); Srel=slerp(np.eye(3),T1.T@S1,t); S=T@Srel; k=HIP[s]+T[:,2]*Lt; a=k+S[:,2]*Ls
        Frel=slerp(S0.T@F0,S1.T@F1,t); F=S@Frel
        R+= [T,S,F]; O+=[HIP[s],k,a]
    R.append(np.eye(3)); O.append(np.zeros(3))   # bone 7 = the world, for his resting hand
    return np.array(R),np.array(O)
# his left hand rests on the left thigh from 0 to 18 s (places taken from the running scene): it presses a dent there
# scope and body of the rifle as it lies at his right (opening: 4-rifle.js, matrix `lie`), Blender axes
GUN=[]   # version 7: the rifle lies clear of the leg, at x .40
REST=[((-.182,.262,.351),(-.131,.357,.350),.019,.018),((-.294,.026,.305),(-.182,.262,.351),.026,.020)]
TH=float(__import__('os').environ.get('THIN',.92))      # version 7: a lean thigh under wide trousers
def prims(rest=False):
    """round cones in bone space: bone, p0, p1, r0, r1"""
    P=[]
    a=lambda b,p,q,r,s:P.append([b,*p,*q,r,s])
    for x in (-.055,.055):
        a(0,(x,-.02,-.005),(x,-.01,.16),.112,.108); a(0,(x,-.01,.16),(x,-.005,.44),.108,.114)
        a(0,(x*1.25,-.045,-.012),(x*1.25,-.03,.05),.108,.105)
        a(0,(x,-.005,.44),(x*1.3,-.030,.52),.114,.080); a(0,(x*1.3,-.030,.52),(x*3.0,-.035,.525),.075,.058)   # chest and shoulders
    a(0,(0,.022,.12),(0,.022,.26),.092,.094)                      # belly
    a(0,(0,-.030,.50),(0,-.020,.68),.060,.056)                    # neck
    for i,sg in ((1,1),(4,-1)):
        nm='R' if sg>0 else 'L'; L=LT_[nm]; S=LS_[nm]; e_=S-.455
        # thigh with long johns: broad above, slim above the knee
        for x in (-.018,.018): a(i,(x,-.014,.0),(x,-.008,.19),.086,.074*TH); a(i,(x,-.008,.19),(x*1.1,-.004,L-.06),.074*TH,.052*TH)
        a(i,(0,.010,.10),(0,.010,.30),.076,.062*TH)
        # knee: two knuckles of the thigh bone, the kneecap in front, the top of the shin bone below it
        for x,r_ in ((-.0255,.0440),(-.0130,.0488),(0,.0502),(.0130,.0484),(.0245,.0425)): a(i,(x,.000,L-.060),(x,.001,L+.002),r_+.001,r_)      # one broad, slightly round front, no groove between the knuckles
        a(i,(0,.012,L-.13),(0,.0110,L-.03),.060,.0500); a(i,(0,.0110,L-.03),(0,.008,L+.004),.0500,.0485); a(i,(sg*.004,.0190,L-.028),(sg*.004,.0165,L+.006),.0370,.0355)      # the kneecap stands out a little, not quite in the middle
       
        a(i+1,(0,.017,.045),(0,.015,.095),.036,.034); a(i+1,(0,.012,.05),(0,.008,S-.08),.040,.036)
        a(i+1,(0,-.018,.05),(0,-.028,.16),.046,.052); a(i+1,(0,-.028,.16),(0,-.008,.33+e_),.052,.042)
        a(i,(0,-.038,L-.075),(0,-.034,L-.035),.040,.042)
        a(i+1,(sg*.006,.012,.325+e_),(sg*.006,.006,.42+e_),.052,.062); a(i+1,(sg*.006,.028,.33+e_),(sg*.006,.030,.43+e_),.044,.050); a(i+1,(sg*.006,-.020,.38+e_),(sg*.006,-.050,.44+e_),.046,.054)   # boot shaft with laces, measured on the scan
        for x in (-.018,.018):
            a(i+2,(x,-.060,-.045),(x,-.062,.09),.036,.036); a(i+2,(x,-.062,.09),(x,-.066,.17),.036,.031)
        a(i+2,(0,.0,.0),(0,-.030,.10),.050,.038)
    if rest and GUN:   # the rifle that lies under the right calf: the cloth drapes over its scope and does not run through it
        for p,q,r,s in GUN: a(7,p,q,r,s)
    P=np.array(P); return P[:,0].astype(np.int64),P[:,1:4],P[:,4:7],P[:,7],P[:,8]
