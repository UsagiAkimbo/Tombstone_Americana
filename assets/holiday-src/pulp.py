# The pulp pass for the holiday sets (0.73): hand-painted vertex colour (warm sun on top, cool violet shade, painted
# occlusion, trail dust) and a chest of weird-west props that dress the decor and costume pieces. Every build script calls
# dress(m) just before a piece is finished and paint(ob) just after. Vertex colours only; no textures.
import math, random
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
from lib import lin, shade, M4

pi = math.pi
BONE, BONE_D = '#e4d8bc', '#b8a888'
HORN, HORN_T = '#c8a878', '#4a3426'
BRASS, BRASS_L = '#c89a3a', '#f0c860'
IRON = '#55525a'
LEATHER, LEATHER_D, LEATHER_L = '#8a5230', '#5a3420', '#b07444'
CROW, CROW_L = '#262230', '#46405a'
CACTUS, CACTUS_L = '#4a7a44', '#6a9a54'

# ---------------- painting ----------------
_DIRS = [Vector(d).normalized() for d in ((0, 0, 1), (0.8, 0, 0.6), (-0.8, 0, 0.6), (0, 0.8, 0.6), (0, -0.8, 0.6),
                                          (0.6, 0.6, 0.5), (-0.6, -0.6, 0.5), (0.6, -0.6, 0.5), (-0.6, 0.6, 0.5))]

def _noise(v, k=1.0):
    s = math.sin(v.x * 12.9898 * k + v.y * 78.233 * k + v.z * 37.719 * k) * 43758.5453
    return (s - math.floor(s)) - 0.5

def paint(ob, ground=True, dust=True, head=False, strength=1.0):
    """repaint an object's corner colours in place (linear space): occlusion, violet shade, warm light, gradient, dust.
    ground=True treats z = 0 as the floor (decor); head=True adds the reference head as an occluder (costumes)."""
    me = ob.data
    attr = me.color_attributes.get('Col')
    if attr is None: return ob
    verts = [v.co.copy() for v in me.vertices]
    polys = [list(p.vertices) for p in me.polygons]
    zs = [v.z for v in verts]; z0, z1 = min(zs), max(zs); H = max(0.3, z1 - z0)
    R = max(0.3, max(math.hypot(v.x, v.y) for v in verts))
    occ_v, occ_p = list(verts), list(polys)
    if head:                                    # an octahedron-ish stand-in for the head, radius 0.48
        n = len(occ_v); r = 0.46
        occ_v += [Vector(p) for p in ((r, 0, 0), (-r, 0, 0), (0, r, 0), (0, -r, 0), (0, 0, r), (0, 0, -r))]
        for a in (0, 1):
            for b in (2, 3):
                for c in (4, 5): occ_p.append([n + a, n + b, n + c])
    bvh = BVHTree.FromPolygons(occ_v, occ_p)
    reach = 0.16 if head else max(0.22, min(0.7, max(H, R) * 0.16))
    for p in me.polygons:
        nrm = p.normal; c = p.center
        for li in p.loop_indices:
            v = verts[me.loops[li].vertex_index]
            q = v.lerp(c, 0.22) + nrm * 0.012
            # occlusion: rays over the hemisphere the face looks into
            hit = 0.0; n = 0
            for d in _DIRS:
                if d.dot(nrm) < 0.05: d = (d - 2 * d.dot(nrm) * nrm).normalized()
                if d.dot(nrm) < 0.02: continue
                n += 1
                h = bvh.ray_cast(q, d, reach)
                if h[0] is not None: hit += 1.0 - 0.5 * h[3] / reach
                elif ground and d.z < 0 and q.z + d.z * reach < 0: hit += 0.6
            ao = hit / n if n else 0.0
            t = (v.z - z0) / H                  # 0 at the foot, 1 at the crown
            col = list(attr.data[li].color)
            lum = 0.3 * col[0] + 0.6 * col[1] + 0.1 * col[2]
            # painted gradient: foot darker and cooler, crown lighter and warmer
            k = 0.78 + 0.4 * t
            r, g, b = col[0] * k * (1.0 + 0.07 * t), col[1] * k, col[2] * k * (1.06 - 0.12 * t)
            if nrm.z > 0.35:                    # sun on upward faces
                w = (nrm.z - 0.35) * 0.55 * strength
                r += (r * 0.55 + 0.012) * w; g += (g * 0.42 + 0.008) * w; b += b * 0.2 * w
            under = max(0.0, -nrm.z - 0.2)
            s = min(0.85, ao * 0.95 * strength + under * 0.45)      # shade, pushed toward violet rather than grey
            r = r * (1 - 0.66 * s) + 0.006 * s; g = g * (1 - 0.73 * s) + 0.002 * s; b = b * (1 - 0.63 * s) + 0.015 * s
            if dust and ground and v.z < 0.45 and lum < 0.6:
                w = (1 - v.z / 0.45) * 0.34
                r += (0.21 - r) * w; g += (0.115 - g) * w; b += (0.052 - b) * w
            e = 1 + _noise(v) * 0.16 + _noise(c, 0.37) * 0.07       # brush strokes
            attr.data[li].color = (max(0, min(1, r * e)), max(0, min(1, g * e)), max(0, min(1, b * e)), col[3])
    return ob

