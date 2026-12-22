"""Let the posed hand settle onto the scan: non-rigid registration, stiff at first and softer with every round.
usage: hand_nicp.py WORKDIR RIG.glb   (run hand_fit.py first)"""

import sys, time

sys.path.insert(0, __file__.rsplit('/', 1)[0])
D_, RIG = sys.argv[1:3]
from rig import Rig
import numpy as np, scipy.sparse as sp, cv2
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree

r = Rig(RIG, 1)
F = np.load(D_ + '/fit.npz')
S = np.load(D_ + '/scan.npz')
Z = np.load(D_ + '/z.npz')
W = F['W']
sv, sn, sf = S['v'].astype(float), S['n'].astype(float), S['f']
v0, n0 = r.skin(W, n=r.n)
# weld uv seams
key = np.round(r.v * 1e5).astype(np.int64)
u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
inv = inv.ravel()
P = v0[first]
T = inv[r.f]
T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 2] != T[:, 0])]
N = len(P)
print('welded', N)


def vn(V):
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    n = np.zeros_like(V)
    [np.add.at(n, T[:, i], fn) for i in range(3)]
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


sg = np.sign((vn(P) * n0[first]).sum(1).mean())
E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
A = sp.coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (N, N))
A = A + A.T
L = sp.diags(np.asarray(A.sum(1)).ravel()) - A
L2 = L.T @ L
rng = np.random.default_rng(1)
e = np.sort(np.concatenate([sf[:, [0, 1]], sf[:, [1, 2]], sf[:, [2, 0]]]), 1)
ue, c = np.unique(e, axis=0, return_counts=True)
bd = cKDTree(sv[np.unique(ue[c == 1])])
sub = rng.choice(len(sv), 70000, replace=False)
tv, tn = sv[sub], sn[sub]
tree = cKDTree(tv)
bs = bd.query(tv)[0]
rs = rng.choice(np.where(bs > 1.2)[0], 9000, replace=False)
RV, RN = tv[rs], tn[rs]
D = np.zeros((N, 3))
hs = np.zeros(N, bool)
hs[inv[F['handv']]] = 1
arm = ~hs
for it, (al, rad, thr) in enumerate(
    [
        (300, 22, 0.3),
        (120, 18, 0.3),
        (60, 16, 0.35),
        (30, 14, 0.4),
        (16, 12, 0.4),
        (9, 10, 0.45),
        (5, 8, 0.5),
        (3, 7, 0.5),
        (1.6, 6, 0.55),
        (0.9, 5, 0.6),
        (0.5, 4, 0.6),
        (0.3, 3.5, 0.6),
        (0.18, 3, 0.65),
    ]
):
    V = P + D
    n = vn(V) * sg
    w = np.zeros(N)
    rhs = np.zeros((N, 3))
    dd, i = tree.query(V, k=6)
    best = ((n[:, None] * tn[i]).sum(-1) > thr) * np.exp(-dd / 6)
    j = best.argmax(1)
    I = np.arange(N)
    ok = (best[I, j] > 0) & (dd[I, j] < rad) & hs
    ii = i[I, j]
    b = bs[ii]
    q = ((tv[ii] - V) * tn[ii]).sum(1)
    tgt = V + tn[ii] * q[:, None] * 0.8 + (tv[ii] - V) * 0.2
    ww = ok * np.clip((b - 0.6) / 1.5, 0, 1)
    w += ww
    rhs += ww[:, None] * (tgt - P)
    t2 = cKDTree(V)
    dk, k = t2.query(RV, k=8)
    g = ((RN[:, None] * n[k]).sum(-1) > thr) * np.exp(-dk / 6)
    jj = g.argmax(1)
    I2 = np.arange(len(RV))
    ok2 = (g[I2, jj] > 0) & (dk[I2, jj] < rad * 1.3)
    kk = k[I2, jj][ok2]
    wt = 0.6
    np.add.at(w, kk, wt)
    np.add.at(rhs, kk, wt * (RV[ok2] - P[kk]))
    reg = al * L + al * 0.6 * L2 + sp.diags(w + np.where(arm, 0.02, 1e-4))
    D = splu(reg.tocsc()).solve(rhs)
V = P + D
n = vn(V) * sg
t2 = cKDTree(V)
d, k = t2.query(RV)
q = np.abs(((RV - V[k]) * n[k]).sum(1))
print(
    'scan->mesh median %.2f p90 %.2f p98 %.2f mm; displacement max %.1f'
    % (np.median(q), np.percentile(q, 90), np.percentile(q, 98), np.linalg.norm(D, axis=1).max())
)
np.savez(D_ + '/nicp.npz', V=V[inv], n=n[inv], W=W, D=D[inv])


def shade(V, n, T, al=1):
    im = np.zeros((862, 806, 3), np.uint8)
    q = np.stack([(V[:, 0] - Z['ox']) * 5 + 20, (Z['oy'] - V[:, 1]) * 5 + 20], -1)
    o = np.argsort(V[T].mean(1)[:, 2])
    for t in T[o]:
        m = n[t].mean(0)
        if m[2] <= 0:
            continue
        l = np.clip(m @ [0.5, 0.45, 0.74] * 0.8 + 0.15, 0, 1) * 255
        cv2.fillConvexPoly(im, np.round(q[t] * 8).astype(np.int32), (l, l, l), cv2.LINE_AA, 3)
    return im


a = cv2.imread(D_ + '/scan.png')
cv2.imwrite(D_ + '/nicp.png', np.hstack([shade(P, vn(P) * sg, T), shade(V, n, T), a]))
