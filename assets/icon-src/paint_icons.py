# Paints the Sundown Reach icon set: square, framed, painterly icons in the spirit of classic MMO icons, all original.
# Items are Blender renders (render_set.py) laid on painted backdrops; abilities, buffs, stats, menus and the rest
# are painted here from shapes, glows, rays and swooshes, often around a Blender-rendered prop.
# Output: icons.jpg (atlas, CELL px squares, COLS per row), icons.json {key: index}, icons_sheet.jpg (labelled preview).
import os, sys, json, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageChops, ImageFont

R1 = '/home/user/blend/out/g256'; R2 = '/home/user/blend/out/r256'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/user/blend/out/icons'
os.makedirs(OUT, exist_ok=True)
S = 160            # work size
CELL = 80          # atlas cell
COLS = 16

def hexc(h, a=255):
    h = h.lstrip('#'); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)

def render(name):
    for d in (R1, R2):
        p = os.path.join(d, name + '.png')
        if os.path.exists(p): return Image.open(p).convert('RGBA')
    raise FileNotFoundError(name)

# ---------------- painted backdrops ----------------
def noise(seed, size=S, scale=8):
    rng = np.random.RandomState(seed)
    out = np.zeros((size, size))
    for o, w in ((scale, 1.0), (scale * 2, 0.5), (scale * 4, 0.25), (scale * 8, 0.12)):
        g = rng.rand(o + 1, o + 1)
        im = Image.fromarray((g * 255).astype(np.uint8)).resize((size, size), Image.BICUBIC)
        out += np.asarray(im) / 255.0 * w
    out -= out.min(); out /= max(1e-6, out.max())
    return out

def backdrop(c1, c2, seed, style='radial', cx=0.5, cy=0.45):
    """c1 center colour, c2 edge colour; painterly variation and brush streaks"""
    c1 = np.array(hexc(c1)[:3], float); c2 = np.array(hexc(c2)[:3], float)
    y, x = np.mgrid[0:S, 0:S] / (S - 1)
    if style == 'radial': t = np.clip(np.hypot(x - cx, y - cy) / 0.75, 0, 1)
    elif style == 'vert': t = np.clip(y * 1.05, 0, 1)
    else: t = np.clip((x + y) / 2, 0, 1)
    n = noise(seed)
    t = np.clip(t + (n - 0.5) * 0.35, 0, 1)
    img = c1[None, None, :] * (1 - t[..., None]) + c2[None, None, :] * t[..., None]
    # broad brush strokes
    rng = random.Random(seed)
    stroke = Image.new('L', (S, S), 0); d = ImageDraw.Draw(stroke)
    ang = rng.uniform(-0.8, -0.3)
    for i in range(26):
        x0, y0 = rng.uniform(-20, S), rng.uniform(-20, S); L = rng.uniform(30, 90)
        d.line((x0, y0, x0 + math.cos(ang) * L, y0 + math.sin(ang) * L), fill=rng.randint(20, 70), width=rng.randint(4, 12))
    stroke = np.asarray(stroke.filter(ImageFilter.GaussianBlur(2.5))) / 255.0
    img = img * (1 + (stroke[..., None] - 0.12) * 0.35)
    # vignette
    v = np.clip(1 - np.hypot(x - 0.5, y - 0.5) * 0.75, 0.55, 1)
    img = img * v[..., None]
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).convert('RGBA')

# ---------------- layer helpers ----------------
def layer(): return Image.new('RGBA', (S, S), (0, 0, 0, 0))

def add(base, top, mode='normal', opacity=1.0):
    if opacity < 1: top = top.copy(); top.putalpha(top.getchannel('A').point(lambda a: int(a * opacity)))
    if mode == 'normal': base.alpha_composite(top); return base
    b = np.asarray(base).astype(float); t = np.asarray(top).astype(float); a = t[..., 3:4] / 255.0
    if mode == 'add': rgb = b[..., :3] + t[..., :3] * a
    elif mode == 'screen': rgb = 255 - (255 - b[..., :3]) * (255 - t[..., :3] * a) / 255.0
    elif mode == 'multiply': rgb = b[..., :3] * (1 - a + a * t[..., :3] / 255.0)
    out = np.concatenate([np.clip(rgb, 0, 255), b[..., 3:4]], -1).astype(np.uint8)
    base.paste(Image.fromarray(out, 'RGBA')); return base

def glow(base, cx, cy, r, col, strength=1.0, mode='screen'):
    y, x = np.mgrid[0:S, 0:S]
    d = np.hypot(x - cx, y - cy) / r
    a = np.clip(1 - d, 0, 1) ** 2 * strength
    c = hexc(col)
    arr = np.zeros((S, S, 4)); arr[..., 0], arr[..., 1], arr[..., 2] = c[0], c[1], c[2]; arr[..., 3] = np.clip(a, 0, 1) * 255
    return add(base, Image.fromarray(arr.astype(np.uint8), 'RGBA'), mode)

def blurred(draw_fn, blur=0, sup=2):
    """draw at sup x size for smooth edges, then blur and scale down"""
    big = Image.new('RGBA', (S * sup, S * sup), (0, 0, 0, 0)); d = ImageDraw.Draw(big)
    draw_fn(d, sup)
    im = big.resize((S, S), Image.LANCZOS)
    if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
    return im

def rays(base, cx, cy, n, r0, r1, col, width=0.18, rot=0.0, opacity=0.8, blur=1.5, mode='screen'):
    def f(d, k):
        for i in range(n):
            a = rot + i * 2 * math.pi / n
            w = width * (2 * math.pi / n)
            pts = [(cx + math.cos(a - w) * r0, cy + math.sin(a - w) * r0), (cx + math.cos(a) * r1, cy + math.sin(a) * r1), (cx + math.cos(a + w) * r0, cy + math.sin(a + w) * r0)]
            d.polygon([(p[0] * k, p[1] * k) for p in pts], fill=hexc(col))
    return add(base, blurred(f, blur), mode, opacity)

