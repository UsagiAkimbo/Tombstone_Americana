# Sundown Reach food, ingredients and cooking props, modelled in headless Blender.
# Every asset is one flat-shaded, vertex-coloured mesh, roughly 1 unit across, base on the ground, facing -Y.
# Output: food.blend, food.glb (one named mesh per asset), per-asset tri counts in food_stats.json.
import bpy, bmesh, math, sys, os, json, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import Mesh, vcol_material, tris, shade, mix
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/blend/out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('FoodVCol', 0.75)
coll = bpy.context.scene.collection
pi = math.pi
ASSETS = {}
def done(m):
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

# ---------------- cooked food ----------------
def beans():
    m = Mesh('food_beans', 2)
    m.cyl(0.30, 0.62, col=TIN, seg=12, var=0.05)
    m.cyl(0.305, 0.30, loc=(0, 0, 0.12), col='#a83a28', seg=12, cap=False)          # paper label
    m.cyl(0.31, 0.05, loc=(0, 0, 0.0), col=TIN_D, seg=12); m.cyl(0.31, 0.05, loc=(0, 0, 0.58), col=TIN_D, seg=12)
    m.cyl(0.27, 0.06, loc=(0, 0, 0.6), col=BEAN, seg=12, r2=0.22)                     # beans heaped in the can
    for i in range(9):
        a = i * 2.4; r = 0.06 + (i % 3) * 0.06
        m.sphere(0.045, loc=(math.cos(a) * r, math.sin(a) * r, 0.67), scl=(1.4, 0.8, 0.7), rot=(0, 0, a), col=BEAN if i % 2 else BEAN_D, seg=6, rings=4)
    m.box((0.05, 0.02, 0.55), loc=(0.08, 0.02, 0.85), rot=(0.25, 0.2, 0), col=TIN_L)   # spoon handle
    m.sphere(0.06, loc=(0.02, 0.0, 0.62), scl=(1, 1.3, 0.4), col=TIN_L, seg=8, rings=4)
    return done(m)

def jerky():
    m = Mesh('food_jerky', 3)
    for i, (x, rz) in enumerate(((-0.2, 0.18), (0.0, -0.06), (0.2, 0.12))):
        for k in range(4):
            y = -0.36 + k * 0.24
            m.box((0.17 - k * 0.01, 0.26, 0.05), loc=(x + math.sin(k * 1.3 + i) * 0.03, y, 0.05 + 0.035 * math.sin(k * 2 + i) + i * 0.02), rot=(0.18 * math.sin(k * 2.1 + i), 0.12 * math.cos(k + i), rz), col=['#8a3420', '#a24428', '#7a2c18'][i], var=0.1, jit=0.008)
    m.box((0.66, 0.07, 0.16), loc=(0, 0.02, 0.08), col='#e8d09a', var=0.05)                   # twine wrap
    return done(m)

def cornbread():
    m = Mesh('food_cornbread', 4)
    m.sector(0.5, 0.26, -0.45, 0.45, col=CRUST, col_cut='#f2cc62', seg=6)
    m.sector(0.5, 0.04, -0.45, 0.45, loc=(0, 0, 0.26), col=CRUST_D, col_cut='#c88a34', seg=6)  # top crust
    m.box((0.14, 0.12, 0.05), loc=(0.26, 0, 0.32), rot=(0, 0, 0.3), col='#fff0a0', bevel=0.01)  # pat of butter
    return done(m)

def cowcoffee():
    m = Mesh('food_cowcoffee', 5)
    m.cyl(0.28, 0.5, col='#3f66a0', seg=12, r2=0.32, var=0.04, cap=False)            # blue enamel cup
    m.cyl(0.28, 0.02, col='#2a4a7a', seg=12)
    m.ring(0.32, 0.025, loc=(0, 0, 0.5), col='#e8eef2', seg=12, sides=4)              # white rim
    m.cyl(0.31, 0.02, loc=(0, 0, 0.46), col='#4a2a16', seg=12)                         # coffee
    m.ring(0.13, 0.035, loc=(0.34, 0, 0.26), rot=(pi / 2, 0, 0), col='#3f66a0', seg=10, sides=4, arc=pi * 1.4)
    for i in range(14):                                                                 # enamel speckles
        a = i * 2.4; z = 0.08 + (i * 0.031) % 0.38
        m.box(0.03, loc=(math.cos(a) * 0.3, math.sin(a) * 0.3, z), col='#d8e4f0')
    return done(m)

