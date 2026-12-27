# Sundown Reach 0.24: builds every walk-in town building (outside, inside and furniture) from shared/town.js's layout
# (dumped to town.json), as Blender meshes split by material, saves town.blend, and writes the packed game meshes
# (js/town-model.js). UVs are planar per face in world units, so the painted tiles repeat at a true scale.
# 0.59 heroic scale: rooms, doors and furniture come scaled from shared/town.js; the fixed sizes here (windows, false
# fronts, porches, awnings, balconies, towers, chairs and pews) grow by HS and HF to match.
HS, HF = 1.5, 1.25
import json, math, os, sys, base64, random
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SPEC = json.load(open(os.path.join(HERE, 'town.json')))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUTJS = argv[0] if argv else os.path.join(HERE, '..', '..', 'js', 'town-model.js')
os.makedirs(os.path.join(HERE, 'out', 'town'), exist_ok=True)
ATLAS = json.load(open(os.path.join(HERE, 'atlas.json')))   # sign and picture rectangles, from paint_town.py
WALL = 0.3
# world size of one texture tile, per material
TILE = {'siding': 3.0, 'boards': 3.0, 'adobe': 4.0, 'brick': 2.4, 'shingle': 3.0, 'tin': 3.0, 'stone': 3.0, 'floor': 3.0, 'wallpaper': 2.6,
        'wood': 1.6, 'cloth': 1.6, 'metal': 1.5, 'glass': 1.0, 'glow': 1.0, 'plaster': 4.0, 'straw': 1.6, 'signs': 1.0}
MATS = ['siding', 'boards', 'adobe', 'brick', 'shingle', 'tin', 'stone', 'floor', 'wallpaper', 'wood', 'cloth', 'metal', 'glass', 'glow', 'plaster', 'straw', 'signs']

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
WHITE = (1, 1, 1)
def tint(h, k=1.0): c = hexc(h); return tuple(min(1, v * k) for v in c)
def mul(a, b): return tuple(x * y for x, y in zip(a, b))

class Geo:
    def __init__(self): self.g = {}
    def buf(self, grp, mat):
        k = (grp, mat)
        if k not in self.g: self.g[k] = {'v': [], 'c': [], 'q': [], 'fit': []}
        return self.g[k]
    def quad(self, grp, mat, pts, col, fit=False):
        # col: one colour, or a list with one per point; fit: False (tile in world units), True (0..1) or a list of uvs
        b = self.buf(grp, mat); i = len(b['v']); b['v'].extend(pts); b['c'].extend(col if isinstance(col, list) else [col] * len(pts))
        b['q'].append(tuple(range(i, i + len(pts)))); b['fit'].append(fit)

G = Geo()
FLOOR = [0.0]   # the floor of the building being built

class Frame:
    """a building's frame: local (lx, y, lz) -> world. lx right as you walk in, lz inward from the front wall line.
    It is a mirror image of the world's axes, an item's frame (below) is not: the face windings follow .mirror."""
    mirror = True
    def __init__(self, B):
        self.cx, self.zf, self.f = B['cx'], (B['cz'] + B['face'] * B['d'] / 2), B['face']
    def w(self, lx, y, lz): return (self.cx + self.f * lx, y, self.zf - self.f * lz)

class ItemFrame:
    """a furniture item: lx across, lz back (-lz is its front, towards the door at rot 0)"""
    mirror = False
    def __init__(self, x, z, ry): self.x, self.z, self.c, self.s = x, z, math.cos(ry), math.sin(ry)
    def w(self, lx, y, lz): return (self.x + lx * self.c + lz * self.s, y, self.z - lx * self.s + lz * self.c)

FACES = {   # unit corners of a box's faces, outward in a mirrored frame
    'top': [(-1, 1, -1), (1, 1, -1), (1, 1, 1), (-1, 1, 1)],
    'bottom': [(-1, -1, 1), (1, -1, 1), (1, -1, -1), (-1, -1, -1)],
    'front': [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1)],   # faces -lz
    'back': [(1, -1, 1), (-1, -1, 1), (-1, 1, 1), (1, 1, 1)],
    'l': [(-1, -1, 1), (-1, -1, -1), (-1, 1, -1), (-1, 1, 1)],
    'r': [(1, -1, -1), (1, -1, 1), (1, 1, 1), (1, 1, -1)],
}

def box(F, grp, mat, c, s, col, ry=0.0, skip=(), mats=None, rz=0.0, taper=1.0):
    """box centred at local c with size s=(w,h,d). ry: turned about its upright; rz: tipped sideways (crooked things);
    taper: width and depth of the top compared with the bottom. col may be a function of the world height."""
    lx, y, lz = c; hw, hh, hd = s[0] / 2, s[1] / 2, s[2] / 2
    cz_, sz_ = math.cos(rz), math.sin(rz); cy_, sy_ = math.cos(ry), math.sin(ry)
    def P(u, v, t):
        k = taper if v > 0 else 1.0
        dx, dy, dz = u * hw * k, v * hh, t * hd * k
        dx, dy = dx * cz_ - dy * sz_, dx * sz_ + dy * cz_
        return F.w(lx + dx * cy_ + dz * sy_, y + dy, lz - dx * sy_ + dz * cy_)
    if not rz and (max(s) < 0.4 or F.w(0, y - hh, 0)[1] < FLOOR[0] + 2.2): skip = tuple(skip) + ('bottom',)
    for k, pts in FACES.items():
        if k in skip: continue
        q = [P(*p) for p in pts]
        if not F.mirror: q = q[::-1]
        G.quad(grp, (mats or {}).get(k, mat), q, [col(p[1]) for p in q] if callable(col) else col)

def cyl(F, grp, mat, c, r, h, col, seg=8, r2=None, cap=True, bottom=False):
    lx, y, lz = c; r2 = r if r2 is None else r2
    ring = lambda rr, yy: [F.w(lx + math.cos(2 * math.pi * i / seg) * rr, yy, lz + math.sin(2 * math.pi * i / seg) * rr) for i in range(seg)]
    lo, hi = ring(r, y), ring(r2, y + h)
    for i in range(seg):
        j = (i + 1) % seg; q = [hi[i], hi[j], lo[j], lo[i]]
        G.quad(grp, mat, q[::-1] if F.mirror else q, col)
    if cap: G.quad(grp, mat, hi if F.mirror else hi[::-1], col)
    if bottom: G.quad(grp, mat, lo[::-1] if F.mirror else lo, col)

def beam(F, grp, mat, p0, p1, th, col, th2=None, ends=False):
    """a square timber (or a tapering one) from p0 to p1, both local"""
    a, b = np.array(p0, float), np.array(p1, float); d = b - a; L = np.linalg.norm(d)
    if L < 1e-6: return
    d /= L; up = np.array([0, 1.0, 0]) if abs(d[1]) < 0.95 else np.array([0, 0, 1.0])
    u = np.cross(up, d); u /= np.linalg.norm(u); v = np.cross(d, u)
    th2 = th if th2 is None else th2
    thin = th < 0.09 and (th2 is None or th2 < 0.09)
    sec = ((-1, -0.7), (1, -0.7), (0, 1)) if thin else ((-1, -1), (1, -1), (1, 1), (-1, 1))
    ring = lambda o, t: [o + (u * i + v * j) * t / 2 for i, j in sec]
    r0, r1 = ring(a, th), ring(b, th2)
    quads = [[r0[i], r0[(i + 1) % len(sec)], r1[(i + 1) % len(sec)], r1[i]] for i in range(len(sec))]
    if ends and not thin: quads += [r0[::-1], r1]
    for q in quads:
        w = [F.w(*p) for p in q]
        G.quad(grp, mat, w[::-1] if F.mirror else w, col)

def poly(F, grp, mat, pts, col, out, fit=False):
    """one flat convex face given in local points, turned so that it looks towards the local direction `out`"""
    w = [F.w(*p) for p in pts]
    o = np.array(F.w(*out), float) - np.array(F.w(0, 0, 0), float)
    n = np.cross(np.subtract(w[1], w[0]), np.subtract(w[2], w[0]))
    if np.dot(n, o) < 0:
        w = w[::-1]
        if isinstance(fit, list): fit = fit[::-1]
    G.quad(grp, mat, w, col, fit)

def slab(F, grp, mat, outline, z0, z1, col, back=True):
    """a convex outline [(lx, y)] cut from a board between lz=z0 (front) and z1"""
    poly(F, grp, mat, [(x, y, z0) for x, y in outline], col, (0, 0, -1))
    if back: poly(F, grp, mat, [(x, y, z1) for x, y in outline], col, (0, 0, 1))
    cx_ = sum(p[0] for p in outline) / len(outline); cy_ = sum(p[1] for p in outline) / len(outline)
    for i in range(len(outline)):
        (x0, y0), (x1, y1) = outline[i], outline[(i + 1) % len(outline)]
        nx, ny = y1 - y0, x0 - x1
        if nx * ((x0 + x1) / 2 - cx_) + ny * ((y0 + y1) / 2 - cy_) < 0: nx, ny = -nx, -ny
        poly(F, grp, mat, [(x0, y0, z0), (x1, y1, z0), (x1, y1, z1), (x0, y0, z1)], col, (nx, ny, 0))

def panel(F, grp, name, c, w, h, n=(0, -1), roll=0.0, col=WHITE):
    """a picture from the atlas, w x h, centred at c, facing the local horizontal direction n=(nx, nz), right way round"""
    u0, v0, u1, v1 = ATLAS[name]; k = -1 if F.mirror else 1
    rx, rz_ = n[1] * k, -n[0] * k            # the viewer's right, in local x and z
    cr, sr = math.cos(roll), math.sin(roll)
    pts = []
    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        du, dv = a * w / 2 * cr - b * h / 2 * sr, a * w / 2 * sr + b * h / 2 * cr
        pts.append(F.w(c[0] + rx * du, c[1] + dv, c[2] + rz_ * du))
    G.quad(grp, 'signs', pts, col, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)])

# ---------------- palettes ----------------
STYLE = {   # walls outside, walls inside, roof, painted trim colour, siding tint
    'zone': {
        'saloon': ('siding', 'wallpaper', 'tin', '#ffce6a', '#c8602e'), 'sheriff': ('brick', 'boards', 'tin', '#c9bda6', None), 'store': ('siding', 'boards', 'tin', '#f4e2b4', '#72a894'),
        'office': ('brick', 'wallpaper', 'tin', '#e0bc74', None), 'church': ('siding', 'plaster', 'shingle', '#8c94a8', '#fbf4e4'), 'stable': ('boards', 'boards', 'shingle', '#f4e8cc', '#e0684a'),
        'hotel': ('siding', 'wallpaper', 'tin', '#4a6488', '#f2cc7c'), 'bank': ('brick', 'wallpaper', 'tin', '#eee4cc', None), 'station': ('siding', 'boards', 'tin', '#b85a34', '#eaac48'),
        'house': ('siding', 'wallpaper', 'shingle', '#fff8e8', '#a8bcc8'), 'shack': ('boards', 'boards', 'tin', '#a88c6a', None)},
    'basin': {
        'saloon': ('adobe', 'plaster', 'tin', '#3e8c8a', '#f0a868'), 'store': ('adobe', 'boards', 'tin', '#6e8c4a', '#ecd090'), 'office': ('boards', 'plaster', 'tin', '#d8c090', None),
        'hotel': ('adobe', 'wallpaper', 'tin', '#9c4458', '#e8b49c'), 'station': ('boards', 'boards', 'tin', '#c89458', None), 'house': ('adobe', 'plaster', 'tin', '#4a90a8', '#f4d4a4'),
        'shack': ('boards', 'boards', 'tin', '#a88c6a', None)},
}
PAPER = {'saloon': '#c4604e', 'hotel': '#6e929c', 'bank': '#6c8a6a', 'office': '#a09a68', 'house': '#aab4c8'}   # wallpaper colour by parlour
HOUSE_TINTS = ['#9cc0d4', '#e8d490', '#d8a49c', '#b4d0a0']
SIGN = {'saloon': 'saloon', 'store': 'store', 'sheriff': 'sheriff', 'office': 'office', 'stable': 'stable', 'hotel': 'hotel', 'bank': 'bank', 'station': 'station'}
SIGN_BASIN = {'saloon': 'b_saloon', 'store': 'b_store', 'office': 'b_office', 'hotel': 'b_hotel', 'station': 'b_station'}
IRON = tint('#6a625a'); BRASS = tint('#e8b860'); COPPER = tint('#e08850'); BONE = tint('#f4e8cc'); SPARK = tint('#8ad8ff')
TIMBER = tint('#ccb090'); DARKT = tint('#847058')

# ---------------- street furniture and dressing, outside ----------------
def barrel(F, grp, c, r=0.48, h=1.2, col=None, seg=8, water=False):
    col = col or tint('#c08858'); lx, y, lz = c
    cyl(F, grp, 'wood', (lx, y, lz), r * 0.84, h * 0.5, col, seg=seg, r2=r, cap=False)
    cyl(F, grp, 'wood', (lx, y + h * 0.5, lz), r, h * 0.5, col, seg=seg, r2=r * 0.84, cap=False)
    cyl(F, grp, 'glass' if water else 'wood', (lx, y + h * 0.93, lz), r * 0.84, 0.01, tint('#5a7888') if water else mul(col, (0.8, 0.8, 0.8)), seg=seg)
    for yy, rr in ((0.12, 0.885), (0.7, 0.955)): cyl(F, grp, 'metal', (lx, y + h * yy - 0.035, lz), r * rr + 0.015, 0.07, IRON, seg=seg, cap=False)

def crate(F, grp, c, s, ry=0.0, col=None):
    col = col or tint('#d8a870'); x, y, z = c
    box(F, grp, 'boards', (x, y + s / 2, z), (s * 0.94, s * 0.94, s * 0.94), col, ry=ry, skip=('top', 'bottom'))
    for yy in (0.07, 0.93): box(F, grp, 'wood', (x, y + s * yy, z), (s, s * 0.13, s), DARKT, ry=ry, skip=('bottom',))

def rot2(x, z, a): c, s = math.cos(a), math.sin(a); return (x * c + z * s, -x * s + z * c)

def sack(F, grp, c, s=1.0, col=None, lean=0.0):
    col = col or tint('#c8ac7c'); x, y, z = c
    box(F, grp, 'plaster', (x, y + 0.24 * s, z), (0.52 * s, 0.48 * s, 0.42 * s), col, rz=lean, taper=0.92, skip=('bottom',))
    box(F, grp, 'plaster', (x - lean * 0.4, y + 0.58 * s, z), (0.48 * s, 0.22 * s, 0.38 * s), col, rz=lean, taper=0.35, skip=('bottom',))
    box(F, grp, 'wood', (x - lean * 0.55, y + 0.72 * s, z), (0.12 * s, 0.1 * s, 0.12 * s), DARKT, taper=1.6, skip=('bottom',))

def lantern(F, grp, c, k=1.0):
    x, y, z = c
    beam(F, grp, 'metal', (x, y + 0.2 * k, z), (x, y + 0.48 * k, z), 0.035, IRON)
    box(F, grp, 'metal', (x, y + 0.18 * k, z), (0.34 * k, 0.1 * k, 0.34 * k), IRON, taper=0.3)
    box(F, grp, 'glow', (x, y, z), (0.2 * k, 0.28 * k, 0.2 * k), tint('#ffc060'), taper=1.25)
    box(F, grp, 'metal', (x, y - 0.17 * k, z), (0.26 * k, 0.05, 0.26 * k), IRON, skip=('top',))

def steer_skull(F, grp, c, k=1.0):
    """a longhorn skull, horns out past everything"""
    x, y, z = c
    slab(F, grp, 'plaster', [(x - 0.34 * k, y + 0.3 * k), (x - 0.16 * k, y - 0.55 * k), (x + 0.16 * k, y - 0.55 * k), (x + 0.34 * k, y + 0.3 * k), (x, y + 0.45 * k)], z - 0.2, z, BONE, back=False)
    for sx in (-1, 1):
        box(F, grp, 'metal', (x + sx * 0.17 * k, y + 0.06 * k, z - 0.215), (0.13 * k, 0.17 * k, 0.02), tint('#241c18'), rz=sx * 0.5)
        a, b_, c_ = (x + sx * 0.28 * k, y + 0.28 * k, z - 0.1), (x + sx * 1.05 * k, y + 0.34 * k, z - 0.16), (x + sx * 1.65 * k, y + 0.8 * k, z - 0.2)
        beam(F, grp, 'plaster', a, b_, 0.2 * k, BONE, 0.13 * k); beam(F, grp, 'wood', b_, c_, 0.13 * k, tint('#c8a078'), 0.02)

def horseshoe(F, grp, c, k=1.0):
    x, y, z = c
    pts = [(x + math.cos(a) * 0.22 * k, y + math.sin(a) * 0.24 * k, z) for a in [math.radians(t) for t in (240, 165, 90, 15, -60)]]
    for a, b_ in zip(pts, pts[1:]): beam(F, grp, 'metal', a, b_, 0.07 * k, tint('#b0a498'))

def star(F, grp, c, r, col, mat='metal'):
    x, y, z = c
    for i in range(5):
        a = math.pi / 2 + i * 2 * math.pi / 5
        tip = (x + math.cos(a) * r, y + math.sin(a) * r)
        l = (x + math.cos(a + math.pi / 5) * r * 0.42, y + math.sin(a + math.pi / 5) * r * 0.42); q = (x + math.cos(a - math.pi / 5) * r * 0.42, y + math.sin(a - math.pi / 5) * r * 0.42)
        poly(F, grp, mat, [(x, y, z - 0.08), (q[0], q[1], z), (tip[0], tip[1], z)], col, (0, 0, -1))
        poly(F, grp, mat, [(x, y, z - 0.08), (tip[0], tip[1], z), (l[0], l[1], z)], mul(col, (0.75, 0.75, 0.75)), (0, 0, -1))
        cyl(F, grp, mat, (tip[0], tip[1] - 0.06, z - 0.03), 0.07, 0.12, col, seg=5)

def galvanic(F, grp, c, k=1.0):
    """a lightning-jar: copper coil on a brass foot, a blue spark that never goes out"""
    x, y, z = c
    cyl(F, grp, 'wood', (x, y, z), 0.34 * k, 0.18 * k, DARKT, seg=8)
    cyl(F, grp, 'metal', (x, y + 0.18 * k, z), 0.08 * k, 0.9 * k, BRASS, seg=6, cap=False)
    for i in range(4): cyl(F, grp, 'metal', (x, y + (0.28 + i * 0.19) * k, z), (0.26 - i * 0.03) * k, 0.08 * k, COPPER, seg=6, cap=False)
    cyl(F, grp, 'glow', (x, y + 1.05 * k, z), 0.06 * k, 0.14 * k, SPARK, seg=6, r2=0.17 * k, cap=False)
    cyl(F, grp, 'glow', (x, y + 1.19 * k, z), 0.17 * k, 0.14 * k, SPARK, seg=6, r2=0.04 * k)
    for a in (0.3, 2.4, 4.4): beam(F, grp, 'glow', (x, y + 1.2 * k, z), (x + math.cos(a) * 0.45 * k, y + (1.35 + 0.1 * math.sin(a)) * k, z + math.sin(a) * 0.3 * k), 0.025, SPARK, 0.004)

