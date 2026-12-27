# Hand-painted building materials for Sundown Reach 0.24 (same painter as the 0.20 ground): seamless 512 px tiles.
import os, sys, math, random
import numpy as np
import tempfile, json, base64
HERE = os.path.dirname(os.path.abspath(__file__))
sys.argv = [sys.argv[0], '__none__'] + sys.argv[1:]
os.environ.setdefault('TERR_OUT', os.path.join(tempfile.gettempdir(), 'terr_unused'))
sys.path.insert(0, os.path.join(HERE, '..', 'terrain-src'))
import paint_terrain as P
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont
ONLY = sys.argv[2:]
N = P.N; C = P.C; lerp3 = P.lerp3; fbm = P.fbm; Canvas = P.Canvas; dabs = P.dabs; pebbles = P.pebbles; cracks = P.cracks; wrapblur = P.wrapblur
OUT = os.path.join(HERE, 'out', 'town'); os.makedirs(OUT, exist_ok=True)
def save(rgb, name, sat=1.06, contrast=1.04, flatten=0.5):
    if flatten:
        im0 = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)); low = np.asarray(wrapblur(im0, 40), float); rgb = rgb - (low - low.reshape(-1, 3).mean(0)) * flatten
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)); im = ImageEnhance.Color(im).enhance(sat); im = ImageEnhance.Contrast(im).enhance(contrast)
    im = im.filter(ImageFilter.UnsharpMask(1.0, 40, 2))
    im.save(os.path.join(OUT, name + '.jpg'), quality=72, optimize=True, progressive=True)
    a = np.asarray(im, float) / 255; l = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    print(name, os.path.getsize(os.path.join(OUT, name + '.jpg')), 'lum %.3f' % float((l.reshape(-1, 3) @ [0.2126, 0.7152, 0.0722]).mean()))
y, x = np.mgrid[0:N, 0:N] / N

def siding():   # painted clapboard, 8 boards a tile; light paint so each building's colour can tint it
    rows = 8; row = np.floor(y * rows).astype(int) % rows
    wob = (fbm(37, 6) - 0.5) * 0.012                          # hand-sawn boards: no edge is quite straight
    v = ((y + wob) * rows) % 1.0
    rng = np.random.RandomState(3); rv = rng.uniform(0.86, 1.08, rows)
    rgb = lerp3(C('#cfc4ae'), C('#f2e9d4'), np.clip(v * 0.8 + fbm(30, 3) * 0.4 - 0.1, 0, 1)) * rv[row][..., None]
    lip = np.clip(1 - v / 0.11, 0, 1); rgb *= (1 - lip[..., None] * 0.55)      # deep painted shadow under each board
    hi = np.clip(1 - np.abs(v - 0.94) / 0.05, 0, 1); rgb += hi[..., None] * 24   # sunlit lower edge
    grain = np.sin((y * 190 + fbm(38, 4) * 9)) * 0.5 + 0.5; rgb *= (0.95 + grain[..., None] * 0.08)
    peel = np.clip((fbm(31, 5) * 0.55 + fbm(32, 24) * 0.45 - 0.62) * 9, 0, 1) * np.clip(1.5 - v * 1.2, 0, 1)
    wood = lerp3(C('#6e5a46'), C('#a89478'), fbm(33, 30))
    rim = np.clip(peel * 3, 0, 1) - peel; rgb += rim[..., None] * 14
    rgb = rgb * (1 - peel[..., None] * 0.85) + wood * peel[..., None] * 0.85
    grime = np.clip(fbm(36, 3) - 0.4, 0, 1) * 0.3
    rgb = rgb * (1 - grime[..., None]) + C('#8a6a48') * grime[..., None]
    cv = Canvas(rgb)
    def joints(d, ox, oy):
        r2 = random.Random(34)
        for i in range(rows):
            for k in range(2):
                xx = r2.uniform(0, N); y0 = i * N / rows
                d.line((xx + ox, y0 + oy + 3, xx + ox, y0 + N / rows + oy), fill=(70, 52, 38, 210), width=3)
                d.line((xx + ox + 3, y0 + oy + 5, xx + ox + 3, y0 + N / rows + oy - 2), fill=(255, 244, 220, 90), width=1)
                for ny in (y0 + 14, y0 + N / rows - 12):
                    d.line((xx - 7 + ox, ny + oy + 3, xx - 6 + ox, ny + oy + 3 + r2.uniform(8, 30)), fill=(122, 68, 34, 90), width=2)   # rust run from the nail
                    d.ellipse((xx - 9 + ox, ny + oy, xx - 5 + ox, ny + 4 + oy), fill=(52, 40, 32, 230))
    cv.add(cv.stamp(joints), blur=0.4)
    dabs(cv, 35, 420, ['#f0e6ce', '#d4c8b0', '#fff4dc', '#c2b8a8'], (16, 46), ang=0.0, alpha=(25, 60))
    save(cv.arr(), 'siding', sat=1.0, contrast=1.08, flatten=0.3)

