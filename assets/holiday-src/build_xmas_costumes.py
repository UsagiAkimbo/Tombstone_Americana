# Tombstone: Americana 0.71 - Christmas on the Frontier costumes (hats and neck pieces worn by bosses, rares and some
# ordinary creatures while the holiday runs), modelled in headless Blender. Same style as the Christmas decor: low-poly,
# flat-shaded, vertex colours only, bright and chunky so a piece reads at a distance on a small or a huge creature.
# Every piece is one mesh named xmas_*, modelled on the reference head of docs/HOLIDAY_PACKS.md (a sphere of radius 0.5
# centred at the origin, front facing -Y):
#   head pieces sit on top of that sphere (their underside follows it, from about z = +0.25 up); the origin stays at the
#   sphere's centre;
#   neck pieces ring the neck, centred at z = -0.6, inner radius 0.3.
# None of these pieces has a _glow part. Budget: <= 250 triangles per piece.
# Run: python3 assets/holiday-src/build_xmas_costumes.py -- <outdir>
# Output: <outdir>/xmas_costumes.blend, <outdir>/xmas_costumes.glb, and the manifest assets/holiday-src/xmas_costumes.json.
# Packs itself at the end (node assets/holiday-src/pack_holiday.js <outdir>/xmas_costumes.glb holidays/xmas/costumes.js ...)
# The reference head used for the preview renders is added only by the preview script; it is never in the .blend or .glb.
import bpy, bmesh, math, sys, os, json, subprocess
HERE = os.path.dirname(os.path.abspath(globals().get('__file__', 'assets/holiday-src/build_xmas_costumes.py')))
sys.path.insert(0, os.path.join(HERE, '..', 'food-src'))
from lib import Mesh, vcol_material, tris, shade, lin, M4
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import pulp
from mathutils import Vector, Matrix, Euler

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/wip/holiday/xmas_costumes_out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('XmasCostumeVCol', 0.9)
try: MAT.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value = 0.25   # previews: less sheen
except Exception: pass
coll = bpy.context.scene.collection
pi = math.pi
ASSETS = {}

# ---------------- palette (shared with the decor set, a touch brighter so small pieces still read) ----------------
RED, RED_D, RED_L = '#d0322a', '#a02420', '#e2483a'
FUR, FUR_D = '#f6f4ef', '#d8dadc'
GREEN, GREEN_D, GREEN_L = '#2e9a44', '#1f7334', '#4cb85a'
PINE, PINE_D, PINE_L = '#3d7a3a', '#2a5a2e', '#5a9848'
HOLLY, HOLLY_L = '#1f6a30', '#2f8a40'
BERRY = '#e0201e'
BRASS, BRASS_D = '#e0b040', '#9a7024'
GOLD = '#dcaa38'
ANTLER, ANTLER_D, ANTLER_L = '#9a6a3c', '#7a5030', '#c89a64'
CREAM = '#efe4cc'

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

def bicone(m, r, hu, hd, seg=4, loc=(0, 0, 0), rot=(0, 0, 0), col=RED, scl=(1, 1, 1), var=0.0):
    """a double cone (berry, tuft, clapper): 2*seg tris"""
    mt = M4(loc, rot, scl); bm = m.bm
    ring = [bm.verts.new(mt @ Vector((r * math.cos(2 * pi * i / seg), r * math.sin(2 * pi * i / seg), 0))) for i in range(seg)]
    t = bm.verts.new(mt @ Vector((0, 0, hu))); b = bm.verts.new(mt @ Vector((0, 0, -hd)))
    fs = []
    for i in range(seg):
        j = (i + 1) % seg
        fs.append(bm.faces.new((ring[i], ring[j], t))); fs.append(bm.faces.new((ring[j], ring[i], b)))
    paint(m, fs, col, var)
    return fs

