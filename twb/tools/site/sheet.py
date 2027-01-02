import sys,os
from PIL import Image
L=sys.argv[2:];c=5;r=-(-len(L)//c);z=380;S=Image.new('RGB',(c*z,r*z),'#17150f')
for k,n in enumerate(L):
    f=f'tools/site/site/models/{n}.webp'
    if os.path.exists(f): i=Image.open(f).convert('RGBA').resize((z,z));S.paste(i,(k%c*z,k//c*z),i)
S.save(sys.argv[1],quality=88)
