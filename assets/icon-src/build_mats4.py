# Sundown Reach 0.58 icon models: fish, a fish of legend, the new skin classes (pelt, scaled hide, feathers, slick skin,
# carapace), a tin of worms, the cane pole for the Fishing profession and the Frontier Journal. Same low-poly
# vertex-coloured style as build_mats3.py; rendered by render_set.py, painted by append_icons.py mats4.
import bpy, math, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import Mesh, vcol_material, tris

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/blend/out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('MatVCol4', 0.7)
coll = bpy.context.scene.collection
pi = math.pi
A = {}
def done(m, yaw=-35, pitch=28, pad=1.08, tilt=0.0):
    ob = m.finish(coll, MAT); ob['yaw'] = yaw; ob['pitch'] = pitch; ob['pad'] = pad; ob['tilt'] = tilt; A[m.name] = ob; return ob

def fish(name, seed, back, belly, fin, eye='#f0e0a0', glow=None, whiskers=False):
    # a fish lying on its side: a body of stacked rings, a forked tail, a dorsal fin and an eye
    m = Mesh(name, seed)
    prof = [(-0.75, 0.04), (-0.62, 0.13), (-0.4, 0.2), (-0.1, 0.23), (0.2, 0.21), (0.45, 0.15), (0.62, 0.08), (0.72, 0.03)]
    for i, (x, r) in enumerate(prof[:-1]):
        x2, r2 = prof[i + 1]
        m.cyl(r, x2 - x, loc=(x, 0, 0), rot=(0, pi / 2, 0), col=back if i % 2 == 0 else back, r2=r2, seg=12, cap=False, scl=(1.0, 0.55, 1.0), grad=(2, -0.2, 0.2, belly, back))
    m.cone(0.2, 0.32, loc=(-0.8, 0, 0.07), rot=(0, -pi / 2 + 0.5, 0), col=fin, seg=4)
    m.cone(0.2, 0.32, loc=(-0.8, 0, -0.07), rot=(0, -pi / 2 - 0.5, 0), col=fin, seg=4)
    m.box((0.5, 0.02, 0.16), loc=(-0.05, 0, 0.27), rot=(0, 0.1, 0), col=fin)
    m.box((0.22, 0.02, 0.1), loc=(0.05, 0.02, -0.21), rot=(0, -0.3, 0), col=fin)
    m.ico(0.045, loc=(0.5, -0.1, 0.05), col=eye, sub=1)
    m.ico(0.022, loc=(0.52, -0.135, 0.05), col='#101010', sub=0)
    if whiskers:
        for z in (-0.02, -0.06): m.tube([(0.7, -0.05, z), (0.85, -0.08, z - 0.08), (0.95, -0.1, z - 0.2)], 0.012, col='#2a2420', sides=4)
    if glow:
        for p in [(0.1, -0.12, 0.1), (-0.25, -0.11, 0.05), (0.3, -0.11, -0.05), (-0.45, -0.08, -0.02)]: m.ico(0.035, loc=p, col=glow, sub=0)
    done(m, yaw=-8, pitch=12, tilt=0.35)

