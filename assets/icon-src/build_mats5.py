# Tombstone: Americana 0.64 icon models: what Charmwork unmakes gear into (Grave Dust, Spirit Essence, a Witch-Bone Shard,
# a Black Noon Crystal), the six raw stones from the veins, the seven cut gems, a Charm and a companion's carrier.
# Same low-poly vertex-coloured style as build_mats4.py; rendered by render_set.py, painted by append_icons.py mats5.
import bpy, math, sys, os, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import Mesh, vcol_material, tris

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/blend/out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('MatVCol5', 0.55)
coll = bpy.context.scene.collection
pi = math.pi
A = {}
def done(m, yaw=-35, pitch=28, pad=1.08, tilt=0.0):
    ob = m.finish(coll, MAT); ob['yaw'] = yaw; ob['pitch'] = pitch; ob['pad'] = pad; ob['tilt'] = tilt; A[m.name] = ob; return ob

def gravedust():
    # a twist of paper opened on a heap of grey grave dust, a pinch spilled beside it
    m = Mesh('mat_gravedust', 501); R = random.Random(5)
    m.cyl(0.62, 0.04, loc=(0, 0, -0.32), col='#d8ccb0', seg=9, var=0.05, jit=0.05)            # the paper
    for i in range(5):
        a = i * 2 * pi / 5 + 0.3
        m.box((0.32, 0.02, 0.36), loc=(math.cos(a) * 0.5, math.sin(a) * 0.5, -0.18), rot=(0.9 * math.sin(a), -0.9 * math.cos(a), a), col='#cfc2a4', var=0.05)
    m.sphere(0.48, loc=(0, 0, -0.22), scl=(1, 1, 0.6), col='#8e8a80', seg=12, rings=7, var=0.12, jit=0.05)
    for i in range(18):
        a, r = R.uniform(0, 2 * pi), R.uniform(0.1, 0.45)
        m.ico(R.uniform(0.03, 0.06), loc=(math.cos(a) * r, math.sin(a) * r, -0.05 + R.uniform(0, 0.12)), col=R.choice(['#6e6a62', '#a8a298', '#5a5650']), sub=0)
    m.sphere(0.16, loc=(0.62, -0.4, -0.32), scl=(1, 1, 0.45), col='#8a867c', seg=8, rings=4, var=0.1)
    m.box((0.08, 0.06, 0.18), loc=(-0.2, -0.38, 0.02), rot=(0, 0.4, 0.3), col='#e8e0d0')        # a chip of bone in it
    done(m, yaw=-20, pitch=40)

def spiritess():
    # a stoppered glass vial of pale blue spirit, a wisp curling inside
    m = Mesh('mat_spiritess', 502)
    m.cyl(0.26, 0.9, loc=(0, 0, -0.55), col='#bfe6ff', seg=14, var=0.02)                       # glass
    m.cyl(0.235, 0.72, loc=(0, 0, -0.52), col='#5ac8ff', seg=14, r2=0.23)                        # the spirit
    m.sphere(0.26, loc=(0, 0, -0.55), scl=(1, 1, 0.5), col='#5ac8ff', seg=14, rings=5)
    m.cyl(0.11, 0.18, loc=(0, 0, 0.35), col='#cfeaff', seg=10)                                  # neck
    m.cyl(0.14, 0.2, loc=(0, 0, 0.5), col='#8a6a40', seg=10, var=0.06)                          # cork
    m.ring(0.13, 0.025, loc=(0, 0, 0.44), col='#c8a050', seg=12, sides=4)                      # wire
    m.tube([(-0.08, -0.2, -0.45), (0.1, -0.21, -0.25), (-0.05, -0.21, -0.05), (0.08, -0.2, 0.12)], [0.03, 0.025, 0.02, 0.012], col='#e8fbff', sides=5)
    done(m, yaw=-15, pitch=12, tilt=0.18)

