"""Seated body for the first-person view: robe, legs and feet of the scan; head and hands removed, the lap closed with cloth, light baked per vertex.
usage: body.py seg.npz OUT.bin   (run body_seg.py first).  Output frame: metres, floor at 0, he faces -z."""

import sys, time

sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np, trimesh, fast_simplification as fs
from pack import pack, quant, oct8, reorder
from scipy.interpolate import griddata
from scipy.ndimage import gaussian_filter as G
from scipy.spatial import cKDTree
from trimesh.ray.ray_pyembree import RayMeshIntersector as RMI

z = np.load(sys.argv[1])
V, T, col, sat, l, skin = [z[k] for k in ('V', 'T', 'col', 'sat', 'lab', 'skin')]
t0 = time.time()
big = np.bincount(l[skin]).argmax()
m = skin & (l == big)
x, y, zz = V.T
dl = (
    (m & ((y < 0.16) | (y > 0.31) | ((y > 0.24) & (np.abs(x - 0.03) < 0.17))))
    | ((y > 0.36) & (np.abs(x - 0.03) < 0.2))
    | (y > 0.47)
)
A = dl.copy()
for _ in range(5):
    f = A[T].any(1)
    g = np.zeros(len(V), bool)
    g[T[f].ravel()] = 1
    A |= g & (y < 0.16) & (y > -0.72)
t = T[~A[T].any(1)]
M = trimesh.Trimesh(V, t, process=False)
part = max(M.split(only_watertight=False, repair=False), key=lambda p: len(p.faces))
tr = cKDTree(V)
si = tr.query(part.vertices)[1]
pv, pf, ps = part.vertices.copy(), part.faces, skin[si].astype(np.float32)
pv2, pf2 = fs.simplify(pv.astype(np.float32), pf.astype(np.int64), target_count=62000)
ps2 = ps[cKDTree(pv).query(pv2)[1]]
print('body', len(pv2), len(pf2), round(time.time() - t0, 1))
# lap: a sheet of cloth just under what is left, spanning the gap where the hands were
gx, gz = np.meshgrid(np.linspace(-0.56, 0.56, 113), np.linspace(-0.14, 0.50, 65))
low = pv[(pv[:, 1] < -0.36)]
c = np.stack([np.round((low[:, 0] + 0.56) / 0.01), np.round((low[:, 2] + 0.14) / 0.01)], 1).astype(
    int
)
ok = (c[:, 0] >= 0) & (c[:, 0] < 113) & (c[:, 1] >= 0) & (c[:, 1] < 65)
H = np.full(gx.shape, -9.0)
np.maximum.at(H, (c[ok, 1], c[ok, 0]), low[ok, 1])
kn = H > -0.86
F = H.copy()
F[~kn] = griddata(
    np.c_[gx[kn], gz[kn]], H[kn], np.c_[gx[~kn], gz[~kn]], method='linear', fill_value=-0.75
)
for _ in range(400):
    L = (np.roll(F, 1, 0) + np.roll(F, -1, 0) + np.roll(F, 1, 1) + np.roll(F, -1, 1)) / 4
    F = np.where(kn, F, L)
F = np.where(kn, F - 0.018, F - 0.010)
fold = 0.012 * np.sin(gx * 23 + gz * 31 + 3 * np.sin(gx * 7)) + 0.007 * np.sin(
    gx * 61 - gz * 17 + 2 * np.sin(gz * 19)
)
F = G(F, 1.2) + np.where(kn, 0, fold) * np.clip(G((~kn).astype(float), 2) * 1.6, 0, 1)
n0 = F.size
idx = np.arange(n0).reshape(F.shape)
a, b, c_, d = idx[:-1, :-1], idx[:-1, 1:], idx[1:, :-1], idx[1:, 1:]
lt = np.concatenate(
    [np.stack([a, c_, b], -1).reshape(-1, 3), np.stack([b, c_, d], -1).reshape(-1, 3)]
)
lv = np.c_[gx.ravel(), F.ravel(), gz.ravel()]
keep = (F.ravel() > -0.88)[lt].all(1)
lt = lt[keep]
P = np.r_[pv2, lv]
I = np.r_[pf2, lt + len(pv2)]
K = np.r_[ps2, np.zeros(n0)]
me = trimesh.Trimesh(P, I, process=False)
me.remove_unreferenced_vertices()
u = cKDTree(P).query(me.vertices)[1]
K = K[u]
P, I = np.asarray(me.vertices), np.asarray(me.faces)
N = np.asarray(me.vertex_normals)
# ambient light, 96 cosine rays per vertex, ground included, hands and head stand-ins excluded
rng = np.random.default_rng(1)
q = RMI(
    trimesh.util.concatenate(
        [
            me,
            trimesh.creation.box(
                (6, 0.02, 6), trimesh.transformations.translation_matrix((0, -0.965, 0))
            ),
        ]
    )
)
occ = np.zeros(len(P))
up = np.where(np.abs(N[:, 1:2]) < 0.9, [[0, 1.0, 0]], [[1.0, 0, 0]])
tx = np.cross(up, N)
tx /= np.linalg.norm(tx, axis=1, keepdims=True)
ty = np.cross(N, tx)
K_ = 96
for i in range(K_):
    r = np.sqrt((i + rng.random(len(P))) / K_)
    ph = 2 * np.pi * (i * 0.618034 + rng.random(len(P)) * 0.1)
    d = (
        tx * (r * np.cos(ph))[:, None]
        + ty * (r * np.sin(ph))[:, None]
        + N * np.sqrt(1 - r * r)[:, None]
    )
    occ += q.intersects_any(P + N * 0.006, d)
ao = 1 - occ / K_
adj = me.vertex_neighbors
ao = np.array([0.5 * a_ + 0.5 * np.mean(ao[n_]) if len(n_) else a_ for a_, n_ in zip(ao, adj)])
print('ao', ao.min(), ao.mean(), round(time.time() - t0, 1))
s = 0.473
Q = np.c_[-P[:, 0], P[:, 1] + 0.952, -P[:, 2]] * s
Nq = np.c_[-N[:, 0], N[:, 1], -N[:, 2]]
I, od = reorder(I, Q)
Q, Nq, ao, K = Q[od], Nq[od], ao[od], K[od]
q16, box = quant(Q)
print('verts', len(Q), 'tris', len(I), 'size', np.round(Q.min(0), 2), np.round(Q.max(0), 2))
pack(
    sys.argv[2],
    dict(
        p=q16,
        n=oct8(Nq),
        a=np.c_[np.round(ao * 255), np.round(K * 255)].astype(np.uint8),
        i=I.astype(np.uint16).ravel(),
    ),
    dict(box=box),
    delta=('p', 'i'),
)
np.savez(sys.argv[1].replace('seg', 'body'), P=Q, I=I, N=Nq, ao=ao, K=K)
c = (
    np.where(K[:, None] > 0.5, [[0.45, 0.27, 0.18]], [[0.55, 0.33, 0.16]])
    * (0.25 + 0.75 * ao[:, None])
    * 255
)
trimesh.Trimesh(
    Q, I, process=False, vertex_colors=np.c_[c, np.full(len(Q), 255)].astype(np.uint8)
).export(sys.argv[1].replace('seg.npz', 'body.glb'))