def drumstick():
    m = Mesh('food_drumstick', 6)
    for k, (x, rz) in enumerate(((-0.14, 0.3), (0.16, -0.25))):
        m.ico(0.2, loc=(x, -0.1, 0.18), scl=(1, 1.5, 0.95), rot=(0, 0, rz), col=ROAST, sub=1, var=0.12, jit=0.015)
        bx, by = x + math.sin(-rz) * 0.42, 0.28
        m.cyl(0.045, 0.32, loc=(x + math.sin(-rz) * 0.18, 0.12, 0.15), rot=(-pi / 2, 0, rz), col=BONE, seg=6)
        m.sphere(0.06, loc=(bx, by + 0.05, 0.15), col=BONE, seg=6, rings=4); m.sphere(0.055, loc=(bx + 0.05, by + 0.03, 0.15), col=BONE, seg=6, rings=4)
        m.sphere(0.07, loc=(x - 0.05, -0.2, 0.33), scl=(1.5, 1, 0.4), col=ROAST_L, seg=6, rings=3)   # crispy skin highlight
    return done(m)

def steak():
    m = Mesh('food_steak', 7)
    m.cyl(0.5, 0.04, col=TIN, seg=14, r2=0.56); m.ring(0.54, 0.025, loc=(0, 0, 0.05), col=TIN_L, seg=14, sides=4)
    m.cyl(0.32, 0.1, loc=(0, 0, 0.05), scl=(1.25, 0.9, 1), col=ROAST, seg=9, jit=0.02, var=0.06)
    for i in range(4):                                                                   # grill marks
        m.box((0.05, 0.5, 0.012), loc=(-0.24 + i * 0.16, 0, 0.152), rot=(0, 0, 0.6), col=ROAST_D)
    m.ring(0.33, 0.035, loc=(0, 0, 0.11), scl=(1.25, 0.9, 1), col='#e8c8a0', seg=10, sides=3, arc=pi)   # fat rim
    for i in range(5): m.sphere(0.05, loc=(0.3 + i * 0.03, -0.25 + i * 0.05, 0.17), scl=(1.5, 0.7, 0.5), rot=(0, 0, 0.7), col='#7a9a5a', seg=5, rings=3)  # sage
    return done(m)

def bowl(m, col, fill, h=0.34, r=0.46):
    m.cyl(r * 0.55, h * 0.25, col=shade(col, 0.8), seg=12)
    m.cyl(r * 0.6, h * 0.75, loc=(0, 0, h * 0.25), col=col, seg=12, r2=r, var=0.05, cap=False)
    m.ring(r, 0.03, loc=(0, 0, h), col=shade(col, 1.2), seg=12, sides=4)
    m.cyl(r - 0.015, 0.02, loc=(0, 0, h - 0.035), col=fill, seg=12)

def stew():
    m = Mesh('food_stew', 8)
    bowl(m, WOOD, '#a8582a')
    rng = random.Random(8)
    for i in range(10):
        a = rng.random() * 2 * pi; r = rng.random() * 0.3
        c = ['#7a3a1e', '#e8892a', '#e8dca0', '#6a8a3a'][i % 4]
        m.box(0.08 + rng.random() * 0.03, loc=(math.cos(a) * r, math.sin(a) * r, 0.32), rot=(rng.random(), rng.random(), rng.random()), col=c)
    m.box((0.06, 0.6, 0.03), loc=(0.18, 0.12, 0.5), rot=(0.6, 0, 0.5), col=WOOD_L)    # wooden spoon
    m.sphere(0.08, loc=(0.06, -0.02, 0.32), scl=(1, 1.4, 0.4), rot=(0, 0, 0.5), col=WOOD_L, seg=6, rings=3)
    return done(m)

