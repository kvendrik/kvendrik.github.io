"""Step 6: skin of the wrist, watch strap, worn steel, dial. 2048 atlas -> work/tex_misc_{c,o,n}.png (see geo_arm.py for the places)"""
import sys;B=__file__.rsplit('/',1)[0];sys.path.insert(0,B)
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from uvt import *
W=B.rsplit('/',1)[0]+'/work/';S=2048;C=lambda r,g,b:s2l(np.array([r,g,b],'f')/255).astype('f')
mix=lambda a,b,t:a+(b-a)*t[...,None]
yy,xx=np.mgrid[0:S,0:S].astype('f');u=(xx+.5)/S;v=1-(yy+.5)/S
col=np.zeros((S,S,3),'f')+C(20,20,20);rg=np.full((S,S),.6,'f');met=np.zeros((S,S),'f');occ=np.ones((S,S),'f');H=np.zeros((S,S),'f')   # H in pixels
def nz3(x,y,z=0,sc=1,o=4,s=0,g=.5): sh=x.shape;return fbm(np.stack([x.ravel(),y.ravel(),np.full(x.size,z,'f')],1),sc,o,s,g).reshape(sh)
def reg(u0,v0,u1,v1): return slice(int(round((1-v1)*S)),int(round((1-v0)*S))),slice(int(round(u0*S)),int(round(u1*S)))
rng=np.random.default_rng(4)
# ------------------------------------------------ skin: 197 mm round, 91 mm long
r=reg(.5,0,1,.245);x=(u[r]-.503)/.494*.180;y=(v[r]-.004)/.232*.091      # y=0 is up the arm, .091 the hand side
b=np.tile(C(172,133,113),x.shape+(1,));b=mix(b,C(158,106,90),sm(nz3(x,y,0,.018,4,1),.42,.70)*.55);b=mix(b,C(196,152,126),sm(nz3(x,y,1,.012,4,5),.5,.75)*.5);b=mix(b,C(142,94,82),sm(nz3(x,y,2,.0030,3,9),.55,.8)*.30)
ph=x/.180*2*np.pi;palm=np.exp(-((np.angle(np.exp(1j*(ph-np.radians(265)))))/.7)**2);b=mix(b,C(188,146,124),palm*.45);vein=np.exp(-((nz3(x*1.0,y*.35,3,.022,3,13)-.5)/.018)**2);b=mix(b,C(128,112,108),vein*.20);H[r]+=vein*.6
c1=1-np.abs(2*nz3(x*1.0,y*1.7,4,.0016,2,15)-1);c2=1-np.abs(2*nz3(x*1.6,y*.9,5,.0011,2,19)-1);H[r]-=(sm(c1,.72,1)*.34+sm(c2,.75,1)*.30);b*=(1-.10*sm(c1,.8,1))[...,None]
im=Image.new('L',(x.shape[1]*2,x.shape[0]*2),0);dr=ImageDraw.Draw(im);w,h=im.size
for _ in range(1500):
    a=rng.uniform(0,1);d=np.cos((a*360-75)*np.pi/180)
    if rng.random()>.15+.85*max(d,0): continue
    px,py=a*w,rng.uniform(0,h);an=np.radians(rng.normal(78,16));l=rng.uniform(18,62);k=rng.normal(0,.012);pts=[]
    for t in range(9): pts.append((px,py));px+=np.cos(an)*l/8;py+=np.sin(an)*l/8;an+=k*l/8
    dr.line(pts,fill=int(rng.uniform(110,220)),width=1 if rng.random()<.6 else 2)