def stovepipe(F, grp, x, y, z, h, lean=0.12):
    mid = (x + lean, y + h * 0.62, z)
    beam(F, grp, 'metal', (x, y, z), mid, 0.34, IRON); beam(F, grp, 'metal', mid, (x - lean * 0.4, y + h, z), 0.34, IRON)
    box(F, grp, 'metal', (x - lean * 0.4, y + h + 0.18, z), (0.7, 0.16, 0.7), IRON, taper=0.2)

def hitch_rail(F, grp, x0, x1, gy, z, rng):
    n = max(2, int(round((x1 - x0) / 2.6)) + 1)
    for i in range(n):
        x = x0 + (x1 - x0) * i / (n - 1); lean = rng.uniform(-0.05, 0.05)
        beam(F, grp, 'wood', (x, gy - 0.1, z), (x + lean, gy + 1.42, z), 0.22, TIMBER, 0.18, ends=True)
    beam(F, grp, 'wood', (x0 - 0.3, gy + 1.22 + rng.uniform(-0.04, 0.04), z - 0.04), (x1 + 0.3, gy + 1.22 + rng.uniform(-0.04, 0.04), z - 0.04), 0.14, DARKT, ends=True)

def hanging_sign(F, grp, name, x, y, z, w, h, rng):
    """hung across the porch so it is read from along the street"""
    sag = rng.uniform(-0.07, 0.07)
    for dz in (-w * 0.4, w * 0.4): beam(F, grp, 'metal', (x, y + h / 2 + 0.4, z + dz), (x, y + h / 2, z + dz), 0.035, IRON)
    box(F, grp, 'wood', (x, y, z), (0.08, h + 0.1, w + 0.1), DARKT)
    for sx in (-1, 1): panel(F, grp, name, (x + sx * 0.045, y, z), w, h, (sx, 0), sag * 0)

def bottle_tree(F, grp, x, y, z, rng):
    """blue bottles on a dead cedar, to catch haints"""
    beam(F, grp, 'wood', (x, y - 0.2, z), (x + 0.08, y + 1.3, z), 0.2, tint('#a08468'), 0.14)
    for i in range(8):
        a = i * 2.4; h0 = 0.5 + i * 0.12; e = (x + math.cos(a) * rng.uniform(0.45, 0.8), y + h0 + rng.uniform(0.4, 0.7), z + math.sin(a) * rng.uniform(0.3, 0.6))
        beam(F, grp, 'wood', (x + 0.05, y + h0, z), e, 0.09, tint('#a08468'), 0.04)
        cyl(F, grp, 'glow' if i == 5 else 'glass', (e[0], e[1] - 0.06, e[2]), 0.1, 0.24, SPARK if i == 5 else tint(rng.choice(['#4088ff', '#40c0d0', '#60d080'])), seg=6, r2=0.045)

def ristra(F, grp, x, y, z, rng):
    beam(F, grp, 'wood', (x, y + 0.2, z), (x, y - 0.5, z), 0.04, DARKT)
    for i in range(4):
        a = i * 2.1; r = 0.11 * (1 - i / 7)
        box(F, grp, 'plaster', (x + math.cos(a) * r, y - i * 0.16, z + math.sin(a) * r * 0.5 - 0.02), (0.14, 0.3, 0.14), tint(rng.choice(['#e83818', '#c82810', '#f06020'])), rz=math.cos(a) * 0.6, taper=0.15, skip=('bottom', 'top'))

def shutter(F, grp, c, w, h, col, rz=0.0, n=(0, -1)):
    """a louvred shutter flat on a wall; n is the way the wall faces. A board, two rails and four painted slats."""
    x, y, z = c; side = n[0] != 0
    out = (n[0], 0, n[1])
    def flat(du, dv, bw, bh, lift, cc):
        pts = []
        for a, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            u, v = du + a * bw / 2, dv + b_ * bh / 2
            u, v = u * math.cos(rz) - v * math.sin(rz), u * math.sin(rz) + v * math.cos(rz)
            pts.append((x + n[0] * lift, y + v, z + u) if side else (x + u, y + v, z + n[1] * lift))
        poly(F, grp, 'plaster', pts, cc, out)
    if side: box(F, grp, 'plaster', (x + n[0] * 0.04, y, z), (0.08, h, w), col, skip=('l',) if n[0] > 0 else ('r',))
    else: box(F, grp, 'plaster', (x, y, z + n[1] * 0.04), (w, h, 0.08), col, rz=rz, skip=('back',) if n[1] < 0 else ('front',))
    for i in range(3): flat(0, -h * 0.27 + i * h * 0.27, w * 0.72, h * 0.13, 0.09, mul(col, (0.58, 0.58, 0.58)))
    for v in (-1, 1): flat(0, v * (h / 2 - 0.07), w, 0.13, 0.095, mul(col, (1.15, 1.15, 1.15)))

