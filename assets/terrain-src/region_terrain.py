# Region ground textures for Sundown Reach (0.50): a palette of its own for every region, painted the same way as
# paint_terrain.py (seamless 512 px tiles, brightness doubles as height). Usage: python3 region_terrain.py [names...]
# Writes TERR_OUT/<name>.jpg; tools/pack_terrain.py turns them into js/terrain/<name>.js, loaded only when a region needs them.
import os, sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'paint_terrain.py')).read()
exec(_src[:_src.index('def sand():')])       # the shared helpers: fbm, Canvas, dabs, pebbles, cracks, tufts, voronoi, finish

TARGET.update({'meadow': 0.2, 'maple': 0.14, 'schist': 0.2, 'belgian': 0.16, 'needles': 0.13, 'pinesand': 0.5, 'sewerbrick': 0.1,
  'slime': 0.08, 'bayougrass': 0.16, 'blackmud': 0.07, 'shell': 0.45, 'redbrick': 0.15, 'silt': 0.24, 'marsh': 0.2, 'tallgrass': 0.24,
  'loam': 0.06, 'sandstone': 0.38, 'shawnee': 0.24, 'planks': 0.16, 'dunesand': 0.5, 'marram': 0.32, 'limestone': 0.3, 'bluegrass': 0.18,
  'northgrass': 0.14, 'birchleaf': 0.2, 'lichen': 0.2, 'wheat': 0.34, 'redclay': 0.16, 'pinestraw': 0.16, 'peat': 0.06, 'beach': 0.56,
  'oakleaf': 0.11, 'broomsedge': 0.22, 'caliche': 0.46, 'alfalfa': 0.2, 'adobe': 0.3, 'saltpan': 0.62})
FLATTEN.update({k: 0.7 for k in ['meadow', 'maple', 'needles', 'pinesand', 'slime', 'bayougrass', 'blackmud', 'shell', 'silt', 'marsh', 'tallgrass',
  'loam', 'dunesand', 'marram', 'bluegrass', 'northgrass', 'birchleaf', 'wheat', 'redclay', 'pinestraw', 'peat', 'beach', 'oakleaf', 'broomsedge',
  'caliche', 'alfalfa', 'adobe', 'saltpan']})
FLATTEN.update({'schist': 0.4, 'belgian': 0.5, 'sewerbrick': 0.5, 'redbrick': 0.5, 'sandstone': 0.3, 'shawnee': 0.3, 'planks': 0.4, 'limestone': 0.4, 'lichen': 0.4})

# ---------------- shared painters ----------------
def litter(cv, seed, n, cols, size=(4, 9), shape='leaf', alpha=235):
    """fallen leaves (lens shapes), lobed maple leaves or needles, wrapped"""
    def f(d, ox, oy):
        r2 = random.Random(seed)
        for i in range(n):
            x, y = r2.uniform(0, N), r2.uniform(0, N); L = r2.uniform(*size); a = r2.uniform(0, math.pi * 2); c = r2.choice(cols)
            c = tuple(int(max(0, min(255, v * r2.uniform(0.85, 1.12)))) for v in c) + (alpha,)
            dx, dy = math.cos(a) * L, math.sin(a) * L
            if shape == 'needle':
                d.line((x - dx + ox, y - dy + oy, x + dx + ox, y + dy + oy), fill=c, width=2)
                d.line((x - dx + ox, y - dy + oy - 1, x + dx * 0.2 + ox, y + dy * 0.2 + oy - 1), fill=tuple(min(255, int(v * 1.25)) for v in c[:3]) + (140,), width=1)
            elif shape == 'maple':
                for k in range(5):
                    b = a + k * 1.2566; ex, ey = math.cos(b) * L, math.sin(b) * L
                    d.polygon([(x + ox, y + oy), (x + ex * 0.5 - ey * 0.3 + ox, y + ey * 0.5 + ex * 0.3 + oy), (x + ex + ox, y + ey + oy), (x + ex * 0.5 + ey * 0.3 + ox, y + ey * 0.5 - ex * 0.3 + oy)], fill=c)
            else:
                d.polygon([(x - dx + ox, y - dy + oy), (x + dy * 0.42 + ox, y - dx * 0.42 + oy), (x + dx + ox, y + dy + oy), (x - dy * 0.42 + ox, y + dx * 0.42 + oy)], fill=c)
                d.line((x - dx * 0.9 + ox, y - dy * 0.9 + oy, x + dx * 0.9 + ox, y + dy * 0.9 + oy), fill=tuple(int(v * 0.7) for v in c[:3]) + (120,), width=1)
    cv.add(cv.stamp(f), blur=0.4)

def blades(cv, seed, n, cols, h=(8, 20), lean=0.5, width=2):
    """long single grass blades, mostly upright"""
    def f(d, ox, oy):
        r2 = random.Random(seed)
        for i in range(n):
            x, y = r2.uniform(0, N), r2.uniform(0, N); L = r2.uniform(*h); a = -math.pi / 2 + r2.uniform(-lean, lean); c = C(r2.choice(cols)) * r2.uniform(0.85, 1.12)
            x1, y1 = x + math.cos(a) * L, y + math.sin(a) * L
            d.line((x + ox, y + oy, x1 + ox, y1 + oy), fill=tuple(int(min(255, v)) for v in c) + (215,), width=width)
    cv.add(cv.stamp(f), blur=0.3)

