# Sundown Reach (0.51): region trees modelled in Blender. Every species is built from Blender's own mesh primitives
# (bmesh cones and icospheres), shaped with Blender's noise, coloured per vertex, and written at two levels of detail:
# LOD0 for trees near the camera, LOD1 (a few dozen faces) for the rest. Each vertex also carries a "leaf" value:
# 0 bark (never tinted, never sways), 1 foliage (tinted per tree, sways), 0.5 moss (keeps its grey, sways).
# Usage: python3 make_trees.py out.json [preview.png]   (runs with the bpy module or blender -b -P)
import bpy, bmesh, json, math, random, sys
from mathutils import Matrix, Vector, noise

def col(h): return ((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255

class Tree:
    """collects parts: each part is a little bmesh made by a Blender operator, transformed and recoloured"""
    def __init__(self, seed): self.V = []; self.F = []; self.C = []; self.L = []; self.r = random.Random(seed); self.seed = seed
    def _add(self, bm, c, leaf, jitter=0.0, disp=0.0, dscale=1.0, shade=0.12):
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        base = len(self.V); r = self.r
        for v in bm.verts:
            p = v.co.copy()
            if disp:
                n = noise.noise(p * dscale + Vector((self.seed * 1.7, 0.3, 0.7)))
                p += v.normal * (n * disp)
            if jitter: p += Vector((r.uniform(-jitter, jitter), r.uniform(-jitter, jitter), r.uniform(-jitter, jitter)))
            self.V.append((p.x, p.y, p.z))
            k = 1.0 + r.uniform(-shade, shade) + (0.06 if leaf and v.normal.z > 0.3 else 0)
            self.C.append(tuple(min(1.0, ch * k) for ch in c)); self.L.append(leaf)
        for f in bm.faces: self.F.append(tuple(base + v.index for v in f.verts))
        bm.free()
    def cyl(self, p0, p1, r0, r1, c, seg=6, leaf=0.0, jitter=0.0):
        """a tapered trunk or limb from p0 to p1"""
        p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; L = d.length
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=True, segments=seg, radius1=r0, radius2=r1, depth=L)
        q = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=Matrix.Translation((p0 + p1) / 2) @ q, verts=bm.verts)
        bm.normal_update(); self._add(bm, col(c) if isinstance(c, int) else c, leaf, jitter, shade=0.06)
    def blob(self, p, s, c, sub=1, leaf=1.0, disp=0.25, dscale=0.9, rot=0.0):
        """a lumpy crown mass: an icosphere scaled to (sx, sy, sz) and pushed in and out by noise"""
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub + 1, radius=1.0)   # sub 0: 20 faces, sub 1: 80
        sx, sy, sz = s if isinstance(s, (tuple, list)) else (s, s, s)
        bmesh.ops.transform(bm, matrix=Matrix.Translation(p) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Diagonal((sx, sy, sz, 1)), verts=bm.verts)
        bm.normal_update(); self._add(bm, col(c) if isinstance(c, int) else c, leaf, 0, disp * min(sx, sy, sz), dscale)
    def cone(self, p, r, h, c, seg=7, leaf=1.0, r2=0.0, disp=0.0, tilt=(0, 0)):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=True, segments=seg, radius1=r, radius2=r2, depth=h)
        m = Matrix.Translation(Vector(p) + Vector((0, 0, h / 2))) @ Matrix.Rotation(tilt[0], 4, 'X') @ Matrix.Rotation(tilt[1], 4, 'Y')
        bmesh.ops.transform(bm, matrix=m, verts=bm.verts); bm.normal_update(); self._add(bm, col(c) if isinstance(c, int) else c, leaf, 0, disp, 1.3)
    def frond(self, base, ang, length, droop, w, c, leaf=1.0):
        """a palm frond: a thin bent blade made of a stretched cone"""
        pts = [Vector(base)]
        for k in range(1, 4):
            t = k / 3; pts.append(Vector(base) + Vector((math.cos(ang) * length * t, math.sin(ang) * length * t, 0.6 * t - droop * t * t)))
        for a, b in zip(pts, pts[1:]): self.cyl(a, b, w * (1.2 - 0.3 * pts.index(a)), w * 0.4, c, 3, leaf)
    def moss(self, pts, c=0x8a9078, L=(1.2, 2.6)):
        for (x, y, z) in pts:
            l = self.r.uniform(*L); self.cone((x, y, z - l), 0.04, l, c, 4, 0.5, r2=0.24)   # thin at the bottom, wide where it hangs from
            # cone apex points up: flip by building downwards (tip at the bottom reads as a hanging strand)
    def ribbed(self, path, radii, c, ribs=10, leaf=0.0, depth=0.12, tip=None, groove=0.72, cap=True):
        """0.60 a ribbed cactus column along a path of points: every ring alternates ridge and groove, the grooves
        shaded darker, the top closed with a pale cap of spines (tip colour)"""
        bm = bmesh.new(); n = ribs * 2; rings = []
        cc = col(c) if isinstance(c, int) else c; dark = tuple(ch * groove for ch in cc); tc = col(tip) if isinstance(tip, int) else (tip or cc)
        pts = [Vector(p) for p in path]
        up = Vector((0, 0, 1))
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            a = Vector((1, 0, 0)) if abs(d.dot(Vector((1, 0, 0)))) < 0.9 else Vector((0, 1, 0))
            u = d.cross(a).normalized(); v = d.cross(u).normalized()
            r = radii[i]; ring = []
            for k in range(n):
                ang = k / n * 6.2832; rr = r * (1.0 if k % 2 == 0 else 1.0 - depth)
                ring.append(bm.verts.new(p + (u * math.cos(ang) + v * math.sin(ang)) * rr))
            rings.append(ring)
        for a, b in zip(rings, rings[1:]):
            for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
        top = bm.verts.new(pts[-1] + (pts[-1] - pts[-2]).normalized() * radii[-1] * 0.55)
        for k in range(n): bm.faces.new((rings[-1][k], rings[-1][(k + 1) % n], top))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update()
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        base = len(self.V); r = self.r; idx = {}
        for i, ring in enumerate(rings):
            for k, vv in enumerate(ring):
                idx[vv] = len(self.V); self.V.append(tuple(vv.co))
                ch = cc if k % 2 == 0 else dark
                if i == len(rings) - 1: ch = tuple(0.85 * a + 0.15 * b for a, b in zip(ch, tc))
                j = 1.0 + r.uniform(-0.05, 0.05); self.C.append(tuple(min(1.0, x * j) for x in ch)); self.L.append(leaf)
        idx[top] = len(self.V); self.V.append(tuple(top.co)); self.C.append(tc); self.L.append(leaf)
        for f in bm.faces: self.F.append(tuple(idx[v] for v in f.verts))
        bm.free()
    def data(self):
        # Blender is Z up; the game is Y up: (x, y, z) -> (x, z, -y)
        return {'v': [(x, z, -y) for (x, y, z) in self.V], 'f': self.F, 'c': self.C, 'l': self.L}

