# Tombstone: Americana 0.72 - seasonal ground scatter, modelled in headless Blender (role 16).
# Six small meshes that js/season-scatter.js draws instanced hundreds of times round the rider, so each one is
# <= 120 triangles: season_snowdrift, season_leafpile, season_wildflowers, season_puddle, season_tumbleweed,
# season_deadgrass. Same style as the holiday decor: low-poly, flat-shaded, vertex colours only, chunky shapes,
# one mesh per asset, base on the ground at z = 0, centred on x = y = 0, front -Y, no _glow parts.
# The game draws these single-sided (front faces only), so every part is either a closed shell seen from above
# ground (spikes, spindles, mounds) or a surface that faces up (leaves, the puddle); each face is wound on purpose
# here (the shared lib's finish() would re-guess the winding of open pieces, so this script finishes its own meshes).
#
# Run:   python3 assets/season-src/build_season_scatter.py -- <outdir> [--previews <dir>]
# Out:   <outdir>/season_scatter.blend, <outdir>/season_scatter.glb, manifest assets/season-src/season_scatter.json
# Pack:  node assets/holiday-src/pack_holiday.js <outdir>/season_scatter.glb js/season-scatter-model.js "// ..."
#        then change HOLIDAY_MODELS to SEASON_MODELS in the output:
#        sed -i 's/window\.HOLIDAY_MODELS = window\.HOLIDAY_MODELS/window.SEASON_MODELS = window.SEASON_MODELS/' js/season-scatter-model.js
# Previews (Cycles CPU, 16 samples, 256 px) and a contact sheet go to the --previews folder.
import bpy, bmesh, math, sys, os, json, random, subprocess
HERE = os.path.dirname(os.path.abspath(globals().get('__file__', 'assets/season-src/build_season_scatter.py')))
FOOD = os.path.join(HERE, '..', 'food-src')
sys.path.insert(0, FOOD)
from lib import Mesh, vcol_material, tris, shade, mix, lin, setup_render, frame_object
from mathutils import Vector, Matrix, Euler
from mathutils.geometry import intersect_ray_tri

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGS[0] if ARGS and not ARGS[0].startswith('--') else '/home/user/wip/season/scatter_out'
PREV = ARGS[ARGS.index('--previews') + 1] if '--previews' in ARGS else None
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('SeasonVCol', 0.9)
try: MAT.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value = 0.25
except Exception: pass
coll = bpy.context.scene.collection
pi = math.pi
ASSETS = {}
BUDGET = 120

# ---------------- helpers (kept here; lib.py is shared and not edited) ----------------
def V(m, p):
    return m.bm.verts.new(Vector(p))

def face(m, vs, col, ref=None, up=None, var=0.0):
    """a face with a chosen winding: its normal points away from ref (a point), or along up (a direction)."""
    f = m.bm.faces.new(vs); f.normal_update()
    c = f.calc_center_median()
    if up is not None:
        if f.normal.dot(Vector(up)) < 0: f.normal_flip()
    elif ref is not None:
        if f.normal.dot(c - Vector(ref)) < 0: f.normal_flip()
    if var: col = shade(col, 1 + (m.rng.random() - 0.5) * 2 * var)
    L = lin(col)
    for l in f.loops: l[m.col] = L
    return f

def seg_point(a, b, p):
    """closest point to p on segment a-b"""
    ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-9, ab.dot(ab))))
    return a + ab * t

def perp(d):
    d = d.normalized(); up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
    x = d.cross(up).normalized(); return x, d.cross(x).normalized()