def leaf(m, base, direction, length, width, col, lift=0.04, up=(0, 0, 1)):
    """a flat diamond leaf with a raised midrib, closed (top and underside): 6 tris"""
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
    for k, f in enumerate(top): paint(m, [f], shade(col, 1.1 if k % 2 else 0.92))
    paint(m, bot, shade(col, 0.78))

def bow(m, loc, s=1.0, col=RED, rot=(0, 0, 0)):
    """a ribbon bow facing -Y: two loops, a knot and two tails. 32 tris (same bow as the decor's)"""
    mt = M4(loc, rot)
    def P(v): return tuple(mt @ Vector(v))
    rr = R(rot, (0, pi / 2, 0)); rl = R(rot, (0, -pi / 2, 0))
    m.cyl(0.13 * s, 0.24 * s, r2=0.0, loc=P((-0.24 * s, 0, 0.02 * s)), rot=rr, col=col, seg=4, scl=(1, 0.45, 1))
    m.cyl(0.13 * s, 0.24 * s, r2=0.0, loc=P((0.24 * s, 0, 0.02 * s)), rot=rl, col=col, seg=4, scl=(1, 0.45, 1))
    m.box((0.1 * s, 0.09 * s, 0.1 * s), loc=P((0, -0.01 * s, 0)), rot=rot, col=shade(col, 0.85))
    for sx in (-1, 1):
        m.cyl(0.05 * s, 0.3 * s, r2=0.0, loc=P((sx * 0.03 * s, 0, -0.02 * s)), rot=R(rot, (0, sx * 0.35, 0), (pi, 0, 0)), col=shade(col, 0.92), seg=3, scl=(1, 0.4, 1))

def sweep(m, pts, radii, sides=6, cols=(RED,), cap0=True, t0=None, ref=(1, 0, 0), var=0.05, sec=None, phase=0.0, closed=False):
    """a closed tube along a polyline with parallel-transported rings (no twisting where the path bends).
    radii: per point; a last radius of 0 ends in a point. sec: optional cross-section as 2D points (scaled by radii).
    t0: force the first ring's direction (e.g. straight up so a hat's base ring lies flat). cols: one per segment.
    tris: 2*sides per segment, + sides-2 per cap (a pointed end costs sides)."""
    bm = m.bm; P = [Vector(p) for p in pts]; n = len(P)
    if sec is None: sec = [(math.cos(phase + 2 * pi * k / sides), math.sin(phase + 2 * pi * k / sides)) for k in range(sides)]
    sides = len(sec)
    T = []
    for i in range(n):
        if closed: d = (P[(i + 1) % n] - P[i]).normalized() + (P[i] - P[(i - 1) % n]).normalized()
        elif i == 0: d = P[1] - P[0]
        elif i == n - 1: d = P[-1] - P[-2]
        else: d = (P[i + 1] - P[i]).normalized() + (P[i] - P[i - 1]).normalized()
        T.append(d.normalized())
    if t0: T[0] = Vector(t0).normalized()
    N = Vector(ref); N = (N - T[0] * N.dot(T[0])).normalized()
    rings = []
    for i in range(n):
        if i > 0:
            N = T[i - 1].rotation_difference(T[i]) @ N
            N = (N - T[i] * N.dot(T[i])).normalized()
        B = T[i].cross(N)
        r = radii[i]
        if r == 0 and i == n - 1 and not closed:
            rings.append([bm.verts.new(P[i])])
        else:
            rings.append([bm.verts.new(P[i] + (N * a + B * b) * r) for (a, b) in sec])
    segs = n if closed else n - 1
    for i in range(segs):
        a, b = rings[i], rings[(i + 1) % n]; fs = []
        if len(b) == 1:
            for k in range(sides): fs.append(bm.faces.new((a[k], a[(k + 1) % sides], b[0])))
        else:
            for k in range(sides): fs.append(bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k])))
        paint(m, fs, cols[i % len(cols)], var)
    if not closed:
        if cap0: paint(m, [bm.faces.new(list(reversed(rings[0])))], cols[0], var)
        if len(rings[-1]) > 1: paint(m, [bm.faces.new(rings[-1])], cols[(segs - 1) % len(cols)], var)
    return rings