# ---------------- props (front faces -Y; all sit where they are put) ----------------
def horseshoe(m, loc, s=1.0, col=BRASS, rot=(0, 0, 0)):
    """a lucky horseshoe, open at the top. 36 tris"""
    mt = M4(loc, rot)
    pts = [mt @ Vector((0.15 * s * math.cos(a), 0, 0.17 * s * math.sin(a))) for a in [pi * (0.72 + 1.56 * i / 4) for i in range(5)]]
    pts = [mt @ Vector((-0.12 * s, 0, 0.17 * s))] + pts + [mt @ Vector((0.12 * s, 0, 0.17 * s))]
    m.tube(pts, 0.038 * s, col=col, sides=3, cap=True, var=0.08)

def longhorn(m, loc, s=1.0, rot=(0, 0, 0), span=1.0):
    """a sun-bleached steer skull with long horns, facing -Y. about 70 tris"""
    mt = M4(loc, rot)
    def P(x, y, z): return tuple(mt @ Vector((x * s, y * s, z * s)))
    m.cyl(0.11 * s, 0.34 * s, r2=0.2 * s, loc=P(0, 0, -0.27), rot=rot, col=BONE, seg=6, var=0.06, scl=(1, 0.6, 1))
    m.box((0.4 * s, 0.17 * s, 0.14 * s), loc=P(0, 0, 0.11), rot=rot, col=BONE, var=0.05)
    for sx in (-1, 1):
        m.box((0.1 * s, 0.05 * s, 0.09 * s), loc=P(sx * 0.09, -0.1, 0.07), rot=rot, col='#2a2228')
        pts = [P(sx * 0.18, 0, 0.12), P(sx * 0.18 + sx * 0.3 * span, -0.02, 0.12), P(sx * 0.18 + sx * 0.54 * span, -0.05, 0.22),
               P(sx * 0.18 + sx * 0.66 * span, -0.06, 0.42)]
        m.tube(pts, [0.07 * s, 0.055 * s, 0.035 * s, 0.006 * s], col=HORN, sides=4, cap=False, var=0.1)

def hat(m, loc, s=1.0, col=LEATHER, band=BRASS, rot=(0, 0, 0)):
    """a slouched cowboy hat. about 64 tris"""
    mt = M4(loc, rot)
    def P(z): return tuple(mt @ Vector((0, 0, z * s)))
    brim = m.cyl(0.3 * s, 0.035 * s, loc=P(0), rot=rot, col=col, seg=8, var=0.08, scl=(1.15, 0.95, 1))
    c = mt @ Vector((0, 0, 0)); ax = (mt.to_3x3() @ Vector((1, 0, 0))).normalized(); up = (mt.to_3x3() @ Vector((0, 0, 1))).normalized()
    for v in brim:
        d = (v.co - c).dot(ax)
        v.co += up * (0.1 * s * (d / (0.34 * s)) ** 2)
    m.cyl(0.17 * s, 0.22 * s, r2=0.13 * s, loc=P(0.025), rot=rot, col=shade(col, 1.12), seg=6, var=0.06)
    m.cyl(0.178 * s, 0.05 * s, r2=0.17 * s, loc=P(0.04), rot=rot, col=band, seg=6, cap=False)

