# Sundown Reach (0.60): the gear a rider wears and carries, modelled in Blender from its own mesh primitives.
# Usage: python3 build_gear.py OUT.json   (with the bpy module)
#
# Hats sit on the head bone, shoulder pieces on the upper arm, weapons in the right fist, off-hand pieces in the left
# (shields on the left forearm), holsters on the hips, spurs on the heels, bolos and medallions on the chest. Each model
# is built in the man's rest pose (Blender, -Y front); the game moves it to the woman's joints and scales it there.
# 0.73 the model rework: chunky pulp silhouettes (curled brims, conchos, octagon barrels, galvanic coils, bone and brass),
# hard edges kept by an auto-smooth angle, and painted light baked into the per-vertex shade (dark undersides and roots,
# bright lips and tips). Triangle limits per piece are checked at the end of the script.
# Every part is unwrapped into one quarter of a 64 px swatch the game paints per item: q0 the main material (felt,
# leather, steel, walnut), q1 the trim (hat band, stock, wrapping), q2 metal fittings (brass, silver or iron by the
# item's quality), q3 glass and glow (lamp glass, galvanic coils, crystals). Glowing parts carry an emissive value.
import bpy, bmesh, math, json, sys
from mathutils import Vector, Matrix, Quaternion

OUT = sys.argv[-1] if sys.argv[-1].endswith('.json') else '/tmp/gear.json'
TAU = 2 * math.pi
S, C = math.sin, math.cos

# the man's joints (build_human.py, male)
J = dict(head=Vector((0, -0.01, 1.97)), shL=Vector((0.30, 0.01, 1.79)), elL=Vector((0.37, 0.03, 1.43)), wrL=Vector((0.41, 0.0, 1.13)), htL=Vector((0.43, -0.02, 0.92)),
         wrR=Vector((-0.41, 0.0, 1.13)), htR=Vector((-0.43, -0.02, 0.92)), hips=Vector((0, 0, 1.10)), anL=Vector((0.12, 0.02, 0.12)), anR=Vector((-0.12, 0.02, 0.12)), chest=Vector((0, 0, 1.80)))
HAT_Z = 2.195            # where a hat's band sits on the man's head
HEAD_CY = -0.01

SOFT = 80
def group_normal(v, f, cs, cache):
    """one normal for every face of a smoothing group round a vertex (faces joined across soft edges), so they weld"""
    if (v, f) not in cache:
        group, todo = {f}, [f]
        while todo:
            g = todo.pop()
            for e in g.edges:
                if v not in e.verts: continue
                for h in e.link_faces:
                    if h not in group and h.normal.dot(g.normal) >= cs: group.add(h); todo.append(h)
        n = Vector()
        for g in group: n += g.normal * g.calc_area()
        n = n.normalized() if n.length > 1e-12 else f.normal.copy()
        for g in group: cache[(v, g)] = n
    return cache[(v, f)]
class Model:
    def __init__(s, name, bone, anchor):
        s.name, s.bone, s.anchor = name, bone, anchor
        s.V, s.N, s.UV, s.CO, s.E, s.F = [], [], [], [], [], []
    def add(s, bm, q=0, mat=Matrix(), proj='cyl', shade=1.0, emi=0.0, smooth=True, flip=False, uvscale=1.0, sharp=50):
        """add a bmesh made at the origin: q is the swatch quarter, proj how it is unwrapped (in its own frame), shade a
        number or a function of (point, normal) in that frame, sharp the angle above which an edge stays hard"""
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        bm.normal_update()
        loc = [v.co.copy() for v in bm.verts]
        mn = Vector((min(p.x for p in loc), min(p.y for p in loc), min(p.z for p in loc))); mx = Vector((max(p.x for p in loc), max(p.y for p in loc), max(p.z for p in loc)))
        ext = mx - mn; ext = Vector((max(ext.x, 1e-4), max(ext.y, 1e-4), max(ext.z, 1e-4)))
        qx, qy = (q % 2) * 0.5, (q // 2) * 0.5
        nm = mat.to_3x3().inverted_safe().transposed()
        if mat.to_3x3().determinant() < 0: flip = not flip
        cs = math.cos(math.radians(100 if min(ext) < 0.095 else max(sharp, SOFT)))   # hard edges cost vertices, so only true corners stay hard; rods, bands and studs are all soft
        o = sorted(sorted(range(3), key=lambda i: -ext[i])[:2])
        cache = {}
        for f in bm.faces:
            fn = f.normal
            if f.calc_area() < 1e-9: continue
            idx, us, ts, ps, ns, sh = [], [], [], [], [], []
            for v in f.verts:
                p = v.co
                if proj == 'cyl':
                    u = math.atan2(p.x - (mn.x + mx.x) / 2, p.y - (mn.y + mx.y) / 2) / TAU + 0.5; t = (p.z - mn.z) / ext.z
                else:   # box: one flat projection across the piece's two longest sides (shared corners weld when packed)
                    u = (p[o[0]] - mn[o[0]]) / ext[o[0]]; t = (p[o[1]] - mn[o[1]]) / ext[o[1]]
                if smooth: n = group_normal(v, f, cs, cache)
                else: n = fn.copy()
                us.append(u); ts.append(t); ps.append(mat @ p); ns.append((nm @ n).normalized())
                sh.append(shade(p, n) if callable(shade) else shade)
            if proj == 'cyl' and max(us) - min(us) > 0.5: us = [u + 1 if u < 0.5 else u for u in us]   # no smear at the seam
            k0 = math.floor(min(us) * uvscale + 1e-6)
            for p, n, u, t, c in zip(ps, ns, us, ts, sh):
                u = u * uvscale - k0
                s.V.append(tuple(p)); s.N.append(tuple(n)); s.UV.append((qx + 0.03 + 0.44 * min(1, max(0, u)), qy + 0.03 + 0.44 * min(1, max(0, t))))
                s.CO.append(min(1.0, max(0.0, c))); s.E.append(emi); idx.append(len(s.V) - 1)
            s.F.append(idx[::-1] if flip else idx)
        bm.free()
    def data(s):
        # Blender (x, y, z) -> game (x, z, -y)
        g = lambda v: (round(v[0], 5), round(v[2], 5), round(-v[1], 5))
        return {'bone': s.bone, 'anchor': s.anchor, 'v': [g(v) for v in s.V], 'n': [g(v) for v in s.N], 'uv': [(round(u, 4), round(t, 4)) for u, t in s.UV],
                'c': [round(c, 3) for c in s.CO], 'e': [round(e, 3) for e in s.E], 'f': s.F}

# ---------------- primitives ----------------
def V3(p): return Vector(p)
def mesh(verts, faces, out=None):
    """a closed mesh turns its faces outward by itself; an open one is turned to face the way out(centre) points"""
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in verts]
    for f in faces:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    if out is None: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    else:
        bm.normal_update()
        if sum(f.calc_area() * f.normal.dot(V3(out(f.calc_center_median()))) for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    return bm
def strip(rows):
    """rows of matching open arcs, going round a cross-section: a closed solid (hat peaks, collars, shawl cloth)"""
    return loft([[r[i] for r in rows] for i in range(len(rows[0]))])
def loft(rings, cap0=True, cap1=True, closed=True, out=None):
    """skin a list of rings (each a list of points; a ring of one point is a tip)"""
    V, F, ids = [], [], []
    for r in rings:
        ids.append(list(range(len(V), len(V) + len(r)))); V += [V3(p) for p in r]
    for a, b in zip(ids, ids[1:]):
        n = max(len(a), len(b))
        for k in range(n if closed else n - 1):
            k2 = (k + 1) % n
            if len(a) == 1: F.append((a[0], b[k2], b[k]))
            elif len(b) == 1: F.append((a[k], a[k2], b[0]))
            else: F.append((a[k], a[k2], b[k2], b[k]))
    if cap0 and len(ids[0]) > 2: F.append(ids[0][::-1])
    if cap1 and len(ids[-1]) > 2: F.append(ids[-1])
    return mesh(V, F, out)
def lathe(profile, seg=16, shape=None, fn=None, cap0=False, cap1=False, phase=0.0):
    """revolve a profile of (r, z) around Z; shape(a) -> (sx, sy) squashes the ring; fn(a, point) moves a point"""
    rings = []
    for (r, z) in profile:
        if r < 1e-4:
            p = V3((0, 0, z)); rings.append([fn(0, p) if fn else p]); continue
        row = []
        for k in range(seg):
            a = TAU * k / seg + phase; sx, sy = shape(a) if shape else (1, 1)
            p = V3((r * S(a) * sx, -r * C(a) * sy, z)); row.append(fn(a, p) if fn else p)
        rings.append(row)
    return loft(rings, cap0, cap1)
def sweep(pts, rad, sides=6, flat=1.0, up=(0, 0, 1), cap=True, phase=0.0):
    """a tube along a path: rad a number or a list (0 makes a point); flat squashes the cross-section along 'up'"""
    pts = [V3(p) for p in pts]; n = len(pts); rings = []
    rr = rad if isinstance(rad, (list, tuple)) else [rad] * n
    big = max(rr)
    if flat == 1.0 or big < 0.026: sides = min(sides, 3 if big < 0.0075 else 4 if big < 0.014 else 5 if big < 0.024 else 6 if big < 0.045 else 7)
    side = None
    for i, p in enumerate(pts):
        d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
        u = V3(up) if side is None else prev
        u = u - d * u.dot(d)
        if u.length < 1e-4: u = V3((1, 0, 0)) - d * d.x
        u.normalize(); side = d.cross(u).normalized(); prev = u
        if rr[i] < 1e-5: rings.append([p]); continue
        rings.append([p + (side * S(TAU * k / sides + phase) + u * C(TAU * k / sides + phase) * flat) * rr[i] for k in range(sides)])
    return loft(rings, cap, cap)
def slab(pts2d, th, bev=0.0, plane='xz'):
    """a flat outline with thickness and a bevelled edge: th thick across, the two faces pulled in by bev"""
    c = Vector((sum(p[0] for p in pts2d) / len(pts2d), sum(p[1] for p in pts2d) / len(pts2d)))
    def P(a, b, d): return {'xz': (a, d, b), 'xy': (a, b, d), 'yz': (d, a, b)}[plane]
    def inset(p):
        v = V3((p[0], p[1], 0)) - V3((c.x, c.y, 0)); l = v.length
        k = max(0.0, 1 - bev / l) if l > 1e-6 else 1
        return (c.x + v.x * k, c.y + v.y * k)
    if bev <= 0: return loft([[P(a, b, -th / 2) for a, b in pts2d], [P(a, b, th / 2) for a, b in pts2d]])
    inner = [inset(p) for p in pts2d]
    return loft([[P(a, b, -th / 2) for a, b in inner], [P(a, b, 0) for a, b in pts2d], [P(a, b, th / 2) for a, b in inner]])
def block(x, y, z, ch=0.25):
    """a box with chamfered long edges (along Y): an 8-sided bar, so metal and leather catch a highlight"""
    hx, hz = x / 2, z / 2; cx, cz = x * ch, z * ch
    o = [(-hx + cx, -hz), (hx - cx, -hz), (hx, -hz + cz), (hx, hz - cz), (hx - cx, hz), (-hx + cx, hz), (-hx, hz - cz), (-hx, -hz + cz)]
    return loft([[(a, -y / 2, b) for a, b in o], [(a, y / 2, b) for a, b in o]])
def few(r, seg): return min(seg, 4 if r < 0.012 else 5 if r < 0.022 else 6 if r < 0.04 else 8 if r < 0.075 else seg)
def cone(r1, r2, h, seg=10, caps=True):
    seg = few(max(r1, r2), seg)
    return lathe([(r1, 0), (r2, h)], seg, cap0=caps, cap1=caps)
def cube(x, y, z):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, verts=bm.verts, vec=(x, y, z)); return bm
def ico(r, sub=1, s=(1, 1, 1)):
    """a bead: eight faces"""
    bm = mesh([(r, 0, 0), (0, r, 0), (-r, 0, 0), (0, -r, 0), (0, 0, r), (0, 0, -r)], [(i, (i + 1) % 4, 4) for i in range(4)] + [((i + 1) % 4, i, 5) for i in range(4)])
    bmesh.ops.scale(bm, verts=bm.verts, vec=s); return bm
def gem(r, h, seg=6):
    """a domed stud: a low pyramid, its point along +Z (conchos, rivets, stones)"""
    if r < 0.02: seg = min(seg, 4 if r < 0.015 else 5)
    return loft([[(r * S(TAU * k / seg), r * C(TAU * k / seg), 0) for k in range(seg)], [(0, 0, h)]], cap0=False)
def ball(r, seg=8, rings=5, s=(1, 1, 1)):
    if r < 0.05: seg, rings = min(seg, 6), min(rings, 4)
    bm = lathe([(r * S(math.pi * i / rings), -r * C(math.pi * i / rings)) for i in range(rings + 1)], seg)
    bmesh.ops.scale(bm, verts=bm.verts, vec=s); return bm

def T(x=0, y=0, z=0): return Matrix.Translation((x, y, z))
def R(ax, ang): return Matrix.Rotation(ang, 4, ax)
def Sc(x, y=None, z=None): return Matrix.Diagonal((x, y if y is not None else x, z if z is not None else x, 1))
def Aim(p, d):
    """put a piece made along +Z at p, pointing along d"""
    return T(*p) @ V3((0, 0, 1)).rotation_difference(V3(d).normalized()).to_matrix().to_4x4()
def stud(m, p, d, r=0.012, h=None, q=2, seg=6, emi=0.0, shade=1.0):
    m.add(gem(r, h if h is not None else r * 0.7, seg), q, Aim(p, d), 'cyl', emi=emi, shade=shade, sharp=30)
def grad(z0, z1, a=0.62, b=1.0):
    """painted light: shade a at height z0 rising to b at z1"""
    return lambda p, n: a + (b - a) * min(1, max(0, (p.z - z0) / (z1 - z0 + 1e-9)))
