# Tombstone: Americana 0.71 - Christmas on the Frontier decor, modelled in headless Blender.
# Same style as the food and fishing sets: low-poly, flat-shaded, vertex colours only, a little hand-made jitter,
# chunky readable shapes. Every asset is one mesh named xmas_*, base on the ground at z = 0, centred on x = y = 0,
# front facing -Y. Lights (candle flames, lantern glass) are a second mesh with the same origin and the suffix _glow.
# Run: python3 assets/holiday-src/build_xmas_decor.py -- <outdir>
# Output: <outdir>/xmas_decor.blend, <outdir>/xmas_decor.glb, and the manifest assets/holiday-src/xmas_decor.json.
# Pack: node assets/holiday-src/pack_holiday.js <outdir>/xmas_decor.glb holidays/xmas/decor.js "// ..."
import bpy, bmesh, math, sys, os, json, random
HERE = os.path.dirname(os.path.abspath(globals().get('__file__', 'assets/holiday-src/build_xmas_decor.py')))
sys.path.insert(0, os.path.join(HERE, '..', 'food-src'))
from lib import Mesh, vcol_material, tris, shade, mix, lin, M4
sys.path.insert(0, HERE); import pulp
from mathutils import Vector, Matrix, Euler

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/wip/holiday/xmas_decor_out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('XmasVCol', 0.9)
try: MAT.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value = 0.25   # previews: less sheen
except Exception: pass

def glow_material():
    # previews only (the game draws _glow meshes unlit): vertex colour as emission
    m = vcol_material('XmasGlow', 0.4)
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    vc = [n for n in nt.nodes if n.bl_idname == 'ShaderNodeVertexColor'][0]
    ec = b.inputs.get('Emission Color') or b.inputs.get('Emission')
    nt.links.new(vc.outputs['Color'], ec)
    b.inputs['Emission Strength'].default_value = 4.0
    return m
GMAT = glow_material()
coll = bpy.context.scene.collection
pi = math.pi
ASSETS = {}      # name -> object (base meshes and glow meshes)

def done(m, glow=False):
    if not glow: pulp.dress(m)
    ob = m.finish(coll, GMAT if glow else MAT); ASSETS[m.name] = ob
    for v in ob.data.vertices:                   # jitter must not push anything below the ground
        if v.co.z < 0: v.co.z = 0.0
    if not glow: pulp.paint(ob)
    return ob

# ---------------- palette ----------------
PINE, PINE_D, PINE_L = '#3d7a3a', '#2a5a2e', '#5a9848'
WOOD, WOOD_D, WOOD_L = '#8a5a32', '#5e3a1e', '#b07a48'
IRON = '#3e3c40'
TIN, TIN_L = '#b8bec4', '#dfe3e6'
RED, RED_D = '#c8302a', '#9a2220'
GOLD = '#dcaa38'
SNOW, SNOW_D = '#f2f4f6', '#cdd6de'
FLAME = '#ffcf6a'
CREAM = '#efe4cc'

# ---------------- extra helpers (kept here; lib.py is shared and not edited) ----------------
def paint(m, faces, col, var=0.0):
    for f in faces:
        c = shade(col, 1 + (m.rng.random() - 0.5) * 2 * var) if var else col
        L = lin(c)
        for l in f.loops: l[m.col] = L

def R(*rots):
    """compose Euler rotations (applied right to left) into one Euler"""
    mt = Matrix.Identity(3)
    for r in rots: mt = mt @ Euler(r).to_matrix()
    return tuple(mt.to_euler())

def tier(m, z0, z1, r, k, twist=0.0, droop=0.18, col=PINE, col_tip=PINE_L, col_dk=PINE_D):
    """one tier of boughs: a jagged cone, k branch tips drooping at the rim, a cupped underside. 6k tris.
    returns the tip positions."""
    bm = m.bm; V = bm.verts.new
    zm = z0 + (z1 - z0) * 0.45
    tips, notch, mid = [], [], []
    for i in range(k):
        a = twist + 2 * pi * i / k; b = a + pi / k
        rr = r * (1 + m.rng.uniform(-0.06, 0.06))
        tips.append(V((rr * math.cos(a), rr * math.sin(a), z0 - droop + m.rng.uniform(-0.04, 0.04))))
        notch.append(V((r * 0.72 * math.cos(b), r * 0.72 * math.sin(b), z0 + droop * 0.3)))
        mid.append(V((r * 0.55 * math.cos(a), r * 0.55 * math.sin(a), zm + m.rng.uniform(-0.03, 0.03))))
    apex = V((0, 0, z1)); bot = V((0, 0, z0 + (z1 - z0) * 0.12))
    outer, upper, under = [], [], []
    for i in range(k):
        j = (i + 1) % k
        outer.append(bm.faces.new((tips[i], notch[i], mid[i])))
        outer.append(bm.faces.new((notch[i], mid[j], mid[i])))
        outer.append(bm.faces.new((notch[i], tips[j], mid[j])))
        upper.append(bm.faces.new((mid[i], mid[j], apex)))
        under.append(bm.faces.new((bot, notch[i], tips[i])))
        under.append(bm.faces.new((bot, tips[j], notch[i])))
    for n, f in enumerate(outer):
        paint(m, [f], col_tip if n % 3 != 1 else col, 0.08)
    paint(m, upper, col, 0.08); paint(m, under, col_dk, 0.05)
    return [t.co.copy() for t in tips], zm

