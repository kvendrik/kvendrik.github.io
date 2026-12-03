# Bakes the four carved-relief designs (ours, drawn from code; inspired by Maya and Mexica sculpture, copied from none).
#   python3 port/tools/carvings.py [sun|procession|fret|glyphs ...]
# Writes port/ws/assets/carvings/<name>_nor_gl.jpg and <name>_hac.jpg (R height, G ambient occlusion, B convexity),
# and previews to scratchpad/shots/carvings.
import json
import math
import os
import sys
import time

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from carvelib import SS, Canvas, LineRelief, Relief, Xf, bezier, circle_pts, ellipse_pts, quad, save_line_maps, save_maps, spline, weather, weather_lines  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "ws", "assets", "carvings")
PREV = os.path.join(HERE, "..", "..", "shots", "carvings")

# ================================================================ shared: invented glyphs
# A glyph is drawn into four masks: 'frame' (its cartouche, raised), 'sink' (cut inside the cartouche),
# 'up' (the sign itself, raised again), 'line' (incised detail). Local units: the glyph spans -0.5..0.5, y up.


def g_frame(M, xf, round_=0.18, inset=0.06):
    M["frame"].rrect(-0.5, -0.5, 0.5, 0.5, round_, xf=xf)
    M["sink"].rrect(-0.5 + inset, -0.5 + inset, 0.5 - inset, 0.5 - inset, round_ * 0.7, xf=xf)


def ring_xf(M, key, xf, c, r0, r1, n=40):
    o = [(c[0] + r1 * math.cos(math.tau * i / n), c[1] + r1 * math.sin(math.tau * i / n)) for i in range(n)]
    i_ = [(c[0] + r0 * math.cos(math.tau * i / n), c[1] + r0 * math.sin(math.tau * i / n)) for i in range(n)]
    M[key].poly(xf(o + [o[0], i_[0]] + i_[::-1] + [i_[0], o[0]]))


def disc(M, key, xf, c, r, n=32):
    M[key].poly(xf([(c[0] + r * math.cos(math.tau * i / n), c[1] + r * math.sin(math.tau * i / n)) for i in range(n)]))


def line(M, xf, pts, w, key="line", cap="round"):
    M[key].stroke(xf(pts), w * xf.s, cap=cap)


def sq_spiral(turns=2.5, size=0.8):
    pts = [(0.0, 0.0)]
    x = y = 0.0
    step = size / (2 * turns + 1)
    L = step
    dirs = [(1, 0), (0, -1), (-1, 0), (0, 1)]
    k = 0
    for i in range(int(turns * 4)):
        dx, dy = dirs[k % 4]
        x += dx * L
        y += dy * L
        pts.append((x, y))
        k += 1
        if i % 2 == 1:
            L += step
    return pts


def round_spiral(turns=1.75, r=0.36, n=60):
    return [(r * (i / n) * math.cos(-turns * math.tau * i / n), r * (i / n) * math.sin(-turns * math.tau * i / n)) for i in range(n + 1)]


GLYPHS = {}
# Each sign: a swollen body ('body': raised and rounded, an incised contour run just inside its edge), forms on it
# ('up': raised again) and incised detail ('line'). Drawn to fill -0.46..0.46.


def glyph(name):
    def deco(f):
        GLYPHS[name] = f
        return f

    return deco


def body_rr(M, xf, x0=-0.46, y0=-0.46, x1=0.46, y1=0.46, r=0.2):
    M["body"].rrect(x0, y0, x1, y1, r, xf=xf)


def body_disc(M, xf, c=(0, 0), r=0.46):
    disc(M, "body", xf, c, r, 48)


@glyph("spiral")
def _g_spiral(M, xf, rng):
    body_disc(M, xf)
    M["up"].stroke(xf(round_spiral(1.55 + rng.uniform(0, 0.3), 0.3)), 0.1 * xf.s)
    disc(M, "up", xf, (0.0, 0.0), 0.07)
    for a in (0.6, 1.6, 2.6, 3.6, 4.6, 5.6):
        disc(M, "line", xf, (0.39 * math.cos(a), 0.39 * math.sin(a)), 0.025)


@glyph("eye")
def _g_eye(M, xf, rng):
    body_rr(M, xf, r=0.22)
    # a squared eye with a scroll for a pupil, a brow over it
    M["up"].rrect(-0.3, -0.16, 0.3, 0.16, 0.12, xf=xf)
    M["line"].stroke(xf([(0.04 + p[0] * 0.5, p[1] * 0.5) for p in round_spiral(1.2, 0.26, 30)]), 0.035 * xf.s)
    M["up"].stroke(xf(bezier((-0.36, 0.26), (-0.12, 0.4), (0.14, 0.4), (0.36, 0.28), 12)), 0.09 * xf.s)
    line(M, xf, [(-0.3, -0.3), (0.3, -0.3)], 0.03)
    for x in (-0.2, 0.0, 0.2):
        disc(M, "line", xf, (x, -0.38), 0.025)


@glyph("cross")
def _g_cross(M, xf, rng):
    body_disc(M, xf)
    ring_xf(M, "line", xf, (0, 0), 0.33, 0.37)
    M["up"].stroke(xf([(-0.22, -0.22), (0.22, 0.22)]), 0.13 * xf.s, cap="square")
    M["up"].stroke(xf([(-0.22, 0.22), (0.22, -0.22)]), 0.13 * xf.s, cap="square")
    disc(M, "line", xf, (0, 0), 0.045)


@glyph("flower")
def _g_flower(M, xf, rng):
    body_disc(M, xf)
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        M["up"].poly(xf(ellipse_pts((0.2 * math.cos(a), 0.2 * math.sin(a)), 0.18, 0.11, a, 24)))
        line(M, xf, [(0.1 * math.cos(a), 0.1 * math.sin(a)), (0.32 * math.cos(a), 0.32 * math.sin(a))], 0.025)
    disc(M, "up", xf, (0, 0), 0.1)
    disc(M, "line", xf, (0, 0), 0.045)


@glyph("water")
def _g_water(M, xf, rng):
    body_rr(M, xf, r=0.16)
    for k in range(3):
        y = 0.24 - k * 0.22
        pts = [(x, y + 0.05 * math.sin(x * 14 + k)) for x in np.linspace(-0.36, 0.26, 14)]
        M["up"].stroke(xf(pts), 0.08 * xf.s)
        disc(M, "up", xf, (0.31, y), 0.07)
        disc(M, "line", xf, (0.31, y), 0.025)


@glyph("knife")
def _g_knife(M, xf, rng):
    pts = bezier((-0.46, 0), (-0.2, 0.38), (0.2, 0.38), (0.46, 0), 14) + bezier((0.46, 0), (0.2, -0.38), (-0.2, -0.38), (-0.46, 0), 14)[1:]
    M["body"].poly(xf(pts))
    line(M, xf, [(-0.32, 0), (0.32, 0)], 0.03)
    for x in (-0.18, 0.0, 0.18):
        line(M, xf, [(x, 0.06), (x + 0.05, 0.16)], 0.025)
        line(M, xf, [(x, -0.06), (x + 0.05, -0.16)], 0.025)
    disc(M, "up", xf, (-0.26, 0.0), 0.06)


@glyph("spots")
def _g_spots(M, xf, rng):
    body_rr(M, xf, r=0.24)
    for (x, y) in ((-0.18, 0.16), (0.19, 0.13), (0.0, -0.19)):
        ring_xf(M, "up", xf, (x, y), 0.07, 0.15)
        disc(M, "up", xf, (x, y), 0.04)


@glyph("fret")
def _g_fret(M, xf, rng):
    body_rr(M, xf, r=0.14)
    pts = [(-0.36, -0.36), (-0.36, -0.12), (-0.12, -0.12), (-0.12, 0.12), (0.1, 0.12)] + [(0.1 + x * 0.7, 0.12 + y * 0.7) for x, y in sq_spiral(1.5, 0.42)][1:]
    M["up"].stroke(xf(pts), 0.09 * xf.s, cap="square")


