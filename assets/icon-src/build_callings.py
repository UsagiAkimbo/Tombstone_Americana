# Sundown Reach 0.59 icon models for the Union Soldier, the Confederate Soldier and the Mad Scientist: rifle-muskets with
# bayonets, a Spencer carbine, a galvanic rod, a kepi and a slouch hat, a bugle, a canister of shot, a Leyden jar, a
# tonic bottle, a Tesla coil, an entrenching spade and a field drum. Same low-poly vertex-coloured style as the other
# icon models; rendered by render_set.py, painted by append_icons.py callings.
import bpy, math, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import Mesh, vcol_material, tris

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/blend/out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('MatVColC', 0.6)
coll = bpy.context.scene.collection
pi = math.pi
A = {}
WOOD, DARKW, STEEL, BRASS, IRON = '#7a4a26', '#4e2e16', '#b8bcc4', '#d8a848', '#3a3a40'
def done(m, yaw=-35, pitch=28, pad=1.08, tilt=0.0):
    ob = m.finish(coll, MAT); ob['yaw'] = yaw; ob['pitch'] = pitch; ob['pad'] = pad; ob['tilt'] = tilt; A[m.name] = ob; return ob

def rifle(name, seed, stock, bayonet=True, short=False):
    # lying along x: butt at -x, muzzle at +x; barrel bands and a lock plate; a socket bayonet past the muzzle
    m = Mesh(name, seed)
    L = 1.2 if short else 1.7
    m.box((0.5, 0.06, 0.16), loc=(-L / 2 - 0.05, 0, -0.03), rot=(0, 0.08, 0), col=stock, var=0.04)       # butt
    m.box((L * 0.62, 0.05, 0.07), loc=(-0.05, 0, 0.02), col=stock, var=0.04)                              # fore-stock
    m.cyl(0.022, L, loc=(-L / 2 + 0.25, 0, 0.065), rot=(0, pi / 2, 0), col=IRON, seg=8)                  # barrel
    for x in ((-0.2, 0.2) if short else (-0.25, 0.15, 0.5)): m.box((0.03, 0.07, 0.1), loc=(x, 0, 0.04), col=BRASS if stock == '#8a5a30' else STEEL)
    m.box((0.14, 0.07, 0.07), loc=(-L / 2 + 0.38, 0, 0.03), col=STEEL)                                    # lock plate
    m.box((0.03, 0.04, 0.08), loc=(-L / 2 + 0.36, 0, -0.04), rot=(0, 0.4, 0), col=IRON)                   # trigger guard
    m.cone(0.025, 0.08, loc=(-L / 2 + 0.42, 0, 0.11), rot=(0, -0.6, 0), col=IRON, seg=6)                  # hammer
    if bayonet:
        bx = -L / 2 + 0.25 + L
        m.cyl(0.03, 0.08, loc=(bx - 0.04, 0, 0.065), rot=(0, pi / 2, 0), col=STEEL, seg=8)
        m.box((0.55, 0.012, 0.035), loc=(bx + 0.26, 0, 0.075), col='#e0e4ec')
        m.cone(0.025, 0.08, loc=(bx + 0.57, 0, 0.075), rot=(0, pi / 2, 0), col='#e0e4ec', seg=4)
    if short:   # a Spencer: tube magazine in the butt and a lever
        m.cyl(0.018, 0.4, loc=(-L / 2 - 0.25, 0, -0.06), rot=(0, pi / 2, 0), col=IRON, seg=6)
        m.ring(0.06, 0.012, loc=(-L / 2 + 0.34, 0, -0.07), rot=(pi / 2, 0, 0), col=IRON, seg=10, sides=4)
    done(m, yaw=-4, pitch=18, tilt=0.5)