def badge(m, loc, r=0.1, col=BRASS_L, rot=(0, 0, 0), pts=5, ri=0.45):
    """a tin star badge facing -Y. 4*pts tris"""
    mt = M4(loc, rot); bm = m.bm
    ring = []
    for i in range(pts * 2):
        a = pi / 2 + pi * i / pts; rr = r if i % 2 == 0 else r * ri
        ring.append(bm.verts.new(mt @ Vector((rr * math.cos(a), 0, rr * math.sin(a)))))
    f0 = bm.verts.new(mt @ Vector((0, -r * 0.3, 0))); b0 = bm.verts.new(mt @ Vector((0, r * 0.12, 0)))
    for i in range(pts * 2):
        j = (i + 1) % (pts * 2)
        for f, k in ((bm.faces.new((ring[i], ring[j], f0)), 1.15 if i % 2 else 0.85), (bm.faces.new((ring[j], ring[i], b0)), 0.7)):
            L = lin(shade(col, k))
            for l in f.loops: l[m.col] = L

def boot(m, loc, s=1.0, col=LEATHER, rz=0.0, trim=BRASS):
    """a cowboy boot, toe toward -Y (turned by rz). about 50 tris"""
    mt = M4(loc, (0, 0, rz))
    def P(x, y, z): return tuple(mt @ Vector((x * s, y * s, z * s)))
    m.box((0.17 * s, 0.2 * s, 0.36 * s), loc=P(0, 0.03, 0.26), rot=(0, 0, rz), col=col, var=0.07)
    m.box((0.19 * s, 0.22 * s, 0.05 * s), loc=P(0, 0.03, 0.45), rot=(0, 0, rz), col=trim)
    m.box((0.16 * s, 0.22 * s, 0.12 * s), loc=P(0, -0.11, 0.09), rot=(0, 0, rz), col=col, var=0.07)
    m.cyl(0.08 * s, 0.14 * s, r2=0.01 * s, loc=P(0, -0.2, 0.08), rot=(pi / 2, 0, rz), col=shade(col, 1.1), seg=4)
    m.box((0.14 * s, 0.09 * s, 0.07 * s), loc=P(0, 0.09, 0.035), rot=(0, 0, rz), col=LEATHER_D)

def coil(m, loc, R=0.2, r=0.025, col='#c8a468', turns=2.4, rise=0.07, rot=(0, 0, 0), seg=8):
    """a coiled lariat (or a copper galvanic coil), axis local Z. 6 tris a step"""
    mt = M4(loc, rot); n = int(turns * seg)
    pts = [tuple(mt @ Vector((R * math.cos(2 * pi * i / seg) * (1 - 0.08 * (i / n)), R * math.sin(2 * pi * i / seg), rise * i / seg))) for i in range(n + 1)]
    m.tube(pts, r, col=col, sides=3, cap=False, var=0.1)

def crow(m, loc, s=1.0, rz=0.0):
    """a ragged crow, beak toward -Y. about 50 tris"""
    mt = M4(loc, (0, 0, rz))
    def P(x, y, z): return tuple(mt @ Vector((x * s, y * s, z * s)))
    m.ico(0.13 * s, loc=P(0, 0.02, 0.12), scl=(0.9, 1.35, 0.95), rot=(0.25, 0, rz), col=CROW, sub=0, var=0.15)
    m.ico(0.085 * s, loc=P(0, -0.13, 0.25), col=CROW_L, sub=0, var=0.1)
    m.cyl(0.035 * s, 0.12 * s, r2=0.0, loc=P(0, -0.19, 0.24), rot=(pi / 2 + 0.25, 0, rz), col='#d8a040', seg=3)
    m.box((0.13 * s, 0.24 * s, 0.03 * s), loc=P(0, 0.23, 0.08), rot=(-0.45, 0, rz), col=CROW)
    for sx in (-1, 1):
        m.box((0.035 * s, 0.22 * s, 0.11 * s), loc=P(sx * 0.11, 0.05, 0.14), rot=(0.25, 0, rz), col=CROW_L)

