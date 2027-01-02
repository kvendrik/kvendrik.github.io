"""puts the men together: python men.py -> men_raw.glb pieces (see glb.py)"""
from mesh import *;import sys,time
lum3=np.array([.3,.59,.11])
import gloves2
import os,store,copy,bands
def load_(n):return pickle.load(open(W_+f'c_{n}.pkl','rb')) if os.path.exists(W_+f'c_{n}.pkl') else store.load(n)
W_=W if isinstance(W,str) else '/tmp/twb-extra/menwork/'
YG=lambda g:float(np.interp(0,[0,1],[0,0])) 
def toy(row):return float(warp(np.array([[0.,-row,0.]]))[0,1])
# ---- weights
def const(P,p):
    w=spine(np.array([p],float));return np.repeat(w,len(P),0)
def head_w(P):
    u=(P[:,1]-1.495)+.5*P[:,2];W=mix(spine(np.minimum(P,[9,1.50,9])),one(len(P),'neck_01'),sm((u+.045)/.06)*.8);return mix(W,one(len(P),'Head'),sm((u-.0)/.065))
def hood_w(P):
    y0,y1=toy(float(g2t_(224))),toy(float(g2t_(158)));t=sm((P[:,1]-y0)/(y1-y0));A=torso_w(P);A=mix(A,one(len(P),'neck_01'),sm(t*1.6)*.6);return mix(A,one(len(P),'Head'),sm(t*1.15-.10))
g2t_=lambda g:1300-(998-g)*K
def strap_w(P):
    W=torso_w(P*[1,1,1]);return W
def cowl_w(P):return mix(torso_w(P),one(len(P),'neck_01'),sm((P[:,1]-1.50)/.09)*.45)
def charts():
    T,A,A2,LR,LL,H=pickle.load(open(W_+'c_coat.pkl','rb')) if os.path.exists(W_+'c_coat.pkl') else [store.load(n) for n in store.COAT];C=dict(torso=T,armR=A,armL=A2,legR=LR,legL=LL,hood=H)
    for n in('knit','gogd','gogu','face','fleece','cowl','gaitD','gaitW','boot','rigA','rigB','belt','strapA','strapB','yoke','sternum','radio','scarf','scarfend','pack'):C[n]=load_(n)
    import fix;fix.fix(C)
    # chest rig B: only the upper part of the yoke, its straps are laid new (bands.py)
    # the two torn places at the back hem are the same on everybody: closed here, every man gets patches of his own (bands.patches)
    c=C['torso'];h_,w_=c.shape;l=c.C@lum3;y=c.y if np.ndim(c.y)==1 else None;bl=(c.C[...,2]-c.C[...,0]);m=np.zeros((h_,w_),np.uint8);rr=np.arange(h_)[:,None]/h_;cc=np.arange(w_)[None]/w_;k=(rr>.80)&(rr<.94)&(((cc>.09)&(cc<.18))|((cc>.82)&(cc<.90)));m[k&(bl>cv2.GaussianBlur(bl.astype(np.float32),(0,0),40)+.025)]=1;m=cv2.dilate(m,np.ones((15,15)));f=pyrfill(c.C*(1-m[...,None]),1.-m,True);src=np.roll(c.C,int(w_*.10),1);src=src-blur(src.astype(np.float32),12);g=cv2.GaussianBlur(m.astype(np.float32),(0,0),4)[...,None];c.C=np.clip(c.C*(1-g)+(f+src)*g,0,1).astype(np.float32);c.D=(c.D*(1-g[...,0])).astype(np.float32);print('  torn places closed:',int(m.sum()))
    c=C['cowl'];c.phi=np.minimum(c.phi*(8 if abs(c.phi).max()<2 else 1),(.045-warp(c.P)[...,2])*S0).astype(np.float32)   # the open front gets a collar of its own (bands.collar)
    c=C['belt'];Q=warp(c.P);c.phi=cv2.GaussianBlur(np.clip(c.phi*(8 if abs(c.phi).max()<2 else 1),-8,8).astype(np.float32),(0,0),3.5)-1.2;c.phi=np.minimum(c.phi,((Q[...,2]+.045)*S0)).astype(np.float32)   # the back half is a plain strap (bands.beltback)
    c=C['yokeB']=copy.copy(C['yoke']);c.phi=np.minimum(c.phi,(float(np.interp(-1.418,-YM[:,1],YM[:,0]))-c.y)[:,None]).astype(np.float32) if np.ndim(c.y)==1 else c.phi
    C['web']=bands.Web();C['webg']=bands.Web(seed=5,col=(.47,.465,.435));C['tab']=bands.Web(w=56,h=256,seed=8,col=(.60,.575,.51),cloth=True)
    for n in('strapA','strapB','sternum'):
        c=C[n];w=c.shape[1];x=np.arange(w)[None]*np.ones((c.shape[0],1));c.phi=np.minimum(x+.5,w-x-.5)-1.
    C['hood'].fine=3.
    for n in('gogd','gogu'):C[n].soft=3.;C[n].fine=1.
    C['face'].soft=6.;C['face'].fine=2.5;C['knit'].soft=6.;C['knit'].fine=2.
    # the folds of the pictures stand out more: they must show in the outline, not only in the light
    for n,k in dict(armR=.9,armL=.9,legR=.7,legL=.7,torso=.8,hood=.9,gaitD=.5,gaitW=.5,cowl=.4).items():c=C[n];g=blur if c.per else (lambda A,q:cv2.GaussianBlur(A,(0,0),q));D=c.D.astype(np.float32);c.D=D+k*(g(D,4.)-g(D,34.))
    for n in C:
        if not isinstance(C[n],bands.Web):field(C[n])
    return C