def spike(m, base, tip, w, t, col, var=0.06):
    """a grass blade / stem / leaf: a flattened 3-sided pyramid from a base triangle on the ground to a tip.
    w = half width across the blade, t = depth; 3 tris, closed from every view above ground."""
    base, tip = Vector(base), Vector(tip)
    d = tip - base; dh = Vector((d.x, d.y, 0))
    out = dh.normalized() if dh.length > 1e-6 else Vector((0, -1, 0))
    side = Vector((-out.y, out.x, 0))
    p1 = V(m, base + side * w); p2 = V(m, base - side * w); p3 = V(m, base - out * t)
    tv = V(m, tip)
    for a, b in ((p1, p2), (p2, p3), (p3, p1)):
        fc = (a.co + b.co + tv.co) / 3
        face(m, (a, b, tv), col, ref=seg_point(base - out * t * 0.33, tip, fc), var=var)

def bent_blade(m, pts, w, t, cols, var=0.05):
    """a blade along a polyline (base, joints..., tip) with a 3-vertex cross-section that narrows to the tip.
    3 tris per segment to the tip, 6 per inner segment."""
    pts = [Vector(p) for p in pts]; n = len(pts); rings = []
    for i in range(n - 1):
        d = (pts[i + 1] - pts[max(i - 1, 0)]); dh = Vector((d.x, d.y, 0))
        out = dh.normalized() if dh.length > 1e-6 else Vector((0, -1, 0))
        side = Vector((-out.y, out.x, 0)); k = 1 - i / (n - 1)
        nrm = d.normalized().cross(side).normalized()           # blade face normal (thin axis)
        rings.append([V(m, pts[i] + side * w * k), V(m, pts[i] - side * w * k), V(m, pts[i] + nrm * t * k)])
    tip = V(m, pts[-1])
    for i in range(n - 1):
        a = rings[i]; col = cols[min(i, len(cols) - 1)]
        if i < n - 2:
            b = rings[i + 1]
            for k in range(3):
                q = (a[k], a[(k + 1) % 3], b[(k + 1) % 3], b[k])
                fc = sum((v.co for v in q), Vector()) / 4
                ax0 = sum((v.co for v in a), Vector()) / 3; ax1 = sum((v.co for v in b), Vector()) / 3
                face(m, q, col, ref=seg_point(ax0, ax1, fc), var=var)
        else:
            for k in range(3):
                q = (a[k], a[(k + 1) % 3], tip)
                fc = sum((v.co for v in q), Vector()) / 3
                ax0 = sum((v.co for v in a), Vector()) / 3
                face(m, q, col, ref=seg_point(ax0, tip.co, fc), var=var)

