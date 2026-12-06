#!/usr/bin/env python3
"""Reads a performance trace recorded in the workshop (sidebar > Record > Download: portals-trace-*.json[.gz]) and
prints the summary, per-room and per-step stats and the spikes (with where you were and what happened that frame),
and plots frame time over time coloured by room, plus a top-down map of x/z coloured by frame time.

  PYTHONPATH=pylib python3 tools/trace.py <trace.json[.gz]> [out.png]

Spikes: frames over 2.5x the median and over 25 ms. Pauses (tab hidden, gaps of 1 s or more) are left out of the stats
and drawn grey; frames with the cursor free still count (the game draws on), flagged `unlocked`.
"""
import gzip, json, sys, os
from collections import defaultdict


def load(path):
    raw = open(path, 'rb').read()
    if raw[:2] == b'\x1f\x8b':
        raw = gzip.decompress(raw)
    return json.loads(raw)


def pct(xs, p):
    if not xs:
        return 0.0
    s = sorted(xs)
    return s[min(len(s) - 1, int(len(s) * p))]


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    tr = load(sys.argv[1])
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.splitext(sys.argv[1].replace('.gz', ''))[0] + '.png'
    C, H = tr['columns'], tr['header']
    F = tr['flags']
    names = {v: k for k, v in F.items()}
    n = len(C['t'])
    rooms, steps = tr['rooms'], tr['steps']
    pause_bits = F['hidden']  # (unlocked frames still render: counted, only flagged)
    # a gap of a second or more is a pause (a breakpoint, a stall in another app), unless every frame is that slow
    shown = sorted(C['dt'][i] for i in range(n) if not (C['flags'][i] & pause_bits))
    gap = max(1000, 10 * shown[len(shown) // 2]) if shown else 1000
    play = [i for i in range(n) if not (C['flags'][i] & pause_bits) and C['dt'][i] < gap]
    dts = [C['dt'][i] for i in play]
    flagtext = lambda f: ' '.join(names[b] for b in sorted(names) if f & b)
    H = H or {}
    gpu = H.get('gpu') or {}
    print(f"Trace: {n} frames, {C['t'][-1] / 1000:.1f} s, {len(play)} frames in play")
    print(f"Device: {H.get('userAgent', '?')}")
    print(f"GPU: {' '.join(v for v in gpu.values() if v) or 'unknown'} ({H.get('renderer')}); window {(H.get('window') or {}).get('width')}x{(H.get('window') or {}).get('height')} @{H.get('devicePixelRatio')}; canvas {H.get('canvas')}; DPR in use {H.get('dpr')}; ~{H.get('refreshHz')} Hz; build {H.get('build')}")
    if H.get('settings'):
        print('Workshop settings:', H['settings'].splitlines()[0])
    if not dts:
        return
    total = sum(dts)
    med = pct(dts, 0.5)
    print(f"\nAverage {1000 * len(dts) / total:.1f} fps; median {med:.2f} ms; 1% low (p99) {pct(dts, 0.99):.1f} ms; 0.1% low {pct(dts, 0.999):.1f} ms; worst {max(dts):.1f} ms")
    print(f"Frames over 20 ms: {sum(d > 20 for d in dts)}; over 33 ms: {sum(d > 33.4 for d in dts)}; over 50 ms: {sum(d > 50 for d in dts)}")
    print('Resolution steps used:', sorted(set(C['q'])), '(0 = full)')

    def table(title, key, labels):
        g = defaultdict(list)
        for i in play:
            g[labels[key[i]] if key[i] < len(labels) else '?'].append(i)
        print(f"\n{title:<22} {'time s':>7} {'fps':>6} {'p50 ms':>7} {'p99 ms':>7} {'worst':>7} {'<50fps s':>9} {'draws':>6}")
        for k, idx in sorted(g.items(), key=lambda kv: -sum(C['dt'][i] for i in kv[1])):
            d = [C['dt'][i] for i in idx]
            s = sum(d)
            below = sum(x for x in d if x > 20)
            draws = sorted(C['draws'][i] for i in idx)[len(idx) // 2]
            print(f"{k:<22} {s / 1000:7.1f} {1000 * len(d) / s:6.1f} {pct(d, .5):7.2f} {pct(d, .99):7.1f} {max(d):7.1f} {below / 1000:9.2f} {draws:6d}")

    table('Room', C['room'], rooms)
    table('Story step', C['step'], steps)

    spikes = [i for i in play if C['dt'][i] > max(25, 2.5 * med)]
    print(f"\nSpikes (> max(25 ms, 2.5x median)): {len(spikes)}")
    for i in sorted(spikes, key=lambda i: -C['dt'][i])[:40]:
        print(f"  {C['dt'][i]:7.1f} ms at {C['t'][i] / 1000:8.2f} s  {rooms[C['room'][i]]:<10} {steps[C['step'][i]]:<16} "
              f"({C['x'][i] / 100:6.2f}, {C['y'][i] / 100:5.2f}, {C['z'][i] / 100:6.2f}) yaw {C['yaw'][i] / 10:6.1f} pitch {C['pitch'][i] / 10:5.1f} "
              f"draws {C['draws'][i]:4d} q{C['q'][i]} open {C['open'][i]}  {flagtext(C['flags'][i])}")
    # what tends to come with a spike: flags in the spike frame or the one before
    near = defaultdict(int)
    for i in spikes:
        f = C['flags'][i] | (C['flags'][i - 1] if i else 0)
        for b, k in names.items():
            if f & b:
                near[k] += 1
    if near:
        print('Flags at or just before spikes:', ', '.join(f'{k} {v}' for k, v in sorted(near.items(), key=lambda kv: -kv[1])))

    try:
        import matplotlib
        matplotlib.use('Agg')
        import matplotlib.pyplot as plt
    except ImportError:
        print('\n(no matplotlib: PYTHONPATH=pylib for the plot)')
        return
    fig = plt.figure(figsize=(14, 9), facecolor='#111')
    ax = fig.add_axes([0.06, 0.58, 0.9, 0.36], facecolor='#111')
    cmap = plt.get_cmap('tab10')
    ts = [t / 1000 for t in C['t']]
    for r, name in enumerate(rooms):
        idx = [i for i in play if C['room'][i] == r]
        ax.scatter([ts[i] for i in idx], [C['dt'][i] for i in idx], s=[3 if C['dt'][i] < 33 else 14 for i in idx], color=cmap(r % 10), label=name, linewidths=0)
    playset = set(play)
    paused = [i for i in range(n) if i not in playset]
    if paused:
        ax.scatter([ts[i] for i in paused], [min(C['dt'][i], 200) for i in paused], s=3, color='#555', label='paused', linewidths=0)
    top = max(50, min(200, max(dts) * 1.1))
    if pct(dts, 0.5) > 100:  # a very slow machine: a log scale, so the frames are on it at all
        top = max(dts) * 1.5
        ax.set_yscale('log')
        ax.set_ylim(5, top)
    else:
        ax.set_ylim(0, top)
    over = [i for i in play if C['dt'][i] > top]
    if over:  # off the scale: a mark at the top
        ax.scatter([ts[i] for i in over], [top * 0.98] * len(over), marker='^', s=18, color='#f0846f', linewidths=0)
    for i in spikes:
        if C['flags'][i]:
            ax.annotate(flagtext(C['flags'][i]), (ts[i], min(C['dt'][i], top * 0.98)), fontsize=6, color='#ccc', xytext=(2, 2), textcoords='offset points')
    for y, lab in ((1000 / 60, '60 fps'), (20, '50 fps'), (1000 / 30, '30 fps')):
        ax.axhline(y, color='#444', lw=0.8)
        ax.text(ts[-1], y, ' ' + lab, color='#888', fontsize=7, va='center')
    ax.set_xlabel('time (s)', color='#bbb')
    ax.set_ylabel('frame time (ms)', color='#bbb')
    ax.tick_params(colors='#999')
    ax.legend(loc='upper left', fontsize=8, facecolor='#222', labelcolor='#ddd', markerscale=3)
    ax.set_title(f"Frame times · avg {1000 * len(dts) / total:.1f} fps · p99 {pct(dts, .99):.1f} ms · {H.get('renderer')} · {' '.join(v for v in gpu.values() if v) or 'GPU ?'}", color='#ddd', fontsize=10)
    # top-down map, per room (x/z, metres), coloured by frame time
    rs = sorted(set(C['room'][i] for i in play))
    for k, r in enumerate(rs[:3]):
        bx = fig.add_axes([0.05 + k * 0.32, 0.06, 0.24, 0.42], facecolor='#111')
        idx = sorted((i for i in play if C['room'][i] == r), key=lambda i: C['dt'][i])
        sc = bx.scatter([C['x'][i] / 100 for i in idx], [C['z'][i] / 100 for i in idx], c=[min(C['dt'][i], 50) for i in idx], cmap='inferno', vmin=10, vmax=50, s=[4 if C['dt'][i] < 33 else 22 for i in idx], linewidths=0)
        bx.set_aspect('equal', 'datalim')
        bx.invert_yaxis()
        bx.set_title(f'{rooms[r]}: where (x, z), by frame time', color='#ddd', fontsize=9)
        bx.tick_params(colors='#999', labelsize=7)
        bx.set_xlabel('x (m)', color='#999', fontsize=8)
        bx.set_ylabel('z (m)', color='#999', fontsize=8)
        cb = fig.colorbar(sc, ax=bx, fraction=0.04)
        cb.ax.tick_params(colors='#999', labelsize=7)
        cb.set_label('ms', color='#999', fontsize=7)
    fig.savefig(out, dpi=110, facecolor=fig.get_facecolor())
    print('\nplot:', out)


if __name__ == '__main__':
    main()