def cactus(m, loc, s=1.0):
    """a little saguaro with two arms. about 70 tris"""
    x, y, z = loc
    m.tube([(x, y, z), (x, y, z + 0.34 * s), (x, y, z + 0.66 * s), (x, y, z + 0.74 * s)], [0.1 * s, 0.11 * s, 0.09 * s, 0.03 * s], col=CACTUS, sides=5, var=0.14)
    for sx, zz in ((-1, 0.26), (1, 0.38)):
        m.tube([(x, y, z + zz * s), (x + sx * 0.2 * s, y, z + (zz + 0.02) * s), (x + sx * 0.21 * s, y, z + (zz + 0.26) * s)],
               [0.06 * s, 0.065 * s, 0.035 * s], col=CACTUS_L, sides=4, var=0.14)

def jug(m, loc, s=1.0, col='#c8a878'):
    """a stoneware whiskey jug. about 60 tris"""
    x, y, z = loc
    m.cyl(0.14 * s, 0.24 * s, loc=(x, y, z), r2=0.15 * s, col=col, seg=7, var=0.05)
    m.cyl(0.15 * s, 0.11 * s, loc=(x, y, z + 0.24 * s), r2=0.05 * s, col=LEATHER_D, seg=7)
    m.cyl(0.035 * s, 0.07 * s, loc=(x, y, z + 0.34 * s), col=LEATHER_L, seg=5)

def wheel(m, loc, R=0.42, rot=(0, 0, 0), col=LEATHER, spokes=6, seg=10):
    """a wagon wheel standing in the XZ plane. about 120 tris"""
    mt = M4(loc, rot)
    rim = [tuple(mt @ Vector((R * math.cos(2 * pi * i / seg), 0, R * math.sin(2 * pi * i / seg)))) for i in range(seg + 1)]
    m.tube(rim, R * 0.09, col=col, sides=4, cap=False, var=0.1)
    for k in range(spokes):
        a = 2 * pi * k / spokes + 0.2
        m.tube([tuple(mt @ Vector((0, 0, 0))), tuple(mt @ Vector((R * math.cos(a), 0, R * math.sin(a))))], R * 0.05, col=LEATHER_L, sides=3, cap=False)
    m.cyl(R * 0.17, R * 0.24, loc=tuple(mt @ Vector((0, R * 0.12, 0))), rot=(Euler(rot).to_matrix() @ Euler((pi / 2, 0, 0)).to_matrix()).to_euler(), col=IRON, seg=6)

def dove(m, loc, s=1.0, rz=0.0, col='#f4ecdc'):
    """a white dove, beak toward -Y. about 45 tris"""
    mt = M4(loc, (0, 0, rz))
    def P(x, y, z): return tuple(mt @ Vector((x * s, y * s, z * s)))
    m.ico(0.12 * s, loc=P(0, 0.02, 0.11), scl=(0.85, 1.35, 0.9), rot=(0.2, 0, rz), col=col, sub=0, var=0.05)
    m.ico(0.07 * s, loc=P(0, -0.12, 0.22), col=col, sub=0)
    m.cyl(0.025 * s, 0.08 * s, r2=0.0, loc=P(0, -0.17, 0.22), rot=(pi / 2 + 0.2, 0, rz), col='#e8a040', seg=3)
    m.box((0.16 * s, 0.18 * s, 0.025 * s), loc=P(0, 0.22, 0.13), rot=(0.35, 0, rz), col=shade(col, 0.9))
    for sx in (-1, 1):
        m.cyl(0.08 * s, 0.24 * s, r2=0.0, loc=P(sx * 0.08, 0.02, 0.15), rot=(-pi / 2 - 0.5, sx * 0.35, rz), col=shade(col, 0.95), seg=3, scl=(1, 0.3, 1))

