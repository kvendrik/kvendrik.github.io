"""Things that tie the radio to the snow of the ledge: the coiled cord on its way to his right and behind him, a small bank of pushed snow at both places where the radio stands, crumbs of snow on the radio.
Everything is made in the world of the scene (glTF metres, snow.npz = real heights and places read out of the running scene) and hangs under `roll`, the one object that never moves.
The cord is skinned to a chain of pairs of bones: `cord_radioNN` (children of radio) and `cord_snowNN` (children of roll). So its plug end follows the radio, its far end stays where it lies, and the coil between them stretches."""
from lib import *
import roll as R_
from radio import SINK
Z=np.load(__file__.rsplit('/',1)[0]+'/snow.npz'); ROLL,R1,R2=Z['ROLL'],Z['R1'],Z['R2']; GL=lambda v:np.stack([v[...,0],-v[...,2],v[...,1]],-1)      # glTF -> Blender axes (the writer turns them back)
def height(x,z):
    """height of the snow (glTF world)"""
    x=np.asarray(x,float); z=np.asarray(z,float); h=blur(np.pad(Z['wide'].astype(F),8,'edge'),.7)[8:-8,8:-8]; u=np.clip((x+1.3)/.02,0,h.shape[1]-1.001); v=np.clip((z+1.5)/.02,0,h.shape[0]-1.001); i=u.astype(int); j=v.astype(int); u=u-i; v=v-j; return (h[j,i]*(1-u)+h[j,i+1]*u)*(1-v)+(h[j+1,i]*(1-u)+h[j+1,i+1]*u)*v
def fine(k,x,z):
    c=Z['c%d'%(k+1)]; h=Z['r%d'%(k+1)]; u=np.clip((x-c[0]+.2)/.005,0,79.99); v=np.clip((z-c[1]+.2)/.005,0,79.99); i=u.astype(int); j=v.astype(int); u=u-i; v=v-j; return (h[j,i]*(1-u)+h[j,i+1]*u)*(1-v)+(h[j+1,i]*(1-u)+h[j+1,i+1]*u)*v
def lump(r,fine=0):
    """one crumb of snow, unit size: an octahedron cut once more and roughened"""
    o=np.array([(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)],float); t=[(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)]; V=list(o); M={}; T=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in M: q=V[a]+V[b]; V.append(q/np.linalg.norm(q)); M[k]=len(V)-1
        return M[k]
    for a,b,c in t: d,e,f=mid(a,b),mid(b,c),mid(c,a); T+=[(a,d,f),(d,b,e),(f,e,c),(d,e,f)]
    if fine:
        t=T; M={}; T=[]; g_=r.uniform(.72,1.2,(len(V),1)); V=[v*w for v,w in zip(V,g_)]
        def mid(a,b):
            k=(min(a,b),max(a,b))
            if k not in M: q=(V[a]+V[b])*.5; V.append(q*r.uniform(.98,1.16)); M[k]=len(V)-1
            return M[k]
        for a,b,c in t: d,e,f=mid(a,b),mid(b,c),mid(c,a); T+=[(a,d,f),(d,b,e),(f,e,c),(d,e,f)]
        return np.array(V)*r.uniform(.75,1.2,3),np.array(T)
    V=np.array(V)*r.uniform(.62,1.25,(len(V),1)); return V*r.uniform(.75,1.2,3),np.array(T)
def crumbs(P,S,seed,up=.5,sink=.35,squash=.72,fine=0):
    """crumbs at points P (n,3 mm, Blender axes) with sizes S (mm)"""
    r=np.random.default_rng(seed); Vs=[];Ts=[];k=0
    for p,s in zip(P,S): v,t=lump(r,fine); v=v*s*np.array([1,1,squash]); v=v@rot('z',r.uniform(0,6.3)).T; v[:,2]+=s*squash*(1-2*sink); Vs.append(v+p); Ts.append(t+k); k+=len(v)
    m=Mesh(np.concatenate(Vs)*mm,np.concatenate(Ts)); m.normals(1e-9); n=m.n*(1-up)+np.array([0,0,1.])*up; m.n=(n/np.linalg.norm(n,axis=1,keepdims=True)).astype(F); m.uv=(m.v[:,:2]*8).astype(F); return m