def along(axis, v0, v1, a=0.65, b=1.0):
    return lambda p, n: a + (b - a) * min(1, max(0, (p[axis] - v0) / (v1 - v0 + 1e-9)))

MODELS = {}
def model(name, bone, anchor):
    m = Model(name, bone, anchor); MODELS[name] = m; return m

# ---------------- hats ----------------
OVAL = lambda a: (0.93, 1.06)     # hats are longer front to back than side to side
ROUND = lambda a: (1.0, 1.0)
HB = T(0, HEAD_CY, HAT_Z)

def crown(m, prof, q=0, seg=12, crease=0.0, pinch=0.0, shape=OVAL, mat=HB, lean=0.0):
    """prof: (r, z) from the band up, ending in (0, z); crease presses the top along the middle, pinch narrows the front"""
    top = max(z for r, z in prof)
    def fn(a, p):
        h = min(1, max(0, p.z / top))
        f = max(0, C(a)) ** 3
        p.x *= 1 - pinch * f * h
        if crease and p.z > top * 0.8: p.z -= crease * max(0, 1 - abs(p.x) / 0.07)
        p.y += lean * h
        return p
    m.add(lathe(prof, seg, shape, fn), q, mat, 'cyl', shade=lambda p, n: 0.72 + 0.28 * min(1, max(0, p.z / top)) * (1 if p.z > -0.001 else 0.9))

def brim(m, r_in, r_out, q=0, curl=0.0, front=0.0, back=0.0, wave=0.0, seg=20, shape=OVAL, th=0.018, mat=HB, out=None, edge=1, lift=0.0, uvscale=1.0, pin=0.0):
    """a felt brim with thickness and a bound edge. curl lifts the sides, front/back lift (or drop) the front and back,
    out(a) stretches the outline, pin folds the wearer's right side up against the crown, edge the swatch of the binding"""
    def pt(k, t, off):
        a = TAU * k / seg; sx, sy = shape(a)
        r = r_in + (r_out * (out(a) if out else 1) - r_in) * t
        side = abs(S(a)); f = max(0, C(a)); b = max(0, -C(a))
        z = lift * t + curl * side ** 3 * t ** 2 + front * f ** 2 * t ** 2 + back * b ** 2 * t ** 2 + wave * S(3 * a) * t ** 2
        x = r * S(a) * sx * (1 - 0.14 * (curl / 0.08 if curl > 0 else 0) * side ** 3 * t ** 2)
        y = -r * C(a) * sy
        if pin and S(a) < -0.45:
            w = min(1, (-S(a) - 0.45) / 0.4) * t
            z += pin * w; x += 0.09 * w * t
        return (x, y, z + off)
    ts = [0.0, 0.62, 1.0]
    top = [[pt(k, t, th / 2 * (1 - 0.35 * t)) for k in range(seg)] for t in ts]
    bot = [[pt(k, t, -th / 2 * (1 - 0.35 * t)) for k in range(seg)] for t in ts]
    rad = lambda p: math.hypot(p.x, p.y)
    hl = lambda p, n: (0.72 + 0.28 * min(1, max(0, (rad(p) - r_in) / (r_out - r_in + 1e-6))))
    m.add(loft(top, False, False, out=lambda c: (0, 0, 1)), q, mat, 'cyl', shade=hl, uvscale=uvscale, sharp=75)
    m.add(loft(bot, False, False, out=lambda c: (0, 0, -1)), q, mat, 'cyl', shade=lambda p, n: 0.55 + 0.3 * min(1, max(0, (rad(p) - r_in) / (r_out - r_in + 1e-6))), uvscale=uvscale, sharp=75)
    lip = [[pt(k, 1.035, 0) for k in range(seg)]]
    m.add(loft([top[-1], lip[0], bot[-1]], False, False, out=lambda c: (c.x, c.y, 0)), edge, mat, 'cyl', shade=0.95, uvscale=uvscale, sharp=80)

