# Sundown Reach 0.58 fishing props, modelled in headless Blender in the same flat-shaded, vertex-coloured style as the
# food set: a cork bobber, a cane pole with its line wound on, a fish that leaps out of a school, and a can of worms.
# Output: fishing.blend, fishing.glb (one named mesh each). Packed into js/fishing-model.js by pack_meshes.js.
import bpy, math, sys, os, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(globals().get('__file__', 'build_fishing.py'))))
from lib import Mesh, vcol_material, tris, mix, lathe, painted, nugget
from mathutils import Vector
OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/blend/out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('FishVCol', 0.7)
coll = bpy.context.scene.collection
pi = math.pi
ASSETS = {}
def done(m, **kw):
    painted(m, **kw)
    ob = m.finish(coll, MAT); ASSETS[m.name] = ob; return ob

def bobber():
    # a painted cork float: red cap, white belly, a quill through it and a wire eye for the line. z = 0 is the water.
    m = Mesh('prop_bobber', 51)
    lathe(m, [(0, -0.075, '#d8ccb4'), (0.05, -0.064, '#f4ecdc'), (0.085, -0.03, '#f8f0e0'), (0.097, 0.018, '#f8f0e0'), (0.1, 0.028, '#f0c040'), (0.099, 0.042, '#c8241a'),
              (0.086, 0.076, '#e8362a'), (0.052, 0.1, '#ff5a40'), (0.014, 0.11, '#e8d8a8'), (0, 0.112, '#e8d8a8')], seg=10)
    lathe(m, [(0.013, 0.1, '#f0dca8'), (0.012, 0.19, '#c8241a'), (0.022, 0.21, '#e8362a'), (0.014, 0.235, '#e8362a'), (0, 0.236, '#e8362a')], seg=5)   # quill
    m.ring(0.017, 0.0045, loc=(0, 0, 0.252), rot=(pi / 2, 0, 0), col='#c8a040', seg=6, sides=3)      # brass eye
    nugget(m, 0.017, (-0.045, -0.072, 0.068), '#ffc8b8', (1.0, 0.5, 0.8))                             # glint on the paint
    m.cyl(0.006, 0.09, loc=(0, 0, -0.16), col='#5a5a64', seg=4)                                       # shot and hook below
    nugget(m, 0.019, (0, 0, -0.115), '#7a7a84')
    m.ring(0.02, 0.004, loc=(0.02, 0, -0.16), rot=(pi / 2, 0, 0), col='#b8b8c0', seg=8, sides=3, arc=pi * 1.4)
    return done(m, ao=0.35, grad=0.1)

def rod():
    # a cane pole: bamboo with swollen joints, tapering to the tip, rawhide grip, a brass reel and the line wound on
    m = Mesh('prop_rod', 52)
    L = 3.2
    segs = 6
    for i in range(segs):
        z0 = i * L / segs; r0 = 0.033 - i * 0.0038; r1 = r0 - 0.0038
        m.cyl(r0, L / segs, loc=(0, 0, z0), r2=r1, col=mix('#e8c060', '#b89040', i / segs) if i % 2 == 0 else mix('#d8ac50', '#a88038', i / segs), seg=6, cap=False)
        lathe(m, [(r1 + 0.001, z0 + L / segs - 0.025, '#6a4820'), (r1 + 0.007, z0 + L / segs - 0.008, '#8a6430'), (r1 + 0.001, z0 + L / segs + 0.01, '#8a6430')], seg=6)
    lathe(m, [(0, 0.0, '#5a3418'), (0.048, 0.005, '#c8963c'), (0.046, 0.05, '#7a3c1c'), (0.042, 0.12, '#9a5428'), (0.042, 0.19, '#7a3c1c'), (0.042, 0.26, '#9a5428'),
              (0.042, 0.33, '#7a3c1c'), (0.046, 0.4, '#c8963c'), (0.032, 0.43, '#c8963c')], seg=7)
    m.cyl(0.055, 0.04, loc=(0.032, 0, 0.47), rot=(0, pi / 2, 0), col='#d8a840', seg=9)               # reel
    m.cyl(0.02, 0.055, loc=(0.03, 0, 0.47), rot=(0, pi / 2, 0), col='#6a4a20', seg=6)
    m.tube([(0.085, 0, 0.47), (0.095, -0.05, 0.44)], 0.008, col='#e8e0d0', sides=3)                   # crank
    for k in range(4): m.ring(0.033, 0.007, loc=(0, 0, 0.58 + k * 0.03), col='#f0e8d4' if k % 2 else '#c84030', seg=6, sides=3)
    for z in (1.6, 2.4): m.ring(0.024, 0.004, loc=(0.024, 0, z), rot=(pi / 2, 0, 0), col='#c8a040', seg=5, sides=3)
    m.ring(0.015, 0.004, loc=(0, 0, L - 0.01), rot=(pi / 2, 0, 0), col='#c8a040', seg=5, sides=3)    # tip eye
    return done(m, ao=0.3, grad=0.05)

def fin(m, pts, th, col, edge=None):
    a = [m.bm.verts.new((x, th / 2, z)) for x, z in pts]; b = [m.bm.verts.new((x, -th / 2, z)) for x, z in pts]
    from lib import lin
    def face(vs, c):
        f = m.bm.faces.new(vs)
        for l in f.loops: l[m.col] = lin(c)
    face(a, col); face(list(reversed(b)), col)
    for i in range(len(pts)):
        j = (i + 1) % len(pts); face((a[i], b[i], b[j], a[j]), edge or col)

