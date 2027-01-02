# materials, ground and light of matte.py (run inside it). Colour c per point as station_geo.py sets it
SKIP={'sign','signiron'}; DL=O+'dl/'
def common():
    P,N,NG=geom(); return P,N,NG
def wallco(P,NG):                                                            # length along a wall, height; level faces: plan
    side=norm(cross((0,0,1.),NG)); h=dot(P,side); return h
def edges(N,r=.10,samples=4):
    "0 on a face, up to 1 along a corner: how far the normal turns when corners are rounded with radius r"
    n=q._n('ShaderNodeBevel',samples=samples); n.inputs[0].default_value=r; b_=V(n.outputs[0],True); return clamp((1.-dot(b_,N))*3.4),b_
def concrete():
    "cast in rough boards: every board its own grey, crumbled seams between the pours, water that ran down each panel in its own way, broken corners"
    P,N,NG=common(); c=attr('C'); h=wallco(P,NG); up=abs(NG.z); flat=smooth(.6,.8,up); side=1.-flat; idn=c.z; e,bn=edges(N,.11)
    st=mix(vec(h+idn*7.3,P.z,idn*9.),vec(P.x,P.y,idn*9.),flat)
    A=lum(tex(DL+'concrete_layers_02/diff.jpg',st*(1/3.1)))/.27; Ab=lum(tex(DL+'concrete_layers_02/diff.jpg',st*(1/6.7)+vec(.37,.61,0)))/.27; B=lum(tex(DL+'concrete_wall_006/diff.jpg',st*(1/4.1)+vec(.2,.1,0)))/.10; Wd=lum(tex(DL+'wood_textured_concrete/diff.jpg',st*(1/2.3)+vec(.1,.7,0)))
    big=noise(vec(h*.11,P.z*.19,idn*13.),1.,4.,.6); gr=noise(vec(h*9.,P.z*9.,idn*3.),1.,4.,.7); gr2=noise(vec(h*2.6,P.z*3.4,idn*3.+4.),1.,5.,.68)
    # boards 19 cm high lying on their long sides, butted at random lengths
    zz=P.z+noise(vec(h*.35,1.,idn),1.,2.)*.035; row=floor(zz/.19); seg=floor(h/7.8+white(vec(row,idn,1.))*5.); tone=white(vec(row,seg,idn)); f=fract(zz/.19); edge=smooth(.075,.0,mn(f,1.-f)); wear=smooth(.30,.62,noise(vec(h*.45,P.z*.6,idn*3.+50.),1.,5.,.65)); fin=edge*(.10+.90*wear)*(.5+.5*smooth(.4,.6,noise(vec(h*.8,row*5.,idn),1.,4.,.6))); butt=smooth(.0035,.0,mn(fract(h/7.8+white(vec(row,idn,1.))*5.),1.-fract(h/7.8+white(vec(row,idn,1.))*5.)))
    grainw=noise(vec(h*1.1,P.z*34.,row*3.),1.,4.,.62)                                   # the print of the wood
    base=mix((.345,.327,.293),(.505,.482,.438),smooth(.28,.72,big)); k=.34+.22*A+.18*Ab+.14*mn(B,1.8)+(tone-.5)*.13*(.4+wear)+(grainw-.5)*.30+(gr2-.5)*.80+(gr-.5)*.52; col=base*k
    # pours of 2.4 m: a crumbled seam, now a hair, now a hand wide
    pz=P.z+.02+noise(vec(h*.5,1.,idn*3),1.,4.,.6)*.07; pr=floor(pz/2.42); pf=fract(pz/2.42)*2.42; wid=smooth(.42,.80,noise(vec(h*.7,pr*7.,idn),1.,5.,.7)); pd=mn(pf,2.42-pf); seam=smooth(.012,.0,pd-wid*.075*(.4+gr))*side; hair=smooth(.014,.003,pd)*side
    # broken away along seams and corners: paler, coarse, with pebbles
    chipn=noise(P,3.4,5.,.68); chip=mx(smooth(.10,.34,e*1.35*smooth(.40,.66,chipn)),seam*smooth(.35,.6,gr2)); peb=cells(P,26.,'F1'); agg=mix((.30,.275,.235),(.56,.525,.46),peb*1.5)*(.62+gr*.7); col=mix(col,agg,chip*.85)
    col=col*(1.-fin*.34*side*(1.-chip))*(1.-butt*.22*side)*(1.-hair*.40)*(1.-seam*.30)
    # water: every panel its own runs, from the top edge and from the seams
    pan=floor(h/2.7+idn*3.); pv=white(vec(pan,idn*7.,2.)); topd=c.x*8.; r1=noise(vec(h*1.5+pan*3.7,P.z*.05,idn*5.+pan),1.,4.,.64); r2=noise(vec(h*6.5,P.z*.11,idn*5.+7.),1.,4.,.66); reach=.4+pv*pv*7.5
    wet=smooth(.46,.64,r1*.62+r2*.42)*smooth(1.,.05,topd/reach)*(.35+.65*pv); wet2=smooth(.50,.66,r1*.40+r2*.62)*smooth(1.5,.0,2.42-pf)*smooth(.42,.62,noise(vec(h*.24,pr*5.,9.+idn),1.,3.)); col=col*(1.-wet*.70*side)*(1.-wet2*.58*side)
    top=smooth(.32,.0,topd+(r2-.5)*.5)*side; col=col*(1.-top*.36)
    pale=smooth(.60,.72,noise(vec(h*2.8,P.z*.16,idn*3.+20.),1.,5.,.64))*smooth(.40,.62,noise(vec(h*.2,P.z*.2,idn+8.),1.,2.)); col=mix(col,(.60,.575,.52)*(.8+gr*.4) if False else vec(.60,.575,.52)*(.8+gr*.4),pale*.42*side)     # washed out lime
    foot=mx(c.y,0.)*smooth(.25,.65,noise(vec(h*.6,P.z*.7,31.),1.,4.,.6)); col=col*(1.-foot*.40*side)
    ru=smooth(.62,.76,noise(vec(h*2.3,P.z*.09,41.),1.,4.,.6))*smooth(.54,.66,noise(vec(h*.15,P.z*.13,44.),1.)); ru=clamp(ru*.55+attr('C',True)*.75*smooth(.35,.6,r1)); col=mix(col,col*vec(1.0,.60,.34),ru*side)
    bu,bv=P.x*float(np.cos(np.radians(42)))+P.y*float(np.sin(np.radians(42))),P.y*float(np.cos(np.radians(42)))-P.x*float(np.sin(np.radians(42))); inn=smooth(1.6,5.5,bu)*gt(15.5,bu)*gt(bv,1.0)*gt(23.0,bv)*gt(18.0,P.z)*gt(P.z,.2); col=col*(1.-inn*.72)      # soot and dark in the wheel hall
    cr=cells(vec(h*.36,P.z*.24,idn*4.)+noise(vec(h*1.3,P.z*1.3,2.),1.,5.,.66,color=True)*.55,1.,'DISTANCE_TO_EDGE'); crack=smooth(.0050,.0,cr)*smooth(.60,.68,noise(vec(h*.16,P.z*.16,61.),1.))*smooth(.44,.58,noise(vec(h*1.9,P.z*1.9,17.),1.,3.)); col=col*(1.-crack*.55*side)
    brk=clamp(c.y*-1.); pb=cells(P,15.,'F1'); pc=cells(P+vec(3.,1.,2.),34.,'F1'); nb=noise(P,5.,5.,.7); raw=mix((.185,.150,.112),(.56,.49,.395),smooth(.25,.72,nb))*(.50+mn(pb,.8)*.75+mn(pc,.8)*.35); raw=mix(raw,vec(.36,.34,.315)*(.7+gr*.6),smooth(.30,.16,pb)*smooth(.45,.6,white(vec(floor(P.x*15.),floor(P.y*15.),floor(P.z*15.))))); col=mix(col,raw,brk)   # the broken inside: mortar with gravel
    sn=smooth(.66,.92,N.z+(noise(P,1.6,4.,.6)-.5)*.9)*flat; col=mix(col,(.84,.87,.91),sn)
    H=Wd*.010+grainw*.006+tone*.012+gr2*.016+gr*.009-fin*.012-seam*.045-chip*(.030-peb*.020)-crack*.02+brk*(nb*.035-pb*.022-pc*.008)
    out(mx(col,.015),.9,bump(H,1.,1.),.2)
