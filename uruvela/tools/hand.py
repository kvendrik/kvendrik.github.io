"""Rigged arm + scanned hand -> hand.bin, hand_d.webp (young skin, alpha = nails), hand_o.jpg (aged skin), hand_n.jpg (relief), skin_n.jpg (tileable pores).
usage: hand.py WORKDIR(with scan.npz, nicp.npz) RIG.glb OUTDIR ; hand_fit.py and hand_nicp.py run first."""

import sys, time

sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np, cv2
from rig import Rig
from pack import pack, quant, oct8, reorder
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as CC
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as EDT

D, RIG, OUT = sys.argv[1:4]
t0 = time.time()
N = 2048
r = Rig(RIG, 1)
Q = np.load(D + '/nicp.npz')
S = np.load(D + '/scan.npz')
V, Nn, W = Q['V'], Q['n'], Q['W']
sv, sn, sf = S['v'].astype(np.float32), S['n'].astype(np.float32), S['f']
T = r.f
# ---------------------------------------------------------------- new texture layout: back of the hand gets most of the space
R = [
    ((0.612, 0.015, 0.350, 0.410), (0.005, 0.005, 1.857, 1.857), 0),
    ((0.572, 0.440, 0.320, 0.388), (0.660, 0.005, 1.047, 1.047), 0),
    ((0.858, 0.808, 0.132, 0.159), (0.660, 0.420, 2.077, 2.077), 0),
    ((0.035, 0.0, 0.62, 1.0), (0.005, 0.775, 0.99, 0.355), 1),
]
uv = r.uv.copy()
nc, lab = CC(
    coo_matrix(
        (np.ones(len(T) * 2), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), (len(uv),) * 2
    ),
    directed=False,
)
isl = np.full(len(uv), -1)
for c in range(nc):
    m = lab == c
    q = uv[m].mean(0)
    isl[m] = int(
        np.argmin([np.hypot(q[0] - (x + w / 2), q[1] - (y + h / 2)) for (x, y, w, h), _, _ in R])
    )
for k in range(4):
    m = isl == k
    lo = uv[m].min(0)
    a, b = (uv[m] - lo).T
    (dx, dy, sx, sy), rot = R[k][1:]
    uv[m] = np.c_[dx + a * sx, dy + b * sy] if not rot else np.c_[dx + b * sx, dy + a * sy]
# ---------------------------------------------------------------- weights: dense, forearm split into four twist bones
J = [i for i in range(len(r.names)) if '.R_' in r.names[i] and ((r.j == i) * (r.w > 1e-3)).any()]
names = [r.names[i].rsplit('_', 1)[0] for i in J]
col = {j: k for k, j in enumerate(J)}
WT = np.zeros((len(V), len(J) + 3))
[
    np.add.at(
        WT, (np.arange(len(V)), [col.get(a, 0) for a in r.j[:, c]]), r.w[:, c] * (r.w[:, c] > 1e-3)
    )
    for c in range(4)
]
F0 = names.index('Forearm.R')
el, wr = W[J[F0]][:3, 3], W[J[names.index('Hand.R')]][:3, 3]
ax = (wr - el) / np.linalg.norm(wr - el)
tw = np.clip(((V - el) @ ax) / np.linalg.norm(wr - el), 0, 1) * 3
lo = np.minimum(tw.astype(int), 2)
fr = tw - lo
wf = WT[:, F0].copy()
WT[:, F0] = 0
slot = np.array([F0, len(J), len(J) + 1, len(J) + 2])
np.add.at(WT, (np.arange(len(V)), slot[lo]), wf * (1 - fr))
np.add.at(WT, (np.arange(len(V)), slot[lo + 1]), wf * fr)
names += ['Twist1', 'Twist2', 'Twist3']
# ---------------------------------------------------------------- one round of curved subdivision on the hand, then settle on the scan
hand = WT[:, [i for i, n in enumerate(names) if n.startswith(('Finger', 'Hand'))]].sum(1) > 0.5


