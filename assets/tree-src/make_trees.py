# Sundown Reach (0.73, the model rework): region trees built in Blender's Python. Stylised, painted look: gnarled, flared,
# furrowed trunks, ragged leaf clumps with drooping sprays, saw-toothed conifer tiers, and hand-painted vertex gradients
# (cool shade below, warm light on top). Every species is written at two levels of detail: LOD0 for trees near the
# camera, LOD1 (a few dozen faces) for the rest. Each vertex also carries a "leaf" value: 0 bark (never tinted, never
# sways), 1 foliage (tinted per tree, sways), 0.5 moss (keeps its grey, sways). Deciduous foliage keeps green as its
# strongest channel, because js/seasons-gfx.js finds the leaves to turn in autumn that way.
# Usage: blender -b --factory-startup --python make_trees.py -- out.json [preview.png]
import bpy, bmesh, json, math, random, sys
from mathutils import Matrix, Vector, noise

def col(h): return ((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255
def C(c): return col(c) if isinstance(c, int) else tuple(c)
def mul(c, k): return tuple(max(0.0, min(1.0, v * k)) for v in c)
def mix(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))
def lin(v): return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
def srgb(v): return v * 12.92 if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055
UP = Vector((0, 0, 1))
TAU = math.tau

def paint_leaf(base, t):
    """the painted foliage ramp: t = 0 deep cool shade ... 0.5 the leaf's own colour ... 1 sunlit tip"""
    t = max(0.0, min(1.0, t)); r, g, b = base
    lo = (r * 0.74, g * 0.81, b * 1.0)                     # shade leans blue-violet
    hi = (min(1, r * 1.55 + 0.05), min(1, g * 1.34 + 0.04), b * 0.95)
    c = mix(lo, base, t * 2) if t < 0.5 else mix(base, hi, t * 2 - 1)
    if g > r * 1.08 and g > b:                              # a green leaf stays clearly green (autumn finds it)
        need = max(lin(c[0]), lin(c[2])) + 0.033
        if lin(c[1]) < need: c = (c[0], srgb(need), c[2])
    return c

def _ico():
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0)
    bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table(); bm.normal_update()
    v = [p.co.normalized() for p in bm.verts]; f = [[q.index for q in fc.verts] for fc in bm.faces]; bm.free()
    return v, f
ICO_V, ICO_F = _ico()