def roast():
    m = Mesh('food_roast', 9)
    m.box((1.0, 0.5, 0.06), loc=(0, 0, 0.03), col=WOOD, var=0.06, bevel=0.015)        # carving board
    pts = [(-0.42, 0, 0.16), (-0.05, 0.02, 0.2), (0.2, 0.04, 0.22), (0.42, 0.0, 0.18)]
    m.tube(pts[:2], [0.11, 0.1], col='#5a2e3a', sides=6, var=0.06)
    m.tube(pts[1:3], [0.09, 0.085], col='#6a3242', sides=6, var=0.06)
    m.tube(pts[2:], [0.08, 0.05], col='#5a2e3a', sides=6, var=0.06)
    m.sphere(0.11, loc=(-0.43, 0, 0.16), scl=(0.4, 1, 1), col='#f4ead8', seg=6, rings=4)   # cracked, white meat showing
    for p in pts[1:3]: m.ring(0.1, 0.02, loc=p, rot=(0, pi / 2, 0), col='#c87838', seg=6, sides=3)  # roasted joints
    return done(m)

def pie():
    m = Mesh('food_pie', 10)
    m.cyl(0.5, 0.06, col=TIN_D, seg=14, r2=0.54)
    m.sector(0.5, 0.18, 0.75, 2 * pi - 0.05, loc=(0, 0, 0.05), col=CRUST, col_cut='#6ac8e8', seg=12)  # slice missing, ghostbloom filling
    m.ring(0.49, 0.045, loc=(0, 0, 0.23), col=CRUST_D, seg=14, sides=4, arc=2 * pi - 0.8, rot=(0, 0, 0.75))
    for i in range(4):                                                                     # lattice
        o = -0.3 + i * 0.2
        m.box((0.05, 0.86, 0.025), loc=(o, 0, 0.245), col='#f0b858'); m.box((0.86, 0.05, 0.026), loc=(0, o, 0.25), col='#f0b858')
    # take the lattice off the missing slice by covering it with filling-coloured sliver? keep simple: slice sits beside
    m.sector(0.5, 0.18, -0.4, 0.4, loc=(0.42, -0.42, 0.0), col=CRUST, col_cut='#6ac8e8', seg=4)
    return done(m)

def chili():
    m = Mesh('food_chili', 11)
    bowl(m, '#9a4a2a', '#a8221a', h=0.32, r=0.44)
    rng = random.Random(11)
    for i in range(8):
        a = rng.random() * 2 * pi; r = rng.random() * 0.28
        m.sphere(0.045, loc=(math.cos(a) * r, math.sin(a) * r, 0.3), scl=(1.4, 0.8, 0.7), col='#5a1a10', seg=5, rings=3)
    m.tube([(-0.2, -0.05, 0.33), (0.0, 0.05, 0.38), (0.2, 0.0, 0.34)], [0.06, 0.055, 0.02], col='#d8281a', sides=5)  # red pepper
    m.cyl(0.02, 0.08, loc=(-0.23, -0.06, 0.32), rot=(0, -1.2, 0), col='#3a6a2a', seg=4)
    for i in range(6): m.box(0.035, loc=(math.cos(i) * 0.15, math.sin(i * 1.7) * 0.15, 0.315), col='#e8e0c0')   # onion bits
    return done(m)

def skewer():
    m = Mesh('food_skewer', 12)
    m.cyl(0.02, 1.1, loc=(-0.55, 0, 0.18), rot=(0, pi / 2, 0), col=WOOD_L, seg=5)
    for i in range(5):
        x = -0.36 + i * 0.18
        if i % 2 == 0: m.box((0.14, 0.15, 0.14), loc=(x, 0, 0.18), rot=(0.3 * i, 0.2, 0.4 * i), col='#d8b088', var=0.1, jit=0.01)  # pale crawler meat
        else: m.box((0.1, 0.13, 0.13), loc=(x, 0, 0.18), rot=(0.5, 0.3 * i, 0), col='#9ab85a', var=0.1)                        # wild onion
        m.box((0.04, 0.16, 0.02), loc=(x, 0, 0.255), col=ROAST_D)                                                                 # char
    return done(m)