@glyph("shell")
def _g_shell(M, xf, rng):
    M["body"].poly(xf(ellipse_pts((0, 0.02), 0.46, 0.4, 0.0, 48)))
    M["up"].stroke(xf(round_spiral(1.5, 0.28)), 0.07 * xf.s)
    for k in range(5):
        line(M, xf, [(-0.3 + 0.12 * k, -0.28), (-0.27 + 0.12 * k, -0.4)], 0.03)


@glyph("house")
def _g_house(M, xf, rng):
    M["body"].poly(xf([(-0.44, -0.44), (0.44, -0.44), (0.44, 0.02), (0.3, 0.02), (0.3, 0.18), (0.14, 0.18), (0.14, 0.36), (-0.14, 0.36), (-0.14, 0.18), (-0.3, 0.18), (-0.3, 0.02), (-0.44, 0.02)]))
    M["line"].rrect(-0.11, -0.44, 0.11, -0.12, 0.05, xf=xf)
    line(M, xf, [(-0.34, -0.04), (0.34, -0.04)], 0.03)
    disc(M, "up", xf, (-0.28, -0.24), 0.06)
    disc(M, "up", xf, (0.28, -0.24), 0.06)


@glyph("head")
def _g_head(M, xf, rng):
    # a head in profile, facing left: a swelling brow with a curl on it, a squared eye, a nose that curls down, the
    # mouth with a fang at its corner, an ear flare with its spool at the back
    pts = spline([(0.42, 0.4), (0.0, 0.46), (-0.28, 0.36), (-0.4, 0.16), (-0.34, 0.06), (-0.46, -0.04), (-0.38, -0.14), (-0.4, -0.24), (-0.28, -0.3), (-0.26, -0.44), (0.42, -0.44)], 6)
    M["body"].poly(xf(pts))
    M["up"].rrect(-0.24, 0.02, -0.02, 0.2, 0.07, xf=xf)
    M["line"].stroke(xf([(-0.12 + p[0] * 0.3, 0.11 + p[1] * 0.3) for p in round_spiral(1.1, 0.25, 24)]), 0.03 * xf.s)
    M["up"].stroke(xf(bezier((-0.36, 0.3), (-0.2, 0.42), (0.0, 0.42), (0.12, 0.32), 10)), 0.07 * xf.s)
    M["line"].stroke(xf(bezier((-0.42, -0.02), (-0.32, -0.04), (-0.26, -0.1), (-0.3, -0.16), 8)), 0.03 * xf.s)
    line(M, xf, [(-0.36, -0.22), (-0.12, -0.22)], 0.03)
    M["up"].poly(xf([(-0.16, -0.22), (-0.08, -0.22), (-0.13, -0.34)]))
    ring_xf(M, "up", xf, (0.2, -0.02), 0.06, 0.15)
    disc(M, "line", xf, (0.2, -0.02), 0.03)
    M["up"].rrect(0.15, -0.42, 0.25, -0.18, 0.04, xf=xf)


@glyph("hand")
def _g_hand(M, xf, rng):
    M["body"].rrect(-0.34, -0.44, 0.18, 0.08, 0.12, xf=xf)
    for k in range(3):
        M["body"].rrect(-0.32 + k * 0.17, 0.0, -0.18 + k * 0.17, 0.42 - 0.05 * k, 0.06, xf=xf)
    M["body"].poly(xf(ellipse_pts((0.24, -0.08), 0.17, 0.08, 0.6, 20)))
    for k in range(3):
        line(M, xf, [(-0.25 + k * 0.17, 0.04), (-0.25 + k * 0.17, 0.2)], 0.025)
    ring_xf(M, "up", xf, (-0.08, -0.22), 0.05, 0.11)


@glyph("bundle")
def _g_bundle(M, xf, rng):
    for k in range(4):
        x = -0.27 + k * 0.18
        M["body"].rrect(x - 0.07, -0.44, x + 0.07, 0.28, 0.06, xf=xf)
        M["body"].poly(xf(ellipse_pts((x, 0.36), 0.06, 0.1, 0.3, 16)))
    M["up"].rrect(-0.42, -0.1, 0.42, 0.04, 0.04, xf=xf)
    line(M, xf, [(-0.36, -0.03), (0.36, -0.03)], 0.025)


@glyph("sky")
def _g_sky(M, xf, rng):
    body_rr(M, xf, r=0.18)
    M["up"].rrect(-0.38, 0.14, 0.38, 0.34, 0.05, xf=xf)
    for x in (-0.2, 0.0, 0.2):
        line(M, xf, [(x, 0.16), (x, 0.32)], 0.03)
    disc(M, "up", xf, (0, -0.14), 0.2)
    M["line"].stroke(xf(circle_pts((0, -0.14), 0.11, 24) + [circle_pts((0, -0.14), 0.11, 24)[0]]), 0.03 * xf.s)


@glyph("numeral")
def _g_numeral(M, xf, rng):
    body_rr(M, xf, r=0.2)
    dots = int(rng.integers(1, 4))
    bars = int(rng.integers(1, 3))
    for b in range(bars):
        y = -0.26 + b * 0.2
        M["up"].rrect(-0.36, y - 0.07, 0.36, y + 0.07, 0.06, xf=xf)
        line(M, xf, [(-0.26, y), (0.26, y)], 0.025)
    yd = -0.26 + bars * 0.2 + 0.06
    for d in range(dots):
        x = (d - (dots - 1) / 2) * 0.22
        disc(M, "up", xf, (x, yd + 0.02), 0.08)
        disc(M, "line", xf, (x, yd + 0.02), 0.03)


def draw_glyph(M, kind, xf, rng):
    GLYPHS[kind](M, xf, rng)


def contour(R, body, inset=4.0, width=2.2, depth=0.07):
    """The incised line a carver runs just inside the edge of every rounded form."""
    from carvelib import inside_distance

    a = body.arr()
    d = inside_distance(a, R.wrap, reach=inset + width * 2)
    t = np.clip(1 - np.abs(d - inset) / (width / 2), 0, 1)
    R.inc = np.maximum(R.inc, depth * t**0.85)



