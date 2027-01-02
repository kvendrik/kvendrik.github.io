# the people of the next cable car on the skeleton of the men -> ../families.glb (figures), ../loads.glb (suitcase, bags). Needs tmp/skel.json (skel.py)
import sys; from lib import *; from heads import *
SK=json.load(open(OUT+'/tmp/skel.json')); IX={b['name']:i for i,b in enumerate(SK)}; X0=SK[0]['p'][0]; BP={b['name']:np.array(b['p'])-[X0,0,0] for b in SK}
JN=['pelvis','spine_01','spine_02','spine_03','neck_01','Head','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r']; J={n:i for i,n in enumerate(JN)}
MAP={'Pelvis':'pelvis','Spine':'spine_01','Spine1':'spine_02','Spine2':'spine_03','Neck':'neck_01','Head':'Head'}
for a,b in(('L','l'),('R','r')): MAP.update({f'{a} Clavicle':'clavicle_'+b,f'{a} UpperArm':'upperarm_'+b,f'{a} Forearm':'lowerarm_'+b,f'{a} Hand':'hand_'+b,f'{a} Thigh':'thigh_'+b,f'{a} Calf':'calf_'+b,f'{a} Foot':'foot_'+b,f'{a} Toe0':'ball_'+b})
CH={'Pelvis':'Spine','Spine':'Spine1','Spine1':'Spine2','Spine2':'Neck','Neck':'Head'}
for a in 'LR': CH.update({f'{a} Clavicle':f'{a} UpperArm',f'{a} UpperArm':f'{a} Forearm',f'{a} Forearm':f'{a} Hand',f'{a} Hand':f'{a} Finger2',f'{a} Thigh':f'{a} Calf',f'{a} Calf':f'{a} Foot',f'{a} Foot':f'{a} Toe0'})
TC={'spine_03':'neck_01'}; [TC.update({'hand_'+s:'middle_01_'+s}) for s in 'lr']
def to_bone(n):
    if n in MAP: return MAP[n]
    for a,b in(('L','l'),('R','r')):
        if n.startswith(f'{a} Finger'): return 'hand_'+b
        if n.startswith(f'{a} Toe'): return 'ball_'+b
    return 'Head'
def rotmin(a,b): a,b=unit(a),unit(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
class Atlas:
    def __init__(s,n=2048): s.n=n; s.a=np.full((n,n,3),.5,np.float32)
    def put(s,im,x,y,w,h): s.a[y:y+h,x:x+w]=np.asarray(Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).resize((w,h),Image.LANCZOS),np.float32)/255
    def uv(s,U,x,y,w,h): p=2.; return np.stack([(x+p+np.clip(U[:,0],0,1)*(w-2*p))/s.n,(y+p+np.clip(U[:,1],0,1)*(h-2*p))/s.n],-1)
AT=Atlas()
def gf(a,s,mode='wrap'):
    sy,sx=s if isinstance(s,tuple) else (s,s); h,w=a.shape; k=np.exp(-2*(np.pi*np.fft.fftfreq(h)*sy)**2)[:,None]*np.exp(-2*(np.pi*np.fft.rfftfreq(w)*sx)**2)[None]; return np.fft.irfft2(np.fft.rfft2(a)*k,s=(h,w))
srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.clip(x,1e-9,None)**(1/2.4)-.055); lin=lambda x:np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def nz(h,w,s,seed,sy=None): q=gf(np.random.default_rng(seed).standard_normal((h,w)),(sy or s,s),mode='wrap'); return q/q.std()
g3=lambda g:np.repeat(np.clip(srgb(np.clip(g,0,1)),0,1)[...,None],3,2)       # grey, linear, .5 = the plain colour of the cloth
NF,PH=7,(.4,1.9)
def fold(th,v): return .62*np.cos(th*NF+PH[0]+.5*v)+.38*np.cos(th*11+PH[1]-1.1*v)
# ---- cloth pictures: skirt of a coat with its opening and buttons, knitting, plaid blanket, headscarf, wool, leather
H,W=512,1024; v,u=np.mgrid[0:H,0:W]; th=(u+.5)/W*2*np.pi; vv=v/H; F=fold(th,vv); g=.5*(1+.30*F*sm(0,.5,vv))*(1+.05*nz(H,W,2,1)+.05*nz(H,W,24,2)+.05*nz(H,W,60,11)*sm(.1,.3,vv))*(1-.18*sm(.97,1,vv)); d=np.abs(((u/W-.018+.5)%1)-.5)*W; g*=1-.55*np.exp(-(d/3.5)**2); 
for y in(.13,.27,.41,.55): g=np.where((((u-0.045*W)/7)**2+((v-y*H)/9)**2)<1,.16,g)
for x in(.17,.83): m=(np.abs(u/W-x)<.05)&(np.abs(vv-.43)<.028); g=np.where(m,g*.90,g); g*=1-.35*np.exp(-((vv-.404)/.005)**2)*(np.abs(u/W-x)<.05)
AT.put(g3(g),0,1280,1024,512)
v,u=np.mgrid[0:512,0:512]; g=.5*(1+.34*np.cos(u*2*np.pi/16)*(1+.3*np.cos(v*2*np.pi/9+np.floor(u/16)*2)))*(1+.08*nz(512,512,18,3)); AT.put(g3(g),1024,1280,512,512)
a=lambda x,p,w:(np.abs(((x/p)%1)-.5)<w).astype(float); g=.5*(.62+.36*a(u,128,.22)+.36*a(v,128,.22)+.35*a(u+64,128,.03)+.35*a(v+64,128,.03))*(1+.10*nz(512,512,3,4)+.08*nz(512,512,30,5)); AT.put(g3(g),1536,1280,512,512)
v,u=np.mgrid[0:256,0:512]; dot=np.hypot(((u+16*((v//32)%2))%32)-16,(v%32)-16); g=np.where(dot<5,1.,.42)*(1+.10*nz(256,512,20,6)); AT.put(g3(g),0,1792,512,256); AT.put(g3(.5*(1+.10*nz(256,512,2,7)+.10*nz(256,512,22,8))),512,1792,512,256); AT.put(g3(.5*(1+.16*nz(256,512,5,9)+.16*nz(256,512,40,10))),1024,1792,512,256)
R_={'coat':(0,1280,1024,512),'knit':(1024,1280,512,512),'plaid':(1536,1280,512,512),'dots':(0,1792,512,256),'wool':(512,1792,512,256),'leather':(1024,1792,512,256)}
ID=dict(skin=0,coat=1,legs=2,shoes=3,hat=4,scarf=5,wrap=6,glove=7)
def dress(m,where,part,W=None,ao=1.,su=1.,sv=1.):
    m['UV']=AT.uv(m['UV']*[su,sv],*R_[where]); m['pid']=np.full(len(m['P']),ID[part]); m['ao']=np.broadcast_to(ao,len(m['P'])).copy(); m['wt']=W; m['keys']={}; return m
def rigid(m,b): w=np.zeros((len(m['P']),22)); w[:,J[b]]=1; return w
def joinw(L): o=join(L); o['pid']=np.concatenate([m['pid'] for m in L]); o['ao']=np.concatenate([m['ao'] for m in L]); w=np.concatenate([m['wt'] for m in L]); i=np.argsort(-w,1)[:,:4]; q=np.take_along_axis(w,i,1); o['J']=i; o['W']=q/q.sum(1,keepdims=True); r=np.round(o['W']*255); r[:,0]+=255-r.sum(1); o['W']=r/255; o['C']=np.stack([o['pid']*30,np.clip(o['ao'],0,1)*255,0*o['pid'],0*o['pid']+255],-1); return o
def torsoW(y,x,skirt=1.,knee=.60):
    "weights of the skirt of a coat: waist, hips, then more and more the leg on that side"
    w=np.zeros((len(y),22)); a=sm(1.16,1.00,y); leg=sm(.97,knee,y)*.80*skirt; s=sm(-.09,.09,x); low=sm(.56,.40,y)*.35; w[:,J['spine_01']]=1-a; w[:,J['pelvis']]=a*(1-leg); 
    for n,q in(('l',s),('r',1-s)): w[:,J['thigh_'+n]]=a*leg*q*(1-low); w[:,J['calf_'+n]]=a*leg*q*low
    return w
def skirt(P,hem,flare,seed,nu=28,nv=9,top=1.13,off=.016):
    t=P[(np.abs(P[:,0])<.24)&(P[:,1]>.80)&(P[:,1]<1.15)]; q=lambda lo,hi:t[(t[:,1]>lo)&(t[:,1]<hi)]; wa,hi=q(1.02,1.14),q(.84,.98); ys=np.linspace(top,hem,nv); th=np.linspace(0,2*np.pi,nu+1); X=[]
    zc=(wa[:,2].max()+wa[:,2].min())/2; dim=lambda s:(np.percentile(np.abs(s[:,0]),97),(s[:,2].max()-s[:,2].min())/2); (ax,az),(bx,bz)=dim(wa),dim(hi); bx=min(max(bx,ax),.215)
    for y in ys:
        k=sm(top,.90,y); d=np.clip((.90-y)/.5,0,2); rx=ax+(bx-ax)*k+off+flare*d; rz=az+(max(bz,az)-az)*k+off+flare*d*1.05; v=(top-y)/(top-hem); f=1+.055*fold(th,v)*sm(.15,.9,v); X.append(np.stack([rx*np.sin(th)*f,0*th+y,zc+rz*np.cos(th)*f],-1))
    v_,u_=np.meshgrid(np.linspace(0,1,nv),th/(2*np.pi),indexing='ij'); m=grid(np.array(X),np.stack([u_,v_],-1),True); m=outward(m,np.array([0,.8,zc])) if 0 else m; return dress(m,'coat','coat',torsoW(m['P'][:,1],m['P'][:,0]))
def near(q,Q,wq,k=12):
    "weights of the clothes round a point: what lies on them moves with them"
    o=np.zeros((len(q),22))
    for a in range(0,len(q),64):
        d=((q[a:a+64,None]-Q[None])**2).sum(-1); i=np.argpartition(d,k,1)[:,:k]; f=1/(np.take_along_axis(d,i,1)+1e-4); o[a:a+64]=(wq[i]*f[...,None]).sum(1)/f.sum(1,keepdims=True)
    return o
def shell(P,w,sel,hem,flare,seed,loose=.97,nu=26,top=1.315):
    """one coat in one piece from under the arms to the hem: above it dips into the clothes, so that no edge is seen, then it lies on the body, from the hips it falls free"""
    Q=P[sel]; wq=w[sel].copy(); ar=[J[k] for k in('upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r')]; wq[:,ar]=0; wq/=np.maximum(wq.sum(1,keepdims=True),1e-6)
    ys=np.r_[[top,top-.035,top-.085,1.17,1.11,1.05,.985,.92],np.linspace(.85,hem,max(2,int(np.ceil((.85-hem)/.085))+1))]; th=np.linspace(0,2*np.pi,nu+1)[:-1]; R=[]; Z=[]
    for y in ys:
        t=Q[np.abs(Q[:,1]-max(y,.93))<.045]; zc=(np.percentile(t[:,2],98)+np.percentile(t[:,2],2))/2; a=np.arctan2(t[:,0],t[:,2]-zc); q=np.hypot(t[:,0],t[:,2]-zc); row=[]
        for x in th: g=np.abs((a-x+np.pi)%(2*np.pi)-np.pi)<.34; row.append(np.percentile(q[g],93) if g.sum()>1 else np.nan)
        row=np.array(row); n=np.isnan(row); row[n]=np.interp(np.nonzero(n)[0],np.nonzero(~n)[0],row[~n],period=nu); R.append(row); Z.append(zc)
    R=np.array(R); Z=np.array(Z); G_=lambda a:(np.roll(a,1,1)+2*a+np.roll(a,-1,1))/4; R=G_(G_(R)); R=np.minimum(R,1.5*np.median(R,1,keepdims=True))
    c,h=R[3],np.maximum(R[7],R[3]*.96); k=np.clip((1.17-ys)/.25,0,1)[:,None]; R=np.where(ys[:,None]<1.17,np.maximum(R,(c*(1-k)+h*k)*(1-(1-loose)*np.sin(np.pi*k))),R); R[8:]=np.maximum(R[7],h)*1.0
    off=np.interp(-ys,[-top,-(top-.035),-(top-.085),-1.17],[-.020,-.007,.004,.011]); d=np.clip((.90-ys)/.5,0,2); v=(ys[0]-ys)/(ys[0]-hem); X=[]; t1=np.r_[th,2*np.pi]
    for i,y in enumerate(ys):
        rr=np.r_[R[i],R[i][0]]+off[i]+flare*d[i]; f=1+.060*fold(t1,v[i])*sm(.98,.62,y); z0=np.interp(-min(y,9),-ys,Z); X.append(np.stack([rr*np.sin(t1)*f,0*t1+y,z0+rr*np.cos(t1)*f],-1))
    v_,u_=np.meshgrid(v,t1/(2*np.pi),indexing='ij'); m=check(grid(np.array(X),np.stack([u_,v_],-1),True),np.array([0,.8,Z[5]])); y=m['P'][:,1]; a=sm(.90,1.04,y)[:,None]; low=torsoW(np.minimum(y,.99),m['P'][:,0],1.1,.60 if hem<.65 else .78); m=dress(m,'coat','coat',near(m['P'],Q,wq)*a+low*(1-a)); return m,(ys,R+off[:,None],Z)
def belt(fit,w,P,sel,y=1.065,hi=.021,nu=26):
    ys,R,Z=fit; t=np.linspace(0,2*np.pi,nu+1); at=lambda y:np.array([np.interp(-y,-ys,R[:,j]) for j in range(nu)]); X=[]
    for yy,o in((y+hi,.001),(y+hi*.9,.009),(y-hi*.9,.009),(y-hi,.001)): r_=at(yy)+o; r_=np.r_[r_,r_[0]]; X.append(np.stack([r_*np.sin(t),0*t+yy,np.interp(-yy,-ys,Z)+r_*np.cos(t)],-1))
    v_,u_=np.meshgrid(np.linspace(0,1,4),t/(2*np.pi),indexing='ij'); m=check(grid(np.array(X),np.stack([u_,v_],-1),True),np.array([0,y,Z[5]])); Q=P[sel]; wq=w[sel].copy(); return dress(m,'leather','coat',near(m['P'],Q,wq),ao=.62,sv=.2)
def check(m,c):                                                        # which way round? the outside must look away from the axis
    f=np.cross(m['P'][m['I'][:,1]]-m['P'][m['I'][:,0]],m['P'][m['I'][:,2]]-m['P'][m['I'][:,0]]); q=m['P'][m['I']].mean(1)-c; q[:,1]=0; 
    if (f*q).sum()<0: m['I']=m['I'][:,::-1]; m['N']=-m['N']
    return m
def lining(P,w,isb,bd,T,hands,feet,legs,nu=10,low=1.02):
    '''plain cloth just under the clothes, so that no gap between two patches shows the snow behind'''
    L=[]; arms=w[:,[J[k] for k in('upperarm_l','lowerarm_l','upperarm_r','lowerarm_r')]].sum(1)
    def pipe(cs,axs,sel,k,part,wf,ao=.50,hw=.05,top=9.,pc=35,own=False):
        th=np.linspace(0,2*np.pi,nu+1); R=[]
        for c in cs:
            a=axs; e1=unit(np.cross(a,[0,0,1.])); e2=np.cross(a,e1); q=P[sel]-c; h=np.abs(q@a)<hw; q=q[h]; row=[]
            for t in th:
                d=np.cos(t)*e1+np.sin(t)*e2; u=q@d; v=q-np.outer(u,d)-np.outer(q@a,a); g=(u>0)&(np.linalg.norm(v,axis=1)<.35*np.maximum(u,.03)+.012); row.append(c+d*(np.percentile(u[g],pc)*k if g.sum()>1 else np.nan))
            row=np.array(row); bad=np.isnan(row[:,0]); rr=np.linalg.norm(row-c,axis=1); m_=np.nanmedian(rr) if (~bad).any() else .05; m_=min(m_,top); rr=np.minimum(np.where(bad,m_,np.clip(rr,.6*m_,1.35*m_)),top); R.append(c+(np.cos(th)[:,None]*e1+np.sin(th)[:,None]*e2)*rr[:,None])
        R=np.array(R); v_,u_=np.meshgrid(np.linspace(0,.5,len(cs)),th/(2*np.pi),indexing='ij'); q=grid(R,np.stack([u_,v_],-1),True); mid=np.array(cs).mean(0); f=q['P']-mid; f=f-np.outer(f@axs,axs)
        if (q['N']*f).sum()<0: q['I']=q['I'][:,::-1]; q['N']=-q['N']
        L.append(dress(q,'wool',part,wf(q['P']) if own else near(q['P'],P[sel],w[sel],16),ao=ao,su=.3,sv=.3))
    def chest(q): t=sm(1.16,1.36,q[:,1]); o=torsoW(q[:,1],q[:,0])*(1-t)[:,None]; o[:,J['spine_03']]+=t; return o
    tor=isb&(arms<.35)&(hands<.1); ys=np.linspace(low,1.47,6); cz=P[tor&(np.abs(P[:,1]-1.2)<.1)][:,2]; cz=(cz.min()+cz.max())/2
    pipe([np.array([0,y,cz]) for y in ys],np.array([0,1.,0]),tor,.80,'coat',chest,ao=.85)
    for sd in 'lr':
        a,b=BP['upperarm_'+sd],BP['lowerarm_'+sd]; ax=unit(b-a); sel=isb&(np.sign(P[:,0])==np.sign(a[0]))&(np.abs(P[:,0])>.09)
        def wa(q,a=a,ax=ax,sd=sd): t=sm(-.07,.05,(q-a)@ax); o=np.zeros((len(q),22)); o[:,J['upperarm_'+sd]]=t; o[:,J['clavicle_'+sd]]=(1-t)*.7; o[:,J['spine_03']]=(1-t)*.3; return o
        pipe([a+ax*t for t in(-.07,-.04,-.01,.02,.06,.11)],ax,sel&((P-a)@ax>-.02),.985,'coat',wa,ao=.90,top=.078,pc=62,own=True)
        a,b=BP['calf_'+sd],BP['foot_'+sd]; ax=unit(b-a); ln=np.linalg.norm(b-a); sel=isb&(np.sign(P[:,0])==np.sign(a[0]))&(P[:,1]<a[1]+.05)&(P[:,2]<b[2]+.10)
        def wl(q,b=b,sd=sd): t=sm(.03,-.02,q[:,1]-b[1]); o=np.zeros((len(q),22)); o[:,J['foot_'+sd]]=t; o[:,J['calf_'+sd]]=1-t; return o
        pipe([a+ax*ln*t for t in(.35,.6,.8,.95,1.12)],ax,sel,.94,'legs',wl,ao=.55)
    return L
def person(slot,name,ratio=.30,head=1.,puff=.018,hem=.52,flare=.055,hat=None,scarf=True,wrap=None,seed=1,slim=1.,gloves=True,loose=.97,girt=False,plain=1.):
    f=Fig(name); o=f.o; o.shape_key_clear(); bpy.context.view_layer.objects.active=o; md=o.modifiers.new('d','DECIMATE'); md.ratio=ratio; o.modifiers.move(len(o.modifiers)-1,0); bpy.ops.object.modifier_apply({'object':o},modifier='d') if False else None
    with bpy.context.temp_override(object=o,active_object=o,selected_objects=[o]): bpy.ops.object.modifier_apply(modifier='d')
    m=o.data; m.calc_loop_triangles(); P=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',P); Mw=np.array(o.matrix_world); P=G(P.reshape(-1,3)@Mw[:3,:3].T+Mw[:3,3]); T=np.array([t.vertices[:] for t in m.loop_triangles]); L=np.array([t.loops[:] for t in m.loop_triangles]); U=np.empty(len(m.loops)*2); m.uv_layers[0].data.foreach_get('uv',U); U=U.reshape(-1,2)[L]; U[...,1]=1-U[...,1]; mt=np.array([t.material_index for t in m.loop_triangles])
    if abs(P[:,1].max()-f.P[:,1].max())>.05: print('!! place',name,P[:,1].max(),f.P[:,1].max())
    w=np.zeros((len(P),22)); g=[v.name[6:] for v in o.vertex_groups]
    for v in m.vertices:
        for q in v.groups: w[v.index,J[to_bone(g[q.group])]]+=q.weight
    w/=np.maximum(w.sum(1,keepdims=True),1e-6)
    # ---- from his own rest pose to that of the men
    s=BP['Head'][1]/f.B['Head'][1]; Q=np.zeros_like(P); HX=None
    for b,t in MAP.items():
        a=f.B[b]; at=BP[t].copy(); R=np.eye(3); k=1.
        if b in CH: c=f.B[CH[b]]; tc=TC.get(t) or MAP.get(CH[b]); d0=c-a; d1=BP[tc]-BP[t]; R=rotmin(d0,d1) if not t.startswith(('spine','pelvis','neck')) else np.eye(3); k=np.linalg.norm(d1)/np.linalg.norm(d0)/s; k=np.clip(k,.7,1.5); ax=unit(d1)
        S_=head*s if b=='Head' else s; q=(P-a)@R.T*S_
        if b in CH and not b.endswith('Hand'): q=q+np.outer(q@ax,ax)*(k-1)
        if b=='Head': HX=lambda p,a=a,S_=S_,at=at:(p-a)*S_+at
        Q+=w[:,[J[t]]]*(q+at)
    P=Q; P[:,0]*=1.; hands=w[:,J['hand_l']]+w[:,J['hand_r']]; feet=w[:,[J['foot_l'],J['ball_l'],J['foot_r'],J['ball_r']]].sum(1); legs=w[:,[J['thigh_l'],J['calf_l'],J['thigh_r'],J['calf_r']]].sum(1)
    P[:,1]-=min(0,np.percentile(P[feet>.5][:,1],1)-0) if (feet>.5).any() else 0
    im=f.img; hd=[k for k,n in enumerate(f.mats) if 'head' in n][0]; bd=[k for k,n in enumerate(f.mats) if 'body' in n][0]; body=np.unique(T[mt==bd]); isb=np.zeros(len(P),bool); isb[body]=True
    # winter coat: the clothes above the waist get thicker and smoother
    wk=np.unique(np.round(P*1500).astype(int),axis=0,return_inverse=True)[1].ravel(); N=vnorm(P,T); N_=np.zeros((wk.max()+1,3)); np.add.at(N_,wk,N); N=unit(N_[wk]+1e-9)      # the avatar's clothes are single patches: patches that touch move together
    up=isb&(hands<.35)&(feet<.3); nb=[[] for _ in P]; thick=puff*np.where(legs>.6,.45,1.)*sm(.6,.1,hands); P2=P+N*(thick*up)[:,None]
    E=np.concatenate([T[mt==bd][:,[0,1]],T[mt==bd][:,[1,2]],T[mt==bd][:,[2,0]]])
    for _ in range(2):
        a=np.zeros_like(P2); n=np.zeros(len(P2)); np.add.at(a,wk[E[:,0]],P2[E[:,1]]); np.add.at(n,wk[E[:,0]],1); a=a[wk]; n=n[wk]; mv=up&(n>0); P2[mv]=P2[mv]*.65+a[mv]/n[mv][:,None]*.35
    P=P2
    # ---- pictures: the face in colour, the clothes as grey folds
    X,Y=(slot%4)*512,(slot//4)*512; hxy=(slot*256,1024); c=[x for x in im if x.startswith(f.mats[bd]) and 'color' in x][0]; hc=[x for x in im if x.startswith(f.mats[hd]) and 'color' in x][0]; a=np.asarray(Image.fromarray((np.clip(im[c][...,:3],0,1)*255).astype(np.uint8)).resize((512,512),Image.LANCZOS),float)/255
    l=lin(a)@[.3,.6,.1]; g=.5*np.clip((l+.02)/(gf(l,9)+.02),.35,1.8)*np.clip((gf(l,2.5)+.03)/(gf(l,40)+.03),.6,1.35)*(1+.05*nz(512,512,1.,slot+20)); g=.5+(g-.5)*plain; AT.put(g3(np.clip(g,0,.70)),X,Y,512,512); AT.put(im[hc][...,:3],*hxy,256,256)
    L=[]; arms=w[:,[J[k] for k in('upperarm_l','lowerarm_l','upperarm_r','lowerarm_r')]].sum(1); tor=isb&(arms<.35)&(hands<.1)&(feet<.3); cov=tor&(P[:,1]<1.19)&(P[:,1]>hem+.09); coat,fit=shell(P,w,tor,hem,flare,seed,loose); T_=T; keep=~cov[T].all(1); 
    for sd in 'lr':     # legs get thinner under the coat: a knee that comes forward must not look through it
        q=isb&(w[:,[J['thigh_'+sd],J['calf_'+sd]]].sum(1)>.5)&(P[:,1]>hem-.10); a,b=BP['thigh_'+sd],BP['calf_'+sd]; c_=BP['foot_'+sd]; y_=P[q,1]; ax_=np.where((y_>b[1])[:,None],b+(a-b)*((y_-b[1])/(a[1]-b[1]))[:,None],c_+(b-c_)*((y_-c_[1])/(b[1]-c_[1]))[:,None]); f_=1-.40*sm(hem-.08,hem+.05,y_); P[q,0]=ax_[:,0]+(P[q,0]-ax_[:,0])*f_; P[q,2]=ax_[:,2]+(P[q,2]-ax_[:,2])*f_
    q=tor&(P[:,1]<1.25)&(P[:,1]>.80); f_=1-.08*sm(1.27,1.17,P[q,1]); P[q,0]*=f_; P[q,2]=(P[q,2]-fit[2][3])*f_+fit[2][3]
    for k,box in((bd,(X,Y,512,512)),(hd,(*hxy,256,256))):
        t=np.nonzero((mt==k)&keep)[0]; 
        if hat and k==hd: pass
        cn=np.c_[T[t].ravel(),np.round(U[t].reshape(-1,2)*4096)].astype(int); q,i=np.unique(cn,axis=0,return_inverse=True); i=i.ravel(); ff=np.zeros(len(q),int); ff[i]=np.arange(len(i)); vi=q[:,0]; mm=dict(P=P[vi],N=vnorm(P,T)[vi],UV=AT.uv(U[t].reshape(-1,2)[ff],*box),I=i.reshape(-1,3),keys={},wt=w[vi])
        pid=np.where(hands[vi]>.5,ID['glove'],np.where(feet[vi]>.5,ID['shoes'],np.where((legs[vi]>.5)|(P[vi][:,1]<.88),ID['legs'],ID['coat']))) if k==bd else np.zeros(len(vi),int); mm['pid']=pid; y=mm['P'][:,1]; mm['ao']=np.where(pid==ID['legs'],1-.45*sm(.45,.75,y),1.)*(1-.35*sm(.14,.02,np.abs(mm['P'][:,0]))*(pid==ID['legs'])); L.append(mm)
    ax=np.array([0,.8,-.02]); 
    L.append(coat)
    if girt: L.append(belt(fit,w,P,tor))
    L+=lining(P,w,isb,bd,T[mt==bd],hands,feet,legs,low=1.16)
    eye=HX((f.B['LEye']+f.B['REye'])/2); c=eye+np.array([0,.022,-.075])*head*s; ht=mt!=9
    if hat=='kerchief': hs,ch=headscarf(P,T,c,nu=24,nv=10,seed=seed); hs=outward(hs,c); kn=knot(ch+np.array([0,-.014,.004]),seed); q=join([hs,kn]); L.append(dress(q,'dots','hat',rigid(q,'Head'),su=.5))
    elif hat: kw=dict(beanie=dict(front=.52,back=-.18),pom=dict(front=.50,back=-.30,pom=.034),flat=dict(front=.46,back=.12,rib=0,fold=False,thick=.016),fur=dict(front=.55,back=-.42,rib=0,thick=.026,tall=.96))[hat]; q=outward(cap(P,T,c,nu=26,nv=9,**kw),c); L.append(dress(q,'knit' if hat in('beanie','pom') else 'wool','hat',rigid(q,'Head'),su=.5,sv=1.2))
    if hat:             # hair is pressed flat under the hat, so that it does not look through
        q=L[1]['P']-c; e=q[:,1]/np.maximum(np.linalg.norm(q,axis=1),1e-6); q=q*(1-.085*sm(.34,.62,e))[:,None]; L[1]['P']=q+c
    if hat=='flat':     # the peak
        t=np.linspace(-1,1,9); z=np.linspace(0,1,4); r=np.array([[c+np.array([np.sin(x*1.05)*(.105+.0*k)*head*s*1.0,.052-.020*k-.012*x*x,np.cos(x*1.05)*.108*head*s+.055*k*(1-x*x*.8)]) for x in t] for k in z]); q=grid(r); q=join([q,flip(grid(r-np.array([0,.006,0])))]); L.append(dress(q,'wool','hat',rigid(q,'Head')))
    if scarf: nk=(BP['neck_01']+BP['Head'])/2+np.array([0,-.018,.018]); q=outward(neckscarf(nk,rx=.074,rz=.080,h=.075,thick=.028,seed=seed,nu=18,nv=7,tail=scarf!='short'),nk); ww=np.zeros((len(q['P']),22)); a=sm(1.50,1.60,q['P'][:,1])*.5; ww[:,J['neck_01']]=a; ww[:,J['spine_03']]=1-a; L.append(dress(q,'knit','scarf',ww,su=.33))
    if wrap:            # a blanket round the shoulders, arms inside
        nu,nv=26,9; th=np.linspace(0,2*np.pi,nu+1); y=np.linspace(1.535,wrap,nv); X_=[]
        for i,yy in enumerate(y): k=i/(nv-1); a=sm(0,.28,k); rx=.10+.185*a+.05*k; rz=.095+.085*a+.075*k; f_=1+.05*fold(th,k)*sm(.1,.9,k); X_.append(np.stack([rx*np.sin(th)*f_,yy-.02*np.cos(th)*(1-a)-.03*np.cos(th*2+1)*k,-.015+rz*np.cos(th)*f_],-1))
        v_,u_=np.meshgrid(np.linspace(0,1,nv),th/(2*np.pi),indexing='ij'); q=check(grid(np.array(X_),np.stack([u_,v_],-1),True),ax); yy=q['P'][:,1]; ww=np.zeros((len(yy),22)); lo=sm(1.35,1.0,yy); hi=1-lo; ww[:,J['spine_03']]=hi; ww[:,J['pelvis']]=lo*(1-.4*sm(.9,.5,yy)); s_=sm(-.1,.1,q['P'][:,0]); ww[:,J['thigh_l']]=lo*.4*sm(.9,.5,yy)*s_; ww[:,J['thigh_r']]=lo*.4*sm(.9,.5,yy)*(1-s_); L.append(dress(q,'plaid','wrap',ww,ao=1-.25*sm(1.35,1.53,yy)))
    m=joinw(L); print(name,slot,'triangles',len(m['I']),'points',len(m['P']),'height',m['P'][:,1].max().round(3),'width',np.abs(m['P'][:,0]).max().round(3)); return m
KINDS=[('p1','male-adult-03',dict(hem=.50,hat='flat',seed=1)),('p2','female-adult-09',dict(hem=.42,hat='kerchief',seed=2,flare=.075,loose=.86,girt=True)),('p3','male-child-01',dict(hem=.60,hat='pom',seed=3,head=1.16,ratio=.30,scarf='short',plain=.3)),('p4','female-adult-15',dict(hem=.20,hat='kerchief',seed=4,flare=.05,wrap=.78,scarf=None)),
       ('p5','female-child-01',dict(hem=.52,hat='kerchief',seed=5,head=1.16,ratio=.30,flare=.085)),('p6','delivery-male-01',dict(hem=.70,hat='beanie',seed=6,flare=.05,plain=.35)),('p7','male-adult-14',dict(hem=.46,hat='fur',seed=7,wrap=None)),('p8','female-adult-14',dict(hem=.36,hat='beanie',seed=8,flare=.08,loose=.87,girt=True))]
out=Glb(); MESH=[]; tot=0
for i,(n,src,kw) in enumerate(KINDS): MESH.append((n,person(i,src,**kw)))
Image.fromarray((np.clip(AT.a,0,1)*255).astype(np.uint8)).save(OUT+'/tmp/atlas.png'); mt=out.material('cloth',out.tex(Image.fromarray((np.clip(AT.a,0,1)*255).astype(np.uint8)),q=84),rough=.92)
for n,m in MESH:
    ids={}; me=out.mesh('body',[(m,mt)])
    for b in ['root']+JN:
        k=SK[IX[b]]; ids[b]=out.node(b,root=False,translation=k['t'],rotation=k['r'])
    out.J['nodes'][ids['root']]['translation']=[0,0,0]
    for b in JN:
        u=SK[SK[IX[b]]['up']]['name']; out.J['nodes'][ids[u if u in ids else 'root']].setdefault('children',[]).append(ids[b])
    IB=[]
    for b in JN: M=np.array(SK[IX[b]]['W']); M[0,3]-=X0; IB.append(np.linalg.inv(M).T.ravel())
    out.J.setdefault('skins',[]).append(dict(joints=[ids[b] for b in JN],skeleton=ids['root'],inverseBindMatrices=out.acc(np.array(IB,np.float32),'MAT4',5126)))
    b=out.node(n+'_body',root=False,mesh=me,skin=len(out.J['skins'])-1); out.node('guard'+n,children=[ids['root'],b])
import os; NAME=os.environ.get('NAME','families'); out.save(OUT+f'/{NAME}.glb')
# ---- what they carry: hangs from its handle at 0
L=Glb(); mt=L.material('load',L.tex(Image.fromarray((np.clip(AT.a[1792:2048,512:1536],0,1)*255).astype(np.uint8)),q=84),rough=.8)
def box(w,h,d,y,r=.02,n=3):
    a=[]; 
    for s in(1,-1):
        for (e1,e2,e3,A,B,C) in((np.array([1,0,0]),np.array([0,1,0]),np.array([0,0,1]),w,h,d),(np.array([0,0,1]),np.array([0,1,0]),np.array([-1,0,0]),d,h,w),(np.array([1,0,0]),np.array([0,0,-1]),np.array([0,1,0]),w,d,h)):
            t=np.linspace(-1,1,n+1); X=np.array([[s*e1*u*(A/2)+e2*v*(B/2)+s*e3*C/2 for u in t] for v in t]); c=X.reshape(-1,3); k=np.abs(c)/np.array([w,h,d])*2; X=X*(1-.035*((k>.99).sum(1)>1).reshape(n+1,n+1,1)); a.append(grid(X+np.array([0,y,0]),np.stack(np.meshgrid(np.linspace(.55,.95,n+1),np.linspace(.05,.95,n+1)),-1)))
    m=join(a); f=np.cross(m['P'][m['I'][:,1]]-m['P'][m['I'][:,0]],m['P'][m['I'][:,2]]-m['P'][m['I'][:,0]]); q=m['P'][m['I']].mean(1)-[0,y,0]; b=(f*q).sum(1)<0; m['I'][b]=m['I'][b][:,::-1]; m['N']=vnorm(m['P'],m['I']); return m
def tube(P,r,n=6,uv=(.6,.5)): P=np.array(P,float); t=unit(np.gradient(P,axis=0)); a=np.cross(t,[0,0,1.]); a=np.where(np.linalg.norm(a,axis=1,keepdims=True)<.1,[1,0,0],a); a=unit(a); b=np.cross(t,a); th=np.linspace(0,2*np.pi,n+1); X=np.array([p+r*(np.cos(th)[:,None]*x+np.sin(th)[:,None]*y) for p,x,y in zip(P,a,b)]); m=grid(X,None,True); m['UV']=m['UV']*[.05,.05]+uv; return m
def sack(rx,ry,rz,y,seed,n=16):
    r=np.random.default_rng(seed); ph=r.uniform(0,6.28,5); th=np.linspace(0,2*np.pi,n+1); v=np.linspace(0,1,9); X=[]
    for k in v: q=np.sin(np.pi*np.clip(k*.93+.05,0,1))**.62; f=1+.07*np.sin(th*3+ph[0]+k*4)+.05*np.sin(th*7+ph[1]); X.append(np.stack([rx*q*f*np.sin(th),0*th+y+ry*(1-2*k),rz*q*f*np.cos(th)],-1))
    m=grid(np.array(X),np.stack(np.meshgrid(np.linspace(.02,.45,n+1),np.linspace(.05,.95,9)),-1),True); f=np.cross(m['P'][m['I'][:,1]]-m['P'][m['I'][:,0]],m['P'][m['I'][:,2]]-m['P'][m['I'][:,0]]); q=m['P'][m['I']].mean(1)-[0,y,0]
    if (f*q).sum()<0: m['I']=m['I'][:,::-1]; m['N']=-m['N']
    return m
hn=[[ -.075,-.062,0],[-.065,-.015,0],[0,0,0],[.065,-.015,0],[.075,-.062,0]]
case=[box(.56,.38,.17,-.25),tube(hn,.011)]+[tube([[x,-.055,.088],[x,-.25,.089],[x,-.445,.088]],.009) for x in(-.17,.17)]; cm=[1.,.35,.45,.45]
bag=[sack(.21,.17,.12,-.40,1),tube([[-.12,-.26,0],[-.06,-.10,.01],[0,0,0],[.06,-.10,-.01],[.12,-.26,0]],.010)]; bm=[1.,.5]
sak=[sack(.17,.24,.15,-.30,2),tube([[0,-.07,0],[0,-.03,.012],[0,.02,0]],.035)]; roll=[sack(.13,.30,.13,0,3)]
for n,ms,k in(('loadCase',case,cm),('loadBag',bag,bm),('loadSack',sak,[1,.8]),('loadRoll',roll,[1])):
    m=join(ms); c=np.concatenate([np.full(len(q['P']),x) for q,x in zip(ms,k)]); m['C']=np.stack([c*255]*3+[c*0+255],-1); m['keys']={}; L.node(n,mesh=L.mesh(n,[(m,mt)])); print(n,len(m['I']))
L.save(OUT+'/loads.glb')
