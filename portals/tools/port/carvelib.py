# Carved-relief baking library (ours). Draws masks procedurally, builds a height field from them with distance-field
# bevels (raised planes, cut recesses, incised V lines), weathers it (hand irregularity, worn high points, filleted
# recesses, chips, spalls, cracks, pits, tool peck) and bakes height / normal (OpenGL, like Poly Haven nor_gl) / AO.
# Everything is drawn here from code: no image is traced or copied.
import math
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy import fft as sfft

SS = 2  # supersampling: masks and the height field are built at 2x and averaged down at the end


# ---------------------------------------------------------------- geometry helpers (output-pixel coordinates)
def circle_pts(c, r, n=None, a0=0.0, a1=math.tau):
    n = n or max(24, int(abs(a1 - a0) * r / 3))
    return [(c[0] + r * math.cos(a0 + (a1 - a0) * i / n), c[1] + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + (0 if a1 - a0 >= math.tau - 1e-9 else 1))]


def ellipse_pts(c, rx, ry, rot=0.0, n=64):
    cr, sr = math.cos(rot), math.sin(rot)
    out = []
    for i in range(n):
        a = math.tau * i / n
        x, y = rx * math.cos(a), ry * math.sin(a)
        out.append((c[0] + x * cr - y * sr, c[1] + x * sr + y * cr))
    return out


def bezier(p0, p1, p2, p3, n=24):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0], u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]))
    return out


def quad(p0, p1, p2, n=20):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / n for i in range(n + 1))]


