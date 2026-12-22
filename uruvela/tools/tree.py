"""Grow the pippala (Ficus religiosa): trunk, buttress roots and limbs as one blended implicit
surface, the crown by space colonization, leaves hanging on long petioles, sky visibility baked in.

Axes: +y up, -z east (to the river), -x north. Trunk at the origin. Metres.
usage: tree.py OUT_DIR
"""

import sys, os, json, time
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import zoom, gaussian_filter
from skimage import measure
import fast_simplification

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(528)
T0 = time.time()


def log(*a):
    print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)


def V(*a):
    return np.array(a, float)


def east(deg, r, y):
    """point at `deg` north of east, distance r, height y"""
    a = np.radians(deg)
    return V(-np.sin(a) * r, y, -np.cos(a) * r)


def spline(pts, n):
    """Catmull-Rom through pts (k,d) resampled to n points"""
    P = np.asarray(pts, float)
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    k = len(P) - 3
    t = np.linspace(0, k - 1e-6, n)
    i = t.astype(int)
    f = (t - i)[:, None]
    a, b, c, d = P[i], P[i + 1], P[i + 2], P[i + 3]
    return 0.5 * (
        (2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f**2 + (3 * b - a - 3 * c + d) * f**3
    )


chains = []  # list of (n,4) arrays: x y z r


def chain(pts, n=24, wob=0.0, seed=None):
    c = spline(pts, n)
    if wob:
        w = rng.normal(size=(max(4, n // 3), 3))
        w = zoom(w, (n / len(w), 1), order=3)[:n]
        env = np.sin(np.linspace(0, np.pi, n))[:, None]
        c[:, :3] += w * wob * env
    chains.append(c)
    return c


# ---- main limbs (start inside the trunk). deg north of east, then shape -------------------------
limbs = []


def limb(deg, pts, n=30):
    """pts: list of (r, y, radius, ddeg)"""
    P = [np.r_[east(deg + p[3], p[0], p[1]), p[2]] for p in pts]
    c = chain(P, n, wob=0.07)
    limbs.append(c)
    return c


limb(
    8,
    [
        (0, 2.2, 0.50, 0),
        (0.55, 3.2, 0.42, 0),
        (1.9, 4.25, 0.33, 2),
        (4.4, 5.05, 0.26, 1),
        (7.4, 5.35, 0.19, -3),
        (10.0, 5.2, 0.12, -6),
        (12.4, 4.85, 0.07, -7),
    ],
)  # over the seat, to the river
limb(
    -52,
    [
        (0, 2.4, 0.48, 0),
        (0.6, 3.6, 0.40, 0),
        (1.9, 5.2, 0.32, 5),
        (4.3, 6.7, 0.24, -4),
        (7.4, 7.6, 0.16, 4),
        (10.4, 7.7, 0.09, 0),
    ],
)
limb(
    70,
    [
        (0, 2.3, 0.48, 0),
        (0.6, 3.4, 0.40, 0),
        (2.0, 4.9, 0.32, -5),
        (4.6, 6.2, 0.25, 5),
        (7.8, 6.9, 0.16, 0),
        (10.8, 6.7, 0.09, -4),
    ],
)
limb(
    128,
    [
        (0, 2.6, 0.46, 0),
        (0.5, 3.8, 0.39, 0),
        (1.7, 5.6, 0.31, 4),
        (3.9, 7.4, 0.23, -4),
        (6.8, 8.5, 0.15, 4),
        (9.6, 8.8, 0.08, 0),
    ],
)
limb(
    -118,
    [
        (0, 2.5, 0.46, 0),
        (0.55, 3.7, 0.38, 0),
        (1.8, 5.3, 0.31, -4),
        (4.2, 6.9, 0.23, 4),
        (7.3, 7.7, 0.15, 0),
        (10.2, 7.7, 0.08, 3),
    ],
)
limb(
    185,
    [
        (0, 2.4, 0.44, 0),
        (0.6, 3.5, 0.36, 0),
        (2.1, 4.8, 0.29, 3),
        (4.7, 5.9, 0.22, -3),
        (7.8, 6.4, 0.14, 3),
        (10.6, 6.2, 0.08, 0),
    ],
)
limb(
    20,
    [
        (0, 2.8, 0.52, 0),
        (0.15, 4.4, 0.44, 0),
        (0.6, 6.6, 0.36, 40),
        (1.3, 9.0, 0.27, 20),
        (2.4, 11.6, 0.18, 30),
        (3.4, 14.0, 0.09, 20),
    ],
)  # leader
limb(
    -150,
    [
        (0, 3.0, 0.46, 0),
        (0.35, 4.8, 0.37, 0),
        (1.4, 7.2, 0.29, -10),
        (3.0, 9.6, 0.20, 6),
        (4.9, 11.6, 0.12, 0),
        (6.4, 12.8, 0.07, 5),
    ],
)
# ---- trunk core ---------------------------------------------------------------------------------
chain(
    [
        (0, -0.6, 0, 0.95),
        (0.02, 0.5, 0, 0.74),
        (0.05, 1.6, 0.02, 0.63),
        (0.0, 2.8, 0.0, 0.60),
        (0, 3.9, 0, 0.55),
    ],
    20,
)
# ---- strands that run limb -> trunk -> buttress root, as figs do ----------------------------------
roots = []
root_deg = [54, -14, 96, -52, 132, -88, 168, -126, 205]
root_len = [5.2, 5.6, 4.2, 4.6, 5.4, 4.8, 4.0, 5.2, 4.4]
for i, (d, L) in enumerate(zip(root_deg, root_len)):
    hi = 0.98 if i < 2 else rng.uniform(0.8, 1.0)
    s = rng.uniform(-1, 1)
    tw = rng.uniform(-16, 16)
    P = [
        np.r_[east(d + tw * 1.6, 0.34, 4.3), 0.06],
        np.r_[east(d + tw, 0.66, 3.2), 0.18],
        np.r_[east(d + tw * 0.4, 0.74, 1.9), 0.20],
        np.r_[east(d, 0.92, 0.95), 0.22 * hi],
        np.r_[east(d + 2 * s, 1.34, 0.42), 0.215 * hi],
        np.r_[east(d + 6 * s, 2.05, 0.16), 0.185 * hi],
        np.r_[east(d + 14 * s, 0.55 * L, 0.05), 0.135],
        np.r_[east(d + 8 * s, 0.78 * L, -0.03), 0.09],
        np.r_[east(d + 20 * s, L, -0.18), 0.05],
    ]
    roots.append(chain(P, 46, wob=0.05))
    # side roots
    for _ in range(3):
        k = rng.integers(26, 38)
        p = roots[-1][k]
        dd = d + rng.choice([-1, 1]) * rng.uniform(25, 55)
        l = rng.uniform(1.0, 2.4)
        dv = east(dd, 1, 0)
        Q = [
            np.r_[p[:3], p[3] * 0.7],
            np.r_[p[:3] + dv * l * 0.35 + V(0, -0.02, 0), p[3] * 0.5],
            np.r_[p[:3] * V(1, 0, 1) + dv * l * 0.7 + V(0, 0.0, 0), p[3] * 0.34],
            np.r_[p[:3] * V(1, 0, 1) + dv * l + V(0, -0.12, 0), 0.02],
        ]
        chain(Q, 14, wob=0.05)
# ---- secondary ropes and aerial roots fused to the trunk ------------------------------------------
for i in range(34):
    d = rng.uniform(0, 360)
    tw = rng.uniform(-40, 40)
    top = rng.uniform(2.6, 5.2)
    r = rng.uniform(0.045, 0.13)
    P = [
        np.r_[east(d + tw, 0.42 + 0.02 * rng.normal(), top), r * 0.3],
        np.r_[east(d + tw * 0.6, 0.68 + 0.03 * rng.normal(), top * 0.66), r],
        np.r_[east(d + tw * 0.25, 0.74 + 0.03 * rng.normal(), top * 0.33), r * 1.05],
        np.r_[east(d, 0.98 + 0.05 * rng.normal(), 0.25), r * 1.15],
        np.r_[east(d + rng.uniform(-10, 10), 1.35 + rng.uniform(0, 0.5), -0.12), r * 0.7],
    ]
    chain(P, 26, wob=0.045)


def segs(cs):
    A = np.concatenate([c[:-1] for c in cs])
    B = np.concatenate([c[1:] for c in cs])
    return A, B


def vnoise(shape, cell, h, sx=(1, 1, 1)):
    """smooth noise on a grid; cell = feature size in metres"""
    n = [max(4, int(np.ceil(s * h / (cell * k))) + 3) for s, k in zip(shape, sx)]
    g = rng.normal(size=n).astype(np.float32)
    z = zoom(g, [(s + 2) / m for s, m in zip(shape, n)], order=3)[
        : shape[0], : shape[1], : shape[2]
    ]
    return z


def field(lo, hi, h, cs, k):
    lo, hi = np.array(lo, float), np.array(hi, float)
    n = np.ceil((hi - lo) / h).astype(int) + 1
    S = np.zeros(n, np.float32)
    pad = 7 * k
    ax = [(lo[i] + h * np.arange(n[i])).astype(np.float32) for i in range(3)]

    def box(p, q, R):
        return np.maximum(0, np.floor((np.minimum(p, q) - R - lo) / h).astype(int)), np.minimum(
            n, np.ceil((np.maximum(p, q) + R - lo) / h).astype(int) + 1
        )

    for c in cs:
        c0, c1 = box(c[:, :3].min(0), c[:, :3].max(0), c[:, 3].max() + pad)
        if np.any(c1 <= c0):
            continue
        T = np.full(c1 - c0, 9e3, np.float32)
        for a, b in zip(c[:-1], c[1:]):
            i0, i1 = box(a[:3], b[:3], max(a[3], b[3]) + pad)
            if np.any(i1 <= i0):
                continue
            X = ax[0][i0[0] : i1[0], None, None]
            Y = ax[1][None, i0[1] : i1[1], None]
            Z = ax[2][None, None, i0[2] : i1[2]]
            ab = (b - a)[:3]
            L2 = float(ab @ ab) + 1e-9
            t = np.clip(((X - a[0]) * ab[0] + (Y - a[1]) * ab[1] + (Z - a[2]) * ab[2]) / L2, 0, 1)
            d = np.sqrt(
                (X - a[0] - t * ab[0]) ** 2
                + (Y - a[1] - t * ab[1]) ** 2
                + (Z - a[2] - t * ab[2]) ** 2
            ) - (a[3] + t * (b[3] - a[3]))
            o = i0 - c0
            e = i1 - c0
            v = T[o[0] : e[0], o[1] : e[1], o[2] : e[2]]
            np.minimum(v, d, out=v)
        S[c0[0] : c1[0], c0[1] : c1[1], c0[2] : c1[2]] += np.exp(np.clip(-T / k, -20, 20))
    return lo, n, -k * np.log(S + 1e-9)


def mesh_of(lo, h, D, target):
    v, f, _, _ = measure.marching_cubes(D, 0.0, spacing=(h, h, h), gradient_direction='ascent')
    v = v + lo
    # normals from the full-resolution surface: they keep the fine lumps after decimation
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    N = np.zeros_like(v)
    for i in range(3):
        np.add.at(N, f[:, i], fn)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    q = (v + N * h * 0.8 - lo) / h
    i = np.clip(np.round(q).astype(int), 0, np.array(D.shape) - 1)
    pick = rng.integers(0, len(v), 4000)
    if (D[tuple(i[pick].T)] > 0).mean() < 0.5:
        N = -N
        f = f[:, ::-1]
    vs, fs = fast_simplification.simplify(
        v.astype(np.float32), f.astype(np.int32), target_count=target, agg=4
    )
    _, idx = cKDTree(v).query(vs, k=3, workers=-1)
    ns = N[idx].mean(1)
    ns /= np.linalg.norm(ns, axis=1, keepdims=True) + 1e-12
    # orientation check
    fnn = np.cross(vs[fs[:, 1]] - vs[fs[:, 0]], vs[fs[:, 2]] - vs[fs[:, 0]])
    if (np.einsum('ij,ij->i', fnn, ns[fs[:, 0]]) < 0).mean() > 0.5:
        fs = fs[:, ::-1]
    return vs, ns, fs


# ---- crown: space colonization ---------------------------------------------------------------------
log('crown')


def crown_points(n):
    out = []
    while sum(map(len, out)) < n:
        p = rng.uniform([-13, 2.0, -13.5], [13, 18.5, 13], size=(n * 3, 3))
        c = V(0, 8.6, -0.4)
        q = (p - c) / V(12.0, 8.9, 12.2)
        r = np.linalg.norm(q, axis=1)
        rr = np.hypot(p[:, 0], p[:, 2])
        under = (
            5.6 - 2.4 * np.clip((rr - 4) / 8, 0, 1) ** 1.2
        )  # hollow beneath, skirts lower at the rim
        lump = 0.10 * np.sin(p[:, 0] * 0.9 + 1) * np.sin(p[:, 2] * 0.8) * np.sin(p[:, 1] * 0.7 + 2)
        ok = (
            (r + lump < 1)
            & (p[:, 1] > under)
            & (rng.random(len(p)) < np.clip((r - 0.25) * 1.7, 0.10, 1) ** 1.3)
        )
        out.append(p[ok])
    return np.concatenate(out)[:n]


A = crown_points(30000)


# boughs that frame the seat and hang over the path to the river
def blob(c, s, n):
    return rng.normal(size=(n, 3)) * np.array(s) + np.array(c)


frame = [
    blob((-3.1, 3.25, -6.2), (1.0, 0.36, 1.1), 420),
    blob((2.7, 3.4, -6.4), (1.1, 0.36, 1.1), 420),
    blob((-0.3, 3.75, -8.6), (2.2, 0.36, 1.2), 460),
    blob((-5.6, 3.5, -4.2), (1.0, 0.45, 1.4), 330),
    blob((5.6, 3.7, -4.4), (1.1, 0.45, 1.4), 330),
    blob((0.6, 3.7, -11.2), (2.0, 0.4, 1.0), 360),
]
F = np.concatenate(frame)
F = F[F[:, 1] > 2.45]
A = np.concatenate([A, F])
nodes, parent, r0 = [], [], []
for c in limbs:
    prev = -1
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c[:, :3], axis=0), axis=1))]
    m = int(L[-1] / 0.27)
    s = np.linspace(0, L[-1], m)
    C = np.stack([np.interp(s, L, c[:, j]) for j in range(4)], 1)
    for q in C:
        nodes.append(q[:3])
        parent.append(prev)
        prev = len(nodes) - 1
        r0.append(q[3])
