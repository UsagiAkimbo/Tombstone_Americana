# Tombstone: Americana 0.72 - the season-only gatherable plants, modelled in headless Blender.
# Same style as the holiday decor and the food sets: low-poly, flat-shaded, vertex colours only, a little hand-made jitter,
# chunky readable shapes. Every plant is one mesh named season_*, base on the ground at z = 0, centred on x = y = 0, front
# facing -Y. No glow parts. Each plant is a little brighter than the wild vegetation round it, and its flowers, berries,
# fruit or cones are oversized so a rider can pick them out at twenty yards.
# Run:    python3 assets/season-src/build_season_plants.py -- <outdir>
# Output: <outdir>/season_plants.blend, <outdir>/season_plants.glb, and the manifest assets/season-src/season_plants.json
# Pack:   node assets/holiday-src/pack_holiday.js <outdir>/season_plants.glb js/season-plants-model.js "// ..."
#         then the merge target in the output reads SEASON_MODELS instead of HOLIDAY_MODELS (see docs/SEASONS.md).
import bpy, bmesh, math, sys, os, json
HERE = os.path.dirname(os.path.abspath(globals().get('__file__', 'assets/season-src/build_season_plants.py')))
sys.path.insert(0, os.path.join(HERE, '..', 'food-src'))
from lib import Mesh, vcol_material, tris, shade, mix, lin, M4
from mathutils import Vector, Matrix, Euler

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/wip/season/plants_out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('SeasonVCol', 0.85)
try: MAT.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value = 0.25   # previews: less sheen
except Exception: pass
coll = bpy.context.scene.collection
pi = math.pi
ASSETS = {}

def glaze(m, dark=0.7, light=1.22):
    """0.73 the painted look: every corner graded by its height, cool shade at the foot, warm sunlight on top"""
    zs = [v.co.z for v in m.bm.verts]; z0, z1 = max(0.0, min(zs)), max(zs)
    for f in m.bm.faces:
        for l in f.loops:
            t = max(0.0, min(1.0, (l.vert.co.z - z0) / max(1e-6, z1 - z0)))
            k = dark + (light - dark) * t ** 0.8; c = l[m.col]
            l[m.col] = (min(1, c[0] * k * (0.94 + 0.12 * t)), min(1, c[1] * k), min(1, c[2] * k * (1.12 - 0.22 * t)), 1.0)

def done(m):
    glaze(m)
    ob = m.finish(coll, MAT); ASSETS[m.name] = ob
    for v in ob.data.vertices:                   # jitter and drooping leaves must not go below the ground
        if v.co.z < 0: v.co.z = 0.0
    return ob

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

def aim(d, spin=0.0):
    """Euler that turns local +Z toward direction d (then spins about it)"""
    q = Vector(d).normalized().to_track_quat('Z', 'Y')
    return R(tuple(q.to_euler()), (0, 0, spin))

def bicone(m, r, hu, hd, seg=4, loc=(0, 0, 0), rot=(0, 0, 0), col='#888888', scl=(1, 1, 1), col2=None):
    """a double cone (berry, fruit, bud): 2*seg tris; col2 colours the lower half"""
    mt = M4(loc, rot, scl); bm = m.bm
    ring = [bm.verts.new(mt @ Vector((r * math.cos(2 * pi * i / seg), r * math.sin(2 * pi * i / seg), 0))) for i in range(seg)]
    t = bm.verts.new(mt @ Vector((0, 0, hu))); b = bm.verts.new(mt @ Vector((0, 0, -hd)))
    up, dn = [], []
    for i in range(seg):
        j = (i + 1) % seg
        up.append(bm.faces.new((ring[i], ring[j], t))); dn.append(bm.faces.new((ring[j], ring[i], b)))
    for k, f in enumerate(up): paint(m, [f], shade(col, 1.1 if k % 2 else 0.92))
    for k, f in enumerate(dn): paint(m, [f], shade(col2 or col, 0.86 if k % 2 else 0.76))
    return up + dn

def leaf(m, base, direction, length, width, col, lift=0.04, up=(0, 0, 1), under=None):
    """a flat diamond leaf with a raised midrib: 6 tris, a closed wedge"""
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
    for k, f in enumerate(top): paint(m, [f], shade(col, 1.1 if k % 2 else 0.94))
    paint(m, bot, under or shade(col, 0.82))
    for f in top:                                       # 0.73 a sunlit tip on every leaf
        for l in f.loops:
            if l.vert == t: l[m.col] = lin(shade(col, 1.42))
            elif l.vert == b: l[m.col] = lin(shade(col, 0.72))
    return base + d * length

