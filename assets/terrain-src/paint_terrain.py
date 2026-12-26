# Hand-painted style tiling ground textures for Sundown Reach: sand, red rock, dry scrub, ash, packed road, cinder soil,
# basalt, sulfur crust and dungeon flagstone. Every texture wraps seamlessly (periodic noise, wrapped stamps).
# Brightness doubles as height for height-based blending in the game shader.
import os, sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

N = 512
OUT = os.environ.get('TERR_OUT', '/home/user/blend/out/terrain')
os.makedirs(OUT, exist_ok=True)

def pnoise(seed, cells, n=N):
    """periodic value noise: a cells x cells random grid, wrapped, smoothly upsampled"""
    rng = np.random.RandomState(seed); g = rng.rand(cells, cells)
    big = np.tile(g, (3, 3))
    im = Image.fromarray((big * 255).astype(np.uint8)).resize((n * 3, n * 3), Image.BICUBIC)
    a = np.asarray(im, float)[n:2 * n, n:2 * n] / 255.0
    return a

def fbm(seed, base=4, octaves=5, gain=0.5):
    out = np.zeros((N, N)); w = 1.0; tot = 0
    for o in range(octaves):
        out += pnoise(seed + o * 101, base * 2 ** o) * w; tot += w; w *= gain
    out /= tot; out -= out.min(); out /= max(out.max(), 1e-6); return out

def lerp3(a, b, t): return a[None, None, :] * (1 - t[..., None]) + b[None, None, :] * t[..., None]
def C(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)

class Canvas:
    def __init__(self, rgb):
        self.im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).convert('RGBA')
    def stamp(self, fn):
        """draw fn(draw, ox, oy) on a transparent layer 9 times so anything crossing an edge wraps"""
        l = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(l)
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): fn(d, ox, oy)
        return l
    def add(self, layer, blur=0):
        if blur: layer = layer.filter(ImageFilter.GaussianBlur(blur))
        self.im.alpha_composite(layer)
    def arr(self): return np.asarray(self.im.convert('RGB'), float)

def wrapblur(img, r):
    big = Image.new(img.mode, (N * 3, N * 3))
    for i in range(3):
        for j in range(3): big.paste(img, (i * N, j * N))
    return big.filter(ImageFilter.GaussianBlur(r)).crop((N, N, 2 * N, 2 * N))

def dabs(cv, seed, n, cols, size=(6, 16), ang=None, alpha=(40, 110)):
    """short painterly brush strokes in a palette"""
    rng = random.Random(seed)
    def f(d, ox, oy):
        r2 = random.Random(seed)
        for i in range(n):
            x, y = r2.uniform(0, N), r2.uniform(0, N); L = r2.uniform(*size); a = ang if ang is not None else r2.uniform(0, math.pi)
            a += r2.uniform(-0.35, 0.35); c = cols[r2.randrange(len(cols))]; w = max(2, L * r2.uniform(0.28, 0.45))
            col = tuple(int(v) for v in C(c)) + (r2.randint(*alpha),)
            dx, dy = math.cos(a) * L / 2, math.sin(a) * L / 2
            d.line((x - dx + ox, y - dy + oy, x + dx + ox, y + dy + oy), fill=col, width=int(w))
    cv.add(cv.stamp(f), blur=0.8)

def pebbles(cv, seed, n, cols, rng_size=(3, 9), shade=0.62, hl=1.16, flat=0.7):
    def f(d, ox, oy):
        r2 = random.Random(seed)
        for i in range(n):
            x, y = r2.uniform(0, N), r2.uniform(0, N); r = r2.uniform(*rng_size); c = C(cols[r2.randrange(len(cols))]) * r2.uniform(0.85, 1.12)
            rx, ry = r, r * r2.uniform(flat, 1.0)
            d.ellipse((x - rx + ox + 2, y - ry + oy + 3, x + rx + ox + 2, y + ry + oy + 3), fill=(20, 12, 6, 55))                   # cast shadow
            d.ellipse((x - rx + ox, y - ry + oy, x + rx + ox, y + ry + oy), fill=tuple(int(min(255, v * shade)) for v in c) + (255,))
            d.ellipse((x - rx * 0.92 + ox, y - ry * 0.95 + oy - 1, x + rx * 0.8 + ox, y + ry * 0.65 + oy - 1), fill=tuple(int(min(255, v)) for v in c) + (255,))
            d.ellipse((x - rx * 0.6 + ox, y - ry * 0.75 + oy, x + rx * 0.1 + ox, y - ry * 0.1 + oy), fill=tuple(int(min(255, v * hl)) for v in c) + (120,))
    cv.add(cv.stamp(f), blur=0.6)