ROUGH=dict(torso=.90,armR=.90,armL=.90,legR=.92,legL=.92,hood=.88,cowl=.88,knit=.96,gaitD=.72,gaitW=.88,boot=.52,rigA=.80,rigB=.80,belt=.72,strapA=.80,strapB=.80,yoke=.82,sternum=.76,radio=.45,scarf=.97,scarfend=.97,pack=.70,face=.56,fleece=.98,gogd=.5,gogu=.5,yokeB=.82,web=.86,webg=.84,tab=.92)
def orm(n,c):
    l=(c.C@lum3).astype(np.float32);r=np.full(c.shape,ROUGH[n],np.float32)
    if hasattr(c,'lens'):r=r*(1-c.lens)+.09*c.lens
    if n=='rigB':r=np.where(l<.20,.42,r)   # magazines
    if n=='boot':r=np.clip(r+(l-.2)*.8,.4,.8)
    if n=='face':   # skin a little moist at nose and forehead, beard dull
        h=cv2.GaussianBlur(np.abs(l-cv2.GaussianBlur(l,(0,0),3)),(0,0),5);r=np.clip(.46+h*5,.44,.85)
    return np.stack([c.ao,cv2.GaussianBlur(r,(0,0),.8),np.zeros_like(r)],-1)
def brown(c,n,o):
    """Garrow's gloves: plain worn brown leather, seams dark, light where it rubs"""
    l=(c@lum3).astype(np.float32);m=np.median(l[l>.02]);r=np.random.default_rng(6);h=l.shape[0];fb=lambda s:sum(cv2.resize(r.normal(size=(int(h/s*2**i)+2,)*2).astype(np.float32),(h,h),interpolation=cv2.INTER_CUBIC)*.6**i for i in range(4));nx=(n[...,0]*2-1);ny=(n[...,1]*2-1);cu=cv2.GaussianBlur((np.gradient(nx,axis=1)-np.gradient(ny,axis=0)).astype(np.float32),(0,0),1.6);cu=cu/(np.abs(cu).std()*2.5+1e-6);a=fb(160);b=fb(26);t=np.clip(1+.55*np.clip(l/m-1,-.6,1.2)+.16*a+.12*b-.40*np.clip(cu,0,1.2)+.55*np.clip(-cu,0,1.2),.35,2.2)[...,None]
    q=np.array([.200,.152,.122],np.float32)*t**1.1;w=np.clip((t[...,0]-1.25)/.7,0,1)[...,None];q=q*(1-w*.55)+np.array([.40,.33,.27])*w*.55;oo=o.copy();oo[...,1]=np.clip(.58-.12*(t[...,0]-1)+.06*b,.34,.8);return np.clip(q,0,1).astype(np.float32),n,oo
def atlases(C):
    pickle.dump({k:C[k] for k in('hood','face','knit','torso')},open(W_+'hoodref.pkl','wb'))   # hood2.py and hood3.py cut the hood round these
    gt=np.load(W_+'glovetex.npz') if os.path.exists(W_+'glovetex.npz') else {k:v.astype(np.float32)/255 for k,v in np.load(store.H+'glovetex.npz').items()};gc=np.clip(gt['c'].astype(np.float32)*[.80,.79,.80],0,1);body=Atlas(2048);gear=Atlas(2048);head=Atlas(2048)
    put=lambda a,n,s:a.add(n,C[n].C,C[n].nm*.5+.5,orm(n,C[n]),s,C[n].per)
    for n,s in dict(torso=1.,armR=1,armL=1,legR=.92,legL=.92,cowl=.86).items():put(body,n,s)
    pic=lambda a,n,t,s:a.add(n,t['C'],t['nm']*.5+.5,t['orm'],s);newhood(0);newhood(1);pic(body,'hood3',HOOD['a']['tex'],.66)
    for n,s in dict(knit=.72,gaitD=.9,gaitW=.9,rigA=1.,rigB=1.,belt=.8,strapA=1,strapB=1,yoke=.55,sternum=1,radio=1.05,scarf=.85,scarfend=.95,pack=.75,gogd=1.35,web=1.,webg=1.,tab=1.).items():put(gear,n,s)
    gear.add('glove',gc,gt['n'],gt['o'],.5);bt=boots3.picture();gear.add('boot2',bt['C'],bt['nm'],bt['orm'],.56)
    put(head,'face',1.15);pic(head,'hood3G',HOOD['g']['tex'],1.);pic(head,'gog3',HOOD['g']['gog'],.75);put(head,'fleece',.8);gg=gloves2.picture();head.add('gloveG',gg['C'],gg['nm']*.5+.5,gg['orm'],.60);return dict(body=body.pack(),gear=gear.pack(),head=head.pack())