def boards():   # raw weathered planks: silvered tops, warm heart wood, deep gaps
    cols = 6; wob = (fbm(40, 5) - 0.5) * 0.014; xx_ = x + wob
    u = (xx_ * cols) % 1.0; col = np.floor(xx_ * cols).astype(int)
    rng = np.random.RandomState(5); tone = rng.uniform(0.78, 1.18, cols); warm = rng.uniform(0, 1, cols)
    grain = fbm(41, 2) * 0.4 + np.sin((x * 110 + fbm(42, 3) * 8) * 2) * 0.12 + fbm(43, 40) * 0.25
    g = np.clip(grain + 0.35, 0, 1)
    rgb = lerp3(C('#5e4634'), C('#b09a7c'), g)
    w = warm[col % cols]; rgb = rgb * (1 - w[..., None] * 0.45) + lerp3(C('#6a3e22'), C('#b8804a'), g) * w[..., None] * 0.45
    rgb *= tone[col % cols][..., None]
    gap = np.clip(1 - np.minimum(u, 1 - u) / 0.04, 0, 1); rgb *= (1 - gap[..., None] * 0.75)
    edge = np.clip(1 - np.abs(u - 0.075) / 0.03, 0, 1); rgb += edge[..., None] * 26
    split = np.clip((fbm(46, 3) - 0.66) * 6, 0, 1) * (np.abs(np.sin(x * 2 * math.pi * 31 + fbm(47, 4) * 9)) < 0.18); rgb *= (1 - split[..., None] * 0.5)
    cv = Canvas(rgb)
    def knots(d, ox, oy):
        r2 = random.Random(44)
        for i in range(16):
            xx, yy = r2.uniform(0, N), r2.uniform(0, N); r = r2.uniform(3, 8)
            d.ellipse((xx - r * 1.5 + ox, yy - r * 2.4 + oy, xx + r * 1.5 + ox, yy + r * 2.4 + oy), outline=(92, 64, 42, 150), width=2)
            d.ellipse((xx - r + ox, yy - r * 1.6 + oy, xx + r + ox, yy + r * 1.6 + oy), fill=(62, 44, 30, 220)); d.ellipse((xx - r * 0.4 + ox, yy - r * 0.6 + oy, xx + r * 0.4 + ox, yy + r * 0.6 + oy), fill=(36, 24, 18, 230))
        for i in range(cols):
            for ny in (30, 270):
                xx = (i + 0.5) * N / cols; d.ellipse((xx - 3 + ox, ny + oy, xx + 2 + ox, ny + 5 + oy), fill=(40, 32, 28, 240)); d.line((xx + ox, ny + 6 + oy, xx + 1 + ox, ny + 30 + oy), fill=(96, 50, 26, 110), width=3)
    cv.add(cv.stamp(knots), blur=0.5)
    dabs(cv, 45, 520, ['#8a7660', '#c4ac8c', '#5a4434'], (20, 60), ang=math.pi / 2, alpha=(20, 60))
    save(cv.arr(), 'boards', contrast=1.08, flatten=0.3)

def adobe():
    n = fbm(51, 3); rgb = lerp3(C('#c49a6e'), C('#e8cc9e'), n) * (0.93 + fbm(52, 14)[..., None] * 0.12)
    hole = np.clip((fbm(53, 4) * 0.75 + fbm(54, 18) * 0.25 - 0.7) * 14, 0, 1)
    by = (y * 10) % 1.0; bx = (x * 5 + np.floor(y * 10) * 0.5) % 1.0
    brick = lerp3(C('#8e5c38'), C('#b47e52'), fbm(55, 24)) * (1 - (np.clip(1 - np.minimum(by, 1 - by) / 0.08, 0, 1) + np.clip(1 - np.minimum(bx, 1 - bx) / 0.04, 0, 1)).clip(0, 1)[..., None] * 0.4)
    rgb = rgb * (1 - hole[..., None]) + brick * hole[..., None]
    rim = np.clip(1 - np.abs(hole - 0.1) / 0.1, 0, 1); rgb *= (1 - rim[..., None] * 0.3)
    streak = np.clip(fbm(58, 3) - 0.45, 0, 1) * np.clip(np.sin(x * 2 * math.pi * 9 + fbm(59, 4) * 6), 0, 1); rgb *= (1 - streak[..., None] * 0.22)
    cv = Canvas(rgb); dabs(cv, 56, 600, ['#d8b88c', '#f0d8ac', '#b89068'], (14, 40), alpha=(20, 55)); cracks(cv, 57, 14, (116, 82, 54, 190), (30, 80), 2)
    save(cv.arr(), 'adobe', flatten=0.45)

