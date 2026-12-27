# Tombstone: Americana 0.71 - Sweethearts' Day (Valentine's Day) costume pieces, modelled in headless Blender.
# Hats and neckwear the game puts on bosses, rares and some ordinary creatures while the holiday runs.
# Same style as the Christmas decor: low-poly, flat-shaded, vertex colours only, chunky shapes that read at a distance.
# Built on the reference head (docs/HOLIDAY_PACKS.md, "Costume conventions"): a sphere of radius 0.5 centred at the
# origin, front -Y. head pieces sit on top of it (underside on the sphere, from about z = +0.25 up); neck pieces ring
# the neck at z = -0.6 with an inner radius of 0.3. Each piece <= 250 triangles. The reference head is not exported.
# Run: python3 assets/holiday-src/build_valentine_costumes.py -- <outdir>
# Output: <outdir>/valentine_costumes.blend and .glb, the manifest assets/holiday-src/valentine_costumes.json and,
# through pack_holiday.js, holidays/valentine/costumes.js.
import bpy, bmesh, math, sys, os, json, random, subprocess
HERE = os.path.dirname(os.path.abspath(globals().get('__file__', 'assets/holiday-src/build_valentine_costumes.py')))
sys.path.insert(0, os.path.join(HERE, '..', 'food-src'))
from lib import Mesh, vcol_material, tris, shade, mix, lin, M4
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pulp
from mathutils import Vector, Matrix, Euler

PACK = 'valentine'
OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/wip/holiday/%s_costumes_out' % PACK
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('CostumeVCol', 0.8)
try: MAT.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value = 0.3
except Exception: pass
coll = bpy.context.scene.collection
pi = math.pi
ASSETS = {}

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

# ---------------- palette ----------------
RED, RED_D, RED_L = '#e0203a', '#a8142a', '#ff4a5e'
PINK, PINK_D, PINK_L = '#f070a8', '#c84a84', '#ff9cc8'
ROSE_R, ROSE_P = '#d81c34', '#f05a9a'
LEAF, LEAF_D = '#3e9a3c', '#2a6e2c'
STEEL = '#c4c8d0'
WHITE = '#f6f2ec'

# ---------------- the pieces ----------------
def heartband():
    """valentine_heartband: a pink alice band with two red hearts bobbing on coiled springs"""
    m = Mesh('valentine_heartband', 1401)
    fr = headband(m, PINK, w=0.11, t=0.055, n=8, tilt=0.2)
    for s in (-1, 1):
        p0, d = fr(s * math.radians(24))
        up = (d * 0.35 + Vector((0, 0, 1)) * 0.65).normalized()
        a = up.cross(Vector((0, 1, 0))).normalized(); b = up.cross(a)
        L = 0.3; pts = []
        for k in range(7):                                   # a coil: 3 points a turn, two turns
            rad = 0.0 if k in (0, 6) else 0.04
            ang = 2 * pi * k / 3 + s * 0.4
            pts.append(p0 - d * 0.01 + up * (L * k / 6) + (a * math.cos(ang) + b * math.sin(ang)) * rad)
        rope(m, pts, 0.017, sides=3, cols=(STEEL, shade(STEEL, 0.85)), var=0.0)
        top = pts[-1] + up * 0.13
        heart(m, 0.32, 0.075, tuple(top), (0, s * 0.32, 0), RED)
    done(m)

def rose(m, loc, out, s, col):
    """an open rose facing along out: a five-petal cup and a spiral bud. 26 tris"""
    out = Vector(out).normalized(); loc = Vector(loc)
    rot = out.to_track_quat('Z', 'Y').to_euler()
    m.cyl(0.045 * s, 0.06 * s, r2=0.135 * s, loc=tuple(loc - out * 0.02 * s), rot=tuple(rot), col=shade(col, 0.78), seg=5, var=0.06)
    rr = R(tuple(rot), (0, 0, pi / 5))
    mt = M4(tuple(loc + out * 0.05 * s), rr)
    bm = m.bm; ring = [bm.verts.new(mt @ Vector((0.08 * s * math.cos(2 * pi * i / 5), 0.08 * s * math.sin(2 * pi * i / 5), 0))) for i in range(5)]
    t = bm.verts.new(mt @ Vector((0.015 * s, 0.0, 0.09 * s))); bt = bm.verts.new(mt @ Vector((0, 0, -0.03 * s)))
    for i in range(5):
        j = (i + 1) % 5
        paint(m, [bm.faces.new((ring[i], ring[j], t))], shade(col, 1.18 if i % 2 else 0.9))
        paint(m, [bm.faces.new((ring[j], ring[i], bt))], shade(col, 0.7))