def crown_ring(t, n, rad, y, s, c, jit=0.3, sub=1, disp=0.25):
    for i in range(n):
        a = i / n * 6.283 + t.r.uniform(-jit, jit); rr = rad * t.r.uniform(0.75, 1.1)
        t.blob((math.cos(a) * rr, math.sin(a) * rr, y + t.r.uniform(-0.4, 0.4)), tuple(v * t.r.uniform(0.8, 1.15) for v in s), c, sub, 1.0, disp)

def limbs(t, y0, n, L, up, r, c, seg=5):
    ends = []
    for i in range(n):
        a = i / n * 6.283 + t.r.uniform(-0.4, 0.4); l = L * t.r.uniform(0.8, 1.15)
        e = (math.cos(a) * l, math.sin(a) * l, y0 + up * t.r.uniform(0.7, 1.2)); t.cyl((0, 0, y0), e, r, r * 0.45, c, seg); ends.append(e)
    return ends

# ---------------- species: each returns (LOD0, LOD1) ----------------
BARK, BARKD, BARKG, BARKR = 0x5a4836, 0x46382a, 0x8a8478, 0x7a4a32
def broadleaf(seed, trunk_h, trunk_r, crown_y, crown_r, crown_h, leafc, barkc=BARK, nlimbs=4, blobs=6, top=True, vase=0.0):
    hi = Tree(seed); lo = Tree(seed)
    hi.cyl((0, 0, -0.3), (0, 0, trunk_h), trunk_r, trunk_r * 0.6, barkc, 7)
    ends = limbs(hi, trunk_h * 0.75, nlimbs, crown_r * (0.55 + vase * 0.3), crown_h * (0.25 + vase * 0.4), trunk_r * 0.5, barkc)
    for e in ends: hi.blob((e[0] * 1.05, e[1] * 1.05, e[2] + crown_h * 0.15), (crown_r * 0.55, crown_r * 0.55, crown_h * 0.42), leafc, 1, 1.0, 0.3)
    crown_ring(hi, blobs - nlimbs, crown_r * 0.45, crown_y, (crown_r * 0.5, crown_r * 0.5, crown_h * 0.38), leafc)
    if top: hi.blob((0, 0, crown_y + crown_h * 0.35), (crown_r * 0.6, crown_r * 0.6, crown_h * 0.4), leafc, 1, 1.0, 0.3)
    lo.cyl((0, 0, -0.3), (0, 0, trunk_h + 0.5), trunk_r, trunk_r * 0.6, barkc, 4)
    lo.blob((0, 0, crown_y + crown_h * 0.1), (crown_r * 0.95, crown_r * 0.95, crown_h * 0.6), leafc, 0, 1.0, 0.15)
    if vase: lo.blob((0, 0, crown_y + crown_h * 0.4), (crown_r * 1.05, crown_r * 1.05, crown_h * 0.35), leafc, 0, 1.0, 0.1)
    return hi, lo

