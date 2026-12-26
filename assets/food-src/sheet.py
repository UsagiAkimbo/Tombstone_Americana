# contact sheet: grid of PNGs with labels on a dark painted backdrop
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 7
files = sorted(glob.glob(os.path.join(src, '*.png'))) if len(sys.argv) < 5 else [os.path.join(src, f + '.png') for f in sys.argv[4].split(',')]
ims = [Image.open(f).convert('RGBA') for f in files]
s = ims[0].size[0]; rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGBA', (cols * s, rows * (s + 22)), (34, 26, 20, 255))
d = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
except Exception: font = ImageFont.load_default()
for i, (im, f) in enumerate(zip(ims, files)):
    x, y = (i % cols) * s, (i // cols) * (s + 22)
    bg = Image.new('RGBA', (s, s), (58, 44, 34, 255)); bg.alpha_composite(im); sheet.paste(bg, (x, y))
    d.text((x + 6, y + s + 3), os.path.basename(f)[:-4], fill=(230, 210, 170), font=font)
sheet.convert('RGB').save(out, quality=90)
print(out, sheet.size)