def cracks(cv, seed, n, col, length=(30, 90), width=2, hl=None):
    def f(d, ox, oy):
        r2 = random.Random(seed)
        for i in range(n):
            x, y = r2.uniform(0, N), r2.uniform(0, N); a = r2.uniform(0, 2 * math.pi); pts = [(x, y)]
            for k in range(int(r2.uniform(*length) / 6)):
                a += r2.uniform(-0.7, 0.7); x += math.cos(a) * 6; y += math.sin(a) * 6; pts.append((x, y))
                if r2.random() < 0.08:  # branch
                    b = a + r2.choice((-1, 1)) * 0.9; bx, by = x, y; bp = [(bx, by)]
                    for j in range(4): b += r2.uniform(-0.5, 0.5); bx += math.cos(b) * 5; by += math.sin(b) * 5; bp.append((bx, by))
                    d.line([(p[0] + ox, p[1] + oy) for p in bp], fill=col, width=max(1, width - 1))
            if hl: d.line([(p[0] + ox + 1, p[1] + oy + 1) for p in pts], fill=hl, width=1)
            d.line([(p[0] + ox, p[1] + oy) for p in pts], fill=col, width=width)
    cv.add(cv.stamp(f), blur=0.5)

def tufts(cv, seed, n, dark, mid, light, h=(8, 18), blades=(5, 9)):
    def f(d, ox, oy):
        r2 = random.Random(seed)
        for i in range(n):
            x, y = r2.uniform(0, N), r2.uniform(0, N); hh = r2.uniform(*h)
            d.ellipse((x - hh * 0.5 + ox, y - 2 + oy, x + hh * 0.5 + ox, y + 3 + oy), fill=(30, 20, 8, 70))
            for b in range(r2.randint(*blades)):
                a = -math.pi / 2 + r2.uniform(-0.9, 0.9); L = hh * r2.uniform(0.6, 1.1)
                x1, y1 = x + math.cos(a) * L, y + math.sin(a) * L * 0.8
                c = (dark, mid, light)[min(2, int(r2.random() * 3))]
                d.line((x + ox, y + oy, x1 + ox, y1 + oy), fill=tuple(int(v) for v in C(c)) + (230,), width=2)
                d.line(((x + x1) / 2 + ox, (y + y1) / 2 + oy, x1 + ox, y1 + oy), fill=tuple(int(v) for v in C(light)) + (200,), width=1)
    cv.add(cv.stamp(f), blur=0.3)

def voronoi(seed, npts, jitter=1.0):
    # seeds kept apart (wrapped distance), so no sliver cells
    rng = np.random.RandomState(seed); md = N / math.sqrt(npts) * 0.7; P = []
    while len(P) < npts:
        c = rng.rand(2) * N
        if all(min(abs(c[0] - q[0]), N - abs(c[0] - q[0])) ** 2 + min(abs(c[1] - q[1]), N - abs(c[1] - q[1])) ** 2 > md * md for q in P): P.append(c)
        else: md *= 0.999
    P = np.array(P)
    y, x = np.mgrid[0:N, 0:N].astype(float)
    d1 = np.full((N, N), 1e9); d2 = np.full((N, N), 1e9); idx = np.zeros((N, N), int)
    for i, (px, py) in enumerate(P):
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                d = np.hypot(x - px - ox, y - py - oy)
                m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); idx = np.where(m, i, idx); d1 = np.where(m, d, d1)
    return d1, d2, idx

