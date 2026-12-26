# Sundown Reach 0.29 item models for icons: the new slots (neck, shoulders, back, wrists, waist, rings, off hand)
# and the armour-type pieces (top hat, ranger hat, studded jerkin, iron greaves and sabatons...). Same low-poly,
# vertex-coloured style as build_gear.py; rendered by render_set.py and painted by append_icons.py.
import bpy, math, sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import Mesh, vcol_material, tris, shade

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/blend/out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('GearVCol2', 0.7)
coll = bpy.context.scene.collection
pi = math.pi
A = {}
def done(m, yaw=-35, pitch=28, pad=1.08, tilt=0.0):
    ob = m.finish(coll, MAT); ob['yaw'] = yaw; ob['pitch'] = pitch; ob['pad'] = pad; ob['tilt'] = tilt; A[m.name] = ob; return ob

LEATH, LEATH_D, LEATH_L = '#7a4a26', '#4e2c14', '#a8703c'
IRON, IRON_D, IRON_L = '#8a8e96', '#5a5e66', '#c4c8d0'
BRASS, BRASS_D = '#c8a040', '#8a6a20'
WOOD, WOOD_D = '#8a5a32', '#5e3a1e'
CLOTH = '#e8dcc0'
SILVER = '#d0d4dc'

def studs(m, pts, col=BRASS, r=0.028):
    for p in pts: m.sphere(r, loc=p, col=col, seg=5, rings=3)

# ---------------- hats ----------------
def hats():
    m = Mesh('gear_tophat', 201)
    m.cyl(0.55, 0.04, col='#1c1a1e', seg=16); m.cyl(0.3, 0.72, loc=(0, 0, 0.04), col='#26232a', seg=16, r2=0.32, var=0.03)
    m.cyl(0.31, 0.1, loc=(0, 0, 0.08), col='#6a1a22', seg=16, cap=False); done(m, pitch=18)
    m = Mesh('gear_rangerhat', 202)                                              # flat-brim ranger hat with studs on the band
    m.cyl(0.74, 0.05, col='#6a5a3a', seg=16, var=0.04); m.cyl(0.34, 0.36, loc=(0, 0, 0.05), col='#7a6844', seg=16, r2=0.3, var=0.04)
    m.box((0.1, 0.5, 0.06), loc=(0, 0, 0.4), col='#5a4a30')                       # pinch
    m.cyl(0.35, 0.08, loc=(0, 0, 0.08), col=LEATH_D, seg=16, cap=False)
    studs(m, [(math.cos(i / 10 * 2 * pi) * 0.35, math.sin(i / 10 * 2 * pi) * 0.35, 0.12) for i in range(10)], SILVER, 0.03)
    done(m, pitch=22)

# ---------------- shoulders ----------------
def shoulders():
    def pair(name, piece, seed, yaw=0, pitch=18):
        m = Mesh(name, seed)
        for s in (-1, 1): piece(m, s)
        return done(m, yaw=yaw, pitch=pitch)
    def mantle(m, s):
        m.sphere(0.32, loc=(s * 0.42, 0, 0), scl=(1.1, 0.9, 0.55), col='#3a2e4a', seg=10, rings=6, var=0.05)
        m.box((0.5, 0.36, 0.06), loc=(s * 0.46, 0, -0.18), rot=(0, s * 0.25, 0), col='#2e2440')
        m.box((0.52, 0.04, 0.04), loc=(s * 0.46, -0.17, -0.2), rot=(0, s * 0.25, 0), col=BRASS)
    pair('gear_mantle', mantle, 203)
    def cape(m, s):
        m.sphere(0.32, loc=(s * 0.42, 0, 0), scl=(1.1, 0.9, 0.5), col=LEATH, seg=10, rings=6, var=0.06)
        for k in range(6): m.box((0.05, 0.03, 0.2), loc=(s * (0.24 + k * 0.07), -0.2, -0.2), rot=(0, s * 0.2, 0), col=LEATH_L)
    pair('gear_shouldercape', cape, 204)
    def spaul(m, s):
        for k in range(3): m.sphere(0.3 - k * 0.04, loc=(s * (0.4 + k * 0.05), 0, -k * 0.12), scl=(1.1, 0.9, 0.42), col=shade(LEATH, 1 - k * 0.1), seg=10, rings=6, var=0.05)
        studs(m, [(s * (0.3 + i * 0.08), -0.24, 0.02 - (i % 2) * 0.03) for i in range(5)], IRON_L)
    pair('gear_spaulders', spaul, 205)
    def paul(m, s):
        for k in range(3): m.sphere(0.34 - k * 0.04, loc=(s * (0.4 + k * 0.06), 0, -k * 0.13), scl=(1.1, 0.95, 0.42), col=IRON if k % 2 == 0 else IRON_L, seg=12, rings=6, var=0.03)
        m.cone(0.07, 0.2, loc=(s * 0.42, 0, 0.12), col=IRON_L, seg=6)
        m.ring(0.34, 0.025, loc=(s * 0.4, 0, -0.02), rot=(0, 0, 0), scl=(1.1, 0.95, 1), col=BRASS, seg=14, sides=3)
    pair('gear_pauldrons', paul, 206)

