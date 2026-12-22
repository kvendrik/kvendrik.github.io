"""HDR panoramas -> a 16-bit float low band (no banding) times an 8-bit detail ratio (JPEG), plus SH ambient.
usage: skies.py HDR_DIR OUT_DIR"""

import sys, cv2, numpy as np
from pack import pack

src, out = sys.argv[1:3]
EL0, EL1 = -10.0, 90.0
R = 2.5
S = dict(
    sunset=('industrial_sunset_02_puresky_8k', 8192, 1.4),
    day=('kloppenheim_06_puresky_8k', 8192, 0),
    dusk=('qwantani_dusk_2_puresky_4k', 4096, 0),
)
arr, meta = {}, {}
for name, (f, W, cut) in S.items():
    im = cv2.imread(f'{src}/{f}.hdr', cv2.IMREAD_ANYDEPTH | cv2.IMREAD_COLOR)[..., ::-1].astype(
        np.float32
    )
    h, w = im.shape[:2]
    im = im[: int(round((EL1 - EL0) / 180 * h))]
    el = np.radians(90 - 180 * (np.arange(len(im)) + 0.5) / h)[:, None]
    az = (np.arange(w) + 0.5) / w * 2 * np.pi
    L = im @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    i = np.unravel_index(L[: int(h * 0.5)].argmax(), L[: int(h * 0.5)].shape)
    se, sa = el[i[0], 0], az[i[1]]
    if cut:  # the disc itself is drawn by the game; keep only its glow
        d = np.degrees(
            np.arccos(
                np.clip(np.sin(el) * np.sin(se) + np.cos(el) * np.cos(se) * np.cos(az - sa), -1, 1)
            )
        )
        ring = (d > cut) & (d < cut * 1.25)
        cap = np.median(im[ring], 0)
        m = np.clip((cut * 1.15 - d) / (cut * 0.3), 0, 1)[..., None]
        im = im * (1 - m) + np.minimum(im, cap) * m
    d3 = np.stack(
        [np.cos(el) * np.cos(az), np.sin(el) * np.ones_like(az), np.cos(el) * np.sin(az)], -1
    )
    dom = (np.cos(el) * (np.pi / h) * (2 * np.pi / w)) * np.ones_like(L)
    up = (el > 0) * dom
    x, y, z = d3[..., 0], d3[..., 1], d3[..., 2]
    Y = [
        0.282095 * np.ones_like(x),
        0.488603 * y,
        0.488603 * z,
        0.488603 * x,
        1.092548 * x * y,
        1.092548 * y * z,
        0.315392 * (3 * y * y - 1),
        1.092548 * x * z,
        0.546274 * (x * x - z * z),
    ]
    sh = np.array([[float((im[..., c] * b * up).sum()) for c in range(3)] for b in Y])
    A = np.array([np.pi] + [2.094395] * 3 + [0.785398] * 5) / np.pi
    sh *= A[:, None]  # irradiance / pi, y-up basis
    H = 2048 * W // 8192
    im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)
    lw, lh = 256, 72
    p = 64
    pad = np.concatenate([im[:, -p * 8 :], im, im[:, : p * 8]], 1)
    low = cv2.resize(np.maximum(im, 1e-4), (lw, lh), interpolation=cv2.INTER_AREA)
    lp = np.concatenate([low[:, -8:], low, low[:, :8]], 1)
    lp = np.exp(cv2.GaussianBlur(np.log(lp), (0, 0), 1.2))
    low = lp[:, 8:-8].astype(np.float16).astype(np.float32)
    lp = np.concatenate([low[:, -4:], low, low[:, :4]], 1)
    upv = cv2.resize(lp, ((lw + 8) * W // lw, H), interpolation=cv2.INTER_LINEAR)[
        :, 4 * W // lw : -4 * W // lw
    ]
    r = np.log2(np.maximum(im, 1e-4) / upv) / R * 0.5 + 0.5
    r = np.clip(r, 0, 1) * 255 + np.random.default_rng(1).uniform(-0.5, 0.5, r.shape)
    r = np.clip(np.round(r), 0, 255).astype(np.uint8)
    cv2.imwrite(
        f'{out}/sky_{name}.jpg',
        r[..., ::-1],
        [cv2.IMWRITE_JPEG_QUALITY, 86, cv2.IMWRITE_JPEG_PROGRESSIVE, 1],
    )
    arr[name] = np.concatenate([low, np.ones((lh, lw, 1), np.float32)], 2).astype(np.float16)
    meta[name] = dict(
        sunAz=float(sa / (2 * np.pi)),
        sunEl=float(np.degrees(se)),
        sh=[[round(float(c), 4) for c in r] for r in sh],
    )
    print(name, meta[name]['sunAz'], meta[name]['sunEl'], sh[0])
pack(f'{out}/skies.bin', arr, dict(el0=EL0, el1=EL1, range=R, skies=meta))