def whiteoak(): return broadleaf(11, 3.6, 0.42, 6.4, 4.0, 4.6, 0x4e6a32, BARK, 5, 7)
def sugarmaple(): return broadleaf(12, 4.0, 0.34, 7.2, 3.2, 6.0, 0x547236, 0x6a5a4a, 4, 7)
def elm(): return broadleaf(13, 6.0, 0.36, 9.6, 4.4, 3.8, 0x557437, 0x5e5044, 6, 7, True, vase=1.0)
def cottonwood(): return broadleaf(14, 5.2, 0.55, 9.6, 5.0, 6.4, 0x6a8a3e, 0x8a8070, 5, 8)
def tuliptree(): return broadleaf(15, 7.0, 0.38, 11.0, 2.8, 7.4, 0x5a7c34, 0x6a6052, 4, 6)
def sycamore():
    hi, lo = broadleaf(16, 5.0, 0.44, 8.6, 4.2, 5.0, 0x6a8a40, 0xd8d0c0, 5, 6)
    for k in range(10):           # the mottled bark: brown and olive patches on the pale trunk
        z = hi.r.uniform(0.5, 4.5); a = hi.r.uniform(0, 6.28); hi.blob((math.cos(a) * 0.38, math.sin(a) * 0.38, z), (0.18, 0.18, 0.35), hi.r.choice([0x8a7a5a, 0x6a6a4a]), 0, 0.0, 0)
    return hi, lo
def burroak():
    hi = Tree(17); lo = Tree(17)
    hi.cyl((0, 0, -0.3), (0.2, 0, 3.2), 0.55, 0.42, BARKD, 7)
    ends = []
    for i in range(6):            # gnarled, crooked, horizontal limbs
        a = i * 1.05 + hi.r.uniform(-0.3, 0.3); m = (math.cos(a) * 2.0, math.sin(a) * 2.0, 3.6 + hi.r.uniform(0, 1)); e = (math.cos(a + 0.4) * 4.2, math.sin(a + 0.4) * 4.2, m[2] + hi.r.uniform(0.2, 1.6))
        hi.cyl((0.2, 0, 3.0), m, 0.26, 0.2, BARKD, 5); hi.cyl(m, e, 0.2, 0.1, BARKD, 4); ends.append(e)
    for e in ends: hi.blob((e[0], e[1], e[2] + 0.6), (1.9, 1.9, 1.2), 0x4a6430, 1, 1.0, 0.35)
    hi.blob((0, 0, 6.0), (2.6, 2.6, 1.6), 0x4a6430, 1, 1.0, 0.35)
    lo.cyl((0, 0, -0.3), (0, 0, 3.6), 0.55, 0.4, BARKD, 4); lo.blob((0, 0, 5.4), (4.6, 4.6, 2.2), 0x4a6430, 0, 1.0, 0.15)
    return hi, lo