def droop_leaf(m, base, direction, length, width, col, sag=0.35, under=None):
    """a long leaf that bends down halfway (two diamonds' worth: 10 tris, closed)"""
    bm = m.bm; base = Vector(base); d = Vector(direction).normalized()
    s = d.cross(Vector((0, 0, 1)))
    if s.length < 1e-4: s = Vector((1, 0, 0))
    s.normalize()
    mid = base + d * length * 0.5 + Vector((0, 0, length * 0.06))
    tip = mid + (d * 0.75 + Vector((0, 0, -sag * 1.6))).normalized() * length * 0.55
    b = bm.verts.new(base); mv = bm.verts.new(mid + Vector((0, 0, 0.03))); t = bm.verts.new(tip)
    w1 = bm.verts.new(base + d * length * 0.3 + s * width / 2); w2 = bm.verts.new(base + d * length * 0.3 - s * width / 2)
    w3 = bm.verts.new(mid + (tip - mid) * 0.35 + s * width * 0.42); w4 = bm.verts.new(mid + (tip - mid) * 0.35 - s * width * 0.42)
    top = [bm.faces.new((b, w1, mv)), bm.faces.new((b, mv, w2)), bm.faces.new((w1, w3, mv)), bm.faces.new((w2, mv, w4)),
           bm.faces.new((mv, w3, t)), bm.faces.new((mv, t, w4))]
    bot = [bm.faces.new((b, w3, w1)), bm.faces.new((b, w4, w3)), bm.faces.new((b, w2, w4)), bm.faces.new((w3, w4, t))]
    for k, f in enumerate(top): paint(m, [f], shade(col, 1.1 if k % 2 else 0.93))
    paint(m, bot, under or shade(col, 0.76))
    return tip

def cupflower(m, loc, rot, R0, h, k, outer, inner, centre):
    """an upright cup of k pointed petals (pasqueflower, crocus): closed shell, 4k tris + a 6-tri stamen knot"""
    mt = M4(loc, rot); bm = m.bm; V = lambda p: bm.verts.new(mt @ Vector(p))
    B = V((0, 0, 0)); C = V((0, 0, h * 0.42)); T, N = [], []
    for i in range(k):
        a = 2 * pi * i / k; b = a + pi / k
        rr = R0 * (1 + m.rng.uniform(-0.08, 0.08))
        T.append(V((rr * math.cos(a), rr * math.sin(a), h + m.rng.uniform(-0.01, 0.01))))
        N.append(V((R0 * 0.62 * math.cos(b), R0 * 0.62 * math.sin(b), h * 0.66)))
    out, inn = [], []
    for i in range(k):
        j = (i + 1) % k
        out.append(bm.faces.new((B, T[i], N[i]))); out.append(bm.faces.new((B, N[i], T[j])))
        inn.append(bm.faces.new((C, N[i], T[i]))); inn.append(bm.faces.new((C, T[j], N[i])))
    for n, f in enumerate(out): paint(m, [f], shade(outer, 1.08 if n % 2 == 0 else 0.9))
    for n, f in enumerate(inn): paint(m, [f], shade(inner, 1.06 if n % 2 == 0 else 0.92))
    bicone(m, R0 * 0.3, h * 0.36, 0.01, seg=3, loc=tuple(mt @ Vector((0, 0, h * 0.42))), rot=rot, col=centre)

def daisy(m, loc, rot, R0, k, ray, eye, eye_h=0.05):
    """a flat daisy of k rays (desert marigold): top and underside cones, closed, 4k tris + a 4-tri eye"""
    mt = M4(loc, rot); bm = m.bm; V = lambda p: bm.verts.new(mt @ Vector(p))
    Ct = V((0, 0, 0.025)); Cb = V((0, 0, -0.045)); T, N = [], []
    for i in range(k):
        a = 2 * pi * i / k + m.rng.uniform(-0.05, 0.05); b = 2 * pi * (i + 0.5) / k
        T.append(V((R0 * math.cos(a), R0 * math.sin(a), m.rng.uniform(-0.02, 0.01))))
        N.append(V((R0 * 0.7 * math.cos(b), R0 * 0.7 * math.sin(b), 0.008)))
    top, bot = [], []
    for i in range(k):
        j = (i + 1) % k
        top.append(bm.faces.new((Ct, T[i], N[i]))); top.append(bm.faces.new((Ct, N[i], T[j])))
        bot.append(bm.faces.new((Cb, N[i], T[i]))); bot.append(bm.faces.new((Cb, T[j], N[i])))
    for n, f in enumerate(top): paint(m, [f], shade(ray, 1.06 if n % 2 == 0 else 0.94))
    paint(m, bot, shade(ray, 0.78))
    m.cone(R0 * 0.36, eye_h, loc=tuple(mt @ Vector((0, 0, 0.0))), rot=rot, col=eye, seg=4)