def spline(pts, n=10, closed=False):
    """Catmull-Rom through the points."""
    P = list(pts)
    if closed:
        P = [P[-1]] + P + [P[0], P[1]]
    else:
        P = [P[0]] + P + [P[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    if not closed:
        out.append(P[-2])
    return out


class Xf:
    """A similarity transform: local units -> canvas px. Local y is up unless flip=False."""

    def __init__(self, ox, oy, s, rot=0.0, flipy=True, mirror=False):
        self.ox, self.oy, self.s, self.rot, self.fy, self.mx = ox, oy, s, rot, flipy, mirror

    def __call__(self, pts):
        c, s = math.cos(self.rot), math.sin(self.rot)
        out = []
        for x, y in pts:
            if self.mx:
                x = -x
            if self.fy:
                y = -y
            out.append((self.ox + (x * c - y * s) * self.s, self.oy + (x * s + y * c) * self.s))
        return out

    def p(self, x, y):
        return self([(x, y)])[0]

    def sub(self, x, y, s=1.0, rot=0.0):
        """A child transform at local (x,y), scaled and turned (in local terms)."""
        ox, oy = self.p(x, y)
        r = (-rot if self.fy else rot) * (-1 if self.mx else 1)
        return Xf(ox, oy, self.s * s, self.rot + r, self.fy, self.mx)


# ---------------------------------------------------------------- masks
class Canvas:
    def __init__(self, W, H, wrapx=False, wrapy=False):
        self.W, self.H, self.wrapx, self.wrapy = W, H, wrapx, wrapy

    def mask(self):
        return Mask(self)


class Mask:
    def __init__(self, cv):
        self.cv = cv
        self.img = Image.new("L", (cv.W * SS, cv.H * SS), 0)
        self.d = ImageDraw.Draw(self.img)

    def _offs(self):
        xs = (-self.cv.W, 0, self.cv.W) if self.cv.wrapx else (0,)
        ys = (-self.cv.H, 0, self.cv.H) if self.cv.wrapy else (0,)
        return [(a, b) for a in xs for b in ys]

    def poly(self, pts, fill=255):
        if len(pts) < 3:
            return self
        for ox, oy in self._offs():
            self.d.polygon([((x + ox) * SS, (y + oy) * SS) for x, y in pts], fill=fill)
        return self

    def circle(self, c, r, fill=255):
        return self.poly(circle_pts(c, r), fill)

    def ring(self, c, r0, r1, fill=255):
        # an annulus as one polygon (outer ccw, inner cw, joined by a slit of zero width)
        o = circle_pts(c, r1, n=max(64, int(r1)))
        i = circle_pts(c, r0, n=max(64, int(r1)))
        return self.poly(o + [o[0], i[0]] + i[::-1] + [i[0], o[0]], fill)

    def sector(self, c, r0, r1, a0, a1, fill=255):
        n = max(8, int(abs(a1 - a0) * r1 / 3))
        o = [(c[0] + r1 * math.cos(a0 + (a1 - a0) * k / n), c[1] + r1 * math.sin(a0 + (a1 - a0) * k / n)) for k in range(n + 1)]
        i = [(c[0] + r0 * math.cos(a0 + (a1 - a0) * k / n), c[1] + r0 * math.sin(a0 + (a1 - a0) * k / n)) for k in range(n + 1)]
        return self.poly(o + i[::-1], fill)

    def rect(self, x0, y0, x1, y1, fill=255):
        return self.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], fill)

    def rrect(self, x0, y0, x1, y1, r, fill=255, xf=None):
        r = min(r, (x1 - x0) / 2, (y1 - y0) / 2)
        pts = []
        for cx, cy, a in ((x1 - r, y0 + r, -math.pi / 2), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, math.pi / 2), (x0 + r, y0 + r, math.pi)):
            pts += [(cx + r * math.cos(a + k * math.pi / 2 / 8), cy + r * math.sin(a + k * math.pi / 2 / 8)) for k in range(9)]
        return self.poly(xf(pts) if xf else pts, fill)

    def stroke(self, pts, w, fill=255, cap="round", closed=False, taper=None):
        """A thick line through the points. cap: round (round joins and ends) or square (mitred, square ends).
        taper: (w0, w1) widths at start and end instead of w."""
        P = list(pts) + ([pts[0]] if closed else [])
        n = len(P)
        if n < 2:
            return self
        total = sum(math.dist(P[i], P[i + 1]) for i in range(n - 1)) or 1
        run = 0.0
        for i in range(n - 1):
            (x0, y0), (x1, y1) = P[i], P[i + 1]
            L = math.dist(P[i], P[i + 1])
            if L < 1e-6:
                continue
            wa = w if not taper else taper[0] + (taper[1] - taper[0]) * run / total
            wb = w if not taper else taper[0] + (taper[1] - taper[0]) * (run + L) / total
            run += L
            dx, dy = (x1 - x0) / L, (y1 - y0) / L
            ext = 0.0 if cap == "round" else 1.0
            ax, ay = x0 - dx * wa / 2 * ext, y0 - dy * wa / 2 * ext
            bx, by = x1 + dx * wb / 2 * ext, y1 + dy * wb / 2 * ext
            nx, ny = -dy, dx
            self.poly([(ax + nx * wa / 2, ay + ny * wa / 2), (bx + nx * wb / 2, by + ny * wb / 2), (bx - nx * wb / 2, by - ny * wb / 2), (ax - nx * wa / 2, ay - ny * wa / 2)], fill)
            if cap == "round":
                self.circle((x1, y1), wb / 2, fill)
                if i == 0:
                    self.circle((x0, y0), wa / 2, fill)
        return self

    def arr(self):
        return np.asarray(self.img, dtype=np.float32) / 255.0


# ---------------------------------------------------------------- fields
def _gauss_tf(shape, sigma):
    fy = sfft.fftfreq(shape[0])[:, None]
    fx = sfft.rfftfreq(shape[1])[None, :]
    return np.exp(-2 * (math.pi**2) * (sigma**2) * (fx * fx + fy * fy)).astype(np.float32)


def blur(a, sigma):
    """Gaussian blur (wrapping), any radius, by FFT. sigma in pixels of `a`."""
    if sigma <= 0.3:
        return a
    F = sfft.rfft2(a, workers=4)
    return sfft.irfft2(F * _gauss_tf(a.shape, sigma), s=a.shape, workers=4).astype(np.float32)


def noise(shape, sigma, rng):
    """Band-limited gaussian noise (wrapping), unit std."""
    n = blur(rng.standard_normal(shape).astype(np.float32), sigma)
    return n / (n.std() + 1e-8)


def fbm(shape, sigma, rng, octaves=4, gain=0.5):
    out = np.zeros(shape, np.float32)
    amp, tot = 1.0, 0.0
    for _ in range(octaves):
        out += amp * noise(shape, sigma, rng)
        tot += amp
        amp *= gain
        sigma /= 2.0
    return out / tot