def paint():
    P,N,NG=common(); c=attr('C'); a=attr('C',True); w=noise(P,.9,5.,.62); w2=noise(vec(P.x*2.7,P.y*2.7,P.z*.9),1.,5.,.65); fine=noise(P,14.,3.,.6)
    ru=smooth(.60,.43,w*.55+w2*.45+(1.-a)*.30-.06); rust=mix((.115,.042,.018),(.26,.105,.042),smooth(.35,.7,w2))*(.55+fine*.9); col=c*(.72+w*.5)*(.86+fine*.28); col=mix(col,rust,ru*mn(a*1.25,1.)); drt=smooth(.52,.70,noise(vec(P.x*1.3,P.y*1.3,P.z*.5),1.,5.,.6)); col=mix(col,(.17,.14,.11),drt*.30)
    sn=smooth(.70,.90,N.z+(noise(P,3.1,4.,.6)-.5)*.8); col=mix(col,(.82,.85,.90),sn*.92); out(col,mix(mix(.42,.85,ru),.9,sn),bump(fine*.004+ru*w2*.012+sn*.02*w,1.,.8),.45)
def metal():
    P,N,NG=common(); c=attr('C'); h=wallco(P,NG); r=sin(h*39.27); w=noise(vec(h*1.3,P.z*.28,1.),1.,5.,.65); w3=noise(vec(h*.5,P.z*.5,5.),1.,4.); ru=smooth(.47,.62,w); shee=white(vec(floor(h/.86),floor(P.z/1.9),0.)); col=mix(c*(.65+w3*.7)*(.8+shee*.4),mix((.10,.038,.017),(.24,.10,.04),w3),ru); sn=smooth(.75,.95,N.z+(w3-.5)*.8); col=mix(col,(.83,.86,.90),sn); out(col*(1.-smooth(.0,-1.,r)*.25),.62,bump(r*.018*(1.-sn),1.,1.),.4)
