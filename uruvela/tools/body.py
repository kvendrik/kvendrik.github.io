"""His seated body as he sees it himself: the scan of a seated monk without its head, right forearm and hands. The cloth they hid is
filled in; the bare right shoulder is made to fit the arm of hand.py and follows it when it moves; the left arm stays in its sleeve.
usage: body.py seg.npz HANDDIR OUT.bin   (after body_seg.py and hand.py).  Output: metres, floor at 0, he faces -z."""

import os, sys, time

sys.path.insert(0, __file__.rsplit('/', 1)[0])
import numpy as np, trimesh, fast_simplification as fs, pymeshlab
from pack import pack, quant, oct8, reorder
from scipy.interpolate import griddata
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import connected_components
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
from trimesh.ray.ray_pyembree import RayMeshIntersector as RMI

SCALE = 0.473
SHOULDER, WRIST, POLE = [np.array(p) for p in ((0.205, 0.595, 0.07), (0.0928, 0.2522, -0.0777), (0.45, 0.25, 0.25))]  # right arm in the lap, as in game.js
JOIN = 0.125  # metres above the elbow where the scanned arm takes over
t0 = time.time()
unit = lambda a: a / np.linalg.norm(a)
said = lambda *a: print('%5.1f s ' % (time.time() - t0), *a, flush=True)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


posture = lambda y: -0.075 * smooth(0.14, 0.52, y)  # the monk is old and stoops; he sits upright
z = np.load(sys.argv[1])
V, T, l, skin = [z[k] for k in ('V', 'T', 'lab', 'skin')]
q = np.c_[-V[:, 0], V[:, 1] + 0.952, -V[:, 2]] * SCALE  # from the scan to metres
m = skin & (l == np.bincount(l[skin]).argmax())  # head, chest, right arm and both hands are one piece of skin
el, sh = np.array([0.235, 0.315, 0.10]), np.array([0.205, 0.595, 0.145])  # his own elbow and shoulder
along = (q - el) @ unit(sh - el)
round_ = np.hypot(q[:, 0] - 0.012, q[:, 2] - 0.112)  # distance from the middle of the neck
head = (m & (round_ < 0.13) & (q[:, 1] > 0.572 + (q[:, 2] - 0.06) * 0.66 + 0.5 * np.maximum(round_ - 0.066, 0))) | (q[:, 1] > 0.69)
END = JOIN - 0.045
arms = (m & (q[:, 0] > 0.09) & (along < END)) | (m & (q[:, 1] < 0.28))
# cloth that touched an arm or a hand curls up to it: cut that away too, but keep the cuff on his left wrist
reach = lambda what, far: cKDTree(q[what]).query(q, distance_upper_bound=far)[0]
cuff = ~skin & (q[:, 0] < -0.10) & (q[:, 2] > -0.045) & (q[:, 1] > 0.166) & (q[:, 1] < 0.30)
dead = head | arms | (~skin & (reach(arms, 0.03) < np.where(cuff, 0.0015, 0.021))) | (~skin & (reach(head, 0.03) < 0.010))
N = np.asarray(trimesh.Trimesh(q, T, process=False).vertex_normals)
if (N[:, 2] * (q[:, 2] - q[:, 2].mean())).mean() < 0:
    N = -N
keep = ~dead


def cap(ring, n, sink, inset=1.0, order=5):  # a skin of points stretched over a ring of points, facing n
    c, n = ring.mean(0), unit(np.asarray(n, float))
    e1 = unit(np.cross(n, [0.3, 0.2, 1.0]))
    e2 = np.cross(n, e1)
    r_ = ring - c
    th = np.arctan2(r_ @ e2, r_ @ e1)
    wave = lambda a, t=1.0: np.stack([np.ones_like(a)] + [f(k * a) * t**k for k in range(1, order + 1) for f in (np.cos, np.sin)], -1)
    fit = lambda y: np.linalg.solve(wave(th).T @ wave(th) + 1e-3 * len(th) * np.eye(2 * order + 1), wave(th).T @ y)
    size, rise = fit(np.hypot(r_ @ e1, r_ @ e2)), fit(r_ @ n)

    def at(a, t):
        d = (wave(a) @ size) * inset * t
        return c + np.outer(d * np.cos(a), e1) + np.outer(d * np.sin(a), e2) + np.outer(wave(a, t) @ rise + sink * (1 - t * t), n)

    a, t = [x.ravel() for x in np.meshgrid(np.linspace(0, 2 * np.pi, 120, endpoint=False), np.linspace(0.06, 0.97, 22))]
    m_ = np.cross(at(a, t + 0.01) - at(a, t), at(a + 0.02, t) - at(a, t))
    m_ /= np.linalg.norm(m_, axis=1, keepdims=True)
    return at(a, t), m_ * np.sign(m_ @ n)[:, None]


