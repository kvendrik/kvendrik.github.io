"""Finer mesh on the hand, laid exactly on the scan, and the scan's relief (creases, pores, tendons, nails) read into the texture layout.
usage: hand_bake.py WORKDIR RIG.glb   (run hand_fit.py first)"""

import sys, time

sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np
from rig import Rig
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as CC
from scipy.ndimage import gaussian_filter as G

D, RIG = sys.argv[1:3]
t0 = time.time()
N = 2048
r = Rig(RIG, 1)
Q, S = np.load(D + '/fit.npz'), np.load(D + '/scan.npz')
V, Nn = Q['V'], Q['n']
sv, sn, sf, bad = S['v'].astype(np.float32), S['n'].astype(np.float32), S['f'], S['bad']
T = r.f
# ---------------------------------------------------------------- texture layout: the back of the hand gets most of the space
R = [
    ((0.612, 0.015, 0.350, 0.410), (0.005, 0.005, 1.857, 1.857), 0),
    ((0.572, 0.440, 0.320, 0.388), (0.660, 0.005, 1.047, 1.047), 0),
    ((0.858, 0.808, 0.132, 0.159), (0.660, 0.420, 2.077, 2.077), 0),
    ((0.035, 0.0, 0.62, 1.0), (0.005, 0.775, 0.99, 0.355), 1),
]
uv = r.uv.copy()
nc, lab = CC(
    coo_matrix((np.ones(len(T) * 2), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), (len(uv),) * 2),
    directed=False,
)
isl = np.full(len(uv), -1)
for c in range(nc):
    m = lab == c
    q = uv[m].mean(0)
    isl[m] = int(np.argmin([np.hypot(q[0] - (x + w / 2), q[1] - (y + h / 2)) for (x, y, w, h), _, _ in R]))
for k in range(4):
    m = isl == k
    a, b = (uv[m] - uv[m].min(0)).T
    (dx, dy, sx, sy), rot = R[k][1:]
    uv[m] = np.c_[dx + a * sx, dy + b * sy] if not rot else np.c_[dx + b * sx, dy + a * sy]
# the rig's own weights, only to know which finger a point belongs to
own = np.zeros((len(V), 7))
for i, n in enumerate(r.names):
    if '.R' in n:
        c = int(n[7]) - 1 if n.startswith('Finger') else 5 if n.startswith('Hand') else 6
        own[:, c] += (r.w * (r.j == i)).sum(1)
meta = (r.w * (r.j == r.idx('Finger_5.1.R'))).sum(1)
own = np.c_[own, meta]
hand = own[:, :6].sum(1) > 0.5
wr, el = Q['jwrist'], Q['jelbow']
ax = (wr - el) / np.linalg.norm(wr - el)
hand |= (V - wr) @ ax > -30


# ---------------------------------------------------------------- one round of curved subdivision
def subdivide(V, Nn, uv, X, isl, T, hand):
    _, weld = np.unique(np.round(V * 1e3).astype(np.int64), axis=0, return_inverse=True)
    weld = weld.ravel()
    E = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1)
    ue, inv = np.unique(E, axis=0, return_inverse=True)
    inv = inv.reshape(3, -1).T
    a, b = ue.T
    hw = np.zeros(weld.max() + 1, bool)
    hw[weld[hand]] = 1
    fl = hw[weld[a]] & hw[weld[b]]
    mid = np.full(len(ue), -1)
    mid[fl] = np.arange(fl.sum()) + len(V)
    a, b = a[fl], b[fl]
    m = (V[a] + V[b]) / 2
    pa = m - ((m - V[a]) * Nn[a]).sum(1, keepdims=True) * Nn[a]
    pb = m - ((m - V[b]) * Nn[b]).sum(1, keepdims=True) * Nn[b]
    nm = Nn[a] + Nn[b]
    nm /= np.linalg.norm(nm, axis=1, keepdims=True)
    m = m * 0.4 + (pa + pb) / 2 * 0.6
    out = []
    for t, e in zip(T, mid[inv]):
        x, y, z = t
        p, q, s = e
        k = (p >= 0, q >= 0, s >= 0)
        c = sum(k)
        if c == 3:
            out += [(x, p, s), (p, y, q), (s, q, z), (p, q, s)]
        elif c == 0:
            out.append((x, y, z))
        else:
            while not (k[0] and (c == 1 or k[1])):
                x, y, z = y, z, x
                p, q, s = q, s, p
                k = (p >= 0, q >= 0, s >= 0)
            out += [(x, p, z), (p, y, z)] if c == 1 else [(p, y, q), (x, p, z), (p, q, z)]
    return (
        np.r_[V, m], np.r_[Nn, nm], np.r_[uv, (uv[a] + uv[b]) / 2], np.r_[X, (X[a] + X[b]) / 2],
        np.r_[isl, isl[a]], np.array(out), np.r_[hand, np.ones(len(m), bool)],
    )