# ---------------- one building, outside and shell ----------------
def building(B, mapname, k):
    F = Frame(B); kind = B['kind']; w, d, h = B['w'], B['d'], B['h']; gy, fy, ceil = B['gy'], B['floorY'], B['ceil']
    ext, intg = mapname + '/ext', mapname + '/int/' + B['id'].split(':')[1]
    FLOOR[0] = fy
    st = STYLE[mapname].get(kind, STYLE['zone'].get(kind))
    if B['cz'] < -100: st = STYLE['zone']['shack']
    wout, win, roof, painth, tin = st
    if kind == 'house' and mapname == 'zone': tin = HOUSE_TINTS[k % len(HOUSE_TINTS)]
    wc = tint(tin) if tin else WHITE
    paint = tint(painth); paintd = mul(paint, (0.62, 0.6, 0.6))
    rng = random.Random(k * 31 + (7 if mapname == 'basin' else 0) + int(w * 10))
    iw, idp = w - 2 * WALL, d - 2 * WALL
    dw, dlx = B['door']['w'], B['door']['lx']; dh = B['door'].get('h') or (3.2 if kind in ('stable', 'church') else 2.7)
    top = h; L, R = -w / 2, w / 2
    def dusty(c):   # walls take the colour of the street near the ground
        def f(y):
            t = min(1.0, max(0.0, (y - gy - 0.2) / 1.5)); return mul(c, (0.78 + 0.22 * t, 0.64 + 0.36 * t, 0.5 + 0.5 * t))
        return f
    # foundation (fieldstone) and floor
    box(F, ext, 'stone', (0, gy - 0.15, d / 2), (w + 0.2, 0.7, d + 0.2), tint('#d8c8b0'), skip=('bottom',))
    box(F, intg, 'floor', (0, fy - 0.05, d / 2), (iw, 0.1, idp), WHITE, skip=('bottom', 'l', 'r', 'front', 'back'))
    # walls: outer skin and inner skin, the front one in pieces around the door
    y0 = gy + 0.2
    def wall_piece(lxa, lxb, lz0, lz1, ya, yb, side):
        cx_, cz_ = (lxa + lxb) / 2, (lz0 + lz1) / 2
        sw, sd = abs(lxb - lxa), abs(lz1 - lz0)
        if side == 'front': o = (cx_, 0, lz0 + WALL * 0.25); i_ = (cx_, 0, lz0 + WALL * 0.75); so = (sw, 0, WALL / 2); osk, isk = ('back',), ('front',)
        elif side == 'back': o = (cx_, 0, lz1 - WALL * 0.25); i_ = (cx_, 0, lz1 - WALL * 0.75); so = (sw, 0, WALL / 2); osk, isk = ('front',), ('back',)
        elif side == 'l': o = (lxa + WALL * 0.25, 0, cz_); i_ = (lxa + WALL * 0.75, 0, cz_); so = (WALL / 2, 0, sd); osk, isk = ('r',), ('l',)
        else: o = (lxb - WALL * 0.25, 0, cz_); i_ = (lxb - WALL * 0.75, 0, cz_); so = (WALL / 2, 0, sd); osk, isk = ('l',), ('r',)
        cuts = [ya] + ([gy + 1.7] if ya < gy + 1.0 and yb > gy + 2.2 else []) + [yb]
        for a, b_ in zip(cuts, cuts[1:]):
            box(F, ext, wout, (o[0], (a + b_) / 2, o[2]), (so[0], b_ - a, so[2]), dusty(wc), skip=osk + ('bottom', 'top') if b_ < yb else osk + ('bottom',))
        if yb > fy:   # the inside face, only up to the ceiling
            iy1 = min(yb, fy + ceil); iy0 = max(ya, fy)
            if iy1 > iy0:
                box(F, intg, win, (i_[0], (iy0 + iy1) / 2, i_[2]), (so[0], iy1 - iy0, so[2]), tint('#f6f0e2') if win == 'plaster' else tint(PAPER.get(kind, '#c4604e')) if win == 'wallpaper' else WHITE, skip=isk + ('bottom', 'top'))
    wall_piece(L, R, d - WALL, d, y0, top, 'back')
    wall_piece(L, L + WALL, 0, d, y0, top, 'l'); wall_piece(R - WALL, R, 0, d, y0, top, 'r')
    dl, dr = dlx - dw / 2, dlx + dw / 2
    wall_piece(L + WALL, dl, 0, WALL, y0, top, 'front'); wall_piece(dr, R - WALL, 0, WALL, y0, top, 'front')
    wall_piece(dl, dr, 0, WALL, fy + dh, top, 'front')
    # corner boards, painted
    for sx in (L, R):
        for lz in (0, d):
            box(F, ext, 'plaster', (sx, (gy + top) / 2, lz), (0.3, top - gy, 0.3), dusty(paint), skip=('bottom',))
    # ---- the doorway: a painted casing, a lintel with a crest, an open leaf, something for luck ----
    for sx in (dl - 0.11, dr + 0.11):
        box(F, ext, 'plaster', (sx, fy + dh / 2, -0.02), (0.22, dh, WALL + 0.14), paint, skip=('bottom',))
        box(F, ext, 'plaster', (sx, fy + 0.18, -0.04), (0.3, 0.36, WALL + 0.16), paintd, skip=('bottom',))
    box(F, ext, 'plaster', (dlx, fy + dh + 0.11, -0.02), (dw + 0.56, 0.24, WALL + 0.18), paint)
    slab(F, ext, 'plaster', [(dlx - dw * 0.34, fy + dh + 0.23), (dlx + dw * 0.34, fy + dh + 0.23), (dlx, fy + dh + 0.72)], -0.12, 0.0, paintd, back=False)
    if kind != 'church': horseshoe(F, ext, (dlx, fy + dh + 0.42, -0.15), 0.85)
    if kind == 'saloon':   # louvred batwing doors, propped open into the room's mouth
        for sgn in (-1, 1):
            x = dlx + sgn * (dw / 2 - 0.07)
            shutter(F, ext, (x, fy + 1.35 * HS, 0.55 * HS), 0.9 * HS, 1.1 * HS, tint('#c8743c'), n=(-sgn, 0))
    elif kind == 'stable':
        for sgn in (-1, 1):
            cx_ = dlx + sgn * (dw / 2 + dw / 4 + 0.1)
            box(F, ext, 'boards', (cx_, fy + dh / 2, -0.14), (dw / 2, dh, 0.1), tint('#e0684a'), skip=('back',))
            for yy in (0.12, dh / 2, dh - 0.12): box(F, ext, 'plaster', (cx_, fy + yy, -0.21), (dw / 2, 0.18, 0.05), paint, skip=('back',))
            for a, b_ in ((0.12, dh / 2), (dh / 2, dh - 0.12)): beam(F, ext, 'plaster', (cx_ - dw / 4 + 0.1, fy + a, -0.2), (cx_ + dw / 4 - 0.1, fy + b_, -0.2), 0.14, paint)
        beam(F, ext, 'metal', (dlx - dw - 0.2, fy + dh + 0.28, -0.22), (dlx + dw + 0.2, fy + dh + 0.28, -0.22), 0.1, IRON)
    else:
        lz = WALL + 0.5; dep = 1.0 if dw < 2.8 else dw / 2
        box(F, intg, 'wood', (dl + 0.05, fy + dh / 2 - 0.05, lz), (0.08, dh - 0.1, dep), DARKT)
        for yy, hh in ((dh * 0.27, dh * 0.34), (dh * 0.7, dh * 0.36)): box(F, intg, 'wood', (dl + 0.1, fy + yy, lz), (0.03, hh, dep * 0.7), TIMBER, skip=('l',))
        box(F, intg, 'metal', (dl + 0.14, fy + dh * 0.48, lz + dep * 0.34), (0.07, 0.07, 0.07), BRASS)
    box(F, ext, 'wood', (dlx, fy - 0.02, WALL / 2), (dw, 0.08, WALL), tint('#c89868'), skip=('bottom',))
    # ceiling and its beams
    box(F, intg, 'boards', (0, fy + ceil + 0.05, d / 2), (iw, 0.1, idp), tint('#e8d4b4'), skip=('top', 'l', 'r', 'front', 'back'))
    nb = max(2, int(idp / 4.2))
    for i in range(nb):
        lz = WALL + idp * (i + 0.5) / nb
        box(F, intg, 'wood', (0, fy + ceil - 0.11, lz), (iw, 0.22, 0.26), DARKT, skip=('top', 'l', 'r'))
    # panelled wainscot and rail round the parlour rooms
    if kind in ('saloon', 'hotel', 'bank', 'office', 'house', 'church'):
        wc_ = tint('#d8d0c0') if kind == 'church' else tint('#96785c')
        wm = 'plaster' if kind == 'church' else 'wood'
        runs = [('b', -iw / 2, iw / 2), ('l', WALL, d - WALL), ('r', WALL, d - WALL), ('f', -iw / 2, dl - 0.1), ('f', dr + 0.1, iw / 2)]
        for side, a, b_ in runs:
            if b_ - a < 0.3: continue
            n = max(1, int((b_ - a) / 2.0))
            def piece(u, y, lu, hh, th, m, c):
                if side == 'b': box(F, intg, m, (u, y, d - WALL - th / 2), (lu, hh, th), c, skip=('back', 'bottom', 'l', 'r'))
                elif side == 'f': box(F, intg, m, (u, y, WALL + th / 2), (lu, hh, th), c, skip=('front', 'bottom'))
                elif side == 'l': box(F, intg, m, (L + WALL + th / 2, y, u), (th, hh, lu), c, skip=('l', 'bottom', 'front', 'back'))
                else: box(F, intg, m, (R - WALL - th / 2, y, u), (th, hh, lu), c, skip=('r', 'bottom', 'front', 'back'))
            piece((a + b_) / 2, fy + 0.6, b_ - a, 1.2, 0.04, wm, wc_)
            piece((a + b_) / 2, fy + 1.24, b_ - a, 0.11, 0.1, wm, mul(wc_, (0.8, 0.8, 0.8)))
            piece((a + b_) / 2, fy + 0.11, b_ - a, 0.22, 0.08, wm, mul(wc_, (0.7, 0.7, 0.7)))
            for i in range(n + 1):
                u = a + 0.06 + (b_ - a - 0.12) * i / n; pts = []
                for du, y in ((-0.06, 0.22), (0.06, 0.22), (0.06, 1.18), (-0.06, 1.18)):
                    pts.append((u + du, fy + y, d - WALL - 0.07) if side == 'b' else (u + du, fy + y, WALL + 0.07) if side == 'f' else (L + WALL + 0.07, fy + y, u + du) if side == 'l' else (R - WALL - 0.07, fy + y, u + du))
                poly(F, intg, wm, pts, mul(wc_, (0.78, 0.78, 0.78)), {'b': (0, 0, -1), 'f': (0, 0, 1), 'l': (1, 0, 0), 'r': (-1, 0, 0)}[side])
    # ---- windows: glass both sides, casings, hoods and shutters ----
    def window(lx, y, lz, side, ww=1.3, wh_=1.5, shut=False):
        ww *= 1.4; wh_ *= HS
        if side == 'front': c_o, c_i, so = (lx, y, -0.03), (lx, y, WALL + 0.02), (ww, wh_, 0.04)
        elif side == 'l': c_o, c_i, so = (L - 0.03, y, lz), (L + WALL + 0.02, y, lz), (0.04, wh_, ww)
        elif side == 'r': c_o, c_i, so = (R + 0.03, y, lz), (R - WALL - 0.02, y, lz), (0.04, wh_, ww)
        else: c_o, c_i, so = (lx, y, d + 0.03), (lx, y, d - WALL - 0.02), (ww, wh_, 0.04)
        flat = ('bottom', 'top', 'l', 'r') if side in ('front', 'back') else ('bottom', 'top', 'front', 'back')
        box(F, ext, 'glass', c_o, so, WHITE, skip=flat)
        inside = y - wh_ / 2 > fy and y + wh_ / 2 < fy + ceil
        if inside: box(F, intg, 'glass', c_i, so, tint('#c8c8c8'), skip=flat)
        if side == 'front':
            box(F, ext, 'plaster', (lx, y - wh_ / 2 - 0.09, -0.13), (ww + 0.44, 0.17, 0.3), paint, skip=('back',))
            box(F, ext, 'plaster', (lx, y + wh_ / 2 + 0.09, -0.08), (ww + 0.34, 0.17, 0.2), paint, skip=('back',))
            if kind in ('saloon', 'hotel', 'bank'):
                slab(F, ext, 'plaster', [(lx - ww / 2 - 0.2, y + wh_ / 2 + 0.17), (lx + ww / 2 + 0.2, y + wh_ / 2 + 0.17), (lx, y + wh_ / 2 + 0.55)], -0.16, 0, paintd, back=False)
            else: box(F, ext, 'plaster', (lx, y + wh_ / 2 + 0.22, -0.12), (ww + 0.56, 0.09, 0.3), paintd, skip=('back',))
            for sx in (-1, 1): box(F, ext, 'plaster', (lx + sx * (ww / 2 + 0.07), y, -0.07), (0.14, wh_, 0.14), paint, skip=('back', 'top', 'bottom'))
            if shut:
                for sx in (-1, 1):
                    loose = rng.random() < 0.12
                    shutter(F, ext, (lx + sx * (ww * 0.75 + 0.18), y - (0.14 if loose else 0), -0.04), ww * 0.46, wh_, paintd, rz=sx * -0.2 if loose else 0.0)
            if inside:
                for sx in (-1, 1):   # curtains, drawn back
                    cc = tint('#d85040' if kind in ('saloon', 'hotel') else '#d8c8a0')
                    u, hh = lx + sx * (ww / 2 - 0.05), wh_ / 2 + 0.1
                    poly(F, intg, 'plaster', [(u - 0.24, y - hh, WALL + 0.11), (u + 0.24, y - hh, WALL + 0.11), (u + 0.1 - sx * 0.08, y + hh, WALL + 0.11), (u - 0.1 - sx * 0.08, y + hh, WALL + 0.11)], cc, (0, 0, 1))
                box(F, intg, 'wood', (lx, y + wh_ / 2 + 0.16, WALL + 0.1), (ww + 0.5, 0.08, 0.1), DARKT, skip=('front',))
        else:
            o = -1 if side == 'l' else 1; x = (L if side == 'l' else R) + o * 0.08
            if side in ('l', 'r'):
                for yy, th in ((y - wh_ / 2 - 0.08, 0.22), (y + wh_ / 2 + 0.08, 0.16)): box(F, ext, 'plaster', (x, yy, lz), (th, 0.14, ww + 0.34), paint, skip=('l', 'front', 'back') if o > 0 else ('r', 'front', 'back'))
                for sz in (-1, 1):
                    box(F, ext, 'plaster', (x - o * 0.02, y, lz + sz * (ww / 2 + 0.07)), (0.12, wh_, 0.14), paint, skip=('top', 'bottom', 'front', 'back'))
                if inside: box(F, intg, 'wood', ((L + WALL + 0.07) if side == 'l' else (R - WALL - 0.07), y - wh_ / 2 - 0.05, lz), (0.14, 0.1, ww + 0.24), DARKT, skip=('front', 'back', 'bottom', 'l' if side == 'l' else 'r'))
    wy = fy + 1.7 * HS
    if kind != 'stable':
        for sx in (-1, 1):
            lx = sx * (w * 0.3) if kind != 'house' else (dlx - 2.6 * (1 if dlx > 0 else -1))
            if kind == 'house' and sx > 0: break
            if abs(lx - dlx) > dw / 2 + 1.6: window(lx, wy, 0, 'front', 1.5 if w > 12 else 1.2, shut=kind in ('house', 'church') or (kind in ('saloon', 'store') and w > 17))
        if h > 8.5:
            for sx in (-1, 0, 1):
                if not (kind == 'church' and sx == 0): window(sx * w * 0.3, fy + h * 0.68, 0, 'front', 1.2, 1.6, shut=True)
    nside = max(1, int((d - 4) / 6.5))
    side_lz = [d * (i + 1) / (nside + 1) for i in range(nside)]
    for i, lz in enumerate(side_lz):
        if kind == 'church': window(0, fy + 3.2 * HS, lz, 'l', 1.2, 3.2); window(0, fy + 3.2 * HS, lz, 'r', 1.2, 3.2)
        elif kind not in ('stable', 'shack') or i % 2 == 0:
            window(0, wy, lz, 'l', shut=kind not in ('bank', 'sheriff')); window(0, wy, lz, 'r', shut=kind not in ('bank', 'sheriff'))
    # patched boards and a rain barrel down the sides
    if wout in ('siding', 'boards', 'adobe'):
        for i in range(4):
            sx = rng.choice((L - 0.04, R + 0.04)); lz = rng.uniform(1.0, d - 1.0); yy = gy + rng.uniform(0.6, min(h - 1, 4))
            if any(abs(lz - q) < 2.6 for q in side_lz): continue
            box(F, ext, 'boards', (sx, yy, lz), (0.05, 0.3, rng.uniform(1.0, 1.8)), tint(rng.choice(['#c8a078', '#a89880', '#d8b898'])))
    rbx = R + 0.62
    if kind in ('saloon', 'stable', 'house', 'hotel'): barrel(F, ext, (rbx, gy, d - 1.2), 0.55, 1.35, water=True, seg=6)
    beam(F, ext, 'metal', (rbx - 0.45, top - 0.1, d - 1.2), (rbx - 0.45, gy + 1.9, d - 1.2), 0.14, IRON)
    beam(F, ext, 'metal', (rbx - 0.45, gy + 1.9, d - 1.2), (rbx - 0.1, gy + 1.35, d - 1.2), 0.14, IRON)

    # ---- roofs and false fronts ----
    signs = SIGN_BASIN if mapname == 'basin' else SIGN
    def sign(name, x, y, wsign, z=-0.28, hs=0.25):
        hh = wsign * hs; roll = rng.choice((-1, 1)) * rng.uniform(0.012, 0.04)
        box(F, ext, 'wood', (x, y, z + 0.06), (wsign + 0.24, hh + 0.24, 0.1), DARKT, rz=roll, skip=('back',))
        panel(F, ext, name, (x, y, z), wsign, hh, (0, -1), roll)
        for u in (-1, 1):
            for v in (-1, 1): box(F, ext, 'metal', (x + u * (wsign / 2) * math.cos(roll) - v * (hh / 2) * math.sin(roll), y + u * (wsign / 2) * math.sin(roll) + v * (hh / 2) * math.cos(roll), z - 0.02), (0.14, 0.14, 0.05), BRASS, skip=('back',))
    gable = kind in ('house', 'church', 'stable', 'shack')
    if gable:
        pitch = 0.55 if kind != 'shack' else 0.3; rh = (w / 2 + 0.5) * pitch; ov = 0.5
        rm = roof; rc = tint('#d8d0c0') if roof == 'tin' else tint('#f0d8c8')
        for sgn in (-1, 1):   # two slopes along the depth (ridge runs front to back)
            a = (sgn * (w / 2 + ov), top - ov * pitch); b_ = (0, top + rh)
            pts = [F.w(a[0], a[1], -ov), F.w(a[0], a[1], d + ov), F.w(b_[0], b_[1], d + ov), F.w(b_[0], b_[1], -ov)]
            if sgn > 0: pts = [pts[1], pts[0], pts[3], pts[2]]
            G.quad(ext, rm, pts, rc)
            G.quad(ext, 'boards', list(reversed(pts)), tint('#b09c84'))
            for lz in (-ov, d + ov): beam(F, ext, 'plaster', (a[0], a[1] - 0.02, lz), (0, top + rh - 0.02, lz), 0.24, paint, ends=True)   # bargeboards
            beam(F, ext, 'wood', (a[0], a[1], -ov), (a[0], a[1], d + ov), 0.18, DARKT, ends=True)
            for i in range(int(d / 4)):   # rafter tails
                lz = 1.2 + i * 4.0
                beam(F, ext, 'wood', (sgn * (w / 2), top - 0.16, lz), (sgn * (w / 2 + ov + 0.1), top - ov * pitch - 0.14, lz), 0.14, TIMBER)
        for lz in (0, d):   # gable ends, in the wall material
            p = [F.w(-w / 2, top, lz), F.w(w / 2, top, lz), F.w(0, top + rh, lz)]
            G.quad(ext, wout, p if lz == d else list(reversed(p)), wc)
        box(F, ext, 'wood', (0, top + rh + 0.08, d / 2), (0.26, 0.16, d + 2 * ov), DARKT)
        for lz in (-ov, d + ov):   # a turned finial at each end of the ridge
            box(F, ext, 'plaster', (0, top + rh + 0.3, lz), (0.22, 0.9, 0.22), paint, taper=0.5)
            box(F, ext, 'plaster', (0, top + rh + 0.86, lz), (0.3, 0.24, 0.3), paint, taper=0.1)
        box(F, ext, 'plaster', (0, top - 0.02, -0.1), (w, 0.2, 0.18), paint, skip=('back',))
    else:
        box(F, ext, roof, (0, top + 0.1, d / 2), (w + 0.4, 0.2, d + 0.4), tint('#c0b8ac'))
        adobe = wout == 'adobe'
        ff = {'saloon': 2.7, 'store': 2.5, 'hotel': 2.6, 'bank': 2.4, 'office': 2.4, 'sheriff': 1.8, 'station': 1.8}.get(kind, 1.2) * HS
        yt = top + ff; z0, z1 = -0.2, 0.1
        def cornice(a, b_, y):
            box(F, ext, 'plaster', ((a + b_) / 2, y + 0.14, -0.12), (b_ - a + 0.5, 0.28, 0.62), paint)
            box(F, ext, 'plaster', ((a + b_) / 2, y - 0.1, -0.18), (b_ - a + 0.2, 0.2, 0.3), paintd, skip=('top',))
            n = max(2, int((b_ - a) / 2.4))
            for i in range(n + 1): box(F, ext, 'plaster', (a + 0.2 + (b_ - a - 0.4) * i / n, y - 0.34, -0.3), (0.2, 0.34, 0.24), paint, taper=1.6, skip=('back', 'top'))
        def finial(x, y):
            box(F, ext, 'plaster', (x, y + 0.34, -0.1), (0.3, 0.2, 0.3), paintd)
            box(F, ext, 'plaster', (x, y + 0.72, -0.1), (0.36, 0.56, 0.36), paint, taper=0.15)
        box(F, ext, wout, (0, top + ff / 2, -0.05), (w + 0.2, ff, 0.3), wc, skip=('bottom',))
        cornice(L, R, yt)
        sw = min(w * 0.72, ff * 2.9); sy = top + ff * 0.5
        if kind == 'saloon':
            cw = w * 0.5
            box(F, ext, wout, (0, yt + 0.95, -0.05), (cw, 1.34, 0.3), wc, skip=('bottom',)); cornice(-cw / 2, cw / 2, yt + 1.62)
            arc = [(math.cos(math.pi * i / 10) * cw * 0.32, yt + 1.9 + math.sin(math.pi * i / 10) * 2.1) for i in range(11)]
            slab(F, ext, wout, arc, z0, z1, wc)
            for a, b_ in zip(arc, arc[1:]): beam(F, ext, 'plaster', (a[0], a[1], -0.14), (b_[0], b_[1], -0.14), 0.3, paint)
            steer_skull(F, ext, (0, yt + 2.75, -0.34), 1.7)
            finial(-cw / 2, yt + 1.9); finial(cw / 2, yt + 1.9)
            for sx in (-1, 1): galvanic(F, ext, (sx * (w / 2 - 1.0), yt + 0.28, 0.0), 1.5)
            sw = min(w * 0.7, 13)
        elif kind == 'store':
            for frac, a, b_ in ((0.68, 0.28, 1.15), (0.36, 1.43, 2.25)):
                box(F, ext, wout, (0, yt + (a + b_) / 2, -0.05), (w * frac, b_ - a, 0.3), wc, skip=('bottom',)); cornice(-w * frac / 2, w * frac / 2, yt + b_)
                finial(-w * frac / 2, yt + b_); finial(w * frac / 2, yt + b_)
            star(F, ext, (0, yt + 1.85, -0.24), 0.55, BRASS)
        elif kind == 'hotel':
            for x, hw_, hh in ((0, w * 0.24, 2.6), (-w * 0.38, w * 0.11, 1.3), (w * 0.38, w * 0.11, 1.3)):
                tri_ = [(x - hw_, yt + 0.28), (x + hw_, yt + 0.28), (x, yt + 0.28 + hh)]
                slab(F, ext, wout, tri_, z0, z1, wc)
                for a, b_ in ((tri_[0], tri_[2]), (tri_[2], tri_[1])): beam(F, ext, 'plaster', (a[0], a[1], -0.2), (b_[0], b_[1], -0.2), 0.3, paint, ends=True)
                finial(x, yt + hh)
            panel(F, ext, 'clock', (0, yt + 1.15, -0.23), 1.3, 1.3)
        elif kind == 'bank':
            tri_ = [(-w * 0.34, yt + 0.28), (w * 0.34, yt + 0.28), (0, yt + 2.6)]
            slab(F, ext, 'stone', tri_, z0 - 0.04, z1, tint('#f0e4cc'))
            for a, b_ in ((tri_[0], tri_[2]), (tri_[2], tri_[1])): beam(F, ext, 'plaster', (a[0], a[1], -0.26), (b_[0], b_[1], -0.26), 0.32, paint, ends=True)
            panel(F, ext, 'clock', (0, yt + 1.15, -0.27), 1.4, 1.4)
            for sx in (-1, 1): finial(sx * w * 0.34, yt); finial(sx * (w / 2 - 0.2), yt)
        elif kind == 'sheriff':
            n = 6
            for i in range(n):
                x = L + 0.6 + (w - 1.2) * i / (n - 1)
                box(F, ext, wout, (x, yt + 0.6, -0.05), (0.9, 0.66, 0.3), wc, skip=('bottom',)); box(F, ext, 'plaster', (x, yt + 1.0, -0.08), (1.1, 0.16, 0.5), paint)
            box(F, ext, 'wood', (0, yt + 0.9, -0.05), (2.2, 1.3, 0.3), DARKT, skip=('bottom',)); star(F, ext, (0, yt + 1.0, -0.26), 0.85, BRASS)
        elif kind == 'office':
            tri_ = [(-w * 0.22, yt + 0.28), (w * 0.22, yt + 0.28), (w * 0.14, yt + 1.7), (-w * 0.14, yt + 1.7)]
            slab(F, ext, wout, tri_, z0, z1, wc); cornice(-w * 0.14, w * 0.14, yt + 1.7)
            for sx in (-1, 1):   # crossed picks
                beam(F, ext, 'wood', (-sx * 0.8, yt + 0.45, -0.3), (sx * 0.8, yt + 1.55, -0.3), 0.12, TIMBER, ends=True)
                beam(F, ext, 'metal', (sx * 0.8 - 0.45, yt + 1.75, -0.34), (sx * 0.8, yt + 1.6, -0.34), 0.05, tint('#c0b8b0'), 0.14); beam(F, ext, 'metal', (sx * 0.8, yt + 1.6, -0.34), (sx * 0.8 + 0.45, yt + 1.3, -0.34), 0.14, tint('#c0b8b0'), 0.04)
        else:   # station and the rest: a low gable with a clock
            tri_ = [(-w * 0.16, yt + 0.28), (w * 0.16, yt + 0.28), (0, yt + 2.2)]
            slab(F, ext, wout, tri_, z0, z1, wc)
            for a, b_ in ((tri_[0], tri_[2]), (tri_[2], tri_[1])): beam(F, ext, 'plaster', (a[0], a[1], -0.2), (b_[0], b_[1], -0.2), 0.3, paint, ends=True)
            panel(F, ext, 'clock', (0, yt + 0.98, -0.23), 1.1, 1.1); finial(0, yt + 1.9)
        if adobe:   # round roof timbers poking through
            for i in range(int(w / 1.6)): beam(F, ext, 'wood', (L + 0.9 + i * 1.6, top - 0.35, 0.1), (L + 0.9 + i * 1.6, top - 0.35, -0.75), 0.26, TIMBER, 0.22, ends=True)
        if kind in signs: sign(signs[kind], 0, sy + (0.05 if kind != 'hotel' else 0), min(sw, w - 1.4))
        # the props that hold the false front up, seen from the side
        for x in (L + 0.6, -w * 0.18, w * 0.18, R - 0.6):
            beam(F, ext, 'wood', (x, top + ff * 0.82, 0.12), (x, top + 0.2, min(d - 0.5, ff * 0.9)), 0.16, DARKT)
        stovepipe(F, ext, L + w * 0.22, top + 0.2, d * 0.66, 3.2, rng.uniform(0.15, 0.35) * rng.choice((-1, 1)))
        if kind == 'bank':
            for x in (L + 0.35, R - 0.35, dl - 1.0, dr + 1.0):
                cyl(F, ext, 'stone', (x, gy, -0.3), 0.3, top - gy - 0.4, tint('#f4ead4'), seg=8, r2=0.25, cap=False)
                for yy, ss in ((gy + 0.45, 0.8), (top - 0.3, 0.78)): box(F, ext, 'stone', (x, yy, -0.3), (ss, 0.4, ss * 0.8), tint('#e8dcc4'))

    # ---- porch, awning, posts, and what stands on it ----
    pd = 4.0; pw = w + 0.4
    if kind != 'shack':
        box(F, ext, 'floor', (0, gy + 0.15, -pd / 2), (pw, 0.3, pd), tint('#e8c498'), skip=('bottom',))
        beam(F, ext, 'wood', (-pw / 2, gy + 0.22, -pd - 0.04), (pw / 2, gy + 0.22, -pd - 0.04), 0.16, TIMBER, ends=True)
        ay = min(top, gy + 3.9 * HS)
        ac = tint('#d8d0c0') if roof == 'tin' else tint('#f0d8c8')
        pts = [F.w(-pw / 2 - 0.2, ay, 0), F.w(pw / 2 + 0.2, ay, 0), F.w(pw / 2 + 0.2, ay - 0.5, -pd - 0.3), F.w(-pw / 2 - 0.2, ay - 0.5, -pd - 0.3)]
        G.quad(ext, roof, pts, ac); G.quad(ext, 'boards', list(reversed(pts)), tint('#b8a088'))
        # fascia with a sawn valance hanging from it
        box(F, ext, 'plaster', (0, ay - 0.58, -pd - 0.3), (pw + 0.4, 0.2, 0.1), paint)
        nv = int((pw + 0.4) / 0.8); vw = (pw + 0.4) / nv
        for i in range(nv):
            x = -pw / 2 - 0.2 + i * vw
            poly(F, ext, 'plaster', [(x + 0.04, ay - 0.68, -pd - 0.32), (x + vw - 0.04, ay - 0.68, -pd - 0.32), (x + vw / 2, ay - 1.02 - (0.08 if i % 2 else 0), -pd - 0.32)], paint if i % 2 else paintd, (0, 0, -1))
        for i in range(4):
            px = -pw / 2 + 0.2 + i * (pw - 0.4) / 3
            if abs(px - dlx) < dw / 2 + 0.2: continue
            pz = -pd + 0.15
            box(F, ext, 'wood', (px, gy + 0.55, pz), (0.42, 0.5, 0.42), DARKT, skip=('bottom',))
            box(F, ext, 'plaster', (px, (gy + 0.8 + ay - 0.9) / 2, pz), (0.27, ay - gy - 1.7, 0.27), paint, taper=0.82, skip=('top', 'bottom'))
            box(F, ext, 'plaster', (px, ay - 0.82, pz), (0.36, 0.22, 0.36), paintd)
            box(F, ext, 'plaster', (px, ay - 0.66, pz), (0.24, 0.2, 0.24), paint, skip=('top', 'bottom'))
            for sx in (-1, 1):   # sawn corner brackets
                if abs(px + sx * 0.6) > pw / 2: continue
                beam(F, ext, 'plaster', (px + sx * 0.1, ay - 1.6, pz), (px + sx * 0.85, ay - 0.7, pz), 0.14, paintd)
        box(F, ext, 'wood', (0, ay - 0.6, -pd + 0.15), (pw, 0.18, 0.2), DARKT)
        for x in (dlx - dw / 2 - 0.55, dlx + dw / 2 + 0.55):
            beam(F, ext, 'metal', (x, fy + 3.2, 0.0), (x, fy + 3.45, -0.55), 0.07, IRON)
            lantern(F, ext, (x, fy + 2.85, -0.55), 1.3)
        # hitching rails out front, clear of the door
        if kind in ('saloon', 'sheriff', 'store', 'hotel'):
            for a, b_ in ((L + 0.8, dl - 1.4), (dr + 1.4, R - 0.8)):
                if b_ - a > 1.5: hitch_rail(F, ext, a, b_, gy, -pd - 1.1, rng)
            x = R - 2.2
            box(F, ext, 'boards', (x, gy + 0.3, -pd - 1.75), (1.9, 0.6, 0.62), tint('#b89470'), taper=1.12, skip=('bottom', 'top'))
            box(F, ext, 'glass', (x, gy + 0.5, -pd - 1.75), (1.86, 0.02, 0.58), tint('#6090a0'), skip=('bottom', 'l', 'r', 'front', 'back'))
        # things against the front wall, outside the door's way
        side_a, side_b = (L + 0.9, dl - 1.0), (dr + 1.0, R - 0.9)
        def wall_x(side, t): a, b_ = side; return a + (b_ - a) * t
        if kind == 'saloon':
            for t, s_ in ((0.0, 1.0), (0.13, 0.9)): barrel(F, ext, (wall_x(side_a, t), fy, -0.6), 0.5 * s_, 1.25 * s_)
            barrel(F, ext, (wall_x(side_a, 0.06), fy + 1.25, -0.6), 0.36, 0.8)
            for t in (0.86, 0.99): barrel(F, ext, (wall_x(side_b, t), fy, -0.6))
            panel(F, ext, 'wanted', (wall_x(side_a, 0.88), fy + 1.9, -0.03), 0.9, 1.25, roll=0.06)
            panel(F, ext, 'widow', (wall_x(side_b, 0.12), fy + 1.9, -0.03), 0.9, 1.25, roll=-0.04)
            hanging_sign(F, ext, 'whiskey', L + 1.6, ay - 1.45, -pd / 2, 2.6, 0.65, rng)
        elif kind == 'store':
            barrel(F, ext, (wall_x(side_a, 0.02), fy, -0.62)); barrel(F, ext, (wall_x(side_a, 0.2), fy, -0.55), 0.4, 1.0)
            for i, t in enumerate((0.55, 0.7, 0.63)): sack(F, ext, (wall_x(side_a, t), fy + (0.55 if i == 2 else 0), -0.5), 1.15, lean=rng.uniform(-0.12, 0.12))
            crate(F, ext, (wall_x(side_b, 0.9), fy, -0.65), 1.0, 0.15); crate(F, ext, (wall_x(side_b, 0.73), fy, -0.55), 0.8, -0.1); crate(F, ext, (wall_x(side_b, 0.86), fy + 1.0, -0.65), 0.7, 0.4)
            for i in range(3): beam(F, ext, 'wood', (wall_x(side_b, 0.04) + i * 0.3, fy, -0.55), (wall_x(side_b, 0.04) + i * 0.3, fy + 1.9, -0.08), 0.07, TIMBER, ends=True)
            hanging_sign(F, ext, 'nocredit', R - 1.6, ay - 1.45, -pd / 2, 2.6, 0.65, rng)
        elif kind == 'sheriff':
            for i, n_ in enumerate(('wanted', 'widow', 'wanted')): panel(F, ext, n_, (dr + 1.0 + i * 1.0, fy + 1.55, -0.03), 0.85, 1.18, roll=rng.uniform(-0.08, 0.08))
            for x in (dl - 2.2,):
                box(F, ext, 'wood', (x, fy + 0.5, -0.55), (2.0, 0.1, 0.6), TIMBER); box(F, ext, 'wood', (x, fy + 1.0, -0.2), (2.0, 0.3, 0.08), TIMBER)
                for sx in (-1, 1): box(F, ext, 'wood', (x + sx * 0.85, fy + 0.25, -0.55), (0.1, 0.5, 0.5), DARKT)
        elif kind == 'office':
            crate(F, ext, (wall_x(side_a, 0.03), fy, -0.6), 0.9, 0.1); crate(F, ext, (wall_x(side_a, 0.2), fy, -0.55), 0.7, -0.25)
            for i in range(8):
                x = wall_x(side_a, 0.03) + rng.uniform(-0.3, 0.3); ss = rng.uniform(0.15, 0.3)
                box(F, ext, 'glow' if i == 0 else 'stone', (x, fy + 0.95, -0.6 + rng.uniform(-0.25, 0.25)), (ss, ss, ss), SPARK if i == 0 else tint('#a8b0c0'), ry=i, taper=0.4)
            barrel(F, ext, (wall_x(side_b, 0.95), fy, -0.6)); panel(F, ext, 'noon', (wall_x(side_b, 0.1), fy + 1.7, -0.03), 0.9, 1.25, roll=0.05)
        elif kind == 'hotel':
            for x in (wall_x(side_a, 0.25), wall_x(side_a, 0.75)):   # rocking chairs
                box(F, ext, 'wood', (x, fy + 0.55, -0.85), (0.8, 0.08, 0.7), TIMBER)
                for sx in (-1, 1):
                    beam(F, ext, 'wood', (x + sx * 0.36, fy + 0.28, -1.4), (x + sx * 0.36, fy + 0.06, -0.85), 0.08, DARKT); beam(F, ext, 'wood', (x + sx * 0.36, fy + 0.06, -0.85), (x + sx * 0.36, fy + 0.3, -0.25), 0.08, DARKT)
                    for z in (-1.15, -0.55): beam(F, ext, 'wood', (x + sx * 0.34, fy + 0.14, z), (x + sx * 0.34, fy + 0.55, z), 0.07, DARKT)
                    beam(F, ext, 'wood', (x + sx * 0.36, fy + 0.55, -0.52), (x + sx * 0.36, fy + 1.55, -0.28), 0.08, DARKT, ends=True)
                for yy, z in ((0.95, -0.44), (1.25, -0.37), (1.5, -0.31)): box(F, ext, 'wood', (x, fy + yy, z), (0.72, 0.14, 0.05), TIMBER)
            crate(F, ext, (wall_x(side_b, 0.92), fy, -0.55), 0.8, 0.2); barrel(F, ext, (wall_x(side_b, 0.75), fy, -0.55), 0.4, 1.0)
            hanging_sign(F, ext, 'rooms', L + 1.6, ay - 1.45, -pd / 2, 2.8, 0.7, rng)
        elif kind == 'station':
            for i, t in enumerate((0.05, 0.22)):
                box(F, ext, 'wood', (wall_x(side_a, t), fy + 0.35, -0.6), (1.2, 0.7, 0.7), tint('#b87048' if i else '#8a9a70'))
                for sx in (-0.4, 0.4): box(F, ext, 'metal', (wall_x(side_a, t) + sx, fy + 0.36, -0.61), (0.08, 0.74, 0.74), BRASS)
            box(F, ext, 'wood', (wall_x(side_a, 0.12), fy + 0.95, -0.6), (0.9, 0.5, 0.55), tint('#d8a060'))
            for i, t in enumerate((0.8, 0.95)): sack(F, ext, (wall_x(side_b, t), fy, -0.55), 1.2, tint('#b8b0a0'), lean=0.1 if i else -0.08)
            panel(F, ext, 'map', (wall_x(side_b, 0.15), fy + 1.7, -0.03), 1.4, 1.05); panel(F, ext, 'wanted', (wall_x(side_b, 0.38), fy + 1.7, -0.03), 0.8, 1.1, roll=-0.05)
            for sx in (L + 0.9, R - 0.9): galvanic(F, ext, (sx, ay + 0.0, -pd * 0.35), 1.2)
        elif kind == 'house':
            barrel(F, ext, (R - 1.0, fy, -0.6), 0.42, 1.0)
            x = dlx - 2.6 * (1 if dlx > 0 else -1)
            box(F, ext, 'wood', (x, wy - 1.34, -0.3), (2.0, 0.26, 0.34), DARKT, taper=1.15)
            for i in range(9):
                fx = x - 0.85 + i * 0.21
                box(F, ext, 'plaster', (fx, wy - 1.14, -0.3 + rng.uniform(-0.08, 0.08)), (0.2, 0.18, 0.2), tint('#70a048'), ry=i, taper=0.5)
                if i % 2 == 0: box(F, ext, 'plaster', (fx, wy - 1.01, -0.32), (0.13, 0.13, 0.13), tint(rng.choice(['#ff5040', '#ffb830', '#f070a0'])), ry=i)
            if k % 2 == 0: bottle_tree(F, ext, L - 1.3, gy, -1.2, rng)
        if mapname == 'basin':
            for x in (dl - 0.55, dr + 0.55): ristra(F, ext, x, fy + 2.2, -0.14, rng)
        if kind in ('saloon', 'hotel'):   # balcony on the upper floor
            by = gy + 4.4 * HS; bw = w - 0.6
            box(F, ext, 'floor', (0, by, -1.6), (bw, 0.2, 3.2), tint('#d8b088'))
            box(F, ext, 'plaster', (0, by - 0.1, -3.22), (bw + 0.1, 0.2, 0.1), paint)
            box(F, ext, 'wood', (0, by + 1.18, -3.15), (bw, 0.14, 0.16), DARKT)
            nb = int(bw / 0.95)
            for i in range(nb + 1):
                x = -bw / 2 + i * bw / nb
                if i % 6 == 0:
                    box(F, ext, 'plaster', (x, by + 0.72, -3.15), (0.2, 1.3, 0.2), paint); box(F, ext, 'plaster', (x, by + 1.48, -3.15), (0.28, 0.24, 0.28), paintd, taper=0.2)
                else:
                    box(F, ext, 'plaster', (x, by + 0.63, -3.15), (0.17, 1.04, 0.17), paint, taper=0.45, skip=('top', 'bottom'))
            if kind == 'saloon':   # swags of striped bunting
                n = 7; sww = bw / n
                for i in range(n):
                    x = -bw / 2 + (i + 0.5) * sww
                    arc = [(x - sww * 0.46 * math.cos(math.pi * j / 6), by + 0.02 - 0.75 * math.sin(math.pi * j / 6)) for j in range(7)]
                    slab(F, ext, 'cloth', arc, -3.34, -3.3, WHITE, back=True)
                    cyl(F, ext, 'metal', (x + sww / 2, by - 0.06, -3.34), 0.12, 0.12, BRASS, seg=6)

    # ---- special shapes ----
    if kind == 'church':
        tw = 3.0 * 1.4; tz = 1.6 * HS; th = top + 4.5 * HS
        box(F, ext, wout, (0, (top + th) / 2, tz), (tw, th - top, tw), wc, skip=('bottom',))
        for yy in (th - 2.95, th - 0.55): box(F, ext, 'plaster', (0, yy, tz), (tw + 0.4, 0.25, tw + 0.4), paint)
        box(F, ext, 'wood', (0, th - 1.75, tz), (tw + 0.04, 2.2, tw + 0.04), tint('#4a4248'))
        for u in (-1, 1):
            for v in (-1, 1): box(F, ext, 'plaster', (u * tw / 2, th - 1.75, tz + v * tw / 2), (0.36, 2.3, 0.36), wc)
        for i in range(6): box(F, ext, 'plaster', (0, th - 2.65 + i * 0.36, tz - tw / 2 - 0.1), (tw - 0.5, 0.1, 0.2), paintd, skip=('back',))
        cyl(F, ext, 'metal', (0, th - 2.2, tz - tw / 2 - 0.2), 0.62, 0.85, BRASS, seg=10, r2=0.3, bottom=True)
        for i in range(4):
            a0, a1 = i * math.pi / 2 + math.pi / 4, (i + 1) * math.pi / 2 + math.pi / 4; r = tw * 0.76
            p = [F.w(math.cos(a1) * r, th - 0.4, tz + math.sin(a1) * r), F.w(math.cos(a0) * r, th - 0.4, tz + math.sin(a0) * r), F.w(0, th + 6.2 * HS, tz)]
            G.quad(ext, 'shingle', p, tint('#c0b8c8'))
            beam(F, ext, 'plaster', (math.cos(a0) * r, th - 0.4, tz + math.sin(a0) * r), (0, th + 6.2 * HS, tz), 0.16, paint, 0.05)
        cy_ = th + 6.2 * HS
        box(F, ext, 'metal', (0, cy_ + 1.0, tz), (0.18, 2.4, 0.18), BRASS); box(F, ext, 'metal', (0, cy_ + 1.5, tz), (1.3, 0.18, 0.18), BRASS)
        for i in range(12):   # a black-noon rose window over the doors
            a = i * math.pi / 6; cyw = fy + h * 0.68
            beam(F, ext, 'plaster', (math.cos(a) * 1.25, cyw + math.sin(a) * 1.25, -0.14), (math.cos(a + math.pi / 6) * 1.25, cyw + math.sin(a + math.pi / 6) * 1.25, -0.14), 0.2, paint)
            beam(F, ext, 'glow', (math.cos(a) * 0.6, cyw + math.sin(a) * 0.6, -0.1), (math.cos(a) * 1.12, cyw + math.sin(a) * 1.12, -0.1), 0.2, tint('#ffb040' if i % 2 else '#e05030'), 0.3)
        slab(F, ext, 'metal', [(math.cos(i * math.pi / 5) * 0.55, fy + h * 0.68 + math.sin(i * math.pi / 5) * 0.55) for i in range(10)], -0.16, -0.02, tint('#181014'), back=False)
    if kind == 'stable':
        box(F, ext, 'boards', (0, top + 1.5, -0.08), (2.8, 2.2, 0.12), tint('#b04832'))
        for yy in (0.4, 2.6): box(F, ext, 'plaster', (0, top + yy, -0.16), (3.1, 0.18, 0.12), paint, skip=('back',))
        for sx in (-1, 1):
            box(F, ext, 'plaster', (sx * 1.46, top + 1.5, -0.16), (0.18, 2.2, 0.12), paint, skip=('back',)); beam(F, ext, 'plaster', (sx * 1.4, top + 0.45, -0.18), (-sx * 1.4, top + 2.55, -0.18), 0.14, paint)
        box(F, ext, 'wood', (0, top + 3.45, -0.9), (0.28, 0.28, 2.1), DARKT)
        beam(F, ext, 'wood', (0, top + 3.3, -1.8), (0, top + 2.3, -1.8), 0.05, TIMBER); beam(F, ext, 'metal', (0, top + 2.3, -1.8), (0.2, top + 2.05, -1.8), 0.08, IRON)
        for i in range(5): beam(F, ext, 'straw', (-1.0 + i * 0.5, top + 0.55, -0.1), (-1.1 + i * 0.55, top + rng.uniform(0.9, 1.3), -0.4), 0.2, WHITE, 0.02)
        sign(signs.get(kind, 'stable'), 0, top - 0.75, 6.0, z=-0.3)
        horseshoe(F, ext, (0, top + 2.95, -0.2), 1.8)
        crate(F, ext, (L + 1.2, fy, -0.65), 0.9, 0.2); barrel(F, ext, (R - 1.1, fy, -0.65))
        for i, (x, yy) in enumerate(((R - 2.6, 0), (R - 3.9, 0), (R - 3.2, 0.62))):
            box(F, ext, 'straw', (x, fy + 0.3 + yy, -0.7), (1.2, 0.6, 0.75), WHITE, ry=rng.uniform(-0.15, 0.15))
    if kind == 'house':
        cx_ = w / 2 - 1.2; m = 'stone' if mapname == 'basin' else 'brick'
        box(F, ext, m, (cx_, (gy + top + 3) / 2, d * 0.7), (0.9, top + 3 - gy, 0.9), WHITE, skip=('bottom',))
        box(F, ext, 'stone', (cx_, top + 3.1, d * 0.7), (1.15, 0.22, 1.15), tint('#d8ccb8'))
        cyl(F, ext, m, (cx_, top + 3.2, d * 0.7), 0.24, 0.55, tint('#e0a080'), seg=6, r2=0.18)
    if kind == 'shack':
        pitch = 0.3; rh = (w / 2 + 0.5) * pitch
        stovepipe(F, ext, w * 0.24, top + rh * 0.4, d * 0.6, 2.8, 0.3)
        for i in range(6):   # tin patches on the roof
            sgn = rng.choice((-1, 1)); u = rng.uniform(0.25, 0.8); lz = rng.uniform(1, d - 1); x = sgn * (w / 2) * u
            beam(F, ext, 'metal', (x, top + rh * (1 - u) + 0.1, lz - 0.7), (x, top + rh * (1 - u) + 0.1, lz + 0.7), 0.9 if i % 2 else 0.6, tint('#b86838' if i % 2 else '#a0a0a0'), ends=False) if False else box(F, ext, 'tin', (x, top + rh * (1 - u) + 0.07, lz), (1.3, 0.05, 1.5), tint('#e09868' if i % 2 else '#c8d0d0'), rz=-sgn * math.atan(pitch * (w / 2 + 0.5) / (w / 2)))
        if B['cz'] < -100 and w > 15: sign('assay', 0, fy + dh + 1.25, 5.0, z=-0.16)
        lantern(F, ext, (dr + 0.5, fy + 2.5, -0.35), 1.3); beam(F, ext, 'metal', (dr + 0.5, fy + 2.9, 0), (dr + 0.5, fy + 3.05, -0.35), 0.07, IRON)
        barrel(F, ext, (L + 1.0, gy, -0.65)); crate(F, ext, (L + 2.3, gy, -0.65), 0.95, 0.25); sack(F, ext, (R - 1.1, gy, -0.55), 1.2, lean=0.1)
        for x in (R - 2.4, R - 2.0):
            beam(F, ext, 'wood', (x, gy, -0.7), (x + 0.15, gy + 1.9, -0.05), 0.09, TIMBER, ends=True)
        beam(F, ext, 'metal', (R - 2.5, gy + 1.8, -0.1), (R - 1.7, gy + 1.95, -0.1), 0.05, tint('#c8c0b8'), 0.16)
    # ---- furniture, and what hangs on the walls ----
    for it in B['items']: furniture(it, intg, B)
    decor(F, intg, B, mapname, rng, side_lz)
    return intg

