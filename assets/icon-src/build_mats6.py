# Tombstone: Americana 0.65 icon model: the Brood-Mother's Hourglass (red glass in a black iron frame).
import bpy, math, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import Mesh, vcol_material, tris
OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/blend/out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('MatVCol6', 0.5)
coll = bpy.context.scene.collection
pi = math.pi
m = Mesh('item_hourglass', 601)
for z in (-0.62, 0.62): m.cyl(0.46, 0.1, loc=(0, 0, z - 0.05), col='#1a1414', seg=6)            # the plates
for i in range(3): a = i * 2 * pi / 3; m.cyl(0.035, 1.22, loc=(math.cos(a) * 0.38, math.sin(a) * 0.38, -0.6), col='#2a2020', seg=5)
m.cyl(0.3, 0.52, loc=(0, 0, 0.04), col='#c01818', r2=0.05, seg=12)                             # upper bulb narrowing
m.cyl(0.05, 0.52, loc=(0, 0, -0.52), col='#c01818', r2=0.3, seg=12)                             # lower bulb widening
m.sphere(0.06, loc=(0, 0, 0.02), col='#ff4040', seg=8, rings=4)
m.cone(0.22, 0.14, loc=(0, 0, -0.52), col='#5a0606', seg=10)                                  # a heap of black sand
for i in range(4): m.ico(0.03, loc=(0.12 - i * 0.07, -0.25, 0.3 - i * 0.05), col='#ffd0d0', sub=0)
ob = m.finish(coll, MAT); ob['yaw'] = -20; ob['pitch'] = 12; ob['pad'] = 1.08; ob['tilt'] = 0.0
print('MATS6', tris(ob))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'mats6.blend'))