nodes = np.array(nodes)
parent = list(parent)
nl = len(nodes)
grow = np.ones(nl, bool)
grow[np.linalg.norm(nodes[:, [0, 2]], axis=1) < 1.5] = False
N = list(nodes)
GR = list(grow)


def colonize(A, step, kill, infl, jit, grav, iters):
    alive = np.ones(len(A), bool)
    for it in range(iters):
        P = np.array(N)
        g = np.nonzero(GR)[0]
        d, j = cKDTree(P[g]).query(A[alive], workers=-1)
        ai = np.nonzero(alive)[0]
        ok = d < infl
        ai, j, d = ai[ok], g[j[ok]], d[ok]
        if len(ai) == 0:
            break
        dirs = np.zeros((len(P), 3))
        np.add.at(dirs, j, (A[ai] - P[j]) / np.maximum(d, 1e-6)[:, None])
        act = np.unique(j)
        D = dirs[act]
        D /= np.linalg.norm(D, axis=1, keepdims=True) + 1e-9
        D += rng.normal(scale=jit, size=D.shape)
        D[:, 1] -= grav
        D /= np.linalg.norm(D, axis=1, keepdims=True)
        new = P[act] + D * step
        dd, _ = cKDTree(P).query(new, workers=-1)
        keep = dd > step * 0.45
        if not keep.any():
            break
        for p, a in zip(new[keep], act[keep]):
            N.append(p)
            parent.append(int(a))
            GR.append(True)
        dk, _ = cKDTree(np.array(N)).query(A[alive], workers=-1)
        al = np.nonzero(alive)[0]
        alive[al[dk < kill]] = False
    return it