V, Nn, uv, own, isl, T, hand = subdivide(V, Nn, uv, own, isl, T, hand)
print('mesh', len(V), len(T))
_, weld = np.unique(np.round(V * 50).astype(np.int64), axis=0, return_inverse=True)
weld = weld.ravel()
NW = weld.max() + 1
cnt = np.bincount(weld, minlength=NW)
TW = weld[T]


def vnormal(V):
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    A = np.stack([sum(np.bincount(TW[:, i], fn[:, a], NW) for i in range(3)) for a in range(3)], 1)
    A /= np.maximum(np.linalg.norm(A, axis=1, keepdims=True), 1e-9)
    return A[weld]


sg = np.sign((vnormal(V) * Nn).sum(1).mean())
e = np.sort(np.concatenate([sf[:, [0, 1]], sf[:, [1, 2]], sf[:, [2, 0]]]), 1)
ue, c = np.unique(e[:, 0].astype(np.int64) * len(sv) + e[:, 1], return_counts=True)
be = ue[c == 1]
on = np.unique(np.r_[be // len(sv), be % len(sv)])
bd = cKDTree(sv[on[sv[on, 1] < -128]])
ok_ = np.where(bad < 0.35)[0]
tree = cKDTree(sv[ok_])
sv_, sn_ = sv[ok_], sn[ok_]
hh_ = np.stack([S['h1'][ok_], S['h2'][ok_]], 1)


def near(p, n, R=3.0, s=0.18, lim=2.2, k=6, more=False):
    d, i = tree.query(p, k=k, workers=4, distance_upper_bound=R)
    ok = np.isfinite(d[:, 0])
    i = np.where(np.isfinite(d), i, 0)
    face = (sn_[i] * n[:, None]).sum(2) > 0.2
    w = np.exp(-((np.where(np.isfinite(d), d - np.where(np.isfinite(d[:, :1]), d[:, :1], 0), 9) / s) ** 2)) * np.isfinite(d) * face + 1e-9
    w /= w.sum(1, keepdims=True)
    nn = (sn_[i] * w[..., None]).sum(1)
    nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    c = (sv_[i] * w[..., None]).sum(1)
    h = ((c - p) * n).sum(1)
    lat = np.sqrt(np.maximum(((c - p) ** 2).sum(1) - h * h, 0))
    b = np.minimum(bd.query(p, workers=4, distance_upper_bound=20)[0], 20)
    g = ok & face.any(1) & (lat < 0.8) & (np.abs(h) < lim) & ((nn * n).sum(1) > 0.3)
    return (nn, h, b, g, (hh_[i] * w[..., None]).sum(1)) if more else (nn, h, b, g)


for it in range(3):  # onto the scan, sliding sideways a little so the triangles stay even
    Nn = vnormal(V) * sg
    nn, h, b, good = near(V, Nn, 3.5 - it)
    d = np.where((good & (b > 8))[:, None], Nn * h[:, None], 0)
    P = V + d
    W = np.stack([np.bincount(weld, P[:, a], NW) for a in range(3)], 1) / cnt[:, None]
    if it < 2:
        e = np.concatenate([TW[:, [0, 1]], TW[:, [1, 2]], TW[:, [2, 0]]])
        A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (NW, NW)).tocsr()
        A.data[:] = 1
        L = A @ W / np.asarray(A.sum(1)) - W
        nw = np.zeros((NW, 3))
        nw[weld] = Nn
        L -= (L * nw).sum(1, keepdims=True) * nw
        hw = np.zeros(NW, bool)
        hw[weld[hand]] = 1
        W += L * 0.35 * hw[:, None]
    V = W[weld]
# where the skin folded over itself between two fingers: spread it like a film, then lay it on the scan again
from scipy.sparse import diags, identity
from scipy.sparse.linalg import splu

W = np.stack([np.bincount(weld, V[:, a], NW) for a in range(3)], 1) / cnt[:, None]
TT = TW[(TW[:, 0] != TW[:, 1]) & (TW[:, 1] != TW[:, 2]) & (TW[:, 2] != TW[:, 0])]
e = np.concatenate([TT[:, [0, 1]], TT[:, [1, 2]], TT[:, [2, 0]]])
A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (NW, NW)).tocsr()
A.data[:] = 1
Lp = diags(np.asarray(A.sum(1)).ravel()) - A
ek = np.sort(e, 1)
o = np.lexsort((ek[:, 1], ek[:, 0]))
twin = (ek[o][1:] == ek[o][:-1]).all(1)
t1, t2 = o[:-1][twin] % len(TT), o[1:][twin] % len(TT)
hw = np.zeros(NW, bool)
hw[weld[hand]] = 1