def canvas():
    P,N,NG=common(); c=attr('C'); a=attr('C',True); net=smooth(.35,.45,a); w=noise(P,1.1,3.); w2=noise(P,5.,4.,.6); wv=noise(P,60.,2.,.6)
    sk=noise(P*vec(1.,1.,2.2),7.,5.,.66,.9); sack=c*(.62+w*.5)*(.70+w2*.6)*(.78+wv*.44)*(.80+sk*.4); sack=mix(sack,sack*.45,smooth(.56,.72,noise(P,2.3,4.,.6))*.6); tarp=mix((.40,.395,.36),(.56,.555,.52),w)*(.72+w2*.5); col=mix(sack,tarp,net)
    sn=smooth(.62,.86,N.z+(w-.5)*.75+(w2-.5)*.6); col=mix(col,(.83,.86,.91),sn); out(col,.95,bump(w2*.022+wv*.004+sk*.030*(1.-net),1.,1.),.10)
CATZ=None
def catpaint():
    "white paint over older paint: scraped corners, rust at the joints, mud and packed snow from below"
    P,N,NG=common(); c=attr('C'); a=attr('C',True); e,_=edges(N,.05); w=noise(P,1.4,5.,.64); f=noise(P,11.,4.,.66); w2=noise(vec(P.x*4.,P.y*4.,P.z*1.1),1.,5.,.66); zl=P.z-CATG; L_=lum(c); lite=smooth(.25,.5,L_)
    col=c*(.80+w*.28)*(.86+f*.26); old=smooth(.62,.70,w*.55+f*.45+e*.30)*lite; col=mix(col,(.17,.185,.15),old*.85); ru=smooth(.60,.74,w2*.55+f*.35+e*.32+a*.12); col=mix(col,mix((.085,.034,.016),(.24,.105,.045),f),ru*.85)
    run=smooth(.52,.70,noise(vec(P.x*6.,P.y*6.,P.z*.45),1.,4.,.62))*smooth(3.6,1.2,zl); col=mix(col,(.20,.145,.095),run*.42*lite); mud=smooth(2.5,.7,zl+(w-.5)*2.2)*smooth(.34,.62,f*.5+w2*.5); col=mix(col,mix((.10,.075,.05),(.24,.185,.13),f),mud*.72*lite)
    pk=smooth(1.35,.15,zl+(w2-.5)*1.5)*smooth(.42,.60,noise(P,4.2,5.,.66)); sn=mx(smooth(.72,.92,N.z+(w-.5)*.6)*.95,pk*(1.-lite*.4)); col=mix(col,(.80,.83,.88),sn); out(col,mix(.52,.9,sn),bump(f*.004+sn*.03+w2*.006,1.,1.),.4)
