# Preview renders of the 0.24 walk-in buildings. Opens out/town/town.blend, adds ground, sky, sun and lamps, renders shots.
import bpy, os, json, math, sys
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('SHOT_OUT', os.path.join(HERE, 'out', 'town', 'shots'))
os.makedirs(OUT, exist_ok=True)
ONLY = os.environ.get('SHOTS', '')
RES = int(os.environ.get('RES', '960')); SAMPLES = int(os.environ.get('SAMPLES', '48'))
T = json.load(open(os.path.join(HERE, 'town.json')))
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, 'out', 'town', 'town.blend'))
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
try: sc.cycles.use_denoising = True
except Exception: pass
sc.render.resolution_x = RES; sc.render.resolution_y = RES * 9 // 16
sc.view_settings.view_transform = 'AgX' if 'AgX' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 88

def g2b(x, y, z): return Vector((x, -z, y))   # game (x, y-up, z) -> Blender

# hide the other map's objects per shot
def show_map(m, interior_of=None, hide_ext=False):
    for ob in bpy.data.objects:
        if ':' not in ob.name or ob.type != 'MESH': continue
        grp = ob.name.split(':')[0]; p = grp.split('/')
        vis = p[0] == m and (p[1] == 'ext' and not hide_ext or p[1] == 'int' and (interior_of is None or p[2] == str(interior_of)))
        ob.hide_render = not vis

