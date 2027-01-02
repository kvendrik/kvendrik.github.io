from PIL import Image
R='/tmp/twb/ref/';W='/tmp/twb/out/props/work/'
for n,f,b in [('r_cig','open1-smoke',(1420,440,1720,800)),('r_stub','open2-tin',(1360,420,1660,600)),('r_tin','open2-tin',(960,470,1440,1000)),('r_radio','open2-tin',(1460,780,2100,1530)),('r_roll','open3-unfold',(760,760,2340,1530)),('r_loops','open3-unfold',(1440,980,1760,1220)),('r_round','open5-round',(1580,860,2040,1120))]:
    im=Image.open(R+f+'.jpg').crop(b);s=1400/max(im.size);
    if s>1: im=im.resize((int(im.width*s),int(im.height*s)),3)
    im.save(W+n+'.png')