class Tree:
    """a triangle soup with a colour and a leaf value per vertex"""
    def __init__(self, seed): self.V = []; self.F = []; self.C = []; self.L = []; self.r = random.Random(seed); self.seed = seed
    def v(self, p, c, leaf):
        self.V.append((p[0], p[1], p[2])); self.C.append(tuple(max(0.0, min(1.0, x)) for x in c)); self.L.append(leaf); return len(self.V) - 1
    def tri(self, a, b, c, ref=None, up=None):
        """a triangle wound to face away from the point ref (or along the direction up)"""
        pa, pb, pc = Vector(self.V[a]), Vector(self.V[b]), Vector(self.V[c])
        n = (pb - pa).cross(pc - pa)
        d = Vector(up) if up is not None else ((pa + pb + pc) / 3 - Vector(ref) if ref is not None else n)
        self.F.append((a, b, c) if n.dot(d) >= 0 else (a, c, b))

    # ---- bark ----
    def tube(self, path, radii, c, sides=6, leaf=0.0, flute=0.0, tip=False, stripe=0.16, mark=None, flare=0.0):
        """a gnarled trunk or limb along a path: furrowed rings (ridges light, grooves dark), darker at the foot.
        mark(i, k) may return a colour for ring i, side k (birch scars, sycamore patches)"""
        c = C(c); P = [Vector(p) for p in path]; rings = []; r = self.r; n = len(P)
        tw = r.uniform(0, TAU)
        for i, p in enumerate(P):
            d = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized()
            a = Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 1, 0))
            u = a.cross(d).normalized(); w = d.cross(u).normalized(); ring = []
            for k in range(sides):
                an = TAU * k / sides + tw + i * 0.12
                rr = radii[i] * (1 - (flute if k % 2 else 0)) * r.uniform(0.92, 1.08)
                if flare and i == 0 and k % 2 == 0: rr *= 1 + flare        # root spurs gripping the ground
                q = p + (u * math.cos(an) + w * math.sin(an)) * rr
                cc = mark(i, k) if mark else None
                if cc is None: cc = c
                light = (1 + stripe if k % 2 == 0 else 1 - stripe) * (0.66 + 0.5 * min(1.0, max(0.0, q.z / 3.0))) * r.uniform(0.93, 1.07)
                ring.append(self.v(q, mul(C(cc), light), leaf))
            rings.append(ring)
        for i in range(n - 1):
            a, b = rings[i], rings[i + 1]; mid = (P[i] + P[i + 1]) / 2
            for k in range(sides):
                j = (k + 1) % sides
                self.tri(a[k], a[j], b[j], ref=mid); self.tri(a[k], b[j], b[k], ref=mid)
        if tip:
            d = (P[-1] - P[-2]).normalized(); t = self.v(P[-1] + d * radii[-1] * 1.4, mul(c, 1.15), leaf)
            for k in range(sides): self.tri(rings[-1][k], rings[-1][(k + 1) % sides], t, ref=P[-1] - d * radii[-1])

    def limb(self, p0, p1, r0, r1, c, sides=5, crook=0.12, leaf=0.0, mid=1, **kw):
        """a crooked limb from p0 to p1"""
        p0, p1 = Vector(p0), Vector(p1); L = (p1 - p0).length; pts = [p0]; rad = [r0]
        for i in range(1, mid + 1):
            t = i / (mid + 1)
            pts.append(p0.lerp(p1, t) + Vector((self.r.uniform(-1, 1), self.r.uniform(-1, 1), self.r.uniform(0.1, 1.0))) * L * crook)
            rad.append(r0 + (r1 - r0) * t)
        self.tube(pts + [p1], rad + [r1], c, sides, leaf, **kw)

    # ---- foliage ----
    def clump(self, p, s, c, spray=8, droop=0.7, lo=None, hi=None, leaf=1.0, spiky=1.0):
        """a ragged mass of leaves: a 60-face star (every face of an icosahedron pulled out to a point) with
        sprays of leaves drooping off its lower rim. lo, hi = heights of the whole crown, for the light ramp"""
        r = self.r; p = Vector(p); base = C(c)
        sx, sy, sz = s if isinstance(s, (tuple, list)) else (s, s, s)
        rot = Matrix.Rotation(r.uniform(0, TAU), 3, 'Z') @ Matrix.Rotation(r.uniform(-0.3, 0.3), 3, 'X')
        S = Vector((sx, sy, sz))
        z0 = p.z - sz if lo is None else lo; z1 = p.z + sz if hi is None else hi
        def put(d, k, lift=0.0):
            q = p + Vector((d.x * S.x, d.y * S.y, d.z * S.z)) * k
            own = (q.z - (p.z - sz)) / (2 * sz + 1e-6); whole = (q.z - z0) / (z1 - z0 + 1e-6)
            t = 0.04 + 0.5 * own + 0.42 * whole + lift + r.uniform(-0.07, 0.07)
            return self.v(q, paint_leaf(base, t), leaf)
        D = [rot @ d for d in ICO_V]
        ids = [put(d, r.uniform(0.86, 0.99)) for d in D]
        for f in ICO_F:
            d = (D[f[0]] + D[f[1]] + D[f[2]]).normalized()
            a = put(d, 1.0 + r.uniform(0.0, 0.17) * spiky, 0.07)
            for i in range(3): self.tri(ids[f[i]], ids[f[(i + 1) % 3]], a, ref=p)
        for i in range(spray):
            an = TAU * i / spray + r.uniform(-0.3, 0.3); zz = r.uniform(-0.55, 0.05)
            d = Vector((math.cos(an), math.sin(an), zz)).normalized()
            out = Vector((d.x * S.x, d.y * S.y, d.z * S.z)); side = Vector((-math.sin(an), math.cos(an), 0))
            L = min(sx, sy) * r.uniform(0.34, 0.55); w = L * 0.55
            root = p + out * 0.82
            tip = p + out + Vector((d.x, d.y, 0)).normalized() * L * 0.55 + Vector((0, 0, -L * droop))
            t = 0.1 + 0.5 * (root.z - z0) / (z1 - z0 + 1e-6)
            a = self.v(root + side * w, paint_leaf(base, t), leaf); b = self.v(root - side * w, paint_leaf(base, t), leaf)
            u = self.v(root + Vector((0, 0, w * 0.8)), paint_leaf(base, t + 0.2), leaf)
            e = self.v(tip, paint_leaf(base, t + 0.45), leaf)
            self.tri(a, u, e, ref=root - side * w); self.tri(u, b, e, ref=root + side * w); self.tri(b, a, e, up=(0, 0, -1))

    def lump(self, p, s, c, tufts=6, leaf=1.0, lo=None, hi=None):
        """the far model's crown: a lumpy 20-face mass with a few points breaking the outline"""
        r = self.r; p = Vector(p); base = C(c); sx, sy, sz = s if isinstance(s, (tuple, list)) else (s, s, s)
        z0 = p.z - sz if lo is None else lo; z1 = p.z + sz if hi is None else hi
        def put(q, lift=0.0): return self.v(q, paint_leaf(base, 0.06 + 0.82 * (q.z - z0) / (z1 - z0 + 1e-6) + lift), leaf)
        rot = Matrix.Rotation(r.uniform(0, TAU), 3, 'Z')
        ids = []
        for d in ICO_V:
            d = rot @ d; k = r.uniform(0.82, 1.14)
            ids.append(put(p + Vector((d.x * sx, d.y * sy, d.z * sz)) * k))
        for f in ICO_F: self.tri(ids[f[0]], ids[f[1]], ids[f[2]], ref=p)
        for i in range(tufts):
            an = TAU * i / tufts + r.uniform(-0.3, 0.3); side = Vector((-math.sin(an), math.cos(an), 0)); out = Vector((math.cos(an), math.sin(an), 0))
            root = p + Vector((out.x * sx, out.y * sy, -sz * 0.15)) * 0.8; w = min(sx, sy) * 0.3
            tip = p + Vector((out.x * sx * 1.35, out.y * sy * 1.35, -sz * r.uniform(0.3, 0.75)))
            a, b, u, e = put(root + side * w), put(root - side * w), put(root + Vector((0, 0, w)), 0.1), put(tip, 0.3)
            self.tri(a, u, e, ref=root - side * w); self.tri(u, b, e, ref=root + side * w); self.tri(b, a, e, up=(0, 0, -1))

    def tier(self, p, R, h, c, n=7, droop=0.22, lo=0.0, hi=1.0, leaf=1.0, under=True):
        """one saw-toothed conifer skirt: a peak, n drooping boughs and the notches between them"""
        r = self.r; p = Vector(p); base = C(c); ph = r.uniform(0, TAU)
        t = (p.z - lo) / (hi - lo + 1e-6)
        apex = self.v(p + Vector((0, 0, h)), paint_leaf(base, 0.22 + 0.5 * t), leaf)
        tips, nts = [], []
        for i in range(n):
            a = ph + TAU * i / n; rr = R * r.uniform(0.86, 1.14)
            tips.append(self.v(p + Vector((math.cos(a) * rr, math.sin(a) * rr, -h * droop * r.uniform(0.5, 1.5))), paint_leaf(base, 0.55 + 0.4 * t), leaf))
            a += math.pi / n
            nts.append(self.v(p + Vector((math.cos(a) * R * 0.52, math.sin(a) * R * 0.52, h * 0.16)), paint_leaf(base, 0.12 + 0.3 * t), leaf))
        for i in range(n):
            self.tri(apex, tips[i], nts[i], up=(Vector(self.V[tips[i]]) - p) * 0.4 + UP)
            self.tri(apex, nts[i - 1], tips[i], up=(Vector(self.V[tips[i]]) - p) * 0.4 + UP)
        if under:
            for i in range(n): self.tri(nts[i - 1], tips[i], nts[i], up=(0, 0, -1))
            for i in range(1, n - 1): self.tri(nts[0], nts[i], nts[i + 1], up=(0, 0, -1))

    def blade(self, pts, widths, c, leaf=1.0, t0=0.2, t1=0.9, fold=0.35, sweep=0.6):
        """a serrated two-sided leaf blade along a spine (palm fronds, willow withies): one leaflet each side per segment"""
        P = [Vector(p) for p in pts]; base = C(c); n = len(P) - 1
        for i in range(n):
            a, b = P[i], P[i + 1]; d = (b - a).normalized()
            s = d.cross(UP)
            if s.length < 0.3: s = d.cross(Vector((math.cos(i * 2.1), math.sin(i * 2.1), 0)))
            s.normalize(); w = widths[i]; t = t0 + (t1 - t0) * i / n
            for sg in (1, -1):
                e = a.lerp(b, sweep) + s * sg * w + Vector((0, 0, -w * fold))
                for side in (1, -1):
                    va = self.v(a, paint_leaf(base, t), leaf); vb = self.v(b, paint_leaf(base, t + 0.1), leaf); ve = self.v(e, paint_leaf(base, t + 0.3), leaf)
                    self.tri(va, vb, ve, up=(0, 0, side))

    def moss(self, pts, L=(1.2, 2.6), c=0x939b80, w=0.26):
        """hanging beards of Spanish moss: two ragged points from each anchor, pale at the ends"""
        r = self.r; base = C(c)
        for (x, y, z) in pts:
            for k, (dx, l) in enumerate(((0.0, r.uniform(*L)), (w * 0.9, r.uniform(*L) * 0.55))):
                p = Vector((x + dx, y + dx * 0.4, z))
                ids = [self.v(p + Vector((math.cos(a) * w * (1 - 0.3 * k), math.sin(a) * w * (1 - 0.3 * k), 0)), mul(base, 0.72), 0.5) for a in (k, k + 2.1, k + 4.2)]
                t = self.v(p + Vector((r.uniform(-0.2, 0.2), r.uniform(-0.2, 0.2), -l)), mul(base, 1.18), 0.5)
                for i in range(3): self.tri(ids[i], ids[(i + 1) % 3], t, ref=p + Vector((0, 0, -l * 0.3)))

    def bud(self, p, r0, hu, hd, c, seg=4, leaf=0.0, c2=None):
        """a double-pointed knob (flower, fruit, spine tuft): 2 * seg faces"""
        p = Vector(p); c = C(c); c2 = C(c2) if c2 is not None else mul(c, 0.72)
        ring = [self.v(p + Vector((math.cos(TAU * i / seg) * r0, math.sin(TAU * i / seg) * r0, 0)), c, leaf) for i in range(seg)]
        t = self.v(p + Vector((0, 0, hu)), mul(c, 1.18), leaf); b = self.v(p - Vector((0, 0, hd)), c2, leaf)
        for i in range(seg):
            self.tri(ring[i], ring[(i + 1) % seg], t, ref=p); self.tri(ring[i], ring[(i + 1) % seg], b, ref=p)

    def ribbed(self, path, radii, c, ribs=10, leaf=0.0, depth=0.12, tip=None, groove=0.72, cap=True):
        """a ribbed cactus column: ridges catch the light, grooves fall into shade, pale spine flecks along the ridges,
        dusty and dark at the foot, fresh and yellow-green at the crown"""
        cc = C(c); tc = C(tip) if tip is not None else cc; n = ribs * 2; rings = []; r = self.r
        P = [Vector(p) for p in path]; L = len(P)
        for i, p in enumerate(P):
            d = (P[min(i + 1, L - 1)] - P[max(i - 1, 0)]).normalized()
            a = Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 1, 0))
            u = d.cross(a).normalized(); w = d.cross(u).normalized(); ring = []
            h = i / max(1, L - 1)
            for k in range(n):
                an = k / n * TAU; rr = radii[i] * (1.0 if k % 2 == 0 else 1.0 - depth)
                if k % 2 == 0:
                    ch = mix(mul(cc, 0.95), mul((cc[0] * 1.3, cc[1] * 1.18, cc[2]), 1.12), h)
                    if (i + k // 2) % 3 == 0: ch = mix(ch, tc, 0.5)          # a tuft of spines
                else: ch = mul((cc[0] * 0.9, cc[1], cc[2] * 1.25), groove * (0.85 + 0.25 * h))
                ring.append(self.v(p + (u * math.cos(an) + w * math.sin(an)) * rr, mul(ch, r.uniform(0.95, 1.05)), leaf))
            rings.append(ring)
        for i in range(L - 1):
            mid = (P[i] + P[i + 1]) / 2
            for k in range(n):
                j = (k + 1) % n
                self.tri(rings[i][k], rings[i][j], rings[i + 1][j], ref=mid); self.tri(rings[i][k], rings[i + 1][j], rings[i + 1][k], ref=mid)
        d = (P[-1] - P[-2]).normalized()
        top = self.v(P[-1] + d * radii[-1] * 0.6, mix(tc, cc, 0.25), leaf)
        for k in range(n): self.tri(rings[-1][k], rings[-1][(k + 1) % n], top, ref=P[-1] - d * radii[-1])

    def pad(self, base, w, h, t, yaw, tilt, c, n=9):
        """a prickly-pear pad: a fat oval lens, dark where it joins, bright on the rim. 2n faces"""
        c = C(c); base = Vector(base); r = self.r
        M = Matrix.Rotation(yaw, 3, 'Z') @ Matrix.Rotation(tilt, 3, 'Y')
        def q(x, y, z): return base + M @ Vector((x, y, z))
        rim = []
        for i in range(n):
            a = -math.pi / 2 + TAU * i / n; k = r.uniform(0.93, 1.07); zz = (1 + math.sin(a)) / 2
            rim.append(self.v(q(w * 0.5 * k * math.cos(a), 0, h * zz * k), mul(mix(mul(c, 0.7), (c[0] * 1.45, c[1] * 1.3, c[2] * 1.1), zz), 1.0), 0.0))
        F = self.v(q(0, -t, h * 0.52), mul(c, 1.02), 0.0); B = self.v(q(0, t, h * 0.52), mul(c, 0.86), 0.0)
        mid = q(0, 0, h * 0.5)
        for i in range(n):
            j = (i + 1) % n; self.tri(rim[i], rim[j], F, ref=mid); self.tri(rim[i], rim[j], B, ref=mid)
        return q

    def data(self):
        # Blender is Z up; the game is Y up: (x, y, z) -> (x, z, -y)
        return {'v': [(x, z, -y) for (x, y, z) in self.V], 'f': self.F, 'c': self.C, 'l': self.L}

# ---------------- shared shapes ----------------
BARK, BARKD, BARKG, BARKR = 0x6e553c, 0x584430, 0x948c7c, 0x96542e

def trunk_path(t, h, lean, wob, n=4, foot=-0.3):
    """points from the roots to the fork: an S-bend with knots"""
    pts = [Vector((0, 0, foot))]; a = t.r.uniform(0, TAU); d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0))
    for i in range(1, n):
        u = i / (n - 1)
        pts.append(d * lean * u * u + s * wob * math.sin(u * math.pi * 1.6) + Vector((0, 0, foot + 0.55 + (h - foot - 0.55) * (i - 1) / (n - 2))))
    return pts