def surf_z(r, z0, z1, droop, frac):
    """approximate height of a tier's top surface at radius frac*r along a branch (tip -> mid ring)"""
    zm = z0 + (z1 - z0) * 0.45; s = (1 - frac) / 0.45
    return (z0 - droop) + s * (zm - z0 + droop)

def star(m, r, ri, depth, loc=(0, 0, 0), rot=(0, 0, 0), col=TIN, pts=5, var=0.0):
    """a faceted 5-point star in the local XZ plane (facing -Y), bulged front and back. 4*pts tris."""
    mt = M4(loc, rot); bm = m.bm; ring = []
    for i in range(pts * 2):
        a = pi / 2 + pi * i / pts; rr = r if i % 2 == 0 else ri
        ring.append(bm.verts.new(mt @ Vector((rr * math.cos(a), 0, rr * math.sin(a)))))
    f0 = bm.verts.new(mt @ Vector((0, -depth, 0))); b0 = bm.verts.new(mt @ Vector((0, depth, 0)))
    fs = []
    for i in range(pts * 2):
        j = (i + 1) % (pts * 2)
        fs.append(bm.faces.new((ring[i], ring[j], f0))); fs.append(bm.faces.new((ring[j], ring[i], b0)))
    for n, f in enumerate(fs):
        paint(m, [f], shade(col, 1.08 if (n // 2) % 2 else 0.9), var)
    return ring

def bicone(m, r, hu, hd, seg=4, loc=(0, 0, 0), rot=(0, 0, 0), col=TIN, scl=(1, 1, 1)):
    """a double cone (drop, flame, berry, coal): 2*seg tris"""
    mt = M4(loc, rot, scl); bm = m.bm
    ring = [bm.verts.new(mt @ Vector((r * math.cos(2 * pi * i / seg), r * math.sin(2 * pi * i / seg), 0))) for i in range(seg)]
    t = bm.verts.new(mt @ Vector((0, 0, hu))); b = bm.verts.new(mt @ Vector((0, 0, -hd)))
    fs = []
    for i in range(seg):
        j = (i + 1) % seg
        fs.append(bm.faces.new((ring[i], ring[j], t))); fs.append(bm.faces.new((ring[j], ring[i], b)))
    paint(m, fs, col)
    return fs

def rope(m, pts, r, sides=4, cols=(PINE,), closed=False, bushy=0.0, twist=0.0, cap=True):
    """a tube along a polyline with per-segment colours; bushy alternates the ring radius (evergreen rope),
    twist turns each ring a little so the facets spiral."""
    bm = m.bm; pts = [Vector(p) for p in pts]; n = len(pts); rings = []
    for i, p in enumerate(pts):
        if closed: d = (pts[(i + 1) % n] - pts[(i - 1) % n]).normalized()
        else: d = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
        x = d.cross(up).normalized(); y = d.cross(x).normalized()
        rr = (r[i] if isinstance(r, (list, tuple)) else r) * (1 + (bushy if i % 2 == 0 else -bushy))
        rings.append([bm.verts.new(p + (x * math.cos(2 * pi * k / sides + twist * i) + y * math.sin(2 * pi * k / sides + twist * i)) * rr) for k in range(sides)])
    segs = n if closed else n - 1
    for i in range(segs):
        a, b = rings[i], rings[(i + 1) % n]; fs = []
        for k in range(sides):
            fs.append(bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k])))
        paint(m, fs, cols[i % len(cols)], 0.06)
    if cap and not closed:
        f1 = bm.faces.new(list(reversed(rings[0]))); f2 = bm.faces.new(rings[-1])
        paint(m, [f1], cols[0]); paint(m, [f2], cols[(segs - 1) % len(cols)])

def leaf(m, base, direction, length, width, col, lift=0.04, up=(0, 0, 1)):
    """a flat diamond leaf or bract with a raised midrib: 6 tris"""
    bm = m.bm; base = Vector(base); d = Vector(direction).normalized(); u = Vector(up)
    s = d.cross(u)
    if s.length < 1e-4: s = d.cross(Vector((1, 0, 0)))
    s.normalize(); n = s.cross(d).normalized()
    if n.dot(u) < 0: n = -n
    b = bm.verts.new(base); t = bm.verts.new(base + d * length)
    p1 = bm.verts.new(base + d * length * 0.42 + s * width / 2); p2 = bm.verts.new(base + d * length * 0.42 - s * width / 2)
    c = bm.verts.new(base + d * length * 0.42 + n * lift)
    top = [bm.faces.new((b, p1, c)), bm.faces.new((p1, t, c)), bm.faces.new((t, p2, c)), bm.faces.new((p2, b, c))]
    bot = [bm.faces.new((b, t, p1)), bm.faces.new((b, p2, t))]
    for k, f in enumerate(top): paint(m, [f], shade(col, 1.08 if k % 2 else 0.94))
    paint(m, bot, shade(col, 0.8))