axis = unit(sh - el)
stump = q[m & keep & (q[:, 0] > 0.13) & (q[:, 1] > 0.33) & (np.abs(along - END) < 0.0025) & (np.linalg.norm(np.cross(q - el, axis), axis=1) < 0.075)]
edge = lambda a, b: np.unique(np.r_[T[:, :2], T[:, 1:], T[:, ::2]][(lambda e: (a[e[:, 0]] & b[e[:, 1]]) | (a[e[:, 1]] & b[e[:, 0]]))(np.r_[T[:, :2], T[:, 1:], T[:, ::2]])])
wrist = q[[i for i in edge(cuff, arms) if cuff[i]]]
e_ = edge(head | (reach(head, 0.03) < 0.010), keep)
neck = q[e_[keep[e_]]]
lids = [cap(stump, -axis, -0.002), cap(wrist, (0.6, -0.3, -0.74), -0.006, 0.9), cap(neck, (0, 0.93, -0.37), -0.006, 0.9, 3)]
said('stump', stump.mean(0).round(3), len(stump), ' cuff', wrist.mean(0).round(3), len(wrist), ' neck', neck.mean(0).round(3), len(neck))
SP, SN = np.r_[q[keep], np.concatenate([a for a, _ in lids])], np.r_[N[keep], np.concatenate([b for _, b in lids])]
raw = sys.argv[2] + '/raw_%x.npz' % (int(np.dot(keep, np.arange(len(keep)) % 9973)) + int(1e6 * np.abs(SP).sum()) % 100000007)  # it takes a while: kept for next time
if os.path.exists(raw):
    P, I = [np.load(raw)[k] for k in 'PI']
else:
    ms = pymeshlab.MeshSet(verbose=False)
    ms.add_mesh(pymeshlab.Mesh(vertex_matrix=SP.astype(float), v_normals_matrix=SN.astype(float)))
    ms.generate_surface_reconstruction_screened_poisson(depth=9, pointweight=6, samplespernode=1.0, preclean=False)
    P, I = ms.current_mesh().vertex_matrix(), ms.current_mesh().face_matrix()
    part = max(trimesh.Trimesh(P, I, process=False).split(only_watertight=False, repair=False), key=lambda p: len(p.faces))
    P, I = np.asarray(part.vertices), np.asarray(part.faces)
    np.savez(raw, P=P, I=I)
said('closed surface', len(P), len(I))
far, nn = cKDTree(q[keep]).query(P)
KC = skin[keep][nn].astype(np.float32)
base = neck.mean(0)
KC[(far > 0.003) & (np.linalg.norm(P - base, axis=1) < 0.11) & (P[:, 1] > 0.56)] = 1
# folds in the cloth that was filled in
n = np.asarray(trimesh.Trimesh(P, I, process=False).vertex_normals)
x_, y_, z_ = P.T
ph = 62 * (0.78 * x_ + 0.56 * y_ + 0.18 * z_) + 1.9 * np.sin(11 * y_ + 17 * z_ + 1.3) + 1.1 * np.sin(23 * x_ - 9 * z_)
p2_ = 131 * (0.70 * x_ + 0.45 * y_ - 0.35 * z_) + 2.4 * np.sin(19 * z_ + 8 * x_) + 1.7 * np.sin(31 * y_)
ridge = lambda p, soft: 1 - np.sqrt(np.sin(p / 2) ** 2 + soft)  # cloth folds: narrow crests, wide troughs
fold = 0.0125 * (ridge(ph, 0.05) - 0.35) + 0.0045 * (ridge(p2_, 0.08) - 0.35)
P = P + n * (fold * smooth(0.004, 0.028, far) * (KC < 0.5) * (y_ < 0.50) * (y_ > 0.05))[:, None]
C, CI = fs.simplify(P.astype(np.float32), I.astype(np.int64), target_count=70000)
C = C.astype(float)
KC2 = KC[cKDTree(P).query(C)[1]]
# what is drawn: the scan itself where it is whole, and patches of that surface, tucked a little under its edges
F1 = T[keep[T].all(1)]
for _ in range(12):  # teeth along the cut
    e = np.sort(np.r_[F1[:, :2], F1[:, 1:], F1[:, ::2]], axis=1)
    _, inv, cnt = np.unique(e, axis=0, return_inverse=True, return_counts=True)
    F1 = F1[(cnt[inv.ravel()] == 1).reshape(3, -1).sum(0) < 2]