def radii(r0, r1, n): return [r0 * 1.45] + [r0 + (r1 - r0) * i / (n - 2) for i in range(n - 1)]

def broadleaf(seed, trunk_h, trunk_r, crown_y, crown_r, crown_h, leafc, barkc=BARK, nlimbs=4, blobs=6, top=True, vase=0.0, mark=None):
    hi = Tree(seed); lo = Tree(seed); r = hi.r
    P = trunk_path(hi, trunk_h, 0.35, trunk_r * 0.55, 5)
    hi.tube(P, radii(trunk_r, trunk_r * 0.62, 5), barkc, 8, flute=0.1, flare=0.55, mark=mark)
    fork = P[-1]; z0, z1 = crown_y - crown_h * 0.45, crown_y + crown_h * 0.75
    ph = r.uniform(0, TAU)
    for i in range(nlimbs):
        a = ph + TAU * i / nlimbs + r.uniform(-0.3, 0.3); l = crown_r * (0.55 + vase * 0.3) * r.uniform(0.85, 1.2)
        e = Vector((fork.x + math.cos(a) * l, fork.y + math.sin(a) * l, trunk_h * 0.75 + crown_h * (0.25 + vase * 0.4) * r.uniform(0.6, 1.4)))
        hi.limb(P[-2], e, trunk_r * 0.55, trunk_r * 0.18, barkc, 5, 0.1)
        k = r.uniform(0.82, 1.18)
        hi.clump((e.x * 1.06, e.y * 1.06, e.z + crown_h * 0.14), (crown_r * 0.52 * k, crown_r * 0.52 * k, crown_h * 0.3 * k), leafc, 9, lo=z0, hi=z1)
    for i in range(blobs - nlimbs):
        a = ph + TAU * (i + 0.5) / max(1, blobs - nlimbs) + r.uniform(-0.3, 0.3); rr = crown_r * 0.42 * r.uniform(0.75, 1.15)
        k = r.uniform(0.8, 1.1)
        hi.clump((math.cos(a) * rr, math.sin(a) * rr, crown_y + crown_h * r.uniform(0.0, 0.2)), (crown_r * 0.48 * k, crown_r * 0.48 * k, crown_h * 0.28 * k), leafc, 7, lo=z0, hi=z1)
    if top:
        e = Vector((r.uniform(-0.4, 0.4), r.uniform(-0.4, 0.4), crown_y + crown_h * 0.42))
        hi.limb(P[-1], (e.x * 0.6, e.y * 0.6, e.z - crown_h * 0.15), trunk_r * 0.45, trunk_r * 0.12, barkc, 4, 0.08)
        hi.clump(e, (crown_r * 0.52, crown_r * 0.52, crown_h * 0.3), leafc, 8, lo=z0, hi=z1)
    lo.tube([(0, 0, -0.3), (P[-1].x, P[-1].y, trunk_h + 0.5)], [trunk_r * 1.15, trunk_r * 0.6], barkc, 4)
    if vase:
        lo.lump((0, 0, crown_y), (crown_r * 1.0, crown_r * 1.0, crown_h * 0.45), leafc, 4, lo=z0, hi=z1)
        lo.lump((0, 0, crown_y + crown_h * 0.4), (crown_r * 0.85, crown_r * 0.85, crown_h * 0.32), leafc, 0, lo=z0, hi=z1)
    else:
        lo.lump((0, 0, crown_y + crown_h * 0.1), (crown_r * 0.95, crown_r * 0.95, crown_h * 0.6), leafc, 7, lo=z0, hi=z1)
    return hi, lo

# ---------------- species: each returns (LOD0, LOD1) ----------------
def whiteoak(): return broadleaf(11, 3.6, 0.46, 6.4, 4.0, 4.6, 0x5a7c34, BARK, 5, 7)
def sugarmaple(): return broadleaf(12, 4.0, 0.38, 7.2, 3.3, 6.0, 0x5f8236, 0x7a6450, 4, 7)
def elm(): return broadleaf(13, 6.0, 0.42, 9.6, 4.4, 3.8, 0x608439, 0x6e5a48, 6, 7, True, vase=1.0)
def cottonwood(): return broadleaf(14, 5.2, 0.62, 9.6, 5.0, 6.4, 0x769c42, 0x988a74, 5, 8)
def tuliptree(): return broadleaf(15, 7.0, 0.44, 11.0, 2.9, 7.4, 0x688e38, 0x7a6a58, 4, 6)
def sycamore():
    patch = random.Random(1600)
    def mark(i, k):               # the mottled bark: brown and olive plates peeling off the pale trunk
        v = patch.random()
        return 0x8a7a54 if v < 0.2 else 0x76784e if v < 0.34 else None
    return broadleaf(16, 5.0, 0.5, 8.6, 4.2, 5.0, 0x769c42, 0xe6dcc4, 5, 6, mark=mark)