def subdivide(V, Nn, uv, WT, isl, T, hand):
    key = np.round(V * 1e3).astype(np.int64)
    _, weld = np.unique(key, axis=0, return_inverse=True)
    weld = weld.ravel()
    E = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1)
    ue, inv = np.unique(E, axis=0, return_inverse=True)
    inv = inv.reshape(3, -1).T
    a, b = ue.T
    fl = hand[a] & hand[b]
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
        np.r_[V, m],
        np.r_[Nn, nm],
        np.r_[uv, (uv[a] + uv[b]) / 2],
        np.r_[WT, (WT[a] + WT[b]) / 2],
        np.r_[isl, isl[a]],
        np.array(out),
        np.r_[hand, np.ones(len(m), bool)],
    )


V, Nn, uv, WT, isl, T, hand = subdivide(V, Nn, uv, WT, isl, T, hand)
print('mesh', len(V), len(T))
e = np.sort(np.concatenate([sf[:, [0, 1]], sf[:, [1, 2]], sf[:, [2, 0]]]), 1)
ue, c = np.unique(e[:, 0].astype(np.int64) * len(sv) + e[:, 1], return_counts=True)
be = ue[c == 1]
ba, bb = be // len(sv), be % len(sv)
nb, lb = CC(coo_matrix((np.ones(len(ba)), (ba, bb)), (len(sv),) * 2), directed=False)
cnt = np.bincount(lb)
on = np.unique(np.r_[ba, bb])
bd = cKDTree(sv[on[cnt[lb[on]] > 150]])
tree = cKDTree(sv)


def near(p, n, R=2.5, s=0.16):
    d, i = tree.query(p, k=5, workers=4, distance_upper_bound=R)
    ok = np.isfinite(d[:, 0])
    i = np.where(np.isfinite(d), i, 0)
    w = np.exp(-((np.where(np.isfinite(d), d, 9) / s) ** 2)) * np.isfinite(d) + 1e-9
    w /= w.sum(1, keepdims=True)
    nn = (sn[i] * w[..., None]).sum(1)
    nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    c = (sv[i] * w[..., None]).sum(1)
    h = ((c - p) * n).sum(1)
    lat = np.sqrt(np.maximum(((c - p) ** 2).sum(1) - h * h, 0))
    b = np.where(ok, bd.query(p, workers=4, distance_upper_bound=6)[0], 0)
    b = np.minimum(b, 6)
    good = ok & (lat < 0.5) & (np.abs(h) < 1.6) & ((nn * n).sum(1) > 0.35)
    return nn, h, b, good


nn, h, b, good = near(V, Nn)
k = hand & good & (b > 2)
V[k] += Nn[k] * h[k][:, None]
key = np.round(V * 50).astype(np.int64)
_, weld = np.unique(key, axis=0, return_inverse=True)
weld = weld.ravel()
fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
A = np.zeros((weld.max() + 1, 3))
[np.add.at(A, weld[T[:, i]], fn) for i in range(3)]
Nv = A[weld]
Nv /= np.maximum(np.linalg.norm(Nv, axis=1, keepdims=True), 1e-9)
Nv *= np.sign((Nv * Nn).sum(1).mean())
Nn = Nv
# ---------------------------------------------------------------- rasterise into the texture
e1, e2 = V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]
d1, d2 = uv[T[:, 1]] - uv[T[:, 0]], uv[T[:, 2]] - uv[T[:, 0]]
det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]
det[np.abs(det) < 1e-14] = 1e-14
tg = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det[:, None]
bt = (e2 * d1[:, :1] - e1 * d2[:, :1]) / det[:, None]
tn = np.zeros_like(V)
tb = np.zeros_like(V)
[np.add.at(tn, T[:, i], tg) for i in range(3)]
[np.add.at(tb, T[:, i], bt) for i in range(3)]
tn -= Nn * (tn * Nn).sum(1, keepdims=True)
tn /= np.maximum(np.linalg.norm(tn, axis=1, keepdims=True), 1e-9)
hd = np.sign((np.cross(Nn, tn) * tb).sum(1))
hd[hd == 0] = 1
hdi = np.array([np.sign(hd[isl == k].sum()) for k in range(4)])
hd = hdi[isl]
P = np.zeros((N, N, 3), np.float32)
NM = np.zeros((N, N, 3), np.float32)
TG = np.zeros((N, N, 3), np.float32)
I = np.full((N, N), -1, np.int16)
JT = np.zeros((N, N, WT.shape[1]), np.float32)
q = uv * N - 0.5
WT32 = WT.astype(np.float32)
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
    JT[yy, xx] = w @ WT32[t]
    I[yy, xx] = isl[t[0]]
