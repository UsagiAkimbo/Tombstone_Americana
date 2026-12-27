# Sundown Reach food, ingredients and cooking props, modelled in headless Blender.
# Every asset is one flat-shaded, vertex-coloured mesh, roughly 1 unit across, base on the ground, facing -Y.
# Output: food.blend, food.glb (one named mesh per asset), per-asset tri counts in food_stats.json.
import bpy, bmesh, math, sys, os, json, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import Mesh, vcol_material, tris, shade, mix, lathe, painted, nugget, M4
from mathutils import Vector
from lib import lin

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/blend/out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('FoodVCol', 0.75)
coll = bpy.context.scene.collection
pi = math.pi
ASSETS = {}
def done(m, keep=(), **kw):
    painted(m, keep=keep, **kw)          # 0.73: occlusion, gradients, warm tops and violet undersides
    ob = m.finish(coll, MAT); ASSETS[m.name] = ob; return ob

# palette
TIN, TIN_D, TIN_L = '#9aa0a6', '#6a7076', '#c8ccd0'
WOOD, WOOD_D, WOOD_L = '#8a5a32', '#5e3a1e', '#b07a48'
BONE = '#efe4cc'
CRUST, CRUST_D = '#d79a3c', '#a86a24'
MEAT_R, MEAT_RD, FAT = '#c8464a', '#8e2a30', '#f2d8c8'
ROAST, ROAST_D, ROAST_L = '#9a4f22', '#5e2c12', '#c87838'
BEAN, BEAN_D = '#b0542a', '#7a3416'
BURLAP, BURLAP_D = '#c4a26a', '#8e7044'

# ---------------- shape helpers ----------------
def slab(m, pts, z, h, side, top, bevel=0.03, jit=0.0):
    '''extrude a flat outline (list of x,y, counter-clockwise) with a chamfered top edge: steaks, strips, paper, leaves'''
    cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
    def ring(zz, inset):
        out = []
        for x, y in pts:
            d = math.hypot(x - cx, y - cy) or 1
            k = max(0.0, 1 - inset / d)
            out.append(m.bm.verts.new((cx + (x - cx) * k + m.rng.uniform(-jit, jit), cy + (y - cy) * k + m.rng.uniform(-jit, jit), zz)))
        return out
    rings = [ring(z, 0)]
    if bevel: rings.append(ring(z + h - bevel * 0.7, 0))
    rings.append(ring(z + h, bevel))
    n = len(pts)
    def face(vs, c):
        f = m.bm.faces.new(vs)
        for l in f.loops: l[m.col] = lin(c)
    for k in range(len(rings) - 1):
        a, b = rings[k], rings[k + 1]
        for i in range(n):
            j = (i + 1) % n
            face((a[i], a[j], b[j], b[i]), shade(side, 1.18) if (bevel and k == len(rings) - 2) else side)
    face(rings[-1], top); face(list(reversed(rings[0])), side)

def oval(rx, ry, n, wob=0.0, seed=0, cx=0.0, cy=0.0, rz=0.0):
    r = random.Random(seed); out = []
    for i in range(n):
        a = 2 * pi * i / n; k = 1 + (r.random() - 0.5) * 2 * wob
        x, y = math.cos(a) * rx * k, math.sin(a) * ry * k
        out.append((cx + x * math.cos(rz) - y * math.sin(rz), cy + x * math.sin(rz) + y * math.cos(rz)))
    return out

def plate(m, r=0.52):
    '''a dented tin plate with a bright rolled rim'''
    lathe(m, [(0, 0, TIN_D), (r * 0.82, 0, TIN_D), (r, 0.075, TIN_L), (r + 0.025, 0.095, TIN_L), (r - 0.02, 0.1, TIN), (r * 0.8, 0.05, TIN), (0, 0.05, TIN)], seg=14)

def bone(m, a, b, r):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); side = d.cross(Vector((0, 0, 1))).normalized()
    m.tube([a, a.lerp(b, 0.5), b], [r, r * 0.8, r * 1.15], col=BONE, sides=6)
    for s in (-1, 1): m.ico(r * 1.5, loc=b + side * s * r * 0.95 + d * r * 0.5, col='#f6ecd4', sub=1)

def bean(m, p, a, col, r=0.05):
    nugget(m, r * 1.2, p, col, (1.45, 0.95, 0.75), (0.2 * math.sin(a * 3), 0.2 * math.cos(a * 2), a))

def pepper(m, a, b, c, r, col='#d8281a'):
    m.tube([a, b, c], [r, r * 0.85, r * 0.12], col=col, sides=6)
    m.cyl(r * 0.6, 0.05, loc=(a[0] - 0.035, a[1], a[2] - 0.01), rot=(0, -1.2, 0), col='#4a7a2a', seg=5)

def sprig(m, p, rz, col='#8aa66a', n=5):
    ax = Vector((math.cos(rz), math.sin(rz), 0)); sd = Vector((-ax.y, ax.x, 0)); p = Vector(p)
    m.tube([p, p + ax * 0.26 + Vector((0, 0, 0.015))], 0.012, col='#5a6a34', sides=3)
    for i in range(n):
        for s in (-1, 1):
            nugget(m, 0.042, p + ax * (0.04 + i * 0.05) + sd * s * 0.035 + Vector((0, 0, 0.012)), col if i % 2 else shade(col, 1.2), (1.6, 0.6, 0.45), (0, 0, rz + s * 0.7))

def spoon(m, a, b, col):
    a, b = Vector(a), Vector(b)
    m.tube([a, a.lerp(b, 0.55), b], [0.024, 0.026, 0.042], col=col, sides=5)
    d = (b - a).normalized()
    m.ico(0.075, loc=a - d * 0.05, scl=(1.25, 1.0, 0.45), rot=(0, -math.asin(d.z), math.atan2(d.y, d.x)), col=col, sub=1)

# ---------------- cooked food ----------------
def beans():
    m = Mesh('food_beans', 2)
    R = 0.3
    lathe(m, [(0, 0, TIN_D), (R + 0.015, 0, TIN_L), (R + 0.015, 0.05, TIN), (R, 0.08, TIN_D), (R, 0.12, '#f0d890'), (R + 0.006, 0.15, '#c4301c'),
              (R + 0.006, 0.44, '#f0d890'), (R, 0.47, TIN), (R - 0.008, 0.51, TIN), (R, 0.55, TIN_D), (R + 0.018, 0.57, TIN_L), (R + 0.018, 0.61, TIN_L), (R - 0.03, 0.6, BEAN_D), (R - 0.04, 0.6, BEAN_D), (0, 0.61, BEAN_D)], seg=12)
    m.box((0.19, 0.03, 0.19), loc=(0, -R - 0.004, 0.3), rot=(0, pi / 4, 0), col='#f4e2a8')           # label badge
    bean(m, (0, -R - 0.025, 0.3), 0.0, '#8a2c14', 0.05)
    for i in range(16):
        a = i * 2.4; r = 0.21 * math.sqrt(i / 16)
        bean(m, (math.cos(a) * r, math.sin(a) * r, 0.635 + (0.21 - r) * 0.3), a * 1.7, [BEAN, BEAN_D, '#cc6c34'][i % 3])
    m.box((0.08, 0.06, 0.04), loc=(0.04, -0.06, 0.73), rot=(0.3, 0.2, 0.5), col='#f2d0b0', bevel=0.012)   # a lump of salt pork
    m.cyl(R - 0.01, 0.022, loc=(-0.06, 0.34, 0.7), rot=(-1.15, 0, 0.15), col=TIN_L, seg=12)          # lid bent back
    m.ring(R * 0.55, 0.012, loc=(-0.062, 0.33, 0.7), rot=(pi / 2 - 1.15 + pi / 2, 0, 0.15), col=TIN_D, seg=10, sides=3)
    spoon(m, (0.03, 0.0, 0.66), (0.22, 0.02, 1.08), '#c8ccd0')
    return done(m)