def bow(m, loc, s=1.0, col=RED, rot=(0, 0, 0)):
    """a ribbon bow facing -Y: two loops, a knot and two tails. 32 tris"""
    x, y, z = loc
    mt = M4(loc, rot)
    def P(v): return tuple(mt @ Vector(v))
    rr = R(rot, (0, pi / 2, 0)); rl = R(rot, (0, -pi / 2, 0))
    m.cyl(0.13 * s, 0.24 * s, r2=0.0, loc=P((-0.24 * s, 0, 0.02 * s)), rot=rr, col=col, seg=4, scl=(1, 0.45, 1))
    m.cyl(0.13 * s, 0.24 * s, r2=0.0, loc=P((0.24 * s, 0, 0.02 * s)), rot=rl, col=col, seg=4, scl=(1, 0.45, 1))
    m.box((0.1 * s, 0.09 * s, 0.1 * s), loc=P((0, -0.01 * s, 0)), rot=rot, col=shade(col, 0.85))
    for sx in (-1, 1):
        m.cyl(0.05 * s, 0.3 * s, r2=0.0, loc=P((sx * 0.03 * s, 0, -0.02 * s)), rot=R(rot, (0, sx * 0.35, 0), (pi, 0, 0)), col=col, seg=3, scl=(1, 0.4, 1))

def gift(m, size, loc, rz, col, rib, cross=True, bowcol=None):
    """a wrapped present: the box, one or two ribbon bands, and a two-loop bow on top"""
    w, d, h = size; x, y, z = loc
    m.box((w, d, h), loc=(x, y, z + h / 2), rot=(0, 0, rz), col=col, var=0.04)
    m.box((w + 0.02, 0.07, h + 0.02), loc=(x, y, z + h / 2), rot=(0, 0, rz), col=rib)
    if cross: m.box((0.07, d + 0.02, h + 0.02), loc=(x, y, z + h / 2), rot=(0, 0, rz), col=rib)
    bc = bowcol or rib; s = min(w, d)
    for sx in (-1, 1):
        dx, dy = math.cos(rz) * sx, math.sin(rz) * sx
        m.cyl(0.07 * s / 0.4, 0.13 * s / 0.4, r2=0.0, loc=(x + dx * 0.13 * s / 0.4, y + dy * 0.13 * s / 0.4, z + h + 0.03), rot=R((0, 0, rz), (0, -sx * (pi / 2 - 0.5), 0)), col=bc, seg=3)

def paint_top(m, verts, col):
    """paint the flat top cap of a primitive (earth in a barrel or bucket)"""
    zt = max(v.co.z for v in verts)
    fs = {f for v in verts for f in v.link_faces if all(abs(w.co.z - zt) < 1e-4 for w in f.verts)}
    paint(m, fs, col, 0.04)

def curve(pts, n):
    """n evenly spaced samples (point, tangent) along a polyline"""
    pts = [Vector(p) for p in pts]; L = [0.0]
    for i in range(1, len(pts)): L.append(L[-1] + (pts[i] - pts[i - 1]).length)
    out = []
    for k in range(n):
        d = L[-1] * k / (n - 1); i = 1
        while i < len(pts) - 1 and L[i] < d: i += 1
        t = (d - L[i - 1]) / max(1e-6, L[i] - L[i - 1])
        out.append((pts[i - 1].lerp(pts[i], t), (pts[i] - pts[i - 1]).normalized()))
    return out

def tufts(m, pts, n, size, cols=(PINE, PINE_L, '#4c8a40')):
    """an evergreen rope made of overlapping leafy clumps (4-sided double cones along the curve): 8 tris each"""
    for k, (p, d) in enumerate(curve(pts, n)):
        rot = d.to_track_quat('Z', 'Y').to_euler()
        rot = R(tuple(rot), (0, 0, m.rng.uniform(0, pi)))
        s = 1 + m.rng.uniform(-0.12, 0.12)
        bicone(m, size * s, size * 1.7, size * 1.7, seg=4, loc=tuple(p), rot=rot, col=cols[k % len(cols)], scl=(1, 0.75, 1))

def ornament_glass(m, loc, col, r=0.16):
    m.ico(r, loc=loc, col=col, sub=0, var=0.06)