OF=dict(gloveG='head',hood3G='head',gog3='head',hood3='body',torso='body',armR='body',armL='body',legR='body',legL='body',hood='body',cowl='body',face='head',fleece='head')
KINDS=dict(   # hood up or down, chest gear, gaiters (D dark, W white), colour of the knitted mask, build in metres, turned over left to right
 guardHood=dict(hood=1,rig='A',gait='D'),
 guardHat=dict(hood=0,rig='B',belt=1,gait='W'),
 guardPack=dict(hood=1,rig='B',pack=1,gait='W',knit=(1.45,1.62,1.08)),
 guardScarf=dict(hood=0,rig='B',belt=1,scarf=1,radio=1,gait='D',knit=(1.35,1.50,1.0)),
 guardHoodB=dict(hood=1,rig='B',belt=1,gait='W',fat=.004,flip=1),
 guardHoodC=dict(hood=1,rig='A',scarf=1,radio=1,gait='W',knit=(1.35,1.50,1.0)),
 guardHoodD=dict(hood=1,rig='',belt=1,gait='D',fat=.018,flip=1),
 guardHoodE=dict(hood=1,rig='B',belt=1,radio=1,gait='D',fat=.0,knit=(1.5,1.55,1.5)),
 guardHoodF=dict(hood=1,rig='',scarf=1,gait='W',fat=.011),
 garrow=dict(hood=1,rig='A',gait='D',hero=1))