TARGET = {'grass': 0.2, 'granite': 0.26, 'leaf': 0.12, 'mud': 0.17, 'cobble': 0.15, 'sand': 0.46, 'redrock': 0.32, 'scrub': 0.4, 'ash': 0.2, 'road': 0.3, 'cinder': 0.3, 'basalt': 0.16, 'sulfur': 0.34, 'flagstone': 0.2}
FLATTEN = {'grass': 0.8, 'granite': 0.4, 'leaf': 0.7, 'mud': 0.7, 'cobble': 0.5, 'sand': 0.75, 'scrub': 0.5, 'ash': 0.8, 'road': 0.6, 'cinder': 0.8, 'sulfur': 0.5, 'basalt': 0.5, 'flagstone': 0.5, 'redrock': 0.2}
def finish(rgb, name, sat=1.12, contrast=1.06, sharpen=True):
    # take out most of the tile-sized light/dark blotches: they are what makes a repeat visible from a distance
    # (the game adds its own large-scale variation on top)
    k = FLATTEN.get(name, 0)
    if k:
        im0 = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
        low = np.asarray(wrapblur(im0, 40), float); rgb = rgb - (low - low.reshape(-1, 3).mean(0)) * k
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    im = ImageEnhance.Color(im).enhance(sat); im = ImageEnhance.Contrast(im).enhance(contrast)
    if sharpen: im = im.filter(ImageFilter.UnsharpMask(1.2, 50, 2))
    # match the brightness the game's ground had (linear luminance), scaling in gamma space so mid-tones lift naturally
    a = np.asarray(im, float) / 255; lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    lum = float((lin.reshape(-1, 3) @ np.array([0.2126, 0.7152, 0.0722])).mean())
    k = (TARGET.get(name, lum) / lum) ** (1 / 2.2)
    im = Image.fromarray(np.clip(a * k * 255, 0, 255).astype(np.uint8))
    im.save(os.path.join(OUT, name + '.jpg'), quality=84, optimize=True, progressive=True)
    # 3x3 tiling proof
    t = Image.new('RGB', (N * 2, N * 2))
    for i in range(2):
        for j in range(2): t.paste(im, (i * N, j * N))
    t.resize((N, N), Image.LANCZOS).save(os.path.join(OUT, name + '_tile.jpg'), quality=80)
    print(name, os.path.getsize(os.path.join(OUT, name + '.jpg')))
    return im

# ---------------- sand ----------------
def sand():
    n = fbm(11, 3); m = fbm(12, 12)
    rgb = lerp3(C('#d09a60'), C('#e4b880'), np.clip(n * 1.1 - 0.05, 0, 1))
    rgb *= (0.93 + m[..., None] * 0.14)
    # faint wind ripples, broken up so they don't line up from tile to tile
    y, x = np.mgrid[0:N, 0:N] / N
    rip = np.sin((x * 2 + y * 1 + fbm(13, 2) * 0.6) * 2 * math.pi * 11) * 0.5 + 0.5
    rgb *= (0.97 + (rip * fbm(18, 3))[..., None] * 0.06)
    cv = Canvas(rgb)
    dabs(cv, 17, 160, ['#c88a50', '#eec490', '#d6a062'], (40, 80), alpha=(20, 45))
    dabs(cv, 14, 1100, ['#d8a868', '#eec48c', '#c48c54', '#e0b078'], (6, 18))
    pebbles(cv, 15, 26, ['#c8a07a', '#b89c80', '#d0aa84'], (2, 4.5), shade=0.78, hl=1.18, flat=0.55)
    return finish(cv.arr(), 'sand')