def liveoak():
    hi = Tree(18); lo = Tree(18)
    hi.cyl((0, 0, -0.3), (0, 0, 2.6), 0.85, 0.6, 0x5e5248, 8)
    ends = []
    for i in range(6):            # long limbs that reach out sideways and dip
        a = i * 1.047 + hi.r.uniform(-0.25, 0.25); m = (math.cos(a) * 3.0, math.sin(a) * 3.0, 3.6); e = (math.cos(a) * 6.4, math.sin(a) * 6.4, 3.2 + hi.r.uniform(-0.4, 0.8))
        hi.cyl((0, 0, 2.4), m, 0.42, 0.32, 0x5e5248, 6); hi.cyl(m, e, 0.32, 0.14, 0x5e5248, 5); ends.append(e); ends.append(m)
    for e in ends: hi.blob((e[0], e[1], e[2] + 1.3), (2.3, 2.3, 1.2), 0x40603a, 1, 1.0, 0.3)
    hi.blob((0, 0, 5.6), (3.6, 3.6, 1.5), 0x48683c, 1, 1.0, 0.3)
    hi.moss([(e[0] * k, e[1] * k, e[2] + 0.4) for e in ends for k in (0.7, 1.0)])
    lo.cyl((0, 0, -0.3), (0, 0, 3.0), 0.85, 0.6, 0x5e5248, 5); lo.blob((0, 0, 4.6), (7.0, 7.0, 2.2), 0x44643a, 0, 1.0, 0.15)
    for k in range(5): a = k * 1.26; lo.cone((math.cos(a) * 4.5, math.sin(a) * 4.5, 1.6), 0.5, 1.8, 0x8a9078, 3, 0.5)
    return hi, lo
def baldcypress():
    hi = Tree(19); lo = Tree(19)
    hi.cyl((0, 0, -0.3), (0, 0, 1.6), 1.0, 0.42, 0x7a6e60, 9)          # the flared, buttressed foot
    for k in range(6): a = k * 1.05; hi.cyl((math.cos(a) * 0.6, math.sin(a) * 0.6, -0.2), (math.cos(a) * 0.15, math.sin(a) * 0.15, 1.4), 0.3, 0.1, 0x7a6e60, 4)
    hi.cyl((0, 0, 1.4), (0, 0, 10.5), 0.42, 0.2, 0x7a6e60, 6)
    for k in range(3): a = hi.r.uniform(0, 6.28); hi.cone((math.cos(a) * 2.2, math.sin(a) * 2.2, -0.2), 0.22, 0.9, 0x6a5e50, 5, 0.0, 0.06)   # cypress knees
    for (y, s) in [(7.0, 2.6), (8.4, 3.0), (9.8, 3.4), (10.9, 2.6)]:      # flat, feathery layers
        hi.blob((hi.r.uniform(-0.5, 0.5), hi.r.uniform(-0.5, 0.5), y), (s, s * 0.9, 0.8), 0x56763c, 1, 1.0, 0.35)
    hi.moss([(math.cos(a) * 2.4, math.sin(a) * 2.4, 8.0 + (i % 2) * 1.4) for i, a in enumerate([k * 0.9 for k in range(7)])])
    lo.cyl((0, 0, -0.3), (0, 0, 9.5), 0.8, 0.22, 0x7a6e60, 4); lo.blob((0, 0, 9.4), (3.2, 3.0, 1.8), 0x56763c, 0, 1.0, 0.1)
    return hi, lo
def magnolia():
    hi = Tree(20); lo = Tree(20)
    hi.cyl((0, 0, -0.3), (0, 0, 2.2), 0.32, 0.26, 0x5a5048, 6)
    for (y, s) in [(2.8, 2.6), (4.4, 2.2), (5.9, 1.6), (7.0, 0.9)]: hi.blob((0, 0, y), (s, s, 1.2), 0x2a4428, 1, 1.0, 0.2, 1.6)
    for k in range(10): a = k * 0.63; y = 2.6 + (k % 4) * 1.1; rr = 2.4 - (k % 4) * 0.45; hi.blob((math.cos(a) * rr, math.sin(a) * rr, y), 0.28, 0xf2eee2, 0, 0.0, 0)
    lo.cyl((0, 0, -0.3), (0, 0, 2), 0.32, 0.26, 0x5a5048, 4); lo.cone((0, 0, 1.6), 2.7, 6.2, 0x2a4428, 6)
    return hi, lo
def tuftpine(seed, h, tufts, crown_r, leafc, barkc=0x6a5040, bare=0.72, tufty=1.1):
    hi = Tree(seed); lo = Tree(seed)
    hi.cyl((0, 0, -0.3), (0, 0, h), 0.34, 0.16, barkc, 6)
    for i in range(tufts):
        a = i / tufts * 6.283 + hi.r.uniform(-0.3, 0.3); z = h * (bare + (1 - bare) * i / tufts) + hi.r.uniform(-0.3, 0.3); l = crown_r * hi.r.uniform(0.6, 1.1)
        e = (math.cos(a) * l, math.sin(a) * l, z + 0.4); hi.cyl((0, 0, z - 0.2), e, 0.12, 0.06, barkc, 4)
        hi.blob(e, (tufty, tufty, tufty * 0.7), leafc, 1, 1.0, 0.45, 1.6)
    hi.blob((0, 0, h + 0.4), (tufty * 1.1, tufty * 1.1, tufty * 0.9), leafc, 1, 1.0, 0.45, 1.6)
    lo.cyl((0, 0, -0.3), (0, 0, h), 0.34, 0.16, barkc, 4); lo.blob((0, 0, h * (bare + 1) / 2 + 0.6), (crown_r * 1.1, crown_r * 1.1, h * (1 - bare) * 0.7 + 1), leafc, 0, 1.0, 0.2)
    return hi, lo