big = [p for p in trimesh.Trimesh(q, F1, process=False).split(only_watertight=False, repair=False) if len(p.faces) > 400]
said('pieces of the scan', [len(p.faces) for p in big])
big = trimesh.util.concatenate(big)
P1, I1 = fs.simplify(np.asarray(big.vertices, np.float32), np.asarray(big.faces, np.int64), target_count=52000)
K1 = skin[cKDTree(q).query(P1)[1]].astype(np.float32)
farC = cKDTree(q[keep]).query(C)[0]
f = CI[(farC[CI] > 0.0018).any(1)]
u, inv = np.unique(f, return_inverse=True)
f = inv.reshape(-1, 3)
e = np.r_[f[:, :2], f[:, 1:]]
_, which = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(u),) * 2), directed=False)
most = np.zeros(which.max() + 1)
np.maximum.at(most, which, farC[u])
f = u[f[most[which[f[:, 0]]] > 0.008]]
f = f[(C[f][:, :, 1] > 0.02).all(1) & ~((KC2[f] > 0.5).any(1) & (C[f][:, :, 1] < 0.42).all(1) & (C[f][:, :, 0] > 0.15).all(1))]  # not under the seat, not the lid of the arm
for _ in range(2):
    on = np.zeros(len(C), bool)
    on[f.ravel()] = 1
    f = CI[on[CI].any(1) & (C[CI][:, :, 1] > 0.02).all(1) & ~((KC2[CI] > 0.5).any(1) & (C[CI][:, :, 1] < 0.42).all(1) & (C[CI][:, :, 0] > 0.15).all(1))]
u, inv = np.unique(f, return_inverse=True)
nC = np.asarray(trimesh.Trimesh(C, CI, process=False).vertex_normals)
P2s, I2, K2 = (C - nC * (0.0016 * smooth(0.010, 0.003, farC))[:, None])[u], inv.reshape(-1, 3), KC2[u]
B, F, K = np.r_[P1, P2s].astype(float), np.r_[I1, I2 + len(P1)], np.r_[K1, K2]
said('drawn: scan', len(I1), 'patches', len(I2))
# ---- posture, then the right shoulder
el[2] += posture(el[1])
sh[2] += posture(sh[1])
for v_ in (B, C):
    v_[:, 2] += posture(v_[:, 1])