def jerky():
    m = Mesh('food_jerky', 3)
    slab(m, oval(0.46, 0.52, 9, 0.1, 3), 0.0, 0.025, '#a88a5a', '#d8be8a', bevel=0.0)       # brown paper
    for i, (x, rz, z, c) in enumerate(((-0.22, 0.2, 0.025, '#8a3420'), (0.2, -0.16, 0.025, '#7a2a18'), (0.0, 0.05, 0.1, '#a84a28'), (-0.06, -0.3, 0.17, '#933a20'))):
        r = random.Random(30 + i); left, right = [], []
        for k in range(6):
            y = -0.4 + k * 0.16; w = 0.085 - (0.03 if k in (0, 5) else 0) + r.uniform(-0.02, 0.022); o = math.sin(k * 1.4 + i) * 0.03
            right.append((o + w, y)); left.append((o - w, y))
        pts = [(x + p[0] * math.cos(rz) - p[1] * math.sin(rz), p[0] * math.sin(rz) + p[1] * math.cos(rz)) for p in right + left[::-1]]
        slab(m, pts, z, 0.065, shade(c, 0.6), c, bevel=0.018, jit=0.006)
        for k in range(3):
            y = -0.22 + k * 0.2
            m.box((0.12, 0.022, 0.01), loc=(x - y * math.sin(rz), y * math.cos(rz), z + 0.068), rot=(0, 0, rz + 0.45), col='#d88850' if k != 1 else '#3a140a')
    for y in (-0.05, 0.03):
        m.ring(0.2, 0.017, loc=(0.0, y, 0.08), rot=(pi / 2, 0, 0), scl=(1.55, 0.66, 1), col='#ecd4a0', seg=14, sides=3, arc=pi)   # twine
    for s in (-1, 1): m.tube([(0.0, -0.05, 0.215), (s * 0.09, -0.11, 0.24), (s * 0.15, -0.2, 0.2)], 0.014, col='#ecd4a0', sides=3)  # knot
    return done(m)

def cornbread():
    m = Mesh('food_cornbread', 4)
    def wedge(a0, a1, loc, rz, R=0.56):
        pts = [(0, 0)] + [(R * math.cos(a0 + (a1 - a0) * i / 5), R * math.sin(a0 + (a1 - a0) * i / 5)) for i in range(6)]
        c, s = math.cos(rz), math.sin(rz)
        pts = [(loc[0] + x * c - y * s, loc[1] + x * s + y * c) for x, y in pts]
        slab(m, pts, loc[2], 0.21, '#f4cc5c', '#f4cc5c', bevel=0.0)
        slab(m, pts, loc[2] + 0.21, 0.09, '#b86c22', '#dc9a32', bevel=0.045, jit=0.007)         # crisp top
        r = random.Random(41)
        for i in range(12):                                                                     # crumb pores on the cut face
            t = 0.12 + r.random() * 0.82; a = a0 if i % 2 else a1
            x, y = math.cos(a + rz) * R * t, math.sin(a + rz) * R * t
            nugget(m, 0.026 + r.random() * 0.012, (loc[0] + x, loc[1] + y, loc[2] + 0.04 + r.random() * 0.14), '#d8a038' if i % 3 else '#ffe488')
    wedge(-0.5, 0.5, (-0.28, 0.02, 0.0), 0.0)
    m.box((0.19, 0.16, 0.07), loc=(0.02, 0.02, 0.335), rot=(0.0, 0.05, 0.35), col='#fff4a4', bevel=0.022)   # butter
    slab(m, oval(0.15, 0.12, 9, 0.3, 5, 0.03, 0.02), 0.297, 0.012, '#f8d850', '#ffe878', bevel=0.0)
    m.tube([(0.12, -0.05, 0.31), (0.22, -0.13, 0.28), (0.225, -0.14, 0.16)], [0.04, 0.03, 0.012], col='#ffe060', sides=5)   # drip
    r = random.Random(42)
    for i in range(7):
        nugget(m, 0.026 + r.random() * 0.025, (0.3 + r.random() * 0.18, -0.3 + r.random() * 0.55, 0.02), '#e8b044', rot=(i, i * 2, 0))
    return done(m)

def cup(m, R, H, col, rim, inside, seg=12):
    lathe(m, [(0, 0, shade(col, 0.6)), (R * 0.82, 0, shade(col, 0.7)), (R * 0.9, 0.04, col), (R, H * 0.55, col), (R * 1.07, H - 0.02, rim), (R * 1.1, H + 0.015, rim),
              (R * 0.99, H + 0.02, rim), (R * 0.95, H - 0.05, inside), (0, H - 0.04, inside)], seg=seg)

def steam(m, x, y, z, n=1, h=0.38):
    for k in range(n):
        pts = [(x + k * 0.14 + math.sin(t / 6 * 2 * pi * 0.9 + k) * 0.035, y, z + h * t / 6 * (1 - k * 0.15)) for t in range(7)]
        m.tube(pts, [0.004, 0.015, 0.021, 0.022, 0.018, 0.011, 0.002], col='#f8f0e0', sides=4)

def cowcoffee():
    m = Mesh('food_cowcoffee', 5)
    cup(m, 0.29, 0.5, '#3a68b0', '#eef4f8', '#4a2812')
    m.ring(0.15, 0.047, loc=(0.34, 0, 0.27), rot=(pi / 2, 0, 0), col='#3a68b0', seg=10, sides=5, arc=pi * 1.5)
    m.ring(0.2, 0.02, loc=(0, 0, 0.462), col='#a8703a', seg=12, sides=3)                                    # crema
    r = random.Random(5)
    for i in range(14):                                                                                       # enamel speckles
        a = r.random() * 2 * pi; z = 0.07 + r.random() * 0.36; rr = 0.268 + min(z, 0.28) / 0.28 * 0.022
        nugget(m, 0.02 + r.random() * 0.012, (math.cos(a) * rr, math.sin(a) * rr, z), '#e0ecf8', (0.35, 1, 1), (0, 0, a))
    for a, z in ((-1.9, 0.42), (-0.5, 0.06)):                                                                 # chips to the black iron
        m.ico(0.048, loc=(math.cos(a) * 0.295, math.sin(a) * 0.295, z), scl=(0.2, 1, 0.8), rot=(0, 0, a), col='#1a2038', sub=1, jit=0.008)
    steam(m, -0.08, 0.0, 0.52, 2, 0.34)
    return done(m)

def drumstick():
    m = Mesh('food_drumstick', 6)
    plate(m, 0.55)
    for k, (x, y, rz, lift) in enumerate(((-0.17, -0.1, 1.15, 0.0), (0.14, -0.06, 2.0, 0.03))):
        d = Vector((math.cos(rz), math.sin(rz), 0.0)); p = Vector((x, y, 0.19 + lift))
        pts = [p - d * 0.26, p - d * 0.19, p - d * 0.04, p + d * 0.1, p + d * 0.21]
        m.tube(pts, [0.07, 0.155, 0.17, 0.095, 0.055], col=['#a85420', '#96461c'][k], sides=8, var=0.08)
        for i, t in enumerate((-0.14, -0.02)):                                                                # charred bands
            m.ring(0.166 - i * 0.01, 0.014, loc=p + d * t, rot=(pi / 2, 0, rz + pi / 2), col='#4a2008', seg=10, sides=3)
        bone(m, p + d * 0.19, p + d * 0.42, 0.035)
        m.ico(0.075, loc=p - d * 0.1 + Vector((0, 0, 0.135)), scl=(1.6, 0.9, 0.35), rot=(0, 0, rz), col='#f0a040', sub=1)   # glaze shine
    sprig(m, (-0.05, -0.38, 0.09), 0.15)
    return done(m)

def steak():
    m = Mesh('food_steak', 7)
    plate(m, 0.56)
    out = oval(0.4, 0.29, 14, 0.09, 7, -0.02, 0.0, 0.12)
    slab(m, out, 0.055, 0.14, '#6a2410', '#a8481e', bevel=0.045, jit=0.006)
    fat = [Vector((x * 1.02, y * 1.04, 0.14)) for x, y in out[1:7]]
    m.tube(fat, [0.02, 0.045, 0.052, 0.052, 0.045, 0.02], col='#f4dcae', sides=5)                             # fat cap
    for i in range(4):                                                                                        # grill marks
        x = -0.24 + i * 0.15
        m.box((0.042, 0.4 - abs(x) * 0.5, 0.016), loc=(x, -0.01, 0.197), rot=(0, 0, 0.55), col='#33120a')
    m.ico(0.09, loc=(0.02, -0.02, 0.2), scl=(1.3, 1.0, 0.35), col='#fff0a0', sub=1)                           # butter
    sprig(m, (0.1, -0.02, 0.215), 0.7, '#8aa878', 4)
    for i, a in enumerate((-2.4, -1.9, -1.45)):                                                               # pan potatoes
        m.ico(0.085, loc=(math.cos(a) * 0.42, math.sin(a) * 0.42, 0.11), scl=(1.2, 1, 0.8), rot=(i, i * 0.5, i), col='#e8b848', sub=1, jit=0.012)
    return done(m)

