# cmp.py <dir> <out>: crops of our pictures at 44.4 and 67.3 in the size of the sheet nowcrop
import sys; from PIL import Image
def c(f,b,w): im=Image.open(f).convert('RGB').crop(b); return im.resize((w,int(im.height*w/im.width)),3)
b=sys.argv[1]+'/'
L=[c(b+'44.4.png',(520,150,1120,560),1280),c(b+'44.4.png',(960,240,1680,680),1280),c(b+'67.3.png',(690,220,1290,660),1280),c(b+'67.3.png',(1230,280,1920,760),1280)]
h=[max(L[0].height,L[1].height),max(L[2].height,L[3].height)]
s=Image.new('RGB',(2560,sum(h))); s.paste(L[0],(0,0)); s.paste(L[1],(1280,0)); s.paste(L[2],(0,h[0])); s.paste(L[3],(1280,h[0])); s.save(sys.argv[2],quality=90)