def finish(m):
    """like lib.Mesh.finish but keeps this script's windings (no recalc_face_normals)."""
    bm = m.bm
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    zmin = min(v.co.z for v in bm.verts)
    if zmin < 0:                                           # nothing below the ground
        for v in bm.verts: v.co.z -= zmin
    if m.name not in ('season_puddle', 'season_snowdrift'):   # 0.73 painted gradient: cool shade below, warm light on top
        zs = [v.co.z for v in bm.verts]; z0, z1 = min(zs), max(zs)
        for f in bm.faces:
            for l in f.loops:
                t = (l.vert.co.z - z0) / max(1e-6, z1 - z0); k = 0.68 + 0.62 * t; c = l[m.col]
                l[m.col] = (min(1, c[0] * k * (0.94 + 0.14 * t)), min(1, c[1] * k), min(1, c[2] * k * (1.12 - 0.24 * t)), 1.0)
    me = bpy.data.meshes.new(m.name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    if me.color_attributes:
        me.color_attributes.active_color = me.color_attributes[0]; me.color_attributes.render_color_index = 0
    ob = bpy.data.objects.new(m.name, me); coll.objects.link(ob); me.materials.append(MAT)
    ASSETS[m.name] = ob
    return ob

def ring_pts(cx, cy, rx, ry, z, n, rng, jr=0.0, jz=0.0, phase=0.0, bend=0.0, wob=None):
    out = []
    for i in range(n):
        a = phase + 2 * pi * i / n
        k = 1 + rng.uniform(-jr, jr) + (wob(a) if wob else 0)
        x = cx + rx * k * math.cos(a); y = cy + ry * k * math.sin(a)
        y += bend * (x / 0.95) ** 2
        out.append(Vector((x, y, z + rng.uniform(-jz, jz))))
    return out

def loft(m, rings, apex, colf):
    """close concentric rings (outer first) into a mound with an apex point; colf(face centre, normal) -> colour"""
    vr = [[V(m, p) for p in r] for r in rings]; n = len(rings[0]); av = V(m, apex)
    fs = []
    for k in range(len(vr) - 1):
        a, b = vr[k], vr[k + 1]
        for i in range(n):
            j = (i + 1) % n
            fs.append(m.bm.faces.new((a[i], a[j], b[j]))); fs.append(m.bm.faces.new((a[i], b[j], b[i])))
    for i in range(n):
        fs.append(m.bm.faces.new((vr[-1][i], vr[-1][(i + 1) % n], av)))
    for f in fs:
        f.normal_update()
        if f.normal.z < 0: f.normal_flip()
        c = colf(f.calc_center_median(), f.normal)
        L = lin(c)
        for l in f.loops: l[m.col] = L
    return fs

# ---------------- the six meshes ----------------
SNOW, SNOW_SH, SNOW_LO = '#e6edf6', '#a3b6cb', '#cbd7e5'   # r03: in step with the ground snow of js/season-palette.js

def snowdrift():
    """a low wind-sculpted drift: a crescent ridge with a long gentle windward slope (-Y), a sharp crest and a
    steep blue-shadowed lee face (+Y), horns curling downwind. 3 rings of 10 + apex = 50 tris (r03: was 108; lighter
    so js/season-scatter.js fills the whole ring under its 15,000-triangle budget in a deep northern winter)."""
    m = Mesh('season_snowdrift', 1601); rng = m.rng; n = 10
    wob = lambda a: 0.05 * math.sin(3 * a + 0.7)
    rings = [ring_pts(0.0, 0.0, 0.95, 0.5, 0.0, n, rng, 0.04, 0.0, bend=0.2, wob=wob),
             ring_pts(0.02, 0.12, 0.72, 0.3, 0.16, n, rng, 0.03, 0.015, bend=0.17),
             ring_pts(0.04, 0.3, 0.46, 0.05, 0.37, n, rng, 0.02, 0.006, bend=0.11)]
    L = Vector((-0.3, -0.7, 0.65)).normalized()          # the light side is the windward slope
    def colf(c, nm):
        k = max(0.0, min(1.0, (nm.dot(L) - 0.25) / 0.65))
        col = mix(SNOW_SH, SNOW, k ** 0.8)
        if c.z < 0.05: col = mix(col, SNOW_LO, 0.3)     # the feathered foot of the drift picks up a little blue
        return shade(col, 1 + rng.uniform(-0.02, 0.02))
    loft(m, rings, (0.04, 0.3, 0.375), colf)
    return finish(m)

LEAF_COLS = ['#b8302a', '#c94a26', '#dc7a2a', '#e8962e', '#e8c040', '#d6aa2e', '#8e5a2e', '#a8703a', '#9c2a24']

def leafpile():
    """a heap of fallen autumn leaves: a low litter mound (24 tris) with 46 two-triangle leaves (34 on it, 12 blown off) on and round it."""
    m = Mesh('season_leafpile', 1602); rng = m.rng; n = 8
    rings = [ring_pts(0, 0, 0.6, 0.54, 0.0, n, rng, 0.08, 0.0), ring_pts(0.02, 0.01, 0.34, 0.3, 0.18, n, rng, 0.1, 0.025)]
    apex = (0.03, 0.0, 0.29)
    mound = loft(m, rings, apex, lambda c, nm: mix('#7a4a26', '#b0702e', rng.random()))
    tri_list = [[v.co.copy() for v in f.verts] for f in mound]
    nrm_list = [f.normal.copy() for f in mound]
    def surf(x, y):
        best = None
        for (a, b, c), nm in zip(tri_list, nrm_list):
            h = intersect_ray_tri(a, b, c, Vector((0, 0, -1)), Vector((x, y, 5.0)), True)
            if h is not None and (best is None or h.z > best[0].z): best = (h, nm)
        return best
    # leaves: on the mound (spiral) and fallen round it on the ground
    spots = []
    for i in range(34):
        r = 0.55 * math.sqrt((i + 0.5) / 34); a = i * 2.39996 + rng.uniform(-0.2, 0.2)
        spots.append((r * math.cos(a), r * math.sin(a)))
    for i in range(12):
        r = rng.uniform(0.6, 0.92); a = 2 * pi * i / 12 + rng.uniform(-0.25, 0.25)
        spots.append((r * math.cos(a), r * 0.9 * math.sin(a)))
    for i, (x, y) in enumerate(spots):
        hit = surf(x, y)
        if hit: p, nm = hit; p = p + nm * (0.012 + 0.0035 * (i % 4))
        else:
            p = Vector((x, y, 0.008 + 0.002 * (i % 3))); nm = Vector((rng.uniform(-0.15, 0.15), rng.uniform(-0.15, 0.15), 1)).normalized()
        Lf = rng.uniform(0.18, 0.26); w = Lf * rng.uniform(0.48, 0.6); yaw = rng.uniform(0, 2 * pi)
        t, _ = perp(nm); t = (Matrix.Rotation(yaw, 3, nm) @ t).normalized(); s = nm.cross(t).normalized()
        stem = p - t * Lf * 0.45; tip = p + t * Lf * 0.55
        spine = nm * 0.012                                       # the leaf curls a little along its rib
        vs = [V(m, stem + spine * 0.5), V(m, p + s * w * 0.5), V(m, tip + spine), V(m, p - s * w * 0.5)]
        col = LEAF_COLS[(i * 5 + rng.randrange(3)) % len(LEAF_COLS)]
        face(m, (vs[0], vs[1], vs[2]), col, up=nm, var=0.04)
        face(m, (vs[0], vs[2], vs[3]), shade(col, 0.88), up=nm, var=0.04)
    return finish(m)

FLOWER_COLS = [('#f3efe2', '#e8b830'), ('#f0c434', '#7a4a22'), ('#9a62d0', '#f0d040'),
               ('#e87aaa', '#f6e070'), ('#5b8ee6', '#f4f0d8'), ('#e8663a', '#f2c440')]

def wildflowers():
    """a clump of small spring flowers: 6 stems with five-petal heads and a seed centre (16 tris each),
    and 8 green leaf blades (3 tris each)."""
    m = Mesh('season_wildflowers', 1603); rng = m.rng
    GREEN = ['#4a8a38', '#5c9e44', '#3e7a30', '#68a84c']
    for i in range(8):                                         # leaves first, fanning out low
        a = 2 * pi * i / 8 + rng.uniform(-0.25, 0.25); r0 = 0.04
        base = (r0 * math.cos(a), r0 * math.sin(a), 0)
        L = rng.uniform(0.26, 0.36); h = rng.uniform(0.14, 0.24)
        tip = (base[0] + L * math.cos(a), base[1] + L * math.sin(a), h)
        spike(m, base, tip, 0.045, 0.018, GREEN[i % 4])
    for i, (pc, cc) in enumerate(FLOWER_COLS):
        a = 2 * pi * i / 6 + 0.4 + rng.uniform(-0.2, 0.2); r = rng.uniform(0.06, 0.2)
        bx, by = r * math.cos(a), r * math.sin(a)
        h = rng.uniform(0.27, 0.46); lean = rng.uniform(0.04, 0.1)
        hx, hy = bx + lean * math.cos(a), by + lean * math.sin(a)
        spike(m, (bx, by, 0), (hx, hy, h - 0.045), 0.018, 0.016, '#4e8e3a', var=0.04)
        # head: five petals round a flat-topped bicone, tilted a little outward
        R = rng.uniform(0.075, 0.095); tilt = Matrix.Rotation(0.3, 3, Vector((-math.sin(a), math.cos(a), 0)))
        c = Vector((hx, hy, h)); ph = rng.uniform(0, 2 * pi)
        ring = []
        for k in range(5):
            b = ph + 2 * pi * k / 5
            ring.append(V(m, c + tilt @ Vector((R * math.cos(b), R * math.sin(b), 0))))
        top = V(m, c + tilt @ Vector((0, 0, 0.025))); bot = V(m, c + tilt @ Vector((0, 0, -0.045)))
        for k in range(5):
            j = (k + 1) % 5
            face(m, (ring[k], ring[j], top), shade(pc, 1.0 if k % 2 else 0.9), ref=c - tilt @ Vector((0, 0, 0.01)))
            face(m, (ring[j], ring[k], bot), shade(mix(pc, '#4e8e3a', 0.45), 0.8), ref=c + tilt @ Vector((0, 0, 0.005)))
        # seed centre: a small three-sided cap
        cr = 0.03; cz = 0.012; cv = []
        for k in range(3):
            b = ph + 2 * pi * k / 3
            cv.append(V(m, c + tilt @ Vector((cr * math.cos(b), cr * math.sin(b), cz))))
        ct = V(m, c + tilt @ Vector((0, 0, 0.05)))
        for k in range(3):
            face(m, (cv[k], cv[(k + 1) % 3], ct), shade(cc, 1.0 if k else 0.85), ref=c + tilt @ Vector((0, 0, cz + 0.008)))
    return finish(m)

def puddle():
    """a flat irregular puddle: a fan of water (dark blue-grey with a pale sky streak) inside a lighter wet rim.
    Highest point 0.022, outer edge 0.006 above the ground so it never fights the terrain. 9 * 3 = 27 tris
    (r03: was 70; the puddle is flat, so the extra rings bought nothing a rider can see)."""
    m = Mesh('season_puddle', 1604); rng = m.rng; n = 9
    wob = lambda a: 0.11 * math.sin(2 * a + 1.1) + 0.07 * math.sin(3 * a + 2.3)
    rs = [rng.uniform(-0.06, 0.06) for _ in range(n)]
    def ring(scale, z, ph=0.0):
        out = []
        for i in range(n):
            a = 2 * pi * i / n + ph; k = scale * (1 + wob(a) + rs[i])
            out.append(V(m, (0.8 * k * math.cos(a), 0.54 * k * math.sin(a), z)))
        return out
    outer, rim = ring(1.0, 0.006), ring(0.84, 0.022)
    ctr = V(m, (0.03, -0.02, 0.022))                      # the water lies dead flat: one normal, no gem facets
    UP = (0, 0, 1)
    D = Vector((0.35, -1.0, 0)).normalized()                  # the sky streak runs across the water
    def water(fc):
        s = (Vector((fc.x, fc.y, 0)).dot(D)) / 0.5
        band = math.exp(-((s - 0.1) / 0.45) ** 2)
        return mix(mix('#485d70', '#5a7186', max(0.0, min(1.0, 0.5 + 0.5 * s))), '#9cb2c3', 0.55 * band)
    for i in range(n):
        j = (i + 1) % n
        for q in ((outer[i], outer[j], rim[j]), (outer[i], rim[j], rim[i])):
            face(m, q, mix('#8e9aa3', '#7c878f', rng.random()), up=UP)
        q = (rim[i], rim[j], ctr); face(m, q, water(sum((v.co for v in q), Vector()) / 3), up=UP)
    return finish(m)

TWIG = ['#b39560', '#9c7c4c', '#c4a874', '#8a6a40', '#a88a58']

def twig(m, pts, w, col):
    """a twig along pts (end, joints..., end): a three-sided spindle pointed at both ends.
    6 tris with one joint, 12 with two."""
    pts = [Vector(p) for p in pts]; rings = []
    for i in range(1, len(pts) - 1):
        x, y = perp(pts[i + 1] - pts[i - 1])
        rings.append([V(m, pts[i] + (x * math.cos(2 * pi * k / 3) + y * math.sin(2 * pi * k / 3)) * w) for k in range(3)])
    av, bv = V(m, pts[0]), V(m, pts[-1])
    def tri(q, c, p0, p1):
        fc = sum((v.co for v in q), Vector()) / 3
        face(m, q, c, ref=seg_point(p0, p1, fc), var=0.06)
    for k in range(3):
        j = (k + 1) % 3
        tri((av, rings[0][k], rings[0][j]), col, pts[0], pts[1])
        tri((bv, rings[-1][j], rings[-1][k]), shade(col, 0.88), pts[-2], pts[-1])
    for i in range(len(rings) - 1):
        a_, b_ = rings[i], rings[i + 1]
        for k in range(3):
            j = (k + 1) % 3
            q = (a_[k], a_[j], b_[j], b_[k]); fc = sum((v.co for v in q), Vector()) / 4
            f = face(m, q, shade(col, 0.95), ref=seg_point(pts[i + 1], pts[i + 2], fc), var=0.06)

def tumbleweed():
    """a round open tangle of dry twigs, a ball about 0.9 across: 16 bent twigs round the outside
    and 4 crossing through the middle (6 tris each) = 120. Sits on its lowest twig (z = 0) so
    the scatter code can roll it."""
    m = Mesh('season_tumbleweed', 1605); rng = m.rng
    R = 0.44; C = Vector((0, 0, R))
    gold = pi * (3 - math.sqrt(5)); N = 16
    for i in range(N):                                       # 0.73 a far denser, springier tangle: 16 bent twigs outside
        z = 1 - 2 * (i + 0.5) / N; rr = math.sqrt(1 - z * z); a = gold * i
        pa = Vector((rr * math.cos(a), rr * math.sin(a), z))
        ax, _ = perp(pa); ax = (Matrix.Rotation(rng.uniform(0, 2 * pi), 3, pa) @ ax).normalized()
        span = rng.uniform(1.4, 2.0)
        pts = []
        for k in range(3):
            d = (Matrix.Rotation(span * k / 2, 3, ax) @ pa).normalized()
            rad = R * (rng.uniform(0.75, 1.0) if k != 1 else rng.uniform(0.98, 1.1))
            pts.append(C + d * rad)
        twig(m, pts, 0.022, TWIG[i % len(TWIG)])
    for i in range(4):                                       # and 4 crossing near the centre
        d = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-0.6, 0.6))).normalized()
        off = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))) * 0.08
        x, y = perp(d)
        twig(m, [C + off + d * R * 0.85, C + off + x * rng.uniform(-0.14, 0.14) + y * rng.uniform(-0.14, 0.14),
                 C + off - d * R * 0.85], 0.028, ['#7a5c36', '#8a6a40', '#6e5232'][i % 3])
    ob = finish(m)
    zmin = min(v.co.z for v in ob.data.vertices)             # rest on the ground
    for v in ob.data.vertices: v.co.z -= zmin
    return ob