def bowl(m, col, fill, h=0.34, r=0.46, band=None, level=0.04):
    band = band or shade(col, 0.7)
    lathe(m, [(0, 0, shade(col, 0.6)), (r * 0.52, 0, shade(col, 0.75)), (r * 0.56, 0.05, col), (r * 0.86, h * 0.55, band), (r * 0.93, h * 0.7, col), (r * 1.02, h, shade(col, 1.35)),
              (r + 0.005, h + 0.035, shade(col, 1.35)), (r * 0.9, h + 0.03, shade(col, 0.85)), (r * 0.87, h - level, fill), (r * 0.55, h - level + 0.025, fill), (0, h - level + 0.04, fill)], seg=12)

def stew():
    m = Mesh('food_stew', 8)
    bowl(m, '#9a6030', '#b85c24')
    rng = random.Random(8)
    for i in range(12):
        a = i * 2.4 + rng.random(); r = 0.34 * math.sqrt((i + 0.5) / 12)
        c = ['#7a3418', '#f8901c', '#f4e0a0', '#6c9434'][i % 4]; s = 0.1 + rng.random() * 0.035
        m.box((s, s * 0.9, s * 0.8), loc=(math.cos(a) * r, math.sin(a) * r, 0.335), rot=(rng.random() * 0.8, rng.random() * 0.8, rng.random() * 3), col=c, bevel=0.024)
    spoon(m, (0.06, -0.02, 0.36), (0.42, 0.32, 0.74), WOOD_L)
    steam(m, -0.14, 0.05, 0.4, 2)
    return done(m)

def roast():
    m = Mesh('food_roast', 9)
    slab(m, oval(0.62, 0.32, 12, 0.03, 9), 0.0, 0.08, WOOD_D, '#a86c38', bevel=0.022)          # carving board
    for y in (-0.14, 0.04, 0.17): m.box((0.82, 0.014, 0.006), loc=(0.02, y, 0.082), col='#8a5428')
    pts = [(-0.4, -0.04, 0.2), (-0.11, 0.02, 0.235), (0.17, 0.09, 0.27), (0.4, -0.03, 0.2), (0.52, -0.13, 0.12)]
    rad = [0.13, 0.125, 0.11, 0.085, 0.02]
    for i in range(4):
        m.tube(pts[i:i + 2], rad[i:i + 2], col=['#6a2a3a', '#7a3244', '#6a2a3a', '#4a1a26'][i], sides=7, var=0.05)
        if i: m.ico(rad[i] * 1.18, loc=pts[i], col='#e0802c', sub=1, var=0.1)                  # roasted joints
    for k in range(7):                                                                          # bristles singed short
        t = k / 7; p = Vector(pts[0]).lerp(Vector(pts[2]), t)
        m.cone(0.016, 0.075, loc=(p.x, p.y + 0.02, p.z + 0.1), rot=(-0.4 + (k % 3) * 0.4, (k % 2 - 0.5) * 0.7, 0), col='#2a1410', seg=3)
    # the shell cracked open: white meat
    m.ico(0.12, loc=(-0.43, -0.045, 0.2), scl=(0.55, 0.9, 0.9), col='#fff0dc', sub=1, jit=0.012)
    m.tube([(-0.36, -0.035, 0.32), (-0.22, -0.01, 0.355), (-0.07, 0.025, 0.345)], [0.015, 0.045, 0.012], col='#ffe8cc', sides=5)
    sprig(m, (-0.2, -0.22, 0.09), 0.1)
    for x, y in ((0.14, -0.19), (0.29, -0.15)):
        m.ico(0.07, loc=(x, y, 0.13), scl=(1.1, 1, 0.8), col='#f0c850', sub=1, jit=0.01)
    return done(m)

def pie():
    m = Mesh('food_pie', 10)
    lathe(m, [(0, 0, TIN_D), (0.44, 0, TIN_D), (0.55, 0.15, TIN_L), (0.57, 0.165, TIN_L), (0.5, 0.165, TIN_D)], seg=14)
    a0, a1 = 0.45, 2 * pi - 0.4
    BLUE, BLUE_L = '#58c4f0', '#c8f4ff'
    m.sector(0.5, 0.17, a0, a1, loc=(0, 0, 0.05), col=CRUST, col_cut=BLUE, seg=13)
    for i in range(11):                                                                          # crimped edge
        a = a0 + (a1 - a0) * (i + 0.5) / 11
        m.ico(0.084, loc=(math.cos(a) * 0.49, math.sin(a) * 0.49, 0.235), scl=(1.35, 0.85, 0.75), rot=(0, 0, a + 1.95), col='#e8a844' if i % 2 else '#d08a2c', sub=1)
    m.sector(0.44, 0.008, a0 + 0.04, a1 - 0.04, loc=(0, 0, 0.22), col='#2c7cac', seg=11)
    for i in range(4):                                                                           # lattice
        o = -0.27 + i * 0.18
        L = math.sqrt(0.46 ** 2 - o * o)
        if o < 0.15: m.box((0.07, 2 * L, 0.03), loc=(o, 0, 0.232), col='#f4bc54', bevel=0.01)
        else:                                                      # broken where the slice was cut
            g = o * 0.45
            for s in (-1, 1): m.box((0.07, L - g, 0.03), loc=(o, s * (L + g) / 2, 0.232), col='#f4bc54', bevel=0.01)
        x1 = L if abs(o) > 0.2 else 0.05
        m.box((x1 + L, 0.07, 0.03), loc=((x1 - L) / 2, o, 0.25), col='#fccc68', bevel=0.01)
    for x, y in ((-0.18, 0.09), (-0.09, -0.18), (0.0, 0.27), (-0.27, -0.09)):
        m.ico(0.045, loc=(x, y, 0.232), scl=(1, 1, 0.55), col=BLUE_L, sub=1)                     # ghostbloom bubbling through
    # the cut slice, pulled out of the gap
    m.sector(0.5, 0.17, -0.38, 0.38, loc=(0.34, -0.4, 0.0), col=CRUST, col_cut=BLUE, seg=4)
    for k in (-1, 0, 1):
        a = k * 0.25
        m.ico(0.07, loc=(0.34 + math.cos(a) * 0.49, math.sin(a) * 0.49 - 0.4, 0.185), scl=(1.3, 0.85, 0.75), rot=(0, 0, a + 1.95), col='#e8a844', sub=1)
    m.box((0.4, 0.06, 0.03), loc=(0.58, -0.41, 0.182), rot=(0, 0, 0.06), col='#f4bc54', bevel=0.01)
    steam(m, -0.2, 0.0, 0.3, 2, 0.3)
    return done(m, keep=(BLUE_L,))

def chili():
    m = Mesh('food_chili', 11)
    bowl(m, '#b05a2c', '#b82a16', h=0.33, r=0.45, band='#3a6a5a')
    rng = random.Random(11)
    for i in range(11):
        a = i * 2.4; r = 0.31 * math.sqrt((i + 0.5) / 11)
        if i % 2: bean(m, (math.cos(a) * r, math.sin(a) * r, 0.32), a, '#5a140c', 0.052)
        else: m.ico(0.07, loc=(math.cos(a) * r, math.sin(a) * r, 0.305), rot=(rng.random(), rng.random(), 0), col='#7a2410', sub=1, jit=0.012)
    pepper(m, (-0.24, -0.08, 0.36), (0.02, 0.06, 0.43), (0.24, -0.02, 0.4), 0.072, '#e82c18')
    pepper(m, (-0.02, 0.16, 0.35), (0.16, 0.22, 0.42), (0.3, 0.14, 0.46), 0.052, '#f8a020')
    for i in range(7): m.box(0.04, loc=(math.cos(i * 2.1) * 0.2, math.sin(i * 1.7) * 0.2 - 0.04, 0.345), rot=(i, 0, i), col='#f8f0d0')   # onion
    steam(m, -0.14, 0.02, 0.44, 2, 0.34)
    return done(m)

def chunk(m, x, z, s, c, rz):
    m.box((s, s * 1.08, s), loc=(x, 0, z), rot=(rz * 0.6, 0.12 * math.sin(rz * 3), rz * 0.3), col=c, bevel=s * 0.24, var=0.06, jit=0.006)