hair=np.asarray(im.resize((w//2,h//2),1),'f')/255;b=mix(b,C(46,33,27),hair*.75);H[r]+=hair*.6
dk=1-.5*sm(np.maximum(np.maximum(.012-y,0)/.012,np.maximum(y-.083,0)/.01));slit=(u[r]>.60)&(u[r]<.665)&(v[r]<.018);dk=np.where(slit,.16,dk)      # what one sees through the slit of the glove lies in deep shadow
col[r]=b*np.array([.80,.80,.74],'f')*dk[...,None];rg[r]=.52+.12*nz3(x,y,6,.004,3,23)+hair*.1
# ------------------------------------------------ strap: 145 mm x 20 mm, ribbed nylon; second strip = free end with holes
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',100)
for (v0,v1),tail in (((.502,.572),0),((.582,.652),1)):
    r=reg(0,v0-.004,1,v1+.004);s=(u[r]-.002)/.996*145;t=(v[r]-v0)/(v1-v0)*20-10     # mm
    s2=s+.18*(nz3(s,t,0,6,2,31)-.5);rib=np.abs(np.sin(np.pi*s2/.98));th=np.abs(np.sin(np.pi*(t/.62+.5*np.floor(s2/.98))));hh=rib**.6*(.72+.28*th**.7);fz=nz3(s,t,3,.35,3,37)
    b=np.tile(C(58,61,49),s.shape+(1,));b=mix(b,C(38,40,33),sm(nz3(s,t,1,14,4,33),.4,.7)*.7);b=b*(.42+.75*hh)[...,None]*(.7+.6*fz)[...,None];edge=sm(np.abs(t),8.9,9.9);b=mix(b,C(104,101,84),edge*(.25+.5*sm(nz3(s,t,2,3,3,39),.4,.7))*hh);b=mix(b,C(112,104,86),sm(nz3(s,t,5,9,4,41),.56,.75)*.32*(1-.6*hh))
    HH=hh*2.3+fz*.7;rr=.80+.12*fz
    for sg in (-1,1):       # seam rows near the edges
        d=np.abs(t-sg*8.0);k=np.exp(-(d/.22)**4)*sm(np.abs(((s/2.2)%1)-.5),.10,.18);ok=(s<34)|(s>112) if not tail else s<-1;b=mix(b,C(118,110,84),k*ok*.75);HH+=k*ok*1.2
    if tail:
        Lt=145*.41
        for i in range(8):
            c=7.5+i*6.6;d=np.hypot(s-c,t);b=mix(b,C(30,31,27),sm(-d,-1.55,-1.25)*.9);b=mix(b,C(5,5,5),sm(-d,-1.05,-.85));HH-=sm(-d,-1.2,-.9)*7;HH+=np.exp(-((d-1.45)/.3)**2)*1.2;rr=np.where(d<1.7,.55,rr)
    else:
        for i in range(5): c=46+i*6.6;d=np.hypot(s-c,t);b=mix(b,C(5,5,5),sm(-d,-1.05,-.85));HH-=sm(-d,-1.2,-.9)*7;HH+=np.exp(-((d-1.45)/.3)**2)*1.2
    col[r]=b;H[r]=HH;rg[r]=rr;occ[r]=.55+.45*hh
# ------------------------------------------------ worn black steel
r=reg(.5,.255,1,.495);x=u[r]*S;y=v[r]*S;sc=1-np.abs(2*nz3(x*.12,y,0,16,3,51)-1);brush=1-np.abs(2*nz3(x*.02,y,7,5,3,67)-1);b=np.tile(C(104,103,101),x.shape+(1,));w=sm(nz3(x,y,1,120,5,53,.6),.45,.68);fine=sm(nz3(x,y,2,9,3,57),.55,.72);b=mix(b,C(78,77,75),(1-w)*.75);b=mix(b,C(150,148,143),np.clip(w*.35+fine*.15+sm(sc,.95,1)*.40,0,1));b=mix(b,C(74,66,56),sm(nz3(x,y,3,60,5,59),.60,.74)*.35)
row=(v[r]-.27)/.21;ed=np.exp(-((row-.80)/.040)**2)+np.exp(-((row-.30)/.035)**2)+.8*np.exp(-((row-.58)/.02)**2);b=mix(b,C(196,193,186),np.clip(ed*sm(nz3(x,y,5,50,4,63,.6),.25,.5)*.9,0,1));col[r]=b;met[r]=.92;rg[r]=np.clip(.44+.18*nz3(x,y,4,40,4,61)-.10*w-.08*np.clip(ed,0,1),.28,1);H[r]=-sm(sc,.95,1)*.5+nz3(x,y,6,3,2,65)*.25+brush*.25
# ------------------------------------------------ hands: steel, luminous paint, red
for (a,b_),c,m_,q in (((0,.055),C(12,12,12),0,.5),((.055,.17),C(176,172,160),.25,.50),((.20,.36),C(214,206,170),0,.70),((.38,.5),C(158,52,34),0,.45)): r=reg(a,.68,b_,.98);col[r]=c;met[r]=m_;rg[r]=q
# ------------------------------------------------ dial and bezel insert, drawn 4x: +v = 12 o'clock, +u = 3 o'clock
Z=4096;pm=Z/.5/ (S*2) ;mm=.49/.0412*.001*Z*2    # pixels per mm on the 4096 sheet that covers u,v 0..0.5
im=Image.new('RGB',(Z,Z),(24,24,24));d=ImageDraw.Draw(im);lum=Image.new('L',(Z,Z),0);dl=ImageDraw.Draw(lum);c0=Z/2
def pt(r_,a): a=np.radians(a);return (c0+np.sin(a)*r_*mm,c0-np.cos(a)*r_*mm)
def disk(D,r_,f_): D.ellipse([c0-r_*mm,c0-r_*mm,c0+r_*mm,c0+r_*mm],fill=f_)
def bar(D,r0,r1,w,a,f_): a_=np.radians(a);n=np.array([np.cos(a_),np.sin(a_)])*w/2*mm;p0,p1=np.array(pt(r0,a)),np.array(pt(r1,a));D.polygon([tuple(p0-n),tuple(p0+n),tuple(p1+n),tuple(p1-n)],fill=f_)
disk(d,20.5,(70,70,70));disk(d,19.3,(33,33,34));disk(d,15.35,(112,111,108));disk(d,14.75,(26,26,26));disk(d,14.45,(52,52,51));disk(d,13.72,(31,31,30))
INK=(196,193,180);LUM=(214,209,172)
for i in range(60):
    if i<15 and i%5: bar(d,17.3,19.0,.20,i*6,INK)
    if i%5==0 and i%10 : bar(d,16.0,19.0,.42,i*6,INK)
    if i%5: bar(d,12.7,13.35,.13,i*6,INK)
    else: bar(d,12.5,13.4,.30,i*6,INK)
ft=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',int(2.75*mm))
for k in (10,20,30,40,50):
    t=Image.new('L',(int(7*mm),int(4*mm)),0);ImageDraw.Draw(t).text((t.size[0]/2,t.size[1]/2),str(k),font=ft,fill=255,anchor='mm');t=t.rotate(-k*6+(0 if k in(10,20,40,50) and k in (10,50) else 0) if k in (10,50) else -k*6+180 if k in (20,30,40) else 0,expand=True,resample=3);q=pt(17.4,k*6);im.paste(INK,(int(q[0]-t.size[0]/2),int(q[1]-t.size[1]/2)),t)
d.polygon([pt(19.0,-6.2),pt(19.0,6.2),pt(15.7,0)],fill=INK);a,b_=pt(18.0,0);d.ellipse([a-.62*mm,b_-.62*mm,a+.62*mm,b_+.62*mm],fill=LUM,outline=(30,30,30),width=int(.16*mm))
for i in range(12):
    if i==0:
        for D,f_ in ((d,LUM),(dl,255)): D.polygon([pt(12.0,-7.6),pt(12.0,7.6),pt(8.6,0)],fill=f_)
    elif i in (6,9):
        for D,f_ in ((d,LUM),(dl,255)): bar(D,8.8,12.0,1.25,i*30,f_)
    elif i!=3:
        q=pt(11.0,i*30)
        for D,f_ in ((d,LUM),(dl,255)): D.ellipse([q[0]-.88*mm,q[1]-.88*mm,q[0]+.88*mm,q[1]+.88*mm],fill=f_)
q=pt(10.2,90);d.rectangle([q[0]-1.45*mm,q[1]-1.1*mm,q[0]+1.45*mm,q[1]+1.1*mm],fill=(150,149,142));d.rectangle([q[0]-1.2*mm,q[1]-.86*mm,q[0]+1.2*mm,q[1]+.86*mm],fill=(206,204,194));d.text(q,'14',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',int(1.65*mm)),fill=(22,22,22),anchor='mm')
r=reg(0,0,.5,.5);A=s2l(np.asarray(im.resize((S//2,S//2),1),'f')/255).astype('f');lm=np.asarray(lum.resize((S//2,S//2),1),'f')/255;x=(u[r]-.25)/.49*41.2;y=(v[r]-.25)/.49*41.2;R=np.hypot(x,y);dial=R<14.4;n1=nz3(x,y,0,7,5,71,.6);n2=nz3(x,y,1,.8,3,73)
A=A*(.80+.36*n1+.14*n2)[...,None];lumc=C(196,188,146);A=mix(A,lumc*(.7+.5*nz3(x,y,2,1.2,3,75))[...,None],lm*.6);th=np.arctan2(y,x);scr=1-np.abs(2*nz3(R*9,th*9,3,8,3,77)-1);ins=(R>15.35)&(R<19.3);A=mix(A,C(120,118,112),np.where(ins,sm(scr,.93,1)*.45+sm(n1,.6,.75)*.12,0));A=mix(A,C(120,117,110),np.clip(np.exp(-((R-19.2)/.16)**2)*.7*sm(n2,.3,.7),0,1))
col[r]=A;ring=(R>14.75)&(R<15.35)|(R>19.3);met[r]=np.where(ring,.85,0);rg[r]=np.where(dial,.62,np.where(ins,.30+.18*n1,.35));occ[r]=np.where(dial,.70+.30*sm(14.4-R,0,2.6),1);H[r]=lm*3+n2*.25
# ------------------------------------------------ out
gu=np.zeros_like(H);gv=np.zeros_like(H);gu[:,1:-1]=(H[:,2:]-H[:,:-2])/2;gv[1:-1]=(H[:-2]-H[2:])/2;n=np.stack([-gu*.55,-gv*.55,np.ones_like(H)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
sv=lambda a,k:Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8')).save(W+k,compress_level=1)
sv(l2s(col),'tex_misc_c.png');sv(np.stack([occ,rg,met],-1),'tex_misc_o.png');sv(n*.5+.5,'tex_misc_n.png')