def tarp():
    P,N,NG=common(); w=noise(P,.8,4.,.6); w2=noise(P,4.,5.,.66); col=mix((.30,.30,.265),(.46,.455,.41),w)*(.55+w2*.85); sn=smooth(.72,.92,N.z+(w-.5)*.6+(w2-.5)*.4); col=mix(col,(.82,.85,.90),sn*.85); out(col,.95,bump(w2*.03,1.,1.),.1)
def net():
    "strips of cloth knotted into a net: white, dirty white and a few earth-coloured ones, with holes between them"
    P,N,NG=common(); warp=noise(P,7.,3.,.6,color=True); p_=P+(warp-vec(.5,.5,.5))*.16; e1=cells(p_*vec(1.,1.,.72),12.5,'DISTANCE_TO_EDGE'); c1=cells(p_*vec(1.,1.,.72),12.5,'F1',1.,'Color'); t=lum(c1); big=noise(P,.55,3.,.55); fr=noise(P,38.,3.,.7); w=noise(P,1.3,4.,.6); fold=noise(vec(P.x*3.4,P.y*3.4,P.z*.8),1.,4.,.6)
    sn=smooth(.45,.80,N.z+(w-.5)*.8+(fr-.5)*.3)*.85; hole=smooth(.10,.20,e1+(fr-.5)*.12)*smooth(.50,.60,t+(big-.5)*.55)*(1.-sn)
    strip=mix((.40,.39,.35),(.74,.74,.72),smooth(.35,.60,t*.35+big*.4+fold*.35)); strip=mix(strip,(.21,.19,.15),smooth(.60,.67,noise(P+vec(3.,1.,7.),1.5,4.,.62))*.75); col=strip*(.50+fr*.42+fold*.55)*(1.-smooth(.05,.0,e1)*.35); col=mix(col,(.83,.86,.91),sn); out(col,.95,bump(e1*.05+fr*.012+fold*.05,1.,1.),.05,alpha=1.-hole)
def snowmat():
    P,N,NG=common(); f=noise(P,2.2,5.,.6); g=noise(P,14.,4.,.65); col=mix((.80,.835,.885),(.885,.905,.935),f); out(col,.75,bump(f*.045+g*.006,1.,.9),.15)
def ground():
    "wind crust: smooth, with a fine grain laid along the wind; only where it is trodden or dug (td) it is lumpy"
    P,N,NG=common(); c=attr('C'); uvp=vec(P.x,P.y,0.); di=c.x; td=smooth(.10,.85,c.z)
    g2=lum(tex(DL+'snow_01/disp.png',uvp*(1/2.3)+vec(.3,.7,0),False)); g3=lum(tex(DL+'snow_01/disp.png',vec(P.x*.79+P.y*.61,P.y*.79-P.x*.61,0.)*(1/4.7)+vec(.1,.2,0),False)); fine=noise(P,3.,6.,.66); gr=noise(P,19.,3.,.6); wv=noise(vec(P.x*.9,P.y*4.2,P.z*4.2),1.,5.,.62,.4); tone=noise(vec(P.x*.12,P.y*.45,P.z*.3),1.,4.,.6)
    col=mix((.795,.832,.885),(.90,.918,.945),smooth(.25,.75,tone)); D=clamp(di*(.35+noise(P,.9,5.,.65)*1.5)*(.55+gr*.9)); D=D*smooth(.38,.62,noise(P,1.7,5.,.66)+di*.30-.02)
    mud=mix((.135,.088,.052),(.30,.225,.155),noise(P,2.6,5.,.65)); col=mix(col,mud,clamp(D*1.25)*.92); col=mix(col,col*vec(.915,.925,.94),td*(.35+gr*.5))
    out(col,.8,bump(wv*.012*(1.-td)+gr*.0022+(g2*.013+g3*.012+fine*.024)*td,1.,.9),.12)