def redrock():
    y, x = np.mgrid[0:N, 0:N] / N
    warp = fbm(21, 2) * 0.3 + fbm(22, 6) * 0.05
    band = (y * 5 + warp * 3) % 1.0
    layer = np.floor((y * 5 + warp * 3)) % 5
    shade = np.array([0.92, 1.0, 0.85, 1.06, 0.95])[layer.astype(int)]
    tone = np.where(band < 0.14, 0.0, np.where(band < 0.5, 0.62, 0.95)) + (fbm(23, 8) - 0.5) * 0.3
    rgb = lerp3(C('#7a3a22'), C('#c86e42'), np.clip(tone, 0, 1)) * shade[..., None]
    hi = np.clip(1 - np.abs(band - 0.16) * 14, 0, 1)                       # sunlit ledge tops
    rgb += hi[..., None] * np.array([56, 36, 20])
    cv = Canvas(rgb)
    dabs(cv, 24, 650, ['#a85a34', '#d88050', '#8a4428', '#e09a6a'], (12, 30), ang=0.05, alpha=(40, 100))
    def fract(d, ox, oy):                                                     # short vertical joints in each layer
        r2 = random.Random(25)
        for i in range(60):
            x0, y0 = r2.uniform(0, N), r2.uniform(0, N); L = r2.uniform(8, 22)
            d.line((x0 + ox, y0 + oy, x0 + r2.uniform(-3, 3) + ox, y0 + L + oy), fill=(70, 30, 16, 170), width=2)
            d.line((x0 + 2 + ox, y0 + oy, x0 + 2 + ox, y0 + L * 0.8 + oy), fill=(225, 150, 100, 90), width=1)
    cv.add(cv.stamp(fract), blur=0.6)
    pebbles(cv, 26, 14, ['#a06040', '#b87050'], (3, 6))
    return finish(cv.arr(), 'redrock', sat=1.08)

def scrub():
    n = fbm(31, 4)
    rgb = lerp3(C('#9a7448'), C('#c09a62'), n)
    cv = Canvas(rgb)
    dabs(cv, 32, 700, ['#a88050', '#8a6a3e', '#b89060', '#90a060'], (8, 20))
    pebbles(cv, 33, 40, ['#8a7a68', '#a89070'], (2.5, 5))
    def clumped(seed, n, dark, mid, light, h, blades):
        r2 = random.Random(seed); centers = [(r2.uniform(0, N), r2.uniform(0, N)) for _ in range(18)]
        def f(d, ox, oy):
            r3 = random.Random(seed + 1)
            for i in range(n):
                cx, cy = centers[r3.randrange(len(centers))]; x = cx + r3.gauss(0, 34); y = cy + r3.gauss(0, 34); hh = r3.uniform(*h)
                d.ellipse((x - hh * 0.6 + ox, y - 2 + oy, x + hh * 0.6 + ox, y + 4 + oy), fill=(40, 28, 10, 80))
                for b in range(r3.randint(*blades)):
                    a = -math.pi / 2 + r3.uniform(-1.0, 1.0); L = hh * r3.uniform(0.6, 1.1)
                    x1, y1 = x + math.cos(a) * L, y + math.sin(a) * L * 0.8
                    c = (dark, mid, light)[min(2, int(r3.random() * 3))]
                    d.line((x + ox, y + oy, x1 + ox, y1 + oy), fill=tuple(int(v) for v in C(c)) + (235,), width=3)
                    d.line(((x + x1) / 2 + ox, (y + y1) / 2 + oy, x1 + ox, y1 + oy), fill=tuple(int(v) for v in C(light)) + (210,), width=1)
        cv.add(cv.stamp(f), blur=0.3)
    clumped(34, 230, '#4e5a22', '#8a9a3a', '#d0d068', (14, 28), (6, 11))
    clumped(36, 140, '#6a5a2a', '#b89a4a', '#ecd486', (9, 18), (4, 8))
    return finish(cv.arr(), 'scrub', sat=1.15)

