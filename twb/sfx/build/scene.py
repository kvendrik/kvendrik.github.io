# python3 scene.py out.png a.wav ... : whole scenes, wide: spectrum over time, loudness (short, 50 ms, white; phone: green), one under the other
import sys;from look import *
PH=mul(hp(230,3),lp(12000,1));ims=[]
for s in sys.argv[2:]:
    p,_,c=s.partition('@');a=load(p)
    if c:f,_,l=c.partition('+');a=a[int(float(f)*SR):int((float(f)+float(l))*SR)]
    I=view(a,p.split('/')[-1],1400,270);d=ImageDraw.Draw(I);k=filt(a,lambda F:hp(38,2)(F)*(1+(db(4)-1)*(F**2/(F**2+1500**2))));e=20*np.log10(env(k,50)+1e-7);b=20*np.log10(env(filt(k,PH),50)+1e-7);y=lambda q:269-(np.clip(q,-70,0)+70)/70*269;hop=len(a)/1400
    for v,col in((b,(90,255,90)),(e,(255,255,0))):d.line([(x,y(v[min(len(v)-1,int((x+.5)*hop))])) for x in range(1400)],fill=col,width=1)
    for q in(-10,-20,-30,-40,-50):d.text((1372,y(q)-7),str(q),fill=(255,255,255),font=FT);d.line([(1360,y(q)),(1370,y(q))],fill=(255,255,255))
    ims.append(I)
O=Image.new('RGB',(1406,len(ims)*276),(70,70,70))
for i,m in enumerate(ims):O.paste(m,(3,i*276+3))
O.save(sys.argv[1])