def carpaintmat(which):
    def f():
        P,N,NG=common(); u=attr('UVP'); col=tex(O+f'tmp/car_{which}.png',u); w=noise(P,1.3,4.,.6); w2=noise(P,5.,4.,.6); sn=smooth(.80,1.02,N.z+(w-.5)*.7+(w2-.5)*.45) if which=='next' else smooth(.92,1.15,N.z+(w-.5)*.8+(w2-.5)*.4); dirt_=smooth(.5,.75,noise(vec(P.x*2.,P.y*2.,P.z*.6),1.,5.,.62)); col=col*(1.-dirt_*.32); col=mix(col,(.83,.86,.91),sn); out(col,mix(.45,.9,sn),bump(w2*.010,1.,.6),.45)
    return f
def frost():
    P,N,NG=common(); c=attr('C'); k=attr('C',True); rn=lambda i:white(vec(k*77.,float(i),2.)); x_,y_=c.x*2.34-.5,c.y*1.56-.5; q_=vec(c.x*1.5+k*7.,c.y*1.5,k*31.); f1=noise(q_,2.6,5.,.66); f2=noise(q_,15.,5.,.72,1.9); f3=noise(vec(q_.x*3.,q_.y*11.,k),2.,4.,.7,.8); an=rn(1)*6.283
    grow=smooth(-.45,.75,(x_*sin(an)+y_*sin(an+1.571)*1.2)*1.3+rn(3)*1.15-.12+(f1-.5)*1.7); rim=smooth(.55,.0,c.z+(f1-.5)*.9)*.75; th=mx(grow,rim); a=clamp(th*1.25+(f2-.5)*1.1*(1.15-th)+(f3-.5)*.5-.12); col=mix((.050,.060,.075),mix((.50,.55,.62),(.78,.82,.88),f2),smooth(.18,.72,a)); out(col,mix(.10,.8,a),bump(f2*.006,1.,1.),.5)
def glass(): P,N,NG=common(); d=noise(P,2.4,5.,.65); out(mix((.012,.014,.017),(.16,.15,.13),smooth(.48,.8,d)*.6),mix(.07,.6,smooth(.45,.7,d)),None,.5)
def lamp(): c=attr('C'); a=attr('C',True); emission(vec(c.x*c.x,c.y*c.y,c.z*c.z),a*5.+.15+smooth(.93,.99,a)*38.)
def rock():
    P,N,NG=common(); c=attr('C'); a=attr('C',True); d=tex(DL+'rock_face_02/textures/rock_face_02_diff_'+RF+'.jpg',P*(1/3.4),box=.3); d2=tex(DL+'rock_face_02/textures/rock_face_02_diff_'+RF+'.jpg',P*(1/9.7)+vec(.3,.2,.6),box=.3); w=noise(P,.7,5.,.62); L_=lum(d)*.6+lum(d2)*.5; col=mix(vec(L_,L_,L_),d*.6+d2*.5,.35)*vec(1.05,1.0,.94)*(.55+w*1.0)*1.05
    foot=smooth(.20,.0,a+(w-.5)*.35); sn=mx(smooth(.52,.68,N.z+(w-.5)*.55+(noise(P,3.3,5.,.65)-.5)*.65-(L_-.1)*.8),foot); col=mix(col,(.82,.855,.905),sn); out(col,.9,bump(lum(d)*.18*(1.-sn)+w*.06*sn,1.,1.),.25)
