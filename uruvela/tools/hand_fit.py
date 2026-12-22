"""Bend the rigged arm into the pose of the scanned hand: joints and bone lengths by least squares.
usage: hand_fit.py WORKDIR RIG.glb   (run hand_scan.py first)"""

import sys, time

sys.path.insert(0, __file__.rsplit('/', 1)[0])
D_, RIG = sys.argv[1:3]
from rig import Rig, Ro
import numpy as np
from scipy.spatial import cKDTree
from scipy.optimize import least_squares

r = Rig(RIG, 1)
S = np.load(D_ + '/scan.npz')
Z = np.load(D_ + '/z.npz')
sv, sn = S['v'].astype(float), S['n'].astype(float)
rng = np.random.default_rng(0)
sub = rng.choice(len(sv), 24000, replace=False)
tree = cKDTree(sv[sub])
tv, tn = sv[sub], sn[sub]
# boundary of the open scan: points whose edge belongs to one triangle
e = np.sort(np.concatenate([S['f'][:, [0, 1]], S['f'][:, [1, 2]], S['f'][:, [2, 0]]]), 1)
u, c = np.unique(e, axis=0, return_counts=True)
bd = np.unique(u[c == 1])
btree = cKDTree(sv[bd])
print('boundary', len(bd))
VAL = np.where(np.isfinite(Z['z']))


def P(x, y, dep=0.0):  # image px -> scan mm, dep below the surface
    X = (x - 20) / 5 + Z['ox']
    Y = Z['oy'] - (y - 20) / 5
    yy, xx = VAL
    i = np.argsort((yy - y) ** 2 + (xx - x) ** 2)[:40]
    return np.array([X, Y, np.median(Z['z'][yy[i], xx[i]]) - dep])


F = {
    5: [(330, 95), (520, 150), (632, 290), (700, 405)],
    4: [(432, 290), (636, 540), (727, 650), (778, 722)],
    3: [(395, 400), (575, 612), (694, 742), (757, 812)],
    2: [(318, 455), (483, 632), (603, 752), (672, 822)],
    1: [(245, 490), (368, 632), (455, 722), (520, 775)],
}
dep = {
    5: [14, 10, 8, 4],
    2: [11, 8.5, 6.5, 4],
    3: [11, 8.5, 6.5, 4],
    4: [11, 8.5, 6.5, 4],
    1: [10, 7.5, 6, 3.5],
}
LM = {}
for k in F:
    for i in range(4):
        LM[(k, i)] = P(*F[k][i], dep[k][i])
wrist = P(60, 82, 20)
H = r.idx('Hand.R')
J = {k: [r.idx(f'Finger_{k}.{i}.R') for i in ((1, 2, 3, 4) if k < 5 else (1, 2, 3))] for k in F}
handv = np.where(
    (
        r.w
        * np.isin(
            r.j, [i for i, n in enumerate(r.names) if ('Finger' in n or 'Hand' in n) and '.R' in n]
        )
    ).sum(1)
    > 0.6
)[0]
# tip of each finger: distance from last joint
tipL = {
    k: max(
        ((r.v[handv] - r.bind[J[k][-1]][:3, 3]) @ r.bind[J[k][-1]][:3, 1])[
            np.linalg.norm(r.v[handv] - r.bind[J[k][-1]][:3, 3], axis=1) < 0.035
        ]
    )
    for k in F
}
print('tips', tipL)
Rz = lambda a: Ro.from_euler('z', -a).as_matrix()
# in this rig finger k>1 : x.1 = metacarpal base, x.2 = knuckle, x.3 = pip, x.4 = dip ; thumb x.1 cmc, x.2 mcp, x.3 ip
print({k: [round(float(np.linalg.norm(r.lb[j][:3, 3])), 4) for j in J[k]] for k in F})


def unpack(x):
    g = x[:7]
    rot, sc = {}, {}
    o = 7
    for k in F:
        n = len(J[k])
        base = J[k]
        if k == 5:
            seq = [('r', base[0]), ('r2', base[1]), ('f', base[2])]
        else:
            seq = [('m', base[0]), ('r', base[1]), ('f', base[2]), ('f', base[3])]
        for t, j in seq:
            if t == 'r':
                rot[j] = Ro.from_rotvec(x[o : o + 3]).as_matrix()
                o += 3
            elif t in ('r2', 'm'):
                rot[j] = Ro.from_rotvec([x[o], 0, x[o + 1]]).as_matrix()
                o += 2
            elif t == 'f':
                rot[j] = Rz(x[o])
                o += 1
        for j in base[:-1]:
            sc[j] = np.exp(x[o])
            o += 1
    off = x[o : o + 15].reshape(5, 3)
    o += 15
    return g, rot, sc, off, o


def world(x):
    g, rot, sc, off, _ = unpack(x)
    lb0 = r.lb.copy()
    for i, k in enumerate(F):
        r.lb[J[k][0]][:3, 3] = lb0[J[k][0]][:3, 3] * (1 + off[i])
    A = np.eye(4)
    A[:3, :3] = Ro.from_rotvec(g[:3]).as_matrix() * np.exp(g[6]) * 1000
    A[:3, 3] = g[3:6] * 10
    W = r.pose(rot, sc, A @ np.linalg.inv(r.bind[H]))
    r.lb = lb0
    return W


