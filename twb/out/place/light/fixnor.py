# once: the directions of the lit parts (door leaf, sign, irons) were packed in Blender's axes; ledge.js wants x right, y up, z towards him. kit.py turns them itself since then
from kit import *
J=json.load(open(DST+'station2.json')); b=bytearray(gzip.decompress(open(DST+'station2.bin','rb').read()))
assert not J.get('nor'); 
for k,q in J['parts'].items():
    if 'nor' in q: o,n=q['nor']; a=np.frombuffer(b,np.int8,n,o).reshape(-1,4).copy(); c=a.copy(); c[:,1]=a[:,2]; c[:,2]=-np.clip(a[:,1],-127,127); b[o:o+n]=c.tobytes(); print(k,n//4)
J['nor']='turned'; open(DST+'station2.bin.tmp','wb').write(gzip.compress(bytes(b),9,mtime=0)); os.replace(DST+'station2.bin.tmp',DST+'station2.bin'); open(DST+'station2.json.tmp','w').write(json.dumps(J)); os.replace(DST+'station2.json.tmp',DST+'station2.json')