def pad(m, loc, rot, w, hgt, t, col, col_rim, n=8):
    """a prickly-pear pad: a flat oval lens in the local XZ plane, front -Y. 2n tris, closed"""
    mt = M4(loc, rot); bm = m.bm; V = lambda p: bm.verts.new(mt @ Vector(p))
    rim = []
    for i in range(n):
        a = -pi / 2 + 2 * pi * i / n
        rr = 1 + m.rng.uniform(-0.06, 0.06)
        rim.append(V((w * 0.5 * rr * math.cos(a), m.rng.uniform(-0.01, 0.01), hgt * 0.5 * (1 + math.sin(a)) * rr)))
    F = V((0, -t, hgt * 0.5)); Bk = V((0, t, hgt * 0.5))
    fs = []
    for i in range(n):
        j = (i + 1) % n
        fs.append(bm.faces.new((rim[i], rim[j], F))); fs.append(bm.faces.new((rim[j], rim[i], Bk)))
    for k, f in enumerate(fs):
        top = f.calc_center_median().z > (mt @ Vector((0, 0, hgt * 0.8))).z
        paint(m, [f], shade(col_rim if top else col, 1.08 if k % 4 < 2 else 0.9), 0.04)

def clump(m, r, loc, scl=(1, 1, 1), col='#447744', col_lo=None, jit=0.0, sub=0, sprigs=0):
    """a leafy mass: an icosphere, jittered, lighter on top and darker below (20 tris at sub 0, 80 at sub 1)"""
    lo = col_lo or shade(col, 0.7)
    vs = m.ico(r, loc=loc, scl=scl, col=col, sub=sub, jit=jit)
    fs = {f for v in vs for f in v.link_faces}
    z0, z1 = loc[2] - r * scl[2], loc[2] + r * scl[2]
    for f in fs:
        t = (f.calc_center_median().z - z0) / max(1e-6, z1 - z0)
        c = mix(lo, col, max(0, min(1, t * 1.25)))
        paint(m, [f], shade(c, 1 + (m.rng.random() - 0.5) * 0.18))
    bm = m.bm; C0 = Vector(loc)
    for i in range(sprigs):                             # 0.73 leaf points bristling from the mass: a ragged, painted outline
        a = 2 * pi * i / sprigs + m.rng.uniform(-0.3, 0.3); zz = (-0.25, 0.3, 0.05)[i % 3]
        d = Vector((math.cos(a), math.sin(a), zz)).normalized()
        out = Vector((d.x * r * scl[0], d.y * r * scl[1], d.z * r * scl[2]))
        side = Vector((-math.sin(a), math.cos(a), 0)) * r * 0.26; up = Vector((0, 0, r * 0.24))
        root = C0 + out * 0.72
        tip = bm.verts.new(C0 + out * 1.3 + Vector((0, 0, -r * 0.2)))
        p = bm.verts.new(root + side); q = bm.verts.new(root - side); u = bm.verts.new(root + up)
        fs2 = [bm.faces.new((p, u, tip)), bm.faces.new((u, q, tip)), bm.faces.new((q, p, tip))]
        paint(m, fs2[:2], col); paint(m, fs2[2:], lo)
        for f in fs2[:2]:
            for l in f.loops:
                if l.vert == tip: l[m.col] = lin(shade(col, 1.45))
    return vs

def roots(m, col, reach):
    """three knuckled roots gripping the ground"""
    for k in range(3):
        a = 2 * pi * k / 3 + 0.7; o = Vector((math.cos(a), math.sin(a), 0))
        m.tube([o * 0.05 + Vector((0, 0, 0.14)), o * reach * 0.6 + Vector((0, 0, 0.05)), o * reach + Vector((0, 0, 0.005))], [0.055, 0.035, 0.008], col=col, sides=3, cap=False)

def surf(c, r, scl, d):
    """a point on an ellipsoid clump's surface in direction d"""
    d = Vector(d).normalized()
    return Vector(c) + Vector((d.x * r * scl[0], d.y * r * scl[1], d.z * r * scl[2]))

def stem(m, a, b, r, col, sides=3):
    m.tube([a, b], r, col=col, sides=sides)

def bend(a, b, lift, n=3):
    """points along a gentle arc from a to b, bowed up by lift"""
    a, b = Vector(a), Vector(b)
    return [a.lerp(b, i / (n - 1)) + Vector((0, 0, lift * math.sin(pi * i / (n - 1)))) for i in range(n)]