def decor(F, grp, B, mapname, rng, side_lz):
    kind = B['kind']; w, d, fy, ceil = B['w'], B['d'], B['floorY'], B['ceil']; L, R = -w / 2 + WALL, w / 2 - WALL
    def hang(name, side, u, y, ww, hh, frame=True, roll=0.0):
        """on the back wall (u = lx) or a side wall (u = lz)"""
        if side == 'b':
            if frame: box(F, grp, 'wood', (u, fy + y, d - WALL - 0.03), (ww + 0.16, hh + 0.16, 0.05), DARKT, rz=roll, skip=('back',))
            panel(F, grp, name, (u, fy + y, d - WALL - 0.065), ww, hh, (0, -1), roll)
        else:
            s = 1 if side == 'l' else -1; x = L if side == 'l' else R
            if frame: box(F, grp, 'wood', (x + s * 0.03, fy + y, u), (0.05, hh + 0.16, ww + 0.16), DARKT, skip=('l',) if s > 0 else ('r',))
            panel(F, grp, name, (x + s * 0.065, fy + y, u), ww, hh, (s, 0))
    def free_lz(t):   # a stretch of side wall between windows
        pts = [WALL] + side_lz + [d - WALL]; i = min(len(pts) - 2, int(t * (len(pts) - 1)))
        return (pts[i] + pts[i + 1]) / 2
    def skull(u, y):
        steer_skull(F, grp, (u, fy + y, d - WALL - 0.02), 1.0)
    def lamp_bracket(side, u, y):
        s = 1 if side == 'l' else -1; x = L if side == 'l' else R
        box(F, grp, 'metal', (x + s * 0.12, fy + y - 0.2, u), (0.24, 0.05, 0.08), BRASS)
        cyl(F, grp, 'glow', (x + s * 0.24, fy + y - 0.16, u), 0.07, 0.24, tint('#ffd080'), seg=6, r2=0.11)
    hi = min(ceil - 0.9, 3.1)
    if kind == 'saloon':
        skull(0, ceil - 1.5)
        hang('paint_land', 'b', -w * 0.24, 3.0, 2.8, 2.1); hang('paint_noon', 'b', w * 0.24, 3.0, 2.8, 2.1)
        hang('wanted', 'b', 0, 2.3, 0.9, 1.25, False, 0.05)
        for i, n in enumerate(('wanted', 'widow', 'noon')): hang(n, 'r', free_lz(0.02) + (i - 1) * 1.05, 2.2, 0.85, 1.18, False)
        hang('whiskey', 'r', free_lz(0.55), 3.4, 2.8, 0.7)
        for lz in side_lz: lamp_bracket('r', lz + 1.5, 2.8)
    elif kind == 'store':
        hang('nocredit', 'b', 0, ceil - 1.4, 3.2, 0.8); skull(-w * 0.3, ceil - 1.3)
        for sx in (-1, 1):   # strings of goods from the rafters
            for i in range(5):
                x = sx * (w * 0.14 + i * 0.35); y = fy + ceil - 0.8 - (i % 3) * 0.14
                beam(F, grp, 'wood', (x, fy + ceil - 0.15, d * 0.3), (x, y, d * 0.3), 0.025, DARKT)
                if i % 2: cyl(F, grp, 'metal', (x, y - 0.26, d * 0.3), 0.17, 0.26, COPPER, seg=8, r2=0.12, bottom=True)
                else: ristra(F, grp, x, y - 0.25, d * 0.3, rng)
    elif kind == 'sheriff':
        for i, n in enumerate(('wanted', 'widow', 'wanted', 'noon')): hang(n, 'r', 7.2 + i * 1.0, 2.0 + (i % 2) * 0.18, 0.85, 1.18, False)
        hang('map', 'l', free_lz(0.5) + 1.2, hi, 2.0, 1.5); hang('clock', 'l', 2.0, hi, 0.9, 0.9, False)
        star(F, grp, (0, fy + ceil - 0.8, d - WALL - 0.02), 0.5, BRASS)
    elif kind == 'office':
        hang('map', 'b', 0, 2.7, 3.2, 2.4); hang('clock', 'b', -3.0, 3.1, 0.9, 0.9, False); hang('paint_land', 'r', free_lz(0.6), 2.5, 2.0, 1.5); hang('noon', 'r', free_lz(0.0), 2.2, 0.85, 1.18, False)
    elif kind == 'bank':
        hang('clock', 'b', 4.0, 3.1, 1.2, 1.2, False); hang('paint_land', 'b', -4.0, 2.8, 2.4, 1.8); hang('noon', 'r', free_lz(0.0), 2.2, 0.85, 1.18, False)
        for lz in side_lz: lamp_bracket('r', lz - 1.6, 2.8)
    elif kind == 'hotel':
        hang('paint_noon', 'b', -2.0, 2.9, 2.8, 2.1); hang('clock', 'b', 1.4, 3.1, 0.9, 0.9, False); hang('rooms', 'r', free_lz(0.9), 3.4, 2.8, 0.7); hang('paint_land', 'r', free_lz(0.0), 2.4, 1.8, 1.35)
        skull(5.0, 3.0)
        for lz in side_lz: lamp_bracket('r', lz + 1.5, 2.8)
    elif kind == 'station':
        hang('map', 'b', 2.0, 2.6, 2.8, 2.1); hang('clock', 'b', -1.0, 3.2, 1.2, 1.2, False); hang('wanted', 'b', -3.0, 2.1, 0.85, 1.18, False, -0.05); hang('station', 'l', free_lz(0.5), 3.1, 4.0, 1.0)
    elif kind == 'house':
        hang('paint_land', 'b', 0.6, 2.2, 1.5, 1.1); hang('clock', 'r', 6.0, 2.4, 0.7, 0.7, False); skull(-2.0, ceil - 1.0)
    elif kind == 'stable':
        for sx in ('l', 'r'):
            x = L + 0.1 if sx == 'l' else R - 0.1
            for i in range(3):
                lz = 2.6 + i * 2.8
                if any(abs(lz - q) < 1.4 for q in side_lz): horseshoe_side = ceil - 1.0
                box(F, grp, 'wood', (x, fy + 3.6, lz), (0.2, 0.14, 0.14), DARKT)
                for j in range(8):
                    a, b_ = j * math.pi / 4, (j + 1) * math.pi / 4
                    beam(F, grp, 'wood', (x, fy + 3.25 + math.sin(a) * 0.34, lz + math.cos(a) * 0.3), (x, fy + 3.25 + math.sin(b_) * 0.34, lz + math.cos(b_) * 0.3), 0.07, TIMBER)
        horseshoe(F, grp, (0, fy + ceil - 1.0, d - WALL - 0.08), 2.0)
        for sx in (-1, 1):
            beam(F, grp, 'wood', (sx * 3.0, fy, d - WALL - 0.5), (sx * 3.0 + 0.1, fy + 2.2, d - WALL - 0.06), 0.08, TIMBER, ends=True)
            beam(F, grp, 'metal', (sx * 3.0 - 0.2, fy + 2.22, d - WALL - 0.1), (sx * 3.0 + 0.4, fy + 2.2, d - WALL - 0.1), 0.05, IRON)
    elif kind == 'church':
        for sx in (-1, 1): hang('paint_noon' if sx > 0 else 'paint_land', 'b', sx * w * 0.3, 2.8, 2.4, 1.8)
        for i in range(12):
            a = i * math.pi / 6; cy_ = fy + 5.6
            beam(F, grp, 'metal', (math.cos(a) * 0.7, cy_ + math.sin(a) * 0.7, d - WALL - 0.08), (math.cos(a) * (1.5 if i % 2 else 1.15), cy_ + math.sin(a) * (1.5 if i % 2 else 1.15), d - WALL - 0.08), 0.18, BRASS, 0.02)
        for i in range(12):
            a, b_ = i * math.pi / 6, (i + 1) * math.pi / 6
            beam(F, grp, 'metal', (math.cos(a) * 0.7, fy + 5.6 + math.sin(a) * 0.7, d - WALL - 0.08), (math.cos(b_) * 0.7, fy + 5.6 + math.sin(b_) * 0.7, d - WALL - 0.08), 0.16, BRASS)
    elif kind == 'shack':
        hang('map', 'b', 2.0, 2.0, 1.6, 1.2); hang('wanted', 'b', -0.5, 1.9, 0.8, 1.1, False, 0.07)
        for i in range(3):
            y = fy + 1.4 + i * 0.5
            box(F, grp, 'boards', (R - 0.2, y, d * 0.3), (0.36, 0.06, 2.0), TIMBER)
            for j in range(5):
                if rng.random() < 0.7: box(F, grp, 'glow' if rng.random() < 0.06 else 'stone', (R - 0.2, y + 0.13, d * 0.3 - 0.8 + j * 0.4), (0.18, 0.2, 0.2), tint(rng.choice(['#a8b0c0', '#c09060', '#e8c860'])), ry=j, taper=0.5)