def galvrod():
    m = Mesh('wpn_galvrod', 503)
    m.cyl(0.04, 1.4, loc=(-0.7, 0, 0), rot=(0, pi / 2, 0), col=DARKW, seg=8)
    for i in range(14): m.ring(0.07, 0.02, loc=(0.1 + i * 0.03, 0, 0), rot=(0, pi / 2, 0), col='#c87a3a', seg=10, sides=4)
    m.sphere(0.07, loc=(-0.05, 0, 0), col=BRASS, seg=10, rings=6); m.sphere(0.07, loc=(0.6, 0, 0), col=BRASS, seg=10, rings=6)
    m.cyl(0.012, 0.2, loc=(0.66, 0, 0), rot=(0, pi / 2, 0), col=STEEL, seg=6)
    m.ico(0.09, loc=(0.92, 0, 0), col='#a0f0ff', sub=1)
    for a in range(5):
        r = 0.18; x = 0.92 + math.cos(a * 1.25) * r; z = math.sin(a * 1.25) * r
        m.tube([(0.92, 0, 0), ((0.92 + x) / 2 + 0.03, 0.02, z / 2 - 0.03), (x, 0, z)], 0.008, col='#c8f8ff', sides=3)
    m.box((0.25, 0.08, 0.08), loc=(-0.72, 0, 0), col='#2a2a2a')
    done(m, yaw=-4, pitch=18, tilt=0.5)

def kepi():
    m = Mesh('prop_kepi', 504)
    m.cyl(0.42, 0.34, loc=(0, 0, 0), col='#2c3c8c', seg=16, r2=0.38)
    m.cyl(0.38, 0.06, loc=(0.08, 0, 0.36), rot=(0, -0.22, 0), col='#30429a', seg=16)
    m.box((0.36, 0.5, 0.03), loc=(0.42, 0, -0.02), rot=(0, 0.22, 0), col='#141414')
    m.cyl(0.43, 0.06, loc=(0, 0, 0.02), col='#141414', seg=16, cap=False)
    m.box((0.02, 0.24, 0.14), loc=(0.43, 0, 0.16), col=BRASS)            # the bugle badge
    done(m, yaw=-40, pitch=20)

def slouch():
    m = Mesh('prop_slouchgray', 505)
    m.cyl(0.8, 0.04, loc=(0, 0, 0), col='#6e6a5e', seg=20, var=0.03)
    for i in range(20):
        a = i / 20 * 2 * pi; m.box((0.1, 0.12, 0.03), loc=(math.cos(a) * 0.76, math.sin(a) * 0.76, -0.05 - 0.04 * math.cos(a)), rot=(0, 0.3 * math.cos(a), a), col='#6a665a')
    m.cyl(0.36, 0.42, loc=(0, 0, 0.02), col='#77736a', seg=14, r2=0.3)
    m.cyl(0.37, 0.07, loc=(0, 0, 0.06), col='#3a2a1a', seg=14)
    m.box((0.02, 0.14, 0.14), loc=(0.37, 0, 0.14), col='#a8a8b0')         # a pewter star
    done(m, yaw=-30, pitch=28)

def bugle():
    m = Mesh('prop_bugle', 506)
    pts = [(-0.5, 0, 0.1)] + [(-0.5 + 0.9 * t, 0.25 * math.sin(t * pi * 2), 0.18 * math.cos(t * pi * 2)) for t in [i / 10 for i in range(1, 11)]]
    m.tube(pts, [0.035] * len(pts), col=BRASS, sides=7)
    m.cone(0.22, 0.4, loc=(0.6, 0, 0.18), rot=(0, -pi / 2, 0), col=BRASS, seg=14)
    m.cyl(0.05, 0.12, loc=(-0.56, 0, 0.1), rot=(0, pi / 2, 0), col='#c89838', seg=8)
    m.tube([(-0.3, 0, 0.2), (0.0, -0.1, 0.45), (0.3, 0, 0.2)], 0.015, col='#c83030', sides=4)   # the cord
    done(m, yaw=-20, pitch=20)

def canister():
    m = Mesh('prop_canister', 507)
    m.cyl(0.36, 0.7, loc=(0, 0, -0.35), col='#8a8a8e', seg=14, var=0.04)
    m.cyl(0.4, 0.08, loc=(0, 0, -0.4), col='#5a4a3a', seg=14)            # the wooden sabot
    import random; R = random.Random(7)
    for i in range(12):
        a = R.random() * 2 * pi; r = R.random() * 0.25
        m.sphere(0.08, loc=(math.cos(a) * r + 0.4, math.sin(a) * r, 0.35 + R.random() * 0.25), col='#3a3a3e', seg=6, rings=4)
    done(m, yaw=-30, pitch=24)

