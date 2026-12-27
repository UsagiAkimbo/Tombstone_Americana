# Tombstone: Americana 0.71 - All Hallows' Eve (Halloween) costume pieces, modelled in headless Blender.
# Hats and neckwear the game puts on bosses, rares and some ordinary creatures while the holiday runs.
# Same style as the Christmas decor: low-poly, flat-shaded, vertex colours only, chunky shapes that read at a distance.
# Built on the reference head (docs/HOLIDAY_PACKS.md, "Costume conventions"): a sphere of radius 0.5 centred at the
# origin, front -Y. head pieces sit on top of it (underside on the sphere, from about z = +0.25 up); neck pieces ring
# the neck at z = -0.6 with an inner radius of 0.3; helm pieces enclose a sphere of radius 0.55 with the face at -Y.
# The pumpkin's lit face is a second mesh with the suffix _glow (drawn unlit by the game). Each piece <= 250 triangles,
# the _glow part included. The reference head is not exported.
# Run: python3 assets/holiday-src/build_hallows_costumes.py -- <outdir>
# Output: <outdir>/hallows_costumes.blend and .glb, the manifest assets/holiday-src/hallows_costumes.json and,
# through pack_holiday.js, holidays/hallows/costumes.js.
import bpy, bmesh, math, sys, os, json, random, subprocess
HERE = os.path.dirname(os.path.abspath(globals().get('__file__', 'assets/holiday-src/build_hallows_costumes.py')))
sys.path.insert(0, os.path.join(HERE, '..', 'food-src'))
from lib import Mesh, vcol_material, tris, shade, mix, lin, M4
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pulp
from mathutils import Vector, Matrix, Euler

PACK = 'hallows'
OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/wip/holiday/%s_costumes_out' % PACK
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('CostumeVCol', 0.8)
try: MAT.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value = 0.3
except Exception: pass
coll = bpy.context.scene.collection
pi = math.pi
ASSETS = {}

def glow_material():
    # previews only (the game draws _glow meshes unlit): vertex colour as emission
    m = vcol_material('CostumeGlow', 0.4)
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    vc = [n for n in nt.nodes if n.bl_idname == 'ShaderNodeVertexColor'][0]
    ec = b.inputs.get('Emission Color') or b.inputs.get('Emission')
    nt.links.new(vc.outputs['Color'], ec)
    b.inputs['Emission Strength'].default_value = 4.0
    return m
GMAT = glow_material()

def done(m):
    pulp.trim(m)
    ob = m.finish(coll, MAT); ASSETS[m.name] = ob
    pulp.paint(ob, ground=False, dust=False, head=True, strength=0.8)
    return ob

# ---------------- helpers (kept here; lib.py is shared and not edited) ----------------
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

def rope(m, pts, r, sides=4, cols=('#888888',), twist=0.0, cap=True, var=0.04):
    """a tube along a polyline with per-segment colours; r is a float or a list per point. A last radius of 0 ends in
    a point (a horn or hat tip)."""
    bm = m.bm; pts = [Vector(p) for p in pts]; n = len(pts); rings = []; x = None
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        if x is None:
            up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
            x = d.cross(up).normalized()
        else:                                            # parallel transport: the rings don't twist where the path turns
            x = (x - d * x.dot(d)).normalized()
        y = d.cross(x).normalized()
        rr = r[i] if isinstance(r, (list, tuple)) else r
        if rr <= 0: rings.append([bm.verts.new(p)]); continue
        rings.append([bm.verts.new(p + (x * math.cos(2 * pi * k / sides + twist * i) + y * math.sin(2 * pi * k / sides + twist * i)) * rr) for k in range(sides)])
    for i in range(n - 1):
        a, b = rings[i], rings[i + 1]; fs = []
        if len(b) == 1:
            for k in range(sides): fs.append(bm.faces.new((a[k], a[(k + 1) % sides], b[0])))
        else:
            for k in range(sides): fs.append(bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k])))
        paint(m, fs, cols[i % len(cols)], var)
    if cap:
        paint(m, [bm.faces.new(list(reversed(rings[0])))], cols[0])
        if len(rings[-1]) > 1: paint(m, [bm.faces.new(rings[-1])], cols[(n - 2) % len(cols)])