def hardtack():
    m = Mesh('food_hardtack', 13)
    for i, (dx, dy, rz) in enumerate(((0, 0, 0), (0.04, -0.03, 0.2), (-0.03, 0.03, -0.15))):
        z = 0.06 + i * 0.13
        m.box((0.62, 0.62, 0.11), loc=(dx, dy, z), rot=(0, 0, rz), col=['#e0c890', '#d8be82', '#e8d2a0'][i], bevel=0.03, var=0.04)
    for a in range(3):
        for b in range(3):
            m.box(0.04, loc=(-0.18 + a * 0.18 - 0.03, -0.18 + b * 0.18 + 0.03, 0.4), col='#8a6a3a')
    return done(m)

def peaches():
    m = Mesh('food_peaches', 14)
    m.cyl(0.36, 0.36, col=TIN, seg=12); m.cyl(0.365, 0.2, loc=(0, 0, 0.08), col='#e8862a', seg=12, cap=False)
    m.cyl(0.33, 0.02, loc=(0, 0, 0.33), col='#f0b860', seg=12)                         # syrup
    for i, (x, y) in enumerate(((-0.12, -0.08), (0.12, -0.05), (0.0, 0.13))):
        m.sphere(0.13, loc=(x, y, 0.34), scl=(1, 1, 0.55), col='#f39a3a' if i != 1 else '#f0a848', seg=8, rings=4)
    m.cyl(0.35, 0.015, loc=(0.0, 0.36, 0.62), rot=(-1.25, 0, 0), col=TIN_L, seg=12)    # lid peeled back
    return done(m)

def sarsaparilla():
    m = Mesh('food_sarsaparilla', 15)
    m.cyl(0.2, 0.6, col='#5a2a10', seg=10, var=0.03)
    m.cyl(0.2, 0.18, loc=(0, 0, 0.6), col='#5a2a10', seg=10, r2=0.08)
    m.cyl(0.075, 0.24, loc=(0, 0, 0.78), col='#5a2a10', seg=8)
    m.cyl(0.065, 0.08, loc=(0, 0, 1.0), col='#c8a070', seg=8)                          # cork
    m.cyl(0.205, 0.26, loc=(0, 0, 0.18), col='#efe2c0', seg=10, cap=False)              # label
    m.cyl(0.207, 0.06, loc=(0, 0, 0.28), col='#b82a1e', seg=10, cap=False)
    m.box((0.03, 0.03, 0.4), loc=(-0.13, -0.13, 0.42), col='#c87a40')                    # glass glint
    return done(m)

def tamales():   # 0.25: Lupe Arrieta's red chile pork tamales on a tin plate, one unwrapped
    m = Mesh('food_tamales', 16)
    HUSK, HUSK_D, MASA = '#e2cc8e', '#b89a5a', '#f2dca2'
    m.cyl(0.46, 0.05, col=TIN, seg=14, r2=0.5)                                        # tin plate
    m.ring(0.47, 0.025, loc=(0, 0, 0.05), col=TIN_L, seg=14, sides=4)
    for i, (x, y, rz) in enumerate(((-0.16, -0.06, 0.25), (0.1, -0.14, -0.1))):        # two still wrapped
        m.box((0.2, 0.5, 0.15), loc=(x, y, 0.13), rot=(0, 0, rz), col=HUSK, bevel=0.05, var=0.06)
        m.box((0.12, 0.14, 0.06), loc=(x - math.sin(rz) * 0.3, y + math.cos(rz) * 0.3, 0.09), rot=(0, 0, rz), col=HUSK_D, var=0.05)   # folded tail of husk
        m.box((0.215, 0.03, 0.16), loc=(x, y, 0.13), rot=(0, 0, rz), col='#8a6a3a')    # tie strip
    # the open one: husk peeled back, masa and red chile showing
    m.box((0.34, 0.56, 0.04), loc=(0.14, 0.2, 0.08), rot=(0, 0, 0.6), col=HUSK, var=0.06)
    m.box((0.19, 0.42, 0.13), loc=(0.14, 0.2, 0.15), rot=(0, 0, 0.6), col=MASA, bevel=0.05, var=0.04)
    m.box((0.08, 0.38, 0.05), loc=(0.14, 0.2, 0.22), rot=(0, 0, 0.6), col='#a8341e', var=0.08)     # chile pork showing on top
    for k in range(4):                                                                   # steam puffs (pale, for the icon)
        m.sphere(0.05 + k * 0.01, loc=(0.12 + math.sin(k) * 0.04, 0.2, 0.32 + k * 0.12), col='#f4f0e8', seg=6, rings=4)
    return done(m)

