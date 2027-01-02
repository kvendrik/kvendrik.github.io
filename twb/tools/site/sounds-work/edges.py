import sys,numpy as np;G=sys.argv[1];src=open(G+'/tools/site/parts/sounds.py').read();ns={'__name__':'t','__file__':G+'/tools/site/parts/sounds.py'};exec(compile(src,'s','exec'),ns);S=ns['opening']();h=S['hands'];SR=S['sr'];pk=ns['peak']
from PIL import Image,ImageDraw
H=ns['HANDS'];cw,ch=460,120;im=Image.new('RGB',(cw*3,ch*8),'#111');d=ImageDraw.Draw(im)
for i,(n,l,a,b) in enumerate(H):
    x0,y0=i%3*cw,i//3*ch;w=h[int((a-.5)*SR):int((b+.5)*SR)];T=b-a+1;N=cw-10;q=len(w)//N;d.rectangle([x0+.5/T*N,y0+14,x0+(.5+b-a)/T*N,y0+ch-4],fill='#234')
    for k in range(N):
        v=max(0,pk(w[k*q:(k+1)*q])+70)/70*(ch-20);d.line([x0+k,y0+ch-4-v,x0+k,y0+ch-4],fill='#ddd')
    d.text((x0+4,y0+1),f'{n}  {a}-{b}',fill='#fb6');print(n,'peak',round(pk(h[int(a*SR):int(b*SR)]),1),'| at the cut in',round(pk(h[int((a-.02)*SR):int((a+.02)*SR)]),1),'| out',round(pk(h[int((b-.02)*SR):int((b+.02)*SR)]),1))
im.save(G+'/tools/site/sounds-work/edges.png')