def fan_shape(m, outline, centre, depth, mt, cols, col_back=None, depth_back=None, var=0.0):
    """a flat shape from a 2D outline [(u, v)] in the local XZ plane, facing -Y, bulged to a point front and back
    (a heart, a star, a wing): 2 tris per outline point. cols cycles over the front facets."""
    bm = m.bm
    ring = [bm.verts.new(mt @ Vector((u, 0, v))) for (u, v) in outline]
    cu, cv = centre
    f0 = bm.verts.new(mt @ Vector((cu, -depth, cv)))
    b0 = bm.verts.new(mt @ Vector((cu, depth if depth_back is None else depth_back, cv)))
    n = len(ring)
    for i in range(n):
        j = (i + 1) % n
        paint(m, [bm.faces.new((ring[i], ring[j], f0))], cols[i % len(cols)], var)
        paint(m, [bm.faces.new((ring[j], ring[i], b0))], col_back or shade(cols[0], 0.78))

def heart_outline(w, n=16):
    """a heart w wide in (u, v), the cleft on top at v ~ +0.17 w, the point at v ~ -0.53 w"""
    k = w / 32.0; pts = []
    for i in range(n):
        t = 2 * pi * i / n
        pts.append((16 * math.sin(t) ** 3 * k, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * k))
    return pts

def heart(m, w, depth, loc, rot, col, n=16):
    """a puffy heart facing -Y, its middle at loc: 2n tris"""
    cols = (shade(col, 1.08), shade(col, 0.94))
    fan_shape(m, heart_outline(w, n), (0, 0.05 * w), depth, M4(loc, rot), cols, shade(col, 0.72))

def leaf(m, base, direction, length, width, col, lift=0.03, up=(0, 0, 1)):
    """a flat diamond leaf with a raised midrib: 6 tris"""
    bm = m.bm; base = Vector(base); d = Vector(direction).normalized(); u = Vector(up)
    s = d.cross(u)
    if s.length < 1e-4: s = d.cross(Vector((1, 0, 0)))
    s.normalize(); nn = s.cross(d).normalized()
    if nn.dot(u) < 0: nn = -nn
    b = bm.verts.new(base); t = bm.verts.new(base + d * length)
    p1 = bm.verts.new(base + d * length * 0.42 + s * width / 2); p2 = bm.verts.new(base + d * length * 0.42 - s * width / 2)
    c = bm.verts.new(base + d * length * 0.42 + nn * lift)
    top = [bm.faces.new((b, p1, c)), bm.faces.new((p1, t, c)), bm.faces.new((t, p2, c)), bm.faces.new((p2, b, c))]
    bot = [bm.faces.new((b, t, p1)), bm.faces.new((b, p2, t))]
    for k, f in enumerate(top): paint(m, [f], shade(col, 1.08 if k % 2 else 0.94))
    paint(m, bot, shade(col, 0.8))

def headband(m, col, Rb=0.53, A=math.radians(62), w=0.1, t=0.05, n=8, tilt=0.18, col_edge=None):
    """an alice band over the top of the reference head, ear to ear, tipped forward by tilt (radians about X).
    Rectangular section, w across and t thick, its inner face on the sphere. 8n + 4 tris.
    Returns frame(theta) -> (point on the band's outer face, outward direction) for things mounted on it."""
    bm = m.bm; T = Matrix.Rotation(tilt, 4, 'X'); rings = []
    for i in range(n + 1):
        th = -A + 2 * A * i / n
        r = Vector((math.sin(th), 0, math.cos(th))); y = Vector((0, 1, 0)); c = r * Rb
        q = [c - r * t / 2 - y * w / 2, c + r * t / 2 - y * w / 2, c + r * t / 2 + y * w / 2, c - r * t / 2 + y * w / 2]
        rings.append([bm.verts.new(T @ p) for p in q])
    for i in range(n):
        a, b = rings[i], rings[i + 1]
        for k in range(4):
            f = bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
            paint(m, [f], col if k == 1 else (shade(col, 0.82) if k == 3 else (col_edge or shade(col, 0.92))))
    paint(m, [bm.faces.new(list(reversed(rings[0]))), bm.faces.new(rings[-1])], shade(col, 0.85))
    def frame(th):
        r = Vector((math.sin(th), 0, math.cos(th)))
        return T @ (r * (Rb + t / 2)), (T.to_3x3() @ r).normalized()
    return frame