# ---------------- chest ----------------
def chest():
    m = Mesh('gear_jerkin', 207)                                                  # studded leather jerkin
    for s in (-1, 1):
        m.box((0.36, 0.2, 0.78), loc=(s * 0.19, 0, -0.4), rot=(0, s * 0.05, 0), col='#6a4428', var=0.05)
        m.box((0.14, 0.2, 0.24), loc=(s * 0.3, 0, 0.0), col='#5a3a20')
    m.box((0.82, 0.22, 0.12), loc=(0, 0, 0.02), col='#5a3a20')
    studs(m, [(x * 0.12 - 0.3, -0.115, -0.15 - y * 0.15) for x in range(6) for y in range(4)], IRON_L, 0.026)
    m.box((0.7, 0.22, 0.08), loc=(0, 0, -0.74), col=LEATH_D); m.box((0.1, 0.24, 0.1), loc=(0, -0.01, -0.74), col=BRASS)
    done(m, yaw=-20, pitch=8)

# ---------------- wrists ----------------
def wrists():
    def pair(name, piece, seed):
        m = Mesh(name, seed)
        for s in (-1, 1): piece(m, s)
        return done(m, yaw=-20, pitch=30)
    def cuff(m, s):
        m.cyl(0.18, 0.28, loc=(s * 0.26, 0, 0), rot=(0, 0, 0), col=CLOTH, seg=10, var=0.04)
        m.cyl(0.19, 0.05, loc=(s * 0.26, 0, 0.24), col='#5a2e4a', seg=10)
        m.sphere(0.035, loc=(s * 0.26, -0.18, 0.12), col=BRASS, seg=5, rings=3)
    pair('gear_cuffs', cuff, 208)
    def bracer(m, s):
        m.cyl(0.19, 0.42, loc=(s * 0.26, 0, -0.05), col=LEATH, seg=10, r2=0.16, var=0.05)
        for k in range(3): m.box((0.06, 0.02, 0.05), loc=(s * 0.26 + 0.04, -0.17, 0.05 + k * 0.1), col=LEATH_L)   # lacing
    pair('gear_bracers', bracer, 209)
    def vamb(m, s):
        m.cyl(0.2, 0.44, loc=(s * 0.26, 0, -0.05), col=IRON, seg=10, r2=0.17, var=0.03)
        m.cyl(0.21, 0.05, loc=(s * 0.26, 0, -0.06), col=IRON_L, seg=10); m.cyl(0.18, 0.05, loc=(s * 0.26, 0, 0.36), col=IRON_L, seg=10)
        studs(m, [(s * 0.26 + i * 0.07 - 0.07, -0.19, 0.15) for i in range(3)], BRASS)
    pair('gear_vambraces', vamb, 210)

