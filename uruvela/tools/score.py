"""The score, played by public-domain orchestral samples. usage: python score.py <folder of FSD50K wavs> <out folder>
Everything rests on D. Sunset: a lone flute in the minor pentatonic. Fire: clusters. Stillness: open fifths. Dawn: eight
chords in the major pentatonic, one for each breath, a harp for each breath out, and the flute again."""

import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from sound import SR, Out, bp, fade, hp, ir, lp, pan, pink, put, reverb, rms, secs

OS = 2  # the samples are kept at twice the rate so that bending them stays clean


class Inst:
    """Multi-sampled instrument: ids with the pitch each one really has."""

    def __init__(s, src, table, sustain=True):
        s.S = []
        s.sus = sustain
        for k, hz in table:
            _, x = wavfile.read(f'{src}/{k}.wav')
            x = x.astype(np.float64) / 32768
            x = hp(x, max(28, hz * 0.6))
            n = secs(0.02)
            e = np.sqrt(np.convolve(x**2, np.ones(n) / n, 'same'))
            a = int(np.argmax(e > e.max() * (0.06 if sustain else 0.15)))
            x = x[max(0, a - secs(0.004)) :]
            e = e[a:]
            if sustain:
                on = np.nonzero(e > e.max() * 0.3)[0]
                x = x[: on[-1]]
                x = x / rms(x[secs(0.6) : -secs(0.4)])
            else:
                x = x / np.abs(x).max()
            s.S.append((69 + 12 * np.log2(hz / 440), resample_poly(x, OS, 1)))

    def tape(s, m, n, skip=0.0):
        """The nearest sample, long enough for n samples at the pitch, looped by crossfades inside its steady part."""
        base, x = min(s.S, key=lambda q: abs(q[0] - m) + (0.0 if q[0] >= m else 0.4))
        r = 2 ** ((m - base) / 12)
        need = int(n * r * OS * 1.08) + 4000
        i = int(skip * SR * OS)
        x = x[i:]
        if s.sus and len(x) < need:
            a, b, f = int(len(x) * 0.22), int(len(x) * 0.9), int(SR * OS * 0.5)
            t = np.linspace(0, np.pi / 2, f)
            out = x[:b].copy()
            while len(out) < need:
                seg = x[a:b].copy()
                out[-f:] = out[-f:] * np.cos(t) + seg[:f] * np.sin(t)
                out = np.concatenate([out, seg[f:]])
            x = out
        return base, x

    def play(s, m, n, bend=None, skip=0.0):
        """n samples of a note at midi pitch m; bend is a curve in semitones around it."""
        base, x = s.tape(m, n, skip)
        p = np.full(n, float(m)) if bend is None else m + bend
        pos = np.cumsum(2 ** ((p - base) / 12)) * OS
        pos -= pos[0]
        pos = np.minimum(pos, len(x) - 2)
        i = pos.astype(int)
        f = pos - i
        return x[i] * (1 - f) + x[i + 1] * f


def env(n, a, r, curve=1.5):
    t = np.arange(n) / SR
    T = n / SR
    return np.clip(t / max(a, 1e-3), 0, 1) ** curve * np.clip((T - t) / max(r, 1e-3), 0, 1) ** curve


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