def band(m, r, h, q=1, z=0.008, shape=OVAL, seg=12, conchos=0, stitched=True, mat=HB, grow=0.004):
    m.add(lathe([(r + grow * 0.4, z), (r + grow, z + h * 0.5), (r + grow * 0.2, z + h)], seg, shape), q, mat, 'cyl', shade=0.95)
    for i in range(conchos):
        a = (i - (conchos - 1) / 2) * 0.62
        sx, sy = shape(a); rr = r + grow
        p = (rr * S(a) * sx, -rr * C(a) * sy, z + h * 0.5)
        stud_at(m, mat, p, (S(a) / sx, -C(a) / sy, 0.1), h * (0.62 if i == conchos // 2 else 0.46))

def stud_at(m, mat, p, d, r, q=2, emi=0.05, seg=6):
    m.add(gem(r, r * 0.55, seg), q, mat @ Aim(p, d), 'cyl', emi=emi, sharp=25)

def feather(m, p, d, length, w, q=3, curl=0.3, mat=HB, emi=0.0, side=(1, 0, 0)):
    """a flat tapering quill from p along d, bending back"""
    p, d, sd = V3(p), V3(d).normalized(), V3(side)
    sd = (sd - d * sd.dot(d)).normalized(); nr = d.cross(sd).normalized()
    rows = []
    for i, (t, ww) in enumerate([(0, 0.15), (0.3, 0.9), (0.65, 1.0), (1.0, 0.0)]):
        c = p + d * length * t + nr * curl * length * t * t
        if ww == 0: rows.append([c]); continue
        rows.append([c + sd * w * ww, c + nr * 0.004, c - sd * w * ww, c - nr * 0.004])
    m.add(loft(rows), q, mat, 'box', shade=lambda pp, n: 0.7 + 0.3 * min(1, (V3(pp) - p).length / length), emi=emi, sharp=60)

def bone(m, a, b, r, q=2, mat=Matrix()):
    a, b = V3(a), V3(b); d = b - a
    m.add(sweep([a, a + d * 0.18, a + d * 0.82, b], [r * 1.5, r * 0.8, r * 0.8, r * 1.4], 5), q, mat, 'cyl', shade=0.95)

def hat(name, kind):
    m = model('hat_' + name, 'head', 'head')
    if kind == 'stetson':      # the gunslinger: a cattleman crease, sides rolled hard, a concho band and a hawk feather
        crown(m, [(0.130, -0.004), (0.133, 0.05), (0.124, 0.115), (0.106, 0.158), (0.06, 0.168), (0.0, 0.162)], crease=0.042, pinch=0.28)
        brim(m, 0.128, 0.285, curl=0.115, front=-0.012, back=0.012, lift=0.006)
        band(m, 0.133, 0.036, conchos=3)
        feather(m, (-0.128, 0.02, 0.035), (-0.25, 0.55, 0.8), 0.17, 0.024, curl=-0.2, side=(0, 1, -0.6))
    elif kind == 'highcrown':  # ten gallons of swagger
        crown(m, [(0.130, -0.004), (0.132, 0.07), (0.122, 0.17), (0.108, 0.228), (0.06, 0.248), (0.0, 0.232)], crease=0.04, pinch=0.3, lean=0.012)
        brim(m, 0.128, 0.30, curl=0.075, front=0.022, back=0.02)
        band(m, 0.133, 0.042, conchos=5)
    elif kind == 'flatbrim':   # the duellist's gambler: a hard flat brim and a low drum crown
        crown(m, [(0.130, -0.004), (0.131, 0.098), (0.122, 0.13), (0.098, 0.128), (0.0, 0.142)])
        brim(m, 0.128, 0.295, curl=0.008, th=0.022)
        band(m, 0.132, 0.034, conchos=7)
    elif kind == 'bowler':     # round, hard and tall, a brass pin and a playing card stuck in the band
        crown(m, [(0.130, -0.004), (0.142, 0.045), (0.137, 0.102), (0.108, 0.143), (0.06, 0.165), (0.0, 0.17)], seg=18)
        brim(m, 0.128, 0.19, curl=0.045, front=0.004, th=0.024, seg=20)
        band(m, 0.135, 0.032, conchos=1)
        m.add(slab([(-0.028, 0), (0.028, 0), (0.028, 0.085), (-0.028, 0.085)], 0.004), 3, HB @ T(-0.135, -0.03, 0.03) @ R('Z', -1.35) @ R('Y', 0.22), 'box', smooth=False)
    elif kind == 'tophat':     # a stovepipe with a flare, goggles strapped round it
        crown(m, [(0.126, -0.004), (0.120, 0.08), (0.126, 0.19), (0.146, 0.272), (0.13, 0.285), (0.0, 0.278)])
        brim(m, 0.124, 0.205, curl=0.055, front=-0.006, back=-0.006, th=0.022)
        band(m, 0.126, 0.052, shape=OVAL)
        for sx in (-1, 1):
            c = V3((sx * 0.048, -0.137, 0.04))
            m.add(lathe([(0.04, 0), (0.042, 0.022), (0.03, 0.028)], 10), 2, HB @ Aim(c, (sx * 0.3, -1, 0.15)), 'cyl', sharp=35)
            m.add(gem(0.03, 0.012, 10), 3, HB @ Aim(c + V3((sx * 0.009, -0.028, 0.004)), (sx * 0.3, -1, 0.15)), 'cyl', emi=0.55)
    elif kind == 'slouch':     # a drifter's battered slouch: a wavy floppy brim, one side turned up, a shell casing band
        crown(m, [(0.132, -0.004), (0.138, 0.06), (0.118, 0.13), (0.07, 0.142), (0.0, 0.118)], crease=0.022, pinch=0.2, lean=0.018)
        brim(m, 0.13, 0.29, curl=0.03, front=0.026, back=-0.07, wave=0.022)
        band(m, 0.136, 0.028, stitched=False)
        for i in range(5):
            a = 0.75 + i * 0.2; p = V3((0.14 * S(a) * 0.93, -0.14 * C(a) * 1.06, 0.01))
            m.add(cone(0.009, 0.006, 0.048, 5), 2, HB @ Aim(p, (S(a) * 0.1, -C(a) * 0.1, 1)), 'cyl', sharp=30)
    elif kind == 'kepi':       # a tall forage cap leaning forward, a lacquered peak, crossed-arms badge
        k = HB @ T(0, 0.006, -0.002)
        m.add(lathe([(0.128, -0.012), (0.131, 0.045), (0.122, 0.11), (0.112, 0.146), (0.0, 0.138)], 16, lambda a: (0.97, 1.06),
                    lambda a, p: p + V3((0, -0.035 * max(0, p.z) / 0.14, -0.042 * max(0, C(a)) * max(0, p.z) / 0.14))), 0, k, 'cyl', shade=grad(-0.01, 0.14, 0.72, 1), sharp=38)
        arc = [(-1.15 + 2.3 * i / 8) for i in range(9)]
        inner = [(0.128 * S(a) * 0.97, -0.128 * C(a) * 1.06, 0.004) for a in arc]
        outer = [(0.182 * S(a * 0.82) * 0.97, -0.205 * C(a * 0.9) * 1.0, -0.014) for a in arc]
        dz = V3((0, 0, 0.012))
        m.add(strip([[V3(p) + dz for p in inner], [V3(p) + dz * 0.6 for p in outer], [V3(p) - dz * 0.2 for p in outer], [V3(p) - dz * 0.1 for p in inner]]), 1, k, 'box', sharp=40, shade=0.95)
        band(m, 0.130, 0.03, 1, z=-0.006, shape=lambda a: (0.97, 1.06))
        for s in (-1, 1): m.add(block(0.012, 0.012, 0.085), 2, k @ T(0, -0.168, 0.058) @ R('Y', s * 0.8), 'box', emi=0.08)
        stud_at(m, k, (0, -0.172, 0.058), (0, -1, 0.1), 0.018)
        for sx in (-1, 1): stud_at(m, k, (sx * 0.126, -0.035, 0.012), (sx, -0.2, 0), 0.015)
    elif kind == 'hardee':     # the officer's Hardee: one side pinned up with a brass eagle star, a great plume, a tassel cord
        crown(m, [(0.130, -0.004), (0.132, 0.08), (0.12, 0.15), (0.072, 0.17), (0.0, 0.15)], crease=0.028, pinch=0.15)
        brim(m, 0.128, 0.27, curl=0.015, front=0.012, pin=0.11)
        band(m, 0.133, 0.028, stitched=False)
        star = [((0.04 if i % 2 == 0 else 0.017) * S(TAU * i / 10), (0.04 if i % 2 == 0 else 0.017) * C(TAU * i / 10)) for i in range(10)]
        m.add(slab(star, 0.012, 0.006, 'yz'), 2, HB @ T(-0.192, -0.02, 0.085) @ R('Y', -0.45), 'box', emi=0.12)
        for i, (dy, dz, l) in enumerate([(0.45, 0.9, 0.24), (0.75, 0.66, 0.22), (1.0, 0.36, 0.18)]):
            feather(m, (-0.162 + i * 0.008, 0.005, 0.09), (-0.22, dy, dz), l, 0.032, curl=0.3, side=(0, -dz, dy))
        m.add(sweep([(-0.08, -0.12, 0.022), (0.0, -0.152, 0.012), (0.08, -0.12, 0.022)], 0.007, 4), 2, HB, 'box')
        for sx in (-1, 1): m.add(cone(0.014, 0.008, 0.04, 6), 2, HB @ T(sx * 0.08, -0.127, -0.02), 'cyl')
    elif kind == 'sombrero':   # enormous, the rim rolled up all round, silver conchos and a chin cord
        crown(m, [(0.132, -0.004), (0.128, 0.07), (0.094, 0.19), (0.062, 0.225), (0.0, 0.228)], shape=ROUND, pinch=0.1)
        brim(m, 0.128, 0.40, curl=0.02, front=0.02, seg=20, shape=ROUND, lift=0.09, th=0.024)
        band(m, 0.129, 0.046, shape=ROUND, conchos=5)
        for i in range(12):
            a = TAU * (i + 0.5) / 12; r = 0.335
            stud_at(m, HB, (r * S(a), -r * C(a), 0.066 + 0.02 * abs(S(a)) ** 3), (-S(a) * 0.4, C(a) * 0.4, 1), 0.017)
        m.add(sweep([(0.124, 0.012, 0.0), (0.124, 0.016, -0.12), (0.10, -0.012, -0.24), (0.045, -0.10, -0.30), (0, -0.128, -0.33), (-0.045, -0.10, -0.30), (-0.10, -0.012, -0.24), (-0.124, 0.016, -0.12), (-0.124, 0.012, 0.0)], 0.0055, 4), 1, HB, 'box', shade=0.85)
        m.add(ball(0.012, 6, 4), 2, HB @ T(0, -0.132, -0.33), 'cyl')
    elif kind == 'flatcap':    # a newsboy's puffed eight-panel cap, slouched, with a button
        cap = HB @ T(0, -0.004, -0.004) @ R('X', -0.1)
        def puff(a, p):
            w = min(1, max(0, (p.z - 0.02) / 0.07))
            p.x *= 1 + 0.04 * C(8 * a) * w; p.y = p.y * (1 + 0.04 * C(8 * a) * w) - 0.035 * w
            p.z += 0.016 * w * (p.x / 0.16); p.z -= 0.03 * max(0, C(a)) * w
            return p
        m.add(lathe([(0.129, -0.004), (0.138, 0.028), (0.176, 0.075), (0.146, 0.122), (0.075, 0.148), (0.0, 0.146)], 24, lambda a: (1.0, 1.08), puff), 0, cap, 'cyl', shade=grad(0.0, 0.14, 0.68, 1), sharp=55)
        m.add(ball(0.022, 8, 4, (1, 1, 0.6)), 1, cap @ T(0, -0.035, 0.15), 'cyl')
        arc = [(-1.0 + 2.0 * i / 8) for i in range(9)]
        inner = [(0.13 * S(a), -0.14 * C(a), 0.008) for a in arc]
        outer = [(0.155 * S(a * 0.85), -0.222 * C(a * 0.8), -0.004 - 0.012 * C(a)) for a in arc]
        dz = V3((0, 0, 0.011))
        m.add(strip([[V3(p) + dz for p in inner], [V3(p) + dz * 0.5 for p in outer], [V3(p) - dz * 0.4 for p in outer], [V3(p) - dz for p in inner]]), 0, cap, 'box', sharp=40, shade=0.82)
        band(m, 0.131, 0.02, 1, z=-0.004, shape=lambda a: (1.0, 1.08), mat=cap)
    elif kind == 'straw':      # a sun-split straw boater gone ragged at the edge
        crown(m, [(0.130, -0.004), (0.134, 0.105), (0.12, 0.13), (0.06, 0.138), (0.0, 0.134)], shape=lambda a: (0.96, 1.04))
        brim(m, 0.128, 0.27, curl=0.035, front=0.02, back=-0.02, shape=lambda a: (0.96, 1.04), out=lambda a: 1.0 + (0.075 if int(round(a / (TAU / 20))) % 2 else -0.035), edge=0, uvscale=3)
        band(m, 0.134, 0.04, shape=lambda a: (0.96, 1.04), conchos=1)
        for a, l in [(1.9, 0.14), (2.35, 0.1)]:
            m.add(sweep([(0.13 * S(a), -0.135 * C(a), 0.02), (0.19 * S(a), -0.19 * C(a), 0.04), (0.19 * S(a) + l * 0.6, -0.19 * C(a) + l * 0.4, 0.06)], [0.006, 0.005, 0.0], 4), 0, HB, 'box')
    elif kind == 'bonnet':     # a prairie poke bonnet: a deep scalloped brim, a gathered back, a great bow
        prof = [(0.0, -0.11), (0.09, -0.10), (0.134, -0.045), (0.148, 0.04), (0.138, 0.11), (0.095, 0.155), (0.0, 0.17)]
        seg = 16; V, F, ids = [], [], []
        for r, z in prof:
            rg = [V3((0, 0, z))] if r == 0 else [V3((r * S(TAU * k / seg), -r * C(TAU * k / seg), z)) for k in range(seg)]
            ids.append(list(range(len(V), len(V) + len(rg)))); V += rg
        for i, (a, b) in enumerate(zip(ids, ids[1:])):
            for k in range(seg):
                k2 = (k + 1) % seg
                if i < 4 and C(TAU * (k + 0.5) / seg) > 0.35: continue   # the face looks out here
                if len(a) == 1: F.append((a[0], b[k2], b[k]))
                elif len(b) == 1: F.append((a[k], a[k2], b[0]))
                else: F.append((a[k], a[k2], b[k2], b[k]))
        m.add(mesh(V, F, lambda c: (c.x, c.y, c.z)), 0, HB @ T(0, 0.02, -0.022), 'cyl', shade=grad(-0.11, 0.15, 0.66, 1), sharp=60)
        arc = [-2.25 + 4.5 * i / 16 for i in range(17)]
        def arcp(a, r, y, z0, k=0.0): return (r * S(a), y, r * C(a) * 1.0 + z0 + k)
        i0 = [arcp(a, 0.143, -0.07, -0.01) for a in arc]
        o0 = [arcp(a, 0.205 + (0.012 if i % 2 else -0.004), -0.165, -0.008) for i, a in enumerate(arc)]
        o1 = [arcp(a, 0.19 + (0.012 if i % 2 else -0.004), -0.168, -0.008) for i, a in enumerate(arc)]
        i1 = [arcp(a, 0.130, -0.07, -0.01) for a in arc]
        m.add(strip([i0, o0, o1, i1]), 0, HB, 'box', shade=lambda p, n: 0.62 if n.y > 0.3 else 0.92, sharp=60)
        m.add(sweep([V3(p) + V3((0, -0.003, 0)) for p in o0], 0.008, 3), 1, HB, 'box')
        m.add(sweep([arcp(a, 0.15, -0.066, -0.01) for a in arc[::2]], 0.013, 4), 1, HB, 'box')
        chin = (0.0, -0.085, -0.19)
        for sx in (-1, 1):
            m.add(sweep([(sx * 0.108, -0.04, -0.075), (sx * 0.07, -0.082, -0.16), chin], 0.011, 4, 0.35, (0, -1, 0)), 1, HB, 'box')
            m.add(sweep([chin, (sx * 0.055, -0.105, -0.165), (sx * 0.062, -0.102, -0.21), (chin[0], chin[1] - 0.01, chin[2])], [0.008, 0.014, 0.014, 0.006], 4, 0.45, (0, -1, 0)), 1, HB, 'box')
            m.add(sweep([chin, (sx * 0.03, -0.125, -0.25), (sx * 0.05, -0.14, -0.31)], [0.008, 0.015, 0.02], 4, 0.3, (0, -1, 0)), 1, HB, 'box', shade=0.85)
    elif kind == 'fur':        # a trapper's fur cap: shaggy rim, the animal's head on the front, a ringed tail down the back
        shag = lambda a, p: p * (1 + (0.075 if int(round(a / (TAU / 16))) % 2 else -0.02)) if -0.02 < p.z < 0.07 else p
        m.add(lathe([(0.129, -0.018), (0.15, 0.002), (0.152, 0.048), (0.128, 0.064)], 16, lambda a: (0.97, 1.05), lambda a, p: V3((p.x * (1 + (0.05 if int(round(a / (TAU / 16))) % 2 else -0.02)), p.y * (1 + (0.05 if int(round(a / (TAU / 16))) % 2 else -0.02)), p.z))), 1, HB, 'cyl', shade=grad(-0.02, 0.05, 0.6, 1), sharp=35)
        m.add(lathe([(0.134, 0.052), (0.13, 0.115), (0.092, 0.165), (0.0, 0.18)], 16, lambda a: (0.97, 1.05)), 0, HB, 'cyl', shade=grad(0.05, 0.18, 0.72, 1))
        m.add(loft([[(-0.06, -0.135, 0.065), (0.06, -0.135, 0.065), (0.05, -0.12, 0.135), (-0.05, -0.12, 0.135)], [(-0.03, -0.195, 0.062), (0.03, -0.195, 0.062), (0.022, -0.19, 0.092), (-0.022, -0.19, 0.092)], [(0, -0.222, 0.066)]]), 0, HB, 'box', sharp=30)
        for sx in (-1, 1):
            m.add(cone(0.027, 0.0, 0.066, 4), 0, HB @ Aim((sx * 0.055, -0.115, 0.12), (sx * 0.45, -0.1, 1)), 'cyl', smooth=False)
            stud_at(m, HB, (sx * 0.028, -0.172, 0.10), (sx * 0.3, -0.6, 0.8), 0.011, q=3, emi=0.4)
        stud_at(m, HB, (0, -0.214, 0.072), (0, -1, 0.4), 0.014, q=2, emi=0)
        pts = [V3((0.02, 0.13, 0.075)), V3((0.035, 0.205, 0.02)), V3((0.055, 0.245, -0.06)), V3((0.07, 0.25, -0.145)), V3((0.085, 0.235, -0.23)), V3((0.10, 0.22, -0.30)), V3((0.11, 0.205, -0.35))]
        rad = [0.024, 0.048, 0.055, 0.054, 0.046, 0.032, 0.0]
        for i in range(6):
            m.add(sweep([pts[i], pts[i + 1]], [rad[i], rad[i + 1]], 7, cap=False), 1 if i % 2 else 0, HB, 'cyl', shade=0.92)
    elif kind == 'ironhelm':   # a riveted iron pot: a ridge comb, a nasal bar, cheek plates, two brass lamps and horns of pipe
        m.add(lathe([(0.142, -0.055), (0.152, 0.0), (0.15, 0.062), (0.128, 0.12), (0.075, 0.158), (0.0, 0.17)], 16, OVAL, lambda a, p: V3((p.x, p.y, p.z + (0.04 if p.z < -0.01 and C(a) > 0.55 else 0)))), 0, HB, 'cyl', shade=grad(-0.05, 0.17, 0.66, 1), sharp=28)
        brim(m, 0.148, 0.212, curl=-0.012, front=0.03, back=-0.04, seg=20, th=0.014, edge=2, lift=-0.008)
        comb = [(-0.165, 0.035), (-0.17, 0.10), (-0.11, 0.17), (0.0, 0.215), (0.1, 0.19), (0.165, 0.10), (0.175, 0.0), (0.13, 0.06), (0.09, 0.13), (0.0, 0.158), (-0.09, 0.128), (-0.14, 0.07)]
        m.add(slab(comb, 0.024, 0.0, 'yz'), 2, HB, 'box', sharp=35)
        m.add(slab([(-0.014, -0.016), (0.014, -0.016), (0.028, 0.045), (-0.028, 0.045)], 0.018, 0.006), 2, HB @ T(0, -0.162, -0.005), 'box')
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            stud_at(m, HB, (0.142 * S(a), -0.16 * C(a), 0.035), (S(a), -C(a), 0.15), 0.014)
        for sx in (-1, 1):
            m.add(sweep([(sx * 0.125, 0.0, 0.055), (sx * 0.205, 0.005, 0.085), (sx * 0.24, -0.01, 0.15), (sx * 0.232, -0.035, 0.215)], [0.036, 0.029, 0.018, 0.0], 6), 2, HB, 'cyl', shade=grad(0.05, 0.2, 0.6, 1))
    elif kind == 'rebozo':     # a shawl drawn over the head, crossed on the breast, falling down the back with a knotted fringe
        def open_face(a, p):
            f = max(0, C(a))
            if p.z > -0.1 and p.z < 0.1: p.y += 0.035 * f ** 2
            if p.z > 0.1: p.y += 0.012 * f
            p.x *= 1 + 0.035 * S(5 * a) * (1 if p.z < 0 else 0.2)
            return p
        hood = [(0.19, -0.18), (0.158, -0.10), (0.152, 0.0), (0.156, 0.075), (0.132, 0.138), (0.075, 0.17), (0.0, 0.178)]
        seg = 20; rings = []
        for r, z in hood:
            if r == 0: rings.append([V3((0, 0.012, z))]); continue
            rings.append([open_face(TAU * k / seg, V3((r * S(TAU * k / seg), -r * C(TAU * k / seg) * 1.08 + 0.012, z))) for k in range(seg)])
        # leave the face open: skip the front quads below the hairline
        V, F, ids = [], [], []
        for rg in rings:
            ids.append(list(range(len(V), len(V) + len(rg)))); V += rg
        for i, (a, b) in enumerate(zip(ids, ids[1:])):
            for k in range(seg):
                k2 = (k + 1) % seg; ang = TAU * (k + 0.5) / seg
                if i < 3 and math.cos(ang) > (0.62 if i else 0.3): continue
                F.append((a[k], a[k2], b[k2], b[k]) if len(b) > 1 else (a[k], a[k2], b[0]))
        m.add(mesh(V, F, lambda c: (c.x, c.y - 0.012, c.z)), 0, HB, 'cyl', shade=grad(-0.18, 0.16, 0.7, 1), sharp=60)
        edge = [rings[i][k] for i, k in [(0, 4), (1, 4), (2, 4), (3, 3)]] + [rings[3][k % seg] for k in (2, 0, 18, 17)] + [rings[i][k] for i, k in [(3, 16), (2, 16), (1, 16), (0, 16)]]
        m.add(sweep([p + V3((0, -0.006, 0)) for p in edge], 0.012, 4), 1, HB, 'box')
        drape = [[(-0.2, 0.16, -0.17), (-0.07, 0.2, -0.17), (0.07, 0.2, -0.17), (0.2, 0.16, -0.17)],
                 [(-0.19, 0.19, -0.30), (-0.07, 0.225, -0.34), (0.07, 0.225, -0.34), (0.19, 0.19, -0.30)],
                 [(-0.12, 0.2, -0.40), (-0.05, 0.23, -0.50), (0.05, 0.23, -0.50), (0.12, 0.2, -0.40)]]
        cloth = [[V3(p) for p in r] for r in drape] + [[V3(p) + V3((0, -0.016, 0)) for p in r] for r in drape[::-1]]
        m.add(strip(cloth), 0, HB, 'box', shade=lambda p, n: 0.55 if n.y < -0.3 else 1.0 - 0.25 * min(1, max(0, (-p.z - 0.17) / 0.33)), sharp=60)
        hem = [drape[1][0]] + drape[2] + [drape[1][3]]
        m.add(sweep([V3(p) for p in hem], 0.011, 4), 1, HB, 'box')
        for i in range(9):
            t = i / 8 * (len(hem) - 1); j = min(int(t), len(hem) - 2); p = V3(hem[j]).lerp(V3(hem[j + 1]), t - j)
            m.add(cone(0.011, 0.0, 0.085, 4), 1, HB @ Aim(p, (p.x * 0.3, 0.1, -1)), 'cyl', smooth=False)
        for sx in (-1, 1):   # the two ends, falling in front of the shoulders
            m.add(sweep([(sx * 0.135, -0.03, -0.14), (sx * 0.095, -0.135, -0.27), (-sx * 0.025, -0.175 - sx * 0.008, -0.36)], [0.05, 0.058, 0.03], 4, 0.3, (0, -1, 0)), 0, HB, 'box', shade=0.9)
    return m

for nm in ('stetson', 'highcrown', 'flatbrim', 'bowler', 'tophat', 'slouch', 'kepi', 'hardee', 'sombrero', 'flatcap', 'straw', 'bonnet', 'fur', 'ironhelm', 'rebozo'):
    hat(nm, nm)

# ---------------- shoulders (the left one; the game mirrors it for the right) ----------------
# +X is outward, -Y the front. The plates tilt down the arm from a raised inner lip.
SB = T(*J['shL'])
def plate(m, rx, ry, rz, mat, q=0, rim=1, seg=12, rings=(0.0, 0.42, 0.74, 1.0), rimw=0.016, flare=0.0, drop=1.45, scallop=0.0):
    """a domed shoulder plate: a cap of an ellipsoid with a raised, contrasting lip round it"""
    def pt(k, t, grow=0.0, dz=0.0):
        a = TAU * k / seg; th = t * drop
        r = S(th) * (1 + grow)
        fl = flare * max(0, t - 0.6) / 0.4
        sc = 1 + (scallop if k % 2 else -scallop) * (1 if t > 0.9 else 0)
        return (rx * r * S(a) * sc * (1 + fl), -ry * r * C(a) * sc, rz * (C(th) * (1 + grow) - 0.25) + rz * fl * 0.6 + dz)
    rows = [[(0, 0, rz * 0.75)]] + [[pt(k, t) for k in range(seg)] for t in rings[1:]]
    m.add(loft(rows, False, False, out=lambda c: (c.x / rx, c.y / ry, (c.z + rz * 0.25) / rz)), q, mat, 'cyl', shade=grad(-rz * 0.25, rz * 0.75, 0.62, 1.0))
    edge = [pt(k, 1.0) for k in range(seg)]
    out = [pt(k, 1.0, 0.07, -rimw * 0.2) for k in range(seg)]
    top = [pt(k, 0.9, 0.06, rimw * 0.45) for k in range(seg)]
    under = [pt(k, 0.93, -0.12, -rimw * 0.5) for k in range(seg)]
    m.add(loft([top, out, under], False, False, out=lambda c: (c.x, c.y, 0)), rim, mat, 'cyl', shade=1.0, sharp=55)
    inner = [under, [pt(k, 0.55, -0.16) for k in range(seg)]]
    m.add(loft(inner, False, False, out=lambda c: (-c.x, -c.y, -rz)), q, mat, 'cyl', shade=0.42)

def fringe(m, pts, dirs, length, w=0.012, q=1):
    for i, (p, d) in enumerate(zip(pts, dirs)):
        p, d = V3(p), V3(d).normalized()
        l = length * (1.0 if i % 2 else 0.82)
        m.add(sweep([p, p + d * l * 0.55, p + d * l + V3((0, 0, -l * 0.18))], [w, w * 0.85, 0.0], 3, cap=False), q, SB, 'box', shade=(lambda p0: lambda pp, n: 0.65 + 0.35 * min(1, (V3(pp) - p0).length / length))(p))

def shoulder(name, kind):
    m = model('sho_' + name, 'upperarm.L', 'shL')
    if kind == 'pads':          # stitched leather cap over a second lame, a strap and two conchos
        plate(m, 0.158, 0.155, 0.105, SB @ T(0.008, 0, 0.038) @ R('Y', 0.42), 0, 1)
        plate(m, 0.142, 0.14, 0.07, SB @ T(0.052, 0, -0.018) @ R('Y', 0.72), 0, 1, seg=10, rings=(0.0, 0.6, 1.0))
        m.add(sweep([(-0.085, 0, 0.102), (-0.01, 0, 0.125), (0.08, 0, 0.094), (0.14, 0, 0.042)], [0.028, 0.03, 0.028, 0.018], 4, 0.35), 1, SB, 'box')
        for p, d in [((-0.035, 0, 0.133), (-0.1, 0, 1)), ((0.085, 0, 0.106), (0.5, 0, 1))]: stud(m, SB @ V3(p), d, 0.022, seg=8)
    elif kind == 'fringe':      # a yoke cap with a long buckskin fringe and silver conchos
        M = SB @ T(0.004, 0, 0.04) @ R('Y', 0.42)
        plate(m, 0.15, 0.158, 0.09, M, 0, 1, scallop=0.04)
        pts, ds = [], []
        for i in range(17):
            a = -0.45 + (math.pi + 0.9) * i / 16      # round the outside, front to back
            p = (R('Y', 0.42) @ V3((0.148 * S(a), -0.156 * C(a), -0.012))) + V3((0.004, 0, 0.04))
            pts.append(p); ds.append((0.45 * S(a), -0.25 * C(a), -1))
        fringe(m, pts, ds, 0.17, 0.014)
        for a in (0.5, math.pi / 2, math.pi - 0.5):
            p = (R('Y', 0.42) @ V3((0.125 * S(a), -0.135 * C(a), 0.04))) + V3((0.004, 0, 0.04))
            stud(m, SB @ p, (S(a) * 0.6 + 0.3, -C(a) * 0.6, 0.75), 0.026, seg=8)
    elif kind == 'studded':     # three overlapping lames, each ringed with brass spikes
        for i, (dx, dz, tilt, s) in enumerate([(0.085, -0.075, 0.95, 0.94), (0.045, -0.015, 0.68, 1.0), (0.0, 0.05, 0.38, 1.02)]):
            plate(m, 0.158 * s, 0.158 * s, 0.09, SB @ T(dx, 0, dz) @ R('Y', tilt), 0, 1, seg=12, rings=(0.0, 0.55, 1.0))
        for i in range(5):
            a = 0.25 + (math.pi - 0.5) * i / 4
            p = (R('Y', 0.38) @ V3((0.13 * S(a), -0.13 * C(a), 0.045))) + V3((0.0, 0, 0.05))
            d = R('Y', 0.38) @ V3((0.6 * S(a), -0.6 * C(a), 0.8))
            m.add(cone(0.019, 0.0, 0.06 if i == 2 else 0.048, 5), 2, Aim(SB @ p, d), 'cyl', sharp=30)
            p2 = (R('Y', 0.95) @ V3((0.15 * S(a), -0.15 * C(a), -0.004))) + V3((0.085, 0, -0.075))
            stud(m, SB @ p2, R('Y', 0.95) @ V3((S(a), -C(a), 0.35)), 0.014)
    elif kind == 'pauldron':    # the great iron pauldron: a tall ridged dome, two lames, a horn, a standing collar guard
        plate(m, 0.155, 0.168, 0.085, SB @ T(0.09, 0, -0.072) @ R('Y', 0.95), 0, 2, seg=12, rings=(0.0, 0.6, 1.0))
        M = SB @ T(0.012, 0, 0.038) @ R('Y', 0.4)
        plate(m, 0.182, 0.188, 0.15, M, 0, 2, seg=14, flare=0.14)
        m.add(sweep([(-0.15, 0, 0.08), (-0.07, 0, 0.145), (0.05, 0, 0.162), (0.13, 0, 0.11), (0.17, 0, 0.03)], [0.012, 0.03, 0.032, 0.025, 0.008], 4, 0.55), 2, M, 'box', sharp=30)
        m.add(sweep([(0.085, -0.01, 0.12), (0.17, -0.015, 0.18), (0.215, -0.02, 0.255), (0.215, -0.025, 0.325)], [0.045, 0.036, 0.02, 0.0], 6), 1, M, 'cyl', shade=grad(0.1, 0.32, 0.6, 1))
        col = [(-0.085, -0.12, 0.055), (-0.1, -0.06, 0.082), (-0.108, 0.0, 0.092), (-0.1, 0.06, 0.082), (-0.085, 0.12, 0.055)]
        hi = [(x - 0.028, y, z + h) for (x, y, z), h in zip(col, (0.035, 0.07, 0.085, 0.07, 0.035))]
        m.add(strip([col, hi, [(x + 0.022, y, z - 0.012) for x, y, z in hi], [(x + 0.026, y, z) for x, y, z in col]]), 2, SB, 'box', sharp=45, shade=grad(0.05, 0.18, 0.7, 1))
        for i in range(5):
            a = 0.3 + (math.pi - 0.6) * i / 4
            stud(m, M @ V3((0.172 * S(a), -0.176 * C(a), 0.026)), R('Y', 0.4) @ V3((S(a), -C(a), 0.45)), 0.018)
    elif kind == 'epaulet':     # a cavalry officer's bullion epaulet: strap, great crescent and heavy twisted fringe
        M = SB @ T(0.0, 0, 0.088) @ R('Y', 0.3)
        out = [(-0.11, -0.04), (0.0, -0.045)] + [(0.055 + 0.085 * S(TAU * 0 + math.pi * i / 8), -0.09 * C(math.pi * i / 8)) for i in range(9)] + [(0.0, 0.045), (-0.11, 0.04)]
        m.add(slab(out, 0.034, 0.012, 'xy'), 0, M, 'box', shade=0.95)
        cres = [(0.055 + 0.092 * S(math.pi * i / 8), -0.095 * C(math.pi * i / 8), 0.012) for i in range(9)]
        m.add(sweep(cres, [0.011, 0.018, 0.022, 0.024, 0.025, 0.024, 0.022, 0.018, 0.011], 6), 2, M, 'cyl')
        m.add(lathe([(0.042, 0), (0.038, 0.018), (0.022, 0.02), (0.0, 0.036)], 10), 2, M @ T(0.052, 0, 0.012), 'cyl', emi=0.1, sharp=30)
        stud_at(m, M, (-0.085, 0, 0.018), (0, 0, 1), 0.022, seg=8)
        for i in range(13):
            a = math.pi * i / 12
            p = M @ V3((0.055 + 0.096 * S(a), -0.098 * C(a), 0.0))
            d = V3((0.3 * S(a), -0.22 * C(a), -1)).normalized(); l = 0.11 if i % 2 else 0.095
            m.add(sweep([p, p + d * l * 0.8, p + d * l], [0.011, 0.012, 0.0], 4, cap=False), 2, Matrix(), 'box', shade=(lambda z0: lambda pp, n: 0.6 + 0.4 * min(1, (z0 - pp.z) / 0.1))(p.z))
    elif kind == 'mantle':      # a hunter's pelt: a shaggy fur ruff over a hide cape, a small beast skull at the point
        M = SB @ T(-0.022, 0.004, 0.038) @ R('Y', 0.34)
        def pelt(k, r, z, n=14, sh=0.0):
            a = TAU * k / n; s = 1 + (sh if k % 2 else -sh)
            return (r * 1.0 * S(a) * s, -r * 1.12 * C(a) * s, z - (0.02 if (k % 2 and sh) else 0))
        n = 14
        m.add(loft([[(0, 0, 0.095)], [pelt(k, 0.09, 0.08) for k in range(n)], [pelt(k, 0.16, 0.032) for k in range(n)], [pelt(k, 0.202, -0.052, sh=0.085) for k in range(n)], [pelt(k, 0.11, 0.0) for k in range(n)]], False, True), 0, M, 'cyl', shade=lambda p, nn: 0.45 if nn.z < -0.2 else 0.62 + 0.38 * min(1, max(0, (p.z + 0.06) / 0.15)), sharp=42)
        m.add(loft([[pelt(k, 0.10, 0.055, sh=0.1) for k in range(n)], [pelt(k, 0.128, 0.095, sh=0.12) for k in range(n)], [pelt(k, 0.078, 0.128, sh=0.1) for k in range(n)], [(-0.02, 0, 0.12)]], True, False), 3, M, 'cyl', shade=grad(0.03, 0.13, 0.6, 1), sharp=35)
        skull = M @ T(0.155, -0.02, 0.055) @ R('Y', 0.75)
        m.add(loft([[(-0.04, -0.042, 0), (-0.04, 0.042, 0), (-0.035, 0.03, 0.045), (-0.035, -0.03, 0.045)], [(0.015, -0.048, 0), (0.015, 0.048, 0), (0.01, 0.028, 0.048), (0.01, -0.028, 0.048)], [(0.08, -0.018, -0.008), (0.08, 0.018, -0.008), (0.075, 0.012, 0.018), (0.075, -0.012, 0.018)]]), 2, skull, 'box', sharp=30)
        for sy in (-1, 1):
            m.add(sweep([(-0.015, sy * 0.035, 0.03), (-0.035, sy * 0.095, 0.055), (0.0, sy * 0.13, 0.095)], [0.017, 0.012, 0.0], 5), 2, skull, 'cyl', shade=0.85)
            stud_at(m, skull, (0.022, sy * 0.028, 0.034), (0.2, sy * 0.6, 0.8), 0.013, q=1, emi=0.0)
    return m
for nm in ('pads', 'fringe', 'studded', 'pauldron', 'epaulet', 'mantle'): shoulder(nm, nm)

# ---------------- weapons, built in a weapon frame: grip at the origin, barrel/blade along +Y, top along +Z ----------------
def hand_frame(side):
    """the weapon frame in the man's rest pose: the barrel points down the arm (so it points ahead when he aims), the
    top of the gun faces the front, and the grip sits in the middle of the fist"""
    wr, ht = J['wr' + side], J['ht' + side]
    fwd = (ht - wr).normalized()
    up = Vector((0, -1, 0)); up = (up - fwd * up.dot(fwd)).normalized()
    right = fwd.cross(up).normalized()
    # 0.62: the grip sits in the middle of the man's new, bigger fist (build_human.py curls the fingers round it),
    # a little toward the palm
    palm = Vector((-1 if side == 'L' else 1, 0, 0)); palm = (palm - fwd * palm.dot(fwd)).normalized()
    origin = wr + fwd * 0.168 + palm * 0.028
    M = Matrix(((right.x, fwd.x, up.x, origin.x), (right.y, fwd.y, up.y, origin.y), (right.z, fwd.z, up.z, origin.z), (0, 0, 0, 1)))
    return M
HR, HL = hand_frame('R'), hand_frame('L')
ALONGY = R('X', -math.pi / 2)    # a piece made along +Z, laid along +Y
def tubeY(r, y0, y1, seg=8, r2=None, caps=True):
    bm = cone(r, r2 if r2 is not None else r, y1 - y0, seg, caps)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(-math.pi / 2, 3, 'X'))
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, y0, 0)); return bm
def latheY(profile, seg=8, phase=0.0):
    """profile of (r, y) revolved round the Y axis"""
    seg = few(max(r for r, z in profile), seg)
    bm = lathe(profile, seg, cap0=True, cap1=True, phase=phase if seg == 8 else 0)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(-math.pi / 2, 3, 'X')); return bm