def witchbone():
    # a long shard of bone, scratched with glyphs that glow faintly purple
    m = Mesh('mat_witchbone', 503)
    m.tube([(-0.7, 0, -0.55), (-0.2, 0.02, -0.1), (0.25, 0, 0.3), (0.62, -0.02, 0.62)], [0.17, 0.15, 0.11, 0.02], col='#e8dfc8', sides=7, var=0.04)
    m.sphere(0.2, loc=(-0.72, 0, -0.58), scl=(1.2, 1, 0.9), col='#ddd2b8', seg=8, rings=5, var=0.05)
    for t in (0.18, 0.38, 0.58):
        x, z = -0.7 + 1.32 * t, -0.55 + 1.17 * t
        m.box((0.16, 0.02, 0.035), loc=(x, -0.14, z), rot=(0, -0.72, 0.3), col='#b070ff')
        m.box((0.035, 0.02, 0.12), loc=(x + 0.04, -0.14, z), rot=(0, -0.72, 0), col='#b070ff')
    done(m, yaw=-12, pitch=18)

def nooncrystal():
    # a cluster of black crystals with a burning orange heart: the Black Noon, held in a stone
    m = Mesh('mat_nooncrystal', 504); R = random.Random(9)
    m.ico(0.42, loc=(0, 0, -0.55), scl=(1.3, 1.0, 0.45), col='#4a3e36', sub=1, jit=0.06, var=0.08)
    for (x, y, h, r, tl) in [(0, 0, 1.1, 0.2, 0), (-0.28, 0.05, 0.75, 0.15, -0.35), (0.3, -0.05, 0.8, 0.15, 0.4), (0.1, 0.2, 0.6, 0.12, 0.2), (-0.12, -0.22, 0.55, 0.12, -0.25)]:
        m.cyl(r, h * 0.7, loc=(x, y, -0.5), rot=(0, tl, 0), col='#1e1a22', seg=6, var=0.05)
        m.cone(r, h * 0.3, loc=(x + math.sin(tl) * h * 0.7, y, -0.5 + math.cos(tl) * h * 0.7), rot=(0, tl, 0), col='#2a2230', seg=6)
        m.cyl(r * 0.45, h * 0.62, loc=(x - 0.01, y - r * 0.6, -0.45), rot=(0, tl, 0), col='#ff8a2a', seg=6)
    done(m, yaw=-25, pitch=18)

STONES = [('turq', '#3cc4b4', '#6a5a48'), ('garnet', '#b02a30', '#5a4a40'), ('moon', '#dfe6f2', '#6a6660'), ('jet', '#202028', '#7a7068'), ('opal', '#ff7a2a', '#7a6248'), ('blood', '#2e5a2a', '#584a40')]
def rawstone(key, col, rock, seed):
    # a fist of rough rock with the raw stone showing through
    m = Mesh('mat_r_' + key, seed); R = random.Random(seed)
    m.ico(0.6, loc=(0, 0, -0.1), scl=(1.15, 0.9, 0.85), col=rock, sub=1, jit=0.09, var=0.1)
    for i in range(6):
        a, b = R.uniform(-1.2, 1.2), R.uniform(-0.6, 0.7)
        m.ico(R.uniform(0.14, 0.24), loc=(math.sin(a) * 0.5, -0.42 + abs(a) * 0.08, b * 0.55), scl=(1, 0.6, 1), col=col, sub=1, jit=0.04, var=0.12)
    if key == 'blood':
        for i in range(5): m.ico(0.05, loc=(R.uniform(-0.4, 0.4), -0.55, R.uniform(-0.3, 0.4)), col='#c02020', sub=0)
    done(m, yaw=-20, pitch=22)

GEMS = [('turq', '#3cc4b4'), ('garnet', '#c0242c'), ('moon', '#e8eef8'), ('jet', '#3a3a48'), ('opal', '#ff7a2a'), ('bgun', '#3a7a34'), ('blamp', '#3a7a34')]
def cutgem(key, col, seed):
    # a cut stone: a table on top, a crown of facets and a pointed pavilion
    m = Mesh('gem_' + key, seed)
    m.cyl(0.56, 0.16, loc=(0, 0, 0.02), col=col, seg=8, r2=0.36, var=0.06)                     # crown
    m.cyl(0.36, 0.02, loc=(0, 0, 0.18), col=col, seg=8, var=0.04)                               # table
    m.cone(0.56, 0.62, loc=(0, 0, 0.02), rot=(pi, 0, 0), col=col, seg=8, var=0.08)             # pavilion
    m.ico(0.06, loc=(-0.12, -0.2, 0.21), col='#ffffff', sub=0)                                  # a glint
    if key in ('bgun', 'blamp'):
        for (x, y) in [(0.15, -0.3), (-0.2, 0.1), (0.25, 0.15)]: m.ico(0.05, loc=(x, y, 0.19), col='#c02020', sub=0)
    done(m, yaw=-15, pitch=38)

