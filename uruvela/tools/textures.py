"""Photoscanned surfaces and the leaf stages -> web textures. usage: textures.py TEX_DIR LEAF.npz OUT_DIR"""

import sys, cv2, numpy as np
from concurrent.futures import ThreadPoolExecutor

src, leaf, out = sys.argv[1:4]
rd = lambda n, f=1: cv2.imread(f'{src}/{n}', f)


def jpg(name, im, q, s444=False):
    cv2.imwrite(
        f'{out}/{name}.jpg',
        im,
        [1, q, 2, 1]
        + (
            [cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444] if s444 else []
        ),
    )


def grade(d, sat=1.0, gain=(1, 1, 1), gamma=1.0):
    f = (d[..., ::-1] / 255.0).astype(np.float32) ** 2.2
    l = f @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    f = (l[..., None] + (f - l[..., None]) * sat) * np.array(gain, np.float32)
    return (np.clip(f, 0, 1) ** (gamma / 2.2) * 255 + 0.5).astype(np.uint8)[..., ::-1]


def surf(a):
    key, n, g, size = a
    d, nr, h, ao = (
        rd(f'{n}_diff_2k.jpg'),
        rd(f'{n}_nor_gl_2k.jpg'),
        rd(f'{n}_disp_2k.png', cv2.IMREAD_UNCHANGED),
        rd(f'{n}_ao_2k.jpg', 0),
    )
    if h.ndim > 2:
        h = h[..., 0]
    h = h.astype(np.float32)
    lo, hi = np.percentile(h, [0.5, 99.5])
    h = np.clip((h - lo) / (hi - lo), 0, 1)
    d = grade(d, **g).astype(np.float32)
    d = np.clip(d * (0.55 + 0.45 * (ao[..., None] / 255.0) ** 0.8), 0, 255).astype(np.uint8)
    p = np.dstack([(h * 255).astype(np.uint8), nr[..., 1], nr[..., 2]])  # b=height g=ny r=nx
    half = lambda x: cv2.resize(x, (1024, 1024), interpolation=cv2.INTER_AREA)
    if size == 2048:  # phones load the small pair
        jpg(key + '_d', d, 84)
        jpg(key + '_n', p, 86, True)
        jpg(key + '_d_1k', half(d), 84)
        jpg(key + '_n_1k', half(p), 84, True)
    else:
        d = half(d)
        jpg(key + '_d', d, 84)
    f = d.astype(np.float32) / 255
    print(key, 'mean linear', np.round((f**2.2).reshape(-1, 3).mean(0)[::-1], 3))


J = [
    ('g0', 'dry_decay_leaves', dict(sat=0.62, gain=(1.25, 1.35, 1.35)), 2048),
    ('g1', 'forest_ground_06', dict(sat=0.66, gain=(2.25, 2.4, 2.65)), 2048),
    ('g2', 'forrest_ground_03', dict(sat=0.85, gain=(1.05, 1.05, 0.92)), 2048),
    ('g3', 'sand_01', dict(sat=0.72, gain=(1.0, 0.95, 0.92)), 2048),
    ('bark', 'japanese_zelkova_bark', dict(sat=0.8), 2048),
    ('bark2', 'bark_platanus', dict(sat=0.6), 1024),
]
with ThreadPoolExecutor(4) as ex:
    list(ex.map(surf, J))
z = np.load(leaf)
sr = lambda a: (np.clip(a, 0, 1) ** (1 / 2.2) * 255 + 0.5).astype(np.uint8)[..., ::-1]
jpg('leaf_fresh', sr(z['fresh']), 88)
jpg('leaf_trans', sr(z['trans']), 88)
jpg('leaf_dry', sr(z['dry']), 88)
jpg(
    'leaf_data',
    np.dstack([np.clip(z['height'], 0, 1), z['order'], z['decay']]).astype(np.float32).clip(0, 1)
    * 255
    // 1,
    88,
    True,
)