OCT = math.pi / 8
def side_slab(pts, th, bev=0.0): return slab(pts, th, bev, 'yz')     # outline in (y, z), seen from the side of a gun
HEROIC_W = 1.35   # WoW draws weapons a third bigger than life, so they read from across a field
def wpn(name, frame=None, bone='hand.R', anchor='wrR'):
    return model('wpn_' + name, bone, anchor), (frame or HR) @ Sc(HEROIC_W)
metal_top = lambda p, n: 0.72 + 0.28 * max(0, n.z) + 0.1 * abs(n.x)

def revolver(name, barrel=0.19, long=False):
    m, F = wpn(name)
    # the plough-handle grip, its brass cap and a concho
    m.add(sweep([(0, -0.004, 0.022), (0, -0.026, -0.022), (0, -0.05, -0.062), (0, -0.064, -0.098)], [0.02, 0.023, 0.027, 0.031], 6, 0.62, (1, 0, 0)), 1, F, 'box', shade=along(2, -0.1, 0.02, 1.0, 0.72), sharp=55)
    m.add(sweep([(0, -0.064, -0.097), (0, -0.069, -0.112)], [0.034, 0.026], 6, 0.62, (1, 0, 0)), 2, F, 'box')
    for sx in (-1, 1): stud(m, F @ V3((sx * 0.017, -0.028, -0.03)), F.to_3x3() @ V3((sx, 0, 0)), 0.014)
    # frame, fluted cylinder, octagon barrel with a sleeve and crown
    m.add(side_slab([(-0.025, 0.012), (0.032, 0.008), (0.042, 0.022), (0.10, 0.024), (0.10, 0.04), (0.012, 0.074), (-0.016, 0.07), (-0.03, 0.042)], 0.028, 0.004), 0, F, 'box', shade=metal_top, sharp=35)
    cyl = lathe([(0.02, 0.0), (0.032, 0.006), (0.032, 0.05), (0.022, 0.056)], 12, lambda a: (1, 1), lambda a, p: p * 1 if int(round(a / (TAU / 12))) % 2 == 0 else V3((p.x * 0.8, p.y * 0.8, p.z)), cap0=True, cap1=True)
    m.add(cyl, 0, F @ T(0, 0.022, 0.047) @ ALONGY, 'cyl', shade=metal_top, sharp=25)
    y1 = 0.078 + barrel
    m.add(tubeY(0.0165, 0.078, y1, 8), 0, F @ T(0, 0, 0.057), 'cyl', shade=metal_top, sharp=30)
    m.add(latheY([(0.019, y1 - 0.022), (0.022, y1 - 0.014), (0.022, y1), (0.012, y1 + 0.001)], 8, OCT), 2, F @ T(0, 0, 0.057), 'cyl', sharp=30)
    m.add(latheY([(0.022, 0.078), (0.022, 0.1), (0.018, 0.106)], 8, OCT), 2, F @ T(0, 0, 0.057), 'cyl', sharp=30)
    m.add(tubeY(0.0075, 0.07, 0.07 + barrel * 0.72, 5), 0, F @ T(0, 0, 0.033), 'cyl', shade=0.8)
    m.add(side_slab([(y1 - 0.038, 0.07), (y1 - 0.008, 0.07), (y1 - 0.01, 0.096)], 0.007), 2, F, 'box')
    m.add(side_slab([(-0.02, 0.066), (-0.006, 0.072), (-0.032, 0.103), (-0.052, 0.104), (-0.03, 0.084), (-0.034, 0.056)], 0.012), 2, F, 'box', sharp=30)
    m.add(sweep([(0, 0.036, 0.014), (0, 0.038, -0.022), (0, 0.012, -0.034), (0, -0.014, -0.024), (0, -0.022, 0.012)], 0.0048, 4, up=(1, 0, 0)), 2, F, 'box')
    m.add(sweep([(0, 0.01, 0.01), (0, 0.005, -0.008), (0, 0.014, -0.02)], [0.0055, 0.005, 0.002], 4, up=(1, 0, 0)), 2, F, 'box')
    if long:     # the Buntline: two brass bands and a long sighting rib
        for y in (0.2, 0.3): m.add(latheY([(0.0205, y), (0.0205, y + 0.018)], 8, OCT), 2, F @ T(0, 0, 0.057), 'cyl', sharp=30)
        m.add(block(0.008, barrel - 0.06, 0.012), 2, F @ T(0, 0.098 + (barrel - 0.06) / 2, 0.078), 'box')