# ---------------- furniture ----------------
def bottle(F, grp, c, col, h=0.34, r=0.065, seg=4):
    x, y, z = c   # a bottle at this size is a tapering square
    box(F, grp, 'glass', (x, y + h / 2, z), (r * 1.6, h, r * 1.6), col, ry=0.78, taper=0.3, skip=('bottom',))

def furniture(it, grp, B):
    F = ItemFrame(it['x'], it['z'], it.get('ry', 0))
    t = it['t']; fy = B['floorY']
    W_, D_, H_ = it.get('w', 1), it.get('d', 1), it.get('h', 1)
    wood, dark, metal = tint('#cdb496'), tint('#8e7660'), WHITE
    brass = BRASS
    y0 = fy + it.get('y', 0)
    rng = random.Random(int(it['x'] * 13 + it['z'] * 7))
    def turned(x, z, ybot, h, r, col, seg=6):   # a turned leg or post: a belly and a neck
        cyl(F, grp, 'wood', (x, ybot, z), r * 0.7, h * 0.55, col, seg=seg, r2=r * 1.25, cap=False)
        cyl(F, grp, 'wood', (x, ybot + h * 0.55, z), r * 1.25, h * 0.45, col, seg=seg, r2=r * 0.75, cap=False)
    def mug(x, y, z):
        cyl(F, grp, 'metal', (x, y, z), 0.08, 0.17, tint('#d8c8b0'), seg=6); box(F, grp, 'metal', (x + 0.11, y + 0.09, z), (0.05, 0.1, 0.03), tint('#d8c8b0'))
    def panels(face_x, length, y, hh, n, col):   # raised panels along a -lx face
        for i in range(n):
            z = -length / 2 + (i + 0.5) * length / n
            box(F, grp, 'wood', (face_x, y, z), (0.05, hh, length / n * 0.72), col, skip=('r',))
            box(F, grp, 'wood', (face_x - 0.04, y, z), (0.04, hh * 0.62, length / n * 0.46), mul(col, (1.15, 1.15, 1.15)), skip=('r',))
    if t == 'bar':
        box(F, grp, 'wood', (0, y0 + H_ / 2, 0), (W_ * 0.86, H_, D_), dark, skip=('bottom', 'top'))
        panels(-W_ * 0.43 - 0.01, D_, y0 + H_ * 0.52, H_ * 0.66, max(3, int(D_ / 1.2)), tint('#b08c70'))
        box(F, grp, 'wood', (0, y0 + 0.08, 0), (W_ * 0.92, 0.16, D_ + 0.04), dark, skip=('bottom',))
        box(F, grp, 'wood', (0, y0 + H_ + 0.05, 0), (W_ + 0.22, 0.1, D_ + 0.24), tint('#e4caa6'))
        box(F, grp, 'wood', (-W_ / 2 - 0.1, y0 + H_ - 0.04, 0), (0.1, 0.1, D_ + 0.2), dark)
        box(F, grp, 'metal', (-W_ / 2 - 0.14, y0 + 0.2, 0), (0.07, 0.07, D_), brass)
        for i in range(int(D_ / 1.8) + 1):
            z = -D_ / 2 + 0.2 + i * (D_ - 0.4) / max(1, int(D_ / 1.8))
            box(F, grp, 'metal', (-W_ / 2 - 0.06, y0 + 0.16, z), (0.18, 0.05, 0.05), brass)
        top = y0 + H_ + 0.1
        for i in range(int(D_ / 1.1)):
            z = -D_ / 2 + 0.5 + i * 1.1 + rng.uniform(-0.25, 0.25)
            if i % 3 == 0: bottle(F, grp, (rng.uniform(-0.1, 0.2), top, z), tint('#c87838'), 0.42, 0.08, 6); mug(-0.25, top, z + 0.3)
            elif i % 3 == 1: mug(-0.2, top, z)
            else: box(F, grp, 'plaster', (0.15, top + 0.015, z), (0.32, 0.03, 0.45), tint('#e8e0d0'), ry=0.4)
        for dx, dz, c_ in ((0.0, D_ * 0.3, '#181410'),):   # a galvanic beer pump
            for i in range(2):
                box(F, grp, 'metal', (0.1, top + 0.2, dz + i * 0.35), (0.09, 0.4, 0.09), brass, taper=0.6)
                box(F, grp, 'wood', (0.1, top + 0.5, dz + i * 0.35), (0.1, 0.22, 0.1), dark, taper=1.4)
            cyl(F, grp, 'glow', (0.1, top, dz - 0.3), 0.07, 0.2, SPARK, seg=6, r2=0.03)
    elif t == 'counter':
        box(F, grp, 'wood', (0, y0 + H_ / 2, 0), (W_, H_, D_), dark, skip=('bottom', 'top'))
        n = max(2, int(W_ / 1.3))
        for i in range(n):
            x = -W_ / 2 + (i + 0.5) * W_ / n
            box(F, grp, 'boards', (x, y0 + H_ * 0.5, -D_ / 2 - 0.02), (W_ / n * 0.76, H_ * 0.62, 0.04), tint('#d0b898'), skip=('back',))
            box(F, grp, 'wood', (x, y0 + H_ * 0.5, -D_ / 2 - 0.045), (W_ / n * 0.5, H_ * 0.36, 0.03), dark, skip=('back',))
        box(F, grp, 'wood', (0, y0 + 0.08, 0), (W_ + 0.08, 0.16, D_ + 0.08), dark, skip=('bottom',))
        top = y0 + H_ + 0.1
        box(F, grp, 'wood', (0, y0 + H_ + 0.05, 0), (W_ + 0.2, 0.1, D_ + 0.22), tint('#e4caa6'))
        # brass till
        x = W_ * 0.28
        box(F, grp, 'metal', (x, top + 0.18, 0), (0.6, 0.36, 0.45), brass, taper=0.85); box(F, grp, 'metal', (x, top + 0.46, 0.06), (0.5, 0.22, 0.24), brass)
        box(F, grp, 'plaster', (x, top + 0.62, 0.06), (0.26, 0.12, 0.04), WHITE)
        for i in range(4): box(F, grp, 'plaster', (x - 0.2 + (i % 4) * 0.13, top + 0.37 + (i // 4) * 0.02, -0.17 + (i // 4) * 0.08), (0.06, 0.04, 0.06), tint('#f8f0e0'))
        for i in range(3):   # candy jars
            jx = -W_ * 0.35 + i * 0.34
            cyl(F, grp, 'glass', (jx, top, 0.0), 0.13, 0.3, tint(['#e05050', '#60c070', '#e8c040'][i]), seg=7); cyl(F, grp, 'metal', (jx, top + 0.3, 0), 0.1, 0.05, brass, seg=7)
        box(F, grp, 'cloth', (-W_ * 0.05, top + 0.08, 0.1), (0.7, 0.16, 0.4), WHITE, ry=0.2)
    elif t in ('teller', 'ticket'):
        box(F, grp, 'wood', (0, y0 + 0.55, 0), (W_, 1.1, D_), dark, skip=('bottom', 'top'))
        n = max(2, int(W_ / 1.4))
        for i in range(n):
            x = -W_ / 2 + (i + 0.5) * W_ / n
            box(F, grp, 'wood', (x, y0 + 0.6, -D_ / 2 - 0.02), (W_ / n * 0.76, 0.66, 0.04), tint('#c8aa8c'), skip=('back',))
            box(F, grp, 'wood', (x, y0 + 0.6, -D_ / 2 - 0.045), (W_ / n * 0.5, 0.4, 0.03), dark, skip=('back',))
        box(F, grp, 'wood', (0, y0 + 1.15, 0), (W_ + 0.15, 0.1, D_ + 0.22), tint('#e4caa6'))
        posts = max(2, int(W_ / 2.2))
        for i in range(posts + 1): box(F, grp, 'wood', (-W_ / 2 + 0.07 + i * (W_ - 0.14) / posts, y0 + 1.85, 0), (0.14, 1.3, 0.14), dark)
        n = max(2, int(W_ / 0.25))
        for i in range(n):
            x = -W_ / 2 + (i + 0.5) * W_ / n
            if (i % 8) in (3, 4): box(F, grp, 'metal', (x, y0 + 2.12, 0), (0.035, 0.45, 0.035), brass, skip=('top', 'bottom'))
            else: box(F, grp, 'metal', (x, y0 + 1.78, 0), (0.035, 1.14, 0.035), brass, skip=('top', 'bottom'))
        box(F, grp, 'metal', (0, y0 + 1.95, 0), (W_, 0.05, 0.05), brass)
        box(F, grp, 'wood', (0, y0 + 2.45, 0), (W_, 0.2, D_), dark); box(F, grp, 'wood', (0, y0 + 2.58, 0), (W_ + 0.16, 0.08, D_ + 0.16), tint('#e4caa6'))
        for i in range(int(W_ / 2)):
            x = -W_ / 2 + 1.0 + i * 2
            box(F, grp, 'plaster', (x, y0 + 1.22, -0.15), (0.34, 0.02, 0.24), tint('#f0e8d0'), ry=0.3)
            cyl(F, grp, 'metal', (x + 0.3, y0 + 1.2, -0.15), 0.07, 0.1, brass, seg=6)
    elif t == 'backbar':
        box(F, grp, 'wood', (0, y0 + 0.5, 0), (W_, 1.0, D_), dark, skip=('bottom',))
        panels(-W_ / 2 - 0.02, D_, y0 + 0.5, 0.7, max(3, int(D_ / 1.4)), tint('#b08c70'))
        box(F, grp, 'wood', (0, y0 + 1.04, 0), (W_ + 0.12, 0.08, D_ + 0.1), tint('#e4caa6'))
        # the long mirror in the middle, shelves of bottles either side of it
        box(F, grp, 'glass', (W_ / 2 - 0.04, y0 + 2.2, 0), (0.04, 1.7, D_ * 0.42), tint('#f0f4ff'), skip=('r',))
        for sz in (-1, 1):
            box(F, grp, 'wood', (W_ / 2 - 0.1, y0 + 2.2, sz * D_ * 0.22), (0.18, 1.9, 0.12), tint('#e4caa6'))
        for i in range(9):   # arched crest
            a = i / 8.0; z = -D_ * 0.22 + a * D_ * 0.44
            box(F, grp, 'wood', (W_ / 2 - 0.1, y0 + 3.08 + math.sin(a * math.pi) * 0.34, z), (0.18, 0.16, D_ * 0.06), tint('#e4caa6'))
        star(F, grp, (W_ / 2 - 0.2, y0 + 3.55, 0), 0.05, brass)
        for sz in (-1, 0, 1):
            z = sz * D_ * 0.47
            if sz: turned(-W_ / 2 + 0.14, z, y0 + 1.08, H_ - 1.0, 0.09, wood, 6)
        box(F, grp, 'wood', (0, y0 + H_ + 0.14, 0), (W_ + 0.1, 0.2, D_ + 0.1), dark); box(F, grp, 'wood', (-0.04, y0 + H_ + 0.28, 0), (W_ + 0.16, 0.1, D_ + 0.24), tint('#e4caa6'))
        for k in range(3):
            for sz in (-1, 1):
                zc = sz * D_ * 0.355
                box(F, grp, 'wood', (0.04, y0 + 1.3 + k * 0.48, zc), (W_ * 0.75, 0.06, D_ * 0.22), wood)
                for j in range(int(D_ * 0.22 / 0.26)):
                    if rng.random() < 0.6:
                        bottle(F, grp, (rng.uniform(-0.1, 0.05), y0 + 1.33 + k * 0.48, zc - D_ * 0.11 + 0.11 + j * 0.26), tint(rng.choice(['#70b058', '#d87830', '#5888c8', '#e0c060', '#c04838'])), rng.uniform(0.28, 0.42), rng.uniform(0.05, 0.075), 4)
        for j in range(5):
            z = -D_ * 0.18 + j * D_ * 0.09
            bottle(F, grp, (0.05, y0 + 1.08, z), tint(rng.choice(['#d87830', '#70b058', '#c04838'])), 0.46, 0.085, 6)
    elif t == 'table':
        rnd = W_ > 1.2 and abs(W_ - D_) < 0.1
        if rnd:
            cyl(F, grp, 'wood', (0, y0 + H_ - 0.09, 0), W_ / 2 - 0.05, 0.09, tint('#b09074'), seg=14, r2=W_ / 2, cap=False, bottom=True)
            cyl(F, grp, 'wood', (0, y0 + H_, 0), W_ / 2, 0.01, tint('#d0b494'), seg=14)
            cyl(F, grp, 'plaster', (0, y0 + H_ + 0.015, 0), W_ * 0.3, 0.008, tint('#4a8a5c'), seg=10)   # baize
        else:
            box(F, grp, 'wood', (0, y0 + H_ - 0.04, 0), (W_, 0.08, D_), tint('#d0b494'))
            box(F, grp, 'wood', (0, y0 + H_ - 0.12, 0), (W_ * 0.86, 0.1, D_ * 0.82), dark, skip=('top',))
        turned(0, 0, y0 + 0.05, H_ - 0.14, 0.11, dark)
        for i in range(4):   # curved feet
            a = i * math.pi / 2 + math.pi / 4; cx_, cz_ = math.cos(a), math.sin(a); r = min(W_, D_) * 0.4
            beam(F, grp, 'wood', (cx_ * 0.08, y0 + 0.28, cz_ * 0.08), (cx_ * r, y0 + 0.02, cz_ * r), 0.11, dark, 0.09)
        if rnd:
            bottle(F, grp, (0.2, y0 + H_ + 0.02, 0.1), tint('#d87830'), 0.4, 0.075, 6)
            mug(-0.3, y0 + H_ + 0.02, -0.15)
            for i in range(6):
                a = rng.uniform(0, 6.28); r = rng.uniform(0.15, 0.45)
                box(F, grp, 'plaster', (math.cos(a) * r, y0 + H_ + 0.028 + i * 0.001, math.sin(a) * r), (0.1, 0.004, 0.15), tint('#fff8e8'), ry=rng.uniform(0, 3), skip=('bottom', 'l', 'r', 'front', 'back'))
            for i in range(3): cyl(F, grp, 'metal', (0.3 - i * 0.1, y0 + H_ + 0.02, -0.3 + i * 0.05), 0.04, 0.04 + i * 0.025, tint(['#e8c060', '#d04838', '#e8e8e8'][i]), seg=6)
        else:
            cyl(F, grp, 'plaster', (-0.2, y0 + H_, 0.05), 0.15, 0.03, tint('#e8e4d8'), seg=8); mug(0.25, y0 + H_, -0.1)
    elif t == 'chair':
        k = HF
        cyl(F, grp, 'wood', (0, y0 + 0.42 * k, 0), 0.26 * k, 0.06 * k, wood, seg=6)
        for sx in (-1, 1):
            beam(F, grp, 'wood', (sx * 0.2 * k, y0, -0.19 * k), (sx * 0.15 * k, y0 + 0.43 * k, -0.14 * k), 0.065 * k, dark)
            beam(F, grp, 'wood', (sx * 0.2 * k, y0, 0.23 * k), (sx * 0.17 * k, y0 + 0.45 * k, 0.17 * k), 0.065 * k, dark)
            beam(F, grp, 'wood', (sx * 0.17 * k, y0 + 0.45 * k, 0.19 * k), (sx * 0.19 * k, y0 + 0.94 * k, 0.25 * k), 0.065 * k, dark, ends=True)
        pts = [(-0.2, 0.9, 0.245), (0.0, 1.0, 0.265), (0.2, 0.9, 0.245)]
        for a, b_ in zip(pts, pts[1:]): beam(F, grp, 'wood', (a[0] * k, y0 + a[1] * k, a[2] * k), (b_[0] * k, y0 + b_[1] * k, b_[2] * k), 0.085 * k, wood)
        beam(F, grp, 'wood', (0, y0 + 0.46 * k, 0.19 * k), (0, y0 + 0.97 * k, 0.26 * k), 0.09, wood)
    elif t == 'piano':
        pc = tint('#8c6c58')
        box(F, grp, 'wood', (0, y0 + 0.82, 0.22), (W_, 1.56, D_ - 0.55), pc, skip=('bottom',))
        box(F, grp, 'wood', (0, y0 + 1.66, 0.22), (W_ + 0.16, 0.1, D_ - 0.4), tint('#b89478'))
        box(F, grp, 'wood', (0, y0 + 0.74, -D_ / 2 + 0.27), (W_ * 0.96, 0.12, 0.46), tint('#b89478'))
        u0, v0, u1, v1 = ATLAS['keys']
        kw, kz0, kz1, ky = W_ * 0.44, -D_ / 2 + 0.07, -D_ / 2 + 0.45, y0 + 0.806
        G.quad(grp, 'signs', [F.w(kw, ky, kz0), F.w(-kw, ky, kz0), F.w(-kw, ky, kz1), F.w(kw, ky, kz1)], WHITE, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
        front = 0.22 - (D_ - 0.55) / 2
        for sx in (-1, 0, 1):
            box(F, grp, 'wood', (sx * W_ * 0.31, y0 + 1.24, front - 0.02), (W_ * 0.27, 0.56, 0.04), tint('#b49074'), skip=('back',))
            box(F, grp, 'wood', (sx * W_ * 0.31, y0 + 1.24, front - 0.045), (W_ * 0.18, 0.4, 0.03), pc, skip=('back',))
        for sx in (-1, 1):
            turned(sx * (W_ / 2 - 0.08), -D_ / 2 + 0.14, y0, 0.7, 0.07, pc, 6)
            box(F, grp, 'metal', (sx * W_ * 0.36, y0 + 1.82, 0.15), (0.05, 0.22, 0.05), brass)
            cyl(F, grp, 'plaster', (sx * W_ * 0.36, y0 + 1.93, 0.15), 0.035, 0.18, WHITE, seg=5); cyl(F, grp, 'glow', (sx * W_ * 0.36, y0 + 2.11, 0.15), 0.022, 0.08, tint('#ffd070'), seg=4, r2=0.005)
        box(F, grp, 'plaster', (0, y0 + 1.95, front + 0.12), (0.6, 0.42, 0.03), tint('#f0e4c8'))
    elif t == 'stairs':
        n = 12
        for i in range(n):
            z = -D_ / 2 + (i + 0.5) * D_ / n; hh = (i + 1) * H_ / n
            box(F, grp, 'wood', (0, y0 + hh / 2, z), (W_, hh, D_ / n), dark if i % 2 else tint('#7c6450'), skip=('bottom', 'back'))
            box(F, grp, 'wood', (0, y0 + hh + 0.03, z - 0.04), (W_ + 0.12, 0.07, D_ / n + 0.08), tint('#e4caa6'))
            box(F, grp, 'cloth', (0, y0 + hh + 0.075, z - 0.04), (W_ * 0.5, 0.02, D_ / n + 0.09), tint('#f09080'), skip=('bottom',))
        for sx in (-1, 1):
            x = sx * (W_ / 2 + 0.02)
            for i in range(0, n, 2):
                z = -D_ / 2 + (i + 0.5) * D_ / n; hh = (i + 1) * H_ / n
                box(F, grp, 'wood', (x, y0 + hh + 0.5, z), (0.09, 1.0, 0.09), wood, skip=('top', 'bottom'))
            a, b_ = (x, y0 + H_ / n + 1.02, -D_ / 2 + 0.5 * D_ / n), (x, y0 + H_ + 1.02 - H_ / n, D_ / 2 - 1.5 * D_ / n)
            beam(F, grp, 'wood', a, b_, 0.14, dark, ends=True)
            turned(x, -D_ / 2 + 0.1, y0, H_ / n + 1.2, 0.13, dark)
            cyl(F, grp, 'wood', (x, y0 + H_ / n + 1.2, -D_ / 2 + 0.1), 0.15, 0.16, tint('#e4caa6'), seg=8, r2=0.05)
    elif t == 'balcony':
        box(F, grp, 'floor', (0, y0, 0), (W_, 0.25, D_), WHITE)
        box(F, grp, 'wood', (0, y0 - 0.1, -D_ / 2 - 0.02), (W_, 0.3, 0.1), dark)
        box(F, grp, 'wood', (0, y0 + 1.08, -D_ / 2), (W_, 0.14, 0.14), dark)
        n = int(W_ / 0.95)
        for i in range(n + 1):
            x = -W_ / 2 + 0.06 + i * (W_ - 0.12) / n
            box(F, grp, 'wood', (x, y0 + 0.56, -D_ / 2), (0.14, 0.94, 0.14), wood, taper=0.5, skip=('top', 'bottom'))
        for x in (-W_ * 0.3, W_ * 0.1, W_ * 0.34): box(F, grp, 'cloth', (x, y0 + 0.72, -D_ / 2 - 0.09), (0.9, 0.75, 0.03), WHITE, taper=1.1)
    elif t == 'lamp':
        if B['kind'] in ('saloon', 'hotel', 'church'):   # a wagon-wheel chandelier
            top = fy + B['ceil']
            r = 0.95
            for i in range(8):
                a, b_ = i * math.pi / 4, (i + 1) * math.pi / 4
                beam(F, grp, 'wood', (math.cos(a) * r, y0, math.sin(a) * r), (math.cos(b_) * r, y0, math.sin(b_) * r), 0.13, wood)
                if i % 2 == 0:
                    beam(F, grp, 'wood', (0, y0, 0), (math.cos(a) * r, y0, math.sin(a) * r), 0.07, dark)
                    x, z = math.cos(a) * r, math.sin(a) * r
                    cyl(F, grp, 'plaster', (x, y0 + 0.07, z), 0.04, 0.2, WHITE, seg=4); cyl(F, grp, 'glow', (x, y0 + 0.27, z), 0.05, 0.14, tint('#ffd070'), seg=4, r2=0.005)
            cyl(F, grp, 'metal', (0, y0 - 0.14, 0), 0.16, 0.3, brass, seg=8, bottom=True)
            for i in range(3):
                a = i * 2.094; beam(F, grp, 'metal', (math.cos(a) * r, y0 + 0.05, math.sin(a) * r), (0, y0 + 0.75, 0), 0.035, IRON)
            beam(F, grp, 'metal', (0, y0 + 0.75, 0), (0, top, 0), 0.05, IRON)
            cyl(F, grp, 'glow', (0, y0 - 0.36, 0), 0.04, 0.22, tint('#ffd890'), seg=6, r2=0.14)
        else:
            top = fy + B['ceil']
            beam(F, grp, 'metal', (0, y0 + 0.25, 0), (0, top, 0), 0.035, IRON)
            cyl(F, grp, 'metal', (0, y0 + 0.08, 0), 0.34, 0.2, brass, seg=8, r2=0.06, bottom=True)
            cyl(F, grp, 'glow', (0, y0 - 0.22, 0), 0.11, 0.3, tint('#ffd890'), seg=7, r2=0.17, cap=False)
            cyl(F, grp, 'metal', (0, y0 - 0.34, 0), 0.07, 0.12, brass, seg=7, r2=0.15, bottom=True)
    elif t == 'candles':
        cyl(F, grp, 'metal', (0, y0, 0), 0.18, 0.03, brass, seg=8)
        for i in range(3):
            x = i * 0.14 - 0.14; hh = 0.3 + (i == 1) * 0.16
            cyl(F, grp, 'metal', (x, y0 + 0.03, 0), 0.06, 0.08, brass, seg=5, r2=0.04)
            cyl(F, grp, 'plaster', (x, y0 + 0.1, 0), 0.03, hh, WHITE, seg=5); cyl(F, grp, 'glow', (x, y0 + 0.1 + hh, 0), 0.028, 0.1, tint('#ffd070'), seg=4, r2=0.004)
    elif t == 'shelf':   # open case: back, ends, top and kick board, so the goods show
        th_ = 0.08
        if W_ >= D_:
            box(F, grp, 'boards', (0, y0 + H_ / 2, D_ / 2 - th_ / 2), (W_, H_, th_), tint('#a07450'))
            for sx in (-1, 0, 1): box(F, grp, 'wood', (sx * (W_ / 2 - th_ / 2), y0 + H_ / 2, 0 if sx else D_ / 4), (th_ * 1.4, H_, D_ if sx else D_ / 2), dark)
            axis, face = 'x', (0, -1)
        else:
            bx = (-1 if it.get('lx', 0) > 0 else 1) * (W_ / 2 - th_ / 2)
            box(F, grp, 'boards', (bx, y0 + H_ / 2, 0), (th_, H_, D_), tint('#a07450'))
            for sz in (-1, 0, 1): box(F, grp, 'wood', (0 if sz else bx / 2, y0 + H_ / 2, sz * (D_ / 2 - th_ / 2)), (W_ if sz else W_ / 2, H_, th_ * 1.4), dark)
            axis, face = 'z', (-1 if bx > 0 else 1, 0)
        along = max(W_, D_); deep = min(W_, D_)
        box(F, grp, 'wood', (0, y0 + H_ - 0.03, 0), (W_ + 0.14, 0.12, D_ + 0.14), tint('#d8be9c'))
        box(F, grp, 'wood', (0, y0 + 0.09, 0), (W_, 0.18, D_), dark)
        n = 4
        for k in range(n):
            yy = y0 + max(0.18, k * H_ / n)
            if k:
                box(F, grp, 'wood', (0, yy, 0), (W_ + 0.04, 0.06, D_ + 0.04), wood)
            m = int(along / 0.72)
            for j in range(m):
                if rng.random() < 0.72:
                    off = -along / 2 + (j + 0.5) * along / m + rng.uniform(-0.05, 0.05); px, pz = (off, -0.04) if axis == 'x' else (face[0] * 0.04, off)
                    q = rng.random()
                    if B['kind'] == 'office':
                        if q < 0.6:   # ledgers
                            for u in (1,): box(F, grp, 'plaster', (px + (u * 0.09 - 0.09 if axis == 'x' else 0), yy + 0.2, pz + (u * 0.09 - 0.09 if axis == 'z' else 0)), (0.26 if axis == 'x' else 0.3, 0.34, 0.3 if axis == 'x' else 0.26), tint(rng.choice(['#a83828', '#38586c', '#5a7048', '#8a6038'])), skip=('bottom',))
                        else: box(F, grp, 'stone', (px, yy + 0.14, pz), (0.24, 0.2, 0.22), tint(rng.choice(['#a8b0c0', '#c09060', '#d8c070'])), ry=j, taper=0.5)
                    elif q < 0.28:
                        box(F, grp, 'metal', (px, yy + 0.16, pz), (0.22, 0.26, 0.22), tint(rng.choice(['#e8c070', '#d04830', '#5880c0', '#e8e0d0'])), ry=0.78, skip=('bottom',))
                    elif q < 0.46: box(F, grp, 'glass', (px, yy + 0.17, pz), (0.2, 0.28, 0.2), tint(rng.choice(['#90d080', '#e0a050', '#e06060'])), ry=0.78, taper=0.7, skip=('bottom',))
                    elif q < 0.62: box(F, grp, 'glass', (px, yy + 0.24, pz), (0.13, 0.42, 0.13), tint(rng.choice(['#70b058', '#d87830', '#5888c8'])), ry=0.78, taper=0.35, skip=('bottom',))
                    elif q < 0.78:
                        for u in range(1): box(F, grp, 'plaster', (px, yy + 0.16, pz), (0.3, 0.26, 0.26), tint(rng.choice(['#d8705a', '#6890b0', '#e0c080', '#88a868'])), skip=('bottom',))
                    else: box(F, grp, 'plaster', (px, yy + 0.16, pz), (0.3, 0.26, 0.26), tint('#c8ac7c'), taper=0.5, skip=('bottom',))
    elif t in ('pigeonholes', 'cabinet'):
        box(F, grp, 'wood', (0, y0 + H_ / 2, 0), (W_, H_, D_), dark, skip=('bottom',))
        box(F, grp, 'wood', (0, y0 + H_ + 0.05, 0), (W_ + 0.16, 0.1, D_ + 0.16), tint('#d8be9c'))
        face = -1 if it.get('lx', 0) > 0 else 1   # the side that looks into the room, in item terms
        face = -face
        fx = (-1 if it.get('lx', 0) < 0 else 1) * (W_ / 2 + 0.02)
        if t == 'pigeonholes':
            fx = -W_ / 2 - 0.02 if it.get('lx', 0) < 0 else W_ / 2 + 0.02
            for k in range(5):
                for j in range(5):
                    z = -D_ / 2 + (j + 0.5) * D_ / 5
                    box(F, grp, 'wood', (fx, y0 + 0.8 + k * 0.32, z), (0.04, 0.25, D_ / 5 - 0.08), tint('#4a2c1c'))
                    if rng.random() < 0.5: box(F, grp, 'plaster', (fx * 1.05, y0 + 0.74 + k * 0.32, z), (0.12, 0.08, D_ / 5 - 0.18), tint('#f0e4c4'))
                    else: box(F, grp, 'metal', (fx * 1.12, y0 + 0.8 + k * 0.32, z), (0.03, 0.1, 0.03), brass)
        else:
            for k in range(3):
                for sz in (-1, 1):
                    box(F, grp, 'wood', (fx, y0 + 0.35 + k * (H_ - 0.5) / 3 + 0.1, sz * D_ / 4), (0.05, (H_ - 0.5) / 3 - 0.12, D_ / 2 - 0.14), tint('#c4a488'))
                    box(F, grp, 'metal', (fx * 1.08, y0 + 0.35 + k * (H_ - 0.5) / 3 + 0.1, sz * D_ / 4), (0.05, 0.07, 0.18), brass)
    elif t == 'rack':   # a gun rack
        box(F, grp, 'wood', (0, y0 + H_ / 2, 0), (W_ * 0.5, H_, D_), dark, skip=('bottom',))
        for yy in (0.45, H_ - 0.35): box(F, grp, 'wood', (0, y0 + yy, 0), (W_, 0.16, D_ + 0.1), tint('#d0b494'))
        s_ = 1 if it.get('lx', 0) < 0 else -1
        x = -s_ * (W_ / 2 + 0.03)
        for j in range(5):
            z = -D_ / 2 + 0.3 + j * (D_ - 0.6) / 4
            box(F, grp, 'wood', (x, y0 + 0.75, z), (0.09, 0.62, 0.2), tint('#b09074'), taper=0.55)
            box(F, grp, 'metal', (x, y0 + 1.22, z), (0.09, 0.34, 0.09), IRON)
            box(F, grp, 'metal', (x, y0 + 1.66, z), (0.055, 0.6, 0.055), tint('#8a8480'))
            box(F, grp, 'metal', (x * 1.15, y0 + 1.06, z), (0.03, 0.12, 0.1), brass)
    elif t in ('desk', 'maptable'):
        box(F, grp, 'wood', (0, y0 + H_ - 0.05, 0), (W_, 0.1, D_), tint('#f0b478'))
        for sx in (-1, 1):
            x = sx * (W_ / 2 - 0.34)
            box(F, grp, 'wood', (x, y0 + (H_ - 0.1) / 2 + 0.04, 0), (0.58, H_ - 0.18, D_ - 0.14), dark)
            for k in range(3):
                yy = y0 + 0.2 + k * (H_ - 0.34) / 3 + 0.05
                box(F, grp, 'wood', (x, yy, -D_ / 2 + 0.05), (0.46, (H_ - 0.34) / 3 - 0.06, 0.04), tint('#c4a488'), skip=('back',))
                box(F, grp, 'metal', (x, yy, -D_ / 2 + 0.02), (0.12, 0.05, 0.04), brass, skip=('back',))
            for sz in (-1, 1): box(F, grp, 'wood', (x, y0 + 0.05, sz * (D_ / 2 - 0.14)), (0.64, 0.1, 0.14), dark)
        box(F, grp, 'wood', (0, y0 + H_ * 0.56, D_ / 2 - 0.1), (W_ - 1.1, H_ * 0.62, 0.06), dark)
        top = y0 + H_
        if t == 'maptable':
            u0, v0, u1, v1 = ATLAS['map']; a, b_ = W_ * 0.4, D_ * 0.38
            G.quad(grp, 'signs', [F.w(a, top + 0.012, -b_), F.w(-a, top + 0.012, -b_), F.w(-a, top + 0.012, b_), F.w(a, top + 0.012, b_)], WHITE, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
            cyl(F, grp, 'metal', (a, top, b_), 0.1, 0.06, brass, seg=8)
            for i in range(4): box(F, grp, 'metal', (rng.uniform(-a, a), top + 0.07, rng.uniform(-b_, b_)), (0.05, 0.12, 0.05), tint('#e04830'), taper=0.3)
        else:
            box(F, grp, 'cloth', (0, top + 0.012, 0), (W_ * 0.4, 0.012, D_ * 0.6), tint('#709870'), skip=('bottom',))
            for i in range(3): box(F, grp, 'plaster', (0.35 + i * 0.03, top + 0.025 + i * 0.012, 0.1 - i * 0.02), (0.4, 0.012, 0.3), tint('#f8f0dc'), ry=i * 0.2)
            box(F, grp, 'plaster', (-0.25, top + 0.07, 0.15), (0.3, 0.12, 0.42), tint('#a83828'), ry=0.15)
            cyl(F, grp, 'metal', (0.0, top, -0.25), 0.07, 0.09, IRON, seg=6); beam(F, grp, 'plaster', (0.0, top + 0.08, -0.25), (0.12, top + 0.4, -0.18), 0.03, WHITE, 0.01)
            lx_ = -W_ / 2 + 0.4   # oil lamp
            cyl(F, grp, 'metal', (lx_, top, 0), 0.14, 0.14, brass, seg=8, r2=0.09); cyl(F, grp, 'glow', (lx_, top + 0.14, 0), 0.09, 0.22, tint('#ffd890'), seg=6, r2=0.07, cap=False); cyl(F, grp, 'glass', (lx_, top + 0.36, 0), 0.07, 0.14, WHITE, seg=6, r2=0.04)
    elif t == 'safe':
        sc_ = tint('#90a890')
        box(F, grp, 'metal', (0, y0 + H_ / 2 + 0.08, 0), (W_, H_ - 0.16, D_), sc_)
        for sx in (-1, 1):
            for sz in (-1, 1): box(F, grp, 'metal', (sx * (W_ / 2 - 0.1), y0 + 0.06, sz * (D_ / 2 - 0.1)), (0.18, 0.14, 0.18), IRON)
        box(F, grp, 'metal', (0, y0 + H_ / 2 + 0.08, -D_ / 2 - 0.03), (W_ - 0.2, H_ - 0.38, 0.06), sc_, skip=('back',))
        box(F, grp, 'metal', (0, y0 + H_ + 0.04, 0), (W_ + 0.1, 0.09, D_ + 0.1), IRON)
        for i in range(8):
            a = i * math.pi / 4
            beam(F, grp, 'metal', (0.14, y0 + H_ * 0.58, -D_ / 2 - 0.1), (0.14 + math.cos(a) * 0.2, y0 + H_ * 0.58 + math.sin(a) * 0.2, -D_ / 2 - 0.1), 0.035, brass)
        box(F, grp, 'metal', (0.14, y0 + H_ * 0.58, -D_ / 2 - 0.1), (0.14, 0.14, 0.08), brass)
        box(F, grp, 'metal', (-0.25, y0 + H_ * 0.58, -D_ / 2 - 0.08), (0.06, 0.34, 0.05), brass)
        box(F, grp, 'metal', (0, y0 + H_ * 0.82, -D_ / 2 - 0.065), (0.5, 0.08, 0.02), brass)
    elif t == 'vault':
        cyw = y0 + 1.6; zf = -D_ / 2
        box(F, grp, 'stone', (0, y0 + H_ / 2, 0), (W_ + 0.4, H_, D_), tint('#d8ccb8'), skip=('bottom',))
        def ring(r, z0_, z1_, col, mat='metal'):
            slab(F, grp, mat, [(math.cos(i * math.pi / 8) * r, cyw + math.sin(i * math.pi / 8) * r) for i in range(16)], z0_, z1_, col, back=False)
        ring(1.42, zf - 0.08, zf, IRON); ring(1.24, zf - 0.18, zf - 0.08, tint('#b8c0c8')); ring(0.95, zf - 0.22, zf - 0.18, tint('#909aa4'))
        for i in range(16):
            a = i * math.pi / 8; box(F, grp, 'metal', (math.cos(a) * 1.33, cyw + math.sin(a) * 1.33, zf - 0.1), (0.11, 0.11, 0.08), brass)
        for i in range(8):
            a = i * math.pi / 4
            beam(F, grp, 'metal', (0, cyw, zf - 0.36), (math.cos(a) * 0.62, cyw + math.sin(a) * 0.62, zf - 0.36), 0.07, brass)
            box(F, grp, 'metal', (math.cos(a) * 0.64, cyw + math.sin(a) * 0.64, zf - 0.36), (0.14, 0.14, 0.1), brass)
        ring(0.2, zf - 0.42, zf - 0.22, brass)
        for yy in (-0.7, 0.7): box(F, grp, 'metal', (-1.35, cyw + yy, zf - 0.16), (0.36, 0.3, 0.18), IRON)
        for sx in (-1, 1): galvanic(F, grp, (sx * (W_ / 2 - 0.05), y0, zf - 0.45), 1.3)
    elif t == 'stove':
        ic = tint('#a8a29c')
        cyl(F, grp, 'metal', (0, y0 + 0.24, 0), W_ * 0.38, H_ * 0.34, ic, seg=10, r2=W_ * 0.52, cap=False, bottom=True)
        cyl(F, grp, 'metal', (0, y0 + 0.24 + H_ * 0.34, 0), W_ * 0.52, H_ * 0.34, ic, seg=10, r2=W_ * 0.38)
        cyl(F, grp, 'metal', (0, y0 + 0.24 + H_ * 0.68, 0), W_ * 0.44, 0.08, IRON, seg=10)
        for i in range(4):
            a = i * math.pi / 2 + math.pi / 4
            beam(F, grp, 'metal', (math.cos(a) * W_ * 0.3, y0 + 0.3, math.sin(a) * W_ * 0.3), (math.cos(a) * W_ * 0.5, y0, math.sin(a) * W_ * 0.5), 0.1, IRON)
        box(F, grp, 'metal', (0, y0 + 0.62, -W_ * 0.5), (0.42, 0.36, 0.08), IRON)
        for i in range(3): box(F, grp, 'glow', (-0.11 + i * 0.11, y0 + 0.62, -W_ * 0.55), (0.055, 0.24, 0.02), tint('#ff8a30'), skip=('back',))
        top = y0 + 0.32 + H_ * 0.68
        cyl(F, grp, 'metal', (0, top, 0.2), 0.13, B['floorY'] + B['ceil'] - top, IRON, seg=8, cap=False)
        cyl(F, grp, 'metal', (0, top + 1.3, 0.2), 0.16, 0.08, brass, seg=8)
        cyl(F, grp, 'metal', (-0.2, top, -0.14), 0.17, 0.2, COPPER, seg=8, r2=0.1); beam(F, grp, 'metal', (-0.34, top + 0.08, -0.14), (-0.5, top + 0.22, -0.14), 0.06, COPPER, 0.03)
    elif t == 'board':
        box(F, grp, 'wood', (0, y0 + H_ / 2, 0), (W_, H_, D_), tint('#d8a870'))
        s_ = -1 if it.get('lx', 0) < 0 else 1
        x = s_ * (W_ / 2 + 0.02)
        for yy in (0.0, H_): box(F, grp, 'wood', (x, y0 + yy, 0), (0.1, 0.12, D_ + 0.14), dark)
        for j in range(5):
            z = -D_ / 2 + 0.3 + j * (D_ - 0.6) / 4
            panel(F, grp, ['wanted', 'widow', 'noon', 'wanted', 'widow'][j], (x, y0 + H_ * (0.62 if j % 2 else 0.4), z), 0.48, 0.66, (s_, 0), rng.uniform(-0.12, 0.12))
    elif t == 'bars':
        n = max(2, int(W_ / 0.22))
        for i in range(n):
            x = -W_ / 2 + (i + 0.5) * W_ / n
            box(F, grp, 'metal', (x, y0 + H_ / 2, 0), (0.06, H_, 0.06), tint('#b0a8a0'), skip=('top', 'bottom'))
        for yy in (0.1, H_ * 0.52, H_ - 0.12): box(F, grp, 'metal', (0, y0 + yy, 0), (W_, 0.12, 0.11), IRON)
        box(F, grp, 'metal', (W_ * 0.18, y0 + H_ * 0.44, -0.1), (0.26, 0.34, 0.08), IRON); box(F, grp, 'metal', (W_ * 0.18, y0 + H_ * 0.43, -0.15), (0.06, 0.1, 0.02), brass)
    elif t == 'wall':
        box(F, grp, 'boards', (0, y0 + H_ / 2, 0), (W_, H_, D_), WHITE)
        box(F, grp, 'wood', (0, y0 + H_ + 0.05, 0), (W_ + 0.1, 0.12, D_), dark)
    elif t in ('bunk', 'cot', 'bed'):
        longz = D_ > W_
        box(F, grp, 'wood', (0, y0 + 0.3, 0), (W_, 0.18, D_), dark)
        for sx in (-1, 1):
            for sz in (-1, 1):
                if t == 'bed':
                    cyl(F, grp, 'metal', (sx * (W_ / 2 - 0.05), y0, sz * (D_ / 2 - 0.05)), 0.055, 1.45 if sz > 0 else 0.95, brass, seg=6)
                    cyl(F, grp, 'metal', (sx * (W_ / 2 - 0.05), y0 + (1.45 if sz > 0 else 0.95), sz * (D_ / 2 - 0.05)), 0.09, 0.1, brass, seg=6, r2=0.02)
                else: box(F, grp, 'wood', (sx * (W_ / 2 - 0.06), y0 + 0.16, sz * (D_ / 2 - 0.06)), (0.12, 0.34, 0.12), dark)
        box(F, grp, 'plaster', (0, y0 + 0.47, 0), (W_ - 0.1, 0.16, D_ - 0.1), tint('#e8dcc4'))
        if longz:
            box(F, grp, 'cloth', (0, y0 + 0.52, -D_ * 0.16), (W_ + 0.02, 0.13, D_ * 0.66), WHITE)
            box(F, grp, 'plaster', (0, y0 + 0.62, D_ / 2 - 0.36), (W_ * 0.66, 0.18, 0.46), tint('#fff8ec'), taper=0.78)
        else:
            box(F, grp, 'cloth', (W_ * 0.16, y0 + 0.52, 0), (W_ * 0.66, 0.13, D_ + 0.02), tint('#b0b8a0'))
            box(F, grp, 'plaster', (-W_ / 2 + 0.34, y0 + 0.62, 0), (0.44, 0.18, D_ * 0.66), tint('#fff8ec'), taper=0.78)
        if t == 'bed':
            for z, hh in ((D_ / 2 - 0.05, 1.3), (-D_ / 2 + 0.05, 0.82)):
                box(F, grp, 'metal', (0, y0 + hh, z), (W_ - 0.1, 0.06, 0.06), brass)
                for i in range(1, 6): box(F, grp, 'metal', (-W_ / 2 + i * W_ / 6, y0 + (0.4 + hh) / 2, z), (0.035, hh - 0.4, 0.035), brass, skip=('top', 'bottom'))
    elif t == 'pew':
        k = HF
        box(F, grp, 'wood', (0, y0 + 0.45 * k, -0.02), (W_, 0.08 * k, 0.48 * k), wood)
        box(F, grp, 'wood', (0, y0 + 0.82 * k, 0.24 * k), (W_, 0.36 * k, 0.07 * k), dark)
        box(F, grp, 'wood', (0, y0 + 1.04 * k, 0.24 * k), (W_ + 0.02, 0.09 * k, 0.12 * k), wood)
        box(F, grp, 'wood', (0, y0 + 0.58 * k, 0.23 * k), (W_, 0.08 * k, 0.05 * k), dark)
        for sx in (-1, 0, 1):
            x = sx * (W_ / 2 - 0.05)
            box(F, grp, 'wood', (x, y0 + 0.34 * k, 0.03), (0.1 * k, 0.68 * k, 0.52 * k), dark, skip=('bottom',))
            if sx:
                box(F, grp, 'wood', (x, y0 + 0.9 * k, 0.17 * k), (0.1 * k, 0.46 * k, 0.22 * k), dark, taper=0.6)
                cyl(F, grp, 'wood', (x, y0 + 0.66 * k, -0.2 * k), 0.09, 0.14, wood, seg=6, r2=0.04)
    elif t == 'altar':
        box(F, grp, 'wood', (0, y0 + H_ / 2, 0), (W_, H_, D_), dark, skip=('bottom',))
        box(F, grp, 'plaster', (0, y0 + H_ + 0.02, 0), (W_ + 0.16, 0.05, D_ + 0.12), WHITE)
        box(F, grp, 'plaster', (0, y0 + H_ - 0.2, -D_ / 2 - 0.07), (W_ + 0.16, 0.44, 0.03), WHITE)
        box(F, grp, 'cloth', (0, y0 + H_ * 0.56, -D_ / 2 - 0.1), (0.62, H_ * 0.86, 0.03), WHITE)
        for sx in (-1, 1): box(F, grp, 'wood', (sx * W_ * 0.32, y0 + H_ * 0.45, -D_ / 2 - 0.02), (W_ * 0.24, H_ * 0.6, 0.04), wood, skip=('back',))
        box(F, grp, 'metal', (0, y0 + H_ + 0.6, 0.2), (0.09, 1.2, 0.09), BRASS); box(F, grp, 'metal', (0, y0 + H_ + 0.9, 0.2), (0.6, 0.09, 0.09), BRASS)
        box(F, grp, 'plaster', (-0.7, y0 + H_ + 0.1, -0.1), (0.46, 0.1, 0.32), tint('#701c18'), ry=0.2)
        cyl(F, grp, 'metal', (0.72, y0 + H_ + 0.05, -0.1), 0.06, 0.2, BRASS, seg=8, r2=0.15)
    elif t == 'lectern':
        turned(0, 0, y0, 1.1 * HF, 0.14 * HF, dark)
        box(F, grp, 'wood', (0, y0 + 0.05, 0), (0.55 * HF, 0.1, 0.45 * HF), dark)
        box(F, grp, 'wood', (0, y0 + 1.16 * HF, 0), (0.7 * HF, 0.08 * HF, 0.55 * HF), wood)
        box(F, grp, 'plaster', (0, y0 + 1.23 * HF, 0), (0.5, 0.05, 0.36), tint('#f4ecd8'))
    elif t == 'stall':
        for i in range(4):
            yy = y0 + 0.2 + i * (H_ - 0.3) / 3
            box(F, grp, 'boards', (0, yy, 0), (W_, (H_ - 0.3) / 3 * 0.72, D_ * 0.6), tint('#d8a878'))
        for sx in (-1, 1):
            box(F, grp, 'wood', (sx * (W_ / 2 - 0.09), y0 + (H_ + 0.25) / 2, 0), (0.18, H_ + 0.25, D_ + 0.08), dark, skip=('bottom',))
            cyl(F, grp, 'wood', (sx * (W_ / 2 - 0.09), y0 + H_ + 0.25, 0), 0.13, 0.14, wood, seg=6, r2=0.04)
        box(F, grp, 'wood', (0, y0 + H_ + 0.02, 0), (W_, 0.1, D_ + 0.06), dark)
    elif t == 'hay':
        nz = 2
        lv = max(1, int(round(H_ / 0.5)))
        for k in range(lv):
            hh = H_ / lv
            for j in range(nz):
                z = -D_ / 2 + (j + 0.5) * D_ / nz
                if W_ > 2: z = 0
                xs = (-W_ / 4, W_ / 4) if W_ > 2 else (0,)
                if W_ > 2 and j: continue
                for x in xs:
                    ww, dd = (W_ / len(xs) - 0.06) * (0.92 if k else 1.0), (D_ if W_ > 2 else D_ / nz) - 0.06
                    cx_, cz_ = x + rng.uniform(-0.04, 0.04), z + rng.uniform(-0.04, 0.04)
                    box(F, grp, 'straw', (cx_, y0 + (k + 0.5) * hh, cz_), (ww, hh - 0.02, dd), WHITE, ry=rng.uniform(-0.08, 0.08), skip=('bottom',))
                    for u in (-0.25, 0.25): box(F, grp, 'wood', (cx_ + u * ww, y0 + (k + 0.5) * hh, cz_), (0.04, hh + 0.005, dd + 0.02), DARKT)
        for i in range(14):
            x, z = rng.uniform(-W_ / 2, W_ / 2), rng.uniform(-D_ / 2, D_ / 2)
            beam(F, grp, 'straw', (x, y0 + H_ - 0.05, z), (x + rng.uniform(-0.3, 0.3), y0 + H_ + rng.uniform(0.05, 0.25), z + rng.uniform(-0.3, 0.3)), 0.05, WHITE, 0.01)
    elif t == 'trough':
        box(F, grp, 'boards', (0, y0 + H_ / 2 + 0.06, 0), (W_, H_ - 0.12, D_), tint('#c89870'), taper=1.1, skip=('top',))
        for sz in (-1, 0, 1):
            box(F, grp, 'wood', (0, y0 + 0.08, sz * D_ * 0.4), (W_ + 0.12, 0.16, 0.14), dark)
            box(F, grp, 'metal', (0, y0 + H_ / 2 + 0.06, sz * D_ * 0.4), (W_ * 1.08, H_ - 0.14, 0.05), IRON, taper=1.02)
        box(F, grp, 'glass', (0, y0 + H_ - 0.06, 0), (W_ - 0.06, 0.02, D_ - 0.1), tint('#70a0b0'), skip=('bottom', 'l', 'r', 'front', 'back'))
    elif t == 'rug':
        u0, v0, u1, v1 = ATLAS['rug']; a, b_ = W_ / 2, D_ / 2
        G.quad(grp, 'signs', [F.w(a, y0 + 0.02, -b_), F.w(-a, y0 + 0.02, -b_), F.w(-a, y0 + 0.02, b_), F.w(a, y0 + 0.02, b_)], WHITE, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
        for i in range(int(D_ / 0.7)):
            for sx in (-1, 1): box(F, grp, 'plaster', (sx * (a + 0.07), y0 + 0.012, -b_ + 0.3 + i * 0.7), (0.16, 0.008, 0.1), tint('#e8d4a8'), skip=('bottom', 'front', 'back'))
    elif t == 'armchair':
        k = HF; red = tint('#e85848'); deep = tint('#b83830')
        for sx in (-1, 1):
            for sz in (-1, 1): turned(sx * (W_ / 2 - 0.1), sz * (D_ / 2 - 0.1), y0, 0.22 * k, 0.07, dark, 6)
        box(F, grp, 'plaster', (0, y0 + 0.34 * k, 0), (W_, 0.24 * k, D_), deep)
        box(F, grp, 'plaster', (0, y0 + 0.5 * k, -0.04), (W_ - 0.34, 0.14 * k, D_ - 0.2), red, taper=0.9)
        box(F, grp, 'plaster', (0, y0 + 0.82 * k, D_ / 2 - 0.13), (W_ - 0.1, 0.72 * k, 0.24 * k), red, taper=0.86)
        box(F, grp, 'wood', (0, y0 + 1.2 * k, D_ / 2 - 0.12), (W_ * 0.7, 0.1 * k, 0.16 * k), wood, taper=0.6)
        for i in range(6): box(F, grp, 'metal', (-0.26 + (i % 3) * 0.26, y0 + (0.72 + (i // 3) * 0.24) * k, D_ / 2 - 0.29 * k), (0.05, 0.05, 0.05), BRASS)
        for sx in (-1, 1):
            box(F, grp, 'plaster', (sx * (W_ / 2 - 0.09), y0 + 0.6 * k, -0.02), (0.2 * k, 0.32 * k, D_ - 0.04), deep)
            box(F, grp, 'plaster', (sx * (W_ / 2 - 0.07), y0 + 0.79 * k, -0.02), (0.27 * k, 0.12 * k, D_), red, taper=0.7)
    elif t == 'clock':
        box(F, grp, 'wood', (0, y0 + 0.2, 0), (W_ + 0.1, 0.4, D_ + 0.1), dark, skip=('bottom',))
        box(F, grp, 'wood', (0, y0 + H_ * 0.42, 0), (W_ * 0.72, H_ * 0.52, D_ * 0.72), tint('#b09074'))
        box(F, grp, 'wood', (0, y0 + H_ - 0.42, 0), (W_, 0.84, D_), dark)
        box(F, grp, 'wood', (0, y0 + H_ + 0.06, 0), (W_ + 0.14, 0.12, D_ + 0.14), tint('#d8be9c'))
        box(F, grp, 'wood', (0, y0 + H_ + 0.28, 0), (W_ * 0.6, 0.34, 0.14), dark, taper=0.1)
        panel(F, grp, 'clock', (0, y0 + H_ - 0.42, -D_ / 2 - 0.02), min(W_ - 0.06, 0.62), min(W_ - 0.06, 0.62), (0, -1))
        box(F, grp, 'glass', (0, y0 + H_ * 0.42, -D_ * 0.36 - 0.01), (W_ * 0.44, H_ * 0.42, 0.02), tint('#b0c0c8'), skip=('back',))
        box(F, grp, 'metal', (0.04, y0 + H_ * 0.42, -D_ * 0.36 - 0.035), (0.03, H_ * 0.3, 0.02), BRASS); cyl(F, grp, 'metal', (0.05, y0 + H_ * 0.24, -D_ * 0.36 - 0.04), 0.09, 0.05, BRASS, seg=8, bottom=True)
    elif t == 'bench':
        k = HF; longx = W_ > D_
        for i in range(3):
            if longx: box(F, grp, 'wood', (0, y0 + 0.47 * k, -D_ / 2 + (i + 0.5) * D_ / 3), (W_, 0.08 * k, D_ / 3 - 0.03), wood)
            else: box(F, grp, 'wood', (-W_ / 2 + (i + 0.5) * W_ / 3, y0 + 0.47 * k, 0), (W_ / 3 - 0.03, 0.08 * k, D_), wood)
        for sx in (-1, 0, 1):
            if longx:
                box(F, grp, 'wood', (sx * (W_ / 2 - 0.14), y0 + 0.22 * k, 0), (0.1 * k, 0.44 * k, D_ * 0.8), dark, taper=0.8)
            else: box(F, grp, 'wood', (0, y0 + 0.22 * k, sx * (D_ / 2 - 0.14)), (W_ * 0.8, 0.44 * k, 0.1 * k), dark, taper=0.8)
    elif t in ('trunk', 'chest'):
        box(F, grp, 'wood', (0, y0 + H_ * 0.34, 0), (W_, H_ * 0.68, D_), tint('#b87048'), skip=('bottom',))
        box(F, grp, 'wood', (0, y0 + H_ * 0.84, 0), (W_, H_ * 0.32, D_), tint('#c88058'), taper=0.84, skip=('bottom',))
        for sx in (-0.34, 0, 0.34):
            if sx:
                box(F, grp, 'metal', (sx * W_, y0 + H_ * 0.34, 0), (0.09, H_ * 0.69, D_ + 0.03), IRON, skip=('bottom',))
                box(F, grp, 'metal', (sx * W_, y0 + H_ * 0.85, 0), (0.09, H_ * 0.32, D_ * 0.95), IRON, taper=0.86, skip=('bottom',))
        box(F, grp, 'metal', (0, y0 + H_ * 0.66, -D_ / 2 - 0.02), (0.16, 0.2, 0.05), BRASS)
        box(F, grp, 'metal', (0, y0 + H_ * 0.69, 0), (W_ + 0.03, 0.05, D_ + 0.03), BRASS)
    elif t == 'crates':
        s_ = min(W_ / 2, H_ * 0.72)
        crate(F, grp, (-W_ / 4, y0, -D_ / 4), s_ * 0.98, 0.04); crate(F, grp, (W_ / 4, y0, -D_ / 4 + 0.03), s_ * 0.94, -0.07)
        crate(F, grp, (-W_ / 4 + 0.02, y0, D_ / 4), s_ * 0.96, -0.05); crate(F, grp, (W_ / 4, y0, D_ / 4), s_ * 0.98, 0.06)
        crate(F, grp, (0.05, y0 + s_, 0.08), s_ * 0.85, 0.4)
    elif t == 'barrel':
        barrel(F, grp, (0, y0, 0), W_ / 2, H_, tint('#bca084'), 10)
        if rng.random() < 0.6:
            for i in range(7): box(F, grp, 'plaster', (rng.uniform(-0.2, 0.2), y0 + H_ * 0.95, rng.uniform(-0.2, 0.2)), (0.2, 0.18, 0.2), tint(rng.choice(['#e05038', '#e8a040', '#d8c070'])), ry=i, taper=0.5)
    elif t == 'sacks':
        for i, (x, z, s_) in enumerate(((-0.32, 0.15, 1.3), (0.3, 0.2, 1.2), (-0.02, -0.26, 1.05))):
            sack(F, grp, (x * W_, y0, z * D_), s_, lean=rng.uniform(-0.12, 0.12))
        sack(F, grp, (0.02, y0 + 0.62, 0.18 * D_), 0.95, lean=0.2)
    elif t == 'spittoon':
        cyl(F, grp, 'metal', (0, y0, 0), 0.17, 0.06, BRASS, seg=10, r2=0.1, cap=False)
        cyl(F, grp, 'metal', (0, y0 + 0.06, 0), 0.1, 0.18, BRASS, seg=10, r2=0.17, cap=False)
        cyl(F, grp, 'metal', (0, y0 + 0.24, 0), 0.17, 0.07, BRASS, seg=10, r2=0.09, cap=False)
        cyl(F, grp, 'metal', (0, y0 + 0.31, 0), 0.09, 0.05, BRASS, seg=10, r2=0.18, cap=False)
        cyl(F, grp, 'metal', (0, y0 + 0.33, 0), 0.08, 0.01, tint('#302010'), seg=8)
    elif t == 'scale':
        cyl(F, grp, 'wood', (0, y0, 0), 0.2, 0.08, dark, seg=8)
        cyl(F, grp, 'metal', (0, y0 + 0.08, 0), 0.05, 0.5, BRASS, seg=6, r2=0.03)
        beam(F, grp, 'metal', (-0.34, y0 + 0.54, 0), (0.34, y0 + 0.6, 0), 0.04, BRASS, ends=True)
        for sx in (-1, 1):
            yy = y0 + 0.57 + sx * 0.03
            for a in (0, 2.1, 4.2): beam(F, grp, 'metal', (sx * 0.32, yy, 0), (sx * 0.32 + math.cos(a) * 0.11, yy - 0.34, math.sin(a) * 0.11), 0.012, BRASS)
            cyl(F, grp, 'metal', (sx * 0.32, yy - 0.37, 0), 0.09, 0.04, BRASS, seg=8, r2=0.13, bottom=True)
        for i in range(3): box(F, grp, 'glow' if i == 0 else 'stone', (-0.32 + i * 0.04 - 0.04, y0 + 0.24 + i * 0.01, i * 0.03), (0.07, 0.06, 0.06), tint('#e8c860'), ry=i)
    elif t == 'ore':
        for i in range(5): box(F, grp, 'stone', (rng.uniform(-0.2, 0.2), y0 + 0.15 + (i == 4) * 0.2, rng.uniform(-0.2, 0.2)), (0.32, 0.3, 0.3), tint('#b8b0b8'), ry=i, taper=0.5)

# ---------------- build all ----------------
for mapname in ('zone', 'basin'):
    for k, B in enumerate(SPEC[mapname]): building(B, mapname, k)

# ---------------- ray-traced ambient occlusion for the rooms (0.26) ----------------
# Big floor, wall and ceiling quads are split into a grid about a metre across, then every vertex in a room casts
# hemisphere rays against that room's own geometry: corners, the floor under counters and tables, the wall behind a
# shelf and the ceiling over the bar fall darker. The result is baked into the vertex colours, so it costs nothing to draw.
AO_CELL = float(os.environ.get('AO_CELL', '7'))
def subdivide(b, cell):
    V, Cc, Q, Fi = [], [], [], []
    for qi, q in enumerate(b['q']):
        pts = [b['v'][i] for i in q]; c = b['c'][q[0]]
        if len(q) == 4 and not b['fit'][qi] and all(b['c'][i] == c for i in q):
            P = np.array(pts, float); e1 = P[1] - P[0]; e2 = P[3] - P[0]
            if np.allclose(P[0] + e1 + e2, P[2], atol=2e-3):
                nu = max(1, int(math.ceil(np.linalg.norm(e1) / cell - 0.15))); nv = max(1, int(math.ceil(np.linalg.norm(e2) / cell - 0.15)))
                if nu * nv > 1:
                    for a_ in range(nu):
                        for b_ in range(nv):
                            cs_ = [(a_, b_), (a_ + 1, b_), (a_ + 1, b_ + 1), (a_, b_ + 1)]
                            i0 = len(V)
                            for (u, v) in cs_: V.append(tuple(P[0] + e1 * u / nu + e2 * v / nv)); Cc.append(c)
                            Q.append((i0, i0 + 1, i0 + 2, i0 + 3)); Fi.append(False)
                    continue
        i0 = len(V); V.extend(pts); Cc.extend([b['c'][i] for i in q]); Q.append(tuple(range(i0, i0 + len(q)))); Fi.append(b['fit'][qi])
    b['v'], b['c'], b['q'], b['fit'] = V, Cc, Q, Fi

def bake_ao():
    import bpy  # loads mathutils
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    rng = random.Random(7); N_RAYS = int(os.environ.get('AO_RAYS', '20')); MAXD = 1.8
    dirs = []
    for i in range(N_RAYS):   # stratified cosine-weighted hemisphere, z up
        u1 = (i + rng.random()) / N_RAYS; u2 = rng.random(); r = math.sqrt(u1); a = 2 * math.pi * u2
        dirs.append((r * math.cos(a), r * math.sin(a), math.sqrt(max(0.0, 1 - u1))))
    rooms = {}
    for (grp, mat), b in G.g.items():
        if '/int/' in grp: rooms.setdefault(grp, []).append((mat, b))
    t0 = time.time(); nv = 0
    for grp, lst in rooms.items():
        for mat, b in lst:
            if mat in ('floor', 'wallpaper', 'plaster', 'boards', 'adobe', 'brick', 'stone', 'siding', 'wood', 'tin'): subdivide(b, AO_CELL)
        verts, polys = [], []
        for mat, b in lst:
            if mat == 'glow': continue
            o = len(verts); verts.extend(Vector(v) for v in b['v']); polys.extend([tuple(o + i for i in q) for q in b['q']])
        bvh = BVHTree.FromPolygons(verts, polys, epsilon=0.0)
        for mat, b in lst:
            aoL = [1.0] * len(b['v'])
            if mat in ('glow', 'glass'): b['ao'] = aoL; continue
            for q in b['q']:
                P = [np.array(b['v'][i]) for i in q]
                n = np.cross(P[1] - P[0], P[2] - P[0]); ln = np.linalg.norm(n)
                if ln < 1e-9: continue
                n = n / ln
                t = np.cross([0, 1.0, 0], n) if abs(n[1]) < 0.9 else np.cross([1.0, 0, 0], n); t /= np.linalg.norm(t); bt = np.cross(n, t)
                W_ = [Vector(tuple(t * d[0] + bt * d[1] + n * d[2])) for d in dirs]
                for i in q:
                    o = Vector(tuple(np.array(b['v'][i]) + n * 0.03)); occ = 0.0
                    for d in W_:
                        hit = bvh.ray_cast(o, d, MAXD)
                        if hit[0] is not None: occ += 1.0 - hit[3] / MAXD
                    aoL[i] = 1.0 - occ / N_RAYS; nv += 1
            b['ao'] = aoL
    print('baked AO for %d room vertices in %.1f s' % (nv, time.time() - t0), flush=True)
if os.environ.get('TOWN_AO', '1') == '1':
    import time
    bake_ao()

# ---------------- pack for the game ----------------
def face_uv(pts, mat, fit):
    P_ = np.array(pts, float)
    n = np.cross(P_[1] - P_[0], P_[2] - P_[0]); nl = np.linalg.norm(n)
    n = n / nl if nl > 1e-9 else np.array([0, 1.0, 0])
    if isinstance(fit, list): return n, fit
    if fit and len(pts) == 4: return n, [(0, 0), (1, 0), (1, 1), (0, 1)]
    if abs(n[1]) > 0.95: t = np.array([1.0, 0, 0]); b = np.array([0, 0, -1.0]) if n[1] > 0 else np.array([0, 0, 1.0])
    else: t = np.cross([0, 1.0, 0], n); t /= np.linalg.norm(t); b = np.cross(n, t)
    s = TILE.get(mat, 2.0)
    return n, [(float(p @ t) / s, float(p @ b) / s) for p in P_]

def vertex_ao(a, y, floor):   # baked room AO, with a touch of the old floor darkening
    return (0.92 + 0.08 * min(1.0, max(0.0, (y - floor) / 1.6))) * (0.56 + 0.44 * a ** 1.2)
def ao(y, floor):  # darker near the floor and the ground
    return 0.72 + 0.28 * min(1.0, max(0.0, (y - floor) / 1.6))

packed = {}; stats = {}
FLOORS = {}
for mapname in ('zone', 'basin'):
    for B in SPEC[mapname]: FLOORS[(mapname, B['id'].split(':')[1])] = B['floorY']
for (grp, mat), b in G.g.items():
    pos, nrm, uv, col, idx = [], [], [], [], []
    parts = grp.split('/'); fl = FLOORS.get((parts[0], parts[2]), 0.4) if parts[1] == 'int' else 0.2
    for qi, q in enumerate(b['q']):
        pts = [b['v'][i] for i in q]; cs = [b['c'][i] for i in q]
        n, uvs = face_uv(pts, mat, b['fit'][qi] or mat == 'glass')
        base = len(pos)
        for j, (p, c_, u) in enumerate(zip(pts, cs, uvs)):
            pos.append(p); nrm.append(n); uv.append(u)
            k = ao(p[1], fl) if mat not in ('glow', 'glass') else 1.0
            if 'ao' in b and mat not in ('glow', 'glass'): k = vertex_ao(b['ao'][q[j]], p[1], fl)
            col.append((c_[0] * k, c_[1] * k, c_[2] * k))
        for j in range(1, len(pts) - 1): idx.extend([base, base + j, base + j + 1])
    pos = np.array(pos, np.float32); nrm = np.array(nrm, np.float32); uv = np.array(uv, np.float32); col = np.array(col, np.float32); idx = np.array(idx, np.uint32)
    mn = pos.min(0); mx = pos.max(0); sc = np.maximum(mx - mn, 1e-6)
    q = np.round((pos - mn) / sc * 65535).astype(np.uint16)
    uo = np.floor(uv.min(0)); ur = np.maximum(uv.max(0) - uo, 1e-6); us = ur / 65535
    uq = np.round((uv - uo) / us).astype(np.uint16)
    nq = np.round(nrm * 127).astype(np.int8)
    cq = np.round(np.clip(col, 0, 1) * 255).astype(np.uint8)
    big = len(pos) > 65535
    iq = idx.astype(np.uint32 if big else np.uint16)
    e = lambda a: base64.b64encode(a.tobytes()).decode()
    packed.setdefault(grp, {})[mat] = {'q': [round(float(v), 5) for v in list(mn) + list(sc)], 'uo': [float(uo[0]), float(uo[1]), float(us[0]), float(us[1])],
        'p': e(q), 'n': e(nq), 'u': e(uq), 'c': e(cq), 'i': e(iq), 'i32': 1 if big else 0}
    stats[grp] = stats.get(grp, 0) + len(idx) // 3
js = '// Sundown Reach walk-in buildings, built in Blender by assets/town-src/build_town.py from shared/town.js. Do not edit.\nwindow.TOWN_MODEL = ' + json.dumps({'mats': MATS, 'g': packed}, separators=(',', ':')) + ';\n'
open(OUTJS, 'w').write(js)
tot = sum(stats.values())
print('wrote', OUTJS, len(js), 'bytes;', 'triangles', tot, ' ext zone', stats.get('zone/ext'), ' ext basin', stats.get('basin/ext'), ' interiors max', max(v for k, v in stats.items() if '/int/' in k))
json.dump({'stats': stats}, open(os.path.join(HERE, 'out', 'town', 'stats.json'), 'w'))

# ---------------- Blender scene (for the .blend and the preview renders) ----------------
if os.environ.get('TOWN_BLEND', '1') == '1':
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    TEXDIR = os.path.join(HERE, 'out', 'town')
    mats = {}
    for m in MATS:
        mt = bpy.data.materials.new('M_' + m); mt.use_nodes = True; nt = mt.node_tree; bs = nt.nodes['Principled BSDF']
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
        mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1.0
        if m in ('glow',):
            nt.links.new(vc.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Emission Color'].default_value = (1.0, 0.75, 0.4, 1); bs.inputs['Emission Strength'].default_value = 6.0
        else:
            tex = nt.nodes.new('ShaderNodeTexImage'); fn = os.path.join(TEXDIR, (m if m != 'plaster' else 'adobe') + '.jpg')
            tex.image = bpy.data.images.load(fn)
            uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'UV'; nt.links.new(uvn.outputs['UV'], tex.inputs['Vector'])
            nt.links.new(tex.outputs['Color'], mul.inputs['A']); nt.links.new(vc.outputs['Color'], mul.inputs['B']); nt.links.new(mul.outputs['Result'], bs.inputs['Base Color'])
            bs.inputs['Roughness'].default_value = 0.85 if m != 'glass' else 0.15
            if m == 'metal': bs.inputs['Metallic'].default_value = 0.5
        mats[m] = mt
    for (grp, mat), b in G.g.items():
        verts, faces, uvs, cols = [], [], [], []
        parts = grp.split('/'); fl = FLOORS.get((parts[0], parts[2]), 0.4) if parts[1] == 'int' else 0.2
        for qi, q in enumerate(b['q']):
            pts = [b['v'][i] for i in q]; n, uu = face_uv(pts, mat, b['fit'][qi] or mat == 'glass')
            base = len(verts)
            for p, c_ in zip(pts, [b['c'][i] for i in q]):
                verts.append((p[0], -p[2], p[1]))   # game y-up -> Blender z-up
                k = ao(p[1], fl) if mat not in ('glow', 'glass') else 1.0
                if 'ao' in b and mat not in ('glow', 'glass'): k = vertex_ao(b['ao'][q[len(verts) - 1 - base]], p[1], fl)   # the same baked AO the game draws
                cols.append((c_[0] * k, c_[1] * k, c_[2] * k, 1))
            faces.append(tuple(range(base, base + len(pts)))); uvs.extend(uu)
        me = bpy.data.meshes.new(grp + ':' + mat); me.from_pydata(verts, [], faces)
        ul = me.uv_layers.new(name='UV'); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        li = 0
        for poly in me.polygons:
            for l in poly.loop_indices: ul.data[l].uv = uvs[me.loops[l].vertex_index]; ca.data[l].color = cols[me.loops[l].vertex_index]
        me.materials.append(mats[mat])
        ob = bpy.data.objects.new(grp + ':' + mat, me); bpy.context.scene.collection.objects.link(ob)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'out', 'town', 'town.blend'))
    print('saved town.blend')
