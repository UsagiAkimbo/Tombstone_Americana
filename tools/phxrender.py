# Blender preview of a region dumped by phxdump.js: vertex-coloured meshes, instanced props as linked copies,
# a low sun and sky, rendered with Cycles on the CPU. Usage: blender -b -P phxrender.py -- dump.json out.png cam
import bpy, json, sys, math, mathutils
a = sys.argv[sys.argv.index('--') + 1:]
D = json.load(open(a[0])); OUT = a[1]; CAM = a[2] if len(a) > 2 else 'plaza'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def mat(name, emit=None, alpha=1.0, base=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']
    bs.inputs['Roughness'].default_value = 0.85
    if base is None:
        ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'; nt.links.new(ca.outputs['Color'], bs.inputs['Base Color'])
    else: bs.inputs['Base Color'].default_value = (*base, 1)
    if emit is not None:
        bs.inputs['Emission Color'].default_value = (*emit, 1); bs.inputs['Emission Strength'].default_value = 1.5
    if alpha < 1: bs.inputs['Alpha'].default_value = alpha
    return m
def srgb(c): return [(v / 255) ** 2.2 for v in c]
def make_mesh(name, pos, col, mc):
    me = bpy.data.meshes.new(name); n = len(pos) // 9
    verts = [(pos[i], -pos[i + 2], pos[i + 1]) for i in range(0, len(pos), 3)]
    faces = [(i * 3, i * 3 + 1, i * 3 + 2) for i in range(n)]
    me.from_pydata(verts, [], faces); me.update()
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for i, lp in enumerate(me.loops):
        vi = lp.vertex_index
        c = col[vi * 3: vi * 3 + 3] if col else [255, 255, 255]
        ca.data[i].color = (*[((c[k] / 255) * mc[k]) ** 2.2 if col else mc[k] ** 2.2 for k in range(3)], 1)
    return me
for i, m in enumerate(D['meshes']):
    me = make_mesh('m%d' % i, m['pos'], m['col'], m['mc'])
    ob = bpy.data.objects.new('m%d' % i, me); sc.collection.objects.link(ob)
    g = m['glow']
    if m['tr']:   # water: dark, glossy, opaque in the preview (the game blends it)
        wm = mat('water%d' % i, base=[v ** 2.2 for v in m['mc']]); wm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.12; ob.data.materials.append(wm)
    elif g: ob.data.materials.append(mat('glow%d' % i, emit=(((g >> 16) & 255) / 255 * 0.6, ((g >> 8) & 255) / 255 * 0.5, (g & 255) / 255 * 0.3)))
    else: ob.data.materials.append(mat('mat%d' % i))
    M = m['mw']; ob.matrix_world = mathutils.Matrix(((M[0], M[4], M[8], M[12]), (M[1], M[5], M[9], M[13]), (M[2], M[6], M[10], M[14]), (0, 0, 0, 1)))
    # three.js y-up to Blender z-up already done on verts; translation from the matrix too
    t = ob.matrix_world.translation.copy(); ob.matrix_world = mathutils.Matrix.Translation((t.x, -t.z, t.y))
for j, s in enumerate(D['inst']):
    me = make_mesh('i%d' % j, s['pos'], s['col'], [1, 1, 1])
    g = s['glow']
    for k, M in enumerate(s['m']):
        c = s['c'][k] if s['c'] else [255, 255, 255]
        mm = mathutils.Matrix(((M[0], M[4], M[8], M[12]), (M[1], M[5], M[9], M[13]), (M[2], M[6], M[10], M[14]), (0, 0, 0, 1)))
        conv = mathutils.Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
        ob = bpy.data.objects.new('i%d_%d' % (j, k), me); sc.collection.objects.link(ob)
        ob.matrix_world = conv @ mm @ conv.inverted()
        ob.color = (*srgb(c), 1)
    mt = bpy.data.materials.new('im%d' % j); mt.use_nodes = True; nt = mt.node_tree; bs = nt.nodes['Principled BSDF']
    oi = nt.nodes.new('ShaderNodeObjectInfo'); mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
    if s['col']:
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; nt.links.new(vc.outputs['Color'], mix.inputs['A'])
    else: mix.inputs['A'].default_value = (*[v ** 2.2 for v in s['mc']], 1)
    nt.links.new(oi.outputs['Color'], mix.inputs['B']); nt.links.new(mix.outputs['Result'], bs.inputs['Base Color'])
    if g: bs.inputs['Emission Color'].default_value = (1, 0.7, 0.35, 1); bs.inputs['Emission Strength'].default_value = 2
    me.materials.append(mt)
# light and sky
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4.2; sun.angle = math.radians(2); so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so)
so.rotation_euler = (math.radians(52), 0, math.radians(-140))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; sky = w.node_tree.nodes.new('ShaderNodeTexSky')
try: sky.sky_type = 'NISHITA'; sky.sun_elevation = math.radians(30); sky.sun_rotation = math.radians(220)
except Exception: pass
w.node_tree.links.new(sky.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = 0.6
cam = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co; cam.lens = 24; cam.clip_end = 2000
VIEWS = { 'plaza': ((0, 14, 9), (0, -70, 9)), 'aerial': ((150, 230, 150), (0, -20, 0)), 'street': ((-120, 0, 4), (60, 0, 5)), 'north': ((0, -150, 20), (0, -40, 6)) }
eye, look = VIEWS[CAM] if CAM in VIEWS else tuple(tuple(float(v) for v in part.split(',')) for part in CAM.split(':'))
# game coords (x, z, y) to Blender (x, -z, y)
E = mathutils.Vector((eye[0], -eye[1], eye[2])); L = mathutils.Vector((look[0], -look[1], look[2]))
co.location = E; co.rotation_euler = (L - E).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'
try: sc.cycles.use_denoising = True
except Exception: pass
sc.render.resolution_x = 960; sc.render.resolution_y = 540; sc.render.filepath = OUT
sc.view_settings.view_transform = 'AgX' if 'AgX' in [x.name for x in []] else sc.view_settings.view_transform
bpy.ops.render.render(write_still=True)
print('rendered', OUT)