def specks(rgb, seed, cells, thr, col, k=1.0):
    m = (fbm(seed, cells, 2) > thr)[..., None]; return rgb * (1 - m * k) + np.array(col, float) * m * k

def bricks(seed, bw, bh, base, mortar, herring=False, jit=0.18, gapw=2.0):
    """running-bond (or herringbone) bricks; bw and bh divide 512"""
    y, x = np.mgrid[0:N, 0:N].astype(float)
    rng = np.random.RandomState(seed)
    if herring:
        u = (x + y) / math.sqrt(2); v = (y - x) / math.sqrt(2)
        cellv = np.floor(v / bh); shift = (cellv % 2) * bw / 2; cellu = np.floor((u + shift) / bw)
        fu = (u + shift) % bw; fv = v % bh
    else:
        row = np.floor(y / bh); shift = (row % 2) * bw / 2; col = np.floor(((x + shift) % N) / bw)
        cellu, cellv = col, row; fu = (x + shift) % bw; fv = y % bh
    key = (cellu.astype(int) * 7919 + cellv.astype(int) * 104729) % 4093
    tones = rng.rand(4096)[key]
    rgb = base[None, None, :] * (1 - jit + tones[..., None] * jit * 2)
    edge = np.minimum(np.minimum(fu, bw - fu), np.minimum(fv, bh - fv))
    m = np.clip((edge - gapw * 0.5) / 1.6, 0, 1)
    bevel = np.clip(edge / 5, 0, 1)
    rgb = rgb * (0.8 + bevel[..., None] * 0.25)
    return rgb * m[..., None] + mortar[None, None, :] * (1 - m[..., None])

def grassbase(seed, dark, light, mottle=0.16):
    n = fbm(seed, 3); m = fbm(seed + 1, 14)
    return lerp3(C(dark), C(light), np.clip(n * 1.1 - 0.05, 0, 1)) * (1 - mottle / 2 + m[..., None] * mottle)

def flowers(cv, seed, n, cols, r=1.6):
    def f(d, ox, oy):
        r2 = random.Random(seed)
        for i in range(n):
            x, y = r2.uniform(0, N), r2.uniform(0, N); c = r2.choice(cols)
            d.ellipse((x - r + ox, y - r + oy, x + r + ox, y + r + oy), fill=c + (220,))
    cv.add(cv.stamp(f), blur=0.3)

def ripples(rgb, seed, freq, amp, ang=0.3):
    y, x = np.mgrid[0:N, 0:N].astype(float)
    wob = fbm(seed, 4) * 2.5
    kx, ky = round(freq * math.cos(ang)), round(freq * math.sin(ang))     # whole cycles along each axis, so the tile stays seamless
    ph = (x * kx + y * ky) / N * 2 * math.pi + wob
    return rgb * (1 + np.sin(ph)[..., None] * amp)

# ---------------- the Hudson Valley and New York ----------------
def meadow():
    cv = Canvas(grassbase(201, '#3e5a28', '#6e8e3e'))
    dabs(cv, 202, 1500, ['#4e7034', '#6a8a3c', '#82a04c', '#3e5a26'], (5, 14), ang=-math.pi / 2)
    tufts(cv, 203, 300, '#2e5018', '#4e7c2a', '#94bc54', (8, 16), (5, 9))
    def clover(d, ox, oy):
        r2 = random.Random(204)
        for i in range(160):
            x, y = r2.uniform(0, N), r2.uniform(0, N)
            for k in range(3):
                a = k * 2.09 + r2.uniform(0, 1); d.ellipse((x + math.cos(a) * 2.2 - 2 + ox, y + math.sin(a) * 2.2 - 2 + oy, x + math.cos(a) * 2.2 + 2 + ox, y + math.sin(a) * 2.2 + 2 + oy), fill=(70, 120, 50, 200))
    cv.add(cv.stamp(clover), blur=0.3)
    flowers(cv, 205, 90, [(240, 220, 70), (250, 250, 240), (230, 200, 60)])
    return finish(cv.arr(), 'meadow', sat=0.92)

def maple():
    rgb = lerp3(C('#3a2a1a'), C('#5a3e22'), fbm(211, 4))
    cv = Canvas(rgb)
    litter(cv, 212, 900, [(190, 60, 30), (210, 110, 30), (220, 160, 40), (160, 40, 30), (180, 140, 60), (120, 70, 30)], (5, 9), 'maple')
    litter(cv, 213, 500, [(150, 90, 40), (110, 70, 30), (170, 120, 50)], (4, 7), 'leaf')
    pebbles(cv, 214, 16, ['#6a6660', '#58544c'], (2, 4))
    return finish(cv.arr(), 'maple', sat=0.95)

