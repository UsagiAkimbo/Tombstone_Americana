# Hand-painted building materials for Sundown Reach 0.24 (same painter as the 0.20 ground): seamless 512 px tiles.
import os, sys, math, random
import numpy as np
sys.argv = [sys.argv[0], '__none__'] + sys.argv[1:]
os.environ.setdefault('TERR_OUT', '/tmp/terr_unused')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import paint_terrain as P
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
ONLY = sys.argv[2:]
N = P.N; C = P.C; lerp3 = P.lerp3; fbm = P.fbm; Canvas = P.Canvas; dabs = P.dabs; pebbles = P.pebbles; cracks = P.cracks; wrapblur = P.wrapblur
OUT = '/home/user/blend/out/town'
def save(rgb, name, sat=1.06, contrast=1.04, flatten=0.5):
    if flatten:
        im0 = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)); low = np.asarray(wrapblur(im0, 40), float); rgb = rgb - (low - low.reshape(-1, 3).mean(0)) * flatten
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)); im = ImageEnhance.Color(im).enhance(sat); im = ImageEnhance.Contrast(im).enhance(contrast)
    im = im.filter(ImageFilter.UnsharpMask(1.0, 40, 2))
    im.save(os.path.join(OUT, name + '.jpg'), quality=84, optimize=True, progressive=True)
    a = np.asarray(im, float) / 255; l = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    print(name, os.path.getsize(os.path.join(OUT, name + '.jpg')), 'lum %.3f' % float((l.reshape(-1, 3) @ [0.2126, 0.7152, 0.0722]).mean()))
y, x = np.mgrid[0:N, 0:N] / N

def siding():   # painted clapboard, 8 boards a tile; light paint so each building's colour can tint it
    rows = 8; v = (y * rows) % 1.0; row = np.floor(y * rows)
    base = np.full((N, N, 3), 0.0) + C('#e4dccb')
    shade = 0.82 + v * 0.22                                   # each board catches more light at its lower edge (lapped)
    lip = np.clip(1 - v / 0.07, 0, 1)                         # shadow under the board above
    rgb = base * shade[..., None] * (1 - lip[..., None] * 0.45)
    rng = np.random.RandomState(3); rv = rng.uniform(0.94, 1.04, rows)
    rgb *= rv[row.astype(int) % rows][..., None]
    peel = np.clip((fbm(31, 5) * 0.55 + fbm(32, 24) * 0.45 - 0.66) * 7, 0, 1) * 0.55
    peel *= np.clip(v * 1.6, 0, 1)                          # paint wears off along the board edges first
    grime = np.clip(fbm(36, 3) - 0.35, 0, 1) * 0.18
    rgb = rgb * (1 - grime[..., None])
    rgb = rgb * (1 - peel[..., None]) + lerp3(C('#9a8a74'), C('#b4a48a'), fbm(33, 30)) * peel[..., None]
    cv = Canvas(rgb)
    def joints(d, ox, oy):
        r2 = random.Random(34)
        for i in range(rows):
            for k in range(2):
                xx = r2.uniform(0, N); y0 = i * N / rows
                d.line((xx + ox, y0 + oy + 3, xx + ox, y0 + N / rows + oy), fill=(80, 64, 48, 150), width=2)
                for ny in (y0 + 10, y0 + N / rows - 8): d.ellipse((xx - 8 + ox, ny + oy, xx - 5 + ox, ny + 3 + oy), fill=(60, 50, 40, 160))
    cv.add(cv.stamp(joints), blur=0.4)
    dabs(cv, 35, 500, ['#ece4d4', '#d8d0bc', '#f2ead8'], (10, 30), ang=0.0, alpha=(25, 60))
    save(cv.arr(), 'siding', sat=1.0, flatten=0.3)

