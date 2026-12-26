# Blender previews of riders the game built (tools/humanui.js with HUMANDUMP): each OBJ with its painted atlas,
# front and three-quarter views, lit like late afternoon.  -- DIR OUT.png name,name,...
import bpy, math, sys, os
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
DIR, OUT, NAMES = a[0], a[1], a[2].split(',')
ZOOM = len(a) > 3
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 20
try: sc.view_settings.view_transform = 'Standard'
except Exception: pass
w = bpy.data.worlds.new('Sky'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.62, 0.55, 0.48, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
sd = bpy.data.lights.new('Sun', 'SUN'); sd.energy = 3.0; sd.color = (1.0, 0.9, 0.78)
so = bpy.data.objects.new('Sun', sd); sc.collection.objects.link(so); so.rotation_euler = (math.radians(40), 0, math.radians(-35))
from PIL import Image
tiles = []
for n in NAMES:
    for o in list(bpy.data.objects):
        if o.type == 'MESH': bpy.data.objects.remove(o)
    bpy.ops.wm.obj_import(filepath=os.path.join(DIR, n + '.obj'), forward_axis='NEGATIVE_Z', up_axis='Y')
    ob = [o for o in bpy.data.objects if o.type == 'MESH'][0]
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 0.85
    try: b.inputs['Specular IOR Level'].default_value = 0.1
    except Exception: pass
    im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(DIR, n + '.png')); nt.links.new(im.outputs['Color'], b.inputs['Base Color'])
    ob.data.materials.clear(); ob.data.materials.append(m)
    for p in ob.data.polygons: p.use_smooth = True
    for ang in (0, 35, 160):
        cd = bpy.data.cameras.new('C'); cd.type = 'ORTHO'; cd.ortho_scale = 0.75 if ZOOM else 2.7; co = bpy.data.objects.new('C', cd); sc.collection.objects.link(co)
        r = math.radians(ang); hz = float(os.environ.get('HZ', 2.05 if ZOOM else 1.2)); hx = float(os.environ.get('HX', 0)); co.location = (hx + math.sin(r) * 6, -math.cos(r) * 6, hz + 0.05); co.rotation_euler = (Vector((hx, 0, hz)) - co.location).to_track_quat('-Z', 'Y').to_euler()
        sc.camera = co; sc.render.resolution_x, sc.render.resolution_y = (240, 240) if ZOOM else (240, 420); p = '/tmp/rd.png'; sc.render.filepath = p
        bpy.ops.render.render(write_still=True); tiles.append(Image.open(p).convert('RGB'))
cols = 9; rows = (len(tiles) + cols - 1) // cols
TH = tiles[0].size[1]
sheet = Image.new('RGB', (cols * 240, rows * TH), (40, 40, 40))
for i, t in enumerate(tiles): sheet.paste(t, ((i % cols) * 240, (i // cols) * TH))
sheet.save(OUT); print('wrote', OUT)