def ring(base, cx, cy, r, w, col, opacity=0.9, blur=1.0, mode='screen', a0=0, a1=360):
    def f(d, k):
        d.arc(((cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k), a0, a1, fill=hexc(col), width=int(w * k))
    return add(base, blurred(f, blur), mode, opacity)

def swoosh(base, cx, cy, r, a0, a1, w, col, opacity=0.95, mode='screen', blur=0.8):
    """a tapered crescent sweeping from a0 to a1 (degrees), thick in the middle"""
    def f(d, k):
        n = 40; pts_o, pts_i = [], []
        for i in range(n + 1):
            t = i / n; a = math.radians(a0 + (a1 - a0) * t); th = w * math.sin(t * math.pi) ** 0.8
            pts_o.append(((cx + math.cos(a) * (r + th / 2)) * k, (cy + math.sin(a) * (r + th / 2)) * k))
            pts_i.append(((cx + math.cos(a) * (r - th / 2)) * k, (cy + math.sin(a) * (r - th / 2)) * k))
        d.polygon(pts_o + pts_i[::-1], fill=hexc(col))
    return add(base, blurred(f, blur), mode, opacity)

def streaks(base, n, ang, col, seed=1, opacity=0.7, length=(25, 60), width=(2, 5), region=(0, 0, S, S)):
    rng = random.Random(seed)
    def f(d, k):
        for i in range(n):
            x0, y0 = rng.uniform(region[0], region[2]), rng.uniform(region[1], region[3]); L = rng.uniform(*length)
            d.line((x0 * k, y0 * k, (x0 + math.cos(ang) * L) * k, (y0 + math.sin(ang) * L) * k), fill=hexc(col, rng.randint(140, 255)), width=int(rng.uniform(*width) * k))
    return add(base, blurred(f, 0.8), 'screen', opacity)

def star(base, cx, cy, r0, r1, n, col, rot=0, opacity=1.0, blur=0.6, mode='screen'):
    def f(d, k):
        pts = []
        for i in range(n * 2):
            a = rot + i * math.pi / n; r = r1 if i % 2 == 0 else r0
            pts.append(((cx + math.cos(a) * r) * k, (cy + math.sin(a) * r) * k))
        d.polygon(pts, fill=hexc(col))
    return add(base, blurred(f, blur), mode, opacity)

def poly(base, pts, col, opacity=1.0, blur=0.4, mode='normal', outline=None, ow=2):
    def f(d, k):
        d.polygon([(p[0] * k, p[1] * k) for p in pts], fill=hexc(col), outline=hexc(outline) if outline else None, width=int(ow * k) if outline else 0)
    return add(base, blurred(f, blur), mode, opacity)

def circle(base, cx, cy, r, col, opacity=1.0, blur=0.4, mode='normal', outline=None, ow=2):
    def f(d, k):
        d.ellipse(((cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k), fill=hexc(col) if col else None, outline=hexc(outline) if outline else None, width=int(ow * k))
    return add(base, blurred(f, blur), mode, opacity)

def line(base, pts, col, w, opacity=1.0, blur=0.5, mode='normal'):
    def f(d, k):
        d.line([(p[0] * k, p[1] * k) for p in pts], fill=hexc(col), width=int(w * k), joint='curve')
    return add(base, blurred(f, blur), mode, opacity)

def puffs(base, blobs, col, shade_col, opacity=1.0, seed=1):
    """cloud of shaded circles: blobs [(cx,cy,r)]"""
    l = layer()
    for (cx, cy, r) in blobs:
        circle(l, cx, cy, r, shade_col, blur=1.5)
    for (cx, cy, r) in blobs:
        circle(l, cx - r * 0.18, cy - r * 0.22, r * 0.82, col, blur=2.0)
    return add(base, l, 'normal', opacity)

def drop(base, cx, cy, r, col, hl='#ffffff', opacity=1.0):
    pts = [(cx, cy - r * 1.9)]
    for i in range(0, 181, 15):
        a = math.radians(i); pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    pts = [pts[0]] + [(cx + math.cos(math.radians(a)) * r, cy + math.sin(math.radians(a)) * r) for a in range(-10, 191, 10)]
    poly(base, pts, col, opacity)
    circle(base, cx - r * 0.35, cy - r * 0.1, r * 0.25, hl, opacity * 0.7, blur=1)
    return base

def flame(base, cx, cy, h, w, c_out='#ff6a1a', c_in='#ffe080', opacity=1.0):
    def shape(d, k, sc, col):
        pts = []
        for i in range(0, 361, 10):
            a = math.radians(i); r = 1 - 0.55 * max(0, math.sin(a))
            x = cx + math.cos(a) * w * sc * (0.5 + 0.5 * r) * (1 if a < math.pi else 1)
            y = cy - h * sc * 0.45 * (1 - math.sin(a)) - (h * sc * 0.6 if math.sin(a) < 0 else 0) * (-math.sin(a))
            pts.append((x * k, y * k))
        d.polygon(pts, fill=hexc(col))
    add(base, blurred(lambda d, k: shape(d, k, 1.0, c_out), 1.5), 'screen', opacity)
    add(base, blurred(lambda d, k: shape(d, k, 0.6, c_in), 1.5), 'screen', opacity)
    return base

def obj(base, name, scale=0.88, cx=0.5, cy=0.52, shadow=True, rim=None, tint=None, paint=True, rot=0, alpha=1.0, flip=False):
    """place a Blender render: crop to its bounds, fit, painterly filter, drop shadow, optional rim glow"""
    im = render(name)
    bb = im.getbbox(); im = im.crop(bb)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if rot: im = im.rotate(rot, Image.BICUBIC, expand=True)
    w, h = im.size; k = scale * S / max(w, h)
    im = im.resize((max(1, int(w * k)), max(1, int(h * k))), Image.LANCZOS)
    if paint:
        rgb = im.convert('RGB').filter(ImageFilter.ModeFilter(3)); rgb = ImageEnhance.Color(rgb).enhance(1.18); rgb = ImageEnhance.Contrast(rgb).enhance(1.08)
        a = im.getchannel('A'); im = rgb.convert('RGBA'); im.putalpha(a)
    if tint:
        t = Image.new('RGBA', im.size, hexc(tint)); im = Image.blend(im, Image.composite(t, im, im.getchannel('A')), 0.35);
    x, y = int(cx * S - im.size[0] / 2), int(cy * S - im.size[1] / 2)
    if shadow:
        sh = Image.new('RGBA', (S, S), (0, 0, 0, 0)); a = Image.new('L', (S, S), 0); a.paste(im.getchannel('A'), (x + 4, y + 6))
        sh.putalpha(a.filter(ImageFilter.GaussianBlur(5)).point(lambda v: int(v * 0.7)))
        base.alpha_composite(sh)
    if rim:
        a = Image.new('L', (S, S), 0); a.paste(im.getchannel('A'), (x, y)); a = a.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(3))
        rl = Image.new('RGBA', (S, S), hexc(rim)); rl.putalpha(a.point(lambda v: int(v * 0.85))); add(base, rl, 'screen')
    l = layer(); l.paste(im, (x, y), im)
    return add(base, l, 'normal', alpha)

def frame(im):
    """dark rim, bevel light top-left and shadow bottom-right, tiny corner rounding"""
    a = np.asarray(im).astype(float)
    y, x = np.mgrid[0:S, 0:S]
    e = np.minimum(np.minimum(x, y), np.minimum(S - 1 - x, S - 1 - y))
    rim = np.clip(1 - e / 5.0, 0, 1)
    a[..., :3] *= (1 - rim[..., None] * 0.78)
    bev = np.clip(1 - (e - 4) / 5.0, 0, 1) * (e >= 4)
    tl = ((x + y) < S).astype(float)
    a[..., :3] += (bev * tl * 38)[..., None]; a[..., :3] -= (bev * (1 - tl) * 30)[..., None]
    out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    return out

# ---------------- palettes ----------------
PAL = {
    'head': ('#6a5a40', '#2a2016'), 'chest': ('#5a4a3a', '#231a12'), 'legs': ('#4e4a3a', '#1e1a14'), 'hands': ('#5a4630', '#211810'),
    'feet': ('#5a4232', '#201610'), 'trinket': ('#3a4a5a', '#141a22'), 'weapon': ('#6a4a2e', '#221408'), 'junk': ('#4a4640', '#1a1816'),
    'mat': ('#4a5a3a', '#161e10'), 'food': ('#7a5a32', '#2a1a0a'), 'ing': ('#6a3a2e', '#24120c'), 'con': ('#3a5a4a', '#101e18'), 'bag': ('#6a5030', '#241a0e'),
    'misc': ('#6a5a2e', '#221c0a'),
    'phys': ('#8a5a2a', '#2a1406'), 'gun': ('#8a6a32', '#2a1c08'), 'holy': ('#e0b860', '#5a3a10'), 'light': ('#4a7ab0', '#101c34'), 'shadow': ('#4a2a6a', '#120820'),
    'blood': ('#7a2420', '#200806'), 'earth': ('#5a6a32', '#182010'), 'dust': ('#a88a5a', '#3a2a16'), 'steel': ('#5a6a7a', '#141a22'), 'fire': ('#c05a1a', '#2a0a02'),
    'teal': ('#2a6a6a', '#081a1c'), 'green': ('#3a7a3a', '#0a200a'), 'ui': ('#5a4630', '#1e140a'), 'gold': ('#9a7a2a', '#2a1e06'),
}
ICONS = {}
def make(key, bg, fn, seed=None, style='radial'):
    seed = seed if seed is not None else (abs(hash(key)) % 100000)
    im = backdrop(PAL[bg][0], PAL[bg][1], seed, style)
    fn(im)
    ICONS[key] = frame(im)

def item(key, model, cat, **kw):
    make(key, cat, lambda im: obj(im, model, **kw))

# ---------------- items ----------------
for n in ('stetson', 'slouch', 'bowler', 'ironbrim', 'helm'): item('i_' + n, 'gear_' + n, 'head', scale=0.9)
for n in ('duster', 'vest', 'frock', 'platevest'): item('i_' + n, 'gear_' + n, 'chest', scale=0.86)
for n in ('chaps', 'trousers', 'breeches'): item('i_' + n, 'gear_' + n, 'legs', scale=0.86)
for n in ('gloves', 'gauntlets', 'wraps'): item('i_' + n, 'gear_' + n, 'hands', scale=0.88)
for n in ('boots', 'spurboots', 'moccasins'): item('i_' + n, 'gear_' + n, 'feet', scale=0.88)
for n in ('charm', 'locket', 'pocketwatch', 'rosary', 'star', 'vial'): item('i_' + n, 'gear_' + n, 'trinket', scale=0.84, rim='#6a8aaa')
for n in ('scattergun', 'coachgun', 'breachgun', 'revolver', 'peacemaker', 'longiron', 'lantern', 'censer', 'signallamp', 'hexdoll', 'bonefetish', 'ravenstaff', 'bowie', 'tomahawk', 'twinblades'):
    item('i_' + n, 'wpn_' + n, 'weapon', scale=0.96 if n not in ('lantern', 'censer', 'signallamp', 'hexdoll') else 0.86, rim='#c89050' if n in ('lantern', 'signallamp', 'censer') else None)
for n in ('spur', 'pelt', 'bone', 'cartridge', 'kerchief', 'ring', 'dirt', 'silk', 'foolsgold', 'fang', 'fur', 'mandible', 'eggsac', 'card', 'poster', 'nail', 'tag'): item('i_junk_' + n, 'junk_' + n, 'junk', scale=0.84)
for n in ('copper', 'silver', 'sage', 'ghost', 'hide', 'chitin'): item('i_mat_' + n, 'mat_' + n, 'mat', scale=0.86, rim='#9fe8ff' if n == 'ghost' else None)
for n in ('snakeoil', 'coffee', 'ironhide', 'gunsmoke', 'vigor'): item('i_con_' + n, 'con_' + n, 'con', scale=0.84, rim={'vigor': '#ff6060', 'gunsmoke': '#ffa040', 'ironhide': '#a0c0e0'}.get(n))
for n in ('beans', 'jerky', 'cornbread', 'cowcoffee', 'drumstick', 'steak', 'stew', 'roast', 'pie', 'chili', 'skewer', 'hardtack', 'peaches', 'sarsaparilla', 'tamales', 'champurrado'): item('i_food_' + n, 'food_' + n, 'food', scale=0.88)
for n in ('coymeat', 'lobomeat', 'buzzmeat', 'spiderleg', 'houndrib', 'crawler', 'beansack', 'cornmeal', 'spices', 'coffeebean'): item('i_ing_' + n, 'ing_' + n, 'ing', scale=0.86)
for n in ('small', 'hide', 'big'): item('i_bag_' + n, 'bag_' + n, 'bag', scale=0.86)
item('coin', 'misc_coins', 'gold', scale=0.86, rim='#ffe080')
item('i_horse', 'misc_horse', 'earth', scale=0.9); item('i_stallion', 'misc_stallion', 'shadow', scale=0.9, rim='#ff6040')

# ---------------- abilities ----------------
C = S / 2
def A(key, bg, fn): make('a_' + key, bg, fn)
# Warden
A('bash', 'phys', lambda im: (obj(im, 'wpn_scattergun', 0.95, 0.46, 0.55, rot=10), star(im, 112, 58, 10, 36, 9, '#ffb040', 0.2), glow(im, 112, 58, 34, '#ffd080', 0.9)))
A('ironwall', 'steel', lambda im: (ring(im, C, C, 66, 6, '#ff4020', 0.7, 2), ring(im, C, C, 54, 4, '#ff6030', 0.6, 2), obj(im, 'prop_shield', 0.78, rim='#ff5030')))
A('cleave', 'phys', lambda im: (swoosh(im, C, C + 6, 52, 150, 390, 30, '#ffd8a0'), swoosh(im, C, C + 6, 52, 160, 370, 12, '#ffffff', 0.7), obj(im, 'wpn_scattergun', 0.8, 0.5, 0.52, rot=35)))
A('holdline', 'steel', lambda im: (glow(im, C, C, 70, '#80c0ff', 0.8), obj(im, 'prop_shield', 0.74, rim='#a0d0ff'), [poly(im, [(C - 20, 140 - i * 16), (C, 124 - i * 16), (C + 20, 140 - i * 16), (C + 20, 148 - i * 16), (C, 132 - i * 16), (C - 20, 148 - i * 16)], '#e0f0ff', 0.6, mode='screen') for i in range(2)]))
A('charge', 'phys', lambda im: (streaks(im, 14, math.pi, '#ffe0b0', 3, 0.8, (30, 70), (2, 5), (60, 20, 170, 150)), obj(im, 'prop_shield', 0.66, 0.6, 0.5, rim='#ffc080'), poly(im, [(14, 70), (44, 70), (44, 56), (66, 80), (44, 104), (44, 90), (14, 90)], '#ffd060', 0.85, mode='screen')))
A('roar', 'blood', lambda im: (rays(im, C, C, 14, 10, 80, '#ff5030', 0.3, 0.1, 0.7), [ring(im, C, C, r, 5, '#ffb080', 0.6) for r in (30, 46, 62)], obj(im, 'prop_skull', 0.5, rim='#ff4020')))
A('quake', 'earth', lambda im: (line(im, [(C, 120), (52, 140), (30, 150)], '#1a1008', 5), line(im, [(C, 120), (110, 136), (140, 128)], '#1a1008', 5), line(im, [(C, 120), (C + 6, 150)], '#1a1008', 4), puffs(im, [(30, 132, 18), (130, 130, 16), (56, 142, 14), (108, 146, 14)], '#d8c098', '#8a7050', 0.9), obj(im, 'prop_boot', 0.62, 0.52, 0.42, rot=-8)))
# Gunslinger
A('quickdraw', 'gun', lambda im: (obj(im, 'wpn_revolver', 0.82, 0.4, 0.58), star(im, 120, 44, 8, 30, 8, '#ffd060', 0.3), glow(im, 120, 44, 30, '#fff0c0', 1.0), streaks(im, 3, -0.62, '#fff8e0', 5, 0.9, (40, 60), (2, 3), (126, 36, 140, 40))))
A('aimed', 'gun', lambda im: (obj(im, 'wpn_longiron', 0.95, 0.42, 0.6, alpha=0.9), ring(im, 108, 54, 30, 5, '#ff3020', 0.95, 0.6, 'normal'), line(im, [(108, 14), (108, 40)], '#ff3020', 4), line(im, [(108, 68), (108, 94)], '#ff3020', 4), line(im, [(68, 54), (94, 54)], '#ff3020', 4), line(im, [(122, 54), (148, 54)], '#ff3020', 4), circle(im, 108, 54, 4, '#ffe060')))
A('fan', 'gun', lambda im: (obj(im, 'wpn_revolver', 0.78, 0.36, 0.62), [ (star(im, 104 + i * 12, 44 + i * 12, 5, 18, 7, '#ffd060', i), glow(im, 104 + i * 12, 44 + i * 12, 18, '#ffe8a0', 0.8)) for i in range(4)]))
A('hamstring', 'blood', lambda im: (obj(im, 'prop_boot', 0.7, 0.45, 0.55), streaks(im, 1, -2.3, '#fff0d0', 4, 1.0, (70, 70), (4, 4), (150, 20, 151, 21)), star(im, 80, 84, 6, 26, 8, '#ff3020', 0.5, mode='normal'), poly(im, [(126, 96), (146, 96), (136, 120)], '#ff6040', 0.9)))
def eye(im, col_iris='#ffcf40', pupil='#1a0a00', glowc='#ffd060'):
    glow(im, C, C, 72, glowc, 0.7)
    poly(im, [(14, C)] + [(C + math.cos(math.radians(a)) * 66, C - math.sin(math.radians(a)) * 34) for a in range(170, 9, -10)] + [(146, C)] + [(C + math.cos(math.radians(a)) * 66, C + math.sin(math.radians(a)) * 34) for a in range(10, 171, 10)], '#f4ecd8')
    circle(im, C, C, 28, col_iris); circle(im, C, C, 12, pupil); circle(im, C - 9, C - 9, 6, '#ffffff', 0.9)
    line(im, [(C, C - 44), (C, C - 30)], '#ff3020', 4); line(im, [(C, C + 30), (C, C + 44)], '#ff3020', 4)
A('deadeye', 'gun', lambda im: eye(im))
A('dustoff', 'dust', lambda im: (puffs(im, [(40, 110, 30), (80, 118, 34), (122, 106, 30), (60, 80, 26), (104, 80, 24), (82, 58, 20)], '#f0e2c4', '#a88a60'), obj(im, 'gear_stetson', 0.5, 0.56, 0.3, rot=-20, shadow=False)))
A('trickshot', 'gun', lambda im: (line(im, [(18, 130), (64, 40), (100, 120), (146, 30)], '#fff0c0', 5, 0.95, 1.0, 'screen'), [ (star(im, x, y, 4, 16, 7, '#ffb040', 0.4), glow(im, x, y, 18, '#ffd080', 0.8)) for (x, y) in ((64, 40), (100, 120))], obj(im, 'junk_cartridge', 0.3, 0.86, 0.2, rot=-40, shadow=False)))
# Lamplighter
A('sunwick', 'holy', lambda im: (streaks(im, 8, 2.4, '#fff4c0', 6, 0.8, (40, 80), (3, 7), (90, 40, 150, 80)), glow(im, 66, 94, 60, '#fff0a0', 1.0), circle(im, 66, 94, 22, '#fffbe8'), rays(im, 66, 94, 10, 20, 48, '#fff0b0', 0.25, 0.3, 0.8)))
A('mend', 'light', lambda im: (glow(im, C, C, 70, '#ffe8a0', 0.7), obj(im, 'wpn_lantern', 0.7, 0.42, 0.55, rim='#ffe090'), poly(im, [(104, 40), (120, 40), (120, 58), (138, 58), (138, 74), (120, 74), (120, 92), (104, 92), (104, 74), (86, 74), (86, 58), (104, 58)], '#7aff8a', 0.95, outline='#1a5a20', ow=2)))
A('kindle', 'holy', lambda im: (glow(im, C, C + 10, 60, '#ffa040', 0.8), flame(im, C, 116, 80, 30), [circle(im, C + math.cos(t) * (20 + t * 6), 110 - t * 12, 3, '#fff0a0', 0.9, mode='screen') for t in np.linspace(0, 6, 9)]))
A('ward', 'light', lambda im: (obj(im, 'wpn_lantern', 0.58), circle(im, C, C, 62, None, 0.95, 1.5, 'screen', '#a0e0ff', 6), glow(im, C - 20, C - 24, 40, '#e0f8ff', 0.5)))
A('halo', 'holy', lambda im: (rays(im, C, C, 16, 30, 76, '#fff0a0', 0.25, 0.1, 0.75), ring(im, C, C, 40, 10, '#fffbe0', 1.0, 1.5), glow(im, C, C, 46, '#ffe080', 0.9)))
A('dawn', 'holy', lambda im: (rays(im, C, 118, 12, 30, 110, '#fff4b0', 0.25, math.pi, 0.85), circle(im, C, 118, 36, '#fff6d8'), poly(im, [(0, 118), (S, 118), (S, S), (0, S)], '#4a2a10', 0.95)))
A('beacon', 'light', lambda im: (poly(im, [(C - 12, 0), (C + 12, 0), (C + 22, 110), (C - 22, 110)], '#fff4c0', 0.6, 3, 'screen'), [ring(im, C, 124, r, 4, '#ffe090', 0.8, 1.0, 'screen', 180, 360) for r in (30, 46, 62)], obj(im, 'wpn_lantern', 0.48, 0.5, 0.7, rim='#ffe090')))
# Hexer
A('hexbolt', 'shadow', lambda im: (streaks(im, 8, 2.5, '#c080ff', 7, 0.7, (40, 80), (3, 7), (90, 40, 150, 80)), glow(im, 66, 94, 56, '#b070ff', 1.0), circle(im, 66, 94, 20, '#2a0a3a'), circle(im, 66, 94, 20, None, 1, 1, 'screen', '#e0b0ff', 4), [drop(im, 50 + i * 16, 128 + (i % 2) * 8, 5, '#3a0a5a', '#c080ff') for i in range(3)]))
A('blight', 'shadow', lambda im: (puffs(im, [(40, 116, 26), (80, 124, 30), (122, 114, 26), (60, 90, 22), (102, 92, 22)], '#7aa040', '#3a5a1a', 0.9), obj(im, 'prop_skull', 0.6, 0.5, 0.44, rim='#90ff60', tint='#80a060')))
A('drain', 'blood', lambda im: (obj(im, 'prop_heart', 0.5, 0.32, 0.62), line(im, [(64, 92), (80, 66), (104, 70), (110, 50), (128, 36)], '#c050ff', 8, 0.9, 1.5, 'screen'), line(im, [(64, 92), (80, 66), (104, 70), (110, 50), (128, 36)], '#ffb0ff', 3, 0.9, 0.5, 'screen'), glow(im, 128, 36, 30, '#c060ff', 0.9)))
A('wither', 'shadow', lambda im: (obj(im, 'prop_hand', 0.8, 0.5, 0.55, tint='#6a8a5a'), [poly(im, [(126, 40 + i * 22), (146, 40 + i * 22), (136, 54 + i * 22)], '#9aff70', 0.8, mode='screen') for i in range(3)]))
A('boneward', 'shadow', lambda im: (circle(im, C, C, 64, None, 0.9, 1.5, 'screen', '#d0c0ff', 7), [obj(im, 'junk_bone', 0.32, 0.5 + 0.36 * math.cos(a), 0.5 + 0.36 * math.sin(a), rot=-math.degrees(a) + 90, shadow=False) for a in np.linspace(0, 2 * math.pi, 7)[:-1]], obj(im, 'prop_skull', 0.38, rim='#b090ff')))
def swarm(im):
    glow(im, C, C, 70, '#a0c040', 0.5)
    rng = random.Random(5)
    for i in range(40):
        a = rng.random() * 6.28; r = rng.random() ** 0.6 * 70
        circle(im, C + math.cos(a) * r, C + math.sin(a) * r * 0.8, rng.uniform(1.5, 3.2), '#1e240c', 0.85)
    for (sc, x, y, r) in ((0.62, 0.42, 0.58, 20), (0.42, 0.74, 0.3, -25)): obj(im, 'prop_locust', sc, x, y, rot=r)
A('swarm', 'earth', swarm)
A('grasp', 'shadow', lambda im: (glow(im, C, 130, 70, '#a060ff', 0.9), obj(im, 'prop_hand', 0.9, 0.5, 0.52, rim='#b070ff')))
# Drifter
A('slash', 'earth', lambda im: (obj(im, 'wpn_bowie', 0.8, 0.42, 0.6), swoosh(im, 70, 90, 60, 200, 330, 22, '#ffffff', 0.9)))
A('toss', 'earth', lambda im: (ring(im, C, C, 50, 4, '#ffe0b0', 0.6, 1.0, 'screen', 200, 340), ring(im, C, C, 40, 3, '#ffe0b0', 0.5, 1.0, 'screen', 220, 330), obj(im, 'wpn_tomahawk', 0.74, 0.55, 0.52, rot=-30)))
A('gut', 'blood', lambda im: (obj(im, 'wpn_bowie', 0.76, 0.45, 0.45, rot=-20), [drop(im, x, y, r, '#c01a10', '#ff8070') for (x, y, r) in ((60, 120, 9), (86, 136, 7), (110, 118, 8), (40, 140, 5))]))
def silhouettes(im):
    for i, (x, a) in enumerate(((52, 0.35), (80, 0.6), (108, 1.0))):
        l = layer(); circle(l, x, 46, 13, '#f0e8d8'); poly(l, [(x - 18, 60), (x + 18, 60), (x + 14, 120), (x - 14, 120)], '#f0e8d8'); poly(l, [(x - 22, 40), (x + 22, 40), (x + 12, 34), (x - 12, 34)], '#f0e8d8')
        add(im, l, 'normal', a * 0.85)
    poly(im, [(20, 140), (40, 130), (40, 136), (140, 136), (140, 144), (40, 144), (40, 150)], '#ffe080', 0.9)
A('sidestep', 'dust', silhouettes)
def pounce(im):
    glow(im, C, C, 70, '#ff6040', 0.4)
    for i in range(3):
        cx = 150 + i * 26
        swoosh(im, cx, 40, 110, 160, 215, 16, '#ff3020', 0.9, 'normal', 1.2)
        swoosh(im, cx, 40, 110, 162, 213, 6, '#ffd0c0', 0.9, 'screen', 0.6)
A('pounce', 'blood', pounce)
A('flurry', 'earth', lambda im: (obj(im, 'wpn_twinblades', 0.72), [swoosh(im, C, C, r, a, a + 110, 12, '#ffffff', 0.75) for (r, a) in ((60, 190), (48, 300), (66, 60))]))
A('vanish', 'dust', lambda im: (puffs(im, [(36, 112, 28), (80, 122, 32), (124, 110, 28), (58, 82, 24), (104, 84, 22)], '#e8d8b8', '#9a7a50', 0.95), (lambda l: (circle(l, 80, 46, 14, '#2a2016'), poly(l, [(60, 60), (100, 60), (96, 110), (64, 110)], '#2a2016'), add(im, l, 'normal', 0.45)))(layer())))
# racials
A('stubborn', 'green', lambda im: (obj(im, 'prop_flag', 0.86, 0.48, 0.52), poly(im, [(110, 92), (124, 92), (124, 106), (138, 106), (138, 120), (124, 120), (124, 134), (110, 134), (110, 120), (96, 120), (96, 106), (110, 106)], '#7aff8a', 0.95, outline='#1a5a20', ow=2)))
def tornado(im):
    for i in range(9):
        y = 30 + i * 13; w = 64 - i * 6.5
        ring(im, C + math.sin(i * 0.9) * 8, y, w, 7, '#f0dcb0', 0.8, 1.2, 'screen', 0, 360)
    puffs(im, [(50, 140, 16), (110, 140, 16), (80, 146, 14)], '#e0c898', '#8a6a40', 0.8)
A('dustdevil', 'dust', tornado)
A('ashveil', 'steel', lambda im: (puffs(im, [(46, 104, 28), (80, 112, 30), (116, 100, 28), (64, 70, 24), (100, 66, 22)], '#9a968e', '#4a4640'), circle(im, 70, 82, 5, '#ffc060', 1, 0.5, 'screen'), circle(im, 92, 82, 5, '#ffc060', 1, 0.5, 'screen'), glow(im, 81, 82, 26, '#ff9030', 0.6)))
A('overclock', 'fire', lambda im: (glow(im, C, C, 70, '#ff7020', 0.8), obj(im, 'prop_gear', 0.74, rim='#ff8030'), puffs(im, [(118, 40, 16), (134, 26, 12), (106, 26, 10)], '#f0f0f0', '#9a9a9a', 0.8)))
# generic and creature auras
def au(key, bg, fn): make('au_' + key, bg, fn)
au('stun', 'gold', lambda im: ([star(im, C + math.cos(a) * 42, C + math.sin(a) * 22 + 10, 6, 18, 5, '#ffe060', a, 1.0, 0.6, 'normal') for a in np.linspace(0, 2 * math.pi, 6)[:-1]], ring(im, C, C + 10, 44, 4, '#fff0a0', 0.6, 1, 'screen')))
au('slow', 'steel', lambda im: ([poly(im, [(C - 30, 40 + i * 30), (C + 30, 40 + i * 30), (C, 64 + i * 30)], '#a0d0ff', 0.85 - i * 0.2, mode='screen') for i in range(3)]))
def web(im):
    for i in range(10):
        a = i * math.pi / 5; line(im, [(C, C), (C + math.cos(a) * 90, C + math.sin(a) * 90)], '#f0f0f0', 2, 0.8)
    for r in (16, 32, 48, 64):
        pts = [(C + math.cos(i * math.pi / 5) * r * (1 - 0.08 * (i % 2)), C + math.sin(i * math.pi / 5) * r * (1 - 0.08 * (i % 2))) for i in range(11)]
        line(im, pts, '#f0f0f0', 2, 0.8)
au('web', 'steel', web)
au('venom', 'green', lambda im: (glow(im, C, C, 60, '#80ff40', 0.6), drop(im, C, C + 22, 30, '#58c020', '#e0ffb0')))
au('dread', 'shadow', lambda im: (glow(im, C, C, 70, '#6040c0', 0.8), circle(im, C, C, 44, '#d8d0ff'), circle(im, C + 20, C - 10, 40, '#2a1440'), circle(im, 60, 76, 5, '#ff4040')))
au('brand', 'fire', lambda im: (glow(im, C, C, 66, '#ff6010', 1.0), star(im, C, C, 18, 44, 6, '#ffb030', 0.3, 1.0, 0.8), circle(im, C, C, 16, '#2a0a02')))
au('dot', 'green', lambda im: (obj(im, 'prop_skull', 0.6, tint='#80a060'), drop(im, 120, 120, 12, '#58c020', '#e0ffb0')))
au('hot', 'light', lambda im: (glow(im, C, C, 66, '#a0ffa0', 0.7), poly(im, [(68, 30), (92, 30), (92, 68), (130, 68), (130, 92), (92, 92), (92, 130), (68, 130), (68, 92), (30, 92), (30, 68), (68, 68)], '#7aff8a', 0.95, outline='#1a5a20', ow=3)))
au('buff', 'gold', lambda im: ([poly(im, [(C - 34, 120 - i * 34), (C, 86 - i * 34), (C + 34, 120 - i * 34), (C + 34, 134 - i * 34), (C, 100 - i * 34), (C - 34, 134 - i * 34)], '#ffe080', 0.95 - i * 0.25, mode='screen') for i in range(3)]))
au('shield', 'light', lambda im: (circle(im, C, C, 60, None, 1, 1.5, 'screen', '#a0e0ff', 8), glow(im, C - 18, C - 22, 40, '#e0f8ff', 0.6)))
au('coach', 'earth', lambda im: obj(im, 'prop_chuckwagon', 0.92))
au('eat', 'food', lambda im: obj(im, 'food_stew', 0.86))
au('drink', 'food', lambda im: obj(im, 'food_cowcoffee', 0.86))
au('fed', 'food', lambda im: (glow(im, C, C, 70, '#ffd080', 0.6), obj(im, 'food_steak', 0.84, rim='#ffd080')))

# ---------------- professions, menus, stats, groups ----------------
def P(key, bg, model, **kw): make(key, bg, lambda im: obj(im, model, **kw))
P('p_prospecting', 'earth', 'prop_pick', scale=0.92); P('p_foraging', 'green', 'mat_sage', scale=0.88); P('p_skinning', 'blood', 'prop_knifeskin', scale=0.9)
P('p_smithing', 'fire', 'prop_anvil', scale=0.9, rim='#ff8040'); P('p_tonics', 'teal', 'prop_flask', scale=0.86, rim='#80ffa0'); P('p_leather', 'ui', 'prop_needle', scale=0.9)
make('p_cooking', 'fire', lambda im: (glow(im, C, 118, 56, '#ff8030', 0.9), obj(im, 'prop_skillet', 0.9, 0.5, 0.5)))
P('m_char', 'ui', 'gear_stetson', scale=0.9); P('m_bags', 'bag', 'bag_big', scale=0.86); P('m_quests', 'ui', 'prop_book', scale=0.86); P('m_map', 'ui', 'prop_map', scale=0.9)
P('m_group', 'ui', 'prop_posse', scale=0.92); P('m_menu', 'steel', 'prop_cog', scale=0.86); P('m_craft', 'fire', 'prop_anvil', scale=0.9); P('m_rep', 'ui', 'prop_flag', scale=0.88)
def bubbles(im):
    poly(im, [(70, 96), (60, 122), (88, 100)], '#f0e6d0', 1, outline='#3a2a1a', ow=3); circle(im, 66, 72, 44, '#f0e6d0', outline='#3a2a1a', ow=3)
    poly(im, [(108, 116), (124, 140), (118, 108)], '#e8c878', 1, outline='#3a2a1a', ow=3); circle(im, 104, 92, 36, '#e8c878', outline='#3a2a1a', ow=3)
    for k in range(3): circle(im, 50 + k * 16, 72, 5, '#3a2a1a')
make('m_social', 'ui', bubbles); P('m_pvp', 'blood', 'prop_wanted', scale=0.86); P('m_ach', 'gold', 'prop_trophy', scale=0.86); P('m_finder', 'teal', 'prop_door', scale=0.86)
P('m_settings', 'steel', 'prop_gear', scale=0.86); P('m_help', 'ui', 'prop_book', scale=0.8, rot=12)
make('m_cook', 'fire', lambda im: (glow(im, C, 118, 56, '#ff8030', 0.9), obj(im, 'prop_campfire', 0.92, 0.5, 0.6), flame(im, C, 100, 70, 26)))
def talents(im):
    for (x0, y0, x1, y1) in ((C, 130, C, 80), (C, 80, 40, 40), (C, 80, 120, 40), (C, 80, C, 30)): line(im, [(x0, y0), (x1, y1)], '#d8b070', 6)
    for (x, y, c) in ((C, 130, '#e0a040'), (C, 80, '#ffd060'), (40, 40, '#80c0ff'), (120, 40, '#ff8060'), (C, 30, '#b080ff')): circle(im, x, y, 13, c, outline='#2a1a0a', ow=3); glow(im, x, y, 20, c, 0.5)
make('m_talents', 'gold', talents)
P('s_health', 'blood', 'prop_heart', scale=0.8); P('s_armor', 'steel', 'prop_shield', scale=0.82); P('s_grit', 'steel', 'gear_gauntlets', scale=0.86)
P('s_might', 'gun', 'wpn_revolver', scale=0.92); P('s_spirit', 'light', 'wpn_lantern', scale=0.8, rim='#ffe090'); make('s_crit', 'gun', lambda im: eye(im, '#ff6040', '#1a0000', '#ff8040'))
make('s_weapon', 'weapon', lambda im: (obj(im, 'wpn_bowie', 0.8, 0.5, 0.5, rot=0), obj(im, 'wpn_tomahawk', 0.8, 0.5, 0.5, flip=True)))
make('s_damage', 'fire', lambda im: (star(im, C, C, 22, 64, 10, '#ffb040', 0.2), glow(im, C, C, 50, '#fff0c0', 1.0)))
make('s_heal', 'light', lambda im: ICONS.__setitem__ if False else (glow(im, C, C, 66, '#a0ffa0', 0.7), poly(im, [(68, 30), (92, 30), (92, 68), (130, 68), (130, 92), (92, 92), (92, 130), (68, 130), (68, 92), (30, 92), (30, 68), (68, 68)], '#7aff8a', 0.95, outline='#1a5a20', ow=3)))
make('s_resource', 'light', lambda im: (glow(im, C, C + 10, 60, '#80b0ff', 0.8), drop(im, C, C + 22, 32, '#3a7bd5', '#c0e0ff')))
make('s_speed', 'dust', lambda im: (streaks(im, 10, math.pi, '#fff0d0', 11, 0.8, (30, 60), (2, 5), (70, 30, 160, 140)), obj(im, 'gear_spurboots', 0.74, 0.58, 0.5)))
make('s_threat', 'blood', lambda im: ([ring(im, C, C, r, 6, '#ff6040', 0.75) for r in (24, 42, 60)], circle(im, C, C, 12, '#ff3020')))
make('s_regen', 'green', lambda im: (glow(im, C, C, 60, '#80ff80', 0.6), line(im, [(C + math.cos(t) * t * 6, C + math.sin(t) * t * 6) for t in np.linspace(0, 11, 60)], '#c0ffc0', 6, 0.95, 1, 'screen')))
P('s_thrift', 'gold', 'misc_coins', scale=0.84); P('s_cooldown', 'trinket', 'gear_pocketwatch', scale=0.82)
P('ac_0', 'gold', 'prop_trophy', scale=0.84); P('ac_1', 'ui', 'prop_book', scale=0.84); P('ac_2', 'ui', 'prop_map', scale=0.88); P('ac_3', 'blood', 'prop_skull', scale=0.76)
P('ac_4', 'teal', 'prop_door', scale=0.84); P('ac_5', 'blood', 'prop_noose', scale=0.84); P('ac_6', 'fire', 'prop_anvil', scale=0.88); make('ac_7', 'ui', bubbles)
P('f_saltlick', 'trinket', 'gear_star', scale=0.82, rim='#e0e8ff'); P('f_coldvein', 'earth', 'gear_helm', scale=0.86)
make('f_dawn', 'holy', lambda im: (rays(im, C, C, 12, 20, 78, '#fff4b0', 0.25, 0.0, 0.8), circle(im, C, C, 28, '#fff6d8'), glow(im, C, C, 40, '#ffe080', 0.8)))
P('f_kerchief', 'blood', 'junk_kerchief', scale=0.88)
make('c_warden', 'steel', lambda im: (obj(im, 'wpn_scattergun', 0.9, 0.5, 0.5, rot=0, alpha=0.95), obj(im, 'prop_shield', 0.56, 0.36, 0.62)))
make('c_gunslinger', 'gun', lambda im: (obj(im, 'wpn_revolver', 0.8, 0.42, 0.55), obj(im, 'wpn_revolver', 0.8, 0.58, 0.55, flip=True)))
make('c_lamplighter', 'light', lambda im: (glow(im, C, C, 60, '#ffe090', 0.8), obj(im, 'wpn_lantern', 0.78, rim='#ffe090')))
make('c_hexer', 'shadow', lambda im: (glow(im, C, C, 60, '#b070ff', 0.8), obj(im, 'wpn_hexdoll', 0.82, rim='#b070ff')))
make('c_drifter', 'earth', lambda im: (obj(im, 'wpn_tomahawk', 0.86, 0.42, 0.5, rot=10), obj(im, 'wpn_bowie', 0.7, 0.62, 0.58, rot=-30)))
P('r_settler', 'green', 'gear_stetson', scale=0.9); make('r_dustborn', 'dust', lambda im: (puffs(im, [(40, 118, 26), (80, 126, 30), (122, 116, 26)], '#f0e2c4', '#a88a60', 0.9), obj(im, 'junk_kerchief', 0.7, 0.5, 0.4)))
make('r_ashen', 'steel', lambda im: (obj(im, 'prop_skull', 0.7, tint='#8a8880'), circle(im, 66, 74, 6, '#ffc060', 1, 0.8, 'screen'), circle(im, 92, 74, 6, '#ffc060', 1, 0.8, 'screen'), glow(im, 79, 74, 26, '#ff9030', 0.7)))
P('r_ironjack', 'fire', 'prop_gear', scale=0.82, rim='#ffa040')
make('d_deep', 'light', lambda im: (obj(im, 'prop_door', 0.86), glow(im, C, C, 30, '#60c0ff', 0.6)))
make('d_works', 'fire', lambda im: (glow(im, C, C + 10, 60, '#ff6010', 0.9), obj(im, 'prop_door', 0.86)))
make('q_quest', 'gold', lambda im: (glow(im, C, C, 60, '#ffe060', 0.7), poly(im, [(68, 20), (92, 20), (88, 104), (72, 104)], '#ffd030', outline='#3a2a00', ow=3), circle(im, C, 126, 12, '#ffd030', outline='#3a2a00', ow=3)))

# ---------------- personages (0.21) ----------------
make('r_cityslicker', 'gold', lambda im: (glow(im, C, C, 60, '#ffe080', 0.5), obj(im, 'misc_coins', 0.5, 0.66, 0.72), obj(im, 'gear_bowler', 0.78, 0.46, 0.44)))
make('r_administrator', 'ui', lambda im: (obj(im, 'prop_book', 0.8, 0.44, 0.54, rot=8), obj(im, 'gear_pocketwatch', 0.46, 0.7, 0.66, rim='#ffe0a0')))
make('r_frontiersman', 'dust', lambda im: (puffs(im, [(36, 124, 22), (70, 132, 26), (110, 128, 24), (136, 118, 18)], '#f0e2c4', '#a88a60', 0.7), obj(im, 'gear_moccasins', 0.56, 0.68, 0.7), obj(im, 'wpn_tomahawk', 0.9, 0.42, 0.42, rot=30, rim='#fff0d0')))
make('r_outlaw', 'blood', lambda im: (obj(im, 'prop_wanted', 0.8, 0.46, 0.46), obj(im, 'junk_kerchief', 0.56, 0.64, 0.72)))
make('r_lawman', 'steel', lambda im: (rays(im, C, C, 10, 24, 76, '#fff0c0', 0.2, 0.0, 0.5), obj(im, 'gear_star', 0.82, rim='#ffe090')))
A('fasttalk', 'gold', lambda im: (bubbles(im), star(im, 124, 40, 4, 16, 4, '#fff6c0', 0.4), star(im, 36, 128, 3, 12, 4, '#fff6c0', 0.2)))
A('requisition', 'light', lambda im: (glow(im, C, C, 66, '#80b0ff', 0.7), obj(im, 'prop_book', 0.78, 0.46, 0.52), drop(im, 116, 106, 20, '#3a7bd5', '#c0e0ff')))
A('desperado', 'blood', lambda im: (star(im, C, C, 20, 70, 12, '#ff9040', 0.15, 0.9), glow(im, C, C, 46, '#ffd080', 0.8), obj(im, 'wpn_revolver', 0.96, rot=15, rim='#ffd080')))
A('tinstar', 'holy', lambda im: (ring(im, C, C, 62, 8, '#fff0b0', 0.85), glow(im, C, C, 56, '#ffe090', 0.5), obj(im, 'gear_star', 0.74, rim='#fff0a0')))

# ---------------- atlas ----------------
keys = list(ICONS.keys())
rows = (len(keys) + COLS - 1) // COLS
atlas = Image.new('RGB', (COLS * CELL, max(rows, 1) * CELL), (20, 14, 10))
idx = {}
for i, k in enumerate(keys):
    im = ICONS[k].convert('RGB').resize((CELL, CELL), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(1.0, 40, 2))
    atlas.paste(im, ((i % COLS) * CELL, (i // COLS) * CELL)); idx[k] = i
atlas.save(os.path.join(OUT, 'icons.jpg'), quality=90, optimize=True, progressive=True)
json.dump({'cols': COLS, 'rows': rows, 'cell': CELL, 'map': idx}, open(os.path.join(OUT, 'icons.json'), 'w'))
# labelled preview
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 10)
except Exception: font = ImageFont.load_default()
pc = 12; pw = 96
prev = Image.new('RGB', (pc * pw, ((len(keys) + pc - 1) // pc) * (pw + 14)), (24, 18, 12)); d = ImageDraw.Draw(prev)
for i, k in enumerate(keys):
    x, y = (i % pc) * pw, (i // pc) * (pw + 14)
    prev.paste(ICONS[k].convert('RGB').resize((pw - 8, pw - 8), Image.LANCZOS), (x + 4, y + 4)); d.text((x + 4, y + pw - 2), k[:16], fill=(220, 200, 160), font=font)
prev.save(os.path.join(OUT, 'icons_sheet.jpg'), quality=88)
print('icons', len(keys), 'atlas', atlas.size, os.path.getsize(os.path.join(OUT, 'icons.jpg')), 'bytes')
