"""Put the rigged arm onto the scanned one: bone by bone first, joints read off the scan, then let the surface settle, stiff at first and softer with every round.
usage: hand_fit.py WORKDIR RIG.glb   (run hand_scan.py first)"""

import sys, time

sys.path.insert(0, __file__.rsplit('/', 1)[0])
D_, RIG = sys.argv[1:3]
import numpy as np, scipy.sparse as sp, cv2
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
from rig import Rig

t0 = time.time()
r = Rig(RIG, 1)
S = np.load(D_ + '/scan.npz')
sv, sn, sf, bad = S['v'].astype(float), S['n'].astype(float), S['f'], S['bad']
A = np.array
unit = lambda v: v / np.linalg.norm(v)
# ---------------------------------------------------------------- joints of the scanned hand, mm before sizing (hand_scan.py)
# x and y: middle of the finger at its widest places ; z: .4 of the thickness below the back, where the bone is
SIZE = 1.07
JT = {
    'wrist': (16.5, 37, -20.5),
    'elbow': (18.5, -198, 14),
    4: [(4, 66, -20), (-18.5, 116.5, -21), (-18.1, 157, -18.8), (-17.9, 184, -19.8), (-15.6, 206, -21.5)],
    3: [(12, 66, -18.5), (2.9, 116.5, -16.5), (9.2, 166, -19.3), (12.7, 193, -17.6), (16.8, 217, -18.8)],
    2: [(21, 64, -19), (26.3, 110.5, -18.3), (39.2, 156.5, -23.2), (47.2, 184, -23.1), (50.3, 206, -23.8)],
    1: [(29, 61, -21), (43.8, 104.5, -20.8), (62.1, 138.5, -27.4), (71.2, 156, -29.6), (78, 174, -31)],
    5: [(-9, 49, -28), (-42, 78, -36), (-61.5, 102, -33), (-80, 124.5, -29.5)],
}
JT = {k: A(p, float) * SIZE for k, p in JT.items()}
B = {n: r.bind[r.idx(n)][:3, 3] * 1000 for n in ('Hand.R', 'Forearm.R', 'Shoulder_2.R')}
KJ = {k: [r.idx(f'Finger_{k}.{i}.R') for i in ((1, 2, 3, 4) if k < 5 else (1, 2, 3))] for k in (1, 2, 3, 4, 5)}
rv = r.v * 1000
rn = r.n
own = {k: (r.w * np.isin(r.j, j)).sum(1) for k, j in KJ.items()}
SJ = {}
for k, js in KJ.items():
    P = [r.bind[j][:3, 3] * 1000 for j in js]
    ax = unit(r.bind[js[-1]][:3, 1])
    tip = ((rv[own[k] > 0.9] - P[-1]) @ ax).max()
    SJ[k] = P + [P[-1] + ax * tip]


# ---------------------------------------------------------------- matching places on both arms: rings around the joints, the webs, the wrist, the forearm
sub = np.random.default_rng(0).permutation(len(sv))[:500000]
rig_ = (rv, rn, 2.6)
scan_ = (sv[sub], sn[sub], 1.0)


def hit(mesh, o, d):  # where a ray from inside leaves the skin
    v, n, w = mesh
    p = v - o
    t = p @ d
    m = (t > 0) & (np.linalg.norm(p - t[:, None] * d, axis=1) < w) & (n @ d > 0.25)
    if not m.any():
        return None
    t = np.sort(t[m])
    return o + d * np.median(t[t < t[0] + 2])


def axes(a, b, g):  # back of the finger, along it, sideways
    y = unit(b - a)
    x = unit(g - (g @ y) * y)
    return x, y, np.cross(y, x)


SRC_, DST_ = [], []


def pair(a, b, w=1):
    if a is None or b is None:
        return
    SRC_.append(a)
    DST_.append(b)


def ring(ms, os, As, mt, ot, At, which='xXzZ'):
    pair(os, ot)
    for c in which:
        i = 0 if c in 'xX' else 2
        q = 1 if c in 'xz' else -1
        pair(hit(ms, os, As[i] * q), hit(mt, ot, At[i] * q))


WEB = {(4, 3): ((806.0, 1628.9, -212.8), (-5, 141.2, -22)), (3, 2): ((817.1, 1620.6, -191.6), (20.5, 144.2, -22)), (2, 1): ((821.7, 1616.6, -170.3), (44, 130.7, -26)), (5, 4): ((760.0, 1623.7, -218.5), (-35.5, 97, -30))}
for a, b in WEB.values():
    pair(A(a), A(b) * SIZE)
