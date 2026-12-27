# Small low-poly modelling kit for headless Blender (bpy): primitives into one bmesh per asset, flat-shaded
# vertex colours, light jitter for a hand-made look. Used by the Sundown Reach food and icon builders.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler

def lin(c):
    """'#rrggbb' or (r,g,b) 0-1 sRGB -> linear RGBA"""
    if isinstance(c, str):
        c = c.lstrip('#'); c = tuple(int(c[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return (f(c[0]), f(c[1]), f(c[2]), 1.0)

def shade(c, k):
    if isinstance(c, str):
        c = c.lstrip('#'); c = tuple(int(c[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return tuple(max(0, min(1, v * k)) for v in c)

def mix(a, b, t):
    if isinstance(a, str): a = shade(a, 1)
    if isinstance(b, str): b = shade(b, 1)
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))

def M4(loc=(0, 0, 0), rot=(0, 0, 0), scl=(1, 1, 1)):
    if not isinstance(scl, (tuple, list)): scl = (scl, scl, scl)
    return Matrix.LocRotScale(Vector(loc), Euler(rot).to_quaternion(), Vector(scl))

class Mesh:
    def __init__(self, name, seed=1):
        self.name = name
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.color.new('Col')
        self.rng = random.Random(seed)

    def _paint(self, verts, col, var=0.0, grad=None):
        faces = set()
        for v in verts:
            for f in v.link_faces: faces.add(f)
        for f in faces:
            c = col
            if grad:  # grad = (axis, lo, hi, col_lo, col_hi): colour by face height
                ax, lo, hi, a, b = grad
                t = (f.calc_center_median()[ax] - lo) / max(1e-6, hi - lo)
                c = mix(a, b, max(0, min(1, t)))
            if var:
                k = 1 + (self.rng.random() - 0.5) * 2 * var
                c = shade(c if not isinstance(c, str) else shade(c, 1), k)
            L = lin(c)
            for l in f.loops: l[self.col] = L
        return verts

    def _jit(self, verts, j):
        if not j: return
        for v in verts:
            v.co += Vector((self.rng.uniform(-j, j), self.rng.uniform(-j, j), self.rng.uniform(-j, j)))

    def cyl(self, r1, h, loc=(0, 0, 0), rot=(0, 0, 0), col='#888888', seg=10, r2=None, cap=True, var=0.0, jit=0.0, scl=(1, 1, 1), grad=None):
        r2 = r1 if r2 is None else r2
        m = M4(loc, rot, scl) @ Matrix.Translation((0, 0, h / 2))
        res = bmesh.ops.create_cone(self.bm, cap_ends=cap, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=h, matrix=m)
        vs = res['verts']; self._jit(vs, jit); return self._paint(vs, col, var, grad)

    def box(self, size, loc=(0, 0, 0), rot=(0, 0, 0), col='#888888', var=0.0, jit=0.0, bevel=0.0, grad=None):
        sx, sy, sz = size if isinstance(size, (tuple, list)) else (size, size, size)
        res = bmesh.ops.create_cube(self.bm, size=1.0, matrix=M4(loc, rot, (sx, sy, sz)))
        vs = res['verts']
        if bevel:
            edges = list({e for v in vs for e in v.link_edges})
            r = bmesh.ops.bevel(self.bm, geom=edges + vs, offset=bevel, segments=1, affect='EDGES', profile=0.5)
            vs = list({v for f in r['faces'] for v in f.verts} | set(v for v in vs if v.is_valid))
            vs = [v for v in vs if v.is_valid]
        self._jit(vs, jit); return self._paint(vs, col, var, grad)

    def sphere(self, r, loc=(0, 0, 0), rot=(0, 0, 0), scl=(1, 1, 1), col='#888888', seg=8, rings=6, var=0.0, jit=0.0, grad=None):
        res = bmesh.ops.create_uvsphere(self.bm, u_segments=seg, v_segments=rings, radius=r, matrix=M4(loc, rot, scl))
        vs = res['verts']; self._jit(vs, jit); return self._paint(vs, col, var, grad)

    def ico(self, r, loc=(0, 0, 0), rot=(0, 0, 0), scl=(1, 1, 1), col='#888888', sub=1, var=0.0, jit=0.0, grad=None):
        res = bmesh.ops.create_icosphere(self.bm, subdivisions=sub, radius=r, matrix=M4(loc, rot, scl))
        vs = res['verts']; self._jit(vs, jit); return self._paint(vs, col, var, grad)

    def cone(self, r, h, **kw):
        return self.cyl(r, h, r2=0.0, **kw)

    def ring(self, R, r, loc=(0, 0, 0), rot=(0, 0, 0), col='#888888', seg=12, sides=5, arc=2 * math.pi, var=0.0, scl=(1, 1, 1)):
        """torus (or part of one) around local Z"""
        m = M4(loc, rot, scl); verts = []; grid = []
        n = seg if arc >= 2 * math.pi - 1e-4 else seg + 1
        for i in range(n):
            a = arc * i / seg; row = []
            for j in range(sides):
                b = 2 * math.pi * j / sides
                p = Vector(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)))
                v = self.bm.verts.new(m @ p); row.append(v); verts.append(v)
            grid.append(row)
        for i in range(seg if n == seg else seg):
            a, b = grid[i], grid[(i + 1) % n]
            for j in range(sides):
                self.bm.faces.new((a[j], a[(j + 1) % sides], b[(j + 1) % sides], b[j]))
        return self._paint(verts, col, var)

    def sector(self, r, h, a0, a1, loc=(0, 0, 0), rot=(0, 0, 0), col='#888888', seg=8, col_cut=None, var=0.0):
        """a wedge of a cylinder (pie slice / pie with a slice missing). col_cut colours the cut faces."""
        m = M4(loc, rot)
        c0 = self.bm.verts.new(m @ Vector((0, 0, 0))); c1 = self.bm.verts.new(m @ Vector((0, 0, h)))
        bot, top = [], []
        for i in range(seg + 1):
            a = a0 + (a1 - a0) * i / seg
            bot.append(self.bm.verts.new(m @ Vector((r * math.cos(a), r * math.sin(a), 0))))
            top.append(self.bm.verts.new(m @ Vector((r * math.cos(a), r * math.sin(a), h))))
        faces_side, faces_cut = [], []
        for i in range(seg):
            faces_side.append(self.bm.faces.new((bot[i], bot[i + 1], top[i + 1], top[i])))
            faces_side.append(self.bm.faces.new((c1, top[i], top[i + 1])))
            faces_side.append(self.bm.faces.new((c0, bot[i + 1], bot[i])))
        faces_cut.append(self.bm.faces.new((c0, bot[0], top[0], c1)))
        faces_cut.append(self.bm.faces.new((c0, c1, top[-1], bot[-1])))
        L = lin(col); Lc = lin(col_cut or col)
        for f in faces_side:
            for l in f.loops: l[self.col] = L
        for f in faces_cut:
            for l in f.loops: l[self.col] = Lc
        return [c0, c1] + bot + top

    def tube(self, pts, r, col='#888888', sides=6, cap=True, var=0.0, taper=None):
        """a tube along a polyline (list of points); r float or list"""
        pts = [Vector(p) for p in pts]; rings = []
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
            x = d.cross(up).normalized(); y = d.cross(x).normalized()
            rr = r[i] if isinstance(r, (list, tuple)) else r
            rings.append([self.bm.verts.new(p + (x * math.cos(2 * math.pi * k / sides) + y * math.sin(2 * math.pi * k / sides)) * rr) for k in range(sides)])
        for i in range(len(rings) - 1):
            a, b = rings[i], rings[i + 1]
            for k in range(sides):
                self.bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]))
        if cap:
            self.bm.faces.new(list(reversed(rings[0]))); self.bm.faces.new(rings[-1])
        vs = [v for rg in rings for v in rg]
        return self._paint(vs, col, var)

    def finish(self, collection=None, mat=None):
        bm = self.bm
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(self.name)
        bm.to_mesh(me); bm.free()
        for p in me.polygons: p.use_smooth = False
        if me.color_attributes:
            me.color_attributes.active_color = me.color_attributes[0]; me.color_attributes.render_color_index = 0
        ob = bpy.data.objects.new(self.name, me)
        (collection or bpy.context.scene.collection).objects.link(ob)
        if mat: me.materials.append(mat)
        return ob

