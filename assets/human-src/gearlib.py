# Shared by the gear builders (build_weapons.py, build_armor.py): the Model and part bookkeeping, primitives, placement.
# Change with care, both artists depend on it. Convention: docs/GEAR_TIERS.md.
import bmesh, math
from contextlib import contextmanager
from mathutils import Vector, Matrix, Quaternion

TAU = 2 * math.pi
S, C = math.sin, math.cos

# the man's joints (build_human.py, male)
J = dict(head=Vector((0, -0.01, 1.97)), shL=Vector((0.30, 0.01, 1.79)), elL=Vector((0.37, 0.03, 1.43)), wrL=Vector((0.41, 0.0, 1.13)), htL=Vector((0.43, -0.02, 0.92)),
         wrR=Vector((-0.41, 0.0, 1.13)), htR=Vector((-0.43, -0.02, 0.92)), hips=Vector((0, 0, 1.10)), anL=Vector((0.12, 0.02, 0.12)), anR=Vector((-0.12, 0.02, 0.12)), chest=Vector((0, 0, 1.80)))
HAT_Z = 2.195            # where a hat's band sits on the man's head
HEAD_CY = -0.01


# material classes (docs/GEAR_TIERS.md): what a surface is made of, so the game can shine, etch and ward it
CLASSES = ('none', 'metal', 'wood', 'glass', 'leather', 'cloth', 'fur', 'gem')
# what the four swatch quarters q0..q3 are, by model category; m.mats or add(mat=) says otherwise
CAT_MATS = {'hat': ('cloth', 'leather', 'metal', 'glass'), 'sho': ('leather', 'leather', 'metal', 'fur'), 'wpn': ('metal', 'wood', 'metal', 'glass'),
            'off': ('leather', 'wood', 'metal', 'cloth'), 'neck': ('metal', 'leather', 'metal', 'gem'), 'belt': ('leather', 'leather', 'metal', 'leather'),
            'spur': ('metal', 'leather', 'metal', 'leather')}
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
        s.mats = list(CAT_MATS[name.split('_')[0]])
        s.parts, s._ctx = [], []
    @contextmanager
    def part(s, mat=None, tier=None, etch=None, mark=None):
        """everything added inside (also by helpers: stud, stud_at, feather, bone, grip...) takes these:
        mat a class name, tier the lowest tier 1..4 that shows it, etch / mark whether etching / wards may go on it"""
        s._ctx.append({k: v for k, v in (('mat', mat), ('tier', tier), ('etch', etch), ('mark', mark)) if v is not None})
        try: yield s
        finally: s._ctx.pop()
    def tier(s, n):
        """add-on pieces that only tier n and better show: with m.tier(3): stud(m, ...). 5 is Legendary alone"""
        return s.part(tier=n)
    def add(s, bm, q=0, mat=Matrix(), proj='cyl', shade=1.0, emi=0.0, smooth=True, flip=False, uvscale=1.0, sharp=50, tier=None, etch=None, mark=None, cls=None):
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
        o_ = {}
        for c_ in s._ctx: o_.update(c_)
        if cls is not None: o_['mat'] = cls
        if tier is not None: o_['tier'] = tier
        if etch is not None: o_['etch'] = etch
        if mark is not None: o_['mark'] = mark
        kind = o_.get('mat') or s.mats[q]
        size = sorted((ext[i] * mat.to_3x3().col[i].length for i in range(3)), reverse=True)
        et = o_.get('etch', kind == 'metal' and size[0] >= 0.07 and size[1] >= 0.02)
        mk = o_.get('mark', kind in ('wood', 'leather', 'cloth') and size[0] >= 0.13 and size[1] >= 0.05)   # wards want room; on metal ask for them
        nv0, nf0 = len(s.V), len(s.F)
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
        s.parts.append([nv0, len(s.V), nf0, len(s.F), CLASSES.index(kind), max(1, min(5, int(o_.get('tier', 1)))), (1 if et else 0) | (2 if mk else 0)])
    def copy_from(s, src, mirror=True):
        """take another model's geometry as it is (mirrored across X), keeping its parts"""
        nv, nf = len(s.V), len(s.F)
        k = -1 if mirror else 1
        s.V += [(k * x, y, z) for x, y, z in src.V]; s.N += [(k * x, y, z) for x, y, z in src.N]
        s.UV += src.UV; s.CO += src.CO; s.E += src.E
        s.F += [[i + nv for i in (f[::-1] if mirror else f)] for f in src.F]
        s.parts += [[p[0] + nv, p[1] + nv, p[2] + nf, p[3] + nf] + p[4:] for p in src.parts]
    def data(s):
        # Blender (x, y, z) -> game (x, z, -y)
        g = lambda v: (round(v[0], 5), round(v[2], 5), round(-v[1], 5))
        # the parts in tier order, so tier t draws a prefix of the vertices and triangles
        V, F, parts = [], [], []
        remap = {}
        for p in sorted(s.parts, key=lambda p: p[5]):
            base = len(V)
            for i in range(p[0], p[1]): remap[i] = len(V); V.append(i)
            fs = [[remap[i] for i in s.F[j]] for j in range(p[2], p[3])]
            F += fs
            if fs: parts.append([len(V) - base, len(fs), p[4], p[5], p[6]])
        return {'bone': s.bone, 'anchor': s.anchor, 'v': [g(s.V[i]) for i in V], 'n': [g(s.N[i]) for i in V], 'uv': [(round(s.UV[i][0], 4), round(s.UV[i][1], 4)) for i in V],
                'c': [round(s.CO[i], 3) for i in V], 'e': [round(s.E[i], 3) for i in V], 'f': F, 'parts': parts, 'k': [CLASSES.index(c) for c in s.mats]}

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
def stud(m, p, d, r=0.012, h=None, q=2, seg=6, emi=0.0, shade=1.0, **kw):
    m.add(gem(r, h if h is not None else r * 0.7, seg), q, Aim(p, d), 'cyl', emi=emi, shade=shade, sharp=30, **kw)
def grad(z0, z1, a=0.62, b=1.0):
    """painted light: shade a at height z0 rising to b at z1"""
    return lambda p, n: a + (b - a) * min(1, max(0, (p.z - z0) / (z1 - z0 + 1e-9)))
def along(axis, v0, v1, a=0.65, b=1.0):
    return lambda p, n: a + (b - a) * min(1, max(0, (p[axis] - v0) / (v1 - v0 + 1e-9)))

MODELS = {}
def model(name, bone, anchor):
    m = Model(name, bone, anchor); MODELS[name] = m; return m

HB = T(0, HEAD_CY, HAT_Z)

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