def pieces(C,kind,q):
    """list of (part, mesh). q: size of the net, 1 = guard, smaller = finer"""
    o=dict(belt=0,scarf=0,radio=0,pack=0,fat=0.,flip=0,knit=(1,1,1),hero=0);o.update(KINDS[kind]);garrow=o['hero'];hoodup=o['hood'];white=o['gait']=='W'
    s=lambda k:max(3,int(round(k*q)));O=[];add=lambda part,d,**k:(d.update(k),O.append((part,d)),d)[2];hero=bool(o['hero']);y2r=lambda c,y:int(np.abs(c.y-y).argmin())
    A=lambda n,*a,**k:add('body',cm(C[n],*a,name=n,**k),n=n)
    # the coat gives way under belts and panels
    dent=lambda B0:(.004*sm((B0[:,1]-toy(620))/.02)*sm((toy(395)-B0[:,1])/.02) if o['rig'] else 0)+(.010*np.exp(-((B0[:,1]-toy(float(g2t_(465))))/.036)**2) if o['belt'] else 0)+0*B0[:,1]
    t=A('torso',(s(19),s(20)),torso_w,lip=(.006,.045),shrink=dent,morph=('torso','sit'),sharp=6.)
    # inside the collar it is dark: there is the neck piece of the mask, no coat
    y=t['B0'][:,1];t['vc']=t['vc']*(1-.88*sm((y-toy(272)-.10*np.maximum(np.abs(t['B0'][:,0])-.055,0))/.012)*(t['B0'][:,2]>-.02))[:,None]
    A('armR',(s(15),s(17)),lambda P:arm_w(P,'r'),morph=('armR','elbowR'),sharp=5.,lip=(.012,.04),axis=J['lowerarm_r']-J['hand_r']);A('armL',(s(15),s(17)),lambda P:arm_w(P,'l'),morph=('armL','elbowL'),sharp=5.,lip=(.012,.04),axis=J['lowerarm_l']-J['hand_l'])
    seed=LOOK[kind]['seed'];[lumps(d,seed) for _,d in O if d['n'] in('torso','armR','armL')]
    T_=next(d for _,d in O if d['n']=='torso');[sew(d,T_,d['n'][-1].lower()) for _,d in O if d['n'] in('armR','armL')]
    under=lambda B0:.012*sm((B0[:,1]-toy(735))/.05)+(.030*sm((.468-B0[:,1])/.035) if white else 0)
    for n,sd in(('legR','r'),('legL','l')):c=C[n];A(n,(s(19),s(20)),lambda P,sd=sd:leg_w(P,sd),morph=(n,'knee'+n[-1]),sharp=5.5,lip=None if white else (.008,.03),rows=(y2r(c,640),y2r(c,1052) if white else c.shape[0]-1),shrink=under)
    hi=toy(1175) if white else toy(1226);bt=boot3(.72 if hero else .45);add('body',bt,n='boot');add('body',mirror(bt),n='boot')
    g=cm(C['gaitW'],(s(22),s(24)),lambda P:foot_w(P,'r'),name='gaitW',lip=(.004,.02),top=(.006,.03)) if white else cm(C['gaitD'],(s(20),s(22)),lambda P:foot_w(P,'r'),name='gaitD',lip=(.004,.02),shrink=lambda B0:.012*sm((B0[:,1]-toy(1092))/.008))
    lg=next(d for _,d in O if d['n']=='legR');g=gaits.shape(g,lg,white);add('body',g,n='gaiter');add('body',mirror(g),n='gaiter')
    for d in gaits.straps(g,lambda P:foot_w(P,'r'),white):add('body',d,n='gaiter');add('body',mirror(d),n='gaiter')
    for sd in 'rl':gl=gloves2.hero(sd) if hero else dict(LOWG(sd,1450));gl['vc']=np.ones_like(gl['P']);gl['B0']=gl['P'];gl['tex']='gloveG' if hero else 'glove';add('body',gl,n='glove'+sd)
    if hoodup:
        for d in newhood(hero):add('body',d,n=d['n'])
    if 0:
        r=C['hood'];h=cm(r,(s(22),s(22)),hood_w,name='hood',sharp=6.,shrink=lambda B0:.010*sm((toy(300)-B0[:,1])/.03)*(B0[:,2]<.02));weld(h,r,s(22));cap(h,r,s(22));add('body',h,n='hood');hr=np.unique(np.round(np.linspace(0,r.shape[0]-1,max(2,int(round((r.shape[0]-1)/s(22)))+1))).astype(int));y0,y1=y2r(r,g2t_(66)),y2r(r,g2t_(213));inr=[int(v) for v in hr if y0<=v<=y1];li=lining(r,(s(20),s(44)),hood_w,name='hood',rows=inr);add('body',tuck(li,h),n='lining');ce=ceiling(r,(s(26),s(44)),hood_w,name='hood',rows=[int(v) for v in hr if y2r(r,g2t_(36))<=v<=inr[0]]);weld(ce,r,s(44));add('body',tuck(ce,h),n='lining')
    if not hoodup:
        for d in bands.collar(cowl_w):add('body',d,n='cowl')
        add('body',cm(C['cowl'],(s(18),s(22)),cowl_w,cut=1,wall=.006,name='cowl'),n='cowl');add('body',lining(C['cowl'],(s(22),s(44)),cowl_w,name='cowl',rows=(6,y2r(C['cowl'],262)),off=.007,dark=.42),n='cowl')
    [lumps(d,seed) for _,d in O if d['n'] in('legR','legL')]
    m='mask' if garrow else 'body';k=cm(C['knit'],(s(24),s(28)),head_w,name='knit');cap(k,C['knit'],s(28),True)
    if hoodup:k['P'][:,0]*=.90;k['P'][:,2]=.045+(k['P'][:,2]-.045)*np.where(k['P'][:,2]<.045,.90,1.);k['P'][:,1]-=.006*sm((k['P'][:,1]-1.70)/.08)
    k['vc']=np.clip(k['vc']*np.array(o['knit'])*(.70 if max(o['knit'])>1 else 1.),0,1.0)
    # the neck piece goes on down into the coat
    lo=sm((1.545-k['B0'][:,1])/.05)[:,None];k['P']=k['P']+lo*np.array([0,-.012,.010]);k['P'][:,0]*=1+.10*lo[:,0]
    add(m,k,n='knit')
    add('gogglesDown' if garrow else 'body',cm(C['gogd'],(5,8) if hero else (s(9),s(14)),one_('Head'),cut=1,wall=.018,wdir=ahead,name='gogd'),n='gog')
    if not hoodup:add('body',band(C['knit'],s(28)),n='gog')
    if garrow:
        for n_,t_ in(('frame','gog3'),('lens','gog3'),('strap','gog3')):
            d={k:HOOD['g'][n_][k].copy() for k in('P','N','U','F','vc')};d['F']=d['F'].copy()
            if n_=='strap':d['U']=np.stack([.503+np.clip(d['U'][:,0],0,1)*.494,.525+d['U'][:,1]*.45],-1)
            d['B0']=d['P'].copy();d['W']=one(len(d['P']),'Head');d['tex']=t_;add('gogglesUp',d,n='gog3')
        f=cm(C["face"],(13,15),head_w,name='face');add('face',f,n='face');add('face',cm(C['fleece'],(s(20),s(24)),lambda P:head_w(P*[1,1,1]-[0,.05,0]),name='fleece'),n='fleece');add('face',lining(C['fleece'],(s(26),s(40)),lambda P:head_w(P-[0,.05,0]),name='fleece',rows=(0,y2r(C['fleece'],262)),off=.006,dark=.5),n='fleece')
    # gear
    hold=lambda y,z=.1:(lambda P:const(P,[0,y,z]));out=lambda d,e:d.update(P=d['P']+nrm(d['N'])*e)
    rig_w=lambda P:mix(hold(1.20)(P),torso_w(P),sm((.075-P[:,2])/.07))
    if o['rig']=='A':
        rg=add('body',bands.settle(bands.Body(O),cm(C['rigA'],(s(11),s(14)),rig_w,cut=1,wall=.012,wdir=radial,name='rigA')),n='rig');st=C['strapA'];sn='strapA'
        if garrow: # as in ref-target: a tall panel from the chest to the waist, two big pouches at its sides that stand out
            P=rg['P'];f=sm((P[:,2]-.02)/.06);y0,y1=np.percentile(P[f>.9][:,1],[1,99]);yc=y0*.45+y1*.55;print('rig',kind,y0,y1,np.percentile(P[f>.9][:,0],[1,99]));P[:,1]=yc+(P[:,1]-yc)*(1+.36*f);ax=np.abs(P[:,0]);po=np.clip(sm((ax-.095)/.02),0,1)*sm((.20-ax)/.03)*f*sm((P[:,1]-y0-.012)/.02)*sm((y1-.012-P[:,1])/.02);d_=P*[1,0,1]-[0,0,.02];P+=nrm(d_)*(.026*po+.006*f)[:,None]
    elif o['rig']=='B':add('body',cm(C['rigB'],(s(12),s(14)),rig_w,cut=1,wall=.014,wdir=radial,name='rigB'),n='rig');st=C['strapB'];sn='strapB';add('body',cm(C['sternum'],(s(24),11),torso_w,cut=1,wall=.005,name='sternum'),n='strap')
    else:st=None
    if o['belt']:
        for d in bands.beltback(bands.Body(O),torso_w):add('body',d,n='belt')
        b=cm(C['belt'],(s(12),s(20)),torso_w,cut=1,wall=.009,wdir=radial,name='belt');out(b,.009);bands.lift(bands.Body([x for x in O if x[1]['n']!='belt']),b);add('body',b,n='belt')
    if st is not None:x=cm(st,(s(18),s(17) if st.shape[1]>60 else 17),strap_w,cut=1,wall=.007,name=sn);add('body',x,n='strap');add('body',mirror(x),n='strap')
    if st is not None and not o['pack']:add('body',cm(C['yokeB' if o['rig']=='B' else 'yoke'],(s(14),s(14)),torso_w,cut=1,wall=.006,name='yoke'),n='strap')
    if o['pack']:
        import pack2
        for d in pack2.pack(cm(C['pack'],(s(24),s(28)),packw,name='pack'),C['pack'],s(28),cap,bands.Body(O),packw):add('body',d,n=d['n'])
    if o['scarf']:
        f=cm(C['scarf'],(s(16),s(22)),lambda P:mix(torso_w(P),one(len(P),'neck_01'),sm((P[:,1]-1.47)/.1)*.6),cut=1,wall=.010,name='scarf');out(f,.006 if hoodup else 0);add('body',f,n='scarf');add('body',cm(bands.scarfend(C['scarfend'],bands.Body(O)),(s(20),s(24)),lambda P:torso_w(np.c_[0*P[:,0],np.maximum(P[:,1],1.24),0*P[:,0]+.1]),cut=1,wall=.010,name='scarfend'),n='scarf')
    if o['radio']:r=cm(C['radio'],(s(16),s(16)),lambda P:const(P,[0,1.36,.1]),cut=1,wall=.026,name='radio');add('body',r,n='radio');top=r['P'][r['P'][:,1]>r['P'][:,1].max()-.012];a=np.array([top[:,0].min()*.35+top[:,0].max()*.65,top[:,1].max()-.012,top[:,2].mean()]);add('body',rod(a,a+[.010,.150,-.006],lambda P:const(P,[0,1.36,.1])),n='radio')
    if o['fat']:
        for p_,d in O:
            if d['n'] not in('gloveR','glover','glovel','boot','gog','face','fleece','knit','lining','hood'):y=d['P'][:,1];limb=d['n'][:3] in('arm','leg','gai');r=nrm(d['N']) if limb else nrm(d['P']*[1,0,1]-[0,0,.02]);d['P']=d['P']+r*(o['fat']*sm((y-.12)/.1)*sm((1.50-y)/.08))[:,None]*np.where(d['vc'][:,:1]<.2,0,1)
    for n,sd in(('armR','r'),('armL','l')):
        for d in bands.cuff(C[n],next(d for _,d in O if d['n']==n),sd,lambda P,sd=sd:arm_w(P,sd)):add('body',d,n='cuff')
    bd=bands.Body(O)
    if o['rig']=='B' and not o['pack']:
        for d in bands.backstraps(bd,None):add('body',d,n='strap')
        bd=bands.Body(O)
    if not hero:
        R,t=bands.slung(bd,**(dict(al=20,grip=(-.02,1.24)) if o['pack'] else {}))
        for d in bands.sling(bd,R,t,wk=(.15,.55)):add('sling',d,n='sling')
        SLUNG[kind]=(R,t,o['flip'])
    if o['rig']=='B' and o['belt']:B0=T_['B0'];T_['vc']=T_['vc']*(1-.55*np.exp(-((B0[:,1]-1.050)/.013)**2)*(B0[:,2]>.0))[:,None]
    for d in bands.patches(O,seed,0):add('body',d,n='patch')
    # flat and stiff things need fewer triangles
    O=[(p_,simple(d,int(len(d['F'])*(.72 if hero else .60)),.02,(.1,.1,.1,.3,.3)) if d['n'] in('rig','strap','belt') and len(d['F'])>300 else simple(d,int(len(d['F'])*(.55 if hero else .85)),.02,(.1,.1,.1,.4,.4)) if d['n']=='gog' and len(d['F'])>600 else d) for p_,d in O]
    if o['flip']:O=[(p_,{**mirror(d),'n':d['n'],'tex':d['tex']}) for p_,d in O]
    return O
