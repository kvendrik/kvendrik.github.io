"""A small camp fire, simulated (buoyant reacting gas on a staggered-free grid, MacCormack advection, DCT pressure solve), then projected to a looping flipbook.
usage: fire.py OUT.jpg PREVIEW.jpg [cells across=80] [frames=64]     red = light emitted along the line of sight (sqrt), green = mean heat"""

import sys, time, numpy as np, cv2
from numba import njit, prange
from scipy.fft import dctn, idctn
from scipy.ndimage import gaussian_filter as G

OUT, PRE = sys.argv[1:3]
NX = int(sys.argv[3]) if len(sys.argv) > 3 else 80
FR = int(sys.argv[4]) if len(sys.argv) > 4 else 64
NZ = NX * 2
h = 0.56 / NX
dt = 1 / 90
SH = (NX, NX, NZ)
rng = np.random.default_rng(3)
f4 = np.float32


@njit(parallel=True, fastmath=True, cache=True)
def adv(q, u, v, w, s, out, lo, hi):
    X, Y, Z = q.shape
    for i in prange(X):
        for j in range(Y):
            for k in range(Z):
                x = min(max(i - u[i, j, k] * s, 0.0), X - 1.001)
                y = min(max(j - v[i, j, k] * s, 0.0), Y - 1.001)
                z = min(max(k - w[i, j, k] * s, 0.0), Z - 1.001)
                a, b, c = int(x), int(y), int(z)
                fx, fy, fz = x - a, y - b, z - c
                p = (
                    q[a, b, c],
                    q[a, b, c + 1],
                    q[a, b + 1, c],
                    q[a, b + 1, c + 1],
                    q[a + 1, b, c],
                    q[a + 1, b, c + 1],
                    q[a + 1, b + 1, c],
                    q[a + 1, b + 1, c + 1],
                )
                out[i, j, k] = (
                    (p[0] * (1 - fz) + p[1] * fz) * (1 - fy) + (p[2] * (1 - fz) + p[3] * fz) * fy
                ) * (1 - fx) + (
                    (p[4] * (1 - fz) + p[5] * fz) * (1 - fy) + (p[6] * (1 - fz) + p[7] * fz) * fy
                ) * fx
                lo[i, j, k] = min(p)
                hi[i, j, k] = max(p)


t1, t2, lo, hi, l2, h2 = [np.zeros(SH, f4) for _ in range(6)]


def mac(q, u, v, w):
    s = dt / h
    adv(q, u, v, w, s, t1, lo, hi)
    adv(t1, u, v, w, -s, t2, l2, h2)
    return np.clip(t1 + 0.5 * (q - t2) * 0.92, lo, hi).astype(f4)


kx, ky, kz = [np.pi * np.arange(n) / n for n in SH]
EIG = (
    (2 * np.cos(kx) - 2)[:, None, None]
    + (2 * np.cos(ky) - 2)[None, :, None]
    + (2 * np.cos(kz) - 2)[None, None, :]
)
EIG[0, 0, 0] = 1
EIG = EIG.astype(f4)


def grad(p):
    g = [np.zeros(SH, f4) for _ in range(3)]
    g[0][1:-1] = (p[2:] - p[:-2]) / 2
    g[1][:, 1:-1] = (p[:, 2:] - p[:, :-2]) / 2
    g[2][:, :, 1:-1] = (p[:, :, 2:] - p[:, :, :-2]) / 2
    return g


def project(u, v, w, src):
    # pressure on a grid twice coarser in spirit: solve the wide stencil by damping the odd-even mode
    d = grad(u)[0] + grad(v)[1] + grad(w)[2] - src
    p = idctn(dctn(d, type=2, workers=4) / EIG, type=2, workers=4).astype(f4)
    g = grad(p)
    u -= g[0]
    v -= g[1]
    w -= g[2]


u, v, w, Y, T = [np.zeros(SH, f4) for _ in range(5)]
X_, Y_, Z_ = np.meshgrid(*[(np.arange(n) + 0.5) * h for n in SH], indexing='ij')
cx = NX * h / 2
X_ = (X_ - cx).astype(f4)
Y_ = (Y_ - cx).astype(f4)
Z_ = Z_.astype(f4)


def bed(t):  # fuel gas leaking from a few crossed, half-burnt sticks
    b = np.zeros(SH, f4)
    for a, ox, oy, L, r, k in (
        (0.5, 0, 0, 0.105, 0.026, 1.0),
        (-0.8, 0.02, 0.01, 0.095, 0.024, 0.95),
        (1.7, -0.02, 0.02, 0.075, 0.022, 0.8),
        (2.5, 0.01, -0.03, 0.08, 0.02, 0.7),
    ):
        q = (X_ - ox) * np.cos(a) + (Y_ - oy) * np.sin(a)
        s = -(X_ - ox) * np.sin(a) + (Y_ - oy) * np.cos(a)
        m = np.clip(
            1.4 - np.sqrt((np.maximum(np.abs(q) - L, 0)) ** 2 + s * s + (Z_ - 0.035) ** 2) / r, 0, 1
        )
        b = np.maximum(
            b, m * k * (0.62 + 0.38 * np.sin(q * 70 + t * 7 + a * 9) * np.sin(q * 31 - t * 4.3 + a))
        )
    return b