NM /= np.maximum(np.linalg.norm(NM, axis=2, keepdims=True), 1e-9)
hm = (I >= 0) & (I < 3)
full = I >= 0
print('raster', time.time() - t0)
nn, h, b, good = near(P[hm], NM[hm])
cov = np.zeros((N, N), np.float32)
cov[hm] = good * np.clip((b - 1.6) / 3.6, 0, 1)
H = np.zeros((N, N), np.float32)
H[hm] = np.where(good, h, 0)
SN = NM.copy()
SN[hm] = np.where(good[:, None], nn, NM[hm])
cov = G(cov, 3) * (cov > 0)
TG -= NM * (TG * NM).sum(2, keepdims=True)
TG /= np.maximum(np.linalg.norm(TG, axis=2, keepdims=True), 1e-9)
HD = np.where(I >= 0, hdi[np.maximum(I, 0)], 1).astype(np.float32)
BT = np.cross(NM, TG) * HD[..., None]
tx, ty, tz = [(SN * A).sum(2) for A in (TG, BT, NM)]
tz = np.maximum(tz, 0.25)
nx, ny = tx / tz * cov, ty / tz * cov
print('baked', time.time() - t0, 'cover', cov[I == 0].mean())
# ---------------------------------------------------------------- tileable pores and creases, cut from the back of the hand
# density: texels per mm, to scale the tile the same everywhere
dens = N * np.sqrt(np.abs(det) / np.maximum(np.linalg.norm(np.cross(e1, e2), axis=1), 1e-9))
print('texel/mm by island', [round(float(np.median(dens[isl[T[:, 0]] == k])), 2) for k in range(4)])


def hp(a, s):
    return a - G(a, s)


best = None
for y in range(520, 1300, 24):
    for x in range(420, 1000, 24):
        c = cov[y : y + 288, x : x + 288]
        if c.min() > 0.98:
            s = np.abs(
                G(H, 2)[y : y + 288 : 4, x : x + 288 : 4]
                - G(H, 10)[y : y + 288 : 4, x : x + 288 : 4]
            ).mean()
            best = min(best, (s, y, x)) if best else (s, y, x)
_, y, x = best
print('tile from', y, x)
K = 256
w = np.clip(np.arange(32) / 32, 0, 1)


def tile(a):
    a = hp(a, 7)[y : y + 288, x : x + 288].copy()
    a[:32] = a[:32] * w[:, None] + a[256:288] * (1 - w[:, None])
    a = a[:256]
    a[:, :32] = a[:, :32] * w[None] + a[:, 256:288] * (1 - w[None])
    return a[:, :256]