# ================================================================ C: the step-fret frieze (tiles across)
def design_fret(rng, mode="relief"):
    W, H = 1024, 256
    cv = Canvas(W, H, wrapx=True)
    R = Relief(cv)
    M = {k: cv.mask() for k in ("band", "rail", "chan", "beads", "fret", "fret_c", "line", "bead_line")}
    # rails top and bottom; between them the fret band, its field cut down
    top0, top1 = 14, 58
    u = (W / 4.0) / 12.0  # a cell: four repeats of 12 cells a tile, 7 cells high
    f0 = 66
    f1 = f0 + 7 * u
    bot0, bot1 = f1, f1 + 26
    M["band"].rect(-10, top0, W + 10, bot1)
    # the top rail carries a channel of beads (jade discs)
    M["chan"].rect(-10, top0 + 11, W + 10, top1 - 11)
    for i in range(16):
        x = (i + 0.5) * W / 16
        M["beads"].circle((x, (top0 + top1) / 2), 12.5)
        M["bead_line"].circle((x, (top0 + top1) / 2), 4.5)
        M["bead_line"].stroke([(x + W / 32, top0 + 13), (x + W / 32, top1 - 13)], 2.5)
    # the fret: a stepped arm let down from the top rail into a square spiral (xicalcoliuhqui), four to a tile;
    # a jade disc in the hollow under each arm's steps
    A = [(1, -1.6), (1, 1), (3, 1), (3, 3), (5, 3), (5, 6.6), (11, 6.6), (11, 0), (7, 0), (7, 4), (9, 4), (9, 2)]
    hollow = cv.mask()
    for k in range(4):
        ox = k * 12
        M["fret"].stroke([((x + 0.5 + ox) * u, f0 + (y + 0.5) * u) for x, y in A], u * 1.0, cap="square")
        M["fret_c"].stroke([((x + 0.5 + ox) * u, f0 + (y + 0.5) * u) for x, y in A], 7.5, cap="square")
        c = ((ox + 2.0) * u, f0 + 5.0 * u)
        hollow.circle(c, u * 1.15)
        M["bead_line"].circle(c, u * 0.35)
    if mode == "line":
        # one groove down the middle of the fret (about 12 mm wide, 7 deep), the jades as cut rings; no rails
        L = LineRelief(cv)
        L.groove(M["fret_c"], 0.7, 7.5)
        L.outline(M["beads"], 0.45, 6)
        L.outline(hollow, 0.55, 7)
        L.groove(M["bead_line"], 0.35, 4.5)
        weather_lines(L, rng, warp=1.4, warp_scale=40, broken=0.2, shallow=0.5, chips=30, chip_r=(3, 7))
        return L, dict(px_m=1.6 / W, unit_m=0.01, wrap=True)
    # carving: the band up, the field down; the rail channel; the fret up to the band's face
    R.raise_(M["band"], 0.55, bevel=5, shape="round")
    field = cv.mask()
    field.rect(-10, f0, W + 10, f1)
    R.cut(field, 0.5, bevel=4)
    R.raise_(M["fret"], 0.5, bevel=4.5, shape="round")
    R.raise_(hollow, 0.3, bevel=7, shape="dome")
    R.cut(M["chan"], 0.3, bevel=3)
    R.raise_(M["beads"], 0.3, bevel=5, shape="dome")
    R.incise(M["bead_line"], 0.08, 4)
    # incised line along the middle of each rail
    rl = cv.mask()
    rl.stroke([(-10, (bot0 + bot1) / 2 + 1), (W + 10, (bot0 + bot1) / 2 + 1)], 2.5)
    R.incise(rl, 0.06, 3)
    weather(R, rng, warp=1.6, warp_scale=40, wear=0.7, fillet=2.0, round_top=2.2, chips=34, chip_r=(5, 16), spalls=[(700, 150, 46, 0.25)], cracks=1, pits=0.8, peck=0.006, tilt=0.025)
    return R, dict(px_m=1.6 / W, depth_m=0.05, wrap=True)


# ================================================================ D: the glyph wall (a 4 x 4 atlas of blocks; tiles, and
# the material can deal the blocks out at random so no two stretches of wall read the same)
def affix(M, xf, kind, box, rng):
    """An affix sign in a box (local units): a swollen lozenge, its detail on it."""
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    w, h = x1 - x0, y1 - y0
    m = min(w, h)
    M["body"].rrect(x0, y0, x1, y1, m * 0.45, xf=xf)
    tall = h > w
    if kind == "dots":
        for i in range(3):
            t = (i + 0.5) / 3
            p = (cx, y0 + h * t) if tall else (x0 + w * t, cy)
            disc(M, "up", xf, p, m * 0.2)
            disc(M, "line", xf, p, m * 0.07)
    elif kind == "comb":
        for i in range(4):
            t = (i + 1) / 5
            if tall:
                line(M, xf, [(x0 + w * 0.22, y0 + h * t), (x1 - w * 0.22, y0 + h * t)], m * 0.1)
            else:
                line(M, xf, [(x0 + w * t, y0 + h * 0.22), (x0 + w * t, y1 - h * 0.22)], m * 0.1)
    elif kind == "bands":
        if tall:
            M["up"].rrect(cx - w * 0.16, y0 + h * 0.12, cx + w * 0.16, y1 - h * 0.12, w * 0.12, xf=xf)
        else:
            M["up"].rrect(x0 + w * 0.12, cy - h * 0.16, x1 - w * 0.12, cy + h * 0.16, h * 0.12, xf=xf)
        disc(M, "line", xf, (cx, cy), m * 0.12)
    elif kind == "scroll":
        r = m * 0.34
        M["up"].stroke(xf([(cx + p[0] * r / 0.36, cy + p[1] * r / 0.36) for p in round_spiral(1.3, 0.36, 30)]), m * 0.13 * xf.s)


def numeral_v(M, xf, box, rng):
    """A bar-and-dot coefficient standing up the left of a block."""
    x0, y0, x1, y1 = box
    bars = int(rng.integers(0, 3))
    dots = int(rng.integers(1, 4)) if bars < 2 else int(rng.integers(0, 3))
    w = x1 - x0
    for b in range(bars):
        bx = x0 + b * w * 0.36
        M["body"].rrect(bx, y0, bx + w * 0.3, y1, w * 0.13, xf=xf)
        line(M, xf, [(bx + w * 0.15, y0 + 0.08), (bx + w * 0.15, y1 - 0.08)], w * 0.05)
    dx = x0 + bars * w * 0.36 + w * 0.16
    for d in range(dots):
        y = (y0 + y1) / 2 + (d - (dots - 1) / 2) * (y1 - y0) / 3.0
        disc(M, "body", xf, (dx, y), w * 0.17)
        disc(M, "line", xf, (dx, y), w * 0.06)
    if dots == 1 or (dots == 2 and bars == 0):
        for y in ((y0 + y1) / 2 + 0.3, (y0 + y1) / 2 - 0.3):
            M["body"].poly(xf(ellipse_pts((dx, y), w * 0.1, 0.07, 0, 16)))


def glyph_block(M, xf, rng, kind):
    """One block: a low rounded plinth, its signs packed on it as a carver would, swollen to fill."""
    M["plinth"].rrect(-0.5, -0.5, 0.5, 0.5, 0.2, xf=xf)
    signs = [k for k in GLYPHS if k != "numeral"]
    main = signs[int(rng.integers(len(signs)))]
    afx = ["dots", "comb", "bands", "scroll"]
    pick = lambda: afx[int(rng.integers(4))]  # noqa: E731
    if kind == 0:  # coefficient + main sign
        numeral_v(M, xf, (-0.45, -0.42, -0.15, 0.42), rng)
        GLYPHS[main](M, xf.sub(0.15, 0.0, 0.66), rng)
    elif kind == 1:  # superfix + main
        affix(M, xf, pick(), (-0.42, 0.2, 0.42, 0.45), rng)
        GLYPHS[main](M, xf.sub(0.0, -0.13, 0.66), rng)
    elif kind == 2:  # prefix + main + postfix
        affix(M, xf, pick(), (-0.45, -0.3, -0.22, 0.42), rng)
        GLYPHS[main](M, xf.sub(0.1, 0.1, 0.6), rng)
        affix(M, xf, pick(), (-0.2, -0.45, 0.44, -0.24), rng)
    elif kind == 3:  # two signs side by side, an affix over both
        other = signs[int(rng.integers(len(signs)))]
        GLYPHS[main](M, xf.sub(-0.22, -0.08, 0.46), rng)
        GLYPHS[other](M, xf.sub(0.23, -0.08, 0.46), rng)
        affix(M, xf, pick(), (-0.44, 0.2, 0.44, 0.44), rng)
    else:  # a whole head sign with a superfix
        affix(M, xf, pick(), (-0.36, 0.24, 0.36, 0.45), rng)
        GLYPHS["head"](M, xf.sub(0.02, -0.1, 0.72), rng)


