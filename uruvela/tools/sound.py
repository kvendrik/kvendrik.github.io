"""Field recordings and foley. usage: python sound.py <folder of FSD50K wavs named by id> <out folder>
Loops are written with 0.15 s of wrapped sound at either end, so an encoder's padding never reaches the loop points."""

import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, resample_poly, sosfiltfilt

SR, PAD = 44100, 0.15
rng = np.random.default_rng(528)


def db(v):
    return 10 ** (v / 20)


def rms(x):
    return np.sqrt((np.asarray(x) ** 2).mean() + 1e-12)


def hp(x, f, n=2):
    return sosfiltfilt(butter(n, f, 'hp', fs=SR, output='sos'), x, axis=0)


def lp(x, f, n=2):
    return sosfiltfilt(butter(n, f, 'lp', fs=SR, output='sos'), x, axis=0)


def bp(x, a, b, n=2):
    return sosfiltfilt(butter(n, [a, b], 'bp', fs=SR, output='sos'), x, axis=0)


def secs(t):
    return int(round(t * SR))


def hann(n, side):
    w = np.sin(np.linspace(0, np.pi / 2, max(1, n))) ** 2
    return w if side == 'in' else w[::-1]


def fade(x, a=0.01, b=0.01):
    x = x.copy()
    n, m = min(secs(a), len(x)), min(secs(b), len(x))
    sh = (slice(None),) + (None,) * (x.ndim - 1)
    if n:
        x[:n] *= hann(n, 'in')[sh]
    if m:
        x[-m:] *= hann(m, 'out')[sh]
    return x


def pitch(x, r):
    """Play r times as fast."""
    t = np.arange(0, len(x) - 1, r)
    i = t.astype(int)
    f = t - i
    return x[i] * (1 - f) + x[np.minimum(i + 1, len(x) - 1)] * f


def pink(n, seed=1):
    g = np.random.default_rng(seed)
    F = np.fft.rfft(g.standard_normal(n))
    f = np.arange(len(F))
    f[0] = 1
    y = np.fft.irfft(F / np.sqrt(f), n)
    return y / rms(y)


def loop(x, L, xf=1.5):
    """Equal-power wrap: the tail beyond L seconds is laid under the start."""
    n, m = secs(L), secs(xf)
    m = min(m, len(x) - n)
    assert m > 0, (len(x) / SR, L)
    y = x[:n].copy()
    t = np.linspace(0, np.pi / 2, m)
    y[:m] = x[:m] * np.sin(t) + x[n : n + m] * np.cos(t)
    return y


def stretch(x, L, piece=2.6, xf=0.7, seed=0):
    """A longer bed from a short texture: overlapping pieces from random places."""
    g = np.random.default_rng(seed)
    n, p, m = secs(L), secs(piece), secs(xf)
    y = np.zeros(n + p)
    w = np.ones(p)
    t = np.linspace(0, np.pi / 2, m)
    w[:m] = np.sin(t)
    w[-m:] = np.cos(t)
    last = -1e9
    for at in range(0, n, p - m):
        s = g.integers(0, max(1, len(x) - p))
        for _ in range(8):
            if abs(s - last) > secs(0.5):
                break
            s = g.integers(0, max(1, len(x) - p))
        last = s
        seg = x[s : s + p]
        y[at : at + len(seg)] += seg * w[: len(seg)]
    return y[:n]


