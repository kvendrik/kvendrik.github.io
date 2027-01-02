# sheet.py out cols w a.png b.png ... : contact sheet
import sys;from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);I=[Image.open(f).convert('RGB') for f in sys.argv[4:]];I=[i.resize((w,int(i.height*w/i.width)),3) for i in I];h=max(i.height for i in I);S=Image.new('RGB',(w*c,h*-(-len(I)//c)))
for k,i in enumerate(I):S.paste(i,(k%c*w,k//c*h))
S.save(o)
