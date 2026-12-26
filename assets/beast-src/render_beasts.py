# Cycles CPU preview renders of one beast: side and three-quarter stills and a strip of its clips.
# python3 -c "import sys;sys.argv=['b','--',BLEND,OUTDIR,'turn|poses|all'];exec(open('render_beasts.py').read())"
import bpy, math, sys, os, json
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
BLEND, OUT = args[0], args[1]
MODE = args[2] if len(args) > 2 else 'all'
bpy.ops.wm.open_mainfile(filepath=BLEND)
sc = bpy.context.scene
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
name = arm.name[:-3]
for o in bpy.data.objects:
    if '_LOD' in o.name: o.hide_render = not o.name.endswith('_LOD0')
lod0 = [o for o in bpy.data.objects if o.name.endswith('_LOD0')][0]
zs = [v.co.z for v in lod0.data.vertices]; ys = [v.co.y for v in lod0.data.vertices]
H, Lg, cy = max(zs), max(ys) - min(ys), (max(ys) + min(ys)) / 2
size = max(H * 1.25, Lg * 0.75)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24
try: sc.cycles.use_denoising = True
except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = 480, 360
try: sc.view_settings.view_transform = 'AgX'
except Exception: sc.view_settings.view_transform = 'Filmic'
w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.55, 0.42, 0.32, 1); bg.inputs['Strength'].default_value = 0.6
bpy.ops.mesh.primitive_plane_add(size=60)
gr = bpy.context.active_object
gm = bpy.data.materials.new('Ground'); gm.use_nodes = True
gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.42, 0.33, 0.24, 1)
gr.data.materials.append(gm)
sd = bpy.data.lights.new('Sun', 'SUN'); sd.energy = 4.0; sd.color = (1.0, 0.85, 0.68); sd.angle = 0.1
so = bpy.data.objects.new('Sun', sd); sc.collection.objects.link(so); so.rotation_euler = (math.radians(50), 0, math.radians(35))
fl = bpy.data.lights.new('Fill', 'AREA'); fl.energy = 120 * size * size; fl.size = 4 * size; fl.color = (0.7, 0.8, 1.0)
fo = bpy.data.objects.new('Fill', fl); sc.collection.objects.link(fo); fo.location = (-3 * size, 2 * size, 2.5 * size)
fo.rotation_euler = (Vector((0, cy, H * 0.5)) - fo.location).to_track_quat('-Z', 'Y').to_euler()
cd = bpy.data.cameras.new('Cam'); cd.lens = 55
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
def shoot(angle_deg, path):
    a = math.radians(angle_deg); t = Vector((0, cy, H * 0.5)); dist = 2.4 * size
    cam.location = t + Vector((math.sin(a) * dist, -math.cos(a) * dist, 0.55 * size))
    cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
ad = arm.animation_data
for tr in ad.nla_tracks: tr.mute = True
def pose(action, frame):
    ad.action = bpy.data.actions[action]
    try:
        if ad.action.slots: ad.action_slot = ad.action.slots[0]
    except Exception: pass
    sc.frame_set(frame)
os.makedirs(OUT, exist_ok=True)
if MODE in ('all', 'turn'):
    pose('idle', 1)
    for ang in (90, 35):
        shoot(ang, os.path.join(OUT, '%s_turn_%03d.png' % (name, ang)))
if MODE in ('all', 'poses'):
    for act, fr in (('walk', 5), ('run', 4), ('attack', 11), ('death', 31), ('howl', 34)):
        if act not in bpy.data.actions: continue
        n = int(bpy.data.actions[act].frame_range[1])
        pose(act, min(fr, n))
        shoot(70 if act != 'death' else 40, os.path.join(OUT, '%s_pose_%s.png' % (name, act)))