def inside_distance(m, wrap=(False, False), reach=None):
    """Distance (in output px) from each covered point to the mask's edge; 0 outside."""
    b = m > 0.5
    if not b.any():
        return np.zeros(m.shape, np.float32)
    pad = int((reach or 64) * SS) + 4
    if wrap[0] or wrap[1]:
        bp = np.pad(b, ((pad if wrap[1] else 0,) * 2, (pad if wrap[0] else 0,) * 2), mode="wrap")
        d = ndi.distance_transform_edt(bp)
        y0 = pad if wrap[1] else 0
        x0 = pad if wrap[0] else 0
        d = d[y0 : y0 + b.shape[0], x0 : x0 + b.shape[1]]
    else:
        ys, xs = np.nonzero(b)
        y0, y1 = max(0, ys.min() - 2), min(b.shape[0], ys.max() + 3)
        x0, x1 = max(0, xs.min() - 2), min(b.shape[1], xs.max() + 3)
        sub = np.pad(b[y0:y1, x0:x1], 1)
        ds = ndi.distance_transform_edt(sub)[1:-1, 1:-1]
        d = np.zeros(b.shape, np.float64)
        d[y0:y1, x0:x1] = ds
    # half a sample of sub-pixel edge, in output pixels
    return (np.maximum(d - 0.5, 0) / SS).astype(np.float32)


def profile(d, width, shape="round"):
    t = np.clip(d / max(width, 1e-3), 0, 1)
    if shape == "round":  # steep at the edge, rounding over onto the flat: a worn quarter-round
        return 1 - (1 - t) ** 2.2
    if shape == "pillow":  # Maya low-relief modelling: a soft, full roll
        return np.sqrt(1 - (1 - t) ** 2)
    if shape == "dome":
        return np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1)) ** 0.8
    if shape == "chamfer":
        return t
    if shape == "v":
        return t**0.85
    return t


class Relief:
    def __init__(self, cv):
        self.cv = cv
        self.h = np.zeros((cv.H * SS, cv.W * SS), np.float32)
        self.inc = np.zeros((cv.H * SS, cv.W * SS), np.float32)  # incised lines, cut after the big forms are worn
        self.wrap = (cv.wrapx, cv.wrapy)

    def raise_(self, m, height, bevel=4.0, shape="round"):
        a = m.arr() if isinstance(m, Mask) else m
        d = inside_distance(a, self.wrap, reach=bevel * 1.5)
        self.h += height * profile(d * SS, bevel * SS, shape)
        return self

    def cut(self, m, depth, bevel=3.0, shape="round"):
        a = m.arr() if isinstance(m, Mask) else m
        d = inside_distance(a, self.wrap, reach=bevel * 1.5)
        self.h -= depth * profile(d * SS, bevel * SS, shape)
        return self

    def level(self, m, to, bevel=3.0):
        """Bring the covered area to height `to` (as a flat cut), eased at its edge."""
        a = m.arr() if isinstance(m, Mask) else m
        d = inside_distance(a, self.wrap, reach=bevel * 1.5)
        p = profile(d * SS, bevel * SS, "round")
        self.h = self.h * (1 - p) + np.minimum(self.h, to) * p
        return self

    def incise(self, m, depth, width=None):
        """V-cut lines: deepest along the middle of what is drawn."""
        a = m.arr() if isinstance(m, Mask) else m
        d = inside_distance(a, self.wrap, reach=8)
        half = width / 2 if width else max(d.max(), 0.5)
        self.inc = np.maximum(self.inc, depth * profile(d * SS, half * SS, "v"))
        return self


def downsample(h):
    H, W = h.shape[0] // SS, h.shape[1] // SS
    return h.reshape(H, SS, W, SS).mean(axis=(1, 3))