def bits(g): return g.material('snow_bits',None,(.80,.845,.90),rough=.85)
def shade(g): return g.material('snow_shade',None,(.055,.085,.15),rough=1.,alpha=dict(alphaMode='BLEND'))
def bank(g,k,root):
    """the radio has been pushed into the snow: a hollow with a raised, broken rim, darker where it meets the plastic"""
    M=[R1,R2][k]; n=64; ph=np.linspace(0,2*np.pi,n+1); r=np.random.default_rng(20+k); wob=lambda ks,s:sum(s/(1+q*.12)*np.sin(q*ph+r.uniform(0,6.28))*r.uniform(.5,1.2) for q in ks)
    c,s=np.cos(ph),np.sin(ph); a,b,e=29.8,19.6,5.; rad=(np.abs(c/a)**e+np.abs(s/b)**e)**(-1/e); base=np.stack([rad*c,0*c-61.+6.,rad*s-1.0],1)     # foot of the body in its own axes (glTF, mm), front is +z
    nn=np.stack([np.sign(c)*np.abs(c/a)**(e-1)/a,0*c,np.sign(s)*np.abs(s/b)**(e-1)/b],1); nn/=np.linalg.norm(nn,axis=1,keepdims=True); W=(base*mm)@M[:3,:3].T+M[:3,3]; Nw=nn@M[:3,:3].T; Nw[:,1]=0; Nw/=np.linalg.norm(Nw,axis=1,keepdims=True)
    big=wob(range(1,8),.5); small=wob(range(9,44,2),.5); hi=np.clip(1+.45*big+.25*small,.35,1.8); wd=np.clip(1+.35*wob(range(2,14),.6),.6,1.6); of=[-99,-6,-1.2,2.2,5.,8.5,13,19,27,38,50.]; H=[1.2,1.4,3.,4.2,8.,10.5,9.4,6.4,3.2,1.0,-.8]; Al=[1,1,1,1,1,1,.95,.72,.40,.13,0]; Sh=([.60,.52,.44,.55,.80,.92,.96,.97,.97,.97,.97],[.62,.54,.46,.60,.84,.93,.96,.97,.97,.97,.97])[k]; H=[h*(.80,.78)[k] for h in H]; mid=W.mean(0); V=[];C_=[];U=[]
    for j,(o,h) in enumerate(zip(of,H)):
        oo=o*(wd if o>4 else 1)*mm; p=W+Nw*np.reshape(oo,(-1,1)) if j else mid+(W-mid)*.04; y=fine(k,p[:,0],p[:,2]); f2=R_.samp2(fbm(256,512,12,1.,830+k),p[:,0]*1e3*3,p[:,2]*1e3*3); q=y+(h*(hi if j>1 else 1)+f2*((.7,.35)[k] if 2<j<10 else .2))*mm; V.append(np.stack([p[:,0],q,p[:,2]],1)); sh=np.full(n+1,Sh[j]); C_.append(np.stack([sh**1.15,sh**1.05,sh**.9,np.full(n+1,Al[j])],1)); U.append(np.stack([p[:,0]*10,p[:,2]*10],1))
    I=np.linalg.inv(ROLL); V=np.array(V).reshape(-1,3)@I[:3,:3].T+I[:3,3]; m=Mesh(GL(V),grid(n,len(of)-1),np.array(U).reshape(-1,2)); m.normals(1e-6); 
    if m.n[:,2].mean()<0: m.t=m.t[:,::-1].copy(); m.normals(1e-6)
    m.c=np.array(C_).reshape(-1,4)
    P=[];S=[]
    for i in range((62,56)[k]): j=r.integers(n); o=abs(r.normal())*12+2.5; p=W[j]+Nw[j]*o*mm+r.normal(0,2.,3)*mm*[1,0,1]; y=fine(k,p[None,0],p[None,2])[0]+np.interp(o,of[1:],H[1:])*hi[j]*mm; P.append([p[0],y,p[2]]); S.append(min(5.,1.75*r.lognormal(0,.5)))
    P=np.array(P)@I[:3,:3].T+I[:3,3]; cr=crumbs(GL(P)*1e3,S,40+k,up=.70,sink=.45); g.node('snow_radio%d'%(k+1),g.mesh('snow_radio%d'%(k+1),[(m,R_.loose(g)),(cr,bits(g))]),parent=root)