pick = rng.random(len(A)) < 0.030
i1 = colonize(A[pick], 0.30, 0.95, 5.0, 0.16, 0.0, 90)
log('boughs', len(N))
it = colonize(A, 0.17, 0.27, 1.7, 0.24, 0.05, 90)
P = np.array(N)
parent = np.array(parent)
n = len(P)
log('nodes', n, 'iterations', it)
kids = [[] for _ in range(n)]
for i, p in enumerate(parent):
    if p >= 0:
        kids[p].append(i)
order = np.argsort(-np.arange(n))  # children always come after parents
R = np.zeros(n)
E = 2.35
for i in order:
    s = sum(R[k] ** E for k in kids[i])
    R[i] = max(0.0052, s ** (1 / E) if s else 0)
R[:nl] = np.maximum(R[:nl], np.array(r0))
# droop the thin wood, relax the zigzag
for _ in range(3):
    Q = P.copy()
    for i in range(nl, n):
        k = kids[i]
        if k:
            Q[i] = 0.5 * P[i] + 0.25 * P[parent[i]] + 0.25 * P[k[0]]
    P = Q
depth = np.zeros(n)
for i in range(nl, n):
    depth[i] = depth[parent[i]] + (R[i] < 0.02)
P[:, 1] -= 0.0075 * np.minimum(depth, 14) ** 1.35
# ---- wood meshes -------------------------------------------------------------------------------------
log('trunk field')
big = []  # thick branches join the implicit surface
stack = [(i, None) for i in range(nl, n) if R[i] >= 0.045]
S = [np.r_[P[parent[i]], min(R[parent[i]], R[i] * 1.35)] for i, _ in stack]
T = [np.r_[P[i], R[i]] for i, _ in stack]
big_chains = [np.stack([a, b]) for a, b in zip(S, T)]