def underside(m, ring, polar=(36, 17), col=RED_D, rs=0.506):
    """close a hat's base ring with a shallow dome that follows the top of the reference head instead of a flat disc
    (so nothing cuts into the head and a ghost seen from below shows a lining): (2*len(polar) + 1)*sides - ... tris"""
    bm = m.bm; prev = ring; n = len(ring); fs = []
    ang = [math.atan2(v.co.y, v.co.x) for v in ring]
    for p in polar:
        a = math.radians(p); r = rs * math.sin(a) / math.cos(pi / n); z = rs * math.cos(a)
        cur = [bm.verts.new((r * math.cos(t), r * math.sin(t), z)) for t in ang]
        for k in range(n): fs.append(bm.faces.new((prev[k], cur[k], cur[(k + 1) % n], prev[(k + 1) % n])))
        prev = cur
    ap = bm.verts.new((0, 0, rs))
    for k in range(n): fs.append(bm.faces.new((prev[k], ap, prev[(k + 1) % n])))
    paint(m, fs, col, 0.04)

def on_head(z, seg):
    """radius of the reference head at height z, pushed out so a seg-sided ring's flat sides don't cut into it"""
    return math.sqrt(max(0.0, 0.25 - z * z)) / math.cos(pi / seg)

def make_outward(ob):
    """flip any closed part whose faces point inward (signed volume < 0), so the game's one-sided material shows it"""
    me = ob.data; bm = bmesh.new(); bm.from_mesh(me)
    seen = set(); flipped = 0
    for f0 in bm.faces:
        if f0.index in seen: continue
        isl, stack = [], [f0]; seen.add(f0.index)
        while stack:
            f = stack.pop(); isl.append(f)
            for e in f.edges:
                for g in e.link_faces:
                    if g.index not in seen: seen.add(g.index); stack.append(g)
        vol = 0.0
        for f in isl:
            vs = [v.co for v in f.verts]
            for k in range(1, len(vs) - 1): vol += vs[0].dot(vs[k].cross(vs[k + 1])) / 6
        if vol < 0:
            for f in isl: f.normal_flip()
            flipped += 1
    bm.to_mesh(me); bm.free()
    return flipped

def done(m):
    pulp.trim(m)
    ob = m.finish(coll, MAT); ASSETS[m.name] = ob
    pulp.paint(ob, ground=False, dust=False, head=True, strength=0.8)
    fl = make_outward(ob)
    if fl: print('  %s: turned %d inward part(s) outward' % (m.name, fl))
    return ob

# ---------------- the pieces ----------------
def santahat():
    """red stocking cap: a fat white fur trim, the cap rising and flopping over to the rider's left (+X), a big pom-pom"""
    m = Mesh('xmas_santahat', 801)
    zt, rt = 0.30, 0.10                                   # fur trim: tube centre height and thickness
    Rt = math.sqrt((0.5 + rt - 0.012) ** 2 - zt * zt) / math.cos(pi / 10)   # rests on the head, a hair snug
    m.ring(Rt, rt, loc=(0, 0, zt), rot=(0, 0, pi / 10), col=FUR, seg=10, sides=4, var=0.05)
    pts = [(0, 0, 0.30), (0.0, 0.02, 0.56), (0.03, 0.04, 0.80), (0.14, 0.05, 1.00), (0.34, 0.05, 1.09), (0.53, 0.04, 1.00), (0.62, 0.03, 0.84)]
    rad = [0.43, 0.37, 0.29, 0.205, 0.135, 0.075, 0.0]
    rg = sweep(m, pts, rad, sides=8, cols=(RED, RED_L, RED, RED_D, RED, RED_D), t0=(0, 0, 1), var=0.05, cap0=False)
    underside(m, rg[0], (34,), RED_D)
    m.ico(0.145, loc=(0.64, 0.03, 0.75), col=FUR, sub=0, var=0.05, jit=0.018)   # pom-pom
    done(m)