# ================= spring =================
def pasqueflower():
    """spring, north and east: a clump of silvery, hairy leaves and lavender cups with gold hearts, one feathery seed plume"""
    m = Mesh('season_pasqueflower', 1501)
    SILVER, SILVER_D = '#a6bf8c', '#7c9868'
    PURPLE, LILAC, GOLD = '#8a5ad8', '#c9a6f4', '#ffd23a'
    for k in range(7):                                                     # the basal leaves, finely cut, silvery
        a = 2 * pi * k / 7 + 0.2
        L = 0.3 + 0.06 * (k % 3)
        leaf(m, (0.05 * math.cos(a), 0.05 * math.sin(a), 0.0), (math.cos(a), math.sin(a), 0.55 + 0.1 * (k % 2)), L, 0.13,
             SILVER if k % 2 else '#b4c99a', lift=0.03, under=SILVER_D)
    F = [((0.0, -0.08), 0.42, (0.12, -0.3)), ((-0.18, 0.04), 0.36, (-0.35, 0.0)), ((0.19, 0.02), 0.38, (0.35, 0.05)),
         ((-0.05, 0.17), 0.33, (-0.1, 0.35)), ((0.12, -0.2), 0.29, (0.25, -0.4))]
    for n, ((x, y), h, (tx, ty)) in enumerate(F):                         # hairy stems, each topped by a lavender cup
        top = Vector((x, y, h)); tilt = Vector((tx, ty, 1.0)).normalized()
        stem(m, (x * 0.4, y * 0.4, 0.0), top, 0.015, SILVER_D)
        cupflower(m, tuple(top), aim(tilt, n * 0.6), 0.14, 0.14, 6, PURPLE, LILAC, GOLD)
    # last year's flower gone to seed: a silvery-pink feather plume on a taller stalk
    top = Vector((-0.2, -0.14, 0.5))
    stem(m, (-0.06, -0.04, 0.0), top, 0.013, SILVER_D)
    bicone(m, 0.06, 0.13, 0.03, seg=5, loc=tuple(top), rot=(0.2, -0.3, 0.5), col='#e6dcec', col2='#c8b8d4')
    done(m)

def desertmarigold():
    """spring, desert: a low woolly grey-green mound under a crowd of bright yellow daisies on long stems"""
    m = Mesh('season_desertmarigold', 1502)
    WOOL, WOOL_D = '#a4c08c', '#6a8a5a'
    YEL, EYE = '#ffdc1e', '#e8920f'
    clump(m, 0.3, (0.0, 0.0, 0.1), (1.2, 1.1, 0.6), col=WOOL, col_lo=WOOL_D, jit=0.04, sprigs=9, sub=2)
    for k in range(4):                                                     # a few woolly leaves spilling over the edge
        a = 2 * pi * k / 4 + 0.5
        leaf(m, (0.25 * math.cos(a), 0.22 * math.sin(a), 0.12), (math.cos(a), math.sin(a), -0.15), 0.2, 0.12, '#b0c898',
             lift=0.025, under=WOOL_D)
    F = [((0.0, -0.17), 0.5, (0.05, -0.5)), ((-0.22, -0.05), 0.45, (-0.55, -0.2)), ((0.22, -0.02), 0.48, (0.5, -0.15)),
         ((-0.1, 0.19), 0.44, (-0.2, 0.45)), ((0.14, 0.16), 0.55, (0.25, 0.3)), ((0.04, 0.0), 0.62, (0.0, -0.15))]
    for n, ((x, y), h, (tx, ty)) in enumerate(F):
        top = Vector((x * 1.25, y * 1.25, h))
        stem(m, (x * 0.5, y * 0.5, 0.2), top, 0.014, '#88a46c')
        daisy(m, tuple(top), aim(Vector((tx, ty, 1.0)), n * 0.4), 0.16, 7, YEL, EYE)
    done(m)

# ================= summer =================
def berry(m, p, c, rot=(0, 0, 0)):
    """a blackberry: a 4-sided bicone a little longer than wide, glossy top, darker underside. 8 tris"""
    bicone(m, 0.085, 0.09, 0.1, seg=4, loc=tuple(p), rot=rot, col=c, col2=shade(c, 0.62))   # r03: a size up so the bunches read