revolver('revolver', 0.19); revolver('longiron', 0.31, True)

def longgun(name, L=0.95, stock=0.42, bayonet=False, lever=False, double=False, sawed=False, bands=2, ring=False):
    m, F = wpn(name)
    S0 = stock
    # a shaped walnut stock: thin wrist, dropping comb, deep butt; then the brass butt plate
    out = [(-0.005, 0.05), (-0.09, 0.018), (-0.15, 0.03), (-S0, 0.012), (-S0, -0.118), (-S0 * 0.72, -0.094), (-0.12, -0.04), (-0.06, -0.036), (-0.005, 0.0)]
    if sawed: out = [(-0.005, 0.05), (-0.09, 0.022), (-0.16, 0.0), (-0.21, -0.07), (-0.175, -0.122), (-0.135, -0.10), (-0.10, -0.045), (-0.005, -0.002)]
    m.add(side_slab(out, 0.05, 0.011), 1, F, 'box', shade=along(2, -0.1, 0.04, 0.68, 1.0), sharp=40)
    if not sawed:
        m.add(side_slab([(-S0 - 0.014, 0.016), (-S0 + 0.012, 0.016), (-S0 + 0.012, -0.122), (-S0 - 0.014, -0.122)], 0.056, 0.006), 2, F, 'box')
        for sx in (-1, 1): stud(m, F @ V3((sx * 0.025, -S0 * 0.62, -0.035)), F.to_3x3() @ V3((sx, 0, 0)), 0.02, 0.008)
    # receiver
    m.add(side_slab([(-0.022, -0.01), (0.085, -0.01), (0.1, 0.012), (0.1, 0.062), (0.0, 0.07), (-0.022, 0.048)], 0.044, 0.006), 2 if lever else 0, F, 'box', shade=metal_top, sharp=35)
    if double:
        for x in (-0.0165, 0.0165):
            m.add(tubeY(0.0165, 0.09, L, 8, caps=False), 0, F @ T(x, 0, 0.05), 'cyl', shade=metal_top, sharp=55)
            m.add(latheY([(0.0185, L - 0.02), (0.022 if sawed else 0.02, L), (0.012, L + 0.002)], 8, OCT), 2 if sawed else 0, F @ T(x, 0, 0.05), 'cyl', sharp=30)
        m.add(block(0.014, L - 0.11, 0.012), 0, F @ T(0, 0.1 + (L - 0.11) / 2, 0.066), 'box')
        m.add(side_slab([(0.1, 0.034), (L * 0.62, 0.034), (L * 0.6, 0.0), (0.12, -0.012)], 0.052, 0.012), 1, F, 'box', shade=0.9)
        for x in (-0.016, 0.016): m.add(side_slab([(0.0, 0.065), (0.014, 0.07), (-0.012, 0.11), (-0.034, 0.112), (-0.014, 0.088), (-0.018, 0.062)], 0.01), 2, F @ T(x, 0, 0), 'box', sharp=30)
    else:
        m.add(tubeY(0.0155, 0.09, L, 8, caps=False), 0, F @ T(0, 0, 0.055), 'cyl', shade=metal_top, sharp=30)
        m.add(latheY([(0.018, L - 0.025), (0.021, L - 0.014), (0.021, L), (0.01, L + 0.002)], 8, OCT), 0, F @ T(0, 0, 0.055), 'cyl', sharp=30)
        fe = L * (0.52 if (lever or ring) else 0.8)
        m.add(side_slab([(0.1, 0.046), (fe, 0.048), (fe, 0.022), (fe * 0.7, 0.008), (0.14, -0.012), (0.1, -0.006)], 0.046, 0.01), 1, F, 'box', shade=0.9, sharp=40)
        if lever or ring: m.add(tubeY(0.011, fe, L * 0.93, 6), 0, F @ T(0, 0, 0.03), 'cyl', shade=0.8)
        m.add(side_slab([(-0.005, 0.064), (0.012, 0.07), (-0.014, 0.108), (-0.036, 0.11), (-0.016, 0.088), (-0.022, 0.06)], 0.012), 2, F, 'box', sharp=30)
        m.add(side_slab([(0.16, 0.07), (0.19, 0.07), (0.185, 0.092), (0.165, 0.092)], 0.018), 0, F, 'box')
    m.add(side_slab([(L - 0.045, 0.068), (L - 0.012, 0.068), (L - 0.014, 0.094)], 0.008), 2, F, 'box')
    for i in range(bands):
        y = L * (0.5 + 0.26 * i) if bands < 3 else L * (0.34 + 0.22 * i)
        m.add(block(0.056, 0.022, 0.07, 0.3), 2, F @ T(0, y, 0.037), 'box')
    # trigger and guard, or the great lever loop
    if lever:
        m.add(sweep([(0, 0.06, -0.008), (0, 0.035, -0.05), (0, -0.03, -0.085), (0, -0.095, -0.098), (0, -0.115, -0.066), (0, -0.075, -0.042), (0, -0.01, -0.035)], 0.0075, 5, up=(1, 0, 0)), 2, F, 'box')
    else:
        m.add(sweep([(0, 0.06, -0.008), (0, 0.045, -0.048), (0, 0.005, -0.056), (0, -0.04, -0.042), (0, -0.05, -0.022)], 0.0055, 4, up=(1, 0, 0)), 2, F, 'box')
    m.add(sweep([(0, 0.018, -0.008), (0, 0.012, -0.028), (0, 0.022, -0.04)], [0.0065, 0.0055, 0.002], 4, up=(1, 0, 0)), 2, F, 'box')
    if ring: m.add(sweep([(0.03 + 0.022 * C(TAU * i / 8) * 0.3, -0.005 + 0.024 * S(TAU * i / 8), 0.022 + 0.024 * C(TAU * i / 8)) for i in range(9)], 0.0042, 4, up=(1, 0, 0), cap=False), 2, F, 'box')
    if bayonet:
        m.add(latheY([(0.023, L - 0.07), (0.023, L - 0.035)], 8, OCT), 2, F @ T(0, 0, 0.05), 'cyl', sharp=30)
        m.add(loft([[(0.014, L - 0.05, 0.022), (0, L - 0.05, 0.034), (-0.014, L - 0.05, 0.022), (0, L - 0.05, 0.01)], [(0.02, L + 0.06, 0.02), (0, L + 0.06, 0.034), (-0.02, L + 0.06, 0.02), (0, L + 0.06, 0.006)], [(0, L + 0.34, 0.024)]]), 0, F, 'box', smooth=False, shade=along(1, L, L + 0.34, 0.8, 1.0))
longgun('rifle', L=0.93, bayonet=True, bands=3); longgun('carbine', L=0.68, bands=1, ring=True); longgun('repeater', L=0.8, lever=True, bands=1)
longgun('shotgun', L=0.8, double=True, bands=1); longgun('coachgun', L=0.46, stock=0.34, double=True, sawed=True, bands=0)

def edge_blade(m, F, q, stations, th):
    """a blade with a spine and a ground edge: stations of (y, z_edge, z_spine); ends in a point"""
    rows = []
    for i, (y, lo, hi) in enumerate(stations):
        if hi - lo < 1e-3: rows.append([(0, y, hi)]); continue
        mid = lo + (hi - lo) * 0.45
        rows.append([(0, y, hi + 0.002), (th / 2, y, mid + (hi - mid) * 0.55), (th * 0.36, y, mid), (0, y, lo), (-th * 0.36, y, mid), (-th / 2, y, mid + (hi - mid) * 0.55)])
    m.add(loft(rows), q, F, 'box', shade=lambda p, n: 1.0 if n.z < -0.25 else 0.78 + 0.2 * abs(n.x), sharp=18)

