"""Step 7: the named hand poses, solved against shapes of the right size. usage: poses.py [name ...] -> work/poses.json (angles, shapes, wrist)"""
import sys,json,os;B=__file__.rsplit('/',1)[0];sys.path.insert(0,B)
import numpy as np,rig,solve as S
from solve import *
OUT=B.rsplit('/',1)[0]+'/work/poses.json'
REL=dict(index=[16,4,24,12],middle=[23,0,31,17],ring=[29,-3,38,21],pinky=[32,-7,42,25],thumb=[4,-4,4,8,12],cup=[2,5],wrist=[-8,4,0])
def P(**k): p={a:list(b) for a,b in REL.items()};p.update({a:list(b) for a,b in k.items()});return p
def pinch(H,p,r,axis,shape,fingers=('index','middle'),**kw):
    """object between the pads of the fingers and the thumb; fingers and object are solved together"""
    W=H.W(p);T=H.padpt('thumb',3,W);M=np.mean([H.padpt(f,3,W) for f in fingers],0);a=nrm(axis(W));c=(T+M)/2;f=shape(c,a);p,g=solve_joint(H,p,f,c,{**{k:['pad3'] for k in fingers},'thumb':['pad3']},verbose=True,**kw);return p,g,g.at(c),nrm(g.R@a)
def relaxed(H): return P(),None
def open_(H): return P(index=[6,5,14,8],middle=[8,1,17,9],ring=[11,-4,19,11],pinky=[13,-9,21,13],thumb=[-3,-6,2,7,11],cup=[1,3],wrist=[-6,2,0]),None
def fist(H):
    p=P(index=[74,2,96,48],middle=[80,0,100,52],ring=[84,-2,101,54],pinky=[86,-4,99,58],thumb=[22,8,20,38,34],cup=[5,12],wrist=[-10,2,0])
    # fingers stop at the palm, then the thumb lies over index and middle finger
    W=H.W(p);caps=[(c,RAD[f][k]) for f in ('index','middle') for k,c in enumerate(capsules(W,f))]
    f=union(*[cyl((a+b)/2,b-a,r,np.linalg.norm(b-a)/2+r*.6,rnd=r*.6) for ((a,b),r) in caps]);m=W[rig.BI['index2']];g=(W[rig.BI['index2']][:3,3]*.4+W[rig.BI['middle2']][:3,3]*.6)+m[:3,1]*.016-m[:3,2]*-.012
    p=solve(H,p,f,{'thumb':['pad3']},goal=dict(thumb=('pad3',g,.5)),others=False,sig=26);return p,None
CIG=.00393
def cigHold(H):
    p=P(index=[22,1,22,10],middle=[27,-1,26,13],ring=[64,-2,72,40],pinky=[68,-4,76,42],thumb=[7,-3,4,14,16],cup=[3,8],wrist=[4,4,0]);W=H.W(p);i,m=W[rig.BI['index3']],W[rig.BI['middle3']]
    c=.5*(i[:3,3]+i[:3,1]*.004+m[:3,3]+m[:3,1]*.002);a=nrm(nrm(i[:3,2]+m[:3,2])-1.15*nrm(i[:3,1]+m[:3,1])+.0*i[:3,0]);x=nrm(m[:3,3]-i[:3,3]);a=nrm(a-x*(a@x)*.8)
    f=cyl(c+a*.014,a,CIG,.036);p=solve(H,p,f,{'index':['any'],'middle':['any']},order=['index','middle'],sig=7,others=False);return p,f,dict(cig=(c,a))
def cigPinch(H):
    p=P(index=[43,0,50,20],middle=[43,-4,50,25],ring=[53,-3,58,32],pinky=[57,-6,62,36],thumb=[21,12,26,0,2],cup=[3,8],wrist=[-14,8,0])
    ax=lambda W:.95*W[rig.BI['thumb3']][:3,1]+.35*W[rig.BI['index3']][:3,1]-.25*W[rig.BI['index3']][:3,0]
    p,f,c,a=pinch(H,p,CIG,ax,lambda c,a:cyl(c+a*.013,a,CIG,.022),sigo=(8,8,8,6,6,6),sig=9);return p,f,dict(cig=(c+a*.012,a))
def tinHold(H):
    p=P(index=[15,6,17,9],middle=[14,0,20,10],ring=[12,-5,23,13],pinky=[9,-10,28,16],thumb=[-4,-12,-4,4,10],cup=[3,8],wrist=[-16,0,0])
    # flat underside rests on the palm and the finger bases; long side across the hand
    y=nrm([.10,1,-.16]);z=nrm([.05,.16,1]);mk=lambda t:box(rig.frame(np.array([.006,.112,-.0])-nrm(z)*(t+.011),y,z),(.088,.060,.022),.004);ix=np.concatenate([H.palm]+[H.seg[f,k] for f in FING for k in(1,2)]);t=seat(H,p,mk,None,ix,0,.06);f=mk(t)
    p=solve(H,p,f,{k:['any'] for k in FING},sig=7);p=solve(H,p,f,{'thumb':['any']},sig=18);return p,f,dict(tin=np.array(f.kind['M']))