def schist():
    # Manhattan schist: grey-blue, banded, with mica that glints and a little rust
    n = fbm(221, 4); f = fbm(222, 16)
    y, x = np.mgrid[0:N, 0:N].astype(float)
    band = np.sin((y * 6 + x * 1) / N * 2 * math.pi + fbm(223, 3) * 6) * 0.5 + 0.5
    rgb = lerp3(C('#4a4e56'), C('#8a8e94'), np.clip(n * 0.6 + band * 0.35 + f * 0.15, 0, 1))
    rgb = specks(rgb, 224, 96, 0.8, (210, 210, 200), 0.5)
    rust = np.clip((fbm(225, 6) - 0.72) * 4, 0, 1); rgb = rgb * (1 - rust[..., None] * 0.4) + np.array([120, 74, 40]) * rust[..., None] * 0.4
    cv = Canvas(rgb)
    dabs(cv, 226, 500, ['#5e626a', '#9a9ea4', '#4a4e54'], (14, 30), ang=0.24, alpha=(30, 80))
    cracks(cv, 227, 16, (30, 32, 36, 200), (40, 90), 2, hl=(170, 172, 176, 100))
    return finish(cv.arr(), 'schist', sat=0.9)

def belgian():
    # Belgian block: rectangular granite setts in straight rows
    rgb = bricks(231, 32, 16, C('#7a7870'), C('#3a3630'), jit=0.22, gapw=2.6)
    rgb = rgb * (0.9 + fbm(232, 10)[..., None] * 0.2)
    rgb = specks(rgb, 233, 64, 0.78, (150, 146, 136), 0.35)
    cv = Canvas(rgb)
    dabs(cv, 234, 200, ['#5a564e', '#8a867c'], (6, 12), alpha=(20, 50))
    return finish(cv.arr(), 'belgian', sat=0.9)

# ---------------- the Pine Barrens ----------------
def pinesand():
    n = fbm(241, 4)
    rgb = lerp3(C('#c8c0ac'), C('#ece6d6'), n)
    rgb = specks(rgb, 242, 128, 0.8, (90, 80, 70), 0.6)
    cv = Canvas(rgb)
    litter(cv, 243, 260, [(150, 100, 50), (120, 80, 40), (170, 120, 70)], (7, 13), 'needle', 200)
    tufts(cv, 244, 40, '#4a5a30', '#6a7a40', '#9aaa60', (6, 12), (4, 7))
    return finish(cv.arr(), 'pinesand', sat=0.9)

def needles():
    rgb = lerp3(C('#3a2818'), C('#6a4826'), fbm(251, 4))
    cv = Canvas(rgb)
    litter(cv, 252, 2600, [(150, 90, 40), (170, 110, 50), (120, 70, 34), (190, 130, 70), (100, 60, 30)], (6, 12), 'needle')
    def cones(d, ox, oy):
        r2 = random.Random(253)
        for i in range(18):
            x, y = r2.uniform(0, N), r2.uniform(0, N); a = r2.uniform(0, math.pi)
            for k in range(6): d.ellipse((x + math.cos(a) * k * 2 - 3 + ox, y + math.sin(a) * k * 2 - 3 + oy, x + math.cos(a) * k * 2 + 3 + ox, y + math.sin(a) * k * 2 + 3 + oy), fill=(90 + k * 6, 60 + k * 4, 30, 255))
    cv.add(cv.stamp(cones), blur=0.4)
    return finish(cv.arr(), 'needles', sat=0.9)

def peat():
    rgb = lerp3(C('#1e1610'), C('#3e2c1c'), fbm(261, 4))
    wet = np.clip((fbm(262, 5) - 0.62) * 4, 0, 1); rgb = rgb * (1 - wet[..., None] * 0.4) + np.array([30, 26, 18]) * wet[..., None] * 0.4
    cv = Canvas(rgb)
    # sphagnum: little star-shaped tufts of green and rust
    def moss(d, ox, oy):
        r2 = random.Random(263)
        for i in range(700):
            x, y = r2.uniform(0, N), r2.uniform(0, N); c = r2.choice([(90, 120, 50), (120, 140, 60), (140, 80, 50), (70, 96, 40)]); s = r2.uniform(1.5, 3.5)
            d.ellipse((x - s + ox, y - s + oy, x + s + ox, y + s + oy), fill=c + (200,))
    cv.add(cv.stamp(moss), blur=0.5)
    litter(cv, 264, 200, [(110, 70, 40), (80, 50, 30)], (5, 10), 'needle')
    return finish(cv.arr(), 'peat', sat=1.0)

# ---------------- the Bowery Below ----------------
def sewerbrick():
    rgb = bricks(271, 32, 12, C('#6a3a2a'), C('#2a2620'), jit=0.25)
    grime = fbm(272, 6); rgb = rgb * (0.6 + grime[..., None] * 0.5)
    slime = np.clip((fbm(273, 5) - 0.6) * 3, 0, 1); rgb = rgb * (1 - slime[..., None] * 0.5) + np.array([50, 70, 40]) * slime[..., None] * 0.5
    cv = Canvas(rgb)
    dabs(cv, 274, 200, ['#3a2a20', '#5a3a2a'], (6, 14), alpha=(30, 70))
    return finish(cv.arr(), 'sewerbrick', sat=0.9)

