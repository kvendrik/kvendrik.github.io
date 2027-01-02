# paint of the cable cars, their underside and the ski sign -> tmp/car_next.png, tmp/car_wreck.png (2048 square, 240 pixels per metre). Nothing here is a real operator, brand or number.
import numpy as np,cv2
from scipy.ndimage import gaussian_filter as gf
Q=240; S=2048; LX,LY,LZ=5.2,3.2,2.55
A=(0,0,1248,612); C=(1248,0,768,612); D=(0,612,1248,768); E=(0,1380,1248,668); SG=(1290,640,700,700); SW=(1290,1360,700,660)   # long wall, end wall, roof, underside, sign, plain colours (x,y,w,h)
WZ=(1.08,2.04); WX=[(-2.36,-1.72),(-1.62,-.98),(.98,1.62),(1.72,2.36)]; DOOR=(-.72,.72,.12,2.12); EW=[(-1.12,-.10),(.10,1.12)]     # windows of the long wall and the door between them; windows of the end walls
def nz(h,w,s,seed,sy=None): r=np.random.default_rng(seed); q=gf(r.standard_normal((h,w)),(sy or s,s),mode='wrap'); return (q/q.std()).astype(np.float32)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def wall(w,h,wins,door,seed,worn,holes):
    R=np.random.default_rng(seed); W=w/Q; X,Z=np.meshgrid((np.arange(w)+.5)/Q-W/2,LZ-(np.arange(h)+.5)/Q); red=np.array([.34,.055,.045]) if worn<.5 else np.array([.27,.075,.055]); cream=np.array([.56,.52,.42]) if worn<.5 else np.array([.50,.46,.37])
    im=np.where((Z<.98)[...,None],red,cream).astype(np.float32); im*=1+.10*nz(h,w,60,seed+1)[...,None]+.05*nz(h,w,9,seed+2)[...,None]
    ln=lambda im,x0,z0,x1,z1,c,t,a=1.:cv2.addWeighted(cv2.line(im.copy(),(int((x0+W/2)*Q),int((LZ-z0)*Q)),(int((x1+W/2)*Q),int((LZ-z1)*Q)),c,t,cv2.LINE_AA),a,im,1-a,0)
    for z in(.98,): im=ln(im,-W/2,z,W/2,z,(.42,.42,.40),7); im=ln(im,-W/2,z-.022,W/2,z-.022,(.05,.03,.03),3)
    for z in(.30,2.28): im=ln(im,-W/2,z,W/2,z,(.06,.05,.045),3,.8); im=ln(im,-W/2,z-.012,W/2,z-.012,(.5,.45,.4),2,.4)
    xs=[a for a in np.arange(-W/2+.24,W/2,1.04)] if not door else [-2.42,-1.67,-.86,.86,1.67,2.42]
    for x in xs:
        im=ln(im,x,.02,x,LZ,(.05,.04,.035),3,.75); im=ln(im,x+.012,.02,x+.012,LZ,(.6,.55,.5),2,.35)
        for z in np.arange(.06,LZ,.085): cv2.circle(im,(int((x-.03+W/2)*Q),int((LZ-z)*Q)),2,tuple(float(v)*.45 for v in im[int(np.clip((LZ-z)*Q,0,h-1)),int(np.clip((x-.03+W/2)*Q,0,w-1))]),-1,cv2.LINE_AA)
    st=np.zeros((h,w),np.float32)                                             # places where rust starts and runs down
    for (a,b) in wins:
        for x in(a-.02,b+.02): st[int((LZ-WZ[0])*Q)-3:int((LZ-WZ[0])*Q)+3,int(np.clip((x+W/2)*Q-9,0,w-1)):int(np.clip((x+W/2)*Q+9,1,w))]=1
    for x in xs: st[:,int(np.clip((x+W/2)*Q-2,0,w-1)):int((x+W/2)*Q+3)]=np.maximum(st[:,int(np.clip((x+W/2)*Q-2,0,w-1)):int((x+W/2)*Q+3)],(nz(h,1,14,seed+3,14)>1.0-worn*.8)*.8)
    st[(nz(h,w,5,seed+4)>3.1-worn*.9)]=.9; HOLE=np.zeros((h,w),np.float32); chip=np.zeros((h,w),np.float32)
    if holes:
        P=[]; dent=np.zeros((h,w),np.float32); shiny=np.zeros((h,w),np.float32)
        for q_ in range(7):                                                      # bursts: a tight knot, and a tail that climbs away from it
            x,z=R.uniform(-W/2+.15,W/2-.4),(R.uniform(.25,.95) if q_%3 else R.uniform(.9,2.3)); a=R.normal(.25,.25)+(np.pi if R.random()<.5 else 0); g=R.uniform(.05,.12)
            for i in range(R.integers(7,18)): d=g*i*R.uniform(.5,1.4); P.append((x+np.cos(a)*d+R.normal(0,.05+.05*(i<6)),z+np.sin(a)*d+R.normal(0,.05+.04*(i<6)),R.choice([4.2,5.2,6.4,8.2],p=[.3,.35,.25,.1])))
        for q_ in range(3):                                                      # places chewed to lace
            x,z=R.uniform(-W/2+.3,W/2-.3),R.uniform(.35,.85); r0=R.uniform(.10,.17)
            for i in range(R.integers(20,34)): a=R.uniform(0,6.28); d=r0*R.random()**.7; P.append((x+np.cos(a)*d*1.5,z+np.sin(a)*d,R.choice([5.,6.5,8.5,11.])))
        for _ in range(26): P.append((R.uniform(-W/2,W/2),R.uniform(.15,2.45),R.choice([3.6,5.,6.6])))
        for x,z,r in P:
            if abs(x)>W/2-.03 or not .08<z<LZ-.05: continue
            c=(int((x+W/2)*Q),int((LZ-z)*Q)); r=r*R.uniform(.88,1.15); n=12; an=np.sort(R.uniform(0,6.28,n)); pr=r*R.uniform(1.15,3.0,n); cv2.fillPoly(chip,[np.stack([c[0]+np.cos(an)*pr,c[1]+np.sin(an)*pr*R.uniform(.7,1.3)],1).round().astype(np.int32)],1.,cv2.LINE_AA); e_=R.uniform(.62,1.); th=R.uniform(0,180)
            cv2.ellipse(shiny,(c[0]+int(R.integers(-1,2)),c[1]+1),(int(round(r*1.35+1)),int(round(r*1.3*e_+1))),th,R.uniform(0,80),R.uniform(190,330),1.,2,cv2.LINE_AA); cv2.ellipse(HOLE,c,(int(round(r)),int(round(r*e_))),th,0,360,1.,-1,cv2.LINE_AA); st[c[1]:c[1]+4,c[0]-2:c[0]+3]=max(.45,R.random())
            yy,xx=np.mgrid[max(0,c[1]-40):min(h,c[1]+40),max(0,c[0]-40):min(w,c[0]+40)]; dent[yy,xx]+=np.exp(-((xx-c[0])**2+(yy-c[1])**2)/(2.6*r)**2)*(yy-c[1])/(2.6*r)
        for _ in range(4 if W>4 else 2):                                          # rips: long tears with bent, bare lips
            x,z=R.uniform(-W/2+.4,W/2-.6),R.uniform(.25,.9); a=R.normal(.1,.5); l=R.uniform(.22,.55); t=np.linspace(0,1,9); px_=(x+W/2+np.cos(a)*l*t)*Q; py_=(LZ-z-np.sin(a)*l*t)*Q; wd_=np.sin(np.pi*t)**.8*R.uniform(5,13); up_=py_-wd_*R.uniform(.5,1.4,9); dn_=py_+wd_*R.uniform(.5,1.4,9); poly=np.concatenate([np.stack([px_,up_],1),np.stack([px_,dn_],1)[::-1]]).round().astype(np.int32); cv2.polylines(shiny,[poly],True,1.,4,cv2.LINE_AA); cv2.fillPoly(HOLE,[poly],1.,cv2.LINE_AA); cv2.polylines(chip,[poly],True,1.,9,cv2.LINE_AA); st[(py_.max()+wd_.max()).astype(int):(py_.max()+wd_.max()).astype(int)+5,int(px_.min()):int(px_.max())]=.7
        for _ in range(7 if W>4 else 4):                                         # dents: a dark hollow with a light lower lip
            x,y_=R.uniform(0,w),R.uniform(h*.55,h*.95); a_,b_=R.uniform(26,85),R.uniform(16,46); yy,xx=np.mgrid[0:h,0:w]; g_=np.exp(-(((xx-x)/a_)**2+((yy-y_)/b_)**2)); dent+=1.6*g_*(yy-y_)/b_
    run=st.copy(); k=.0
    for y in range(1,h): run[y]=np.maximum(run[y],run[y-1]*(.984+.013*(worn>.5)))
    run=gf(run,(3,1.6))*(.5+.5*sm(-.6,1.2,nz(h,w,2.2,seed+5,60))); rust=np.array([.17,.065,.028]); im=im*(1-.75*run[...,None])+rust*.75*run[...,None]
    big=sm(1.75-worn*1.2,2.6-worn*.9,nz(h,w,26,seed+6)+.5*nz(h,w,5,seed+7)+.9*sm(.5,.0,Z)); im=im*(1-big[...,None]*.85)+(rust*(1+.35*nz(h,w,3,seed+8))[...,None])*.85*big[...,None]
    scr=np.zeros((h,w),np.float32)
    for _ in range(int(60+240*worn)): x,y=R.uniform(0,w),R.uniform(0,h); a=R.normal(0,.35); l=R.uniform(8,90); cv2.line(scr,(int(x),int(y)),(int(x+l*np.cos(a)),int(y+l*np.sin(a))),float(R.uniform(.2,.8)),1,cv2.LINE_AA)
    im=im*(1-.5*scr[...,None])+np.array([.45,.43,.40])*.5*scr[...,None]
    im=im*(1-chip[...,None])+(np.array([.33,.31,.285])*(1+.2*nz(h,w,1.5,seed+9))[...,None])*chip[...,None]; ringr=gf(chip,3.5)*(1-chip); im=im*(1-.8*ringr[...,None])+rust*.8*ringr[...,None]; im=im*(1-HOLE[...,None])+.006*HOLE[...,None]
    if holes: im=im*np.clip(1+.55*np.clip(gf(dent,1.2),-1.2,1.2),.35,1.7)[...,None]; sh_=gf(shiny,.6)*(1-HOLE); im=im*(1-sh_[...,None])+np.array([.62,.61,.58])*sh_[...,None]
    if door:                                                                  # the door is a leaf of its own on the new car; here its rails
        for z in(.10,2.17): im=ln(im,-1.5,z,1.5,z,(.10,.10,.10),9); im=ln(im,-1.5,z+.02,1.5,z+.02,(.4,.4,.4),2,.6)
    grime=sm(.65,.05,Z)*(.5+.5*sm(-1,1,nz(h,w,18,seed+10))); im=im*(1-.45*grime[...,None])+np.array([.16,.145,.125])*.45*grime[...,None]
    fr=(.85 if worn<.5 else .6)*sm(1.15,2.9,nz(h,w,16,seed+11)+.7*nz(h,w,2.2,seed+12)+1.1*sm(.42,.0,Z)+(.9*sm(.14,0,np.abs(Z-.99)) if worn<.5 else 0)); im=im*(1-.8*fr[...,None])+np.array([.78,.83,.90])*.8*fr[...,None]
    return im