# ---------------- the town-square tree ----------------
def tree_big():
    m = Mesh('xmas_tree_big', 701); g = Mesh('xmas_tree_big_glow', 702)
    # a cooper's barrel full of dirt, two iron hoops
    m.cyl(0.66, 0.48, loc=(0, 0, 0), r2=0.76, col=WOOD, seg=10, var=0.06)
    m.cyl(0.76, 0.48, loc=(0, 0, 0.48), r2=0.68, col=WOOD, seg=10, var=0.06)
    m.cyl(0.735, 0.07, loc=(0, 0, 0.2), r2=0.755, col=IRON, seg=10, cap=False)
    m.cyl(0.745, 0.07, loc=(0, 0, 0.7), r2=0.715, col=IRON, seg=10, cap=False)
    m.cyl(0.62, 0.03, loc=(0, 0, 0.95), col='#5a3e26', seg=8)                       # dirt
    m.cyl(0.18, 0.75, loc=(0, 0, 0.9), r2=0.14, col=WOOD_D, seg=6)                   # trunk
    T = [(1.40, 3.10, 2.15, 11), (2.25, 3.90, 1.85, 10), (3.05, 4.60, 1.55, 9), (3.80, 5.30, 1.25, 8), (4.50, 5.95, 0.95, 7), (5.20, 6.50, 0.62, 6)]
    tips_all = []
    for n, (z0, z1, r, k) in enumerate(T):
        dr = 0.2 if n < 4 else 0.14
        tips, zm = tier(m, z0, z1, r, k, twist=n * 0.37, droop=dr)
        tips_all.append((tips, z0, z1, r, k, dr, n * 0.37))
    # garlands: gold tinsel, cranberry-and-popcorn string, gold tinsel, swagged between branch tips
    for n, cols in ((1, (GOLD, '#e8c860')), (2, (RED, CREAM)), (3, (GOLD, '#e8c860'))):
        tips, z0, z1, r, k, dr, tw = tips_all[n]
        pts = []
        for i in range(k):
            a = tw + 2 * pi * i / k
            zr = surf_z(r, z0, z1, dr, 0.9) + 0.06
            pts.append((r * 0.92 * math.cos(a), r * 0.92 * math.sin(a), zr))
            a2 = a + pi / k
            pts.append((r * 0.9 * math.cos(a2), r * 0.9 * math.sin(a2), zr - 0.24))
        rope(m, pts, 0.065, sides=3, cols=cols, closed=True)
    # ornaments hung under the branch tips, candles clipped on top of the others
    glass = ['#c8302a', '#3a62c0', GOLD, '#c8302a', '#2f8a4a', '#3a62c0', GOLD, '#b0308a', '#c8302a', '#3a62c0']
    wood = ['#c8302a', '#2f7a3e', '#e8dcc0', GOLD]
    gi = wi = ti = 0; kind = 0
    for n in range(5):
        tips, z0, z1, r, k, dr, tw = tips_all[n]
        zb = z0 + (z1 - z0) * 0.12
        for i, t in enumerate(tips):
            out = Vector((t.x, t.y, 0)).normalized()
            hang = Vector((t.x, t.y, t.z)) + out * 0.04
            under = Vector((t.x * 0.86, t.y * 0.86, t.z + 0.14 * (zb - t.z)))   # the bough's underside, near the tip
            sel = (i + n) % 3
            if sel == 0:                      # candle on the tip, flame in the glow mesh
                m.cyl(0.045, 0.2, loc=(hang.x, hang.y, t.z + 0.02), col=CREAM, seg=4)
                m.box((0.12, 0.12, 0.04), loc=(hang.x, hang.y, t.z + 0.02), rot=(0, 0, i), col=TIN)   # tin clip
                bicone(g, 0.05, 0.16, 0.04, seg=4, loc=(hang.x, hang.y, t.z + 0.27), col=FLAME)
                continue
            kind += 1
            big = 0.15 + 0.03 * (n < 2)
            drop = {0: 0.08, 1: big * 0.8, 2: 0.13}[kind % 3]
            p = (under.x, under.y, under.z - drop)
            if kind % 3 == 0:                 # punched tin drop
                bicone(m, 0.11, 0.1, 0.24, seg=4, loc=p, rot=(0, 0, i * 0.7), col=TIN_L if ti % 2 else TIN)
                ti += 1
            elif kind % 3 == 1:               # blown glass ball
                ornament_glass(m, p, glass[gi % len(glass)], big)
                gi += 1
            else:                             # painted wooden star or toy block
                c = wood[wi % len(wood)]
                if wi % 2 == 0:
                    star(m, 0.17, 0.08, 0.04, loc=p, rot=(0, 0, math.atan2(out.y, out.x) + pi / 2), col=c)
                else:
                    m.box((0.17, 0.17, 0.17), loc=p, rot=(0.4, 0.3, i), col=c, var=0.05)
                wi += 1
    # tin star on top
    m.cyl(0.04, 0.3, loc=(0, 0, 6.35), col=TIN, seg=4)
    star(m, 0.44, 0.19, 0.11, loc=(0, 0, 6.6), col='#d8dde2')
    done(m); done(g, True)