TILT=(24,.012)
def sew(a,t,s):
    """sleeve runs into the coat at the shoulder: comes closer to it and takes over its direction, so the join is a seam and not an edge"""
    from scipy.spatial import cKDTree
    sg=1 if s=='l' else -1;P=a['P'];x=P[:,0]*sg;y=P[:,1];sh=J['upperarm_'+s];D,i=cKDTree(t['P']).query(P,k=4);w=1/(D+.004);w/=w.sum(1,keepdims=True);n=nrm((t['N'][i]*w[...,None]).sum(1));q=(t['P'][i]*w[...,None]).sum(1);sd=((P-q)*n).sum(1);k=sm((sh[0]*sg+.045-x)/.05)*sm((y-1.24)/.08);near=np.exp(-np.clip(sd,0,1)/.022)*k
    a['P']=P-n*(np.clip(sd,0,.05)*.62*near+.002*near)[:,None];g=np.exp(-np.abs(sd)/.016)*k*.85;a['N']=nrm(a['N']*(1-g[:,None])+n*g[:,None])

ahead=lambda P:np.array([0,0,1.])+0*P
radial=lambda P:nrm(P*[1,0,1]-[0,0,.02])
def weld(d,c,st):
    """closes the seam of the hood over the forehead and under the chin, where both edges meet"""
    n=max(3,int(round(c.shape[1]/st)))+1;a=len(d['P'])//n;i=np.arange(a)*n;j=i+n-1;k=np.linalg.norm(d['P'][i]-d['P'][j],axis=1)<.016;i,j=i[k],j[k]
    for q in('P','B0'):m=(d[q][i]+d[q][j])/2;d[q][i]=m;d[q][j]=m
    m=nrm(d['N'][i]+d['N'][j]);d['N'][i]=m;d['N'][j]=m;m=(d['W'][i]+d['W'][j])/2;d['W'][i]=m;d['W'][j]=m