# ---------------- what each decor piece is dressed with ----------------
def _xmas_tree_big(m):
    for i in range(12):                                   # a brass sunburst behind the star
        a = 2 * pi * i / 12 + pi / 12
        m.cyl(0.05, 0.24, r2=0.0, loc=(0.2 * math.cos(a), 0.05, 6.6 + 0.2 * math.sin(a)), rot=(0, pi / 2 - a, 0), col=BRASS_L if i % 2 else BRASS, seg=4)
    longhorn(m, (0, -0.83, 0.66), 0.85)
    badge(m, (0, -1.02, 0.86), 0.12, '#c8302a')
    for k, (x, y, z) in enumerate(((-1.15, -1.62, 1.55), (1.35, -1.3, 1.45), (0.6, -1.4, 2.4), (-0.9, -1.0, 3.15))):
        boot(m, (x, y, z - 0.3), 0.75, ('#a8382a', LEATHER)[k % 2], rz=0.5 * (k - 1.5), trim='#efe4cc')
    for x, y, z in ((0.0, -1.84, 1.9), (-0.55, -1.42, 2.62), (0.45, -1.14, 3.45), (-0.2, -0.95, 4.15), (0.22, -0.7, 4.85)):
        horseshoe(m, (x, y, z), 0.85, BRASS_L)
    jug(m, (0.92, -0.62, 0), 1.2)
    coil(m, (-1.0, -0.5, 0.04), 0.3, 0.035)

def _xmas_tree_small(m):
    horseshoe(m, (0, -0.8, 1.02), 0.8, BRASS_L)
    badge(m, (-0.14, -0.55, 1.62), 0.1)
    boot(m, (0.5, -0.45, 0), 0.9, LEATHER, rz=0.6)

def _xmas_arch(m):
    longhorn(m, (0, -0.2, 5.05), 1.15, span=1.25)
    for s in (-1, 1):
        for k, x in enumerate((1.55, 2.55)):
            m.box((0.025, 0.025, 0.45), loc=(s * x, -0.16, 4.62), col='#c8a468')
            boot(m, (s * x, -0.18, 3.95 - 0.12 * k), 0.95, ('#a8382a', '#2f6a3e')[k], rz=s * 1.2, trim='#f0e8d8')
        horseshoe(m, (s * 3.85, -0.3, 2.6), 1.6)
        badge(m, (s * 3.85, -0.3, 3.35), 0.22, BRASS_L, pts=4, ri=0.4)

def _xmas_wreath_post(m):
    horseshoe(m, (-0.95, -0.15, 0.82), 1.0)
    coil(m, (0.95, -0.14, 0.55), 0.17, 0.025, rot=(pi / 2, 0, 0), rise=-0.03)
    badge(m, (0, -0.33, 0.56), 0.13)
    boot(m, (-0.62, -0.28, 0), 0.9, LEATHER, rz=-0.5)

def _xmas_gifts(m):
    boot(m, (0.42, -0.42, 0), 0.95, '#a8382a', rz=0.7, trim='#f0e8d8')
    badge(m, (0.0, -0.21, 0.24), 0.11)
    jug(m, (-0.4, 0.3, 0), 1.0)

def _xmas_sleigh(m):
    longhorn(m, (0, -1.32, 1.12), 0.8, rot=(-0.25, 0, 0))
    for s in (-1, 1):
        for y in (-0.6, 0.6):
            horseshoe(m, (s * 0.69, y, 0.92), 0.8, BRASS_L, rot=(0, 0, pi / 2))
        badge(m, (s * 0.69, 0, 0.92), 0.16, rot=(0, 0, s * pi / 2))
    wheel(m, (0.2, 1.26, 1.0), 0.3, spokes=5, seg=8)