# ---------------------------------------------------------------- weathering
def weather(R, rng, *, warp=2.5, warp_scale=50, wear=0.6, fillet=2.5, round_top=3.0, chips=40, chip_r=(6, 22), spalls=(), cracks=2, pits=0.6, peck=0.004, tilt=0.02, field=0.0, protect=None):
    """Ages a fresh relief. All lengths in output px. `field`: the lowest carved level (pits and peck show most there).
    protect: optional hi-res array 0..1 where nothing is chipped (e.g. the panel's outer margin)."""
    h = R.h
    shape = h.shape
    s = SS
    # 1. a carver's hand: nothing exactly where it was set out
    if warp > 0:
        dx = noise(shape, warp_scale * s, rng) * warp * s
        dy = noise(shape, warp_scale * s, rng) * warp * s
        yy, xx = np.mgrid[0 : shape[0], 0 : shape[1]].astype(np.float32)
        mode = "grid-wrap" if (R.wrap[0] or R.wrap[1]) else "nearest"
        h = ndi.map_coordinates(h, [yy + dy, xx + dx], order=1, mode=mode).astype(np.float32)
        dxw, dyw = dx, dy
        del yy, xx
    hmax = max(float(h.max()), 1e-3)
    # 2. planes not quite flat: dressed by hand
    h += tilt * fbm(shape, 140 * s, rng, 3) * np.clip(h / hmax, 0, 1)
    # 3. the foot of every cut eased by grit and the carver's abrading (a fillet), the tops rounded by wear
    inc = R.inc
    if warp > 0:
        inc = ndi.map_coordinates(inc, [np.mgrid[0 : shape[0], 0 : shape[1]][0].astype(np.float32) + dyw, np.mgrid[0 : shape[0], 0 : shape[1]][1].astype(np.float32) + dxw], order=1, mode=mode).astype(np.float32)
        del dxw, dyw
    if fillet > 0:
        hb = blur(h, fillet * s)
        h = h + (np.maximum(h, hb) - h) * 0.8
    worn = np.clip(0.5 + 0.5 * fbm(shape, 90 * s, rng, 3) * 1.6, 0, 1) * wear
    if round_top > 0:
        hb = blur(h, round_top * s)
        h = h + (np.minimum(h, hb) - h) * (0.35 + 0.65 * worn)
        hb2 = blur(h, round_top * 3 * s)
        conv = np.clip(h - hb2, 0, None)
        h = h - conv * 0.45 * worn
    # incised lines, softened and shallower where the stone is worn
    h -= blur(inc, 0.7 * s) * (1 - 0.55 * worn)
    # 4. chips off the arrises: small bites out of raised edges
    gy, gx = np.gradient(blur(h, 1.0 * s))
    edge = np.hypot(gx, gy)
    cand = np.argwhere((edge > np.percentile(edge, 97)) & (h > hmax * 0.25))
    if protect is not None and len(cand):
        cand = cand[protect[cand[:, 0], cand[:, 1]] < 0.5]
    rough = fbm(shape, 3 * s, rng, 3)
    for _ in range(chips if len(cand) else 0):
        y, x = cand[rng.integers(len(cand))]
        r = rng.uniform(*chip_r) * s
        _bite(h, y, x, r, rng, rough, depth=rng.uniform(0.35, 0.8), wrap=R.wrap)
    # 5. spalls: whole flakes of the surface lost
    for (cx, cy, r, d) in spalls:
        _bite(h, cy * s, cx * s, r * s, rng, rough, depth=d, wrap=R.wrap, ragged=0.45, absolute=True)
    # 6. cracks
    for _ in range(cracks):
        _crack(h, rng, R.wrap)
    # 7. pits and the peck of the tool, mostly in the field and on worn faces
    low = 1 - np.clip(h / hmax, 0, 1)
    if pits > 0:
        p = rng.random(shape) < 0.00012 * pits
        p = ndi.binary_dilation(p, iterations=2)
        pm = blur(p.astype(np.float32), 1.2 * s)
        h -= pm * 0.05 * (0.4 + 0.6 * low)
        p2 = rng.random(shape) < 0.0007 * pits
        h -= blur(p2.astype(np.float32), 0.8 * s) * 0.04
    if peck > 0:
        h += 0.6 * peck * fbm(shape, 1.6 * s, rng, 2) * (0.5 + low)
    R.h = h.astype(np.float32)
    return R