def longleaf(): return tuftpine(21, 13.0, 6, 1.8, 0x4a6a34, 0x6a5040, 0.8, 1.0)
def slashpine(): return tuftpine(22, 12.0, 9, 2.6, 0x3e5e30, 0x5e4a3a, 0.62, 1.3)
def redpine(): return tuftpine(23, 14.0, 10, 2.4, 0x34522c, BARKR, 0.6, 1.35)
def pitchpine():
    hi = Tree(24); lo = Tree(24)
    pts = [(0, 0, -0.3), (0.3, 0.1, 2.2), (-0.2, 0.3, 4.2), (0.4, -0.1, 6.0), (0.1, 0.2, 7.4)]
    for a, b in zip(pts, pts[1:]): hi.cyl(a, b, 0.26 - 0.04 * pts.index(a), 0.22 - 0.04 * pts.index(a), BARKD, 6)
    for i in range(8):
        p = pts[1 + i % 4]; a = i * 0.8 + hi.r.uniform(-0.4, 0.4); e = (p[0] + math.cos(a) * 1.6, p[1] + math.sin(a) * 1.6, p[2] + hi.r.uniform(0, 0.8))
        hi.cyl(p, e, 0.1, 0.05, BARKD, 4); hi.blob(e, (0.9, 0.9, 0.6), 0x466430, 1, 1.0, 0.5, 1.8)
    hi.blob(pts[-1], (1.1, 1.1, 0.8), 0x466430, 1, 1.0, 0.5, 1.8)
    lo.cyl((0, 0, -0.3), (0, 0, 6.5), 0.26, 0.14, BARKD, 4); lo.blob((0, 0, 5.6), (2.0, 2.0, 2.0), 0x466430, 0, 1.0, 0.25)
    return hi, lo
def scruboak():
    hi = Tree(25); lo = Tree(25)
    for k in range(5): a = k * 1.26; hi.cyl((math.cos(a) * 0.3, math.sin(a) * 0.3, -0.2), (math.cos(a) * 0.8, math.sin(a) * 0.8, 1.4), 0.07, 0.04, BARK, 4)
    for k in range(5): a = k * 1.26 + 0.3; hi.blob((math.cos(a) * 0.8, math.sin(a) * 0.8, 1.5 + (k % 2) * 0.3), (0.8, 0.8, 0.6), 0x52683a, 1, 1.0, 0.35)
    hi.blob((0, 0, 1.9), (0.9, 0.9, 0.7), 0x52683a, 1, 1.0, 0.35)
    lo.blob((0, 0, 1.3), (1.7, 1.7, 1.1), 0x52683a, 0, 1.0, 0.15)
    return hi, lo
def spire(seed, h, r, leafc, barkc, tiers=5, seg=8, lean=0.0, gold=False):
    hi = Tree(seed); lo = Tree(seed)
    hi.cyl((0, 0, -0.3), (0, 0, h * 0.95), r * 0.14, r * 0.04, barkc, 6)
    for i in range(tiers):
        t = i / tiers; rr = r * (1 - t * 0.78); z = h * (0.18 + t * 0.7)
        hi.cone((hi.r.uniform(-lean, lean), hi.r.uniform(-lean, lean), z), rr, h * 0.32 * (1 - t * 0.35), leafc, seg, 1.0, 0.0, rr * 0.12)
    lo.cyl((0, 0, -0.3), (0, 0, h * 0.3), r * 0.14, r * 0.1, barkc, 4); lo.cone((0, 0, h * 0.16), r, h * 0.86, leafc, 5)
    return hi, lo