def dot(m, c, nrm, r, col, h=0.008, seg=5):
    """a slightly raised round dot on a surface (polka dot): seg tris, front only (it sits flat on the surface)"""
    bm = m.bm; c = Vector(c); nrm = Vector(nrm).normalized()
    a = nrm.cross(Vector((0, 0, 1)) if abs(nrm.z) < 0.9 else Vector((1, 0, 0))).normalized(); b = nrm.cross(a)
    ring = [bm.verts.new(c + (a * math.cos(2 * pi * i / seg) + b * math.sin(2 * pi * i / seg)) * r) for i in range(seg)]
    top = bm.verts.new(c + nrm * h)
    fs = [bm.faces.new((ring[i], ring[(i + 1) % seg], top)) for i in range(seg)]
    fs.append(bm.faces.new(list(reversed(ring))))      # closed underside (hidden on the surface), so normals stay outward
    paint(m, fs, col)

def ribbon_loop(m, a, b, w0, w1, d0, d1, col, sides=6, recess=0.5, puff=1.12, col_in=None, roll=0.0):
    """one loop of a bow (or one wing of a bow tie) from the knot at a to the open end at b: a puffy tube with a
    pinched knot end and a recessed (shadowed) open end. sides*4 + sides + (sides - 2) tris."""
    bm = m.bm; a = Vector(a); b = Vector(b); ax = (b - a).normalized()
    up = Vector((0, 0, 1)) if abs(ax.z) < 0.9 else Vector((1, 0, 0))
    v = (up - ax * up.dot(ax)).normalized(); u = ax.cross(v)
    if roll: v, u = (v * math.cos(roll) + u * math.sin(roll)), (u * math.cos(roll) - v * math.sin(roll))
    def ring(p, w, d):
        return [bm.verts.new(p + v * (w / 2) * math.cos(2 * pi * k / sides + pi / 2 + pi / sides) +
                             u * (d / 2) * math.sin(2 * pi * k / sides + pi / 2 + pi / sides)) for k in range(sides)]
    r0 = ring(a, w0, d0); r1 = ring(a.lerp(b, 0.55), w1 * puff, d1 * puff); r2 = ring(b, w1, d1)
    c = bm.verts.new(b - ax * (b - a).length * recess * 0.35)
    for ra, rb_, k0 in ((r0, r1, 0), (r1, r2, 1)):
        for k in range(sides):
            f = bm.faces.new((ra[k], ra[(k + 1) % sides], rb_[(k + 1) % sides], rb_[k]))
            paint(m, [f], shade(col, (1.1, 0.95, 0.86, 0.95, 1.04, 1.12)[k % 6] if k0 else (1.0, 0.9, 0.8, 0.9, 0.98, 1.04)[k % 6]))
    for k in range(sides):
        paint(m, [bm.faces.new((r2[k], r2[(k + 1) % sides], c))], col_in or shade(col, 0.6))
    paint(m, [bm.faces.new(list(reversed(r0)))], shade(col, 0.7))

def faces_of(verts):
    return {f for v in verts for f in v.link_faces}

def turn_about_head(m, rot):
    """turn the whole piece about the reference head's centre (it stays seated on the sphere)"""
    bmesh.ops.rotate(m.bm, verts=list(m.bm.verts), cent=(0, 0, 0), matrix=Euler(rot).to_matrix())

# ---------------- palette ----------------
HAT, HAT_D, HAT_L = '#2a2432', '#1a1620', '#3c3448'
PURPLE, PURPLE_D = '#8a3cd0', '#5e2496'
BUCKLE = '#f0c440'
ORANGE, ORANGE_D, ORANGE_L = '#f27a14', '#c85a0a', '#ff9a34'
STEM, STEM_D = '#6a7a2a', '#4a561c'
CANDLE = '#ffd23c'
DEVIL, DEVIL_D, DEVIL_L = '#e01c1c', '#a00e10', '#ff4a3a'
BAND_BLK = '#28222c'
WING, WING_D, WING_L = '#2c2236', '#18121e', '#45355a'