def lighterR(H):
    # body 38 x 13 x 57 mm stands between the bent fingers and the ball of the thumb, thumb on the wheel
    p=P(index=[38,3,70,31],middle=[34,0,75,34],ring=[36,3,77,37],pinky=[52,-3,80,41],thumb=[0,2,6,14,20],cup=[3,8],wrist=[-6,6,0]);W=H.W(p)
    pts=np.mean([H.skin(H.pad[f,2],W).mean(0) for f in('index','middle','ring')],0);zf=nrm(sum(W[rig.BI[f+'2']][:3,2] for f in('index','middle','ring')));x_=np.array([-1.,0,0]);up=nrm(x_-zf*(x_@zf));M=rig.frame(pts-zf*.0085+up*.008,up,zf);f=box(M,(.038,.057,.013),.0028);top=M[:3,3]+up*.0345
    p,f=solve_joint(H,p,f,M[:3,3],{'index':['pad2'],'middle':['pad2'],'ring':['pad2']},starts=10,sigo=(12,12,12,14,14,14),verbose=True);M=np.array(f.kind['M']);up=M[:3,1];zf=M[:3,2];top=M[:3,3]+up*.0345
    g=union(f,cyl(top,M[:3,0],.0035,.003));p=solve(H,p,g,{'thumb':['pad3']},goal=dict(thumb=('pad3',top+up*.0036-zf*.002,.6)),sig=18);return p,g,dict(lighter=M)
def lighterL(H): return P(index=[33,1,28,13],middle=[36,0,31,15],ring=[40,0,34,18],pinky=[44,-1,38,22],thumb=[8,2,6,8,14],cup=[6,14],wrist=[-6,4,0]),None
def screwGrip(H):
    p=P(index=[4,3,10,5],middle=[4,0,12,6],ring=[5,-3,14,7],pinky=[6,-6,16,8],thumb=[12,-31,0,0,6],cup=[3,8],wrist=[-10,2,0]);a=nrm([1,.03,.05]);mk=lambda t:cyl(np.array([-.002,.093,-.0-t]),a,.0225,.10);t=seat(H,p,mk,None,np.concatenate([H.palm]+[H.seg[f,1] for f in FING]),lo=.0,hi=.09,sink=.0002);f=mk(t)
    p=wrap(H,p,f);p=solve(H,p,f,{k:['seg2','seg3'] for k in FING},sig=12);cc=np.array(f.kind['c']);import thumbs;p['thumb'],e=thumbs.search(H,p,f,cc-a*.047+np.array([0,-.002,-.0245]),nrm([.10,.9,-.10]),[-20,-38,-30,-12,-5],[34,-8,30,50,60]);print('   thumb',e);p=solve(H,p,f,{'thumb':[]},sig=5);return p,f,dict(cyl=(np.array(f.kind['c']),a))
def rifleGrip(H):
    # pistol grip 34 mm thick, 48 mm deep, raked 17 degrees; the receiver above it is a flat wall for the straight index finger. fw = towards the muzzle, le = to his left (away from the palm)
    b=np.radians(40);fw=np.array([0,np.cos(b),-np.sin(b)]);up=np.array([-1.,0,0]);le=np.array([0,-np.sin(b),-np.cos(b)]);r_=np.radians(-7);ax=nrm(-up*np.cos(r_)-fw*np.sin(r_));k0=rig.J['index'][0]
    p=P(index=[42,6,3,2],middle=[22,0,10,5],ring=[18,-2,12,6],pinky=[10,-4,14,7],thumb=[14,6,28,14,20],cup=[3,8],wrist=[-12,12,0])
    def mk(t): c=np.array([.016,k0[1],k0[2]])+le*.0325+fw*t;return union(*[cyl(c+fw*k,ax,.0170,.052,.004) for k in(-.0072,-.0024,.0024,.0072)])
    t=seat(H,p,mk,None,lo=-.08,hi=.05,sink=.0003);f=mk(t);p=wrap(H,p,f,('middle','ring','pinky'));p=solve(H,p,f,{k:['seg2','seg3'] for k in ('middle','ring','pinky')},sig=12)
    c=np.array([.016,k0[1],k0[2]])+le*.0325+fw*t;t_=np.radians(13);fw,up=fw*np.cos(t_)+up*np.sin(t_),up*np.cos(t_)-fw*np.sin(t_);wall=box(rig.frame(c+up*.068+fw*.120+le*.0055,fw,le),(.046,.20,.036),.003);f2=union(f,wall);p=solve(H,p,f2,{'index':['any']},sig=5,starts=1);p=solve(H,p,f2,{'thumb':['any']},goal=dict(thumb=('pad3',c+up*.024+le*.0172-fw*.002,.6)),sig=16);return p,f2,dict(grip=rig.frame(c,fw,le),fw=fw,up=up,axis=ax)
