"""Sort the scan of a seated monk into skin, robe and the pieces of each.
usage: body_seg.py MONK.glb seg.npz"""

import sys
import numpy as np, trimesh, io
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as CC

s = trimesh.load(sys.argv[1], process=False)
V = []
F = []
UV = []
o = 0
im = None
for n in s.graph.nodes_geometry:
    M, g = s.graph[n]
    m = s.geometry[g]
    v = trimesh.transform_points(m.vertices, M)
    V.append(v)
    F.append(m.faces + o)
    UV.append(m.visual.uv)
    o += len(v)
    if im is None:
        im = np.asarray(m.visual.material.baseColorTexture.convert('RGB')).astype(np.float32) / 255
V = np.concatenate(V)
F = np.concatenate(F)
UV = np.concatenate(UV)
print(V.shape, F.shape, im.shape, V.min(0), V.max(0))
h, w = im.shape[:2]
px = np.clip((UV[:, 0] % 1 * w).astype(int), 0, w - 1)
py = np.clip(((1 - UV[:, 1] % 1) * h).astype(int), 0, h - 1)
C = im[py, px]
key = np.round(V * 2e4).astype(np.int64)
u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
inv = inv.ravel()
W = V[first]
T = inv[F]
T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 2] != T[:, 0])]
cnt = np.bincount(inv)
col = np.stack([np.bincount(inv, C[:, k]) / cnt for k in range(3)], 1)
print('welded', len(W), len(T))
sat = (col.max(1) - col.min(1)) / np.maximum(col.max(1), 1e-3)
A = coo_matrix((np.ones(len(T) * 3), (T.ravel(), np.roll(T, 1, 1).ravel())), (len(W),) * 2).tocsr()
A = ((A + A.T) > 0).astype(np.float32)
D = np.asarray(A.sum(1)).ravel()
for _ in range(12):
    sat = (sat + A @ sat / np.maximum(D, 1)) / 2
skin = sat < 0.60
print('hist', np.histogram(sat, 10, (0, 1))[0].tolist())
fs = skin[T].all(1)
t = T[fs]
n, l = CC(
    coo_matrix((np.ones(len(t) * 3), (t.ravel(), np.roll(t, 1, 1).ravel())), (len(W),) * 2),
    directed=False,
)
c = np.bincount(l[skin], minlength=n)
for i in np.argsort(-c)[:12]:
    m = (l == i) & skin
    if m.sum() > 150:
        print(i, m.sum(), np.round(W[m].min(0), 2).tolist(), np.round(W[m].max(0), 2).tolist())
np.savez(
    sys.argv[2],
    V=W.astype(np.float32),
    T=T,
    col=col.astype(np.float32),
    sat=sat.astype(np.float32),
    lab=l,
    skin=skin,
)