def blackberry():
    """summer, east and gulf: a low bramble mound with thorny red canes arching out of it, saw-edged leaves, and
    clusters of glossy black-purple berries with a red one still coming on in each bunch"""
    m = Mesh('season_blackberry', 1503)
    CANE, LEAF, LEAF_L, LEAF_D = '#8a3a3c', '#4c9c3e', '#6cba4e', '#2e622c'
    RIPE, RIPE2, RED = '#66327f', '#502672', '#e8343c'   # r03: a touch lighter: black-purple on dark leaves read as holes
    body = [((0.0, 0.05, 0.3), 0.42, (1.3, 1.05, 0.72)), ((0.3, 0.2, 0.26), 0.3, (1.0, 1.0, 0.8))]
    for c, r, s in body:
        clump(m, r, c, s, col=LEAF, col_lo=LEAF_D, jit=0.035, sprigs=10, sub=2 if r > 0.4 else 0)
    canes = [(-2.4, 0.62, 0.95, 0.3), (-0.6, 0.66, 0.9, 0.28), (1.0, 0.6, 1.0, 0.35), (2.6, 0.58, 0.85, 0.3)]
    rng = m.rng; bi = 0; clusters = []
    for n, (a, reach, hmax, zend) in enumerate(canes):
        out = Vector((math.cos(a), math.sin(a), 0))
        p0 = Vector((0.1 * out.x, 0.1 * out.y + 0.05, 0.35)); p2 = Vector((reach * out.x * 1.35, reach * out.y * 1.2 + 0.05, zend))
        p1 = p0.lerp(p2, 0.45) + Vector((0, 0, hmax - 0.35))
        pa = p0.lerp(p1, 0.55) + Vector((0, 0, 0.1)); pb = p1.lerp(p2, 0.45) + Vector((0, 0, 0.08))
        m.tube([p0, pa, pb, p2], [0.032, 0.027, 0.022, 0.015], col=CANE, sides=3)
        side = Vector((-out.y, out.x, 0))
        for k, sd in enumerate((1, -1)):                                          # two leaves along each cane
            p = p0.lerp(p1, 0.75) if k == 0 else p1.lerp(p2, 0.35)
            leaf(m, tuple(p), tuple(side * sd * 0.85 + out * 0.35 + Vector((0, 0, 0.3))), 0.27, 0.17, LEAF_L if (n + k) % 2 else LEAF,
                 lift=0.04, under=LEAF_D)
        clusters.append(p1.lerp(p2, 0.78) + Vector((0, 0, -0.04)))
    # and one bunch on the front of the mound
    clusters.append(surf(body[0][0], body[0][1], body[0][2], (0.2, -1, 0.35)) + Vector((0, -0.03, 0)))
    for n, p in enumerate(clusters):
        for j, off in enumerate(((0, 0, 0), (0.09, 0.03, -0.07), (-0.07, 0.04, -0.08))):
            c = RED if j == 2 and n % 2 == 0 else (RIPE if (n + j) % 2 else RIPE2)
            berry(m, p + Vector(off), c, (rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), rng.uniform(0, pi)))
    done(m)

def pricklypear():
    """summer, desert and mountain: a stack of blue-green pads, pale spine dots, and ripe red-purple fruit on the rims"""
    m = Mesh('season_pricklypear', 1504)
    PAD, PAD_L = '#5a9854', '#7cb674'   # r03: toward Engelmann's blue-green
    FRUIT = '#d42448'
    S = 0.84                                   # the whole stack, scaled to about waist height
    P = [((0.0, 0.0, 0.0), 0.1, 0.0, 0.46, 0.56), ((0.22, 0.12, 0.0), 1.1, 0.25, 0.4, 0.48), ((-0.24, 0.1, 0.0), -1.0, -0.3, 0.4, 0.46),
         ((0.0, -0.01, 0.5), -0.25, -0.38, 0.38, 0.44), ((0.06, 0.0, 0.5), 0.3, 0.45, 0.36, 0.42), ((0.33, 0.2, 0.4), 1.2, 0.5, 0.32, 0.38),
         ((-0.36, 0.17, 0.38), -1.25, -0.55, 0.32, 0.36), ((-0.12, -0.04, 0.88), 0.0, -0.32, 0.3, 0.34)]
    P = [(tuple(v * S for v in b), yaw, tilt, w * S, h * S) for (b, yaw, tilt, w, h) in P]
    fruit_at = {3: (0.45,), 4: (0.4, 1.4), 5: (1.25,), 6: (1.85,), 7: (1.25, 1.85), 0: (0.15,), 1: (1.55,)}
    for i, (b, yaw, tilt, w, h) in enumerate(P):
        rot = (0, tilt, yaw)
        pad(m, b, rot, w, h, 0.045, PAD if i % 2 else '#62a05c', PAD_L, n=11)
        mt = M4(b, rot)
        for a in fruit_at.get(i, ()):           # a = angle on the rim, measured from the right edge, up through the top
            rim = mt @ Vector((w * 0.5 * math.cos(a), 0, h * 0.5 * (1 + math.sin(a))))
            up = (mt.to_3x3() @ Vector((math.cos(a), 0, math.sin(a)))).normalized()
            d = (up + Vector((0, 0, 0.6))).normalized()
            c = rim + d * 0.055
            bicone(m, 0.07, 0.09, 0.07, seg=5, loc=tuple(c), rot=aim(d), col='#ee4468' if (i + int(a * 3)) % 2 else FRUIT, col2='#9a1838')   # the tuna, egg-shaped
    # pale spine tufts as tiny pyramids on the front faces of the big pads
    for (b, yaw, tilt, w, h), uv in ((P[0], ((-0.2, 0.3), (0.18, 0.6))), (P[3], ((0.0, 0.5), (-0.2, 0.25))), (P[4], ((0.1, 0.4), (-0.15, 0.7)))):
        mt = M4(b, (0, tilt, yaw))
        for (u, v) in uv:
            p = mt @ Vector((u * w, -0.04, v * h))
            m.cone(0.016, 0.03, loc=tuple(p), rot=aim(mt.to_3x3() @ Vector((0, -1, 0))), col='#f2ecc8', seg=3, cap=False)
    done(m)