def burroak():
    hi = Tree(17); lo = Tree(17); r = hi.r
    hi.tube([(0, 0, -0.3), (-0.1, 0, 0.5), (0.3, 0.15, 1.6), (-0.05, -0.1, 2.5), (0.2, 0, 3.2)], [0.95, 0.62, 0.56, 0.48, 0.46], BARKD, 9, flute=0.14, flare=0.6)
    ends = []
    for i in range(6):            # gnarled, crooked, horizontal limbs with elbows
        a = i * 1.05 + r.uniform(-0.3, 0.3); m = Vector((math.cos(a) * 2.0, math.sin(a) * 2.0, 3.6 + r.uniform(0, 1.1)))
        e = Vector((math.cos(a + 0.45) * 4.1, math.sin(a + 0.45) * 4.1, m.z + r.uniform(0.1, 1.7)))
        hi.limb((0.2, 0, 2.8), m, 0.3, 0.22, BARKD, 5, 0.14); hi.limb(m, e, 0.22, 0.09, BARKD, 4, 0.16); ends.append(e)
    for e in ends: hi.clump((e.x, e.y, e.z + 0.55), (1.9, 1.9, 1.05), 0x557334, 9, lo=3.6, hi=7.4)
    hi.clump((0, 0, 6.1), (2.6, 2.6, 1.45), 0x557334, 9, lo=3.6, hi=7.4)
    lo.tube([(0, 0, -0.3), (0.2, 0, 3.6)], [0.8, 0.42], BARKD, 4)
    lo.lump((0, 0, 5.4), (4.5, 4.5, 2.1), 0x557334, 8)
    return hi, lo
def liveoak():
    hi = Tree(18); lo = Tree(18); r = hi.r; BK, LF = 0x6e6052, 0x4c7040
    hi.tube([(0, 0, -0.3), (0, 0, 0.45), (0.2, 0.1, 1.5), (0, 0, 2.6)], [1.55, 1.0, 0.82, 0.68], BK, 11, flute=0.16, flare=0.55)
    ends = []
    for i in range(6):            # long limbs that reach out sideways, sag to the ground and lift again
        a = i * 1.047 + r.uniform(-0.25, 0.25); m = Vector((math.cos(a) * 3.0, math.sin(a) * 3.0, 3.5 + r.uniform(-0.3, 0.5)))
        e = Vector((math.cos(a + 0.12) * 6.3, math.sin(a + 0.12) * 6.3, 3.2 + r.uniform(-0.5, 0.9)))
        hi.limb((0, 0, 2.2), m, 0.5, 0.33, BK, 6, 0.12, flute=0.1); hi.limb(m, e, 0.33, 0.12, BK, 5, 0.14); ends.append(e); ends.append(m)
    for i, e in enumerate(ends):
        big = i % 2 == 0
        hi.clump((e.x, e.y, e.z + 1.25), (2.35, 2.35, 1.15) if big else (2.0, 2.0, 1.05), LF, 8 if big else 4, lo=2.8, hi=6.8)
    hi.clump((0, 0, 5.6), (3.5, 3.5, 1.45), 0x527a42, 8, lo=2.8, hi=6.8)
    hi.moss([(e.x * k, e.y * k, e.z + 0.45) for e in ends for k in (0.74, 1.04)])
    lo.tube([(0, 0, -0.3), (0, 0, 3.0)], [1.2, 0.6], BK, 5)
    lo.lump((0, 0, 4.7), (6.8, 6.8, 2.1), 0x4c7040, 7)
    lo.lump((0.6, -0.4, 5.9), (3.6, 3.6, 1.3), 0x527a42, 0)
    lo.moss([(math.cos(k * 1.26) * 4.6, math.sin(k * 1.26) * 4.6, 3.6) for k in range(4)], (1.4, 2.2), w=0.45)
    return hi, lo
def baldcypress():
    hi = Tree(19); lo = Tree(19); r = hi.r; BK = 0x8c7a66
    hi.tube([(0, 0, -0.3), (0, 0, 0.3), (0, 0, 0.9), (0.04, 0, 1.7)], [1.35, 0.92, 0.58, 0.43], BK, 14, flute=0.3, stripe=0.2)   # the fluted buttress
    hi.tube([(0.04, 0, 1.7), (-0.2, 0.1, 4.4), (0.15, -0.05, 7.4), (0, 0, 10.5)], [0.43, 0.36, 0.3, 0.18], BK, 7, flute=0.12)
    for k in range(4):                                                          # cypress knees
        a = r.uniform(0, TAU) if k > 2 else k * 2.2; d = r.uniform(1.6, 2.5); x, y = math.cos(a) * d, math.sin(a) * d
        hi.tube([(x, y, -0.2), (x * 1.01, y, r.uniform(0.35, 0.65))], [0.26, 0.13], BK, 5, tip=True)
    for i, (z, s) in enumerate([(7.0, 2.4), (8.4, 2.8), (9.8, 3.1), (11.0, 2.0)]):   # flat, feathery layers on short boughs
        c = Vector((r.uniform(-0.7, 0.7), r.uniform(-0.7, 0.7), z))
        if i < 3:
            a = i * 2.4; c += Vector((math.cos(a) * 0.5, math.sin(a) * 0.5, 0)); hi.limb((0, 0, z - 0.9), (c.x * 2.2, c.y * 2.2, z), 0.14, 0.05, BK, 4)
        hi.clump(c, (s, s * 0.9, 0.62), 0x668a42, 12, 0.4, lo=6.4, hi=11.6)
    hi.moss([(math.cos(a) * 2.3, math.sin(a) * 2.3, 8.0 + (i % 2) * 1.4) for i, a in enumerate([k * 0.9 for k in range(7)])], w=0.22)
    lo.tube([(0, 0, -0.3), (0, 0, 9.5)], [1.1, 0.2], BK, 4)
    lo.lump((0.2, 0, 8.2), (3.1, 2.9, 0.8), 0x668a42, 2); lo.lump((-0.2, 0, 10.3), (2.4, 2.4, 0.9), 0x668a42, 0)
    return hi, lo
def magnolia():
    hi = Tree(20); lo = Tree(20); r = hi.r
    hi.tube([(0, 0, -0.3), (0, 0, 0.4), (0.12, 0, 1.4), (0, 0, 2.6)], [0.55, 0.34, 0.3, 0.26], 0x6e6054, 7, flute=0.1, flare=0.5)
    for (z, s) in [(2.9, 2.55), (4.4, 2.15), (5.8, 1.6), (7.1, 0.95)]: hi.clump((r.uniform(-0.2, 0.2), r.uniform(-0.2, 0.2), z), (s, s, 1.05), 0x38582c, 9, lo=2.0, hi=8.0)
    for k in range(10):                                                         # big waxy cups with gold hearts
        a = k * 0.63 * 3; z = 2.6 + (k % 4) * 1.1; rr = 2.55 - (k % 4) * 0.45; p = Vector((math.cos(a) * rr, math.sin(a) * rr, z + 0.1))
        hi.bud(p, 0.34, 0.1, 0.24, 0xfaf4e4, 5, c2=0xd8cfc0); hi.bud(p + Vector((0, 0, 0.14)), 0.09, 0.14, 0.02, 0xe8b830, 3)
    lo.tube([(0, 0, -0.3), (0, 0, 2.4)], [0.42, 0.26], 0x6e6054, 4)
    lo.tier((0, 0, 1.8), 2.8, 4.0, 0x38582c, 6, 0.1, 1.5, 8.0); lo.tier((0, 0, 4.2), 1.9, 3.8, 0x38582c, 5, 0.1, 1.5, 8.0, under=False)
    return hi, lo