mx, my = tile(nx), tile(ny)
g = 0.16 / np.sqrt((mx**2 + my**2).mean())
mx, my = mx * g, my * g
cv2.imwrite(
    OUT + '/skin_n.jpg',
    np.clip(np.stack([np.full_like(mx, 128), -my * 200 + 128, mx * 200 + 128], -1), 0, 255).astype(
        np.uint8
    ),
    [1, 90, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444],
)
rep = lambda a, s: np.tile(a, (N // K + 1, N // K + 1))[:N, :N]
fx, fy = (
    nx * cov + rep(mx, 1) * 0.8 * (1 - cov) * full,
    ny * cov + rep(my, 1) * 0.8 * (1 - cov) * full,
)
cav = np.clip(0.5 + hp(G(H, 0.8), 5) * cov * 2.6, 0, 1)
fx, fy = G(fx, 0.5), G(fy, 0.5)
nrm = np.stack(
    [cav * 255, np.clip(-fy * 0.42 * 127 + 128, 0, 255), np.clip(fx * 0.42 * 127 + 128, 0, 255)], -1
)  # b g r = height, -y, x ; slope .42 per unit
# ---------------------------------------------------------------- skin colour
rng = np.random.default_rng(4)
P3 = P


def vnoise(f, seed):  # smooth 3D value noise on the surface, so seams vanish
    g = np.random.default_rng(seed).random((64, 64, 64), np.float32)
    p = P3[full] * f + 1000
    i = np.floor(p).astype(int)
    u = p - i
    u = u * u * (3 - 2 * u)
    i &= 63
    o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                o = o + g[(i[..., 0] + a) & 63, (i[..., 1] + b) & 63, (i[..., 2] + c) & 63] * (
                    u[..., 0] if a else 1 - u[..., 0]
                ) * (u[..., 1] if b else 1 - u[..., 1]) * (u[..., 2] if c else 1 - u[..., 2])
    z = np.full((N, N), 0.5, np.float32)
    z[full] = o
    return z


n1, n2, n3, n4 = vnoise(0.045, 1), vnoise(0.16, 2), vnoise(0.55, 3), vnoise(1.7, 4)
joint = lambda n: W[J[names.index(n)]][:3, 3]
near_ = lambda p, s: np.exp(-((P3 - p) ** 2).sum(2) / (2 * s * s))
dorsal = np.where(I == 0, 1.0, np.where(I == 2, 0.75, np.where(I == 1, 0.0, 0.8))).astype(
    np.float32
)
wrist = joint('Hand.R')
dv = -(W[J[names.index('Hand.R')]][:3, 2])
ph = np.clip(((P3 - wrist) @ ax + 10) / 25, 0, 1)
side = np.clip(-(NM @ W[J[names.index('Hand.R')]][:3, 0] / 887.4) * 1.4 + 0.62, 0, 1)
back = np.where(
    I == 3, np.clip(side + 0.25, 0, 1), np.where(I == 0, 1, np.where(I == 1, 0, side))
)  # 0 palm .. 1 back
tc = P[1048, 1445]
tnr = NM[1010:1090, 1410:1480].reshape(-1, 3).mean(0)
tnr /= np.linalg.norm(tnr)
back = np.where(I == 2, np.clip((NM @ tnr) * 1.5 + 0.65, 0, 1), back)
edge = G(back.astype(np.float32), 9) / np.maximum(G(full.astype(np.float32), 9), 1e-3)
back = np.where(full, edge, 0)
kn = (
    sum(
        near_(joint(f'Finger_{k}.3.R'), 7.5)
        + 0.7 * near_(joint(f'Finger_{k}.4.R'), 5.5)
        + 0.75 * near_(joint(f'Finger_{k}.2.R'), 10)
        for k in (1, 2, 3, 4)
    )
    + near_(joint('Finger_5.3.R'), 8)
    + 0.5 * near_(joint('Finger_5.2.R'), 9)
)
kn = np.clip(kn, 0, 1.2) * back
tips = sum(
    near_(joint(f'Finger_{k}.4.R') + W[J[names.index(f"Finger_{k}.4.R")]][:3, 1] / 887.4 * 18, 9)
    for k in (1, 2, 3, 4)
) + near_(joint('Finger_5.3.R') + W[J[names.index('Finger_5.3.R')]][:3, 1] / 887.4 * 20, 11)
NAIL = [
    (65, 598, 33, 30),
    (357, 148, 35, 38),
    (781, 53, 33, 34),
    (1221, 178, 23, 23),
    (1445, 1048, 42, 48),
]
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
nail = np.zeros((N, N), np.float32)
nd = np.full((N, N), 9.0, np.float32)
for cx, cy, rx, ry in NAIL:
    d = (np.abs((xx - cx) / rx) ** 2.4 + np.abs((yy - cy) / ry) ** 2.4) ** (1 / 2.4)
    nail = np.maximum(nail, np.clip((1 - d) * 9, 0, 1))
    nd = np.minimum(nd, d)
crease = np.clip((0.5 - cav) * 2.2, 0, 1)
ridge = np.clip((cav - 0.5) * 2.2, 0, 1)
C = lambda *c: np.array(c, np.float32)
mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[..., None]
# linear albedo. back: warm brown ; palm: lighter, pinker
y = mix(np.broadcast_to(C(0.345, 0.185, 0.108), (N, N, 3)), C(0.47, 0.285, 0.195), 1 - back)
y = (
    y
    * (1 + (n1 - 0.5) * 0.30 + (n2 - 0.5) * 0.22 + (n3 - 0.5) * 0.14 + (n4 - 0.5) * 0.10)[..., None]
)
y = mix(y, C(0.40, 0.165, 0.105), tips * 0.45 * (0.4 + 0.6 * (1 - back)) + kn * 0.18)
y = y * (1 - kn * 0.30 * (0.6 + 0.8 * n3))[..., None]
y = y * (1 - crease * 0.42)[..., None] * (1 + ridge * 0.10)[..., None]
vein = np.clip(hp(G(H, 5), 26) * cov * 3.2, 0, 1) * back * (1 - kn)
y = mix(y, y * C(0.80, 0.93, 1.02), vein * 0.55)
y = mix(y, y * C(1.06, 0.95, 0.90), np.clip(n2 * 2 - 1.1, 0, 1) * 0.5)
nl = mix(
    np.broadcast_to(C(0.50, 0.30, 0.23), (N, N, 3)),
    C(0.62, 0.47, 0.39),
    np.clip((nd - 0.80) * 0, 0, 1),
)
y = mix(y, nl * (1 + (n4 - 0.5) * 0.06)[..., None], nail)
rim = np.exp(-(((nd - 1.02) / 0.10) ** 2))
y = y * (1 - rim * 0.34)[..., None]
# aged: drier, paler and greyer, mottled, bruised by the sun, liver spots
o = mix(np.broadcast_to(C(0.385, 0.235, 0.152), (N, N, 3)), C(0.46, 0.30, 0.215), 1 - back)
o = (
    o
    * (1 + (n1 - 0.5) * 0.42 + (n2 - 0.5) * 0.42 + (n3 - 0.5) * 0.30 + (n4 - 0.5) * 0.16)[..., None]
)
o = mix(o, C(0.30, 0.135, 0.105), np.clip(n1 * 1.6 - 0.75, 0, 1) * 0.5 * back)
o = o * (1 - kn * 0.30)[..., None] * (1 - crease * 0.62)[..., None] * (1 + ridge * 0.16)[..., None]
o = mix(o, C(0.225, 0.165, 0.155), vein * 0.62)
pts = P[(I == 0) & (cov > 0.5)]
sp = pts[rng.choice(len(pts), 58, replace=False)]
rad = rng.gamma(2.0, 0.55, 58) + 0.6
spot = np.zeros((N, N), np.float32)
M0 = I == 0
pm = P3[M0]
wob = ((n3 - 0.5) * 1.6 + (n2 - 0.5) * 1.4)[M0]
sm = np.zeros(len(pm), np.float32)
for s_, r_ in zip(sp, rad):
    d = np.linalg.norm(pm - s_, axis=1) / r_ + wob * 0.8
    sm = np.maximum(sm, np.clip((1.25 - d) * 1.5, 0, 1) ** 1.5 * rng.uniform(0.25, 1))
spot[M0] = sm
o = mix(o, C(0.150, 0.078, 0.042), spot * back * 0.62)
nlo = np.broadcast_to(C(0.50, 0.37, 0.25), (N, N, 3)) * (1 + (n4 - 0.5) * 0.2)[..., None]
o = mix(o, nlo, nail)
o = o * (1 - rim * 0.42)[..., None]


def pad(a):
    i = EDT(~full, return_distances=False, return_indices=True)
    return a[i[0], i[1]]


srgb = lambda c: (
    np.clip(
        np.where(c < 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055), 0, 1
    )
    * 255
)
from PIL import Image

a = np.dstack([pad(srgb(y)), pad(255 * (1 - nail))]).astype(np.uint8)
Image.fromarray(a, 'RGBA').save(OUT + '/hand_d.webp', quality=90, method=4)
cv2.imwrite(
    OUT + '/hand_o.jpg',
    cv2.resize(pad(srgb(o)), (1536, 1536), interpolation=cv2.INTER_AREA)[..., ::-1].astype(
        np.uint8
    ),
    [1, 88],
)
cv2.imwrite(
    OUT + '/hand_n.jpg',
    pad(nrm).astype(np.uint8),
    [1, 91, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444],
)
# ---------------------------------------------------------------- pack : metres, wrist at the origin, the fitted pose is the rest pose
org = wrist.copy()
o4 = np.argsort(-WT, 1)[:, :4]
w4 = np.take_along_axis(WT, o4, 1)
w4 /= w4.sum(1, keepdims=True)
wb = np.round(w4 * 255).astype(int)
wb[:, 0] += 255 - wb.sum(1)
par = [names.index(r.names[r.par[j]].rsplit('_', 1)[0]) if r.par[j] in J else -1 for j in J] + [
    F0
] * 3
Rj = np.array([W[j] for j in J] + [W[J[F0]]] * 3)
Rj[:, :3, :3] /= np.linalg.norm(Rj[:, :3, :1], axis=1, keepdims=True)
Rj[:, :3, 3] = (Rj[:, :3, 3] - org) / 1000
for k in range(3):
    Rj[len(J) + k][:3, 3] = (el + (wr - el) * (k + 1) / 3 - org) / 1000
Vm = (V - org) / 1000
T, od = reorder(T, Vm)
Vm, Nn, tn, hd, uv, isl, WT, o4, w4, wb = [x[od] for x in (Vm, Nn, tn, hd, uv, isl, WT, o4, w4, wb)]
np.savez(D + '/rest.npz', Rj=Rj, par=par, names=names, V=Vm, T=T, n=Nn, w4=w4, o4=o4, uv=uv)
q16, box = quant(Vm)
e1, e2 = Vm[T[:, 1]] - Vm[T[:, 0]], Vm[T[:, 2]] - Vm[T[:, 0]]
d1, d2 = uv[T[:, 1]] - uv[T[:, 0]], uv[T[:, 2]] - uv[T[:, 0]]
dn = np.sqrt(
    np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0])
    / np.maximum(np.linalg.norm(np.cross(e1, e2), axis=1), 1e-12)
)
dn = [round(float(np.median(dn[isl[T[:, 0]] == k])), 3) for k in range(4)]
print('uv per metre', dn)
pack(
    OUT + '/hand.bin',
    dict(
        p=q16,
        n=oct8(Nn),
        t=np.c_[oct8(tn), (hd * 127).astype(np.int8), isl.astype(np.int8)],
        uv=np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16),
        j=o4.astype(np.uint8),
        w=wb.astype(np.uint8),
        i=T.astype(np.uint16).ravel(),
    ),
    dict(
        box=box,
        names=names,
        par=[int(x) for x in par],
        rest=np.round(Rj.transpose(0, 2, 1).reshape(-1, 16), 6).tolist(),
        dens=dn,
    ),
    delta=('p', 'uv', 'i'),
)
print('done', round(time.time() - t0, 1))
prev = np.hstack(
    [
        cv2.resize(x, (900, 900), interpolation=cv2.INTER_AREA)
        for x in (
            a[..., 2::-1],
            pad(srgb(o))[..., ::-1].astype(np.uint8),
            pad(nrm).astype(np.uint8),
        )
    ]
)
cv2.imwrite(D + '/paint.jpg', prev)