def tree_small():
    m = Mesh('xmas_tree_small', 711)
    paint_top(m, m.cyl(0.34, 0.42, r2=0.4, col=WOOD_L, seg=8, var=0.06), '#8e6844')  # cedar bucket of earth
    m.cyl(0.38, 0.06, loc=(0, 0, 0.3), r2=0.39, col=IRON, seg=8, cap=False)
    m.cyl(0.08, 0.35, loc=(0, 0, 0.4), col=WOOD_D, seg=5)
    T = [(0.75, 1.55, 0.88, 8), (1.15, 1.95, 0.68, 7), (1.52, 2.25, 0.48, 6), (1.85, 2.42, 0.28, 5)]
    tl = []
    for n, (z0, z1, r, k) in enumerate(T):
        tips, _ = tier(m, z0, z1, r, k, twist=n * 0.5, droop=0.1)
        tl.append(tips)
    cols = ['#c8302a', GOLD, '#3a62c0', '#c8302a', TIN_L, GOLD, '#c8302a']
    q = 0
    for n, (z0, z1, r, k) in enumerate(T[:3]):
        zb = z0 + (z1 - z0) * 0.12
        for i, t in enumerate(tl[n]):
            if (i + n) % 2 or q >= 7: continue
            u = Vector((t.x * 0.84, t.y * 0.84, t.z + 0.16 * (zb - t.z)))
            if q % 3 == 2: bicone(m, 0.07, 0.06, 0.14, seg=4, loc=(u.x, u.y, u.z - 0.05), col=TIN_L)
            else: ornament_glass(m, (u.x, u.y, u.z - 0.08), cols[q % len(cols)], 0.1)
            q += 1
    star(m, 0.16, 0.07, 0.04, loc=(0, 0, 2.5), col='#d8dde2')
    done(m)

# ---------------- the street arch ----------------
def arch():
    m = Mesh('xmas_arch', 721)
    X = 3.85
    for s in (-1, 1):
        m.box((0.55, 0.55, 0.38), loc=(s * X, 0, 0.19), col='#8a8070', var=0.06, jit=0.02)   # fieldstone footing
        m.box((0.44, 0.44, 5.0), loc=(s * X, 0, 2.5 + 0.19), col=WOOD, var=0.05)            # post
        m.cyl(0.3, 0.32, r2=0.0, loc=(s * X, 0, 5.19), rot=(0, 0, pi / 4), col=WOOD_D, seg=4)   # cap
        # evergreen rope spiralling up the post
        pts = []
        for i in range(25):
            t = i / 24; a = t * 2.25 * 2 * pi - pi / 2
            pts.append((s * X + 0.22 * math.cos(a), 0.22 * math.sin(a), 0.5 + t * 4.15))
        tufts(m, pts, 16, 0.18)
    m.box((8.3, 0.34, 0.36), loc=(0, 0, 4.95), col=WOOD_L, var=0.05)                      # crossbeam
    m.box((8.0, 0.2, 0.12), loc=(0, 0, 4.75), col=WOOD_D)
    # wreath hung from the middle of the beam
    m.box((0.08, 0.05, 0.3), loc=(0, -0.19, 4.62), col=RED)
    m.ring(0.6, 0.17, loc=(0, -0.24, 3.98), rot=(pi / 2, 0, 0), col=PINE, seg=12, sides=4, var=0.12)
    for i in range(6):
        a = pi / 2 + 2 * pi * (i + 0.5) / 6
        ornament_glass(m, (0.6 * math.cos(a), -0.42, 3.98 + 0.6 * math.sin(a)), (RED, GOLD)[i % 2], 0.08)
    bow(m, (0, -0.44, 3.36), 1.1)
    # two evergreen swags from the post tops to the wreath, a bow at each post
    for s in (-1, 1):
        pts = []
        for i in range(10):
            t = i / 9
            x = s * (X - 0.05) + (s * 0.72 - s * (X - 0.05)) * t
            z = 4.72 + (4.42 - 4.72) * t - 0.85 * math.sin(pi * t)
            pts.append((x, -0.26, z))
        tufts(m, pts, 12, 0.23)
        bow(m, (s * X, -0.42, 4.72), 1.0)
        for t in (0.35, 0.62):
            x = s * (X - 0.05) + (s * 0.72 - s * (X - 0.05)) * t
            z = 4.72 + (4.42 - 4.72) * t - 0.85 * math.sin(pi * t)
            ornament_glass(m, (x, -0.3, z - 0.2), GOLD if t < 0.5 else RED, 0.11)
    done(m)

# ---------------- street, porch and scatter pieces ----------------
def wreath_post():
    m = Mesh('xmas_wreath_post', 731)
    for s in (-1, 1):
        m.box((0.27, 0.27, 1.2), loc=(s * 0.95, 0, 0.6), col=WOOD, var=0.06, jit=0.01)
    m.box((2.3, 0.17, 0.17), loc=(0, 0, 1.12), rot=(0, 0.02, 0), col=WOOD_L, var=0.05)      # the rail
    m.ring(0.07, 0.025, loc=(0.95 - 0.12, -0.11, 0.9), rot=(pi / 2, 0, 0), col=IRON, seg=6, sides=3)   # tie ring
    m.box((0.08, 0.06, 0.32), loc=(0, -0.11, 1.0), col=RED)                                    # ribbon over the rail
    m.ring(0.32, 0.1, loc=(0, -0.2, 0.56), rot=(pi / 2, 0, 0), col=PINE, seg=12, sides=4, var=0.12)
    for a in (-0.6, -2.1, -2.6, 0.9):
        bicone(m, 0.045, 0.04, 0.04, seg=4, loc=(0.32 * math.cos(a), -0.32, 0.56 + 0.32 * math.sin(a)), col=RED)   # holly berries
    bow(m, (0, -0.33, 0.86), 0.75)
    done(m)