def stainm():
    P,N,NG=common(); c=attr('C'); a=attr('C',True); e=c.x*(1.-c.x)*4.; h=wallco(P,NG); r1=noise(vec(h*2.1,P.z*.10,c.z*9.),1.,5.,.62); r2=noise(vec(h*7.,P.z*.22,3.),1.,3.,.6); run=smooth(.44,.70,r1*.70+r2*.40+e*.16-c.y*.30)*smooth(0.,.75,e+(r2-.5)*.5)*smooth(1.,.25,c.y+(r1-.5)*.6)*smooth(0.,.03,c.y)*a*.62; b=out(mix((.20,.078,.030),(.085,.066,.048),smooth(.45,.62,r2)),.85,None,.2,alpha=run)
def rope(): out((.05,.045,.04),.6)
def plainm(): out(attr('C'),.8)
RF=[x for x in('2k','4k','1k') if os.path.exists(DL+f'rock_face_02/textures/rock_face_02_diff_{x}.jpg')][0]
MM=dict(concrete=concrete,paint=paint,metal=metal,canvas=canvas,snow=snowmat,cara=carpaintmat('next'),carb=carpaintmat('wreck'),frost=frost,glass=glass,lamp=lamp,rock=rock,stain=stainm,rope=rope,cat=catpaint,tarp=tarp,net=net)
def ice(): P,N,NG=common(); out((.62,.74,.86),.12,None,.6)
MM['Mice']=ice; MAT=lambda g:material(g,MM.get(g[1:] if g[0] in 'NL' else g,plainm))
# ---- scanned things: loaded once, set down many times
def scan(name):
    old=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{DL}{name}/{name}.gltf'); new=[o for o in bpy.data.objects if o not in old]; bpy.context.view_layer.update(); L=[]
    for o in new:
        if o.type!='MESH': continue
        o.data.transform(o.matrix_world); im={}
        for mt in o.data.materials:
            for nd in mt.node_tree.nodes:
                if nd.type=='TEX_IMAGE' and nd.image: n_=(nd.image.name+nd.image.filepath).lower(); im['nor' if 'nor' in n_ else 'arm' if('arm' in n_ or 'rough' in n_ or 'metal' in n_) else 'diff']=nd.image
        L.append((o.data,im))
    for o in new: bpy.data.objects.remove(o)
    return L
def uvn(): n=q._n('ShaderNodeTexCoord'); return V(n.outputs['UV'],True)
def nmap(im): n=q._n('ShaderNodeNormalMap'); n.inputs[0].default_value=1.; im.colorspace_settings.name='Non-Color'; q._in(n.inputs[1],tex(im,uvn())); return V(n.outputs[0],True)
def rockscan(im,dim):
    def f():
        P,N,NG=common(); d=tex(im['diff'],uvn()); w=noise(P,.6,5.,.62); L_=lum(d); nm=nmap(im['nor']) if 'nor' in im else N; col=mix(vec(L_,L_,L_),d,.35)*vec(.98,.97,.95)*dim*(.60+w*.8); col=mx(col,.012)
        sn=smooth(.54,.70,N.z*.62+nm.z*.38+(w-.5)*.55+(noise(P,3.1,5.,.65)-.5)*.55-(L_-.12)*.5); col=mix(col,(.82,.855,.905),sn); out(col,.9,mix(nm,N,sn*.8),.25)
    return f
def propscan(im,c,rust,snowy):
    def f():
        P,N,NG=common(); d=tex(im['diff'],uvn()); L_=lum(d); w=noise(P,2.1,5.,.65); w2=noise(vec(P.x*7.,P.y*7.,P.z*2.),1.,4.,.6); nm=nmap(im['nor']) if 'nor' in im else N
        if c is not None: col=vec(*c)*(.45+L_*4.2)
        else: col=mix(vec(L_,L_,L_)*vec(1.0,.92,.70),d,.30)*2.1
        ru=smooth(.62,.44,w*.6+w2*.4+(1.-rust)*.24-.02) if c is not None else 0.; col=mix(col,mix((.10,.038,.016),(.24,.095,.038),w2),ru) if c is not None else col*(.7+w*.6)
        sn=smooth(.72,.88,N.z+(w-.5)*.5); col=mix(col,(.83,.86,.91),sn*snowy); out(col,mix(.5,.9,sn),nm,.4)
    return f