def _xmas_snowman(m):
    m.cyl(0.485, 0.1, loc=(0, 0, 0.66), r2=0.45, col=LEATHER_D, seg=8, cap=False)        # gunbelt
    badge(m, (0, -0.49, 0.71), 0.085)
    m.box((0.14, 0.1, 0.24), loc=(0.42, -0.24, 0.58), rot=(0, -0.2, 0.9), col=LEATHER)   # holster
    m.box((0.06, 0.08, 0.14), loc=(0.45, -0.27, 0.76), rot=(0.35, 0, 0.9), col=IRON)     # six-gun grip
    badge(m, (-0.17, -0.33, 1.14), 0.11, BRASS_L)
    for sx in (-1, 1):                                                                  # a fine drooping moustache
        m.tube([(0, -0.29, 1.52), (sx * 0.1, -0.28, 1.51), (sx * 0.18, -0.24, 1.45)], [0.035, 0.028, 0.004], col='#6a4a30', sides=3)

def _xmas_candycanes(m):
    cactus(m, (0, 0.04, 0), 0.82)
    badge(m, (0, -0.08, 0.66), 0.085, BRASS_L)

def _xmas_lantern_post(m):
    horseshoe(m, (0, -0.13, 1.45), 0.95)
    m.box((0.02, 0.02, 0.3), loc=(0.42, -0.04, 2.3), col='#c8a468')
    boot(m, (0.42, -0.05, 1.75), 0.8, '#a8382a', rz=1.2, trim='#f0e8d8')

def _xmas_poinsettia(m):
    horseshoe(m, (0, -0.475, 0.22), 0.75)

def _hallows_pumpkins(m):
    longhorn(m, (-1.05, -1.55, 0.46), 0.82, rot=(-0.2, 0.12, -0.35), span=0.75)
    crow(m, (0.95, -0.75, 1.0), 1.25, 0.5)
    coil(m, (1.2, -1.25, 0.05), 0.27, 0.035)

def _hallows_scarecrow(m):
    badge(m, (0.14, -0.34, 1.66), 0.11, BRASS_L)
    m.cyl(0.39, 0.1, loc=(0, 0, 1.2), r2=0.385, col=LEATHER_D, seg=7, cap=False, scl=(1, 0.75, 1))
    badge(m, (0, -0.33, 1.25), 0.07, '#d8d0c0', pts=4, ri=0.8)
    m.cyl(0.17, 0.3, r2=0.0, loc=(0, -0.2, 2.06), rot=(pi + 0.3, 0, 0), col='#b02828', seg=3, scl=(1, 0.3, 1))
    for sx in (-1, 1):
        m.box((0.11, 0.1, 0.22), loc=(sx * 0.33, -0.19, 1.04), rot=(0, sx * 0.18, sx * 0.4), col=LEATHER)
        m.box((0.05, 0.08, 0.12), loc=(sx * 0.35, -0.22, 1.19), rot=(0.3, sx * 0.3, sx * 0.4), col=IRON)
    boot(m, (-0.33, -0.12, 0), 0.85, LEATHER_D, rz=-0.6)

def _hallows_haybales(m):
    wheel(m, (-0.62, -0.42, 0.4), 0.38, rot=(-0.16, 0, 0.12), spokes=5, seg=8)
    horseshoe(m, (0.22, -0.3, 0.72), 0.8, '#8a8890')

def _hallows_deadtree(m):
    longhorn(m, (0.02, -0.4, 2.18), 0.82, rot=(0.0, -0.06, 0), span=0.8)
    crow(m, (-0.82, -0.08, 2.86), 1.45, 0.9)
    crow(m, (0.82, -0.18, 3.42), 1.15, -0.6)
    coil(m, (0.04, -0.03, 0.72), 0.37, 0.028, turns=2.3, rise=0.09)

def _hallows_tombstones(m):
    longhorn(m, (-0.14, -0.52, 0.34), 0.55, rot=(-0.3, 0.1, 0.15), span=0.8)
    crow(m, (-0.9, -0.56, 0.15), 0.9, -0.5)

def _hallows_cauldron(m):
    longhorn(m, (0, -0.16, 2.06), 0.62, span=0.8)
    coil(m, (0, 0, 1.6), 0.09, 0.022, col='#d88040', turns=2.5, rise=0.11, seg=5)