def part(k):
    global rng
    rng = np.random.default_rng(900 + k)
    if k == 0:
        h = 0.030
        lo, nn, D = field([-5.0, -0.30, -5.0], [5.0, 4.7, 5.0], h, chains + big_chains, 0.055)
        D += (
            0.017 * vnoise(D.shape, 0.34, h)
            + 0.010 * vnoise(D.shape, 0.13, h, (1, 2.6, 1))
            + 0.0045 * vnoise(D.shape, 0.06, h, (1, 3.5, 1))
        )
        return mesh_of(lo, h, D, 90000)
    h = 0.058
    x = [(-11.6, 0.06), (0, 11.6)][k - 1]
    lo, nn, D = field([x[0], 4.55, -13.2], [x[1], 14.6, 11.6], h, chains + big_chains, 0.05)
    D += 0.008 * np.sin(
        np.add.outer(
            np.add.outer(np.arange(D.shape[0]) * h * 7, np.arange(D.shape[1]) * h * 5),
            np.arange(D.shape[2]) * h * 6,
        )
    ).astype(np.float32)
    return mesh_of(lo, h, D, 26000)


import multiprocessing as mp

with mp.get_context('fork').Pool(3) as pool:
    (tv, tn, tf), (cv, cn, cf), (lv, ln_, lf) = pool.map(part, range(3), chunksize=1)