def vcol_material(name='VCol', rough=0.85, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'
    nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    return m

def tris(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)

def setup_render(res=128, samples=32, transparent=True):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples
    try: sc.cycles.use_denoising = True
    except Exception: pass
    sc.render.resolution_x = sc.render.resolution_y = res
    sc.render.film_transparent = transparent
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    vt = [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items]
    sc.view_settings.view_transform = 'AgX' if 'AgX' in vt else 'Filmic'
    try: sc.view_settings.look = 'AgX - Punchy' if 'AgX' in vt else 'None'
    except Exception: pass
    sc.view_settings.exposure = 0.25
    w = bpy.data.worlds.new('IconSky'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.42, 0.36, 0.32, 1); bg.inputs['Strength'].default_value = 0.85
    def light(name, kind, energy, col, loc, size=1.0, target=(0, 0, 0.3)):
        d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = col
        if kind == 'AREA': d.size = size
        if kind == 'SUN': d.angle = 0.15
        o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
    light('Key', 'AREA', 480, (1.0, 0.86, 0.68), (-2.2, -2.6, 3.2), 2.2)
    light('Rim', 'AREA', 340, (0.62, 0.76, 1.0), (2.4, 2.2, 2.0), 1.6)
    light('Fill', 'AREA', 110, (1.0, 0.95, 0.9), (2.8, -2.0, 0.6), 3.0)
    cd = bpy.data.cameras.new('IconCam'); cd.lens = 50; cd.type = 'ORTHO'
    cam = bpy.data.objects.new('IconCam', cd); sc.collection.objects.link(cam); sc.camera = cam
    return cam

def frame_object(cam, ob, yaw=-35, pitch=28, pad=1.12):
    """point an ortho camera at an object's bounds from a 3/4 view"""
    bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    c = sum(bb, Vector()) / 8
    a, p = math.radians(yaw), math.radians(pitch)
    d = Vector((math.sin(a) * math.cos(p), -math.cos(a) * math.cos(p), math.sin(p)))
    cam.location = c + d * 10
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    # ortho scale from projected extent
    rot = cam.rotation_euler.to_matrix(); right, up = rot @ Vector((1, 0, 0)), rot @ Vector((0, 1, 0))
    xs = [(v - c).dot(right) for v in bb]; ys = [(v - c).dot(up) for v in bb]
    ext = max(max(xs) - min(xs), max(ys) - min(ys))
    cam.data.ortho_scale = ext * pad
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    cam.location += right * cx + up * cy


# ---------------- 0.73 additions (nothing above changed; holiday and season scripts import this file) ----------------
def lathe(m, profile, seg=12, loc=(0, 0, 0), rot=(0, 0, 0), scl=(1, 1, 1), var=0.0, jit=0.0, phase=0.0):
    """Turn a profile [(radius, z, colour), ...] round local Z into Mesh m. The colour of an entry paints the band that
    starts there; radius 0 closes to a point. Walk the profile bottom-up outside, then down again inside for cups."""
    mat = M4(loc, rot, scl); rings = []
    for r, z, _ in profile:
        if r <= 1e-6:
            rings.append([m.bm.verts.new(mat @ Vector((0, 0, z)))])
        else:
            ring = []
            for i in range(seg):
                a = phase + 2 * math.pi * i / seg
                p = Vector((r * math.cos(a), r * math.sin(a), z))
                if jit: p += Vector((m.rng.uniform(-jit, jit), m.rng.uniform(-jit, jit), m.rng.uniform(-jit, jit)))
                ring.append(m.bm.verts.new(mat @ p))
            rings.append(ring)
    for k in range(len(rings) - 1):
        a, b, col = rings[k], rings[k + 1], profile[k][2]
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1: continue
            vs = (a[0], b[j], b[i]) if len(a) == 1 else (a[i], a[j], b[0]) if len(b) == 1 else (a[i], a[j], b[j], b[i])
            f = m.bm.faces.new(vs)
            c = shade(col, 1 + (m.rng.random() - 0.5) * 2 * var) if var else col
            for l in f.loops: l[m.col] = lin(c)
    return [v for r in rings for v in r]

def _srgb(v):
    return v * 12.92 if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055

def painted(m, ao=0.55, grad=0.2, light=0.14, shadow=0.22, keep=(), seed=7):
    """Hand-painted pass over a finished Mesh's colours, before finish(): occlusion in the creases and at the ground,
    a bottom-to-top gradient, warm sun on the tops and cool violet on the undersides. `keep` lists colours left
    untouched (embers, glowing things)."""
    from mathutils.bvhtree import BVHTree
    bm = m.bm
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.ensure_lookup_table(); bm.verts.index_update(); bm.faces.ensure_lookup_table(); bm.normal_update()
    zs = [v.co.z for v in bm.verts]; z0, z1 = min(zs), max(zs)
    size = max(max(v.co[i] for v in bm.verts) - min(v.co[i] for v in bm.verts) for i in range(3))
    tree = BVHTree.FromBMesh(bm)
    rng = random.Random(seed)
    dirs = []
    while len(dirs) < 24:
        d = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1)))
        if 0.1 < d.length <= 1: dirs.append(d.normalized())
    kept = [lin(c) for c in keep]
    cache = {}                       # one result per vertex and base colour, so packed vertices stay shared
    for f in bm.faces:
        for l in f.loops:
            c = l[m.col]
            if any(abs(c[0] - k[0]) + abs(c[1] - k[1]) + abs(c[2] - k[2]) < 0.03 for k in kept): continue
            key = (l.vert.index, round(c[0], 3), round(c[1], 3), round(c[2], 3))
            if key in cache: l[m.col] = cache[key]; continue
            n = l.vert.normal if l.vert.normal.length > 0.1 else f.normal
            p = l.vert.co + n * (size * 0.012)
            hit = tot = 0
            for d in dirs:
                if d.dot(n) < 0.15: continue
                tot += 1
                reach = size * 0.22
                if tree.ray_cast(p, d, reach)[0] is not None: hit += 1
                elif d.z < -0.05 and (p.z - z0) / -d.z < reach: hit += 1
            occ = hit / tot if tot else 0.0
            h = (l.vert.co.z - z0) / max(1e-6, z1 - z0)
            s = [_srgb(c[0]), _srgb(c[1]), _srgb(c[2])]
            k = 1 - grad * 0.6 + grad * h
            s = [v * k for v in s]
            up = max(0.0, n.z); dn = max(0.0, -n.z)
            warm = (1.0, 0.9, 0.62)
            s = [v + (w - v) * light * up * (0.35 + 0.65 * min(1, v * 1.6)) for v, w in zip(s, warm)]
            violet = (s[0] * 0.5, s[1] * 0.34, s[2] * 0.62 + 0.03)
            t = min(1.0, occ * ao + dn * shadow)
            s = [v + (w - v) * t for v, w in zip(s, violet)]
            s = [round(max(0.0, min(1.0, v)) * 63) / 63 for v in s]
            cache[key] = l[m.col] = lin(tuple(s))
    return m

def nugget(m, r, loc, col, scl=(1, 1, 1), rot=(0, 0, 0)):
    """an 8-triangle pebble: crumbs, beans, speckles, coals"""
    mat = M4(loc, rot, scl)
    v = [m.bm.verts.new(mat @ Vector(p)) for p in ((r, 0, 0), (0, r, 0), (-r, 0, 0), (0, -r, 0), (0, 0, r), (0, 0, -r))]
    L = lin(col)
    for i in range(4):
        for tri in ((v[i], v[(i + 1) % 4], v[4]), (v[(i + 1) % 4], v[i], v[5])):
            f = m.bm.faces.new(tri)
            for l in f.loops: l[m.col] = L
    return v