# ---------------- the pieces ----------------
def witchhat():
    """hallows_witchhat: a tall, crooked, black pointed witch hat with a wavy brim, a purple band and a gold buckle"""
    m = Mesh('hallows_witchhat', 1601)
    zb = 0.33
    brim = m.cyl(0.66, 0.035, loc=(0, 0, zb - 0.035), seg=14, col=HAT, var=0.05)
    for v in brim:                                         # a wavy, slightly droopy brim
        a = math.atan2(v.co.y, v.co.x); rr = math.hypot(v.co.x, v.co.y)
        if rr > 0.5: v.co.z += 0.035 * math.sin(3 * a + 0.6) - 0.03
    paint(m, [f for f in faces_of(brim) if f.normal.z < -0.5], HAT_D)
    spine = [(0, 0, zb), (0.0, 0.02, zb + 0.2), (-0.01, 0.06, zb + 0.42), (-0.03, 0.13, zb + 0.62), (-0.06, 0.25, zb + 0.78),
             (-0.04, 0.42, zb + 0.86), (0.04, 0.56, zb + 0.82)]
    rope(m, spine, [0.385, 0.32, 0.25, 0.18, 0.12, 0.06, 0.0], sides=8, cols=(HAT, HAT_L, HAT, HAT_L, HAT, HAT_L), var=0.05)
    m.cyl(0.4, 0.11, loc=(0, 0, zb + 0.005), r2=0.345, seg=8, col=PURPLE, var=0.04)        # the band
    # the buckle: a square gold frame on the front of the band, leaning back with the cone
    lean = math.atan2(0.4 - 0.345, 0.11)
    m.ring(0.08, 0.022, loc=(0, -0.385, zb + 0.06), rot=R((pi / 2 - lean, 0, 0), (0, 0, pi / 4)), col=BUCKLE, seg=4, sides=3)
    m.box((0.02, 0.03, 0.1), loc=(0, -0.392, zb + 0.06), rot=(-lean, 0, 0), col=shade(BUCKLE, 0.8))
    turn_about_head(m, (0.06, -0.12, 0))
    done(m)

def pumpkinhelm():
    """hallows_pumpkinhelm: a carved jack-o'-lantern worn over the whole head (clears a radius-0.55 sphere), with a
    stem and a leaf; hallows_pumpkinhelm_glow is the lit face (eyes, nose and a toothy grin) on the front, -Y"""
    m = Mesh('hallows_pumpkinhelm', 1602); g = Mesh('hallows_pumpkinhelm_glow', 1603); bm = m.bm
    L = 16; A, B, zc = 0.74, 0.66, 0.0
    lats = [-62, -32, -4, 24, 52]
    rings = []
    for la in lats:
        row = []
        for k in range(L):
            phi = -pi / 2 + 2 * pi * k / L; lobe = 1.0 if k % 2 == 0 else 0.9
            r = A * math.cos(math.radians(la)) * lobe; z = zc + B * math.sin(math.radians(la))
            row.append(bm.verts.new((r * math.cos(phi), r * math.sin(phi), z)))
        rings.append(row)
    bot = bm.verts.new((0, 0, zc - B * 0.9)); top = bm.verts.new((0, 0, zc + B * 0.88))   # dimpled poles
    for k in range(L):
        j = (k + 1) % L
        paint(m, [bm.faces.new((rings[0][j], rings[0][k], bot))], ORANGE_D)
        for r in range(len(rings) - 1):
            col = ORANGE_L if k % 2 == 0 else ORANGE
            paint(m, [bm.faces.new((rings[r][k], rings[r][j], rings[r + 1][j], rings[r + 1][k]))], col, 0.05)
        paint(m, [bm.faces.new((rings[-1][k], rings[-1][j], top))], ORANGE_D, 0.05)
    # stem, bent a little, and one leaf
    m.cyl(0.085, 0.24, loc=(0, 0.02, zc + B * 0.875), r2=0.055, rot=(0.25, -0.2, 0), col=STEM, seg=5, var=0.06)
    leaf(m, (0.05, 0.06, zc + B * 0.9), (1, 0.4, 0.35), 0.26, 0.13, STEM, lift=0.03)
    done(m)
    # the lit face: flat shapes laid on the front of the shell (ray cast onto it), drawn unlit by the game
    from mathutils.bvhtree import BVHTree
    shell = ASSETS['hallows_pumpkinhelm']
    tree = BVHTree.FromPolygons([v.co.copy() for v in shell.data.vertices], [list(p.vertices) for p in shell.data.polygons])
    def onshell(x, z, off=0.04):                         # reviewer: 0.012 -> 0.04; at 0.012, 5.5% of the face dipped under the faceted shell and it risked depth fighting at range
        hit = tree.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0)))
        p, nrm = hit[0], hit[1]
        if nrm.y > 0: nrm = -nrm
        return g.bm.verts.new(p + nrm * off)
    def tri(p1, p2, p3, col):
        f = g.bm.faces.new((p1, p2, p3)); paint(g, [f], col)
    def quad(p1, p2, p3, p4, col):
        f = g.bm.faces.new((p1, p2, p3, p4)); paint(g, [f], col)
    for s in (-1, 1):                                       # triangle eyes, each split in four to follow the curve
        cx, cz, w, h = s * 0.23, 0.17, 0.25, 0.2
        a = (cx - w / 2, cz - h / 2); b = (cx + w / 2, cz - h / 2); c = (cx + s * 0.03, cz + h / 2)
        ab = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); bc = ((b[0] + c[0]) / 2, (b[1] + c[1]) / 2); ca = ((c[0] + a[0]) / 2, (c[1] + a[1]) / 2)
        V = {k: onshell(*p) for k, p in (('a', a), ('b', b), ('c', c), ('ab', ab), ('bc', bc), ('ca', ca))}
        tri(V['a'], V['ab'], V['ca'], CANDLE); tri(V['ab'], V['b'], V['bc'], CANDLE)
        tri(V['ca'], V['bc'], V['c'], CANDLE); tri(V['ab'], V['bc'], V['ca'], shade(CANDLE, 1.05))
    n1, n2, n3 = onshell(-0.06, -0.03), onshell(0.06, -0.03), onshell(0.0, 0.06)                     # nose
    tri(n1, n2, n3, CANDLE)
    # the grin: a strip of narrow columns (so it follows the curve), two square teeth hanging from the top lip
    W = 0.44
    xs = [-0.44, -0.33, -0.22, -0.185, -0.105, -0.07, 0.07, 0.105, 0.185, 0.22, 0.33, 0.44]
    def top(x): return -0.17 + 0.13 * (x / W) ** 2 - (0.075 if (0.185 >= abs(x) >= 0.105) else 0.0)
    def bot(x): return -0.17 + 0.13 * (x / W) ** 2 - 0.17 * math.sqrt(max(0.0, 1 - (x / W) ** 2))
    T = [onshell(x, top(x)) for x in xs]; Bv = [onshell(x, bot(x)) if 0 < i < len(xs) - 1 else T[i] for i, x in enumerate(xs)]
    for i in range(len(xs) - 1):
        if i == 0: tri(T[0], Bv[1], T[1], CANDLE)
        elif i == len(xs) - 2: tri(T[i], Bv[i], T[i + 1], CANDLE)
        else: quad(T[i], Bv[i], Bv[i + 1], T[i + 1], CANDLE if i % 2 else shade(CANDLE, 0.94))
    gm = g.finish(coll, GMAT); ASSETS[g.name] = gm
    # an open sheet: make sure every lit face looks out of the shell (the game draws front faces only)
    me = gm.data; flip = [p.index for p in me.polygons if Vector(p.normal).dot(Vector(p.center)) < 0]
    if flip:
        bmx = bmesh.new(); bmx.from_mesh(me); bmx.faces.ensure_lookup_table()
        bmesh.ops.reverse_faces(bmx, faces=[bmx.faces[i] for i in flip]); bmx.to_mesh(me); bmx.free()

