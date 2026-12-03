import json, sys, os, urllib.request
opener=urllib.request.build_opener(); opener.addheaders=[('User-Agent','level-builder/1.0')]; urllib.request.install_opener(opener)
pid, res, out = sys.argv[1], sys.argv[2], sys.argv[3]
f = json.load(urllib.request.urlopen('https://api.polyhaven.com/files/' + pid))
g = f['gltf'][res]['gltf']
d = os.path.join(out, pid); os.makedirs(d, exist_ok=True)
urllib.request.urlretrieve(g['url'], os.path.join(d, os.path.basename(g['url'])))
for rel, v in g.get('include', {}).items():
    p = os.path.join(d, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    urllib.request.urlretrieve(v['url'], p)
print(d, os.listdir(d))