def design_glyphs(rng, mode="relief"):
    W = H = 1024
    cv = Canvas(W, H, wrapx=True, wrapy=True)
    R = Relief(cv)
    M = {k: cv.mask() for k in ("plinth", "body", "up", "line")}
    cell = W / 4
    grout = 22
    kinds = [0, 1, 2, 3, 4, 0, 1, 2, 3, 1, 0, 2, 4, 3, 1, 2]
    order = rng.permutation(16)
    for i in range(16):
        cx = (i % 4 + 0.5) * cell
        cy = (i // 4 + 0.5) * cell
        size = cell - grout
        # each block a little off square, as cut by hand
        xf = Xf(cx + rng.uniform(-2, 2), cy + rng.uniform(-2, 2), size * rng.uniform(0.97, 1.0), rot=rng.uniform(-0.012, 0.012))
        glyph_block(M, xf, rng, kinds[order[i]])
    if mode == "line":
        # each sign's outline and its inner lines cut into the face; no block, no plinth
        L = LineRelief(cv)
        L.outline(M["body"], 0.6, 8.5)
        L.outline(M["up"], 0.45, 6.5)
        L.groove(M["line"], 0.4, 5)
        yy, xx = np.mgrid[0 : H * SS, 0 : W * SS] / SS
        m = np.maximum(np.abs(((xx % cell) / cell) - 0.5), np.abs(((yy % cell) / cell) - 0.5)) * cell
        del yy, xx
        protect = (m > cell / 2 - 14).astype(np.float32)
        weather_lines(L, rng, warp=1.5, warp_scale=45, broken=0.2, shallow=0.5, chips=50, chip_r=(3, 8), protect=protect)
        return L, dict(px_m=1.2 / W, unit_m=0.01, wrap=True)
    R.raise_(M["plinth"], 0.2, bevel=9, shape="round")
    R.raise_(M["body"], 0.38, bevel=9, shape="pillow")
    R.raise_(M["up"], 0.16, bevel=4, shape="pillow")
    contour(R, M["body"], inset=4.5, width=2.4, depth=0.07)
    R.incise(M["line"], 0.14, 5)
    # the grout margin of every cell is kept clear of chips, so cells can be dealt out in any order
    yy, xx = np.mgrid[0 : H * SS, 0 : W * SS] / SS
    m = np.maximum(np.abs(((xx % cell) / cell) - 0.5), np.abs(((yy % cell) / cell) - 0.5)) * cell
    del yy, xx
    protect = (m > cell / 2 - grout / 2 - 14).astype(np.float32)
    weather(R, rng, warp=1.8, warp_scale=45, wear=0.75, fillet=2.2, round_top=2.6, chips=55, chip_r=(5, 15), spalls=[], cracks=0, pits=0.9, peck=0.005, tilt=0.03, protect=protect)
    # the grout itself level where cells meet (any noise there would show as a seam once they are dealt out)
    e = np.clip((m - (cell / 2 - 7)) / 4, 0, 1).astype(np.float32)
    lvl = float(np.median(R.h[e > 0.99]))
    R.h = R.h * (1 - e) + lvl * e
    return R, dict(px_m=1.2 / W, depth_m=0.035, wrap=True)

# ================================================================ A: the sun disc (a feature wall's centrepiece)
def polar(c, r, a):
    return (c[0] + r * math.cos(a), c[1] + r * math.sin(a))


def serpent_head(M, xf, rng):
    """A fire serpent's head in profile, facing +x (local units ~ 1 = the band's width), jaw open, a fang, the snout
    curling up into a scroll, a big eye under a brow, a forked tongue out."""
    up = [(-0.9, 0.42), (-0.2, 0.5), (0.25, 0.46), (0.55, 0.58), (0.78, 0.8), (0.98, 0.76), (0.96, 0.52), (0.82, 0.36), (0.9, 0.18), (0.72, 0.08), (0.2, 0.1), (-0.9, 0.0)]
    M["body"].poly(xf(spline(up, 6, closed=True)))
    jaw = [(-0.9, -0.05), (0.15, 0.0), (0.62, -0.1), (0.78, -0.26), (0.6, -0.42), (0.1, -0.4), (-0.9, -0.45)]
    M["body"].poly(xf(spline(jaw, 6, closed=True)))
    M["up"].stroke(xf([(0.82 + p[0] * 0.5, 0.62 + p[1] * 0.5) for p in round_spiral(1.2, 0.26, 30)]), 0.06 * xf.s)
    ring_xf(M, "up", xf, (0.05, 0.3), 0.06, 0.15)
    disc(M, "line", xf, (0.05, 0.3), 0.04)
    M["up"].stroke(xf(bezier((-0.2, 0.42), (-0.05, 0.56), (0.25, 0.56), (0.4, 0.44), 10)), 0.07 * xf.s)
    M["up"].poly(xf([(0.55, 0.12), (0.66, 0.1), (0.62, -0.08)]))
    M["up"].poly(xf([(0.3, -0.02), (0.4, -0.02), (0.36, 0.14)]))
    for x in (-0.6, -0.35, -0.1, 0.15, 0.4):
        line(M, xf, [(x, -0.3), (x + 0.06, -0.12)], 0.035)
    line(M, xf, [(-0.85, 0.2), (0.6, 0.2)], 0.03)
    M["up"].stroke(xf([(0.7, -0.08), (1.05, -0.05), (1.2, 0.05)]), 0.08 * xf.s)
    M["up"].stroke(xf([(1.05, -0.05), (1.2, -0.16)]), 0.07 * xf.s)


def design_sun(rng, mode="relief"):
    W = H = 2048
    cv = Canvas(W, H)
    R = Relief(cv)
    c = (W / 2, H / 2)
    Rr = 985.0
    r = lambda f: f * Rr  # noqa: E731
    M = {k: cv.mask() for k in ("plinth", "rim_beads", "band_cut", "seg", "tuft", "ray_cut", "rays", "arches", "quin", "day_band", "frame", "sink", "body", "up", "line", "beads", "inner_cut", "face", "face_up", "face_cut", "tongue", "mouth")}
    M["plinth"].circle(c, Rr)
    # outer rim: a row of jade beads, an incised line either side
    for i in range(132):
        a = math.tau * i / 132
        M["rim_beads"].circle(polar(c, r(0.977), a), 12.5)
        M["line"].circle(polar(c, r(0.977), a), 3.5)
    for f in (0.954, 0.999):
        M["line"].ring(c, r(f) - 2, r(f) + 2)
    # the serpent band: two fire serpents, tails at the top round a date, heads meeting at the bottom
    M["band_cut"].ring(c, r(0.805), r(0.95))
    top, bot = -math.pi / 2, math.pi / 2
    gap_top = 0.11
    head = 0.27
    for side in (1, -1):
        a0 = top + side * gap_top
        a1 = bot - side * head - (0 if side == 1 else math.tau)
        n = 22
        for k in range(n):
            t0 = k / n
            t1 = (k + 0.82) / n
            aa = a0 + (a1 - a0) * t0
            ab = a0 + (a1 - a0) * t1
            # segments swell towards the head
            w = 0.6 + 0.4 * (k / n)
            rin, rout = r(0.875 - 0.05 * w), r(0.875 + 0.05 * w + 0.012)
            M["seg"].sector(c, rin, rout, min(aa, ab), max(aa, ab))
            am = (aa + ab) / 2
            M["line"].stroke([polar(c, rin + 8, am - 0.01 * side), polar(c, rout - 8, am + 0.01 * side)], 3)
            M["line"].circle(polar(c, (rin + rout) / 2, am + 0.012 * side), 7)
            # a flame tuft off each segment, curling back
            ta = aa + (ab - aa) * 0.95
            p0, p1 = polar(c, rout - 2, ta), polar(c, rout + 34, ta - 0.03 * side)
            M["tuft"].stroke([p0, polar(c, rout + 20, ta + 0.0), p1], 13, taper=(15, 4))
        # the head, turned to meet the other's
        ah = bot - side * (head - 0.02)
        ah = ah if side == 1 else ah - 0.0
        hx, hy = polar(c, r(0.868), ah)
        rot = ah + math.pi / 2
        xf = Xf(hx, hy, r(0.088), rot=rot, flipy=True, mirror=(side == -1))
        serpent_head(M, xf, rng)
    # the date at the top between the tails: a cartouche with a sign and dots
    xt, yt = polar(c, r(0.878), top)
    xf = Xf(xt, yt, r(0.115))
    M["frame"].rrect(-0.6, -0.5, 0.6, 0.5, 0.12, xf=xf)
    M["sink"].rrect(-0.52, -0.42, 0.52, 0.42, 0.1, xf=xf)
    GLYPHS["bundle"](M, xf.sub(-0.12, 0.0, 0.75), rng)
    for k in range(3):
        disc(M, "body", xf, (0.38, -0.25 + 0.25 * k), 0.08)
    # rays: four great and four lesser, with feathered arches and five-dot jades between
    M["ray_cut"].ring(c, r(0.625), r(0.795))
    for k in range(8):
        a = -math.pi / 2 + k * math.pi / 4
        big = k % 2 == 0
        hw = 0.135 if big else 0.085
        tip = r(0.79)
        base = r(0.625)
        M["rays"].poly([polar(c, base, a - hw), polar(c, tip, a), polar(c, base, a + hw)])
        M["line"].stroke([polar(c, base + 20, a), polar(c, tip - 40, a)], 4)
        for j in range(3 if big else 2):
            rr = base + 16 + j * 18
            w = hw * (1 - (rr - base) / (tip - base)) * 0.85
            M["line"].stroke([polar(c, rr, a - w), polar(c, rr + 12, a), polar(c, rr, a + w)], 3.5)
        # between this ray and the next
        a_next = a + math.pi / 4
        hw_next = 0.085 if big else 0.135
        lo, hi = a + hw + 0.03, a_next - hw_next - 0.03
        n_arch = 4
        for j in range(n_arch):
            aa = lo + (hi - lo) * (j + 0.5) / n_arch
            half = (hi - lo) / n_arch * 0.42
            M["arches"].poly([polar(c, r(0.735), aa - half), polar(c, r(0.79), aa), polar(c, r(0.735), aa + half)])
            M["line"].stroke([polar(c, r(0.745), aa - half * 0.5), polar(c, r(0.772), aa), polar(c, r(0.745), aa + half * 0.5)], 3)
        n_q = 2
        for j in range(n_q):
            aa = lo + (hi - lo) * (j + 0.5) / n_q
            q = Xf(*polar(c, r(0.675), aa), r(0.075), rot=aa + math.pi / 2)
            M["quin"].rrect(-0.5, -0.5, 0.5, 0.5, 0.15, xf=q)
            for dx, dy in ((-0.24, -0.24), (0.24, -0.24), (0, 0), (-0.24, 0.24), (0.24, 0.24)):
                disc(M, "line", q, (dx, dy), 0.09)
    # the day ring: twenty cartouches of invented signs, upright to the rim
    signs = [k for k in GLYPHS if k != "numeral"]
    order = list(rng.permutation(len(signs))) * 3
    for i in range(20):
        a = -math.pi / 2 + (i + 0.5) * math.tau / 20
        p = polar(c, r(0.533), a)
        xf = Xf(p[0], p[1], r(0.118), rot=a + math.pi / 2)
        M["frame"].rrect(-0.5, -0.5, 0.5, 0.5, 0.14, xf=xf)
        M["sink"].rrect(-0.43, -0.43, 0.43, 0.43, 0.1, xf=xf)
        GLYPHS[signs[order[i]]](M, xf.sub(0, 0, 0.8), rng)
        # a jade between each and the next
        disc(M, "beads", Xf(*polar(c, r(0.533), a + math.tau / 40), 1), (0, 0), 13)
    M["line"].ring(c, r(0.612) - 2.5, r(0.612) + 2.5)
    M["line"].ring(c, r(0.455) - 2.5, r(0.455) + 2.5)
    # the inner ring of beads
    for i in range(48):
        a = math.tau * (i + 0.5) / 48
        M["beads"].circle(polar(c, r(0.422), a), 13)
    # the centre: four great cartouches on the diagonals (the movement sign), talons holding hearts at the sides, a
    # diadem above, and the face
    M["inner_cut"].circle(c, r(0.398))
    for k, kind in enumerate(("spots", "water", "sky", "eye")):
        a = -3 * math.pi / 4 + k * math.pi / 2
        p = polar(c, r(0.29), a)
        xf = Xf(p[0], p[1], r(0.15), rot=0.0)
        M["frame"].rrect(-0.5, -0.5, 0.5, 0.5, 0.12, xf=xf)
        M["sink"].rrect(-0.42, -0.42, 0.42, 0.42, 0.1, xf=xf)
        GLYPHS[kind](M, xf.sub(0, 0, 0.78), rng)
    for side in (1, -1):
        # a talon of three hooked claws round a heart
        hx = c[0] + side * r(0.325)
        hy = c[1] + r(0.02)
        disc(M, "body", Xf(hx, hy, 1), (0, 0), r(0.052))
        M["line"].stroke([(hx - r(0.03), hy - r(0.01)), (hx + r(0.03), hy - r(0.01))], 4)
        M["line"].stroke([(hx, hy - r(0.035)), (hx, hy + r(0.02))], 4)
        for j in (-1, 0, 1):
            base = (hx - side * r(0.07), hy + j * r(0.045))
            pts = quad(base, (hx - side * r(0.02), hy + j * r(0.075)), (hx + side * r(0.01), hy + j * r(0.06) + r(0.012)), 12)
            M["up"].stroke(pts, r(0.024), taper=(r(0.03), r(0.008)))
        M["body"].rrect(min(hx - side * r(0.12), hx - side * r(0.07)), hy - r(0.075), max(hx - side * r(0.12), hx - side * r(0.07)), hy + r(0.075), r(0.02))
    # diadem above, a jade-tipped point
    M["body"].poly([(c[0] - r(0.05), c[1] - r(0.31)), (c[0], c[1] - r(0.39)), (c[0] + r(0.05), c[1] - r(0.31))])
    disc(M, "up", Xf(c[0], c[1] - r(0.335), 1), (0, 0), r(0.018))
    # below: three dots and a bar
    for j in (-1, 0, 1):
        disc(M, "body", Xf(c[0] + j * r(0.045), c[1] + r(0.37), 1), (0, 0), r(0.016))
    # the face
    fc = (c[0], c[1] - r(0.012))
    fxf = Xf(fc[0], fc[1], r(0.185), flipy=True)
    face = spline([(0, 1.12), (0.62, 1.0), (0.95, 0.55), (1.0, 0.0), (0.85, -0.6), (0.5, -0.98), (0, -1.08), (-0.5, -0.98), (-0.85, -0.6), (-1.0, 0.0), (-0.95, 0.55), (-0.62, 1.0)], 8, closed=True)
    M["face"].poly(fxf(face))
    # crown of feather lobes over the brow
    for j in range(9):
        a = math.pi * (0.1 + 0.8 * j / 8)
        M["face_up"].poly(fxf(ellipse_pts((1.18 * math.cos(a), 0.62 + 0.62 * math.sin(a)), 0.13, 0.2, a - math.pi / 2, 20)))
    # headband with jades
    M["face_up"].rrect(-0.9, 0.58, 0.9, 0.8, 0.08, xf=fxf)
    for x in (-0.6, -0.3, 0, 0.3, 0.6):
        disc(M, "line", fxf, (x, 0.69), 0.06)
    # brows, eyes, pupils
    for s in (1, -1):
        M["face_up"].stroke(fxf(bezier((s * 0.12, 0.38), (s * 0.3, 0.5), (s * 0.55, 0.5), (s * 0.7, 0.36), 10)), 0.09 * fxf.s)
        eye = bezier((s * 0.14, 0.18), (s * 0.3, 0.33), (s * 0.55, 0.32), (s * 0.68, 0.18), 10) + bezier((s * 0.68, 0.18), (s * 0.55, 0.06), (s * 0.3, 0.06), (s * 0.14, 0.18), 10)[1:]
        M["face_cut"].poly(fxf(eye))
        disc(M, "face_up", fxf, (s * 0.42, 0.19), 0.075)
        # ear spool and its pendant
        ring_xf(M, "face_up", fxf, (s * 1.16, 0.05), 0.09, 0.24)
        M["face_up"].rrect(s * 1.16 - 0.07, -0.5, s * 1.16 + 0.07, -0.2, 0.05, xf=fxf)
        disc(M, "face_up", fxf, (s * 1.16, -0.6), 0.1)
        # the fold from the nose to the mouth
        M["line"].stroke(fxf(bezier((s * 0.24, -0.06), (s * 0.4, -0.2), (s * 0.44, -0.36), (s * 0.4, -0.5), 10)), 0.03 * fxf.s)
    # nose
    M["face_up"].poly(fxf(spline([(0, 0.3), (0.12, -0.02), (0.22, -0.2), (0.12, -0.26), (0, -0.22), (-0.12, -0.26), (-0.22, -0.2), (-0.12, -0.02)], 6, closed=True)))
    for s in (1, -1):
        M["line"].stroke(fxf([(s * 0.15 + p[0] * 0.25, -0.18 + p[1] * 0.25) for p in round_spiral(1.0, 0.25, 20)]), 0.025 * fxf.s)
    # the open mouth, teeth, and the tongue: a flint blade
    M["mouth"].rrect(-0.34, -0.62, 0.34, -0.36, 0.08, xf=fxf)
    for x in (-0.2, -0.07, 0.07, 0.2):
        M["face_up"].rrect(x - 0.05, -0.46, x + 0.05, -0.37, 0.02, xf=fxf)
    blade = bezier((-0.2, -0.5), (-0.26, -0.9), (-0.14, -1.35), (0, -1.75), 14) + bezier((0, -1.75), (0.14, -1.35), (0.26, -0.9), (0.2, -0.5), 14)[1:]
    M["tongue"].poly(fxf(blade))
    line(M, fxf, [(0, -0.6), (0, -1.55)], 0.03)
    for y in (-0.8, -1.0, -1.2):
        line(M, fxf, [(-0.15, y), (0, y - 0.08), (0.15, y)], 0.025)

    if mode == "line":
        # the same drawing as lines cut into the wall: every form's outline, the rings, the inner detail
        L = LineRelief(cv)
        # seen from furthest off: the widest cuts (13 mm, 10 mm for the detail)
        L.outline(M["plinth"], 0.8, 14)
        for k in ("band_cut", "ray_cut", "inner_cut", "seg", "tuft", "rays", "arches", "quin", "frame", "body", "face", "tongue", "mouth"):
            L.outline(M[k], 0.7, 12)
        for k in ("rim_beads", "beads", "up", "face_up", "face_cut"):
            L.outline(M[k], 0.5, 9)
        L.groove(M["line"], 0.45, 6)
        weather_lines(L, rng, warp=2.2, warp_scale=70, broken=0.24, shallow=0.5, fade=[(1560, 1580, 430, 0.12), (380, 520, 300, 0.3), (1650, 420, 260, 0.45)], chips=90, chip_r=(3, 9))
        return L, dict(px_m=2.2 / W, unit_m=0.01, wrap=False)
    # carve, in order
    R.raise_(M["plinth"], 0.26, bevel=16, shape="round")
    R.raise_(M["rim_beads"], 0.07, bevel=6, shape="dome")
    R.cut(M["band_cut"], 0.15, bevel=5)
    R.raise_(M["seg"], 0.19, bevel=8, shape="pillow")
    R.raise_(M["tuft"], 0.13, bevel=5, shape="pillow")
    R.cut(M["ray_cut"], 0.13, bevel=5)
    R.raise_(M["rays"], 0.2, bevel=7, shape="round")
    R.raise_(M["arches"], 0.11, bevel=5, shape="round")
    R.raise_(M["quin"], 0.1, bevel=5, shape="round")
    R.cut(M["inner_cut"], 0.12, bevel=6)
    R.raise_(M["frame"], 0.09, bevel=5, shape="round")
    R.cut(M["sink"], 0.05, bevel=3)
    R.raise_(M["beads"], 0.07, bevel=6, shape="dome")
    R.raise_(M["body"], 0.13, bevel=7, shape="pillow")
    R.raise_(M["up"], 0.07, bevel=4, shape="pillow")
    contour(R, M["body"], inset=4.5, width=2.6, depth=0.05)
    R.raise_(M["face"], 0.36, bevel=80, shape="dome")
    R.raise_(M["face_up"], 0.08, bevel=6, shape="pillow")
    R.cut(M["face_cut"], 0.05, bevel=6)
    R.cut(M["mouth"], 0.2, bevel=5)
    R.raise_(M["tongue"], 0.3, bevel=26, shape="pillow")
    contour(R, M["face"], inset=6, width=3, depth=0.05)
    contour(R, M["tongue"], inset=5, width=2.6, depth=0.05)
    R.incise(M["line"], 0.07, 5)
    weather(R, rng, warp=2.6, warp_scale=70, wear=0.65, fillet=3.0, round_top=3.0, chips=90, chip_r=(6, 22), spalls=[(1520, 1560, 95, 0.12), (430, 560, 70, 0.1), (1720, 760, 55, 0.08)], cracks=2, pits=0.9, peck=0.005, tilt=0.03)
    # outside the disc it is the wall itself: level
    yy, xx = np.mgrid[0 : H * SS, 0 : W * SS] / SS
    rr = np.hypot(xx - c[0], yy - c[1])
    del yy, xx
    out = np.clip((rr - (Rr + 4)) / 10, 0, 1).astype(np.float32)
    R.h = R.h * (1 - out)
    return R, dict(px_m=2.2 / W, depth_m=0.07, wrap=False)


# ================================================================ B: the procession (a long low-relief register)
def leaf(xf, p0, p1, p2, w, n=24, base=0.25):
    """A tapered leaf/feather along a quadratic curve, widest a quarter of the way out."""
    c = quad(p0, p1, p2, n)
    L, R = [], []
    for i, (x, y) in enumerate(c):
        t = i / n
        j = min(i + 1, n)
        k = max(i - 1, 0)
        dx, dy = c[j][0] - c[k][0], c[j][1] - c[k][1]
        d = math.hypot(dx, dy) or 1
        nx, ny = -dy / d, dx / d
        ww = w * (math.sin(math.pi * min(1, t / (2 * base))) if t < base else (1 - (t - base) / (1 - base)) ** 0.8) + 0.4
        L.append((x + nx * ww / 2, y + ny * ww / 2))
        R.append((x - nx * ww / 2, y - ny * ww / 2))
    return xf(L + R[::-1]), c


def feather(M, key, xf, p0, p1, p2, w, rng):
    poly, c = leaf(xf, p0, p1, p2, w)
    M[key].poly(poly)
    M["line"].stroke(xf(c[2:-3]), 0.5 * xf.s)
    for i in range(3, len(c) - 4, 3):
        x, y = c[i]
        x2, y2 = c[i + 2]
        dx, dy = x2 - x, y2 - y
        d = math.hypot(dx, dy) or 1
        nx, ny = -dy / d, dx / d
        for s in (1, -1):
            M["line"].stroke(xf([(x + nx * 0.6 * s, y + ny * 0.6 * s), (x2 + nx * w * 0.38 * s, y2 + ny * w * 0.38 * s)]), 0.35 * xf.s)


def figure(M, xf, rng, var):
    """A lord kneeling in profile, facing left (-x), offering. Local units: ground at y 0, the head's crown ~y 106."""
    S = lambda pts, k="L2": M[k].poly(xf(spline(pts, 6, closed=True)))  # noqa: E731
    # far arm (behind the body), resting on the far thigh
    M["L1"].stroke(xf([(40, 68), (44, 52), (36, 40)]), 8 * xf.s, taper=(10 * xf.s, 7 * xf.s))
    # the far leg's shin, a little behind
    S([(10, 0), (60, 0), (70, 4), (66, 9), (14, 8)], "L1")
    # near shin and foot on the ground, thigh, torso
    S([(2, 0), (54, 0), (64, 2), (66, 8), (56, 13), (12, 14), (0, 8)])
    S([(0, 10), (8, 26), (32, 36), (54, 30), (58, 18), (44, 12), (12, 10)])
    S([(18, 30), (52, 30), (52, 46), (48, 64), (44, 74), (28, 76), (20, 70), (17, 50)])
    # head in profile: elongated brow, the nose high, full lips, a strong chin
    S([(36, 72), (42, 78), (46, 90), (44, 100), (36, 108), (26, 107), (19, 100), (16, 94), (11, 88), (14, 86), (15, 83), (13, 81), (16, 79), (17, 76), (24, 74), (27, 70)])
    # loincloth: a belt and the flap hanging over the thigh, a knotted end behind
    M["L3"].poly(xf(spline([(16, 28), (54, 29), (55, 38), (17, 38)], 4, closed=True)))
    M["L3"].poly(xf(spline([(13, 37), (25, 37), (24, 22), (18, 10), (11, 14), (13, 26)], 5, closed=True)))
    for y in (31, 35):
        M["line"].stroke(xf([(18, y), (53, y + 0.6)]), 0.6 * xf.s)
    for k in range(3):
        M["line"].stroke(xf([(15 + 3 * k, 33), (14 + 3 * k, 16)]), 0.5 * xf.s)
    M["L3"].poly(xf(ellipse_pts((57, 33), 6, 4, 0.5, 20)))
    # near arm reaching forward with the offering; a cuff at the wrist
    if var.get("arm", "offer") == "offer":
        M["L3"].stroke(xf([(30, 68), (14, 54), (-6, 60)]), 8.5 * xf.s, taper=(10 * xf.s, 7 * xf.s))
        M["L3"].poly(xf(spline([(-6, 56), (-15, 58), (-18, 63), (-12, 66), (-4, 64)], 5, closed=True)))
        M["up"].rrect(-4, 56.5, 1, 64.5, 1.5, xf=xf)
        M["line"].stroke(xf([(-2.5, 58), (-2.5, 63)]), 0.5 * xf.s)
        # the offering: a bowl of round things, or a bundle tied
        if var.get("gift") == "bowl":
            M["up"].poly(xf(spline([(-24, 66), (-6, 66), (-8, 72), (-15, 74), (-22, 72)], 5, closed=True)))
            for x in (-20, -15, -10):
                disc(M, "up", xf, (x, 68.5), 2.6)
        else:
            M["up"].rrect(-22, 62, -10, 78, 2.4, xf=xf)
            for y in (66, 70, 74):
                M["line"].stroke(xf([(-21, y), (-11, y)]), 0.5 * xf.s)
    else:  # the hand raised, open, at the chest
        M["L3"].stroke(xf([(30, 68), (20, 50), (10, 66)]), 8.5 * xf.s, taper=(10 * xf.s, 7 * xf.s))
        M["L3"].poly(xf(spline([(6, 64), (4, 74), (8, 78), (13, 74), (13, 66)], 5, closed=True)))
        for k in range(3):
            M["line"].stroke(xf([(6 + 2.2 * k, 70), (6.5 + 2.2 * k, 76)]), 0.45 * xf.s)
    # face: the eye, a brow line, lips, a curl at the nostril
    M["line"].poly(xf(ellipse_pts((22, 94), 3.0, 1.3, 0.12, 20)))
    M["line"].stroke(xf(quad((17, 97.5), (22, 99.5), (27, 97), 6)), 0.6 * xf.s)
    M["line"].stroke(xf([(13.5, 82.2), (18.5, 82.5)]), 0.55 * xf.s)
    M["line"].stroke(xf([(p[0] * 0.25 + 15.5, p[1] * 0.25 + 86.5) for p in round_spiral(1.0, 6, 14)]), 0.45 * xf.s)
    # ear spool, its counterweight bead below
    disc(M, "L3", xf, (34, 88), 5.2)
    disc(M, "line", xf, (34, 88), 2.4)
    M["up"].rrect(33, 78, 35.5, 83, 1, xf=xf)
    disc(M, "up", xf, (34.2, 77), 1.8)
    # bead collar round the neck and over the chest, a pendant hanging from it
    for k in range(9):
        t = k / 8
        x = 20 + 26 * t
        y = 70 - 7 * math.sin(math.pi * t) + 2 * t
        disc(M, "up", xf, (x, y), 2.5)
    M["up"].poly(xf(spline([(22, 60), (28, 60), (28, 54), (25, 51), (22, 54)], 5, closed=True)))
    M["line"].poly(xf(ellipse_pts((25, 56), 1.4, 1.8, 0, 14)))
    # anklet on the near shin, a sandal strap
    M["up"].rrect(46, 1, 50, 13, 1.2, xf=xf)
    # headdress: a band, a creature's head worn over the brow (a big eye, a snout curling up), tiers above, and the
    # plumes: long quetzal feathers sweeping up and back, shorter ones falling down the back
    M["L3"].poly(xf(spline([(18, 101), (30, 106), (46, 102), (46, 97), (30, 100), (19, 96)], 5, closed=True)))
    mask = [(12, 104), (16, 116), (28, 124), (44, 122), (50, 112), (46, 102), (30, 106), (18, 100)]
    M["L3"].poly(xf(spline(mask, 6, closed=True)))
    disc(M, "up", xf, (30, 114), 5.0)
    disc(M, "line", xf, (30, 114), 2.0)
    M["up"].stroke(xf(quad((24, 120), (32, 124), (40, 119), 8)), 2.2 * xf.s)
    M["up"].stroke(xf([(p[0] * 0.5 + 12, p[1] * 0.5 + 110) for p in round_spiral(1.2, 9, 18)]), 2.2 * xf.s)
    for k in range(4):
        M["up"].poly(xf([(14 + 4 * k, 104), (16 + 4 * k, 104), (15 + 4 * k, 100.5)]))
    tiers = var.get("tiers", 2)
    for t in range(tiers):
        y0 = 122 + t * 9
        M["L2"].poly(xf(spline([(24 + t * 3, y0), (48 - t * 2, y0 - 1), (50 - t * 2, y0 + 8), (26 + t * 3, y0 + 9)], 4, closed=True)))
        for x in range(28 + t * 3, 47 - t * 2, 5):
            disc(M, "line", xf, (x, y0 + 4.5), 1.1)
    fan = var.get("plumes", 6)
    root = (44, 122 + tiers * 9 - 3)
    for k in range(fan):
        a = math.radians(var.get("a0", 100) - k * var.get("da", 14))
        L = var.get("len", 62) * (0.9 + 0.2 * rng.random())
        tip = (root[0] + L * math.cos(a), root[1] + L * math.sin(a) * 0.82)
        ctrl = (root[0] + L * 0.55 * math.cos(a + 0.25), root[1] + L * 0.6 * math.sin(a + 0.25))
        droop = (tip[0] + 10, tip[1] - 14 - 10 * (k / fan))
        feather(M, "L1", xf, root, ctrl, droop, 7.5, rng)
    for k in range(4):
        a = math.radians(-20 - k * 16)
        L = 38
        p0 = (46, 108)
        feather(M, "L1", xf, p0, (p0[0] + 18 * math.cos(a + 0.3), p0[1] + 18 * math.sin(a + 0.3)), (p0[0] + L * math.cos(a), p0[1] + L * math.sin(a)), 6, rng)
    if var.get("cape"):
        # a cape of feathers over the far shoulder, its scalloped hem
        M["L1"].poly(xf(spline([(42, 76), (58, 70), (64, 48), (60, 34), (50, 44), (46, 62)], 6, closed=True)))
        for k in range(5):
            disc(M, "L1", xf, (60 - k * 2.4, 34 + k * 6), 4)
            M["line"].stroke(xf(quad((48, 72 - k * 7), (56, 68 - k * 7), (60, 60 - k * 7), 6)), 0.5 * xf.s)


def vessel(M, xf, rng):
    """A tripod bowl of offerings on slab feet, smoke curling up out of it. Local units as a figure's."""
    bowl = bezier((-30, 34), (-30, 18), (-18, 10), (0, 10), 12) + bezier((0, 10), (18, 10), (30, 18), (30, 34), 12)[1:]
    M["L2"].poly(xf(bowl))
    M["L3"].rrect(-33, 31, 33, 37, 2.8, xf=xf)
    for x in (-17, 17):
        M["L2"].poly(xf(spline([(x - 7, 13), (x + 7, 13), (x + 5, 0), (x - 5, 0)], 4, closed=True)))
        M["line"].stroke(xf([(x, 3), (x, 9)]), 0.6 * xf.s)
    for x in (-15, 0, 15):
        M["line"].poly(xf(ellipse_pts((x, 23), 4.5, 4.5, 0, 18)))
        disc(M, "up", xf, (x, 23), 1.6)
    for x in (-18, -7, 5, 16):
        disc(M, "up", xf, (x, 40), 4.6)
    # smoke: two scrolls rising, curling
    for k, x in enumerate((-9, 9)):
        pts = [(x + 4 * math.sin(t * 0.13 + 2 * k), 44 + t) for t in range(0, 44 + 10 * k, 4)]
        M["L1"].stroke(xf(pts), 3.4 * xf.s, taper=(4.6 * xf.s, 2.8 * xf.s))
        end = pts[-1]
        sp = round_spiral(1.3, 9, 18)
        M["L1"].stroke(xf([(end[0] + (p[0] if k else -p[0]) * 0.6, end[1] + p[1] * 0.6 + 5.4) for p in sp]), 2.8 * xf.s)


def design_procession(rng, mode="relief"):
    W, H = 2048, 1024
    cv = Canvas(W, H)
    R = Relief(cv)
    M = {k: cv.mask() for k in ("frame", "frame_in", "ground", "plinth", "body", "L1", "L2", "L3", "up", "line", "deco")}
    # frame: a raised border round the register, an incised line along it
    M["frame"].rect(20, 20, W - 20, H - 20)
    M["frame_in"].rect(62, 62, W - 62, H - 62)
    for (x0, y0, x1, y1) in ((40, 40, W - 40, H - 40),):
        M["deco"].stroke([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)], 3, cap="square")
    # the ground line: a band the figures kneel on, jades along it
    gy = 900
    M["ground"].rect(62, gy, W - 62, gy + 40)
    for i in range(30):
        x = 90 + i * (W - 180) / 29
        M["deco"].circle((x, gy + 20), 7)
    # glyph columns, two blocks wide, five high (the text: invented, but laid out as a Maya inscription is)
    bs = 150
    for row in range(5):
        for col in range(2):
            cx = 120 + bs / 2 + col * (bs + 14)
            cy = 92 + bs / 2 + row * (bs + 14)
            xf = Xf(cx, cy, bs * rng.uniform(0.97, 1.0), rot=rng.uniform(-0.015, 0.015))
            glyph_block(M, xf, rng, int(rng.integers(5)))
    # the offering vessel
    vessel(M, Xf(560, gy, 4.6), rng)
    # three lords, kneeling, facing it
    variants = [
        dict(gift="bowl", plumes=7, a0=92, da=12, len=56, tiers=2),
        dict(gift="bundle", plumes=6, a0=86, da=13, len=50, tiers=1, cape=True),
        dict(arm="raise", plumes=8, a0=96, da=11, len=58, tiers=2),
    ]
    sc = 4.5
    for i, x in enumerate((800, 1220, 1630)):
        xf = Xf(x, gy, sc + rng.uniform(-0.05, 0.05))
        figure(M, xf, rng, variants[i])
        # a caption before each face, two small blocks
        for k in range(2):
            cxf = Xf(x - sc * 26, gy - sc * (132 - k * 19), 80)
            glyph_block(M, cxf, rng, [1, 0, 2, 4][(i + k) % 4])
    if mode == "line":
        # the lords, the bowl and the text as lines cut into the wall; a ground line under them, no frame
        L = LineRelief(cv)
        for k in ("L1", "L2", "body"):
            L.outline(M[k], 0.6, 7.5)
        for k in ("L3", "up"):
            L.outline(M[k], 0.45, 6)
        L.groove(M["line"], 0.38, 4)
        ground = cv.mask()
        ground.stroke([(x, gy + 4 + 3 * math.sin(x / 97.0)) for x in range(380, 1990, 20)], 6)
        L.groove(ground, 0.55, 6)
        weather_lines(L, rng, warp=2.0, warp_scale=60, broken=0.25, shallow=0.55, fade=[(1900, 820, 280, 0.1), (1040, 140, 220, 0.3), (250, 720, 230, 0.35)], chips=60, chip_r=(3, 8))
        return L, dict(px_m=3.2 / W, unit_m=0.01, wrap=False)
    # carve: the frame up; everything else rises off the field (which is the wall's face)
    R.raise_(M["frame"], 0.45, bevel=7, shape="round")
    R.cut(M["frame_in"], 0.45, bevel=6)
    R.raise_(M["ground"], 0.3, bevel=6, shape="round")
    R.raise_(M["plinth"], 0.12, bevel=8, shape="round")
    R.raise_(M["body"], 0.32, bevel=8, shape="pillow")
    R.raise_(M["L1"], 0.34, bevel=9, shape="pillow")
    R.raise_(M["L2"], 0.36, bevel=13, shape="pillow")
    R.raise_(M["L3"], 0.2, bevel=8, shape="pillow")
    R.raise_(M["up"], 0.12, bevel=4, shape="pillow")
    for k, d in (("body", 0.05), ("L1", 0.05), ("L2", 0.06), ("L3", 0.05)):
        contour(R, M[k], inset=4, width=2.4, depth=d)
    R.incise(M["line"], 0.1, 4)
    R.incise(M["deco"], 0.1, 4)
    weather(R, rng, warp=2.2, warp_scale=60, wear=0.85, fillet=3.0, round_top=3.4, chips=45, chip_r=(6, 20), spalls=[(1930, 880, 120, 0.25), (1040, 130, 70, 0.12), (300, 700, 60, 0.1)], cracks=2, pits=1.0, peck=0.005, tilt=0.035)
    # the panel's outer edge meets the wall level
    yy, xx = np.mgrid[0 : H * SS, 0 : W * SS] / SS
    m = np.minimum(np.minimum(xx, W - xx), np.minimum(yy, H - yy))
    del yy, xx
    R.h = R.h * np.clip((m - 8) / 10, 0, 1).astype(np.float32)
    return R, dict(px_m=3.2 / W, depth_m=0.035, wrap=False)