log('trunk', len(tf), 'limbs', len(cf), len(lf))


def tubes(mask):
    """thin wood as tubes along node chains"""
    vs, ns, fs, base = [], [], [], 0
    idx = np.nonzero(mask)[0]
    done = np.zeros(n, bool)
    for i in idx:
        if done[i]:
            continue
        # start of a chain: parent not in mask, or i is a side child
        c = [parent[i], i]
        done[i] = True
        k = i
        while True:
            nx = [q for q in kids[k] if mask[q] and not done[q]]
            if not nx:
                break
            k = max(nx, key=lambda q: R[q])
            done[k] = True
            c.append(k)
        if R[c[1]] < 0.010 and len(c) > 4:
            c = c[:1] + c[1:-1:2] + c[-1:]
        X = P[c]
        r = R[c].copy()
        r[0] = min(r[0], r[1] * 1.25)
        r[-1] *= 0.35
        m = 8 if r[1] > 0.05 else 6 if r[1] > 0.025 else 4 if r[1] > 0.014 else 3
        t = np.gradient(X, axis=0)
        t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
        ref = V(0, 1, 0) if abs(t[0][1]) < 0.9 else V(1, 0, 0)
        u = np.cross(t, ref)
        u /= np.linalg.norm(u, axis=1, keepdims=True) + 1e-9
        w = np.cross(t, u)
        an = np.arange(m) * 2 * np.pi / m
        ring = np.cos(an)[None, :, None] * u[:, None] + np.sin(an)[None, :, None] * w[:, None]
        vs.append((X[:, None] + ring * r[:, None, None]).reshape(-1, 3))
        ns.append(ring.reshape(-1, 3))
        a = np.arange(len(c) - 1)[:, None] * m + np.arange(m)[None]
        b = np.arange(len(c) - 1)[:, None] * m + (np.arange(m)[None] + 1) % m
        q = np.stack([a, b, a + m, b, b + m, a + m], -1).reshape(-1, 3) + base
        fs.append(q)
        base += len(c) * m
    return np.concatenate(vs), np.concatenate(ns), np.concatenate(fs)