def whitecedar(): return spire(26, 11.0, 1.4, 0x2e4a3e, 0x6a625a, 6, 7)
def hemlock(): return spire(27, 13.0, 3.2, 0x2a4632, 0x5a4636, 6, 8, 0.25)
def tamarack(): return spire(28, 8.0, 1.6, 0xc8a040, 0x5a4a3a, 5, 7)
def redcedar(): return spire(29, 7.0, 1.8, 0x34503a, 0x7a4a34, 5, 7, 0.2)
def whitepine():
    hi = Tree(30); lo = Tree(30)
    hi.cyl((0, 0, -0.3), (0, 0, 14.5), 0.48, 0.14, 0x5a4a3a, 7)
    for (z, s, n) in [(5.5, 3.4, 5), (8.0, 3.0, 5), (10.4, 2.4, 4), (12.6, 1.8, 3), (14.4, 1.0, 1)]:
        for i in range(n):        # windswept tiers: plates of needles held out on level limbs, heavier on one side
            a = i / max(n, 1) * 6.283 + hi.r.uniform(-0.3, 0.3); l = s * (1.0 + 0.35 * math.cos(a)); e = (math.cos(a) * l, math.sin(a) * l, z)
            if n > 1: hi.cyl((0, 0, z - 0.3), e, 0.14, 0.06, 0x5a4a3a, 4)
            hi.blob((e[0] * 0.8, e[1] * 0.8, z + 0.3), (s * 0.7, s * 0.7, 0.7), 0x3a5c34, 1, 1.0, 0.4, 1.4)
    lo.cyl((0, 0, -0.3), (0, 0, 14), 0.48, 0.14, 0x5a4a3a, 4); lo.cone((0, 0, 4.5), 3.6, 10.5, 0x3a5c34, 6)
    return hi, lo
def birch():
    hi = Tree(31); lo = Tree(31)
    for k, (dx, dy) in enumerate([(0, 0), (0.6, 0.3), (-0.4, 0.5)]):     # a clump of white stems with black marks
        hi.cyl((dx * 0.3, dy * 0.3, -0.3), (dx, dy, 7.0 - k), 0.16, 0.08, 0xe8e4dc, 6)
        for z in (1.2, 2.6, 3.9, 5.0): hi.blob((dx * (0.3 + z / 10), dy * (0.3 + z / 10), z), (0.17, 0.17, 0.05), 0x2a2420, 0, 0.0, 0)
    crown_ring(hi, 5, 1.2, 6.2, (1.4, 1.4, 1.5), 0xd8b840, sub=1)
    hi.blob((0, 0, 7.6), (1.3, 1.3, 1.4), 0xe0c048, 1, 1.0, 0.3)
    lo.cyl((0, 0, -0.3), (0, 0, 6.5), 0.16, 0.08, 0xe8e4dc, 4); lo.blob((0, 0, 6.6), (2.2, 2.2, 2.2), 0xd8b840, 0, 1.0, 0.15)
    return hi, lo
def fanpalm():
    hi = Tree(32); lo = Tree(32)
    hi.cyl((0, 0, -0.3), (0.3, 0, 11.0), 0.36, 0.24, 0x8a6a4a, 8)
    hi.cyl((0.3, 0, 9.0), (0.3, 0, 10.8), 0.55, 0.45, 0x7a6a48, 8)        # the skirt of dead fronds
    for i in range(14): hi.frond((0.3, 0, 11.0), i / 14 * 6.283, 2.8, 1.2, 0.3, 0x4a7e3a)
    lo.cyl((0, 0, -0.3), (0.3, 0, 11.0), 0.36, 0.24, 0x8a6a4a, 4); lo.blob((0.3, 0, 11.0), (2.6, 2.6, 0.9), 0x4a7e3a, 0, 1.0, 0.1)
    return hi, lo
def palmetto():
    hi = Tree(33); lo = Tree(33)
    hi.cyl((0, 0, -0.3), (0.2, 0.1, 8.0), 0.3, 0.26, 0x7a6e5e, 7)
    for z in [k * 0.9 + 0.6 for k in range(8)]: hi.cyl((0, 0, z), (0, 0, z + 0.3), 0.34, 0.34, 0x6a5e4e, 7)   # crossed boot bases
    for i in range(16): hi.frond((0.2, 0.1, 8.0), i / 16 * 6.283, 2.4, 1.5 + (i % 3) * 0.3, 0.34, 0x4a6e36)
    lo.cyl((0, 0, -0.3), (0.2, 0.1, 8.0), 0.3, 0.26, 0x7a6e5e, 4); lo.blob((0.2, 0.1, 8.0), (2.4, 2.4, 1.2), 0x4a6e36, 0, 1.0, 0.1)
    return hi, lo
