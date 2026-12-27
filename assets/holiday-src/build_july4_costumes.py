# Tombstone: Americana 0.71 - Independence Day (Fourth of July) costume pieces, modelled in headless Blender.
# Hats and neckwear the game puts on bosses, rares and some ordinary creatures while the holiday runs.
# Same style as the Christmas decor: low-poly, flat-shaded, vertex colours only, chunky shapes that read at a distance.
# Built on the reference head (docs/HOLIDAY_PACKS.md, "Costume conventions"): a sphere of radius 0.5 centred at the
# origin, front -Y. head pieces sit on top of it (underside on the sphere, from about z = +0.25 up); neck pieces ring
# the neck at z = -0.6 with an inner radius of 0.3. Each piece <= 250 triangles. The reference head is not exported.
# Run: python3 assets/holiday-src/build_july4_costumes.py -- <outdir>
# Output: <outdir>/july4_costumes.blend and .glb, the manifest assets/holiday-src/july4_costumes.json and,
# through pack_holiday.js, holidays/july4/costumes.js.
import bpy, bmesh, math, sys, os, json, random, subprocess
HERE = os.path.dirname(os.path.abspath(globals().get('__file__', 'assets/holiday-src/build_july4_costumes.py')))
sys.path.insert(0, os.path.join(HERE, '..', 'food-src'))
from lib import Mesh, vcol_material, tris, shade, mix, lin, M4
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pulp
from mathutils import Vector, Matrix, Euler

PACK = 'july4'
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

