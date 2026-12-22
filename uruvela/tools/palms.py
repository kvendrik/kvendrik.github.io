"""Palmyra (Borassus) and wild date palm (Phoenix sylvestris), grown from their habit. usage: palms.py OUT_DIR"""

import sys, numpy as np

out = sys.argv[1]
norm = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)


class B:
    def __init__(s):
        s.v, s.f, s.c, s.n = [], [], [], 0

    def add(s, v, f, c):
        v = np.asarray(v, float)
        s.v.append(v)
        s.f.append(np.asarray(f) + s.n)
        s.c.append(np.broadcast_to(np.asarray(c, float), (len(v), 3)))
        s.n += len(v)

    def save(s, p):
        np.savez(p, v=np.concatenate(s.v), f=np.concatenate(s.f), c=np.concatenate(s.c))
        print(p, s.n, sum(map(len, s.f)))


def trunk(b, H, r0, r1, lean, rng, col, ring, bulge=0):
    n, m = int(H / 0.05), 14
    t = np.linspace(0, 1, n)
    a = np.arange(m) / m * 2 * np.pi
    cx = lean[0] * t**1.6 * H
    cy = lean[1] * t**1.6 * H
    r = (
        (
            r0
            + (r1 - r0) * t
            + r0 * 0.55 * np.exp(-t * H / 0.5)
            + bulge * np.exp(-(((t - 0.62) / 0.2) ** 2))
        )[:, None]
        * (1 + ring * (np.arange(n) % 4 < 1)[:, None])
        * (1 + 0.05 * rng.normal(size=(n, m)))
    )
    v = np.stack(
        [cx[:, None] + r * np.cos(a), cy[:, None] + r * np.sin(a), (t * H)[:, None] * np.ones(m)],
        -1,
    ).reshape(-1, 3)
    i = np.arange(n - 1)[:, None] * m
    j = np.arange(m)
    q = np.stack([i + j, i + (j + 1) % m, i + m + (j + 1) % m, i + m + j], -1).reshape(-1, 4)
    b.add(
        v,
        np.r_[q[:, [0, 1, 2]], q[:, [0, 2, 3]]],
        np.array(col) * (0.75 + 0.5 * rng.random((len(v), 1))),
    )
    return np.array([cx[-1], cy[-1], H])


def frame(d):
    x = norm(np.cross([0, 0, 1.0001], d))
    return x, np.cross(d, x)


def fan(b, P, d, rng, dead):
    L = rng.uniform(1.3, 1.85) * (0.62 if dead else 1)
    R = rng.uniform(1.0, 1.3) * (0.82 if dead else 1)
    x, u = frame(d)
    e = P + d * L + np.array([0, 0, -0.10 - 0.22 * dead])
    w = 0.025
    b.add(
        [P - x * w, P + x * w, e + x * w, e - x * w],
        [[0, 1, 2], [0, 2, 3]],
        (0.23, 0.24, 0.10) if not dead else (0.27, 0.19, 0.12),
    )
    d2 = norm(e - P + np.array([0, 0, -0.25]))
    x, u = frame(d2)
    tw = rng.uniform(-0.7, 0.7)
    x, u = x * np.cos(tw) + u * np.sin(tw), u * np.cos(tw) - x * np.sin(tw)
    S = 40
    col = np.array((0.155, 0.185, 0.070) if not dead else (0.33, 0.235, 0.145)) * rng.uniform(
        0.75, 1.2
    )
    for k in range(S):
        a = np.radians(-138 + 276 * (k + 0.5) / S)
        dr = np.cos(a) * d2 + np.sin(a) * x
        sd = -np.sin(a) * d2 + np.cos(a) * x
        r = R * (0.86 + 0.14 * np.cos(a * 0.9)) * rng.uniform(0.93, 1.03)
        hw = np.pi * 138 / 180 * r / S
        fold = 0.33 * hw
        rr = np.array([0.08, 0.3, 0.58, 0.82, 1.0]) * r
        ww = np.array([0.12, 0.32, 0.60, 0.42, 0.02]) * hw
        dz = (
            -np.array([0, 0.01, 0.05, 0.16, 0.34 if not dead else 0.6])
            * r
            * (0.6 + 0.5 * rng.random())
        )
        cup = 0.16 * np.array([0.1, 0.3, 0.55, 0.8, 1]) * r * (abs(np.sin(a)) ** 1.5)
        c = e + dr * rr[:, None] + np.array([0, 0, 1.0]) * dz[:, None] + u * cup[:, None]
        v = np.concatenate(
            [
                c - sd * ww[:, None] - u * fold * (ww / hw)[:, None],
                c + u * fold * (ww / hw)[:, None],
                c + sd * ww[:, None] - u * fold * (ww / hw)[:, None],
            ]
        )
        f = []
        for i in range(4):
            for o in (0, 5):
                f += [[o + i, o + 5 + i, o + 6 + i], [o + i, o + 6 + i, o + 1 + i]]
        b.add(
            v,
            f,
            col
            * np.r_[
                np.linspace(0.8, 1.15, 5), np.linspace(0.8, 1.15, 5), np.linspace(0.8, 1.15, 5)
            ][:, None],
        )