def slime():
    rgb = lerp3(C('#1a1a14'), C('#3a3a28'), fbm(281, 4))
    wet = np.clip((fbm(282, 4) - 0.5) * 3, 0, 1); rgb = rgb * (1 - wet[..., None] * 0.3) + np.array([40, 60, 34]) * wet[..., None] * 0.3
    cv = Canvas(rgb)
    dabs(cv, 283, 500, ['#2a2a1e', '#3e4a2a', '#1e1e16'], (8, 22), alpha=(40, 90))
    pebbles(cv, 284, 40, ['#4a4640', '#3a3630'], (2, 5))
    return finish(cv.arr(), 'slime', sat=1.0)

# ---------------- Louisiana ----------------
def bayougrass():
    cv = Canvas(grassbase(291, '#2a4a1e', '#4e7a2e'))
    dabs(cv, 292, 1400, ['#3a6226', '#4e7a30', '#2e5020', '#5a8436'], (6, 16), ang=-math.pi / 2)
    blades(cv, 293, 900, ['#2e5a1e', '#467a2a', '#5e9438'], (8, 18), 0.6)
    flowers(cv, 294, 30, [(240, 240, 230), (180, 140, 220)])
    return finish(cv.arr(), 'bayougrass', sat=0.95)

def blackmud():
    rgb = lerp3(C('#16120e'), C('#3a2e22'), fbm(301, 3))
    pud = np.clip((fbm(302, 4) - 0.62) * 5, 0, 1)
    rgb = rgb * (1 - pud[..., None]) + np.array([40, 44, 40]) * pud[..., None]    # standing water shows sky
    cv = Canvas(rgb)
    dabs(cv, 303, 600, ['#2a2018', '#3e3024', '#1a1410'], (8, 20), alpha=(40, 100))
    def prints(d, ox, oy):        # bird and gator tracks
        r2 = random.Random(304)
        for i in range(40):
            x, y = r2.uniform(0, N), r2.uniform(0, N); a = r2.uniform(0, 6.28)
            for k in (-0.5, 0, 0.5): d.line((x + ox, y + oy, x + math.cos(a + k) * 6 + ox, y + math.sin(a + k) * 6 + oy), fill=(14, 10, 8, 160), width=2)
    cv.add(cv.stamp(prints), blur=0.4)
    return finish(cv.arr(), 'blackmud', sat=1.0)

def shell():
    rgb = lerp3(C('#a8a298'), C('#d8d2c4'), fbm(311, 4))
    cv = Canvas(rgb)
    def frags(d, ox, oy):
        r2 = random.Random(312)
        for i in range(1800):
            x, y = r2.uniform(0, N), r2.uniform(0, N); s = r2.uniform(1.5, 5); a = r2.uniform(0, 6.28); v = r2.uniform(0.7, 1.08)
            c = tuple(int(min(255, k * v)) for k in r2.choice([(230, 226, 214), (200, 196, 186), (170, 160, 150), (220, 210, 200), (150, 150, 146)]))
            pts = [(x + math.cos(a + k * 2.1) * s * r2.uniform(0.5, 1.1) + ox, y + math.sin(a + k * 2.1) * s * r2.uniform(0.5, 1.1) + oy) for k in range(3)]
            d.polygon(pts, fill=c + (255,)); d.line(pts[:2], fill=(90, 86, 80, 120), width=1)
    cv.add(cv.stamp(frags), blur=0.4)
    return finish(cv.arr(), 'shell', sat=0.8)

def redbrick():
    rgb = bricks(321, 32, 16, C('#8a4630'), C('#6a645a'), herring=True, jit=0.22)
    rgb = rgb * (0.85 + fbm(322, 8)[..., None] * 0.25)
    moss = np.clip((fbm(323, 6) - 0.7) * 3, 0, 1); rgb = rgb * (1 - moss[..., None] * 0.4) + np.array([60, 80, 40]) * moss[..., None] * 0.4
    cv = Canvas(rgb)
    dabs(cv, 324, 200, ['#6a3424', '#9a5a40'], (6, 12), alpha=(20, 50))
    return finish(cv.arr(), 'redbrick', sat=0.95)

def silt():
    rgb = lerp3(C('#8a8070'), C('#b0a690'), fbm(331, 4)) * (0.92 + fbm(332, 12)[..., None] * 0.14)
    cv = Canvas(rgb)
    cracks(cv, 333, 60, (70, 62, 52, 220), (30, 70), 2, hl=(200, 192, 176, 90))
    def drift(d, ox, oy):
        r2 = random.Random(334)
        for i in range(60):
            x, y = r2.uniform(0, N), r2.uniform(0, N); L = r2.uniform(8, 20); a = r2.uniform(0, 6.28)
            d.line((x + ox, y + oy, x + math.cos(a) * L + ox, y + math.sin(a) * L + oy), fill=(80, 60, 40, 180), width=2)
    cv.add(cv.stamp(drift), blur=0.5)
    return finish(cv.arr(), 'silt', sat=0.9)

