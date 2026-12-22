"""The pippala leaf, drawn from its venation: midrib, looping secondaries and three orders of
reticulate veins. One vein graph drives every stage (fresh, yellow, dry, bare lace).
usage: leaf.py OUT_DIR
"""

import sys, os, numpy as np, cv2
from scipy.spatial import Voronoi
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter as G

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
W, H, SS = 1024, 1536, 2
X0, X1, Y0, Y1 = -0.505, 0.505, -0.065, 1.485
w, h = W * SS, H * SS
rng = np.random.default_rng(17)
half = np.array(
    [
        (0, 0),
        (0.055, -0.030),
        (0.13, -0.050),
        (0.25, -0.040),
        (0.375, 0.035),
        (0.455, 0.15),
        (0.478, 0.28),
        (0.450, 0.42),
        (0.378, 0.56),
        (0.272, 0.69),
        (0.168, 0.80),
        (0.092, 0.89),
        (0.049, 0.97),
        (0.030, 1.06),
        (0.019, 1.18),
        (0.011, 1.32),
        (0, 1.47),
    ]
)
t = np.r_[0, np.cumsum(np.hypot(*np.diff(half, axis=0).T))]
cs = CubicSpline(t, half)
R = cs(np.linspace(0, t[-1], 700))
s = np.linspace(0, 1, 700)
wav = 0.006 * np.sin(s * 41 + 0.6) * np.sin(np.pi * s) ** 0.5
Rr = R.copy()
Rr[:, 0] += wav
Lf = R.copy()
Lf[:, 0] = -(Lf[:, 0] * 0.985 + 0.006 * np.sin(s * 37 + 2) * np.sin(np.pi * s) ** 0.5)


def px(P):
    P = np.asarray(P, float)
    return np.stack([(P[..., 0] - X0) / (X1 - X0) * w, (Y1 - P[..., 1]) / (Y1 - Y0) * h], -1)