def things(sc,OB):
    Q=json.load(open(O+'tmp/station_props.json')); T_={}; k=0
    for r in Q['rocks']:
        n=r['n']
        if n not in T_:
            T_[n]=scan(n)
            for me,im in T_[n]: me.materials.clear(); me.materials.append(material('r_'+n,rockscan(im,.95)))
        R_=np.array(r['R']); A=np.eye(4); A[:3,:3]=R_@np.diag([1,1,r['up']])*r['s']; A[:3,3]=np.array(r['at'])-A[:3,:3]@np.array(r['c'])
        for me,im in T_[n]: o=bpy.data.objects.new('rock',me); sc.collection.objects.link(o); o.matrix_world=Matrix(A.tolist())
    for r in Q['props']:
        n=r['n']
        if n not in T_: T_[n]=scan(n)
        c_,s_=np.cos(r['yaw']),np.sin(r['yaw']); A=np.eye(4); A[:3,:3]=np.array([[c_,-s_,0],[s_,c_,0],[0,0,1]])*r['s']; A[:3,3]=r['at']
        for me,im in T_[n]:
            key=n+str(r['c'])+str(r['rust']); m_=bpy.data.materials.get(key) or material(key,propscan(im,r['c'],r['rust'],.95)); me2=me.copy(); me2.materials.clear(); me2.materials.append(m_); o=bpy.data.objects.new('prop',me2); sc.collection.objects.link(o); o.matrix_world=Matrix(A.tolist())
def cub(a,y,x):
    "smooth (B-spline free, Catmull-Rom) reading of a picture"
    h_,w_=a.shape; y=np.clip(y,0,h_-1.001); x=np.clip(x,0,w_-1.001); iy,ix=np.floor(y).astype(int),np.floor(x).astype(int); fy_,fx_=y-iy,x-ix
    W=lambda t:(-.5*t+t*t-.5*t**3,1-2.5*t*t+1.5*t**3,.5*t+2*t*t-1.5*t**3,-.5*t*t+.5*t**3); wy,wx=W(fy_),W(fx_); o=0
    for j in range(4):
        for i_ in range(4): o=o+a[np.clip(iy+j-1,0,h_-1),np.clip(ix+i_-1,0,w_-1)]*wy[j]*wx[i_]
    return o
def vnoise(x,y,seed):
    g=np.random.default_rng(seed).random((256,256)); ix,iy=np.floor(x).astype(int),np.floor(y).astype(int); u,v=x-ix,y-iy; u,v=u*u*(3-2*u),v*v*(3-2*v); q=lambda j,i_:g[(iy+j)%256,(ix+i_)%256]
    return (q(0,0)*(1-u)+q(0,1)*u)*(1-v)+(q(1,0)*(1-u)+q(1,1)*u)*v-.5
def wind(X,Y):
    "wind-worked crust on the far slopes, metres: plates with a sharp edge towards the wind, running out behind, and small lumps"
    s,c=np.sin(.35),np.cos(.35); a,b=X*c+Y*s,-X*s+Y*c; b=b+1.3*vnoise(a/11,b/7,4)+.35*vnoise(a/2.1,b/1.9,6); rid=lambda q_,e:np.clip(1-np.abs(q_)*e,0,1)
    k=np.clip(.5+1.6*vnoise(X/17,Y/13,8),0,1); r1=rid(vnoise(a/7.,b/2.1,1),7.)**1.6; r2=rid(vnoise(a/3.,b/.95,2),6.)**1.5; r3=rid(vnoise(a/1.2,b/.42,3),5.)
    return k*(.26*r1+.13*r2+.05*r3)+.05*vnoise(a/1.1,b/.6,7)+.10*vnoise(X/9,Y/9,5)
far_=lambda X,Y:np.clip((np.hypot(X,Y)-55)/30,0,1)