# ================= autumn =================
def pawpaw():
    """autumn, east and gulf: a slim little understory tree, a canopy of big drooping leaves gone butter-yellow, and
    clusters of chubby green-gold fruit hanging beneath them"""
    m = Mesh('season_pawpaw', 1505)
    BARK, BARK_D = '#6e6258', '#54493f'
    YEL, YEL2, RUST = '#f4cc38', '#e4b02a', '#d8902c'
    FRUIT, FRUIT_D = '#86c23a', '#7a5a28'
    m.tube([(0, 0, 0), (0, 0, 0.14), (0.09, 0.01, 0.62), (-0.04, 0.03, 1.15)], [0.19, 0.1, 0.08, 0.055], col=BARK, sides=5)
    roots(m, BARK_D, 0.26)
    L = [(0.3, 0.85, 0.42, 1.4), (2.35, 0.95, 0.4, 1.5), (4.3, 0.9, 0.4, 1.45)]   # r03: limbs lower and shorter
    tops = []
    for n, (a, z0, reach, z1) in enumerate(L):
        p0 = Vector((0.0, 0.0, z0)); p1 = Vector((reach * math.cos(a), reach * math.sin(a), z1))
        m.tube([p0, p0.lerp(p1, 0.55) + Vector((0, 0, 0.06)), p1], [0.04, 0.03, 0.022], col=BARK_D, sides=3, cap=False)
        tops.append((p0, p1, a))
    C = []
    for n, (p0, p1, a) in enumerate(tops):                                          # leafy masses at the limb tips
        c = (p1.x * 0.85, p1.y * 0.85, p1.z + 0.16)
        s = (1.05, 1.05, 1.0)                                                       # r03: round masses, not flat pads
        clump(m, 0.42, c, s, col=(YEL, YEL2, YEL)[n], col_lo='#b89020', jit=0.05, sprigs=7)
        C.append((c, s))
    clump(m, 0.4, (0.0, 0.05, 2.02), (1.0, 1.0, 1.05), col=YEL, col_lo='#c89a24', jit=0.04, sprigs=8)   # r03: a domed top
    # big leaves hanging off the rim of the canopy
    k = 0
    for n, (c, s) in enumerate(C):
        a0 = L[n][0]
        for j in ((-0.9, 0.0, 0.9) if n < 2 else (-0.6, 0.6)):
            b = a0 + j
            d = Vector((math.cos(b), math.sin(b), 0.2))
            base = surf(c, 0.42, s, (d.x, d.y, -0.3)) - Vector((d.x, d.y, 0)) * 0.1
            leaf(m, tuple(base), (d.x * 0.55, d.y * 0.55, -1.0), 0.5, 0.24, (YEL, RUST, YEL2)[k % 3], lift=0.05, under='#a88420')   # r03: hanging
            k += 1
    # the fruit, chubby and rounded, in pairs hanging beneath the canopy toward the limb tips
    for n, (p0, p1, a) in enumerate(tops):
        p = p0.lerp(p1, 0.9)
        out = Vector((math.cos(a), math.sin(a), 0)); side = Vector((-out.y, out.x, 0))
        for j in range(2):
            c = p + side * (j - 0.5) * 0.2 + Vector((0, 0, -0.3 - 0.06 * j))
            m.sphere(0.12, loc=tuple(c), rot=(m.rng.uniform(-0.3, 0.3), m.rng.uniform(-0.3, 0.3), j), scl=(1.0, 0.9, 1.3), col=FRUIT,
                     seg=5, rings=3, var=0.05, grad=(2, c.z - 0.15, c.z + 0.15, mix(FRUIT, FRUIT_D, 0.55), shade(FRUIT, 1.1)))
    done(m)