def willow():
    hi = Tree(34); lo = Tree(34)
    hi.cyl((0, 0, -0.3), (0.3, 0, 3.4), 0.5, 0.36, 0x5a5040, 7)
    ends = limbs(hi, 3.0, 5, 2.6, 2.2, 0.24, 0x5a5040)
    for e in ends:
        hi.blob((e[0], e[1], e[2] + 0.4), (1.8, 1.8, 1.2), 0x7a9a48, 1, 1.0, 0.3)
        for k in range(6): a = hi.r.uniform(0, 6.28); L = hi.r.uniform(1.8, 3.0); hi.cone((e[0] + math.cos(a) * 1.5, e[1] + math.sin(a) * 1.5, e[2] - L + 0.4), 0.06, L, 0x6a8a40, 4, 1.0, 0.32)   # drooping curtains
    lo.cyl((0, 0, -0.3), (0, 0, 3.4), 0.5, 0.36, 0x5a5040, 4); lo.cone((0, 0, 1.4), 3.8, 5.4, 0x7a9a48, 6, 1.0, 1.2)
    return hi, lo

# ---------------- 0.60: desert plants at heroic scale (the Reach and Phoenix) ----------------
SAG, SAGD, SPINE = 0x4e7a3c, 0x3e6630, 0xd8d0a0
def arm(t, base, side, out, up, r, c=SAG, ribs=10):
    """a saguaro arm: out from the trunk, a round elbow, then straight up"""
    bx, by, bz = base; sx, sy = side
    path = [(bx, by, bz), (bx + sx * out * 0.55, by + sy * out * 0.55, bz - 0.05), (bx + sx * out * 0.92, by + sy * out * 0.92, bz + r * 0.6),
            (bx + sx * out, by + sy * out, bz + r * 2.2), (bx + sx * out, by + sy * out, bz + up * 0.6), (bx + sx * out * 0.97, by + sy * out * 0.97, bz + up)]
    t.ribbed(path, [r, r, r, r, r * 0.97, r * 0.85], c, ribs, tip=SPINE)
def saguaro_(seed, h, r, arms):
    hi = Tree(seed); lo = Tree(seed)
    hi.ribbed([(0, 0, -0.4), (0, 0, h * 0.3), (0, 0, h * 0.7), (0.03, 0, h * 0.93), (0.04, 0, h)], [r * 1.05, r, r * 0.98, r * 0.92, r * 0.8], SAG, 12, tip=SPINE)
    lo.cyl((0, 0, -0.4), (0.04, 0, h + r * 0.4), r * 1.02, r * 0.6, SAG, 6)
    for (z, ang, out, up, ar) in arms:
        sd = (math.cos(ang), math.sin(ang))
        arm(hi, (sd[0] * r * 0.6, sd[1] * r * 0.6, z), sd, out, up, ar, SAG, 10)
        b0 = (sd[0] * r * 0.6, sd[1] * r * 0.6, z); el = (b0[0] + sd[0] * out, b0[1] + sd[1] * out, z + ar)
        if arms.index((z, ang, out, up, ar)) < 3: lo.cyl(b0, el, ar, ar, SAG, 3); lo.cyl(el, (el[0], el[1], z + up + ar * 0.4), ar, ar * 0.6, SAG, 3)
    # a crown of cream flowers on the tips (late spring in the Sonoran)
    for k in range(5):
        a = k / 5 * 6.283; hi.blob((0.04 + math.cos(a) * r * 0.5, math.sin(a) * r * 0.5, h + 0.12), (0.13, 0.13, 0.08), 0xf2ead0, 0, 0.0, 0.1)
    return hi, lo
def saguaro(): return saguaro_(41, 8.0, 0.55, [(3.0, 0.2, 1.25, 2.6, 0.38), (3.8, 3.4, 1.05, 2.2, 0.34)])
def saguaro2(): return saguaro_(42, 10.0, 0.6, [(3.4, 0.4, 1.35, 3.4, 0.4), (4.4, 2.6, 1.1, 2.4, 0.36), (5.0, 4.6, 1.2, 2.9, 0.37), (6.6, 1.5, 0.85, 1.4, 0.3)])
def saguaro3(): return saguaro_(43, 6.5, 0.5, [])     # a young one, no arms yet
def barrel():
    hi = Tree(44); lo = Tree(44)
    hi.ribbed([(0, 0, -0.2), (0, 0, 0.25), (0, 0, 0.85), (0, 0, 1.35), (0.02, 0, 1.6)], [0.48, 0.62, 0.64, 0.56, 0.42], 0x5a8044, 16, tip=0xc8a040, depth=0.16, groove=0.65)
    lo.ribbed([(0, 0, -0.2), (0, 0, 0.8), (0.02, 0, 1.6)], [0.5, 0.64, 0.42], 0x5a8044, 6, tip=0xc8a040)
    for k in range(6):   # a ring of yellow flowers on top
        a = k / 6 * 6.283; hi.blob((math.cos(a) * 0.22, math.sin(a) * 0.22, 1.78), (0.1, 0.1, 0.07), 0xe8c030 if k % 2 else 0xd86a30, 0, 0.0, 0.1)
    return hi, lo