def elfhat():
    """green pointed cap on a red zigzag cuff, the tip curling over into a hook with a small brass bell"""
    m = Mesh('xmas_elfhat', 811)
    pts_n, z_top, z_notch, z_point, thick = 6, 0.36, 0.26, 0.13, 0.065
    seg = pts_n * 2; bm = m.bm; rings = []
    for i in range(seg):
        a = 2 * pi * i / seg + pi / 2                     # a point at the front (-Y side gets a notch pair either side)
        zb = z_point if i % 2 == 0 else z_notch
        rb = on_head(zb, seg) + 0.006; rt = on_head(z_top, seg) + 0.006
        c, s = math.cos(a), math.sin(a)
        flare = 0.02 if i % 2 == 0 else 0.0
        rings.append([bm.verts.new((rb * c, rb * s, zb)), bm.verts.new(((rb + thick + flare) * c, (rb + thick + flare) * s, zb - 0.01)),
                      bm.verts.new(((rt + thick) * c, (rt + thick) * s, z_top)), bm.verts.new((rt * c, rt * s, z_top))])
    for i in range(seg):
        a, b = rings[i], rings[(i + 1) % seg]
        fo = bm.faces.new((a[1], b[1], b[2], a[2])); ft = bm.faces.new((a[2], b[2], b[3], a[3]))
        fi = bm.faces.new((a[3], b[3], b[0], a[0])); fb = bm.faces.new((a[0], b[0], b[1], a[1]))
        paint(m, [fo], RED if i % 2 == 0 else RED_L, 0.04); paint(m, [ft, fb], RED_D); paint(m, [fi], RED_D)
    # the cap, then the curl: up, over to the rider's right (-X) and down into a hook
    pts = [(0, 0, 0.33), (0, 0.03, 0.62), (0, 0.06, 0.90), (-0.03, 0.07, 1.14), (-0.13, 0.07, 1.31), (-0.29, 0.07, 1.33), (-0.39, 0.07, 1.21), (-0.37, 0.07, 1.09)]
    rad = [0.385, 0.29, 0.2, 0.125, 0.085, 0.065, 0.05, 0.0]
    rg = sweep(m, pts, rad, sides=6, cols=(GREEN, GREEN_L, GREEN, GREEN_D, GREEN, GREEN_L, GREEN), t0=(0, 0, 1), var=0.05, phase=pi / 6, cap0=False)
    underside(m, rg[0], (30,), GREEN_D)
    # the brass bell hanging from the tip, its mouth down, a dark clapper peeping out
    bx, by, bz = -0.37, 0.07, 0.925
    m.cyl(0.125, 0.14, loc=(bx, by, bz), r2=0.065, col=BRASS, seg=6, var=0.05)
    m.cyl(0.05, 0.04, loc=(bx, by, bz + 0.13), r2=0.03, col=BRASS_D, seg=6)
    bicone(m, 0.042, 0.03, 0.045, seg=4, loc=(bx, by, bz - 0.005), col='#4a3a20')
    done(m)