def sit(d,h,tilt=TILT[0],y0=TILT[1],gap=.003):
    """raised goggles lie on the slope of the hood: leaned back, then pushed along their own axis until no cloth comes through"""
    from scipy.interpolate import LinearNDInterpolator as L
    a=np.radians(-tilt);R=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]);o=np.array([0,d['P'][:,1].min(),d['P'][:,2].mean()]);k=(h['P'][:,2]>.0);H=(h['P'][k]-o)@R;f=L(H[:,:2],H[:,2]);P=d['P']-o;P[:,1]+=y0;x=np.abs(P[:,0])
    z=f(P[:,:2]);z=np.where(np.isnan(z),-1,z);rim=.018;need=z+gap+rim-P[:,2];bins=np.linspace(0,x.max()+1e-6,9);b=np.array([need[(x>=bins[i]-.004)&(x<=bins[i+1]+.004)].max() for i in range(8)]);b[:]=np.minimum(b,np.percentile(need[need>-.5],80));xm=(bins[1:]+bins[:-1])/2;p=np.polyfit(xm,b,2);e=np.polyval(p,x)+max(0,np.percentile(b-np.polyval(p,xm),70));print('  goggles up: out by',e.min().round(3),e.max().round(3));P[:,2]+=e;d['P']=P@R.T+o;d['N']=d['N']@R.T
def rod(a,b,w,r=.0042):
    """antenna of the radio"""
    u=nrm(b-a);x=nrm(np.cross(u,[0,0,1.]));y=np.cross(u,x);n=8;th=np.arange(n+1)/n*2*np.pi;D=np.cos(th)[:,None]*x+np.sin(th)[:,None]*y;R=[(0,1.7),(.25,1.6),(.27,1.),(.97,.75),(1.,.35)];P=np.concatenate([a+(b-a)*t+D*r*k for t,k in R]);N=np.tile(D,(len(R),1));i=np.arange(len(P)).reshape(len(R),n+1);F=np.concatenate([np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)]);g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
    if (g*N[F[:,0]]).sum()<0:F=F[:,::-1]
    d=dict(P=P,N=N,U=np.tile([[.42,.80]],(len(P),1)),vc=np.full((len(P),3),.45),B0=P.copy(),F=F,tex='radio');d['W']=w(P);return d
def one_(b):return lambda P:one(len(P),b)
def ringrow(d,n,bottom=False):
    a=len(d['P'])//n;return np.arange(n)+(0 if not bottom else (a-1)*n)
def cap(d,c,st,per=False,bottom=False):
    """closes the first (or last) ring"""
    n=max(3,int(round(c.shape[1]/st)))+1;i=ringrow(d if 'n0' not in d else dict(P=d['P'][:d['n0']]),n,bottom);d.setdefault('n0',len(d['P']));m=len(d['P']);cen=d['P'][i].mean(0)
    for k in('P','N','U','vc','B0','W'):
        v=d[k][i].mean(0)
        if k=='N':v=np.array([0,-1. if bottom else 1.,0])
        if k=='U':v=np.array([.5,d[k][i][:,1].mean()])
        d[k]=np.r_[d[k],v[None]]
    f=np.c_[i[:-1],i[1:],np.full(n-1,m)]
    if not per:f=np.r_[f,[[i[-1],i[0],m]]]
    g=np.cross(d['P'][f[:,1]]-d['P'][f[:,0]],d['P'][f[:,2]]-d['P'][f[:,0]])[:,1].sum();f=f if (g<0)==bottom else f[:,::-1];d['F']=np.r_[d['F'],f]
def sole(d):
    """flat underside of the boot"""
    n=int(np.sum(np.abs(d['U'][:,1]-d['U'][-1,1])<1e-9));i=np.arange(len(d['P'])-n,len(d['P']));m=len(d['P']);h=n//2;f=[]
    for k in('P','N','U','vc','B0','W'):
        v=d[k][i]
        if k=='N':v=np.tile([0,-1.,0],(n,1))
        if k=='vc':v=v*.6
        d[k]=np.r_[d[k],v]
    for a in range(1,h):b=n-1-a;f+=[[a-1,a,b+1],[a,b,b+1]]
    f=np.array(f)+m;g=np.cross(d['P'][f[:,1]]-d['P'][f[:,0]],d['P'][f[:,2]]-d['P'][f[:,0]])[:,1].sum();d['F']=np.r_[d['F'],f if g<0 else f[:,::-1]]