def marsh():
    rgb = lerp3(C('#4a5a2a'), C('#8a9448'), fbm(341, 3))
    cv = Canvas(rgb)
    blades(cv, 342, 3200, ['#5a6e2e', '#7a8a3a', '#9aa24a', '#b0a860', '#4a5a26'], (10, 24), 0.25, 2)
    def water(d, ox, oy):
        r2 = random.Random(343)
        for i in range(14):
            x, y = r2.uniform(0, N), r2.uniform(0, N); rx, ry = r2.uniform(10, 26), r2.uniform(5, 12)
            d.ellipse((x - rx + ox, y - ry + oy, x + rx + ox, y + ry + oy), fill=(50, 56, 46, 90))
    cv.add(cv.stamp(water), blur=3)
    return finish(cv.arr(), 'marsh', sat=0.9)

def oakleaf():
    rgb = lerp3(C('#2e2216'), C('#523a22'), fbm(351, 4))
    cv = Canvas(rgb)
    litter(cv, 352, 1400, [(120, 80, 40), (100, 66, 34), (140, 96, 50), (80, 60, 30), (90, 90, 46)], (3, 7), 'leaf')
    def acorns(d, ox, oy):
        r2 = random.Random(353)
        for i in range(60):
            x, y = r2.uniform(0, N), r2.uniform(0, N); d.ellipse((x - 2 + ox, y - 3 + oy, x + 2 + ox, y + 3 + oy), fill=(110, 76, 40, 255)); d.ellipse((x - 2.5 + ox, y - 4 + oy, x + 2.5 + ox, y - 1 + oy), fill=(70, 50, 30, 255))
    cv.add(cv.stamp(acorns), blur=0.3)
    tufts(cv, 354, 40, '#2a4a1a', '#4a6a26', '#6a8a38', (6, 12), (4, 7))
    return finish(cv.arr(), 'oakleaf', sat=0.85)

# ---------------- Illinois ----------------
def tallgrass():
    rgb = lerp3(C('#6a6a34'), C('#a49c56'), fbm(361, 3))
    cv = Canvas(rgb)
    blades(cv, 362, 2600, ['#7a7a3a', '#9a9446', '#b8a85a', '#6a7434', '#8a6a3a'], (12, 28), 0.35, 2)
    def heads(d, ox, oy):
        r2 = random.Random(363)
        for i in range(300):
            x, y = r2.uniform(0, N), r2.uniform(0, N); c = r2.choice([(190, 160, 90), (160, 110, 70), (210, 190, 120)])
            d.ellipse((x - 1.2 + ox, y - 3 + oy, x + 1.2 + ox, y + 3 + oy), fill=c + (230,))
    cv.add(cv.stamp(heads), blur=0.3)
    flowers(cv, 364, 40, [(170, 110, 200), (230, 190, 60)])
    return finish(cv.arr(), 'tallgrass', sat=0.9)

def loam():
    rgb = lerp3(C('#16100a'), C('#3a2a1c'), fbm(371, 3))
    rgb = ripples(rgb, 372, 24, 0.12, 0.0)        # plough furrows
    cv = Canvas(rgb)
    dabs(cv, 373, 500, ['#2a1e14', '#3e2e1e', '#1a120c'], (6, 14), alpha=(40, 90))
    pebbles(cv, 374, 30, ['#4a4038', '#3a3028'], (2, 4))
    tufts(cv, 375, 30, '#2a3a18', '#3e5a22', '#5e7a30', (5, 10), (3, 6))
    return finish(cv.arr(), 'loam', sat=1.0)

def sandstone():
    # St. Peter sandstone: soft cream and buff in thin beds
    y, x = np.mgrid[0:N, 0:N].astype(float)
    bed = np.sin(y / N * 2 * math.pi * 9 + fbm(381, 3) * 4) * 0.5 + 0.5
    rgb = lerp3(C('#a48a62'), C('#e0cca0'), np.clip(fbm(382, 4) * 0.6 + bed * 0.4, 0, 1))
    cv = Canvas(rgb)
    dabs(cv, 383, 600, ['#b89c70', '#d4bc90', '#9a7e58'], (16, 36), ang=0.0, alpha=(30, 80))
    cracks(cv, 384, 14, (90, 70, 50, 180), (40, 90), 2, hl=(240, 226, 196, 90))
    return finish(cv.arr(), 'sandstone', sat=0.95)