CUFF, INTO = np.array([-0.135, 0.203, -0.026]), unit(np.array([-0.62, 0.12, 0.77]))
# his wrist is stronger than the monk's and rests a little higher: a wider cuff
d = B - CUFF
t = d @ INTO
d -= np.outer(t, INTO)
r_ = np.linalg.norm(d, axis=1)
g = smooth(0.13, 0.05, t) * smooth(-0.035, -0.012, t) * smooth(0.075, 0.05, r_) * (K < 0.5)
B += d / np.maximum(r_, 0.004)[:, None] * (0.010 * g)[:, None]
B[:, 1] += 0.009 * g * smooth(0.166, 0.190, B[:, 1])
E_ = np.concatenate([CI[:, [0, 1]], CI[:, [1, 2]], CI[:, [2, 0]]])
adj = coo_matrix((np.ones(len(E_) * 2), (np.r_[E_[:, 0], E_[:, 1]], np.r_[E_[:, 1], E_[:, 0]])), (len(C),) * 2).tocsr()
adj.data[:] = 1
along = (C - el) @ unit(sh - el)
arm_skin = (KC2 > 0.5) & (C[:, 0] > 0.13) & (C[:, 1] > 0.33)
full = arm_skin & (along < 0.20)
to_arm = cKDTree(C[arm_skin]).query(C)[0]
none = (C[:, 0] < 0.125) | (C[:, 1] < 0.33) | ((KC2 < 0.5) & (to_arm > 0.05))
free = ~full & ~none
Lp = diags(np.asarray(adj.sum(1)).ravel()) - adj
wc = full.astype(float)
fi = np.flatnonzero(free)
wc[fi] = spsolve(Lp[fi][:, fi].tocsc(), -(Lp[fi][:, np.flatnonzero(full)] @ np.ones(full.sum())))
wc = np.clip(wc, 0, 1)
wc = wc * wc * (3 - 2 * wc)
dist, i_ = cKDTree(C).query(B, k=4)
g = 1 / (dist + 1e-4)
w = (wc[i_] * g).sum(1) / g.sum(1)
w[(K > 0.5) & ((B - el) @ unit(sh - el) < 0.19) & (B[:, 0] > 0.13) & (B[:, 1] > 0.33)] = 1


def clip(B, K, w, F, s):  # cut triangles straight where s passes zero, keep the side below
    n_in = (s[F] <= 0).sum(1)
    out, extra = [F[n_in == 3]], []
    for f_ in F[(n_in > 0) & (n_in < 3)]:
        ring = []
        for a_, b_ in ((f_[0], f_[1]), (f_[1], f_[2]), (f_[2], f_[0])):
            if s[a_] <= 0:
                ring.append(a_)
            if (s[a_] <= 0) != (s[b_] <= 0):
                t_ = s[a_] / (s[a_] - s[b_])
                extra.append(np.r_[B[a_] + (B[b_] - B[a_]) * t_, K[a_], w[a_]])
                ring.append(len(B) + len(extra) - 1)
        out.append(np.array([[ring[0], ring[i], ring[i + 1]] for i in range(1, len(ring) - 1)]))
    X = np.array(extra).reshape(-1, 5)
    return np.r_[B, X[:, :3]], np.r_[K, X[:, 3]], np.r_[w, X[:, 4]], np.concatenate(out)


def two_bone(S, W, P, a=0.300, b=0.254):  # as in arm.js
    d = W - S
    L_ = np.linalg.norm(d)
    d /= L_
    c = (a * a + L_ * L_ - b * b) / (2 * a * L_)
    k = P - S
    return S + d * a * c + unit(k - d * (k @ d)) * a * np.sqrt(1 - c * c)


EL = two_bone(SHOULDER, WRIST, POLE)


def frame(S, E, W):  # of the upper arm: along it, and toward the fold of the elbow
    y = unit(E - S)
    i = unit(unit(W - E) - y)
    x = unit(i - y * (i @ y))
    return np.c_[x, y, np.cross(x, y)]