# ---------------- waist ----------------
def belts():
    def belt(name, col, seed, buckle=BRASS, holster=False, loops=False, sash=False, iron=False):
        m = Mesh(name, seed)
        m.ring(0.42, 0.06, loc=(0, 0, 0), rot=(0, 0, 0), scl=(1, 0.75, 1.6), col=col, seg=18, sides=4)
        if sash:
            for k in range(3): m.box((0.08, 0.04, 0.42 - k * 0.08), loc=(0.22 + k * 0.06, -0.3, -0.24), rot=(0, 0.15 * k, 0), col=shade(col, 0.9 - k * 0.08))
        else: m.box((0.16, 0.05, 0.14), loc=(0, -0.33, 0), col=buckle, bevel=0.01)
        if holster:
            m.box((0.12, 0.08, 0.36), loc=(0.36, -0.15, -0.2), rot=(0, 0.2, 0), col=LEATH_D, bevel=0.02)
            m.box((0.06, 0.06, 0.14), loc=(0.37, -0.15, 0.02), rot=(0, 0.2, 0), col=WOOD)
        if loops:
            for i in range(12): a = pi * 1.15 + i * 0.14; m.cyl(0.018, 0.12, loc=(math.cos(a) * 0.43, math.sin(a) * 0.33, -0.05), col=BRASS, seg=5)
        if iron:
            for i in range(10): a = i / 10 * 2 * pi; m.box((0.12, 0.04, 0.16), loc=(math.cos(a) * 0.43, math.sin(a) * 0.33, 0), rot=(0, 0, a + pi / 2), col=IRON_L if i % 2 else IRON)
        return done(m, yaw=-15, pitch=35)
    belt('gear_sash', '#8a2e2a', 211, sash=True)
    belt('gear_gunbelt', LEATH, 212, holster=True)
    belt('gear_cartbelt', '#5a3a20', 213, loops=True)
    belt('gear_girdle', IRON_D, 214, iron=True, buckle=BRASS)

# ---------------- legs and feet (iron) ----------------
def iron_legs():
    m = Mesh('gear_greaves', 215)
    m.box((0.62, 0.22, 0.16), col=LEATH_D)
    for s in (-1, 1):
        for k in range(4): m.box((0.3, 0.24, 0.24), loc=(s * 0.16, 0, -0.18 - k * 0.24), rot=(0, s * 0.05, 0), col=IRON if k % 2 == 0 else IRON_L, bevel=0.02, var=0.03)
        m.sphere(0.12, loc=(s * 0.16, -0.12, -0.55), scl=(1, 0.6, 0.8), col=IRON_L, seg=8, rings=5)
    done(m, yaw=-15, pitch=6)
    m = Mesh('gear_sabatons', 216)
    for x, rz in ((-0.18, 0.08), (0.2, -0.05)):
        m.box((0.28, 0.62, 0.1), loc=(x, -0.06, 0.05), rot=(0, 0, rz), col='#2a2a2e')
        for k in range(4): m.box((0.28, 0.16, 0.16), loc=(x, -0.28 + k * 0.13, 0.16 + k * 0.02), rot=(0.2, 0, rz), col=IRON if k % 2 == 0 else IRON_L, bevel=0.015)
        m.cyl(0.16, 0.5, loc=(x, 0.14, 0.18), rot=(0, 0, rz), col=IRON, seg=8, r2=0.17)
        m.cyl(0.18, 0.06, loc=(x, 0.14, 0.66), rot=(0, 0, rz), col=BRASS, seg=8)
    done(m, yaw=-50, pitch=18)

# ---------------- back ----------------
def backs():
    def drape(name, col, seed, stripes=None, fringe=None, hood=False, roll=False):
        m = Mesh(name, seed)
        m.cone(0.62, 0.9, loc=(0, 0, -0.5), col=col, seg=12, var=0.05)
        m.cyl(0.14, 0.1, loc=(0, 0, 0.38), col=shade(col, 0.7), seg=10)
        if stripes:
            for k, c in enumerate(stripes): m.cyl(0.5 - k * 0.08 + 0.01, 0.05, loc=(0, 0, -0.28 - k * 0.18), col=c, seg=12, r2=0.5 - k * 0.08 + 0.05, cap=False)
        if fringe:
            for i in range(14): a = i / 14 * 2 * pi; m.box((0.03, 0.03, 0.14), loc=(math.cos(a) * 0.6, math.sin(a) * 0.6, -0.48), col=fringe)
        if hood: m.sphere(0.22, loc=(0, 0.1, 0.42), scl=(1, 1, 1.1), col=shade(col, 0.85), seg=10, rings=6)
        if roll: m.cyl(0.13, 0.9, loc=(-0.45, 0.18, 0.32), rot=(0, pi / 2, 0), col='#7a6a4a', seg=10); m.cyl(0.135, 0.05, loc=(-0.2, 0.18, 0.32), rot=(0, pi / 2, 0), col=LEATH_D, seg=10)
        return done(m, yaw=-20, pitch=18)
    drape('gear_poncho', '#a8784a', 217, stripes=('#6a2a1e', '#e8d8b0', '#2a4a6a'), fringe='#e8d8b0')
    drape('gear_serape', '#c84a2a', 218, stripes=('#f0c040', '#2a8a6a', '#f0e0c0', '#6a1a1a'))
    drape('gear_cloak', '#3a3428', 219, hood=True, roll=True)