UPT = A([0, 0, 1.0])
BK = {}
for k in (4, 3, 2, 1):
    s, t = [A(p) for p in SJ[k]], JT[k]
    ws = [A(a) for q, (a, b) in WEB.items() if k in q and 5 not in q]
    wt = [A(b) * SIZE for q, (a, b) in WEB.items() if k in q and 5 not in q]
    us, ut = unit(s[2] - s[1]), unit(t[2] - t[1])
    hs_, ht_ = np.mean([(w - s[1]) @ us for w in ws]), np.mean([(w - t[1]) @ ut for w in wt])
    gs = [-r.bind[j][:3, 0] for j in KJ[k]]
    ratio = (np.linalg.norm(t[1] - t[0]) + ht_) / (np.linalg.norm(s[1] - s[0]) + hs_)
    kn = s[1] + us * (hs_ - ht_ / ratio)  # where a real knuckle would be on the rig
    f = lambda p, q, x: p + (q - p) * x
    As = [axes(s[i], s[i + 1], gs[i]) for i in range(4)]
    At = [axes(t[i], t[i + 1], UPT) for i in range(4)]
    ring(rig_, kn, As[1], scan_, t[1], At[1], 'xX' + ('Z' if k == 4 else 'z' if k == 1 else ''))
    ring(rig_, s[1] + us * (hs_ + 3.5), As[1], scan_, t[1] + ut * (ht_ + 3.5), At[1])
    ring(rig_, s[2], As[1], scan_, t[2], At[1])
    ring(rig_, f(s[2], s[3], 0.5), As[2], scan_, f(t[2], t[3], 0.5), At[2])
    ring(rig_, s[3], As[2], scan_, t[3], At[2])
    ring(rig_, f(s[3], s[4], 0.55), As[3], scan_, f(t[3], t[4], 0.55), At[3])
    pair(s[4], hit(scan_, t[3], At[3][1]))
    m = f(s[0], kn, 0.5), f(t[0], t[1], 0.5)
    ring(rig_, m[0], axes(s[0], kn, gs[0]), scan_, m[1], axes(t[0], t[1], UPT), 'xX' + ('z' if k == 1 else ''))
# thumb: its back is where the nail is
s, t = SJ[5], JT[5]


def nail(mesh, a, b, g):
    v, n, _ = mesh
    y = unit(b - a)
    for _ in range(3):
        g = unit(g - (g @ y) * y)
        o = a + (b - a) * 0.62
        d = v - o
        m = (np.abs(d @ y) < 5) & (np.abs(d @ np.cross(y, g)) < 5) & (d @ g > 0) & (np.linalg.norm(d, axis=1) < 16) & (n @ g > 0.6)
        g = n[m].mean(0)
    return unit(g - (g @ y) * y)


gs, gt = nail(rig_, s[2], s[3], A([-0.6, 0.6, -0.5])), nail(scan_, t[2], t[3], A([-0.6, -0.5, 0.5]))
print('thumb nail faces', gs.round(2), gt.round(2))
for i, x, c in ((0, 0.55, 'x'), (1, 0.0, 'xXz'), (1, 0.62, 'xXzZ'), (2, 0.0, 'xXzZ'), (2, 0.55, 'xXzZ')):
    ring(rig_, s[i] + (s[i + 1] - s[i]) * x, axes(s[i], s[i + 1], gs), scan_, t[i] + (t[i + 1] - t[i]) * x, axes(t[i], t[i + 1], gt), c)
pair(s[3], hit(scan_, t[2], unit(t[3] - t[2])))
# wrist, forearm, elbow, upper arm
hs, fs, us = B['Hand.R'], B['Forearm.R'], B['Shoulder_2.R']
g0 = -r.bind[r.idx('Hand.R')][:3, 0]
wr, el = JT['wrist'], JT['elbow']
As, At = axes(fs, hs, g0), axes(el, wr, UPT)
c0 = lambda x: wr + (el - wr) * x
MID = {0.0: (17.1, -20.5), 0.12: (18.2, -18.4), 0.3: (22, -16), 0.45: (24.6, -11.8), 0.62: (23.8, -4), 0.78: (22, 5), 0.92: (18.5, 12)}  # middle of the arm there
for x, (mx, mz) in MID.items():
    o = c0(x)
    o = A([mx * SIZE, o[1], mz * SIZE])
    if x < 0.8:
        ring(rig_, hs + (fs - hs) * x, As, scan_, o, At)
    else:
        pair(hs + (fs - hs) * x, o)
sh = el - unit(unit(wr - el) + A([0, 0, 0.12])) * 300
As, At = axes(us, fs, g0), axes(sh, el, UPT)
for x, R in ((0.0, 47), (0.12, 47), (0.5, 50), (0.95, 52)):
    o, q = fs + (us - fs) * x, el + (sh - el) * x
    pair(o, q)
    for i, sg in ((0, 1), (0, -1), (2, 1), (2, -1)):
        h = hit(rig_, o, As[i] * sg)
        if h is not None:
            pair(h, q + At[i] * sg * R)
SRC_, DST_ = A(SRC_), A(DST_)
print(len(SRC_), 'matching places')
from scipy.interpolate import RBFInterpolator

V0 = RBFInterpolator(SRC_, DST_, kernel='thin_plate_spline', smoothing=0.5)(rv)
print('placed', round(time.time() - t0, 1))
# ---------------------------------------------------------------- settle
_, first, inv = np.unique(np.round(r.v * 1e5).astype(np.int64), axis=0, return_index=True, return_inverse=True)
inv = inv.ravel()
P = V0[first]
T = inv[r.f]
T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 2] != T[:, 0])]
N = len(P)