def horns():
    """hallows_horns: a pair of curved little red devil horns on a thin black band"""
    m = Mesh('hallows_horns', 1604)
    fr = headband(m, BAND_BLK, w=0.07, t=0.04, n=8, tilt=0.12)
    for s in (-1, 1):
        p0, d = fr(s * math.radians(30))
        out = Vector((s, 0, 0)); up = Vector((0, 0, 1))
        pts, rs = [], [0.095, 0.085, 0.07, 0.052, 0.034, 0.0]
        for k, t in enumerate((0.0, 0.2, 0.4, 0.6, 0.8, 1.0)):
            pts.append(p0 - d * 0.03 + d * 0.32 * t + out * (0.13 * t - 0.2 * t ** 2.4) + up * 0.12 * t + Vector((0, -0.05 * t, 0)))
        rope(m, pts, rs, sides=5, cols=(DEVIL, DEVIL, DEVIL_L, DEVIL, DEVIL_D), var=0.06)
    done(m)

def batband():
    """hallows_batband: a purple headband with a pair of black bat wings"""
    m = Mesh('hallows_batband', 1605)
    fr = headband(m, PURPLE, w=0.09, t=0.05, n=8, tilt=0.1, col_edge=PURPLE_D)
    W = [(0.0, 0.08), (0.12, 0.2), (0.28, 0.27), (0.47, 0.31), (0.42, 0.15), (0.355, 0.11), (0.31, -0.01),
         (0.235, 0.05), (0.17, -0.09), (0.105, -0.0), (0.045, -0.06), (0.0, -0.04)]
    for s in (-1, 1):
        p0, d = fr(s * math.radians(52))
        ang = math.radians(6)                               # spread out to the side, swept back a little
        u = Vector((s * math.cos(ang), 0.16, math.sin(ang))).normalized()
        v = Vector((-s * math.sin(ang), 0, math.cos(ang))).normalized()
        nrm = u.cross(v) if s > 0 else v.cross(u)           # the wing's face looks forward (-Y) on both sides
        mt = Matrix(((u.x * s, -nrm.x, v.x, p0.x - d.x * 0.01), (u.y * s, -nrm.y, v.y, p0.y), (u.z * s, -nrm.z, v.z, p0.z - d.z * 0.01), (0, 0, 0, 1)))
        out = [(x * s * 1.4, y * 1.4) for (x, y) in W]
        if s < 0: out = list(reversed(out))
        fan_shape(m, out, (0.15 * s * 1.4, 0.09 * 1.4), 0.045, mt, (WING, WING_L, WING, WING_D), WING_D)
    done(m)