def skewer():
    m = Mesh('food_skewer', 12)
    for j, (dy, z, rz) in enumerate(((-0.1, 0.11, 0.0), (0.14, 0.11, -0.1))):
        d = Vector((math.cos(rz), math.sin(rz), 0)); c = Vector((0, dy, z))
        m.tube([c - d * 0.6, c + d * 0.5, c + d * 0.62], [0.02, 0.02, 0.002], col=WOOD_L, sides=5)
        for i in range(5):
            p = c + d * (-0.33 + i * 0.165); s = 0.15 if i % 2 == 0 else 0.125
            col = '#f0c498' if i % 2 == 0 else ('#98c048' if (i + j) % 4 == 1 else '#d83c20')
            m.box((s * 0.95, s * 1.05, s), loc=p, rot=(0.4 * i + j, 0.1, rz), col=col, bevel=s * 0.22, var=0.05)
            if i % 2 == 0: m.box((0.035, s * 1.12, s * 0.35), loc=p + Vector((0, 0, s * 0.42)), rot=(0.05, 0.1, rz + 0.25), col='#6a2c10')   # char
    return done(m)

def hardtack():
    m = Mesh('food_hardtack', 13)
    slab(m, oval(0.46, 0.46, 9, 0.08, 13), 0.0, 0.02, '#8a3428', '#b04a38', bevel=0.0)        # a red bandana under them
    for i, (dx, dy, rz) in enumerate(((0, 0, 0.05), (0.05, -0.03, 0.3), (-0.02, 0.03, -0.2))):
        z = 0.075 + i * 0.13
        m.box((0.6, 0.6, 0.12), loc=(dx, dy, z), rot=(0, 0, rz), col=['#dcbc7c', '#d4b070', '#ecd092'][i], bevel=0.04, var=0.03, jit=0.008)
    c, s = math.cos(-0.2), math.sin(-0.2)
    for a in range(3):
        for b in range(3):
            x, y = (a - 1) * 0.16, (b - 1) * 0.16
            m.cyl(0.026, 0.012, loc=(-0.02 + x * c - y * s, 0.03 + x * s + y * c, 0.39), col='#7a5428', seg=6, r2=0.04)
    for i, (x, y) in enumerate(((0.36, -0.28), (0.4, -0.12), (-0.37, -0.27))):
        nugget(m, 0.055 - i * 0.008, (x, y, 0.045), '#e4c484', rot=(i, i, 0))
    return done(m)

def peaches():
    m = Mesh('food_peaches', 14)
    R = 0.36
    lathe(m, [(0, 0, TIN_D), (R + 0.015, 0, TIN_L), (R + 0.015, 0.05, TIN), (R, 0.08, '#f8ecc0'), (R + 0.006, 0.11, '#f08c28'), (R + 0.006, 0.26, '#f8ecc0'),
              (R, 0.29, TIN), (R, 0.32, TIN_D), (R + 0.018, 0.34, TIN_L), (R + 0.018, 0.375, TIN_L), (R - 0.03, 0.37, '#e8942c'), (R - 0.04, 0.33, '#ffb83c'), (0, 0.335, '#ffb83c')], seg=12)
    m.ico(0.075, loc=(0, -R - 0.004, 0.185), scl=(1.1, 0.3, 1.0), col='#ffc43c', sub=1)        # peach on the label
    m.ico(0.04, loc=(0.06, -R - 0.012, 0.235), scl=(1.6, 0.3, 0.6), rot=(0, -0.5, 0), col='#4a8a2c', sub=1)
    for i, (x, y, rz) in enumerate(((-0.14, -0.08, 0.5), (0.14, -0.06, 2.3), (0.0, 0.14, 4.4))):   # peach halves, pit side up
        d = Vector((math.cos(rz), math.sin(rz), 0))
        m.ico(0.14, loc=(x, y, 0.355), scl=(1.15, 0.95, 0.62), rot=(0, 0, rz), col=['#ff9428', '#ffa834', '#ff8c24'][i], sub=1)
        m.ico(0.05, loc=(x, y, 0.437), scl=(1.3, 1, 0.35), rot=(0, 0, rz), col='#c8441c', sub=1)
    m.cyl(R - 0.008, 0.018, loc=(0.0, 0.4, 0.55), rot=(-1.2, 0, 0), col=TIN_L, seg=12)          # lid peeled back
    m.ring(R * 0.55, 0.012, loc=(0.0, 0.384, 0.556), rot=(pi / 2 - 1.2 + pi / 2, 0, 0), col=TIN_D, seg=10, sides=3)
    return done(m)

def sarsaparilla():
    m = Mesh('food_sarsaparilla', 15)
    G, GL = '#6a3010', '#9a501c'
    lathe(m, [(0, 0.015, G), (0.16, 0, G), (0.205, 0.04, GL), (0.19, 0.09, G), (0.2, 0.17, '#f4e4bc'), (0.208, 0.19, '#f4e4bc'), (0.208, 0.3, '#c42c1c'), (0.208, 0.38, '#f4e4bc'), (0.2, 0.47, G),
              (0.2, 0.57, GL), (0.15, 0.7, G), (0.078, 0.82, G), (0.07, 0.99, GL), (0.09, 1.0, G), (0.09, 1.04, G), (0.062, 1.045, '#d8b078'), (0.072, 1.12, '#e8c48c'), (0, 1.125, '#e8c48c')], seg=10)
    for i, z in enumerate((0.335,)):
        m.box((0.085, 0.02, 0.085), loc=(0, -0.21, z), rot=(0, pi / 4, 0), col='#ffd860')        # star on the label
        m.box((0.085, 0.022, 0.085), loc=(0, -0.21, z), col='#ffd860')
    m.tube([(-0.135, -0.14, 0.5), (-0.14, -0.145, 0.6), (-0.075, -0.075, 0.76)], [0.016, 0.02, 0.006], col='#f0b068', sides=4)   # glass glint
    m.tube([(-0.135, -0.135, 0.05), (-0.14, -0.14, 0.14)], [0.012, 0.012], col='#f0b068', sides=4)
    return done(m)

def tamales():
    m = Mesh('food_tamales', 16)
    HUSK, HUSK_D, MASA = '#e8d08c', '#c09c54', '#f8e0a4'
    plate(m, 0.55)
    def wrapped(x, y, z, rz):
        d = Vector((-math.sin(rz), math.cos(rz), 0)); p = Vector((x, y, z))
        m.tube([p - d * 0.34, p - d * 0.24, p - d * 0.12, p + d * 0.12, p + d * 0.22, p + d * 0.31], [0.075, 0.03, 0.105, 0.108, 0.085, 0.028], col=HUSK, sides=7, var=0.07)
        m.ring(0.04, 0.018, loc=p - d * 0.24, rot=(pi / 2, 0, rz), col='#8a6430', seg=7, sides=3)     # tie
        for k in (-1, 1): m.tube([p - d * 0.15 + Vector((k * 0.035, 0, 0.09)), p + d * 0.18 + Vector((k * 0.04, 0, 0.08))], [0.007, 0.007], col=HUSK_D, sides=3)
    wrapped(-0.2, -0.04, 0.15, 0.3); wrapped(0.02, -0.2, 0.15, 1.35)
    pts = oval(0.19, 0.36, 10, 0.08, 16, 0.14, 0.14, -0.7)
    slab(m, pts, 0.06, 0.035, HUSK_D, HUSK, bevel=0.0)
    d = Vector((math.sin(0.7), math.cos(0.7), 0)); p = Vector((0.14, 0.14, 0.16))
    m.tube([p - d * 0.23, p - d * 0.17, p + d * 0.16, p + d * 0.22], [0.035, 0.092, 0.092, 0.035], col=MASA, sides=7, var=0.04)
    m.tube([p - d * 0.15 + Vector((0, 0, 0.07)), p + Vector((0, 0, 0.09)), p + d * 0.15 + Vector((0, 0, 0.07))], [0.03, 0.055, 0.025], col='#b8301a', sides=5, var=0.08)  # red chile pork
    for k in (-0.1, 0.02, 0.11): m.ico(0.035, loc=p + d * k + Vector((0.02 if k else -0.02, 0, 0.125)), col='#e85828', sub=0)
    pepper(m, (-0.34, 0.16, 0.1), (-0.2, 0.27, 0.12), (-0.04, 0.33, 0.1), 0.048)
    steam(m, 0.1, 0.18, 0.3, 2, 0.34)
    return done(m)