def _hallows_cornshock(m):
    hat(m, (-0.05, -0.04, 2.14), 1.0, rot=(0.2, -0.22, 0))

def _hallows_arch(m):
    for s in (-1, 1):
        longhorn(m, (s * 3.85, -0.34, 4.32), 0.72, span=0.7)
        horseshoe(m, (s * 3.85, -0.3, 2.7), 1.5, '#8a8890')
    crow(m, (-2.7, -0.02, 4.73), 1.4, 0.4); crow(m, (2.75, -0.02, 4.73), 1.3, -0.5); crow(m, (1.35, -0.02, 4.73), 1.15, 0.2)

def _hallows_blackcat(m):
    longhorn(m, (0, -0.2, 0.92), 0.52, span=0.75)

def _july4_bandstand(m):
    badge(m, (0, -2.86, 3.72), 0.42, BRASS_L, rot=(-0.3, 0, 0))
    for sx in (-1, 1):
        longhorn(m, (sx * 1.62, -2.28, 1.16), 0.62, rot=(0, 0, sx * 0.75), span=0.75)
    pts = [(-0.55, -0.15, 0.82), (-0.55, -0.15, 1.3), (-0.45, -0.25, 1.5), (-0.4, -0.55, 1.62)]        # a brass tuba
    m.tube(pts, [0.12, 0.09, 0.14, 0.26], col=BRASS_L, sides=7, cap=False, var=0.08)
    m.ring(0.2, 0.055, loc=(-0.55, -0.2, 1.08), rot=(pi / 2, 0, 0), col=BRASS, seg=8, sides=4)
    coil(m, (0, 0, 5.28), 0.11, 0.022, col='#d88040', turns=3, rise=0.1, seg=7)

def _july4_flagpole(m):
    horseshoe(m, (0, -0.34, 0.5), 1.2, BRASS)
    badge(m, (0, -0.49, 0.16), 0.13, BRASS_L)
    coil(m, (0, 0, 0.68), 0.15, 0.03, turns=2, rise=0.1)
    boot(m, (-0.3, -0.62, 0), 0.8, LEATHER, rz=-0.5)

def _july4_fireworks(m):
    for k in range(3):                                                        # a bundle of dynamite
        m.cyl(0.055, 0.34, loc=(-0.54 + 0.11 * k, -0.34, 0.06), rot=(0, pi / 2, 0.8), col='#c03a28', seg=6, var=0.08)
    hat(m, (0.86, -0.07, 0.43), 0.85, rot=(0.05, 0.1, 0.4))
    badge(m, (0.0, -0.35, 0.67), 0.1, BRASS_L)

def _july4_picnic(m):
    hat(m, (-0.72, -0.84, 0.49), 0.85, rot=(0, 0.05, 0.3))
    jug(m, (0.92, -0.05, 0.83), 0.75)
    boot(m, (0.98, -0.66, 0), 0.9, LEATHER, rz=0.4)

def _july4_barrel(m):
    horseshoe(m, (0, -0.47, 0.27), 0.9, BRASS_L)
    coil(m, (-0.1, -0.05, 0.93), 0.2, 0.028, turns=1.6, rise=0.05)

def _july4_arch(m):
    for s in (-1, 1):
        longhorn(m, (s * 3.85, -0.34, 2.45), 0.85, span=0.45)
        horseshoe(m, (s * 3.85, -0.3, 1.45), 1.35, BRASS)
    badge(m, (0, -0.35, 4.02), 0.3, BRASS_L)

def _july4_lantern_post(m):
    horseshoe(m, (0, -0.13, 1.35), 0.95, BRASS)
    badge(m, (0, -0.13, 0.82), 0.1, BRASS_L)

def _valentine_fountain(m):
    dove(m, (-0.66, -0.62, 2.76), 1.3, -0.7)
    dove(m, (0.66, -0.62, 2.76), 1.3, 0.7)

def _valentine_arch(m):
    dove(m, (-1.75, -0.05, 4.3), 1.6, -1.1); dove(m, (1.75, -0.05, 4.3), 1.6, 1.1)
    for s in (-1, 1):
        horseshoe(m, (s * 3.85, -0.33, 2.35), 1.5, BRASS_L)
        horseshoe(m, (s * 2.55, -0.2, 4.15), 1.0, BRASS_L)