class Flute:
    """A bamboo flute from a concert one: darker, breathier, sliding between its notes in one breath."""

    def __init__(s, inst, seed=1):
        s.i = inst
        s.g = np.random.default_rng(seed)

    def phrase(s, notes, tail=0.5):
        """notes: (midi, seconds, slide seconds, vibrato 0..1)"""
        T = sum(q[1] for q in notes)
        n = secs(T + tail)
        t = np.arange(n) / SR
        p = np.full(n, float(notes[0][0]))
        at = 0
        edges = []
        for k, (m, d, sl, vb) in enumerate(notes):
            if k:
                p += (m - notes[k - 1][0]) * smooth((t - at + sl * 0.5) / sl)
            u = np.clip((t - at - 0.55) / 1.1, 0, 1) * np.clip((at + d - t) / 0.25, 0, 1)
            f = 4.4 + 0.5 * s.g.random()
            p += vb * 0.19 * u * np.sin(2 * np.pi * f * (t - at))
            edges.append((at, at + d, m, sl, u * vb))
            at += d
        p += 0.05 * lp(s.g.standard_normal(n), 3) * 60 / 60
        p[: secs(0.09)] -= 0.5 * (1 - np.linspace(0, 1, secs(0.09))) ** 2
        y = np.zeros(n)
        amp = np.zeros(n)
        for k, (a, b, m, sl, vb) in enumerate(edges):
            last = k == len(edges) - 1
            i, j = max(0, secs(a - 0.045)), min(n, secs(b + 0.045)) if not last else n
            m2 = min(max(m, 60), 88)
            seg = s.i.play(
                m2, j - i, bend=p[i:j] - m2, skip=0 if k == 0 else 0.9 + 0.5 * s.g.random()
            )
            w = np.ones(j - i)
            c = secs(0.09)
            if k:
                w[:c] = np.sin(np.linspace(0, np.pi / 2, c))
            if not last:
                w[-c:] = np.cos(np.linspace(0, np.pi / 2, c))
            y[i:j] += seg * w
            L = b - a
            u = np.clip((t - a) / L, 0, 1)
            amp = np.where(
                (t >= a) & (t < b if not last else True),
                (0.78 + 0.3 * np.sin(np.pi * np.clip(u, 0, 1)) * min(1, L / 1.6) + 0.02 * (m - 69))
                * (1 + 0.09 * vb * np.sin(2 * np.pi * 4.6 * (t - a) + 1.1)),
                amp,
            )
        amp = lp(amp, 9)
        E = np.clip(t / 0.11, 0, 1) ** 1.4 * smooth((T + tail - t) / (tail + 0.55))
        w = pink(n, int(s.g.integers(1e6)))
        hz = 440 * 2 ** ((np.median(p) - 69) / 12)
        air = bp(w, min(hz * 1.6, 2200), 7000) * 0.85 + bp(w, hz * 0.9, hz * 1.12) * 0.5
        chiff = np.exp(-t / 0.05) * 0.5
        return lp(y, 4300) * amp * E + air * (0.085 * amp * E**0.7 + chiff * 0.12 * E**0.3)