frames = []
warm = 110
n = 0
t0 = time.time()
EVERY = 3
while len(frames) < FR + 16:
    t = n * dt
    S = bed(t)
    Y = np.maximum(Y, S * 1.0)
    T = np.maximum(T, np.minimum(S * 1.4, 0.62))
    burn = np.minimum(Y, dt * 5.2 * (Y > 0.02))
    heat = burn * np.clip(T * 3, 0, 1)
    Y -= burn
    T = T + heat * 2.15
    T = np.clip(T - dt * (1.5 * T**4 + 0.9 * T), 0, 1.6)
    om = grad(w)[1] - grad(v)[2], grad(u)[2] - grad(w)[0], grad(v)[0] - grad(u)[1]
    mag = np.sqrt(om[0] ** 2 + om[1] ** 2 + om[2] ** 2)
    g = grad(mag)
    L = np.sqrt(g[0] ** 2 + g[1] ** 2 + g[2] ** 2) + 1e-4 * mag.max() + 1e-9
    N_ = [a / L for a in g]
    ep = 2.6 * h
    w += dt * (7.4 * T)
    gust = 0.22 * np.sin(t * 2.1) + 0.16 * np.sin(t * 5.3 + 1)
    u += dt * (ep / h * (N_[1] * om[2] - N_[2] * om[1]) + gust * np.clip(Z_ * 3, 0, 1))
    v += dt * (ep / h * (N_[2] * om[0] - N_[0] * om[2]) + 0.6 * gust * np.cos(t * 1.7))
    w += dt * (ep / h * (N_[0] * om[1] - N_[1] * om[0]))
    damp = np.exp(
        -dt
        * (
            0.9
            + 6 * np.clip((Z_ - NZ * h * 0.84) / (NZ * h * 0.16), 0, 1)
            + 5 * np.clip((np.maximum(np.abs(X_), np.abs(Y_)) - cx * 0.82) / (cx * 0.18), 0, 1)
        )
    )
    u *= damp
    v *= damp
    w *= damp
    w[:, :, 0] = np.maximum(w[:, :, 0], 0) * 0
    project(u, v, w, (heat * 2.6 * h / dt * 0.10).astype(f4))
    uu, vv, ww = u.copy(), v.copy(), w.copy()
    u, v, w = mac(u, uu, vv, ww), mac(v, uu, vv, ww), mac(w, uu, vv, ww)
    Y = mac(Y, uu, vv, ww)
    T = mac(T, uu, vv, ww)
    sm = 0.012
    u, v, w = [a * (1 - sm) + G(a, 0.8) * sm for a in (u, v, w)]
    if n >= warm and (n - warm) % EVERY == 0:
        soot = (
            np.clip((Z_ - 0.045) / 0.075, 0.12, 1)
            * np.clip((T - 0.34) * 2.4, 0, 1) ** 1.5
            * (
                0.22 * np.clip(Y * 2.2, 0, 1)
                + 1.5 * np.exp(-(((Y - 0.13) / 0.075) ** 2)) * np.clip(Y * 14, 0, 1)
                + 0.12 * np.clip(T - 0.5, 0, 1)
            )
        )
        e = soot * np.clip(T, 0, 1.5) ** 3
        E = e.sum(1) * h
        H = (e * T).sum(1) * h / np.maximum(E, 1e-6)
        frames.append((E.T[::-1].copy(), H.T[::-1].copy()))
    n += 1
    if n % 60 == 0:
        print(
            n,
            round(time.time() - t0, 1),
            'Tmax',
            round(float(T.max()), 2),
            'wmax',
            round(float(w.max()), 2),
            flush=True,
        )
E = np.array([a for a, _ in frames])
Hh = np.array([b for _, b in frames])
for i in range(16):
    k = (i + 1) / 17
    E[i] = E[FR + i] * (1 - k) + E[i] * k
    Hh[i] = Hh[FR + i] * (1 - k) + Hh[i] * k
E, Hh = E[:FR], Hh[:FR]
top = np.percentile(E[E > 0], 99.6)
print('top', top)
C = 8
W, Hp = 160, 240


def cell(a):
    b = a[-int(NX * 1.5) :]
    return cv2.resize(b.astype(f4), (W, Hp), interpolation=cv2.INTER_CUBIC)


sheet = np.zeros((Hp * (FR // C), W * C, 3), np.uint8)
for i in range(FR):
    a = cell(E[i]) / top
    yy, xx = np.mgrid[0:Hp, 0:W]
    edge = np.clip(np.minimum(np.minimum(xx, W - 1 - xx) / 10, np.minimum(yy, 1e9) / 14), 0, 1)
    a = np.clip(a * edge, 0, 1)
    b = np.clip(cell(Hh[i]) / 1.5, 0, 1)
    r, c = divmod(i, C)
    sheet[r * Hp : (r + 1) * Hp, c * W : (c + 1) * W, 2] = np.sqrt(a) * 255
    sheet[r * Hp : (r + 1) * Hp, c * W : (c + 1) * W, 1] = b * 255
cv2.imwrite(
    OUT, sheet, [1, 90, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]
)
a = (sheet[..., 2] / 255.0) ** 2
hh = sheet[..., 1] / 255.0
col = (
    np.stack([1 - np.exp(-a * 9 * np.array(k)) for k in (1.0, 0.42, 0.085)], -1) ** (1 / 2.2) * 255
)
cv2.imwrite(PRE, col[::1, ::1, ::-1][: Hp * 3].astype(np.uint8))
print('done', round(time.time() - t0, 1))