def champurrado():   # 0.25: thick hot chocolate in a clay jarrito with a cinnamon stick
    m = Mesh('food_champurrado', 17)
    CLAY, CLAY_D = '#a8582e', '#7a3a1c'
    m.cyl(0.22, 0.12, col=CLAY_D, seg=12, r2=0.26)
    m.cyl(0.26, 0.36, loc=(0, 0, 0.12), col=CLAY, seg=12, r2=0.3, cap=False, var=0.04)
    m.ring(0.3, 0.025, loc=(0, 0, 0.48), col='#e8d8b8', seg=12, sides=4)               # pale painted rim
    m.cyl(0.29, 0.02, loc=(0, 0, 0.44), col='#5a2e1a', seg=12)                        # the chocolate
    for i in range(8):                                                                  # painted flowers round the belly
        a = i * pi / 4
        m.box(0.045, loc=(math.cos(a) * 0.285, math.sin(a) * 0.285, 0.3), col='#f0e4c8' if i % 2 else '#3a6a4a')
    m.ring(0.11, 0.03, loc=(0.32, 0, 0.28), rot=(pi / 2, 0, 0), col=CLAY, seg=10, sides=4, arc=pi * 1.3)
    m.cyl(0.025, 0.42, loc=(-0.06, 0.04, 0.38), rot=(0.4, 0.3, 0), col='#8a4a22', seg=6)   # cinnamon stick
    return done(m)

# ---------------- ingredients ----------------
def haunch(name, meat, fat, seed):
    m = Mesh(name, seed)
    m.ico(0.3, loc=(-0.08, 0, 0.26), scl=(1.4, 1.0, 0.85), col=meat, sub=1, var=0.1, jit=0.02)
    m.ico(0.18, loc=(-0.2, 0.05, 0.42), scl=(1.2, 0.8, 0.45), col=fat, sub=1, var=0.06)
    m.cyl(0.06, 0.42, loc=(0.18, 0, 0.24), rot=(0, pi / 2, 0), col=BONE, seg=6)
    m.sphere(0.08, loc=(0.62, -0.04, 0.24), col=BONE, seg=6, rings=4); m.sphere(0.075, loc=(0.6, 0.06, 0.25), col=BONE, seg=6, rings=4)
    return done(m)

def flank():
    m = Mesh('ing_lobomeat', 21)
    m.box((0.95, 0.75, 0.02), loc=(0, 0, 0.01), rot=(0, 0, 0.12), col='#d8c8a0', var=0.03)   # butcher paper
    m.cyl(0.36, 0.14, loc=(0, 0, 0.02), scl=(1.3, 0.85, 1), col=MEAT_R, seg=9, jit=0.025, var=0.08)
    m.ring(0.37, 0.05, loc=(0, 0, 0.1), scl=(1.3, 0.85, 1), col=FAT, seg=10, sides=3, arc=pi * 0.9, rot=(0, 0, 2.2))
    for i in range(6): m.box((0.12, 0.02, 0.01), loc=(-0.2 + i * 0.08, (i % 3 - 1) * 0.12, 0.165), rot=(0, 0, i), col='#f4c8c0')   # marbling
    return done(m)

def wing():
    m = Mesh('ing_buzzmeat', 22)
    m.tube([(-0.4, 0, 0.12), (-0.05, 0.1, 0.14)], [0.12, 0.1], col='#e8a898', sides=6, var=0.08)
    m.tube([(-0.05, 0.1, 0.14), (0.3, -0.05, 0.12)], [0.09, 0.07], col='#e0a090', sides=6, var=0.08)
    m.tube([(0.3, -0.05, 0.12), (0.5, -0.2, 0.1)], [0.06, 0.02], col='#d89888', sides=5)
    for i in range(4): m.box((0.22, 0.04, 0.02), loc=(0.4 + i * 0.04, -0.25 - i * 0.05, 0.09), rot=(0, 0, -0.6 - i * 0.2), col='#2a201c')  # feather stubs
    return done(m)