GRASS = ['#b8955a', '#c9a86a', '#a07a48', '#8c6c44', '#9b8b6a', '#d2b67a']

def deadgrass():
    """a tuft of browned winter grass: 20 straight blades (3 tris) and 6 longer blades bent over (9 tris)."""
    m = Mesh('season_deadgrass', 1606); rng = m.rng
    for i in range(20):
        a = 2 * pi * i / 20 * 2.618 + rng.uniform(-0.3, 0.3); r0 = rng.uniform(0.0, 0.09)
        base = Vector((r0 * math.cos(a), r0 * math.sin(a), 0))
        L = rng.uniform(0.3, 0.55); lean = rng.uniform(0.25, 0.75)       # radians from upright
        tip = base + Vector((math.sin(lean) * math.cos(a), math.sin(lean) * math.sin(a), math.cos(lean))) * L
        spike(m, base, tip, rng.uniform(0.024, 0.032), 0.014, GRASS[i % len(GRASS)], var=0.08)
    for i in range(6):
        a = 2 * pi * i / 6 + 0.5 + rng.uniform(-0.3, 0.3); r0 = rng.uniform(0.02, 0.07)
        d = Vector((math.cos(a), math.sin(a), 0))
        base = Vector((r0 * math.cos(a), r0 * math.sin(a), 0))
        h1 = rng.uniform(0.32, 0.42); mid = base + d * rng.uniform(0.1, 0.16) + Vector((0, 0, h1))
        tip = mid + d * rng.uniform(0.22, 0.3) + Vector((0, 0, -rng.uniform(0.12, 0.2)))   # flopped over
        c = GRASS[(i * 2 + 1) % len(GRASS)]
        bent_blade(m, [base, mid, tip], 0.03, 0.014, [shade(c, 0.82), shade(c, 1.08)])
    return finish(m)

