# before | after | difference x4 : python3 pair.py out.jpg dirA dirB width name name ...
import sys,numpy as np
from PIL import Image,ImageDraw
out,*D=sys.argv[1:3];
dirs=sys.argv[2].split(',');w=int(sys.argv[3]);names=sys.argv[4:]
rows=[]
for n in names:
    c=[Image.open(f'{d}/{n}.jpg').convert('RGB') for d in dirs];h=c[0].height*w//c[0].width
    a=[np.asarray(x.resize((w,h),Image.LANCZOS),np.int32) for x in c]
    print(n,[round(float(np.abs(a[0]-x).mean()),2) for x in a[1:]])
    rows.append(np.concatenate(a+([np.clip(np.abs(a[0]-a[1])*4,0,255)] if len(a)==2 else []),1))
Image.fromarray(np.concatenate(rows).astype(np.uint8)).save(out,quality=90)