def boards():   # board and batten, raw weathered wood
    cols = 6; u = (x * cols) % 1.0; col = np.floor(x * cols).astype(int)
    rng = np.random.RandomState(5); tone = rng.uniform(0.85, 1.1, cols)
    grain = fbm(41, 2) * 0.4 + np.sin((x * 90 + fbm(42, 3) * 6) * 2) * 0.08 + fbm(43, 40) * 0.25
    rgb = lerp3(C('#6e5a46'), C('#a08a70'), np.clip(grain + 0.35, 0, 1)) * tone[col % cols][..., None]
    gap = np.clip(1 - np.abs(u - 0.0) / 0.03, 0, 1) + np.clip(1 - np.abs(u - 1.0) / 0.03, 0, 1)
    rgb *= (1 - gap[..., None] * 0.6)
    batten = np.clip(1 - np.abs(((x * cols + 0.5) % 1.0) - 0.5) / 0.08, 0, 1) * 0
    cv = Canvas(rgb)
    def knots(d, ox, oy):
        r2 = random.Random(44)
        for i in range(14):
            xx, yy = r2.uniform(0, N), r2.uniform(0, N); r = r2.uniform(3, 7)
            d.ellipse((xx - r + ox, yy - r * 1.6 + oy, xx + r + ox, yy + r * 1.6 + oy), fill=(70, 54, 40, 200)); d.ellipse((xx - r * 0.4 + ox, yy - r * 0.6 + oy, xx + r * 0.4 + ox, yy + r * 0.6 + oy), fill=(50, 38, 28, 220))
        for i in range(cols):
            for ny in (30, 270): xx = (i + 0.5) * N / cols; d.ellipse((xx - 3 + ox, ny + oy, xx + 1 + ox, ny + 4 + oy), fill=(40, 36, 34, 220))
    cv.add(cv.stamp(knots), blur=0.5)
    dabs(cv, 45, 700, ['#8a7660', '#b0987c', '#6a5644'], (14, 40), ang=math.pi / 2, alpha=(20, 60))
    save(cv.arr(), 'boards', flatten=0.4)

def adobe():
    n = fbm(51, 3); rgb = lerp3(C('#c8a278'), C('#e2c49a'), n) * (0.92 + fbm(52, 14)[..., None] * 0.14)
    hole = np.clip((fbm(53, 5) * 0.7 + fbm(54, 18) * 0.3 - 0.64) * 10, 0, 1)
    by = (y * 10) % 1.0; bx = (x * 5 + np.floor(y * 10) * 0.5) % 1.0
    brick = lerp3(C('#9a6a44'), C('#b07c52'), fbm(55, 24)) * (1 - (np.clip(1 - np.minimum(by, 1 - by) / 0.06, 0, 1) + np.clip(1 - np.minimum(bx, 1 - bx) / 0.03, 0, 1)).clip(0, 1)[..., None] * 0.35)
    rgb = rgb * (1 - hole[..., None]) + brick * hole[..., None]
    rim = np.clip(1 - np.abs(hole - 0.08) / 0.08, 0, 1); rgb *= (1 - rim[..., None] * 0.25)
    cv = Canvas(rgb); dabs(cv, 56, 900, ['#d8b88c', '#ecd2a8', '#c09a70'], (8, 24), alpha=(25, 70)); cracks(cv, 57, 10, (120, 90, 62, 170), (20, 60), 1)
    save(cv.arr(), 'adobe', flatten=0.5)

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

def wallpaper():  # an original faded pattern: small lozenges and dots in rows, water stains
    rgb = np.full((N, N, 3), 0.0) + C('#b89a78')
    cv = Canvas(rgb * (0.95 + fbm(111, 8)[..., None] * 0.1))
    def pat(d, ox, oy):
        s = N / 8
        for i in range(8):
            for j in range(8):
                cx, cy = i * s + (s / 2 if j % 2 else 0), j * s + s / 2
                d.polygon([(cx + ox, cy - 14 + oy), (cx + 9 + ox, cy + oy), (cx + ox, cy + 14 + oy), (cx - 9 + ox, cy + oy)], fill=(140, 100, 72, 150))
                d.ellipse((cx - 2 + ox, cy - 2 + oy, cx + 2 + ox, cy + 2 + oy), fill=(214, 190, 150, 200))
        for i in range(8): d.line((i * s + ox, oy, i * s + ox, N + oy), fill=(160, 124, 92, 60), width=2)
    cv.add(cv.stamp(pat), blur=0.6)
    a = cv.arr(); stain = np.clip((fbm(112, 4) - 0.6) * 3, 0, 1); a *= (1 - stain[..., None] * 0.18)
    save(a, 'wallpaper', sat=0.95, flatten=0.3)

def wood():
    grain = fbm(121, 2) * 0.4 + np.sin((x * 160 + fbm(122, 3) * 7) * 1.5) * 0.08 + fbm(123, 40) * 0.25
    rgb = lerp3(C('#6a4628'), C('#9a6c40'), np.clip(grain + 0.35, 0, 1))
    cv = Canvas(rgb); dabs(cv, 124, 700, ['#7a5434', '#a8784a', '#5a3a20'], (14, 44), ang=math.pi / 2, alpha=(20, 55))
    save(cv.arr(), 'wood', flatten=0.3)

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

for f in (siding, boards, adobe, brick, shingle, tin, stone, floor, wallpaper, wood, cloth, metal, glass):
    if not ONLY or f.__name__ in ONLY: f()