def rosecrown():
    """valentine_rosecrown: six roses, red and pink, on a green vine circlet with leaves between them"""
    m = Mesh('valentine_rosecrown', 1402)
    # reviewer: the vine was a 6-sided ring at radius 0.43, z 0.3, whose flat sides sank 0.06 into the head. Now 8-sided,
    # its radius worked out so the inner face rests on the reference head (0.003 clear at the flats).
    Z, rv, sg = 0.32, 0.045, 8
    zi = Z - rv * math.sin(pi / 3)
    Rr = math.sqrt(0.503 ** 2 - zi * zi) / math.cos(pi / sg) + rv * 0.5
    m.ring(Rr, rv, loc=(0, 0, Z), rot=(0, 0, -pi / 2), col=LEAF_D, seg=sg, sides=3, var=0.08)
    def rp(t):                                            # the vine's centre line at angle t (the ring is a polygon)
        return Rr * math.cos(pi / sg) / math.cos(((t + pi / 2) % (2 * pi / sg)) - pi / sg)
    for k in range(6):
        a = -pi / 2 + 2 * pi * k / 6
        p = Vector((rp(a) * math.cos(a), rp(a) * math.sin(a), Z + 0.03))
        out = Vector((math.cos(a) * 0.75, math.sin(a) * 0.75, 0.66))
        rose(m, p, out, 1.25, ROSE_R if k % 2 == 0 else ROSE_P)
        b = a + pi / 6                                        # a leaf between this rose and the next
        q = Vector((rp(b) * math.cos(b), rp(b) * math.sin(b), Z + 0.02))
        tang = Vector((-math.sin(b), math.cos(b), 0))
        leaf(m, tuple(q - tang * 0.07), tuple(tang + Vector((math.cos(b), math.sin(b), 0.6)) * 0.6), 0.2, 0.09, LEAF, lift=0.025,
             up=(math.cos(b) * 0.5, math.sin(b) * 0.5, 1))
    done(m)

def bow():
    """valentine_bow: a big pink satin bow on top of the head, set at a jaunty tilt"""
    m = Mesh('valentine_bow', 1403)
    tilt = Matrix.Rotation(-0.13, 3, 'Y')           # tipped toward the wearer's left; turned about the head's centre
    K = Vector((0, -0.04, 0.585))
    def P(v): return tilt @ Vector(v)
    for s in (-1, 1):
        ribbon_loop(m, P(K + Vector((s * 0.06, 0, 0))), P(K + Vector((s * 0.5, 0.02, 0.15))), 0.11, 0.36, 0.1, 0.17, PINK,
                    sides=6, recess=0.5, puff=1.2, col_in=PINK_D)
    # the knot: a short fat cylinder through the middle
    m.cyl(0.09, 0.19, loc=tuple(P(K + Vector((0, 0.095, 0)))), rot=R(tuple(tilt.to_euler()), (pi / 2, 0, 0)), col=PINK_D, seg=6)
    # two tails with notched ends, hanging over the back of the head
    for s in (-1, 1):
        a = P(K + Vector((s * 0.03, 0.06, -0.03))); b = P(Vector((s * 0.27, 0.33, 0.43)))
        dirn = (b - a).normalized(); side = dirn.cross(Vector((0, 0, 1))).normalized() * 0.07
        nrm = side.cross(dirn).normalized() * 0.02
        bm = m.bm
        def V(p): return bm.verts.new(p)
        A1, A2 = V(a + side + nrm), V(a - side + nrm); B1, B2 = V(b + side * 1.2 + nrm), V(b - side * 1.2 + nrm); N1 = V(b - dirn * 0.06 + nrm)
        A3, A4 = V(a + side - nrm), V(a - side - nrm); B3, B4 = V(b + side * 1.2 - nrm), V(b - side * 1.2 - nrm); N2 = V(b - dirn * 0.06 - nrm)
        top = [bm.faces.new((A1, B1, N1)), bm.faces.new((A1, N1, A2)), bm.faces.new((A2, N1, B2))]
        bot = [bm.faces.new((A3, N2, B3)), bm.faces.new((A3, A4, N2)), bm.faces.new((A4, B4, N2))]
        rim = [bm.faces.new((A1, A3, B3, B1)), bm.faces.new((B1, B3, N2, N1)), bm.faces.new((N1, N2, B4, B2)),
               bm.faces.new((B2, B4, A4, A2)), bm.faces.new((A2, A4, A3, A1))]
        paint(m, top, PINK); paint(m, bot, PINK_D); paint(m, rim, shade(PINK, 0.85))
    done(m)