def grip(m, F, y0, y1, r, q=1):
    n = 6
    rad = [r * (1.12 if i % 2 else 0.9) for i in range(n + 1)]
    m.add(sweep([(0, y0 + (y1 - y0) * i / n, 0) for i in range(n + 1)], rad, 8, 0.8, (0, 0, 1), phase=OCT), q, F, 'cyl', shade=0.9, sharp=25)

def blade(name, kind):
    m, F = wpn(name)
    if kind == 'bowie':
        grip(m, F, -0.085, 0.035, 0.019)
        m.add(latheY([(0.016, -0.12), (0.03, -0.108), (0.024, -0.085)], 8, OCT), 2, F, 'cyl', sharp=30)
        m.add(sweep([(0, 0.075, 0.075), (0, 0.048, 0.055), (0, 0.045, 0.0), (0, 0.048, -0.055), (0, 0.022, -0.075)], [0.008, 0.013, 0.018, 0.013, 0.008], 6, up=(1, 0, 0)), 2, F, 'box')
        edge_blade(m, F, 0, [(0.055, -0.038, 0.036), (0.14, -0.034, 0.036), (0.26, -0.052, 0.036), (0.33, -0.042, 0.022), (0.375, -0.012, 0.028), (0.415, 0.038, 0.038)], 0.022)
        m.add(block(0.026, 0.19, 0.012), 2, F @ T(0, 0.16, 0.038), 'box')
        for sx in (-1, 1): stud(m, F @ V3((sx * 0.017, -0.025, 0)), F.to_3x3() @ V3((sx, 0, 0)), 0.01)
    elif kind == 'tomahawk':
        m.add(sweep([(0, -0.11, -0.012), (0, -0.05, 0.0), (0, 0.12, 0.004), (0, 0.27, -0.002), (0, 0.40, 0.006)], [0.022, 0.018, 0.016, 0.019, 0.017], 7, 1.2), 1, F, 'cyl', shade=along(1, -0.1, 0.4, 0.7, 1.0))
        grip(m, F, -0.075, 0.05, 0.022, q=3)
        head = [(0.285, 0.024), (0.30, -0.035), (0.235, -0.085), (0.228, -0.14), (0.29, -0.162), (0.37, -0.155), (0.425, -0.12), (0.385, -0.085), (0.375, -0.035), (0.385, 0.024)]
        m.add(slab(head, 0.032, 0.016, 'yz'), 0, F, 'box', shade=lambda p, n: 1.0 if p.z < -0.11 else 0.75, sharp=25)
        m.add(cone(0.024, 0.0, 0.105, 5), 0, F @ T(0, 0.335, 0.018), 'cyl', sharp=30)
        m.add(block(0.045, 0.11, 0.05, 0.3), 2, F @ T(0, 0.335, 0.0), 'box')
        for i, (dy, l) in enumerate([(-0.02, 0.14), (0.02, 0.11)]):
            feather(m, (0.022, 0.28 + dy, -0.02), (0.25, -0.35 + i * 0.3, -1), l, 0.022, q=3, curl=0.12, mat=F, side=(0, 1, 0))
        for sx in (-1, 1): stud(m, F @ V3((sx * 0.024, 0.335, 0.0)), F.to_3x3() @ V3((sx, 0, 0)), 0.018)
    elif kind == 'saber':
        grip(m, F, -0.085, 0.04, 0.018)
        m.add(ball(0.028, 8, 4, (1, 1.2, 1)), 2, F @ T(0, -0.11, -0.006), 'cyl')
        m.add(sweep([(0, -0.115, -0.022), (0, -0.075, -0.082), (0, 0.0, -0.095), (0, 0.055, -0.065), (0, 0.062, -0.01), (0, 0.062, 0.045), (0, 0.085, 0.072)], [0.009, 0.011, 0.014, 0.018, 0.022, 0.012, 0.007], 6, 1.6, (1, 0, 0)), 2, F, 'box')
        st = []
        for i in range(9):
            t = i / 8; y = 0.065 + 0.78 * t; bow = 0.11 * t * t
            w = 0.028 * (1 - 0.15 * t)
            if i == 7: st.append((y, bow - w * 0.8, bow + w * 1.15))
            elif i == 8: st.append((y, bow + 0.02, bow + 0.02))
            else: st.append((y, bow - w, bow + w * 0.8))
        edge_blade(m, F, 0, st, 0.018)
        m.add(sweep([(0, 0.0, -0.095), (0.012, -0.02, -0.14), (0.016, -0.03, -0.175)], [0.005, 0.008, 0.0], 4), 2, F, 'box')
for nm in ('bowie', 'tomahawk', 'saber'): blade(nm, nm)

def lamp(name, censer=False):
    m, F = wpn(name)
    # 0.62 the lantern hangs right side up just below the fist, from a wire bail the fist closes round
    m.add(tubeY(0.011, -0.045, 0.045, 6), 2, F @ R('Z', math.pi / 2), 'cyl')                     # the bail's grip in the fist
    base = F @ T(0, 0.33, 0) @ R('X', math.pi / 2)      # +Z of 'base' points back up to the fist
    if censer:
        for k in range(3):     # three chains down to the lid
            a = TAU * k / 3; end = base @ V3((0.062 * S(a), 0.062 * C(a), 0.11))
            top = F @ V3((0, 0.012, 0))
            pts = [top.lerp(end, i / 6) for i in range(7)]
            m.add(sweep(pts, [0.006 if i % 2 == 0 else 0.0105 for i in range(7)], 4), 2, Matrix(), 'box', smooth=False)
        m.add(lathe([(0.0, -0.015), (0.035, -0.012), (0.022, 0.012), (0.07, 0.04), (0.088, 0.078), (0.08, 0.095)], 8), 2, base, 'cyl', shade=grad(0, 0.095, 0.6, 1), sharp=40)
        m.add(lathe([(0.072, 0.09), (0.066, 0.122)], 8), 3, base, 'cyl', emi=1.3)                  # the coals
        for k in range(5):
            a = TAU * k / 5; m.add(block(0.012, 0.01, 0.042), 2, base @ R('Z', a) @ T(0, 0.072, 0.108), 'box')
        m.add(lathe([(0.082, 0.118), (0.075, 0.14), (0.045, 0.17), (0.016, 0.182), (0.014, 0.205), (0.0, 0.215)], 8), 2, base, 'cyl', sharp=35)
        for p, r in [((0.02, 0.36, -0.01), 0.022), ((-0.03, 0.29, 0.085), 0.016)]:
            m.add(gem(r, r * 2.2, 4), 3, Aim(F @ V3(p), (0.2, -0.2, 1)), 'cyl', emi=0.9, shade=0.8)
    else:
        for sx in (-1, 1): m.add(sweep([(sx * 0.036, 0.002, 0), (sx * 0.085, 0.085, 0), (sx * 0.075, 0.135, 0)], 0.0055, 4), 2, F, 'box')
        m.add(lathe([(0.0, -0.028), (0.074, -0.024), (0.08, 0.008), (0.062, 0.022), (0.062, 0.034)], 8), 2, base, 'cyl', shade=grad(-0.03, 0.03, 0.65, 1), sharp=35)
        m.add(lathe([(0.048, 0.034), (0.064, 0.085), (0.048, 0.152)], 8), 3, base, 'cyl', emi=1.4, shade=1.0)   # the glass
        for k in range(4):
            a = TAU * k / 4 + 0.4; m.add(sweep([(0.064 * S(a), 0.064 * C(a), 0.03), (0.078 * S(a), 0.078 * C(a), 0.088), (0.06 * S(a), 0.06 * C(a), 0.158)], 0.0065, 4), 2, base, 'box')
        m.add(lathe([(0.064, 0.15), (0.082, 0.162), (0.046, 0.192), (0.03, 0.198), (0.038, 0.222), (0.014, 0.238), (0.0, 0.238)], 8), 2, base, 'cyl', shade=grad(0.15, 0.24, 0.75, 1), sharp=30)
        m.add(sweep([(0.028 * C(TAU * i / 8), 0, 0.254 + 0.024 * S(TAU * i / 8)) for i in range(9)], 0.0055, 4, up=(0, 1, 0), cap=False), 2, base, 'box')
        stud(m, base @ V3((0, -0.08, -0.008)), base.to_3x3() @ V3((0, -1, 0)), 0.016)
lamp('lantern'); lamp('censer', True)

def shaft(m, F, y0, y1, r, q=1, seg=7, gnarl=0.006, n=9):
    pts = [(gnarl * S(i * 2.3), y0 + (y1 - y0) * i / n, gnarl * C(i * 1.7)) for i in range(n + 1)]
    m.add(sweep(pts, [r * (1.0 + 0.16 * (i % 2)) for i in range(n + 1)], seg), q, F, 'cyl', shade=along(1, y1, y0, 0.66, 1.0))

def staff(name, kind):
    m, F = wpn(name)
    if kind == 'raven':        # a gnarled crook of blackthorn: a carved raven, spread wings, hanging bones and feathers
        shaft(m, F, -1.04, 0.44, 0.022, gnarl=0.012, n=11)
        m.add(latheY([(0.012, 0.44), (0.03, 0.46), (0.0, 0.53)], 6), 2, F, 'cyl')
        m.add(sweep([(0, -0.98, 0), (0, -1.08, 0.0), (0, -1.16, 0.012), (0, -1.2, 0.028)], [0.03, 0.06, 0.05, 0.028], 8), 0, F, 'cyl', shade=along(1, -0.98, -1.2, 0.7, 1.0))
        m.add(ball(0.048, 8, 5, (0.95, 1.05, 1.0)), 0, F @ T(0, -1.215, 0.045), 'cyl')
        m.add(loft([[(0.028, -1.24, 0.06), (-0.028, -1.24, 0.06), (0, -1.24, 0.022)], [(0.016, -1.31, 0.05), (-0.016, -1.31, 0.05), (0, -1.30, 0.028)], [(0, -1.355, 0.012)]]), 2, F, 'box', sharp=30)
        for sx in (-1, 1):
            stud(m, F @ V3((sx * 0.042, -1.228, 0.058)), F.to_3x3() @ V3((sx, -0.3, 0.3)), 0.014, q=3, emi=1.2)
            for i, (dy, l) in enumerate([(-0.55, 0.30), (-0.2, 0.27), (0.15, 0.22)]):
                feather(m, (sx * 0.035, -1.085 + i * 0.03, 0.0), (sx * 0.85, dy, -0.12 + i * 0.05), l, 0.033, q=0, curl=sx * 0.14, mat=F, side=(0, 1, 0))
        m.add(latheY([(0.028, -0.985), (0.036, -0.955), (0.026, -0.93)], 8), 2, F, 'cyl')
        for i, (x, z, l) in enumerate([(0.028, -0.03, 0.2), (-0.026, -0.028, 0.15), (0.0, -0.035, 0.25)]):
            y = -0.95 + i * 0.012
            m.add(sweep([(x * 0.5, y, -0.015), (x, y + 0.04, z), (x * 1.4, y + l * 0.55, z - 0.02)], 0.004, 3), 1, F, 'box')
            feather(m, (x * 1.4, y + l * 0.55, z - 0.02), (x, 1, -0.15), 0.12, 0.022, q=3, curl=0.05, mat=F, emi=0.2)
        bone(m, (0.05, -0.93, -0.03), (0.07, -0.82, -0.045), 0.009, mat=F)
    elif kind == 'galv':       # a galvanic rod: brass pommel, leather grip, a true copper coil, prongs round a spark crystal
        m.add(tubeY(0.018, -0.25, 0.5, 8), 1, F, 'cyl', shade=0.9)
        grip(m, F, -0.075, 0.085, 0.025)
        n, turns = 30, 5
        helix = [(0.04 * S(TAU * turns * i / n), 0.24 + 0.22 * i / n, 0.04 * C(TAU * turns * i / n)) for i in range(n + 1)]
        m.add(sweep(helix, 0.0105, 4, up=(0, 1, 0)), 2, F, 'box', shade=1.0, sharp=60)
        for y in (0.21, 0.47): m.add(latheY([(0.028, y), (0.05, y + 0.008), (0.05, y + 0.022), (0.028, y + 0.03)], 8), 2, F, 'cyl', sharp=30)
        m.add(latheY([(0.012, -0.29), (0.036, -0.275), (0.024, -0.24)], 8), 2, F, 'cyl', sharp=30)
        for k in range(3):
            a = TAU * k / 3
            m.add(sweep([(0.03 * S(a), 0.5, 0.03 * C(a)), (0.085 * S(a), 0.56, 0.085 * C(a)), (0.045 * S(a), 0.65, 0.045 * C(a))], [0.012, 0.01, 0.0], 5), 2, F, 'box')
        m.add(loft([[(0, 0.515, 0)], [(0.04 * S(TAU * k / 6), 0.55, 0.04 * C(TAU * k / 6)) for k in range(6)], [(0.03 * S(TAU * k / 6), 0.595, 0.03 * C(TAU * k / 6)) for k in range(6)], [(0, 0.635, 0)]]), 3, F, 'cyl', emi=1.7, smooth=False)
        m.add(ball(0.028, 8, 4), 2, F @ T(0, 0.17, 0.038), 'cyl')
        m.add(gem(0.017, 0.012, 8), 3, F @ T(0, 0.17, 0.063), 'cyl', emi=1.0)
    elif kind == 'leyden':     # a Leyden jar held high on its own shaft: foil jar, brass caps, spark gap and ball
        shaft(m, F, -1.04, 0.45, 0.021, gnarl=0.0, n=6)
        grip(m, F, -0.08, 0.09, 0.027)
        m.add(latheY([(0.012, 0.45), (0.032, 0.47), (0.0, 0.53)], 8), 2, F, 'cyl', sharp=30)
        m.add(latheY([(0.028, -1.0), (0.052, -1.04), (0.078, -1.055), (0.078, -1.085)], 8), 2, F, 'cyl', sharp=35)
        m.add(latheY([(0.07, -1.085), (0.076, -1.19), (0.064, -1.23)], 8), 3, F, 'cyl', emi=1.2, shade=0.95)
        m.add(latheY([(0.079, -1.11), (0.081, -1.14)], 8), 2, F, 'cyl')
        m.add(latheY([(0.07, -1.228), (0.07, -1.252), (0.02, -1.268)], 8), 2, F, 'cyl', sharp=35)
        for k in range(3):
            a = TAU * k / 3 + 0.5; m.add(sweep([(0.078 * S(a), -1.07, 0.078 * C(a)), (0.086 * S(a), -1.155, 0.086 * C(a)), (0.072 * S(a), -1.24, 0.072 * C(a))], 0.008, 4), 2, F, 'box')
        m.add(tubeY(0.009, -1.34, -1.26, 6), 2, F, 'cyl')
        m.add(ball(0.03, 8, 5), 2, F @ T(0, -1.355, 0), 'cyl')
        for sx in (-1, 1):
            m.add(sweep([(sx * 0.02, -1.26, 0), (sx * 0.12, -1.29, 0), (sx * 0.085, -1.365, 0)], [0.008, 0.007, 0.005], 4), 2, F, 'box')
            stud(m, F @ V3((sx * 0.085, -1.365, 0)), F.to_3x3() @ V3((-sx, 0, 0)), 0.014, 0.022, q=3, emi=1.8)
        m.add(sweep([(0, -0.99, 0.03), (0.055, -0.75, 0.0), (-0.035, -0.5, -0.02), (0.024, -0.2, 0.012), (0.0, -0.09, 0.03)], 0.0065, 4), 2, F, 'box')
