# Tombstone: Americana 0.71 - Sweethearts' Day (Valentine's Day) decor, modelled in headless Blender.
# Same style as the Christmas set: low-poly, flat-shaded, vertex colours only, a little hand-made jitter, chunky
# readable shapes. Roses, ribbon, lace, red and pink paper hearts, chocolates and cards. Every asset is one mesh named
# valentine_*, base on the ground at z = 0, centred on x = y = 0, front facing -Y (the game turns each piece to face
# the holiday host). The lantern's pink glass is a second mesh with the same origin and the suffix _glow.
# Run: python3 assets/holiday-src/build_valentine_decor.py -- <outdir>
# Output: <outdir>/valentine_decor.blend, <outdir>/valentine_decor.glb, and the manifest
#         assets/holiday-src/valentine_decor.json.
# Pack: node assets/holiday-src/pack_holiday.js <outdir>/valentine_decor.glb holidays/valentine/decor.js "// ..."
import bpy, bmesh, math, sys, os, json, random
HERE = os.path.dirname(os.path.abspath(globals().get('__file__', 'assets/holiday-src/build_valentine_decor.py')))
sys.path.insert(0, os.path.join(HERE, '..', 'food-src'))
from lib import Mesh, vcol_material, tris, shade, mix, lin, M4
sys.path.insert(0, HERE); import pulp
from mathutils import Vector, Matrix, Euler

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/wip/holiday/valentine_decor_out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('ValVCol', 0.9)
try: MAT.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value = 0.25   # previews: less sheen
except Exception: pass

def glow_material():
    # previews only (the game draws _glow meshes unlit): vertex colour as emission
    m = vcol_material('ValGlow', 0.4)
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

# ---------------- palette (kept a little soft: pinks and reds read warm, not neon) ----------------
RED, RED_D = '#c0343e', '#8e2430'
ROSE, ROSE_D = '#c8303c', '#96202c'
PINK, PINK_L, PINK_D = '#e48fae', '#f2bfd0', '#c86a8e'
LACE, CREAM = '#f5efe4', '#ece0c8'
LEAF, LEAF_D, LEAF_L = '#3c7638', '#2c5a2e', '#55904a'
WOOD, WOOD_D, WOOD_L = '#8a5a32', '#5e3a1e', '#b07a48'
STONE, STONE_D, STONE_L = '#aea594', '#8a826f', '#c4bcaa'
IRON = '#3e3c44'
WATER, WATER_D, WATER_L = '#9ccfe8', '#7cb8dc', '#c4e4f4'
CHOC = '#5c3626'
GOLD = '#dcaa38'
GLASS = '#ffa6c8'          # the lantern's lit pink glass (drawn unlit in game)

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

def face_rot(d):
    """Euler that turns local +Z to direction d"""
    return tuple(Vector(d).normalized().to_track_quat('Z', 'Y').to_euler())

def bicone(m, r, hu, hd, seg=4, loc=(0, 0, 0), rot=(0, 0, 0), col=PINK, scl=(1, 1, 1)):
    """a double cone (bud, berry, tack): 2*seg tris"""
    mt = M4(loc, rot, scl); bm = m.bm
    ring = [bm.verts.new(mt @ Vector((r * math.cos(2 * pi * i / seg), r * math.sin(2 * pi * i / seg), 0))) for i in range(seg)]
    t = bm.verts.new(mt @ Vector((0, 0, hu))); b = bm.verts.new(mt @ Vector((0, 0, -hd)))
    fs = []
    for i in range(seg):
        j = (i + 1) % seg
        fs.append(bm.faces.new((ring[i], ring[j], t))); fs.append(bm.faces.new((ring[j], ring[i], b)))
    paint(m, fs, col)
    return fs

def rope(m, pts, r, sides=3, cols=(PINK,), closed=False, twist=0.0, cap=True, flat=1.0):
    """a tube along a polyline with per-segment colours (ribbons: sides=3 or 4, flat < 1 squashes it into a band)"""
    bm = m.bm; pts = [Vector(p) for p in pts]; n = len(pts); rings = []
    for i, p in enumerate(pts):
        if closed: d = (pts[(i + 1) % n] - pts[(i - 1) % n]).normalized()
        else: d = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
        x = d.cross(up).normalized(); y = d.cross(x).normalized()
        rr = (r[i] if isinstance(r, (list, tuple)) else r)
        rings.append([bm.verts.new(p + (x * math.cos(2 * pi * k / sides + twist * i) * flat + y * math.sin(2 * pi * k / sides + twist * i)) * rr) for k in range(sides)])
    segs = n if closed else n - 1
    for i in range(segs):
        a, b = rings[i], rings[(i + 1) % n]; fs = []
        for k in range(sides):
            fs.append(bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k])))
        paint(m, fs, cols[i % len(cols)], 0.05)
    if cap and not closed:
        f1 = bm.faces.new(list(reversed(rings[0]))); f2 = bm.faces.new(rings[-1])
        paint(m, [f1], cols[0]); paint(m, [f2], cols[(segs - 1) % len(cols)])