snowdrift(); leafpile(); wildflowers(); puddle(); tumbleweed(); deadgrass()

# ---------------- stats, budget and the manifest ----------------
NAMES = ['season_snowdrift', 'season_leafpile', 'season_wildflowers', 'season_puddle', 'season_tumbleweed', 'season_deadgrass']
VIEW = {'season_snowdrift': (-30, 30), 'season_leafpile': (-35, 38), 'season_wildflowers': (-35, 22),
        'season_puddle': (-30, 52), 'season_tumbleweed': (-35, 18), 'season_deadgrass': (-35, 16)}
man = []; ok = True; total = 0
print('%-22s %5s  %5s %5s %6s %6s' % ('asset', 'tris', 'r', 'h', 'zmin', 'w x d'))
for name in NAMES:
    ob = ASSETS[name]; t = tris(ob); total += t
    vs = [v.co for v in ob.data.vertices]
    r = max(math.hypot(v.x, v.y) for v in vs); h = max(v.z for v in vs); zmin = min(v.z for v in vs)
    wx = max(v.x for v in vs) - min(v.x for v in vs); wy = max(v.y for v in vs) - min(v.y for v in vs)
    if t > BUDGET: ok = False
    man.append({'name': name, 'tris': t, 'h': round(h, 3), 'r': round(r, 2)})
    print('%-22s %5d  %5.2f %5.3f %6.3f %4.2fx%4.2f%s' % (name, t, r, h, zmin, wx, wy, '' if t <= BUDGET else '  OVER BUDGET'))
    ob['yaw'], ob['pitch'] = VIEW[name]