def ash():
    n = fbm(41, 3); m = fbm(42, 16)
    rgb = lerp3(C('#3a3734'), C('#5c5852'), np.clip(n * 1.1, 0, 1)) * (0.93 + m[..., None] * 0.14)
    cv = Canvas(rgb)
    dabs(cv, 47, 120, ['#4a4642', '#6a6660', '#34302c'], (40, 90), alpha=(25, 55))
    dabs(cv, 43, 900, ['#55514c', '#6e6a64', '#3a3632', '#7a766e'], (6, 16), alpha=(35, 85))
    cracks(cv, 44, 10, (24, 22, 20, 190), (20, 50), 2)
    pebbles(cv, 45, 40, ['#2e2c2a', '#3a3632', '#46423c'], (1.5, 4.5))                                 # charcoal lumps
    def embers(d, ox, oy):
        r2 = random.Random(46)
        for i in range(12):
            x, y = r2.uniform(0, N), r2.uniform(0, N); r = r2.uniform(0.8, 1.6)
            d.ellipse((x - r * 2.5 + ox, y - r * 2.5 + oy, x + r * 2.5 + ox, y + r * 2.5 + oy), fill=(255, 90, 20, 45))
            d.ellipse((x - r + ox, y - r + oy, x + r + ox, y + r + oy), fill=(255, 160, 60, 200))
    cv.add(cv.stamp(embers), blur=0.6)
    return finish(cv.arr(), 'ash', sat=1.0, contrast=1.0)

def road():
    # packed wagon-road dirt: no directional ruts, so it reads right whichever way a road runs
    n = fbm(51, 4); m = fbm(56, 10)
    rgb = lerp3(C('#7e5c3e'), C('#a27c54'), n)
    rgb *= (0.9 + m[..., None] * 0.2)
    cv = Canvas(rgb)
    dabs(cv, 57, 120, ['#6e5036', '#8e6c48'], (40, 90), alpha=(30, 70))           # compacted darker patches
    dabs(cv, 53, 900, ['#8a6a46', '#b08a60', '#6a4c32', '#9a7a56'], (6, 16))
    cracks(cv, 58, 14, (70, 50, 34), length=(20, 55), width=1)
    pebbles(cv, 54, 110, ['#9a8a78', '#b0a08a', '#7a6a5a', '#8a7462'], (1.5, 4), shade=0.65, hl=1.3)
    def hooves(d, ox, oy):
        r2 = random.Random(55)
        for i in range(55):
            x, y = r2.uniform(0, N), r2.uniform(0, N); a0 = r2.uniform(0, 360)
            d.arc((x - 5 + ox, y - 5 + oy, x + 5 + ox, y + 5 + oy), a0, a0 + 140, fill=(54, 38, 24, 150), width=2)
    cv.add(cv.stamp(hooves), blur=0.5)
    return finish(cv.arr(), 'road')

def cinder():
    n = fbm(61, 3); m = fbm(65, 12)
    rgb = lerp3(C('#3c3430'), C('#62564c'), n) * (0.92 + m[..., None] * 0.16)
    cv = Canvas(rgb)
    dabs(cv, 66, 110, ['#4a3e36', '#6a5a4c', '#2e2622'], (40, 90), alpha=(25, 55))
    dabs(cv, 62, 900, ['#4e423a', '#6e5e50', '#302822', '#5a4c40', '#6e4630'], (5, 14))
    pebbles(cv, 63, 120, ['#2a1e18', '#3e2a20', '#1e1612', '#5a3424'], (1.5, 4))
    cracks(cv, 64, 8, (16, 8, 4, 200), (20, 50), 2, hl=(255, 110, 30, 90))
    return finish(cv.arr(), 'cinder', sat=1.05)

def basalt():
    d1, d2, idx = voronoi(71, 40)
    rng = np.random.RandomState(72); tones = rng.rand(40)
    t = tones[idx] * 0.5 + fbm(73, 8) * 0.5
    rgb = lerp3(C('#2a2c32'), C('#50525a'), t)
    e = np.clip((d2 - d1) / 10.0, 0, 1)                                       # 0 at the seams, 1 inside a block
    lit = np.clip((e - np.roll(np.roll(e, 2, 0), 2, 1)) * 3 + 0.5, 0, 1)     # light from the top-left on each bevel
    rgb *= (0.8 + lit[..., None] * 0.4) * (0.35 + np.clip((d2 - d1) / 4.0, 0, 1)[..., None] * 0.65)
    glow = np.clip(1 - (d2 - d1) / 2.2, 0, 1) * (fbm(74, 3) > 0.66)              # magma in a few seams
    rgb += glow[..., None] * np.array([220, 80, 18])
    cv = Canvas(rgb)
    dabs(cv, 75, 500, ['#3a3c44', '#5a5c66', '#2a2c32'], (6, 14), alpha=(25, 70))
    pebbles(cv, 76, 30, ['#2a2a2e', '#44464c'], (1.5, 3.5))
    return finish(cv.arr(), 'basalt', sat=1.05)

