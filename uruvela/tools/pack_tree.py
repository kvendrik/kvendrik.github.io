"""tree.npz -> tree.bin  (usage: pack_tree.py TREE.npz OUT.bin)"""

import sys, numpy as np
from scipy.spatial import Delaunay
from pack import *

d = np.load(sys.argv[1])
v, n, f = d['v'], d['n'], d['f'].astype(np.int64)
# break the crown into clumps with sky between them: carve twigs and leaves by a smooth 3-D noise
from scipy.ndimage import gaussian_filter, map_coordinates

rng = np.random.default_rng(4)
N = 64
vol = sum(
    w
    * (lambda g: (g - g.mean()) / g.std())(
        gaussian_filter(rng.normal(size=(N, N, N)), sg, mode='wrap')
    )
    for sg, w in ((3.4, 1.0), (1.5, 0.55))
)
vol /= vol.std()
C0 = np.array([0, 9.2, 0])
field = lambda p: map_coordinates(vol, ((p * [1, 1.25, 1]) / 0.5).T % N, order=1, mode='grid-wrap')


def keep(p, bias):
    e = np.linalg.norm((p - C0) / [12.4, 8.4, 12.4], axis=1)
    return field(p) + bias > np.interp(e, [0.35, 0.75, 0.92, 1.05], [-1.6, -0.95, -0.18, 0.75])


PT = list(d['parts'])
s3 = sum(PT[:3])
tw = f[s3:]
tw = tw[keep(v[tw].mean(1), 0.28) | (np.abs(v[tw].mean(1)[:, 1] - 3.2) < 1.2)]
f = np.vstack([f[:s3], tw])
PT[3] = len(tw)
lk = keep(d['lp'], 0) | ((d['lp'][:, 1] < 4.2) & (np.hypot(d['lp'][:, 0], d['lp'][:, 2]) < 9))
L0 = {k: d[k][lk] for k in ('lp', 'lq', 'ls', 'lv')}
L0['lv'] = np.clip(L0['lv'] * 1.12, 0, 1)
print('kept leaves', lk.mean(), 'twigs', len(tw) / d['parts'][3])
f, o = reorder(f, v, PT)
v, n = v[o], n[o]
q, qm = quant(v)
light = np.stack([np.clip(d['vis'][o], 0, 1), np.clip(d['ao'][o], 0, 1)], 1)
s = np.argsort(morton(L0['lp']))
lp, lm = quant(L0['lp'][s])
lq = L0['lq'][s]
lq = lq / np.linalg.norm(lq, axis=1, keepdims=True)
size = L0['ls'][s]
# leaf outlines (leaf space, +y to the tip)
half = np.array(
    [
        (0, 0),
        (0.055, -0.030),
        (0.13, -0.050),
        (0.25, -0.040),
        (0.375, 0.035),
        (0.455, 0.15),
        (0.478, 0.28),
        (0.450, 0.42),
        (0.378, 0.56),
        (0.272, 0.69),
        (0.168, 0.80),
        (0.092, 0.89),
        (0.049, 0.97),
        (0.030, 1.06),
        (0.019, 1.18),
        (0.011, 1.32),
        (0, 1.47),
    ]
)
from scipy.interpolate import CubicSpline

t = np.r_[0, np.cumsum(np.hypot(*np.diff(half, axis=0).T))]
R = CubicSpline(t, half)(np.linspace(0, t[-1], 90))


def mesh(right, mid):
    """right: outline points of the right half, base to tip; mid: midrib heights"""
    P = [(0, y) for y in mid] + [tuple(p) for p in right] + [(-p[0], p[1]) for p in right]
    P = np.array(P)
    T = Delaunay(P).simplices
    from matplotlib.path import Path

    poly = np.vstack([[(0, mid[0])], right, [(0, mid[-1])], (right * [-1, 1])[::-1]])
    c = P[T].mean(1)
    T = T[Path(poly).contains_points(c)]
    a = P[T]
    cr = (a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 1, 1] - a[:, 0, 1]) * (
        a[:, 2, 0] - a[:, 0, 0]
    )
    T[cr < 0] = T[cr < 0][:, ::-1]
    return P, T


far = mesh(np.array([(0.30, -0.03), (0.475, 0.27), (0.20, 0.77)]), [0.0, 1.38])
near = mesh(
    np.array(
        [
            (0.12, -0.048),
            (0.33, -0.005),
            (0.47, 0.22),
            (0.42, 0.49),
            (0.23, 0.735),
            (0.072, 0.925),
            (0.02, 1.17),
        ]
    ),
    [0, 0.22, 0.5, 0.8, 1.08, 1.45],
)
# hero: outline plus an interior lattice
out = np.vstack([R[1:-1], [(0, 1.468)], (R[1:-1] * [-1, 1])[::-1], [(0, 0)]])
from matplotlib.path import Path

ph = Path(out)
g = np.array(
    [
        (x, y + (i % 2) * 0.02)
        for i, x in enumerate(np.arange(-0.48, 0.481, 0.04))
        for y in np.arange(-0.05, 1.45, 0.04)
    ]
)
mr = np.array([(0, y) for y in np.arange(0.04, 1.46, 0.04)])
g = g[ph.contains_points(g, radius=-0.012) & (np.abs(g[:, 0]) > 0.012)]
from scipy.spatial import cKDTree

g = g[cKDTree(out).query(g)[0] > 0.014]
P = np.vstack([out, mr, g])
T = Delaunay(P).simplices
T = T[ph.contains_points(P[T].mean(1))]
a = P[T]
cr = (a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 1, 1] - a[:, 0, 1]) * (
    a[:, 2, 0] - a[:, 0, 0]
)
T = T[np.abs(cr) > 1e-7]
cr = cr[np.abs(cr) > 1e-7]
T[cr < 0] = T[cr < 0][:, ::-1]
hero = (P, T)
print(
    'leaf tris',
    [len(x[1]) for x in (far, near, hero)],
    'wood',
    len(f),
    'verts',
    len(v),
    'leaves',
    len(lp),
)
arr = dict(
    p=q,
    n=oct8(n),
    l=np.round(light * 255).astype(np.uint8),
    i=f.reshape(-1),
    lp=lp,
    lq=np.round(lq * 127).astype(np.int8),
    ls=np.round(np.clip(size / 0.25, 0, 1) * 255).astype(np.uint8),
    lv=np.round(np.clip(L0['lv'][s], 0, 1) * 255).astype(np.uint8),
    ground=np.round(np.clip(d['ground'], 0, 1) * 255).astype(np.uint8),
)
for k, (P, T) in dict(far=far, near=near, hero=hero).items():
    arr[k + 'P'] = P.astype(np.float32)
    arr[k + 'I'] = T.astype(np.uint16).reshape(-1)
pack(
    sys.argv[2],
    arr,
    dict(p=qm, lp=lm, parts=[int(x) for x in PT], groundSize=64),
    delta=('p', 'i', 'lp', 'l', 'n', 'lv'),
)
