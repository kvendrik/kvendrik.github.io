"""Builds public/collage/fonts/collage-hand.woff2, the caption's handwriting, from Caveat.

Caveat (Impallari Type, SIL OFL 1.1, no Reserved Font Name) draws every letter three ways (default,
.ss01, .ss02) and swaps them with calt so a repeated letter never looks stamped. The collage draws its
caption glyph by glyph on a canvas (the same code for the screen and the 8K export), which would lose
calt, so this build moves the two alternate sets to Private Use codepoints, U+E100 + c and U+E200 + c
for each ASCII letter c, and drops calt and liga: the app picks every form itself, the same way
everywhere. One static weight (500, a fine felt-tip), Latin and Latin Extended.

  python3 -m pip install fonttools brotli
  curl -LO "https://raw.githubusercontent.com/google/fonts/main/ofl/caveat/Caveat%5Bwght%5D.ttf"
  python3 scripts/collage-hand-font.py "Caveat[wght].ttf" 500 public/collage/fonts/collage-hand.woff2

Treat the output as immutable once captions exist: a different mapping would redraw every saved
caption. Change it under a new file name.
"""
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
src, wght, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
f = instancer.instantiateVariableFont(TTFont(src), {"wght": wght})
names = set(f.getGlyphOrder())
extra = {}
for c in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz":
    for k, suf in ((1, "ss01"), (2, "ss02")):
        g = f"{c}.{suf}"
        if g in names: extra[0xE000 + k * 0x100 + ord(c)] = g
for t in f["cmap"].tables:
    if t.isUnicode(): t.cmap.update(extra)
fam = "Collage Hand"
for rec in f["name"].names:
    if rec.nameID in (1, 16): rec.string = fam
    if rec.nameID in (4,): rec.string = fam
    if rec.nameID == 6: rec.string = "CollageHand-Regular"
opts = subset.Options()
opts.layout_features = ["kern", "mark", "mkmk", "locl"]   # no calt, no liga
opts.flavor = "woff2"; opts.name_IDs = ["*"]; opts.name_languages = ["*"]; opts.notdef_outline = True
uni = list(range(0x20, 0x7F)) + list(range(0xA0, 0x250)) + [0x2018,0x2019,0x201C,0x201D,0x2013,0x2014,0x2026,0x20AC,0x2022,0x2122,0x1E9E] + list(extra)
s = subset.Subsetter(opts); s.populate(unicodes=uni); s.subset(f)
f.flavor = "woff2"; f.save(out)
print(out, len(extra), "alternates")