def shawnee():
    # the Garden of the Gods: orange and rust sandstone banded with iron, pitted by weather
    y, x = np.mgrid[0:N, 0:N].astype(float)
    band = np.sin((y * 5 + x * 1) / N * 2 * math.pi + fbm(391, 3) * 5) * 0.5 + 0.5
    rgb = lerp3(C('#7a4a2a'), C('#c08a5a'), np.clip(fbm(392, 4) * 0.5 + band * 0.5, 0, 1))
    pits = (fbm(393, 48) > 0.76)[..., None]; rgb = rgb * (1 - pits * 0.35)
    cv = Canvas(rgb)
    dabs(cv, 394, 500, ['#9a5e34', '#b07a4a', '#6a3e24'], (14, 30), ang=0.15, alpha=(30, 80))
    cracks(cv, 395, 12, (60, 36, 20, 200), (40, 90), 2, hl=(220, 170, 120, 90))
    return finish(cv.arr(), 'shawnee', sat=0.95)

def planks():
    # plank sidewalks and wharves: boards running one way, nail heads and gaps
    y, x = np.mgrid[0:N, 0:N].astype(float)
    board = np.floor(y / 32); rng = np.random.RandomState(401); tone = rng.rand(32)[board.astype(int) % 32]
    grain = np.sin(x / N * 2 * math.pi * 40 + fbm(402, 6) * 8 + board * 1.7) * 0.5 + 0.5
    rgb = lerp3(C('#4a3624'), C('#86684a'), np.clip(tone * 0.6 + grain * 0.25 + fbm(403, 8) * 0.15, 0, 1))
    gap = np.clip((np.minimum(y % 32, 32 - y % 32) - 1) / 1.5, 0, 1); rgb = rgb * (0.25 + gap[..., None] * 0.75)
    cv = Canvas(rgb)
    def nails(d, ox, oy):
        r2 = random.Random(404)
        for row in range(16):
            for k in range(4):
                xx = (row * 37 + k * 128 + 20) % N; yy = row * 32 + 6
                for dy in (0, 20): d.ellipse((xx - 1.5 + ox, yy + dy - 1.5 + oy, xx + 1.5 + ox, yy + dy + 1.5 + oy), fill=(30, 28, 26, 230))
    cv.add(cv.stamp(nails), blur=0.2)
    return finish(cv.arr(), 'planks', sat=0.9)

def dunesand():
    rgb = lerp3(C('#c4b494'), C('#e8dcc0'), fbm(411, 4))
    rgb = ripples(rgb, 412, 22, 0.05, 0.4)
    rgb = specks(rgb, 413, 128, 0.82, (110, 100, 90), 0.5)
    cv = Canvas(rgb)
    return finish(cv.arr(), 'dunesand', sat=0.9)

def marram():
    rgb = lerp3(C('#a89a74'), C('#d4c8a0'), fbm(421, 4))
    cv = Canvas(rgb)
    def clumps(d, ox, oy):
        r2 = random.Random(422)
        for i in range(160):
            x, y = r2.uniform(0, N), r2.uniform(0, N)
            for b in range(r2.randint(8, 16)):
                a = -math.pi / 2 + r2.uniform(-1.1, 1.1); L = r2.uniform(10, 24); c = r2.choice([(110, 130, 70), (140, 150, 80), (170, 160, 100), (90, 110, 60)])
                d.line((x + ox, y + oy, x + math.cos(a) * L + ox, y + math.sin(a) * L * 0.7 + oy), fill=c + (230,), width=2)
    cv.add(cv.stamp(clumps), blur=0.3)
    return finish(cv.arr(), 'marram', sat=0.95)

# ---------------- the North ----------------
def northgrass():
    cv = Canvas(grassbase(431, '#2a4022', '#4a6634'))
    dabs(cv, 432, 1300, ['#344e28', '#46623a', '#2a4020', '#567040'], (5, 14), ang=-math.pi / 2)
    tufts(cv, 433, 260, '#22401a', '#3a5e28', '#6a8a48', (8, 16), (5, 9))
    def ferns(d, ox, oy):
        r2 = random.Random(434)
        for i in range(60):
            x, y = r2.uniform(0, N), r2.uniform(0, N); a = r2.uniform(0, 6.28); L = r2.uniform(10, 18)
            for k in range(8):
                t = k / 8; px, py = x + math.cos(a) * L * t, y + math.sin(a) * L * t; w = (1 - t) * 5
                for s in (-1, 1): d.line((px + ox, py + oy, px + math.cos(a + s * 1.3) * w + ox, py + math.sin(a + s * 1.3) * w + oy), fill=(70, 110, 50, 220), width=1)
    cv.add(cv.stamp(ferns), blur=0.3)
    return finish(cv.arr(), 'northgrass', sat=0.9)

def birchleaf():
    rgb = lerp3(C('#3a2e1c'), C('#5e4a2a'), fbm(441, 4))
    cv = Canvas(rgb)
    litter(cv, 442, 1500, [(220, 180, 60), (200, 160, 50), (230, 200, 90), (170, 130, 50), (150, 110, 40)], (3, 6), 'leaf')
    def twigs(d, ox, oy):
        r2 = random.Random(443)
        for i in range(40):
            x, y = r2.uniform(0, N), r2.uniform(0, N); a = r2.uniform(0, 6.28); L = r2.uniform(10, 24)
            d.line((x + ox, y + oy, x + math.cos(a) * L + ox, y + math.sin(a) * L + oy), fill=(230, 226, 214, 230), width=2)
    cv.add(cv.stamp(twigs), blur=0.3)
    return finish(cv.arr(), 'birchleaf', sat=0.95)