def gifts():
    m = Mesh('xmas_gifts', 741)
    gift(m, (0.62, 0.52, 0.42), (0.0, 0.08, 0), 0.15, '#c8302a', GOLD)
    gift(m, (0.42, 0.42, 0.34), (0.02, 0.06, 0.42), -0.25, '#2f7a3e', '#e8e0cc', bowcol=RED)
    gift(m, (0.46, 0.4, 0.3), (-0.58, -0.12, 0), 0.5, '#c8a068', '#7a5030', cross=True)        # brown paper and twine
    gift(m, (0.34, 0.34, 0.5), (0.56, -0.08, 0), -0.4, '#3a62c0', '#f0ece0', cross=False)
    gift(m, (0.3, 0.28, 0.22), (0.28, -0.48, 0), 0.9, CREAM, RED, cross=False)
    gift(m, (0.36, 0.3, 0.26), (-0.3, 0.52, 0), -0.7, '#8a3a7a', GOLD, cross=False)
    done(m)

def sleigh():
    m = Mesh('xmas_sleigh', 751)
    W, L, Z = 1.3, 2.4, 0.62
    # runners: iron-shod, curling up at the front
    for s in (-1, 1):
        pts = [(s * 0.6, 1.25, 0.07), (s * 0.6, 0.4, 0.05), (s * 0.6, -0.6, 0.05), (s * 0.6, -1.15, 0.1), (s * 0.6, -1.45, 0.32), (s * 0.6, -1.5, 0.6), (s * 0.6, -1.35, 0.78)]
        rope(m, pts, 0.055, sides=3, cols=('#4a4a50',))
        for y in (-0.9, 0.0, 0.9):
            m.box((0.08, 0.1, Z - 0.08), loc=(s * 0.6, y, (Z + 0.04) / 2), col=WOOD_D)              # struts
    m.box((W, L, 0.12), loc=(0, 0, Z + 0.06), col=WOOD, var=0.05)                                 # bed
    for s in (-1, 1):
        m.box((0.07, L, 0.34), loc=(s * (W / 2 - 0.035), 0, Z + 0.29), col=('#a83a2a'), var=0.04)   # red side boards
        m.box((0.09, L + 0.02, 0.06), loc=(s * (W / 2 - 0.035), 0, Z + 0.47), col=GOLD)             # gold trim
    m.box((W, 0.07, 0.34), loc=(0, L / 2 - 0.035, Z + 0.29), col='#a83a2a')                       # tailboard
    m.box((W, 0.08, 0.62), loc=(0, -L / 2 + 0.04, Z + 0.37), rot=(-0.25, 0, 0), col='#a83a2a')  # dashboard
    m.box((W - 0.14, 0.42, 0.1), loc=(0, -0.55, Z + 0.42), col=WOOD_L)                            # seat
    m.box((W - 0.14, 0.08, 0.36), loc=(0, -0.33, Z + 0.62), rot=(0.18, 0, 0), col=WOOD_L)         # seat back
    for s in (-1, 1):
        m.box((0.07, 1.4, 0.07), loc=(s * 0.38, -1.85, 0.62), rot=(0.12, 0, 0), col=WOOD_D)        # shafts
    # the load: a burlap sack and presents
    m.sphere(0.38, loc=(0.25, 0.65, Z + 0.45), scl=(0.95, 0.9, 1.15), col='#c4a26a', seg=7, rings=5, var=0.06, jit=0.03)
    m.cyl(0.11, 0.16, loc=(0.25, 0.65, Z + 0.84), r2=0.08, col='#a8864e', seg=5)
    m.cyl(0.12, 0.14, r2=0.03, loc=(0.25, 0.65, Z + 0.98), col='#c4a26a', seg=5)
    gift(m, (0.4, 0.36, 0.3), (-0.3, 0.75, Z + 0.12), 0.2, '#2f7a3e', RED)
    gift(m, (0.32, 0.3, 0.26), (-0.3, 0.72, Z + 0.42), -0.3, '#c8302a', GOLD, cross=False)
    gift(m, (0.36, 0.34, 0.28), (-0.28, 0.2, Z + 0.12), -0.5, '#3a62c0', '#f0ece0', cross=False)
    gift(m, (0.3, 0.3, 0.24), (0.32, 0.12, Z + 0.12), 0.6, '#c8a068', '#7a5030', cross=False)
    ob = done(m)
    # reviewer: the game turns every piece to face the host, so the side that reads best goes to -Y. A sleigh reads by
    # its profile, so it stands sideways (shafts toward +X, presents on the -Y side), centred on its own footprint.
    ob.data.transform(Matrix.Rotation(pi / 2, 4, 'Z') @ Matrix.Translation((0, 0.65, 0)))

