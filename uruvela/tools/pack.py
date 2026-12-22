"""Small binary container: gzip( u32 header length | JSON | raw arrays ).
Arrays are optionally delta coded along axis 0 and split into byte planes, which gzip likes."""

import gzip, json, struct, numpy as np


def _enc(a, delta):
    a = np.ascontiguousarray(a)
    if delta and a.dtype.kind in 'ui' and a.dtype.itemsize > 1 or delta and a.dtype == np.uint8:
        u = a.view(a.dtype.str.replace('i', 'u'))
        d = u.copy()
        d[1:] = u[1:] - u[:-1]
        s = d.view(d.dtype.str.replace('u', 'i')).astype(np.int64)
        z = np.where(s < 0, -2 * s - 1, 2 * s).astype(u.dtype)  # zigzag
        a = z
    k = a.dtype.itemsize
    # columns first, then byte planes
    b = np.moveaxis(a.reshape(len(a), -1), 0, 1).copy().view(np.uint8).reshape(-1, len(a), k)
    return np.moveaxis(b, 2, 1).tobytes()


def pack(path, arrays, meta=None, delta=()):
    head, blobs, off = {'meta': meta or {}, 'arrays': {}}, [], 0
    for name, a in arrays.items():
        a = np.asarray(a)
        d = name in delta
        raw = _enc(a, d)
        head['arrays'][name] = dict(t=a.dtype.str[1:], s=list(a.shape), o=off, d=int(d))
        blobs.append(raw)
        off += len(raw)
    h = json.dumps(head, separators=(',', ':')).encode()
    h += b' ' * (-(len(h) + 4) % 8)
    raw = struct.pack('<I', len(h)) + h + b''.join(blobs)
    z = gzip.compress(raw, 9, mtime=0)
    open(path, 'wb').write(z)
    print(f'{path}: {len(raw) / 1e6:.2f} MB -> {len(z) / 1e6:.2f} MB')


def morton(p, bits=10):
    q = ((p - p.min(0)) / (np.ptp(p, axis=0).max() + 1e-9) * (2**bits - 1)).astype(np.uint64)
    c = np.zeros(len(p), np.uint64)
    for b in range(bits):
        for a in range(3):
            c |= ((q[:, a] >> np.uint64(b)) & np.uint64(1)) << np.uint64(3 * b + a)
    return c


def oct8(n):
    n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9)
    xy = n[:, :2].copy()
    neg = n[:, 2] < 0
    xy[neg] = (1 - np.abs(n[neg][:, [1, 0]])) * np.where(n[neg][:, :2] >= 0, 1, -1)
    return np.round(np.clip(xy, -1, 1) * 127).astype(np.int8)


def reorder(f, v, groups=None):
    """sort triangles spatially (inside each group) and renumber vertices by first use; returns f, vertex order"""
    out, s = [], 0
    for g in groups if groups is not None else [len(f)]:
        t = f[s : s + g]
        out.append(t[np.argsort(morton(v[t].mean(1)), kind='stable')])
        s += g
    f = np.concatenate(out)
    u, first, inv = np.unique(f.ravel(), return_index=True, return_inverse=True)
    o = np.argsort(first)
    r = np.empty_like(o)
    r[o] = np.arange(len(o))
    return r[inv].reshape(-1, 3).astype(np.uint32), u[o]


def quant(p, bits=16, lo=None, hi=None):
    lo = p.min(0) if lo is None else np.asarray(lo, float)
    hi = p.max(0) if hi is None else np.asarray(hi, float)
    ext = np.maximum(hi - lo, 1e-6)
    return np.round((p - lo) / ext * (2**bits - 1)).clip(0, 2**bits - 1).astype(np.uint16), dict(
        lo=[round(float(x), 5) for x in lo], ext=[round(float(x), 5) for x in ext]
    )
