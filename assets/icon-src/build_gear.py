# Sundown Reach item models for icons: hats, coats, legwear, gloves, boots, trinkets, all class weapons, junk,
# crafting materials, tonics, saddlebags, coins, horses, and a few props for ability icons. Low-poly, vertex
# coloured, rendered by render_set.py and painted over by paint_icons.py. Each mesh can carry yaw/pitch/pad hints.
import bpy, math, sys, os, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import Mesh, vcol_material, tris, shade, mix
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/blend/out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('GearVCol', 0.7)
coll = bpy.context.scene.collection
pi = math.pi
A = {}
def done(m, yaw=-35, pitch=28, pad=1.08, tilt=0.0):
    ob = m.finish(coll, MAT); ob['yaw'] = yaw; ob['pitch'] = pitch; ob['pad'] = pad; ob['tilt'] = tilt; A[m.name] = ob; return ob

LEATH, LEATH_D, LEATH_L = '#7a4a26', '#4e2c14', '#a8703c'
FELT, FELT_D = '#5a4430', '#3a2a1c'
IRON, IRON_D, IRON_L = '#8a8e96', '#5a5e66', '#c4c8d0'
BRASS, BRASS_D = '#c8a040', '#8a6a20'
WOOD, WOOD_D, WOOD_L = '#8a5a32', '#5e3a1e', '#b07a48'
CLOTH = '#e8dcc0'

# ---------------- hats ----------------
def hat(name, crown_h, crown_r, brim_r, col, band, dent=0.0, curl=0.0, top_r=None, seed=1):
    m = Mesh(name, seed)
    # brim: a flat ring, optionally curled up at the sides
    segs = 16
    for i in range(segs):
        a0, a1 = 2 * pi * i / segs, 2 * pi * (i + 1) / segs
        for (a, b) in ((a0, a1),):
            pass
    m.cyl(brim_r, 0.05, col=shade(col, 0.9), seg=segs, var=0.04)
    if curl:
        for s in (-1, 1):
            m.cyl(brim_r * 0.55, 0.05, loc=(s * brim_r * 0.72, 0, 0.05), rot=(0, s * -0.6, 0), scl=(0.6, 1.4, 1), col=shade(col, 0.9), seg=10)
    m.cyl(crown_r, crown_h, loc=(0, 0, 0.05), col=col, seg=segs, r2=top_r if top_r is not None else crown_r * 0.92, var=0.05)
    if dent: m.box((crown_r * 0.25, crown_r * 1.5, 0.08), loc=(0, 0, 0.05 + crown_h - 0.02), col=shade(col, 0.75))   # crease
    m.cyl(crown_r * 1.02, 0.08, loc=(0, 0, 0.08), col=band, seg=segs, cap=False)
    return m

def hats():
    m = hat('gear_stetson', 0.42, 0.34, 0.75, '#b08a58', '#4a2a18', dent=1, curl=1, seed=2); done(m, pitch=22)
    m = hat('gear_slouch', 0.36, 0.33, 0.68, FELT, '#2a1c12', seed=3)
    m.cyl(0.6, 0.04, loc=(0, -0.25, -0.04), rot=(0.35, 0, 0), scl=(1, 0.6, 1), col=shade(FELT, 0.85), seg=12); done(m, pitch=22)
    m = Mesh('gear_bowler', 4)
    m.cyl(0.6, 0.04, col='#2a2420', seg=16); m.sphere(0.36, loc=(0, 0, 0.12), scl=(1, 1, 1.05), col='#3a322c', seg=14, rings=8)
    m.cyl(0.37, 0.07, loc=(0, 0, 0.05), col='#6a1a1a', seg=16, cap=False); done(m, pitch=22)
    m = Mesh('gear_ironbrim', 5)                                                     # iron-brimmed hat with rivets
    m.cyl(0.72, 0.06, col=IRON_D, seg=14, var=0.05); m.cyl(0.36, 0.38, loc=(0, 0, 0.06), col=IRON, seg=14, r2=0.32, var=0.05)
    m.cyl(0.37, 0.08, loc=(0, 0, 0.08), col=LEATH_D, seg=14, cap=False)
    for i in range(10): a = i / 10 * 2 * pi; m.sphere(0.035, loc=(math.cos(a) * 0.62, math.sin(a) * 0.62, 0.07), col=BRASS, seg=4, rings=3)
    done(m, pitch=22)
    m = Mesh('gear_helm', 6)                                                         # miner's helm with lamp
    m.sphere(0.42, loc=(0, 0, 0.0), scl=(1, 1.1, 0.9), col='#b87a3a', seg=14, rings=7, var=0.04)
    m.cyl(0.5, 0.04, loc=(0, 0.06, 0.0), scl=(1, 1.15, 1), col='#8a5a2a', seg=14)
    m.box((0.06, 0.8, 0.05), loc=(0, 0, 0.36), col='#8a5a2a')
    m.cyl(0.12, 0.14, loc=(0, -0.42, 0.12), rot=(pi / 2, 0, 0), col=BRASS, seg=10); m.cyl(0.1, 0.02, loc=(0, -0.57, 0.12), rot=(pi / 2, 0, 0), col='#fff2b0', seg=10)
    for i in range(8): a = i / 8 * 2 * pi; m.sphere(0.03, loc=(math.cos(a) * 0.43, math.sin(a) * 0.48, 0.03), col=IRON_L, seg=4, rings=3)
    done(m, yaw=-25, pitch=18)

# ---------------- coats and legwear: built as flat-ish garments for clear icon silhouettes ----------------
def coat(name, col, length, open_front=True, lapel=None, buttons=BRASS, sleeves=True, plates=None, fur=None, seed=7):
    m = Mesh(name, seed)
    sh = 0.42
    for s in (-1, 1):
        m.box((0.36, 0.2, length), loc=(s * 0.19, 0, -length / 2), rot=(0, s * 0.06, 0), col=col, var=0.05, jit=0.01)        # coat panels
        if sleeves: m.box((0.18, 0.2, 0.62), loc=(s * 0.5, 0, -0.32), rot=(0, s * 0.45, 0), col=shade(col, 0.9), var=0.05)
        if sleeves: m.box((0.19, 0.21, 0.1), loc=(s * 0.63, 0, -0.6), rot=(0, s * 0.45, 0), col=shade(col, 0.7))
        if lapel: m.box((0.14, 0.04, 0.42), loc=(s * 0.08, -0.12, -0.2), rot=(0, s * -0.28, 0), col=lapel)
    m.box((0.82, 0.22, 0.12), loc=(0, 0, 0.02), col=shade(col, 0.85))                                                      # shoulders
    m.box((0.22, 0.24, 0.1), loc=(0, 0, 0.09), col=shade(col, 0.7))                                                        # collar
    if buttons:
        for i in range(4): m.sphere(0.025, loc=(0.03, -0.11, -0.25 - i * 0.14), col=buttons, seg=5, rings=3)
    if plates:
        for i in range(3): m.box((0.62 - i * 0.06, 0.04, 0.16), loc=(0, -0.13, -0.18 - i * 0.18), col=plates if i % 2 == 0 else shade(plates, 0.85), bevel=0.01)
    if fur: m.box((0.86, 0.26, 0.14), loc=(0, 0, 0.06), col=fur, var=0.15, jit=0.02)
    return m

def coats():
    done(coat('gear_duster', '#a07a50', 1.15, lapel='#7a5a38', seed=7), yaw=-20, pitch=8)
    m = Mesh('gear_vest', 8)
    for s in (-1, 1):
        m.box((0.28, 0.18, 0.62), loc=(s * 0.17, 0, -0.32), rot=(0, s * 0.05, 0), col='#6a2e2a', var=0.05)
        m.box((0.1, 0.19, 0.42), loc=(s * 0.09, -0.005, -0.12), rot=(0, s * -0.35, 0), col='#3a1614')              # V-neck lapel
        m.box((0.12, 0.17, 0.22), loc=(s * 0.27, 0, 0.0), col='#5a2622')                                            # shoulder strap
    m.box((0.16, 0.16, 0.5), loc=(0, 0.04, -0.15), col='#efe6d6')                                                     # shirt in the V
    for i in range(4): m.sphere(0.022, loc=(0.03, -0.1, -0.18 - i * 0.12), col=BRASS, seg=5, rings=3)
    m.cyl(0.01, 0.3, loc=(0.03, -0.1, -0.35), rot=(0, pi / 2 - 0.4, 0), col=BRASS, seg=3)       # watch chain
    done(m, yaw=-20, pitch=8)
    done(coat('gear_frock', '#2e2a3a', 1.0, lapel='#1a1822', buttons='#d8d8e0', seed=9), yaw=-20, pitch=8)
    done(coat('gear_platevest', '#6a5a48', 0.75, buttons=None, sleeves=False, plates=IRON, seed=10), yaw=-20, pitch=8)