def spiderleg_raw():
    m = Mesh('ing_spiderleg', 23)
    pts = [(-0.48, 0, 0.1), (-0.1, 0, 0.3), (0.2, 0, 0.32), (0.45, 0, 0.08)]
    rs = [0.09, 0.08, 0.065, 0.02]
    for i in range(3): m.tube(pts[i:i + 2], rs[i:i + 2], col='#6a3a52' if i % 2 == 0 else '#7a4460', sides=6, var=0.08)
    for p in pts[1:3]: m.sphere(0.095, loc=p, col='#d8762a', seg=6, rings=4)
    m.sphere(0.09, loc=pts[0], scl=(0.4, 1, 1), col='#f0e0d0', seg=6, rings=4)
    rng = random.Random(23)
    for i in range(10):                                                                   # bristles
        t = rng.random(); a = pts[0]; b = pts[2]
        p = [a[k] + (b[k] - a[k]) * t for k in range(3)]
        m.cone(0.015, 0.12, loc=(p[0], p[1], p[2] + 0.05), rot=(rng.uniform(-0.6, 0.6), rng.uniform(-0.6, 0.6), 0), col='#1a1214', seg=3)
    return done(m)

def ribs():
    m = Mesh('ing_houndrib', 24)
    m.box((0.85, 0.5, 0.14), loc=(0, 0, 0.08), col='#5a1410', var=0.1, jit=0.02, bevel=0.03)
    for i in range(5):
        x = -0.32 + i * 0.16
        m.cyl(0.035, 0.18, loc=(x, 0.25, 0.1), rot=(-pi / 2, 0, 0), col=BONE, seg=5)
        m.box((0.03, 0.42, 0.012), loc=(x + 0.06, 0, 0.152), col='#ff7a1a')               # ember cracks: the meat still glows
    return done(m)

def crawler_tail():
    m = Mesh('ing_crawler', 25)
    pts = []
    for i in range(7):
        t = i / 6; a = t * 2.6
        pts.append((-0.42 + math.sin(a) * 0.45 + t * 0.15, 0, 0.12 + (1 - math.cos(a)) * 0.24))
    for i in range(6):
        p = [(pts[i][k] + pts[i + 1][k]) / 2 for k in range(3)]
        d = Vector(pts[i + 1]) - Vector(pts[i]); ang = math.atan2(d.z, d.x)
        m.box((0.17 - i * 0.012, 0.2 - i * 0.018, 0.13 - i * 0.01), loc=p, rot=(0, -ang, 0), col='#b8a890' if i % 2 else '#9a8a72', bevel=0.02, var=0.05)
        m.box((0.05, 0.21 - i * 0.018, 0.02), loc=(p[0], p[1], p[2] + 0.07 - i * 0.004), rot=(0, -ang, 0), col='#5a4a3a')
    m.cone(0.06, 0.26, loc=pts[-1], rot=(0, 2.3, 0), col='#3a1e18', seg=5)              # stinger
    m.sphere(0.07, loc=pts[-1], col='#c8402a', seg=6, rings=4)                            # venom gland
    return done(m)

def sack(name, body, band, top, spill, seed):
    m = Mesh(name, seed)
    m.cyl(0.34, 0.55, col=body, seg=10, r2=0.3, jit=0.03, var=0.06)
    m.cyl(0.3, 0.16, loc=(0, 0, 0.55), col=body, seg=10, r2=0.18, jit=0.02)
    m.ring(0.19, 0.03, loc=(0, 0, 0.66), col='#6a4a2a', seg=10, sides=3)                  # tie
    m.cyl(0.2, 0.12, loc=(0, 0, 0.67), col=body, seg=10, r2=0.26, jit=0.02)               # open mouth
    m.cyl(0.22, 0.03, loc=(0, 0, 0.77), col=top, seg=10)
    if band: m.cyl(0.345, 0.1, loc=(0, 0, 0.22), col=band, seg=10, cap=False)
    for i in range(6):
        a = 0.4 + i * 0.35
        m.sphere(0.04, loc=(math.cos(a) * 0.45, -math.sin(a) * 0.2 - 0.25, 0.03), scl=(1.3, 0.8, 0.6), col=spill, seg=5, rings=3)
    return done(m)