def band(c,st):
    """elastic strap of the goggles round the hat"""
    h=c.shape[0];yg=998-(1300-c.y)/K;r=[int(np.abs(yg-v).argmin()) for v in(98,118)];d=cm(c,(max(4,(r[1]-r[0])//2),st),one_('Head'),rows=r,name='knit');d['P']=d['P']+d['N']*.004;d['vc']=np.full_like(d['vc'],.42);k=np.abs(d['P'][:,0])>.052;f=k[d['F']].all(1)|(d['P'][:,2]<.03)[d['F']].all(1);d['F']=d['F'][f];d['vc']=np.full_like(d['vc'],1.)*[.75,.78,.72];return tidy(d)
def hoodband(c,st):
    """the same strap laid over the hood"""
    y=lambda p:p[:,1];r=[int(np.abs(c.y-v).argmin()) for v in(38,112)];d=cm(c,(8,max(6,st//2)),one_('Head'),rows=r,name='hood');P=d['P'];t=(P[:,2]+.06)/.16;mid=toy(88)+.040*np.clip(t,0,1.2)**1.6;w=.0125-np.abs(P[:,1]-mid);side=np.minimum(.112-P[:,2],9);phi=np.minimum(w,side);d.pop('n0',0);tex=d.pop('tex');d,e=clip(d,phi);d=tidy(d);d['P']=d['P']+nrm(d['N'])*.0045;d['vc']=np.ones_like(d['vc'])*[.30,.31,.29];d['tex']=tex;return d
SLUNG={}
import hood3
HOOD={}
def newhood(hero):
    """the sewn hood of hood3.py: garrow's with the dent of the raised goggles (morph hoodFree = without them), the guards' one plain"""
    k='g' if hero else 'a'
    if k not in HOOD:HOOD[k]=hood3.garrow(0) if hero else hood3.guard(0)
    H=HOOD[k];O=[];tx='hood3G' if hero else 'hood3'
    for n in('hood','brim','lining'):
        d={q:H[n][q].copy() for q in('P','N','U','F','vc','B0')};d['W']=hood_w(d['B0']);d['tex']='fleece' if hero and n=='lining' else tx;d['n']='hood' if n!='lining' else 'lining'
        if hero:d['MP_hoodFree']=H[n]['Q'].copy();d['MN_hoodFree']=H[n]['QN'].copy()
        O.append(d)
    for c in H['cords']:d={q:c[q].copy() for q in('P','N','U','F','vc','B0')};d['W']=np.repeat(hood_w(d['P'][:1]),len(d['P']),0);d['tex']=tx;d['n']='cord';d['U'][:]=[.5,.5];O.append(d)
    return O
packw=lambda P:spine(np.c_[0*P[:,0],np.clip(1.215+(P[:,1]-1.215)*.8,1.03,1.42),0*P[:,0]])   # the soft load bends with the back
def tris(O):return sum(len(d['F']) for _,d in O)
from gloves import glove
GLOVE={s:glove(s) for s in 'rl'}
import boots3,gaits
def boot3(q):
    d=boots3.make(q);d['W']=foot_w(d['P'],'r');d['tex']='boot2';d['n']='boot';return d
LOWG=lambda s,n:(lambda g:simple(g,n,.03))(GLOVE[s])
def noise(P,f,seed=0):
    r=np.random.default_rng(seed);L=r.random((32,32,32));q=P*f+100;i=np.floor(q).astype(int);t=q-i;t=t*t*(3-2*t);o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):o=o+L[(i[:,0]+a)%32,(i[:,1]+b)%32,(i[:,2]+c)%32]*(t[:,0] if a else 1-t[:,0])*(t[:,1] if b else 1-t[:,1])*(t[:,2] if c else 1-t[:,2])
    return o
def crumple(d,f,way):
    """moves the cloth along its normals by f(places) and turns the normals with it"""
    P,N=d['P'],nrm(d['N']);h=f(P);e=.002;V=nrm(way(P));sg=np.where((N*V).sum(1)<-.2,-1.,1.)[:,None];g=np.stack([(f(P+np.eye(3)[k]*e)-h)/e for k in range(3)],1);g=g-N*(g*N).sum(1,keepdims=True);d['P']=P+V*h[:,None];d['N']=nrm(N-g*sg)
def lumps(d,seed):
    """large soft folds of a thick coat, other ones for every man: slack over the waist cord, a hem that waves, a hood that sags"""
    ridge=lambda n:1-np.abs(2*n-1)*1.6
    if d['n']=='torso':
        def f(P):
            y=P[:,1];th=np.arctan2(P[:,0],P[:,2]+.01);a=noise(P*[6,21,6],1.,seed);b=noise(P*[17,4,17],1.,seed+1);up=sm((y-1.035)/.02)*sm((1.44-y)/.08);low=sm((1.02-y)/.05);wa=np.exp(-((y-1.085)/.028)**2)-1.1*np.exp(-((y-1.040)/.016)**2)
            return up*(-.007*(1-ridge(a))*.6-.003)+.007*wa*(.6+.8*b)*sm((y-1.02)/.02)+low*(.011*(b-.5)+.005*np.cos(4*th+seed)+.004*(a-.5))*sm((.985-y)/.10)
    elif d['n'] in('hood','lining'):
        def f(P):y=P[:,1];a=noise(P*[9,17,9],1.,seed+2);b=noise(P*[5,8,5],1.,seed+3);k=sm((y-1.50)/.05)*(1-.7*sm((P[:,2]-.07)/.05));return k*(.010*(a-.5)+.012*(b-.5))
    elif d['n'][:3]=='arm':
        def f(P):y=P[:,1];a=noise(P*[11,24,11],1.,seed+4+ord(d['n'][3]));return .008*(a-.5)*sm((y-.97)/.05)*sm((1.42-y)/.06)
    elif d['n'][:3]=='leg':
        def f(P):y=P[:,1];a=noise(P*[9,20,9],1.,seed+6+ord(d['n'][3]));return .009*(a-.5)*sm((y-.44)/.06)*sm((.86-y)/.06)
    else:return
    ax=lambda a,b:(lambda P:(lambda u,q:q-u*(q@u)[:,None])(nrm(J[b]-J[a]),P-J[a]));s=d['n'][-1].lower()
    crumple(d,f,{'t':lambda P:P*[1,0,1]-[0,0,-.01],'h':lambda P:P-[0,1.64,-.01],'l':lambda P:P-[0,1.64,-.01]}[d['n'][0]] if d['n'] in('torso','hood','lining') else ax('upperarm_'+s,'hand_'+s) if d['n'][0]=='a' else ax('thigh_'+s,'foot_'+s))
LOOK=dict(guardHoodB=dict(seed=21,tint=(1,1,1.01),mud=.30,snow=.3),guardHoodC=dict(seed=33,tint=(.94,.92,.875),mud=.80,snow=.3),guardHoodD=dict(seed=47,tint=(.955,.965,.99),mud=.55,snow=.3),guardHoodE=dict(seed=58,tint=(.885,.86,.80),mud=.60,snow=.3),guardHoodF=dict(seed=64,tint=(.97,.95,.90),mud=.95,snow=.3),guardHood=dict(seed=1,tint=(1,1,1),mud=.35,snow=.3),garrow=dict(seed=1+0,tint=(1,1,1),mud=.35,snow=.3),guardHat=dict(seed=5,tint=(.93,.935,.95),mud=.55,snow=.2),guardPack=dict(seed=9,tint=(.985,.965,.93),mud=.45,snow=.5),guardScarf=dict(seed=13,tint=(.90,.885,.85),mud=.75,snow=.15))
def paint(O,kind):
    """per man: dirt from below, stains, shade where things lie on each other"""
    from embreex import rtcore_scene as rs;from embreex.mesh_construction import TriangleMesh
    L=LOOK[kind];arms=lambda d:d['n'] in('armR','armL') or d['n'].startswith('glove');rng=np.random.default_rng(3);nd=64;u=rng.random((nd,2));z=np.sqrt(1-u[:,0]);ph=2*np.pi*u[:,1];dirs=np.c_[np.sqrt(u[:,0])*np.cos(ph),np.sqrt(u[:,0])*np.sin(ph),z]
    def scene(sel):
        t=np.concatenate([d['P'][d['F']] for p,d in O if sel(p,d)]).astype(np.float32);s=rs.EmbreeScene();TriangleMesh(s,t);return s
    up=lambda p:p in('body','mask','gogglesDown');S={0:scene(lambda p,d:up(p) and not arms(d)),1:scene(lambda p,d:up(p) and arms(d))}
    if kind=='garrow':S[2]=scene(lambda p,d:p in('body','gogglesUp','face') and not arms(d))
    for p,d in O:
        P,N=d['P'],nrm(d['N']);a=np.where(np.abs(N[:,:1])>.8,[[0,1.,0]],[[1.,0,0]]);t=nrm(np.cross(N,a));b=np.cross(N,t);D=(t[:,None]*dirs[None,:,:1]+b[:,None]*dirs[None,:,1:2]+N[:,None]*dirs[None,:,2:]).reshape(-1,3).astype(np.float32);o=(P+N*.004)[:,None].repeat(nd,1).reshape(-1,3).astype(np.float32);sc=S[1 if arms(d) else 2 if p in('face','gogglesUp') else 0]
        h=sc.run(o,D,distance=np.full(len(o),.30,np.float32),query='DISTANCE') if 0 else sc.run(o,D,query='DISTANCE');occ=np.clip(1-h/.30,0,1)**.7;ao=1-occ.reshape(-1,nd).mean(1);k={'gog':.35,'gog3':.35,'cord':.3,'face':.45,'sling':.3}.get(d['n'],.65);v=d['vc']*(1-k*(1-np.clip(ao*1.12,0,1)))[:,None]
        if d['n'] in('torso','armR','armL','legR','legL','hood','cowl','gaiter','boot','patch','cuff') and not (d['n']=='gaiter' and d['tex']=='gaitD'):
            y=P[:,1];n1=noise(P,9,L['seed'])*.6+noise(P,23,L['seed']+1)*.4;n2=noise(P,5,L['seed']+2)*.6+noise(P,16,L['seed']+3)*.4;m=sm((.75-y)/.6)*sm((n1-.30)/.35)*L['mud'];st=sm((n2-.60)/.18)*.30*L['mud'];q=np.clip(m+st,0,1)[:,None]*.62;v=v*(1-q+q*np.array([.64,.575,.49]))
            v=v*np.array(L['tint'])*(1+.05*(noise(P,3,L['seed']+7)-.5))[:,None]
        if d['n'] in('rig','strap','belt'):v=v*np.array([.80,.80,.765])
        d['vc']=np.clip(v,.02,1.)
    return O
if __name__=='__main__':
    t0=time.time();C=charts();print('charts %.0fs'%(time.time()-t0));A=atlases(C);OUT={}
    if len(sys.argv)>1:OUT=pickle.load(open(W_+'men.pkl','rb'))[0]
    for kind in sys.argv[1].split(',') if len(sys.argv)>1 else KINDS:
        q=dict(garrow=.90,guardHood=1.06,guardHat=1.05,guardScarf=1.08,guardHoodB=1.06,guardHoodC=1.10,guardHoodE=1.04).get(kind,1.)
        O=pieces(C,kind,q);O=paint(O,kind);print(kind,tris(O),{n:sum(len(d['F']) for _,d in O if d['n']==n) for n in dict.fromkeys(d['n'] for _,d in O)})
        for p,d in O:d['at']=OF.get(d['tex'],'gear');d['UA']=A[d['at']].uv(d['tex'],d['U'])
        OUT[kind]=O
    pickle.dump((OUT,{k:a.img for k,a in A.items()}),open(W_+'men.pkl','wb'));pickle.dump(SLUNG,open(W_+'slung.pkl','wb'));print('%.0fs'%(time.time()-t0))
    for k,a in A.items():
        for n,i in zip(('c','n','o'),a.img):cv2.imwrite(W_+f'at_{k}_{n}.png',(np.clip(i,0,1)[...,::-1]*255+.5).astype(np.uint8))