def legs(name, col, flare=0.0, fringe=None, belt=LEATH_D, buckle=BRASS, seed=11):
    m = Mesh(name, seed)
    m.box((0.62, 0.22, 0.16), loc=(0, 0, 0), col=belt)
    m.box((0.12, 0.05, 0.1), loc=(0, -0.12, 0), col=buckle)
    for s in (-1, 1):
        m.box((0.28, 0.22, 0.95), loc=(s * 0.16, 0, -0.55), rot=(0, s * 0.05, 0), col=col, var=0.05, jit=0.008)
        if flare: m.box((0.32 + flare, 0.24, 0.3), loc=(s * (0.18 + flare / 3), 0, -0.9), rot=(0, s * 0.1, 0), col=shade(col, 0.9))
        if fringe:
            for k in range(6): m.box((0.05, 0.03, 0.16), loc=(s * (0.33 + flare / 2), -0.05, -0.25 - k * 0.12), rot=(0, s * 0.3, 0), col=fringe)
    return m

def legwear():
    done(legs('gear_chaps', '#8a5a32', 0.05, fringe='#c08a50', seed=11), yaw=-15, pitch=6)
    done(legs('gear_trousers', '#4a4a5a', seed=12), yaw=-15, pitch=6)
    done(legs('gear_breeches', '#a88a60', 0.12, belt='#3a2a1a', seed=13), yaw=-15, pitch=6)

def glove(m, x, col, cuff, gaunt=False, rz=0.0, wrap=False):
    m.box((0.32, 0.14, 0.34), loc=(x, 0, 0.17), rot=(0, rz, 0), col=col, var=0.05, bevel=0.02)                   # palm
    for i in range(4): m.box((0.065, 0.11, 0.2), loc=(x - 0.11 + i * 0.075, 0, 0.42 + (0.02 if i in (1, 2) else 0)), rot=(0, rz, 0), col=col, var=0.06)
    m.box((0.07, 0.11, 0.16), loc=(x + 0.2, 0, 0.26), rot=(0, rz - 0.7, 0), col=col)                              # thumb
    if wrap:
        for i in range(5): m.box((0.34, 0.16, 0.035), loc=(x, 0, 0.05 + i * 0.08), rot=(0, rz + (0.12 if i % 2 else -0.12), 0), col=CLOTH)
    else:
        m.cyl(0.21 if gaunt else 0.18, 0.28 if gaunt else 0.14, loc=(x, 0, -0.22 if gaunt else -0.12), col=cuff, seg=8, r2=0.17, var=0.05)
    if gaunt:
        for i in range(4): m.box((0.33, 0.15, 0.04), loc=(x, -0.01, 0.08 + i * 0.07), col=IRON if i % 2 else IRON_L)

def gloves():
    m = Mesh('gear_gloves', 14); glove(m, -0.22, LEATH, LEATH_D, rz=0.1); glove(m, 0.22, LEATH_L, LEATH, rz=-0.1); done(m, yaw=0, pitch=12)
    m = Mesh('gear_gauntlets', 15); glove(m, -0.22, IRON_D, IRON, gaunt=True, rz=0.1); glove(m, 0.22, IRON_D, IRON, gaunt=True, rz=-0.1); done(m, yaw=0, pitch=12)
    m = Mesh('gear_wraps', 16); glove(m, -0.2, '#c8a080', CLOTH, rz=0.1, wrap=True); glove(m, 0.2, '#c8a080', CLOTH, rz=-0.1, wrap=True); done(m, yaw=0, pitch=12)