def sulfur():
    n = fbm(81, 3)
    rgb = lerp3(C('#5a3c22'), C('#86582e'), n)
    f = fbm(84, 10) * 0.6 + fbm(88, 24) * 0.4
    crust = np.clip((f - 0.6) * 8, 0, 1)
    rgb = rgb * (1 - crust[..., None]) + lerp3(C('#c09a34'), C('#e2d07a'), fbm(85, 10)) * crust[..., None]
    rim = np.clip(1 - np.abs(crust - 0.1) / 0.1, 0, 1)
    rgb *= (1 - rim[..., None] * 0.3)
    cv = Canvas(rgb)
    dabs(cv, 86, 700, ['#d8c060', '#b48030', '#7a5028', '#946a34'], (5, 12), alpha=(30, 80))
    pebbles(cv, 87, 50, ['#4a3220', '#3a2414'], (1.5, 3.5))
    return finish(cv.arr(), 'sulfur', sat=1.0)

def flagstone():
    d1, d2, idx = voronoi(91, 22)
    rng = np.random.RandomState(92); tones = rng.rand(22)
    t = tones[idx] * 0.5 + fbm(93, 10) * 0.5
    rgb = lerp3(C('#4a4440'), C('#8a8076'), t)
    gap = np.clip((d2 - d1 - 3) / 4.0, 0, 1)
    bevel = np.clip((d2 - d1 - 3) / 10.0, 0, 1)
    rgb *= (0.35 + gap[..., None] * 0.65) * (0.85 + bevel[..., None] * 0.2)
    cv = Canvas(rgb)
    dabs(cv, 94, 500, ['#6a625a', '#9a9086', '#5a524a'], (8, 18), alpha=(30, 80))
    cracks(cv, 95, 14, (30, 26, 22, 200), (20, 50), 2, hl=(170, 160, 150, 120))
    pebbles(cv, 96, 30, ['#3a3430', '#5a524a'], (1.5, 3.5))
    return finish(cv.arr(), 'flagstone', sat=1.0)


# ---------------- the East (0.34): meadow grass, grey granite, leaf litter, river mud, cobbles ----------------
def grass():
    n = fbm(101, 3); m = fbm(102, 14)
    rgb = lerp3(C('#44582c'), C('#6e843e'), np.clip(n * 1.1 - 0.05, 0, 1)) * (0.92 + m[..., None] * 0.16)
    cv = Canvas(rgb)
    dabs(cv, 103, 1400, ['#56703a', '#687e3c', '#7e924a', '#4a5e2e', '#7a7c42'], (5, 14), ang=-math.pi / 2, alpha=(40, 110))
    tufts(cv, 104, 260, '#3a5a20', '#5a8030', '#9ab858', (8, 16), (5, 9))
    def flowers(d, ox, oy):
        r2 = random.Random(105)
        for i in range(70):
            x, y = r2.uniform(0, N), r2.uniform(0, N); c = r2.choice([(230, 220, 120), (240, 240, 230), (200, 160, 220)])
            d.ellipse((x - 1.6 + ox, y - 1.6 + oy, x + 1.6 + ox, y + 1.6 + oy), fill=c + (220,))
    cv.add(cv.stamp(flowers), blur=0.3)
    return finish(cv.arr(), 'grass', sat=0.88)