def champurrado():
    m = Mesh('food_champurrado', 17)
    CLAY, CLAY_D = '#b45c2c', '#843a18'
    lathe(m, [(0, 0, CLAY_D), (0.19, 0, CLAY_D), (0.3, 0.13, CLAY), (0.325, 0.23, '#f0dcb0'), (0.322, 0.245, '#2c6a5a'), (0.305, 0.34, '#f0dcb0'), (0.29, 0.355, CLAY), (0.265, 0.43, CLAY),
              (0.31, 0.5, '#f0dcb0'), (0.29, 0.52, CLAY_D), (0.265, 0.5, '#5c2e18'), (0.262, 0.44, '#5c2e18'), (0, 0.455, '#6a361c')], seg=12)
    for i in range(10):                                                                     # painted blossoms round the band
        a = i * 2 * pi / 10
        m.ico(0.038, loc=(math.cos(a) * 0.318, math.sin(a) * 0.318, 0.292), scl=(0.3, 1, 1), rot=(0, 0, a), col='#f8b838' if i % 2 else '#f4ecd4', sub=1)
    m.ring(0.125, 0.038, loc=(0.3, 0, 0.31), rot=(pi / 2, 0, 0), col=CLAY, seg=10, sides=5, arc=pi * 1.5)
    m.ring(0.14, 0.022, loc=(0, 0, 0.455), col='#a06438', seg=12, sides=3)                    # froth
    for x, y in ((0.1, -0.08), (-0.12, -0.05), (0.06, 0.13)): m.ico(0.035, loc=(x, y, 0.458), scl=(1, 1, 0.5), col='#c48c5c', sub=1)
    m.tube([(-0.06, 0.04, 0.4), (-0.22, -0.02, 0.8)], 0.032, col='#9a5424', sides=6)          # cinnamon stick
    m.tube([(-0.068, 0.037, 0.42), (-0.228, -0.023, 0.815)], 0.012, col='#4a2410', sides=4)
    steam(m, 0.04, 0.02, 0.5, 2, 0.3)
    return done(m)

# ---------------- ingredients ----------------
def haunch(name, meat, fat, seed):
    m = Mesh(name, seed)
    m.tube([(-0.46, 0, 0.23), (-0.36, 0.01, 0.27), (-0.15, 0, 0.29), (0.08, 0, 0.25), (0.22, 0, 0.23)], [0.08, 0.24, 0.27, 0.16, 0.08], col=meat, sides=9, var=0.07)
    m.tube([(-0.4, -0.02, 0.4), (-0.24, -0.04, 0.53), (-0.04, -0.03, 0.5), (0.09, -0.01, 0.38)], [0.012, 0.05, 0.045, 0.012], col=fat, sides=6)
    m.tube([(-0.36, -0.2, 0.35), (-0.2, -0.26, 0.37), (-0.02, -0.21, 0.33)], [0.008, 0.026, 0.008], col=fat, sides=4)
    m.ring(0.085, 0.028, loc=(0.22, 0, 0.23), rot=(0, pi / 2, 0), col=fat, seg=8, sides=4)
    bone(m, (0.18, 0, 0.23), (0.56, 0, 0.24), 0.058)
    slab(m, oval(0.55, 0.36, 9, 0.12, seed, 0.02, 0.0), 0.0, 0.022, '#a89060', '#d0b47c', bevel=0.0)
    return done(m)

def flank():
    m = Mesh('ing_lobomeat', 21)
    slab(m, [(-0.52, -0.38), (0.46, -0.44), (0.54, 0.36), (-0.44, 0.44)], 0.0, 0.025, '#b09868', '#dcc48c', bevel=0.0)    # butcher paper
    out = oval(0.43, 0.29, 14, 0.13, 21, 0, 0, 0.15)
    slab(m, out, 0.025, 0.17, '#8a1c24', '#d04044', bevel=0.05, jit=0.008)
    m.tube([Vector((x * 1.01, y * 1.02, 0.14)) for x, y in out[2:8]], [0.02, 0.05, 0.062, 0.055, 0.045, 0.015], col=FAT, sides=5)
    for pts in (((-0.3, -0.04), (-0.16, 0.02), (-0.02, -0.06), (0.1, -0.03)), ((-0.1, 0.11), (0.05, 0.07), (0.2, 0.12)), ((0.04, -0.17), (0.18, -0.09), (0.3, -0.11))):
        m.tube([(x, y, 0.196) for x, y in pts], [0.006] + [0.017] * (len(pts) - 2) + [0.006], col='#f8d0c4', sides=4)     # marbling
    m.ico(0.055, loc=(0.22, 0.0, 0.195), scl=(1.2, 1, 0.45), col=BONE, sub=1)
    m.tube([(-0.5, -0.1, 0.035), (0.0, -0.4, 0.035), (0.5, -0.2, 0.035)], 0.012, col='#8a6a40', sides=4)                  # string
    return done(m)

def wing():
    m = Mesh('ing_buzzmeat', 22)
    SK, SK2 = '#eca690', '#dc9280'
    m.tube([(-0.44, -0.02, 0.14), (-0.3, 0.02, 0.15), (-0.05, 0.17, 0.15)], [0.09, 0.14, 0.085], col=SK, sides=8, var=0.06)
    m.tube([(-0.05, 0.17, 0.15), (0.1, 0.11, 0.14), (0.32, -0.06, 0.12)], [0.085, 0.095, 0.058], col=SK2, sides=7, var=0.06)
    m.tube([(0.32, -0.06, 0.12), (0.45, -0.14, 0.1), (0.56, -0.27, 0.08)], [0.06, 0.04, 0.012], col=SK, sides=5)
    m.ico(0.095, loc=(-0.05, 0.17, 0.15), col=SK, sub=1)
    bone(m, (-0.4, -0.02, 0.14), (-0.54, -0.06, 0.14), 0.033)
    for i in range(6):                                                                   # the black flight feathers still on
        t = i / 5; p = Vector((0.04 + t * 0.44, 0.05 - t * 0.27, 0.07))
        a = -1.9 + t * 0.7; d = Vector((math.cos(a), math.sin(a), 0)); L = 0.22 + i * 0.025
        m.tube([p, p + d * L * 0.55, p + d * L], [0.014, 0.045, 0.004], col='#2c2030' if i % 2 else '#4a3448', sides=4)
    for x, y, z in ((-0.28, 0.02, 0.29), (-0.14, 0.12, 0.26), (0.12, 0.09, 0.235)):
        nugget(m, 0.026, (x, y, z), '#b86458')                                # plucked pores
    return done(m)

def spiderleg_raw():
    m = Mesh('ing_spiderleg', 23)
    pts = [(-0.52, 0, 0.12), (-0.14, 0, 0.34), (0.2, 0, 0.35), (0.5, 0, 0.07)]
    rs = [0.11, 0.1, 0.075, 0.012]
    for i in range(3):
        a, b = Vector(pts[i]), Vector(pts[i + 1])
        m.tube([a, a.lerp(b, 0.3), b], [rs[i], rs[i] * 1.12, rs[i + 1]], col=['#5c2c4c', '#744062', '#4a2040'][i], sides=7, var=0.07)
        for k in (0.35, 0.62):                                                                # red hourglass banding
            p = a.lerp(b, k); d = b - a
            m.ring(rs[i] + (rs[i + 1] - rs[i]) * k + 0.008, 0.016, loc=p, rot=(0, math.atan2(d.x, d.z), 0), col='#c83420', seg=8, sides=3)
    for p, r in ((pts[1], 0.118), (pts[2], 0.095)): m.ico(r, loc=p, col='#e8802c', sub=1, var=0.08)
    m.ico(0.1, loc=pts[0], scl=(0.45, 1, 1), col='#f8e4d0', sub=1, jit=0.008)
    rng = random.Random(23)
    for i in range(14):                                                                        # bristles
        t = rng.random() * 0.9; s = 0 if t < 0.45 else 1; k = (t - s * 0.45) / 0.45
        p = Vector(pts[s]).lerp(Vector(pts[s + 1]), k)
        m.cone(0.017, 0.13, loc=(p.x, p.y + rng.uniform(-0.05, 0.05), p.z + 0.07), rot=(rng.uniform(-0.8, 0.8), rng.uniform(-0.7, 0.7), 0), col='#1c1018', seg=3)
    return done(m)

def ribs():
    m = Mesh('ing_houndrib', 24)
    EMB, HOT = '#ff8a1a', '#ffc640'
    slab(m, oval(0.48, 0.29, 12, 0.07, 24), 0.0, 0.07, '#3a0e0a', '#5a1610', bevel=0.02, jit=0.008)
    for i in range(5):
        x = -0.32 + i * 0.16
        a = Vector((x, -0.26, 0.09)); b = Vector((x + 0.015, 0.0, 0.17)); c = Vector((x + 0.02, 0.24, 0.12))
        m.tube([a, b, c], [0.055, 0.072, 0.055], col='#681c12' if i % 2 else '#7a2416', sides=6, var=0.08)
        bone(m, (x + 0.02, 0.22, 0.115), (x + 0.03, 0.4, 0.11), 0.027)
        if i < 4:
            m.tube([(x + 0.078, -0.2, 0.09), (x + 0.1, -0.05, 0.11), (x + 0.075, 0.1, 0.1), (x + 0.09, 0.2, 0.09)], [0.006, 0.022, 0.017, 0.005], col=EMB, sides=4)  # ember cracks
            nugget(m, 0.026, (x + 0.092, -0.05, 0.12), HOT)
    return done(m, keep=(EMB, HOT))