def lichen():
    n = fbm(451, 4); f = fbm(452, 20)
    rgb = lerp3(C('#5a5a58'), C('#96948c'), np.clip(n * 0.8 + f * 0.3, 0, 1))
    rgb = specks(rgb, 453, 64, 0.72, (60, 58, 56), 0.5)
    cv = Canvas(rgb)
    def spots(d, ox, oy):
        r2 = random.Random(454)
        for i in range(260):
            x, y = r2.uniform(0, N), r2.uniform(0, N); s = r2.uniform(3, 12); c = r2.choice([(200, 140, 50), (160, 170, 120), (190, 196, 170), (80, 110, 50)])
            for k in range(5): cx, cy, rr = x + r2.uniform(-s, s), y + r2.uniform(-s, s), s * r2.uniform(0.3, 0.7); d.ellipse((cx - rr + ox, cy - rr + oy, cx + rr + ox, cy + rr + oy), fill=c + (150,))
    cv.add(cv.stamp(spots), blur=0.8)
    cracks(cv, 455, 18, (40, 40, 38, 200), (30, 80), 2, hl=(190, 188, 180, 110))
    return finish(cv.arr(), 'lichen', sat=0.95)

def limestone():
    n = fbm(461, 4)
    rgb = lerp3(C('#8a8678'), C('#c4beac'), n)
    pits = (fbm(462, 40) > 0.78)[..., None]; rgb = rgb * (1 - pits * 0.3)
    cv = Canvas(rgb)
    dabs(cv, 463, 500, ['#a8a292', '#8a8474', '#c8c2b0'], (14, 30), alpha=(30, 70))
    # karst fissures: long straight-ish grikes
    cracks(cv, 464, 22, (50, 48, 42, 230), (60, 140), 3, hl=(210, 206, 190, 100))
    def fossils(d, ox, oy):
        r2 = random.Random(465)
        for i in range(30):
            x, y = r2.uniform(0, N), r2.uniform(0, N); s = r2.uniform(3, 7)
            for k in range(4): d.arc((x - s + k + ox, y - s + k + oy, x + s - k + ox, y + s - k + oy), 0, 300, fill=(110, 106, 96, 160))
    cv.add(cv.stamp(fossils), blur=0.3)
    return finish(cv.arr(), 'limestone', sat=0.9)

def wheat():
    rgb = lerp3(C('#9a8248'), C('#cab070'), fbm(471, 3))
    rgb = ripples(rgb, 472, 32, 0.08, 0.0)            # rows of stubble
    cv = Canvas(rgb)
    blades(cv, 473, 2200, ['#b09a5a', '#d0b878', '#8a7444', '#c0a464'], (4, 10), 0.3, 2)
    tufts(cv, 474, 40, '#5a6a30', '#7a8a40', '#9aaa58', (5, 10), (3, 6))
    return finish(cv.arr(), 'wheat', sat=0.95)

# ---------------- Georgia and the coast ----------------
def redclay():
    rgb = lerp3(C('#5e2a1a'), C('#94503a'), fbm(481, 3)) * (0.92 + fbm(482, 12)[..., None] * 0.14)
    cv = Canvas(rgb)
    cracks(cv, 483, 20, (70, 24, 12, 200), (20, 60), 2)
    pebbles(cv, 484, 60, ['#d0c8b8', '#b8a890', '#8a5a40'], (2, 5))      # quartz pebbles in the clay
    tufts(cv, 485, 40, '#3a4a20', '#566a2a', '#748a3a', (6, 12), (4, 7))
    return finish(cv.arr(), 'redclay', sat=0.8)

def pinestraw():
    rgb = lerp3(C('#4a2e18'), C('#7a4e2a'), fbm(491, 4))
    cv = Canvas(rgb)
    litter(cv, 492, 1900, [(180, 100, 40), (200, 120, 50), (160, 86, 36), (210, 140, 70), (140, 76, 30)], (12, 22), 'needle')   # longleaf needles are long
    return finish(cv.arr(), 'pinestraw', sat=0.95)

def broomsedge():
    # a Georgia old field: green grass with clumps of tan broomsedge through it
    cv = Canvas(grassbase(501, '#4a5a2a', '#7a7c42'))
    blades(cv, 502, 1400, ['#5a6e30', '#6a7a38', '#4a6028', '#7a8a40'], (8, 16), 0.4, 2)
    def clumps(d, ox, oy):
        r2 = random.Random(503)
        for i in range(170):
            x, y = r2.uniform(0, N), r2.uniform(0, N)
            for b in range(r2.randint(8, 14)):
                a = -math.pi / 2 + r2.uniform(-0.7, 0.7); L = r2.uniform(10, 22); c = r2.choice([(176, 132, 80), (200, 152, 94), (154, 112, 64), (208, 168, 104)])
                d.line((x + ox, y + oy, x + math.cos(a) * L + ox, y + math.sin(a) * L + oy), fill=c + (230,), width=2)
    cv.add(cv.stamp(clumps), blur=0.3)
    return finish(cv.arr(), 'broomsedge', sat=0.92)