def pinyon():
    """autumn, desert and mountain: a short, round-headed pinyon pine with a twisty trunk, blue-green needles and
    open brown cones full of nuts showing all over the outside, a couple fallen at its foot"""
    m = Mesh('season_pinyon', 1506)
    BARK, BARK_D = '#7a5a3e', '#5a4030'
    NEED, NEED_D = '#5a9a70', '#2e5a48'   # r03: pinyon blue-green, not broadleaf green
    CONE, NUT = '#9a5e34', '#ecc488'
    m.tube([(0, 0, 0), (0.02, 0.0, 0.12), (0.13, 0.04, 0.4), (-0.11, 0.0, 0.72), (0.02, -0.02, 1.0)], [0.24, 0.15, 0.125, 0.1, 0.075], col=BARK, sides=6)
    roots(m, BARK_D, 0.34)
    m.tube([(0.02, 0.0, 0.62), (0.32, 0.08, 0.95)], [0.05, 0.035], col=BARK_D, sides=3)
    m.tube([(-0.03, 0.0, 0.7), (-0.3, -0.05, 1.1)], [0.05, 0.035], col=BARK_D, sides=3)
    C = [((0.0, 0.0, 1.55), 0.72, (1.15, 1.05, 0.78)), ((0.45, 0.1, 1.2), 0.5, (1.1, 1.0, 0.75)), ((-0.45, 0.05, 1.3), 0.52, (1.1, 1.0, 0.75)),
         ((0.05, 0.05, 2.0), 0.45, (0.85, 0.85, 1.15)), ((0.0, 0.4, 1.25), 0.45, (1.0, 1.0, 0.8))]
    for n, (c, r, s) in enumerate(C):
        clump(m, r, c, s, col=NEED if n != 3 else '#68a87c', col_lo=NEED_D, jit=0.05, sprigs=6)
    # cones on the outside of the crown, mostly where a rider sees them (front and sides)
    spots = [(0, (0.15, -1, 0.15)), (0, (-0.6, -0.8, 0.35)), (0, (0.7, -0.7, -0.1)), (1, (0.5, -0.8, 0.2)), (1, (1, 0.1, 0.1)),
             (2, (-0.5, -0.8, 0.0)), (2, (-1, 0.0, 0.3)), (3, (0.2, -0.9, 0.4)), (4, (0.4, 0.8, 0.3)), (4, (-0.5, 0.8, 0.2))]
    for k, (ci, d) in enumerate(spots):
        c, r, s = C[ci]
        p = surf(c, r, s, d) + Vector(d).normalized() * 0.04
        cone_bit(m, p, Vector(d), CONE, NUT, k)
    for k, (x, y, a) in enumerate(((0.38, -0.42, 0.4), (-0.3, -0.5, 1.3))):            # fallen cones
        cone_bit(m, Vector((x, y, 0.08)), Vector((math.cos(a), math.sin(a), 0.8)), CONE, NUT, 20 + k)
    done(m)

def cone_bit(m, p, d, col, nut, k):
    """an opened pinyon cone: a squat 5-sided bicone, pale nuts showing on the open face, brown scales behind. 10 tris"""
    bicone(m, 0.12, 0.07, 0.09, seg=5, loc=tuple(p), rot=aim(d, k * 0.7), col=nut, col2=col)

# ================= winter =================
def wintergreen():
    """winter, north, east and mountain: glossy evergreen leaves in little whorls on short stems and fat red berries,
    poking up through a drift of snow"""
    m = Mesh('season_wintergreen', 1507)
    SNOW, SNOW_D = '#dae2ec', '#b4c2d2'   # r03: the palette's snow (0xe0eaf6 north, 0xdde4ec east), not paper white
    LEAF, LEAF_L, BRONZE = '#2e8a3e', '#4aac52', '#8a4a32'
    RED = '#ec2028'
    vs = m.cyl(0.6, 0.12, r2=0.36, col=SNOW, seg=7, jit=0.03)                           # the snow drift
    fs = {f for v in vs for f in v.link_faces}
    for f in fs:
        paint(m, [f], SNOW if f.calc_center_median().z > 0.1 else SNOW_D, 0.02)
    m.sphere(0.2, loc=(0.3, 0.2, 0.1), scl=(1.3, 1, 0.6), col=SNOW, seg=5, rings=3, jit=0.02, var=0.02)
    S = [((0.0, -0.12), 0.44, 0.0), ((-0.25, 0.04), 0.36, 1.2), ((0.22, -0.04), 0.38, 2.3), ((-0.02, 0.2), 0.32, 3.6)]
    for n, ((x, y), h, sp) in enumerate(S):
        base = Vector((x, y, 0.1)); top = Vector((x, y, h))
        stem(m, base, top, 0.02, '#6a3a2a')
        for k in range(4):                                                              # the whorl of leaves
            a = sp + 2 * pi * k / 4
            leaf(m, tuple(top - Vector((0, 0, 0.02))), (math.cos(a), math.sin(a), 0.25 if k % 2 else 0.4), 0.27, 0.17,
                 LEAF_L if (k + n) % 2 else LEAF, lift=0.035, under=BRONZE)
        for j in range(2 if n < 3 else 1):                                             # berries hanging below the leaves
            a = sp + pi / 4 + j * pi
            p = top + Vector((0.11 * math.cos(a), 0.11 * math.sin(a), -0.12 - 0.03 * j))
            bicone(m, 0.075, 0.07, 0.07, seg=5, loc=tuple(p), rot=(0.3, 0.2, a), col=RED, col2='#b01420')
    done(m)