DESIGNS = {"sun": design_sun, "procession": design_procession, "fret": design_fret, "glyphs": design_glyphs}


def main(names):
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(PREV, exist_ok=True)
    meta_path = os.path.join(OUT, "carvings.json")
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    for name in names:
        t = time.time()
        rng = np.random.default_rng(abs(hash(name)) % 2**31 if False else sum(map(ord, name)) * 7919)
        design, _, mode = name.partition("_")
        if mode == "line":
            R, info = DESIGNS[design](rng, "line")
            res = save_line_maps(name, R.h, info["unit_m"], info["px_m"], OUT, PREV, wrap=info["wrap"])
            info["depth_m"] = res["depth_m"]
        else:
            R, info = DESIGNS[design](rng)
            res = save_maps(name, R.h, info["depth_m"], info["px_m"], OUT, PREV, wrap=info["wrap"])
        meta[name] = {"px_m": info["px_m"], "depth_m": info["depth_m"], "size": [R.cv.W, R.cv.H], "metres": [round(R.cv.W * info["px_m"], 4), round(R.cv.H * info["px_m"], 4)], "base": res["base"]}
        print(f"{name}: {time.time() - t:.1f} s", res)
    json.dump(meta, open(meta_path, "w"), indent=1)


if __name__ == "__main__":
    main(sys.argv[1:] or [n for d in DESIGNS for n in (d, d + "_line")])
