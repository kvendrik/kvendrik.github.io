# how much smaller the pictures of the models would be as webp (the computer has memory for some of them)
import json,struct,io,os,sys
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
O='/tmp/twb/';tot=[0,0,0]
for f in sys.argv[1:]:
    b=open(O+f,'rb').read();n,=struct.unpack('<I',b[12:16]);J=json.loads(b[20:20+n]);B=b[28+n:]
    h=json.loads(open(O+'pack-new/'+f+'.json','rb').readline().decode()[1:].rstrip().rstrip(','))['parts'][1:]
    for i,(im,p) in enumerate(zip(J['images'],h)):
        v=J['bufferViews'][im['bufferView']];o=v.get('byteOffset',0);a=Image.open(io.BytesIO(B[o:o+v['byteLength']]));w0=a.size;m={'assets/opening/props.glb':756}.get(f,1020);k=min(1,m/max(a.size));a=a.resize((round(a.size[0]*k),round(a.size[1]*k)),Image.LANCZOS);q=io.BytesIO();a.save(q,'WEBP',quality=82,method=4)
        r=(p['n'],len(q.getvalue()),a.size[0]*a.size[1]*4*1.33);print(f'{os.path.basename(f)} {p["name"]} {w0} ktx {r[0]/1e3:.0f} webp@{m} {r[1]/1e3:.0f} KB card {r[2]/1e6:.1f} MB');tot=[x+y for x,y in zip(tot,r)]
print([round(x/1e6,1) for x in tot])