# ground
gm = bpy.data.materials.new('Ground'); gm.use_nodes = True
gb = gm.node_tree.nodes['Principled BSDF']; gb.inputs['Base Color'].default_value = (0.42, 0.30, 0.19, 1); gb.inputs['Roughness'].default_value = 1
bpy.ops.mesh.primitive_plane_add(size=1); ground = bpy.context.object; ground.name = 'Ground'; ground.data.materials.append(gm)
ground.scale = (400, 400, 1)
# sky
wd = bpy.data.worlds.new('Sky'); sc.world = wd; wd.use_nodes = True
bg = wd.node_tree.nodes['Background']
try:
    sky = wd.node_tree.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'NISHITA'; sky.sun_elevation = math.radians(32); sky.sun_rotation = math.radians(200)
    wd.node_tree.links.new(sky.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = 0.35
except Exception:
    bg.inputs['Color'].default_value = (0.55, 0.62, 0.75, 1); bg.inputs['Strength'].default_value = 0.8
sun_d = bpy.data.lights.new('Sun', 'SUN'); sun_d.energy = 4.0; sun_d.color = (1.0, 0.9, 0.78); sun_d.angle = math.radians(2)
sun = bpy.data.objects.new('Sun', sun_d); sc.collection.objects.link(sun); sun.rotation_euler = (math.radians(55), 0, math.radians(200))
cam_d = bpy.data.cameras.new('Cam'); cam = bpy.data.objects.new('Cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
lamps = []
def lamp(pos, e=60, col=(1, 0.72, 0.42), r=0.15):
    d = bpy.data.lights.new('L', 'POINT'); d.energy = e; d.color = col; d.shadow_soft_size = r
    o = bpy.data.objects.new('L', d); sc.collection.objects.link(o); o.location = pos; lamps.append(o)
def clear_lamps():
    for o in lamps: bpy.data.objects.remove(o, do_unlink=True)
    lamps.clear()
def look(frm, to, lens=24):
    cam.location = frm; cam_d.lens = lens; cam_d.clip_start = 0.05
    cam.rotation_euler = (Vector(to) - Vector(frm)).to_track_quat('-Z', 'Y').to_euler()
def B(mid):
    m, i = mid.split(':')
    return next(b for b in T[m] if b['id'] == mid)
def local(b, lx, ly, lz):   # building-local -> blender; lz measured inward from the front wall
    zf = b['cz'] + b['face'] * b['d'] / 2
    return g2b(b['cx'] + b['face'] * lx, b['floorY'] + ly, zf - b['face'] * (0.3 + lz))
def interior_lights(b, e=90):
    idp = b['d'] - 0.6
    for it in b['items']:
        if it['t'] in ('lamp', 'chandelier'):
            lamp(g2b(it['x'], b['floorY'] + it.get('y', b['ceil'] - 0.6) - 0.2, it['z']), e)
    lamp(local(b, 0, b['ceil'] - 0.5, idp * 0.3), e * 0.6); lamp(local(b, 0, b['ceil'] - 0.5, idp * 0.75), e * 0.6)

def shot(name, fn):
    if ONLY and name not in ONLY.split(','): return
    clear_lamps(); fn()
    sc.render.filepath = os.path.join(OUT, name + '.jpg'); bpy.ops.render.render(write_still=True); print('rendered', name, flush=True)

def ext_street():
    show_map('zone'); sun.data.energy = 4.0; sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.35
    look(g2b(-46, 4.5, 97), g2b(0, 3, 80), 22)
def ext_south():
    show_map('zone'); look(g2b(44, 4, 102), g2b(5, 3.5, 124), 22)
def ext_dusk():
    show_map('zone'); sun.data.energy = 0.6; sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.08
    for b in T['zone'][:4]:
        lamp(local(b, 0, 3.2, -1.0), 120); lamp(local(b, 0, 2.0, 3), 80)
    look(g2b(26, 3, 101), g2b(-16, 3.5, 82), 24)
def ext_basin():
    show_map('basin'); sun.data.energy = 3.0; look(g2b(36, 5, 166), g2b(-12, 3, 149), 22)
def interior(mid, frm, to, lens=18, e=150):
    def f():
        b = B(mid); m = mid.split(':')[0]; show_map(m, b['id'].split(':')[1])
        sun.data.energy = 3.0; interior_lights(b, e)
        look(local(b, *frm), local(b, *to), lens)
    return f

shot('ext_saltlick_north', ext_street)
shot('ext_saltlick_south', ext_south)
shot('ext_saltlick_dusk', ext_dusk)
shot('ext_cinder_gap', ext_basin)
shot('int_saloon', interior('zone:0', (6.5, 1.8, 1.2), (-3.5, 1.4, 10), 18, 170))
shot('int_store', interior('zone:2', (0.5, 1.8, 1.0), (-1.5, 1.3, 10)))
shot('int_sheriff', interior('zone:1', (3.8, 1.7, 0.8), (-2, 1.2, 10)))
shot('int_church', interior('zone:4', (0, 1.8, 0.8), (0, 1.8, 18), 20))
shot('int_hotel', interior('zone:6', (-5, 1.7, 0.8), (4, 1.4, 11)))
shot('int_bank', interior('zone:7', (-3, 1.7, 0.7), (2, 1.3, 8)))
shot('int_stable', interior('zone:5', (0, 1.8, 0.6), (0, 1.3, 10), 18))
shot('int_station', interior('zone:8', (-7.5, 1.7, 0.8), (6, 1.3, 7)))
shot('int_house', interior('zone:10', (-3.5, 1.6, 0.6), (3, 1.0, 8)))

# ---------------- 0.26: rooms lit the way the game lights them, by day and by night ----------------
# Baked AO is in the vertex colours; Cycles is set to direct light only (no bounces), like the game, with the same
# practical lights (oil lamps, the back bar, altar candles, the stove), the door beam and a warm room ambient.
def game_sources(b):
    L = []
    for it in b['items']:
        if it['t'] in ('lamp', 'chandelier'): L.append(('lamp', g2b(it['x'], b['floorY'] + (it.get('y', b['ceil'] - 0.6)) - 0.35, it['z'])))
        elif it['t'] == 'backbar': L.append(('bar', local(b, it['lx'] + 1.2, 2.1, it['lz'])))
        elif it['t'] == 'stove': L.append(('fire', g2b(it['x'], b['floorY'] + 0.55, it['z'])))
    cand = [it for it in b['items'] if it['t'] == 'candles']
    if cand: L.append(('candle', g2b(sum(i['x'] for i in cand) / len(cand), b['floorY'] + 1.6, sum(i['z'] for i in cand) / len(cand))))
    return L[:4]
COLS = {'lamp': (1.0, 0.71, 0.42), 'bar': (1.0, 0.66, 0.35), 'candle': (1.0, 0.6, 0.25), 'fire': (1.0, 0.48, 0.19)}
POW = {'lamp': 220, 'bar': 120, 'candle': 110, 'fire': 70}
def game_room(mid, frm, to, night, lens=18):
    def f():
        b = B(mid); m = mid.split(':')[0]; show_map(m, b['id'].split(':')[1])
        sc.cycles.max_bounces = 1; sc.cycles.diffuse_bounces = 0; sc.cycles.glossy_bounces = 0
        bgn = sc.world.node_tree.nodes['Background']; bgn.inputs['Strength'].default_value = 0.0 if night else 0.35
        sun.data.energy = 0.0 if night else 4.0
        for k_, p in game_sources(b): lamp(p, POW[k_] * (1.35 if night else 1.0), COLS[k_], 0.12)
        # warm room ambient (the game's hemisphere light indoors): a big soft area light under the ceiling
        a = bpy.data.lights.new('Amb', 'AREA'); a.shape = 'RECTANGLE'; a.size = b['w']; a.size_y = b['d']; a.energy = 160 if not night else 110; a.color = (1.0, 0.82, 0.62)
        ao_ = bpy.data.objects.new('Amb', a); sc.collection.objects.link(ao_); ao_.location = g2b(b['cx'], b['floorY'] + b['ceil'] - 0.05, b['cz']); lamps.append(ao_)
        # the door beam: sunlight by day, moonlight at night
        zf = b['cz'] + b['face'] * b['d'] / 2; dc = b['cx'] + b['face'] * b['door']['lx']
        sd = bpy.data.lights.new('Beam', 'SPOT'); sd.spot_size = 1.6; sd.spot_blend = 0.9; sd.energy = 900 if not night else 300
        sd.color = (1.0, 0.93, 0.8) if not night else (0.5, 0.6, 0.8)
        so = bpy.data.objects.new('Beam', sd); sc.collection.objects.link(so); so.location = g2b(dc, b['floorY'] + 2.6, zf - b['face'] * 0.45); lamps.append(so)
        tgt = g2b(dc, b['floorY'], zf - b['face'] * min(6, (b['d'] - 0.6) * 0.55)); so.rotation_euler = (tgt - so.location).to_track_quat('-Z', 'Y').to_euler()
        gm = bpy.data.materials.get('M_glass')
        if gm:
            bs = gm.node_tree.nodes['Principled BSDF']
            bs.inputs['Emission Color'].default_value = (1.0, 0.95, 0.85, 1) if not night else (0.35, 0.45, 0.75, 1); bs.inputs['Emission Strength'].default_value = 0.15 if not night else 0.04; bs.inputs['Roughness'].default_value = 0.6
        look(local(b, *frm), local(b, *to), lens)
    return f
for nm, mid, frm, to in (('saloon', 'zone:0', (-3.0, 2.0, 12.0), (1.0, 1.2, 0)), ('church', 'zone:4', (0, 1.8, 0.8), (0, 1.8, 18)),
                         ('store', 'zone:2', (2.5, 1.8, 6.0), (-2.5, 1.0, 0.5)), ('hotel', 'zone:6', (-5, 1.7, 0.8), (4, 1.4, 11)), ('sheriff', 'zone:1', (3.8, 1.7, 0.8), (-2, 1.2, 10))):
    shot('lit_' + nm + '_day', game_room(mid, frm, to, False))
    shot('lit_' + nm + '_night', game_room(mid, frm, to, True))