def on_radio(g,node):
    """crumbs and small drifts on the top, the knobs, the ledges of the front and the plug; body axes in mm: x right, front -y, z up from the underside"""
    r=np.random.default_rng(60); P=[];S=[]
    def put(x,y,z,s): P.append((x,y,z)); S.append(s)
    for cx,cy,sp,n in ((-6,6,5,26),(12.5,10,3.5,20),(-24,8,3,14),(13,2,2.5,9),(26,-6,2,7),(-8,-9,4,9)):
        for i in range(n):
            x,y=cx+r.normal()*sp,cy+r.normal()*sp*.7
            if abs(x)<26 and -13<y<14 and np.hypot(x+17,y)>9.6 and np.hypot(x-4.5,y-1)>8 and np.hypot(x-21,y-1)>8 and np.hypot(x+5.3,y+10.6)>3.4: put(x,y,121.4,min(3.,1.05*r.lognormal(0,.5)))
    for cx,cy,z,rr,n in ((4.5,1,137.2,4.4,16),(21,1,133.9,4.4,13)):
        for i in range(n): a=r.uniform(0,6.28); q=rr*r.random()**.6; put(cx+q*np.cos(a)+.6,cy+q*np.sin(a)+.5,z-.2,min(2.4,1.*r.lognormal(0,.45)))
    for z,w,cx,sp,n in ((103-6.4,43,16,4,3),(103-18.8,45.5,-3,7,5),(103-25.,45.5,-17,4,6),(103-31.2,45.5,-18,5,14)):       # lower lips of the speaker slots: blown in from the left, not one like the other
        for i in range(n): x=np.clip(r.normal(cx,sp),-w/2+1,w/2-1); put(x,-17.8-.5*r.random(),z-1.75+(.9*r.random() if n>9 else 0),min(1.7,.62*r.lognormal(0,.5)))
    for i in range(16): put(-23+abs(r.normal())*5,-18.6,66.5+abs(r.normal())*3,min(1.9,.7*r.lognormal(0,.5)))
    for z in (41.5,33.6,25.7,17.8,9.9):
        for x in (-14.4,0,14.4):
            for i in range(3):
                if r.random()<.0: put(x+r.uniform(-5.5,5.5),-19.4,z+2.9,min(1.4,.6*r.lognormal(0,.4)))
    for i in range(26): put(r.uniform(-25,25),-19.2,12+r.uniform(2,16)*r.random()**1.6,min(2.2,.9*r.lognormal(0,.5)))
    for i in range(12): put(r.uniform(31,40),r.uniform(-6,4),94.3,min(1.8,.8*r.lognormal(0,.4)))
    for i in range(3): put(r.uniform(-24,24),r.uniform(-18.6,-16.6),109.9,min(1.6,.7*r.lognormal(0,.4)))
    m=crumbs(np.array(P)-[0,0,61.+SINK],S,61,up=.45,sink=.30); g.node('radio_snow',g.mesh('radio_snow',[(m,bits(g))]),parent=node)