def leaf(m, base, direction, length, width, col=LEAF, lift=0.04, up=(0, 0, 1)):
    """a flat diamond leaf with a raised midrib: 6 tris"""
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

def bow(m, loc, s=1.0, col=PINK, rot=(0, 0, 0)):
    """a ribbon bow facing -Y: two loops, a knot and two tails. 32 tris"""
    mt = M4(loc, rot)
    def P(v): return tuple(mt @ Vector(v))
    rr = R(rot, (0, pi / 2, 0)); rl = R(rot, (0, -pi / 2, 0))
    m.cyl(0.13 * s, 0.24 * s, r2=0.0, loc=P((-0.24 * s, 0, 0.02 * s)), rot=rr, col=col, seg=4, scl=(1, 0.45, 1))
    m.cyl(0.13 * s, 0.24 * s, r2=0.0, loc=P((0.24 * s, 0, 0.02 * s)), rot=rl, col=col, seg=4, scl=(1, 0.45, 1))
    m.box((0.1 * s, 0.09 * s, 0.1 * s), loc=P((0, -0.01 * s, 0)), rot=rot, col=shade(col, 0.85))
    for sx in (-1, 1):
        m.cyl(0.05 * s, 0.3 * s, r2=0.0, loc=P((sx * 0.03 * s, 0, -0.02 * s)), rot=R(rot, (0, sx * 0.35, 0), (pi, 0, 0)), col=col, seg=3, scl=(1, 0.4, 1))

def gift(m, size, loc, rz, col, rib, cross=True, bowcol=None):
    """a wrapped box: the box, one or two ribbon bands, and a two-loop bow on top"""
    w, d, h = size; x, y, z = loc
    m.box((w, d, h), loc=(x, y, z + h / 2), rot=(0, 0, rz), col=col, var=0.04)
    m.box((w + 0.02, 0.07, h + 0.02), loc=(x, y, z + h / 2), rot=(0, 0, rz), col=rib)
    if cross: m.box((0.07, d + 0.02, h + 0.02), loc=(x, y, z + h / 2), rot=(0, 0, rz), col=rib)
    bc = bowcol or rib; s = min(w, d)
    for sx in (-1, 1):
        dx, dy = math.cos(rz) * sx, math.sin(rz) * sx
        m.cyl(0.07 * s / 0.4, 0.13 * s / 0.4, r2=0.0, loc=(x + dx * 0.13 * s / 0.4, y + dy * 0.13 * s / 0.4, z + h + 0.03), rot=R((0, 0, rz), (0, -sx * (pi / 2 - 0.5), 0)), col=bc, seg=3)

def paint_top(m, verts, col):
    """paint the flat top cap of a primitive (earth in a barrel, water in a bowl)"""
    zt = max(v.co.z for v in verts)
    fs = {f for v in verts for f in v.link_faces if all(abs(w.co.z - zt) < 1e-4 for w in f.verts)}
    paint(m, fs, col, 0.04)

def curve(pts, n, closed=False):
    """n evenly spaced samples (point, tangent) along a polyline (closed: around a loop, no repeat)"""
    pts = [Vector(p) for p in pts]
    if closed: pts = pts + [pts[0]]
    L = [0.0]
    for i in range(1, len(pts)): L.append(L[-1] + (pts[i] - pts[i - 1]).length)
    out = []
    for k in range(n):
        d = L[-1] * k / (n if closed else n - 1); i = 1
        while i < len(pts) - 1 and L[i] < d: i += 1
        t = (d - L[i - 1]) / max(1e-6, L[i] - L[i - 1])
        out.append((pts[i - 1].lerp(pts[i], t), (pts[i] - pts[i - 1]).normalized()))
    return out

def rose(m, loc, r, col=ROSE, d=(0, 0, 1), spin=0.0):
    """a rose bloom: five petals round a dimpled cup, a tight bud in the middle and a closed underside. 16 tris.
    d is the way the bloom faces."""
    mt = M4(loc, R(face_rot(d), (0, 0, spin))); bm = m.bm; V = lambda p: bm.verts.new(mt @ Vector(p))
    rim = [V((r * math.cos(2 * pi * i / 5), r * math.sin(2 * pi * i / 5), r * (0.5 if i % 2 else 0.62))) for i in range(5)]
    dimple = V((0, 0, r * 0.28)); under = V((0, 0, -r * 0.45))
    top = [bm.faces.new((rim[i], rim[(i + 1) % 5], dimple)) for i in range(5)]
    bot = [bm.faces.new((rim[(i + 1) % 5], rim[i], under)) for i in range(5)]
    for k, f in enumerate(top): paint(m, [f], shade(col, (1.12, 0.92, 1.04, 0.86, 1.0)[k]))
    paint(m, bot, shade(col, 0.72))
    bicone(m, r * 0.4, r * 0.5, r * 0.05, seg=3, loc=tuple(mt @ Vector((0, 0, r * 0.32))), rot=R(face_rot(d), (0, 0, spin + 0.5)), col=shade(col, 0.8))