def antlers():
    """a red headband over the crown with two branching reindeer antlers and a sprig of holly at the front"""
    m = Mesh('xmas_antlers', 821)
    Rb = 0.535; band = []
    for k in range(9):
        a = math.radians(24 + (180 - 48) * k / 8)
        band.append((Rb * math.cos(a), 0, Rb * math.sin(a)))
    sweep(m, band, [0.05] * 9, sides=3, cols=(RED, RED_D), ref=(0, -1, 0), var=0.04, phase=pi)
    for sx in (-1, 1):
        a = math.radians(56); b = Vector((sx * Rb * math.cos(a), 0, Rb * math.sin(a)))
        X = Vector((sx, 0, 0)); Y = Vector((0, 1, 0)); Z = Vector((0, 0, 1))
        def P(x, y, z): return b + X * x + Y * y + Z * z
        beam = [P(0, 0, -0.04), P(0.05, 0.02, 0.17), P(0.15, 0.06, 0.35), P(0.30, 0.09, 0.49), P(0.47, 0.09, 0.57)]
        sweep(m, beam, [0.09, 0.078, 0.064, 0.05, 0.0], sides=4, cols=(ANTLER_D, ANTLER, ANTLER, ANTLER_L), var=0.05, phase=pi / 4)
        for (o, tip, r0) in ((beam[1], Vector((sx * 0.03, -0.19, 0.17)), 0.052), (beam[2], Vector((-sx * 0.04, -0.03, 0.29)), 0.052), (beam[3], Vector((-sx * 0.03, 0.0, 0.21)), 0.044)):
            mid = o + tip * 0.5 + Vector((sx * 0.02, 0, 0.02))
            sweep(m, [o, mid, o + tip], [r0, r0 * 0.62, 0.0], sides=4, cols=(ANTLER, ANTLER_L), var=0.05, phase=pi / 4)
    # holly sprig on the band beside the rider's right antler, facing front
    hb = Vector((-Rb * math.cos(math.radians(72)), -0.05, Rb * math.sin(math.radians(72))))
    nrm = Vector((hb.x, 0, hb.z)).normalized()
    for d, c in (((-0.9, -0.55, 0.15), HOLLY), ((0.45, -0.75, 0.35), HOLLY_L), ((-0.2, -0.7, 0.75), HOLLY)):
        leaf(m, hb, d, 0.3, 0.15, c, lift=0.035, up=tuple(nrm + Vector((0, -0.8, 0))))
    for (dx, dy, dz) in ((0.0, -0.07, 0.0), (0.075, -0.06, 0.045), (-0.05, -0.06, 0.075)):
        bicone(m, 0.05, 0.05, 0.05, seg=4, loc=(hb.x + dx, hb.y + dy, hb.z + dz), col=BERRY)
    done(m)

def hollycrown():
    """a ring of holly: a green twist resting on the crown, pairs of leaves standing up and out, red berry clusters"""
    m = Mesh('xmas_hollycrown', 831)
    zr, rr = 0.30, 0.045
    Rr = math.sqrt((0.5 + rr - 0.01) ** 2 - zr * zr) / math.cos(pi / 10)
    m.ring(Rr, rr, loc=(0, 0, zr), col=HOLLY, seg=10, sides=3, var=0.08)
    for k in range(6):
        a = 2 * pi * k / 6 + pi / 2 + pi / 6
        out = Vector((math.cos(a), math.sin(a), 0)); tan = Vector((-math.sin(a), math.cos(a), 0)); up = Vector((0, 0, 1))
        base = out * (Rr + 0.02) + up * (zr + 0.02)
        for sgn, c in ((-1, HOLLY_L), (1, HOLLY)):
            d = out * 0.5 + up * 0.8 + tan * sgn * 0.55
            leaf(m, base, tuple(d), 0.31, 0.15, c, lift=0.035, up=tuple(out))
        # a berry cluster between this pair and the next
        a2 = a + pi / 6; o2 = Vector((math.cos(a2), math.sin(a2), 0)); t2 = Vector((-math.sin(a2), math.cos(a2), 0))
        cb = o2 * (Rr + 0.045) + up * (zr + 0.06)
        for (dt, dz) in ((-0.045, 0.0), (0.045, 0.0), (0.0, 0.065)):
            bicone(m, 0.055, 0.05, 0.05, seg=3, loc=tuple(cb + t2 * dt + up * dz), rot=(0, 0, a2), col=BERRY, var=0.06)
    done(m)