# the course of the cord at the first place of the radio: (x, height over the snow, z), metres, glTF world. Plug, down to the snow, between his legs towards him, under his right thigh, away behind him
WAY=[(.080,-.572),(.086,-.530),(.090,-.480),(.102,-.420),(.130,-.362),(.170,-.308),(.214,-.250),(.252,-.180),(.276,-.090),(.286,.020),(.292,.150),(.308,.300),(.335,.480),(.36,.66)]
def cord(g,radio,root):
    lo=lambda x,y,z:(np.array([x,y,z])*mm)@R1[:3,:3].T+R1[:3,3]; Xp,Zp=43.7,46.0-61.-SINK     # lower strain relief of the plug
    r0,rw=5.9,1.82; lay=.0068; TAIL=.44; y=lambda x,z,h=lay:float(height(x,z))+h
    lead=[lo(Xp-1.2,Zp+2.2,3),lo(Xp+1.4,Zp-3,3.4),lo(Xp+5.,Zp-10,5.),lo(Xp+10,Zp-17,9)]; a=lead[-1]; w0=np.array([WAY[0][0],y(*WAY[0]),WAY[0][1]]); mid=a*.45+w0*.55; mid[1]=max(y(mid[0],mid[2],.0085),mid[1]-.004); lead2=[a,mid,w0]
    way=[w0]+[np.array([x,y(x,z),z]) for x,z in WAY[1:]]; ax=smooth_path(way,700); ax[:,1]=height(ax[:,0],ax[:,2])+lay+.0012*np.sin(np.arange(700)/23.); LA=np.r_[0,np.cumsum(np.linalg.norm(np.diff(ax,axis=0),axis=1))]
    pitch=lambda q:(.00376+.00014*np.sin(q*31+.6))*(1+2.2*np.exp(-q/.0065)+2.2*np.exp(-(TAIL-q)/.0065)); tl=np.linspace(0,TAIL,6000); ph=np.r_[0,np.cumsum(1/pitch(tl[:-1])*np.diff(tl))]*2*np.pi; n=int(ph[-1]/(2*np.pi)*8.5); pq=np.linspace(0,ph[-1],n); L=np.interp(pq,ph,tl); A=np.stack([np.interp(L,LA,ax[:,i]) for i in range(3)],1)
    T=np.gradient(A,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); nn=np.cross(T,[0,1.,0]); nn/=np.linalg.norm(nn,axis=1,keepdims=True); bb=np.cross(T,nn); rr=np.random.default_rng(2); wob=np.interp(L,np.linspace(0,LA[-1],60),rr.uniform(-.035,.035,60)); k=.10+.90*sm(0,1,np.minimum(1,np.minimum(np.arange(n)/11.4,(n-1-np.arange(n))/11.4))); rad=r0*mm*(1+wob)*k; hel=A+rad[:,None]*(np.cos(pq)[:,None]*nn+np.sin(pq)[:,None]*bb)
    le=smooth_path(lead+[mid]+[hel[2],hel[6]],26); up=smooth_path([lo(x,z-61-SINK,-yy) for x,yy,z in ((36,-1,107),(36.6,-1,112),(40,-1.5,117.5),(45.5,-2,117),(47.5,-1.5,110),(45,-1,100),(41.5,0,94),(38,2,90))],22)
    it=np.searchsorted(LA,TAIL+.012); tail=np.concatenate([hel[-7:-4],smooth_path([hel[-3],hel[-2]*.5+ax[it]*.5]+[ax[i]-[0,.0045,0] for i in np.linspace(it+12,699,14).astype(int)],34)]); tail=tail[np.r_[True,np.linalg.norm(np.diff(tail,axis=0),axis=1)>1e-4]]
    ts=[tube(GL(up),1.25*mm,7,u=(0,.25),v=(0,2)),tube(GL(le),1.82*mm,7,u=(0,.3),v=(0,3)),tube(GL(hel[6:-6]),rw*mm,5,cap=False,u=(0,.3),v=(0,130)),tube(GL(tail),1.82*mm,6,u=(0,.3),v=(0,9))]; m=join(ts)
    # contact shade on the snow
    s_=np.r_[le[8::2],A[7:][::14],tail[4::4]]; q=[]; wd=[]; Tn=np.gradient(s_,axis=0); sd=np.cross(Tn,[0,1.,0]); sd/=np.maximum(np.linalg.norm(sd,axis=1,keepdims=True),1e-9); gap=np.clip((s_[:,1]-height(s_[:,0],s_[:,2])-lay)/.02,0,1); hw=.0042+.0058*(1-gap)
    for o,al in ((-1.35,0),(-.75,.42),(0,.62),(.75,.42),(1.35,0)): p=s_+sd*(o*hw)[:,None]; p[:,1]=height(p[:,0],p[:,2])+.0016; q.append(p); wd.append(np.full(len(s_),al)*(1-.75*gap))
    V=np.array(q).transpose(1,0,2); sh=Mesh(GL(V.reshape(-1,3)),grid(4,len(s_)-1)); sh.normals(); 
    if sh.n[:,2].mean()<0: sh.t=sh.t[:,::-1].copy(); sh.normals()
    sh.c=np.concatenate([np.ones((len(sh.v),3)),np.array(wd).T.reshape(-1,1)],1)
    # crumbs of snow that stick to the cord and lie against it
    r=np.random.default_rng(70); P=[];S=[]
    for i in range(42): j=int(r.integers(n)*r.random()**.6); side_=r.choice([-1,1]); w=r.random(); o=(r0+rw)*mm*(.35 if w<.35 else 1.05); p=A[j]+nn[j]*side_*o*r.uniform(.6,1.35)+[0,(r0+rw-.8)*mm if w<.35 else -.0062,0]; P.append(p); S.append(min(2.2,.62*r.lognormal(0,.5)))
    cr=crumbs(GL(np.array(P))*1e3,S,71)
    # bones: a chain of places along the cord. At each one a share w follows the radio and the rest stays, so the plug end goes with the radio and the far end lies where it lay.
    # The morph `second` (0 = first place of the radio, 1 = second; opening.js turns it with the way of the radio) then lays the cord exactly on its second course: over the canvas, between the two pockets, off its near edge and past his left side
    D_=R2@np.linalg.inv(R1); RD=D_[:3,:3]; NK=30; KN=np.linspace(0,1.36,NK); wk=1-.02*sm(.0,.07,KN)-.98*sm(.08,1.32,KN); wk[-1]=0; ak=np.zeros((NK,3)); hatk=lambda at:np.maximum(0,1-np.abs(np.clip(at,0,KN[-1])[:,None]-KN)/(KN[1]-KN[0])); Ha=hatk(LA); wL=Ha@wk
    q=ax@RD.T+D_[:3,3]; c0=ax+wL[:,None]*(q-ax); P2=smooth_path([(x,0,z) for x,z in [(c0[0,0],c0[0,2]),(-.272,-.950),(-.259,-.880),(-.257,-.800),(-.272,-.720),(-.292,-.580),(-.262,-.400),(-.150,-.190),(.000,.040),(.130,.230),(.250,.420),(ax[-1,0],ax[-1,2])]],900)
    s2=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P2,axis=0),axis=1))]; share=np.interp(LA,[0,TAIL,LA[-1]],[0,.40,1.]); c2=np.stack([np.interp(share*s2[-1],s2,P2[:,i]) for i in range(3)],1)
    def lies(x,z):
        X=(x-ROLL[0,3])*1e3-R_.OFF[0]; Y=-(z-ROLL[2,3])*1e3-R_.OFF[1]; on=(np.abs(X)<R_.LX+2)&(np.abs(Y)<R_.LY+2); return np.where(on,np.maximum(ROLL[1,3]+(R_.disp(X,Y)[...,2]+R_.OFF[2]*0+1.4)*mm,height(x,z)),height(x,z))
    c2[:,1]=np.max([lies(c2[:,0]+dx,c2[:,2]+dz) for dx,dz in ((0,0),(.005,0),(-.005,0),(0,.005),(0,-.005))],0); c2[:,1]=blur(np.pad(c2[:,1:2],((40,40),(0,0)),'edge').astype(F),.01,2.5)[40:-40,0]+lay+.0008; bl=sm(.012,.09,LA)[:,None]; c2=c0*(1-bl)+c2*bl; c2[-1]=ax[-1]
    fl=lies(c2[:,0],c2[:,2])+.0026+(lay-.0026)*sm(.02,.055,LA); up=np.maximum(fl-c2[:,1],0)*sm(0,.008,LA); up=np.maximum(up,blur(np.pad(up[:,None],((40,40),(0,0)),'edge').astype(F),.01,3.)[40:-40,0]); c2[:,1]+=up      # the lead between plug and coil stays on the cloth as well
    t1=np.gradient(ax,axis=0); t2=np.gradient(c2,axis=0); yaw=np.unwrap(np.arctan2(t2[:,0],t2[:,2])-np.arctan2(t1[:,0],t1[:,2])); yD=np.arctan2(RD[0,2],RD[2,2]); yaw+=2*np.pi*np.round((yD-yaw[0])/(2*np.pi)); st_=np.linalg.norm(np.diff(c2,axis=0),axis=1)/np.linalg.norm(np.diff(ax,axis=0),axis=1); np.savez(W+'cord.npz',LA=LA,ax=ax,p2=c2)
    print('cord at the second place: length m',round(float(s2[-1]),2),'stretch',st_[20::60].round(2),'over snow or canvas mm',((c2[:,1]-lies(c2[:,0],c2[:,2]))*1e3)[::60].round(1),'shift of the morph m',np.linalg.norm(c2-c0,axis=1).max().round(2))
    def bind(m,near=0):
        X=m.v@C.T; d=np.full(len(X),1e9); at=np.zeros(len(X))
        for i in range(0,700,2): e=np.linalg.norm(X-ax[i],axis=1); at=np.where(e<d,LA[i],at); d=np.minimum(d,e)
        at=np.where(np.linalg.norm(X-lo(Xp,Zp,3),axis=1)<.03,0,at); at[:near]=0; H=hatk(at); i=np.minimum((np.clip(at,0,KN[-1]-1e-9)/(KN[1]-KN[0])).astype(int),NK-2); q=np.arange(len(X)); m.J=np.stack([2*i,2*i+1,2*i+2,2*i+3],1).astype(np.uint8); m.Wt=np.stack([H[q,i]*wk[i],H[q,i]*(1-wk[i]),H[q,i+1]*wk[i+1],H[q,i+1]*(1-wk[i+1])],1).astype(F)
        w=(H@wk)[:,None]; now=w*(X@RD.T+D_[:3,3])+(1-w)*X; c_=lambda A:np.stack([np.interp(at,LA,A[:,j]) for j in range(3)],1); y=np.interp(at,LA,yaw); o=X-c_(ax); o2=np.stack([o[:,0]*np.cos(y)+o[:,2]*np.sin(y),o[:,1],-o[:,0]*np.sin(y)+o[:,2]*np.cos(y)],1); k=sm(.012,.09,at)[:,None]; want=c_(c2)+(now-c_(c0))*(1-k)+o2*k
        K=w[...,None]*RD+(1-w[...,None])*np.eye(3); dl=np.linalg.solve(K,(want-now)[...,None])[...,0]; m.morph={'second':GL(dl).astype(F)}; return m
    bind(m,len(ts[0].v)+len(ts[1].v)//2); bind(sh); bind(cr); jn=[]; ib=[]; mv=lambda v:np.block([[np.eye(3),np.reshape(v,(3,1))],[np.zeros((1,3)),np.ones((1,1))]])
    for k in range(NK): b_=ak[k]*wk[k]/max(1-wk[k],1e-6); jn+=[g.node('cord_radio%02d'%k,parent=radio),g.node('cord_snow%02d'%k,parent=root)]; ib+=[(np.linalg.inv(R1)@mv(ak[k])).T.ravel(),(np.linalg.inv(ROLL)@mv(-b_)).T.ravel()]
    g.d['skins'].append(dict(name='cord',joints=jn,inverseBindMatrices=g.acc(np.array(ib,F))))
    g.node('cord',g.mesh('cord',[(m,cable(g)),(sh,shade(g)),(cr,bits(g))]),parent=radio,skin=len(g.d['skins'])-1)
STUB=(-.045,-.50); INTO=np.array([-.49,-.63])/np.hypot(.49,.63)      # C.STUB (x, z) and the way the ember goes in, seen from above (src/shots/2-tin.js)
def burn(g,root):
    """the small hole the ember has melted into the snow: oval, deeper on the side it was pushed to, a glassy rim, brown stain, ash. It cannot go below the net of the ledge, so its rim is pushed up a little (5 mm) and the hole goes down in that. opening.js shows it from 18.5 s on"""
    import sys as sy; sy.path.insert(0,__file__.rsplit('/',1)[0]); from heights import Snow,O
    S=512; W_=.056; yy,xx=(np.mgrid[0:S,0:S]+.5)/S*2-1; X=xx*W_/2*1e3; Yy=-yy*W_/2*1e3      # mm; the picture's up = the way the ember went
    f=lambda sc,b,i:fbm(S,S,sc,b,900+i); n,m,fi,big=f(70,1.5,0),f(26,1.2,1),f(7,.7,2),f(170,1.8,3)
    q=lambda x,y,w=0:np.sqrt((x/5.0)**2+((y+1.2)/7.6)**2)+w; Q=q(X,Yy,.055*n+.03*m); ang=np.arctan2(X,Yy)
    snow=mix(hexc('c9d3e1'),hexc('eef2f7'),np.clip(.5+.25*n+.15*m+.08*fi,0,1)); hole=sm(1.02,.80,Q); wet=np.exp(-((Q-1.12)/.17)**2); stain=sm(1.75,.95,Q+.12*n+.08*big)*(1-hole)*(.55+.45*sm(-.6,.8,m+.5*np.cos(ang)))
    b=mix(snow,hexc('a9b4c1'),.55*wet); b=mix(b,hexc('b08a55'),.62*stain); b=mix(b,hexc('5a3f24'),.55*sm(1.18,.96,Q+.05*m)*(.6+.4*sm(-.5,.9,n)))
    deep=mix(hexc('2b221c'),hexc('0b0908'),sm(.92,.35,Q+.05*n)); b=mix(b,deep,hole)
    ash=specks(S,S,190,3.2,940,elong=2)*sm(2.7,.7,Q)*.9+specks(S,S,46,5.2,941,elong=1.6)*sm(1.5,.3,Q); b=mix(b,mix(hexc('6f6a64'),hexc('b9b4ac'),sm(-1,1,m)),np.clip(ash*sm(-.6,.6,n+.7*m),0,.85)); soot=specks(S,S,150,1.8,942)*sm(3.0,.9,Q); b=mix(b,hexc('1d1916'),.8*soot)
    sm_=sm(2.5,1.1,np.sqrt((X/7.5)**2+((Yy+7.)/11.)**2)+.18*n)*(1-hole); b=mix(b,hexc('6d655c'),.26*sm_*sm(-.8,1.2,m+.4*fi))        # grey smear where the stub came out again
    al=np.clip(sm(2.35,1.35,Q+.22*n+.10*m)+.55*sm_+.95*np.maximum(ash,soot),0,1)*sm(1,.86,np.hypot(xx,yy)); ro=np.clip(.9-.55*wet-.15*hole,.2,1)
    h=(fi*.10+m*.14+n*.10)*(1-.7*wet)+ash*.35; mat=g.material('snow_burn',im8(np.concatenate([b,al[...,None]],-1)),nrm=im8(normal(h*1e-3,W_/S,wrap=False)),mr=orm(1,ro,0*ro),metal=0,q=(82,76,60),half=('mr','nrm'),alpha=dict(alphaMode='BLEND')); g.d['materials'][mat]['pbrMetallicRoughness']['metallicFactor']=0.
    nr,na=17,48; t=np.linspace(0,2*np.pi,na+1); qs=np.r_[0,.35,.6,.75,.86,.95,1.03,1.12,1.24,1.4,1.6,1.85,2.15,2.5,2.9,3.4,3.9]; r=np.random.default_rng(9); wob=lambda k0,k1:sum(np.sin(k*t+r.uniform(0,6.28))*r.uniform(.4,1.)/np.sqrt(k1-k0) for k in range(k0,k1)); w1=1+.07*wob(2,7)+.03*wob(7,15); hi=np.clip(1+.35*wob(1,5)+.2*wob(5,13)-.45*np.cos(t+np.pi),.35,1.7)
    x=5.0*qs[:,None]*np.cos(t)*w1; y=7.6*qs[:,None]*np.sin(t)*w1-1.2; lim=np.hypot(x,y); k=np.minimum(1,27.5/np.maximum(lim,1e-6)); x=x*k; y=y*k; up=4.6*np.exp(-((qs-1.18)/.36)**2)[:,None]*hi*(qs[:,None]>1.02)+(qs[:,None]<=1.02)*(.5+3.6*sm(.70,1.03,qs)[:,None]*hi)
    P=x[...,None]*mm*np.array([-INTO[1],0,INTO[0]])+y[...,None]*mm*np.array([INTO[0],0,INTO[1]]); P=P+np.array([STUB[0],0,STUB[1]]); sn=Snow(os.environ.get('PLACE',O+'assets/place/')); g0=sn(P[...,0],P[...,2]); P[...,1]=g0+(up+.35)*mm*np.minimum(1,(3.95-qs[:,None])/1.2); I=np.linalg.inv(ROLL); V=P.reshape(-1,3)@I[:3,:3].T+I[:3,3]
    o=Mesh(GL(V),grid(na,nr-1),np.stack([x.ravel()/(W_*1e3)+.5,.5-y.ravel()/(W_*1e3)],-1)); o.normals(1e-7)
    if o.n[:,2].mean()<0: o.t=o.t[:,::-1].copy(); o.normals(1e-7)
    g.node('snow_burn',g.mesh('snow_burn',[(o,mat)]),parent=root)
def cable(g):
    s=512; f=fbm(s,s,6,.8,1); q=fbm(s,s,130,1.5,2); du=sm(.2,1.8,q); cb=mix(hexc('2a2b2d'),hexc('3c3c39'),du*.4); cb=mix(cb,hexc('6c6a62'),.16*sm(1.,2.4,fbm(s,s,30,1.2,5)+q*.5)); i=g.material('cable',im8(cb),nrm=im8(normal(f*1.2e-6+q*5e-6,5e-5)),mr=orm(1,.27+.03*f+.12*du,0,(s,s)),q=(82,80,80)); g.d['materials'][i]['pbrMetallicRoughness']['metallicFactor']=0.; return i
def add(g):
    idx={n['name']:i for i,n in enumerate(g.d['nodes'])}; radio,root=idx['radio'],idx['roll']; on_radio(g,radio); cord(g,radio,root); bank(g,0,root); burn(g,root)      # the second place is on the canvas: no dent there