def snowman():
    m = Mesh('xmas_snowman', 761)
    m.sphere(0.5, loc=(0, 0, 0.42), scl=(1, 1, 0.88), col=SNOW, seg=7, rings=5, var=0.03, jit=0.02, grad=(2, 0, 0.9, SNOW_D, SNOW))
    m.sphere(0.37, loc=(0, 0, 1.08), col=SNOW, seg=7, rings=4, var=0.03, jit=0.02)
    m.sphere(0.27, loc=(0, 0, 1.58), col=SNOW, seg=6, rings=4, var=0.03, jit=0.015)
    # a battered cowboy hat, tipped back and to one side
    hr = (0.22, -0.18, 0.12)
    m.cyl(0.36, 0.05, loc=(0, 0.02, 1.76), rot=hr, col='#5a4632', seg=7, scl=(1.15, 1, 1), jit=0.015)
    m.cyl(0.2, 0.28, loc=(0.0, 0.05, 1.78), r2=0.16, rot=hr, col='#6a5440', seg=6, jit=0.025)
    m.cyl(0.205, 0.06, loc=(0.0, 0.05, 1.8), r2=0.2, rot=hr, col='#3a2c20', seg=6, cap=False)  # hat band
    # red bandana knotted at the neck, the point hanging in front
    m.cyl(0.3, 0.1, loc=(0, 0, 1.33), r2=0.26, col=RED, seg=7, cap=False)
    m.cyl(0.18, 0.24, r2=0.0, loc=(0, -0.29, 1.4), rot=(pi + 0.25, 0, 0), col=RED_D, seg=3, scl=(1, 0.35, 1))
    # coal eyes and buttons, carrot nose
    for sx in (-1, 1): bicone(m, 0.04, 0.03, 0.03, seg=3, loc=(sx * 0.09, -0.24, 1.65), rot=(pi / 2, 0, 0), col='#222024')
    for k, z in enumerate((1.18, 1.02, 0.86)):
        bicone(m, 0.045, 0.03, 0.03, seg=3, loc=(0, -0.37 + abs(z - 1.05) * 0.25, z), rot=(pi / 2, 0, k), col='#222024')
    m.cyl(0.05, 0.24, r2=0.0, loc=(0, -0.24, 1.58), rot=(pi / 2 + 0.1, 0, 0), col='#e07a28', seg=4)
    # stick arms with a twig each
    for sx in (-1, 1):
        a = Vector((sx * 0.32, 0, 1.15)); b = Vector((sx * 0.85, -0.05, 1.42))
        rope(m, [a, b], 0.03, sides=3, cols=('#6a4a2a',))
        c = a.lerp(b, 0.75); rope(m, [c, c + Vector((sx * 0.1, -0.02, 0.18))], 0.02, sides=3, cols=('#6a4a2a',))
    done(m)

def candycanes():
    m = Mesh('xmas_candycanes', 771)
    for s in (-1, 1):
        x0 = s * 0.28; pts = []
        for i in range(7):                                    # straight stake, 6 stripe bands
            pts.append((x0, 0, i * 1.13 / 6))
        R0 = 0.2
        for i in range(1, 5):                                 # the crook, hooking outward
            a = pi * i / 4
            pts.append((x0 + s * R0 * (1 - math.cos(a)), 0, 1.13 + R0 * math.sin(a)))
        pts.append((x0 + s * 2 * R0, 0, 1.13 - 0.13))
        rope(m, pts, 0.08, sides=4, cols=(RED, '#f4f0ea'), twist=0.45)
        # a sprig of green ribbon
        m.cyl(0.07, 0.13, r2=0.0, loc=(x0 - s * 0.02, -0.05, 0.88), rot=(0, pi / 2 - 0.4, 0), col='#2f7a3e', seg=3)
        m.cyl(0.07, 0.13, r2=0.0, loc=(x0 + s * 0.02, -0.05, 0.88), rot=(0, -pi / 2 + 0.4, 0), col='#2f7a3e', seg=3)
    done(m)

def lantern_post():
    m = Mesh('xmas_lantern_post', 781); g = Mesh('xmas_lantern_post_glow', 782)
    m.box((0.34, 0.34, 0.24), loc=(0, 0, 0.12), col='#8a8070', var=0.06, jit=0.02)
    m.box((0.25, 0.25, 2.7), loc=(0, 0, 1.35), col=WOOD, var=0.05)
    m.box((0.22, 0.22, 0.06), loc=(0, 0, 2.72), col=WOOD_D)
    m.box((0.82, 0.1, 0.1), loc=(0.42, 0, 2.5), col=WOOD_D)                                  # arm
    m.box((0.07, 0.07, 0.5), loc=(0.22, 0, 2.27), rot=(0, -0.8, 0), col=WOOD_D)              # brace
    LX, LZ = 0.72, 1.9
    m.box((0.03, 0.03, 0.2), loc=(LX, 0, 2.36), col=IRON)                                    # hook chain
    m.cyl(0.21, 0.14, r2=0.0, loc=(LX, 0, 2.18), rot=(0, 0, pi / 4), col=IRON, seg=4)        # cap
    m.box((0.3, 0.3, 0.05), loc=(LX, 0, 2.17), col=IRON)
    m.box((0.32, 0.32, 0.07), loc=(LX, 0, 1.75), col=IRON)                                   # base
    for dx in (-1, 1):
        for dy in (-1, 1):
            m.box((0.035, 0.035, 0.4), loc=(LX + dx * 0.135, dy * 0.135, 1.96), col=IRON)    # frame
    g.box((0.24, 0.24, 0.36), loc=(LX, 0, 1.96), col=FLAME)                                 # the lit glass
    # holly sprig and red bow at the arm
    for a in (-0.5, 0.6, 2.6):
        leaf(m, (0.06, -0.12, 2.5), (math.cos(a), -0.35, math.sin(a) * 0.6), 0.22, 0.1, '#2a6a32', lift=0.025, up=(0, -1, 0))
    for k, (dx, dz) in enumerate(((0.0, 0.0), (0.06, 0.04), (-0.04, 0.06))):
        bicone(m, 0.035, 0.035, 0.035, seg=4, loc=(0.06 + dx, -0.15, 2.5 + dz), col=RED)
    done(m); done(g, True)