def main(src, out):
    o = Out(out)
    g = np.random.default_rng(24)
    hall = ir(4.2, 4200, 0.03, 11, 5)
    room = ir(1.8, 3600, 0.02, 12, 6)
    flute = Inst(
        src,
        [
            (373286, 523.25),
            (373288, 659.26),
            (373283, 880.0),
            (373270, 440.0),
            (373275, 1046.5),
            (373281, 1318.5),
        ],
    )
    low_fl = Inst(src, [(373305, 261.3), (373302, 439.9)])
    cello = Inst(
        src,
        [
            (372817, 65.4),
            (372822, 82.4),
            (372815, 123.5),
            (372833, 146.7),
            (372824, 174.6),
            (372820, 587.7),
        ],
    )
    viola = Inst(src, [(374457, 147.1), (374462, 348.9), (374454, 986.3)])
    violin = Inst(src, [(373752, 262.5), (373769, 1043.0), (373751, 1760.9)])
    clar = Inst(src, [(372935, 146.7), (372940, 174.7)])
    horn = Inst(src, [(373176, 174.7)])
    H = [
        (373558, 61.4),
        (373564, 73.3),
        (373569, 87.0),
        (373555, 110.0),
        (373562, 130.7),
        (373567, 164.6),
        (373572, 195.5),
        (373559, 245.5),
        (373565, 291.8),
        (373570, 349.2),
        (373556, 437.4),
        (373563, 520.2),
        (373568, 655.0),
        (373573, 781.0),
        (373560, 983.7),
        (373566, 1169.6),
        (373571, 1392.3),
        (373557, 1741.9),
        (373574, 2338.5),
    ]
    harp = Inst(src, H, sustain=False)

    def strings(m, T, a, r, v=1.0, spread=0.0, warm=3200):
        """One desk per note, chosen by its range, two slightly different players wide."""
        inst, p = (cello, 0.35) if m < 56 else (viola, 0.1) if m < 76 else (violin, -0.35)
        n = secs(T)
        y = np.zeros((n, 2))
        for k in range(2):
            c = (g.random() - 0.5) * 0.11
            t = np.arange(n) / SR
            b = c + 0.035 * np.sin(2 * np.pi * (0.13 + 0.1 * k) * t + g.random() * 6)
            s = inst.play(m, n, b, skip=0.15 + 0.9 * k)
            y += pan(
                lp(s, warm) * env(n, a * (1 + 0.25 * k), r),
                np.clip(p + (k - 0.5) * 0.7 + spread, -1, 1),
            )
        return y * v * 0.5

    def pluck(m, v=1.0, T=5.0, p=0.0):
        n = secs(T)
        x = harp.play(m, n) * np.exp(-np.arange(n) / SR / (T * 0.42))
        return pan(fade(lp(x, 2200 + 3800 * v), 0.001, T * 0.3), p) * v

    # I. the flute across the water, in two parts with room between them
    F = Flute(flute, 3)
    LF = Flute(low_fl, 5)
    D4, E4, F4, G4, A4, C5, D5, E5, F5, G5, A5 = 62, 64, 65, 67, 69, 72, 74, 76, 77, 79, 81
    P1 = [
        ([(A4, 2.7, 0.06, 0.7), (C5, 0.42, 0.1, 0), (D5, 3.3, 0.16, 1)], 1.9),
        (
            [
                (D5, 0.55, 0.06, 0),
                (F5, 0.62, 0.12, 0),
                (E5, 0.34, 0.07, 0),
                (D5, 1.15, 0.09, 0.3),
                (C5, 0.5, 0.1, 0),
                (A4, 3.2, 0.22, 1),
            ],
            2.2,
        ),
        (
            [
                (G4, 0.5, 0.06, 0),
                (A4, 0.5, 0.1, 0),
                (C5, 1.5, 0.14, 0.4),
                (A4, 0.5, 0.1, 0),
                (G4, 0.85, 0.12, 0),
                (A4, 3.6, 0.2, 1),
            ],
            0.6,
        ),
    ]
    P2 = [
        (
            [
                (A4, 0.45, 0.06, 0),
                (D5, 1.7, 0.2, 0.5),
                (F5, 0.9, 0.1, 0.2),
                (G5, 0.5, 0.1, 0),
                (A5, 3.9, 0.26, 1),
            ],
            1.5,
        ),
        (
            [
                (G5, 0.5, 0.08, 0),
                (F5, 0.8, 0.12, 0),
                (D5, 1.5, 0.16, 0.4),
                (C5, 0.5, 0.1, 0),
                (D5, 3.2, 0.2, 0.9),
            ],
            2.4,
        ),
        (
            [
                (F5, 0.6, 0.06, 0),
                (E5, 0.4, 0.08, 0),
                (D5, 1.1, 0.1, 0.2),
                (C5, 0.6, 0.12, 0),
                (A4, 1.0, 0.16, 0),
                (G4, 0.5, 0.1, 0),
                (A4, 4.6, 0.24, 1),
            ],
            0.8,
        ),
    ]
    for name, P in (('flute0', P1), ('flute1', P2)):
        y = np.zeros(secs(sum(sum(q[1] for q in ph) + gap + 0.5 for ph, gap in P)))
        at = 0
        for ph, gap in P:
            x = F.phrase(ph)
            y[secs(at) : secs(at) + len(x)] += x[: len(y) - secs(at)]
            at += len(x) / SR + gap
        r = reverb(y, room, 0.3, 0.8).mean(1)
        o.write(name, fade(r, 0.01, 1.2), q=4)

    # II. what the fire feeds: four layers on one length, each let in as it grows
    L = 24.0
    n = secs(L)
    T = np.arange(n) / SR

    def lay():
        return np.zeros((n, 2))

    b = lay()
    for m, v in ((26, 0.5), (38, 1.0), (33, 0.8), (45, 0.35)):
        for k in range(4):
            put(
                b,
                strings(
                    m if m > 30 else 38,
                    9.6,
                    3.0,
                    3.4,
                    v * (0.6 if m == 26 else 1),
                    warm=520 if m < 40 else 900,
                ),
                k * 6 + (m % 5) * 0.5,
            )
    b += (
        np.sin(2 * np.pi * 36.708 * np.round(L * 36.708) / (L * 36.708) * T)
        * (0.5 + 0.5 * np.sin(2 * np.pi * T / 12))
    )[:, None] * 0.8
    o.write('dread0', b, -23, is_loop=True)
    b = lay()
    for at, m, v in (
        (0, 50, 1),
        (3, 51, 0.8),
        (6, 57, 0.5),
        (9, 56, 0.9),
        (12, 50, 1),
        (14, 51, 0.9),
        (17, 56, 0.8),
        (20, 51, 0.6),
    ):
        put(b, strings(m, 8.4, 3.4, 3.6, v, warm=1500), at)
        n2 = secs(8)
        put(b, pan(clar.play(m, n2) * env(n2, 3, 4), g.uniform(-0.6, 0.6)) * 0.35 * v, at + 1)
    for at in (5, 16.5):
        n2 = secs(5)
        put(
            b,
            pan(
                lp(horn.play(51, n2, bend=-0.6 * smooth(np.arange(n2) / SR / 4)), 900)
                * env(n2, 2.4, 2.4),
                0.3,
            )
            * 0.7,
            at,
        )
    b2 = lay()
    put(b2, reverb(b, hall, 0.35, 0.8), 0)
    o.write('dread1', b2, -25, is_loop=True)
    b = lay()
    for j in range(15):
        m = g.choice([74, 75, 80, 81, 86, 87])
        d = g.uniform(3.5, 6.5)
        n2 = secs(d)
        t2 = np.arange(n2) / SR
        bend = g.uniform(-1.6, 1.6) * smooth(t2 / d) + 0.1 * np.sin(2 * np.pi * 5.6 * t2)
        trem = 0.62 + 0.38 * np.sign(
            np.sin(2 * np.pi * np.cumsum(9.5 + 1.5 * np.sin(t2 * 2 + j)) / SR)
        )
        trem = lp(trem, 28)
        s = violin.play(m, n2, bend) if g.random() < 0.6 else viola.play(m, n2, bend)
        put(
            b,
            pan(lp(s, 5200) * env(n2, d * 0.55, d * 0.35, 2) * trem, g.uniform(-1, 1))
            * g.uniform(0.4, 1),
            j * L / 15 + g.random(),
        )
    b2 = lay()
    put(b2, reverb(b, hall, 0.45, 0.6), 0)
    o.write('dread2', b2, -26, is_loop=True)

    def drum(v, f=58):
        n2 = secs(1.5)
        t2 = np.arange(n2) / SR
        f1 = f * (1 + 0.55 * np.exp(-t2 / 0.035))
        ph = 2 * np.pi * np.cumsum(f1) / SR
        y = (
            np.sin(ph) * np.exp(-t2 / 0.34)
            + 0.42 * np.sin(ph * 1.593) * np.exp(-t2 / 0.16)
            + 0.2 * np.sin(ph * 2.296) * np.exp(-t2 / 0.09)
        )
        y += lp(pink(n2, int(g.integers(1e6))), 900) * np.exp(-t2 / 0.02) * 0.35
        return fade(y, 0.001, 0.3) * v

    b = lay()
    beat = L / 20
    for k in range(20):
        put(b, pan(drum(1.0 if k % 4 == 0 else 0.62, 56), -0.1), k * beat + g.uniform(0, 0.012))
        put(b, pan(drum(0.42, 60), 0.1), k * beat + 0.27)
        if k % 8 in (5, 7):
            [
                put(b, pan(drum(0.3 + 0.1 * q, 66), 0.3), k * beat + 0.27 + 0.15 * (q + 1))
                for q in range(3)
            ]
    b2 = lay()
    put(b2, reverb(b, room, 0.3, 1), 0)
    o.write('drum', b2, -20, is_loop=True, q=6)
    for j, (m, v) in enumerate(((38, 0.8), (39, 0.9), (44, 1.0))):
        d = 4.2
        n2 = secs(d)
        t2 = np.arange(n2) / SR
        e = smooth(t2 / 2.9) ** 2 * np.clip((d - t2) / 1.2, 0, 1)
        y = (
            sum(
                pan(lp(cello.play(m + q, n2, bend=2.4 * smooth(t2 / 3)), 700 + 500 * j), p)
                for q, p in ((0, -0.4), (7, 0.4), (1, 0.1))
            )
            * e[:, None]
        )
        i = secs(2.9)
        d1 = pan(drum(1.6, 52), 0)
        y[i : i + len(d1)] += d1[: len(y) - i]
        o.write(f'swell{j}', fade(reverb(y, hall, 0.4, 0.9), 0.01, 2.6))

    # III. stillness: three layers that come as you stop moving
    L = 32.0
    n = secs(L)
    T = np.arange(n) / SR
    b = lay()
    for k in range(4):
        for m, v in ((38, 1.0), (45, 0.8), (50, 0.35)):
            put(b, strings(m, 13, 4.4, 5, v, warm=700), k * 8 + (m - 38) * 0.12)
    b2 = lay()
    put(b2, reverb(b, hall, 0.5, 0.6), 0)
    o.write('still0', b2, -28, is_loop=True)
    b = lay()
    for at, m, v in (
        (0, 62, 1),
        (2, 69, 0.8),
        (8, 57, 0.9),
        (10, 64, 0.8),
        (16, 62, 1),
        (18, 69, 0.7),
        (24, 57, 0.9),
        (25, 66, 0.55),
    ):
        put(b, strings(m, 12, 4.6, 5.4, v * 0.8, warm=2000), at)
        n2 = secs(9)
        put(
            b,
            pan(
                lp((flute if m > 66 else low_fl).play(m, n2), 1800) * env(n2, 3.6, 4.4),
                g.uniform(-0.5, 0.5),
            )
            * 0.42
            * v,
            at + 1.5,
        )
    b2 = lay()
    put(b2, reverb(b, hall, 0.6, 0.5), 0)
    o.write('still1', b2, -29, is_loop=True)
    b = lay()
    for at, m in ((0, 88), (5, 93), (11, 90), (16, 86), (21, 93), (26, 88)):
        n2 = secs(10)
        put(
            b,
            pan(
                lp(
                    violin.play(m, n2, bend=0.06 * np.sin(2 * np.pi * 0.3 * np.arange(n2) / SR)),
                    6500,
                )
                * env(n2, 4.6, 5),
                g.uniform(-0.8, 0.8),
            )
            * 0.34,
            at,
        )
    for at in np.sort(g.uniform(0, L, 17)):
        put(
            b,
            pluck(
                int(g.choice([69, 74, 76, 81, 86, 88, 93])),
                g.uniform(0.25, 0.7),
                3.6,
                g.uniform(-0.9, 0.9),
            )
            * 0.8,
            at,
        )
    b2 = lay()
    put(b2, reverb(b, hall, 0.8, 0.5), 0)
    o.write('still2', b2, -32, is_loop=True)

    # each truth, as it is seen: one low string and one breath
    for name, lows, tops in (
        ('truth0', (38, 45), (65, 69)),
        ('truth1', (38, 44), (63, 62)),
        ('truth2', (38, 45), (64, 69)),
        ('truth3', (38, 45, 50), (66, 69)),
    ):
        y = np.zeros((secs(8.5), 2))
        [put(y, pluck(m, 1.1, 6.5, -0.1 + 0.1 * k), 0.05 * k, False) for k, m in enumerate(lows)]
        [put(y, strings(m, 7.6, 2.0, 4.0, 0.5, warm=1100), 0.1, False) for m in lows]
        n2 = secs(5.5)
        [
            put(
                y,
                pan(lp(low_fl.play(m, n2), 1900) * env(n2, 1.5, 3), 0.2 * (k - 0.5)) * 0.3,
                0.35 + 1.1 * k,
                False,
            )
            for k, m in enumerate(tops)
        ]
        o.write(name, fade(reverb(y, hall, 0.5, 0.7), 0.002, 3))

    # IV. one chord for each breath in, one falling line for each breath out
    C = [
        [38, 45, 50, 57, 64],
        [35, 47, 50, 57, 62],
        [43, 50, 59, 62, 69],
        [42, 50, 57, 62, 64],
        [40, 47, 55, 62, 66],
        [43, 50, 59, 66, 69],
        [45, 52, 57, 62, 64],
        [38, 45, 54, 57, 62, 66, 69, 76],
    ]
    R = [
        [69, 64, 62, 57, 50],
        [74, 69, 66, 62, 57, 59],
        [74, 71, 69, 62, 59, 55],
        [78, 76, 69, 66, 62, 57],
        [79, 76, 71, 67, 64, 59],
        [81, 78, 74, 71, 67, 62, 59],
        [81, 76, 74, 73, 69, 64, 57],
        [86, 81, 78, 76, 74, 69, 66, 62, 57, 50],
    ]
    for i, ch in enumerate(C):
        d = 13.0
        y = np.zeros((secs(d), 2))
        w = i / 7
        for k, m in enumerate(ch):
            if i == 6 and m == 62:
                put(y, strings(62, 6.6, 2.4, 1.6, 0.7, warm=2200), k * 0.16, False)
                put(y, strings(61, 8, 1.6, 4.4, 0.7, warm=2200), 5.2, False)
            else:
                put(
                    y,
                    strings(
                        m,
                        d - 0.9,
                        2.3 + 0.2 * k,
                        5.2,
                        (0.95 if m < 50 else 0.8) * (1 + 0.15 * w),
                        warm=1300 + 1700 * w,
                    ),
                    k * 0.16,
                    False,
                )
        if i >= 3:
            n2 = secs(8)
            put(
                y,
                pan(
                    lp(flute.play(ch[-1] + 12 if ch[-1] < 70 else ch[-1], n2), 2600)
                    * env(n2, 3, 4),
                    -0.3,
                )
                * 0.14
                * w,
                1.2,
                False,
            )
        o.write(f'pad{i}', fade(reverb(y, hall, 0.42, 0.75), 0.01, 4), q=5)
        y = np.zeros((secs(9), 2))
        at = 0
        for k, m in enumerate(R[i]):
            v = 0.95 - 0.06 * k + (0.15 if k == 0 else 0)
            put(y, pluck(m, v, 5.4, 0.5 - k * 0.16), at, False)
            put(y, pluck(m - 12, v * 0.35, 5, 0.3), at + 0.012, False) if k in (
                0,
                len(R[i]) - 1,
            ) and m > 60 else None
            at += 0.27 + 0.045 * k + g.uniform(-0.012, 0.012)
        o.write(f'harp{i}', fade(reverb(y, hall, 0.4, 0.8), 0.001, 4), q=5)

    # the river at sunrise: the sunset's tune, turned to the major
    B4, Fs5, B5, D6 = 71, 78, 83, 86
    Q = [
        ([(A4, 2.0, 0.06, 0.6), (B4, 0.42, 0.1, 0), (D5, 3.1, 0.16, 1)], 1.2),
        (
            [
                (D5, 0.5, 0.06, 0),
                (Fs5, 0.75, 0.12, 0.1),
                (E5, 0.4, 0.08, 0),
                (D5, 1.0, 0.1, 0.3),
                (B4, 0.55, 0.1, 0),
                (A4, 2.9, 0.2, 1),
            ],
            1.3,
        ),
        ([(A4, 0.42, 0.06, 0), (D5, 0.8, 0.12, 0), (Fs5, 1.2, 0.14, 0.3), (A5, 3.7, 0.24, 1)], 0.9),
        (
            [
                (B5, 0.7, 0.1, 0),
                (A5, 1.0, 0.1, 0.2),
                (Fs5, 0.8, 0.12, 0),
                (E5, 0.7, 0.1, 0),
                (D5, 5.4, 0.2, 1),
            ],
            0.5,
        ),
    ]
    d = 48.0
    y = np.zeros(secs(d))
    at = 3.4
    starts = []
    for ph, gap in Q:
        x = F.phrase(ph, 0.7)
        starts.append(at)
        y[secs(at) : secs(at) + len(x)] += x
        at += len(x) / SR + gap
    o.write('song', fade(reverb(y, room, 0.28, 0.85).mean(1)[: secs(d)], 0.01, 2), q=4)
    y = np.zeros((secs(d + 2), 2))
    E = starts + [at + 1.5]
    prog = [
        ([38, 45, 54, 57, 62, 69], 0, E[1] + 0.6),
        ([35, 47, 54, 57, 62, 66], E[1] - 0.4, E[2] + 0.4),
        ([43, 50, 59, 62, 69, 74], E[2] - 0.6, E[2] + 4.2),
        ([45, 52, 57, 61, 64, 73], E[2] + 3.4, E[3] + 1.6),
        ([38, 45, 54, 57, 62, 66, 69, 76, 81], E[3] + 0.9, d),
    ]
    for ch, a, b in prog:
        for k, m in enumerate(ch):
            put(
                y,
                strings(m, b - a + 2.4, 2.2 + 0.15 * k, 3.6, 0.8 if m > 49 else 1.0, warm=2600),
                a + k * 0.1,
                False,
            )
        up = sorted({m + 12 for m in ch if m > 44} | {m for m in ch})
        [
            put(
                y,
                pluck(m, 0.62 - 0.02 * k, 5.2, -0.6 + 1.2 * k / len(up)) * 0.9,
                a + 0.5 + k * 0.19,
                False,
            )
            for k, m in enumerate(up[:9])
        ]
    [
        put(y, pluck(m, 0.4, 4, 0.3 - 0.1 * k) * 0.8, E[3] + 6.2 + k * 0.42, False)
        for k, m in enumerate((93, 90, 88, 86, 81, 78, 74))
    ]
    o.write('dawnsong', fade(reverb(y, hall, 0.4, 0.8)[: secs(d + 3)], 0.01, 5), q=4)
    o.save(f'{out}/snd.json')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