def vn(V):
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    n = np.stack([sum(np.bincount(T[:, i], fn[:, a], N) for i in range(3)) for a in range(3)], 1)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


sg = np.sign((vn(rv[first]) * rn[first]).sum(1).mean())
E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
Aj = sp.coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (N, N))
Aj = Aj + Aj.T
L = sp.diags(np.asarray(Aj.sum(1)).ravel()) - Aj
L2 = L.T @ L
rng = np.random.default_rng(1)
e = np.sort(np.concatenate([sf[:, [0, 1]], sf[:, [1, 2]], sf[:, [2, 0]]]), 1)
ue, c = np.unique(e[:, 0].astype(np.int64) * len(sv) + e[:, 1], return_counts=True)
be = ue[c == 1]
on = np.unique(np.r_[be // len(sv), be % len(sv)])
on = on[sv[on, 1] < -120 * SIZE]  # the ragged end at the elbow
bd = cKDTree(sv[on])
good = np.where(bad < 0.3)[0]
i0 = rng.choice(good, 160000, replace=False)
tv, tn = sv[i0], sn[i0]
tree = cKDTree(tv)
bs = bd.query(tv)[0]
rs = rng.choice(np.where(bs > 6)[0], 16000, replace=False)
RV, RN = tv[rs], tn[rs]
D = np.zeros((N, 3))
upper = (r.w * (r.j == r.idx('Shoulder_2.R'))).sum(1)[first] > 0.5
for it, (al, rad, thr) in enumerate([(200, 16, 0.3), (100, 14, 0.35), (50, 12, 0.4), (25, 10, 0.45), (12, 8, 0.5), (6, 7, 0.5), (3, 6, 0.55), (1.6, 5, 0.6), (0.9, 4, 0.6), (0.5, 3.5, 0.6), (0.3, 3, 0.65), (0.2, 3, 0.65)]):
    V = P + D
    n = vn(V) * sg
    dd, i = tree.query(V, k=8)
    best = ((n[:, None] * tn[i]).sum(-1) > thr) * np.exp(-dd / 5)
    j = best.argmax(1)
    I = np.arange(N)
    ok = (best[I, j] > 0) & (dd[I, j] < rad) & ~upper
    ii = i[I, j]
    q = ((tv[ii] - V) * tn[ii]).sum(1)
    tgt = V + tn[ii] * q[:, None] * 0.85 + (tv[ii] - V) * 0.15
    w = ok * np.clip((bs[ii] - 4) / 12, 0, 1)
    rhs = w[:, None] * (tgt - P)
    t2 = cKDTree(V)
    dk, k = t2.query(RV, k=8)
    g = ((RN[:, None] * n[k]).sum(-1) > thr) * np.exp(-dk / 5)
    jj = g.argmax(1)
    I2 = np.arange(len(RV))
    ok2 = (g[I2, jj] > 0) & (dk[I2, jj] < rad)
    kk = k[I2, jj][ok2]
    np.add.at(w, kk, 0.35)
    np.add.at(rhs, kk, 0.35 * (RV[ok2] - P[kk]))
    reg = al * L + al * 0.6 * L2 + sp.diags(w + np.where(upper, 0.02, 1e-4))
    D = splu(reg.tocsc()).solve(rhs)
V = P + D
n = vn(V) * sg
t2 = cKDTree(V)
d, k = t2.query(RV)
q = np.abs(((RV - V[k]) * n[k]).sum(1))
print('scan to mesh: median %.2f, 90%% %.2f, 98%% %.2f mm' % tuple(np.percentile(q, (50, 90, 98))), ' moved at most %.1f mm' % np.linalg.norm(D[~upper], axis=1).max(), round(time.time() - t0, 1), 's')
np.savez(
    D_ + '/fit.npz', V=V[inv], n=n[inv], V0=V0,
    **{f'j{k}': JT[k] for k in JT}, sh=sh, thumb=gt,
)


def shade(V, n, T, ax=(0, 1, 2), s=(1, 1, 1), W=200, H=300, top=236, k=4):
    im = np.full((H * k, W * k, 3), 24, np.uint8)
    p, m = V[:, ax] * A(s), n[:, ax] * A(s)
    q = np.stack([(p[:, 0] + W / 2) * k, (top - p[:, 1]) * k], -1)
    for t in T[np.argsort(p[T].mean(1)[:, 2])]:
        a = m[t].mean(0)
        if a[2] > 0 and q[t, 1].min() < H * k:
            l = float(np.clip(a @ [-0.45, 0.5, 0.74] * 0.85 + 0.12, 0, 1) * 255)
            cv2.fillConvexPoly(im, np.round(q[t] * 8).astype(np.int32), (l, l, l), cv2.LINE_AA, 3)
    return im


nn = vn(P) * sg
rows = [np.hstack([shade(a, b, T, *v) for v in (((0, 1, 2), (1, 1, 1)), ((0, 1, 2), (-1, 1, -1)), ((2, 1, 0), (1, 1, -1)))]) for a, b in ((P, nn), (V, n))]
cv2.imwrite(D_ + '/fit.png', np.vstack(rows))