nx = len(np.zeros(1))
x0 = np.zeros(200)
_, _, _, _, NP = unpack(x0)
x0 = np.zeros(NP)
print('params', NP)
# initial frame: rig hand axes -> scan: y (toward fingers) = middle knuckle - wrist ; -x = dorsal ;
y = LM[(3, 0)] - wrist
y /= np.linalg.norm(y)
d = np.array([0, 0, 1.0])
z = np.cross(-d, y)
z /= np.linalg.norm(z)
X = np.cross(y, z)
x0[:3] = Ro.from_matrix(np.c_[X, y, z]).as_rotvec()
x0[3:6] = wrist / 10
x0[6] = np.log(1.0)
pri = np.full(NP, 0.25)
pri[:7] = 0
pri[6] = 2.0


def joints(W):
    o = []
    for k in F:
        js = J[k]
        pts = [W[j][:3, 3] for j in js]
        last = W[js[-1]]
        tip = last[:3, 3] + last[:3, 1] * tipL[k] * 0.92
        sel = [pts[0], pts[1], pts[2], tip] if k == 5 else [pts[1], pts[2], pts[3], tip]
        o += [(sel[i] - LM[(k, i)]) for i in range(4)]
    return np.array(o)


sb = handv[::4]
SJ, SW, SV, SN = r.j[sb], r.w[sb], r.v[sb], r.n[sb]
FJ = np.array([r.names[a[b.argmax()]] for a, b in zip(SJ, SW)])


def sskin(W):
    M = np.einsum('nij,njk->nik', W, r.ibm)[SJ]
    M = (M * SW[..., None, None]).sum(1)
    o = np.einsum('nij,nj->ni', M[:, :3, :3], SV) + M[:, :3, 3]
    m = np.einsum('nij,nj->ni', M[:, :3, :3], SN)
    return o, m / np.linalg.norm(m, axis=1, keepdims=True)


bdd = btree.query(tv)[0]
cand = np.where(bdd > 1.5)[0]
rs = rng.choice(cand, 2600, replace=False)
RV, RN = tv[rs], tn[rs]


def nrm(v):
    t = r.f
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    n = np.zeros_like(v)
    [np.add.at(n, t[:, i], fn) for i in range(3)]
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def res(x, ws, wl):
    W = world(x)
    lm = (joints(W) * wl * np.array([1, 1, 0.5])).ravel()
    out = [lm, x * pri * 6]
    if ws > 0:
        v, n = sskin(W)
        dd, i = tree.query(v + n * 0, distance_upper_bound=RAD)
        hit = np.isfinite(dd)
        i = np.where(hit, i, 0)
        ok = hit & (n[:, 2] > -0.05) & ((n * tn[i]).sum(1) > 0.45)
        q = ((v - tv[i]) * tn[i]).sum(1)
        b = btree.query(v)[0]
        w = (
            ok
            * np.clip((RAD - np.where(hit, dd, RAD)) / (RAD * 0.4), 0, 1)
            * np.clip((b - 0.8) / 2, 0, 1)
        )
        out.append(ws * RAD * 0.5 * np.tanh(q / (RAD * 0.5)) * w)
        t2 = cKDTree(v)
        d2, k = t2.query(RV, k=3)
        d2 = d2[:, 0]
        nn = n[k].mean(1)
        q2 = ((RV - v[k].mean(1)) * nn).sum(1)
        lat = np.sqrt(np.maximum(d2**2 - q2**2, 0))
        g = (nn * RN).sum(1) > 0.1
        out.append(ws * 0.7 * RAD * 0.5 * np.tanh(q2 / (RAD * 0.5)) * g)
        out.append(ws * 0.5 * np.maximum(lat - 3.0, 0).clip(0, RAD))
    return np.concatenate(out)


RAD = 30
t = time.time()
s = least_squares(res, x0, args=(0, 1.0), max_nfev=40)
print('lm', s.cost, time.time() - t)
print(np.round(joints(world(s.x)), 1).tolist())
for RAD, ws, wl, n in ((26, 0.02, 1.2, 8), (16, 0.03, 0.8, 8)):
    s = least_squares(res, s.x, args=(ws, wl), max_nfev=n)
    print(RAD, round(s.cost, 2), round(time.time() - t, 1))
np.save(D_ + '/x.npy', s.x)
W = world(s.x)
v, n = r.skin(W, n=r.n)
dd, i = tree.query(v[handv])
ok = n[handv][:, 2] > 0.2
print('scale', np.exp(s.x[6]))
t2 = cKDTree(v[handv])
d2, k = t2.query(tv[cand])
q2 = np.abs(((tv[cand] - v[handv][k]) * n[handv][k]).sum(1))
print(
    'scan->rig mm: median',
    np.median(q2),
    'p90',
    np.percentile(q2, 90),
    'p98',
    np.percentile(q2, 98),
)
np.savez(D_ + '/fit.npz', W=W, v=v, n=n, handv=handv)
# picture: overlay
import cv2

im = cv2.imread(D_ + '/scan.png')
q = np.stack([(v[:, 0] - Z['ox']) * 5 + 20, (Z['oy'] - v[:, 1]) * 5 + 20], -1)
hs = set(handv.tolist())
for tt in r.f:
    if tt[0] in hs and n[tt].mean(0)[2] > 0:
        cv2.polylines(im, [np.round(q[tt]).astype(np.int32)], True, (0, 255, 0), 1)
cv2.imwrite(D_ + '/fit.png', im)