def tuftpine(seed, h, tufts, crown_r, leafc, barkc=0x86603e, bare=0.72, tufty=1.1):
    hi = Tree(seed); lo = Tree(seed); r = hi.r
    bx, by = r.uniform(-0.4, 0.4), r.uniform(-0.4, 0.4)
    P = [(0, 0, -0.3), (0, 0, 0.4), (bx, by, h * 0.35), (-bx * 0.5, -by * 0.5, h * 0.68), (0, 0, h)]
    hi.tube(P, [0.62, 0.38, 0.29, 0.23, 0.13], barkc, 7, flute=0.14, flare=0.45, stripe=0.22)
    for i in range(tufts):
        a = i / tufts * TAU * 2.0 + r.uniform(-0.3, 0.3); z = h * (bare + (1 - bare) * i / tufts) + r.uniform(-0.3, 0.3); l = crown_r * r.uniform(0.65, 1.15)
        e = (math.cos(a) * l, math.sin(a) * l, z + 0.45); hi.limb((0, 0, z - 0.3), e, 0.13, 0.05, barkc, 4, 0.12)
        hi.clump((e[0], e[1], e[2] + 0.1), (tufty * 1.1, tufty * 1.1, tufty * 0.58), leafc, 7, 0.25, lo=h * bare - 0.5, hi=h + 1.4, spiky=1.7)
    hi.clump((0, 0, h + 0.4), (tufty, tufty, tufty * 0.85), leafc, 8, 0.2, lo=h * bare - 0.5, hi=h + 1.4, spiky=1.7)
    lo.tube([(0, 0, -0.3), (0, 0, h)], [0.42, 0.16], barkc, 4)
    mz = h * (bare + 1) / 2 + 0.3
    lo.lump((0.2, 0, mz), (crown_r * 1.1, crown_r * 1.1, h * (1 - bare) * 0.45 + 0.6), leafc, 3)
    lo.lump((0, 0, h + 0.5), (tufty * 1.2, tufty * 1.2, tufty), leafc, 0)
    return hi, lo
def longleaf(): return tuftpine(21, 13.0, 6, 1.8, 0x58803c, 0x86603e, 0.8, 1.05)
def slashpine(): return tuftpine(22, 12.0, 9, 2.6, 0x4c7238, 0x7a5a42, 0.62, 1.3)
def redpine(): return tuftpine(23, 14.0, 10, 2.4, 0x426434, BARKR, 0.6, 1.35)
def pitchpine():
    hi = Tree(24); lo = Tree(24); r = hi.r
    pts = [(0, 0, -0.3), (0, 0, 0.3), (0.45, 0.15, 2.2), (-0.3, 0.4, 4.2), (0.55, -0.15, 6.0), (0.1, 0.2, 7.4)]
    hi.tube(pts, [0.55, 0.32, 0.25, 0.21, 0.16, 0.1], BARKD, 7, flute=0.14, flare=0.5, stripe=0.22)
    for i in range(8):
        p = pts[2 + i % 4]; a = i * 2.3 + r.uniform(-0.4, 0.4); e = (p[0] + math.cos(a) * 1.7, p[1] + math.sin(a) * 1.7, p[2] + r.uniform(0.1, 0.9))
        hi.limb(p, e, 0.12, 0.05, BARKD, 4, 0.18); hi.clump(e, (1.0, 1.0, 0.55), 0x587838, 7, 0.2, lo=1.8, hi=8.2, spiky=1.9)
    hi.clump(pts[-1], (1.15, 1.15, 0.8), 0x587838, 8, 0.2, lo=1.8, hi=8.2, spiky=1.9)
    lo.tube([(0, 0, -0.3), (0.2, 0.2, 4.2), (0.1, 0.2, 7.0)], [0.35, 0.2, 0.1], BARKD, 3)
    lo.lump((0, 0, 4.0), (1.8, 1.8, 1.0), 0x587838, 1); lo.lump((0.2, 0, 6.8), (1.7, 1.7, 1.2), 0x587838, 0)
    return hi, lo
def scruboak():
    hi = Tree(25); lo = Tree(25)
    for k in range(5): a = k * 1.26; hi.limb((math.cos(a) * 0.2, math.sin(a) * 0.2, -0.2), (math.cos(a) * 0.85, math.sin(a) * 0.85, 1.4), 0.11, 0.05, BARK, 4, 0.16)
    for k in range(5): a = k * 1.26 + 0.3; hi.clump((math.cos(a) * 0.85, math.sin(a) * 0.85, 1.45 + (k % 2) * 0.35), (0.78, 0.78, 0.56), 0x647e3c, 7, lo=0.8, hi=2.7)
    hi.clump((0, 0, 2.0), (0.9, 0.9, 0.66), 0x647e3c, 7, lo=0.8, hi=2.7)
    lo.lump((0, 0, 1.35), (1.6, 1.6, 1.05), 0x647e3c, 3)
    return hi, lo
def spire(seed, h, r, leafc, barkc, tiers=5, seg=7, lean=0.0):
    hi = Tree(seed); lo = Tree(seed); R = hi.r
    hi.tube([(0, 0, -0.3), (0, 0, h * 0.24)], [r * 0.24, r * 0.11], barkc, 5)
    for i in range(tiers):
        t = i / tiers; rr = r * (1 - t * 0.8) * (1.06 if i % 2 == 0 else 0.92); z = h * (0.17 + t * 0.7)
        hi.tier((R.uniform(-lean, lean), R.uniform(-lean, lean), z), rr, h * 0.3 * (1 - t * 0.35) if i < tiers - 1 else h * 0.98 - z, leafc, seg, 0.24, h * 0.1, h)
    lo.tube([(0, 0, -0.3), (0, 0, h * 0.3)], [r * 0.16, r * 0.1], barkc, 3)
    lo.tier((0, 0, h * 0.18), r * 1.02, h * 0.55, leafc, 4, 0.15, h * 0.1, h)
    lo.tier((0, 0, h * 0.5), r * 0.66, h * 0.5, leafc, 4, 0.15, h * 0.1, h)
    return hi, lo
def whitecedar(): return spire(26, 11.0, 1.5, 0x3c6250, 0x8a7a68, 6, 7)
def hemlock(): return spire(27, 13.0, 3.3, 0x365a40, 0x6e5440, 6, 7, 0.25)
def tamarack(): return spire(28, 8.0, 1.7, 0xd4a83e, 0x6e5640, 5, 7)
def redcedar(): return spire(29, 7.0, 1.9, 0x426448, 0x94563a, 5, 7, 0.2)
def whitepine():
    hi = Tree(30); lo = Tree(30); r = hi.r; BK = 0x76604a
    hi.tube([(0, 0, -0.3), (0, 0, 0.45), (0.12, 0, 5.0), (-0.1, 0.08, 10.0), (0, 0, 14.5)], [0.85, 0.52, 0.4, 0.27, 0.12], BK, 8, flute=0.14, flare=0.45, stripe=0.22)
    for (z, s, n) in [(5.5, 3.4, 5), (8.0, 3.0, 5), (10.4, 2.4, 4), (12.6, 1.8, 3), (14.4, 1.0, 1)]:
        for i in range(n):        # windswept tiers: plates of needles held out on level limbs, heavier on one side
            a = i / max(n, 1) * TAU + r.uniform(-0.3, 0.3) + z; l = s * (1.0 + 0.35 * math.cos(a)); e = (math.cos(a) * l, math.sin(a) * l, z + r.uniform(-0.2, 0.3))
            if n > 1: hi.limb((0, 0, z - 0.45), e, 0.15, 0.05, BK, 4, 0.07)
            hi.clump((e[0] * 0.82, e[1] * 0.82, e[2] + 0.28), (s * 0.72, s * 0.62, 0.55), 0x4a7040, 7, 0.25, lo=z - 0.5, hi=z + 0.9, spiky=1.7)
    lo.tube([(0, 0, -0.3), (0, 0, 14)], [0.55, 0.14], BK, 4)
    for (z, R, hh, n) in [(4.8, 3.7, 3.0, 5), (7.9, 3.0, 2.8, 5), (10.7, 2.3, 2.6, 4), (13.0, 1.4, 2.4, 4)]:
        lo.tier((0, 0, z), R, hh, 0x4a7040, n, 0.12, 4.0, 15.6, under=False)
    return hi, lo