mask = np.zeros(n, bool)
mask[nl:] = R[nl:] < 0.055
bv, bn, bf = tubes(mask)
log('twigs', len(bv), len(bf))
# ---- leaves ---------------------------------------------------------------------------------------------
Lp, Lq, Ls, Lk = [], [], [], []
tw = np.nonzero((np.arange(n) >= nl) & (R < 0.0095))[0]


def quat(M):
    """rotation matrices (n,3,3) with columns x,y,z -> quaternions xyzw"""
    from scipy.spatial.transform import Rotation

    return Rotation.from_matrix(M).as_quat()


pts, dirs = [], []
for i in tw:
    a, b = P[parent[i]], P[i]
    tip = not kids[i]
    m = 4 if tip else (3 if rng.random() < 0.45 else 2)
    for s in (np.arange(m) + rng.random(m) * 0.7) / m:
        pts.append(a + (b - a) * s)
        dirs.append(b - a)
    if tip:
        pts.append(b)
        dirs.append(b - a)
pts = np.array(pts)
dirs = np.array(dirs)
dirs /= np.linalg.norm(dirs, axis=1, keepdims=True) + 1e-9
m = len(pts)
out = pts * V(1, 0, 1)
out /= np.linalg.norm(out, axis=1, keepdims=True) + 1e-6
side = rng.normal(size=(m, 3))
side -= (side * dirs).sum(1, keepdims=True) * dirs
side /= np.linalg.norm(side, axis=1, keepdims=True)
tipd = V(0, -0.78, 0) + side * 0.55 + out * 0.28 + rng.normal(scale=0.2, size=(m, 3))
tipd /= np.linalg.norm(tipd, axis=1, keepdims=True)
pet = rng.uniform(0.045, 0.085, m)[:, None]
pos = pts + (side * 0.55 + V(0, -0.45, 0) + dirs * 0.25) * pet
nr = out * 0.55 + V(0, 0.55, 0) + rng.normal(scale=0.55, size=(m, 3))
nr -= (nr * tipd).sum(1, keepdims=True) * tipd
nr /= np.linalg.norm(nr, axis=1, keepdims=True)
# leaf space: +y towards the tip, +z the upper face
X = np.cross(tipd, nr)
M = np.stack([X, tipd, nr], -1)
q = quat(M)
size = rng.uniform(0.105, 0.165, m) * (1 + 0.20 * np.clip((pts[:, 1] - 5) / 6, 0, 1))
log('leaves', m)
# ---- sky visibility from a leaf-density volume --------------------------------------------------------------
cell = 0.5
glo = V(-15, -1, -15)
gn = np.array([60, 42, 60])
dens = np.zeros(gn, np.float32)
gi = np.clip(((pos - glo) / cell).astype(int), 0, gn - 1)
np.add.at(dens, tuple(gi.T), (size**2 * 0.62).astype(np.float32))
dens = gaussian_filter(dens / cell**3 * 0.5, 0.7)  # projected area density, G=.5
dirs_s = []
for k in range(26):
    y = (k + 0.5) / 26
    a = k * 2.399963
    s = np.sqrt(1 - y * y)
    dirs_s.append((np.cos(a) * s, y, np.sin(a) * s))