def boot(m, x, col, sole='#2a1a10', spur=False, moc=False, rz=0.0):
    if moc:
        m.box((0.3, 0.6, 0.16), loc=(x, -0.05, 0.08), rot=(0, 0, rz), col=col, bevel=0.04, var=0.06)
        m.box((0.28, 0.25, 0.2), loc=(x, 0.18, 0.2), rot=(0, 0, rz), col=col)
        for i in range(5): m.box((0.04, 0.03, 0.12), loc=(x - 0.12 + i * 0.06, 0.32, 0.22), rot=(0, 0, rz), col='#e8d0a0')   # fringe
        for i in range(4): m.box(0.03, loc=(x - 0.06 + (i % 2) * 0.12, -0.12 - (i // 2) * 0.08, 0.17), col=['#c83a2a', '#3a7ab8'][i % 2])  # beads
        return
    m.box((0.28, 0.62, 0.08), loc=(x, -0.06, 0.04), rot=(0, 0, rz), col=sole)
    m.box((0.26, 0.5, 0.18), loc=(x, -0.08, 0.16), rot=(0, 0, rz), col=col, bevel=0.03, var=0.05)
    m.box((0.08, 0.14, 0.1), loc=(x, 0.18, 0.02), rot=(0, 0, rz), col=sole)                                                      # heel
    m.cyl(0.15, 0.6, loc=(x, 0.12, 0.18), rot=(0, 0, rz), col=col, seg=8, r2=0.17, var=0.05)
    m.cyl(0.175, 0.1, loc=(x, 0.12, 0.7), rot=(0, 0, rz), col=shade(col, 0.75), seg=8)
    if spur:
        m.ring(0.1, 0.015, loc=(x, 0.3, 0.12), rot=(pi / 2, 0, rz), col=IRON_L, seg=8, sides=3)
        m.cyl(0.07, 0.015, loc=(x, 0.38, 0.12), rot=(0, pi / 2, 0), col=IRON_L, seg=8)
        for i in range(6): a = i / 6 * 2 * pi; m.box((0.012, 0.012, 0.06), loc=(x + 0.005, 0.38 + math.cos(a) * 0.08, 0.12 + math.sin(a) * 0.08), rot=(a, 0, 0), col=IRON_L)

def boots():
    m = Mesh('gear_boots', 17); boot(m, -0.18, LEATH, rz=0.08); boot(m, 0.2, LEATH, rz=-0.05); done(m, yaw=-50, pitch=18)
    m = Mesh('gear_spurboots', 18); boot(m, -0.18, '#3a2418', spur=True, rz=0.08); boot(m, 0.2, '#3a2418', spur=True, rz=-0.05); done(m, yaw=-60, pitch=18)
    m = Mesh('gear_moccasins', 19); boot(m, -0.18, '#c8a070', moc=True, rz=0.1); boot(m, 0.18, '#c09868', moc=True, rz=-0.1); done(m, yaw=-35, pitch=35)

# ---------------- trinkets ----------------
def trinkets():
    m = Mesh('gear_charm', 20)                                                      # rabbit's-foot style charm on a cord
    m.ring(0.22, 0.012, loc=(0, 0, 0.62), rot=(pi / 2, 0, 0), col='#5a3a20', seg=10, sides=3)
    m.ico(0.12, loc=(0, 0, 0.25), scl=(0.8, 0.8, 1.5), col='#e8dcc8', sub=1, var=0.08, jit=0.01)
    m.cyl(0.07, 0.08, loc=(0, 0, 0.42), col=BRASS, seg=8)
    for i in range(3): m.box((0.04, 0.04, 0.1), loc=(-0.04 + i * 0.04, -0.06, 0.08), col='#d8c8b0')
    m.box((0.1, 0.02, 0.14), loc=(0.12, 0, 0.4), rot=(0, 0.4, 0), col='#3a7ab8'); m.box((0.08, 0.02, 0.12), loc=(-0.12, 0, 0.4), rot=(0, -0.4, 0), col='#c83a2a')  # feathers
    done(m, yaw=-15, pitch=10)
    m = Mesh('gear_locket', 21)
    m.cyl(0.26, 0.08, rot=(pi / 2, 0, 0), col=BRASS, seg=14, var=0.03); m.cyl(0.2, 0.09, rot=(pi / 2, 0, 0), col='#e8c860', seg=14)
    m.ring(0.06, 0.02, loc=(0, -0.0, 0.3), rot=(pi / 2, 0, 0), col=BRASS, seg=8, sides=3)
    for i in range(8): a = i * 0.45 - 1.6; m.sphere(0.022, loc=(math.cos(a) * 0.5, 0, 0.36 + math.sin(a) * 0.1 + 0.2), col=BRASS_D, seg=4, rings=3)
    m.box((0.12, 0.02, 0.12), loc=(0, -0.05, 0), rot=(0, pi / 4, 0), col='#c83a4a')                                   # heart inlay
    done(m, yaw=-10, pitch=6)
    m = Mesh('gear_pocketwatch', 22)
    m.cyl(0.32, 0.1, rot=(pi / 2, 0, 0), col=BRASS, seg=16); m.cyl(0.27, 0.11, loc=(0, -0.005, 0), rot=(pi / 2, 0, 0), col='#f2ecd8', seg=16)
    m.cyl(0.05, 0.1, loc=(0, 0, 0.32), col=BRASS_D, seg=8); m.ring(0.07, 0.02, loc=(0, 0, 0.46), rot=(pi / 2, 0, 0), col=BRASS, seg=8, sides=3)
    m.box((0.02, 0.02, 0.18), loc=(0.04, -0.11, 0.05), rot=(0, 0.6, 0), col='#1a1a1a'); m.box((0.02, 0.02, 0.12), loc=(-0.03, -0.11, 0.03), rot=(0, -1.0, 0), col='#1a1a1a')
    for i in range(12): a = i / 12 * 2 * pi; m.box((0.015, 0.02, 0.04), loc=(math.cos(a) * 0.22, -0.11, math.sin(a) * 0.22), rot=(0, -a, 0), col='#3a3a3a')
    for i in range(6): m.sphere(0.03, loc=(0.35 + i * 0.07, 0, 0.48 - i * 0.05), col=BRASS_D, seg=4, rings=3)
    done(m, yaw=-10, pitch=8)
    m = Mesh('gear_rosary', 23)
    for i in range(16): a = i / 16 * 2 * pi; m.sphere(0.04, loc=(math.cos(a) * 0.32, 0, 0.36 + math.sin(a) * 0.3), col='#6a3a2a', seg=6, rings=4)
    m.box((0.06, 0.04, 0.34), loc=(0, 0, -0.06), col='#d8d8e0'); m.box((0.22, 0.04, 0.06), loc=(0, 0, 0.02), col='#d8d8e0')
    done(m, yaw=-8, pitch=6)
    m = Mesh('gear_star', 24)                                                        # tin star badge
    pts = []
    for i in range(10):
        a = pi / 2 + i * pi / 5; r = 0.42 if i % 2 == 0 else 0.18
        pts.append((math.cos(a) * r, math.sin(a) * r))
    for i in range(5):
        a = pi / 2 + i * 2 * pi / 5
        m.box((0.16, 0.06, 0.3), loc=(math.cos(a) * 0.2, 0, math.sin(a) * 0.2), rot=(0, -(a - pi / 2), 0), col='#d0d4dc', bevel=0.01)
        m.sphere(0.05, loc=(math.cos(a) * 0.4, 0, math.sin(a) * 0.4), col='#e8ecf0', seg=6, rings=4)
    m.cyl(0.2, 0.08, rot=(pi / 2, 0, 0), loc=(0, 0.02, 0), col='#b8bcc4', seg=12); m.cyl(0.14, 0.09, rot=(pi / 2, 0, 0), loc=(0, 0.02, 0), col='#e0e4ea', seg=12)
    done(m, yaw=-12, pitch=5)
    m = Mesh('gear_vial', 25)
    m.cyl(0.16, 0.5, col='#bfe8ff', seg=10, var=0.03); m.cyl(0.14, 0.32, loc=(0, 0, 0.04), col='#f0e080', seg=10)     # dawnwater glowing gold
    m.cyl(0.07, 0.14, loc=(0, 0, 0.5), col='#bfe8ff', seg=8); m.cyl(0.08, 0.08, loc=(0, 0, 0.64), col=WOOD_L, seg=8)
    m.ring(0.17, 0.02, loc=(0, 0, 0.42), col=BRASS, seg=10, sides=3)
    done(m, yaw=-10, pitch=10)

# ---------------- weapons ----------------
def gun_long(name, barrels=2, stock=WOOD, metal=IRON_D, L=1.4, pump=False, short=False, seed=30):
    m = Mesh(name, seed)
    bl = L * (0.55 if short else 0.62)
    for i in range(barrels): m.cyl(0.045, bl, loc=(0.0, 0.05 * (i - (barrels - 1) / 2) * 2, 0.0), rot=(0, pi / 2, 0), col=metal, seg=8)
    m.box((0.3, 0.11 * barrels, 0.13), loc=(-0.12, 0, -0.02), col=IRON, var=0.04)                           # action
    m.box((0.5, 0.1, 0.16), loc=(-0.52, 0, -0.08), rot=(0, 0.25, 0), col=stock, var=0.05)                   # stock
    m.box((0.28, 0.1, 0.24), loc=(-0.82, 0, -0.16), rot=(0, 0.25, 0), col=shade(stock, 0.9))
    m.box((0.36, 0.09, 0.08), loc=(0.22, 0, -0.06), col=stock if not pump else WOOD_D)                      # fore-end
    m.ring(0.06, 0.012, loc=(-0.16, 0, -0.11), rot=(pi / 2, 0, 0), col=IRON_D, seg=8, sides=3, arc=pi)     # trigger guard
    return m

def pistol(name, barrel=0.5, grip=WOOD, metal='#4a4c52', ornate=None, seed=33):
    m = Mesh(name, seed)
    m.cyl(0.045, barrel, loc=(0.05, 0, 0.05), rot=(0, pi / 2, 0), col=metal, seg=8)
    m.cyl(0.1, 0.18, loc=(-0.06, 0, 0.0), rot=(0, pi / 2, 0), col=shade(metal, 1.25), seg=6)              # cylinder
    m.box((0.22, 0.08, 0.16), loc=(-0.2, 0, 0.0), col=metal)
    m.box((0.14, 0.09, 0.36), loc=(-0.33, 0, -0.18), rot=(0, -0.35, 0), col=grip, var=0.06, bevel=0.02)
    m.box((0.06, 0.04, 0.08), loc=(-0.28, 0, 0.1), rot=(0, 0.5, 0), col=metal)                              # hammer
    m.ring(0.05, 0.012, loc=(-0.16, 0, -0.1), rot=(pi / 2, 0, 0), col=metal, seg=8, sides=3, arc=pi)
    if ornate:
        for i in range(4): m.box((0.04, 0.092, 0.02), loc=(-0.29 - i * 0.03, 0, -0.08 - i * 0.07), rot=(0, -0.35, 0), col=ornate)
    return m

def lantern(name, glass='#fff0b0', frame=BRASS, wide=False, seed=40):
    m = Mesh(name, seed)
    r = 0.24 if wide else 0.2
    m.cyl(r + 0.04, 0.08, col=frame, seg=8); m.cyl(r, 0.42, loc=(0, 0, 0.08), col=glass, seg=8)
    for i in range(4): a = i / 4 * 2 * pi + pi / 4; m.box((0.025, 0.025, 0.42), loc=(math.cos(a) * (r + 0.01), math.sin(a) * (r + 0.01), 0.29), col=frame)
    m.cyl(r + 0.04, 0.12, loc=(0, 0, 0.5), col=frame, seg=8, r2=0.08); m.ring(0.12, 0.02, loc=(0, 0, 0.72), rot=(pi / 2, 0, 0), col=frame, seg=8, sides=3, arc=pi)
    m.cone(0.06, 0.14, loc=(0, 0, 0.16), col='#ffffff', seg=6)
    return m

def weapons():
    done(gun_long('wpn_scattergun', 2, seed=30), yaw=-6, pitch=8, pad=1.04, tilt=-0.6)
    done(gun_long('wpn_coachgun', 2, stock=WOOD_L, short=True, seed=31), yaw=-6, pitch=8, pad=1.04, tilt=-0.6)
    m = gun_long('wpn_breachgun', 1, stock='#4a3a2a', metal='#3a3a40', pump=True, seed=32)
    m.cyl(0.075, 0.5, loc=(0.0, 0, 0), rot=(0, pi / 2, 0), col=IRON, seg=8); m.box((0.1, 0.12, 0.1), loc=(0.62, 0, 0.0), col=BRASS)   # heavy breaching muzzle
    done(m, yaw=-6, pitch=8, pad=1.04, tilt=-0.6)
    done(pistol('wpn_revolver', seed=33), yaw=-6, pitch=8, tilt=-0.35)
    done(pistol('wpn_peacemaker', 0.42, grip='#e8e0d0', metal='#9aa0a8', ornate=BRASS, seed=34), yaw=-6, pitch=8, tilt=-0.35)
    done(pistol('wpn_longiron', 0.85, grip=WOOD_D, metal='#3a3c42', seed=35), yaw=-6, pitch=8, tilt=-0.35)
    done(lantern('wpn_lantern', seed=40), yaw=-30, pitch=15)
    m = Mesh('wpn_censer', 41)                                                       # censer on chains
    m.sphere(0.24, loc=(0, 0, 0.24), scl=(1, 1, 0.8), col=BRASS, seg=10, rings=6)
    for i in range(8): a = i / 8 * 2 * pi; m.box(0.04, loc=(math.cos(a) * 0.23, math.sin(a) * 0.23, 0.26), col='#ffcf60')
    m.cone(0.16, 0.18, loc=(0, 0, 0.38), col=BRASS_D, seg=8); m.sphere(0.04, loc=(0, 0, 0.58), col=BRASS, seg=6, rings=4)
    for a in (0, 2.1, 4.2): m.cyl(0.008, 0.62, loc=(math.cos(a) * 0.12, math.sin(a) * 0.12, 0.4), rot=(math.sin(a) * 0.15, -math.cos(a) * 0.15, 0), col=IRON_L, seg=3)
    m.ring(0.07, 0.015, loc=(0, 0, 1.04), rot=(pi / 2, 0, 0), col=IRON_L, seg=8, sides=3)
    done(m, yaw=-20, pitch=12)
    m = lantern('wpn_signallamp', glass='#ff6040', frame='#5a5a62', wide=True, seed=42)
    m.cyl(0.13, 0.08, loc=(0, -0.24, 0.29), rot=(pi / 2, 0, 0), col='#ffd0a0', seg=10)                       # lens
    m.box((0.05, 0.3, 0.05), loc=(0.27, 0, 0.29), col='#5a5a62'); done(m, yaw=-40, pitch=15)
    m = Mesh('wpn_hexdoll', 43)                                                      # burlap doll stitched with pins
    m.ico(0.18, loc=(0, 0, 0.62), col='#b8955a', sub=1, var=0.08); m.box((0.24, 0.14, 0.34), loc=(0, 0, 0.32), col='#a8854a', bevel=0.04)
    for s in (-1, 1): m.box((0.08, 0.08, 0.26), loc=(s * 0.18, 0, 0.36), rot=(0, s * 0.6, 0), col='#a8854a'); m.box((0.08, 0.08, 0.26), loc=(s * 0.07, 0, 0.06), col='#a8854a')
    for s in (-1, 1): m.box(0.05, loc=(s * 0.06, -0.17, 0.66), col='#1a1a1a')                                   # button eyes
    m.box((0.12, 0.02, 0.02), loc=(0, -0.18, 0.56), col='#3a1a1a')
    for p in ((0.1, -0.1, 0.4), (-0.12, -0.08, 0.3), (0.0, -0.1, 0.7)):
        m.cyl(0.008, 0.2, loc=p, rot=(1.2, 0.3, 0), col=IRON_L, seg=3); m.sphere(0.025, loc=(p[0], p[1] - 0.18, p[2] + 0.07), col='#c82a2a', seg=4, rings=3)
    m.ico(0.06, loc=(0, -0.13, 0.32), col='#9b6cd8', sub=0)                          # glowing heart charm
    done(m, yaw=-15, pitch=8)
    m = Mesh('wpn_bonefetish', 44)
    m.cyl(0.03, 0.9, col=BONE if False else '#e8dcc0', seg=6)
    m.sphere(0.13, loc=(0, 0, 0.96), scl=(1, 0.9, 1.1), col='#efe4cc', seg=8, rings=6)                         # small skull
    for s in (-1, 1): m.box(0.05, loc=(s * 0.05, -0.11, 0.98), col='#1a1414')
    for i in range(4): m.box((0.03, 0.18, 0.02), loc=(0, 0, 0.6 - i * 0.07), rot=(0, 0, i * 0.8), col='#c8302a' if i % 2 else '#2a2a2a')
    for s in (-1, 1): m.box((0.05, 0.02, 0.22), loc=(s * 0.1, 0, 0.75), rot=(0, s * 0.5, 0), col='#3a3a40')    # crow feathers
    done(m, yaw=-15, pitch=8, pad=1.04, tilt=0.55)
    m = Mesh('wpn_ravenstaff', 45)
    m.tube([(0, 0, 0), (0.02, 0, 0.4), (-0.02, 0, 0.8), (0.03, 0, 1.2)], 0.035, col=WOOD_D, sides=5)
    m.ico(0.1, loc=(0.03, 0, 1.3), scl=(1, 1.4, 0.8), col='#1e1a22', sub=1)                                      # raven
    m.cone(0.04, 0.12, loc=(0.03, -0.12, 1.32), rot=(pi / 2, 0, 0), col='#d8b040', seg=4)
    for s in (-1, 1): m.box((0.26, 0.12, 0.02), loc=(0.03 + s * 0.14, 0.04, 1.33), rot=(0, s * -0.35, 0), col='#2a2430')
    m.ico(0.05, loc=(0.06, -0.06, 1.38), col='#b070ff', sub=0)
    done(m, yaw=-20, pitch=8, pad=1.04, tilt=0.55)
    m = Mesh('wpn_bowie', 46)
    m.box((0.62, 0.025, 0.12), loc=(0.2, 0, 0.0), col=IRON_L)
    m.box((0.18, 0.026, 0.06), loc=(0.48, 0, 0.04), rot=(0, 0.6, 0), col=IRON_L)                                # clip point
    m.box((0.04, 0.16, 0.18), loc=(-0.12, 0, 0), col=BRASS)
    m.box((0.32, 0.08, 0.1), loc=(-0.3, 0, -0.01), col=WOOD_D, bevel=0.02)
    m.box((0.6, 0.012, 0.02), loc=(0.2, -0.014, 0.03), col='#ffffff')
    done(m, yaw=-6, pitch=8, tilt=-0.6)
    m = Mesh('wpn_tomahawk', 47)
    m.cyl(0.03, 0.9, rot=(0, 0, 0), col=WOOD, seg=6)
    m.box((0.3, 0.05, 0.16), loc=(0.14, 0, 0.82), col=IRON); m.box((0.06, 0.06, 0.26), loc=(0.29, 0, 0.82), col=IRON_L)   # blade
    m.cone(0.04, 0.14, loc=(-0.05, 0, 0.82), rot=(0, -pi / 2, 0), col=IRON, seg=4)
    for i in range(3): m.cyl(0.034, 0.03, loc=(0, 0, 0.15 + i * 0.05), col=['#c83a2a', '#e8d090', '#3a7ab8'][i], seg=6)
    m.box((0.02, 0.02, 0.18), loc=(0.02, -0.03, 0.06), rot=(0, 0.3, 0), col='#e8e0d0')
    done(m, yaw=-8, pitch=8, pad=1.04, tilt=0.6)
    m = Mesh('wpn_twinblades', 48)
    for th in (0.55, -0.55):
        R = lambda x, z: (x * math.cos(th) + z * math.sin(th), -x * math.sin(th) + z * math.cos(th))
        for (z, size, col) in ((0.36, (0.07, 0.025, 0.62), IRON_L), (0.04, (0.2, 0.06, 0.04), BRASS), (-0.1, (0.07, 0.07, 0.24), LEATH_D)):
            x2, z2 = R(0, z); m.box(size, loc=(x2, 0, z2), rot=(0, th, 0), col=col)
        x2, z2 = R(0.02, 0.4); m.box((0.012, 0.03, 0.5), loc=(x2, -0.014, z2), rot=(0, th, 0), col='#ffffff')
    done(m, yaw=-6, pitch=8)

# ---------------- junk ----------------
def junk():
    m = Mesh('junk_spur', 50); m.ring(0.3, 0.035, rot=(pi / 2, 0, 0), col=IRON, seg=12, sides=4, arc=pi * 1.2)
    m.cyl(0.15, 0.03, loc=(0.42, 0, -0.18), rot=(pi / 2, 0, 0), col=IRON_L, seg=8)
    for i in range(6): a = i / 6 * 2 * pi; m.box((0.02, 0.02, 0.1), loc=(0.42 + math.cos(a) * 0.15, 0, -0.18 + math.sin(a) * 0.15), rot=(0, -a, 0), col=IRON_L)
    done(m, yaw=-5, pitch=10)
    m = Mesh('junk_pelt', 51); m.box((0.9, 0.6, 0.04), col='#9b7a52', var=0.12, jit=0.03)
    for s in (-1, 1): m.box((0.18, 0.12, 0.04), loc=(s * 0.5, 0.25, 0), rot=(0, 0, s * 0.5), col='#8a6a42'); m.box((0.18, 0.12, 0.04), loc=(s * 0.5, -0.25, 0), rot=(0, 0, -s * 0.5), col='#8a6a42')
    m.box((0.5, 0.1, 0.04), loc=(-0.65, 0, 0), col='#7a5a3a'); done(m, yaw=-20, pitch=55)
    m = Mesh('junk_bone', 52); m.cyl(0.06, 0.8, loc=(-0.4, 0, 0), rot=(0, pi / 2, 0), col='#e8dcc0', seg=6)
    for x in (-0.42, 0.42):
        for y in (-0.07, 0.07): m.sphere(0.1, loc=(x, y, 0), col='#efe4cc', seg=6, rings=4)
    for i in range(3): m.box((0.05, 0.13, 0.02), loc=(-0.1 + i * 0.1, 0, 0.06), rot=(0, 0, 0.3), col='#a89070')   # tooth marks
    done(m, yaw=-15, pitch=35)
    m = Mesh('junk_cartridge', 53)
    for i in range(3):
        x = -0.2 + i * 0.2
        m.cyl(0.07, 0.42, loc=(x, 0, 0), col='#9a6a2a', seg=8, var=0.1); m.cone(0.07, 0.14, loc=(x, 0, 0.42), col='#7a7a7a', seg=8)
    done(m, yaw=-20, pitch=20)
    m = Mesh('junk_kerchief', 54); m.box((0.8, 0.8, 0.03), rot=(0, 0, pi / 4), col='#b42a1e', var=0.08, jit=0.02)
    for i in range(10): m.box(0.04, loc=(-0.3 + (i % 5) * 0.15, -0.15 + (i // 5) * 0.3, 0.02), col='#f0e0d0')
    m.box((0.12, 0.3, 0.04), loc=(0.48, 0.2, 0), rot=(0, 0, 0.9), col='#8a1a12'); done(m, yaw=-20, pitch=60)
    m = Mesh('junk_ring', 55); m.ring(0.26, 0.06, rot=(pi / 2, 0, 0), col='#8a7a50', seg=14, sides=5); m.ico(0.1, loc=(0, 0, 0.3), col='#5a7a5a', sub=1); done(m, yaw=-15, pitch=12)
    m = Mesh('junk_dirt', 56); m.cyl(0.32, 0.25, col='#d8c8a0', seg=9, r2=0.22, jit=0.02)   # bag of grave dirt
    m.cyl(0.24, 0.06, loc=(0, 0, 0.25), col='#3a3028', seg=9); m.ring(0.2, 0.02, loc=(0, 0, 0.22), col='#5a3a2a', seg=9, sides=3)
    for i in range(5): m.ico(0.05, loc=(0.35 + i * 0.05, -0.2, 0.02), col='#3a3028', sub=0)
    done(m, yaw=-20, pitch=25)
    m = Mesh('junk_silk', 57)
    for i in range(3): m.ico(0.2 - i * 0.03, loc=(-0.15 + i * 0.18, 0, 0.18 + i * 0.03), scl=(1.3, 1, 0.8), col='#f0f0f4', sub=1, var=0.04, jit=0.02)
    m.tube([(-0.5, 0.05, 0.1), (-0.2, 0, 0.25), (0.25, 0.05, 0.3), (0.55, 0, 0.12)], 0.012, col='#ffffff', sides=3)
    done(m, yaw=-20, pitch=25)
    m = Mesh('junk_foolsgold', 58)
    for i in range(5): m.ico(0.14 + (i % 2) * 0.05, loc=(math.cos(i * 1.3) * 0.2, math.sin(i * 1.3) * 0.2, 0.12), col='#e8c040' if i % 2 else '#c8a028', sub=0, jit=0.02)
    done(m, yaw=-20, pitch=30)
    m = Mesh('junk_fang', 59)
    for i in range(3): m.cone(0.07 - i * 0.01, 0.45 - i * 0.06, loc=(-0.18 + i * 0.18, 0, 0), rot=(0, 0.3 * (i - 1), 0), col='#f0e6d0' if i != 1 else '#e0d4b8', seg=6)
    m.box((0.04, 0.04, 0.14), loc=(0.0, 0, 0.18), rot=(0, 0, 0.4), col='#6a4a3a'); done(m, yaw=-10, pitch=10)
    m = Mesh('junk_fur', 60)
    for i in range(7): m.ico(0.16, loc=(math.cos(i) * 0.25, math.sin(i * 1.7) * 0.15, 0.06 + (i % 3) * 0.04), scl=(1.4, 0.9, 0.5), col=['#8a8478', '#6a6458', '#9a9080'][i % 3], sub=1, jit=0.03)
    done(m, yaw=-20, pitch=40)
    m = Mesh('junk_mandible', 61)
    for s in (-1, 1): m.tube([(s * 0.25, 0.3, 0), (s * 0.3, 0.0, 0.05), (s * 0.1, -0.35, 0.02)], [0.08, 0.06, 0.01], col='#3a2a30', sides=5)
    done(m, yaw=-10, pitch=40)
    m = Mesh('junk_eggsac', 62); m.ico(0.32, loc=(0, 0, 0.28), scl=(1, 1, 0.85), col='#e8e0c8', sub=2, var=0.05, jit=0.02)
    m.box((0.2, 0.04, 0.14), loc=(0.05, -0.3, 0.32), rot=(0, 0.4, 0), col='#4a3a2a'); done(m, yaw=-20, pitch=20)          # a split
    m = Mesh('junk_card', 63)
    for i, (c, rz) in enumerate((('#f4efe2', 0.2), ('#f4efe2', -0.15))):
        m.box((0.45, 0.65, 0.02), loc=(i * 0.15 - 0.07, 0, i * 0.03), rot=(0, 0, rz), col=c)
    m.box((0.12, 0.12, 0.01), loc=(0.08, 0.05, 0.05), rot=(0, 0, pi / 4 - 0.15), col='#c82a2a'); m.box((0.06, 0.06, 0.01), loc=(0.0, 0.22, 0.05), col='#1a1a1a')
    done(m, yaw=-10, pitch=60)
    m = Mesh('junk_poster', 64); m.box((0.7, 0.9, 0.02), col='#e8d8b0', var=0.04)
    m.box((0.5, 0.1, 0.01), loc=(0, 0.3, 0.02), col='#2a1a10'); m.box((0.3, 0.3, 0.01), loc=(0, -0.02, 0.02), col='#6a5a48'); m.box((0.4, 0.06, 0.01), loc=(0, -0.28, 0.02), col='#8a1a12')
    done(m, yaw=-5, pitch=70)
    m = Mesh('junk_nail', 65)
    for i in range(3): m.cyl(0.035, 0.6, loc=(-0.15 + i * 0.15, 0, 0), rot=(0.1 * i, 0.4 - i * 0.3, 0), col='#5a4a40', seg=5); m.cyl(0.08, 0.04, loc=(-0.15 + i * 0.15 + (0.4 - i * 0.3) * 0.6, 0, 0.57), rot=(0.1 * i, 0.4 - i * 0.3, 0), col='#6a5a50', seg=6)
    done(m, yaw=-15, pitch=15, tilt=0.4)
    m = Mesh('junk_tag', 66); m.cyl(0.3, 0.04, rot=(pi / 2, 0, 0), col='#b07a40', seg=10); m.box((0.3, 0.05, 0.05), loc=(0, -0.03, 0.02), col='#5a3a1a'); m.ring(0.06, 0.015, loc=(0, 0, 0.34), rot=(pi / 2, 0, 0), col=IRON, seg=6, sides=3)
    done(m, yaw=-5, pitch=5)

# ---------------- materials, tonics, bags, money, horses ----------------
def mats():
    def ore(name, fleck, seed):
        m = Mesh(name, seed); m.ico(0.4, loc=(0, 0, 0.3), scl=(1.2, 1, 0.8), col='#5a4c40', sub=1, var=0.1, jit=0.04)
        rng = random.Random(seed)
        for i in range(7): a = rng.random() * 2 * pi; m.ico(0.09, loc=(math.cos(a) * 0.35, math.sin(a) * 0.28, 0.35 + rng.random() * 0.2), col=fleck, sub=0, jit=0.01)
        done(m, pitch=25)
    ore('mat_copper', '#e0904a', 70); ore('mat_silver', '#e8f0f8', 71)
    m = Mesh('mat_sage', 72)
    for i in range(7):
        a = i * 0.9; m.cyl(0.015, 0.5 + (i % 3) * 0.08, loc=(math.cos(a) * 0.05, math.sin(a) * 0.05, 0), rot=(math.cos(a) * 0.3, math.sin(a) * 0.3, 0), col='#5a7a40', seg=3)
        for k in range(3): m.sphere(0.07, loc=(math.cos(a) * (0.12 + k * 0.05), math.sin(a) * (0.12 + k * 0.05), 0.3 + k * 0.1), scl=(1.6, 0.8, 0.5), rot=(0, 0, a), col='#9fbf80' if k % 2 else '#88a870', seg=5, rings=3)
    m.ring(0.07, 0.02, loc=(0, 0, 0.12), col='#c8a060', seg=8, sides=3); done(m, pitch=20)
    m = Mesh('mat_ghost', 73)
    for i in range(5):
        a = i / 5 * 2 * pi; m.cyl(0.015, 0.55, loc=(math.cos(a) * 0.08, math.sin(a) * 0.08, 0), rot=(math.cos(a) * 0.25, math.sin(a) * 0.25, 0), col='#4a6a40', seg=3)
        for k in range(5): b = k / 5 * 2 * pi; m.sphere(0.06, loc=(math.cos(a) * 0.22 + math.cos(b) * 0.07, math.sin(a) * 0.22 + math.sin(b) * 0.07, 0.56), scl=(1.4, 0.7, 0.4), rot=(0, 0, b), col='#9fe8ff', seg=5, rings=3)
    done(m, pitch=25)
    m = Mesh('mat_hide', 74); m.cyl(0.3, 0.7, loc=(-0.35, 0, 0.3), rot=(0, pi / 2, 0), col='#b08860', seg=9, var=0.08)    # rolled hide
    m.cyl(0.18, 0.72, loc=(-0.36, 0, 0.3), rot=(0, pi / 2, 0), col='#d8c0a0', seg=9, cap=False)
    for x in (-0.2, 0.2): m.ring(0.31, 0.02, loc=(x, 0, 0.3), rot=(0, pi / 2, 0), col='#5a3a1a', seg=9, sides=3)
    done(m, pitch=20)
    m = Mesh('mat_chitin', 75)
    for i in range(3): m.sphere(0.32 - i * 0.05, loc=(-0.15 + i * 0.16, 0, 0.12 + i * 0.05), scl=(1, 1.3, 0.35), rot=(0.2, 0.3 * i, 0), col=['#8a7a70', '#6a5a52', '#9a8a7a'][i], seg=7, rings=4)
    done(m, pitch=30)

def bottle(name, glass, liquid, label, cork=WOOD_L, wide=False, square=False, seed=80):
    m = Mesh(name, seed)
    r = 0.26 if wide else 0.2
    if square: m.box((r * 2, r * 2, 0.6), loc=(0, 0, 0.3), col=glass, bevel=0.03)
    else: m.cyl(r, 0.6, col=glass, seg=10)
    m.cyl(r * 0.92, 0.42, loc=(0, 0, 0.04), col=liquid, seg=10)
    m.cyl(r, 0.14, loc=(0, 0, 0.6), col=glass, seg=10, r2=0.08); m.cyl(0.075, 0.2, loc=(0, 0, 0.72), col=glass, seg=8); m.cyl(0.07, 0.1, loc=(0, 0, 0.9), col=cork, seg=8)
    if label: m.cyl(r + 0.005, 0.2, loc=(0, 0, 0.2), col=label, seg=10, cap=False)
    return m

def tonics():
    done(bottle('con_snakeoil', '#5a7a4a', '#8ab040', '#efe2c0', seed=80), pitch=12)
    m = Mesh('con_coffee', 81); m.cyl(0.3, 0.55, col='#8a2a1e', seg=12); m.cyl(0.305, 0.25, loc=(0, 0, 0.15), col='#e8d8a8', seg=12, cap=False)   # coffee tin
    m.cyl(0.32, 0.06, loc=(0, 0, 0.55), col=IRON, seg=12)
    for i in range(6): a = 0.5 + i * 0.4; m.sphere(0.045, loc=(math.cos(a) * 0.45, -math.sin(a) * 0.25 - 0.2, 0.03), scl=(1.3, 0.9, 0.7), col='#3a1a0e', seg=5, rings=3)
    done(m, pitch=20)
    done(bottle('con_ironhide', '#6a6e78', '#a8b0c0', '#3a3a40', square=True, seed=82), pitch=12)
    done(bottle('con_gunsmoke', '#4a3a3a', '#d06a2a', '#1a1a1a', seed=83), pitch=12)
    done(bottle('con_vigor', '#8a2a2a', '#e83a3a', '#e8c860', wide=True, seed=84), pitch=12)

def bags():
    def bag(name, col, flap, sz, seed):
        m = Mesh(name, seed)
        m.box((0.7 * sz, 0.32 * sz, 0.55 * sz), loc=(0, 0, 0.28 * sz), col=col, bevel=0.06, var=0.05)
        m.box((0.72 * sz, 0.34 * sz, 0.28 * sz), loc=(0, -0.01, 0.48 * sz), rot=(0.1, 0, 0), col=flap, bevel=0.04)
        m.box((0.08, 0.36 * sz, 0.32 * sz), loc=(0, -0.02, 0.38 * sz), col=LEATH_D); m.box((0.1, 0.05, 0.08), loc=(0, -0.19 * sz, 0.28 * sz), col=BRASS)
        if sz > 1.1:
            for s in (-1, 1): m.box((0.28, 0.3, 0.4), loc=(s * 0.55, 0, 0.3), col=shade(col, 0.9), bevel=0.04)
        return m
    done(bag('bag_small', '#a8703c', '#8a5a2a', 0.9, 90), pitch=20); done(bag('bag_hide', '#9a7a52', '#7a5a38', 1.0, 91), pitch=20); done(bag('bag_big', '#6a4a2a', '#4e3018', 1.2, 92), pitch=20)

def money():
    m = Mesh('misc_coins', 93)
    rng = random.Random(93)
    for i in range(9):
        a = rng.random() * 2 * pi; r = rng.random() * 0.3
        m.cyl(0.16, 0.04, loc=(math.cos(a) * r, math.sin(a) * r, i * 0.035), rot=(rng.uniform(-0.2, 0.2), rng.uniform(-0.2, 0.2), 0), col='#e8c040' if i % 3 else '#c8c8d0', seg=12)
    for i in range(5): m.cyl(0.16, 0.04, loc=(0.38, 0.1, i * 0.045), col='#e8c040', seg=12)
    done(m, pitch=40)

def horses():
    def head(name, col, mane, eye, bone=False, seed=94):
        m = Mesh(name, seed)
        m.tube([(0, 0.25, 0.0), (0, 0.05, 0.45), (0, -0.2, 0.62)], [0.22, 0.18, 0.14], col=col, sides=7, var=0.05)          # neck
        m.box((0.24, 0.55, 0.24), loc=(0, -0.42, 0.62), rot=(-0.45, 0, 0), col=col, bevel=0.06, var=0.04)                    # head
        m.box((0.2, 0.2, 0.2), loc=(0, -0.66, 0.48), rot=(-0.45, 0, 0), col=shade(col, 0.85), bevel=0.05)                    # muzzle
        for s in (-1, 1):
            m.cone(0.05, 0.16, loc=(s * 0.08, -0.25, 0.8), rot=(0.2, s * 0.2, 0), col=col, seg=4)
            m.box(0.05, loc=(s * 0.12, -0.42, 0.7), col=eye)
        for i in range(6): m.box((0.06, 0.12, 0.16), loc=(0, 0.2 - i * 0.08, 0.2 + i * 0.09), rot=(0.6, 0, 0), col=mane)
        if bone:
            for i in range(4): m.box((0.26, 0.04, 0.03), loc=(0, -0.35 - i * 0.06, 0.74 - i * 0.04), rot=(-0.45, 0, 0), col='#d8d0c0')
        return m
    done(head('misc_horse', '#8a5a32', '#2a1a10', '#1a1010', seed=94), yaw=-60, pitch=10)
    done(head('misc_stallion', '#d8d0c0', '#3a3a40', '#ff4020', bone=True, seed=95), yaw=-60, pitch=10)

# ---------------- props for ability and stat icons ----------------
def props():
    m = Mesh('prop_skull', 100)
    m.sphere(0.35, loc=(0, 0, 0.45), scl=(0.9, 1.0, 1.0), col='#efe6d0', seg=12, rings=8)
    m.box((0.36, 0.3, 0.2), loc=(0, -0.12, 0.16), col='#e8dcc4', bevel=0.05)
    for s in (-1, 1): m.sphere(0.09, loc=(s * 0.13, -0.27, 0.42), scl=(1, 0.5, 1.1), col='#1a1414', seg=6, rings=4)
    m.cone(0.05, 0.1, loc=(0, -0.3, 0.25), rot=(0.4, 0, pi), col='#2a2020', seg=3)
    for i in range(5): m.box((0.05, 0.03, 0.08), loc=(-0.1 + i * 0.05, -0.27, 0.1), col='#f8f0e0')
    done(m, yaw=-25, pitch=10)
    m = Mesh('prop_hand', 101)                                                       # grasping skeletal hand from the ground
    m.cyl(0.4, 0.06, col='#4a3a2a', seg=10, jit=0.04)
    m.box((0.2, 0.12, 0.24), loc=(0, 0, 0.3), col='#d8ccb0', bevel=0.02)
    for i in range(4): m.tube([(-0.075 + i * 0.05, 0, 0.42), (-0.09 + i * 0.06, -0.02, 0.6), (-0.09 + i * 0.06, -0.1, 0.72)], 0.022, col='#e8dcc0', sides=4)
    m.tube([(0.1, 0, 0.32), (0.18, -0.04, 0.45), (0.15, -0.1, 0.55)], 0.024, col='#e8dcc0', sides=4)
    m.cyl(0.07, 0.25, loc=(0, 0, 0.05), col='#d0c4a8', seg=6)
    done(m, yaw=-25, pitch=12)
    m = Mesh('prop_shield', 102)
    m.cyl(0.48, 0.08, rot=(pi / 2, 0, 0), col='#8a8e96', seg=14, var=0.04); m.cyl(0.38, 0.09, rot=(pi / 2, 0, 0), col='#6a6e76', seg=14)
    m.box((0.14, 0.06, 0.66), loc=(0, -0.11, 0), col='#9a2a1e'); m.box((0.66, 0.06, 0.14), loc=(0, -0.11, 0), col='#9a2a1e')    # painted cross
    m.sphere(0.13, loc=(0, -0.12, 0), scl=(1, 0.6, 1), col=BRASS, seg=10, rings=6)                                               # boss
    m.ring(0.45, 0.04, loc=(0, -0.08, 0), rot=(pi / 2, 0, 0), col=IRON_L, seg=16, sides=4)                                       # rim
    for i in range(8): a = i / 8 * 2 * pi; m.sphere(0.04, loc=(math.cos(a) * 0.36, -0.1, math.sin(a) * 0.36), col=BRASS, seg=4, rings=3)
    done(m, yaw=-15, pitch=5)
    m = Mesh('prop_boot', 103); boot(m, 0, '#4a3020', spur=True); done(m, yaw=-70, pitch=15)
    m = Mesh('prop_heart', 104)
    m.sphere(0.25, loc=(-0.15, 0, 0.45), col='#c8302a', seg=10, rings=6); m.sphere(0.25, loc=(0.15, 0, 0.45), col='#c8302a', seg=10, rings=6)
    m.cone(0.36, 0.45, loc=(0, 0, 0.4), rot=(pi, 0, 0), col='#b0281e', seg=10)
    done(m, yaw=-10, pitch=5)
    m = Mesh('prop_locust', 105)
    m.ico(0.12, loc=(0, -0.3, 0.12), scl=(1, 1.1, 1), col='#6a7a2a', sub=1)                                   # head
    for s in (-1, 1): m.sphere(0.05, loc=(s * 0.09, -0.36, 0.16), col='#c84a1a', seg=5, rings=3)            # eyes
    for i in range(4): m.ico(0.11 - i * 0.012, loc=(0, -0.14 + i * 0.13, 0.1), scl=(1, 1.1, 0.9), col='#7a8a32' if i % 2 else '#5a6a22', sub=1)   # body
    for s in (-1, 1):
        m.box((0.16, 0.6, 0.01), loc=(s * 0.12, 0.12, 0.24), rot=(0.1, s * 0.25, s * 0.35), col='#e0d8b0', var=0.05)   # wings
        m.box((0.12, 0.5, 0.012), loc=(s * 0.2, 0.08, 0.2), rot=(0.1, s * 0.4, s * 0.6), col='#c8b888')
        m.tube([(s * 0.06, 0.0, 0.08), (s * 0.3, 0.1, 0.26), (s * 0.36, 0.42, 0.0)], [0.035, 0.025, 0.015], col='#4a5a1a', sides=4)   # hind legs
        m.tube([(s * 0.04, -0.42, 0.18), (s * 0.18, -0.62, 0.3)], 0.008, col='#3a4a12', sides=3)                                       # antennae
    done(m, yaw=-30, pitch=45)
    m = Mesh('prop_gear', 106)
    m.cyl(0.32, 0.12, rot=(pi / 2, 0, 0), col=BRASS, seg=16); m.cyl(0.1, 0.13, rot=(pi / 2, 0, 0), col=BRASS_D, seg=8)
    for i in range(10): a = i / 10 * 2 * pi; m.box((0.1, 0.12, 0.12), loc=(math.cos(a) * 0.37, 0, math.sin(a) * 0.37), rot=(0, -a, 0), col=BRASS)
    done(m, yaw=-15, pitch=5)
    m = Mesh('prop_book', 107)                                                       # ledger / quest book
    m.box((0.7, 0.9, 0.16), loc=(0, 0, 0.08), col='#6a2a1e', bevel=0.02); m.box((0.66, 0.86, 0.12), loc=(0.03, 0, 0.08), col='#efe2c0')
    m.box((0.06, 0.9, 0.17), loc=(-0.34, 0, 0.085), col='#4a1a10'); m.box((0.3, 0.3, 0.01), loc=(0, 0.05, 0.165), col=BRASS)
    done(m, yaw=-25, pitch=45)
    m = Mesh('prop_map', 108)
    m.box((0.9, 0.7, 0.01), col='#e8d8a8', var=0.04)
    m.cyl(0.06, 0.74, loc=(-0.45, -0.37, 0.03), rot=(-pi / 2, 0, 0), col='#d8c090', seg=8); m.cyl(0.06, 0.74, loc=(0.45, -0.37, 0.03), rot=(-pi / 2, 0, 0), col='#d8c090', seg=8)
    m.tube([(-0.3, -0.2, 0.012), (-0.1, 0.0, 0.012), (0.1, -0.1, 0.012), (0.3, 0.2, 0.012)], 0.012, col='#8a2a1e', sides=3)
    m.box(0.06, loc=(0.3, 0.2, 0.02), col='#c8302a'); done(m, yaw=-10, pitch=60)
    m = Mesh('prop_anvil', 109)
    m.box((0.7, 0.3, 0.16), loc=(0, 0, 0.5), col=IRON_D); m.cone(0.15, 0.36, loc=(0.35, 0, 0.5), rot=(0, pi / 2, 0), scl=(1, 1, 1), col=IRON_D, seg=4)
    m.box((0.3, 0.24, 0.3), loc=(0, 0, 0.28), col='#4a4e56'); m.box((0.6, 0.4, 0.14), loc=(0, 0, 0.07), col='#4a4e56')
    m.box((0.08, 0.06, 0.5), loc=(-0.1, -0.1, 0.8), rot=(0, 0.6, 0), col=WOOD); m.box((0.22, 0.12, 0.12), loc=(0.06, -0.1, 1.02), rot=(0, 0.6, 0), col=IRON)
    done(m, yaw=-25, pitch=18)
    m = Mesh('prop_pick', 110)
    m.cyl(0.035, 1.0, rot=(0, 0.2, 0), col=WOOD, seg=6)
    m.tube([(-0.35, 0, 0.88), (0, 0, 1.0), (0.38, 0, 0.86)], [0.02, 0.06, 0.015], col=IRON, sides=5)
    done(m, yaw=-6, pitch=10, pad=1.04, tilt=0.5)
    m = Mesh('prop_flask', 111); m.cyl(0.3, 0.3, col='#7a9ab8', seg=10); m.cone(0.3, 0.4, loc=(0, 0, 0.3), col='#7a9ab8', seg=10)
    m.cyl(0.26, 0.24, loc=(0, 0, 0.02), col='#6ad06a', seg=10); m.cyl(0.07, 0.2, loc=(0, 0, 0.62), col='#7a9ab8', seg=8); m.cyl(0.07, 0.08, loc=(0, 0, 0.8), col=WOOD_L, seg=8)
    done(m, pitch=12)
    m = Mesh('prop_needle', 112)                                                     # awl and thread for leatherwork
    m.box((0.5, 0.3, 0.03), col='#a8703c', var=0.06)
    m.cyl(0.015, 0.5, loc=(0.0, 0.0, 0.05), rot=(0, 1.1, 0.4), col=IRON_L, seg=4); m.cyl(0.05, 0.18, loc=(-0.2, -0.08, 0.13), rot=(0, 1.1, 0.4), col=WOOD_L, seg=6)
    m.cyl(0.08, 0.14, loc=(0.25, 0.1, 0.02), col='#e8dcc0', seg=8); done(m, yaw=-25, pitch=40)
    m = Mesh('prop_knifeskin', 113)
    m.box((0.5, 0.03, 0.1), loc=(0.15, 0, 0.0), rot=(0, 0, 0), col=IRON_L); m.box((0.3, 0.08, 0.09), loc=(-0.24, 0, 0), col=WOOD_D, bevel=0.02)
    m.box((0.6, 0.45, 0.03), loc=(0.05, 0.25, -0.1), col='#b08860', var=0.1, jit=0.02); done(m, yaw=-30, pitch=35)
    m = Mesh('prop_flag', 114)
    m.cyl(0.025, 1.1, col=WOOD_D, seg=6); m.box((0.55, 0.02, 0.36), loc=(0.29, 0, 0.88), col='#b42a1e', var=0.05)
    m.box((0.2, 0.025, 0.12), loc=(0.29, 0, 0.88), col='#f0e0c0'); done(m, yaw=-15, pitch=8, pad=1.04)
    m = Mesh('prop_noose', 115)
    m.box((0.08, 0.08, 1.0), loc=(-0.3, 0, 0.5), col=WOOD_D); m.box((0.6, 0.08, 0.08), loc=(-0.05, 0, 1.0), col=WOOD_D)
    m.cyl(0.015, 0.3, loc=(0.2, 0, 0.7), col='#c8a870', seg=4); m.ring(0.1, 0.025, loc=(0.2, 0, 0.6), rot=(pi / 2, 0, 0), col='#c8a870', seg=8, sides=4)
    done(m, yaw=-10, pitch=8)
    m = Mesh('prop_door', 116)                                                       # mine entrance timbers
    m.box((0.12, 0.12, 0.9), loc=(-0.35, 0, 0.45), col=WOOD); m.box((0.12, 0.12, 0.9), loc=(0.35, 0, 0.45), col=WOOD); m.box((0.9, 0.14, 0.14), loc=(0, 0, 0.92), col=WOOD_D)
    m.box((0.6, 0.06, 0.8), loc=(0, 0.06, 0.42), col='#141010'); m.ico(0.1, loc=(0.0, -0.06, 0.5), col='#ffcc60', sub=0)
    done(m, yaw=-10, pitch=8)
    m = Mesh('prop_trophy', 117)                                                     # achievement plaque
    m.box((0.7, 0.08, 0.85), col='#6a3a1e', bevel=0.04); m.box((0.5, 0.06, 0.6), loc=(0, -0.04, 0.05), col='#8a5a2a')
    m.cyl(0.18, 0.06, loc=(0, -0.08, 0.1), rot=(pi / 2, 0, 0), col='#e8c040', seg=12); m.box((0.4, 0.05, 0.08), loc=(0, -0.06, -0.3), col='#e8c040')
    done(m, yaw=-15, pitch=5)
    m = Mesh('prop_handshake', 118)                                                  # two clasped gloves (social)
    m.box((0.5, 0.2, 0.22), loc=(-0.25, 0, 0), rot=(0, 0.3, 0), col=LEATH, bevel=0.04); m.box((0.5, 0.2, 0.22), loc=(0.25, 0, 0.05), rot=(0, -0.3, 0), col='#d8a878', bevel=0.04)
    m.cyl(0.13, 0.25, loc=(-0.6, 0, -0.08), rot=(0, pi / 2 + 0.3, 0), col='#5a3a6a', seg=8); m.cyl(0.13, 0.25, loc=(0.38, 0, 0.12), rot=(0, pi / 2 - 0.3, 0), col='#3a5a3a', seg=8)
    done(m, yaw=-10, pitch=15)
    m = Mesh('prop_cog', 119)                                                        # settings: crossed wrench and cog
    m.cyl(0.3, 0.1, rot=(pi / 2, 0, 0), col=IRON, seg=14); m.cyl(0.11, 0.11, rot=(pi / 2, 0, 0), col='#2a2a2e', seg=8)
    for i in range(8): a = i / 8 * 2 * pi; m.box((0.1, 0.1, 0.12), loc=(math.cos(a) * 0.34, 0, math.sin(a) * 0.34), rot=(0, -a, 0), col=IRON)
    done(m, yaw=-15, pitch=5)
    m = Mesh('prop_posse', 120)                                                      # three hats in a row (group)
    for i, c in enumerate(('#b08a58', '#3a322c', '#5a4430')):
        x = -0.38 + i * 0.38; m.cyl(0.22, 0.03, loc=(x, 0.1 * (i == 1), 0), col=shade(c, 0.9), seg=12); m.cyl(0.12, 0.2, loc=(x, 0.1 * (i == 1), 0.03), col=c, seg=12)
    done(m, yaw=-10, pitch=25)
    m = Mesh('prop_wanted', 121)
    m.box((0.8, 0.02, 1.0), col='#e8d8b0', var=0.04)
    m.box((0.6, 0.01, 0.12), loc=(0, -0.02, 0.38), col='#2a1a10'); m.sphere(0.16, loc=(0, -0.02, 0.06), scl=(1, 0.2, 1.1), col='#5a4a3a', seg=8, rings=5)
    m.box((0.6, 0.01, 0.06), loc=(0, -0.02, -0.3), col='#8a1a12'); m.box((0.3, 0.01, 0.05), loc=(0, -0.02, -0.4), col='#2a1a10')
    done(m, yaw=-5, pitch=5)

for f in (hats, coats, legwear, gloves, boots, trinkets, weapons, junk, mats, tonics, bags, money, horses, props):
    f()
stats = {n: tris(o) for n, o in A.items()}
print('GEAR ASSETS', len(stats), 'tris', sum(stats.values()))
json.dump(stats, open(os.path.join(OUT, 'gear_stats.json'), 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'gear.blend'))
print('wrote', OUT)
