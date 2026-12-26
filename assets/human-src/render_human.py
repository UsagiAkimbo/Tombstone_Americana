# Cycles previews of the Blender people: python3 -c "...exec(open('render_human.py').read())" -- BLEND OUT.png SHOW ACTION FRAME [TEX.png]
# SHOW is a comma list of object names to show (body,head are always shown); ACTION/FRAME pose the rig ('-' for rest).
import bpy, math, sys, os
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
BLEND, OUT, SHOW, ACT, FR = a[0], a[1], a[2].split(','), a[3], int(a[4])
TEX = a[5] if len(a) > 5 else None
bpy.ops.wm.open_mainfile(filepath=BLEND)
sc = bpy.context.scene
arm = bpy.data.objects['HumanRig']
mat = bpy.data.materials.new('Prev'); mat.use_nodes = True
nt = mat.node_tree; bs = nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = 0.8
if TEX:
    im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(TEX); im.interpolation = 'Closest'
    nt.links.new(im.outputs['Color'], bs.inputs['Base Color'])
else: bs.inputs['Base Color'].default_value = (0.75, 0.6, 0.5, 1)
for o in bpy.data.objects:
    if o.type == 'MESH':
        o.hide_render = not (o.name in ('body', 'head') or o.name in SHOW)
        o.data.materials.clear(); o.data.materials.append(mat)
if ACT != '-':
    for tr in arm.animation_data.nla_tracks: tr.mute = tr.name != ACT
    sc.frame_set(FR)
else:
    for tr in arm.animation_data.nla_tracks: tr.mute = True
    from mathutils import Quaternion
    for pb in arm.pose.bones: pb.rotation_quaternion = Quaternion(); pb.location = Vector()
    sc.frame_set(1)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24
sc.render.resolution_x, sc.render.resolution_y = 900, 640
w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.6, 0.55, 0.5, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.7
sd = bpy.data.lights.new('Sun', 'SUN'); sd.energy = 3.5
so = bpy.data.objects.new('Sun', sd); sc.collection.objects.link(so); so.rotation_euler = (math.radians(40), 0, math.radians(-30))
cams = []
for i, (ang, dist) in enumerate([(0, 6.0), (90, 6.0), (215, 6.0)]):
    cd = bpy.data.cameras.new('Cam%d' % i); cd.type = 'ORTHO'; cd.ortho_scale = 2.6
    co = bpy.data.objects.new('Cam%d' % i, cd); sc.collection.objects.link(co)
    r = math.radians(ang); co.location = (math.sin(r) * dist, -math.cos(r) * dist, 1.2)
    co.rotation_euler = (Vector((0, 0, 1.15)) - co.location).to_track_quat('-Z', 'Y').to_euler()
    cams.append(co)
from PIL import Image
tiles = []
for i, co in enumerate(cams):
    sc.camera = co; sc.render.resolution_x, sc.render.resolution_y = 300, 640
    p = '/tmp/hprev_%d.png' % i; sc.render.filepath = p; bpy.ops.render.render(write_still=True); tiles.append(Image.open(p))
W = sum(t.width for t in tiles); img = Image.new('RGB', (W, 640)); x = 0
for t in tiles: img.paste(t, (x, 0)); x += t.width
img.save(OUT); print('wrote', OUT)