def plaster():   # whitewash over plank, for church and adobe-house interiors
    rgb = lerp3(C('#cfc2a8'), C('#efe6d0'), fbm(56, 3)) * (0.95 + fbm(57, 22)[..., None] * 0.09)
    cv = Canvas(rgb); dabs(cv, 58, 500, ['#e8dcc4', '#d4c6aa', '#f6eeda'], (20, 60), alpha=(25, 60)); cracks(cv, 59, 9, (130, 112, 90, 150), (30, 90), 1)
    a = cv.arr(); stain = np.clip((fbm(60, 3) - 0.62) * 3, 0, 1); a = a * (1 - stain[..., None] * 0.14)
    save(a, 'plaster', sat=1.0, flatten=0.3)

def brick():
    rows = 12; by = (y * rows) % 1.0; r = np.floor(y * rows); bx = (x * 6 + (r % 2) * 0.5) % 1.0; bi = (np.floor(x * 6 + (r % 2) * 0.5) + r * 7).astype(int)
    rng = np.random.RandomState(8); bt = rng.uniform(0.82, 1.12, 400)
    rgb = lerp3(C('#8a3a24'), C('#b8573a'), fbm(61, 20)) * bt[bi % 400][..., None]
    mort = np.clip(np.maximum(1 - np.minimum(by, 1 - by) / 0.09, 1 - np.minimum(bx, 1 - bx) / 0.045), 0, 1)
    rgb = rgb * (1 - mort[..., None]) + lerp3(C('#9a8e7e'), C('#bcb09e'), fbm(62, 30)) * mort[..., None]
    top = np.clip(1 - np.abs(by - 0.12) / 0.05, 0, 1) * (1 - mort); rgb += top[..., None] * 18
    soot = np.clip((fbm(63, 4) - 0.6) * 3, 0, 1); rgb *= (1 - soot[..., None] * 0.35)
    cv = Canvas(rgb); dabs(cv, 64, 400, ['#a04a30', '#c06848', '#7a3020'], (6, 14), ang=0.0, alpha=(25, 60))
    save(cv.arr(), 'brick', flatten=0.4)

def shingle():
    rows = 9; v = (y * rows) % 1.0; r = np.floor(y * rows); u = (x * 7 + (r % 2) * 0.5) % 1.0; si = (np.floor(x * 7 + (r % 2) * 0.5) + r * 13).astype(int)
    rng = np.random.RandomState(9); st = rng.uniform(0.8, 1.15, 500)
    rgb = lerp3(C('#5e4a3c'), C('#8a7058'), np.clip(fbm(71, 30) * 0.8 + v * 0.4, 0, 1)) * st[si % 500][..., None]
    edge = np.clip(1 - (1 - v) / 0.12, 0, 1); rgb *= (1 - edge[..., None] * 0.5)
    gap = np.clip(1 - np.minimum(u, 1 - u) / 0.04, 0, 1) * (v > 0.05); rgb *= (1 - gap[..., None] * 0.55)
    moss = np.clip((fbm(72, 5) - 0.62) * 4, 0, 1); rgb = rgb * (1 - moss[..., None] * 0.3) + C('#7a7a50') * moss[..., None] * 0.3
    cv = Canvas(rgb); dabs(cv, 73, 600, ['#6e5a48', '#9a8068', '#4e3e32'], (8, 18), ang=math.pi / 2, alpha=(20, 50))
    save(cv.arr(), 'shingle', flatten=0.35)

def tin():
    rid = np.sin(x * 2 * math.pi * 12) * 0.5 + 0.5
    rgb = lerp3(C('#6e7276'), C('#a8acae'), rid * 0.8 + fbm(81, 20) * 0.2)
    rust = np.clip((fbm(82, 4) * 0.6 + fbm(83, 16) * 0.4 - 0.55) * 4, 0, 1)
    streak = np.clip((fbm(84, 2) + np.abs(np.sin(x * 2 * math.pi * 23)) * 0.2 - 0.6) * 3, 0, 1) * y
    rgb = rgb * (1 - rust[..., None]) + lerp3(C('#7a3e1c'), C('#b0602a'), fbm(85, 30)) * rust[..., None]
    rgb *= (1 - streak[..., None] * 0.2)
    seam = np.clip(1 - np.abs(y - 0.5) / 0.012, 0, 1); rgb *= (1 - seam[..., None] * 0.4)
    cv = Canvas(rgb); pebbles(cv, 86, 24, ['#5a5a5e', '#7a7a80'], (1.2, 2.2), shade=0.6, hl=1.3)
    save(cv.arr(), 'tin', flatten=0.3)

