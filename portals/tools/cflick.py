"""Frame-by-frame checks for tools/cplay.js's runs.
  python3 tools/cflick.py cross <dir>   the walk through the top door: each frame's brightness and change from the last,
                                        with the game's state; frames whose change stands out from their neighbours'
  python3 tools/cflick.py still <dir>   the still view's 30 frames: how much each pixel changes when nothing moves
                                        (a heat map, still-flicker.png, and the worst spots)
  python3 tools/cflick.py seq <dir>     (QA) tools/qaplay.js's playthrough: every frame's brightness and change, stand-out
                                        frames, black/blank frames, look and position jumps from the state log, and the
                                        story's timeline (phases, gestures, hints, portal states, sounds, events) merged;
                                        writes <dir>/report.txt and <dir>/metrics.json
"""
import json, math, os, sys
import numpy as np
from PIL import Image

def load(p):
    a = np.asarray(Image.open(p).convert('RGB'), dtype=np.float32) / 255.0
    return a

def luma(a):
    return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722

def cross(d):
    log = {}
    if os.path.exists(os.path.join(d, 'cross.json')):
        for row in json.load(open(os.path.join(d, 'cross.json'))):
            log[row['f']] = row
    files = sorted(f for f in os.listdir(d) if f.startswith('x') and f.endswith('.png'))
    prev = None
    rows = []
    for f in files:
        i = int(f[1:4])
        a = luma(load(os.path.join(d, f)))
        h, w = a.shape
        mean = float(a.mean())
        centre = float(a[h // 4: 3 * h // 4, w // 4: 3 * w // 4].mean())
        black = float((a < 0.02).mean())
        diff = float(np.abs(a - prev).mean()) if prev is not None else 0.0
        rows.append((i, mean, centre, black, diff))
        prev = a
    diffs = np.array([r[4] for r in rows])
    print('frame  mean   centre  black%  change  | z       phase     views')
    flagged = []
    for k, (i, mean, centre, black, diff) in enumerate(rows):
        nb = [diffs[j] for j in range(max(1, k - 3), min(len(rows), k + 4)) if j != k]
        base = float(np.median(nb)) if nb else 0
        spike = k > 1 and diff > max(2.5 * base, base + 0.012)
        r = log.get(i, {})
        z = r.get('feet', [0, 0, 0])[2]
        mark = '  <<' if spike else ''
        if spike:
            flagged.append(i)
        print(f'{i:4d}  {mean:.4f} {centre:.4f}  {black*100:5.1f}  {diff:.4f}  | {z:7.3f} {str(r.get("phase")):9s} {",".join(r.get("views") or [])}{mark}')
    print('stand-out frames:', flagged or 'none')

def still(d):
    files = sorted(f for f in os.listdir(d) if f.startswith('s') and f.endswith('.png') and f[1:3].isdigit())
    stack = np.stack([luma(load(os.path.join(d, f))) for f in files])
    # frame-to-frame change per pixel (what reads as flicker), averaged over the run
    flick = np.abs(np.diff(stack, axis=0)).mean(axis=0)
    print(f'{len(files)} frames; mean change per pixel per frame {flick.mean():.5f}; 99th pct {np.percentile(flick, 99):.4f}; max {flick.max():.4f}')
    h, w = flick.shape
    cell = 40
    worst = []
    for y in range(0, h - cell + 1, cell):
        for x in range(0, w - cell + 1, cell):
            worst.append((float(flick[y:y + cell, x:x + cell].mean()), x, y))
    worst.sort(reverse=True)
    print('worst 40-px cells (change, x, y):', [(round(v, 4), x, y) for v, x, y in worst[:8]])
    heat = np.clip(flick / max(1e-6, np.percentile(flick, 99.5)), 0, 1)
    base = load(os.path.join(d, files[0])) * 0.45
    out = base.copy()
    out[..., 0] = np.clip(base[..., 0] + heat, 0, 1)
    Image.fromarray((out * 255).astype(np.uint8)).save(os.path.join(d, 'still-flicker.png'))
    print('heat map:', os.path.join(d, 'still-flicker.png'))

def seq(d):
    # QA: the playthrough (tools/qaplay.js): <dir>/NNNNN.jpg, log.jsonl, events.jsonl
    log = [json.loads(l) for l in open(os.path.join(d, 'log.jsonl')) if l.strip()]
    ev = [json.loads(l) for l in open(os.path.join(d, 'events.jsonl')) if l.strip()] if os.path.exists(os.path.join(d, 'events.jsonl')) else []
    out = []
    P = out.append
    prev = None
    rows = []
    for r in log:
        f = os.path.join(d, '%05d.jpg' % r['n'])
        if not r.get('shot') or not os.path.exists(f):
            continue
        im = Image.open(f).convert('RGB')
        im = im.resize((im.width // 2, im.height // 2))
        a = luma(np.asarray(im, dtype=np.float32) / 255.0)
        mean = float(a.mean()); black = float((a < 0.02).mean()); white = float((a > 0.97).mean())
        diff = float(np.abs(a - prev).mean()) if prev is not None and prev.shape == a.shape else 0.0
        rows.append(dict(n=r['n'], seg=r['seg'], label=r['label'], mean=mean, black=black, white=white, diff=diff))
        prev = a
    diffs = np.array([x['diff'] for x in rows]) if rows else np.zeros(0)
    P('== image metrics (half size): stand-out change, dark, blown')
    for k, x in enumerate(rows):
        nb = [diffs[j] for j in range(max(1, k - 4), min(len(rows), k + 5)) if j != k]
        base = float(np.median(nb)) if nb else 0
        x['spike'] = bool(k > 1 and x['diff'] > max(2.5 * base, base + 0.01))
        means = [rows[j]['mean'] for j in range(max(0, k - 4), min(len(rows), k + 5)) if j != k]
        x['exposure'] = bool(means and abs(x['mean'] - float(np.median(means))) > max(0.03, 0.25 * float(np.median(means))))
        if x['spike'] or x['exposure'] or x['black'] > 0.6 or x['white'] > 0.05:
            P('  %05d %-8s %-34s mean %.3f diff %.4f (nb %.4f) black %.2f white %.3f %s%s' % (x['n'], x['seg'], x['label'][:34], x['mean'], x['diff'], base, x['black'], x['white'], 'SPIKE ' if x['spike'] else '', 'EXPOSURE' if x['exposure'] else ''))
    # the look and the body, from the state log: a step much bigger than its neighbours' (a pop)
    P('== look/position jumps (state log)')
    def ang(a, b):
        return math.atan2(math.sin(a - b), math.cos(a - b))
    for k in range(2, len(log) - 1):
        a, b, c = log[k - 1], log[k], log[k + 1]
        if None in (a.get('yaw'), b.get('yaw'), c.get('yaw')):
            continue
        for key in ('yaw', 'pitch', 'cpo'):
            if b.get(key) is None or a.get(key) is None or c.get(key) is None:
                continue
            s1, s2 = ang(b[key], a[key]), ang(c[key], b[key])
            if abs(s1) > 0.004 and abs(s1) > 4 * max(abs(s2), 0.0015):
                P('  %05d %-8s %-30s %s step %.4f rad, next %.4f' % (b['n'], b['seg'], b['label'][:30], key, s1, s2))
        if a.get('feet') and b.get('feet'):
            dd = math.dist(a['feet'], b['feet'])
            if dd > 0.25:
                P('  %05d %-8s %-30s feet jump %.2f m %s -> %s' % (b['n'], b['seg'], b['label'][:30], dd, a['feet'], b['feet']))
    P('== timeline (changes)')
    keys = [('intro', lambda r: r.get('intro') and r['intro'][0]), ('story', lambda r: r.get('story')), ('hands', lambda r: r.get('hands') and r['hands'][0]),
            ('busy', lambda r: r.get('busy')), ('marv', lambda r: r.get('marv')), ('hint', lambda r: r.get('hint') and (r['hint'][0], r['hint'][1])),
            ('bars', lambda r: r.get('bars')), ('door', lambda r: r.get('door') and r['door'][0]), ('said', lambda r: r.get('door') and r['door'][3]),
            ('p0', lambda r: r.get('portals') and r['portals'][0][0]), ('p1', lambda r: r.get('portals') and r['portals'][1][0]), ('load', lambda r: r.get('load'))]
    last = {}
    items = []
    for r in log:
        for name, fn in keys:
            v = fn(r)
            if name in last and last[name] != v:
                items.append((r.get('t', 0), r['n'], '%-6s %s -> %s' % (name, last[name], v), r['seg'], r['label']))
            last[name] = v
    for e in ev:
        if e['type'] == 'osc' and e.get('n', 1) < 2:
            pass
        desc = {k: v for k, v in e.items() if k not in ('seg', 'f', 't', 'type')}
        if str(desc.get('url', '')).startswith('data:'):
            continue
        # (f -1: on the real clock, before the fixed one started: listed first)
        items.append((e['t'] if e.get('f', 0) >= 0 else -1e7 + e['t'] / 1000, None, '%-6s %s' % (e['type'], json.dumps(desc)[:150]), e['seg'], ''))
    items.sort(key=lambda x: (x[0], 0 if x[1] is not None else 1))
    for t, n, s, sg, lab in items:
        P('  t=%8.1f %s %-8s %s %s' % (t, ('%05d' % n) if n is not None else '     ', sg, s, ('[' + lab + ']') if lab else ''))
    open(os.path.join(d, 'report.txt'), 'w').write('\n'.join(out) + '\n')
    json.dump(rows, open(os.path.join(d, 'metrics.json'), 'w'))
    print('\n'.join(out[:400]))
    print('...', len(out), 'lines in', os.path.join(d, 'report.txt'))

if __name__ == '__main__':
    {'cross': cross, 'still': still, 'seq': seq}[sys.argv[1]](sys.argv[2])
