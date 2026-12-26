# Cycles CPU preview renders of the wolf: turntable stills and animation poses.
import bpy, math, sys, os
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
BLEND, OUT = args[0], args[1]
MODE = args[2] if len(args) > 2 else 'all'
LOD = int(args[3]) if len(args) > 3 else 0
bpy.ops.wm.open_mainfile(filepath=BLEND)
sc = bpy.context.scene
arm = bpy.data.objects['WolfRig']
for o in bpy.data.objects:
    if o.name.startswith('Wolf_LOD'): o.hide_render = o.name != 'Wolf_LOD%d' % LOD

sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = 48
try: sc.cycles.use_denoising = True
except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = 640, 480
sc.render.film_transparent = False
sc.view_settings.view_transform = 'AgX' if 'AgX' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'

# world: warm dusk sky
w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.55, 0.42, 0.32, 1); bg.inputs['Strength'].default_value = 0.6
# ground
bpy.ops.mesh.primitive_plane_add(size=20)
g = bpy.context.active_object
gm = bpy.data.materials.new('Ground'); gm.use_nodes = True
gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.42, 0.33, 0.24, 1)
gm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1
g.data.materials.append(gm)
# sun
sd = bpy.data.lights.new('Sun', 'SUN'); sd.energy = 4.0; sd.color = (1.0, 0.85, 0.68); sd.angle = 0.1
so = bpy.data.objects.new('Sun', sd); sc.collection.objects.link(so); so.rotation_euler = (math.radians(50), 0, math.radians(35))
fl = bpy.data.lights.new('Fill', 'AREA'); fl.energy = 120; fl.size = 4; fl.color = (0.7, 0.8, 1.0)
fo = bpy.data.objects.new('Fill', fl); sc.collection.objects.link(fo); fo.location = (-3, 2, 2.5)
fo.rotation_euler = (Vector((0, -0.1, 0.7)) - fo.location).to_track_quat('-Z', 'Y').to_euler()

cd = bpy.data.cameras.new('Cam'); cd.lens = 55
cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
def shoot(angle_deg, path, dist=3.4, h=1.05, target=(0, -0.15, 0.62)):
    a = math.radians(angle_deg)
    t = Vector(target)
    cam.location = t + Vector((math.sin(a) * dist, -math.cos(a) * dist, h))
    cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)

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
    for ang in (90, 35, 0, 215):
        shoot(ang, os.path.join(OUT, 'turn_%03d.png' % ang))
if MODE in ('all', 'poses'):
    for act, fr in (('walk', 4), ('run', 4), ('attack', 12), ('death', 30), ('howl', 36)):
        pose(act, fr)
        shoot(70 if act != 'death' else 40, os.path.join(OUT, 'pose_%s.png' % act))