def birch():
    hi = Tree(31); lo = Tree(31); r = hi.r
    for k, (dx, dy) in enumerate([(0, 0), (0.7, 0.35), (-0.5, 0.55)]):     # a clump of white stems banded with black scars
        top = 7.0 - k
        pts = [(dx * 0.2, dy * 0.2, -0.3)] + [(dx * (0.25 + u * u), dy * (0.25 + u * u), top * u + 0.0) for u in (0.12, 0.3, 0.36, 0.55, 0.61, 0.8, 1.0)]
        hi.tube(pts, [0.26, 0.18, 0.16, 0.155, 0.13, 0.125, 0.1, 0.07], 0xf0ebe0, 5, stripe=0.07, mark=lambda i, j: 0x342c26 if (i in (2, 4) and (j + i) % 5 < 3) or i == 0 else None)
    z0, z1 = 4.8, 9.2
    for i in range(5):
        a = i / 5 * TAU + r.uniform(-0.3, 0.3)
        hi.clump((math.cos(a) * 1.3, math.sin(a) * 1.3, 6.2 + r.uniform(-0.45, 0.5)), (1.25, 1.25, 1.2), 0xdcbc42, 9, 1.0, lo=z0, hi=z1)
    hi.clump((0, 0, 7.8), (1.25, 1.25, 1.3), 0xe4c64c, 9, 1.0, lo=z0, hi=z1)
    lo.tube([(0, 0, -0.3), (0, 0, 6.5)], [0.22, 0.1], 0xf0ebe0, 4)
    lo.lump((0, 0, 6.7), (2.1, 2.1, 2.1), 0xdcbc42, 7)
    return hi, lo

def frond(t, base, a, length, rise, droop, w, c, segs=7, t0=0.2):
    base = Vector(base); d = Vector((math.cos(a), math.sin(a), 0))
    pts = [base + d * length * (i / segs) + Vector((0, 0, rise * (i / segs) - droop * (i / segs) ** 2)) for i in range(segs + 1)]
    t.blade(pts, [w * (0.55 + 1.1 * math.sin(math.pi * (i + 0.6) / (segs + 0.6))) for i in range(segs)], c, t0=t0, sweep=0.95, fold=0.5)

def fanpalm():
    hi = Tree(32); lo = Tree(32); r = hi.r; top = Vector((0.45, 0, 11.0))
    hi.tube([(0, 0, -0.3), (0, 0, 0.4), (-0.15, 0.05, 3.2), (0.0, 0, 6.4), (0.45, 0, 11.0)], [0.72, 0.45, 0.33, 0.28, 0.25], 0x9a7450, 8, flare=0.35)
    hi.tube([(0.3, 0, 8.7), (0.36, 0, 9.5), (0.42, 0, 10.4), (0.45, 0, 11.05)], [0.3, 0.72, 0.56, 0.3], 0xa08a54, 9, flute=0.3, stripe=0.24)   # the shaggy skirt
    for i in range(15):
        frond(hi, top, i / 15 * TAU + r.uniform(-0.15, 0.15), 3.1 * r.uniform(0.85, 1.1), (2.4, 1.3, 0.2)[i % 3], 2.3, 0.66, 0x5a9046)
    hi.bud(top + Vector((0, 0, 0.1)), 0.42, 0.55, 0.3, 0x6a7a34, 6)
    lo.tube([(0, 0, -0.3), (0.45, 0, 11.0)], [0.42, 0.26], 0x9a7450, 4)
    for i in range(6): frond(lo, top, i / 6 * TAU, 2.9, (2.0, 0.6)[i % 2], 2.2, 0.85, 0x5a9046, 2, 0.35)
    return hi, lo
def palmetto():
    hi = Tree(33); lo = Tree(33); r = hi.r; top = Vector((0.25, 0.1, 8.0))
    hi.tube([(0, 0, -0.3), (0, 0, 0.3), (0.25, 0.05, 4.0), (0.25, 0.1, 8.0)], [0.55, 0.34, 0.28, 0.27], 0x8c7a62, 8, flare=0.35)
    for k in range(9):                                                        # the criss-cross boot stubs
        z = 1.0 + k * 0.75; u = z / 8.0
        for j in range(3):
            a = k * 1.3 + j * TAU / 3; p = Vector((0.25 * u + math.cos(a) * 0.26, 0.08 * u + math.sin(a) * 0.26, z))
            hi.tube([p, p + Vector((math.cos(a) * 0.22, math.sin(a) * 0.22, 0.45))], [0.14, 0.04], 0x9a8264, 4)
    for i in range(18):
        frond(hi, top, i / 18 * TAU + r.uniform(-0.15, 0.15), 2.7 * r.uniform(0.85, 1.1), (2.6, 1.4, 0.3)[i % 3], 2.6, 0.68, 0x5a8240)
    hi.bud(top + Vector((0, 0, 0.1)), 0.4, 0.6, 0.35, 0x788a3a, 6)
    lo.tube([(0, 0, -0.3), (0.25, 0.1, 8.0)], [0.4, 0.28], 0x8c7a62, 4)
    for i in range(6): frond(lo, top, i / 6 * TAU, 2.5, (2.2, 0.8)[i % 2], 2.4, 0.85, 0x5a8240, 2, 0.35)
    return hi, lo
def willow():
    hi = Tree(34); lo = Tree(34); r = hi.r; BK, LF = 0x6e604a, 0x88aa50
    P = [(0, 0, -0.3), (0, 0, 0.4), (-0.2, 0.1, 1.4), (0.15, -0.05, 2.5), (0.35, 0, 3.3)]
    hi.tube(P, [0.95, 0.56, 0.48, 0.42, 0.38], BK, 8, flute=0.16, flare=0.55, stripe=0.22)
    for i in range(5):
        a = i / 5 * TAU + r.uniform(-0.3, 0.3); e = Vector((math.cos(a) * 2.5 * r.uniform(0.85, 1.15), math.sin(a) * 2.5 * r.uniform(0.85, 1.15), 4.9 + r.uniform(-0.3, 0.6)))
        hi.limb(P[-2], e, 0.26, 0.1, BK, 5, 0.18)
        hi.clump((e.x, e.y, e.z + 0.4), (1.75, 1.75, 1.0), LF, 6, 1.2, lo=2.4, hi=6.8)
        for k in range(8):                                                     # the weeping curtains
            b = a + (k - 3.5) * 0.55 + r.uniform(-0.15, 0.15); rr = r.uniform(1.25, 1.9)
            p = e + Vector((math.cos(b) * rr, math.sin(b) * rr, 0.35)); L = r.uniform(2.2, 3.6); o = Vector((math.cos(b), math.sin(b), 0))
            hi.blade([p - o * 0.5 + Vector((0, 0, 0.3)), p + o * 0.15 + Vector((0, 0, -L * 0.35)), p + o * 0.1 + Vector((0, 0, -L * 0.7)), p + Vector((0, 0, -L))], [0.34, 0.27, 0.17], LF, t0=0.62, t1=0.3, fold=0.9)
    hi.clump((0.2, 0, 6.0), (2.0, 2.0, 1.15), LF, 8, 1.2, lo=2.4, hi=6.8)
    lo.tube([(0, 0, -0.3), (0.3, 0, 3.4)], [0.7, 0.36], BK, 4)
    lo.tier((0, 0, 2.3), 3.9, 3.9, LF, 9, 0.3, 1.0, 6.6, under=False)
    lo.lump((0, 0, 5.3), (2.4, 2.4, 1.2), LF, 0, lo=1.0, hi=6.6)
    return hi, lo