def plate(w,h,seed,col,rib,worn,axis=0):
    X,Y=np.meshgrid(np.arange(w)/Q,np.arange(h)/Q); im=np.ones((h,w,3),np.float32)*np.array(col); q=(X if axis==0 else Y); r=np.abs((q/rib)%1-.5)*rib; im*=(1-.55*sm(.03,.0,r)+.25*sm(.02,.0,np.abs(r-.035)))[...,None]; im*=(1+.16*nz(h,w,30,seed)+.10*nz(h,w,6,seed+1))[...,None]
    b=sm(.9-worn,2.1-worn,nz(h,w,22,seed+2)+.5*nz(h,w,4,seed+3)); return im*(1-.8*b[...,None])+np.array([.17,.068,.03])*(1+.3*nz(h,w,3,seed+4))[...,None]*.8*b[...,None]
def sign(n,seed):
    im=np.ones((n,n,3),np.float32)*np.array([.60,.58,.50]); c=n/2; Y,X=np.mgrid[0:n,0:n]; r=np.hypot(X-c,Y-c)/(n/2); im[r>.80]=(.055,.115,.27); im[(r>.79)&(r<.815)]=(.02,.03,.06); f=lambda P:[np.round(np.array(P)*n).astype(np.int32)]; ink=(.035,.045,.075); im=im.copy()
    cv2.circle(im,(int(.575*n),int(.27*n)),int(.055*n),ink,-1,cv2.LINE_AA)
    for a,b,t in(((.53,.35),(.42,.52),.085),((.42,.52),(.55,.60),.062),((.55,.60),(.47,.735),.052),((.52,.38),(.64,.47),.036),((.64,.47),(.72,.44),.03)): cv2.line(im,tuple(int(v*n) for v in a),tuple(int(v*n) for v in b),ink,int(t*n),cv2.LINE_AA)
    cv2.line(im,(int(.25*n),int(.69*n)),(int(.70*n),int(.815*n)),ink,int(.026*n),cv2.LINE_AA); cv2.line(im,(int(.70*n),int(.815*n)),(int(.745*n),int(.80*n)),ink,int(.024*n),cv2.LINE_AA); cv2.line(im,(int(.71*n),int(.44*n)),(int(.60*n),int(.74*n)),ink,int(.013*n),cv2.LINE_AA)
    im*=(1+.12*nz(n,n,30,seed)+.06*nz(n,n,5,seed+1))[...,None]; b=sm(1.0,1.9,nz(n,n,14,seed+2)+.6*nz(n,n,3,seed+3)+1.6*sm(.86,1.,r)); rust=np.array([.17,.066,.03]); st=(b>.6).astype(np.float32)*(nz(n,n,8,seed+4)>.2)
    for y in range(1,n): st[y]=np.maximum(st[y],st[y-1]*.985)
    st=gf(st,(4,1.5))*(.4+.6*sm(-.5,1,nz(n,n,2,seed+5,50))); im=im*(1-.55*st[...,None])+rust*.55*st[...,None]; im=im*(1-.9*b[...,None])+rust*(1+.3*nz(n,n,3,seed+6))[...,None]*.9*b[...,None]; fr=sm(1.1,2.1,nz(n,n,22,seed+7)+.7*nz(n,n,3,seed+8)+.9*sm(.3,.9,(X+Y)/n-1)); return im*(1-.85*fr[...,None])+np.array([.78,.83,.90])*.85*fr[...,None]
def make(worn,seed,holes):
    T=np.ones((S,S,3),np.float32)*.05; put=lambda r,im:T.__setitem__((slice(r[1],r[1]+r[3]),slice(r[0],r[0]+r[2])),im)
    put(A,wall(A[2],A[3],WX,True,seed,worn,holes)); put(C,wall(C[2],C[3],EW,False,seed+40,worn,holes)); put(D,plate(D[2],D[3],seed+80,(.30,.31,.30),.52,worn*.8)); put(E,plate(E[2],E[3],seed+90,(.055,.052,.048),.65,worn*.9)); put(SG,sign(SG[2],seed+100)); put(SW,np.ones((SW[3],SW[2],3),np.float32)*.05)
    s=np.where(T<=.0031308,T*12.92,1.055*np.maximum(T,1e-9)**(1/2.4)-.055); return (np.clip(s,0,1)*255+.5).astype(np.uint8)
if __name__=='__main__':
    for n,a in(('next',(.22,300,False)),('wreck',(.80,500,True))): cv2.imwrite(f'tmp/car_{n}.png',make(*a)[...,::-1])