print('total', total, 'tris;', 'all within 120' if ok else 'SOME OVER BUDGET')
json.dump(man, open(os.path.join(HERE, 'season_scatter.json'), 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'season_scatter.blend'))
kw = dict(filepath=os.path.join(OUT, 'season_scatter.glb'), export_format='GLB', use_selection=False, export_apply=True,
          export_normals=False, export_texcoords=False, export_yup=True)
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
print('wrote', OUT)

# ---------------- previews ----------------
if PREV:
    os.makedirs(PREV, exist_ok=True)
    cam = setup_render(256, 16, True)
    for o in ASSETS.values(): o.hide_render = True
    views = [('', None)] + [('_top', (-20, 72)), ('_low', (-35, 6))]
    for suf, vw in views:
        for name in NAMES:
            o = ASSETS[name]; o.hide_render = False
            yaw, pitch = vw if vw else (o['yaw'], o['pitch'])
            frame_object(cam, o, yaw, pitch, 1.1)
            bpy.context.scene.render.filepath = os.path.join(PREV, name + suf + '.png')
            bpy.ops.render.render(write_still=True)
            o.hide_render = True
    sheet = os.path.join(FOOD, 'sheet.py')
    for suf in ('', '_top', '_low'):
        subprocess.run([sys.executable, sheet, PREV, os.path.join(PREV, 'season_scatter_contact_sheet' + suf + '.png'), '3',
                        ','.join(n + suf for n in NAMES)], check=True)