def framed(name, seed, col, edge, tex):
    # a skin stretched on a little frame of sticks, with a texture laid over it: fur tufts, scales, a wet sheen
    m = Mesh(name, seed)
    for x in (-0.55, 0.55): m.cyl(0.035, 1.3, loc=(x, 0, -0.65), col='#6a4a2a', seg=6)
    for z in (-0.6, 0.6): m.cyl(0.035, 1.25, loc=(-0.625, 0, z), rot=(0, pi / 2, 0), col='#6a4a2a', seg=6)
    m.box((0.86, 0.04, 1.0), col=col, var=0.06, jit=0.02)
    for x, z in [(-0.5, -0.55), (0.5, -0.55), (-0.5, 0.55), (0.5, 0.55)]: m.cyl(0.012, 0.15, loc=(x, -0.03, z), rot=(0.5, 0, 0.6), col='#c8b080', seg=4)
    import random; R = random.Random(seed)
    if tex == 'fur':
        for i in range(46):
            x, z = R.uniform(-0.4, 0.4), R.uniform(-0.46, 0.46)
            m.cone(0.045, 0.12, loc=(x, -0.05, z), rot=(1.3 + R.uniform(-0.3, 0.3), 0, R.uniform(-0.4, 0.4)), col=edge if R.random() < 0.4 else col, seg=4)
    elif tex == 'scale':
        for r in range(8):
            for c in range(6):
                x = -0.36 + c * 0.145 + (0.07 if r % 2 else 0); z = -0.42 + r * 0.12
                if abs(x) < 0.42: m.cyl(0.07, 0.02, loc=(x, -0.035, z), rot=(pi / 2 - 0.25, 0, 0), col=edge if (r + c) % 3 == 0 else col, seg=6)
    elif tex == 'slick':
        for i in range(14):
            x, z = R.uniform(-0.38, 0.38), R.uniform(-0.44, 0.44)
            m.ico(R.uniform(0.03, 0.06), loc=(x, -0.04, z), scl=(1, 0.4, 1.3), col=edge, sub=1)
    done(m, yaw=-24, pitch=22, pad=1.02)

def feathers():
    m = Mesh('mat_feather', 405)
    for i, (a, col, vane) in enumerate([(-0.35, '#e8e0d0', '#5a4a3a'), (0.0, '#3a3a3e', '#1a1a1e'), (0.35, '#a86a3a', '#4a2a16')]):
        L = 1.2 - abs(a) * 0.3
        m.tube([(0, 0, -0.55), (math.sin(a) * L * 0.5, 0, -0.55 + math.cos(a) * L * 0.5), (math.sin(a) * L, 0.05, -0.55 + math.cos(a) * L)], [0.018, 0.014, 0.006], col='#e8dcc0', sides=4)
        for k in range(9):
            t = 0.2 + k * 0.09; w = 0.16 * math.sin(pi * (t - 0.1) / 0.95)
            px, pz = math.sin(a) * L * t, -0.55 + math.cos(a) * L * t
            for s in (-1, 1):
                m.box((w, 0.012, 0.075), loc=(px + math.cos(a) * s * w * 0.5, -0.01 * i, pz - math.sin(a) * s * w * 0.5 - 0.02), rot=(0, a + s * 0.5, 0), col=vane if k % 3 == 2 else col)
    m.cyl(0.06, 0.12, loc=(0, 0, -0.5), col='#8a6a3a', seg=8)
    done(m, yaw=-10, pitch=14)

def carapace():
    m = Mesh('mat_carapace', 406)
    m.sphere(0.6, scl=(1.0, 0.75, 0.5), col='#6a4430', seg=14, rings=8, var=0.05)
    for i in range(4): m.ring(0.6 - i * 0.12, 0.02, loc=(0, 0, 0.08 + i * 0.04), scl=(1.0, 0.75, 1), col='#2a1a12', seg=16, sides=4)
    m.box((1.1, 0.04, 0.03), loc=(0, 0, 0.2), col='#2a1a12')
    for x in (-0.3, 0.3): m.cone(0.05, 0.16, loc=(x, -0.42, 0.05), rot=(pi / 2 + 0.3, 0, 0), col='#3a2418', seg=5)
    done(m, yaw=-20, pitch=48)