def stone():
    d1, d2, idx = P.voronoi(91, 34); rng = np.random.RandomState(92); tones = rng.rand(34)
    rgb = lerp3(C('#6a6258'), C('#a09484'), tones[idx] * 0.6 + fbm(93, 10) * 0.4)
    gap = np.clip((d2 - d1 - 2.5) / 4, 0, 1); rgb *= (0.4 + gap[..., None] * 0.6)
    e = np.clip((d2 - d1) / 10.0, 0, 1); lit = np.clip((e - np.roll(np.roll(e, 2, 0), 2, 1)) * 3 + 0.5, 0, 1); rgb *= (0.85 + lit[..., None] * 0.3)
    cv = Canvas(rgb); dabs(cv, 94, 400, ['#8a8070', '#a89a88', '#6a6258'], (6, 14), alpha=(25, 60))
    save(cv.arr(), 'stone', flatten=0.4)

def floor():
    rows = 7; v = (y * rows) % 1.0; r = np.floor(y * rows).astype(int)
    rng = np.random.RandomState(10); tone = rng.uniform(0.85, 1.12, rows)
    grain = fbm(101, 2) * 0.4 + np.sin((y * 140 + fbm(102, 3) * 5) * 2) * 0.06 + fbm(103, 40) * 0.25
    rgb = lerp3(C('#5a3e28'), C('#8a6440'), np.clip(grain + 0.35, 0, 1)) * tone[r % rows][..., None]
    seam = np.clip(1 - np.minimum(v, 1 - v) / 0.05, 0, 1); rgb *= (1 - seam[..., None] * 0.55)
    cv = Canvas(rgb)
    def butts(d, ox, oy):
        r2 = random.Random(104)
        for i in range(rows):
            for k in range(2):
                xx = r2.uniform(0, N); y0 = i * N / rows; d.line((xx + ox, y0 + oy, xx + ox, y0 + N / rows + oy), fill=(40, 26, 16, 180), width=2)
                for ny in (y0 + 12, y0 + N / rows - 12): d.ellipse((xx + 4 + ox, ny + oy, xx + 7 + ox, ny + 3 + oy), fill=(30, 26, 24, 200))
    cv.add(cv.stamp(butts), blur=0.4)
    dabs(cv, 105, 600, ['#6a4a30', '#94704a', '#4e3420'], (14, 40), ang=0.0, alpha=(20, 55))
    save(cv.arr(), 'floor', flatten=0.4)

def wallpaper():  # saloon-parlour damask: wine stripes and gold blooms, faded and water-stained (an original pattern)
    u = (x * 8) % 1.0
    rgb = np.where((u < 0.5)[..., None], C('#c4bcb0'), C('#a8a096')) * (0.93 + fbm(111, 8)[..., None] * 0.14)
    cv = Canvas(rgb)
    def pat(d, ox, oy):
        s = N / 4
        for i in range(4):
            for j in range(4):
                cx, cy = i * s + (s / 2 if j % 2 else 0) + ox, j * s + s / 2 + oy
                gold = (250, 232, 192, 220)
                d.polygon([(cx, cy - 34), (cx + 9, cy - 12), (cx, cy + 2), (cx - 9, cy - 12)], fill=gold)
                for sx in (-1, 1):
                    d.polygon([(cx + sx * 4, cy + 4), (cx + sx * 26, cy - 14), (cx + sx * 30, cy + 2), (cx + sx * 14, cy + 12)], fill=gold)
                    d.arc((cx + sx * 10 - 12, cy + 6, cx + sx * 10 + 12, cy + 34), 0, 360, fill=(120, 108, 96, 150), width=3)
                d.ellipse((cx - 6, cy + 6, cx + 6, cy + 18), fill=(255, 240, 204, 230))
                d.ellipse((cx + s / 2 - 4, cy - 4, cx + s / 2 + 4, cy + 4), fill=(236, 218, 180, 190))
        for i in range(8):
            d.line((i * N / 8 + ox, oy, i * N / 8 + ox, N + oy), fill=(244, 226, 188, 150), width=3)
    cv.add(cv.stamp(pat), blur=0.5)
    a = cv.arr(); stain = np.clip((fbm(112, 4) - 0.58) * 3, 0, 1); a = a * (1 - stain[..., None] * 0.22)
    save(a, 'wallpaper', sat=1.0, flatten=0.25)

def wood():   # polished furniture timber: long figured grain with bright strokes
    grain = fbm(121, 2) * 0.45 + np.sin((x * 120 + fbm(122, 3) * 11) * 1.5) * 0.13 + fbm(123, 40) * 0.2
    g = np.clip(grain + 0.35, 0, 1)
    rgb = lerp3(C('#624430'), C('#b49270'), g)
    ring = (np.abs(np.sin(x * 2 * math.pi * 14 + fbm(125, 3) * 14)) < 0.14); rgb[ring] *= 0.72
    cv = Canvas(rgb); dabs(cv, 124, 420, ['#80604a', '#c8a882', '#503828'], (24, 80), ang=math.pi / 2, alpha=(20, 55))
    cracks(cv, 126, 12, (60, 34, 16, 150), (14, 40), 1)
    save(cv.arr(), 'wood', contrast=1.08, flatten=0.3)