def leyden():
    m = Mesh('prop_leyden', 508)
    m.cyl(0.32, 0.8, loc=(0, 0, -0.4), col='#a8d8e0', seg=16)
    m.cyl(0.33, 0.45, loc=(0, 0, -0.42), col='#b8b8c0', seg=16)            # the foil coat
    m.cyl(0.26, 0.08, loc=(0, 0, 0.4), col=DARKW, seg=14)
    m.cyl(0.02, 0.5, loc=(0, 0, 0.44), col=BRASS, seg=6); m.sphere(0.09, loc=(0, 0, 0.98), col=BRASS, seg=10, rings=6)
    done(m, yaw=-30, pitch=20)

def tonic():
    m = Mesh('prop_tonic', 509)
    m.cyl(0.28, 0.7, loc=(0, 0, -0.45), col='#40b888', seg=14, var=0.03)
    m.cyl(0.28, 0.2, loc=(0, 0, 0.25), col='#40b888', seg=14, r2=0.1)
    m.cyl(0.1, 0.25, loc=(0, 0, 0.45), col='#40b888', seg=10)
    m.cyl(0.11, 0.12, loc=(0, 0, 0.7), col='#b08050', seg=10)
    m.box((0.02, 0.36, 0.3), loc=(0.28, 0, -0.1), col='#e8dcb8')
    done(m, yaw=-30, pitch=18)

def coil():
    m = Mesh('prop_coil', 510)
    m.cyl(0.45, 0.12, loc=(0, 0, -0.65), col=DARKW, seg=16)
    m.cyl(0.18, 0.9, loc=(0, 0, -0.55), col='#c87a3a', seg=12)
    for i in range(16): m.ring(0.19, 0.012, loc=(0, 0, -0.5 + i * 0.055), col='#e08a40', seg=12, sides=4)
    m.ring(0.32, 0.12, loc=(0, 0, 0.45), col='#c8ccd4', seg=18, sides=8)   # the torus top load
    m.sphere(0.1, loc=(0, 0, 0.45), col='#c8ccd4', seg=10, rings=6)
    done(m, yaw=-30, pitch=22)

def spade():
    m = Mesh('prop_spade', 511)
    m.cyl(0.035, 1.0, loc=(0, 0, -0.1), col=WOOD, seg=8)
    m.box((0.3, 0.04, 0.08), loc=(0, 0, 0.9), col=WOOD)
    m.box((0.34, 0.03, 0.42), loc=(0, 0, -0.35), col=IRON)
    m.cone(0.17, 0.14, loc=(0, 0, -0.62), rot=(pi, 0, 0), col=IRON, seg=4, scl=(1, 0.18, 1))
    done(m, yaw=-20, pitch=12, tilt=-0.35)

def drum():
    m = Mesh('prop_drum', 512)
    m.cyl(0.5, 0.5, loc=(0, 0, -0.25), col='#2a3a7a', seg=18)
    for z in (-0.25, 0.25): m.cyl(0.52, 0.06, loc=(0, 0, z - 0.03), col='#8a2a20', seg=18)
    m.cyl(0.49, 0.02, loc=(0, 0, 0.27), col='#e8e0c8', seg=18)
    for i in range(8):
        a = i / 8 * 2 * pi; m.tube([(math.cos(a) * 0.51, math.sin(a) * 0.51, -0.22), (math.cos(a + 0.4) * 0.51, math.sin(a + 0.4) * 0.51, 0.22)], 0.008, col='#e8dcb8', sides=3)
    m.box((0.02, 0.28, 0.2), loc=(0.51, 0, 0), col=BRASS)
    for sx in (-1, 1): m.cyl(0.02, 0.8, loc=(sx * 0.15, 0.2, 0.32), rot=(0.4, sx * 0.5, 0), col=WOOD, seg=6)
    done(m, yaw=-30, pitch=30)

rifle('wpn_springfield', 501, '#5a3a20')
rifle('wpn_enfield', 502, '#8a5a30')
rifle('wpn_spencer', 513, '#6a4428', bayonet=False, short=True)
galvrod(); kepi(); slouch(); bugle(); canister(); leyden(); tonic(); coil(); spade(); drum()
print('CALLINGS ASSETS', len(A), 'tris', sum(tris(o) for o in A.values()))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'callings.blend'))
print('wrote', OUT)