def crawler_tail():
    m = Mesh('ing_crawler', 25)
    pts = []
    for i in range(7):
        t = i / 6; a = t * 2.6
        pts.append((-0.42 + math.sin(a) * 0.45 + t * 0.15, 0, 0.13 + (1 - math.cos(a)) * 0.25))
    for i in range(6):
        a, b = Vector(pts[i]), Vector(pts[i + 1]); r = 0.125 - i * 0.012
        m.tube([a, a.lerp(b, 0.45), b], [r * 0.6, r * 1.08, r * 0.6], col='#c4b090' if i % 2 else '#a89474', sides=8, var=0.05)
        d = b - a
        m.ring(r * 0.92, 0.019, loc=a.lerp(b, 0.66), rot=(0, math.atan2(d.x, d.z), 0), col='#5a4432', seg=8, sides=3)
        m.cone(0.026, 0.1, loc=a.lerp(b, 0.45) + Vector((-math.sin(math.atan2(d.z, d.x)), 0, math.cos(math.atan2(d.z, d.x)))) * r * 0.9, rot=(0, -math.atan2(d.z, d.x), 0), col='#3a2418', seg=4)
    end = Vector(pts[-1])
    m.ico(0.105, loc=end, scl=(1.1, 0.95, 1.05), col='#d84a28', sub=1)                                  # venom bulb
    m.tube([end + Vector((-0.04, 0, 0.07)), end + Vector((-0.15, 0, 0.12)), end + Vector((-0.23, 0, 0.05))], [0.045, 0.026, 0.002], col='#2c1410', sides=5)  # stinger
    m.ico(0.03, loc=end + Vector((-0.23, -0.0, 0.01)), scl=(0.8, 0.8, 1.3), col='#b8ff58', sub=1)        # a drop of venom
    m.ico(0.11, loc=pts[0], scl=(0.45, 1, 1), col='#f4d8c4', sub=1, jit=0.008)
    return done(m, keep=('#b8ff58',))

def sack(name, body, band, top, spill, seed):
    m = Mesh(name, seed)
    lathe(m, [(0, 0, shade(body, 0.8)), (0.31, 0.0, body), (0.39, 0.09, body), (0.37, 0.24, band), (0.358, 0.4, body), (0.33, 0.5, body), (0.22, 0.64, body), (0.18, 0.69, body),
              (0.22, 0.73, body), (0.3, 0.83, shade(body, 1.18)), (0.25, 0.84, shade(body, 0.7)), (0.2, 0.78, top), (0, 0.8, top)], seg=9, jit=0.018, var=0.05)
    m.ring(0.19, 0.032, loc=(0, 0, 0.685), col='#7a5428', seg=9, sides=3)                         # tie
    for s in (-1, 1): m.tube([(0.02, -0.21, 0.69), (s * 0.09, -0.25, 0.62), (s * 0.11, -0.28, 0.5)], [0.022, 0.018, 0.012], col='#7a5428', sides=4)
    m.box((0.2, 0.03, 0.15), loc=(0, -0.37, 0.315), rot=(-0.06, 0, 0), col='#f0e0b4', bevel=0.012)   # stencilled tag
    m.ico(0.042, loc=(0, -0.39, 0.315), scl=(1.3, 0.4, 0.9) if name == 'ing_beansack' else (0.7, 0.4, 1.4), col=shade(spill, 0.75), sub=1)
    m.box((0.14, 0.025, 0.13), loc=(0.27, -0.21, 0.16), rot=(0, 0.2, 0.9), col=shade(body, 0.75))    # patch
    rng = random.Random(seed)
    for i in range(9):                                                                               # heap in the mouth
        a = i * 2.4; r = 0.18 * math.sqrt(i / 9)
        bean(m, (math.cos(a) * r, math.sin(a) * r, 0.815 + (0.18 - r) * 0.35), a, shade(spill, 1 - (i % 3) * 0.13), 0.048)
    for i in range(8):
        a = -2.3 + rng.random() * 1.5; r = 0.43 + rng.random() * 0.17
        bean(m, (math.cos(a) * r, math.sin(a) * r, 0.026 + (0.045 if i < 3 else 0)), rng.random() * 3, shade(spill, 1 - (i % 3) * 0.13), 0.04)
    return done(m)

def spices():
    m = Mesh('ing_spices', 26)
    R = 0.3
    lathe(m, [(0, 0, TIN_D), (R + 0.015, 0, TIN_L), (R + 0.015, 0.04, '#c03a1e'), (R, 0.07, '#c03a1e'), (R + 0.006, 0.12, '#f0c870'), (R + 0.006, 0.23, '#c03a1e'),
              (R, 0.31, TIN_L), (R + 0.02, 0.33, TIN_L), (R + 0.02, 0.37, TIN), (R - 0.03, 0.37, '#b0501c'), (R - 0.04, 0.34, '#d86420'), (0.14, 0.4, '#e87824'), (0, 0.44, '#e87824')], seg=14)
    pepper(m, (-0.07, -R - 0.025, 0.21), (0.02, -R - 0.045, 0.16), (0.09, -R - 0.02, 0.135), 0.035)
    m.cyl(R + 0.01, 0.05, loc=(0.02, 0.38, 0.03), rot=(-0.25, 0, 0), col=TIN_L, seg=12)                       # lid propped behind
    pepper(m, (0.36, -0.16, 0.06), (0.52, -0.22, 0.09), (0.62, -0.06, 0.05), 0.065)
    pepper(m, (-0.46, -0.3, 0.05), (-0.29, -0.42, 0.07), (-0.1, -0.44, 0.04), 0.052, '#e83818')
    for x, y, s in ((-0.44, -0.05, 1.0), (-0.52, 0.1, 0.8), (0.16, -0.44, 0.9)):                                # star anise
        for i in range(6):
            a = i * pi / 3
            nugget(m, 0.045 * s, (x + math.cos(a) * 0.045 * s, y + math.sin(a) * 0.045 * s, 0.025), '#8a4a20', (1.7, 0.6, 0.6), (0, 0, a))
    m.tube([(0.3, 0.12, 0.035), (0.56, 0.16, 0.035)], 0.035, col='#a05c28', sides=6)
    return done(m)

def coffeebeans():
    m = Mesh('ing_coffeebean', 27)
    CL = '#e4d0a4'
    lathe(m, [(0, 0, shade(CL, 0.8)), (0.25, 0, CL), (0.31, 0.1, CL), (0.28, 0.3, CL), (0.2, 0.44, CL), (0.23, 0.48, CL), (0.29, 0.57, '#f4e4bc'), (0.25, 0.58, shade(CL, 0.7)), (0.2, 0.52, '#3a1e10'), (0, 0.54, '#3a1e10')], seg=11, jit=0.016, var=0.05)
    m.ring(0.21, 0.028, loc=(0, 0, 0.45), col='#a83424', seg=11, sides=4)
    for s in (-1, 1): m.tube([(0.02, -0.22, 0.45), (s * 0.08, -0.29, 0.39), (s * 0.1, -0.32, 0.29)], [0.018, 0.018, 0.008], col='#a83424', sides=4)
    def cbean(p, a, c):
        nugget(m, 0.062, p, c, (1.35, 0.95, 0.7), (0, 0, a))
        nugget(m, 0.052, (p[0], p[1], p[2] + 0.033), '#b87840', (1.3, 0.14, 0.3), (0, 0, a))
    for i in range(9):
        a = i * 2.4; r = 0.17 * math.sqrt(i / 9)
        cbean((math.cos(a) * r, math.sin(a) * r, 0.555 + (0.17 - r) * 0.4), a, ['#5a2c14', '#3e1c0c', '#6a3818'][i % 3])
    rng = random.Random(27)
    for i in range(12):
        a = -rng.random() * pi; r = 0.36 + rng.random() * 0.2
        cbean((math.cos(a) * r, math.sin(a) * r * 0.75, 0.035), rng.random() * 3, ['#5a2c14', '#3e1c0c', '#6a3818'][i % 3])
    return done(m)