def straw():
    rgb = lerp3(C('#8a6a28'), C('#c8a446'), fbm(161, 8))
    cv = Canvas(rgb); dabs(cv, 162, 1500, ['#e8c866', '#f4dc86', '#a8842e', '#6e5420'], (16, 40), ang=0.1, alpha=(110, 230)); dabs(cv, 163, 200, ['#f8e8a0', '#5a4418'], (10, 26), alpha=(90, 180))
    save(cv.arr(), 'straw', flatten=0.3)

def cloth():   # woven rug / blanket: an original band pattern
    band = np.floor(y * 16).astype(int) % 8
    pal = np.array([C('#8a2a1e'), C('#c8a060'), C('#8a2a1e'), C('#3a2a24'), C('#e0cfa8'), C('#3a2a24'), C('#8a2a1e'), C('#c86a30')])
    rgb = pal[band] * (0.9 + fbm(131, 30)[..., None] * 0.15)
    zz = np.abs(((x * 8) % 1.0) - 0.5) * 2; m = (np.abs(((y * 16) % 1.0) - zz) < 0.18) & (band == 4); rgb[m] = C('#8a2a1e')
    weave = (np.sin(x * N * 0.9) * np.sin(y * N * 0.9)) * 6; rgb += weave[..., None]
    save(rgb, 'cloth', flatten=0.2)

def metal():
    rgb = lerp3(C('#2e2c2a'), C('#4e4a46'), fbm(141, 6) * 0.7 + fbm(142, 30) * 0.3)
    rust = np.clip((fbm(143, 4) - 0.62) * 4, 0, 1); rgb = rgb * (1 - rust[..., None] * 0.6) + C('#6a3a1c') * rust[..., None] * 0.6
    cv = Canvas(rgb); pebbles(cv, 144, 40, ['#3a3836', '#5a5652'], (2, 3.2), shade=0.55, hl=1.5)
    save(cv.arr(), 'metal', flatten=0.3)

def glass():   # one window per tile: four panes, painted reflections; the game makes it glow at night
    rgb = lerp3(C('#2a3a48'), C('#7a8e9a'), np.clip(1 - y * 1.1 + fbm(151, 3) * 0.3, 0, 1))
    refl = np.clip(1 - np.abs((x - y * 0.6) - 0.3) / 0.06, 0, 1) * 0.5 + np.clip(1 - np.abs((x - y * 0.6) - 0.45) / 0.03, 0, 1) * 0.3
    rgb += refl[..., None] * 80
    fr = 0.06; mun = 0.025
    frame = (x < fr) | (x > 1 - fr) | (y < fr) | (y > 1 - fr) | (np.abs(x - 0.5) < mun) | (np.abs(y - 0.5) < mun)
    rgb[frame] = (lerp3(C('#4a3424'), C('#6a4a32'), fbm(152, 20)))[frame]
    save(rgb, 'glass', sat=1.0, flatten=0)

# ---------------- signs, posters, pictures: one 1024 px atlas, placed by name (atlas.json) ----------------
AN = 1024; ATLAS = Image.new('RGB', (AN, AN), (120, 90, 60)); RECTS = {}
FONTS = 'C:/Windows/Fonts/'
def font(size, face='PLAYBILL.TTF'):
    for p in (FONTS + face, FONTS + 'ROCKEB.TTF', '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'):
        if os.path.exists(p): return ImageFont.truetype(p, size)
    return ImageFont.load_default()
def place(name, im, x0, y0):
    ATLAS.paste(im, (x0, y0)); w, h = im.size
    RECTS[name] = [(x0 + 1.5) / AN, 1 - (y0 + h - 1.5) / AN, (x0 + w - 1.5) / AN, 1 - (y0 + 1.5) / AN]   # u0 v0 u1 v1, v up
