"""checks pose.py: placing, two-bone solve, closing on a mesh, mixing, saving. usage: test_pose.py"""
import sys;sys.path.insert(0,__file__.rsplit('/',1)[0])
import numpy as np,pose as K,shapes,rig,json,struct
W=__file__.rsplit('/',2)[0]+'/work/'
bad=0
def ok(n,v,lim):
    global bad;print(('ok   ' if v<=lim else 'FAIL ')+n,round(float(v),4));bad+=v>lim
for s in 'RL':
    x=.12 if s=='R' else -.12
    for at in ('grip','pinch','wrist')+(('cig',) if s=='R' else ()):
        p=K.named('relaxed');pt=np.array([x,.40,.62]);y=np.array([0,1,.1]);z=np.array([0,-.1,1.]);st=K.place(s,p,pt,y,z,at=at);W_=K.world(s,st);h=W_[rig.BI['hand']];q=h@K.empty(s,p,at if at!='wrist' else 'wrist')
        ok(f'{s} {at} sits on its point, mm',np.linalg.norm(q[:3,3]-pt)*1000,.01);ok(f'{s} fingers point where asked',1-h[:3,1]@rig.nrm(y),1e-6);ok(f'{s} back of the hand',1-h[:3,2]@rig.nrm(z-rig.nrm(y)*(z@rig.nrm(y))),1e-6)
        sh=np.linalg.norm(W_[0][:3,3]-K.SHOULDER[s]);ok(f'{s} shoulder stays',sh,.1001)
# close on a tube of 40 mm that stands in the scene
for s in 'RL':
    sg=1 if s=='R' else -1;st=K.place(s,K.named('open'),[.12*sg,.42,.60],[0,1,0],[0,0,1],at='grip');G=K.world(s,st)[rig.BI['hand']]@K.empty(s,K.named('open'),'grip');c=G[:3,3]-np.array([0,0,.020]);V,F=shapes.mesh(dict(kind='cyl',c=c.tolist(),axis=[1,0,0],r=.020,half=.12))
    p,s2=K.close_on(s,K.named('open'),st,V,F);H=K._hand(s);iM=np.linalg.inv(K.hand_space(s,s2));f=np.array([sg,1,1.]);v=V*f;v=v@iM[:3,:3].T+iM[:3,3];d=K.mesh_sdf(v,F if s=='R' else F[:,::-1])
    for g in ('index','middle','ring','pinky'): m=d(H.skin(H.own[g],H.W(p))).min()*1000;ok(f'{s} {g} on the tube: |depth| mm {m:.2f}',abs(m),1.0)
a=K.place('R',K.named('open'),[.12,.42,.60],[0,1,0],[0,0,1]);b=K.place('R',K.named('fist'),[.10,.40,.65],[0,1,.3],[.3,0,1]);l=K.place('L',K.named('relaxed'),[-.12,.42,.60],[0,1,0],[0,0,1])
import os
if os.path.exists(K.B.rsplit('/',1)[0]+'/hands.glb'):
    K.save(W+'t_clip.glb',{'take':([0,.5,1.],[dict(R=a,L=l),dict(R=K.mix(a,b,.5),L=l),dict(R=b,L=l)])});d=open(W+'t_clip.glb','rb').read();j=json.loads(d[20:20+struct.unpack('<I',d[12:16])[0]]);ok('one clip in the copy',abs(len(j['animations'])-1),0);print(len(d)//1024,'KB')
print('ALL GOOD' if not bad else '%d FAILED'%bad)
