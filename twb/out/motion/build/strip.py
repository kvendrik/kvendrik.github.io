import sys;sys.path.insert(0,'/tmp/twb/out/motion/build')
from an import *
from PIL import Image,ImageDraw
BN=[('pelvis','spine_01'),('spine_01','spine_02'),('spine_02','spine_03'),('spine_03','neck_01'),('neck_01','Head')]
for s in 'lr': BN+=[('spine_03','upperarm_'+s),('upperarm_'+s,'lowerarm_'+s),('lowerarm_'+s,'hand_'+s),('hand_'+s,'middle_01_'+s),('pelvis','thigh_'+s),('thigh_'+s,'calf_'+s),('calf_'+s,'foot_'+s),('foot_'+s,'ball_'+s),('ball_'+s,'ball_leaf_'+s)]
def draw(c,times,az=35,W=150,H=230,sc=105,rel=True,label=''):
    "row of stick figures; az = camera angle round the man (0 = from the front). left limbs red, right limbs green"
    fr=[min(c.n-1,int(t*FPS)) for t in times];k=Clip(c.sk,c.rot[fr],c.root[fr],c.pel[fr]);P,Q=k.fk();ix=c.sk.ix
    im=Image.new('RGB',(W*len(fr),H),(235,238,242));d=ImageDraw.Draw(im)
    if rel is True:
        hip=P[:,ix['thigh_l']]-P[:,ix['thigh_r']];yaw=np.arctan2(-hip[:,2],hip[:,0])
    else: yaw=np.zeros(len(fr))+(rel or 0)
    for i in range(len(fr)):
        a=yaw[i]+np.radians(az);r=np.array([np.cos(a),0,-np.sin(a)]);f=np.array([np.sin(a),0,np.cos(a)]);o=P[i,ix['pelvis']]*[1,0,1]
        pr=lambda p:(W*i+W/2+((p-o)@r)*sc,H-22-p[1]*sc-((p-o)@f)*-.25*sc)
        d.line([(W*i,H-22),(W*i+W,H-22)],fill=(170,175,185));head=pr(P[i,ix['Head']]+[0,.1,0]);d.ellipse([head[0]-11,head[1]-13,head[0]+11,head[1]+13],outline=(20,20,20),width=2)
        zz=lambda p:(p-o)@f
        for a_,b_ in sorted(BN,key=lambda b:zz(P[i,ix[b[1]]])):
            col=(200,40,30) if b_.endswith('_l') else (20,130,50) if b_.endswith('_r') else (30,30,30);d.line([pr(P[i,ix[a_]]),pr(P[i,ix[b_]])],fill=col,width=5 if 'spine' in b_ else 4)
        q=P[i,ix['Head']]+[0,.08,0];fw=qrot(Q[i,ix['Head']],[0,0,.18]);d.line([pr(q),pr(q+fw)],fill=(230,120,0),width=3)
        d.text((W*i+4,4),f'{times[i]:.2f}',fill=(0,0,0))
    d.text((4,H-14),label or c.name,fill=(0,0,0));return im
def stack(rows,out):
    w=max(r.width for r in rows);im=Image.new('RGB',(w,sum(r.height for r in rows)),(255,255,255));y=0
    for r in rows: im.paste(r,(0,y));y+=r.height
    im.save(out)
if __name__=='__main__':
    out=sys.argv[1];rows=[]
    for a in sys.argv[2:]:
        n,*o=a.split('@');c=load(n);t0,t1=(map(float,o[0].split('-')) if o and o[0] else (0,c.n/60-.02));k=int(o[1]) if len(o)>1 else 13;az=float(o[2]) if len(o)>2 else 35
        rows.append(draw(c,np.linspace(t0,t1,k),az))
    stack(rows,out)