staff('ravenstaff', 'raven'); staff('galvrod', 'galv'); staff('leydenstaff', 'leyden')

def fetish(name):
    m, F = wpn(name)     # a stitched sack doll held by the legs: button eyes aglow, twine, black pins with glass heads
    m.add(lathe([(0.02, -0.01), (0.052, 0.025), (0.043, 0.075), (0.052, 0.11), (0.018, 0.13)], 8, lambda a: (1.0, 0.75)), 0, F @ T(0, 0.02, 0.0), 'cyl', shade=grad(0, 0.13, 0.65, 1), sharp=40)
    m.add(ball(0.058, 8, 5, (1.0, 0.82, 0.95)), 0, F @ T(0, 0.02, 0.18), 'cyl')
    m.add(lathe([(0.025, 0.12), (0.031, 0.128), (0.025, 0.137)], 8), 1, F @ T(0, 0.02, 0), 'cyl')
    for sx, r in ((-1, 0.019), (1, 0.014)): stud(m, F @ V3((sx * 0.022, -0.026, 0.19)), F.to_3x3() @ V3((sx * 0.2, -1, 0)), r, 0.01, q=3, emi=1.1, seg=8)
    for k in range(3): m.add(block(0.004, 0.004, 0.022), 1, F @ T(-0.018 + k * 0.018, -0.03, 0.16) @ R('Y', 0.5), 'box')
    for sx in (-1, 1):
        m.add(sweep([(sx * 0.035, 0.02, 0.105), (sx * 0.09, 0.015, 0.09), (sx * 0.115, 0.0, 0.05)], [0.02, 0.017, 0.022], 5, 0.7), 0, F, 'box', shade=0.9)
        m.add(sweep([(sx * 0.018, 0.02, 0.005), (sx * 0.032, 0.02, -0.055), (sx * 0.038, 0.015, -0.105)], [0.022, 0.018, 0.025], 5, 0.7), 0, F, 'box', shade=0.82)
    for i, a in enumerate((-0.8, 0.0, 0.7)): m.add(cone(0.008, 0.0, 0.055, 4), 1, F @ T(a * 0.025, 0.02, 0.228) @ R('Y', a), 'cyl', smooth=False)
    for p, d in [((0.02, -0.01, 0.06), (0.7, -0.6, 0.4)), ((-0.03, 0.0, 0.2), (-0.9, -0.3, 0.6))]:
        d = V3(d).normalized(); e = V3(p) + d * 0.09
        m.add(sweep([p, e], 0.004, 3), 2, F, 'box')
        m.add(ico(0.014, 1), 3, F @ T(*e), 'cyl', emi=0.7)
fetish('hexdoll')

def gauntlet(name):
    m, F = wpn(name)     # a riveted brass-and-leather fist: coil rings on the cuff, two horned electrodes, a spark core
    m.add(latheY([(0.052, -0.155), (0.074, -0.14), (0.058, -0.075)], 8), 2, F, 'cyl', sharp=35)
    m.add(lathe([(0.066, -0.08), (0.084, -0.02), (0.08, 0.045), (0.062, 0.085), (0.0, 0.092)], 8, lambda a: (0.92, 1.0)), 0, F @ ALONGY, 'cyl', shade=grad(-0.08, 0.09, 0.72, 1), sharp=45)
    for i in range(3): m.add(latheY([(0.066, -0.142 + i * 0.026), (0.08, -0.134 + i * 0.026), (0.066, -0.126 + i * 0.026)], 8), 2 if i != 1 else 0, F, 'cyl')
    m.add(block(0.105, 0.11, 0.035, 0.3), 2, F @ T(0, 0.0, 0.075), 'box')
    for i in range(3): m.add(cone(0.018, 0.0, 0.05, 5), 2, F @ Aim((-0.042 + 0.042 * i, 0.07, 0.072), (0, 0.8, 0.6)), 'cyl', sharp=30)
    for sx in (-1, 1):
        m.add(sweep([(sx * 0.038, -0.04, 0.085), (sx * 0.055, 0.0, 0.155), (sx * 0.03, 0.055, 0.175)], [0.014, 0.011, 0.006], 5), 2, F, 'box')
        m.add(ball(0.017, 6, 4), 3, F @ T(sx * 0.03, 0.055, 0.175), 'cyl', emi=1.7)
        stud(m, F @ V3((sx * 0.077, 0.02, 0.0)), F.to_3x3() @ V3((sx, 0, 0)), 0.02, q=2)
    m.add(ball(0.03, 8, 4), 3, F @ T(0, -0.012, 0.102), 'cyl', emi=1.5)
    m.add(sweep([(-0.075, -0.12, 0.02), (-0.1, -0.06, 0.06), (-0.06, -0.03, 0.09)], 0.011, 4), 1, F, 'box')
gauntlet('teslagauntlet')

# ---------------- off hand (left fist), shields on the left forearm ----------------
def off(name, bone='hand.L', anchor='wrL'): return model('off_' + name, bone, anchor), HL @ Sc(1.25)
m, F = off('shield', 'forearm.L', 'elL')     # an iron-bound buckler: planked face, heavy rim, rivets, a star boss and spike
SF = T(*((J['elL'] + J['wrL']) / 2 + Vector((0.075, -0.01, 0)))) @ R('Y', math.pi / 2)
m.add(lathe([(0.0, -0.012), (0.25, -0.012), (0.255, 0.008), (0.14, 0.038), (0.0, 0.048)], 16), 0, SF, 'box', shade=lambda p, n: 0.72 + 0.28 * min(1, math.hypot(p.x, p.y) / 0.25) if int((p.x + 1) / 0.085) % 2 else 0.9, sharp=45)
m.add(lathe([(0.238, 0.004), (0.252, 0.038), (0.285, 0.032), (0.285, -0.008), (0.246, -0.016)], 16), 2, SF, 'cyl', sharp=40)
star = [((0.15 if i % 2 == 0 else 0.066) * S(TAU * i / 10), (0.15 if i % 2 == 0 else 0.066) * C(TAU * i / 10)) for i in range(10)]
m.add(slab([(-b, a) for a, b in star], 0.02, 0.012, 'xy'), 1, SF @ T(0, 0, 0.04), 'box', sharp=30)
m.add(lathe([(0.072, 0.045), (0.06, 0.075), (0.022, 0.095), (0.0, 0.15)], 8), 2, SF, 'cyl', sharp=30)
for k in range(10):
    a = TAU * (k + 0.5) / 10; stud(m, SF @ V3((0.262 * S(a), 0.262 * C(a), 0.035)), SF.to_3x3() @ V3((0, 0, 1)), 0.019)

m, F = off('riot', 'forearm.L', 'elL')       # a tall boiler-plate pavise: curved iron, riveted frame, a lamp-lit slit, a skull
c = (J['elL'] + J['wrL']) / 2 + Vector((0.09, -0.03, -0.05))
RT = T(*c)
def curve_x(y): return 0.03 - 1.1 * y * y
zs = [(-0.36, 0.14), (-0.29, 0.205), (0.0, 0.215), (0.28, 0.21), (0.36, 0.12)]
front = [[(curve_x(w * f) + 0.012, w * f, z) for f in (-1, -0.5, 0, 0.5, 1)] for z, w in zs]
back = [[(x - 0.024, y, z) for x, y, z in r] for r in front]
m.add(strip(front + back[::-1]), 0, RT, 'box', shade=lambda p, n: 0.6 if n.x < -0.5 else 0.68 + 0.32 * min(1, max(0, (p.z + 0.36) / 0.72)), sharp=40)
edge = [r[0] for r in front] + front[-1][1:] + [r[-1] for r in front[::-1]][1:] + front[0][::-1][1:]
m.add(sweep([V3(p) + V3((-0.008, 0, 0)) for p in edge], 0.022, 5, cap=False), 2, RT, 'box', sharp=40)
for z in (-0.19, 0.11):
    bar = [(curve_x(y) + 0.022, y, z) for y in (-0.2, -0.1, 0, 0.1, 0.2)]
    m.add(sweep(bar, 0.024, 4, 1.0, (0, 0, 1), phase=math.pi / 4), 2, RT, 'box', sharp=30)
    for y in (-0.165, -0.085, 0.085, 0.165): stud(m, RT @ V3((curve_x(y) + 0.04, y, z)), (1, y * 2, 0), 0.018)
m.add(block(0.02, 0.17, 0.062, 0.3), 2, RT @ T(0.05, 0, 0.215), 'box')
m.add(block(0.012, 0.135, 0.028, 0.3), 3, RT @ T(0.062, 0, 0.215), 'box', emi=0.5)
sk = RT @ T(0.05, 0, -0.04) @ R('Z', math.pi / 2)
m.add(loft([[(-0.05, 0, 0.035), (-0.03, 0, 0.07), (0.03, 0, 0.07), (0.05, 0, 0.035), (0.025, 0, -0.01), (0.014, 0, -0.065), (-0.014, 0, -0.065), (-0.025, 0, -0.01)],
            [(-0.032, -0.03, 0.033), (-0.02, -0.03, 0.052), (0.02, -0.03, 0.052), (0.032, -0.03, 0.033), (0.015, -0.028, 0.0), (0.008, -0.026, -0.05), (-0.008, -0.026, -0.05), (-0.015, -0.028, 0.0)]], True, True), 2, sk, 'box', sharp=30)
for sx in (-1, 1):
    m.add(sweep([(sx * 0.035, -0.012, 0.055), (sx * 0.10, -0.012, 0.075), (sx * 0.14, -0.012, 0.145)], [0.02, 0.014, 0.0], 5), 2, sk, 'cyl')
    stud(m, sk @ V3((sx * 0.02, -0.031, 0.026)), sk.to_3x3() @ V3((0, -1, 0)), 0.012, 0.004, q=1)

m, F = off('bible')       # a fat clasped bible: raised spine ribs, brass corners and a cross
B = F @ T(0, 0.025, 0.0)
m.add(block(0.052, 0.15, 0.20, 0.08), 3, B @ T(0.0, 0.006, 0), 'box', shade=0.9)     # the pages
for sx in (-1, 1): m.add(block(0.013, 0.172, 0.222, 0.2), 0, B @ T(sx * 0.031, 0, 0), 'box')
m.add(sweep([(0, -0.085, -0.108), (0, -0.085, 0.108)], 0.036, 8, 0.6, (0, 1, 0), phase=OCT), 0, B, 'box', sharp=30)
for z in (-0.07, 0.0, 0.07): m.add(tubeY(0.009, -0.115, -0.095, 6), 2, B @ T(0, 0, z), 'box')
for sx in (-1, 1):
    m.add(block(0.01, 0.022, 0.11, 0.2), 2, B @ T(sx * 0.04, 0.006, 0.012), 'box', emi=0.08)
    m.add(block(0.01, 0.075, 0.022, 0.2), 2, B @ T(sx * 0.0405, 0.006, 0.034), 'box', emi=0.08)
    for y in (-0.064, 0.064):
        for z in (-0.088, 0.088): stud(m, B @ V3((sx * 0.037, y, z)), B.to_3x3() @ V3((sx, 0, 0)), 0.022, 0.009, seg=4)
m.add(block(0.078, 0.018, 0.034, 0.2), 2, B @ T(0, 0.089, 0.0), 'box')
m.add(slab([(-0.008, 0), (0.008, 0), (0.01, -0.065), (0, -0.052), (-0.01, -0.065)], 0.004, 0, 'yz'), 1, B @ T(0.012, 0.035, -0.106), 'box')

m, F = off('flask')        # a dented hip flask: brass bands, a stopper on a chain, a skull concho
B = F @ T(0, 0.042, 0.0)
m.add(lathe([(0.04, -0.092), (0.07, -0.075), (0.074, 0.03), (0.062, 0.062), (0.02, 0.078)], 10, lambda a: (1.0, 0.42), cap0=True, cap1=True), 0, B, 'cyl', shade=grad(-0.09, 0.08, 0.66, 1), sharp=40)
for z in (-0.064, 0.022): m.add(lathe([(0.075, z), (0.079, z + 0.009), (0.075, z + 0.018)], 10, lambda a: (1.0, 0.46)), 2, B, 'cyl')
m.add(lathe([(0.019, 0.076), (0.017, 0.098), (0.027, 0.103), (0.027, 0.128), (0.012, 0.138)], 8, cap1=True), 2, B, 'cyl', sharp=30)
m.add(sweep([(0.022, 0, 0.11), (0.062, 0, 0.098), (0.064, 0, 0.055)], 0.004, 3), 2, B, 'box')
for sy in (-1, 1):
    stud(m, B @ V3((0, sy * 0.033, -0.02)), B.to_3x3() @ V3((0, sy, 0)), 0.026, 0.012, seg=8)