def scarf():
    """a chunky knitted scarf in red and green stripes round the neck, a knot at the front and a long dangling end"""
    m = Mesh('xmas_scarf', 841)
    bm = m.bm; seg = 12; zc = -0.6; rin, rout, hh = 0.305, 0.43, 0.125
    rings = []
    for i in range(seg):
        a = 2 * pi * i / seg + pi / seg
        c, s = math.cos(a), math.sin(a); dz = 0.035 * math.sin(a)          # a little lower at the front
        rings.append([bm.verts.new((rin * c, rin * s, zc - hh + dz)), bm.verts.new((rout * c, rout * s, zc - hh * 0.8 + dz)),
                      bm.verts.new((rout * c, rout * s, zc + hh * 0.8 + dz)), bm.verts.new((rin * c, rin * s, zc + hh + dz))])
    for i in range(seg):
        a, b = rings[i], rings[(i + 1) % seg]; col = RED if i % 2 == 0 else GREEN
        fs = [bm.faces.new((a[k], b[k], b[(k + 1) % 4], a[(k + 1) % 4])) for k in range(4)]
        paint(m, fs, col, 0.05)
    # the knot on the front, just to the rider's right
    ka = -pi / 2 - 0.42; ko = Vector((math.cos(ka), math.sin(ka), 0))
    m.box((0.2, 0.15, 0.22), loc=tuple(ko * 0.44 + Vector((0, 0, zc - 0.03))), rot=(0.1, 0.15, ka + pi / 2), col=RED_D, var=0.04)
    # the long end: a flat knitted strip hanging forward and down, stripes across it, a fringe at the bottom
    st = ko * 0.47 + Vector((0, 0, zc - 0.1))
    path = [st, st + Vector((-0.01, -0.07, -0.16)), st + Vector((-0.02, -0.12, -0.3)), st + Vector((-0.02, -0.15, -0.44)), st + Vector((-0.01, -0.16, -0.56))]
    sec = [(-0.11, -0.035), (0.11, -0.035), (0.11, 0.035), (-0.11, 0.035)]
    tan = Vector((-ko.y, ko.x, 0))
    sweep(m, path, [1.0] * 5, cols=(GREEN, RED, GREEN, RED), sec=sec, ref=tuple(tan), var=0.04)
    bot = path[-1]
    for k, dx in enumerate((-0.07, 0.0, 0.07)):
        p = bot + tan * dx + Vector((0, 0, -0.03))
        m.cyl(0.04, 0.11, r2=0.0, loc=tuple(p), rot=(pi, 0, 0), col=(RED, GREEN, RED)[k], seg=3)
    # a short second end peeping out behind it
    st2 = ko * 0.47 + Vector((0, 0, zc - 0.1)) + tan * 0.12
    sweep(m, [st2, st2 + Vector((0.05, -0.05, -0.17)), st2 + Vector((0.08, -0.07, -0.3))], [0.85, 0.85, 0.85], cols=(RED, GREEN), sec=sec, ref=tuple(tan), var=0.04)
    done(m)

def wreathcollar():
    """an evergreen wreath worn as a collar: leafy clumps all round, red berries and gold baubles, a big red bow in front"""
    m = Mesh('xmas_wreathcollar', 851)
    zc, Rw, sz, n = -0.6, 0.415, 0.115, 16
    cols = (PINE, PINE_L, '#4c8a40', PINE_D)
    for k in range(n):
        a = 2 * pi * k / n
        p = Vector((Rw * math.cos(a), Rw * math.sin(a), zc + 0.02 * math.sin(3 * a)))
        d = Vector((-math.sin(a), math.cos(a), 0))
        rot = R(tuple(d.to_track_quat('Z', 'Y').to_euler()), (0, 0, m.rng.uniform(0, pi)))
        s = 1 + m.rng.uniform(-0.1, 0.1)
        bicone(m, sz * s, sz * 1.8, sz * 1.8, seg=4, loc=tuple(p), rot=rot, col=cols[k % 4], scl=(1, 0.75, 1), var=0.05)
    for k in range(6):
        a = -pi / 2 + 2 * pi * (k + 0.5 + (k >= 3)) / 7
        p = (0.48 * math.cos(a), 0.48 * math.sin(a), zc + 0.07)
        bicone(m, 0.055, 0.055, 0.055, seg=4, loc=p, rot=(0, 0, a), col=GOLD if k in (1, 4) else BERRY, var=0.05)
    bow(m, (0, -0.55, zc + 0.02), 1.12, RED)
    done(m)