def granite():
    n = fbm(111, 4); f = fbm(112, 20)
    rgb = lerp3(C('#5e5e5a'), C('#9a9890'), np.clip(n * 0.8 + f * 0.3, 0, 1))
    speck = (fbm(113, 64) > 0.72)[..., None] * np.array([28, 26, 22]) - (fbm(114, 64) > 0.75)[..., None] * np.array([30, 30, 30])
    rgb = rgb + speck
    moss = np.clip((fbm(115, 7) - 0.7) * 4, 0, 1)
    rgb = rgb * (1 - moss[..., None] * 0.7) + np.array([70, 92, 44]) * moss[..., None] * 0.7
    cv = Canvas(rgb)
    dabs(cv, 116, 600, ['#7a7a74', '#a4a29a', '#5a5a56', '#8a8a80'], (10, 26), alpha=(30, 90))
    cracks(cv, 117, 20, (40, 40, 38, 200), (30, 80), 2, hl=(190, 188, 180, 110))
    return finish(cv.arr(), 'granite', sat=0.95)

def leaf():
    n = fbm(121, 4)
    rgb = lerp3(C('#3e2e1c'), C('#6a4a28'), n)
    cv = Canvas(rgb)
    def leaves(d, ox, oy):
        r2 = random.Random(122)
        for i in range(1500):
            x, y = r2.uniform(0, N), r2.uniform(0, N); L = r2.uniform(4, 9); a = r2.uniform(0, math.pi)
            c = r2.choice([(150, 90, 36), (170, 110, 40), (120, 70, 30), (180, 130, 50), (110, 60, 26), (90, 96, 40)])
            dx, dy = math.cos(a) * L, math.sin(a) * L
            d.polygon([(x - dx + ox, y - dy + oy), (x + dy * 0.45 + ox, y - dx * 0.45 + oy), (x + dx + ox, y + dy + oy), (x - dy * 0.45 + ox, y + dx * 0.45 + oy)], fill=c + (235,))
    cv.add(cv.stamp(leaves), blur=0.4)
    tufts(cv, 123, 60, '#2a4a1a', '#4a6a26', '#6a8a38', (6, 12), (4, 7))
    pebbles(cv, 124, 20, ['#6a6660', '#58544c'], (2, 5))
    return finish(cv.arr(), 'leaf', sat=0.8)

def mud():
    n = fbm(131, 3); w = fbm(132, 8)
    rgb = lerp3(C('#3a2e22'), C('#6a5844'), n) * (0.9 + w[..., None] * 0.2)
    wet = np.clip((fbm(133, 4) - 0.6) * 4, 0, 1)
    rgb *= (1 - wet[..., None] * 0.3)
    cv = Canvas(rgb)
    dabs(cv, 134, 700, ['#5a4a38', '#4a3c2c', '#76644e', '#3e3428'], (8, 20), alpha=(30, 90))
    cracks(cv, 135, 10, (34, 26, 18, 160), (20, 50), 2)
    pebbles(cv, 136, 40, ['#6a6258', '#7a7064', '#544c42'], (2, 5))
    tufts(cv, 137, 50, '#3a4a20', '#566a2a', '#748a3a', (8, 16), (4, 7))
    return finish(cv.arr(), 'mud', sat=1.0)

def cobble():
    d1, d2, idx = voronoi(141, 150)
    rng = np.random.RandomState(142); tones = rng.rand(150)
    t = tones[idx] * 0.6 + fbm(143, 12) * 0.4
    rgb = lerp3(C('#4a4440'), C('#8a8278'), t)
    gap = np.clip((d2 - d1 - 2) / 3.0, 0, 1); bevel = np.clip((d2 - d1) / 9.0, 0, 1)
    rgb *= (0.3 + gap[..., None] * 0.7) * (0.82 + bevel[..., None] * 0.26)
    dirt = (1 - gap) * fbm(144, 6)
    rgb = rgb * (1 - dirt[..., None] * 0.4) + np.array([60, 48, 34]) * dirt[..., None] * 0.4
    cv = Canvas(rgb)
    dabs(cv, 145, 300, ['#6a625a', '#9a9086'], (6, 12), alpha=(20, 50))
    return finish(cv.arr(), 'cobble', sat=1.0)

import sys
for f in (grass, granite, leaf, mud, cobble, sand, redrock, scrub, ash, road, cinder, basalt, sulfur, flagstone):
    if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