def speckle(im, seed, amt=0.22):
    a = np.asarray(im, float); w, h = im.size
    n = np.tile(fbm(seed, 6), (2, 2))[:h, :w]; m = np.tile(fbm(seed + 7, 40), (2, 2))[:h, :w]
    a = a * (1 - amt / 2 + amt * n)[..., None] * (0.94 + 0.12 * m)[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
def centred(d, cx, cy, text, size, fill, maxw, face='PLAYBILL.TTF', shadow=None):
    f = font(size, face)
    while size > 10 and d.textbbox((0, 0), text, font=f)[2] > maxw: size -= 2; f = font(size, face)
    if shadow: d.text((cx + 3, cy + 4), text, font=f, fill=shadow, anchor='mm')
    d.text((cx, cy), text, font=f, fill=fill, anchor='mm')
def shopsign(name, x0, y0, big, small, bg, ink, gold, w=512, h=128, seed=1):
    im = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(im)
    for yy in (h // 3, 2 * h // 3): d.line((0, yy, w, yy), fill=tuple(int(c * 0.6) for c in bg), width=3)
    d.rectangle((5, 5, w - 6, h - 6), outline=gold, width=5); d.rectangle((15, 15, w - 16, h - 16), outline=gold, width=2)
    for cx in (30, w - 30):
        d.polygon([(cx, h / 2 - 14), (cx + 9, h / 2), (cx, h / 2 + 14), (cx - 9, h / 2)], fill=gold)
    if small:
        centred(d, w / 2, h * 0.4, big, int(h * 0.62), ink, w - 90, shadow=(20, 10, 6))
        centred(d, w / 2, h * 0.76, small, int(h * 0.2), gold, w - 100, 'ROCKB.TTF')
    else: centred(d, w / 2, h * 0.52, big, int(h * 0.76), ink, w - 90, shadow=(20, 10, 6))
    rng = random.Random(seed)
    for i in range(int(w * h / 900)):
        xx, yy = rng.uniform(0, w), rng.uniform(0, h); d.line((xx, yy, xx + rng.uniform(3, 16), yy), fill=tuple(int(c * 1.15) for c in bg), width=1)
    if h >= 128:
        for i in range(2):   # old bullet holes, out by the ends
            xx, yy = rng.uniform(44, 80) if i else rng.uniform(w - 80, w - 44), rng.uniform(22, h - 22); d.ellipse((xx - 4, yy - 4, xx + 4, yy + 4), fill=(216, 176, 120)); d.ellipse((xx - 2, yy - 2, xx + 2, yy + 2), fill=(16, 10, 8))
    place(name, speckle(im, 200 + seed), x0, y0)
def poster(head, mid, foot, art, seed):
    w, h = 160, 220
    im = Image.new('RGB', (w, h), (222, 196, 142)); d = ImageDraw.Draw(im); ink = (58, 30, 18)
    d.rectangle((4, 4, w - 5, h - 5), outline=ink, width=2)
    centred(d, w / 2, 26, head, 40, ink, w - 16)
    cx, cy = w / 2, 100
    if art == 'face':      # a masked outlaw
        d.ellipse((cx - 30, cy - 34, cx + 30, cy + 36), fill=(176, 128, 86)); d.ellipse((cx - 56, cy - 36, cx + 56, cy - 18), fill=ink); d.pieslice((cx - 30, cy - 60, cx + 30, cy - 6), 180, 360, fill=ink)
        d.polygon([(cx - 31, cy + 6), (cx + 31, cy + 6), (cx, cy + 46)], fill=(140, 40, 28))
        for sx in (-1, 1): d.ellipse((cx + sx * 12 - 5, cy - 9, cx + sx * 12 + 5, cy - 2), fill=ink); d.line((cx + sx * 4, cy - 16, cx + sx * 22, cy - 11), fill=ink, width=4)
    elif art == 'spider':  # the Red Widow
        for i in range(4):
            for sx in (-1, 1): d.line((cx, cy, cx + sx * 34, cy - 30 + i * 18, cx + sx * 50, cy - 16 + i * 20), fill=ink, width=5)
        d.ellipse((cx - 22, cy - 4, cx + 22, cy + 44), fill=(160, 30, 22)); d.ellipse((cx - 13, cy - 30, cx + 13, cy), fill=(120, 24, 18))
        d.polygon([(cx - 9, cy + 8), (cx + 9, cy + 8), (cx - 9, cy + 34), (cx + 9, cy + 34)], fill=(20, 8, 6))
    else:                  # the Black Noon
        for i in range(16):
            a = i * math.pi / 8; d.polygon([(cx + 34 * math.cos(a - 0.12), cy + 34 * math.sin(a - 0.12)), (cx + (56 if i % 2 else 46) * math.cos(a), cy + (56 if i % 2 else 46) * math.sin(a)), (cx + 34 * math.cos(a + 0.12), cy + 34 * math.sin(a + 0.12))], fill=(186, 96, 30))
        d.ellipse((cx - 33, cy - 33, cx + 33, cy + 33), fill=(216, 130, 40)); d.ellipse((cx - 27, cy - 27, cx + 27, cy + 27), fill=(18, 10, 14))
    centred(d, w / 2, 170, mid, 34, (130, 32, 22), w - 16)
    centred(d, w / 2, 200, foot, 18, ink, w - 16, 'ROCKB.TTF')
    return speckle(im, 230 + seed, 0.3)

def atlas():
    shopsign('saloon', 0, 0, 'THE LAST LANTERN', 'SALOON  *  WHISKEY  *  FARO', (104, 34, 26), (246, 220, 150), (214, 168, 80), seed=1)
    shopsign('store', 512, 0, 'PETTIGREW', 'MERCANTILE  *  DRY GOODS  *  POWDER', (44, 74, 66), (240, 226, 184), (206, 168, 92), seed=2)
    shopsign('sheriff', 0, 128, 'SHERIFF', 'COUNTY JAIL', (52, 46, 42), (232, 222, 200), (176, 150, 96), seed=3)
    shopsign('office', 512, 128, 'COLDVEIN', 'MINING CO.  *  CLAIMS BOUGHT', (38, 52, 68), (228, 214, 170), (190, 160, 100), seed=4)
    shopsign('stable', 0, 256, 'LIVERY', 'HORSES  *  FEED  *  FARRIER', (222, 208, 176), (118, 40, 26), (110, 70, 40), seed=5)
    shopsign('hotel', 512, 256, 'GRAND HOTEL', 'CLEAN BEDS  *  HOT BATHS', (30, 40, 62), (248, 226, 160), (214, 170, 90), seed=6)
    shopsign('bank', 0, 384, 'SALTLICK', 'SAVINGS & TRUST', (34, 30, 28), (236, 196, 100), (214, 170, 80), seed=7)
    shopsign('station', 512, 384, 'SALTLICK STATION', 'TICKETS  *  TELEGRAPH', (196, 140, 56), (46, 24, 14), (90, 44, 22), seed=8)
    shopsign('b_saloon', 0, 512, 'THE DRY WELL', 'SALOON', (112, 62, 30), (250, 228, 170), (226, 180, 96), seed=9)
    shopsign('b_store', 512, 512, 'COBB PROVISIONS', 'WATER  *  SALT  *  SULPHUR CURES', (64, 78, 44), (240, 224, 176), (198, 164, 90), seed=10)
    shopsign('b_office', 0, 640, 'BASIN RANGERS', None, (70, 54, 40), (240, 220, 170), (190, 150, 90), seed=11)
    shopsign('b_hotel', 512, 640, 'ASHFALL INN', 'NO HAINTS AFTER DARK', (78, 40, 48), (246, 214, 150), (210, 160, 90), seed=12)
    shopsign('b_station', 0, 768, 'CINDER GAP', 'STATION', (88, 72, 56), (244, 226, 180), (190, 150, 96), seed=13)
    shopsign('assay', 512, 768, 'ASSAY OFFICE', None, (150, 116, 76), (40, 22, 12), (80, 50, 30), 256, 64, seed=14)
    shopsign('whiskey', 768, 768, 'WHISKEY', None, (60, 30, 20), (244, 206, 120), (200, 150, 70), 256, 64, seed=15)
    shopsign('rooms', 512, 832, 'ROOMS  4 BITS', None, (206, 188, 150), (70, 30, 18), (120, 70, 40), 256, 64, seed=16)
    shopsign('nocredit', 768, 832, 'NO CREDIT', None, (190, 166, 124), (110, 30, 20), (90, 50, 30), 256, 64, seed=17)
    for i, (n, a, b_, c, art) in enumerate((('wanted', 'WANTED', '$500', 'DEAD OR RISEN', 'face'), ('widow', 'BEWARE', 'RED WIDOW', 'TRUST NO SILK', 'spider'), ('noon', 'PREPARE', 'BLACK NOON', 'BAR YOUR DOORS', 'sun'))):
        place(n, poster(a, b_, c, art, i).resize((93, 128), Image.LANCZOS), i * 96, 896)
    # piano keys
    im = Image.new('RGB', (256, 48), (236, 228, 204)); d = ImageDraw.Draw(im)
    for i in range(29): d.line((i * 256 / 28, 0, i * 256 / 28, 48), fill=(80, 66, 50), width=1)
    for i in range(28):
        if i % 7 not in (2, 6): d.rectangle(((i + 1) * 256 / 28 - 3, 0, (i + 1) * 256 / 28 + 3, 28), fill=(22, 16, 14))
    place('keys', im, 288, 896)
    # clock face
    im = Image.new('RGB', (80, 80), (88, 58, 30)); d = ImageDraw.Draw(im)
    d.ellipse((2, 2, 77, 77), fill=(196, 156, 80)); d.ellipse((8, 8, 71, 71), fill=(238, 228, 200))
    for i in range(12):
        a = i * math.pi / 6; d.line((40 + 25 * math.sin(a), 40 - 25 * math.cos(a), 40 + 30 * math.sin(a), 40 - 30 * math.cos(a)), fill=(40, 24, 14), width=3)
    d.line((40, 40, 40, 17), fill=(20, 12, 8), width=3); d.line((40, 40, 56, 46), fill=(20, 12, 8), width=4)
    place('clock', im, 544, 896)
    # paintings: a mesa sunset, and the black sun over it
    for k, (n, x0) in enumerate((('paint_land', 632), ('paint_noon', 760))):
        im = Image.new('RGB', (128, 96)); d = ImageDraw.Draw(im)
        for yy in range(96):
            t = yy / 70; top, bot = ((86, 60, 108), (250, 160, 70)) if k == 0 else ((24, 8, 18), (168, 52, 30))
            d.line((0, yy, 128, yy), fill=tuple(int(a + (b - a) * min(1, t)) for a, b in zip(top, bot)))
        if k == 0: d.ellipse((70, 28, 102, 60), fill=(255, 224, 140))
        else: d.ellipse((44, 10, 88, 54), fill=(232, 128, 40)); d.ellipse((48, 14, 84, 50), fill=(10, 4, 8))
        d.polygon([(0, 70), (14, 70), (22, 40), (44, 40), (52, 66), (80, 72), (92, 52), (112, 52), (128, 74), (128, 96), (0, 96)], fill=(104, 46, 34))
        d.rectangle((0, 76, 128, 96), fill=(66, 34, 22))
        d.line((104, 84, 104, 62), fill=(30, 40, 20), width=5); d.line((104, 74, 96, 74, 96, 66), fill=(30, 40, 20), width=4); d.line((104, 70, 112, 70, 112, 62), fill=(30, 40, 20), width=4)
        d.rectangle((0, 0, 127, 95), outline=(190, 144, 66), width=7); d.rectangle((7, 7, 120, 88), outline=(84, 52, 24), width=2)
        place(n, speckle(im, 260 + k, 0.2), x0, 896)
    # a woven parlour rug
    im = Image.new('RGB', (128, 96), (132, 38, 30)); d = ImageDraw.Draw(im)
    for m, c in ((0, (212, 170, 96)), (6, (44, 28, 30)), (12, (212, 170, 96)), (15, (132, 38, 30))): d.rectangle((m, m, 127 - m, 95 - m), fill=c)
    for i in range(10):
        xx = 8 + i * 12.4; d.polygon([(xx, 4), (xx + 4, 9), (xx, 14), (xx - 4, 9)], fill=(132, 38, 30)); d.polygon([(xx, 82), (xx + 4, 87), (xx, 92), (xx - 4, 87)], fill=(132, 38, 30))
    for r, c in ((30, (44, 28, 30)), (24, (206, 120, 52)), (16, (224, 196, 140)), (8, (60, 90, 96))): d.polygon([(64 - r * 1.5, 48), (64, 48 - r), (64 + r * 1.5, 48), (64, 48 + r)], fill=c)
    place('rug', speckle(im, 270, 0.25), 892, 896)
    # survey map of the Reach
    im = Image.new('RGB', (128, 96), (216, 190, 136)); d = ImageDraw.Draw(im); r2 = random.Random(5)
    for i in range(7):
        pts = [(r2.uniform(0, 128), r2.uniform(0, 96))]
        for j in range(6): pts.append((pts[-1][0] + r2.uniform(-22, 30), pts[-1][1] + r2.uniform(-18, 18)))
        d.line(pts, fill=(122, 84, 50) if i > 1 else (70, 100, 116), width=1 + (i < 2))
    for i in range(9):
        xx, yy = r2.uniform(12, 116), r2.uniform(12, 84); d.line((xx - 3, yy - 3, xx + 3, yy + 3), fill=(150, 34, 22), width=2); d.line((xx - 3, yy + 3, xx + 3, yy - 3), fill=(150, 34, 22), width=2)
    d.ellipse((98, 66, 120, 88), outline=(58, 30, 18), width=2); d.polygon([(109, 62), (113, 77), (109, 92), (105, 77)], fill=(58, 30, 18))
    place('map', speckle(im, 280, 0.3).resize((100, 76)), 288, 946)
    ATLAS.save(os.path.join(OUT, 'signs.jpg'), quality=76, optimize=True, progressive=True)
    json.dump(RECTS, open(os.path.join(HERE, 'atlas.json'), 'w'))
    print('signs', os.path.getsize(os.path.join(OUT, 'signs.jpg')))

NAMES = ('siding', 'boards', 'adobe', 'plaster', 'brick', 'shingle', 'tin', 'stone', 'floor', 'wallpaper', 'wood', 'cloth', 'metal', 'glass', 'straw', 'signs')
for f in (siding, boards, adobe, plaster, brick, shingle, tin, stone, floor, wallpaper, wood, cloth, metal, glass, straw, atlas):
    if not ONLY or f.__name__ in ONLY: f()
# pack js/town-tex.js
parts = []
for n in NAMES:
    parts.append('%s:"data:image/jpeg;base64,%s"' % (n, base64.b64encode(open(os.path.join(OUT, n + '.jpg'), 'rb').read()).decode()))
open(os.path.join(HERE, '..', '..', 'js', 'town-tex.js'), 'w', newline='\n').write(
    "// Hand-painted building textures for Sundown Reach (assets/town-src/paint_town.py): 512 px seamless tiles and one 1024 px\n// atlas of signs and pictures, embedded so WebGL can use them from a file:// page too.\nwindow.TOWN_TEX = {" + ','.join(parts) + '};\n')
print('town-tex.js', os.path.getsize(os.path.join(HERE, '..', '..', 'js', 'town-tex.js')))