def poinsettia():
    m = Mesh('xmas_poinsettia', 791)
    paint_top(m, m.cyl(0.4, 0.44, r2=0.47, col=WOOD, seg=8, var=0.06), '#8e6844')        # half barrel of earth
    m.cyl(0.413, 0.06, loc=(0, 0, 0.07), r2=0.423, col=IRON, seg=8, cap=False)
    m.cyl(0.457, 0.06, loc=(0, 0, 0.35), r2=0.467, col=IRON, seg=8, cap=False)
    rng = random.Random(791)
    for k in range(5):                                                                        # dark leaves underneath
        a = 2 * pi * k / 5 + 0.3
        leaf(m, (0.1 * math.cos(a), 0.1 * math.sin(a), 0.5), (math.cos(a), math.sin(a), 0.3), 0.46, 0.22, '#2e6a34', lift=0.04)
    F = [((0.0, 0.0, 0.9), 0.36, 6), ((-0.22, -0.16, 0.74), 0.3, 5), ((0.24, -0.12, 0.76), 0.3, 5), ((0.04, 0.24, 0.78), 0.3, 5)]
    for (c, L, nb) in F:
        for b in range(nb):
            a = 2 * pi * b / nb + rng.uniform(-0.2, 0.2) + c[0]
            leaf(m, c, (math.cos(a), math.sin(a), 0.22), L, L * 0.48, '#d42a2a' if b % 2 else '#c01e24', lift=0.03)
        bicone(m, 0.05, 0.05, 0.02, seg=3, loc=(c[0], c[1], c[2] + 0.02), col='#e8c838')
    done(m)

tree_big(); tree_small(); arch(); wreath_post(); gifts(); sleigh(); snowman(); candycanes(); lantern_post(); poinsettia()

# ---------------- stats, budgets and the manifest ----------------
BUDGET = {'xmas_tree_big': 3200, 'xmas_tree_small': 640, 'xmas_arch': 1440, 'xmas_wreath_post': 480, 'xmas_gifts': 400,
          'xmas_sleigh': 960, 'xmas_snowman': 480, 'xmas_candycanes': 320, 'xmas_lantern_post': 400, 'xmas_poinsettia': 400}
PLACE = {  # kind, n per capital, n per small town (the counts holidays/xmas/pack.js lays out)
    'xmas_tree_big': ('centerpiece', 1, 0), 'xmas_tree_small': ('porch', 3, 1), 'xmas_arch': ('arch', 2, 0),
    'xmas_wreath_post': ('street', 4, 1), 'xmas_gifts': ('scatter', 3, 1), 'xmas_sleigh': ('street', 1, 0),
    'xmas_snowman': ('scatter', 2, 0), 'xmas_candycanes': ('scatter', 4, 0), 'xmas_lantern_post': ('street', 6, 2),
    'xmas_poinsettia': ('porch', 4, 1)}
man = []; total = 0; ok = True
print('%-26s %6s %6s %6s' % ('asset', 'tris', 'glow', 'budget'))
for name in BUDGET:
    ob = ASSETS[name]; gl = ASSETS.get(name + '_glow')
    t = tris(ob) + (tris(gl) if gl else 0); total += t
    vs = [v.co for v in ob.data.vertices] + ([v.co for v in gl.data.vertices] if gl else [])
    r = max(math.hypot(v.x, v.y) for v in vs); h = max(v.z for v in vs); zmin = min(v.z for v in vs)
    kind, n, nt = PLACE[name]
    man.append({'name': name, 'kind': kind, 'r': round(r, 2), 'h': round(h, 2), 'tris': t, 'glow': bool(gl), 'n': n, 'nTown': nt})
    flag = '' if t <= BUDGET[name] else '  OVER BUDGET'
    if t > BUDGET[name]: ok = False
    print('%-26s %6d %6s %6d  r=%.2f h=%.2f zmin=%.3f%s' % (name, t, tris(gl) if gl else '-', BUDGET[name], r, h, zmin, flag))
    ob['yaw'] = -35.0; ob['pitch'] = 24.0
print('PACK TOTAL', total, '(budget 14400)', 'OK' if ok and total <= 14400 else 'OVER')
json.dump(man, open(os.path.join(HERE, 'xmas_decor.json'), 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'xmas_decor.blend'))
kw = dict(filepath=os.path.join(OUT, 'xmas_decor.glb'), export_format='GLB', use_selection=False, export_apply=True, export_normals=False, export_texcoords=False, export_yup=True)
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
print('wrote', OUT)