def spices():
    m = Mesh('ing_spices', 26)
    m.cyl(0.32, 0.3, col='#b83a22', seg=12); m.cyl(0.335, 0.08, loc=(0, 0, 0.3), col=TIN_L, seg=12)
    m.cyl(0.325, 0.12, loc=(0, 0, 0.1), col='#e8c070', seg=12, cap=False)
    for i in range(3):
        a = i * 2.1
        m.tube([(0.45 * math.cos(a) * 0.9, 0.45 * math.sin(a) - 0.1, 0.05), (0.45 * math.cos(a) * 0.9 + 0.12, 0.45 * math.sin(a) - 0.16, 0.06)], [0.05, 0.01], col='#d82a1a', sides=5)
    return done(m)

def coffeebeans():
    m = Mesh('ing_coffeebean', 27)
    m.cyl(0.26, 0.4, col='#e8dcc0', seg=9, r2=0.22, jit=0.02, var=0.05)                  # cloth pouch
    m.ring(0.2, 0.025, loc=(0, 0, 0.42), col='#8a3a2a', seg=9, sides=3)
    m.cyl(0.2, 0.1, loc=(0, 0, 0.42), col='#e8dcc0', seg=9, r2=0.24)
    m.cyl(0.21, 0.03, loc=(0, 0, 0.52), col='#3a1e10', seg=9)
    rng = random.Random(27)
    for i in range(12):
        a = rng.random() * pi; r = 0.3 + rng.random() * 0.25
        m.sphere(0.045, loc=(math.cos(a) * r, -math.sin(a) * r * 0.6, 0.03), scl=(1.3, 0.9, 0.7), rot=(0, 0, rng.random() * 3), col='#4a2414' if i % 2 else '#3a1a0e', seg=5, rings=3)
    return done(m)

# ---------------- cooking props ----------------
def skillet():
    m = Mesh('prop_skillet', 31)
    m.cyl(0.36, 0.04, col='#2a2a2c', seg=14); m.cyl(0.36, 0.11, loc=(0, 0, 0.04), col='#38383c', seg=14, r2=0.42, cap=False)
    m.ring(0.42, 0.02, loc=(0, 0, 0.15), col='#4a4a50', seg=14, sides=4)
    m.box((0.5, 0.07, 0.05), loc=(0.66, 0, 0.13), rot=(0, -0.15, 0), col='#2a2a2c')
    m.ring(0.04, 0.015, loc=(0.9, 0, 0.17), rot=(0, pi / 2 - 0.15, 0), col='#2a2a2c', seg=6, sides=3)
    return done(m)

def campfire():
    m = Mesh('prop_campfire', 32)
    m.cyl(0.55, 0.03, col='#2a2420', seg=12)                                                 # ash bed
    rng = random.Random(32)
    for i in range(9):
        a = i / 9 * 2 * pi
        m.ico(0.16 + rng.random() * 0.05, loc=(math.cos(a) * 0.62, math.sin(a) * 0.62, 0.08), scl=(1.2, 1, 0.75), col=mix('#7a746c', '#5a544e', rng.random()), sub=1, var=0.08, jit=0.02)
    for i, a in enumerate((0.0, 1.05, 2.1, 3.15, 4.2, 5.25)):
        d = Vector((math.cos(a), math.sin(a), 0))
        m.tube([(d.x * 0.45, d.y * 0.45, 0.04), (d.x * 0.05, d.y * 0.05, 0.42)], [0.065, 0.05], col=WOOD_D if i % 2 else '#4a2c16', sides=5)
        m.cyl(0.066, 0.01, loc=(d.x * 0.45, d.y * 0.45, 0.04), rot=(0, math.radians(-50), a), col=WOOD_L, seg=5)
    for i in range(5): m.ico(0.06, loc=(rng.uniform(-0.2, 0.2), rng.uniform(-0.2, 0.2), 0.05), col='#ff5a1a', sub=0)  # coals
    return done(m)