# ---------------- hearts ----------------
def _heart_raw(t):
    return (16 * math.sin(t) ** 3, 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
_D = [_heart_raw(2 * pi * i / 400) for i in range(400)]
HX0, HX1 = min(p[0] for p in _D), max(p[0] for p in _D)
HZ0, HZ1 = min(p[1] for p in _D), max(p[1] for p in _D)

def heart_pts(n, w, h, scallop=0.0):
    """n points round a heart w wide and h tall, centred on its bounding box (cusp at the top, point at the bottom).
    scallop pushes every other point out (a lace edge)."""
    out = []
    for i in range(n):
        x, z = _heart_raw(2 * pi * i / n)
        x = (x - (HX0 + HX1) / 2) / (HX1 - HX0) * w; z = (z - (HZ0 + HZ1) / 2) / (HZ1 - HZ0) * h
        if scallop and i % 2: x *= 1 + scallop; z *= 1 + scallop
        out.append((x, z))
    return out

def ray_hit(poly, a, c=(0.0, 0.0)):
    """nearest point where a ray from c at angle a leaves the closed polygon poly"""
    dx, dz = math.cos(a), math.sin(a); best = None
    for i in range(len(poly)):
        p, q = poly[i], poly[(i + 1) % len(poly)]
        px, pz = p[0] - c[0], p[1] - c[1]; ex, ez = q[0] - p[0], q[1] - p[1]
        den = dx * ez - dz * ex
        if abs(den) < 1e-12: continue
        t = (px * ez - pz * ex) / den; u = (px * dz - pz * dx) / den
        if t > 1e-9 and -1e-9 <= u <= 1 + 1e-9 and (best is None or t < best): best = t
    return (c[0] + best * dx, c[1] + best * dz)

def heart_ring(angles, w, h, off=0.0, c=(0.0, 0.0)):
    """a heart outline offset by off (positive = outward), sampled on rays from c at the given angles, so rings
    built with the same angles line up and the nearest hit drops the self-crossing loops an offset makes"""
    poly = heart_pts(480, w, h)
    if off:
        n = len(poly); area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
        sgn = 1 if area > 0 else -1; q = []
        for i in range(n):
            a, b = poly[i - 1], poly[(i + 1) % n]; dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1
            q.append((poly[i][0] + sgn * dz / L * off, poly[i][1] - sgn * dx / L * off))
        poly = q
    return [ray_hit(poly, a, c) for a in angles]

def heart_prism(m, n, w, h, depth, loc=(0, 0, 0), rot=(0, 0, 0), col=RED, side=None, back=None, bulge=0.0, back_bulge=0.0, scallop=0.0, var=0.06):
    """a heart standing in the local XZ plane, front facing -Y, `depth` thick. With bulge the front domes out
    (a puffy painted or paper heart, 4n tris); flat it is 4n-4 tris."""
    mt = M4(loc, rot); bm = m.bm; pts = heart_pts(n, w, h, scallop)
    F = [bm.verts.new(mt @ Vector((x, -depth / 2, z))) for x, z in pts]
    B = [bm.verts.new(mt @ Vector((x, depth / 2, z))) for x, z in pts]
    cz = -0.06 * h            # fan centre: a little below the box centre, well clear of the cusp
    if bulge:
        fc = bm.verts.new(mt @ Vector((0, -depth / 2 - bulge, cz)))
        ff = [bm.faces.new((F[i], F[(i + 1) % n], fc)) for i in range(n)]
    else: ff = [bm.faces.new(F)]
    if back_bulge:
        bc = bm.verts.new(mt @ Vector((0, depth / 2 + back_bulge, cz)))
        bf = [bm.faces.new((B[(i + 1) % n], B[i], bc)) for i in range(n)]
    else: bf = [bm.faces.new(list(reversed(B)))]
    sf = [bm.faces.new((F[(i + 1) % n], F[i], B[i], B[(i + 1) % n])) for i in range(n)]
    for k, f in enumerate(ff): paint(m, [f], shade(col, 1.06 if k % 2 else 0.95) if bulge else col, var)
    paint(m, bf, back or shade(col, 0.85), var); paint(m, sf, side or shade(col, 0.78), var * 0.5)

def heart_flat(m, n, w, h, depth, loc, rz, col, side=None, bulge=0.0):
    """a heart lying flat (front facing up, point toward -Y before rz): a chocolate box or its lid"""
    heart_prism(m, n, w, h, depth, loc=(loc[0], loc[1], loc[2] + depth / 2), rot=R((0, 0, rz), (-pi / 2, 0, 0)), col=col, side=side, bulge=bulge, var=0.03)

# ---------------- the town-square fountain ----------------
def fountain():
    m = Mesh('valentine_fountain', 801)
    N = 20; W, Hh = 4.7, 4.3                 # heart basin: point toward the front (-Y), lobes at the back
    H, ZW, WALL, STEP, ST = 0.72, 0.56, 0.26, 0.2, 0.16
    C = (0.0, -0.06 * Hh)                                    # (x, y): heart z -> world y, so the point is at -Y
    ANG = [-pi / 2 + 2 * pi * i / N for i in range(N)]       # rays from C: hits the point (-90) and the cusp (+90)
    base = heart_ring(ANG, W, Hh, 0.0, C); step = heart_ring(ANG, W, Hh, STEP, C); inner = heart_ring(ANG, W, Hh, -WALL, C)
    bm = m.bm
    def ring(pts, z): return [bm.verts.new((x, y, z)) for x, y in pts]
    S0, S1, O1, O2, I2, I1 = ring(step, 0), ring(step, ST), ring(base, ST), ring(base, H), ring(inner, H), ring(inner, ZW)
    def band(a, b, col, var, alt=None):
        fs = [bm.faces.new((a[i], a[(i + 1) % N], b[(i + 1) % N], b[i])) for i in range(N)]
        for k, f in enumerate(fs): paint(m, [f], alt if (alt and k % 2) else col, var)
        return fs
    band(S0, S1, STONE_D, 0.06); band(S1, O1, STONE, 0.05); band(O1, O2, STONE, 0.07, STONE_L)
    band(O2, I2, STONE_L, 0.04); band(I2, I1, STONE_D, 0.05)
    wc = bm.verts.new((0, -0.06 * Hh, ZW))
    wf = [bm.faces.new((I1[(i + 1) % N], I1[i], wc)) for i in range(N)]
    for k, f in enumerate(wf): paint(m, [f], (WATER, WATER_L, WATER_D)[k % 3], 0.03)
    paint(m, [bm.faces.new(list(reversed(S0)))], STONE_D)
    # cast-iron column with a raised upper bowl of water
    CX, CY = 0.0, -0.06 * Hh
    m.cyl(0.42, 0.34, loc=(CX, CY, ZW - 0.02), r2=0.34, col=IRON, seg=8, var=0.05)
    UB = 2.38                                                                             # upper bowl
    m.cyl(0.15, UB - ZW - 0.26, loc=(CX, CY, ZW + 0.3), r2=0.11, col=IRON, seg=8, var=0.05)
    paint_top(m, m.cyl(0.22, 0.32, loc=(CX, CY, UB), r2=0.86, col=IRON, seg=10, var=0.04), WATER_L)
    m.ring(0.86, 0.06, loc=(CX, CY, UB + 0.32), col='#4a4850', seg=10, sides=3)           # bowl lip
    m.cyl(0.1, 0.36, loc=(CX, CY, UB + 0.3), r2=0.07, col=IRON, seg=6)
    # a red painted-iron heart on top, with a lace-white edge behind it
    heart_prism(m, 16, 0.96, 0.86, 0.12, loc=(CX, CY, UB + 1.06), col=RED, bulge=0.08, back_bulge=0.05)
    heart_prism(m, 16, 1.1, 1.0, 0.05, loc=(CX, CY + 0.08, UB + 1.06), col=LACE, back=RED_D, scallop=0.05)   # reviewer: red behind, so the heart reads from every side
    # water spilling from the upper bowl into the basin
    for k in range(6):
        a = -pi / 2 + 2 * pi * (k + 0.5) / 6
        ca, sa = math.cos(a), math.sin(a)
        rad = [(0.86, UB + 0.33), (1.04, UB + 0.1), (1.14, ZW + 0.01)]
        rope(m, [(CX + r * ca, CY + r * sa, z) for r, z in rad], [0.05, 0.042, 0.05], sides=3, cols=(WATER_L, WATER))
    # a pink ribbon band on the column, a bow on the front
    m.cyl(0.165, 0.12, loc=(CX, CY, 1.4), col=PINK, seg=8, cap=False)
    bow(m, (CX, CY - 0.2, 1.47), 0.75, PINK)
    # a rose garland swagged round the outside of the basin
    loop = heart_ring([-pi / 2 + 2 * pi * i / 72 for i in range(72)], W, Hh, 0.07, C)
    K = 8; NT = 40
    rib = []
    for j, (p, d) in enumerate(curve([(x, y, 0) for x, y in loop], NT, closed=True)):
        u = (j % (NT // K)) / (NT // K)
        z = H - 0.06 - 0.24 * math.sin(pi * u)
        rot = R(face_rot(d), (0, 0, m.rng.uniform(0, pi)))
        s = 1 + m.rng.uniform(-0.12, 0.12)
        bicone(m, 0.14 * s, 0.22, 0.22, seg=4, loc=(p.x, p.y, z), rot=rot, col=(LEAF, LEAF_L, LEAF_D)[j % 3], scl=(1, 0.7, 1))
        if j % 2 == 0:                       # every other tuft carries a point of the ribbon
            out = Vector((d.y, -d.x, 0))
            if out.dot(Vector((p.x - CX, p.y - CY, 0))) < 0: out = -out
            rib.append((p.x + out.x * 0.11, p.y + out.y * 0.11, z + 0.03))
    rope(m, rib, 0.05, sides=3, cols=(PINK, PINK_L), closed=True, flat=0.5)   # the ribbon woven through the garland
    hangs = curve([(x, y, 0) for x, y in loop], K, closed=True)
    for k, (p, d) in enumerate(hangs):
        out = Vector((d.y, -d.x, 0))
        if out.dot(Vector((p.x - CX, p.y - CY, 0))) < 0: out = -out
        rose(m, (p.x + out.x * 0.04, p.y + out.y * 0.04, H + 0.02), 0.15, (ROSE, PINK)[k % 2], d=(out.x * 0.6, out.y * 0.6, 1), spin=k)
        if k % 2 == 0: rose(m, (p.x + out.x * 0.1, p.y + out.y * 0.1, H - 0.16), 0.13, PINK_L, d=(out.x, out.y, 0.3), spin=k + 1)
    for k, (p, d) in enumerate(curve([(x, y, 0) for x, y in loop], NT, closed=True)):
        if (k % (NT // K)) != NT // K // 2: continue
        out = Vector((d.y, -d.x, 0))
        if out.dot(Vector((p.x - CX, p.y - CY, 0))) < 0: out = -out
        if k // (NT // K) % 2 == 0:          # a bow in the middle of every other swag
            bow(m, (p.x + out.x * 0.1, p.y + out.y * 0.1, H - 0.28), 0.55, (PINK, RED)[(k // (NT // K) // 2) % 2], rot=(0, 0, math.atan2(out.x, -out.y)))
        else:                                # a rose in the others
            rose(m, (p.x + out.x * 0.12, p.y + out.y * 0.12, H - 0.3), 0.13, ROSE, d=(out.x, out.y, 0.2), spin=k)
    done(m)

# ---------------- the street arch ----------------
def arch():
    m = Mesh('valentine_arch', 811)
    X = 3.85; TOP = 4.3
    for s in (-1, 1):
        m.box((0.55, 0.55, 0.36), loc=(s * X, 0, 0.18), col=STONE_D, var=0.06, jit=0.02)    # fieldstone footing
        m.box((0.44, 0.44, TOP - 0.2), loc=(s * X, 0, 0.36 + (TOP - 0.2 - 0.36) / 2 + 0.0), col='#f0e6dc', var=0.04)   # whitewashed post
        m.cyl(0.3, 0.3, r2=0.0, loc=(s * X, 0, TOP + 0.05), rot=(0, 0, pi / 4), col=RED_D, seg=4)   # cap
        # a pink ribbon wound up the post, roses and leaves on the opposite spiral
        pts = []
        for i in range(11):
            t = i / 10; a = t * 2 * 2 * pi + (0 if s < 0 else pi)
            pts.append((s * X + 0.205 * math.cos(a), 0.205 * math.sin(a), 0.55 + t * 3.4))
        rope(m, pts, 0.1, sides=3, cols=(RED, ROSE), flat=0.55)
        for i in range(6):
            t = (i + 0.5) / 6; a = t * 2 * 2 * pi + (pi if s < 0 else 0)
            out = Vector((math.cos(a), math.sin(a), 0))
            p = Vector((s * X, 0, 0.7 + t * 3.3)) + out * 0.2
            rose(m, tuple(p + out * 0.08), 0.2, (PINK, ROSE, PINK)[i % 3], d=(out.x, out.y, 0.25), spin=i)
            tng = Vector((-math.sin(a), math.cos(a), 0.4))
            leaf(m, tuple(p - Vector((0, 0, 0.16))), tuple(tng + out * 0.6), 0.3, 0.15, LEAF, lift=0.03, up=tuple(out))
    m.box((8.3, 0.28, 0.28), loc=(0, 0, TOP - 0.14), col=WOOD_L, var=0.05)                  # crossbeam
    m.box((8.0, 0.2, 0.12), loc=(0, 0, TOP - 0.34), col=WOOD_D)
    # the big painted-wood heart standing on the middle of the beam, a lace edge behind it
    HC = TOP + 0.4
    heart_prism(m, 18, 1.74, 1.56, 0.18, loc=(0, -0.07, HC), col=RED, bulge=0.15, back_bulge=0.07)
    heart_prism(m, 24, 1.98, 1.78, 0.06, loc=(0, 0.07, HC - 0.02), col=LACE, back=RED_D, scallop=0.045)   # reviewer: riders reach the arch from behind too
    # ribbon swags from the post tops to the heart, a bow at each post and a pair of roses at each low point
    for s in (-1, 1):
        x0, z0 = s * (X - 0.05), TOP - 0.05; x1, z1 = s * 0.8, TOP + 0.02
        pts = []
        for i in range(8):
            t = i / 7
            pts.append((x0 + (x1 - x0) * t, -0.24, z0 + (z1 - z0) * t - 0.75 * math.sin(pi * t)))
        rope(m, pts, 0.06, sides=3, cols=(PINK,), flat=0.45)
        bow(m, (s * X, -0.36, TOP - 0.18), 1.0, RED)
        xm = (x0 + x1) / 2; zm = (z0 + z1) / 2 - 0.75
        rose(m, (xm - 0.15, -0.32, zm - 0.06), 0.2, ROSE, d=(0, -1, 0.2), spin=s)
        rose(m, (xm + 0.17, -0.32, zm - 0.02), 0.18, PINK, d=(0, -1, 0.3), spin=s + 2)
        leaf(m, (xm, -0.28, zm - 0.16), (0.2 * s, -0.2, -1), 0.3, 0.15, LEAF, lift=0.03, up=(0, -1, 0))
    done(m)

# ---------------- street, porch and scatter pieces ----------------
def roses():
    m = Mesh('valentine_roses', 821)
    paint_top(m, m.cyl(0.42, 0.46, r2=0.49, col=WOOD, seg=8, var=0.06), '#7e5a3a')        # half barrel of earth
    m.cyl(0.437, 0.06, loc=(0, 0, 0.08), r2=0.447, col=IRON, seg=8, cap=False)
    m.cyl(0.473, 0.09, loc=(0, 0, 0.32), r2=0.485, col=PINK, seg=8, cap=False)               # a pink ribbon round it
    m.box((0.12, 0.05, 0.14), loc=(0, -0.48, 0.365), col=PINK_D)                              # the knot, at the front
    # the bush: a few leafy lumps
    for k, (x, y, z, s) in enumerate(((0, 0.02, 0.72, 0.42), (-0.24, -0.14, 0.6, 0.3), (0.25, -0.12, 0.62, 0.3), (0.06, 0.25, 0.62, 0.3))):
        m.ico(s, loc=(x, y, z), scl=(1, 1, 0.82), col=(LEAF, LEAF_L, LEAF, LEAF_D)[k], sub=0, var=0.1, jit=0.03)
    R9 = [((0.0, 0.0, 1.06), (0, 0, 1), ROSE), ((-0.22, -0.18, 0.9), (-0.5, -0.6, 0.7), PINK), ((0.22, -0.2, 0.92), (0.5, -0.6, 0.7), ROSE),
          ((0.0, -0.34, 0.76), (0, -1, 0.4), ROSE), ((-0.38, 0.05, 0.74), (-1, 0, 0.5), ROSE), ((0.38, 0.08, 0.76), (1, 0.1, 0.5), PINK),
          ((-0.15, 0.3, 0.92), (-0.3, 0.6, 0.8), PINK), ((0.2, 0.28, 0.9), (0.4, 0.5, 0.8), ROSE), ((-0.3, -0.36, 0.56), (-0.5, -1, 0.2), PINK_L)]
    for k, (p, d, c) in enumerate(R9):
        rose(m, p, 0.13 if k else 0.15, c, d=d, spin=k * 0.7)
    done(m)

def bench():
    m = Mesh('valentine_bench', 831)
    W, D, SZ = 1.8, 0.56, 0.52
    m.box((W, D, 0.1), loc=(0, 0, SZ), col=WOOD_L, var=0.05)                                   # seat
    for sx in (-1, 1):
        for sy in (-1, 1):
            m.box((0.1, 0.1, SZ - 0.05), loc=(sx * (W / 2 - 0.12), sy * (D / 2 - 0.08), (SZ - 0.05) / 2), col=IRON)   # cast-iron legs
        m.box((0.09, D + 0.04, 0.07), loc=(sx * (W / 2 - 0.02), -0.02, SZ + 0.3), col=WOOD)           # arm rests
        m.box((0.07, 0.07, 0.3), loc=(sx * (W / 2 - 0.02), -D / 2 + 0.08, SZ + 0.15), col=IRON)       # arm supports
    # the back: a board with a heart cut out of it, leaning back a little, on two posts
    tilt = -0.13
    bw, bh, bz, by = 1.62, 0.66, SZ + 0.06, D / 2 - 0.06
    for sx in (-1, 1):
        m.box((0.1, 0.1, bh + 0.2), loc=(sx * (bw / 2 + 0.03), by + 0.02, bz + (bh + 0.2) / 2), rot=(tilt, 0, 0), col=WOOD)
    mt = M4((0, by + 0.04, bz), (tilt, 0, 0)); bm = m.bm
    hw, hh, hz = 0.5, 0.46, bh * 0.52                        # the heart hole
    hp = heart_pts(400, hw, hh)
    def ray_heart(a):
        best = None
        for i in range(len(hp)):
            p, q = hp[i], hp[(i + 1) % len(hp)]
            dx, dz = math.cos(a), math.sin(a); ex, ez = q[0] - p[0], q[1] - p[1]
            den = dx * ez - dz * ex
            if abs(den) < 1e-9: continue
            t = (p[0] * ez - p[1] * ex) / den; u = (p[0] * dz - p[1] * dx) / den
            if t > 0 and -1e-6 <= u <= 1 + 1e-6 and (best is None or t < best): best = t
        return (best * math.cos(a), best * math.sin(a))
    def ray_rect(a, hx0, hx1, z0, z1):
        dx, dz = math.cos(a), math.sin(a); ts = []
        if dx > 1e-9: ts.append(hx1 / dx)
        if dx < -1e-9: ts.append(hx0 / dx)
        if dz > 1e-9: ts.append(z1 / dz)
        if dz < -1e-9: ts.append(z0 / dz)
        t = min(ts); return (t * dx, t * dz)
    z0, z1 = -hz, bh - hz                                    # board edges relative to the heart centre
    cor = [math.atan2(z1, bw / 2), math.atan2(z1, -bw / 2), math.atan2(z0, -bw / 2), math.atan2(z0, bw / 2)]
    angs = sorted(set([round(a, 6) for a in cor] + [pi / 2, -pi / 2, 0.0, pi, 0.6, 2.54, 1.15, 1.99, -0.75, -2.39]))
    angs = sorted(a if a > -pi else a + 2 * pi for a in angs)
    hole = [ray_heart(a) for a in angs]; edge = [ray_rect(a, -bw / 2, bw / 2, z0, z1) for a in angs]
    n = len(angs); T = 0.07
    def V(x, y, z): return bm.verts.new(mt @ Vector((x, y, z + hz)))
    Ef = [V(x, -T / 2, z) for x, z in edge]; Eb = [V(x, T / 2, z) for x, z in edge]
    Hf = [V(x, -T / 2, z) for x, z in hole]; Hb = [V(x, T / 2, z) for x, z in hole]
    fr, bk, sd, inn = [], [], [], []
    for i in range(n):
        j = (i + 1) % n
        fr.append(bm.faces.new((Ef[i], Ef[j], Hf[j], Hf[i]))); bk.append(bm.faces.new((Eb[j], Eb[i], Hb[i], Hb[j])))
        sd.append(bm.faces.new((Ef[j], Ef[i], Eb[i], Eb[j]))); inn.append(bm.faces.new((Hf[i], Hf[j], Hb[j], Hb[i])))
    paint(m, fr, WOOD_L, 0.05); paint(m, bk, WOOD, 0.05); paint(m, sd, WOOD, 0.03); paint(m, inn, RED, 0.03)   # the cut edge painted red
    m.box((bw + 0.16, 0.1, 0.08), loc=(0, by + 0.04 - math.sin(tilt) * (bh + 0.02), bz + bh + 0.04), rot=(tilt, 0, 0), col=WOOD)   # top rail
    # a ribbon bow on the top rail
    bow(m, (0.0, by - 0.06 - math.sin(tilt) * (bh + 0.06), bz + bh + 0.1), 0.62, PINK, rot=(tilt, 0, 0))
    done(m)

def gifts():
    m = Mesh('valentine_gifts', 841)
    # a big red heart box of chocolates, its lid a touch wider, and a smaller pink one on top
    heart_flat(m, 10, 0.92, 0.84, 0.16, (0.0, 0.0, 0.0), 0.12, RED_D, side=RED_D)
    heart_flat(m, 12, 0.98, 0.9, 0.09, (0.0, 0.0, 0.16), 0.12, RED, side=GOLD)
    tl = -0.22; hz = 0.25 + 0.31                                                               # stood on its point, leaning back
    heart_prism(m, 12, 0.66, 0.62, 0.13, loc=(0.0, 0.12, hz), rot=(tl, 0, 0), col=PINK_D, var=0.03)
    heart_prism(m, 12, 0.72, 0.68, 0.05, loc=(0.0, 0.12 - 0.08, hz + 0.02), rot=(tl, 0, 0), col=PINK, side=LACE, bulge=0.04, var=0.03)
    m.cyl(0.08, 0.14, r2=0.0, loc=(-0.05, 0.03, hz + 0.27), rot=(tl, -1.0, 0), col=RED, seg=3)       # a little bow at the cusp
    m.cyl(0.08, 0.14, r2=0.0, loc=(0.05, 0.03, hz + 0.27), rot=(tl, 1.0, 0), col=RED, seg=3)
    # wrapped boxes beside them
    gift(m, (0.4, 0.38, 0.34), (0.62, 0.05, 0), -0.35, LACE, RED, cross=False)
    gift(m, (0.32, 0.3, 0.24), (-0.6, -0.08, 0), 0.4, PINK_L, RED, cross=False)
    done(m)

def cardboard():
    m = Mesh('valentine_cardboard', 851)
    BW, BH, BZ = 1.6, 1.08, 0.82
    for sx in (-1, 1):
        m.box((0.14, 0.14, BZ + BH + 0.12), loc=(sx * (BW / 2 + 0.03), 0.04, (BZ + BH + 0.12) / 2), col=WOOD, var=0.05, jit=0.008)
    m.box((BW + 0.1, 0.08, BH + 0.1), loc=(0, 0.05, BZ + BH / 2), col=WOOD_D)                     # frame
    m.box((BW - 0.04, 0.06, BH - 0.04), loc=(0, 0.02, BZ + BH / 2), col='#c79a68', var=0.04)       # the board
    for sx in (-1, 1):                                                                              # a little roof
        m.box((BW / 2 + 0.24, 0.34, 0.06), loc=(sx * (BW / 4 + 0.08), 0.04, BZ + BH + 0.2), rot=(0, sx * 0.32, 0), col=RED_D, var=0.04)
    # valentine cards pinned up (cream, pink, white), and paper hearts
    cards = [(-0.56, 1.64, 0.1, CREAM), (-0.18, 1.6, -0.14, PINK_L), (0.22, 1.66, 0.08, LACE), (0.58, 1.58, -0.1, CREAM),
             (-0.42, 1.14, -0.06, LACE), (0.4, 1.12, 0.12, PINK_L)]
    for x, z, r, c in cards:
        m.box((0.26, 0.025, 0.34), loc=(x, -0.025, z), rot=(0, r, 0), col=c, var=0.03)
    hearts = [(-0.05, 1.18, 0.0, 0.34, RED), (0.62, 1.04 + 0.32, 0.2, 0.18, PINK), (-0.68, 1.04 + 0.08, -0.25, 0.2, RED)]
    for x, z, r, s, c in hearts:
        heart_prism(m, 8, s, s * 0.92, 0.05, loc=(x, -0.035, z), rot=(0, r, 0), col=c, var=0.03)
    done(m)

def lantern_post():
    m = Mesh('valentine_lantern_post', 861); g = Mesh('valentine_lantern_post_glow', 862)
    m.box((0.34, 0.34, 0.24), loc=(0, 0, 0.12), col=STONE_D, var=0.06, jit=0.02)
    m.box((0.25, 0.25, 2.7), loc=(0, 0, 1.35), col='#f0e6dc', var=0.04)                      # whitewashed post
    m.box((0.82, 0.1, 0.1), loc=(0.42, 0, 2.5), col=WOOD_D)                                  # arm
    m.box((0.07, 0.07, 0.5), loc=(0.22, 0, 2.27), rot=(0, -0.8, 0), col=WOOD_D)              # brace
    heart_prism(m, 10, 0.34, 0.31, 0.06, loc=(0, 0, 2.86), col=RED, bulge=0.03)              # heart finial
    LX = 0.72
    m.box((0.03, 0.03, 0.2), loc=(LX, 0, 2.36), col=IRON)                                    # hook chain
    m.cyl(0.21, 0.14, r2=0.0, loc=(LX, 0, 2.18), rot=(0, 0, pi / 4), col=IRON, seg=4)        # cap
    m.box((0.3, 0.3, 0.05), loc=(LX, 0, 2.17), col=IRON)
    m.box((0.32, 0.32, 0.07), loc=(LX, 0, 1.75), col=IRON)                                   # base
    for dx in (-1, 1):
        for dy in (-1, 1):
            m.box((0.035, 0.035, 0.4), loc=(LX + dx * 0.135, dy * 0.135, 1.96), col=IRON)    # frame
    g.box((0.24, 0.24, 0.36), loc=(LX, 0, 1.96), col=GLASS)                                  # the lit pink glass
    # a pink ribbon tied on the post below the arm, its tails fluttering
    m.box((0.2, 0.2, 0.08), loc=(0, 0, 2.3), col=PINK)
    bow(m, (0, -0.13, 2.3), 0.6, PINK)
    done(m); done(g, True)

fountain(); arch(); roses(); bench(); gifts(); cardboard(); lantern_post()

# ---------------- stats, budgets and the manifest ----------------
BUDGET = {'valentine_fountain': 2400, 'valentine_arch': 1440, 'valentine_roses': 480, 'valentine_bench': 480,
          'valentine_gifts': 400, 'valentine_cardboard': 400, 'valentine_lantern_post': 400}
PLACE = {  # kind, n per capital, n per small town (the same counts as holidays/valentine/pack.js)
    'valentine_fountain': ('centerpiece', 1, 0), 'valentine_arch': ('arch', 2, 0), 'valentine_roses': ('porch', 6, 2),
    'valentine_bench': ('porch', 3, 1), 'valentine_gifts': ('scatter', 3, 1), 'valentine_cardboard': ('street', 2, 0),
    'valentine_lantern_post': ('street', 6, 2)}
man = []; total = 0; ok = True
print('%-28s %6s %6s %6s' % ('asset', 'tris', 'glow', 'budget'))
for name in BUDGET:
    ob = ASSETS[name]; gl = ASSETS.get(name + '_glow')
    t = tris(ob) + (tris(gl) if gl else 0); total += t
    vs = [v.co for v in ob.data.vertices] + ([v.co for v in gl.data.vertices] if gl else [])
    r = max(math.hypot(v.x, v.y) for v in vs); h = max(v.z for v in vs); zmin = min(v.z for v in vs)
    kind, n, nt = PLACE[name]
    man.append({'name': name, 'kind': kind, 'r': round(r, 2), 'h': round(h, 2), 'tris': t, 'glow': bool(gl), 'n': n, 'nTown': nt})
    flag = '' if t <= BUDGET[name] else '  OVER BUDGET'
    if t > BUDGET[name]: ok = False
    print('%-28s %6d %6s %6d  r=%.2f h=%.2f zmin=%.3f%s' % (name, t, tris(gl) if gl else '-', BUDGET[name], r, h, zmin, flag))
    ob['yaw'] = -35.0; ob['pitch'] = 24.0
print('PACK TOTAL', total, '(budget 14400)', 'OK' if ok and total <= 14400 else 'OVER')
json.dump(man, open(os.path.join(HERE, 'valentine_decor.json'), 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'valentine_decor.blend'))
kw = dict(filepath=os.path.join(OUT, 'valentine_decor.glb'), export_format='GLB', use_selection=False, export_apply=True, export_normals=False, export_texcoords=False, export_yup=True)
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
print('wrote', OUT)