def star(m, r, ri, depth, loc, rot, col, pts=5):
    """a five-point star facing -Y: a raised front and a flat back. 3*pts - 2 tris"""
    mt = M4(loc, rot); bm = m.bm
    ring = [bm.verts.new(mt @ Vector(((r if i % 2 == 0 else ri) * math.cos(pi / 2 + pi * i / pts), 0, (r if i % 2 == 0 else ri) * math.sin(pi / 2 + pi * i / pts)))) for i in range(2 * pts)]
    f0 = bm.verts.new(mt @ Vector((0, -depth, 0)))
    for i in range(2 * pts):
        paint(m, [bm.faces.new((ring[i], ring[(i + 1) % (2 * pts)], f0))], shade(col, 1.06 if (i // 1) % 2 else 0.9))
    paint(m, [bm.faces.new(list(reversed(ring)))], shade(col, 0.8))

def faces_of(verts):
    return {f for v in verts for f in v.link_faces}

def stripe(m, verts, cols, n, a0=0.0, sides_only=True):
    """paint the side faces of a primitive by their angle around Z in n equal sectors starting at a0, cycling cols"""
    for f in faces_of(verts):
        if sides_only and abs(f.normal.z) > 0.85: continue
        c = f.calc_center_median(); a = (math.atan2(c.y, c.x) - a0) % (2 * pi)
        paint(m, [f], cols[int(a / (2 * pi / n) + 1e-6) % len(cols)], 0.03)

def turn_about_head(m, rot):
    """turn the whole piece about the reference head's centre (it stays seated on the sphere)"""
    bmesh.ops.rotate(m.bm, verts=list(m.bm.verts), cent=(0, 0, 0), matrix=Euler(rot).to_matrix())

# ---------------- palette ----------------
RED, RED_D = '#d8282c', '#a41c20'
WHITE = '#f4f2ec'
BLUE, BLUE_D, BLUE_L = '#2a48b0', '#1c3280', '#3c5ec8'
NAVY, NAVY_D = '#2e4284', '#1e2c5c'
GOLD = '#e8b83c'
COP, COP_D, COP_L = '#5cb8a0', '#3a8c7a', '#8ed8c4'

# ---------------- the pieces ----------------
def tophat():
    """july4_tophat: a tall red-and-white striped top hat, a blue band with white stars, a blue brim curled at the sides"""
    m = Mesh('july4_tophat', 1501)
    z0, H, r1, r2 = 0.345, 0.72, 0.355, 0.395
    crown = m.cyl(r1, H, loc=(0, 0, z0), r2=r2, seg=12, col=WHITE)
    stripe(m, crown, (RED, WHITE), 12, a0=-pi / 2 - pi / 12)
    paint(m, [f for f in faces_of(crown) if f.normal.z > 0.85], WHITE)
    paint(m, [f for f in faces_of(crown) if f.normal.z < -0.85], BLUE_D)   # the lining (seen from below on a ghost)
    rb = lambda z: r1 + (r2 - r1) * (z - z0) / H + 0.014
    m.cyl(rb(z0 + 0.03), 0.17, loc=(0, 0, z0 + 0.03), r2=rb(z0 + 0.2), seg=12, col=BLUE, var=0.03)
    brim = m.cyl(0.6, 0.045, loc=(0, 0, z0 - 0.03), seg=12, col=BLUE_D, var=0.03)
    for v in brim:                                    # curl the brim up at the sides
        ax = abs(v.co.x)
        if ax > 0.3: v.co.z += 0.13 * ((ax - 0.3) / 0.3) ** 1.6
    paint(m, [f for f in faces_of(brim) if f.normal.z > 0.5 or True], BLUE_D, 0.04)
    for k in range(5):                                # five white stars on the band, one dead centre in front
        a = -pi / 2 + 2 * pi * k / 5; zc = z0 + 0.115; rr = rb(zc) + 0.006
        star(m, 0.062, 0.026, 0.02, (rr * math.cos(a), rr * math.sin(a), zc), (0.03, 0, a + pi / 2), WHITE)
    turn_about_head(m, (-0.05, 0.1, 0))
    done(m)

def tricorn():
    """july4_tricorn: a navy colonial tricorn, the brim turned up on three sides with gold edging, one point in front,
    a red-white-blue cockade on the wearer's left"""
    m = Mesh('july4_tricorn', 1502); bm = m.bm
    N = 15; zi, ri, th = 0.335, 0.375, 0.03
    def brim(phi):
        c = math.cos(3 * (phi + pi / 2)); w = ((c + 1) / 2) ** 2.2
        return 0.45 + 0.24 * w, 0.64 - 0.29 * w           # outer radius, outer height (points low and far, sides high)
    top_i, top_o, bot_i, bot_o = [], [], [], []
    for k in range(N):
        phi = -pi / 2 + 2 * pi * k / N
        ro, zo = brim(phi); dr, dz = ro - ri, zo - zi; L = math.hypot(dr, dz); nr, nz = dz / L, -dr / L
        cs, sn = math.cos(phi), math.sin(phi)
        top_i.append(bm.verts.new((ri * cs, ri * sn, zi))); top_o.append(bm.verts.new((ro * cs, ro * sn, zo)))
        bot_i.append(bm.verts.new(((ri + nr * th) * cs, (ri + nr * th) * sn, zi + nz * th)))
        bot_o.append(bm.verts.new(((ro + nr * th) * cs, (ro + nr * th) * sn, zo + nz * th)))
    for k in range(N):
        j = (k + 1) % N
        # reviewer: the brim's top and underside quads are twisted, and the exporter split them along different
        # diagonals, so the underside poked through the top in dark triangles (back faces, which the game hides,
        # showing the brim's hollow inside). Both are now split along the same diagonal, inner k to outer j.
        paint(m, [bm.faces.new((top_i[k], top_i[j], top_o[j])), bm.faces.new((top_i[k], top_o[j], top_o[k]))], NAVY if k % 2 else shade(NAVY, 1.08))
        paint(m, [bm.faces.new((bot_i[j], bot_i[k], bot_o[j])), bm.faces.new((bot_i[k], bot_o[k], bot_o[j]))], NAVY_D if k % 2 else shade(NAVY_D, 1.1))
        paint(m, [bm.faces.new((top_o[k], top_o[j], bot_o[j], bot_o[k]))], GOLD if k % 2 else shade(GOLD, 0.9))
        paint(m, [bm.faces.new((top_i[j], top_i[k], bot_i[k], bot_i[j]))], NAVY_D)
    # the crown; its foot reaches past the brim's inner edge (0.375) so no gap shows between them from above or below
    m.cyl(0.405, 0.3, loc=(0, 0, 0.33), r2=0.32, seg=10, col=NAVY, var=0.05)
    # the cockade, pinned on the upturned side at the wearer's left front
    phi = -pi / 6; ro, zo = brim(phi); t = 0.6
    p = Vector(((ri + (ro - ri) * t) * math.cos(phi), (ri + (ro - ri) * t) * math.sin(phi), zi + (zo - zi) * t))
    dr, dz = ro - ri, zo - zi; L = math.hypot(dr, dz)
    nrm = Vector((dz / L * math.cos(phi), dz / L * math.sin(phi), -dr / L)).normalized()
    nrm = (nrm + Vector((0, -0.35, 0.25))).normalized()
    p = p + nrm * (th + 0.012)
    rot = nrm.to_track_quat('Z', 'Y').to_euler()
    for r, h, col in ((0.15, 0.035, BLUE), (0.105, 0.05, WHITE), (0.06, 0.065, RED)):
        m.cyl(r, h, r2=0.0, loc=tuple(p), rot=tuple(rot), col=col, seg=8, var=0.05)
    done(m)

def bandana():
    """july4_bandana: a flag-print neckerchief knotted at the wearer's left side, the point hanging at the front"""
    m = Mesh('july4_bandana', 1503); bm = m.bm
    Z = -0.6
    band = m.ring(0.345, 0.045, loc=(0, 0, Z), rot=(0, 0, -pi / 10), col=WHITE, seg=10, sides=4, scl=(1, 1, 1.5))
    for f in faces_of(band):
        c = f.calc_center_median(); k = int(round((math.atan2(c.y, c.x) % (2 * pi)) / (2 * pi / 10))) % 10
        paint(m, [f], BLUE if k == 0 else (RED if k % 2 else WHITE), 0.04)
    # the flap: a draped triangle, four stripes, a blue canton with a white star at the top on the knot side
    pa, pb, pp = math.radians(-152), math.radians(-48), math.radians(-102)
    T = [0.0, 0.3, 0.56, 0.8]; C = 5; th = 0.016
    def P(t, c, inner=False):
        phi = pa + (pb - pa) * c / (C - 1); phi = phi + (pp - phi) * t
        r = 0.372 + 0.11 * t + 0.03 * math.sin(pi * c / (C - 1)) * (1 - t) - (th if inner else 0)
        return Vector((r * math.cos(phi), r * math.sin(phi), Z - 0.01 - 0.42 * t))
    F = [[bm.verts.new(P(t, c)) for c in range(C)] for t in T]; B = [[bm.verts.new(P(t, c, True)) for c in range(C)] for t in T]
    tipF = bm.verts.new(P(1.0, 2)); tipB = bm.verts.new(P(1.0, 2, True))
    rowcol = [RED, WHITE, RED, WHITE]
    for r in range(len(T)):
        for c in range(C - 1):
            col = BLUE if (r <= 1 and c >= 2) else rowcol[r]
            if r < len(T) - 1:
                paint(m, [bm.faces.new((F[r][c], F[r + 1][c], F[r + 1][c + 1], F[r][c + 1]))], col, 0.04)
                paint(m, [bm.faces.new((B[r][c + 1], B[r + 1][c + 1], B[r + 1][c], B[r][c]))], shade(RED, 0.7))
            else:
                paint(m, [bm.faces.new((F[r][c], tipF, F[r][c + 1]))], col, 0.04)
                paint(m, [bm.faces.new((B[r][c + 1], tipB, B[r][c]))], shade(RED, 0.7))
    edge = []
    for c in range(C - 1): edge.append(bm.faces.new((F[0][c], F[0][c + 1], B[0][c + 1], B[0][c])))
    for side in (0, C - 1):
        col_list = [(F[r][side], B[r][side]) for r in range(len(T))] + [(tipF, tipB)]
        for r in range(len(col_list) - 1):
            (f1, b1), (f2, b2) = col_list[r], col_list[r + 1]
            edge.append(bm.faces.new((f1, b1, b2, f2)) if side == 0 else bm.faces.new((f2, b2, b1, f1)))
    paint(m, edge, RED_D)
    sc = (P(0.15, 3) * 1.0); nrm = Vector((sc.x, sc.y, 0)).normalized()
    star(m, 0.06, 0.026, 0.02, tuple(sc + nrm * 0.008), tuple((-nrm).to_track_quat('-Y', 'Z').to_euler()), WHITE)
    # the knot and its two short ends at the wearer's left
    K = Vector((0.385, -0.04, Z - 0.005))
    m.ico(0.075, loc=tuple(K), col=RED, sub=0, var=0.08)
    for d in (Vector((0.35, -0.55, -1)), Vector((0.6, 0.25, -1))):
        rot = d.normalized().to_track_quat('Z', 'Y').to_euler()
        m.cyl(0.055, 0.2, r2=0.0, loc=tuple(K), rot=tuple(rot), col=(BLUE if d.y < 0 else RED_D), seg=3, scl=(1, 0.4, 1))
    done(m)

def starcrown():
    """july4_starcrown: a spiked crown like the Statue of Liberty's, copper green: a sloped diadem with a row of
    windows and seven rays across the front"""
    m = Mesh('july4_starcrown', 1504); bm = m.bm
    N = 16
    prof = [(0.435, 0.26), (0.418, 0.335), (0.392, 0.43), (0.345, 0.43)]     # outer bottom, mid, top; inner top
    rings = []
    for (r, z) in prof:
        rings.append([bm.verts.new((r * math.cos(2 * pi * k / N - pi / 2), r * math.sin(2 * pi * k / N - pi / 2), z)) for k in range(N)])
    for k in range(N):
        j = (k + 1) % N
        paint(m, [bm.faces.new((rings[0][k], rings[0][j], rings[1][j], rings[1][k]))], COP, 0.05)
        paint(m, [bm.faces.new((rings[1][k], rings[1][j], rings[2][j], rings[2][k]))], COP_D if k % 2 == 0 else COP_L, 0.03)
        paint(m, [bm.faces.new((rings[2][k], rings[2][j], rings[3][j], rings[3][k]))], COP_L, 0.04)
        paint(m, [bm.faces.new((rings[3][k], rings[3][j], rings[0][j], rings[0][k]))], COP_D)
    for i in range(-3, 4):
        a = -pi / 2 + i * math.radians(33)
        beta = math.radians(36 + 4 * abs(i))
        d = Vector((math.cos(a) * math.sin(beta), math.sin(a) * math.sin(beta), math.cos(beta)))
        base = Vector((0.37 * math.cos(a), 0.37 * math.sin(a), 0.4))
        rot = R(tuple(d.to_track_quat('Z', 'Y').to_euler()), (0, 0, pi / 4))
        m.cyl(0.07, 0.58 if i == 0 else 0.5, r2=0.0, loc=tuple(base), rot=rot, col=COP if i % 2 else COP_L, seg=4, var=0.05)
    done(m)

tophat(); tricorn(); bandana(); starcrown()

# ---------------- stats, fit checks, the manifest, export and pack ----------------
SPEC = [('july4_tophat', 'head', ['human', 'beast', 'float']),
        ('july4_tricorn', 'head', ['human', 'beast', 'float']),
        ('july4_bandana', 'neck', ['human', 'beast']),
        ('july4_starcrown', 'head', ['human', 'beast', 'float'])]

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
                    "// Independence Day costumes (0.71): striped top hat, tricorn, flag bandana, Liberty star crown. GENERATED by assets/holiday-src/build_july4_costumes.py; do not edit."], check=True)
    print('packed', os.path.normpath(JS))
except Exception as e:
    print('pack step failed (run pack_holiday.js by hand):', e)
print('wrote', OUT)