# ---------------- desert plants at heroic scale (the Reach and Phoenix) ----------------
SAG, SPINE = 0x548240, 0xe4d8a8
def arm(t, base, side, out, up, r, c=SAG, ribs=10):
    """a saguaro arm: out from the trunk, a round elbow, then straight up, swelling a little toward the tip"""
    bx, by, bz = base; sx, sy = side
    path = [(bx, by, bz), (bx + sx * out * 0.55, by + sy * out * 0.55, bz - 0.05), (bx + sx * out * 0.92, by + sy * out * 0.92, bz + r * 0.6),
            (bx + sx * out, by + sy * out, bz + r * 2.2), (bx + sx * out, by + sy * out, bz + up * 0.6), (bx + sx * out * 0.97, by + sy * out * 0.97, bz + up * 0.93), (bx + sx * out * 0.97, by + sy * out * 0.97, bz + up)]
    t.ribbed(path, [r * 0.72, r * 0.82, r * 0.92, r * 0.9, r * 1.08, r * 1.0, r * 0.68], c, ribs, tip=SPINE, depth=0.18)
def saguaro_(seed, h, r, arms):
    hi = Tree(seed); lo = Tree(seed)
    hi.ribbed([(0, 0, -0.4), (0, 0, h * 0.14), (0, 0, h * 0.34), (0.02, 0, h * 0.55), (0, 0, h * 0.76), (0.03, 0, h * 0.93), (0.04, 0, h)],
              [r * 1.02, r * 0.9, r * 1.02, r * 0.95, r * 1.06, r * 0.98, r * 0.72], SAG, 12, tip=SPINE, depth=0.18)
    lo.ribbed([(0, 0, -0.4), (0.02, 0, h * 0.55), (0.04, 0, h + r * 0.1)], [r, r * 1.02, r * 0.7], SAG, 3 if not arms else 4, tip=SPINE, depth=0.1)
    for n, (z, ang, out, up, ar) in enumerate(arms):
        sd = (math.cos(ang), math.sin(ang))
        arm(hi, (sd[0] * r * 0.6, sd[1] * r * 0.6, z), sd, out, up, ar, SAG, 10)
        b0 = (sd[0] * r * 0.6, sd[1] * r * 0.6, z); el = (b0[0] + sd[0] * out, b0[1] + sd[1] * out, z + ar)
        if n < 3:
            lo.tube([b0, el, (el[0], el[1], z + up)], [ar * 0.8, ar, ar * 0.8], SAG, 3, tip=True)
        hi.bud((b0[0] + sd[0] * out, b0[1] + sd[1] * out, z + up + ar * 0.55), 0.17, 0.12, 0.05, 0xf6eed4, 5)
    for k in range(5):                                              # a crown of cream flowers (late spring in the Sonoran)
        a = k / 5 * TAU; p = (0.04 + math.cos(a) * r * 0.48, math.sin(a) * r * 0.48, h + 0.18)
        hi.bud(p, 0.17, 0.11, 0.12, 0xf6eed4, 5); hi.bud((p[0], p[1], p[2] + 0.08), 0.06, 0.07, 0.02, 0xf0c030, 3)
    return hi, lo
def saguaro(): return saguaro_(41, 8.0, 0.55, [(3.0, 0.2, 1.25, 2.6, 0.38), (3.8, 3.4, 1.05, 2.2, 0.34)])
def saguaro2(): return saguaro_(42, 10.0, 0.6, [(3.4, 0.4, 1.35, 3.4, 0.4), (4.4, 2.6, 1.1, 2.4, 0.36), (5.0, 4.6, 1.2, 2.9, 0.37), (6.6, 1.5, 0.85, 1.4, 0.3)])
def saguaro3(): return saguaro_(43, 6.5, 0.5, [])     # a young one, no arms yet
def barrel():
    hi = Tree(44); lo = Tree(44)
    hi.ribbed([(0, 0, -0.2), (0, 0, 0.18), (0, 0, 0.55), (0, 0, 0.95), (0, 0, 1.35), (0.02, 0, 1.6)], [0.44, 0.62, 0.7, 0.65, 0.54, 0.34], 0x628c48, 14, tip=0xf0b040, depth=0.2, groove=0.62)
    lo.ribbed([(0, 0, -0.2), (0, 0, 0.8), (0.02, 0, 1.6)], [0.5, 0.68, 0.38], 0x628c48, 6, tip=0xf0b040)
    for k in range(6):   # a ring of flame-coloured flowers on top
        a = k / 6 * TAU; hi.bud((math.cos(a) * 0.24, math.sin(a) * 0.24, 1.8), 0.13, 0.17, 0.08, 0xf4cc30 if k % 2 else 0xe86c2c, 5)
    for k in range(10):  # hooked red spines round the crown
        a = k / 10 * TAU + 0.2; p = Vector((math.cos(a) * 0.5, math.sin(a) * 0.5, 1.43))
        hi.tube([p, p + Vector((math.cos(a) * 0.2, math.sin(a) * 0.2, 0.22))], [0.035, 0.015], 0xd8703c, 3, tip=True)
    return hi, lo
def pricklypear():
    hi = Tree(45); lo = Tree(45); G = 0x6c9846
    # (base, width, height, yaw, tilt): each pad sprouts from the rim of the one below
    pads = [((0, 0, -0.05), 0.95, 1.05, 0.1, 0.0), ((0.28, 0.05, 0.64), 0.82, 0.95, 0.5, 0.5), ((-0.28, 0.05, 0.6), 0.82, 0.92, -0.5, -0.55),
            ((0.02, 0.18, 0.78), 0.7, 0.85, 1.4, 0.1), ((0.6, 0.22, 1.28), 0.68, 0.8, 0.2, 0.45), ((-0.62, -0.12, 1.2), 0.7, 0.82, -0.3, -0.3),
            ((0.45, -0.1, 0.35), 0.6, 0.68, 2.3, 0.9), ((-0.02, 0.22, 1.42), 0.55, 0.7, 0.9, -0.15)]
    for n, (b, w, h, yaw, tilt) in enumerate(pads):
        q = hi.pad(b, w, h, 0.1, yaw, tilt, G if n % 2 else 0x609040, 14)
        for j, (u, v) in enumerate(((-0.2, 0.34), (0.18, 0.5), (-0.02, 0.72))):      # pale spine tufts, front and back
            for y in (-0.085, 0.085): hi.bud(q(u * w, y, v * h), 0.028, 0.035, 0.025, 0xf4ecc4, 3)
        if n >= 3:
            for j, a in enumerate((0.95, 1.57, 2.2)):                                # magenta tunas and a yellow bloom
                p = q(w * 0.5 * math.cos(a), 0, h * 0.5 * (1 + math.sin(a)) + 0.05)
                if j == 1 and n % 2: hi.bud(p, 0.13, 0.11, 0.06, 0xf6d234, 5)
                else: hi.bud(p, 0.085, 0.14, 0.09, 0xc4306a, 4)
        if n < 6:
            qq = lo.pad(b, w, h, 0.1, yaw, tilt, G, 6)
    for b, w, h, yaw, tilt in pads[3:6]:
        M = Matrix.Rotation(yaw, 3, 'Z') @ Matrix.Rotation(tilt, 3, 'Y'); lo.bud(Vector(b) + M @ Vector((0, 0, h)), 0.11, 0.13, 0.05, 0xc4306a, 3)
    return hi, lo