def yaupon():
    """winter, gulf: a dense yaupon holly, small dark glossy leaves on grey stems, smothered in bright red berries"""
    m = Mesh('season_yaupon', 1508)
    STEM = '#857e74'
    LEAF, LEAF_L, LEAF_D = '#3f7e3c', '#58a04a', '#244a28'
    RED, RED_L = '#e2202a', '#ff4a3c'
    for (x, y) in ((0.0, 0.0), (0.22, 0.06), (-0.2, 0.08)):
        m.tube([(x * 0.2, y * 0.2, 0.0), (x, y, 0.42)], [0.04, 0.028], col=STEM, sides=3)
    C = [((0.0, 0.02, 0.6), 0.48, (1.2, 1.05, 0.8)), ((0.4, 0.1, 0.44), 0.3, (1.0, 1.0, 0.85)), ((-0.4, 0.08, 0.46), 0.3, (1.0, 1.0, 0.85)),
         ((0.05, 0.1, 0.88), 0.28, (1.0, 1.0, 0.75))]
    for n, (c, r, s) in enumerate(C):
        clump(m, r, c, s, col=LEAF_L if n == 3 else LEAF, col_lo=LEAF_D, jit=0.03, sprigs=8, sub=2 if n == 0 else 0)
    # berries in pairs all over the outside, more on the front half
    rng = m.rng
    dirs = [(0, -1, 0.2), (-0.6, -0.8, 0.5), (0.6, -0.8, 0.45), (0.3, -0.9, -0.15), (-0.4, -0.9, -0.1), (0.95, -0.3, 0.3),
            (-0.95, -0.3, 0.3), (0.2, -0.5, 0.85), (-0.2, 0.8, 0.5)]
    for n, d in enumerate(dirs):
        p = surf(C[0][0], C[0][1], C[0][2], d) + Vector(d).normalized() * 0.03
        for j in range(2):
            q = p + Vector((rng.uniform(-0.06, 0.06), rng.uniform(-0.06, 0.06), -0.06 * j))
            bicone(m, 0.055, 0.055, 0.055, seg=4, loc=tuple(q), rot=(rng.uniform(0, 0.5), rng.uniform(0, 0.5), rng.uniform(0, pi)),
                   col=RED_L if (n + j) % 2 else RED, col2='#a8141c')
    for ci, d in ((1, (0.5, -0.8, 0.3)), (2, (-0.5, -0.8, 0.3)), (3, (0.0, -0.9, 0.4)), (1, (1, 0, 0.3)), (2, (-1, 0, 0.3)), (1, (0.4, 0.8, 0.3))):
        c, r, s = C[ci]
        p = surf(c, r, s, d) + Vector(d).normalized() * 0.03
        bicone(m, 0.055, 0.055, 0.055, seg=4, loc=tuple(p), rot=(0.3, 0.2, ci), col=RED, col2='#a8141c')
    done(m)

pasqueflower(); desertmarigold(); blackberry(); pricklypear(); pawpaw(); pinyon(); wintergreen(); yaupon()

# ---------------- stats, budgets and the manifest ----------------
ORDER = ['season_pasqueflower', 'season_desertmarigold', 'season_blackberry', 'season_pricklypear', 'season_pawpaw',
         'season_pinyon', 'season_wintergreen', 'season_yaupon']
HMAX = {'season_pawpaw': 2.6, 'season_pinyon': 2.6}
BEFORE = {'season_pasqueflower': 250, 'season_desertmarigold': 296, 'season_blackberry': 288, 'season_pricklypear': 254,
          'season_pawpaw': 298, 'season_pinyon': 272, 'season_wintergreen': 242, 'season_yaupon': 296}   # 0.73 budget: 1.6x
man = []; ok = True
print('%-24s %6s %6s %6s %7s' % ('plant', 'tris', 'h', 'r', 'zmin'))
for name in ORDER:
    ob = ASSETS[name]; t = tris(ob)
    vs = [v.co for v in ob.data.vertices]
    r = max(math.hypot(v.x, v.y) for v in vs); h = max(v.z for v in vs); zmin = min(v.z for v in vs)
    bad = t > BEFORE[name] * 1.6 or h > HMAX.get(name, 1.25)
    ok = ok and not bad
    man.append({'name': name, 'tris': t, 'h': round(h, 2), 'r': round(r, 2)})
    print('%-24s %6d %6.2f %6.2f %7.3f%s' % (name, t, h, r, zmin, '  OVER' if bad else ''))
    ob['yaw'] = -35.0; ob['pitch'] = 24.0
print('ALL WITHIN BUDGET' if ok else 'SOMETHING IS OVER')
json.dump(man, open(os.path.join(HERE, 'season_plants.json'), 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'season_plants.blend'))
kw = dict(filepath=os.path.join(OUT, 'season_plants.glb'), export_format='GLB', use_selection=False, export_apply=True, export_normals=False, export_texcoords=False, export_yup=True)
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
print('wrote', OUT)
