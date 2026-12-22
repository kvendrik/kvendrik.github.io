"""Joints, bending and colour for the scanned arm -> hand.bin, hand_d.webp (young skin, alpha = nails), hand_o.jpg (aged skin), hand_n.jpg (relief), skin_n.jpg (tileable skin).
usage: hand.py WORKDIR OUTDIR   (after hand_scan.py, hand_fit.py, hand_bake.py)"""

import sys, time

sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np, cv2
from PIL import Image
from pack import pack, quant, oct8, reorder
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import splu
from scipy.ndimage import gaussian_filter as G, distance_transform_edt as EDT

D, OUT = sys.argv[1:3]
t0 = time.time()
A = lambda *a: np.array(a[0] if len(a) == 1 else a, float)
unit = lambda a: a / np.linalg.norm(a)
sat = lambda x: np.clip(x, 0, 1)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(sat((x - a) / (b - a)))
Z, F, S = np.load(D + '/bake.npz'), np.load(D + '/fit.npz'), np.load(D + '/scan.npz')
V, Nn, T, uv, isl, tn, hd, weld = [Z[k] for k in ('V', 'n', 'T', 'uv', 'isl', 'tn', 'hd', 'weld')]
J = {k: F[f'j{k}'] for k in (1, 2, 3, 4, 5)}
wr, el, sh = F['jwrist'], F['jelbow'], F['sh']
UP = A(0, 0, 1)  # back of the hand; +y toward the fingers, -x the thumb's side
# ---------------------------------------------------------------- nails: seen from straight above each fingertip
sv, sn = S['v'], S['n']
NAIL = {  # middle and half width across, root and free edge along (mm from the tip)
    5: (1.4, 7.1, -16.0, 0.3),
    4: (0.2, 6.0, -14.9, -2.1),
    3: (0.3, 6.6, -15.5, -2.6),
    2: (1.2, 6.3, -16.2, -2.7),
    1: (2.8, 4.7, -12.4, -2.1),
}
NF, BACK = {}, {}
for k in NAIL:
    a, b = J[k][-2:]
    y = unit(b - a)
    g = A(F['thumb']) if k == 5 else UP
    o = b - y * 9
    for _ in range(4):
        g = unit(g - (g @ y) * y)
        q = sv - o
        m = (np.abs(q @ y) < 5) & (np.abs(q @ np.cross(y, g)) < 3.5) & (q @ g > 0) & (np.linalg.norm(q, axis=1) < 15) & (sn @ g > 0.6)
        g = sn[m].mean(0).astype(float)
    g = unit(g - (g @ y) * y)
    x = np.cross(y, g)
    NF[k] = (b, x, y, g)
    roll = np.arcsin(NAIL[k][0] / (10.5 if k == 5 else 8.8 if k > 1 else 7.6))
    BACK[k] = g * np.cos(roll) + x * np.sin(roll)
# ---------------------------------------------------------------- bones: x toward the palm, y along the bone, z the hinge
def frame(p, y, back):
    M = np.eye(4)
    y = unit(y)
    x = -unit(back - (back @ y) * y)
    M[:3, :3] = np.c_[x, y, np.cross(x, y)]
    M[:3, 3] = p
    return M


names, par, R = [], [], []


def bone(n, p, M):
    names.append(n)
    par.append(names.index(p) if p else -1)
    R.append(M)


inside = A(-0.94, 0, -0.34)  # the hollow of the elbow: this forearm was scanned half turned, as for a handshake
bone('Upper', None, frame(sh, el - sh, -inside))
bone('Forearm', 'Upper', frame(el, wr - el, -inside))
bone('Hand', 'Forearm', frame(wr, J[3][1] - wr, UP))
for k in (1, 2, 3, 4):
    for i in range(4):
        w = (0, 0.6, 1, 1)[i]
        bone(f'F{k}{i + 1}', 'Hand' if i == 0 else f'F{k}{i}', frame(J[k][i], J[k][i + 1] - J[k][i], unit(UP * (1 - w) + BACK[k] * w)))
for i in range(3):
    bone(f'F5{i + 1}', 'Hand' if i == 0 else f'F5{i}', frame(J[5][i], J[5][i + 1] - J[5][i], BACK[5]))