witchhat(); pumpkinhelm(); horns(); batband()

# ---------------- stats, fit checks, the manifest, export and pack ----------------
SPEC = [('hallows_witchhat', 'head', ['human', 'beast', 'float']),
        ('hallows_pumpkinhelm', 'helm', ['human', 'float']),
        ('hallows_horns', 'head', ['human', 'beast']),
        ('hallows_batband', 'head', ['human', 'beast', 'float'])]

def fit_check(name, slot, vs, ob):
    if slot == 'head':
        rmin = min(v.length for v in vs); zmin = min(v.z for v in vs)
        return 'rmin=%.3f zmin=%.3f %s' % (rmin, zmin, 'OK' if 0.46 <= rmin <= 0.53 else 'CHECK FIT')
    if slot == 'neck':
        near = [math.hypot(v.x, v.y) for v in vs if abs(v.z + 0.6) < 0.12]
        return 'inner r=%.3f %s' % (min(near), 'OK' if min(near) >= 0.29 else 'CHECK FIT')
    if slot == 'helm':
        from mathutils.geometry import closest_point_on_tri
        me = ob.data; me.calc_loop_triangles(); dmin = 9; O = Vector((0, 0, 0))
        for lt in me.loop_triangles:                   # nearest point of every triangle to the head's centre
            a, b, c = (me.vertices[i].co for i in lt.vertices)
            dmin = min(dmin, closest_point_on_tri(O, a, b, c).length)
        return 'clear r=%.3f %s' % (dmin, 'OK' if dmin >= 0.55 else 'CHECK FIT')
    return ''

man = []; ok = True
print('%-24s %5s %5s  %s' % ('piece', 'tris', 'glow', 'fit'))
for name, slot, fits in SPEC:
    ob = ASSETS[name]; gl = ASSETS.get(name + '_glow')
    t = tris(ob) + (tris(gl) if gl else 0)
    vs = [v.co.copy() for v in ob.data.vertices]
    if t > 250: ok = False
    print('%-24s %5d %5s  %s%s' % (name, t, tris(gl) if gl else '-', fit_check(name, slot, vs, ob), '  OVER BUDGET' if t > 250 else ''))
    man.append({'name': name, 'slot': slot, 'fits': fits, 'tris': t, 'glow': bool(gl)})
    ob['slot'] = slot
print('ALL PIECES', 'OK' if ok else 'OVER BUDGET')
json.dump(man, open(os.path.join(HERE, PACK + '_costumes.json'), 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, PACK + '_costumes.blend'))
GLB = os.path.join(OUT, PACK + '_costumes.glb')
kw = dict(filepath=GLB, export_format='GLB', use_selection=False, export_apply=True, export_normals=False, export_texcoords=False, export_yup=True)
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
JS = os.path.join(HERE, '..', '..', 'holidays', PACK, 'costumes.js')
try:
    subprocess.run(['node', os.path.join(HERE, 'pack_holiday.js'), GLB, JS,
                    "// All Hallows' Eve costumes (0.71): witch hat, jack-o'-lantern helm (+ lit face), devil horns, bat-wing headband. GENERATED by assets/holiday-src/build_hallows_costumes.py; do not edit."], check=True)
    print('packed', os.path.normpath(JS))
except Exception as e:
    print('pack step failed (run pack_holiday.js by hand):', e)
print('wrote', OUT)