def palmyra(seed, H):
    rng = np.random.default_rng(seed)
    b = B()
    top = trunk(
        b, H, 0.24, 0.17, rng.uniform(-0.035, 0.035, 2), rng, (0.17, 0.155, 0.135), 0.035, 0.035
    )
    n = 34
    for i in range(n):
        el = np.radians(88 - 118 * (i / (n - 1)) ** 0.8)
        az = i * 2.39996 + rng.uniform(-0.2, 0.2)
        fan(
            b,
            top + [0, 0, 0.12 - 0.3 * i / n],
            np.array([np.cos(el) * np.cos(az), np.cos(el) * np.sin(az), np.sin(el)]),
            rng,
            i > n * 0.92,
        )
    for i in range(4):
        az = i * 2.1 + rng.random()
        fan(
            b,
            top + [0, 0, -0.35],
            norm(np.array([np.cos(az) * 0.45, np.sin(az) * 0.45, -1])),
            rng,
            True,
        )
    for i in range(16):
        az = rng.random() * 6.28
        c = top + np.array([np.cos(az) * 0.34, np.sin(az) * 0.34, -0.12 - 0.3 * rng.random()])
        s = norm(rng.normal(size=(24, 3))) * 0.085
        from scipy.spatial import ConvexHull

        b.add(c + s, ConvexHull(s).simplices, (0.075, 0.055, 0.04))
    return b


def date(seed, H):
    rng = np.random.default_rng(seed)
    b = B()
    top = trunk(b, H, 0.20, 0.17, rng.uniform(-0.06, 0.06, 2), rng, (0.20, 0.165, 0.13), 0.22)
    n = 64
    for i in range(n):
        dead = i > n * 0.9
        el = np.radians(86 - 100 * (i / (n - 1)) ** 0.9 - 25 * dead)
        az = i * 2.39996
        d = np.array([np.cos(el) * np.cos(az), np.cos(el) * np.sin(az), np.sin(el)])
        L = rng.uniform(2.3, 3.0)
        t = np.linspace(0, 1, 46)
        s = np.array([np.cos(az), np.sin(az), 0])
        c = (
            top
            + d * (t * L)[:, None]
            + np.array([0, 0, -1.0]) * (t**2.1 * L * (0.30 + 0.22 * np.cos(el)))[:, None]
        )
        T = norm(np.gradient(c, axis=0))
        x = norm(np.cross(T, [0, 0, 1.0001]))
        u = np.cross(x, T)
        col = np.array((0.135, 0.165, 0.085) if not dead else (0.33, 0.25, 0.15)) * rng.uniform(
            0.8, 1.2
        )
        w = (0.03 * (1 - t) + 0.006)[:, None]
        m = len(t)
        q = np.arange(m - 1)[:, None]
        b.add(
            np.r_[c - x * w, c + x * w],
            np.r_[np.c_[q, q + m, q + m + 1], np.c_[q, q + m + 1, q + 1]],
            col * 1.1,
        )
        for sg in (-1, 1):
            k = np.arange(5, m)
            ll = (0.40 * np.sin(np.pi * np.clip(t[k] * 0.86 + 0.12, 0, 1)) ** 0.7)[:, None]
            dr = norm(x[k] * sg + T[k] * 0.75 + u[k] * rng.uniform(0.0, 0.7, (len(k), 1)))
            p0 = c[k]
            p1 = p0 + dr * ll * 0.55
            p2 = p0 + dr * ll + np.array([0, 0, -0.06])
            sd = norm(np.cross(dr, u[k])) * 0.013
            N = len(k)
            a = np.arange(N)[:, None]
            b.add(
                np.r_[p0 - sd * 0.6, p0 + sd * 0.6, p1 - sd, p1 + sd, p2],
                np.r_[
                    np.c_[a, a + N, a + 3 * N],
                    np.c_[a, a + 3 * N, a + 2 * N],
                    np.c_[a + 2 * N, a + 3 * N, a + 4 * N],
                ],
                col * rng.uniform(0.8, 1.2, (N, 1)).repeat(5, 1).T.reshape(-1, 1),
            )
    return b


palmyra(1, 13.5).save(f'{out}/palmyra1.npz')
palmyra(5, 9.5).save(f'{out}/palmyra2.npz')
date(2, 5.2).save(f'{out}/date1.npz')
date(9, 7.4).save(f'{out}/date2.npz')
