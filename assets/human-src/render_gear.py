# preview gear on the man: -- BLEND GEAR.json OUT.png hair item,item,... [action frame]
import bpy, math, sys, json
from mathutils import Vector, Quaternion
a = sys.argv[sys.argv.index('--') + 1:]
BLEND, GJ, OUT, HAIR, ITEMS = a[0], a[1], a[2], a[3], a[4].split(',')
ACT, FR = (a[5], int(a[6])) if len(a) > 6 else ('-', 0)
bpy.ops.wm.open_mainfile(filepath=BLEND)
sc = bpy.context.scene; arm = bpy.data.objects['HumanRig']
G = json.load(open(GJ))
def M(c):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = c + (1,); b.inputs['Roughness'].default_value = 0.6; return m
skin, hair, gear = M((0.8, 0.58, 0.45)), M((0.2, 0.12, 0.06)), M((0.35, 0.28, 0.22))
for o in bpy.data.objects:
    if o.type == 'MESH':
        o.data.materials.clear(); o.data.materials.append(hair if o.name.startswith(('hair', 'beard')) else skin)
        o.hide_render = not (o.name in ('body', 'head') or o.name == HAIR)
for it in ITEMS:
    d = G[it]; me = bpy.data.meshes.new(it)
    me.from_pydata([(x, -z, y) for x, y, z in d['v']], [], d['f']); me.update()
    ob = bpy.data.objects.new(it, me); sc.collection.objects.link(ob); me.materials.append(gear)
    vg = ob.vertex_groups.new(name=d['bone']); vg.add(list(range(len(d['v']))), 1.0, 'REPLACE')
    ob.parent = arm; mod = ob.modifiers.new('A', 'ARMATURE'); mod.object = arm
if ACT != '-':
    for tr in arm.animation_data.nla_tracks: tr.mute = tr.name != ACT
    sc.frame_set(FR)
else:
    for tr in arm.animation_data.nla_tracks: tr.mute = True
    for pb in arm.pose.bones: pb.rotation_quaternion = Quaternion(); pb.location = Vector()
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 16
w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.8
sd = bpy.data.lights.new('Sun', 'SUN'); sd.energy = 3.5; so = bpy.data.objects.new('Sun', sd); sc.collection.objects.link(so); so.rotation_euler = (math.radians(45), 0, math.radians(-35))
from PIL import Image
tiles = []
for i, ang in enumerate((25, 120, 220)):
    cd = bpy.data.cameras.new('C%d' % i); cd.type = 'ORTHO'; import os; Z = os.environ.get('GZOOM'); cd.ortho_scale = 0.8 if Z else 2.7; co = bpy.data.objects.new('C%d' % i, cd); sc.collection.objects.link(co)
    r = math.radians(ang); hz = 2.05 if Z else 1.2; co.location = (math.sin(r) * 6, -math.cos(r) * 6, hz + 0.05); co.rotation_euler = (Vector((0, 0, hz)) - co.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co; sc.render.resolution_x, sc.render.resolution_y = (300, 300) if Z else (300, 560); p = '/tmp/gg%d.png' % i; sc.render.filepath = p; bpy.ops.render.render(write_still=True); tiles.append(Image.open(p))
img = Image.new('RGB', (900, tiles[0].size[1])); [img.paste(t, (i * 300, 0)) for i, t in enumerate(tiles)]; img.save(OUT); print('wrote', OUT)