def beach():
    rgb = lerp3(C('#d4ccb8'), C('#f0eadc'), fbm(511, 4))
    rgb = ripples(rgb, 512, 18, 0.04, 0.9)
    rgb = specks(rgb, 513, 128, 0.84, (120, 110, 100), 0.4)
    cv = Canvas(rgb)
    def shells(d, ox, oy):
        r2 = random.Random(514)
        for i in range(70):
            x, y = r2.uniform(0, N), r2.uniform(0, N); s = r2.uniform(2, 5); c = r2.choice([(240, 230, 220), (220, 190, 170), (200, 200, 196), (90, 80, 70)])
            d.pieslice((x - s + ox, y - s + oy, x + s + ox, y + s + oy), 200, 340, fill=c + (255,))
    cv.add(cv.stamp(shells), blur=0.3)
    return finish(cv.arr(), 'beach', sat=0.85)

def bluegrass():
    cv = Canvas(grassbase(521, '#2e5034', '#4e7a52'))
    dabs(cv, 522, 1500, ['#3a6040', '#4e7854', '#2e4e34', '#5a8a5e'], (5, 13), ang=-math.pi / 2)
    tufts(cv, 523, 260, '#24442a', '#3e6a44', '#7aa480', (8, 14), (5, 9))
    flowers(cv, 524, 50, [(250, 250, 240), (200, 200, 240)])
    return finish(cv.arr(), 'bluegrass', sat=0.9)

# ---------------- Phoenix ----------------
def caliche():
    rgb = lerp3(C('#b49a78'), C('#dccab0'), fbm(531, 4))
    cv = Canvas(rgb)
    cracks(cv, 532, 50, (130, 110, 90, 200), (30, 70), 2, hl=(240, 230, 214, 90))
    pebbles(cv, 533, 90, ['#a08868', '#c0a888', '#7a6a56'], (2, 5))
    tufts(cv, 534, 20, '#6a6a40', '#8a8a50', '#aaa870', (5, 10), (3, 6))
    return finish(cv.arr(), 'caliche', sat=0.95)

def alfalfa():
    cv = Canvas(grassbase(541, '#3a5a26', '#6a8a3a'))
    y, x = np.mgrid[0:N, 0:N].astype(float)
    rows = (np.sin(x / N * 2 * math.pi * 16) > 0.75)[..., None]
    cv = Canvas(cv.arr() * (1 - rows * 0.1))        # irrigation furrows
    tufts(cv, 542, 380, '#2e5018', '#4e7c2a', '#8ab050', (6, 12), (5, 8))
    flowers(cv, 543, 120, [(150, 120, 200), (170, 140, 220)], 1.3)
    return finish(cv.arr(), 'alfalfa', sat=0.95)

def adobe():
    rgb = lerp3(C('#8a6448'), C('#b48a64'), fbm(551, 3)) * (0.94 + fbm(552, 10)[..., None] * 0.12)
    cv = Canvas(rgb)
    dabs(cv, 553, 500, ['#9a7454', '#7a5a40', '#b89070'], (10, 24), alpha=(30, 70))
    cracks(cv, 554, 14, (90, 64, 44, 180), (20, 50), 2)
    pebbles(cv, 555, 40, ['#6a5a4a', '#8a7462'], (2, 4))
    return finish(cv.arr(), 'adobe', sat=0.95)

def saltpan():
    # Death Valley's salt crust: white polygons with raised, grey-brown ridges where the salt pushed up at the cracks (0.70)
    d1, d2, idx = voronoi(561, 34)
    edge = np.clip(1 - (d2 - d1) / 11, 0, 1) ** 1.5
    rgb = lerp3(C('#d8d2c4'), C('#f2eee6'), fbm(562, 5)) * (0.95 + fbm(563, 14)[..., None] * 0.08)
    rgb = rgb * (1 - edge[..., None] * 0.35) + C('#b8aa90')[None, None, :] * edge[..., None] * 0.35
    cv = Canvas(rgb)
    dabs(cv, 564, 300, ['#f8f6f0', '#e8e2d6', '#d0c8b8'], (6, 16), alpha=(30, 70))
    cracks(cv, 565, 20, (170, 158, 136, 150), (14, 40), 1)
    return finish(cv.arr(), 'saltpan', sat=0.85, contrast=1.1)

ALL = [meadow, maple, schist, belgian, pinesand, needles, peat, sewerbrick, slime, bayougrass, blackmud, shell, redbrick, silt, marsh, oakleaf,
       tallgrass, loam, sandstone, shawnee, planks, dunesand, marram, northgrass, birchleaf, lichen, limestone, wheat, redclay, pinestraw,
       broomsedge, beach, bluegrass, caliche, alfalfa, adobe, saltpan]
if __name__ == '__main__':
    for f in ALL:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f(); print('painted', f.__name__)
