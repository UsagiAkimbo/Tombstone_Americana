# Render every mesh in a .blend as an icon-style still (transparent, 3/4 view), one PNG each.
import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import setup_render, frame_object
a = sys.argv[sys.argv.index('--') + 1:]
BLEND, OUT, RES = a[0], a[1], int(a[2]) if len(a) > 2 else 256
ONLY = a[3].split(',') if len(a) > 3 and a[3] else None
SAMPLES = int(a[4]) if len(a) > 4 else 32
bpy.ops.wm.open_mainfile(filepath=BLEND)
os.makedirs(OUT, exist_ok=True)
cam = setup_render(RES, SAMPLES, True)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
for o in meshes: o.hide_render = True
for o in meshes:
    if ONLY and o.name not in ONLY: continue
    o.hide_render = False
    yaw = o.get('yaw', -35.0); pitch = o.get('pitch', 30.0)
    tilt = o.get('tilt', 0.0)
    # tilt in the picture plane: rotate around the camera's view axis
    import mathutils
    a = math.radians(yaw); p = math.radians(pitch)
    view = mathutils.Vector((math.sin(a) * math.cos(p), -math.cos(a) * math.cos(p), math.sin(p)))
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = mathutils.Quaternion(view, -tilt) if tilt else mathutils.Quaternion()
    bpy.context.view_layer.update()
    frame_object(cam, o, yaw, pitch, o.get('pad', 1.1))
    bpy.context.scene.render.filepath = os.path.join(OUT, o.name + '.png')
    bpy.ops.render.render(write_still=True)
    o.hide_render = True
print('rendered', len(meshes))