def pricklypear():
    hi = Tree(45); lo = Tree(45); r = hi.r
    pads = [((0, 0, 0.45), 0.0, 0.0), ((0.35, 0, 1.15), 0.5, 0.3), ((-0.4, 0.1, 1.1), -0.6, -0.2), ((0.1, 0.25, 1.25), 0.2, 1.4), ((0.7, -0.05, 1.8), 0.9, 0.5),
            ((-0.65, 0.2, 1.75), -0.8, -0.4), ((0.25, -0.3, 1.0), -0.1, 2.3), ((-0.1, -0.35, 1.7), 0.3, 2.0)]
    for (p, tilt, rot) in pads:
        hi.blob(p, (0.5, 0.11, 0.62), 0x6a9040, 1, 0.0, 0.08, 2.0, rot)
        if pads.index((p, tilt, rot)) < 3: lo.blob(p, (0.5, 0.11, 0.62), 0x6a9040, 0, 0.0, 0.0, 1.0, rot)
    for (p, tilt, rot) in pads[3:]:   # magenta tunas along the top edge
        for k in (-1, 0, 1): hi.blob((p[0] + math.cos(rot) * 0.22 * k, p[1] + math.sin(rot) * 0.22 * k, p[2] + 0.62), (0.08, 0.08, 0.1), 0xb03060, 0, 0.0, 0.1)
    return hi, lo
def cholla():
    hi = Tree(46); lo = Tree(46)
    hi.ribbed([(0, 0, -0.2), (0.05, 0, 0.9), (0.1, 0, 1.6)], [0.2, 0.17, 0.15], 0x6a6a3a, 6, tip=0xe0d890, depth=0.1)
    lo.cyl((0, 0, -0.2), (0.1, 0, 1.6), 0.2, 0.15, 0x8a8a54, 4)
    joints = [((0.1, 0, 1.6), (0.7, 0.2, 2.2)), ((0.1, 0, 1.6), (-0.5, -0.3, 2.3)), ((0.1, 0, 1.6), (0.1, 0.55, 2.4)), ((0.05, 0, 1.1), (0.6, -0.5, 1.5)),
              ((0.7, 0.2, 2.2), (1.0, 0.3, 2.8)), ((0.7, 0.2, 2.2), (0.6, -0.2, 2.75)), ((-0.5, -0.3, 2.3), (-0.8, -0.2, 2.85)), ((0.1, 0.55, 2.4), (0.0, 0.8, 2.9)),
              ((0.6, -0.5, 1.5), (0.95, -0.7, 1.95)), ((-0.5, -0.3, 2.3), (-0.3, -0.75, 2.7))]
    for a, b in joints:   # the fuzzy pale-gold joints of a teddy-bear cholla
        hi.ribbed([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), b], [0.15, 0.16, 0.13], 0xc8bc6a, 7, tip=0xf0e8b0, depth=0.18, groove=0.8)
        if joints.index((a, b)) < 5: lo.cyl(a, b, 0.17, 0.13, 0xc8bc6a, 3)
    return hi, lo
def ocotillo():
    hi = Tree(47); lo = Tree(47); r = hi.r
    for k in range(13):   # long thorny canes from one root, each tipped with red flowers; the canes sway
        a = k / 13 * 6.283 + r.uniform(-0.2, 0.2); lean = r.uniform(0.12, 0.3); L = r.uniform(4.2, 6.2)
        tip = (math.cos(a) * L * lean, math.sin(a) * L * lean, L)
        mid = (tip[0] * 0.45, tip[1] * 0.45, L * 0.5)
        hi.cyl((0, 0, -0.1), mid, 0.07, 0.055, 0x6a5a3a, 4, 0.5); hi.cyl(mid, tip, 0.055, 0.025, 0x5a6a34, 4, 0.5)
        hi.cone((tip[0], tip[1], tip[2] - 0.05), 0.08, 0.5, 0xd8402a, 4, 0.5)
        if k % 2 == 0: lo.cyl((0, 0, -0.1), tip, 0.08, 0.03, 0x5a6a34, 3, 0.5)
    return hi, lo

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
    out = {}
    for name, f in SPECIES.items():
        hi, lo = f(); out[name] = {'l0': hi.data(), 'l1': lo.data()}
        print(name, len(hi.F), len(lo.F))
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