def wide(a, sep=0.72):
    """Diffuse stereo from one loop: the right side hears it half a loop later."""
    b = np.roll(a, len(a) // 2)
    c = np.sqrt(1 - sep**2)
    return np.stack([a * sep + b * c * 0.45, b * sep + a * c * 0.45], 1)


def ir(T=2.4, bright=5200, pre=0.018, seed=3, early=6):
    g = np.random.default_rng(seed)
    n = secs(T)
    t = np.arange(n) / SR
    out = []
    for ch in range(2):
        w = g.standard_normal(n)
        lo, mid = lp(w, 700), lp(w, bright)
        h = lo * np.exp(-6.9 * t / T) * 0.8 + (mid - lo) * np.exp(-6.9 * t / (T * 0.62))
        h *= np.clip(t / 0.03, 0, 1)
        for k in range(early):
            i = secs(0.012 + 0.06 * g.random())
            h[i] += g.choice([-1, 1]) * 9 * (0.75**k)
        out.append(np.concatenate([np.zeros(secs(pre)), h / np.sqrt((h**2).sum())]))
    return np.stack(out, 1)


def reverb(x, h, wet=0.3, dry=1.0):
    x = x if x.ndim == 2 else np.stack([x, x], 1)
    y = np.stack([fftconvolve(x[:, c], h[:, c]) for c in (0, 1)], 1) * wet
    y[: len(x)] += x * dry
    return y


def pan(x, p):
    a = (p + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.3


def put(bed, x, at, wrap=True):
    """Add x to a stereo bed at a time, wrapping round the loop."""
    i = secs(at) % len(bed)
    n = len(x)
    while n > 0:
        k = min(n, len(bed) - i)
        bed[i : i + k] += x[len(x) - n : len(x) - n + k]
        n -= k
        i = 0
        if not wrap:
            break
    return bed


def onsets(x, thr=0.25, gap=0.28, win=0.012):
    n = secs(win)
    e = np.sqrt(np.convolve(x**2, np.ones(n) / n, 'same'))
    hit, last = [], -1e9
    T = e.max() * thr
    for i in range(1, len(x)):
        if e[i] > T and e[i - 1] <= T and i - last > secs(gap):
            hit.append(i)
            last = i
    return hit


class Out:
    def __init__(s, folder):
        s.dir = folder
        s.meta = {}
        os.makedirs(folder, exist_ok=True)

    def write(s, name, x, level=None, peak=0.9, is_loop=False, q=5, sr=SR):
        x = np.asarray(x, np.float64)
        x = x if x.ndim == 2 else x[:, None]
        x = x - x.mean(0) if is_loop else x
        if level is not None:
            x = x * (db(level) / rms(x))
        p = np.abs(x).max()
        if level is None:
            x = x * (peak / p)
        elif p > peak:
            x = (
                np.tanh(x / peak * 1.0) * peak
                if p < peak * 3
                else np.clip(np.tanh(x / peak) * peak, -peak, peak)
            )
        m = {'len': round(len(x) / SR, 4)}
        if is_loop:
            k = secs(PAD)
            x = np.concatenate([x[-k:], x, x[:k]])
            m['loop'] = 1
        w = f'{s.dir}/{name}.wav'
        wavfile.write(w, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
        f = f'{s.dir}/{name}.mp3'
        subprocess.run(
            [
                'ffmpeg',
                '-y',
                '-v',
                'error',
                '-i',
                w,
                '-ar',
                str(sr),
                '-c:a',
                'libmp3lame',
                '-q:a',
                str(q),
                '-map_metadata',
                '-1',
                f,
            ],
            check=True,
        )
        os.remove(w)
        s.meta[name] = m
        print(
            f"{name:10s} {m['len']:6.2f}s {x.shape[1]}ch rms {20 * np.log10(rms(x)):6.1f} peak {abs(x).max():.2f} {os.path.getsize(f) / 1024:6.0f} KB"
        )

    def save(s, file):
        old = json.load(open(file)) if os.path.exists(file) else {}
        old.update(s.meta)
        json.dump(old, open(file, 'w'), separators=(',', ':'))


def main(src, out):
    def load(k):
        sr, x = wavfile.read(f'{src}/{k}.wav')
        x = x.astype(np.float64) / 32768
        x = x if x.ndim == 1 else x.mean(1)
        return x if sr == SR else resample_poly(x, SR, sr)

    norm = lambda x: x / (rms(x) + 1e-9)
    o = Out(out)
    far = ir(3.2, 2600, 0.05, 7, 3)
    air = ir(1.6, 5200, 0.02, 5)

    # river: small waves on a quiet shore, with the closer lap of water on stones
    a, b = hp(load(376796), 190), hp(load(364694), 260)
    r = loop(norm(a), 19, 4)
    q = loop(norm(lp(b, 5200)), 19, 2)
    o.write('river', wide(r + q * 0.22), -27, is_loop=True)

    # pippala leaves: a bed of wind through reeds, and thousands of single dry-leaf touches
    bed = norm(hp(stretch(hp(load(411846), 350), 17, 3.4, 1.2, 1), 600))
    src_l = [hp(load(k), 900) for k in (235754, 235755, 326457, 178615)]
    src_l = [s / (np.abs(s).max() + 1e-9) for s in src_l]
    g = np.random.default_rng(4)
    pat = np.zeros((secs(17), 2))
    for _ in range(4600):
        s = src_l[g.integers(4)]
        n = secs(0.006 + 0.03 * g.random() ** 2)
        i = g.integers(0, len(s) - n - 1)
        c = s[i : i + n] * hann(n, 'out')
        c = c / (np.abs(c).max() + 1e-6) * g.random() ** 2.6
        put(pat, pan(c, g.uniform(-0.9, 0.9)), g.random() * 17)
    pat = pat / rms(pat)
    o.write(
        'leaves',
        wide(loop(bed, 15.4, 1.5)) * 0.62
        + pat[: secs(15.4)]
        * 1.0
        * np.minimum(1, np.minimum(np.arange(secs(15.4)), np.arange(secs(15.4))[::-1]) / 200 + 0.5)[
            :, None
        ],
        -27,
        is_loop=True,
    )

    # storm: wind that howls through branches, over a tree thrashing
    n = secs(18)
    t = np.arange(n) / SR
    S = np.zeros((n, 2))
    W = 2 * np.pi / 16
    for c in (0, 1):
        for f0, dep, q0, am, k in (
            (210, 0.5, 0.5, 1.0, 1),
            (430, 0.42, 0.22, 0.55, 2),
            (760, 0.35, 0.12, 0.3, 3),
        ):
            w = pink(n, 10 * c + k)
            F = f0 * (
                1
                + dep * (np.sin(W * t * k + c * 1.3 + k) * 0.6 + np.sin(W * t * (k + 2) + c) * 0.4)
            )
            y = np.zeros(n)
            hop = secs(0.05)
            win = np.hanning(2 * hop)
            for i in range(0, n - 2 * hop, hop):
                f = F[i]
                y[i : i + 2 * hop] += (
                    bp(
                        np.pad(w[i : i + 2 * hop], 400, 'reflect'),
                        max(40, f * (1 - q0)),
                        f * (1 + q0),
                        1,
                    )[400:-400]
                    * win
                )
            S[:, c] += y * am * (0.55 + 0.45 * np.sin(W * t * (k + 1) + 2 * k + c)) ** 1.4
    tree = norm(hp(stretch(load(371719), 18, 4, 1.4, 5), 420))
    o.write(
        'storm',
        np.stack(
            [loop(S[:, c] / rms(S) + 0.5 * np.roll(tree, c * secs(7)), 16, 1.8) for c in (0, 1)], 1
        ),
        -21,
        is_loop=True,
    )

    # dusk: mynas settling in a far tree, koels, a house crow, and the first crickets
    L = 26
    bed = np.zeros((secs(L), 2))
    my = norm(lp(hp(load(338173), 1500), 6200))
    m2 = loop(stretch(my, L + 2, 2.2, 0.8, 9), L, 1.8)
    w = wide(m2, 0.6)
    put(bed, w * (0.75 + 0.25 * np.sin(np.arange(len(w)) / len(w) * 2 * np.pi))[:, None] * 0.5, 0)
    kr = hp(load(162438)[secs(0.8) : secs(13.6)], 2600)
    put(bed, wide(loop(stretch(norm(kr), L + 2, 5, 1.5, 2), L, 1.8)) * 0.34, 0)
    ko = hp(load(398080), 500)
    on = onsets(ko, 0.3, 0.5)
    calls = [fade(ko[max(0, i - secs(0.03)) : i + secs(0.62)], 0.01, 0.15) for i in on]
    for at, p, v in (
        (2.2, -0.7, 0.8),
        (3.3, -0.7, 0.95),
        (4.45, -0.7, 1.0),
        (14.6, 0.6, 0.5),
        (15.75, 0.6, 0.6),
    ):
        put(
            bed,
            reverb(pan(calls[int(at * 7) % len(calls)] / rms(calls[0]), p), far, 0.55, 0.25)
            * v
            * 0.5,
            at,
        )
    cr = hp(load(136259), 600)
    ci = onsets(cr, 0.3, 0.3)
    for at, j, p, v in (
        (8.4, 1, 0.85, 0.5),
        (8.95, 2, 0.85, 0.55),
        (19.8, 4, 0.2, 0.3),
        (20.3, 5, 0.2, 0.34),
        (20.8, 6, 0.2, 0.3),
    ):
        put(
            bed,
            reverb(
                pan(
                    fade(lp(cr[max(0, ci[j] - secs(0.03)) : ci[j] + secs(0.42)], 3800), 0.01, 0.1)
                    / 0.2,
                    p,
                ),
                far,
                0.7,
                0.12,
            )
            * v
            * 0.6,
            at,
        )
    o.write('dusk', bed, -29, is_loop=True)

    # night: rice-field frogs near Puttaparthi over a night in Kerala
    fr, ke = hp(load(215174), 260), hp(load(162438)[secs(0.8) : secs(13.7)], 900)
    L = 18
    f2 = loop(norm(fr), L, 2.0)
    k2 = loop(stretch(norm(ke), L + 2, 6, 1.6, 3), L, 1.8)
    o.write('night', wide(f2, 0.8) * 0.8 + wide(k2, 0.7) * 0.5, -29, is_loop=True)

    # fire: small dry crackle; blaze: the same fire grown to a roar
    c1, c2, c3 = hp(load(410404), 300), hp(load(418274), 420), hp(load(164471), 250)
    fl = norm(lp(hp(load(234548)[secs(0.8) : secs(13.6)], 45), 420))
    L = 15
    k = (
        loop(c1[: secs(16.6)] / np.abs(c1).max(), L, 1.5) * 0.9
        + loop(c2[: secs(17)] / np.abs(c2).max(), L, 1.8) * 0.7
        + loop(c3[: secs(16.6)] / np.abs(c3).max(), L, 1.5) * 0.35
    )
    f3 = loop(stretch(fl, L + 2, 4, 1.3, 6), L, 1.8)
    f3 *= 0.5 + 0.5 * lp(np.abs(np.roll(pink(len(f3), 21), 0)), 3) / 0.8
    o.write('fire', k / rms(k) * 1.0 + f3 / rms(f3) * 0.5, -28, peak=0.95, is_loop=True)
    bl = norm(hp(load(234548)[secs(0.8) : secs(13.6)], 40))
    L = 11
    B = loop(bl, L, 1.7)
    ck = pitch(c3, 0.82)
    ck = loop(ck[: secs(13)], L, 1.6)
    ck2 = loop(pitch(c2, 0.9)[: secs(13)], L, 1.6)
    B2 = wide(B, 0.8) + wide(ck / rms(ck) * 0.55 + ck2 / rms(ck2) * 0.35, 0.75)
    o.write('blaze', B2, -21, is_loop=True)

    # whispers: no words in any language, scattered, half of them backwards
    wh = [load(k) for k in range(120653, 120675) if os.path.exists(f'{src}/{k}.wav')]
    L = 17
    bed = np.zeros((secs(L), 2))
    g = np.random.default_rng(8)
    for j in range(64):
        s = wh[g.integers(len(wh))]
        s = pitch(s / rms(s), g.uniform(0.62, 0.98))
        n = min(len(s), secs(g.uniform(0.7, 2.4)))
        i = g.integers(0, max(1, len(s) - n))
        c = fade(s[i : i + n], 0.18, 0.3)
        c = c[::-1] if g.random() < 0.5 else c
        put(
            bed,
            pan(bp(c, 320, g.uniform(2600, 6000)), g.uniform(-1, 1)) * g.uniform(0.25, 1),
            g.random() * L,
        )
    w = reverb(bed, air, 0.5, 0.6)
    b2 = np.zeros_like(bed)
    put(b2, w, 0)
    o.write('whisper', b2, -26, is_loop=True)

    # dawn: a morning on Kauai, where the birds are mostly Asian ones, with koel, cuckoo, bulbul and a far-off junglefowl
    L = 27
    bd = norm(lp(hp(load(222635), 750), 9000))
    D = wide(loop(bd, L, 2.4), 0.8)
    ko2 = hp(load(418337), 600)
    for at, p, v in ((5.0, -0.5, 0.55), (6.2, -0.5, 0.65), (7.4, -0.5, 0.8)):
        put(
            D,
            reverb(pan(calls[int(at) % len(calls)] / rms(calls[0]), p), far, 0.5, 0.2) * v * 0.55,
            at,
        )
    put(D, reverb(pan(fade(ko2, 0.02, 0.2) / rms(ko2), 0.75), far, 0.6, 0.12) * 0.4, 17.5)
    cu, bu = hp(load(215175), 380), hp(load(114435), 900)
    for at in (11.2, 13.1):
        put(D, reverb(pan(fade(lp(cu, 2500), 0.05, 0.2) / rms(cu), -0.85), far, 0.5, 0.2) * 0.4, at)
    put(D, reverb(pan(fade(bu, 0.1, 0.3) / rms(bu), 0.4), air, 0.3, 0.5) * 0.4, 22.4)
    o.write('dawn', D, -27, is_loop=True)

    # single sounds
    for j, c in enumerate(calls[:3]):
        o.write(
            f'koel{j}',
            reverb(c / rms(c), far, 0.35, 0.5)[: secs(2.6), 0]
            * np.linspace(1, 0, secs(2.6))[: len(reverb(c, far)[: secs(2.6)])] ** 0.5,
        )
    pc = hp(load(195942), 650)
    pi = onsets(pc, 0.45, 0.5)
    s = max(0, pi[0] - secs(0.1))
    o.write(
        'peacock',
        fade(reverb(lp(pc[s : s + secs(3.6)], 5000), far, 0.6, 0.3)[: secs(6), 0], 0.05, 1.6),
    )
    ja = bp(load(320544), 420, 5200)
    o.write('jackals', fade(reverb(ja[: secs(13.6)], far, 0.6, 0.35)[:, :], 0.4, 2.4), q=6)
    t1, t2, t3 = load(414064), load(397952), load(242016)
    o.write('thunder0', fade(reverb(lp(t1[: secs(12)], 900), far, 0.3, 1), 0.15, 3))
    o.write('thunder1', fade(reverb(lp(t2, 1500), far, 0.25, 1), 0.02, 3))
    o.write('thunder2', fade(reverb(lp(t3[: secs(14)], 700), far, 0.3, 1), 0.3, 4))
    # bare feet on earth: the click of a shoe filtered away, a little leaf on top
    st = hp(load(213307), 45)
    si = onsets(st, 0.3, 0.4)
    lf = hp(load(27977), 700)
    li = onsets(lf, 0.35, 0.3)
    for j in range(6):
        i = si[j % len(si)]
        c = lp(st[max(0, i - secs(0.03)) : i + secs(0.42)], 1500, 3)
        c = fade(c, 0.008, 0.2) / np.abs(c).max()
        i = li[j % len(li)]
        d = fade(lp(lf[max(0, i - secs(0.04)) : i + secs(0.4)], 5200), 0.03, 0.25)
        m = max(len(c), len(d))
        o.write(
            f'step{j}',
            np.pad(c, (0, m - len(c))) + 0.16 * np.pad(d / np.abs(d).max(), (0, m - len(d))),
        )
    for j, k in enumerate((235754, 235755)):
        c = hp(load(k), 260)
        o.write(f'crumble{j}', fade(c, 0.005, 0.1))
    for j, k in enumerate((354102, 322415, 319231, 82802)):
        if os.path.exists(f'{src}/{k}.wav'):
            c = hp(load(k), 120)
            i = onsets(c, 0.3, 0.3)[0]
            o.write(f'twig{j}', fade(c[max(0, i - secs(0.02)) : i + secs(0.7)], 0.004, 0.2))
    fl = hp(load(33943), 60)
    i = int(np.argmax(np.convolve(fl**2, np.ones(2000), 'same')))
    c = lp(fl[max(0, i - secs(0.35)) : i + secs(1.5)], 3600)
    o.write('flare', fade(c, 0.12, 0.9))
    dr = hp(load(245024), 160)
    o.write('drink', fade(pitch(lp(dr[: secs(8)], 6500), 0.8), 0.3, 0.8))
    mo = load(233145)
    mi = onsets(mo, 0.2, 1.2)
    [
        o.write(
            f'low{j}',
            fade(
                reverb(
                    lp(pitch(mo[max(0, i - secs(0.1)) : i + secs(1.7)], 0.7), 2600), far, 0.4, 0.6
                )[: secs(4.2), 0],
                0.03,
                1.4,
            ),
        )
        for j, i in enumerate(mi[:2])
    ]
    sn = hp(load(233137), 70)
    i = onsets(sn, 0.4, 0.8)[0]
    o.write('snort', fade(pitch(sn[max(0, i - secs(0.1)) : i + secs(1.3)], 0.82), 0.04, 0.4))
    ro = hp(load(347040), 500)
    i = onsets(ro, 0.25, 1.0)[0]
    o.write(
        'rooster',
        fade(
            reverb(lp(ro[max(0, i - secs(0.1)) : i + secs(2.8)], 3000), far, 0.8, 0.2)[
                : secs(5), 0
            ],
            0.03,
            1.6,
        ),
    )
    cl = hp(load(280205), 130)
    [
        o.write(f'cloth{j}', fade(lp(cl[secs(a) : secs(a + d)], 4200), 0.16, 0.45))
        for j, (a, d) in enumerate(((1.2, 1.5), (4.1, 1.0), (6.3, 2.2)))
    ]
    sp = hp(load(316585), 110)
    o.write('splash', fade(sp[: secs(2.4)], 0.02, 0.5))
    wi = hp(load(153277), 180)
    o.write('wings', fade(lp(wi, 5000), 0.02, 0.3))
    # the hand on the earth: a palm, then something very large and low answering
    n = secs(7)
    t = np.arange(n) / SR
    e = np.clip(t / 0.9, 0, 1) ** 2 * np.exp(-np.clip(t - 0.9, 0, 9) / 1.9)
    sub = sum(
        np.sin(2 * np.pi * f * t + p) * a
        for f, p, a in ((36.7, 0, 1.0), (55.0, 1, 0.5), (36.9, 2, 0.6), (73.4, 0.5, 0.22))
    )
    r = lp(np.pad(t1[: secs(6)], (0, n)), 160)[:n]
    c = st[si[1] - secs(0.03) : si[1] + secs(0.4)]
    c = lp(c, 420) / np.abs(lp(c, 420)).max()
    y = np.stack(
        [
            sub * e * 0.55 + r / rms(r) * e * 0.13,
            sub * e * 0.55 + np.roll(r, 9000) / rms(r) * e * 0.13,
        ],
        1,
    )
    y[: len(c)] += fade(c, 0.004, 0.2)[:, None] * 0.8
    o.write('earth', fade(y, 0.001, 1.5))
    o.save(f'{out}/snd.json')
    print('total KB', sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
