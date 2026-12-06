"""Before/after sheet: rows of labelled pairs, then an optional strip of frames.
  python3 tools/pairsheet.py out.png spec.json
spec: {"rows": [["Item 1: ...", "before.png", "after.png"], ...], "strip": {"title": "...", "frames": [[label, path], ...]},
       "strips": [ {...same as strip...}, ... ]}
"""
import json, sys
from PIL import Image, ImageDraw, ImageFont

out, spec = sys.argv[1], json.load(open(sys.argv[2]))
W = 640
def font(size):
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf']:
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            pass
    return ImageFont.load_default()
F, f = font(20), font(15)
def fit(p, w):
    im = Image.open(p).convert('RGB')
    return im.resize((w, int(im.height * w / im.width)))
blocks = []
for title, a, b in spec['rows']:
    A, B = fit(a, W), fit(b, W)
    h = max(A.height, B.height)
    blk = Image.new('RGB', (2 * W + 12, h + 58), (18, 18, 16))
    d = ImageDraw.Draw(blk)
    d.text((8, 6), title, fill=(240, 236, 220), font=F)
    blk.paste(A, (0, 34)); blk.paste(B, (W + 12, 34))
    d.text((8, 36 + h), 'before', fill=(200, 196, 180), font=f)
    d.text((W + 20, 36 + h), 'after', fill=(200, 196, 180), font=f)
    blocks.append(blk)
for strip in ([spec['strip']] if spec.get('strip') else []) + spec.get('strips', []):  # (QA: several strips)
    fr = strip['frames']
    w = (2 * W + 12) // len(fr)
    ims = [fit(p, w - 4) for _, p in fr]
    h = max(i.height for i in ims)
    blk = Image.new('RGB', (2 * W + 12, h + 58), (18, 18, 16))
    d = ImageDraw.Draw(blk)
    d.text((8, 6), strip['title'], fill=(240, 236, 220), font=F)
    for k, ((label, _), im) in enumerate(zip(fr, ims)):
        blk.paste(im, (k * w, 34))
        d.text((k * w + 4, 36 + h), label, fill=(200, 196, 180), font=f)
    blocks.append(blk)
H = sum(b.height for b in blocks) + 8 * len(blocks)
sheet = Image.new('RGB', (2 * W + 12, H), (10, 10, 9))
y = 0
for b in blocks:
    sheet.paste(b, (0, y)); y += b.height + 8
sheet.save(out)
print(out, sheet.size)