# ---------------- neck ----------------
def necks():
    m = Mesh('gear_bolotie', 220)
    m.tube([(-0.28, 0, 0.7), (-0.12, 0, 0.3), (-0.05, 0, -0.1), (-0.06, 0, -0.45)], 0.02, col='#2a1a10', sides=4)
    m.tube([(0.28, 0, 0.7), (0.12, 0, 0.3), (0.05, 0, -0.1), (0.06, 0, -0.45)], 0.02, col='#2a1a10', sides=4)
    m.cyl(0.2, 0.06, loc=(0, 0, 0.1), rot=(pi / 2, 0, 0), col=SILVER, seg=12); m.cyl(0.11, 0.07, loc=(0, -0.005, 0.1), rot=(pi / 2, 0, 0), col='#2aa0a0', seg=10)   # turquoise
    for s in (-1, 1): m.cone(0.04, 0.08, loc=(s * 0.06, 0, -0.5), rot=(pi, 0, 0), col=SILVER, seg=6)
    done(m, yaw=-8, pitch=6)
    m = Mesh('gear_medallion', 221)
    for i in range(17): a = pi * 1.08 + i / 16 * pi * 0.84; m.sphere(0.026, loc=(math.cos(a) * 0.42, 0, 0.62 + math.sin(a) * 0.4), col=BRASS_D, seg=4, rings=3)
    m.cyl(0.24, 0.06, loc=(0, 0, 0.0), rot=(pi / 2, 0, 0), col=BRASS, seg=16); m.cyl(0.17, 0.07, loc=(0, -0.005, 0.0), rot=(pi / 2, 0, 0), col='#e8c860', seg=16)
    for i in range(8): a = i / 8 * 2 * pi; m.box((0.03, 0.02, 0.1), loc=(math.cos(a) * 0.1, -0.04, math.sin(a) * 0.1), rot=(0, -a, 0), col=BRASS_D)
    done(m, yaw=-10, pitch=6)
    m = Mesh('gear_clawneck', 222)
    for i in range(17): a = pi * 1.08 + i / 16 * pi * 0.84; m.sphere(0.032, loc=(math.cos(a) * 0.42, 0, 0.62 + math.sin(a) * 0.42), col=['#c83a2a', '#e8e0c8', '#3a7ab8'][i % 3], seg=5, rings=3)
    for k, a in enumerate((1.38, 1.46, 1.54, 1.62)): x = math.cos(a * pi) * 0.42; z = 0.62 + math.sin(a * pi) * 0.42; m.cone(0.05, 0.3, loc=(x, 0, z - 0.02), rot=(pi, -(a - 1.5) * 2.2, 0), col='#efe6d0', seg=6)
    done(m, yaw=-10, pitch=6)

# ---------------- rings ----------------
def rings():
    m = Mesh('gear_ring', 223)
    m.ring(0.3, 0.07, rot=(pi / 2 - 0.5, 0, 0.3), col='#e0b850', seg=18, sides=6)
    m.ico(0.12, loc=(0, -0.05, 0.32), col='#c8302a', sub=1)
    m.cyl(0.13, 0.06, loc=(0, -0.03, 0.26), col=BRASS_D, seg=8)
    done(m, yaw=-20, pitch=25)
    m = Mesh('gear_signet', 224)
    m.ring(0.3, 0.08, rot=(pi / 2 - 0.5, 0, 0.3), col=SILVER, seg=18, sides=6)
    m.cyl(0.18, 0.08, loc=(0, -0.04, 0.3), rot=(-0.5, 0, 0.3), col='#b8bcc4', seg=10)
    m.box((0.08, 0.02, 0.14), loc=(0, -0.1, 0.32), rot=(-0.5, 0, 0.3), col='#5a5e66')
    done(m, yaw=-20, pitch=25)

