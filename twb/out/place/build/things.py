# what he did to the snow with his body: the bed he swept and pressed flat for the canvas, the hollow he sits in, the places of his boots. One source for the picture (nearfield.py) and for the net (pack.py).
# x right, y = -z (metres), as in nearfield.py. places come from src/shots/0-places.js: C.ROLL, C.SEAT
import numpy as np
LEVEL=-.005                                                                  # height of the bed = C.ground under the middle of the canvas
BED=(-.025,.985,.475,.275)                                                    # middle x,y and half sizes; the canvas itself covers x -.475..425, y .735..1.225
BOOTS=[(.159,.5875,.064,False),(-.178,.5775,-.076,True)]                      # middle of the sole x,y, turned (rad, toes out), left. measured on legs.glb (out/props/build/soles.py); its soles stand at -.0100
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def wave(X,Y,lam,seed,n=7):
    r=np.random.default_rng(seed); o=0
    for _ in range(n): a=r.uniform(0,6.283); k=2*np.pi/(lam*r.uniform(.7,1.5)); o=o+np.sin(k*(X*np.cos(a)+Y*np.sin(a))+r.uniform(0,6.283))
    return (o/np.sqrt(n/2)).astype(np.float32)
def bed(X,Y):
    "distance to the edge of the swept bed, metres, negative inside"
    x,y,a,b=BED; r=.17; a=a+.03; b=b+.02; dx=np.abs(X-x)-(a-r); dy=np.abs(Y-y)-(b-r); return (np.hypot(np.maximum(dx,0),np.maximum(dy,0))+np.minimum(np.maximum(dx,dy),0)-r+.020*wave(X,Y,.42,5)+.011*wave(X,Y,.16,12)+.005*wave(X,Y,.06,6)).astype(np.float32)
def sole(X,Y,x,y,a,left):
    dx,dy=X-x,Y-y; u=dx*np.sin(a)+dy*np.cos(a); v=(dx*np.cos(a)-dy*np.sin(a))*(1 if left else -1); w=np.interp(u,[-.150,-.142,-.12,-.08,-.03,.02,.07,.11,.138,.150],[0,.026,.040,.042,.042,.048,.055,.053,.036,0]); d=np.abs(v)-w; d=np.where(u>.097,np.hypot(u-.097,v)-.053,np.where(u<-.109,np.hypot(u+.109,v)-.041,d)); return d.astype(np.float32)      # round toe and heel
def form(X,Y):
    """-> keep (0..1, how much of the old ground stays), h (what the ground is where it does not), add (put on top of everything)"""
    d=bed(X,Y); keep=sm(-.015,.095,d+.012*wave(X,Y,.10,13)); h=np.full(X.shape,LEVEL,np.float32)
    # pushed-up snow round the bed: most at the far side and on the right, where the arm swept it to; nothing towards him
    side=np.clip(.35+.65*sm(-.10,.35,X)+.55*sm(1.05,1.22,Y)-.9*sm(.86,.76,Y),0,1.2); add=(.015*np.exp(-((d-.050)/.032)**2)*side*np.clip(.65+.45*wave(X,Y,.11,7),.1,1.5)).astype(np.float32)
    # where he sits: his weight has pressed a hollow, the snow has come up round it. The underside of the trousers lies at -.011 (soles.py)
    q=np.sqrt((X/.185)**2+((Y-.055)/.125)**2)+.05*wave(X,Y,.12,10); i=sm(1.06,.86,q); keep=keep*(1-i); h=np.where(i>0,-.0125+.0015*wave(X,Y,.08,11),h); add+=.013*np.exp(-((q-1.24)/.17)**2)*np.clip(.7+.45*wave(X,Y,.13,8),.1,1.4)*(1-i)
    for x,y,a,l in BOOTS:
        s=sole(X,Y,x,y,a,l); i=sm(.004,-.012,s); keep=keep*(1-i); h=np.where(i>0,-.0095,h); add+=.010*np.exp(-((s-.020)/.015)**2)*np.clip(.75+.4*wave(X,Y,.07,9),.15,1.4)*(1-i); add+=.004*np.exp(-((s-.05)/.03)**2)*(1-i)
    return keep.astype(np.float32),h.astype(np.float32),add.astype(np.float32)
if __name__=='__main__':
    X,Y=np.meshgrid(np.linspace(-1.2,1.2,481),np.linspace(1.6,-.4,401)); k,h,a=form(X.astype(np.float32),Y.astype(np.float32)); print('add mm',(a.min()*1e3).round(1),(a.max()*1e3).round(1),'bed share',(k<.5).mean().round(3))
    from PIL import Image; Image.fromarray((np.clip(np.concatenate([k,.5+a*12],1),0,1)*255).astype(np.uint8)).save('tmp/things.png')