def worms():
    m = Mesh('ing_worms', 407)
    m.cyl(0.36, 0.5, loc=(0, 0, -0.3), col='#8a8a8a', seg=16, var=0.04)
    m.cyl(0.33, 0.02, loc=(0, 0, 0.19), col='#3a2a1a', seg=16)                                     # dirt
    m.ring(0.36, 0.02, loc=(0, 0, 0.2), col='#aaaaaa', seg=16, sides=4)
    m.box((0.44, 0.02, 0.22), loc=(0, -0.36, -0.08), col='#c8a050')                                 # label
    for i, (p0, p1, p2) in enumerate([((-0.2, 0, 0.2), (-0.25, -0.15, 0.4), (-0.1, -0.35, 0.45)), ((0.1, 0.05, 0.2), (0.25, -0.05, 0.42), (0.38, -0.25, 0.36)), ((0.0, -0.1, 0.2), (0.05, -0.3, 0.32), (-0.05, -0.5, 0.2))]):
        m.tube([p0, tuple((a+b)/2 for a,b in zip(p0,p1)), p1, tuple((a+b)/2 for a,b in zip(p1,p2)), p2], [0.045, 0.043, 0.04, 0.035, 0.03], col='#c06a6a' if i != 1 else '#a85a5a', sides=6)
    done(m, yaw=-25, pitch=30)

def canepole():
    m = Mesh('prop_canepole', 408)
    m.tube([(-0.8, 0, -0.7), (0, 0, 0.0), (0.8, 0, 0.75)], [0.05, 0.035, 0.016], col='#c8a860', sides=6)
    for t in (0.25, 0.5, 0.72): m.cyl(0.045 - t * 0.03, 0.04, loc=(-0.8 + 1.6 * t, 0, -0.7 + 1.45 * t), rot=(0, -0.83, 0), col='#8a6a30', seg=8)
    m.tube([(0.8, 0, 0.75), (0.75, 0, 0.2), (0.6, 0, -0.35)], 0.006, col='#e8e8e8', sides=3)
    m.sphere(0.11, loc=(0.6, 0, -0.42), scl=(1, 1, 1.2), col='#d02a20', seg=10, rings=6)
    m.sphere(0.112, loc=(0.6, 0, -0.38), scl=(1, 1, 0.6), col='#f0ece0', seg=10, rings=4)
    m.cyl(0.015, 0.12, loc=(0.6, 0, -0.32), col='#d02a20', seg=5)
    done(m, yaw=0, pitch=8)

def journal():
    m = Mesh('prop_journal', 409)
    m.box((0.8, 1.0, 0.24), col='#e8dcb8', var=0.03)                                               # pages
    m.box((0.84, 1.04, 0.04), loc=(0.02, 0, 0.13), col='#6a3a1e', var=0.04)                        # cover
    m.box((0.84, 1.04, 0.04), loc=(0.02, 0, -0.13), col='#5a3018', var=0.04)
    m.box((0.06, 1.04, 0.3), loc=(-0.41, 0, 0), col='#4a2812')                                     # spine
    m.box((0.86, 0.1, 0.32), loc=(0.02, 0.18, 0), col='#3a2010')                                   # strap
    m.cyl(0.06, 0.02, loc=(0.4, 0.18, 0.0), rot=(0, pi / 2, 0), col='#c8a040', seg=10)              # buckle
    m.ring(0.16, 0.02, loc=(0.05, -0.18, 0.155), col='#c8a040', seg=14, sides=4)                     # a stamped star
    m.cone(0.11, 0.01, loc=(0.05, -0.18, 0.15), col='#c8a040', seg=5)
    m.box((0.03, 0.02, 0.4), loc=(-0.1, -0.53, -0.18), col='#9a1a1a')                              # ribbon marker
    done(m, yaw=-20, pitch=50)

fish('ing_fish', 401, '#5a6a4a', '#d8d0a8', '#3a4a30', whiskers=True)
fish('ing_legendfish', 402, '#4a5a7a', '#c8d8e8', '#7ac0e0', eye='#a0ffe0', glow='#a0f0ff')
framed('mat_pelt', 403, '#8a6a4a', '#5a3e28', 'fur')
framed('mat_scale', 404, '#4a6a3a', '#2a3a20', 'scale')
framed('mat_slick', 410, '#3a4a4a', '#9ab8b8', 'slick')
feathers(); carapace(); worms(); canepole(); journal()
print('MATS4 ASSETS', len(A), 'tris', sum(tris(o) for o in A.values()))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'mats4.blend'))
print('wrote', OUT)