def build_ground(add):
    from scipy_free import bil
    F=np.load(O+'tmp/st_fine.npz'); px_=2*TW/W; hh=EYE[2]-ORG[2]
    # fine where this run looks (GU: u-range, GV: v-range of the master picture), coarse elsewhere, so that the memory stays small
    gu=[float(x) for x in os.environ.get('GU','0,1').split(',')]; gv=[float(x) for x in os.environ.get('GV','0,1').split(',')]; fs=float(os.environ.get('GSTEP','2.0'))*px_
    a0_,a1_=[AZ0+np.arctan((2*u_-1)*TW/np.cos(EL0)) for u_ in gu]; a0_-=np.radians(.5); a1_+=np.radians(.5); lo_,hi_=(np.radians(-18.6),np.radians(9.8)) if not WIDE else (np.radians(-34),np.radians(33)); a0_,a1_=max(a0_,lo_),min(a1_,hi_)
    az=np.concatenate([np.arange(lo_,a0_,6*px_),np.arange(a0_,a1_,fs),np.arange(a1_,hi_,6*px_)]); e1_,e0_=[-(EL0+np.arctan((1-2*v_)*THh)) for v_ in gv[::-1]]; e1_+=np.radians(.5); e0_-=np.radians(.5)                                                          # depression angles, steep to flat
    el=[]; x_=np.radians(23.5 if not WIDE else 33)
    while x_>np.radians(8.6): el.append(x_); f_=e0_<x_<e1_; x_-=(.55*fs if f_ else 5*px_) if x_>np.radians(13.9) else (1.5*fs if f_ else 6*px_)
    el=np.array(el); R=hh/np.tan(el); A,RR=np.meshgrid(az,R); X=RR*np.sin(A)+EYE[0]-ORG[0]; Y=RR*np.cos(A)+EYE[1]-ORG[1]
    S=float(F['S']); fx,fy=float(F['fx0']),float(F['fy0']); zf=F['zf']; M_=zf.shape[0]; p=S/M_; ed=np.minimum(np.minimum(X-fx,fx+S-X),np.minimum(Y-fy,fy+S-Y)); w=np.clip(ed/6,0,1); w=w*w*(3-2*w); ax,ay,zm=F['ax'],F['ay'],F['zm']
    jx=np.interp(X.ravel(),ax,np.arange(len(ax))).reshape(X.shape); jy=np.interp(Y.ravel(),ay,np.arange(len(ay))).reshape(X.shape); Z=cub(zm,jy,jx)+wind(X,Y)*far_(X,Y); Z=Z*(1-w)+bil(zf,(Y-fy)/p-.5,(X-fx)/p-.5)*w      # smooth outside the fine square: straight lines between the points of the net show as square facets in the low sun
    G=z['ground/c'].reshape(len(ay),len(ax),4); col=np.stack([bil(F['dirt'],(Y-float(F['Y0']))/float(F['px'])-.5,(X-float(F['X0']))/float(F['px'])-.5),w,bil(F['TD'].astype(np.float32),(Y-fy)/p-.5,(X-fx)/p-.5)*w,np.zeros_like(w)],-1)
    ok=(X<ax[-2])&(X>ax[1])&(Y<ay[-2]); n,m=X.shape; i=np.arange(n*m).reshape(n,m); a,b,c,d=i[:-1,:-1].ravel(),i[:-1,1:].ravel(),i[1:,1:].ravel(),i[1:,:-1].ravel(); I=np.concatenate([np.stack([a,b,c],1),np.stack([a,c,d],1)]); I=I[ok.ravel()[I].all(1)]; print('ground',X.shape)
    OB['ground']=add('ground',np.stack([X,Y,Z],-1).reshape(-1,3)+ORG,None,I,col.reshape(-1,4),None,material('ground',ground))
SUND=np.array([np.cos(np.radians(12)),-np.sin(np.radians(12)),0])*np.cos(np.radians(14))+np.array([0,0,np.sin(np.radians(14))])
def lights(sc,OFF):
    su=bpy.data.lights.new('s','SUN'); su.angle=np.radians(1.1); su.energy=KEY; su.color=(1.,.66,.38); so=bpy.data.objects.new('s',su); sc.collection.objects.link(so); so.rotation_euler=Vector(SUND).to_track_quat('Z','Y').to_euler()
def layer(n,OB):
    'next: only the hanging car is seen; all others: everything but the car'
    for g,o in OB.items():
        o.visible_camera=(g[0]=='N')==(n=='next') and g[0]!='L'
    if n=='next':
        for o in bpy.data.objects:
            if o.name.startswith(('rock','prop')): o.visible_camera=False