def tripod():
    m = Mesh('prop_tripod', 33)
    top = Vector((0, 0, 1.25))
    for a in (0.3, 2.4, 4.5):
        m.tube([(math.cos(a) * 0.7, math.sin(a) * 0.7, 0.0), tuple(top)], [0.04, 0.03], col=WOOD, sides=5)
    m.cyl(0.006, 0.4, loc=(0, 0, 0.85), col='#2a2a2a', seg=3)                               # chain
    m.cyl(0.24, 0.3, loc=(0, 0, 0.55), col='#2a2a2c', seg=10, r2=0.28); m.ring(0.28, 0.02, loc=(0, 0, 0.85), col='#3a3a40', seg=10, sides=3)
    m.cyl(0.26, 0.02, loc=(0, 0, 0.8), col='#a8582a', seg=10)                               # stew inside
    m.ring(0.27, 0.01, loc=(0, 0, 0.95), rot=(pi / 2, 0, 0), col='#2a2a2a', seg=8, sides=3, arc=pi)   # bail handle
    return done(m)

def chuckwagon():
    m = Mesh('prop_chuckwagon', 34)
    W, L, H = 1.5, 3.4, 0.7
    m.box((W, L, 0.5), loc=(0, 0, 1.0), col=WOOD, var=0.05)                                 # bed
    m.box((W + 0.06, L + 0.04, 0.06), loc=(0, 0, 1.27), col=WOOD_D)
    for s in (-1, 1):
        for y in (-1.15, 1.15):
            m.cyl(0.55, 0.12, loc=(s * (W / 2 + 0.08), y, 0.58), rot=(0, pi / 2, 0), col='#5a3a1e', seg=12, cap=True)
            m.cyl(0.6, 0.06, loc=(s * (W / 2 + 0.11), y, 0.58), rot=(0, pi / 2, 0), col='#3a3a3e', seg=12, cap=False)   # iron tyre
            m.cyl(0.12, 0.2, loc=(s * (W / 2 + 0.05), y, 0.58), rot=(0, pi / 2, 0), col='#3a2a1a', seg=8)
        for k in range(5):                                                                    # canvas bows
            y = -1.3 + k * 0.65
            m.ring(W / 2 + 0.04, 0.03, loc=(0, y, 1.3), rot=(pi / 2, 0, 0), col=WOOD_D, seg=10, sides=3, arc=pi)
    # canvas top: half cylinder made from a sector turned on its side
    m.sector(W / 2 + 0.06, L - 0.3, 0, pi, loc=(0, (L - 0.3) / 2, 1.3), rot=(pi / 2, 0, 0), col='#ece2c8', col_cut='#d8ccb0', seg=10)
    m.box((W - 0.1, 0.5, 0.9), loc=(0, L / 2 + 0.2, 1.45), col=WOOD_L, var=0.04)            # chuck box at the back
    m.box((W - 0.1, 0.04, 0.7), loc=(0, L / 2 + 0.72, 1.12), rot=(1.2, 0, 0), col=WOOD_D)  # its fold-down table
    for i, c in enumerate(('#c8a060', '#8a3a2a', '#e8dcc0', '#5a7a3a')):
        m.cyl(0.07, 0.18, loc=(-0.45 + i * 0.3, L / 2 + 0.38, 1.5), col=c, seg=6)          # jars on the shelf
    m.box((0.1, 1.6, 0.08), loc=(0, -L / 2 - 0.8, 0.7), rot=(0.15, 0, 0), col=WOOD_D)      # tongue
    m.cyl(0.12, 0.5, loc=(W / 2 + 0.05, -0.6, 1.0), col='#6a6a70', seg=8)                   # water barrel on the side
    return done(m)

for f in (beans, jerky, cornbread, cowcoffee, drumstick, steak, stew, roast, pie, chili, skewer, hardtack, peaches, sarsaparilla, tamales, champurrado):
    f()
haunch('ing_coymeat', '#c85a50', '#f0d0c0', 20)
flank(); wing(); spiderleg_raw(); ribs(); crawler_tail()
sack('ing_beansack', BURLAP, '#8a5a32', '#b0542a', BEAN, 28)
sack('ing_cornmeal', '#efe2c0', '#e0b030', '#f2d050', '#f2d050', 29)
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