def _bite(h, y, x, r, rng, rough, depth=0.6, wrap=(False, False), ragged=0.35, absolute=False):
    H, W = h.shape
    R = int(r * 1.6) + 2
    ys = np.arange(y - R, y + R + 1)
    xs = np.arange(x - R, x + R + 1)
    if wrap[1]:
        ys = ys % H
    else:
        ys = ys[(ys >= 0) & (ys < H)]
    if wrap[0]:
        xs = xs % W
    else:
        xs = xs[(xs >= 0) & (xs < W)]
    if len(ys) == 0 or len(xs) == 0:
        return
    sub = h[np.ix_(ys, xs)]
    yy, xx = np.meshgrid(ys, xs, indexing="ij")
    dy = yy - y
    dx = xx - x
    if wrap[1]:
        dy = (dy + H // 2) % H - H // 2
    if wrap[0]:
        dx = (dx + W // 2) % W - W // 2
    ang = np.arctan2(dy, dx)
    k = rng.uniform(0, 6.28, 4)
    wob = 1 + ragged * (0.5 * np.sin(3 * ang + k[0]) + 0.3 * np.sin(5 * ang + k[1]) + 0.2 * np.sin(8 * ang + k[2]))
    dist = np.hypot(dx, dy) / (r * wob)
    inside = np.clip((1 - dist) * 6, 0, 1)
    top = sub.max()
    floor = (top * (1 - depth)) if not absolute else (np.percentile(sub, 50) - depth)
    # a fractured face: conchoidal, rough, sloping in from the break's edge
    face = floor + (top - floor) * np.clip(dist, 0, 1) ** 1.5 * 0.6 + rough[np.ix_(ys, xs)] * 0.025
    new = np.where(inside > 0, np.minimum(sub, sub * (1 - inside) + face * inside), sub)
    h[np.ix_(ys, xs)] = new


def _crack(h, rng, wrap):
    H, W = h.shape
    x, y = rng.uniform(0, W), rng.uniform(0, H)
    a = rng.uniform(0, math.tau)
    L = rng.uniform(0.15, 0.4) * max(H, W)
    pts = []
    step = 6.0
    for _ in range(int(L / step)):
        a += rng.normal(0, 0.18)
        x += math.cos(a) * step
        y += math.sin(a) * step
        pts.append((x, y))
    img = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(img)
    for i in range(len(pts) - 1):
        w = max(1, int(3 * (1 - i / len(pts)) + 1))
        d.line([pts[i], pts[i + 1]], fill=255, width=w)
    m = np.asarray(img, np.float32) / 255
    h -= blur(m, 1.2) * 0.09
    # one side of a crack settles a hair
    side = blur(m, 30) > 0.002
    h -= side * 0.0 + blur(m, 6) * 0.03


# ---------------------------------------------------------------- bakes
def normals(h, depth_m, px_m, wrap=True, strength=1.0):
    hm = h * depth_m
    gx = (np.roll(hm, -1, 1) - np.roll(hm, 1, 1)) / (2 * px_m)
    gy = (np.roll(hm, -1, 0) - np.roll(hm, 1, 0)) / (2 * px_m)
    if not wrap:
        gx[:, 0] = gx[:, -1] = 0
        gy[0, :] = gy[-1, :] = 0
    gx *= strength
    gy *= strength
    # OpenGL: +x right (u), +y up (v). Image rows run down, so dh/dv = -dh/drow.
    n = np.stack([-gx, gy, np.ones_like(gx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n


def ambient_occlusion(h, depth_m, px_m):
    hm = h * depth_m
    occ = np.zeros_like(hm)
    for s, w in ((2, 0.5), (6, 0.4), (16, 0.3), (40, 0.2)):
        b = blur(hm, s)
        occ += w * np.clip((b - hm) / (s * px_m), 0, None)
    return np.exp(-occ * 1.7)


def convexity(h, depth_m, px_m, s=3.0):
    hm = h * depth_m
    c = (hm - blur(hm, s)) / (s * px_m)
    return np.clip(0.5 + c * 1.3, 0, 1)


def save_maps(name, h_hi, depth_m, px_m, outdir, preview_dir=None, wrap=False, light=(-0.86, 0.3, 0.42)):
    h = downsample(h_hi)
    lo = float(np.percentile(h, 0.05))
    h = h - min(lo, 0.0)
    h = np.clip(h, 0, None)
    span = float(h.max())
    hn = h / span  # 0..1: what is stored
    depth_total = depth_m  # metres for hn = 1
    n = normals(hn, depth_total, px_m, wrap=wrap)
    ao = ambient_occlusion(hn, depth_total, px_m)
    cv = convexity(hn, depth_total, px_m)
    nor = np.clip((n + 1) * 0.5 * 255 + 0.5, 0, 255).astype(np.uint8)
    Image.fromarray(nor, "RGB").save(f"{outdir}/{name}_nor_gl.jpg", quality=92, subsampling=0)
    hac = np.stack([hn, ao, cv], -1)
    Image.fromarray(np.clip(hac * 255 + 0.5, 0, 255).astype(np.uint8), "RGB").save(f"{outdir}/{name}_hac.jpg", quality=93, subsampling=0)
    if preview_dir:
        L = np.array(light, np.float32)
        L /= np.linalg.norm(L)
        lam = np.clip((n * L).sum(-1), 0, 1)
        img = (0.08 + 0.92 * lam) * ao**0.7
        col = np.stack([img * 0.86, img * 0.74, img * 0.6], -1)
        Image.fromarray(np.clip(col ** (1 / 2.2) * 255, 0, 255).astype(np.uint8)).save(f"{preview_dir}/{name}_preview.jpg", quality=90)
        Image.fromarray((hn * 255).astype(np.uint8)).save(f"{preview_dir}/{name}_height.png")
    # the stored level of the wall's own face: the panel's border (top and bottom rows for a band that runs on)
    border = np.concatenate([hn[0], hn[-1]] + ([] if wrap else [hn[:, 0], hn[:, -1]]))
    base = float(np.median(border))
    return {"span": span, "depth_m": depth_total, "base": round(base, 4)}


# ---------------------------------------------------------------- line carving: the drawing cut as grooves
# The field is the wall's own face (0); grooves go down into it. Heights in units of 10 mm.
def boundary_distance(a, wrap=(False, False), reach=12):
    """Distance (output px) from every point near the mask's edge to that edge, inside and out; `reach`+ elsewhere."""
    b = a > 0.5
    far = np.full(b.shape, float(reach) + 1, np.float32)
    if not b.any():
        return far
    pad = int(reach * SS) + 4
    if wrap[0] or wrap[1]:
        bp = np.pad(b, ((pad if wrap[1] else 0,) * 2, (pad if wrap[0] else 0,) * 2), mode="wrap")
        din = ndi.distance_transform_edt(bp)
        dout = ndi.distance_transform_edt(~bp)
        y0 = pad if wrap[1] else 0
        x0 = pad if wrap[0] else 0
        d = np.where(bp, din, dout)[y0 : y0 + b.shape[0], x0 : x0 + b.shape[1]]
        return (np.maximum(d - 0.5, 0) / SS).astype(np.float32)
    ys, xs = np.nonzero(b)
    y0, y1 = max(0, ys.min() - pad), min(b.shape[0], ys.max() + pad)
    x0, x1 = max(0, xs.min() - pad), min(b.shape[1], xs.max() + pad)
    sub = np.pad(b[y0:y1, x0:x1], 1)
    din = ndi.distance_transform_edt(sub)[1:-1, 1:-1]
    dout = ndi.distance_transform_edt(~sub)[1:-1, 1:-1]
    far[y0:y1, x0:x1] = (np.maximum(np.where(sub[1:-1, 1:-1], din, dout) - 0.5, 0) / SS)
    return np.minimum(far, reach + 1)


class LineRelief:
    def __init__(self, cv):
        self.cv = cv
        self.wrap = (cv.wrapx, cv.wrapy)
        self.g = np.zeros((cv.H * SS, cv.W * SS), np.float32)  # groove depth (positive down)

    def outline(self, m, depth=0.6, width=9.0):
        """A groove run along the edge of every shape in the mask (half in, half out)."""
        a = m.arr() if isinstance(m, Mask) else m
        hw = width / 2
        d = boundary_distance(a, self.wrap, reach=hw + 2)
        x = np.clip(d / hw, 0, 1)
        self.g = np.maximum(self.g, depth * (1 - x) ** 0.6)
        return self

    def groove(self, m, depth=0.4, width=None):
        """A groove down the middle of every stroke in the mask."""
        a = m.arr() if isinstance(m, Mask) else m
        d = inside_distance(a, self.wrap, reach=10)
        half = width / 2 if width else max(float(d.max()), 0.5)
        self.g = np.maximum(self.g, depth * np.clip(d / half, 0, 1) ** 0.6)
        return self


def weather_lines(L, rng, *, warp=2.0, warp_scale=60, broken=0.25, shallow=0.5, fade=(), lips=1.2, chips=60, chip_r=(3, 9), pits=0.5, protect=None):
    """Ages the grooves: a carver's hand, lengths worn shallow or gone, whole areas faded, rounded lips, chips."""
    g = L.g
    shape = g.shape
    s = SS
    wrapped = L.wrap[0] or L.wrap[1]
    if warp > 0:
        yy, xx = np.mgrid[0 : shape[0], 0 : shape[1]].astype(np.float32)
        dx = noise(shape, warp_scale * s, rng) * warp * s
        dy = noise(shape, warp_scale * s, rng) * warp * s
        g = ndi.map_coordinates(g, [yy + dy, xx + dx], order=1, mode="grid-wrap" if wrapped else "nearest").astype(np.float32)
        del yy, xx, dx, dy
    # along a line its depth wanders; here and there it is worn away to a trace, or broken off
    wander = fbm(shape, 45 * s, rng, 3)
    depth = np.clip(1.0 - shallow * 0.5 + 0.45 * wander, 0.15, 1.15)
    gone = np.clip((fbm(shape, 26 * s, rng, 2) + 1.6 - broken * 4.0), 0, 1)  # 0 where broken off
    g = g * depth * (0.12 + 0.88 * gone)
    # whole areas faded: (cx, cy, r, how much is left) in output px
    if fade:
        yy, xx = np.mgrid[0 : shape[0], 0 : shape[1]].astype(np.float32) / s
        keep = np.ones(shape, np.float32)
        for cx, cy, r, left in fade:
            k = np.clip(np.hypot(xx - cx, yy - cy) / r, 0, 1)
            keep = np.minimum(keep, left + (1 - left) * k**1.5)
        del yy, xx
        g = g * keep
    h = -g
    # the lips eased (grit, hands, weather): convex edges rounded down a little
    if lips > 0:
        hb = blur(h, lips * s)
        h = h + (np.minimum(h, hb) - h) * 0.85
    # chips taken out of the lips
    gy, gx = np.gradient(blur(h, 0.8 * s))
    edge = np.hypot(gx, gy)
    cand = np.argwhere((edge > np.percentile(edge, 98.5)) & (h > -0.15))
    if protect is not None and len(cand):
        cand = cand[protect[cand[:, 0], cand[:, 1]] < 0.5]
    rough = fbm(shape, 2.5 * s, rng, 3)
    for _ in range(chips if len(cand) else 0):
        y, x = cand[rng.integers(len(cand))]
        r = rng.uniform(*chip_r) * s
        _bite(h, y, x, r, rng, rough, depth=rng.uniform(0.15, 0.35), wrap=L.wrap, ragged=0.45, absolute=True)
    # pits and a few grains out of the groove floors
    if pits > 0:
        p = rng.random(shape) < 0.00025 * pits
        h -= blur(p.astype(np.float32), 1.0 * s) * 0.6 * (g > 0.05)
    h += 0.012 * fbm(shape, 1.4 * s, rng, 2) * np.clip(g * 3, 0, 1)  # the groove floors rough, the field left to the scan
    L.h = h.astype(np.float32)
    return L


def save_line_maps(name, h_hi, unit_m, px_m, outdir, preview_dir=None, wrap=False, light=(-0.86, 0.3, 0.42)):
    """Stores a line carving: field = 1 (the wall's face), groove floors toward 0."""
    h = downsample(h_hi)
    hi = 0.0
    lo = float(np.percentile(h, 0.02))
    hn = np.clip((h - lo) / (hi - lo), 0, 1)
    depth_m = (hi - lo) * unit_m
    n = normals(hn, depth_m, px_m, wrap=wrap)
    ao = ambient_occlusion(hn, depth_m, px_m)
    cv = convexity(hn, depth_m, px_m, s=2.0)
    nor = np.clip((n + 1) * 0.5 * 255 + 0.5, 0, 255).astype(np.uint8)
    Image.fromarray(nor, "RGB").save(f"{outdir}/{name}_nor_gl.jpg", quality=92, subsampling=0)
    hac = np.stack([hn, ao, cv], -1)
    Image.fromarray(np.clip(hac * 255 + 0.5, 0, 255).astype(np.uint8), "RGB").save(f"{outdir}/{name}_hac.jpg", quality=93, subsampling=0)
    if preview_dir:
        L = np.array(light, np.float32)
        L /= np.linalg.norm(L)
        lam = np.clip((n * L).sum(-1), 0, 1)
        img = (0.08 + 0.92 * lam) * ao**0.7
        col = np.stack([img * 0.86, img * 0.74, img * 0.6], -1)
        Image.fromarray(np.clip(col ** (1 / 2.2) * 255, 0, 255).astype(np.uint8)).save(f"{preview_dir}/{name}_preview.jpg", quality=90)
    return {"depth_m": round(depth_m, 5), "base": 1.0}
