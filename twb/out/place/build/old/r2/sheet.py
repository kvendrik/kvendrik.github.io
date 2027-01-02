import sys
from PIL import Image,ImageDraw
Image.MAX_IMAGE_PIXELS=None
out=sys.argv[1];n=int(sys.argv[2]);S=int(sys.argv[3]);fs=sys.argv[4:]
W=Image.new('RGB',(n*S,((len(fs)+n-1)//n)*S))
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGB');im.thumbnail((S,S));W.paste(im,(i%n*S,i//n*S));ImageDraw.Draw(W).text((i%n*S+4,i//n*S+4),f.split('/')[-2]+'/'+f.split('/')[-1],fill=(255,0,0))
W.save(out)