def leaper():
    # a fish in mid-leap, nose along +X: a deep-bellied body, olive back, rosy flank, spiny red-tinged fins
    m = Mesh('fish_leap', 53)
    st = [(-0.5, 0.03, 0.035, 0.02), (-0.36, 0.055, 0.065, 0.015), (-0.16, 0.085, 0.13, 0.0), (0.06, 0.095, 0.16, -0.005), (0.24, 0.085, 0.135, 0.0), (0.37, 0.055, 0.085, -0.005), (0.45, 0.012, 0.02, -0.012)]
    seg = 10; rings = []
    for x, ry, rz, z in st:
        rings.append([m.bm.verts.new((x, math.cos(2 * pi * i / seg) * ry, z + math.sin(2 * pi * i / seg) * rz)) for i in range(seg)])
    from lib import lin
    def face(vs, c):
        f = m.bm.faces.new(vs)
        for l in f.loops: l[m.col] = lin(c)
    for k in range(len(rings) - 1):
        for i in range(seg):
            j = (i + 1) % seg; up = math.sin(2 * pi * (i + 0.5) / seg)
            c = '#3c5c34' if up > 0.7 else '#76904c' if up > 0.35 else '#e87860' if up > -0.05 else '#f4ecc8'
            face((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]), c)
    face(list(reversed(rings[0])), '#56704a'); face(rings[-1], '#c87850')
    fin(m, [(-0.47, 0.035), (-0.68, 0.19), (-0.76, 0.16), (-0.66, 0.015), (-0.76, -0.13), (-0.68, -0.15), (-0.47, -0.005)], 0.022, '#8a6a30', '#d86838')   # tail
    fin(m, [(-0.18, 0.11), (-0.14, 0.235), (-0.07, 0.2), (-0.01, 0.25), (0.05, 0.215), (0.12, 0.23), (0.17, 0.13)], 0.018, '#6a6428', '#d86838')           # dorsal
    fin(m, [(-0.3, -0.055), (-0.3, -0.15), (-0.16, -0.1)], 0.018, '#d87838')
    for s in (-1, 1):
        m.tube([(0.21, s * 0.084, -0.04), (0.11, s * 0.13, -0.11), (0.03, s * 0.13, -0.12)], [0.03, 0.022, 0.004], col='#e89040', sides=4)   # pectorals
        nugget(m, 0.042, (0.33, s * 0.062, 0.03), '#f8d040', (1, 0.55, 1))
        nugget(m, 0.022, (0.338, s * 0.085, 0.032), '#141410', (1, 0.6, 1))
        m.tube([(0.24, s * 0.082, 0.095), (0.2, s * 0.093, 0.0), (0.24, s * 0.078, -0.09)], 0.008, col='#3c4c2c', sides=3)    # gill plate
        m.tube([(0.445, s * 0.012, -0.022), (0.36, s * 0.062, -0.042)], 0.007, col='#8a3428', sides=3)                        # jaw
        for x, z in ((-0.22, 0.07), (-0.08, 0.1), (0.07, 0.11), (-0.32, 0.045)):
            nugget(m, 0.018, (x, s * (0.075 if x < -0.2 else 0.09), z), '#24301c', (1, 0.4, 0.8))
    return done(m, ao=0.3, grad=0.1)

def worms():
    # a can of worms with the lid prised up
    m = Mesh('prop_worms', 54)
    R = 0.13
    lathe(m, [(0, 0, '#5a6068'), (R + 0.006, 0, '#b8c0c8'), (R, 0.018, '#8a9098'), (R, 0.04, '#e8d8a8'), (R + 0.003, 0.052, '#b83828'), (R + 0.003, 0.11, '#e8d8a8'), (R, 0.122, '#8a9098'),
              (R, 0.165, '#c8d0d8'), (R + 0.008, 0.18, '#c8d0d8'), (R - 0.012, 0.18, '#4a2c18'), (0.07, 0.19, '#5a3820'), (0, 0.205, '#5a3820')], seg=10)
    m.cyl(R, 0.01, loc=(0.2, 0.02, 0.13), rot=(0, 1.15, 0), col='#aab2ba', seg=10)                     # lid hanging open
    rng = random.Random(54)
    for i in range(5):
        a = i * 1.26 + rng.random() * 0.4; r = 0.03 + rng.random() * 0.04
        c = ['#e07880', '#c85c68', '#d86a70'][i % 3]
        pts = [(math.cos(a) * r, math.sin(a) * r, 0.18), (math.cos(a) * r * 1.3, math.sin(a) * r * 1.3, 0.245 + rng.random() * 0.02), (math.cos(a + 0.5) * r * 1.9, math.sin(a + 0.5) * r * 1.9, 0.235), (math.cos(a + 0.8) * r * 2.3, math.sin(a + 0.8) * r * 2.3, 0.19)]
        m.tube(pts, [0.015, 0.017, 0.015, 0.008], col=c, sides=4)
    for i in range(6):
        a = i * 2.4; nugget(m, 0.025, (math.cos(a) * 0.075, math.sin(a) * 0.075, 0.19), '#6a4428')
    return done(m, ao=0.4)

bobber(); rod(); leaper(); worms()
stats = {n: tris(o) for n, o in ASSETS.items()}
print('ASSETS', len(stats), 'total tris', sum(stats.values()), stats)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'fishing.blend'))
kw = dict(filepath=os.path.join(OUT, 'fishing.glb'), export_format='GLB', use_selection=False, export_apply=True, export_normals=False, export_texcoords=False, export_yup=True)
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
print('wrote', OUT)
