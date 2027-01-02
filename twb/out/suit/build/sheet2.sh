$PY simclay.py ../clay.jpg $(for i in $@; do echo ../sim/$i.npz; done);$PY -c "
from PIL import Image
i=Image.open('../clay.jpg');n=i.height//480;k=(n+1)//2;o=Image.new('RGB',(1920,480*k))
for q in range(n): o.paste(i.crop((0,q*480,960,q*480+480)),((q//k)*960,(q%k)*480))
o.save('../clay.jpg',quality=88)"