m, F = off('spyglass')     # a three-draw brass glass with a leather barrel and a lens
m.add(latheY([(0.017, -0.085), (0.026, -0.078), (0.022, -0.06), (0.022, 0.035), (0.028, 0.04), (0.028, 0.052), (0.027, 0.055), (0.027, 0.13), (0.033, 0.136), (0.033, 0.148)], 8), 2, F, 'cyl', shade=1.0, sharp=30)
m.add(latheY([(0.035, 0.148), (0.038, 0.28)], 8), 0, F, 'cyl', shade=0.95)
for y in (0.165, 0.255): m.add(latheY([(0.04, y), (0.043, y + 0.008), (0.04, y + 0.016)], 8), 1, F, 'cyl')
m.add(latheY([(0.038, 0.275), (0.05, 0.29), (0.05, 0.318), (0.042, 0.322)], 8), 2, F, 'cyl', sharp=30)
m.add(latheY([(0.04, 0.314), (0.02, 0.326), (0.0, 0.329)], 8), 3, F, 'cyl', emi=0.35)

m, F = off('cards')        # a fanned dead man's hand
for i in range(5):
    a = -0.52 + 0.26 * i
    C0 = F @ T(0.004 * i - 0.008, 0.02, -0.02) @ R('X', a)
    card = [(-0.03, 0.0), (0.03, 0.0), (0.037, 0.008), (0.037, 0.122), (0.03, 0.13), (-0.03, 0.13), (-0.037, 0.122), (-0.037, 0.008)]
    m.add(slab(card, 0.0036, 0, 'yz'), 3, C0, 'box', smooth=False, shade=1.0 - 0.04 * (4 - i))
    for sx in (-1, 1):
        x = sx * 0.0024
        m.add(mesh([(x, -0.024, 0.104), (x, -0.016, 0.116), (x, -0.008, 0.104), (x, -0.016, 0.092)], [(0, 1, 2, 3) if sx < 0 else (3, 2, 1, 0)]), 1 if i % 2 else 0, C0, 'box', smooth=False)
        if i == 4: m.add(mesh([(x, -0.018, 0.062), (x, 0.0, 0.095), (x, 0.018, 0.062), (x, 0.0, 0.035)], [(0, 1, 2, 3) if sx < 0 else (3, 2, 1, 0)]), 1, C0, 'box', smooth=False)

m, F = off('pistol', 'hand.L', 'wrL')
src = MODELS['wpn_revolver']
for (x, y, z), (nx, ny, nz), uv, c, e in zip(src.V, src.N, src.UV, src.CO, src.E):
    m.V.append((-x, y, z)); m.N.append((-nx, ny, nz)); m.UV.append(uv); m.CO.append(c); m.E.append(e)
m.F = [f[::-1] for f in src.F]

# ---------------- belt, boots and jewellery ----------------
m = model('belt_holster', 'thigh.R', 'hips')     # a slung Buscadero holster: tooled pouch, flared mouth, iron in it, cartridges
hp = Vector((-0.235, 0.0, 1.02))
H = T(*hp) @ R('Y', -0.12)
def ring4(x, y0, y1, z): return [(-x, y0, z), (x, y0, z), (x, y1, z), (-x, y1, z)]
m.add(loft([ring4(0.016, 0.0, 0.034, -0.15), ring4(0.026, -0.03, 0.044, -0.10), ring4(0.032, -0.052, 0.052, 0.03), ring4(0.036, -0.066, 0.056, 0.09)]), 0, H, 'box', shade=grad(-0.15, 0.09, 0.66, 1), sharp=30)
m.add(block(0.062, 0.125, 0.026, 0.2), 1, H @ T(-0.004, -0.004, 0.058), 'box')
m.add(block(0.035, 0.06, 0.085, 0.3), 1, H @ T(0.006, 0.01, 0.125), 'box')      # the drop strap
m.add(sweep([(-0.006, -0.045, 0.085), (-0.012, -0.062, 0.135), (-0.014, -0.095, 0.158), (-0.014, -0.125, 0.155)], [0.018, 0.022, 0.026, 0.028], 6, 0.62, (1, 0, 0)), 1, H, 'box', sharp=30)   # the grip
m.add(block(0.03, 0.04, 0.04, 0.3), 2, H @ T(-0.008, -0.022, 0.104), 'box')       # hammer and frame
stud(m, H @ V3((-0.034, -0.002, 0.03)), H.to_3x3() @ V3((-1, 0, 0)), 0.026, 0.012, seg=8)
m.add(cone(0.02, 0.0, 0.05, 4), 2, H @ T(-0.004, 0.017, -0.15) @ R('X', math.pi), 'cyl', smooth=False)
for i in range(4): m.add(cone(0.009, 0.006, 0.052, 5), 2, H @ T(-0.038, 0.04 - i * 0.028 + 0.008, -0.06), 'cyl', sharp=30)
m.add(block(0.012, 0.125, 0.022, 0.2), 1, H @ T(-0.031, 0.008, -0.045), 'box')

m = model('belt_sheath', 'thigh.L', 'hips')     # a fringed knife sheath with the hilt standing out of it
hp = Vector((0.235, 0.02, 1.0))
H = T(*hp) @ R('Y', 0.1)
m.add(loft([[(0, 0.004, -0.17)], ring4(0.014, -0.022, 0.026, -0.11), ring4(0.019, -0.034, 0.034, 0.08), ring4(0.022, -0.04, 0.04, 0.115)]), 0, H, 'box', shade=grad(-0.17, 0.11, 0.66, 1), sharp=35)
m.add(block(0.05, 0.088, 0.024, 0.2), 1, H @ T(0, 0, 0.09), 'box')
m.add(sweep([(0, 0, 0.115), (0, 0, 0.205)], [0.018, 0.022], 6), 1, H, 'cyl')
m.add(block(0.03, 0.085, 0.016, 0.3), 2, H @ T(0, 0, 0.122), 'box')
m.add(ball(0.027, 6, 4), 2, H @ T(0, 0, 0.222), 'cyl')
for i in range(5):
    y = -0.028 + 0.014 * i
    m.add(sweep([(0.015, y, -0.06), (0.03, y * 1.3, -0.12), (0.034, y * 1.5, -0.17 - 0.02 * (i % 2))], [0.008, 0.006, 0.0], 3, cap=False), 1, H, 'box')
stud(m, H @ V3((0.022, 0.0, 0.03)), H.to_3x3() @ V3((1, 0, 0)), 0.018, 0.01, seg=8)

for side in ('L', 'R'):
    m = model('spur_' + side, 'foot.' + side, 'an' + side)      # a big Mexican spur: tooled heel band, hooked shank, star rowel, jinglebobs
    a = J['an' + side]; sx = 1 if side == 'L' else -1
    O = V3((a.x, a.y + 0.03, 0.068))
    arc = [(0.072 * S(t) , 0.086 * C(t), 0) for t in [-2.05 + 4.1 * i / 8 for i in range(9)]]
    m.add(sweep(arc, 0.015, 4, 0.55, phase=math.pi / 4), 2, T(*O), 'box', sharp=30)
    m.add(sweep([(0, 0.082, 0.0), (0, 0.118, 0.008), (0, 0.142, -0.004)], [0.014, 0.011, 0.009], 5), 2, T(*O), 'box')
    st = [((0.05 if i % 2 == 0 else 0.017) * S(TAU * i / 16), (0.05 if i % 2 == 0 else 0.017) * C(TAU * i / 16)) for i in range(16)]
    m.add(slab(st, 0.009, 0.0, 'yz'), 2, T(*(O + V3((0, 0.172, -0.006)))), 'box', smooth=False, emi=0.08)
    for x in (-0.008, 0.008): stud(m, O + V3((x, 0.172, -0.006)), (x, 0, 0), 0.014, 0.008)
    for x in (-0.011, 0.011):
        m.add(cone(0.01, 0.003, 0.034, 5), 2, T(*(O + V3((x, 0.145, -0.048)))), 'cyl', sharp=30)
    stud(m, O + V3((sx * 0.076, 0.005, 0)), (sx, 0, 0), 0.024, 0.012, seg=8)
    m.add(sweep([(0.07, -0.028, 0.0), (0.05, -0.05, 0.042), (0.0, -0.062, 0.056), (-0.05, -0.05, 0.042), (-0.07, -0.028, 0.0)], 0.009, 4, up=(0, 1, 0)), 1, T(*O), 'box')

def cord(m, pts, r=0.006, q=1): m.add(sweep(pts, r, 4), q, Matrix(), 'box', shade=0.9)

m = model('neck_bolo', 'chest', 'chest')       # a great oval concho bolo with a longhorn skull and silver aglets
c = V3((0, -0.142, 1.775))
m.add(lathe([(0.046, -0.004), (0.043, 0.008), (0.03, 0.01), (0.0, 0.012)], 12, lambda a: (0.85, 1.1)), 2, T(*c) @ R('X', math.pi / 2), 'cyl', emi=0.1, sharp=25)
m.add(loft([[(-0.022, 0, 0.012), (-0.01, -0.006, 0.02), (0.01, -0.006, 0.02), (0.022, 0, 0.012), (0.007, -0.004, -0.028), (-0.007, -0.004, -0.028)], [(0, -0.018, 0.0)]]), 3, T(*(c + V3((0, -0.01, 0)))), 'box', smooth=False)
for sx in (-1, 1):
    m.add(sweep([(sx * 0.012, -0.022, 0.006), (sx * 0.044, -0.014, 0.012), (sx * 0.058, -0.012, 0.042)], [0.008, 0.006, 0.0], 4), 3, T(*c), 'box')
    cord(m, [(sx * 0.07, -0.095, 1.875), (sx * 0.035, -0.128, 1.835), (sx * 0.012, -0.14, 1.79), (sx * 0.02, -0.142, 1.72), (sx * 0.032, -0.14, 1.655)])
    m.add(lathe([(0.0, 0), (0.014, 0.008), (0.007, 0.05), (0.009, 0.056)], 6, cap1=True), 2, T(sx * 0.033, -0.14, 1.60), 'cyl', sharp=30)

m = model('neck_medallion', 'chest', 'chest')  # the Black Noon medal: a brass sunburst round a dark stone, on a bead chain
c = V3((0, -0.158, 1.685))
sun = [((0.064 if i % 2 == 0 else 0.04) * S(TAU * i / 20), (0.064 if i % 2 == 0 else 0.04) * C(TAU * i / 20)) for i in range(20)]
m.add(slab(sun, 0.009, 0.004), 2, T(*c), 'box', emi=0.15, sharp=30)
m.add(lathe([(0.035, 0), (0.033, 0.012), (0.025, 0.012)], 8), 2, T(*(c + V3((0, -0.003, 0)))) @ R('X', math.pi / 2), 'cyl', sharp=30)
m.add(gem(0.025, 0.016, 10), 3, T(*(c + V3((0, -0.013, 0)))) @ R('X', math.pi / 2), 'cyl', emi=0.35, sharp=25)
for i in range(11):
    a = -1.35 + 2.7 * i / 10
    p = V3((0.095 * S(a), -0.098 - 0.052 * C(a), 1.875 - 0.14 * max(0, C(a)) ** 2.5))
    if abs(a) > 0.05: m.add(ico(0.009, 1, (1, 1, 1.25)), 2, T(*p), 'cyl')
m.add(sweep([(0, -0.155, 1.735), (0, -0.158, 1.75)], 0.012, 6), 2, Matrix(), 'cyl')

m = model('neck_claws', 'chest', 'chest')      # a hunter's necklace: seven hooked claws capped in brass, bone beads between
path = [V3((0.108 * S(a), -0.105 - 0.052 * C(a), 1.815 - 0.062 * C(a))) for a in [-1.45 + 2.9 * i / 10 for i in range(11)]]
m.add(sweep(path, 0.0065, 4), 1, Matrix(), 'box')
for i in range(7):
    a = -0.96 + 1.92 * i / 6; k = 1.0 - 0.28 * abs(a)
    p = V3((0.108 * S(a), -0.109 - 0.052 * C(a), 1.812 - 0.062 * C(a)))
    d = V3((0.55 * S(a), -0.1, -1)).normalized(); n = V3((-0.25 * S(a), -1, 0))
    m.add(sweep([p, p + d * 0.038 * k + n * 0.014, p + d * 0.078 * k + n * 0.012, p + d * 0.105 * k - n * 0.004], [0.017 * k, 0.015 * k, 0.009 * k, 0.0], 5), 0, Matrix(), 'cyl', shade=(lambda z0: lambda pp, nn: 0.75 + 0.25 * min(1, (z0 - pp.z) / 0.09))(p.z))
    m.add(sweep([p + d * -0.004, p + d * 0.022 * k + n * 0.008], [0.017 * k, 0.019 * k], 6), 2, Matrix(), 'cyl')
for i in range(6):
    a = -0.8 + 1.6 * i / 5
    m.add(ico(0.011, 1, (1.3, 1, 1)), 3, T(0.108 * S(a), -0.109 - 0.052 * C(a), 1.814 - 0.062 * C(a)), 'cyl')

out = {k: v.data() for k, v in MODELS.items()}
json.dump(out, open(OUT, 'w'))
print('wrote', OUT, len(out), 'models,', sum(len(v['f']) for v in out.values()), 'tris')
for k, v in out.items(): print('  %-18s %4d tris  %s' % (k, len(v['f']), v['bone']))
