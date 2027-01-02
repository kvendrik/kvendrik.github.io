import json,sys,urllib.request,os
from concurrent.futures import ThreadPoolExecutor
O='/tmp/twb/out/legs/tmp/dl/'
def go(a):
    n,u=a.split('=')
    f=O+n+'/'+n+'.glb'; os.makedirs(O+n,exist_ok=True)
    if os.path.exists(f): return n,'have'
    try:
        d=json.load(urllib.request.urlopen('https://api.sketchfab.com/v3/models/'+u+'/download',timeout=25))
        m=json.load(urllib.request.urlopen('https://api.sketchfab.com/v3/models/'+u,timeout=25))
        json.dump({'uid':u,'name':m['name'],'author':m['user']['displayName'],'profile':m['user']['profileUrl'],'url':m['viewerUrl'],'license':m['license'],'published':m['publishedAt'],'description':m['description'][:1500]},open(O+n+'/source.json','w'),indent=1)
        b=urllib.request.urlopen(d['glb']['url'],timeout=50).read(); open(f,'wb').write(b)
        return n,len(b)//1000,'kB',m['license']['label'],'|',m['name'],'|',m['description'].replace('\n',' ')[:230]
    except Exception as e: return n,'ERR',e
with ThreadPoolExecutor(1) as ex:
    for r in ex.map(go,sys.argv[1:]): print(*r)