# ---------------- trinket and off hand ----------------
def offhand():
    m = Mesh('gear_die', 225)
    m.box(0.5, loc=(0, 0, 0.25), col='#efe8d8', bevel=0.06)
    for (x, z) in ((0, 0.25),): m.sphere(0.05, loc=(x, -0.26, z), col='#a01a1a', seg=6, rings=4)
    for (x, y) in ((-0.12, -0.12), (0.12, 0.12)): m.sphere(0.05, loc=(x, y, 0.51), col='#1a1a1a', seg=6, rings=4)
    for (y, z) in ((-0.12, 0.13), (0, 0.25), (0.12, 0.37)): m.sphere(0.05, loc=(0.26, y, z), col='#1a1a1a', seg=6, rings=4)
    done(m, yaw=-35, pitch=30)
    m = Mesh('gear_bible', 226)
    m.box((0.62, 0.18, 0.82), col='#3a1a14', bevel=0.03); m.box((0.58, 0.16, 0.78), loc=(0.03, 0, 0), col='#efe6d0')
    m.box((0.62, 0.02, 0.82), loc=(0, -0.1, 0), col='#4a2018'); m.box((0.06, 0.03, 0.4), loc=(0, -0.12, 0.05), col=BRASS); m.box((0.24, 0.03, 0.06), loc=(0, -0.12, 0.13), col=BRASS)
    m.box((0.04, 0.01, 0.3), loc=(0.15, 0.02, -0.5), col='#a01a1a')   # ribbon
    done(m, yaw=-25, pitch=10)
    m = Mesh('gear_flask', 227)
    m.box((0.46, 0.14, 0.62), col=SILVER, bevel=0.06, var=0.03); m.box((0.36, 0.15, 0.4), loc=(0, -0.005, -0.04), col=LEATH, bevel=0.02)
    m.cyl(0.07, 0.12, loc=(0, 0, 0.31), col=IRON_L, seg=8); m.cyl(0.08, 0.06, loc=(0, 0, 0.43), col=IRON, seg=8)
    done(m, yaw=-25, pitch=10)
    m = Mesh('gear_spyglass', 228)
    m.cyl(0.08, 0.5, loc=(-0.4, 0, 0), rot=(0, pi / 2, 0), col=BRASS, seg=10); m.cyl(0.1, 0.4, loc=(0.08, 0, 0), rot=(0, pi / 2, 0), col=LEATH, seg=10)
    m.cyl(0.12, 0.3, loc=(0.46, 0, 0), rot=(0, pi / 2, 0), col=BRASS_D, seg=10); m.cyl(0.13, 0.06, loc=(0.74, 0, 0), rot=(0, pi / 2, 0), col=BRASS, seg=10)
    m.cyl(0.09, 0.02, loc=(0.77, 0, 0), rot=(0, pi / 2, 0), col='#9fd8ff', seg=10)
    done(m, yaw=-20, pitch=20, tilt=0.5)
    m = Mesh('gear_cards', 229)
    for i in range(5):
        a = -0.5 + i * 0.25
        m.box((0.36, 0.02, 0.54), loc=(math.sin(a) * 0.2, i * 0.005, math.cos(a) * 0.08), rot=(0, a, 0), col='#f2ecd8', bevel=0.01)
        m.box((0.08, 0.01, 0.08), loc=(math.sin(a) * 0.2 + math.sin(a) * 0.12, -0.012 + i * 0.005, math.cos(a) * 0.08 + 0.12), rot=(0, a, 0), col='#b01a1a' if i % 2 else '#1a1a1a')
    done(m, yaw=0, pitch=5)
    m = Mesh('gear_shield', 230)                                                 # iron riot shield with a viewing slot
    m.box((0.7, 0.08, 1.0), col=IRON, bevel=0.06, var=0.03)
    m.box((0.62, 0.09, 0.9), loc=(0, -0.005, 0), col=IRON_D, bevel=0.04)
    m.box((0.36, 0.1, 0.06), loc=(0, -0.01, 0.28), col='#141414')
    studs(m, [(x, -0.06, z) for x in (-0.28, 0.28) for z in (-0.42, -0.14, 0.14, 0.42)], BRASS, 0.035)
    m.box((0.5, 0.1, 0.06), loc=(0, -0.02, -0.1), col=BRASS_D)
    done(m, yaw=-18, pitch=6)

for f in (hats, shoulders, chest, wrists, belts, iron_legs, backs, necks, rings, offhand):
    f()
print('GEAR2 ASSETS', len(A), 'tris', sum(tris(o) for o in A.values()))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'gear2.blend'))
print('wrote', OUT)