def foreGrip(H):
    p=P(index=[4,3,8,4],middle=[4,0,10,5],ring=[5,-3,12,6],pinky=[6,-6,14,7],thumb=[0,14,10,4,8],cup=[1,3],wrist=[-14,0,0]);a=nrm([1,-.62,0]);z=nrm([0,.06,1])
    mk=lambda t:box(rig.frame(np.array([0,.0830,0])-z*(t+.0275),np.cross(z,a),z),(.20,.055,.055),.010);t=seat(H,p,mk,None,lo=0,hi=.06,sink=.0002);f=mk(t);p=wrap(H,p,f);p=solve(H,p,f,{k:['seg3','seg2'] for k in FING},sig=12);yy=np.array(f.kind['M'])
    p=solve(H,p,f,{'thumb':['pad3']},sig=20,goal=dict(thumb=('pad3',yy[:3,3]-yy[:3,1]*.0275-yy[:3,0]*np.sign(yy[0,0])*.034+yy[:3,2]*.004,.12)));return p,f,dict(fore=yy)
def roundPinch(H):
    p=P(index=[38,2,38,16],middle=[41,-1,42,19],ring=[52,-3,56,30],pinky=[57,-6,62,35],thumb=[12,4,16,10,14],cup=[3,8],wrist=[-10,8,0]);ax=lambda W:-.60*W[rig.BI['index3']][:3,0]+.35*W[rig.BI['index3']][:3,1]+.60*W[rig.BI['thumb3']][:3,1]
    p,f,c,a=pinch(H,p,.007,ax,lambda c,a:union(cyl(c+a*.022,a,.007,.034),cyl(c+a*.072,a,.0045,.020)),sigo=(8,8,8,6,6,6),sig=9);return p,f,dict(round=(c+a*.022,a))      # the finger tips sit near the bottom of the case
def boltKnob(H):
    p=P(index=[40,2,82,30],middle=[58,0,80,38],ring=[64,-3,84,42],pinky=[68,-6,86,45],thumb=[4,4,8,16,18],cup=[3,8],wrist=[-10,4,0]);W=H.W(p);m=W[rig.BI['index2']];c=m[:3,3]+m[:3,1]*.012-nrm(m[:3,2]+.35*m[:3,1])*.0205;f=ball(c,.010)
    p,f=solve_joint(H,p,f,c,{'index':['seg2','seg1'],'thumb':['pad3']},sigo=(12,12,12,1,1,1),verbose=True);c=np.array(f.kind['c']);return p,f,dict(knob=(c,nrm(H.W(p)[rig.BI['index2']][:3,0])))
def wipe(H):
    p=P(index=[48,2,58,30],middle=[54,0,62,33],ring=[58,-3,66,36],pinky=[62,-6,70,40],thumb=[-4,-6,4,-6,-10],cup=[3,8],wrist=[-6,10,0]);W=H.W(p);m=W[rig.BI['thumb3']];q=H.padpt('thumb',3,W);n=nrm(-m[:3,2]);M=rig.frame(q+n*.0100,m[:3,1],-n);f=box(M,(.060,.060,.020),.001);p=solve(H,p,f,{'thumb':['pad3']},sig=6);return p,f,dict(glass=M)
ALL=dict(relaxed=(relaxed,'RL'),open=(open_,'RL'),fist=(fist,'RL'),cigHold=(cigHold,'R'),cigPinch=(cigPinch,'R'),tinHold=(tinHold,'L'),lighterCup=(lighterR,'R'),lighterCupL=(lighterL,'L'),screwGrip=(screwGrip,'L'),rifleGrip=(rifleGrip,'R'),foreGrip=(foreGrip,'L'),roundPinch=(roundPinch,'R'),boltKnob=(boltKnob,'R'),wipe=(wipe,'R'))
def tidy(H,p,f):
    """last pass: a finger that still sits more than 0.6 mm deep is solved once more on its own"""
    for _ in range(2):
        W=H.W(p);d={g:f(H.skin(H.own[g],W)).min()*1000 for g in F5}
        for g,v in d.items():
            if v<-.6:
                q=solve(H,p,f,{g:['any']},sig=8,starts=4);e=f(H.skin(H.own[g],H.W(q))).min()*1000
                if e>v: p=q
    return p
js=lambda o:o.tolist() if isinstance(o,np.ndarray) else {k:js(v) for k,v in o.items()} if isinstance(o,dict) else [js(v) for v in o] if isinstance(o,(list,tuple)) else float(o) if isinstance(o,np.floating) else o
if __name__=='__main__':
    D=json.load(open(OUT)) if os.path.exists(OUT) else {};HS={}
    for k in (sys.argv[1:] or ALL):
        fn,sides=ALL[k];s=sides[0];H=HS.setdefault(s,Hand(s));r=fn(H);p,f=r[0],r[1];p=tidy(H,p,f) if f else p;D[k]=dict(pose=js(p),sides=sides,shape=js(f.kind) if f else None,ref=js(r[2]) if len(r)>2 else {});print(k,{a:np.round(b,0).astype(int).tolist() for a,b in p.items()})
        if f: D[k]['near']=report(H,p,f,k)
    import fcntl;L=open(OUT+'.lock','w');fcntl.flock(L,2);O=json.load(open(OUT)) if os.path.exists(OUT) else {};O.update({k:D[k] for k in (sys.argv[1:] or ALL)});json.dump(O,open(OUT,'w'),indent=1)
