import json, sys, urllib.request, os, subprocess
opener=urllib.request.build_opener(); opener.addheaders=[('User-Agent','portal-texture-fetch/1.0')]; urllib.request.install_opener(opener)
OUT_DL, OUT = sys.argv[1], sys.argv[2]
# name -> (polyhaven id, output size px)
SETS = {
  'wall':   ('cracked_concrete_wall', 2048),
  'wall2':  ('concrete_wall_003', 1024),
  'floor':  ('large_floor_tiles_02', 2048),
  'brick':  ('brick_4', 1024),
  'wood':   ('weathered_brown_planks', 1024),
  'soil':   ('brown_mud_leaves_01', 1024),
  'ground': ('rocky_trail_02', 1024),
  'rust':   ('rust_coarse_01', 512),
}
def get(url, path):
    if not os.path.exists(path):
        urllib.request.urlretrieve(url, path)
for name, (pid, size) in SETS.items():
    files = json.load(urllib.request.urlopen('https://api.polyhaven.com/files/' + pid))
    for key, short in [('Diffuse', 'diff'), ('nor_gl', 'nor'), ('arm', 'arm')]:
        if key not in files: print('missing', pid, key); continue
        url = files[key]['2k']['jpg']['url']
        src = os.path.join(OUT_DL, f'{pid}_{short}.jpg'); get(url, src)
        dst = os.path.join(OUT, f'{name}_{short}.jpg')
        q = '88' if short == 'nor' else '80'
        subprocess.run(['convert', src, '-resize', f'{size}x{size}', '-quality', q, '-strip', dst], check=True)
        print(dst, os.path.getsize(dst)//1024, 'KB')
h = json.load(urllib.request.urlopen('https://api.polyhaven.com/files/kloppenheim_06_puresky'))
get(h['hdri']['1k']['hdr']['url'], os.path.join(OUT, 'sky_1k.hdr'))
print('sky', os.path.getsize(os.path.join(OUT, 'sky_1k.hdr'))//1024, 'KB')
