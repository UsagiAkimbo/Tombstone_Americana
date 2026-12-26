# Sundown Reach 0.58 fishing props, modelled in headless Blender in the same flat-shaded, vertex-coloured style as the
# food set: a cork bobber, a cane pole with its line wound on, a fish that leaps out of a school, and a can of worms.
# Output: fishing.blend, fishing.glb (one named mesh each). Packed into js/fishing-model.js by pack_meshes.js.
import bpy, math, sys, os, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(globals().get('__file__', 'build_fishing.py'))))
from lib import Mesh, vcol_material, tris, mix
OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/blend/out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('FishVCol', 0.7)
coll = bpy.context.scene.collection
pi = math.pi
ASSETS = {}
def done(m):
    ob = m.finish(coll, MAT); ASSETS[m.name] = ob; return ob

def bobber():
    # a painted cork float: red cap, white belly, a quill through it and a wire eye for the line
    m = Mesh('prop_bobber', 51)
    m.sphere(0.09, loc=(0, 0, 0.0), scl=(1, 1, 0.8), col='#f2ece0', seg=10, rings=4)      # the white belly (half under water)
    m.sphere(0.092, loc=(0, 0, 0.035), scl=(1, 1, 0.62), col='#c8281e', seg=10, rings=4)   # red cap
    m.cyl(0.094, 0.012, loc=(0, 0, 0.03), col='#2a2420', seg=10)                            # painted band
    m.cyl(0.012, 0.2, loc=(0, 0, 0.02), col='#e8d8a8', seg=5)                               # quill
    m.cyl(0.018, 0.02, loc=(0, 0, 0.21), col='#c8281e', seg=6)                              # quill tip
    m.ring(0.016, 0.004, loc=(0, 0, 0.24), rot=(pi / 2, 0, 0), col='#9a9aa0', seg=6, sides=3)  # wire eye
    m.cyl(0.006, 0.1, loc=(0, 0, -0.16), col='#4a4a50', seg=4)                               # shot and hook below
    m.sphere(0.014, loc=(0, 0, -0.16), col='#5a5a60', seg=6, rings=3)
    return done(m)

def rod():
    # a cane pole: bamboo, darker at the joints, tapering to the tip, line wound round the butt, a cork grip
    m = Mesh('prop_rod', 52)
    L = 3.2
    segs = 6
    for i in range(segs):
        z0 = i * L / segs; r0 = 0.03 - i * 0.0035; r1 = r0 - 0.0035
        m.cyl(r0, L / segs, loc=(0, 0, z0), r2=r1, col=mix('#c8a868', '#a88a4a', i / segs), seg=6)
        m.cyl(r0 + 0.004, 0.03, loc=(0, 0, z0 + L / segs - 0.015), col='#6a5030', seg=6)       # joint
    m.cyl(0.036, 0.35, loc=(0, 0, 0.05), col='#8a6a4a', seg=7)                               # cork grip
    for k in range(5): m.ring(0.034, 0.006, loc=(0, 0, 0.5 + k * 0.035), col='#d8d0c0', seg=7, sides=3)   # line wound on
    m.ring(0.012, 0.003, loc=(0, 0, L - 0.01), rot=(pi / 2, 0, 0), col='#9a9aa0', seg=6, sides=3)       # tip eye
    return done(m)

def leaper():
    # a fish in mid-leap: spindle body arched, forked tail, fins; silver-olive back, pale belly
    m = Mesh('fish_leap', 53)
    m.sphere(0.16, loc=(0, 0, 0), scl=(2.6, 0.55, 0.9), col='#8a9a7a', seg=10, rings=6, grad=(2, -0.14, 0.14, '#d8e0d8', '#56664a'))
    m.cone(0.11, 0.24, loc=(-0.48, 0, 0), rot=(0, -pi / 2, 0), col='#6a7a5a', seg=5)            # tail stalk
    for s in (-1, 1): m.box((0.16, 0.02, 0.12), loc=(-0.66, 0, s * 0.07), rot=(0, s * 0.6, 0), col='#5a6a4a')   # forked tail
    m.box((0.18, 0.02, 0.1), loc=(0.02, 0, 0.16), rot=(0, 0.3, 0), col='#5a6a4a')               # dorsal fin
    for s in (-1, 1): m.box((0.1, 0.02, 0.05), loc=(0.18, s * 0.08, -0.07), rot=(0.4 * s, 0.2, 0), col='#9aa08a')   # pectorals
    for s in (-1, 1): m.sphere(0.022, loc=(0.36, s * 0.07, 0.04), col='#1a1a14', seg=5, rings=3)  # eyes
    return done(m)

def worms():
    # a can of worms with the lid prised up
    m = Mesh('prop_worms', 54)
    m.cyl(0.13, 0.18, col='#8a9096', seg=10); m.cyl(0.11, 0.02, loc=(0, 0, 0.17), col='#4a3020', seg=10)
    m.cyl(0.135, 0.01, loc=(0.06, 0, 0.21), rot=(0, 0.5, 0), col='#9aa0a6', seg=10)
    rng = random.Random(54)
    for i in range(5):
        a = rng.random() * 6.28; r = rng.random() * 0.07
        m.tube([(math.cos(a) * r, math.sin(a) * r, 0.18), (math.cos(a) * r * 1.2, math.sin(a) * r * 1.2, 0.24), (math.cos(a + 0.6) * r * 1.4, math.sin(a + 0.6) * r * 1.4, 0.2)], [0.012, 0.012, 0.009], col='#b06060', sides=4)
    return done(m)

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
