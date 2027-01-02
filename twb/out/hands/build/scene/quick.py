"""Pictures of the real scene without the browser (a few seconds, one core, no heavy turn): hands with their textures from work/, other things in plain colours.
python quick.py out.jpg [--size 960x540] [--cols 2] [--crop x,y,w,h (0..1)] + everything dump.mjs understands (--t, --rig, --hands, --src, --cam, --to, --fov, --in)"""
import sys,os,json,subprocess;B=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.dirname(B))
import numpy as np,prev
from PIL import Image,ImageDraw
a=sys.argv[1:]
def opt(k,d=None):
    if '--'+k in a: i=a.index('--'+k);v=a[i+1];del a[i:i+2];return v
    return d
size=tuple(int(x) for x in opt('size','960x540').split('x'));cols=int(opt('cols','2'));crop=opt('crop');tmp=a[0]+'.bin';subprocess.run(['node',B+'/dump.mjs',tmp]+a[1:],check=True,stderr=subprocess.DEVNULL)
prev.LIM=2048;D=np.memmap(tmp,np.uint8,'r');H=json.load(open(tmp+'.json'));R=[]
get=lambda o,n,t,k:np.frombuffer(D,t,n*k,o).reshape(-1,k)
COL={'rifle':(.50,.50,.46,.7),'radio':(.05,.06,.05,.5),'roll':(.42,.37,.28,.9),'legs':(.5,.5,.5,.9),'tin':(.4,.42,.45,.3),'cartridge':(.6,.42,.12,.3),'cigarette':(.8,.78,.74,.9),'stub':(.7,.5,.3,.9)}
for h in H:
    O=[];e=np.array(h['eye']);fw=np.array(h['fwd'])
    for o in h['ob']:
        P=get(o['p'],o['n'],'<f4',3).astype(float);F=get(o['f'],o['nf'],'<i4',3);U=get(o['u'],o['n'],'<f4',2).copy();U[:,1]=1-U[:,1];k=o['k'];n=(o['name']+o['mat']).lower();t=COL.get(k,(.5,.5,.5,.8))
        if k=='hands': t='tex_glove' if 'glove' in n else 'tex_sleeve' if 'sleeve' in n else (.05,.05,.05,.2) if 'glass' in n else 'tex_misc'
        elif any(x in n for x in('black','dark','metal','steel','barrel','suppress','bipod','magazine','bolt')): t=(.05,.05,.055,.5)
        elif 'glass' in n: t=(.03,.05,.06,.1)
        F=F[((P-e)@fw)[F].min(1)>.015]
        if len(F): O.append(dict(P=P,F=F,U=U[F],tex=t))
    im=prev.render(O,e,e+np.array(h['fwd']),h['fov'],size,up=tuple(h['up']),mode='dawn')
    if crop: x,y,w,q=map(float,crop.split(','));im=im.crop((int(x*size[0]),int(y*size[1]),int((x+w)*size[0]),int((y+q)*size[1])))
    ImageDraw.Draw(im).text((6,6),f"{h['t']}",fill=(255,255,0));R.append(im)
w,q=R[0].size;W=Image.new('RGB',(w*cols,q*((len(R)+cols-1)//cols)))
for i,r in enumerate(R): W.paste(r,((i%cols)*w,(i//cols)*q))
W.save(a[0],quality=90);os.remove(tmp);os.remove(tmp+'.json')