# ---------------- cooking props ----------------
def skillet():
    m = Mesh('prop_skillet', 31)
    IRON, IRON_L = '#3a3a44', '#70707c'
    lathe(m, [(0, 0, IRON), (0.33, 0, IRON), (0.36, 0.02, IRON), (0.425, 0.14, IRON_L), (0.44, 0.165, IRON_L), (0.39, 0.165, IRON), (0.34, 0.055, '#26262e'), (0, 0.05, '#2c2a30')], seg=12)
    m.ring(0.2, 0.008, loc=(0, 0, 0.055), col=IRON_L, seg=10, sides=3)
    m.tube([(0.41, 0, 0.125), (0.52, 0, 0.14), (0.82, 0, 0.165)], [0.04, 0.03, 0.045], col=IRON, sides=6)
    m.ring(0.05, 0.02, loc=(0.89, 0, 0.17), col=IRON, seg=6, sides=3)
    for k in range(3): m.ring(0.042, 0.009, loc=(0.62 + k * 0.045, 0, 0.152 + k * 0.004), rot=(0, pi / 2, 0), col='#a87444', seg=5, sides=3)   # rawhide grip
    return done(m, ao=0.4)

def stone(m, r, loc, col, rz):
    m.ico(r, loc=loc, scl=(1.2, 1.0, 0.72), rot=(0.1, -0.1, rz), col=col, sub=1, var=0.06, jit=r * 0.14)

def campfire():
    m = Mesh('prop_campfire', 32)
    lathe(m, [(0.62, 0.0, '#4a4038'), (0.45, 0.035, '#5c544e'), (0.2, 0.06, '#2c2420'), (0, 0.065, '#2c2420')], seg=12, jit=0.012)
    rng = random.Random(32)
    for i in range(9):
        a = i / 9 * 2 * pi + rng.random() * 0.15
        stone(m, 0.15 + rng.random() * 0.05, (math.cos(a) * 0.62, math.sin(a) * 0.62, 0.09), ['#8c8276', '#766a62', '#9a8a74'][i % 3], a + pi / 2)
    EMB, HOT, YEL = '#ff5a14', '#ff9420', '#ffd040'
    for i, a in enumerate((0.2, 1.25, 2.3, 3.3, 4.4, 5.4)):
        d = Vector((math.cos(a), math.sin(a), 0))
        p0 = d * 0.5 + Vector((0, 0, 0.07)); p1 = d * 0.24 + Vector((0, 0, 0.23)); p2 = d * 0.03 + Vector((0, 0, 0.44))
        m.tube([p0, p1], [0.072, 0.066], col='#7a4a26' if i % 2 else '#66391c', sides=5, var=0.06, cap=False)      # bark
        m.tube([p1, p1.lerp(p2, 0.55), p2], [0.066, 0.055, 0.035], col='#241814', sides=5, var=0.1)     # charred
        m.ring(0.064, 0.009, loc=p1, rot=(0, math.atan2(math.hypot(p2.x - p1.x, p2.y - p1.y), p2.z - p1.z), a + pi), col=EMB, seg=5, sides=3)
        nugget(m, 0.085, p0 + d * 0.0, '#dca060', (0.4, 1, 1), (0, 0, a))            # sawn end
        nugget(m, 0.03, p0 + d * 0.036, '#7a4a26', (0.35, 1, 1), (0, 0, a))
    for i in range(9):
        x, y = rng.uniform(-0.26, 0.26), rng.uniform(-0.26, 0.26)
        nugget(m, 0.058 + rng.random() * 0.035, (x, y, 0.08), [EMB, HOT, '#c82c0c', YEL][i % 4], rot=(i, i * 2, 0))
    return done(m, keep=(EMB, HOT, YEL, '#c82c0c'), ao=0.45)

def tripod():
    m = Mesh('prop_tripod', 33)
    top = Vector((0, 0, 1.19))
    IRON, IRON_L = '#34343c', '#6a6a74'
    for a in (0.3, 2.4, 4.5):
        d = Vector((math.cos(a), math.sin(a), 0))
        foot = d * 0.7; over = top + (top - foot).normalized() * 0.13
        m.tube([foot, foot.lerp(top, 0.5) + d * 0.012, over], [0.045, 0.038, 0.028], col='#8a5a30', sides=4, var=0.08)
    for k in range(3): m.ring(0.055, 0.015, loc=(0, 0, 1.15 + k * 0.028), col='#d8b878', seg=6, sides=3)    # lashing
    for k in range(3):
        m.ring(0.032, 0.008, loc=(0, 0, 1.12 - k * 0.048), rot=(pi / 2, 0, (k % 2) * pi / 2), col=IRON_L, seg=6, sides=3)   # chain
    lathe(m, [(0, 0.52, IRON), (0.15, 0.53, IRON), (0.27, 0.6, IRON), (0.3, 0.7, IRON_L), (0.29, 0.72, IRON), (0.26, 0.82, IRON), (0.29, 0.85, IRON_L), (0.29, 0.875, IRON_L), (0.25, 0.875, IRON), (0.245, 0.82, '#b45a24'), (0, 0.84, '#c86a2c')], seg=10)
    m.ring(0.28, 0.012, loc=(0, 0, 0.86), rot=(pi / 2, 0, 0), col=IRON_L, seg=8, sides=3, arc=pi)          # bail handle
    for x, y, c in ((0.08, -0.05, '#f0a030'), (-0.1, 0.03, '#f4e0a0'), (0.02, 0.11, '#6a3418'), (-0.03, -0.12, '#78a038')):
        m.box(0.07, loc=(x, y, 0.845), rot=(x * 9, y * 7, 1), col=c)
    spoon(m, (0.02, 0.0, 0.85), (0.3, -0.06, 1.06), WOOD_L)
    return done(m)

def wheel(m, x, y, z, R, s):
    '''a spoked wagon wheel in the YZ plane; s = which side it is on'''
    m.ring(R - 0.05, 0.052, loc=(x, y, z), rot=(0, pi / 2, 0), col='#8a5a30', seg=10, sides=3)
    m.ring(R + 0.012, 0.032, loc=(x, y, z), rot=(0, pi / 2, 0), col='#5a5c66', seg=10, sides=3)
    for k in range(6):
        a = k * pi / 3 + 0.2
        m.tube([(x, y, z), (x, y + math.cos(a) * (R - 0.08), z + math.sin(a) * (R - 0.08))], [0.038, 0.03], col='#c08448', sides=3, cap=False)
    m.cyl(0.11, 0.18, loc=(x - 0.09, y, z), rot=(0, pi / 2, 0), col='#6a3c1e', seg=6)
    nugget(m, 0.075, (x + s * 0.1, y, z), '#d8a840', (0.5, 1, 1))

def arch(m, y0, y1, rx, rz, z, seg, col, th=0.0):
    '''canvas: a half-ellipse roof from y0 to y1'''
    a = [m.bm.verts.new((math.cos(pi * i / seg) * rx, y0, z + math.sin(pi * i / seg) * rz)) for i in range(seg + 1)]
    b = [m.bm.verts.new((math.cos(pi * i / seg) * rx, y1, z + math.sin(pi * i / seg) * rz)) for i in range(seg + 1)]
    for i in range(seg):
        f = m.bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        for l in f.loops: l[m.col] = lin(col)

