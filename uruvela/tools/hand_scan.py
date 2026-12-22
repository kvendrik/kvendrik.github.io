"""Read the scanned arm: turn the left arm into a right one, bring it to a man's average size, weld it, mark the places the scanner stitched badly.
usage: hand_scan.py ARM.glb WORKDIR"""

import sys, numpy as np, trimesh
from scipy.sparse import coo_matrix, diags

SRC, D = sys.argv[1:3]
SIZE = 1.07  # hand length 187 mm
m = trimesh.load(SRC, force='mesh', process=False)
v = np.asarray(m.vertices, float)
f = np.asarray(m.faces)[:, ::-1]
v = (v - (v.min(0) + v.max(0)) / 2) * [-1, 1, 1]
_, first, inv = np.unique(
    np.round(v * 1e3).astype(np.int64), axis=0, return_index=True, return_inverse=True
)
v = v[first] * SIZE
f = inv.ravel()[f]
f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]
N = len(v)


def normals(v):
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    n = np.stack([sum(np.bincount(f[:, i], fn[:, a], N) for i in range(3)) for a in range(3)], 1)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (N, N))
A = A.tocsr()
A.data[:] = 1
A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
n = normals(v)
s = n.copy()
for _ in range(12):
    s = A @ s
s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-9)
rough = 1 - (n * s).sum(1)
bad = (rough > 0.12).astype(float)
for _ in range(10):
    bad = np.maximum(bad * 0.9, A @ bad)
bad = np.clip(bad * 1.5, 0, 1)
# height above the skin around it, in mm: c1 fine folds, c2 veins, tendons, knuckles
c1 = v.copy()
for _ in range(14):
    c1 = A @ c1
c2 = c1.copy()
for _ in range(170):
    c2 = A @ c2
h1, h2 = ((v - c1) * s).sum(1), ((c1 - c2) * s).sum(1)
print('scan', v.shape, f.shape, 'size', np.ptp(v, axis=0).round(0), 'badly stitched %.1f%%' % (100 * (bad > 0.5).mean()))
np.savez(
    D + '/scan.npz', v=v.astype(np.float32), f=f.astype(np.int32), n=n.astype(np.float32), bad=bad.astype(np.float32),
    h1=h1.astype(np.float32), h2=h2.astype(np.float32),
)