def _valentine_roses(m):
    horseshoe(m, (0, -0.52, 0.2), 0.75, BRASS_L)

def _valentine_bench(m):
    hat(m, (-0.42, -0.02, 0.58), 0.95, LEATHER, '#b03040', rot=(0, 0.06, 0.3))
    hat(m, (0.4, -0.02, 0.58), 0.85, '#e8d8c0', '#d86080', rot=(0, -0.08, -0.3))
    boot(m, (0.52, -0.46, 0), 0.9, '#a8383a', rz=0.35)

def _valentine_gifts(m):
    boot(m, (-0.34, -0.42, 0), 0.95, LEATHER, rz=-0.5, trim='#d86080')
    badge(m, (0.62, -0.17, 0.2), 0.085, BRASS_L)

def _valentine_cardboard(m):
    hat(m, (-0.7, 0.02, 2.04), 0.75, rot=(0.05, -0.45, 0))
    horseshoe(m, (0.0, -0.05, 1.6), 0.55, BRASS_L)
    jug(m, (0.55, -0.22, 0), 1.0)

def _valentine_lantern_post(m):
    horseshoe(m, (0, -0.13, 1.4), 0.95, BRASS_L)
    coil(m, (0, 0, 0.3), 0.15, 0.028, turns=2.5, rise=0.08)

DECOR = {k[1:]: v for k, v in globals().items() if k.startswith(('_xmas_', '_hallows_', '_july4_', '_valentine_'))}

def dress(m):
    f = DECOR.get(m.name)
    if f: f(m)

# ---------------- costume trimmings (each piece stays within 250 triangles) ----------------
# name -> (x, z, size, kind): pinned to whatever surface faces -Y at (x, z)
TRIM = {
    'xmas_santahat': (0.0, 0.34, 0.11, 'star'), 'xmas_scarf': (0.0, -0.6, 0.1, 'star'),
    'xmas_wreathcollar': (-0.3, -0.62, 0.1, 'shoe'), 'valentine_heartband': (0.0, 0.5, 0.09, 'star'),
    'valentine_bow': (0.0, 0.6, 0.11, 'star'), 'valentine_bowtie': (0.0, -0.6, 0.085, 'star'),
    'july4_tophat': (0.0, 0.62, 0.13, 'star'), 'july4_tricorn': (0.0, 0.52, 0.12, 'star'),
    'july4_bandana': (0.0, -0.66, 0.11, 'star'), 'july4_starcrown': (0.0, 0.46, 0.08, 'star'),
    'hallows_witchhat': (0.0, 0.62, 0.11, 'star'), 'hallows_horns': (0.0, 0.46, 0.09, 'star'),
    'hallows_batband': (0.0, 0.48, 0.1, 'star'), 'hallows_pumpkinhelm': (0.0, 0.42, 0.11, 'star'),
}

def trim(m):
    t = TRIM.get(m.name)
    if not t: return
    x, z, s, kind = t
    m.bm.normal_update()
    tree = BVHTree.FromBMesh(m.bm)
    for dz in (0.0, 0.03, -0.03, 0.06, -0.06, 0.09, -0.09, 0.12, -0.12):     # the nearest height with something to pin to
        hit = tree.ray_cast(Vector((x, -3.0, z + dz)), Vector((0, 1, 0)))
        if hit[0] is not None: z += dz; break
    else: return
    at = (x, hit[0].y - s * 0.28, z)
    old = set(m.bm.verts)
    if kind == 'star': badge(m, at, s, BRASS_L)
    else: horseshoe(m, (x, hit[0].y - 0.03, z), s / 0.17, BRASS_L)
    if z > 0:                                       # a hat badge must not sink into the reference head
        new = [v for v in m.bm.verts if v not in old]
        low = min(v.co.length for v in new)
        if low < 0.49:
            out = sum((v.co for v in new), Vector()).normalized() * (0.49 - low)
            for v in new: v.co += out
