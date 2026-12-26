# Sundown Reach 0.31 icon models: the new crafting materials (linen, ashweave, brimstone iron, ashback hide, haint coal)
# and a rolled set of Plans. Same low-poly vertex-coloured style; rendered by render_set.py, painted by append_icons.py.
import bpy, math, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import Mesh, vcol_material, tris

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/blend/out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('MatVCol3', 0.75)
coll = bpy.context.scene.collection
pi = math.pi
A = {}
def done(m, yaw=-35, pitch=28, pad=1.08, tilt=0.0):
    ob = m.finish(coll, MAT); ob['yaw'] = yaw; ob['pitch'] = pitch; ob['pad'] = pad; ob['tilt'] = tilt; A[m.name] = ob; return ob

def bolt(name, seed, col, dark, stripe):
    # a bolt of cloth: a fat roll lying down with a loose tail, tied with twine
    m = Mesh(name, seed)
    m.cyl(0.34, 1.1, loc=(-0.55, 0, 0), rot=(0, pi / 2, 0), col=col, seg=18, var=0.04)
    m.cyl(0.2, 1.12, loc=(-0.56, 0, 0), rot=(0, pi / 2, 0), col=dark, seg=14, cap=True)                    # the wound edge shows darker
    m.cyl(0.07, 1.16, loc=(-0.58, 0, 0), rot=(0, pi / 2, 0), col='#3a2a1a', seg=8)                          # the core
    for x in (-0.33, 0.28): m.cyl(0.355, 0.05, loc=(x, 0, 0), rot=(0, pi / 2, 0), col='#a08050', seg=18, cap=False)   # twine
    m.box((0.9, 0.5, 0.025), loc=(0.02, -0.5, -0.3), rot=(0.2, 0, 0.03), col=col, var=0.05)                         # the loose tail
    for i in range(3): m.box((0.9, 0.04, 0.03), loc=(0.02, -0.38 - i * 0.12, -0.27 - i * 0.02), rot=(0.2, 0, 0.03), col=stripe)
    done(m, yaw=-28, pitch=30)

def ore(name, seed, rock, vein, glow=None):
    m = Mesh(name, seed)
    m.ico(0.5, scl=(1.15, 0.9, 0.75), col=rock, sub=1, jit=0.09, var=0.06)
    m.ico(0.3, loc=(0.48, 0.1, -0.12), scl=(1, 0.9, 0.8), col=rock, sub=1, jit=0.07, var=0.06)
    for p in [(0.2, -0.38, 0.12), (-0.3, -0.3, 0.2), (0.05, -0.25, 0.38), (-0.45, -0.1, -0.05), (0.55, -0.12, 0.05), (0.3, -0.2, -0.3)]:
        m.ico(0.1, loc=p, col=vein, sub=0, jit=0.03)
    if glow:
        for p in [(-0.1, -0.42, -0.08), (0.62, -0.05, 0.15)]: m.ico(0.06, loc=p, col=glow, sub=0)
    done(m, yaw=-30, pitch=26)

def hide(name, seed, col, edge):
    # a stretched hide on a little frame of sticks
    m = Mesh(name, seed)
    for x in (-0.55, 0.55): m.cyl(0.035, 1.3, loc=(x, 0, -0.65), col='#6a4a2a', seg=6)
    for z in (-0.6, 0.6): m.cyl(0.035, 1.25, loc=(-0.625, 0, z), rot=(0, pi / 2, 0), col='#6a4a2a', seg=6)
    pts = [(-0.42, -0.52), (-0.5, -0.1), (-0.38, 0.3), (-0.46, 0.5), (0, 0.42), (0.46, 0.5), (0.38, 0.3), (0.5, -0.1), (0.42, -0.52), (0, -0.44)]
    m.box((0.86, 0.04, 1.0), loc=(0, 0, 0), col=col, var=0.06, jit=0.02)
    for x, z in pts: m.ico(0.07, loc=(x, -0.02, z), scl=(1.4, 0.4, 1.1), col=edge, sub=0)
    for x, z in [(-0.5, -0.55), (0.5, -0.55), (-0.5, 0.55), (0.5, 0.55)]: m.cyl(0.012, 0.15, loc=(x, -0.03, z), rot=(0.5, 0, 0.6), col='#c8b080', seg=4)
    done(m, yaw=-24, pitch=22, pad=1.02)

def coal():
    m = Mesh('mat_haint', 305)
    m.ico(0.42, scl=(1.1, 0.95, 0.85), col='#1a1820', sub=1, jit=0.1, var=0.05)
    m.ico(0.28, loc=(-0.42, 0.12, -0.12), col='#22202a', sub=1, jit=0.08)
    for p, s in [((0.1, -0.36, 0.25), 0.16), ((0.32, -0.28, -0.02), 0.12), ((-0.18, -0.34, 0.05), 0.1), ((0.05, -0.18, 0.42), 0.09)]:
        m.cone(s * 0.55, s * 2.2, loc=p, rot=(1.1, 0.2, 0.3), col='#8ae8ff', seg=5)
    done(m, yaw=-30, pitch=24)

def plans():
    m = Mesh('item_plan', 306)
    m.cyl(0.14, 1.05, rot=(0, pi / 2, 0), loc=(-0.525, 0, 0.12), col='#e6d6a8', seg=14, var=0.03)       # rolled sheet
    m.box((0.95, 0.5, 0.01), loc=(0.0, -0.32, -0.04), rot=(0.25, 0, 0), col='#ead9a6', var=0.04)        # the unrolled part
    for i in range(4): m.box((0.6 - i * 0.08, 0.018, 0.012), loc=(-0.12 + i * 0.02, -0.18 - i * 0.09, -0.005 - i * 0.022), rot=(0.25, 0, 0), col='#4a3a2a')   # drawn lines
    m.box((0.22, 0.02, 0.012), loc=(0.3, -0.34, -0.035), rot=(0.25, 0, 0), col='#4a3a2a')
    m.ring(0.07, 0.016, loc=(0.24, -0.27, -0.012), rot=(1.82, 0, 0), col='#3a2a1a', seg=10, sides=4)    # a gear drawn on it
    m.cyl(0.15, 0.06, loc=(-0.03, 0, 0.12), rot=(0, pi / 2, 0), col='#8a1a1a', seg=14, cap=False)         # ribbon
    m.cyl(0.07, 0.04, loc=(0.0, -0.13, 0.12), rot=(pi / 2, 0, 0), col='#a02020', seg=10)                # wax seal
    done(m, yaw=-22, pitch=34)

bolt('mat_linen', 301, '#e2d6b8', '#b8aa8a', '#a89878')
bolt('mat_ashweave', 302, '#6e6862', '#4a4642', '#d06a2a')
ore('mat_brimiron', 303, '#3a2a26', '#d0502a', '#ffb040')
hide('mat_ashhide', 304, '#8a6648', '#4e3424')
coal(); plans()
print('MATS3 ASSETS', len(A), 'tris', sum(tris(o) for o in A.values()))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'mats3.blend'))
print('wrote', OUT)
