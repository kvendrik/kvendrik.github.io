# python3 tools/sheet.py out.png cols img1 img2 ... : a contact sheet with each file's name under it
import sys
from PIL import Image, ImageDraw
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
W = 660
ims = [Image.open(f).convert('RGB') for f in files]
ims = [i.resize((W, int(i.height * W / i.width))) for i in ims]
H = max(i.height for i in ims) + 22
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * W, rows * H), (20, 20, 18))
d = ImageDraw.Draw(sheet)
for k, (im, f) in enumerate(zip(ims, files)):
    x, y = (k % cols) * W, (k // cols) * H
    sheet.paste(im, (x, y))
    d.text((x + 6, y + im.height + 4), f.split('/')[-2] + '/' + f.split('/')[-1], fill=(230, 230, 220))
sheet.save(out)
