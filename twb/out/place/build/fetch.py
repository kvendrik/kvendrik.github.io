# downloads CC0 models/textures from Poly Haven into dl/<id>/ ; usage: python -I fetch.py m:rock_face_01:2k t:snow_02:2k
import sys,os,json,urllib.request as U,concurrent.futures as C
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','dl')
def get(u,p):
    if os.path.exists(p): return
    os.makedirs(os.path.dirname(p),exist_ok=True)
    for k in range(4):
        try:
            r=U.Request(u,headers={'User-Agent':'asset-fetch/1.0'}); d=U.urlopen(r,timeout=60).read(); open(p+'.t','wb').write(d); os.rename(p+'.t',p); return
        except Exception as e: err=e
    print('FAILED',u,err)
jobs=[]
for a in sys.argv[1:]:
    k,i,res=a.split(':'); f=json.loads(U.urlopen(U.Request('https://api.polyhaven.com/files/'+i,headers={'User-Agent':'asset-fetch/1.0'}),timeout=60).read()); d=os.path.join(D,i)
    if k=='m':
        g=f['gltf'][res]['gltf']; jobs.append((g['url'],os.path.join(d,i+'.gltf')))
        for n,x in g['include'].items(): jobs.append((x['url'],os.path.join(d,n)))
    else:
        for key,out in(('Diffuse','diff'),('nor_gl','nor'),('Rough','rough'),('Displacement','disp'),('AO','ao')):
            if key in f and res in f[key]:
                e='png' if key=='Displacement' and 'png' in f[key][res] else 'jpg'
                if e in f[key][res]: jobs.append((f[key][res][e]['url'],os.path.join(d,out+'.'+e)))
with C.ThreadPoolExecutor(8) as x: list(x.map(lambda j:get(*j),jobs))
print(len(jobs),'files')