santahat(); elfhat(); antlers(); hollycrown(); scarf(); wreathcollar()

# ---------------- stats, fit checks and the manifest ----------------
PIECES = [('xmas_santahat', 'head', ['human', 'beast', 'float']), ('xmas_elfhat', 'head', ['human', 'beast', 'float']),
          ('xmas_antlers', 'head', ['human', 'beast']), ('xmas_hollycrown', 'head', ['human', 'beast', 'float']),
          ('xmas_scarf', 'neck', ['human', 'beast']), ('xmas_wreathcollar', 'neck', ['human', 'beast'])]
BUDGET = 250

def surface_samples(ob, k=4):
    """points spread over every triangle (for the fit check)"""
    me = ob.data; me.calc_loop_triangles(); V = me.vertices; out = []
    for lt in me.loop_triangles:
        a, b, c = (V[i].co for i in lt.vertices)
        for i in range(k + 1):
            for j in range(k + 1 - i):
                out.append(a + (b - a) * (i / k) + (c - a) * (j / k))
    return out

man = []; ok = True
print('%-20s %5s %6s  %s' % ('piece', 'tris', 'slot', 'fit'))
for name, slot, fits in PIECES:
    ob = ASSETS[name]; gl = ASSETS.get(name + '_glow')
    t = tris(ob) + (tris(gl) if gl else 0)
    S = surface_samples(ob)
    if slot == 'head':
        dmin = min(p.length for p in S); zlo = min(p.z for p in S)
        fit = 'closest to the head centre %.3f (head 0.5: %s), lowest z %.2f, top z %.2f' % (
            dmin, 'sinks %.3f' % (0.5 - dmin) if dmin < 0.5 else 'gap %.3f' % (dmin - 0.5), zlo, max(p.z for p in S))
    else:
        near = [p for p in S if abs(p.z + 0.6) < 0.15]
        rmin = min(math.hypot(p.x, p.y) for p in near)
        fit = 'inner radius %.3f at the neck (want 0.3), z %.2f to %.2f' % (rmin, min(p.z for p in S), max(p.z for p in S))
    flag = '' if t <= BUDGET else '  OVER BUDGET'
    if t > BUDGET: ok = False
    print('%-20s %5d %6s  %s%s' % (name, t, slot, fit, flag))
    man.append({'name': name, 'slot': slot, 'fits': fits, 'tris': t, 'glow': bool(gl)})
print('ALL PIECES', 'WITHIN BUDGET' if ok else 'NOT ALL WITHIN BUDGET', '(%d each)' % BUDGET)
json.dump(man, open(os.path.join(HERE, 'xmas_costumes.json'), 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'xmas_costumes.blend'))
kw = dict(filepath=os.path.join(OUT, 'xmas_costumes.glb'), export_format='GLB', use_selection=False, export_apply=True, export_normals=False, export_texcoords=False, export_yup=True)
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
JS = os.path.join(HERE, '..', '..', 'holidays', 'xmas', 'costumes.js')
try:                                                  # pack, like the other holidays' costume scripts
    subprocess.run(['node', os.path.join(HERE, 'pack_holiday.js'), os.path.join(OUT, 'xmas_costumes.glb'), JS,
                    '// TOMBSTONE: AMERICANA 0.71 - Christmas on the Frontier costumes (GENERATED by assets/holiday-src/build_xmas_costumes.py + pack_holiday.js; do not edit)'], check=True)
    print('packed', os.path.normpath(JS))
except Exception as e:
    print('pack step failed (run pack_holiday.js by hand):', e)
print('wrote', OUT)