def cholla():
    hi = Tree(46); lo = Tree(46); r = hi.r
    hi.tube([(0, 0, -0.2), (0.0, 0, 0.3), (0.12, 0.05, 0.95), (0.1, 0, 1.6)], [0.32, 0.2, 0.17, 0.15], 0x6e5a3c, 7, flute=0.2, flare=0.4, stripe=0.25)
    lo.tube([(0, 0, -0.2), (0.1, 0, 1.6)], [0.22, 0.15], 0x6e5a3c, 4)
    joints = [((0.1, 0, 1.6), (0.7, 0.2, 2.2)), ((0.1, 0, 1.6), (-0.5, -0.3, 2.3)), ((0.1, 0, 1.6), (0.1, 0.55, 2.4)), ((0.05, 0, 1.1), (0.6, -0.5, 1.5)),
              ((0.7, 0.2, 2.2), (1.0, 0.3, 2.8)), ((0.7, 0.2, 2.2), (0.6, -0.2, 2.75)), ((-0.5, -0.3, 2.3), (-0.8, -0.2, 2.85)), ((0.1, 0.55, 2.4), (0.0, 0.8, 2.9)),
              ((0.6, -0.5, 1.5), (0.95, -0.7, 1.95)), ((-0.5, -0.3, 2.3), (-0.3, -0.75, 2.7))]
    for n, (a, b) in enumerate(joints):   # the fat, fuzzy pale-gold joints of a teddy-bear cholla
        a, b = Vector(a), Vector(b); d = b - a
        hi.ribbed([a, a + d * 0.3, a + d * 0.75, b], [0.1, 0.19, 0.18, 0.11], 0xc4b45c, 6, tip=0xfaf2c0, depth=0.3, groove=0.78)
        x = d.cross(UP).normalized(); y = d.cross(x).normalized()
        for k in range(3):                                                     # a halo of spine stars
            an = k * 1.9 + n; o = x * math.cos(an) + y * math.sin(an); p = a + d * (0.27 + 0.26 * k) + o * 0.15
            hi.tube([p, p + o * 0.14], [0.035, 0.012], 0xfaf0bc, 3, tip=True)
        if n < 7: lo.tube([a, a + d * 0.5, b], [0.11, 0.2, 0.11], 0xc4b45c, 3, tip=True) if n < 2 else lo.tube([a, b], [0.19, 0.13], 0xc4b45c, 3, tip=True)
    return hi, lo
def ocotillo():
    hi = Tree(47); lo = Tree(47); r = hi.r
    for k in range(13):   # long whipping canes from one root, leafy and thorned, each tipped with a flame of flowers
        a = k / 13 * TAU + r.uniform(-0.2, 0.2); lean = r.uniform(0.14, 0.34); L = r.uniform(4.2, 6.2)
        o = Vector((math.cos(a), math.sin(a), 0)); tip = o * (L * lean) + Vector((0, 0, L))
        m1 = o * (L * lean * 0.15) + Vector((0, 0, L * 0.32)); m2 = o * (L * lean * 0.5) + Vector((-o.y, o.x, 0)) * r.uniform(-0.25, 0.25) + Vector((0, 0, L * 0.68))
        hi.tube([(0, 0, -0.1), m1, m2, tip], [0.09, 0.066, 0.048, 0.025], 0x6e7040, 4, 0.5)
        for j, p in enumerate((m1.lerp(m2, 0.3), m2.lerp(tip, 0.1), m2.lerp(tip, 0.6))):
            hi.bud(p, 0.11, 0.09, 0.09, 0x6c9038, 3, 0.5)
        d = (tip - m2).normalized()
        hi.bud(tip + Vector((0, 0, 0.12)), 0.12, 0.42, 0.14, 0xec4c28, 4, 0.5)
        hi.bud(tip + d * 0.02 + o * 0.12 + Vector((0, 0, -0.08)), 0.08, 0.2, 0.08, 0xf87830, 3, 0.5)
        if k % 3 == 0:
            lo.tube([(0, 0, -0.1), m2, tip], [0.09, 0.055, 0.03], 0x6e7040, 3, 0.5); lo.bud(tip + Vector((0, 0, 0.1)), 0.13, 0.4, 0.1, 0xec4c28, 3, 0.5)
    return hi, lo

# triangle counts of the models before the rework; the budget is 1.6x these
BEFORE = {'whiteoak': (768, 36), 'sugarmaple': (748, 36), 'elm': (788, 56), 'cottonwood': (848, 36), 'tuliptree': (668, 36), 'sycamore': (888, 36),
  'burroak': (804, 36), 'liveoak': (1720, 70), 'baldcypress': (648, 36), 'magnolia': (544, 28), 'longleaf': (680, 36), 'slashpine': (968, 36),
  'redpine': (1064, 36), 'pitchpine': (944, 36), 'scruboak': (560, 20), 'whitecedar': (108, 26), 'hemlock': (120, 26), 'tamarack': (94, 26),
  'redcedar': (94, 26), 'whitepine': (1740, 28), 'birch': (792, 36), 'fanpalm': (568, 36), 'palmetto': (828, 36), 'willow': (1008, 40),
  'saguaro': (756, 72), 'saguaro2': (1196, 96), 'saguaro3': (316, 24), 'barrel': (408, 60), 'pricklypear': (940, 60), 'cholla': (760, 76), 'ocotillo': (520, 84)}

SPECIES = {'whiteoak': whiteoak, 'sugarmaple': sugarmaple, 'elm': elm, 'cottonwood': cottonwood, 'tuliptree': tuliptree, 'sycamore': sycamore,
  'burroak': burroak, 'liveoak': liveoak, 'baldcypress': baldcypress, 'magnolia': magnolia, 'longleaf': longleaf, 'slashpine': slashpine,
  'redpine': redpine, 'pitchpine': pitchpine, 'scruboak': scruboak, 'whitecedar': whitecedar, 'hemlock': hemlock, 'tamarack': tamarack,
  'redcedar': redcedar, 'whitepine': whitepine, 'birch': birch, 'fanpalm': fanpalm, 'palmetto': palmetto, 'willow': willow,
  'saguaro': saguaro, 'saguaro2': saguaro2, 'saguaro3': saguaro3, 'barrel': barrel, 'pricklypear': pricklypear, 'cholla': cholla, 'ocotillo': ocotillo}

def to_object(name, d):
    """a Blender object with the vertex colours, for the preview render"""
    me = bpy.data.meshes.new(name); me.from_pydata([(x, -z, y) for (x, y, z) in d['v']], [], d['f']); me.update()
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(d['c']): ca.data[i].color = (c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2, 1)
    for p in me.polygons: p.use_smooth = False
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    out = {}; over = 0
    for name, f in SPECIES.items():
        hi, lo = f(); out[name] = {'l0': hi.data(), 'l1': lo.data()}
        o0, o1 = BEFORE[name]; n0, n1 = len(hi.F), len(lo.F)
        bad = n0 > min(2000, o0 * 1.6) or n1 > min(100, o1 * 1.6); over += bad
        print('%-12s l0 %4d (%.2fx)  l1 %3d (%.2fx)%s' % (name, n0, n0 / o0, n1, n1 / o1, '  OVER' if bad else ''))
    print('OVER BUDGET: %d' % over if over else 'ALL WITHIN BUDGET')
    if True:
        pass
    json.dump(out, open(a[0], 'w'))
    if len(a) > 1:   # a preview sheet: every species in a row, LOD0 in front, LOD1 behind
        bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
        mat = bpy.data.materials.new('v'); mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = 0.9
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; nt.links.new(vc.outputs['Color'], bs.inputs['Base Color'])
        import os; only = os.environ.get('ONLY'); names = [n for n in SPECIES if not only or n in only.split(',')]; cols = 8
        for i, n in enumerate(names):
            for lod, dy in (('l0', 0), ('l1', 16)):
                ob = to_object(n + lod, out[n][lod]); ob.data.materials.append(mat); ob.location = ((i % cols) * 13 - 45, dy + (i // cols) * 40, 0)
        g = bpy.data.meshes.new('g'); g.from_pydata([(-80, -20, 0), (80, -20, 0), (80, 140, 0), (-80, 140, 0)], [], [(0, 1, 2, 3)]); go = bpy.data.objects.new('g', g); sc.collection.objects.link(go)
        gm = bpy.data.materials.new('gm'); gm.use_nodes = True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.25, 0.22, 0.16, 1); g.materials.append(gm)
        sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 4; so = bpy.data.objects.new('s', sun); sc.collection.objects.link(so); so.rotation_euler = (math.radians(50), 0, math.radians(-30))
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.6, 0.7, 0.85, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.8
        cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 112 if not only else 80; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
        co.location = (0, -70, 70) if not only else (-6, -40, 30); co.rotation_euler = (math.radians(62), 0, 0)
        sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.render.resolution_x = 1600; sc.render.resolution_y = 1000; sc.render.filepath = a[1]
        bpy.ops.render.render(write_still=True); print('preview', a[1])