def chuckwagon():
    m = Mesh('prop_chuckwagon', 34)
    W, L = 1.5, 3.3
    CAN, CAN_D = '#f0e2bc', '#d4c090'
    IRON = '#4a4a54'
    # bed: planked sides, green paint faded on the rails
    for k, c in enumerate(('#8a5228', '#a0642e', '#925a2a')):
        m.box((W, L, 0.165), loc=(0, 0, 0.84 + k * 0.17), col=c, var=0.04)
    for z in (0.76, 1.3): m.box((W + 0.09, L + 0.07, 0.07), loc=(0, 0, z), col='#3c6a60')
    for s in (-1, 1):
        for y in (-1.45, -0.72, 0.0, 0.72, 1.45): m.box((0.07, 0.09, 0.56), loc=(s * (W / 2 + 0.02), y, 1.03), col='#5a3418')
        wheel(m, s * (W / 2 + 0.16), -1.15, 0.6, 0.55, s); wheel(m, s * (W / 2 + 0.16), 1.15, 0.6, 0.55, s)
    for y in (-1.15, 1.15): m.box((W + 0.25, 0.14, 0.14), loc=(0, y, 0.62), col='#4a2a14')
    # canvas, gathered at the bows
    ys = [-1.55, -1.1, -0.57, -0.1, 0.32, 0.72, 1.02]
    for k in range(len(ys) - 1):
        arch(m, ys[k], ys[k + 1], W / 2 + 0.05 + (0.035 if k % 2 == 0 else 0.0), 0.92 + (0.035 if k % 2 == 0 else 0.0), 1.34, 8, CAN if k % 2 == 0 else '#e6d4a8')
    for y in (-1.57, -0.57, 0.32, 1.04):
        m.ring(W / 2 + 0.08, 0.035, loc=(0, y, 1.34), rot=(pi / 2, 0, 0), scl=(1, 0.93 / (W / 2 + 0.05), 1), col='#a8743c', seg=8, sides=3, arc=pi)
    for y, c in ((-1.45, '#6a4a30'), (0.94, '#54382a')):                                                   # the dark mouths
        v = [m.bm.verts.new((math.cos(pi * i / 8) * (W / 2), y, 1.34 + math.sin(pi * i / 8) * 0.88)) for i in range(9)]
        f = m.bm.faces.new(v)
        for l in f.loops: l[m.col] = lin(c)
    m.box((0.035, 0.4, 0.32), loc=(W / 2 - 0.06, -0.45, 1.86), rot=(0, -0.55, 0), col='#c4a46c')          # canvas patches
    m.box((0.035, 0.3, 0.26), loc=(-W / 2 + 0.16, 0.22, 2.07), rot=(0, 0.85, 0), col='#b87850')
    # chuck box at the back: drawers, shelf, fold-down table
    y = L / 2 + 0.02
    m.box((W - 0.06, 0.46, 1.04), loc=(0, y + 0.02, 1.5), col='#b87838', bevel=0.03, var=0.03)
    m.box((W + 0.02, 0.56, 0.07), loc=(0, y + 0.02, 2.05), col='#6a3c1c')
    for cx in (-0.33, 0.33):
        for cz in (1.27, 1.52):
            m.box((0.58, 0.04, 0.2), loc=(cx, y + 0.265, cz), col='#d49450')
            nugget(m, 0.036, (cx, y + 0.3, cz), '#f0c850')
    m.box((W - 0.2, 0.03, 0.3), loc=(0, y + 0.256, 1.82), col='#4a2810')
    for i, c in enumerate(('#e0b060', '#b04028', '#ece0c0', '#6a8c44')):
        h = 0.17 + (i % 3) * 0.03
        m.cyl(0.075, h, loc=(-0.45 + i * 0.3, y + 0.29, 1.68), col=c, seg=6)
        m.cyl(0.055, 0.03, loc=(-0.45 + i * 0.3, y + 0.29, 1.68 + h), col='#c8a070', seg=5)
    m.box((W - 0.06, 0.62, 0.065), loc=(0, y + 0.57, 1.11), col='#8a5a30')                                 # table
    for s in (-1, 1): m.tube([(s * 0.62, y + 0.84, 1.08), (s * 0.62, y + 0.74, 0.02)], 0.035, col='#6a3c1c', sides=5)
    lathe(m, [(0, 0, '#3a68b0'), (0.11, 0, '#3a68b0'), (0.125, 0.06, '#3a68b0'), (0.09, 0.22, '#e8f0f8'), (0.095, 0.24, '#3a68b0'), (0.04, 0.29, '#22222a'), (0, 0.31, '#22222a')], seg=7, loc=(0.42, y + 0.6, 1.14))  # coffee pot
    m.tube([(0.31, y + 0.6, 1.22), (0.24, y + 0.6, 1.33)], [0.03, 0.018], col='#3a68b0', sides=5)
    lathe(m, [(0, 0, TIN_D), (0.12, 0, TIN), (0.15, 0.04, TIN_L), (0.11, 0.035, TIN), (0, 0.035, TIN)], seg=7, loc=(-0.38, y + 0.58, 1.14))
    m.ico(0.09, loc=(-0.02, y + 0.55, 1.2), scl=(1.4, 1, 0.8), col='#e8a84c', sub=1)                      # a loaf
    # seat box, jockey brake and tongue at the front
    m.box((W - 0.16, 0.34, 0.1), loc=(0, -L / 2 - 0.12, 1.3), col='#a8702e')
    m.box((W - 0.3, 0.05, 0.36), loc=(0, -L / 2 - 0.31, 1.13), rot=(-0.3, 0, 0), col='#6a3c1c')
    m.tube([(0, -L / 2, 0.66), (0, -L / 2 - 0.8, 0.45), (0, -L / 2 - 1.6, 0.14)], [0.07, 0.06, 0.055], col='#7a4a24', sides=6)
    m.tube([(-0.45, -L / 2 - 1.45, 0.19), (0.45, -L / 2 - 1.45, 0.19)], 0.045, col='#5a3418', sides=5)
    # water barrel, hooped
    bx, by = W / 2 + 0.29, 0.0
    lathe(m, [(0, 0, '#7a4a24'), (0.19, 0, IRON), (0.21, 0.06, '#a86c34'), (0.25, 0.2, IRON), (0.255, 0.25, '#b87838'), (0.255, 0.38, IRON), (0.248, 0.43, '#a86c34'), (0.21, 0.56, IRON), (0.19, 0.62, '#8a5428'), (0, 0.6, '#8a5428')], seg=9, loc=(bx, by, 0.86))
    m.box((0.3, 0.5, 0.05), loc=(W / 2 + 0.17, by, 0.84), col='#4a2a14')
    m.cyl(0.025, 0.1, loc=(bx + 0.24, by, 0.98), rot=(0, pi / 2, 0), col='#d8a840', seg=6)
    # rope coil, lantern and a longhorn skull over the box
    for k in range(2): m.ring(0.19 - k * 0.012, 0.032, loc=(-W / 2 - 0.085 - k * 0.022, -0.2, 1.1), rot=(0, pi / 2, 0), col='#e0bc74' if k % 2 else '#c89c54', seg=7, sides=3)
    lx, ly = -W / 2 - 0.06, L / 2 + 0.1
    m.cyl(0.085, 0.04, loc=(lx, ly, 1.5), col='#b08030', seg=8); m.cyl(0.066, 0.17, loc=(lx, ly, 1.54), col='#ffd45a', seg=8); m.cyl(0.1, 0.07, loc=(lx, ly, 1.71), col='#b08030', seg=8, r2=0.03)
    m.ring(0.06, 0.01, loc=(lx, ly, 1.8), rot=(pi / 2, 0, pi / 2), col=IRON, seg=6, sides=3)
    sy, sz = y + 0.3, 2.1
    m.ico(0.12, loc=(0, sy, sz), scl=(1.05, 0.55, 1.0), col=BONE, sub=1)
    m.tube([(0, sy + 0.01, sz - 0.06), (0, sy + 0.04, sz - 0.24)], [0.075, 0.035], col=BONE, sides=6)
    for s in (-1, 1):
        m.tube([(s * 0.09, sy, sz + 0.04), (s * 0.28, sy, sz + 0.04), (s * 0.44, sy, sz + 0.17)], [0.038, 0.026, 0.004], col='#e8d8b0', sides=5)
        m.ico(0.028, loc=(s * 0.05, sy + 0.07, sz + 0.0), col='#241a14', sub=0)
    return done(m, keep=('#ffd45a',), ao=0.5)

for f in (beans, jerky, cornbread, cowcoffee, drumstick, steak, stew, roast, pie, chili, skewer, hardtack, peaches, sarsaparilla, tamales, champurrado):
    f()
haunch('ing_coymeat', '#cc5248', '#f4d4c0', 20)
flank(); wing(); spiderleg_raw(); ribs(); crawler_tail()
sack('ing_beansack', BURLAP, '#8a5a32', '#b0542a', '#b8522a', 28)
sack('ing_cornmeal', '#efe2c0', '#e0b030', '#f2d050', '#f2cc40', 29)
spices(); coffeebeans()
skillet(); campfire(); tripod(); chuckwagon()

stats = {n: tris(o) for n, o in ASSETS.items()}
print('ASSETS', len(stats), 'total tris', sum(stats.values()))
for n, t in stats.items(): print('  %-22s %d' % (n, t))
json.dump(stats, open(os.path.join(OUT, 'food_stats.json'), 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'food.blend'))
kw = dict(filepath=os.path.join(OUT, 'food.glb'), export_format='GLB', use_selection=False, export_apply=True, export_normals=False, export_texcoords=False, export_yup=True)
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
print('wrote', OUT)