def wn(W):
    fn = np.cross(W[TT[:, 1]] - W[TT[:, 0]], W[TT[:, 2]] - W[TT[:, 0]])
    n = np.stack([sum(np.bincount(TT[:, i], fn[:, a], NW) for i in range(3)) for a in range(3)], 1)
    fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
    return fn, n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9) * sg


for it in range(6):
    fn, n = wn(W)
    m = np.zeros(NW, bool)
    m[TT[t1[(fn[t1] * fn[t2]).sum(1) < 0.45]].ravel()] = 1
    m[TT[t2[(fn[t1] * fn[t2]).sum(1) < 0.45]].ravel()] = 1
    nn, h, b, good = near(W, n, 4, lim=4)
    m |= ~good & (b > 12)
    m &= hw
    n0 = m.sum()
    for _ in range(3):
        m = (A @ m) > 0
    m &= hw
    f = np.where(m)[0]
    if not len(f):
        break
    K = (Lp @ Lp + 0.3 * Lp).tocsr()
    fx = np.where(~m)[0]
    W[f] = splu(K[f][:, f].tocsc()).solve(-(K[f][:, fx] @ W[fx]))
    for _ in range(4):
        fn, n = wn(W)
        d, i = tree.query(W[f], k=12, workers=4)
        q = np.where((sn_[i] * n[f][:, None]).sum(2) > 0.25, d, 99)
        j = q.argmin(1)
        r_ = np.arange(len(f))
        ok = q[r_, j] < 5
        c = sv_[i[r_, j]]
        W[f[ok]] += 0.7 * (c[ok] - W[f[ok]])
        L = (A @ W)[f] / np.asarray(A.sum(1))[f] - W[f]
        W[f] += 0.5 * L
    print('folded points', n0, 'spread', len(f))