dirs_s = np.array(dirs_s)
w_s = dirs_s[:, 1] / dirs_s[:, 1].sum()


def skyvis(p, nrm=None, extra=None):
    vis = np.zeros(len(p))
    W = np.zeros(len(p))
    for d, w in zip(dirs_s, w_s):
        t = np.arange(0.35, 17, 0.6)
        tau = np.zeros(len(p))
        for s in t:
            g = ((p + d * s - glo) / cell).astype(int)
            ok = np.all((g >= 0) & (g < gn), axis=1)
            tau[ok] += dens[tuple(g[ok].T)] * 0.6
        ww = w if nrm is None else np.clip(nrm @ d, 0, 1) * 0.5 + 0.02
        vis += np.exp(-tau) * ww
        W += ww
    return vis / np.maximum(W, 1e-6)


lv_vis = skyvis(pos)
log('leaf vis', lv_vis.mean(), np.percentile(lv_vis, [5, 50, 95]))
WV = np.concatenate([tv, cv, lv, bv])
WN = np.concatenate([tn, cn, ln_, bn])
o1, o2, o3 = len(tv), len(tv) + len(cv), len(tv) + len(cv) + len(lv)
WF = np.concatenate([tf, cf + o1, lf + o2, bf + o3])
wv_vis = np.concatenate(
    [skyvis(WV[i : i + 60000], WN[i : i + 60000]) for i in range(0, len(WV), 60000)]
)
# crevice term on the thick wood: compare with an outward-offset neighbourhood
kt = cKDTree(tv)
dd, ii = kt.query(tv + tn * 0.12, k=1, workers=-1)
crev = np.clip(dd / 0.12, 0, 1)
ao = np.ones(len(WV))
ao[: len(tv)] = 0.35 + 0.65 * crev
near = np.clip(np.linalg.norm(tv[:, [0, 2]], axis=1), 0, 3)
ao[: len(tv)] *= 0.55 + 0.45 * np.clip(tv[:, 1] / 0.5 + 0.25, 0, 1)
# ground: visibility map 64 m square, 128 px
g = (np.arange(128) + 0.5) / 128 * 64 - 32
GX, GZ = np.meshgrid(g, g)
gp = np.stack([GX.ravel(), np.full(GX.size, 0.1), GZ.ravel()], 1)
gv = skyvis(gp).reshape(128, 128)
rr = np.hypot(GX, GZ)
gv = gv * (1 - 0.55 * np.exp(-np.maximum(rr - 0.9, 0) / 0.8))
log('vis done')


# ---- write -----------------------------------------------------------------------------------------------------
def oct16(nv):
    a = nv / np.abs(nv).sum(1, keepdims=True)
    x, y, z = a.T
    s = np.where(z < 0, 1, 0)
    ox = np.where(s, (1 - np.abs(y)) * np.where(x >= 0, 1, -1), x)
    oy = np.where(s, (1 - np.abs(x)) * np.where(y >= 0, 1, -1), y)
    return np.stack([ox, oy], 1)


np.savez_compressed(
    f'{OUT}/tree.npz',
    v=WV.astype(np.float32),
    n=WN.astype(np.float32),
    f=WF.astype(np.uint32),
    vis=wv_vis.astype(np.float32),
    ao=ao.astype(np.float32),
    parts=np.array([len(tf), len(cf), len(lf), len(bf)]),
    lp=pos.astype(np.float32),
    lq=q.astype(np.float32),
    ls=size.astype(np.float32),
    lv=lv_vis.astype(np.float32),
    ground=gv.astype(np.float32),
    lbase=pts.astype(np.float32),
)
log('saved', f'{OUT}/tree.npz', 'tris', len(WF))
