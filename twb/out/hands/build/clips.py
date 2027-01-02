"""Step 6b: puts the solved hands in front of his eyes for the 13 clips (poses.json -> clips.json) ; scene_states() gives the two arms of every clip"""
import sys,json;B=__file__.rsplit('/',1)[0];sys.path.insert(0,B)
import numpy as np,rig
from rig import nrm
W=B.rsplit('/',1)[0]+'/work/'
def objects():
    """one 4x4 per clip, hand space of the right-handed twin -> see RIG.md for what the axes mean"""
    D=json.load(open(W+'poses.json'));o={}
    for k,d in D.items():
        r=d['ref'];M=None
        for n in ('cig','cyl','round','knob'):
            if n in r: c,a=map(np.array,r[n]);h=np.array([0,0,1.]) if abs(a[2])<.8 else np.array([0,1.,0]);M=rig.frame(c,a,h)
        if 'cyl' in r and M[0,1]>0: M=rig.frame(M[:3,3],-M[:3,1],-M[:3,2])
        if 'tin' in r: m=np.array(r['tin']);M=rig.frame(m[:3,3]+m[:3,2]*.011,m[:3,1],-m[:3,2])
        if 'lighter' in r: m=np.array(r['lighter']);M=rig.frame(m[:3,3],m[:3,2],m[:3,1])
        if 'grip' in r: M=rig.frame(np.array(r['grip'])[:3,3],r['fw'],r['up'])
        if 'fore' in r: m=np.array(r['fore']);M=rig.frame(m[:3,3],-m[:3,0]*np.sign(m[0,0]),-m[:3,2])
        if 'glass' in r: M=np.array(r['glass'])
        o[k]=dict(pose=d['pose'],sides=d['sides'],shape=d['shape'],near=d.get('near'),object=None if M is None else M.tolist())
    json.dump(o,open(B+'/clips.json','w'),indent=1);return o
EYE=np.array([0,0,.80])
def cam(pitch,yaw=0):
    a,b=np.radians(pitch),np.radians(yaw);f=np.array([np.sin(b)*np.cos(a),np.cos(b)*np.cos(a),np.sin(a)]);r=np.array([np.cos(b),-np.sin(b),0]);return np.stack([r,np.cross(r,f),-f],1)   # columns right, up, towards him
FOV=50.   # upright, 16:9
def at(C,u,v,d): t=np.tan(np.radians(FOV/2));return EYE+C@np.array([u*t*16/9,v*t,-1.])*d
def fore(t,k=.527):   # palm up under a fore-end that points along t (view axes)
    t=nrm(np.array(t,float));e=nrm(np.cross(t,[0,1.,0]));z=np.cross(t,e);return tuple(e*np.cos(k)+t*np.sin(k)),tuple(z)
FG=('foreGrip',-.26,-.30,.52)+fore((-.6,.2,-.75))
# clip: pitch of the view, then per arm: pose, screen place of the grip point (-1..1), distance, fingers and back of the hand in view axes (right, up, towards him)
S=dict(
 relaxed=(-30,dict(R=('relaxed',.36,-.25,.46,(-.30,.55,-.75),(-.28,.60,.72)),L=('relaxed',-.36,-.28,.46,(.30,.55,-.75),(.28,.60,.72)))),
 open=(-30,dict(R=('open',.36,-.15,.46,(-.12,.85,-.45),(-.15,.35,.85)),L=('open',-.36,-.20,.46,(.14,.80,-.5),(-.10,-.45,-.80)))),
 fist=(-30,dict(R=('fist',.32,-.2,.44,(-.30,.55,-.75),(-.10,.70,.70)),L=('fist',-.32,-.24,.44,(.55,.45,-.70),(-.05,.75,.62)))),
 cigHold=(-13,dict(R=('cigHold',.33,-.27,.385,(-.60,.72,-.36),(.30,.42,.86)),L=('relaxed',-.70,-1.55,.50,(.35,.35,-.85),(-.15,.90,.35)))),
 cigPinch=(-42,dict(R=('cigPinch',.37,.18,.40,(-.50,.62,-.50),(.62,.68,.30)),L=('tinHold',-.22,-.20,.41,(.52,.66,-.50),(-.12,-.62,-.75)))),
 tinHold=(-42,dict(R=('cigPinch',.37,.18,.40,(-.50,.62,-.50),(.62,.68,.30)),L=('tinHold',-.22,-.20,.41,(.52,.66,-.50),(-.12,-.62,-.75)))),
 lighterCup=(-12,None),
 screwGrip=(-14,dict(L=('screwGrip',-.47,-.20,.50,(.12,.93,-.35),(.08,-.35,-.93)),R=('foreR',.20,-.32,.52,(-.45,.70,-.55),(.10,.62,.75)))),
 rifleGrip=(-20,dict(R=('rifleGrip',.30,-.45,.44,(-.25,.45,-.85),(.72,.62,.10)),L=FG)),
 foreGrip=(-20,dict(R=('rifleGrip',.30,-.45,.44,(-.25,.45,-.85),(.72,.62,.10)),L=FG)),
 roundPinch=(-13,dict(R=('roundPinch',.38,-.20,.42,(-.62,.60,-.50),(.55,.75,.36)),L=FG)),
 boltKnob=(-18,dict(R=('boltKnob',.28,-.35,.46,(-.45,.30,-.82),(.25,.88,.35)),L=FG)),
 wipe=(-13,dict(L=('wipe',-.12,-.18,.48,(.62,.55,-.50),(-.25,.72,.62)),R=('wipe',.55,-.42,.48,(-.62,.55,-.50),(.25,.72,.62)))))
def scene_states():
    import pose as K;out={};info={}
    for k,(pitch,a) in S.items():
        C=cam(pitch);o={}
        if a is None:      # the lighter stands upright a hand's width in front of his mouth, the left hand keeps the wind away
            a,b=np.radians(72),np.radians(14);up=np.array([0,-np.sin(b),np.cos(b)]);X=np.array([np.cos(a),np.sin(a),0]);X=nrm(X-up*(X@up));OM=np.eye(4);OM[:3,:3]=np.stack([X,np.cross(up,X),up],1);OM[:3,3]=[.03,.37,.650];o['R']=K.place_object('R','lighterCup',OM);y=nrm(np.array([.55,.45,.62]));o['L']=K.place('L',K.named('lighterCup','L'),[-.055,.415,.700],y,[-.80,.55,.10],at='grip')
        else:
            for s,(p,u,v,d,y,z) in a.items():
                q=K.named('relaxed') if p=='foreR' else K.named(p,s)
                if p=='foreR': q.update(index=[38,3,30,14],middle=[42,0,34,17],ring=[44,-3,38,20],pinky=[44,-7,42,24],thumb=[4,-10,10,6,10])
                o[s]=K.place(s,q,at(C,u,v,d),C@np.array(y,float),C@np.array(z,float),at='grip')
        out[k]=o;info[k]={s:{a:(np.round(b,1).tolist() if isinstance(b,np.ndarray) else round(b,2)) for a,b in st['info'].items()} for s,st in o.items()}
    return out,info
if __name__=='__main__':
    objects();o,i=scene_states()
    for k,v in i.items(): print(k,v)
