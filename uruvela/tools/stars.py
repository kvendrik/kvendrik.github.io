"""The naked-eye sky over Uruvela (24.7 N) before dawn on a full moon in spring, about 528 BCE: HIP stars precessed from J2000, world axes east=-z north=-x up=+y.
usage: stars.py stars.6.json OUT.bin"""

import sys, json

sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np
from pack import pack

g = json.load(open(sys.argv[1]))['features']
ra, de = np.radians(np.array([f['geometry']['coordinates'] for f in g], float)).T
mag = np.array([f['properties']['mag'] for f in g], float)
bv = np.array([float(f['properties'].get('bv') or 0.6) for f in g])
D = np.pi / 180
v = np.c_[np.cos(de) * np.cos(ra), np.cos(de) * np.sin(ra), np.sin(de)]
T = (-527 - 2000) / 100
s = D / 3600  # Lieske 1976 precession angles
zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T**3) * s
zz = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T**3) * s
th = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T**3) * s
Rz = lambda a: np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
Ry = lambda a: np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
v = v @ (Rz(zz) @ Ry(-th) @ Rz(zeta)).T
phi = 24.7 * D
LST = 278.8 * D
H = LST - np.arctan2(v[:, 1], v[:, 0])
d = np.arcsin(v[:, 2])
up = np.sin(phi) * np.sin(d) + np.cos(phi) * np.cos(d) * np.cos(H)
east = -np.cos(d) * np.sin(H)
north = np.cos(phi) * np.sin(d) - np.sin(phi) * np.cos(d) * np.cos(H)
W = np.c_[-north, up, -east]
o = np.argsort(mag)
print(len(o), 'stars; brightest above horizon:')
names = [f.get('id') for f in g]
for i in [i for i in o if W[i, 1] > 0.1][:8]:
    print(
        names[i],
        mag[i],
        'alt',
        round(np.degrees(np.arcsin(W[i, 1]))),
        'az',
        round(np.degrees(np.arctan2(-W[i, 2], -W[i, 0])) % 360),
    )
pack(
    sys.argv[2],
    dict(
        d=np.round(W[o] * 32767).astype(np.int16),
        m=np.round(np.clip((mag[o] + 1.6) / 8, 0, 1) * 255).astype(np.uint8),
        c=np.round(np.clip((bv[o] + 0.4) / 2.4, 0, 1) * 255).astype(np.uint8),
    ),
    dict(pole=[-round(float(np.cos(phi)), 5), round(float(np.sin(phi)), 5), 0]),
)