def charmitem():
    # a charm: a little stitched leather pouch on a thong, with a bead, a silver concho and a crow feather
    m = Mesh('item_charm', 520)
    m.sphere(0.36, loc=(0, 0, -0.25), scl=(0.9, 0.55, 1.05), col='#7a4a26', seg=10, rings=7, var=0.08)
    m.cone(0.24, 0.25, loc=(0, 0, 0.12), col='#6a3e1e', seg=8, var=0.06)
    m.ring(0.15, 0.03, loc=(0, 0, 0.12), col='#c03a2a', seg=10, sides=4)                       # the tie
    m.tube([(0, 0, 0.3), (-0.12, 0, 0.55), (0, 0, 0.75), (0.12, 0, 0.55), (0, 0, 0.3)], 0.016, col='#3a2414', sides=4, cap=False)
    m.cyl(0.13, 0.03, loc=(0, -0.21, -0.2), rot=(pi / 2, 0, 0), col='#c8ccd2', seg=10)          # concho
    for i in range(6): a = i * pi / 3; m.ico(0.022, loc=(math.cos(a) * 0.1, -0.235, -0.2 + math.sin(a) * 0.1), col='#e8ecf0', sub=0)
    m.tube([(0.22, -0.05, -0.4), (0.3, -0.05, -0.62)], 0.012, col='#3a2414', sides=4)
    m.ico(0.06, loc=(0.3, -0.05, -0.66), col='#3cc4b4', sub=1)                                  # a turquoise bead
    m.tube([(-0.25, -0.05, -0.35), (-0.45, -0.08, -0.6), (-0.55, -0.1, -0.85)], [0.015, 0.012, 0.006], col='#1a1a20', sides=4)
    for k in range(6):
        t = 0.2 + k * 0.13; m.box((0.12, 0.01, 0.05), loc=(-0.25 - 0.3 * t, -0.09, -0.35 - 0.5 * t), rot=(0, 0.9, 0), col='#24242c')
    done(m, yaw=-15, pitch=18)

def carrier():
    # a companion's carrier: a little slatted crate with a handle and a stencilled tag, two bright eyes in the dark
    m = Mesh('item_petcrate', 521)
    m.box((1.0, 0.7, 0.62), loc=(0, 0, -0.2), col='#3a2a1a')
    for z in (-0.48, -0.2, 0.08):
        m.box((1.06, 0.74, 0.08), loc=(0, 0, z), col='#b08850', var=0.08)
    for x in (-0.5, 0.5):
        for y in (-0.35, 0.35): m.box((0.08, 0.08, 0.66), loc=(x, y, -0.2), col='#8a6638', var=0.05)
    m.tube([(-0.25, 0, 0.12), (-0.18, 0, 0.32), (0.18, 0, 0.32), (0.25, 0, 0.12)], 0.03, col='#5a3a1e', sides=5)
    m.box((0.28, 0.02, 0.16), loc=(0.28, -0.37, -0.34), col='#e8dcb8')
    for x in (-0.14, 0.04): m.ico(0.055, loc=(x, -0.36, -0.06), col='#ffd040', sub=1)
    done(m, yaw=-25, pitch=24)

gravedust(); spiritess(); witchbone(); nooncrystal()
for i, (k, c, r) in enumerate(STONES): rawstone(k, c, r, 505 + i)
for i, (k, c) in enumerate(GEMS): cutgem(k, c, 511 + i)
charmitem(); carrier()
print('MATS5 ASSETS', len(A), 'tris', sum(tris(o) for o in A.values()))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'mats5.blend'))
print('wrote', OUT)
