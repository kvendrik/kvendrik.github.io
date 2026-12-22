"""Cards -> one atlas. usage: atlas.py CARD_DIR OUT_DIR"""

import sys, json, cv2, numpy as np
from PIL import Image
from exr import read

src, out = sys.argv[1:3]
N = 512
CO, RO = 4, 3
C = [
    ('jacaranda', 24.9, (1.15, 0.92, 0.70), 0.8),
    ('isl1', 5.128, (1.0, 0.95, 0.85), 0.8),
    ('isl2', 4.292, (1.0, 0.95, 0.85), 0.8),
    ('small', 4.648, (0.95, 0.92, 0.75), 0.75),
    ('bush', 4.873, (1.1, 1.0, 0.8), 0.8),
    ('palmyra1', 16.36, (0.95, 1, 0.95), 0.85),
    ('palmyra2', 12.363, (0.95, 1, 0.95), 0.85),
    ('date1', 7.244, (1, 1, 0.95), 0.85),
    ('date2', 9.451, (1, 1, 0.95), 0.85),
]
A = np.zeros((N * RO, N * CO, 4), np.float32)
M = np.zeros((N * RO, N * CO, 3), np.float32)
M[...] = (0.5, 0.5, 0)
meta = []
import glob

for i, (k, S, gain, sat) in enumerate(C):
    c = read([f for f in glob.glob(f'{src}/{k}_*_c.exr')][0])
    n = read([f for f in glob.glob(f'{src}/{k}_*_n.exr')][0])
    a = np.clip(c[..., 3:], 0, 1)
    rgb = c[..., :3] / np.maximum(a, 1e-3)
    nn = n[..., :3] / np.maximum(n[..., 3:], 1e-3) * 2 - 1
    l = rgb @ np.array([0.2126, 0.7152, 0.0722])
    rgb = (l[..., None] + (rgb - l[..., None]) * sat) * np.array(gain)
    ao = read(glob.glob(f'{src}/{k}_*_a.exr')[0])
    ao = ao[..., 0] / np.maximum(ao[..., 3], 1e-3)
    ao = np.clip(ao / np.percentile(ao[a[..., 0] > 0.5], 92), 0, 1)
    rgb = rgb * (0.16 + 0.84 * cv2.GaussianBlur(ao, (0, 0), 0.7) ** 1.5)[..., None]
    leaf = np.clip((rgb[..., 1] - rgb[..., 0] * 1.02) * 40 + 0.5, 0, 1)
    leaf = cv2.GaussianBlur(leaf.astype(np.float32), (0, 0), 1.0)
    m = (a[..., 0] > 0.35).astype(np.uint8)
    o, p = rgb.astype(np.float32), np.dstack([nn[..., :2] * 0.5 + 0.5, leaf]).astype(np.float32)
    for _ in range(12):
        w = cv2.blur(m.astype(np.float32), (3, 3))
        bo, bp = cv2.blur(o * m[..., None], (3, 3)), cv2.blur(p * m[..., None], (3, 3))
        q = (m == 0) & (w > 0)
        o[q] = bo[q] / w[q][:, None]
        p[q] = bp[q] / w[q][:, None]
        m[q] = 1
    o[m == 0] = o[m == 1].mean(0)
    p[m == 0] = (0.5, 0.5, 0.5)
    y, x = (i // CO) * N, (i % CO) * N
    al = np.clip(a * 1.15, 0, 1)
    al[:2] = 0
    al[:, :2] = 0
    al[:, -2:] = 0
    A[y : y + N, x : x + N] = np.dstack([o, al])
    M[y : y + N, x : x + N] = p
    meta.append(dict(k=k, S=S, u=[x / (N * CO), y / (N * RO), 1 / CO, 1 / RO]))
A[..., :3] = np.clip(A[..., :3], 0, 1) ** (1 / 2.2)
Image.fromarray((np.clip(A, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(
    f'{out}/cards_a.webp', quality=86, alpha_quality=90, exact=True, method=6
)
cv2.imwrite(
    f'{out}/cards_n.jpg',
    (np.clip(M, 0, 1) * 255 + 0.5).astype(np.uint8)[..., ::-1],
    [1, 88, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444],
)
json.dump(meta, open(f'{out}/../../../uruvela/src/world/cards.json', 'w'))
print(len(meta))