V = W[weld]
Nn = vnormal(V) * sg
print('left over: median %.3f, 98%% %.2f mm' % tuple(np.percentile(np.abs(near(V[hand], Nn[hand])[1]), (50, 98))), round(time.time() - t0, 1))
# ---------------------------------------------------------------- into the texture
e1, e2 = V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]
d1, d2 = uv[T[:, 1]] - uv[T[:, 0]], uv[T[:, 2]] - uv[T[:, 0]]
det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]
det[np.abs(det) < 1e-14] = 1e-14
tg = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det[:, None]
bt = (e2 * d1[:, :1] - e1 * d2[:, :1]) / det[:, None]
tn, tb = np.zeros_like(V), np.zeros_like(V)
[np.add.at(tn, T[:, i], tg) for i in range(3)]
[np.add.at(tb, T[:, i], bt) for i in range(3)]
tn -= Nn * (tn * Nn).sum(1, keepdims=True)
tn /= np.maximum(np.linalg.norm(tn, axis=1, keepdims=True), 1e-9)
hd = np.sign((np.cross(Nn, tn) * tb).sum(1))
hd[hd == 0] = 1
hdi = np.array([np.sign(hd[isl == k].sum()) for k in range(4)])
hd = hdi[isl]
P, NM, TG = [np.zeros((N, N, 3), np.float32) for _ in range(3)]
OW = np.zeros((N, N, own.shape[1]), np.float32)
I = np.full((N, N), -1, np.int8)
q = uv * N - 0.5
own32 = own.astype(np.float32)
for t in T:
    a, b, c = q[t]
    x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int), 0)
    x1, y1 = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int), N - 1)
    X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
    de = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    if abs(de) < 1e-9:
        continue
    w1 = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / de
    w2 = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / de
    w0 = 1 - w1 - w2
    m = (w0 >= -0.03) & (w1 >= -0.03) & (w2 >= -0.03)
    yy, xx = Y[m], X[m]
    w = np.stack([w0[m], w1[m], w2[m]], 1).astype(np.float32)
    P[yy, xx] = w @ V[t]
    NM[yy, xx] = w @ Nn[t]
    TG[yy, xx] = w @ tn[t]
    OW[yy, xx] = w @ own32[t]
    I[yy, xx] = isl[t[0]]
NM /= np.maximum(np.linalg.norm(NM, axis=2, keepdims=True), 1e-9)
full = I >= 0
nn, h, b, good, hh = near(P[full], NM[full], more=True)
cov = np.zeros((N, N), np.float32)
cov[full] = good * np.clip((b - 5) / 10, 0, 1)
H1, H2 = np.zeros((2, N, N), np.float32)  # folds, and veins with tendons and knuckles, in mm
H1[full], H2[full] = np.where(good[:, None], hh, 0).T
SN = NM.copy()
SN[full] = np.where(good[:, None], nn, NM[full])
cov = G(cov, 2.5) * (cov > 0)
TG -= NM * (TG * NM).sum(2, keepdims=True)
TG /= np.maximum(np.linalg.norm(TG, axis=2, keepdims=True), 1e-9)
BT = np.cross(NM, TG) * np.where(full, hdi[np.maximum(I, 0)], 1).astype(np.float32)[..., None]
tx, ty, tz = [(SN * A).sum(2) for A in (TG, BT, NM)]
tz = np.maximum(tz, 0.25)
print('baked', round(time.time() - t0, 1), 'covered', [round(float(cov[I == k].mean()), 2) for k in range(4)])
dens = N * np.sqrt(np.abs(det) / np.maximum(np.linalg.norm(np.cross(e1, e2), axis=1), 1e-9))
print('texels per mm', [round(float(np.median(dens[isl[T[:, 0]] == k])), 2) for k in range(4)])
np.savez(
    D + '/bake.npz', V=V, n=Nn, uv=uv, T=T, isl=isl, own=own, tn=tn, hd=hd, weld=weld, hand=hand,
    P=P, NM=NM, I=I, OW=OW, H1=H1, H2=H2, cov=cov, nx=tx / tz * cov, ny=ty / tz * cov,
)
import cv2

s = np.clip(0.55 - (tx * 0.45 + ty * 0.5) * cov * 1.2, 0, 1)
cv2.imwrite(D + '/bake.png', (s * full * 255).astype(np.uint8))
