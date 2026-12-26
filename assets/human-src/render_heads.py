# contact sheet of head close-ups: every hair style (and beard) on its own
import bpy, math, sys
from mathutils import Vector, Quaternion
a = sys.argv[sys.argv.index('--') + 1:]
BLEND, OUT = a[0], a[1]
bpy.ops.wm.open_mainfile(filepath=BLEND)
sc = bpy.context.scene; arm = bpy.data.objects['HumanRig']
for tr in arm.animation_data.nla_tracks: tr.mute = True
for pb in arm.pose.bones: pb.rotation_quaternion = Quaternion(); pb.location = Vector()
def M(c):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = c + (1,); b.inputs['Roughness'].default_value = 0.7; return m
skin, hair = M((0.8, 0.58, 0.45)), M((0.25, 0.15, 0.08))
for o in bpy.data.objects:
    if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(hair if o.name.startswith(('hair', 'beard')) else skin)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 16
w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.8
sd = bpy.data.lights.new('Sun', 'SUN'); sd.energy = 3.5; so = bpy.data.objects.new('Sun', sd); sc.collection.objects.link(so); so.rotation_euler = (math.radians(45), 0, math.radians(-35))
cd = bpy.data.cameras.new('C'); cd.type = 'ORTHO'; cd.ortho_scale = 0.62; co = bpy.data.objects.new('C', cd); sc.collection.objects.link(co); sc.camera = co
hz = max(v.co.z for v in bpy.data.objects['head'].data.vertices) - 0.17
styles = [o.name for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith(('hair', 'beard'))] + ['none']
from PIL import Image, ImageDraw
tiles = []
for st in styles:
    for o in bpy.data.objects:
        if o.type == 'MESH': o.hide_render = not (o.name in ('head', 'body') or o.name == st)
    for ang in (30, 160):
        r = math.radians(ang); co.location = (math.sin(r) * 3, -math.cos(r) * 3, hz + 0.05)
        co.rotation_euler = (Vector((0, 0, hz)) - co.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.resolution_x = sc.render.resolution_y = 200; p = '/tmp/hh.png'; sc.render.filepath = p
        bpy.ops.render.render(write_still=True); im = Image.open(p).convert('RGB'); ImageDraw.Draw(im).text((4, 4), st, fill=(255, 255, 255)); tiles.append(im)
cols = 8; rows = (len(tiles) + cols - 1) // cols
sheet = Image.new('RGB', (cols * 200, rows * 200))
for i, t in enumerate(tiles): sheet.paste(t, ((i % cols) * 200, (i // cols) * 200))
sheet.save(OUT); print('wrote', OUT)