poly = np.vstack([Rr, Lf[::-1]])
mask = np.zeros((h, w), np.uint8)
cv2.fillPoly(mask, [np.round(px(poly) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)


def halfw(y, side):
    P = Rr if side > 0 else Lf
    k = P[:, 1] > 0.1
    return np.interp(y, P[k, 1], np.abs(P[k, 0]))


def draw(img, P, r0, r1):
    """polyline with tapering radius (leaf units)"""
    Q = px(P)
    n = len(Q)
    U = w / (X1 - X0)
    for i in range(n - 1):
        r = r0 + (r1 - r0) * (i / (n - 1))
        cv2.line(
            img,
            tuple(np.round(Q[i] * 16).astype(int)),
            tuple(np.round(Q[i + 1] * 16).astype(int)),
            255,
            max(1, int(round(2 * r * U))),
            cv2.LINE_AA,
            4,
        )


mid = lambda y: 0.008 * np.sin(y * 3.1) - 0.004 * y
V1 = np.zeros((h, w), np.uint8)
V2 = V1.copy()
V3 = V1.copy()
V4 = V1.copy()
V5 = V1.copy()
Y = np.linspace(0, 1.46, 200)
draw(V1, np.stack([mid(Y), Y], 1), 0.0092, 0.0014)
secs = {1: [], -1: []}
for side in (1, -1):
    # basal pair follows the lobes
    a = np.linspace(0, 1, 60)
    C = CubicSpline(
        [0, 0.25, 0.55, 0.8, 1], [(0, 0), (0.13, 0.055), (0.31, 0.17), (0.405, 0.33), (0.40, 0.43)]
    )(a)
    C[:, 0] *= side
    secs[side].append(C)
    C = CubicSpline([0, 0.3, 0.7, 1], [(0, 0), (0.13, 0.005), (0.30, 0.035), (0.40, 0.13)])(a)
    C[:, 0] *= side
    draw(V2, C, 0.0034, 0.0010)
    for k, s0 in enumerate([0.105, 0.205, 0.30, 0.395, 0.485, 0.57, 0.65, 0.725, 0.795, 0.86]):
        s0 += rng.uniform(-0.012, 0.012) + (0.018 if side > 0 else 0)
        P = [(mid(s0), s0)]
        ang = np.radians(62 - 2.2 * k + rng.uniform(-2, 2))
        x, y = P[0]
        for j in range(400):
            f = abs(x) / max(halfw(y, side), 1e-3)
            if f > 0.90:
                break
            a2 = ang - 0.85 * max(0, f - 0.45) ** 1.5 * 1.9
            x += side * np.sin(a2) * 0.004
            y += np.cos(a2) * 0.004
            P.append((x, y))
        secs[side].append(np.array(P))
    S = secs[side]
    for k, P in enumerate(S):
        draw(V1, P, 0.0046 * (1 - 0.05 * k), 0.0014)
        if k + 1 < len(S):  # loop into the next vein, inside the margin
            q = S[k + 1][int(len(S[k + 1]) * 0.84)]
            p = P[-1]
            d = P[-1] - P[-6]
            d /= np.linalg.norm(d)
            L = np.linalg.norm(q - p)
            b = np.linspace(0, 1, 24)[:, None]
            c = p + d * L * 0.55
            draw(V2, (1 - b) ** 2 * p + 2 * b * (1 - b) * c + b * b * q, 0.0017, 0.0014)
        m = len(P)  # weaker intersecondaries
        if k:
            P2 = P[: int(m * 0.55)] + np.array([0, 0.045])
            P2 = P2 + np.array([0, 1]) * np.linspace(0, 0.012, len(P2))[:, None]
            draw(V2, P2, 0.0018, 0.0008)


def reticulate(img, cell, r, jit, aniso=1.0):
    nx, ny = int((X1 - X0) / cell) + 4, int((Y1 - Y0) / (cell * aniso)) + 4
    gx, gy = np.meshgrid(np.arange(nx), np.arange(ny))
    P = np.stack(
        [
            X0 + (gx + 0.5 * (gy % 2) + rng.uniform(-jit, jit, gx.shape) - 1) * cell,
            Y0 + (gy + rng.uniform(-jit, jit, gx.shape) - 1) * cell * aniso,
        ],
        -1,
    ).reshape(-1, 2)
    v = Voronoi(P)
    q = np.round(px(v.vertices) * 16).astype(int)
    th = max(1, int(round(2 * r * w / (X1 - X0))))
    for a, b in v.ridge_vertices:
        if a >= 0 and b >= 0 and np.abs(q[a] - q[b]).max() < 16 * w * 0.2:
            cv2.line(img, tuple(map(int, q[a])), tuple(map(int, q[b])), 255, th, cv2.LINE_AA, 4)


reticulate(V3, 0.040, 0.00105, 0.40, 0.8)
reticulate(V4, 0.0165, 0.00072, 0.42)
reticulate(V5, 0.0072, 0.00045, 0.44)


def warp(img, amp, sc, seed):
    r = np.random.default_rng(seed)
    n = lambda: G(r.normal(size=(h // 8, w // 8)), sc / 8) * sc / 8 * 3.5
    a, b = cv2.resize(n(), (w, h), interpolation=3), cv2.resize(n(), (w, h), interpolation=3)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    return cv2.remap(
        img, xx + (a * amp).astype(np.float32), yy + (b * amp).astype(np.float32), cv2.INTER_LINEAR
    )


V3 = warp(V3, 9, 44, 1)
V4 = warp(V4, 5, 26, 2)
V5 = warp(V5, 3, 14, 3)
V2 = warp(V2, 4, 60, 4)
dn = lambda i: cv2.resize(i, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
M, v1, v2, v3, v4, v5 = map(dn, (mask, V1, V2, V3, V4, V5))
edge = np.clip(M - dn(cv2.erode(mask, np.ones((3, 3), np.uint8), iterations=5)), 0, 1)


def fbm(cells, seed, oct=4):
    r = np.random.default_rng(seed)
    o = np.zeros((H, W), np.float32)
    a = 1
    for k in range(oct):
        n = r.normal(size=(int(cells * 1.5 * 2**k) + 4, int(cells * 2**k) + 4)).astype(np.float32)
        o += a * cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC)
        a *= 0.55
    return (o - o.mean()) / o.std()


n1, n2, n3, fine = fbm(3, 1), fbm(9, 2), fbm(30, 3), fbm(180, 4, 2)
order = np.maximum.reduce(
    [v1, v2 * 0.80, v3 * 0.62, v4 * 0.42, v5 * 0.24]
)  # vein rank: which threads survive
near1 = np.clip(G(v1, 9) * 2.4, 0, 1)
near2 = np.clip(G(v1 + v2 * 0.6, 22) * 2.6, 0, 1)
lin = lambda *c: (np.array(c, np.float32) / 255) ** 2.2
yy = np.linspace(1, 0, H)[:, None] * np.ones((1, W))


def comp(base, layers):
    o = np.ones((H, W, 3), np.float32) * base
    for m, c, k in layers:
        m = np.clip(m * k, 0, 1)[..., None]
        o = o * (1 - m) + m * np.asarray(c, np.float32)
    return o


# fresh, reflected light
fresh = comp(
    lin(82, 112, 40),
    [
        (np.clip(0.5 + 0.22 * n1, 0, 1), lin(98, 126, 46), 0.8),
        (np.clip(n2 * 0.25 + 0.1, 0, 1), lin(66, 98, 34), 0.8),
        (near2, lin(118, 140, 60), 0.45),
        (v5, lin(108, 134, 56), 0.30),
        (v4, lin(120, 144, 66), 0.42),
        (v3, lin(138, 158, 82), 0.55),
        (v2, lin(164, 178, 104), 0.75),
        (v1, lin(196, 202, 138), 0.95),
        (edge, lin(170, 172, 96), 0.55),
    ],
)
fresh *= (1 + 0.05 * fine + 0.04 * n3)[..., None]
# light through the living blade
trans = comp(
    (0.30, 0.52, 0.035),
    [
        (np.clip(0.5 + 0.25 * n1, 0, 1), (0.40, 0.60, 0.05), 0.8),
        (np.clip(n2 * 0.25 + 0.1, 0, 1), (0.22, 0.42, 0.025), 0.7),
        (v5, (0.44, 0.66, 0.09), 0.40),
        (v4, (0.52, 0.72, 0.13), 0.50),
        (v3, (0.60, 0.74, 0.18), 0.60),
        (v2, (0.62, 0.66, 0.20), 0.70),
        (v1, (0.34, 0.30, 0.08), 0.92),
    ],
)
trans *= (1 + 0.07 * fine + 0.05 * n3)[..., None]
# dry
dry = comp(
    lin(142, 96, 54),
    [
        (np.clip(0.5 + 0.3 * n1, 0, 1), lin(168, 122, 74), 0.85),
        (np.clip(n2 * 0.45, 0, 1), lin(104, 64, 36), 0.85),
        (np.clip(n3 * 0.6 - 0.75, 0, 1), lin(62, 38, 24), 1),
        (near2, lin(120, 78, 44), 0.4),
        (v5, lin(120, 80, 46), 0.35),
        (v4, lin(126, 86, 50), 0.4),
        (v3, lin(158, 116, 72), 0.5),
        (v2, lin(176, 136, 90), 0.7),
        (v1, lin(190, 150, 102), 0.9),
        (edge, lin(90, 56, 34), 0.7),
    ],
)
dry *= (1 + 0.10 * fine + 0.05 * n3)[..., None]
height = (
    0.5
    + 0.10 * G(n3, 1.5) * 0.5
    - 0.22 * v1
    - 0.16 * v2
    - 0.11 * v3
    - 0.06 * v4
    - 0.03 * v5
    + 0.20 * np.clip(1 - G(np.clip(v1 + v2 + v3, 0, 1), 7) * 2.2, 0, 1)
)
height = G(height, 0.7)
decay = np.clip(
    0.5
    + 0.16 * n1
    + 0.17 * n2
    + 0.10 * n3
    + 0.18 * (edge > 0.3)
    - 0.25 * near1
    + 0.10 * (np.abs(yy - 0.35) > 0.3),
    0,
    1,
)
sr = lambda a: (np.clip(a, 0, 1) ** (1 / 2.2) * 255 + 0.5).astype(np.uint8)


def dil(rgb):  # bleed colour past the outline
    m = (M > 0.5).astype(np.uint8)
    o = rgb.copy()
    k = np.ones((3, 3), np.uint8)
    for _ in range(14):
        b = cv2.blur((o * m[..., None]).astype(np.float32), (3, 3))
        c = cv2.blur(m.astype(np.float32), (3, 3))
        new = (m == 0) & (c > 0)
        o[new] = b[new] / c[new][:, None]
        m[new] = 1
    o[m == 0] = o[m == 1].mean(0)
    return o


np.savez(
    f'{OUT}/leaf.npz',
    fresh=dil(fresh),
    trans=dil(trans),
    dry=dil(dry),
    height=height,
    order=order,
    decay=decay,
    mask=M,
    n1=n1,
    n2=n2,
    n3=n3,
    v1=v1,
    edge=edge,
)
bgr = lambda a: a[..., ::-1]
sheet = np.hstack(
    [bgr(sr(x * M[..., None] + 0.03 * (1 - M[..., None]))) for x in (fresh, trans, dry)]
    + [np.repeat((np.clip((order - 0.30) * 4, 0, 1) * M * 255).astype(np.uint8)[..., None], 3, 2)]
)
cv2.imwrite(
    f'{OUT}/leaf_sheet.jpg',
    cv2.resize(sheet, None, fx=0.42, fy=0.42, interpolation=cv2.INTER_AREA),
    [1, 90],
)
cv2.imwrite(
    f'{OUT}/leaf_zoom.jpg',
    np.hstack([bgr(sr(fresh))[560:1060, 420:920], bgr(sr(trans))[560:1060, 420:920]]),
    [1, 90],
)