for i in range(3):
    M = R[1].copy()
    M[:3, 3] = el + (wr - el) * (i + 1) / 3
    bone(f'Twist{i + 1}', 'Forearm', M)
NB = len(names)
# half-way bones: they turn half as far as the joint, so a bent finger keeps its roundness
HALF = [('Upper', 'Forearm'), ('Twist3', 'Hand'), ('Hand', 'F51'), ('F51', 'F52'), ('F52', 'F53')]
HALF += [(a, b) for k in (1, 2, 3, 4) for a, b in ((f'F{k}1', f'F{k}2'), (f'F{k}2', f'F{k}3'), (f'F{k}3', f'F{k}4'))]
for a, b in HALF:
    bone(f'{a}|{b}', a, R[names.index(b)].copy())
ix = names.index
# ---------------------------------------------------------------- how the skin follows the bones
NW = weld.max() + 1
c = np.bincount(weld, minlength=NW)
P = np.stack([np.bincount(weld, V[:, a], NW) for a in range(3)], 1) / c[:, None]
TW = weld[T]
e = np.concatenate([TW[:, [0, 1]], TW[:, [1, 2]], TW[:, [2, 0]]])
e = e[e[:, 0] != e[:, 1]]
e = np.unique(np.sort(e, 1), axis=0)
w = 1 / np.maximum(np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1), 0.2)
AD = coo_matrix((np.r_[w, w], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (NW, NW)).tocsr()
LP = diags(np.asarray(AD.sum(1)).ravel()) - AD


def spread(one, zero):  # smoothest field over the skin that is 1 and 0 where given
    fx = one | zero
    f = np.where(~fx)[0]
    x = one.astype(float)
    x[f] = splu(LP[f][:, f].tocsc()).solve(-(LP[f][:, np.where(fx)[0]] @ x[fx]))
    return sat(x)


def seg(a, b):
    d = b - a
    t = np.clip(((P - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(P - a - t[:, None] * d, axis=1), t


ax_h = unit(J[3][1] - wr)
wrist_s = (P - wr) @ unit(ax_h + unit(wr - el))
on_hand = wrist_s > 0
dist = np.full((NW, 6), 99.0)
for k in J:
    dist[:, k] = np.min([seg(J[k][i], J[k][i + 1])[0] for i in range(1 if k < 5 else 0, len(J[k]) - 1)], 0)
near = dist.argmin(1)
WEB = {4: 27.5, 3: 30.0, 2: 32.0, 1: 26.0}  # how far past the knuckle the finger comes free
along = {k: (P - J[k][1]) @ unit(J[k][2] - J[k][1]) for k in J}
core = {k: (near == k) & (along[k] > WEB[k] + 7) & (dist[:, k] < 16) for k in WEB}
# which ray of the hand a place belongs to
ray = {}
for k in WEB:
    d, t = seg(J[k][0], J[k][1] + unit(J[k][1] - J[k][0]) * 4)
    ray[k] = np.abs((P - J[k][0]) @ unit(np.cross(J[k][1] - J[k][0], UP)))
lat = np.stack([ray[k] for k in (1, 2, 3, 4)], 1)
body = on_hand & np.all([along[k] < 6 for k in WEB], 0) & (dist[:, 5] > 17)
mine = {k: body & (lat.argmin(1) == k - 1) & (lat[:, k - 1] < 3.5) for k in WEB}
out1, out4 = body & ((P - J[1][0]) @ unit(np.cross(J[1][1] - J[1][0], UP)) > 0), body & ((P - J[4][0]) @ unit(np.cross(J[4][1] - J[4][0], UP)) < 0)
mine[1] |= out1
mine[4] |= out4
own = {k: core[k] | mine[k] for k in WEB}
Mk = np.stack([spread(own[k], np.any([own[i] for i in WEB if i != k], 0) | (wrist_s < -30)) for k in (1, 2, 3, 4)], 1)
Mk /= np.maximum(Mk.sum(1, keepdims=True), 1e-6)
# the thumb with its ball of muscle
d51, t51 = seg(J[5][0], J[5][1])
u5 = unit(J[5][2] - J[5][1])
web = J[4][1] - J[5][1]
web = unit(web - (web @ u5) * u5)  # from the thumb toward the forefinger, where the skin stretches between them
s5, q5 = (P - J[5][1]) @ u5, (P - J[5][1]) @ web
th = (near == 5) & (s5 > 3 + 13 * smooth(-4, 9, q5))
u51 = unit(J[5][1] - J[5][0])
web1 = J[4][1] - J[5][0]
web1 = unit(web1 - (web1 @ u51) * u51)
q51 = (P - J[5][0]) @ web1
th |= (d51 < 15) & (t51 > 0.5) & (q51 < -1)
thenar = A([(-19, 108), (-9, 92), (3, 72), (9, 52)]) * 1.07  # the line round the ball of the thumb
ty = np.interp(P[:, 0], thenar[:, 0], thenar[:, 1], left=200, right=0)
palm = P[:, 2] < -24
far = on_hand & np.where(palm, (P[:, 1] > ty) & (P[:, 0] > -19 * 1.07) | (P[:, 0] > 9 * 1.07), lat[:, 3] < 3)
far |= ((near < 5) & (dist[np.arange(NW), near] < 14) & (P[:, 1] > 112 * 1.07)) | (wrist_s < -6)
far |= on_hand & ~palm & (P[:, 0] > J[4][0][0] + (P[:, 1] - J[4][0][1]) * (J[4][1][0] - J[4][0][0]) / (J[4][1][1] - J[4][0][1]))
M5 = spread(th & ~far, far)


def turn(s, back, w0, w1, c0=0.0, c1=0.0):  # how far round the joint a place has turned (0..1); 0: palm side, 1: back
    b = sat(back)
    return 0.5 + 0.5 * np.sin(np.pi / 2 * np.clip((s - (c0 + (c1 - c0) * b)) / (w0 + (w1 - w0) * b), -1, 1))


W = np.zeros((NW, len(names)))


def chain(weight, turns, bones):  # give a weight to the bones along a chain, through the half-way bones
    left = weight.copy()
    for i, t in enumerate(turns):
        a, b = bones[i], bones[i + 1]
        h = ix(f'{a}|{b}')
        W[:, ix(a)] += left * sat(1 - 2 * t)
        half = left * np.where(t < 0.5, 2 * t, 2 - 2 * t)
        W[:, h] += half
        left = left * sat(2 * t - 1)
    W[:, ix(bones[-1])] += left


for k in (1, 2, 3, 4):
    t = []
    for i in (1, 2, 3):
        a, c_, b = J[k][i - 1 : i + 2]
        u = unit(b - c_) if i == 1 else unit(unit(c_ - a) + unit(b - c_))
        s = (P - c_) @ u
        g = BACK[k] if i > 1 else unit(UP + BACK[k])
        d = 0.5 + 0.5 * ((P - c_) @ g) / (9.5, 8.0, 6.5)[i - 1]
        t.append(turn(s, d, *((15, 10, 10, 0) if i == 1 else (8.5, 6.0) if i == 2 else (6.5, 4.6))))
    t[1] = np.where(along[k] > 12, t[1], 0)
    t[2] = np.where(along[k] > 30, t[2], 0)
    chain(Mk[:, k - 1] * (1 - M5) * (wrist_s > -40), t, [f'F{k}{i}' for i in (1, 2, 3, 4)])
t = []
for i in (1, 2):
    a, c_, b = J[5][i - 1 : i + 2]
    s = (P - c_) @ unit(unit(c_ - a) + unit(b - c_))
    d = 0.5 + 0.5 * ((P - c_) @ BACK[5]) / 9
    t.append(turn(s, d, *((11, 9) if i == 1 else (9, 6))))
half = np.where(M5 < 0.5, 2 * M5, 2 - 2 * M5)
W[:, ix('Hand|F51')] += half
chain(sat(2 * M5 - 1), t, ['F51', 'F52', 'F53'])
base = W[:, ix('Hand')].copy()
W[:, ix('Hand')] = base + sat(1 - 2 * M5) - (1 - M5)  # hand's share of the thumb's root (the rays took 1 - M5)
# the first two rays of the palm do not move; the other two only fold a little
for k in (3, 4):
    W[:, ix('Hand')] += W[:, ix(f'F{k}1')]
    W[:, ix(f'F{k}1')] = 0
for k in (1, 2):
    s = smooth(2, 34, (P - J[k][0]) @ unit(J[k][1] - J[k][0]))
    W[:, ix('Hand')] += W[:, ix(f'F{k}1')] * (1 - s)
    W[:, ix(f'F{k}1')] *= s
W = np.maximum(W, 0)
W /= np.maximum(W.sum(1, keepdims=True), 1e-6)
# wrist, forearm in four parts, elbow
back = 0.5 + 0.5 * (P[:, 2] - wr[2]) / 22
tw_ = turn(wrist_s, back, 20, 15, 2, -1)
W *= sat(2 * tw_ - 1)[:, None]
W[:, ix('Twist3|Hand')] += np.where(tw_ < 0.5, 2 * tw_, 2 - 2 * tw_)
fore = sat(1 - 2 * tw_)
f = np.clip(((P - el) @ unit(wr - el)) / np.linalg.norm(wr - el), 0, 1) * 3
te = turn((P - el) @ unit(unit(wr - el) + unit(el - sh)), 0.5 * np.ones(NW), 38, 38)
i0 = np.minimum(f.astype(int), 2)
fr = f - i0
fr = fr * fr * (3 - 2 * fr) * 0.35 + fr * 0.65
slot = A([ix('Forearm'), ix('Twist1'), ix('Twist2'), ix('Twist3')]).astype(int)
np.add.at(W, (np.arange(NW), slot[i0]), fore * sat(2 * te - 1) * (1 - fr))
np.add.at(W, (np.arange(NW), slot[i0 + 1]), fore * sat(2 * te - 1) * fr)
W[:, ix('Upper|Forearm')] += fore * np.where(te < 0.5, 2 * te, 2 - 2 * te)
W[:, ix('Upper')] += fore * sat(1 - 2 * te)
# a last softening everywhere, so nothing pinches
DI = diags(1 / np.asarray(AD.sum(1)).ravel())
for _ in range(2):
    W = 0.5 * W + 0.5 * (DI @ (AD @ W))
o4 = np.argsort(-W, 1)[:, :4]
w4 = np.take_along_axis(W, o4, 1)
print('weight lost to the four-bone limit: worst %.3f, 99%% %.4f' % tuple(np.percentile(1 - w4.sum(1), (100, 99))))
w4 /= w4.sum(1, keepdims=True)
o4, w4 = o4[weld], w4[weld]
R = np.array(R)
# how thick the flesh is under each place: the largest ball that fits there (light shines through the thin parts)
nw = np.zeros((NW, 3))
nw[weld] = Nn
some = np.random.default_rng(1).permutation(NW)[:7000]
thick = np.zeros(NW)
for i in range(0, NW, 2000):
    q = P[i : i + 2000, None] - P[None, some]
    d2 = (q**2).sum(2)
    h = (q * nw[i : i + 2000, None]).sum(2)
    b = np.where((h > 0.3) & (d2 > 9), d2 / np.maximum(h, 0.3), 200)
    thick[i : i + 2000] = np.partition(b, 3, 1)[:, 3]
for _ in range(6):
    thick = 0.4 * thick + 0.6 * (DI @ (AD @ thick))
print('flesh: thumb web %.0f mm, middle finger %.0f, palm %.0f, wrist %.0f' % tuple(np.median(thick[np.linalg.norm(P - q, axis=1) < r_]) for q, r_ in ((A(-35.5, 97, -30) * 1.07, 9), (J[3][2], 14), (J[3][1] * 0.6 + J[3][0] * 0.4, 20), (wr, 32))))
thick = thick[weld]
# ---------------------------------------------------------------- colour, painted on the skin itself (mm), so the seams vanish
N = 2048
PX, NM, I, OW, H1, H2, cov, nx, ny = [Z[k] for k in ('P', 'NM', 'I', 'OW', 'H1', 'H2', 'cov', 'nx', 'ny')]
full = I >= 0
p = PX[full]
n_ = NM[full]
own_ = OW[full][:, :6]


def on(a):  # list of skin points -> picture
    z = np.zeros((N, N), np.float32)
    z[full] = a
    return z


def noise(f, seed):
    g = np.random.default_rng(seed).random((64, 64, 64), np.float32)
    q = p * f + 1000
    i = np.floor(q).astype(int)
    u = q - i
    u = u * u * (3 - 2 * u)
    i &= 63
    o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                o = o + g[(i[:, 0] + a) & 63, (i[:, 1] + b) & 63, (i[:, 2] + c) & 63] * (u[:, 0] if a else 1 - u[:, 0]) * (u[:, 1] if b else 1 - u[:, 1]) * (u[:, 2] if c else 1 - u[:, 2])
    return o


n1, n2, n3, n4, n5 = noise(0.045, 1), noise(0.16, 2), noise(0.55, 3), noise(1.7, 4), noise(3.6, 5)
# which way is the back: of the hand, of each finger, of the thumb (own: little..index, thumb, hand)
gb = own_[:, :4] @ np.stack([BACK[k] for k in (1, 2, 3, 4)]) + own_[:, 4:5] * BACK[5] + np.maximum(1 - own_[:, :5].sum(1, keepdims=True), 0) * UP
gb /= np.linalg.norm(gb, axis=1, keepdims=True)
up_arm = smooth(20, -60, (p - wr) @ unit(ax_h + unit(wr - el)))  # 1 on the forearm
d = (n_ * gb).sum(1) + (n2 - 0.5) * 0.35 + (n3 - 0.5) * 0.15
bk = smooth(-0.52, 0.22, d)  # 0 palm .. 1 back
bk = bk * (1 - up_arm) + (0.55 + 0.45 * smooth(-0.8, 0.5, d)) * up_arm
near_ = lambda q, s: np.exp(-((p - q) ** 2).sum(1) / (2 * s * s))
skin_at = lambda j, g, r: j + g * r
kn = np.zeros(len(p))
for k in (1, 2, 3, 4):
    r_ = (8.2, 9.4, 9.8, 9.4)[k - 1]
    kn += 1.05 * near_(skin_at(J[k][2], BACK[k], r_), 6.2) + 0.6 * near_(skin_at(J[k][3], BACK[k], r_ * 0.8), 4.4) + 0.55 * near_(skin_at(J[k][1], UP, 11), 8.5)
kn += 0.95 * near_(skin_at(J[5][2], BACK[5], 9.5), 6.8) + 0.4 * near_(skin_at(J[5][1], BACK[5], 11), 8.5)
kn = np.clip(kn, 0, 1.15) * smooth(0.45, 0.95, bk)
tips = sum(near_(J[k][-1] - unit(J[k][-1] - J[k][-2]) * 7, 8.5) for k in J)
nail, nd, root, edge_ = [np.zeros(len(p), np.float32) for _ in range(4)]
nd += 9
for k, (cx, hw, y0, y1) in NAIL.items():
    b, x, y, g = NF[k]
    q = p - b
    X, Y_, H_ = q @ x, q @ y, q @ g
    m = (np.abs(X - cx) < hw + 4) & (Y_ > y0 - 4) & (Y_ < y1 + 4) & (H_ > -8) & (n_ @ g > -0.35)
    u = (X[m] - cx) / hw
    t = (Y_[m] - y0) / (y1 - y0)
    # rounded root, straight sides, the free edge follows the fingertip
    top, bot = 1 - 0.20 * u**2, 0.18 * np.abs(u) ** 2.6
    dd = np.maximum(np.abs(u) - 1, np.maximum(t - top, bot - t) * (y1 - y0) / hw) * hw  # mm outside the nail
    dd += (n4[m] - 0.5) * 0.25
    w = sat(0.5 - dd / 0.35)
    f = np.where(m)[0]
    nail[f] = np.maximum(nail[f], w)
    nd[f] = np.minimum(nd[f], np.abs(dd))
    root[f] = np.maximum(root[f], w * sat(1 - (t - bot) / (0.20 if k == 5 else 0.13)) * sat(1.25 - u**2 * 1.4) * (1 if k > 2 else 0.45))
    edge_[f] = np.maximum(edge_[f], w * smooth(1.35, 0.75, (top - t) * (y1 - y0)))
c_ = cov[full]
fs_ = np.stack([smooth(2, 14, (p - J[k][1]) @ unit(J[k][2] - J[k][1])) * own_[:, k - 1] for k in (1, 2, 3, 4)] + [smooth(-4, 8, (p - J[5][1]) @ unit(J[5][2] - J[5][1])) * own_[:, 4]]).sum(0)  # 1 on the fingers
blur = lambda a, s: (G(on(a * c_), s) / np.maximum(G(on(c_), s), 1e-3))[full]
h1 = H1[full] - blur(H1[full], 9)  # thin lines only, not the hollows between the fingers
# folds are lines: averaged along the best of twelve directions, so the grain of the scan (dots) falls away
long_ = np.zeros((N, N), np.float32)
hc = on(-h1 * c_)
for k_, w_ in ((0, 21), (1, 13), (2, 23), (3, 9)):  # three to four mm, in the pixels of each part of the map
    here = I == k_
    for a_ in range(12):
        m = np.zeros((w_, w_), np.float32)
        c, r_ = w_ // 2, np.pi * a_ / 12
        cv2.line(m, (round(c - c * np.cos(r_)), round(c - c * np.sin(r_))), (round(c + c * np.cos(r_)), round(c + c * np.sin(r_))), 1, 1)
        long_ = np.where(here, np.maximum(long_, cv2.filter2D(hc, -1, m / m.sum())), long_)
long_ = long_[full]
side_ = 1 - 0.9 * fs_ * smooth(0.55, 0.25, np.abs((n_ * gb).sum(1)))  # the scan is rough where front and back of a finger meet
fold = smooth(0.014, 0.060, long_) * smooth(-0.020, 0.030, -h1) * c_ * smooth(-0.55, -0.15, H2[full]) * side_
ridge = smooth(0.015, 0.08, h1) * c_ * side_
line = smooth(0.02, 0.32, -(H2[full] - 0.05)) * c_ * (1 - bk) * smooth(-1.1, -0.4, H2[full])  # the lines of the palm
h2 = H2[full] - blur(H2[full], 42)
vein = smooth(0.03, 0.22, h2) * bk * (1 - np.minimum(kn * 1.5, 1)) * (1 - fs_) * c_
vein = np.maximum(vein * (1 - up_arm), smooth(0.02, 0.09, h2) * up_arm * bk * 0.9 * c_)
C = lambda *c: np.array(c, np.float32)
mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[:, None]
mul = lambda a, t: a * t[:, None]
flat_ = lambda *c: np.broadcast_to(C(*c), (len(p), 3))
speck = 1 + (n4 - 0.5) * 0.16 + (n5 - 0.5) * 0.14
# young: warm brown, lighter and pinker in the palm, darker on the knuckles and in every fold
y = mix(flat_(0.335, 0.172, 0.097), C(0.300, 0.150, 0.084), up_arm * 0.7)
y = mix(y, C(0.485, 0.280, 0.186), 1 - bk)
y = mul(y, (1 + (n1 - 0.5) * 0.24 + (n2 - 0.5) * 0.20 + (n3 - 0.5) * 0.12) * speck)
blood = np.clip(tips * 0.55 * (0.45 + 0.55 * (1 - bk)) + kn * 0.12 + sat(n1 * 1.7 - 0.65) * (1 - bk) * 0.5, 0, 0.7)
y = mix(y, C(0.440, 0.185, 0.122), blood)
y = mul(y, 1 - kn * (0.20 + 0.22 * n3))
y = y * (1 - (fold * (1 - 0.55 * np.minimum(kn, 1)))[:, None] * C(0.32, 0.41, 0.46)) * (1 + ridge * 0.07)[:, None]
y = y * (1 - line[:, None] * C(0.24, 0.36, 0.42))
y = mix(y, y * C(0.80, 0.95, 1.06), vein * 0.75)
pl = mix(flat_(0.425, 0.228, 0.158), C(0.490, 0.315, 0.240), root * 0.85)  # nail, with its half-moon
pl = mix(pl, C(0.470, 0.385, 0.290), edge_ * 0.85)
y = mix(y, mul(pl, 1 + (n4 - 0.5) * 0.05 + (n2 - 0.5) * 0.10), nail)
rim = np.exp(-((nd / 0.55) ** 2)) * (1 - edge_)
y = y * (1 - rim[:, None] * C(0.30, 0.40, 0.44))
# old: drier and paler, mottled, folds and veins stand out, spots from the sun
o = mix(flat_(0.385, 0.235, 0.152), C(0.46, 0.30, 0.215), 1 - bk)
o = mul(o, (1 + (n1 - 0.5) * 0.42 + (n2 - 0.5) * 0.42 + (n3 - 0.5) * 0.30) * speck)
o = mix(o, C(0.30, 0.135, 0.105), np.clip(n1 * 1.6 - 0.75, 0, 1) * 0.5 * bk)
o = mul(o, (1 - kn * 0.30) * (1 - fold * 0.58) * (1 + ridge * 0.14) * (1 - line * 0.45))
o = mix(o, C(0.225, 0.165, 0.155), vein * 0.66)
rng = np.random.default_rng(4)
bare = np.where((bk > 0.9) & (fs_ < 0.5) & (up_arm < 0.9))[0]
spot = np.zeros(len(p), np.float32)
for s_, r_, a_ in zip(p[rng.choice(bare, 64, replace=False)], rng.gamma(2.0, 0.55, 64) + 0.6, rng.uniform(0.25, 1, 64)):
    m = np.linalg.norm(p - s_, axis=1)
    f = np.where(m < r_ * 3)[0]
    spot[f] = np.maximum(spot[f], sat((1.25 - m[f] / r_ - (n3[f] - 0.5) * 1.3 - (n2[f] - 0.5) * 1.1) * 1.5) ** 1.5 * a_)
o = mix(o, C(0.150, 0.078, 0.042), spot * bk * 0.62)
o = mix(o, mul(flat_(0.50, 0.37, 0.25), 1 + (n4 - 0.5) * 0.2), nail)
o = mul(o, 1 - rim * 0.42)
# two small moles, as on anyone
for q, r_, a_ in ((J[4][0] * 0.45 + J[4][1] * 0.55 + A(9, 0, 14), 0.95, 0.75), (el + (wr - el) * 0.72 + A(-6, 0, 30), 1.25, 0.7)):
    f = np.where((np.linalg.norm(p - q, axis=1) < 16) & (bk > 0.6))[0]
    if len(f):
        q = p[f[np.argmin(np.linalg.norm(p[f] - q, axis=1))]]
        w = sat((r_ + 0.25 - np.linalg.norm(p - q, axis=1)) / 0.5) * a_
        y, o = mix(y, C(0.075, 0.036, 0.024), w), mix(o, C(0.075, 0.036, 0.024), w)
print('painted', round(time.time() - t0, 1))
# ---------------------------------------------------------------- relief
K = 256


def hp(a, s):
    return a - G(a, s)


best = None
quiet = np.abs(on(H1[full])) + 0.35 * np.abs(hp(on(H2[full]), 14)) + 9 * (cov < 0.98)
qi = cv2.boxFilter(quiet, -1, (288, 288), anchor=(0, 0), normalize=True)[: N - 288, : N - 288]
qi[(I[: N - 288, : N - 288] != 0)] = 9
y0, x0 = np.unravel_index(np.argmin(qi), qi.shape)
print('tile from', y0, x0)
w = np.clip(np.arange(32) / 32, 0, 1)


def tile(a):
    a = hp(a, 7)[y0 : y0 + 288, x0 : x0 + 288].copy()
    a[:32] = a[:32] * w[:, None] + a[256:288] * (1 - w[:, None])
    a = a[:256]
    a[:, :32] = a[:, :32] * w[None] + a[:, 256:288] * (1 - w[None])
    return a[:, :256]


mx, my = tile(nx), tile(ny)
g = 0.16 / np.sqrt((mx**2 + my**2).mean())
mx, my = mx * g, my * g
cv2.imwrite(OUT + '/skin_n.jpg', np.clip(np.stack([np.full_like(mx, 128), -my * 200 + 128, mx * 200 + 128], -1), 0, 255).astype(np.uint8), [1, 90, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
rep = lambda a: np.tile(a, (N // K + 1, N // K + 1))[:N, :N]
smoothnail = (1 - 0.75 * on(nail)) * on(0.45 + 0.55 * side_)
fx, fy = [(a * cov + rep(b) * 0.8 * (1 - cov) * full) * smoothnail for a, b in ((nx, mx), (ny, my))]
cav = np.clip(0.5 + on(np.where(h1 < 0, h1 * 5.0, h1 * 2.6) * side_ - line * 0.10) * cov, 0, 1)
nrm = np.stack([cav * 255, np.clip(-fy * 0.42 * 127 + 128, 0, 255), np.clip(fx * 0.42 * 127 + 128, 0, 255)], -1)  # b g r = height, -y, x ; slope .42 per unit
fill = EDT(~full, return_distances=False, return_indices=True)
pad = lambda a: a[fill[0], fill[1]]
srgb = lambda c: np.clip(np.where(c < 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055), 0, 1) * 255
pic = lambda a: pad(np.stack([on(a[:, i]) for i in range(3)], -1))
a = np.dstack([pic(srgb(y)), pad(on(255 - 127 * nail))]).astype(np.uint8)  # never clear: a clear pixel would lose its colour
Image.fromarray(a, 'RGBA').save(OUT + '/hand_d.webp', quality=90, method=4, exact=True)
oj = cv2.resize(pic(srgb(o)), (1536, 1536), interpolation=cv2.INTER_AREA)[..., ::-1].astype(np.uint8)
cv2.imwrite(OUT + '/hand_o.jpg', oj, [1, 88])
cv2.imwrite(OUT + '/hand_n.jpg', pad(nrm).astype(np.uint8), [1, 91, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
# ---------------------------------------------------------------- pack: metres, wrist at the origin, the scanned pose is the rest pose
wb = np.round(w4 * 255).astype(int)
wb[:, 0] += 255 - wb.sum(1)
R[:, :3, 3] = (R[:, :3, 3] - wr) / 1000
Vm = (V - wr) / 1000
T, od = reorder(T, Vm)
Vm, Nn, tn, hd, uv, isl, o4, w4, wb, thick = [x[od] for x in (Vm, Nn, tn, hd, uv, isl, o4, w4, wb, thick)]
np.savez(D + '/rest.npz', Rj=R, par=par, names=names, V=Vm, T=T, n=Nn, w4=w4, o4=o4, NB=NB)
q16, box = quant(Vm)
e1, e2 = Vm[T[:, 1]] - Vm[T[:, 0]], Vm[T[:, 2]] - Vm[T[:, 0]]
d1, d2 = uv[T[:, 1]] - uv[T[:, 0]], uv[T[:, 2]] - uv[T[:, 0]]
dn = np.sqrt(np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) / np.maximum(np.linalg.norm(np.cross(e1, e2), axis=1), 1e-12))
pack(
    OUT + '/hand.bin',
    dict(p=q16, n=oct8(Nn), t=np.c_[oct8(tn), hd.astype(np.int8), np.clip(thick * 3, 1, 127).astype(np.int8)], uv=np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16), j=o4.astype(np.uint8), w=wb.astype(np.uint8), i=T.astype(np.uint16).ravel()),
    dict(
        box=box,
        names=names,
        bones=NB,  # after these come the half-way bones, each between two others
        par=[int(x) for x in par],
        half=[[ix(a), ix(b)] for a, b in HALF],
        rest=np.round(R.transpose(0, 2, 1).reshape(-1, 16), 6).tolist(),
        dens=[round(float(np.median(dn[isl[T[:, 0]] == k])), 3) for k in range(4)],
    ),
    delta=('p', 'uv', 'i'),
)
print('done', round(time.time() - t0, 1))
cv2.imwrite(D + '/paint.jpg', np.hstack([cv2.resize(x, (1000, 1000), interpolation=cv2.INTER_AREA) for x in (a[..., 2::-1], oj, pad(nrm).astype(np.uint8))]))