def bowtie():
    """valentine_bowtie: a red bow tie with white polka dots on a white collar band"""
    m = Mesh('valentine_bowtie', 1404)
    Z = -0.6
    m.ring(0.335, 0.035, loc=(0, 0, Z), col=WHITE, seg=10, sides=4, scl=(1, 1, 2.0), var=0.03)
    Y = -0.405
    # reviewer: wings, knot and dots made about a quarter bigger so the tie reads beside the other holidays' neck pieces
    m.box((0.13, 0.1, 0.15), loc=(0, Y - 0.01, Z), col=RED_D, var=0.03)                          # the knot
    w0, d0, w1, d1, L = 0.13, 0.08, 0.38, 0.12, 0.35
    for s in (-1, 1):
        a = Vector((s * 0.05, Y, Z)); b = Vector((s * L, Y + 0.05, Z + 0.02))
        ribbon_loop(m, a, b, w0, w1, d0, d1, RED, sides=4, recess=0.15, puff=1.05, col_in=RED_D)
        # polka dots on the front face of each wing (the wing's section is 0.707 w tall and 0.707 d deep)
        def wd(t, v0, v1): return v0 + (v1 * 1.05 - v0) * t / 0.55 if t < 0.55 else v1 * 1.05 + (v1 - v1 * 1.05) * (t - 0.55) / 0.45
        for (t, f) in ((0.4, 0.5), (0.66, -0.55), (0.9, 0.42)):
            p = a.lerp(b, t)
            yf = p.y - 0.3535 * wd(t, d0, d1)
            dot(m, (p.x, yf - 0.002, p.z + f * 0.3535 * wd(t, w0, w1)), (0, -1, 0), 0.04, WHITE)
    dot(m, (0, Y - 0.062, Z), (0, -1, 0), 0.032, WHITE)
    done(m)

heartband(); rosecrown(); bow(); bowtie()

# ---------------- stats, fit checks, the manifest, export and pack ----------------
SPEC = [('valentine_heartband', 'head', ['human', 'beast', 'float']),
        ('valentine_rosecrown', 'head', ['human', 'beast', 'float']),
        ('valentine_bow', 'head', ['human', 'beast', 'float']),
        ('valentine_bowtie', 'neck', ['human', 'beast'])]

def fit_check(name, slot, vs, ob):
    if slot == 'head':                                 # nearest point of the surface (not just the vertices) to the head's centre
        from mathutils.geometry import closest_point_on_tri
        me = ob.data; me.calc_loop_triangles(); rmin = 9
        for lt in me.loop_triangles:
            a, b, c = (me.vertices[i].co for i in lt.vertices)
            rmin = min(rmin, closest_point_on_tri(Vector((0, 0, 0)), a, b, c).length)
        zmin = min(v.z for v in vs)
        return 'surface rmin=%.3f zmin=%.3f %s' % (rmin, zmin, 'OK' if 0.47 <= rmin <= 0.53 else 'CHECK FIT')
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
                    "// Sweethearts' Day costumes (0.71): heart headband, rose crown, satin bow, polka-dot bow tie. GENERATED by assets/holiday-src/build_valentine_costumes.py; do not edit."], check=True)
    print('packed', os.path.normpath(JS))
except Exception as e:
    print('pack step failed (run pack_holiday.js by hand):', e)
print('wrote', OUT)