own, mine = frame(sh, el, np.array([0.125, 0.205, -0.02])), frame(SHOULDER, EL, WRIST)
B = B + ((B - sh) @ own @ mine.T + SHOULDER - B) * w[:, None]
# where it meets the moving arm, it takes on that arm's shape
r = np.load(sys.argv[2] + '/rest.npz', allow_pickle=True)
U = r['Rj'][[str(n) for n in r['names']].index('Upper')]
armv, armn = (r['V'] - U[:3, 3]) @ U[:3, :3], r['n'] @ U[:3, :3]  # in the frame of its bone, metres down from the shoulder
b_ = (B - SHOULDER) @ mine
seg = (armv[:, 1] > 0.0) & (armv[:, 1] < 0.300 - JOIN + 0.06)
polar = lambda p: (np.arctan2(p[:, 2], p[:, 0]), np.hypot(p[:, 0], p[:, 2]))
th, rad = polar(armv[seg])
S_ = np.r_[[np.c_[armv[seg, 1] / 0.05, th + k] for k in (-2 * np.pi, 0, 2 * np.pi)]].reshape(-1, 2)
tb, rb = polar(b_)
near = (w > 0.98) & (b_[:, 1] > 0.02)
want = griddata(S_, np.tile(rad, 3), np.c_[b_[near, 1] / 0.05, tb[near]], method='linear')
want = np.where(np.isnan(want), rb[near], want)
k = smooth(0.300 - JOIN - 0.115, 0.300 - JOIN - 0.01, b_[near, 1])  # 1 at the join, 0 at the shoulder's muscle
said('join: his arm %.1f mm round the bone, the other %.1f' % (1000 * np.median(rb[near][k > 0.95]), 1000 * np.median(want[k > 0.95])))
rn = rb[near] + (want - rb[near]) * k
b_[near, 0], b_[near, 2] = rn * np.cos(tb[near]), rn * np.sin(tb[near])
B[near] = b_[near] @ mine.T + SHOULDER
# open the end of the arm
cut = np.where(w > 0.9, b_[:, 1] - (0.300 - JOIN + 0.004), -1.0)
F = F[~(cut[F] > 0).all(1)]
B, K, w, F = clip(B, K, w, F, cut)
me = trimesh.Trimesh(B, F, process=False)
me.remove_unreferenced_vertices()
u = cKDTree(B).query(me.vertices)[1]
K, w = K[u], w[u]
P, I = np.asarray(me.vertices), np.asarray(me.faces)
N = np.asarray(me.vertex_normals).copy()
# at the join also that arm's normals
bp, bn = (P - SHOULDER) @ mine, N @ mine
k = smooth(0.300 - JOIN - 0.05, 0.300 - JOIN - 0.005, bp[:, 1]) * (w > 0.98)
j = k > 0
bn[j] = bn[j] * (1 - k[j, None]) + armn[cKDTree(armv).query(bp[j])[1]] * k[j, None]
N[j] = bn[j] @ mine.T
N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
N[np.abs(N).sum(1) < 0.5] = [0, 1, 0]
said('open at the join', len(P), len(I))
# ambient light, 96 cosine rays per vertex, ground included, hands excluded
rng = np.random.default_rng(1)
rm = RMI(trimesh.util.concatenate([me, trimesh.creation.box((3, 0.01, 3), trimesh.transformations.translation_matrix((0, -0.0061, 0)))]))
occ = np.zeros(len(P))
up = np.where(np.abs(N[:, 1:2]) < 0.9, [[0, 1.0, 0]], [[1.0, 0, 0]])
tx = np.cross(up, N)
tx /= np.linalg.norm(tx, axis=1, keepdims=True)
ty = np.cross(N, tx)
K_ = 96
for i in range(K_):
    r_ = np.sqrt((i + rng.random(len(P))) / K_)
    ph = 2 * np.pi * (i * 0.618034 + rng.random(len(P)) * 0.1)
    d = tx * (r_ * np.cos(ph))[:, None] + ty * (r_ * np.sin(ph))[:, None] + N * np.sqrt(1 - r_ * r_)[:, None]
    occ += rm.intersects_any(P + N * 0.003, d)
ao = 1 - occ / K_
nb = me.vertex_neighbors
ao = np.array([0.5 * a_ + 0.5 * np.mean(ao[n_]) if len(n_) else a_ for a_, n_ in zip(ao, nb)])
ao += (1 - ao) * smooth(0.02, 0.150, (P - SHOULDER) @ mine[:, 1]) * smooth(0.7, 1, w)
said('light', ao.min().round(2), ao.mean().round(2))
I, od = reorder(I, P)
Q, Nq, ao, K, w = P[od], N[od], ao[od], K[od], w[od]
q16, box = quant(Q)
said('verts', len(Q), 'tris', len(I), 'size', np.round(Q.min(0), 2), np.round(Q.max(0), 2))
M = np.eye(4)
M[:3, :3], M[:3, 3] = mine, SHOULDER
pack(
    sys.argv[3],
    dict(p=q16, n=oct8(Nq), a=np.c_[np.round(ao * 255), np.round(K * 255), np.round(w * 255), np.zeros(len(Q))].astype(np.uint8), i=I.astype(np.uint16).ravel()),
    dict(box=box, arm=np.round(M.T.ravel(), 6).tolist(), join=round(0.300 - JOIN, 4)),
    delta=('p', 'i'),
)
