# Sundown Reach (0.73): the people, modelled, rigged, unwrapped and animated in Blender.
# Usage: blender -b --factory-startup --python build_human.py -- OUT m|f|c     (man, woman, child)
#
# Heroic, stylised proportions for the ADULTS: the man is a broad V (wide shoulders, barrel chest, narrow waist, thick
# arms and neck, solid legs); the woman is a clear hourglass (full bust, small waist, wide hips and seat, shapely
# thighs). The CHILD ('c') is a separate, straight, slim body with a child's head-to-height ratio and no adult shaping.
# Everything is lofted from rings along a 22-bone skeleton with explicit weights, and every face is unwrapped into
# one 512 px atlas laid out like WoW's character texture: head, torso, arms, hands, legs and feet each get a band,
# wrapped around the body with the front in the middle, so the game paints skin, faces and clothing straight into it.
# The pelvis and legs are one continuous surface; elbows and knees share their ring between the two bands.
# Hair styles, beards and clothing pieces (duster, robe, boot shafts, gauntlet cuffs, bandana, mask) are separate
# meshes on the same skeleton; the game picks which to show (geosets) and merges them into one mesh.
# Faces carry shape keys (nose, lips, cheekbones, jaw, brow, eyelids) and the body two builds (heavy, lean); the game
# bakes the chosen mix into the mesh once. Clips: idle, walk, run, swing, shoot1 (pistol), shoot2 (long gun), cast,
# death and ride. Faces -Y in Blender (= +Z in the game).
import bpy, bmesh, math, random, sys, os, json
from mathutils import Vector, Matrix, Quaternion

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['/tmp/human', 'm']
OUT, SEX = ARGS[0], ARGS[1]
os.makedirs(OUT, exist_ok=True)
MALE = SEX == 'm'
CHILD = SEX == 'c'
FEM = SEX == 'f'
rng = random.Random({'m': 11, 'f': 12, 'c': 13}[SEX])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24
TAU = 2 * math.pi
S, C = math.sin, math.cos
clamp = lambda x, a=0.0, b=1.0: max(a, min(b, x))
smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(clamp(x))
gauss = lambda d, s: math.exp(-(d / s) ** 2)

# ---------------- proportions ----------------
# Everything is modelled in "grown-up space" (a man 2.30 tall; the woman 0.94 of it). The child is modelled there too,
# with its own straight tables, and then squeezed: legs and trunk shorter, the head hardly smaller (cmap below).
FZ = 0.94 if FEM else 1.0
Z = lambda z: z * FZ

def pl(x, pts):
    """piecewise-linear lookup"""
    if x <= pts[0][0]: return pts[0][1] + (x - pts[0][0])
    for (a, av), (b, bv) in zip(pts, pts[1:]):
        if x <= b: return av + (bv - av) * (x - a) / (b - a)
    return pts[-1][1] + (x - pts[-1][0]) * 0.9

def spline(z, table, j):
    """smooth (Hermite) interpolation of column j of a table keyed by height in column 0"""
    n = len(table)
    if z <= table[0][0]: return table[0][j]
    if z >= table[-1][0]: return table[-1][j]
    i = max(k for k in range(n - 1) if table[k][0] <= z)
    z0, z1 = table[i][0], table[i + 1][0]; h = z1 - z0; t = (z - z0) / h
    def slope(k):
        a, b = max(0, k - 1), min(n - 1, k + 1)
        return (table[b][j] - table[a][j]) / (table[b][0] - table[a][0])
    p0, p1, m0, m1 = table[i][j], table[i + 1][j], slope(i) * h, slope(i + 1) * h
    t2, t3 = t * t, t * t * t
    return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * m1

CZ = [(0.0, 0.0), (0.12, 0.085), (0.62, 0.40), (1.08, 0.70), (1.52, 0.965), (1.79, 1.135), (1.97, 1.235), (2.30, 1.53)]
CS_BODY, CS_HEAD = 0.66, 0.90
HEAD_KINDS = ('head', 'nose', 'ear', 'hair', 'beard', 'mask', 'glint')
def cmap(v, k=None):
    """grown-up space -> the child's own space (the identity for adults)"""
    if not CHILD:
        if FEM and k in HEAD_KINDS and v[2] < 2.13 * FZ: return Vector((v[0], v[1], 2.13 * FZ - (2.13 * FZ - v[2]) * 0.91))   # a shorter lower face
        return Vector(v)
    head = k in HEAD_KINDS
    s = CS_HEAD if head else CS_BODY
    hz = 2.13 - (2.13 - v[2]) * 0.84 if v[2] < 2.13 else v[2]     # a short lower face
    z = pl(1.97, CZ) + (hz - 1.97) * CS_HEAD if head else pl(v[2], CZ)
    return Vector((v[0] * s, v[1] * s, z))

# ---------------- atlas (512 px, top-left origin, the way the game paints it) ----------------
REG = {
    'head': (0, 0, 192, 160), 'torso': (192, 0, 256, 160), 'hair': (448, 0, 64, 160),
    'uarm': (0, 160, 128, 96), 'larm': (128, 160, 128, 96), 'hand': (256, 160, 96, 96), 'foot': (352, 160, 96, 96), 'beard': (448, 160, 64, 96),
    'uleg': (0, 256, 128, 128), 'lleg': (128, 256, 128, 128), 'coat': (256, 256, 128, 128), 'sleeve1': (384, 256, 128, 64), 'sleeve2': (384, 320, 128, 64),
    'skirt': (0, 384, 192, 128), 'robe': (192, 384, 128, 128),
    'sw_hat': (320, 384, 64, 64), 'sw_sho': (384, 384, 64, 64), 'sw_wpn': (448, 384, 64, 64), 'sw_off': (320, 448, 64, 64), 'sw_neck': (384, 448, 64, 64), 'sw_misc': (448, 448, 64, 64),
}
WRAP = 0.86   # the share of a band's width one turn takes; the rest is margin the painter wraps into
def uv_cyl(reg, a, t):
    """a: angle from the front (-pi..pi, + toward the body's left), t: 0 bottom .. 1 top of the band"""
    x0, y0, w, h = REG[reg]
    if reg != 'head': t = clamp(t, 0.022, 0.978)   # keep off the band's edge, or the next band bleeds in as a line at a joint
    u = x0 + w * (0.5 + a / TAU * WRAP)
    v = y0 + h * (0.03 + (1 - clamp(t, -0.2, 1.2)) * 0.94)
    return (u / 512.0, 1.0 - v / 512.0)
def uv_rect(reg, s, t):
    x0, y0, w, h = REG[reg]
    return ((x0 + w * (0.04 + 0.92 * clamp(s))) / 512.0, 1.0 - (y0 + h * (0.04 + 0.92 * (1 - clamp(t)))) / 512.0)

# ---------------- skeleton ----------------
BONES = [
    ('root', None, (0, 0, 0), (0, 0.3, 0)),
    ('hips', 'root', (0, 0, Z(1.10)), (0, 0, Z(1.30))),
    ('spine', 'hips', (0, 0, Z(1.30)), (0, 0, Z(1.52))),
    ('chest', 'spine', (0, 0, Z(1.52)), (0, 0, Z(1.82))),
    ('neck', 'chest', (0, 0, Z(1.84)), (0, -0.01, Z(1.97))),
    ('head', 'neck', (0, -0.01, Z(1.97)), (0, -0.01, Z(2.30))),
]
# joint x positions: shoulder, elbow, wrist, hand tip, hip, knee, ankle
JX = {'m': (0.365, 0.488, 0.558, 0.592, 0.128, 0.15, 0.165),
      'f': (0.258, 0.352, 0.43, 0.462, 0.135, 0.108, 0.098),
      'c': (0.262, 0.335, 0.39, 0.415, 0.115, 0.115, 0.115)}[SEX]
JOINT = {}
for s, sx in (('L', 1), ('R', -1)):
    sh = (sx * JX[0], 0.01, Z(1.79)); el = (sx * JX[1], 0.035, Z(1.44)); wr = (sx * JX[2], 0.0, Z(1.14)); ht = (sx * JX[3], -0.02, Z(0.92))
    hp = (sx * JX[4], 0, Z(1.08)); kn = (sx * JX[5], 0.0, Z(0.62)); an = (sx * JX[6], 0.02, Z(0.12))
    toe = (an[0] * 1.02, -0.16, Z(0.03))
    JOINT.update({'sh' + s: sh, 'el' + s: el, 'wr' + s: wr, 'ht' + s: ht, 'hp' + s: hp, 'kn' + s: kn, 'an' + s: an, 'toe' + s: toe})
    BONES += [('clav.' + s, 'chest', (sx * 0.05, 0, Z(1.80)), sh), ('upperarm.' + s, 'clav.' + s, sh, el), ('forearm.' + s, 'upperarm.' + s, el, wr),
              ('hand.' + s, 'forearm.' + s, wr, ht), ('thigh.' + s, 'hips', hp, kn), ('shin.' + s, 'thigh.' + s, kn, an), ('foot.' + s, 'shin.' + s, an, toe)]
arm_data = bpy.data.armatures.new('HumanRig')
arm = bpy.data.objects.new('HumanRig', arm_data)
scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for name, parent, h, t in BONES:
    eb = arm_data.edit_bones.new(name); eb.head, eb.tail = cmap(h), cmap(t); eb.roll = 0
    if name == 'root': eb.head, eb.tail = Vector(h), Vector(t)
    if parent: eb.parent = arm_data.edit_bones[parent]; eb.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------- mesh parts ----------------
class Part:
    def __init__(s, name, kind):
        s.name, s.kind = name, kind
        s.v, s.w, s.k, s.f, s.uv = [], [], [], [], []   # verts, weights, morph kind per vert, faces, uv per face corner
    def add(s, p, w, k=None):
        s.v.append(Vector(p)); s.w.append(w); s.k.append(k or s.kind); return len(s.v) - 1
    def face(s, idx, uvs):
        s.f.append(list(idx)); s.uv.append(list(uvs))
    def ring(s, pts, wts, kind=None):
        return [s.add(p, w, kind) for p, w in zip(pts, wts)]

def norm_w(w):
    t = sum(w.values()) or 1.0
    return {k: v / t for k, v in w.items() if v > 1e-4}

def strip(P, A, B, uvA, uvB, reg, wrap=True, skip=None):
    """quads between two rings of vertex ids; the uvs are per ring, so two bands can share one ring of vertices"""
    n = len(A); turn = REG[reg][2] * WRAP / 512.0
    for k in range(n if wrap else n - 1):
        if skip and skip(k): continue
        k2 = (k + 1) % n
        u = [uvA[k], uvA[k2], uvB[k2], uvB[k]]
        u = [u[0]] + [(x + turn * round((u[0][0] - x) / turn), y) for x, y in u[1:]]
        q = [A[k], A[k2], B[k2], B[k]]
        if len(set(q)) < 4:
            seen, qq, uu = set(), [], []
            for i, t in zip(q, u):
                if i not in seen: seen.add(i); qq.append(i); uu.append(t)
            if len(qq) > 2: P.face(qq, uu)
            continue
        P.face(q, u)

def cap(P, ring_ids, center, w, uv_c, uv_ring, kind=None):
    ci = P.add(center, w, kind)
    n = len(ring_ids)
    for k in range(n):
        k2 = (k + 1) % n
        P.face([ci, ring_ids[k2], ring_ids[k]], [uv_c, uv_ring[k2], uv_ring[k]])

def sel(a, p):
    """signed superellipse coordinate"""
    c = abs(a) ** (2.0 / p)
    return c if a >= 0 else -c

def wrap_a(a): return (a + math.pi) % TAU - math.pi

# ---------------- torso: a surface (angle, height) with the chest, bust and seat shaped on it ----------------
# (height, half width, depth in front, depth behind)
TORSO = {
    'm': [(1.00, 0.170, 0.115, 0.132), (1.08, 0.218, 0.130, 0.150), (1.18, 0.216, 0.128, 0.148), (1.27, 0.188, 0.122, 0.128), (1.37, 0.180, 0.126, 0.118),
          (1.46, 0.218, 0.148, 0.132), (1.55, 0.282, 0.172, 0.158), (1.64, 0.328, 0.186, 0.176), (1.72, 0.338, 0.186, 0.180), (1.79, 0.338, 0.170, 0.172),
          (1.84, 0.318, 0.146, 0.158), (1.875, 0.248, 0.122, 0.138), (1.91, 0.165, 0.102, 0.114), (1.93, 0.112, 0.088, 0.100)],
    'f': [(1.00, 0.180, 0.110, 0.130), (1.07, 0.248, 0.128, 0.152), (1.15, 0.254, 0.130, 0.148), (1.24, 0.212, 0.116, 0.114), (1.32, 0.156, 0.098, 0.092),
          (1.38, 0.138, 0.094, 0.090), (1.46, 0.150, 0.102, 0.096), (1.54, 0.178, 0.112, 0.108), (1.62, 0.200, 0.118, 0.118), (1.71, 0.215, 0.116, 0.122),
          (1.79, 0.212, 0.102, 0.114), (1.84, 0.172, 0.085, 0.100), (1.875, 0.130, 0.070, 0.082), (1.91, 0.072, 0.062, 0.064)],
    'c': [(1.00, 0.140, 0.100, 0.108), (1.08, 0.198, 0.116, 0.126), (1.18, 0.194, 0.118, 0.122), (1.30, 0.180, 0.118, 0.108), (1.40, 0.182, 0.118, 0.108),
          (1.52, 0.198, 0.124, 0.114), (1.64, 0.212, 0.126, 0.120), (1.73, 0.224, 0.118, 0.118), (1.80, 0.224, 0.100, 0.108), (1.85, 0.180, 0.085, 0.095), (1.91, 0.080, 0.072, 0.074)],
}[SEX]
TZ0, TZ1 = 1.00, 1.90          # the torso band of the atlas covers these heights
def torso_t(z): return (z - TZ0) / (TZ1 - TZ0)

def seat(ax, z):
    """how far the seat stands out behind, the same on the pelvis and on the tops of the thighs"""
    amp, cx, cz, up, down = {'m': (0.022, 0.09, 1.07, 0.17, 0.17), 'f': (0.078, 0.112, 1.075, 0.20, 0.17), 'c': (0.008, 0.08, 1.07, 0.15, 0.15)}[SEX]
    dz = z - cz; r2 = ((ax - cx) / 0.15) ** 2 + (dz / (up if dz > 0 else down)) ** 2
    return amp * max(0.0, 1 - r2) ** 0.8

def torso_xy(a, z, infl=0.0):
    hw, df, db = spline(z, TORSO, 1), spline(z, TORSO, 2), spline(z, TORSO, 3)
    sa, ca = S(a), C(a)
    p = 2.6 if MALE else 2.35
    x = hw * sel(sa, p)
    y = -(df if ca > 0 else db) * sel(ca, p if ca > 0 else 2.3)
    fr, bk = smooth(ca / 0.45), smooth(-ca / 0.45)
    ax = abs(x)
    if MALE:
        # two slabs of pectoral with a crisp lower edge, a groove down the middle, shoulder blades and the spine
        lo = smooth((z - 1.56) / 0.09); hi = 1 - smooth((z - 1.70) / 0.14)
        y -= fr * 0.017 * lo * hi * gauss(ax - 0.14, 0.13)
        y += fr * 0.010 * gauss(ax, 0.028) * smooth((z - 1.42) / 0.1) * (1 - smooth((z - 1.76) / 0.08))
        y += bk * (0.016 * gauss(ax - 0.14, 0.09) * gauss(z - 1.68, 0.11) - 0.016 * gauss(ax, 0.03) * gauss(z - 1.58, 0.22))
    elif FEM:
        # the bust: two rounded forms, fuller below than above, high on the ribs
        dz = z - 1.595; rz = 0.175 if dz > 0 else 0.092
        r2 = ((ax - 0.096) / 0.118) ** 2 + (dz / rz) ** 2
        lobe = max(0.0, 1 - r2) ** 0.55
        bridge = 0.42 * max(0.0, 1 - (dz / (rz * 0.9)) ** 2) ** 0.7 * (1 - smooth((ax - 0.02) / 0.09))
        y -= fr * 0.118 * max(lobe, bridge)
        x *= 1 + 0.05 * gauss(z - 1.60, 0.06) * fr * (1 - fr * 0.5)
        # the seat: two full round cheeks
        y += bk * 0.022 * gauss(ax, 0.05) * gauss(z - 1.42, 0.16)     # the hollow of the back
        y -= bk * 0.010 * gauss(ax, 0.04) * gauss(z - 1.42, 0.16)
    y += bk * seat(ax, z)
    if infl:
        x += infl * S(a); y -= infl * C(a)
    return x, y

def torso_w(p):
    z = p.z / FZ
    if z < 1.16: w = {'hips': 1.0}
    elif z < 1.36: t = smooth((z - 1.16) / 0.20); w = {'hips': 1 - t, 'spine': t}
    elif z < 1.48: w = {'spine': 1.0}
    elif z < 1.62: t = smooth((z - 1.48) / 0.14); w = {'spine': 1 - t, 'chest': t}
    elif z < 1.83: w = {'chest': 1.0}
    else: t = smooth((z - 1.83) / 0.1) * 0.6 * (1 - smooth((abs(p.x) - 0.08) / 0.1)); w = {'chest': 1 - t, 'neck': t}
    shx = JX[0]
    k = clamp((abs(p.x) - shx * 0.55) / (shx * 0.4)) * clamp((z - 1.62) / 0.14) * 0.6
    if k > 0:   # the shoulders follow the arm a little
        side = 'L' if p.x > 0 else 'R'
        w = {b: v * (1 - k) for b, v in w.items()}; w['upperarm.' + side] = w.get('upperarm.' + side, 0) + k * 0.55; w['clav.' + side] = w.get('clav.' + side, 0) + k * 0.45
    if z < 1.17 and abs(p.x) > 0.04:   # the seat follows the thighs a little
        side = 'L' if p.x > 0 else 'R'; k = smooth((1.17 - z) / 0.13) * 0.42 * clamp((abs(p.x) - 0.04) / 0.08)
        w = {b: v * (1 - k) for b, v in w.items()}; w['thigh.' + side] = k
    return norm_w(w)

NB = 28   # around the body: vertex 0 is the middle of the back, vertex NB/2 the middle of the front
ANG = [-math.pi + TAU * k / NB for k in range(NB)]
ZT = {'m': [1.09, 1.14, 1.21, 1.29, 1.37, 1.45, 1.53, 1.59, 1.65, 1.72, 1.78, 1.83, 1.865, 1.90, 1.93],
      'f': [1.08, 1.13, 1.19, 1.26, 1.34, 1.40, 1.47, 1.505, 1.535, 1.57, 1.60, 1.635, 1.68, 1.735, 1.79, 1.84, 1.875, 1.91],
      'c': [1.09, 1.16, 1.25, 1.34, 1.43, 1.52, 1.62, 1.71, 1.78, 1.83, 1.87, 1.91]}[SEX]

def torso_ring(z, infl=0.0, angs=ANG):
    return [Vector((*torso_xy(a, z, infl), Z(z))) for a in angs]

# ---------------- legs ----------------
# (share of the bone from its top, half width, depth in front, depth behind); the thigh runs 0..1, then the shin
THIGH = {'m': [(0.13, 0.110, 0.140, 0.136), (0.28, 0.120, 0.144, 0.124), (0.56, 0.114, 0.128, 0.102), (0.84, 0.086, 0.094, 0.084), (1.0, 0.082, 0.090, 0.080)],
         'f': [(0.13, 0.130, 0.128, 0.140), (0.28, 0.120, 0.116, 0.118), (0.56, 0.093, 0.092, 0.090), (0.84, 0.067, 0.068, 0.064), (1.0, 0.060, 0.064, 0.058)],
         'c': [(0.13, 0.086, 0.094, 0.098), (0.28, 0.084, 0.090, 0.090), (0.56, 0.072, 0.078, 0.074), (0.84, 0.062, 0.066, 0.064), (1.0, 0.062, 0.068, 0.060)]}[SEX]
SHIN = {'m': [(0.13, 0.086, 0.080, 0.100), (0.27, 0.102, 0.084, 0.132), (0.46, 0.090, 0.076, 0.110), (0.68, 0.068, 0.062, 0.070), (0.87, 0.058, 0.056, 0.058), (1.0, 0.060, 0.062, 0.062), (1.08, 0.058, 0.060, 0.058)],
        'f': [(0.13, 0.061, 0.060, 0.070), (0.27, 0.070, 0.061, 0.090), (0.46, 0.060, 0.055, 0.074), (0.68, 0.045, 0.043, 0.048), (0.87, 0.037, 0.037, 0.038), (1.0, 0.041, 0.043, 0.042), (1.08, 0.040, 0.042, 0.040)],
        'c': [(0.13, 0.060, 0.060, 0.066), (0.27, 0.064, 0.060, 0.076), (0.46, 0.058, 0.056, 0.066), (0.68, 0.050, 0.050, 0.052), (0.87, 0.045, 0.046, 0.046), (1.0, 0.048, 0.050, 0.050), (1.08, 0.047, 0.049, 0.048)]}[SEX]

def leg_point(side, seg, t):
    """centre of the leg and its axis, seg 0 thigh / 1 shin, t along the bone"""
    a, b = (('hp', 'kn'), ('kn', 'an'))[seg]
    A, B = Vector(JOINT[a + side]), Vector(JOINT[b + side])
    return A.lerp(B, t), (B - A).normalized()

def leg_ring_at(c, ax, phis, rx, rf, rb, side):
    front = Vector((0, -1, 0)); e2 = (front - ax * front.dot(ax)).normalized()
    e1 = Vector((1, 0, 0)) - ax * ax.x; e1 = (e1 - e2 * e1.dot(e2)).normalized()
    sx = 1 if side == 'L' else -1
    pts = []
    for ph in phis:
        p = c + e1 * (rx * S(ph)) + e2 * ((rf if C(ph) > 0 else rb) * C(ph))
        if p.x * sx < 0.004: p.x = 0.004 * sx
        if C(ph) < 0: p.y += seat(abs(p.x), p.z / FZ) * smooth(-C(ph) / 0.45)
        pts.append(p)
    return pts

def leg_w(side):
    def w(p, seg, t):
        if seg == 0:
            if t < 0.16: k = smooth((t + 0.05) / 0.21); return norm_w({'thigh.' + side: 0.45 + 0.45 * k, 'hips': 0.55 - 0.45 * k})
            if t < 0.30: k = smooth((t - 0.16) / 0.14); return norm_w({'thigh.' + side: 0.9 + 0.1 * k, 'hips': 0.1 * (1 - k)})
            if t < 0.82: return {'thigh.' + side: 1.0}
            k = 0.5 * smooth((t - 0.82) / 0.18); return norm_w({'thigh.' + side: 1 - k, 'shin.' + side: k})
        if t < 0.18: k = 0.5 + 0.5 * smooth(t / 0.18); return norm_w({'thigh.' + side: 1 - k, 'shin.' + side: k})
        if t < 0.90: return {'shin.' + side: 1.0}
        k = 0.6 * smooth((t - 0.90) / 0.16); return norm_w({'shin.' + side: 1 - k, 'foot.' + side: k})
    return w

def leg_rows(side):
    """(segment, t, rx, rf, rb, region, band t) for every ring below the pelvis"""
    rows = []
    n = len(THIGH)
    for t, rx, rf, rb in THIGH: rows.append((0, t, rx, rf, rb, 'uleg', 1 - t))
    for t, rx, rf, rb in SHIN: rows.append((1, t, rx, rf, rb, 'lleg', 1 - t))
    return rows

def build_torso(P):
    """the trunk and both legs as one surface"""
    ids = []
    for z in ZT:
        pts = torso_ring(z)
        ids.append(P.ring(pts, [torso_w(p) for p in pts], 'torso'))
    uvs = [[uv_cyl('torso', a, torso_t(z)) for a in ANG] for z in ZT]
    for i in range(len(ids) - 1): strip(P, ids[i], ids[i + 1], uvs[i], uvs[i + 1], 'torso')
    cap(P, ids[-1], Vector((0, 0, Z(ZT[-1]) + 0.012)), {'neck': 0.5, 'chest': 0.5}, uv_cyl('torso', 0, 1), uvs[-1])
    # the crotch: a short strip from the front of the pelvis ring to the back, and each leg grows from half the ring
    h = NB // 2
    front, back = P.v[ids[0][h]].copy(), P.v[ids[0][0]].copy()
    zc = Z(1.015)
    crotch = []
    for i, (f, dz) in enumerate([(0.2, 0.75), (0.5, 1.0), (0.8, 0.7)]):
        p = Vector((0, front.y + (back.y - front.y) * f, front.z + (zc - front.z) * dz))
        crotch.append(P.add(p, torso_w(p), 'torso'))
    for side in ('L', 'R'):
        sx = 1 if side == 'L' else -1
        if side == 'L':
            ring = [ids[0][(h + k) % NB] for k in range(h + 1)] + crotch[::-1]
        else:
            ring = [ids[0][k] for k in range(h + 1)] + crotch
        n = len(ring)
        cx = JX[4] * sx * 0.95
        phis = []
        for i in ring:
            ph = math.atan2(P.v[i].x - cx, -P.v[i].y)
            if phis:
                while ph - phis[-1] > math.pi: ph -= TAU
                while ph - phis[-1] < -math.pi: ph += TAU
            phis.append(ph)
        step = TAU / n * (1 if phis[1] > phis[0] else -1)
        mean0 = sum(phis) / n - step * (n - 1) / 2
        even = [mean0 + step * k for k in range(n)]
        sgn = 1 if side == 'L' else -1
        uv_of = lambda ph, reg, t: uv_cyl(reg, wrap_a(ph) * sgn, t)
        def uvring(reg, t, ph_list):
            return [uv_of(ph, reg, t) for ph in ph_list]
        prev_ids, prev_ph = ring, phis
        prev_t = 1.0
        W = leg_w(side)
        seg_rows = leg_rows(side)
        for r, (seg, t, rx, rf, rb, reg, bt) in enumerate(seg_rows):
            b = clamp((r + 1) / 3.0)
            ph = [a * (1 - b) + e * b for a, e in zip(phis, even)]
            c, ax = leg_point(side, seg, t)
            pts = leg_ring_at(c, ax, ph, rx, rf, rb, side)
            cur = P.ring(pts, [W(p, seg, t) for p in pts], 'leg')
            treg = 'lleg' if seg == 1 else 'uleg'
            strip(P, prev_ids, cur, uvring(treg, prev_t, prev_ph), uvring(treg, bt, ph), treg)
            prev_ids, prev_ph, prev_t = cur, ph, bt
            if seg == 0 and t >= 1.0: prev_t = 1.0      # the knee ring is shared: the top of the shin's band
        cc = sum((P.v[i] for i in prev_ids), Vector()) / n
        cap(P, prev_ids, cc, {'foot.' + side: 0.6, 'shin.' + side: 0.4}, uv_of(0, 'lleg', 0), uvring('lleg', 0, prev_ph), 'leg')

# ---------------- arms ----------------
def arm_axes(side):
    sh, el, wr = Vector(JOINT['sh' + side]), Vector(JOINT['el' + side]), Vector(JOINT['wr' + side])
    return sh, el, wr, (el - sh), (wr - el)

# the shoulder: centre offsets from the joint (outward, up), axis (outward, down), half width, depth
DELT = {'m': [(-0.145, 0.000, 1.0, 0.45, 0.040, 0.075), (-0.085, -0.002, 1.0, 0.55, 0.080, 0.110), (-0.016, -0.028, 0.85, 0.80, 0.102, 0.126), (0.034, -0.090, 0.45, 1.0, 0.108, 0.120)],
        'f': [(-0.085, 0.004, 1.0, 0.45, 0.028, 0.045), (-0.045, 0.002, 1.0, 0.60, 0.050, 0.066), (-0.004, -0.014, 0.8, 0.9, 0.068, 0.074), (0.018, -0.072, 0.4, 1.0, 0.066, 0.069)],
        'c': [(-0.085, 0.000, 1.0, 0.45, 0.028, 0.045), (-0.045, -0.002, 1.0, 0.60, 0.048, 0.062), (-0.006, -0.018, 0.8, 0.9, 0.062, 0.068), (0.016, -0.074, 0.4, 1.0, 0.060, 0.064)]}[SEX]
# (share of the bone, half width, depth): upper arm from the shoulder, then the forearm from the elbow
UPPER = {'m': [(0.40, 0.096, 0.102), (0.54, 0.097, 0.108), (0.70, 0.093, 0.101), (0.86, 0.083, 0.086), (1.0, 0.078, 0.078)],
         'f': [(0.40, 0.058, 0.060), (0.54, 0.059, 0.061), (0.70, 0.055, 0.056), (0.86, 0.048, 0.050), (1.0, 0.046, 0.047)],
         'c': [(0.40, 0.053, 0.055), (0.54, 0.052, 0.054), (0.70, 0.050, 0.052), (0.86, 0.046, 0.048), (1.0, 0.045, 0.047)]}[SEX]
FORE = {'m': [(0.14, 0.088, 0.085), (0.28, 0.089, 0.084), (0.50, 0.080, 0.070), (0.75, 0.066, 0.055), (0.92, 0.057, 0.045), (1.02, 0.056, 0.043)],
        'f': [(0.14, 0.052, 0.050), (0.28, 0.055, 0.051), (0.50, 0.048, 0.043), (0.75, 0.039, 0.033), (0.92, 0.035, 0.028), (1.02, 0.036, 0.029)],
        'c': [(0.14, 0.048, 0.047), (0.28, 0.049, 0.047), (0.50, 0.045, 0.042), (0.75, 0.040, 0.035), (0.92, 0.037, 0.031), (1.02, 0.038, 0.031)]}[SEX]
NL = 10

def arm_ring(c, ax, side, rx, rf):
    sx = 1 if side == 'L' else -1
    ax = ax.normalized()
    front = Vector((0, -1, 0)); e2 = (front - ax * front.dot(ax)).normalized()
    e1 = e2.cross(ax).normalized() * sx
    pts, angs = [], []
    for k in range(NL):
        a = -math.pi + TAU * k / NL
        pts.append(c + e1 * (rx * S(a)) + e2 * (rf * C(a))); angs.append(a)
    return pts, angs

def arm_w(side):
    sh, el, wr, ua, fa = arm_axes(side)
    def w(p, seg, t):
        if seg < 0:   # the rings buried in the chest
            k = [0.15, 0.45, 0.8, 1.0][-seg - 1]
            return norm_w({'upperarm.' + side: k, 'clav.' + side: (1 - k) * 0.65, 'chest': (1 - k) * 0.35})
        if seg == 0:
            if t < 0.82: return {'upperarm.' + side: 1.0}
            k = 0.5 * smooth((t - 0.82) / 0.18); return norm_w({'upperarm.' + side: 1 - k, 'forearm.' + side: k})
        if t < 0.2: k = 0.5 + 0.5 * smooth(t / 0.2); return norm_w({'upperarm.' + side: 1 - k, 'forearm.' + side: k})
        if t < 0.9: return {'forearm.' + side: 1.0}
        k = 0.5 * smooth((t - 0.9) / 0.14); return norm_w({'forearm.' + side: 1 - k, 'hand.' + side: k})
    return w

def arm_rows(side):
    """(centre, axis, half width, depth, segment, t, band t) down the arm; segment < 0 marks the shoulder rings"""
    sh, el, wr, ua, fa = arm_axes(side)
    sx = 1 if side == 'L' else -1
    rows = []
    for i, (out, up, axo, axd, rx, rf) in enumerate(DELT):
        rows.append((sh + Vector((sx * out, 0, up * FZ)), Vector((sx * axo, 0, -axd)), rx, rf, -(i + 1), 0.0, 1.0 - i * 0.08))
    for t, rx, rf in UPPER:
        rows.append((sh + ua * t, ua if t < 1 else (ua.normalized() + fa.normalized()), rx, rf, 0, t, 0.72 * (1 - t) / 0.6))
    for t, rx, rf in FORE:
        rows.append((el + fa * t, fa, rx, rf, 1, t, 1 - t))
    return rows

def build_arm(P, side, inflate=0.0, region=('uarm', 'larm'), kind='arm', end=2.0, cuff=0.0, caps=True, first=0):
    W = arm_w(side)
    prev = None; last = None
    for i, (c, ax, rx, rf, seg, t, bt) in enumerate(arm_rows(side)):
        if i < first or (seg == 1 and t > end): continue
        fl = cuff * clamp((t - 0.5) / 0.35) if seg == 1 else 0
        pts, angs = arm_ring(c, ax, side, rx + inflate + fl, rf + inflate + fl)
        cur = P.ring(pts, [W(p, seg, t) for p in pts], kind)
        reg = region[1] if seg == 1 else region[0]
        uv = [uv_cyl(reg, a, bt) for a in angs]
        if prev is None:
            if caps: cap(P, cur, sum(pts, Vector()) / NL, W(pts[0], seg, t), uv[0], uv, kind)
        else:
            top = 1.0 if (seg == 1 and prev[2] == 0) else None
            puv = [uv_cyl(reg, a, top) for a in angs] if top is not None else prev[1]
            strip(P, prev[0], cur, puv, uv, reg)
        prev = (cur, uv, seg); last = (cur, pts, uv, seg, t)
    if caps: cap(P, last[0], sum(last[1], Vector()) / NL, W(last[1][0], last[3], last[4]), last[2][0], last[2], kind)

# ---------------- hands ----------------
def frame(axis, side):
    """an orthonormal frame around a limb axis: e1 points to the body's outside, e2 to the front"""
    ax = Vector(axis).normalized()
    front = Vector((0, -1, 0)) if abs(ax.y) < 0.9 else Vector((0, 0, 1))
    e2 = (front - ax * front.dot(ax)).normalized()
    e1 = e2.cross(ax).normalized()
    if e1.x * side < 0: e1 = -e1
    return ax, e1, e2

def limb_tube(P, segs, side, w, n, kind, closed=(True, True)):
    """segs: list of (center, axis, rx, rf, region, band t)"""
    prev = None
    for i, (c, ax, rx, rf, reg, t) in enumerate(segs):
        _, e1, e2 = frame(ax, side)
        angs = [-math.pi + TAU * (k + 0.5) / n for k in range(n)]
        pts = [Vector(c) + e1 * (rx * S(a)) + e2 * (rf * C(a)) for a in angs]
        cur = P.ring(pts, [w] * n, kind); uv = [uv_cyl(reg, a, t) for a in angs]
        if prev is None:
            if closed[0]: cap(P, cur, sum(pts, Vector()) / n, w, uv[0], uv, kind)
        else: strip(P, prev[0], cur, prev[1], uv, reg)
        prev = (cur, uv, pts)
    if closed[1]: cap(P, prev[0], sum(prev[2], Vector()) / n, w, prev[1][0], prev[1], kind)

HANDK = {'m': 1.50, 'f': 1.18, 'c': 1.18}[SEX]
def build_hand(P, side):
    sx = 1 if side == 'L' else -1
    wr, ht = Vector(JOINT['wr' + side]), Vector(JOINT['ht' + side])
    ax = (ht - wr).normalized()
    _, e1, e2 = frame(ax, sx)
    L = (ht - wr).length / 0.21
    k = HANDK
    R = [(-0.012, 0.035, 0.028, 0), (0.035, 0.054, 0.031, 0), (0.085, 0.060, 0.031, 0), (0.12, 0.056, 0.028, 0.004)]
    n = 8
    prev = None
    for i, (d, wf, th, cu) in enumerate(R):
        c = wr + ax * d * L * k - e1 * cu * k
        angs = [-math.pi + TAU * (j + 0.5) / n for j in range(n)]
        pts = [c + e2 * (wf * k * sel(C(a), 2.8)) + e1 * (th * k * sel(S(a), 2.4)) for a in angs]
        w = norm_w({'hand.' + side: 1.0, 'forearm.' + side: 0.4}) if i == 0 else {'hand.' + side: 1.0}
        cur = P.ring(pts, [w] * n, 'hand'); uv = [uv_cyl('hand', a, 1 - i / (len(R) - 1)) for a in angs]
        if prev is not None: strip(P, prev[0], cur, prev[1], uv, 'hand')
        prev = (cur, uv, pts)
    cap(P, prev[0], sum(prev[2], Vector()) / n, {'hand.' + side: 1.0}, prev[1][0], prev[1], 'hand')
    # four fingers curled into a loose fist, then the thumb closing over them
    kn = wr + ax * 0.12 * L * k - e1 * 0.004 * k
    hw = {'hand.' + side: 1.0}
    for off, ln, rr in [(-0.038, 0.086, 0.0160), (-0.0125, 0.092, 0.0163), (0.0125, 0.086, 0.0155), (0.036, 0.070, 0.0138)]:
        base = kn + e2 * off * k
        pts = [base]
        for frac, th in ((0.45, 1.2), (0.31, 2.35), (0.24, 3.05)):
            pts.append(pts[-1] + (ax * math.cos(th) - e1 * math.sin(th)) * ln * k * frac)
        segs = []
        for j, pnt in enumerate(pts):
            d = (pts[min(j + 1, 3)] - pts[max(j - 1, 0)]).normalized()
            r = rr * k * (1 - 0.25 * j / 3)
            segs.append((pnt, d, r, r * 0.92, 'hand', 0.2 - j * 0.05))
        limb_tube(P, segs, sx, hw, 4, 'hand', (False, True))
    t0 = wr + ax * 0.040 * L * k - e2 * 0.040 * k - e1 * 0.008 * k
    tdir = (ax * 0.62 - e2 * 0.25 - e1 * 0.74).normalized()
    segs = [(t0 + tdir * d * k, tdir, r * k, r * k, 'hand', 0.15 - i * 0.03) for i, (d, r) in enumerate([(0.0, 0.025), (0.038, 0.022), (0.072, 0.017), (0.092, 0.011)])]
    limb_tube(P, segs, sx, hw, 5, 'hand')

# ---------------- feet ----------------
FOOT = [(0.078, 0.040, 0.125, 0.012), (0.052, 0.052, 0.160, 0.0), (0.0, 0.056, 0.165, 0.0), (-0.06, 0.060, 0.118, 0.0), (-0.12, 0.062, 0.084, 0.0), (-0.17, 0.058, 0.070, 0.002), (-0.208, 0.040, 0.052, 0.010)]
FOOTK = {'m': 1.30, 'f': 1.0, 'c': 1.15}[SEX]
def build_foot(P, side):
    an = Vector(JOINT['an' + side]); k = FOOTK
    n = 10
    prev = None; first = None
    for i, (y, hw, zt, zb) in enumerate(FOOT):
        cz = (zt + zb) / 2; hz = (zt - zb) / 2 * min(k, 1.15); hx = hw * k
        if CHILD: hx *= 0.82
        angs = [-math.pi + TAU * j / n for j in range(n)]
        pts = [Vector((an.x + hx * sel(S(a), 2.5), an.y + y * k, cz + hz * sel(C(a), 2.5))) for a in angs]
        w = norm_w({'foot.' + side: 1.0, 'shin.' + side: 0.25}) if i <= 1 else {'foot.' + side: 1.0}
        cur = P.ring(pts, [w] * n, 'foot'); uv = [uv_cyl('foot', a, 1 - i / (len(FOOT) - 1)) for a in angs]
        if prev is None: cap(P, cur, sum(pts, Vector()) / n, w, uv[0], uv, 'foot')
        else: strip(P, prev[0], cur, prev[1], uv, 'foot')
        prev = (cur, uv, pts, w)
    cap(P, prev[0], sum(prev[2], Vector()) / n, prev[3], prev[1][0], prev[1], 'foot')

# ---------------- neck ----------------
NECK_R = {'m': 0.102, 'f': 0.057, 'c': 0.066}[SEX]
def build_neck(P):
    r = NECK_R
    prev = None
    for i, (z, wk, fk) in enumerate([(1.84, 1.25 if MALE else 1.15, 1.0), (1.89, 1.10, 0.97), (1.935, 0.98, 0.95), (1.975, 0.94, 0.95), (2.015, 0.9, 0.9)]):
        angs = [-math.pi + TAU * k / NL for k in range(NL)]
        pts = [Vector((r * wk * S(a), -0.004 - r * fk * C(a) * (1 if C(a) > 0 else 1.05), Z(z))) for a in angs]
        w = {'chest': 0.6, 'neck': 0.4} if i == 0 else {'neck': 1.0} if i < 3 else {'neck': 0.5, 'head': 0.5}
        cur = P.ring(pts, [w] * NL, 'neck'); uv = [uv_cyl('head', a, i * 0.005) for a in angs]
        if prev is not None: strip(P, prev[0], cur, prev[1], uv, 'head')
        prev = (cur, uv)

# ---------------- head ----------------
# (height, half width, depth in front, depth behind, squareness)
HEAD = {
    'm': [(1.952, 0.050, 0.090, 0.040, 2.6), (1.966, 0.084, 0.119, 0.064, 3.2), (1.990, 0.103, 0.123, 0.090, 3.3), (2.018, 0.111, 0.119, 0.106, 3.2), (2.045, 0.111, 0.119, 0.115, 2.9),
          (2.072, 0.113, 0.120, 0.123, 2.7), (2.100, 0.121, 0.120, 0.129, 2.6), (2.130, 0.118, 0.118, 0.132, 2.5), (2.165, 0.119, 0.122, 0.134, 2.5), (2.200, 0.122, 0.118, 0.133, 2.4),
          (2.230, 0.115, 0.104, 0.127, 2.3), (2.258, 0.098, 0.084, 0.111, 2.2), (2.283, 0.072, 0.058, 0.083, 2.2), (2.298, 0.040, 0.030, 0.046, 2.2)],
    'f': [(1.952, 0.030, 0.078, 0.030, 2.3), (1.966, 0.053, 0.106, 0.052, 2.4), (1.990, 0.078, 0.112, 0.082, 2.5), (2.018, 0.090, 0.112, 0.100, 2.5), (2.045, 0.100, 0.113, 0.110, 2.5),
          (2.072, 0.108, 0.113, 0.117, 2.5), (2.100, 0.115, 0.112, 0.123, 2.5), (2.130, 0.111, 0.108, 0.127, 2.4), (2.165, 0.112, 0.111, 0.129, 2.4), (2.200, 0.113, 0.110, 0.128, 2.3),
          (2.230, 0.108, 0.099, 0.123, 2.2), (2.258, 0.093, 0.081, 0.108, 2.2), (2.283, 0.068, 0.056, 0.080, 2.2), (2.298, 0.037, 0.028, 0.044, 2.2)],
    'c': [(1.952, 0.040, 0.066, 0.040, 2.0), (1.966, 0.070, 0.088, 0.064, 2.1), (1.990, 0.087, 0.101, 0.090, 2.1), (2.018, 0.101, 0.108, 0.108, 2.2), (2.045, 0.109, 0.112, 0.120, 2.2),
          (2.072, 0.113, 0.111, 0.126, 2.3), (2.100, 0.116, 0.110, 0.132, 2.3), (2.130, 0.114, 0.110, 0.137, 2.3), (2.165, 0.117, 0.116, 0.139, 2.3), (2.200, 0.119, 0.117, 0.138, 2.3),
          (2.230, 0.114, 0.106, 0.132, 2.2), (2.258, 0.099, 0.088, 0.116, 2.2), (2.283, 0.073, 0.061, 0.086, 2.2), (2.298, 0.040, 0.031, 0.048, 2.2)],
}[SEX]
HZ0, HZ1 = Z(1.95), Z(2.30)
HEAD_CY = -0.01
def jaw_lift(a, z):
    """the jaw line: the bottom of the face climbs from the chin back to the ears"""
    side = smooth((1 - C(a)) / 0.9)
    return {'m': 0.048, 'f': 0.040, 'c': 0.022}[SEX] * side * clamp((2.05 - z) / 0.095)

def head_r(a, z):
    """the head's surface at angle a and height z (grown-up height before Z()): returns (x, y)"""
    hw, df, db, p = (spline(z, HEAD, j) for j in (1, 2, 3, 4))
    sa, ca = S(a), C(a)
    x = hw * sel(sa, p)
    y = HEAD_CY - (df if ca > 0 else db) * sel(ca, p if ca > 0 else 2.25)
    front = smooth(ca / 0.35)
    ax = abs(x)
    soft = 0.3 if FEM else 0.25 if CHILD else 1.0
    push = 0.0   # forward, toward the viewer
    # the brow ridge and the eye sockets under it
    push += (0.012 * soft) * gauss(z - 2.166, 0.012) * (1 - smooth((ax - 0.075) / 0.035)) * (1 - 0.35 * gauss(ax, 0.012))
    push -= {'m': 0.009, 'f': 0.005, 'c': 0.004}[SEX] * gauss(z - 2.133, 0.016) * gauss(ax - 0.045, 0.027)
    # lips: the upper bow, the parting, the fuller lower lip, and the hollow under it
    lip = {'m': 0.6, 'f': 1.05, 'c': 0.5}[SEX]
    lw = 1 - smooth((ax - 0.030) / 0.020)
    push += lip * lw * (0.0075 * gauss(z - 2.053, 0.007) * (1 - 0.3 * gauss(ax, 0.008)) - 0.005 * gauss(z - 2.043, 0.004) + 0.0085 * gauss(z - 2.033, 0.007))
    push -= 0.004 * gauss(z - 2.015, 0.008) * lw
    # the chin: a square block on him, a small point on her
    if MALE: push += 0.015 * gauss(ax - 0.024, 0.028) * gauss(z - 1.981, 0.017) - 0.002 * gauss(ax, 0.006) * gauss(z - 1.981, 0.02)
    else: push += (0.009 if FEM else 0.004) * gauss(ax, 0.028) * gauss(z - 1.982, 0.016)
    y -= push * front
    # cheekbones high and wide, a hollow below them, the temples drawn in
    cb = (0.010 if not CHILD else 0.002) * gauss(abs(a) - 0.82, 0.30) * gauss(z - 2.098, 0.020)
    ho = {'m': 0.006, 'f': 0.0015, 'c': -0.002}[SEX] * gauss(abs(a) - 0.70, 0.30) * gauss(z - 2.050, 0.022)
    tm = 0.005 * gauss(abs(a) - 0.85, 0.30) * gauss(z - 2.165, 0.022)
    r = cb - ho - tm
    x += r * sa; y -= r * ca
    return x, y

NOSE_P = {'m': [(2.070, 0.0), (2.077, 0.010), (2.090, 0.029), (2.100, 0.025), (2.118, 0.015), (2.140, 0.008), (2.168, 0.0)],
          'f': [(2.072, 0.0), (2.079, 0.008), (2.090, 0.021), (2.100, 0.018), (2.118, 0.010), (2.140, 0.004), (2.165, 0.0)],
          'c': [(2.072, 0.0), (2.079, 0.006), (2.090, 0.015), (2.100, 0.012), (2.118, 0.006), (2.135, 0.002), (2.155, 0.0)]}[SEX]
def nose_push(x, z):
    """how far the nose stands out of the face at (x, z)"""
    if z <= NOSE_P[0][0] or z >= NOSE_P[-1][0]: return 0.0
    w = {'m': 1.0, 'f': 0.86, 'c': 0.86}[SEX] * spline(z, [(2.07, 0.026), (2.088, 0.035), (2.10, 0.030), (2.118, 0.022), (2.17, 0.020)], 1)
    return pl(z, NOSE_P) * max(0.0, 1 - (abs(x) / w) ** 1.7)

def head_pt(a, z):
    x, y = head_r(a, z)
    if C(a) > 0.5: y -= nose_push(x, z)
    return Vector((x, y, Z(z + jaw_lift(a, z))))

HC = Vector((0, HEAD_CY, Z(2.13)))
def head_t(z): return (z - 1.95) / 0.35
def head_uv(p):
    a = math.atan2(p.x, -(p.y - HEAD_CY)); return uv_cyl('head', a, head_t(p.z / FZ))

# samples: dense at the front where the face is
_H = [0.0, 0.05, 0.10, 0.20, 0.30, 0.40, 0.52, 0.68, 0.86, 1.08, 1.36, 1.70, 2.10, 2.60]
HANG = [-math.pi] + [-a for a in _H[::-1][:-1]] + _H
HZS = [1.952, 1.968, 1.985, 2.004, 2.022, 2.034, 2.043, 2.053, 2.065, 2.076, 2.090, 2.100, 2.120, 2.135, 2.150, 2.166, 2.184, 2.212, 2.248, 2.280, 2.297]

def build_head(P):
    prev = None
    for z in HZS:
        pts = [head_pt(a, z) for a in HANG]
        uv = [uv_cyl('head', a, head_t(p.z / FZ)) for a, p in zip(HANG, pts)]
        w = {'head': 1.0} if z > 1.97 else {'head': 0.7, 'neck': 0.3}
        cur = P.ring(pts, [w] * len(pts), 'head')
        if prev is None: cap(P, cur, Vector((0, HEAD_CY - 0.01, Z(1.975))), {'head': 1.0}, uv_cyl('head', 0, 0.0), uv)
        else: strip(P, prev[0], cur, prev[1], uv, 'head')
        prev = (cur, uv)
    cap(P, prev[0], Vector((0, HEAD_CY + 0.005, Z(2.302))), {'head': 1.0}, uv_cyl('head', 0, 1.0), prev[1])

NOSE = {'m': [(2.160, 0.001, 0.015), (2.138, 0.009, 0.012), (2.117, 0.017, 0.015), (2.101, 0.027, 0.019), (2.090, 0.029, 0.026), (2.079, 0.018, 0.025), (2.072, 0.001, 0.016)],
        'f': [(2.156, 0.000, 0.010), (2.136, 0.006, 0.008), (2.117, 0.012, 0.010), (2.102, 0.019, 0.013), (2.092, 0.021, 0.017), (2.083, 0.013, 0.016), (2.076, 0.000, 0.010)],
        'c': [(2.146, 0.000, 0.010), (2.130, 0.004, 0.010), (2.117, 0.007, 0.011), (2.104, 0.013, 0.013), (2.095, 0.016, 0.016), (2.086, 0.010, 0.015), (2.079, 0.000, 0.010)]}[SEX]
def face_y(x, z):
    hw, p = spline(z, HEAD, 1), spline(z, HEAD, 4)
    s = clamp(abs(x) / hw, 0, 0.98) ** (p / 2.0)
    return head_r(math.asin(s) * (1 if x >= 0 else -1), z)[1]

def build_ears(P):
    for sx in (1, -1):
        c = Vector((sx * (abs(head_r(math.pi / 2, 2.12)[0]) - 0.008), HEAD_CY + 0.016, Z(2.118)))
        n = 8; prev = None
        k = 0.88 if FEM else 1.0
        for i, (dx, s) in enumerate([(-0.004, 0.72), (0.011, 0.98), (0.015, 0.84), (0.011, 0.42)]):
            pts = []
            for j in range(n):
                a = TAU * j / n
                pts.append(c + Vector((sx * dx, (0.026 * s * C(a) + 0.008 * S(a)) * k, 0.040 * s * S(a) * k)))
            cur = P.ring(pts, [{'head': 1.0}] * n, 'ear'); uv = [head_uv(p) for p in pts]
            if prev is not None: strip(P, prev[0], cur, prev[1], uv, 'head')
            prev = (cur, uv, pts)
        cap(P, prev[0], sum(prev[2], Vector()) / n - Vector((sx * 0.001, 0, 0)), {'head': 1.0}, prev[1][0], prev[1], 'ear')

# ---------------- hair: a thin-edged shell over the scalp, with locks of hair swept over it ----------------
def hairline(a, front=2.208, side=2.11, back=2.03):
    ca = C(a)
    if ca > 0: return side + (front - side) * ca ** 1.5
    return side + (back - side) * (-ca) ** 1.2

def on_head(a, z, off):
    """a point standing off the scalp by off"""
    zc = min(z, 2.296)
    x, y = head_r(a, max(zc, 1.99))
    p = Vector((x, y, Z(zc)))
    d = (p - Vector((0, HEAD_CY, Z(2.12)))).normalized()
    q = p + d * off
    if z < 1.99: q.z = Z(z)
    if z > 2.296: q.z += Z(z - 2.296)
    return q

def hair_w(v):
    z = v.z / FZ
    if z > 2.0: return {'head': 1.0}
    if z > 1.9: t = (2.0 - z) / 0.1; return norm_w({'head': 1 - t * 0.6, 'neck': t * 0.6})
    t = clamp((1.9 - z) / 0.15); return norm_w({'neck': 0.4 * (1 - t) + 0.1, 'chest': 0.6 * t + 0.3, 'head': 0.4 * (1 - t)})

def cr(ctrl, n):
    """n points along a Catmull-Rom curve through the control points"""
    out = []
    m = len(ctrl) - 1
    for i in range(n):
        s = i / (n - 1) * m; k = min(int(s), m - 1); t = s - k
        p0, p1, p2, p3 = ctrl[max(k - 1, 0)], ctrl[k], ctrl[k + 1], ctrl[min(k + 2, m)]
        out.append(0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t))
    return out

def sweep(P, path, radii, sides=5, flat=1.0, reg='hair', kind='hair', wfn=hair_w, band=(1.0, 0.1)):
    """a tapered lock: a tube along path, flattened against the head by flat"""
    prev = None; up = None
    for i, (c, r) in enumerate(zip(path, radii)):
        ax = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        out = (c - Vector((0, HEAD_CY, c.z - 0.02)))
        out = out - ax * out.dot(ax)
        if out.length < 1e-5: out = Vector((0, -1, 0))
        out.normalize()
        if up is not None and out.dot(up) < 0: out = -out
        up = out
        side = ax.cross(out).normalized()
        pts = [c + side * (r * S(TAU * k / sides)) + out * (r * flat * C(TAU * k / sides)) for k in range(sides)]
        cur = P.ring(pts, [wfn(p) for p in pts], kind)
        t = band[0] + (band[1] - band[0]) * i / (len(path) - 1)
        uv = [uv_cyl(reg, -math.pi + TAU * k / sides + i * 0.12, t) for k in range(sides)]
        if prev is None: cap(P, cur, c, wfn(c), uv[0], uv, kind)
        else: strip(P, prev[0], cur, prev[1], uv, reg)
        prev = (cur, uv, c)
    cap(P, prev[0], prev[2], wfn(prev[2]), prev[1][0], prev[1], kind)

def lock(P, ctrl, w, n=5, flat=0.5, sides=4, taper=(0.55, 1.0, 0.9, 0.55, 0.08)):
    """ctrl: (angle, height, stand-off) points on the head"""
    pts = cr([on_head(a, z, o) for a, z, o in ctrl], n)
    radii = [w * spline(i / (n - 1), [(j / (len(taper) - 1), v) for j, v in enumerate(taper)], 1) for i in range(n)]
    sweep(P, pts, [max(0.002, r) for r in radii], sides=sides, flat=flat, band=(0.8, 0.12))   # from the shine, not the dark crown

def torso_back(x, z):
    """how far back the back is at (x, z): long hair rides over it"""
    zz = clamp(z, 1.3, 1.90)
    hw = spline(zz, TORSO, 1)
    a = math.pi - math.asin(clamp(abs(x) / hw, 0, 0.9))
    return torso_xy(a, zz)[1]

def fall(P, a0, a1, z_end, out=0.022, belly=0.014, flare=0.012, curl=0.0, wave=0.0, clump=0.006, n=22, rows=7, z_top=2.262, seed=0.0, dip=0.04, sweep_edge=(0.0, 0.0)):
    """long hair hanging from under the cap over the angles a0..a1 (back = pi) to z_end: one soft mass, its side edges
    and its ends turned in toward the head so it has body"""
    prev = None
    for r in range(rows + 2):
        tuck = r > rows
        t = min(1.0, r / rows)
        pts, uv = [], []
        for j in range(n + 1):
            # the edges by the face flow: back past the ear, then forward again toward the ends
            fw = sweep_edge[0] * S(math.pi * min(1.0, t * 1.3)) - sweep_edge[1] * smooth((t - 0.55) / 0.45)
            a = (a0 + fw) + ((a1 - fw) - (a0 + fw)) * j / n
            edge = smooth(min(j, n - j) / 3.0)
            zend = z_end + dip * abs(C(a)) + 0.012 * S(a * 5 + seed) + 0.03 * (1 - edge)
            z = z_top + (zend - z_top) * t
            d = out * smooth(t / 0.3) + belly * S(math.pi * min(1.0, t * 1.05)) + flare * t * t - curl * smooth((t - 0.66) / 0.34)
            d += clump * S(a * 7 + t * 2.5 + seed) * smooth(t * 2.0) + wave * S(t * 11 + a * 2 + seed) * smooth(t * 2.5)
            d = 0.005 + max(0.0, d) * (0.2 + 0.8 * edge)
            if tuck: z -= 0.006; d *= 0.45
            x, y = head_r(a, max(z, 2.03))
            rad = Vector((x, y - HEAD_CY, 0)).normalized()
            v = Vector((x, y, Z(z))) + rad * d
            if C(a) < 0: v.y += 0.018 * t * t
            if z < 1.93 and C(a) < 0.1: v.y = max(v.y, torso_back(v.x, z) + 0.035 + (0.0 if tuck else 0.5 * d))
            pts.append(v); uv.append(uv_cyl('hair', a, 0.04 if tuck else 0.1 + 0.7 * (1 - t)))
        cur = P.ring(pts, [hair_w(v) for v in pts], 'hair')
        if prev is not None: strip(P, prev[0], cur, prev[1], uv, 'hair', wrap=False)
        prev = (cur, uv)

def braid(P, start, end, r=0.030, links=7, bend=Vector((0, 0.03, 0))):
    start, end = Vector(start), Vector(end)
    for i in range(links):
        t0, t1 = i / links, (i + 1.15) / links
        a = start.lerp(end, t0) + bend * S(math.pi * t0); b = start.lerp(end, min(t1, 1)) + bend * S(math.pi * min(t1, 1))
        m = (a + b) / 2 + Vector((0.012 * (1 if i % 2 else -1), 0, 0))
        k = 1 - 0.3 * t0
        sweep(P, [a, m, b], [r * 0.5, r * k, r * 0.45], sides=6, band=(1 - t0, 1 - min(t1, 1)))
    sweep(P, [end, end + Vector((0, 0.008, -0.03)), end + Vector((0, 0.012, -0.075))], [r * 0.45, r * 0.8, 0.004], sides=6)   # the tied end

BACK_Y = lambda z: HEAD_CY + head_r(math.pi, z)[1] - HEAD_CY

# the hair over the skull is one smooth volume: its thickness at (angle a, t from the hairline 0 to the crown 1) is
# shaped with soft swells (a quiff, a roll, a parting, combed locks), so it flows instead of standing off in strips
HAIR_ANG = [-math.pi + TAU * k / 32 for k in range(32)]
def swell(a, t, amp, a0=0.0, sa=0.8, t0=0.3, st=0.3): return amp * gauss(wrap_a(a - a0), sa) * gauss(t - t0, st)
def combed(a, t, amp, freq=6, twist=4.0, ph=0.0): return amp * 1.7 * (abs(S((a * freq + t * twist + ph) / 2)) ** 0.6 - 0.65) * smooth(t / 0.2) * (1 - 0.6 * smooth((t - 0.65) / 0.35))
def dips(*spots):
    """the hairline let down (+) or drawn back (-) at (angle, amount, width)"""
    return lambda a: sum(d * gauss(wrap_a(a - a0), w) for a0, d, w in spots)
def parting(a, t, a0, deep=0.014): return -deep * gauss(wrap_a(a - a0), 0.10) * smooth((t - 0.04) / 0.2)

def cap_hair(P, vol=None, front=2.212, side=2.115, back=2.03, base=0.014, top=0.026, rows=7, edge=0.003, fringe=None, angs=HAIR_ANG, lift=0.24, over=0.0):
    n = len(angs)
    vol = vol or (lambda a, t: 0.0)
    prev = None
    for r in range(rows + 1):
        t = r / rows
        pts, uv = [], []
        for a in angs:
            hl = hairline(a, front, side, back) + 0.0022 * S(a * 5 + 1.3) + 0.0015 * S(a * 9)
            if fringe: hl -= fringe(a)
            z = hl + (2.30 - hl) * (1 - (1 - t) ** 1.5)
            inf = base + (top - base) * t + vol(a, t)
            ea = edge + over * smooth((abs(a) - 1.0) / 0.4)   # behind the face the cap stays full, to meet the hanging hair
            inf = ea + (inf - ea) * smooth(t / lift) ** 0.7     # rounds down to nothing at the hairline
            v = on_head(a, z, max(0.0025, inf))
            pts.append(v); uv.append(uv_cyl('hair', a, 0.25 + 0.75 * t))
        cur = P.ring(pts, [{'head': 1.0}] * n, 'hair')
        if prev is not None: strip(P, prev[0], cur, prev[1], uv, 'hair')
        prev = (cur, uv)
    cap(P, prev[0], Vector((0, HEAD_CY + 0.005, Z(2.30) + top + vol(0.0, 1.0))), {'head': 1.0}, uv_cyl('hair', 0, 1), prev[1])

def hair_style(P, st):
    if st == 'crop':
        cap_hair(P, lambda a, t: swell(a, t, 0.040, -0.1, 0.45, 0.17, 0.18) + swell(a, t, 0.008, 0.0, 1.0, 0.55, 0.3) + combed(a, t, 0.0035, 7, 3.0), 2.212, 2.13, 2.05, 0.011, 0.022, fringe=dips((0.62, -0.012, 0.18), (-0.62, -0.012, 0.18)), lift=0.14)
    elif st == 'part':   # a side part with a heavy sweep across the brow
        cap_hair(P, lambda a, t: swell(a, t, 0.030, -0.35, 0.7, 0.24, 0.24) + swell(a, t, 0.012, -0.9, 1.2, 0.55, 0.35) + parting(a, t, 0.62) + combed(a, t, 0.0032, 5, -6.0),
                 2.214, 2.11, 2.035, 0.020, 0.032, rows=8, fringe=dips((-0.5, 0.032, 0.32), (-1.0, 0.014, 0.25), (0.55, -0.012, 0.2)))
    elif st == 'slick':
        cap_hair(P, lambda a, t: swell(a, t, 0.018, 0.0, 0.9, 0.2, 0.22) + combed(a, t, 0.0048, 8, 0.6), 2.216, 2.125, 2.02, 0.012, 0.025, fringe=dips((0.0, 0.010, 0.14), (0.6, -0.018, 0.2), (-0.6, -0.018, 0.2)))
    elif st == 'shag':
        front = lambda a: max(0.0, C(a)) ** 4 * (0.018 + 0.015 * S(a * 7 + 0.7))
        cap_hair(P, lambda a, t: 0.012 * gauss(t - 0.3, 0.3) + combed(a, t, 0.007, 6, 5.0) + swell(a, t, 0.010, -0.5, 0.8, 0.25, 0.25), 2.208, 2.09, 2.02, 0.026, 0.038, rows=8, fringe=front, over=0.020)
        fall(P, 1.25, TAU - 1.25, 2.005, out=0.034, belly=0.014, flare=0.014, clump=0.016, rows=6, z_top=2.25, dip=0.0, sweep_edge=(0.0, 0.2))
    elif st == 'long':
        cap_hair(P, lambda a, t: swell(a, t, 0.014, 0.45, 0.6, 0.25, 0.3) + swell(a, t, 0.014, -0.45, 0.6, 0.25, 0.3) + parting(a, t, 0.0, 0.010) + combed(a, t, 0.0045, 6, 3.0), 2.212, 2.085, 2.03, 0.022, 0.030, over=0.024, fringe=dips((0.62, 0.030, 0.3), (-0.62, 0.030, 0.3), (0.0, -0.008, 0.2)))
        fall(P, 1.22, TAU - 1.22, 1.83, out=0.030, belly=0.016, flare=0.014, clump=0.008, wave=0.004, sweep_edge=(0.08, 0.16))
    elif st == 'braid':
        cap_hair(P, lambda a, t: combed(a, t, 0.0035, 8, 0.8) + swell(a, t, 0.018 if FEM else 0.010, -0.2, 0.8, 0.22, 0.22), 2.214, 2.11, 2.035, 0.016, 0.028, fringe=dips((-0.6, 0.022, 0.3), (0.6, -0.008, 0.2)) if FEM else dips((0.6, -0.014, 0.2), (-0.6, -0.014, 0.2)))
        braid(P, (0, BACK_Y(2.08) + 0.025, Z(2.08)), (0, max(BACK_Y(2.0) + 0.10, torso_back(0, 1.66) + 0.05), Z(1.64)), bend=Vector((0, 0.045, 0)))
    elif st == 'braids2':
        cap_hair(P, lambda a, t: parting(a, t, 0.0, 0.012) + combed(a, t, 0.0035, 6, -3.0) + swell(a, t, 0.008, 1.0, 0.7, 0.2, 0.25) + swell(a, t, 0.008, -1.0, 0.7, 0.2, 0.25), 2.21, 2.095, 2.03, 0.018, 0.028, fringe=dips((0.55, 0.020, 0.28), (-0.55, 0.020, 0.28)))
        for sx in (1, -1):
            braid(P, (sx * 0.108, HEAD_CY + 0.055, Z(2.075)), (sx * 0.135, HEAD_CY - (0.19 if FEM else 0.14), Z(1.66)), bend=Vector((sx * 0.065, -0.02, 0)))
    elif st == 'afro':   # round and springy: many small soft bumps on a ball of hair
        P.afro = True
        bumps = random.Random(8); nz = [bumps.uniform(-1, 1) for _ in range(997)]
        cap_hair(P, lambda a, t: (0.020 if FEM else 0.026) * S(math.pi * min(1.0, t * 1.1)) + 0.0085 * nz[int((a + 4) * 977 + t * 7919) % 997] * smooth(t / 0.15), 2.214, 2.11, 2.025,
                 0.040 if FEM else 0.046, 0.070 if FEM else 0.082, rows=12, edge=0.010, fringe=dips((0.62, -0.012, 0.22), (-0.62, -0.012, 0.22), (1.25, 0.012, 0.2), (-1.25, 0.012, 0.2)))
    elif st == 'locs':
        cap_hair(P, lambda a, t: combed(a, t, 0.005, 8, 2.0), 2.21, 2.1, 2.02, 0.024, 0.036, rows=6)
        rr = random.Random(77)
        for i in range(15):
            a = math.pi + (i - 7) * 0.295
            z1 = 1.86 - 0.05 * rr.random()
            ctrl = [on_head(a * 0.3 if i % 3 == 0 else a * 0.8, 2.285, 0.030), on_head(a, 2.22, 0.060), on_head(a, 2.10, 0.066)]
            e = on_head(a, 2.02, 0.078); e.z = Z(z1); e.x *= 1.12
            if C(a) < -0.2: e.y = max(e.y, torso_back(e.x, z1) + 0.05)
            sweep(P, cr(ctrl + [e], 6), [0.012, 0.022, 0.021, 0.02, 0.019, 0.013], sides=4, band=(0.8, 0.1))
        for s in (1, -1):
            lock(P, [(s * 0.3, 2.262, 0.022), (s * 0.95, 2.215, 0.050), (s * 1.3, 2.12, 0.055), (s * 1.38, 1.99, 0.052)], 0.019, n=6, flat=1.0, taper=(0.5, 1, 1, 0.9, 0.6))
    elif st == 'tail':
        cap_hair(P, lambda a, t: combed(a, t, 0.0035, 8, 0.8) + swell(a, t, 0.024 if FEM else 0.012, -0.25, 0.7, 0.2, 0.2), 2.214, 2.11, 2.04, 0.014, 0.028, fringe=dips((-0.55, 0.024, 0.3), (0.6, -0.010, 0.2)) if FEM else dips((0.0, 0.008, 0.14), (0.6, -0.016, 0.2), (-0.6, -0.016, 0.2)))
        b = Vector((0, BACK_Y(2.14) + 0.022, Z(2.14)))
        sweep(P, cr([b + Vector((0, -0.02, 0)), b + Vector((0, 0.065, -0.02)), b + Vector((0, 0.10, -0.14)), b + Vector((0, 0.085, -0.26)), b + Vector((0, 0.10, -0.36))], 9),
              [0.030, 0.056, 0.064, 0.060, 0.054, 0.045, 0.034, 0.022, 0.004], sides=8, flat=0.8)
    elif st == 'bun':
        cap_hair(P, lambda a, t: swell(a, t, 0.020, 0.0, 1.3, 0.28, 0.24) + parting(a, t, 0.0, 0.006) + combed(a, t, 0.004, 6, -4.0), 2.214, 2.095, 2.045, 0.018, 0.030, rows=8, fringe=dips((0.6, 0.022, 0.3), (-0.6, 0.022, 0.3), (1.3, 0.016, 0.22), (-1.3, 0.016, 0.22)))
        c = Vector((0, BACK_Y(2.15) + 0.055, Z(2.155)))
        for r0, k in ((0.050, 1.0), (0.030, 0.6)):
            ring = [c + Vector((r0 * S(t), 0.028 * (1 - k), r0 * C(t))) for t in [TAU * i / 8 for i in range(9)]]
            sweep(P, ring, [0.030 * (0.7 + 0.3 * k)] * 9, sides=6, wfn=lambda v: {'head': 1.0})
    elif st == 'gibson':   # the great soft roll of the Gibson girl, with a knot on top
        cap_hair(P, lambda a, t: 0.042 * gauss(t - 0.34, 0.24) + swell(a, t, 0.012, 0.0, 0.8, 0.25, 0.25) + combed(a, t, 0.0048, 6, 4.0), 2.213, 2.095, 2.055, 0.026, 0.040, rows=9, fringe=dips((0.0, -0.006, 0.3), (1.3, 0.018, 0.22), (-1.3, 0.018, 0.22)))
        c = Vector((0, HEAD_CY + 0.055, Z(2.335)))
        ring = [c + Vector((0.048 * S(t), 0.043 * C(t), 0.010 * S(t * 2))) for t in [TAU * i / 8 for i in range(9)]]
        sweep(P, ring, [0.032] * 9, sides=6, wfn=lambda v: {'head': 1.0})
    elif st == 'bob':   # a rounded bob: full at the sides, the ends curled under, swept over one brow
        cap_hair(P, lambda a, t: swell(a, t, 0.022, -0.4, 0.8, 0.25, 0.26) + parting(a, t, 0.6, 0.009) + combed(a, t, 0.004, 5, -5.0), 2.206, 2.085, 2.03, 0.028, 0.034, rows=8, over=0.030, fringe=dips((-0.42, 0.034, 0.4), (-0.95, 0.022, 0.3), (0.62, -0.010, 0.2)))
        fall(P, 1.22, TAU - 1.22, 1.995, out=0.030, belly=0.028, flare=0.004, curl=0.040, clump=0.004, rows=8, dip=0.0, sweep_edge=(0.05, 0.3))
    elif st == 'sidebraid':
        cap_hair(P, lambda a, t: swell(a, t, 0.022, -0.55, 0.8, 0.24, 0.26) + parting(a, t, 0.6, 0.009) + combed(a, t, 0.0045, 6, -5.0), 2.21, 2.095, 2.035, 0.022, 0.032, rows=8, fringe=dips((-0.55, 0.030, 0.35), (-1.1, 0.012, 0.25), (0.6, -0.012, 0.2)))
        braid(P, (-0.11, HEAD_CY + 0.07, Z(2.075)), (-0.15, HEAD_CY - (0.19 if FEM else 0.14), Z(1.60)), r=0.034, bend=Vector((-0.07, -0.02, 0)))
    elif st == 'longwave':
        cap_hair(P, lambda a, t: swell(a, t, 0.026, -0.5, 0.8, 0.26, 0.28) + swell(a, t, 0.012, 1.0, 0.6, 0.3, 0.3) + parting(a, t, 0.45, 0.010) + combed(a, t, 0.0052, 5, -5.0), 2.21, 2.085, 2.03, 0.024, 0.036, rows=8, over=0.028, fringe=dips((-0.6, 0.034, 0.32), (-1.1, 0.016, 0.25), (0.45, -0.014, 0.18), (0.95, 0.012, 0.25)))
        fall(P, 1.22, TAU - 1.22, 1.74, out=0.034, belly=0.012, flare=0.040, wave=0.011, clump=0.012, rows=9, n=24, sweep_edge=(0.1, 0.22))

M_HAIR = ['crop', 'part', 'slick', 'shag', 'long', 'braid', 'braids2', 'afro', 'locs', 'tail']
F_HAIR = ['bun', 'longwave', 'braids2', 'braid', 'afro', 'gibson', 'tail', 'bob', 'locs', 'sidebraid']
HAIR = M_HAIR if MALE else F_HAIR if FEM else M_HAIR + [h for h in F_HAIR if h not in M_HAIR]

# ---------------- beards ----------------
def beard_top(a):
    """the upper edge: under the lower lip, round the corners of the mouth, up to the sideburns"""
    return spline(abs(a), [(0.0, 2.020), (0.28, 2.022), (0.46, 2.056), (0.72, 2.066), (1.05, 2.064), (1.36, 2.09), (1.56, 2.135), (1.75, 2.14)], 1)

def beard_shell(P, a0, a1, z_lo, top, infl=0.016, rows=5, n=14, taper=0.0, ridge=0.35, jag=0.012, tip=0.0):
    prev = None
    for r in range(rows + 1):
        t = r / rows
        pts, uv = [], []
        for j in range(n + 1):
            a = a0 + (a1 - a0) * j / n
            hi = top(a) if callable(top) else top
            chin_bottom = 1.952 + jaw_lift(a, 1.952)
            lo = z_lo(a) if callable(z_lo) else z_lo
            lo -= jag * (1 if j % 2 else -0.2)
            z = lo + (hi - lo) * t
            zc = max(z, chin_bottom)
            x, y = head_r(a, zc - jaw_lift(a, zc))
            p = Vector((x, y, Z(zc))); d = (p - Vector((0, HEAD_CY, Z(2.06)))).normalized()
            thick = infl * (1 + ridge * (1 if j % 2 else -1) * (1 - t)) * (1 - smooth((t - 0.55) / 0.45) * 0.85) + 0.002
            if j in (0, n) and abs(a1 - a0) < 5: thick = 0.003
            v = p + d * thick
            if z < chin_bottom:   # below the jaw the beard hangs forward and narrows to a point
                k = (chin_bottom - z) / 0.19
                v = Vector((v.x * (1 - taper * k), v.y - 0.028 * min(k * 3, 1) * max(C(a), 0) - tip * k, Z(z)))
                if v.z < Z(1.90): v.y = min(v.y, torso_xy(math.atan2(v.x, -v.y), v.z / FZ)[1] - 0.02)
            pts.append(v); uv.append(uv_cyl('beard', a * 1.2, t))
        wts = [{'head': 1.0} if v.z > Z(1.94) else norm_w({'head': 0.6, 'neck': 0.2, 'chest': 0.2}) for v in pts]
        cur = P.ring(pts, wts, 'beard')
        if prev is not None: strip(P, prev[0], cur, prev[1], uv, 'beard', wrap=False)
        prev = (cur, uv)

def mustache(P, w=0.052, droop=0.016, curl=0.0, r=0.0115, tail=0.0):
    """two tapered wings from under the nose"""
    for s in (1, -1):
        ctrl = []
        for u, z in ((0.04, 2.064), (0.38, 2.062), (0.72, 2.062 - droop * 0.55), (1.0, 2.062 - droop + curl)):
            x = s * w * u
            ctrl.append(Vector((x, face_y(x, z) - 0.010, Z(z))))
        if tail:
            x = s * w * 1.08; z = 2.062 - droop - tail
            ctrl.append(Vector((x, face_y(x, z) - 0.012, Z(z))))
        pts = cr(ctrl, 9)
        prof = [0.8, 1.0, 0.85, 0.55, 0.2] if not tail else [0.8, 1.0, 1.0, 0.75, 0.15]
        radii = [r * spline(i / 8, [(j / 4, v) for j, v in enumerate(prof)], 1) for i in range(9)]
        sweep(P, pts, radii, sides=5, flat=0.7, reg='beard', kind='beard', wfn=lambda v: {'head': 1.0}, band=(1.0, 0.4))

def beard_style(P, st):
    jawbot = lambda a: 1.952 + jaw_lift(a, 1.952) - 0.012
    if st == 'mustache': mustache(P, w=0.056, r=0.013)
    elif st == 'handlebar': mustache(P, w=0.082, droop=0.010, curl=0.034, r=0.012)
    elif st == 'chops':
        mustache(P, w=0.05)
        for s in (1, -1):
            a0, a1 = (0.46, 1.66) if s > 0 else (-1.66, -0.46)
            beard_shell(P, a0, a1, lambda a: jawbot(a) + 0.004 + 0.03 * clamp(abs(a) - 1.25), lambda a: spline(abs(a), [(0.4, 2.012), (0.75, 2.05), (1.1, 2.062), (1.36, 2.1), (1.55, 2.145), (1.7, 2.14)], 1), infl=0.017, rows=4, n=8, jag=0.006)
    elif st == 'full':
        mustache(P, w=0.062, droop=0.026, r=0.0135)
        beard_shell(P, -1.68, 1.68, lambda a: spline(abs(a), [(0.0, 1.915), (0.5, 1.93), (1.0, 1.975), (1.7, 2.035)], 1), beard_top, infl=0.028, rows=6, n=24, taper=0.25)
    elif st == 'goatee':
        mustache(P, w=0.05, droop=0.030, r=0.010, tail=0.020)
        beard_shell(P, -0.36, 0.36, lambda a: 1.935 + 0.05 * abs(a), lambda a: 2.018 - 0.05 * abs(a), infl=0.016, rows=5, n=8, taper=0.55, tip=0.012)
    elif st == 'horseshoe': mustache(P, w=0.052, droop=0.018, r=0.013, tail=0.070)
    elif st == 'long':
        mustache(P, w=0.072, droop=0.038, r=0.015)
        beard_shell(P, -1.68, 1.68, lambda a: spline(abs(a), [(0.0, 1.73), (0.3, 1.78), (0.6, 1.87), (1.0, 1.96), (1.7, 2.035)], 1), beard_top, infl=0.034, rows=10, n=24, taper=0.45, ridge=0.45, jag=0.02, tip=0.02)
BEARDS = ['mustache', 'handlebar', 'chops', 'full', 'goatee', 'horseshoe', 'long'] if MALE else []

# ---------------- clothing geosets ----------------
# The trim cells: hardware, fur, straps and linings of the clothing pieces and their tier add-ons. They live in the atlas
# corner the hair and beard are no longer read from (human-paint.js paints them, human.js gives each cell its item's tier
# and material and leaves these UVs where they are).
TRIM = ['coat_fur', 'coat_metal', 'coat_leather', 'coat_lining', 'belt_metal', 'belt_leather', 'chest_fur', 'chest_metal',
        'legs_metal', 'legs_leather', 'hands_metal', 'hands_leather', 'feet_fur', 'feet_metal', 'feet_leather', 'chest_leather']
def uv_trim(cell, s=0.5, t=0.5):
    i = TRIM.index(cell)
    return ((448 + 32 * (i % 2) + 4 + 24 * clamp(s)) / 512.0, 1.0 - (32 * (i // 2) + 4 + 24 * (1 - clamp(t))) / 512.0)

def V(*a): return Vector(a)
def body_pt(a, z, infl):
    return Vector((*torso_xy(a, z, infl), Z(z)))
def body_n(a, z, infl=0.0):
    p = body_pt(a, z, infl)
    return Vector((p.x, p.y * 1.6, 0)).normalized()
def one(P, pts, w, cell, kind, uvs=None):
    """a face with its own vertices (hard edges, its own trim cell)"""
    ws = w if isinstance(w, list) else [w] * len(pts)
    ids = [P.add(p, ww, kind) for p, ww in zip(pts, ws)]
    P.face(ids, uvs or [uv_trim(cell, 0.5 + 0.45 * S(TAU * k / len(pts) - 2.3), 0.5 + 0.45 * C(TAU * k / len(pts) - 2.3)) for k in range(len(pts))])
def stud_(P, p, n, r, w, cell, kind, seg=4, h=None):
    """a button, rivet or concho: a low pyramid facing n"""
    p, n = Vector(p), Vector(n).normalized()
    u = n.cross(Vector((0, 0, 1))); u = u.normalized() if u.length > 1e-4 else Vector((1, 0, 0)); v = u.cross(n)
    ring = [p + (u * S(TAU * k / seg) + v * C(TAU * k / seg)) * r for k in range(seg)]
    tip = p + n * (h if h is not None else r * 0.65)
    for k in range(seg): one(P, [ring[k], ring[(k + 1) % seg], tip], w, cell, kind)
def plate_(P, p, n, wd, ht, th, w, cell, kind, up=(0, 0, 1)):
    """a small raised plate (buckle, strap end, pouch): a front and four bevelled sides"""
    p, n = Vector(p), Vector(n).normalized()
    v = Vector(up); v = (v - n * v.dot(n)).normalized(); u = v.cross(n)
    back = [p + u * (x * wd / 2) + v * (y * ht / 2) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    front = [p + n * th + u * (x * wd * 0.36) + v * (y * ht * 0.36) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    one(P, front, w, cell, kind)
    for k in range(4): one(P, [back[k], back[(k + 1) % 4], front[(k + 1) % 4], front[k]], w, cell, kind)
def band_(P, path, half, w, cell, kind, closed=False, lift=0.0):
    """a flat strap along a path of (point, normal); w a weight or one per path point"""
    n = len(path); ws = w if isinstance(w, list) else [w] * n
    lo, hi = [], []
    for i, (p, nn) in enumerate(path):
        d = (Vector(path[(i + 1) % n if closed else min(n - 1, i + 1)][0]) - Vector(path[(i - 1) % n if closed else max(0, i - 1)][0])).normalized()
        side = Vector(nn).normalized().cross(d).normalized()
        q = Vector(p) + Vector(nn).normalized() * lift
        lo.append(P.add(q - side * half, ws[i], kind)); hi.append(P.add(q + side * half, ws[i], kind))
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        P.face([lo[i], lo[j], hi[j], hi[i]], [uv_trim(cell, 0.1, 0.1), uv_trim(cell, 0.9, 0.1), uv_trim(cell, 0.9, 0.9), uv_trim(cell, 0.1, 0.9)])
def ruff(P, path, r, w, cell, kind, closed=False, shag=0.3):
    """a roll of fur along a path of (point, normal): three faces round, every other ring fuller, so the edge is shaggy"""
    n = len(path); ws = w if isinstance(w, list) else [w] * n
    rings = []
    for i, (p, nn) in enumerate(path):
        p, nn = Vector(p), Vector(nn).normalized()
        d = (Vector(path[(i + 1) % n if closed else min(n - 1, i + 1)][0]) - Vector(path[(i - 1) % n if closed else max(0, i - 1)][0])).normalized()
        e = d.cross(nn).normalized()
        k = r * (1 + (shag if i % 2 else -shag)) * (0.55 if not closed and i in (0, n - 1) else 1.0)
        rings.append([P.add(p + nn * k * 1.1, ws[i], kind), P.add(p + e * k - nn * k * 0.35, ws[i], kind), P.add(p - e * k - nn * k * 0.35, ws[i], kind)])
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        for c in range(3):
            c2 = (c + 1) % 3
            s0, s1 = (i % 4) / 4.0, (i % 4 + 1) / 4.0
            P.face([rings[i][c], rings[j][c], rings[j][c2], rings[i][c2]], [uv_trim(cell, s0, c / 3), uv_trim(cell, s1, c / 3), uv_trim(cell, s1, (c + 1) / 3), uv_trim(cell, s0, (c + 1) / 3)])

# ---------------- the duster ----------------
COAT_N = 20; COAT_GAP = 0.30
def coat_zs():
    zs = [z for z in ZT if 1.24 <= z <= 1.88]
    return [z for i, z in enumerate(zs) if z < 1.6 or i % 2 == 0 or i == len(zs) - 1]
def coat_inf(z): return 0.028 + (0.008 if z > 1.7 else 0)
def collar_pt(a, k):
    """the stand collar: k 0 where it leaves the shoulders, 1 its lip (flared, and lower at the throat)"""
    r = NECK_R * (1.28 + 0.24 * k) + 0.018 + 0.012 * k
    open_ = smooth((abs(wrap_a(a)) - 0.3) / 1.0)
    z = 1.955 + 0.078 * k - (1 - open_) * 0.035 * k - 0.012 * (1 - open_)
    return Vector((r * S(a), -0.004 - r * C(a), Z(z)))
COAT_W = {'chest': 0.5, 'neck': 0.5}

# the capelet over the shoulders: (height, half width, depth in front, behind, front opening)
CAPE = {'m': [(1.945, 0.150, 0.130, 0.140, 0.42), (1.900, 0.345, 0.170, 0.205, 0.52), (1.825, 0.482, 0.225, 0.240, 0.66), (1.690, 0.530, 0.235, 0.265, 0.80)],
        'f': [(1.935, 0.100, 0.100, 0.105, 0.45), (1.895, 0.235, 0.135, 0.150, 0.58), (1.830, 0.345, 0.190, 0.180, 0.75), (1.700, 0.385, 0.225, 0.200, 0.92)],
        'c': [(1.935, 0.110, 0.100, 0.105, 0.45), (1.900, 0.240, 0.120, 0.140, 0.55), (1.830, 0.330, 0.155, 0.165, 0.68), (1.730, 0.350, 0.165, 0.175, 0.80)]}[SEX]
def cape_pt(a, r, grow=0.0):
    z, hx, df, db, g = CAPE[r]
    ca = C(a)
    x = (hx + grow) * sel(S(a), 2.3); y = -((df if ca > 0 else db) + grow) * sel(ca, 2.2)
    bx, by = torso_xy(a, min(z, 1.90), 0.05 + grow)
    if math.hypot(bx, by) > math.hypot(x, y) and z < 1.91: x, y = bx, by
    drop = 0.035 * smooth((-ca - 0.2) / 0.8) if r == 3 else 0.0     # the back hangs a little lower
    return Vector((x, y, Z(z - drop)))
def cape_angs(r, n=18):
    g = CAPE[r][4]
    return [g + (TAU - 2 * g) * j / n for j in range(n + 1)]
def cape_w(v):
    base = torso_w(Vector((v.x * 0.5, v.y, min(v.z, Z(1.84)))))
    base = norm_w({b: w for b, w in base.items() if not b.startswith(('upperarm', 'clav'))})
    k = smooth((abs(v.x) - JX[0] * 0.55) / (JX[0] * 0.75))
    side = 'L' if v.x > 0 else 'R'
    w = {b: x * (1 - k) for b, x in base.items()}
    w['upperarm.' + side] = k * 0.62; w['clav.' + side] = k * 0.38
    return norm_w(w)

def coat_skirt_w(v, z0, z1):
    """the tails follow the thighs, the back of them much less, so they trail the stride and lie over a horse's back"""
    w = skirt_w(v, z0, z1)
    back = smooth((v.y - 0.01) / 0.14)
    if back > 0:
        cut = 0.62 * back
        th = {b: x for b, x in w.items() if b.startswith('thigh')}
        for b, x in th.items(): w[b] = x * (1 - cut); w['hips'] = w.get('hips', 0) + x * cut
    return norm_w(w)

TAIL_T = (0, 0.09, 0.19, 0.31, 0.47, 0.65, 0.83, 1.0)
def tail_grid():
    """the right half of the long skirt as rows of (point, angle): open at the front, split up the back to the seat,
    and cut longer behind (a riding tail). The left half is its mirror."""
    z0 = coat_zs()[0] + 0.035
    n = 11; margin = 0.038
    w1 = {'m': 0.43, 'f': 0.46, 'c': 0.33}[SEX]
    f1, b1 = (0.27, 0.34) if not CHILD else (0.21, 0.22)
    reach = [0.0] * (n + 1); rows = []
    for r, t in enumerate(TAIL_T):
        g = COAT_GAP + (0.56 - COAT_GAP) * t
        slit = 0.0 if t < 0.3 else 0.012 + 0.20 * smooth((t - 0.3) / 0.7)
        row = []
        for j in range(n + 1):
            a = g + (math.pi - slit - g) * j / n
            tail = smooth((a - 1.7) / 1.1) if not CHILD else 0.0
            z1 = (0.55 if CHILD else 0.53) - 0.14 * tail
            z = z0 + (z1 - z0) * t
            x, y = torso_xy(a, clamp(z, 1.09, 1.9), margin)
            body = max(math.hypot(x, y), leg_extent(z, a) + margin)
            fl = 1.0 / math.sqrt((S(a) / w1) ** 2 + (C(a) / (f1 if C(a) > 0 else b1)) ** 2)
            rad = max(body, reach[j], body + (fl - body) * (t ** 1.3))
            fold = 1 + 0.035 * (1 if j % 2 else -1) * smooth(t * 1.5)
            rad *= fold
            reach[j] = max(reach[j], rad / fold)
            d = math.atan2(x, -y) if t < 0.3 else a
            row.append((Vector((rad * S(d), -rad * C(d), Z(z))), a))
        rows.append(row)
    return rows
def tail_at(rows, a, t, out=0.0):
    """a point on the skirt (a > 0 the rider's left, a < 0 the right), with its normal and weights"""
    sg = 1 if a >= 0 else -1; a = abs(a)
    i = 0
    while i < len(TAIL_T) - 2 and TAIL_T[i + 1] < t: i += 1
    ft = clamp((t - TAIL_T[i]) / (TAIL_T[i + 1] - TAIL_T[i]))
    def on(row):
        j = 0
        while j < len(row) - 2 and row[j + 1][1] < a: j += 1
        f = clamp((a - row[j][1]) / (row[j + 1][1] - row[j][1]))
        return row[j][0].lerp(row[j + 1][0], f)
    p = on(rows[i]).lerp(on(rows[i + 1]), ft)
    nn = Vector((p.x, p.y * 1.4, 0)).normalized()
    z0, z1 = rows[0][0][0].z, rows[-1][0][0].z
    w = coat_skirt_w(p, z0, z1)
    q = p + nn * out; q.x *= sg; nn.x *= sg
    if sg < 0: w = {b.replace('.L', '.?').replace('.R', '.L').replace('.?', '.R'): v for b, v in w.items()}
    return q, nn, w

def build_tail(P):
    rows = tail_grid()
    z0, z1 = rows[0][0][0].z, rows[-1][0][0].z
    for sg in (1, -1):
        prev = None
        for r, row in enumerate(rows):
            t = TAIL_T[r]
            pts = [Vector((p.x * sg, p.y, p.z)) for p, a in row]
            cur = P.ring(pts, [coat_skirt_w(v, z0, z1) for v in pts], 'coat')
            uu = [uv_cyl('skirt', a * sg, 1 - t) for p, a in row]
            if prev is not None:
                for j in range(len(row) - 1):
                    q = [prev[0][j], prev[0][j + 1], cur[j + 1], cur[j]]; u = [prev[1][j], prev[1][j + 1], uu[j + 1], uu[j]]
                    if sg < 0: q, u = q[::-1], u[::-1]
                    P.face(q, u)
            prev = (cur, uu)
    return rows

def build_coat(P):
    """the duster: a shell over the torso and arms, open at the front, a tall flared collar, lapels, a shoulder capelet,
    turned-back cuffs, pocket flaps and a long split riding tail"""
    n = COAT_N; gap = COAT_GAP
    zs = coat_zs()
    angs = [gap + (TAU - 2 * gap) * j / n for j in range(n + 1)]
    rows, wts = [], []
    for z in zs:
        row = torso_ring(z, coat_inf(z), angs)
        rows.append(row); wts.append([torso_w(v) for v in row])
    uvs = [[uv_cyl('coat', wrap_a(a), (z - zs[0]) / (zs[-1] - zs[0])) for a in angs] for z in zs]
    for k in (0.0, 1.0):
        rows.append([collar_pt(a, k) for a in angs]); wts.append([COAT_W] * len(angs))
        uvs.append([(u[0], u[1] + 0.012 * (k + 1)) for u in uvs[len(zs) - 1]])
    prev = None
    for row, w, uv in zip(rows, wts, uvs):
        cur = P.ring(row, w, 'coat')
        if prev is not None:   # angle runs 0.3 .. 6.0: the band's angle wraps at the back
            for j in range(n):
                q = [prev[0][j], prev[0][j + 1], cur[j + 1], cur[j]]
                u = [prev[1][j], prev[1][j + 1], uv[j + 1], uv[j]]
                turn = REG['coat'][2] * WRAP / 512.0
                u = [u[0]] + [(x + turn * round((u[0][0] - x) / turn), y) for x, y in u[1:]]
                P.face(q, u)
        prev = (cur, uv)
    # the collar's lip, a narrow binding
    band_(P, [(collar_pt(a, 1.0), (S(a), -C(a), 0.3)) for a in angs], 0.008, COAT_W, 'coat_leather', 'coat', lift=0.004)
    for side in ('L', 'R'):
        build_arm(P, side, inflate=0.017, region=('sleeve1', 'sleeve2'), kind='coat', end=0.90, cuff=0.020, caps=False, first=1)
        # the turned-back cuff
        sh, el, wr, ua, fa = arm_axes(side); W = arm_w(side); prev = None
        for t, extra in ((0.70, 0.030), (0.72, 0.046), (0.91, 0.060)):
            rx, rf = spline(t, FORE, 1), spline(t, FORE, 2)
            pts, aa = arm_ring(el + fa * t, fa, side, rx + extra, rf + extra)
            cur = P.ring(pts, [W(p, 1, t) for p in pts], 'coat')
            uv = [uv_trim('coat_leather', 0.5 + a / TAU, (t - 0.70) / 0.21) for a in aa]
            if prev is not None:
                for k in range(NL):
                    k2 = (k + 1) % NL
                    u = [prev[1][k], prev[1][k2], uv[k2], uv[k]]
                    if k == NL - 1: u = [u[0], (u[0][0] + 0.004, u[1][1]), (u[3][0] + 0.004, u[2][1]), u[3]]
                    P.face([prev[0][k], prev[0][k2], cur[k2], cur[k]], u)
            prev = (cur, uv)
    grid = build_tail(P)
    if CHILD: return      # a child's coat is an ordinary coat: no capelet, no trim
    # lapels, folded back off the front edges
    for sg in (1, -1):
        edge = []
        for z, wide in ((1.42, 0.02), (1.54, 0.13), (1.66, 0.25), (1.74, 0.38), (1.775, 0.22), (1.81, 0.40), (1.89, 0.24)):
            i0, i1 = body_pt(sg * gap, z, coat_inf(z) + 0.010), body_pt(sg * (gap + wide), z, coat_inf(z) + 0.022)
            edge.append((i0, i1, z))
        for (a0, a1, za), (b0, b1, zb) in zip(edge, edge[1:]):
            pts = [a0, a1, b1, b0] if sg > 0 else [a1, a0, b0, b1]
            one(P, pts, [torso_w(v) for v in pts], 'coat_leather', 'coat')
    # the capelet: shoulder cloth in the coat's own stuff, bound along its hem
    prev = None
    for r in range(4):
        aa = cape_angs(r)
        pts = [cape_pt(a, r) for a in aa]
        cur = P.ring(pts, [cape_w(v) for v in pts], 'coat')
        uu = [uv_cyl('coat', wrap_a(a), (0.985, 0.93, 0.82, 0.62)[r]) for a in aa]
        if prev is not None:
            turn = REG['coat'][2] * WRAP / 512.0
            for j in range(len(aa) - 1):
                u = [prev[1][j], prev[1][j + 1], uu[j + 1], uu[j]]
                u = [u[0]] + [(x + turn * round((u[0][0] - x) / turn), y) for x, y in u[1:]]
                P.face([prev[0][j], prev[0][j + 1], cur[j + 1], cur[j]], u)
        prev = (cur, uu)
    hem = [(cape_pt(a, 3), (S(a), -C(a), 0.25)) for a in cape_angs(3)]
    band_(P, hem, 0.014, [cape_w(Vector(p)) for p, n in hem], 'coat_leather', 'coat', lift=0.004)
    for sg in (1, -1):   # pocket flaps
        q = [tail_at(grid, sg * a, t, 0.010) for a, t in ((0.95, 0.135), (1.55, 0.135), (1.52, 0.215), (0.98, 0.215))]
        if sg < 0: q = q[::-1]
        one(P, [x[0] for x in q], [x[2] for x in q], 'coat_leather', 'coat')

def build_coat_t2(P):
    """oilskin: a throat latch with its buckle, buckled cuff straps, buttons down the front, a half belt at the back"""
    lo = [(collar_pt(a, 0.12), (S(a), -C(a), 0)) for a in (-0.62, -0.31, 0.0, 0.31, 0.62)]
    band_(P, lo, 0.014, COAT_W, 'coat_leather', 'coat', lift=0.008)
    plate_(P, collar_pt(0.34, 0.12) + Vector((0, -0.012, 0)), (0.25, -1, 0), 0.036, 0.036, 0.012, COAT_W, 'coat_metal', 'coat')
    for sg in (1, -1):
        for z in (1.66, 1.53, 1.41, 1.29):
            stud_(P, body_pt(sg * 0.40, z, coat_inf(z) + 0.012), body_n(sg * 0.40, z), 0.016, torso_w(body_pt(sg * 0.40, z, 0)), 'coat_metal', 'coat')
    for side in ('L', 'R'):
        sh, el, wr, ua, fa = arm_axes(side); W = arm_w(side)
        t = 0.79; rx, rf = spline(t, FORE, 1), spline(t, FORE, 2)
        pts, aa = arm_ring(el + fa * t, fa, side, rx + 0.058, rf + 0.058)
        ax = el + fa * t
        band_(P, [(p, p - ax) for p in pts], 0.014, [W(p, 1, t) for p in pts], 'coat_leather', 'coat', closed=True)
        k = 7 if side == 'L' else 3
        plate_(P, pts[k], pts[k] - ax, 0.034, 0.040, 0.012, W(pts[k], 1, t), 'coat_metal', 'coat', up=fa)
    belt = [(body_pt(a, 1.30, coat_inf(1.30) + 0.012), body_n(a, 1.30)) for a in (math.pi - 0.75, math.pi - 0.38, math.pi, math.pi + 0.38, math.pi + 0.75)]
    band_(P, belt, 0.024, [torso_w(p) for p, n in belt], 'coat_leather', 'coat')
    for a in (math.pi - 0.62, math.pi + 0.62):
        stud_(P, body_pt(a, 1.30, coat_inf(1.30) + 0.018), body_n(a, 1.30), 0.022, torso_w(body_pt(a, 1.30, 0)), 'coat_metal', 'coat')

def build_coat_t3(P):
    """fine leather: a thick fur collar running down onto the lapels, buttoned pockets and tail"""
    path = []
    for z, a in ((1.74, 0.58), (1.81, 0.56), (1.885, 0.50)):
        path.append((body_pt(a, z, coat_inf(z) + 0.035), body_n(a, z) + Vector((0, 0, 0.3))))
    for k in range(11):
        a = 0.52 + (TAU - 1.04) * k / 10
        r = NECK_R * 1.5 + 0.052 + 0.02 * max(0, -C(a))
        path.append((Vector((r * S(a) * 1.18, -0.004 - r * C(a), Z(1.955 + 0.018 * max(0, -C(a))))), Vector((S(a), -C(a), 0.75))))
    for z, a in ((1.885, -0.50), (1.81, -0.56), (1.74, -0.58)):
        path.append((body_pt(a, z, coat_inf(z) + 0.035), body_n(a, z) + Vector((0, 0, 0.3))))
    ruff(P, path, 0.040 if MALE else 0.031, [norm_w({'chest': 0.75, 'neck': 0.25})] * len(path), 'coat_fur', 'coat')
    grid = tail_grid()
    for sg in (1, -1):
        for a, t in ((1.25, 0.20), (2.93, 0.36)):
            p, n, w = tail_at(grid, sg * a, t, 0.018)
            stud_(P, p, n, 0.019, w, 'coat_metal', 'coat')

def build_coat_t4(P):
    """the rich coat: a fur edge to capelet and tails, silver or gold conchos, a chain across the breast, a great concho
    between the shoulders"""
    hem = [(cape_pt(a, 3, 0.012) + Vector((0, 0, -0.022)), (S(a), -C(a), 0.0)) for a in cape_angs(3, 16)]
    ruff(P, hem, 0.028 if MALE else 0.022, [cape_w(Vector(p)) for p, n in hem], 'coat_fur', 'coat')
    for a in cape_angs(3, 18)[2:17:2]:
        p = cape_pt(a, 3, 0.012) + Vector((0, 0, 0.032))
        stud_(P, p, (S(a), -C(a), 0.3), 0.021, cape_w(p), 'coat_metal', 'coat', seg=5)
    grid = tail_grid()
    for sg in (1, -1):
        path = [tail_at(grid, sg * (0.60 + (2.90 - 0.60) * k / 7), 0.985, 0.012) for k in range(8)]
        ruff(P, [(p, n) for p, n, w in path], 0.026, [w for p, n, w in path], 'coat_fur', 'coat')
        for t in (0.42, 0.66, 0.88):
            p, n, w = tail_at(grid, sg * (0.34 + 0.24 * t), t, 0.008)
            stud_(P, p, n, 0.019, w, 'coat_metal', 'coat', seg=5)
    chain = [(body_pt(a, z, coat_inf(z) + 0.02), body_n(a, z)) for a, z in ((-0.42, 1.70), (-0.22, 1.655), (0.0, 1.64), (0.22, 1.655), (0.42, 1.70))]
    band_(P, chain, 0.007, [torso_w(p) for p, n in chain], 'coat_metal', 'coat', lift=0.012)
    for a in (-0.42, 0.42):
        stud_(P, body_pt(a, 1.70, coat_inf(1.70) + 0.03), body_n(a, 1.70), 0.028, torso_w(body_pt(a, 1.70, 0)), 'coat_metal', 'coat', seg=6)
    p = cape_pt(math.pi, 1, 0.01)
    stud_(P, p, (0, 1, 0.55), 0.046, cape_w(p), 'coat_metal', 'coat', seg=8, h=0.022)

# ---------------- body armour, belts, boot and cuff trim: the pieces that make the tiers stand out ----------------
def ring_pts(z, infl, n, a0=0.0):
    out = []
    for k in range(n):
        a = a0 + TAU * k / n
        out.append((body_pt(a, z, infl), body_n(a, z)))
    return out
def hip_w(v, k=0.45):
    w = torso_w(Vector((v.x * 0.6, v.y, v.z)))
    z = v.z / FZ
    t = clamp((1.20 - z) / 0.25) * k
    if t > 0:
        w = {b: x * (1 - t) for b, x in w.items()}; side = 'L' if v.x > 0 else 'R'; w['thigh.' + side] = w.get('thigh.' + side, 0) + t
    return norm_w(w)

def build_plate(P):
    """a gorget at the throat and two lames of fauld below the breastplate"""
    n = 16
    for z0, z1, i0, i1, cell in ((1.855, 1.935, 0.040, 0.012, 'chest_metal'), (1.30, 1.215, 0.022, 0.045, 'chest_metal'), (1.235, 1.14, 0.032, 0.060, 'chest_metal')):
        lo, hi = [], []
        for k in range(n):
            a = TAU * k / n
            p0 = body_pt(a, z0, i0); p1 = body_pt(a, z1, i1)
            if z0 > 1.8:
                r = NECK_R * 1.28 + 0.022
                p1 = Vector((r * S(a), -0.006 - r * C(a), Z(z1 + 0.02 * max(0, -C(a)))))
            lo.append(P.add(p0, hip_w(p0) if z0 < 1.5 else torso_w(p0), 'torso')); hi.append(P.add(p1, hip_w(p1) if z1 < 1.5 else torso_w(p1), 'torso'))
        for k in range(n):
            k2 = (k + 1) % n; s0, s1 = (k % 2) * 0.5, (k % 2) * 0.5 + 0.5
            P.face([lo[k], lo[k2], hi[k2], hi[k]], [uv_trim(cell, s0, 0.95), uv_trim(cell, s1, 0.95), uv_trim(cell, s1, 0.1), uv_trim(cell, s0, 0.1)])
def build_plate_t2(P):
    for a in (-2.6, -1.9, -0.9, -0.3, 0.3, 0.9, 1.9, 2.6):
        p = body_pt(a, 1.20, 0.056)
        stud_(P, p, body_n(a, 1.2), 0.015, hip_w(p), 'chest_metal', 'torso')
    p = body_pt(0, 1.88, 0.034); stud_(P, p, (0, -1, 0.4), 0.026, torso_w(p), 'chest_metal', 'torso', seg=6)
def build_plate_t3(P):
    """tassets hung over the thighs"""
    for sg in (1, -1):
        rows = [(1.20, 0.064), (1.08, 0.082), (0.96, 0.078), (0.87, 0.068)]
        prev = None
        for i, (z, inf) in enumerate(rows):
            angs = [sg * a for a in (0.22, 0.52, 0.86)]
            if i == 3: angs = [sg * a for a in (0.36, 0.53, 0.70)]
            pts = []
            for a in angs:
                x, y = torso_xy(a, max(z, 1.09), inf)
                if z < 1.09:
                    r = max(math.hypot(x, y), leg_extent(z, a) + inf * 0.6)
                    d = math.atan2(x, -y); x, y = r * S(d), -r * C(d)
                pts.append(Vector((x, y, Z(z))))
            ids = [P.add(p, hip_w(p, 0.95), 'leg') for p in pts]
            if prev is not None:
                for k in range(2):
                    q = [prev[k], prev[k + 1], ids[k + 1], ids[k]]
                    u = [uv_trim('chest_metal', k / 2, 1 - (i - 1) / 3), uv_trim('chest_metal', (k + 1) / 2, 1 - (i - 1) / 3), uv_trim('chest_metal', (k + 1) / 2, 1 - i / 3), uv_trim('chest_metal', k / 2, 1 - i / 3)]
                    if sg < 0: q, u = q[::-1], u[::-1]
                    P.face(q, u)
            prev = ids
        p = body_pt(sg * 0.52, 1.17, 0.085); stud_(P, p, body_n(sg * 0.52, 1.17), 0.022, hip_w(p, 0.9), 'chest_metal', 'leg', seg=5)
def build_plate_t4(P):
    """a high standing neck guard and a sunburst on the breast"""
    pts = []
    for k in range(9):
        a = 0.95 + (TAU - 1.9) * k / 8; r = NECK_R * 1.28 + 0.030; h = 0.06 + 0.055 * max(0, -C(a))
        pts.append((Vector((r * S(a), -0.006 - r * C(a), Z(1.925))), Vector((r * 1.35 * S(a), -0.006 - r * 1.35 * C(a), Z(1.925 + h)))))
    w = {'chest': 0.8, 'neck': 0.2}
    for (a0, a1), (b0, b1) in zip(pts, pts[1:]):
        one(P, [a0, b0, b1, a1], w, 'chest_metal', 'torso')
    p = body_pt(0, 1.74, 0.02); p.y -= 0.0
    for k in range(10):
        a = TAU * k / 10; r = 0.062 if k % 2 == 0 else 0.028; a2 = TAU * (k + 1) / 10; r2 = 0.062 if k % 2 else 0.028
        one(P, [p + Vector((r * S(a), -0.012, r * C(a))), p + Vector((r2 * S(a2), -0.012, r2 * C(a2))), p + Vector((0, -0.04, 0))], torso_w(p), 'chest_metal', 'torso')

def build_greaves(P):
    """knee cops"""
    for side in ('L', 'R'):
        sx = 1 if side == 'L' else -1
        c, ax = leg_point(side, 1, 0.0)
        w = {'shin.' + side: 0.6, 'thigh.' + side: 0.4}
        tip = c + Vector((0, -(SHIN[0][2] + 0.055), 0))
        ring = [c + Vector((S(a) * 0.085, -(SHIN[0][2] + 0.008) + 0.02 * abs(S(a)), C(a) * 0.095)) for a in [TAU * k / 8 for k in range(8)]]
        if FEM: ring = [c + (p - c) * 0.82 for p in ring]; tip = c + (tip - c) * 0.86
        for k in range(8): one(P, [ring[(k + 1) % 8], ring[k], tip], w, 'legs_metal', 'leg')
def build_greaves_t3(P):
    for side in ('L', 'R'):
        sx = 1 if side == 'L' else -1
        c, ax = leg_point(side, 1, 0.0); k = 0.82 if FEM else 1.0
        w = {'shin.' + side: 0.6, 'thigh.' + side: 0.4}
        base = c + Vector((sx * 0.085 * k, -0.045, 0))
        fan = [base + Vector((sx * 0.07 * k, 0.01, 0.07)), base + Vector((sx * 0.095 * k, 0.02, 0.0)), base + Vector((sx * 0.06 * k, 0.015, -0.06))]
        for a, b in zip(fan, fan[1:]): one(P, [base, a, b] if sx > 0 else [base, b, a], w, 'legs_metal', 'leg')
        stud_(P, c + Vector((0, -(SHIN[0][2] + 0.056) * k, 0)), (0, -1, 0), 0.024 * k, w, 'legs_metal', 'leg', seg=6)
def build_greaves_t4(P):
    for side in ('L', 'R'):
        c, ax = leg_point(side, 1, 0.0); k = 0.82 if FEM else 1.0
        w = {'shin.' + side: 0.6, 'thigh.' + side: 0.4}
        stud_(P, c + Vector((0, -(SHIN[0][2] + 0.02) * k, 0.07 * k)), (0, -0.5, 1), 0.035 * k, w, 'legs_metal', 'leg', seg=5, h=0.085 * k)
        for t in (0.35, 0.6):
            cc, _ = leg_point(side, 1, t)
            stud_(P, cc + Vector((0, -(spline(t, SHIN, 2) + 0.004), 0)), (0, -1, 0), 0.018, leg_w(side)(cc, 1, t), 'legs_metal', 'leg')

BELT_Z = 1.36
def build_belt(P):
    """the buckle"""
    p = body_pt(0, BELT_Z, 0.010)
    plate_(P, p, (0, -1, 0), 0.085 if MALE else 0.068, 0.062 if MALE else 0.052, 0.014, torso_w(p), 'belt_metal', 'torso')
def build_belt_t2(P):
    p = body_pt(0, BELT_Z, 0.026)
    stud_(P, p, (0, -1, 0), 0.022, torso_w(p), 'belt_metal', 'torso', seg=6)
    for a in (-0.42, 0.42):
        p = body_pt(a, BELT_Z, 0.012); stud_(P, p, body_n(a, BELT_Z), 0.018, torso_w(p), 'belt_metal', 'torso', seg=5)
def build_belt_t3(P):
    p = body_pt(0, BELT_Z - 0.008, 0.012)
    k = 1.0 if MALE else 0.8
    for x, z in ((-0.062, 0), (0.062, 0), (0, 0.048), (0, -0.048)):
        stud_(P, p + Vector((x * k, -0.008, z * k)), (x, -0.3, z), 0.022 * k, torso_w(p), 'belt_metal', 'torso', seg=4)
    tail = [(body_pt(0.16, z, 0.022), body_n(0.16, z)) for z in (1.345, 1.27, 1.19, 1.12)]
    band_(P, tail, 0.020, [hip_w(p) for p, n in tail], 'belt_leather', 'torso', lift=0.004)
    stud_(P, tail[-1][0] + tail[-1][1] * 0.01, tail[-1][1], 0.022, hip_w(tail[-1][0]), 'belt_metal', 'torso')
def build_belt_t4(P):
    for a in (-2.7, -2.15, -1.55, -0.95, -0.66, 0.66, 0.95, 1.55, 2.15, 2.7):
        p = body_pt(a, BELT_Z, 0.010); stud_(P, p, body_n(a, BELT_Z), 0.024, torso_w(p), 'belt_metal', 'torso', seg=6, h=0.010)
    for sg in (1, -1):
        drape = [(body_pt(sg * a, z, 0.030), body_n(sg * a, z)) for a, z in ((0.14, 1.345), (0.30, 1.27), (0.50, 1.245), (0.72, 1.275), (0.90, 1.33))]
        band_(P, drape, 0.008, [hip_w(p) for p, n in drape], 'belt_metal', 'torso')
def build_pouch(P):
    """two cartridge pouches (only without a coat, which would hide them)"""
    for a in (-1.05, 2.25):
        p = body_pt(a, 1.31, 0.006)
        plate_(P, p, body_n(a, 1.31), 0.085, 0.10, 0.042, hip_w(p), 'belt_leather', 'torso')
        stud_(P, p + body_n(a, 1.31) * 0.046 + Vector((0, 0, 0.022)), body_n(a, 1.31), 0.014, hip_w(p), 'belt_metal', 'torso')

def build_vest_t3(P):
    """collar points and a watch chain on a fine shirt, vest or jacket (seen without a duster)"""
    for sg in (1, -1):
        a = [body_pt(sg * 0.05, 1.885, 0.022), body_pt(sg * 0.55, 1.91, 0.022), body_pt(sg * 0.33, 1.80, 0.026)]
        one(P, a if sg < 0 else a[::-1], [torso_w(v) for v in (a if sg < 0 else a[::-1])], 'chest_leather', 'torso')
        stud_(P, body_pt(sg * 0.33, 1.815, 0.034), body_n(sg * 0.33, 1.815), 0.013, torso_w(body_pt(sg * 0.33, 1.815, 0)), 'chest_metal', 'torso')
    chain = [(body_pt(a, z, 0.016), body_n(a, z)) for a, z in ((0.0, 1.55), (0.14, 1.50), (0.28, 1.50), (0.42, 1.53), (0.56, 1.57))]
    band_(P, chain, 0.006, [torso_w(p) for p, n in chain], 'chest_metal', 'torso', lift=0.008)
def build_vest_t4(P):
    """a fur stole over the shoulders, held by two great conchos"""
    path = []
    for z, a in ((1.68, 0.55), (1.77, 0.62), (1.85, 0.75)): path.append((body_pt(a, z, 0.035), body_n(a, z) + Vector((0, 0, 0.3))))
    for k in range(11):
        a = 1.0 + (TAU - 2.0) * k / 10
        path.append((body_pt(a, 1.875, 0.03 + 0.012 * max(0, -C(a))), body_n(a, 1.875) + Vector((0, 0, 0.9))))
    for z, a in ((1.85, -0.75), (1.77, -0.62), (1.68, -0.55)): path.append((body_pt(a, z, 0.035), body_n(a, z) + Vector((0, 0, 0.3))))
    ruff(P, path, 0.050 if MALE else 0.038, [torso_w(p) for p, n in path], 'chest_fur', 'torso')
    for a in (-0.55, 0.55):
        p = body_pt(a, 1.68, 0.075); stud_(P, p, body_n(a, 1.68), 0.032, torso_w(body_pt(a, 1.68, 0)), 'chest_metal', 'torso', seg=6)

def shin_ring(side, t, extra, n=12):
    c, ax = leg_point(side, 1, t)
    rx, rf, rb = (spline(t, SHIN, j) for j in (1, 2, 3))
    phis = [-math.pi + TAU * k / n for k in range(n)]
    pts = leg_ring_at(c, ax, phis, rx + extra, rf + extra, rb + extra, side)
    return c, pts
def build_boots_t2(P):
    for side in ('L', 'R'):
        W = leg_w(side)
        for t in (0.30, 0.70):
            c, pts = shin_ring(side, t, 0.028 if t < 0.5 else 0.030, 8)
            band_(P, [(p, p - c) for p in pts], 0.012, [W(p, 1, t) for p in pts], 'feet_leather', 'boot', closed=True)
            sx = 1 if side == 'L' else -1
            k = 5 if side == 'L' else 3
            plate_(P, pts[k], pts[k] - c, 0.034, 0.038, 0.012, W(pts[k], 1, t), 'feet_metal', 'boot')
def build_boots_t3(P):
    for side in ('L', 'R'):
        W = leg_w(side)
        c, pts = shin_ring(side, 0.12, 0.040, 8)
        ruff(P, [(p, p - c) for p in pts], 0.022, [W(p, 1, 0.12) for p in pts], 'feet_fur', 'boot', closed=True)
def build_boots_t4(P):
    for side in ('L', 'R'):
        W = leg_w(side)
        for t in (0.06, 0.30, 0.50, 0.70):
            cc, pts = shin_ring(side, t, 0.030, 8)
            for k in ((4,) if t < 0.1 else (6 if side == 'L' else 2,)):
                p = pts[k]
                stud_(P, p, p - cc, 0.030 if t < 0.1 else 0.018, W(p, 1, t), 'feet_metal', 'boot', seg=6 if t < 0.1 else 4)

def fore_ring(side, t, extra):
    sh, el, wr, ua, fa = arm_axes(side)
    rx, rf = spline(t, FORE, 1), spline(t, FORE, 2)
    pts, angs = arm_ring(el + fa * t, fa, side, rx + extra, rf + extra)
    return el + fa * t, pts
def build_cuffs_t2(P):
    for side in ('L', 'R'):
        W = arm_w(side)
        c, pts = fore_ring(side, 0.74, 0.020)
        band_(P, [(p, p - c) for p in pts], 0.011, [W(p, 1, 0.74) for p in pts], 'hands_leather', 'cuff', closed=True)
        for k in (5, 7, 9) if side == 'L' else (5, 3, 1):
            stud_(P, pts[k % NL] + (pts[k % NL] - c).normalized() * 0.006, pts[k % NL] - c, 0.012, W(pts[k % NL], 1, 0.74), 'hands_metal', 'cuff')
def build_cuffs_t3(P):
    """a flared fin up the outside of the gauntlet"""
    for side in ('L', 'R'):
        W = arm_w(side); sx = 1 if side == 'L' else -1
        c0, p0 = fore_ring(side, 0.46, 0.040); c1, p1 = fore_ring(side, 0.72, 0.018)
        k = 8 if side == 'L' else 2
        tip = p0[k] + Vector((sx * 0.055, 0.02, 0.075))
        for a, b in ((p0[(k - 1) % NL], p1[k]), (p1[k], p0[(k + 1) % NL]), (p0[(k + 1) % NL], p0[(k - 1) % NL])):
            one(P, [a, b, tip], W(p0[k], 1, 0.46), 'hands_metal', 'cuff')
def build_cuffs_t4(P):
    for side in ('L', 'R'):
        W = arm_w(side)
        c, pts = fore_ring(side, 0.47, 0.044)
        band_(P, [(p, p - c) for p in pts], 0.013, [W(p, 1, 0.47) for p in pts], 'hands_metal', 'cuff', closed=True)
        for k in (4, 6, 8, 0, 2):
            stud_(P, pts[k], pts[k] - c, 0.014, W(pts[k], 1, 0.47), 'hands_metal', 'cuff', h=0.024)

def skirt_w(v, z0, z1):
    t = clamp((z0 - v.z) / (z0 - z1))
    k = 0.72 * smooth(t * 1.5)
    xl = smooth(0.5 + v.x / 0.30)
    base = torso_w(Vector((v.x * 0.4, v.y, v.z)))
    hips = {b: w for b, w in base.items() if not b.startswith('thigh')}
    hips = norm_w(hips) if hips else {'hips': 1.0}
    w = {b: x * (1 - k) for b, x in hips.items()}
    w['thigh.L'] = k * xl; w['thigh.R'] = k * (1 - xl)
    return norm_w(w)

def leg_extent(z, a):
    """roughly how far out the legs and hips reach at height z, along angle a"""
    if z > 1.09:
        x, y = torso_xy(a, z); return math.hypot(x, y)
    if z > 0.62: seg, t = 0, (1.08 - z) / 0.46
    else: seg, t = 1, (0.62 - z) / 0.50
    tab = THIGH if seg == 0 else SHIN
    rx, rf, rb = spline(clamp(t, tab[0][0], tab[-1][0]), tab, 1), spline(clamp(t, tab[0][0], tab[-1][0]), tab, 2), spline(clamp(t, tab[0][0], tab[-1][0]), tab, 3)
    cx = leg_point('L', seg, clamp(t))[0].x
    return math.hypot((cx + rx) * S(a), (rf if C(a) > 0 else rb) * C(a))

def build_skirt(P, reg, z0, z1, gap0=0.0, gap1=0.0, kind='robe', hem=None, margin=0.026):
    """cloth that falls from the waist: each column only ever moves outward going down, so it drapes over hip and seat"""
    n = 22
    zs = [z0 + (z1 - z0) * t for t in (0, 0.09, 0.19, 0.31, 0.47, 0.65, 0.83, 1.0)]
    w1 = hem or {'m': 0.40, 'f': 0.43, 'c': 0.33}[SEX]
    f1, b1 = (0.26, 0.29) if not CHILD else (0.21, 0.22)
    reach = [0.0] * (n + 1)
    prev = None
    for r, z in enumerate(zs):
        t = r / (len(zs) - 1)
        g = gap0 + (gap1 - gap0) * t
        row, uu = [], []
        for j in range(n + 1):
            a = g + (TAU - 2 * g) * j / n if (gap0 or gap1) else -math.pi + TAU * j / n
            aa = wrap_a(a) if j < n or gap0 else math.pi
            x, y = torso_xy(aa, clamp(z, 1.09, 1.9), margin)
            body = max(math.hypot(x, y), leg_extent(z, aa) + margin)
            fl = 1.0 / math.sqrt((S(aa) / w1) ** 2 + (C(aa) / (f1 if C(aa) > 0 else b1)) ** 2)
            rad = max(body, reach[j], body + (fl - body) * (t ** 1.3))
            rad *= 1 + 0.035 * (1 if j % 2 else -1) * smooth(t * 1.5)      # folds
            reach[j] = max(reach[j], rad / (1 + 0.035 * (1 if j % 2 else -1) * smooth(t * 1.5)))
            d = math.atan2(x, -y) if t < 0.3 else aa
            row.append(Vector((rad * S(d), -rad * C(d), Z(z)))); uu.append(uv_cyl(reg, aa, 1 - t))
        cur = P.ring(row, [skirt_w(v, Z(z0), Z(z1)) for v in row], kind)
        if prev is not None:
            turn = REG[reg][2] * WRAP / 512.0
            for j in range(n):
                q = [prev[0][j], prev[0][j + 1], cur[j + 1], cur[j]]
                u = [prev[1][j], prev[1][j + 1], uu[j + 1], uu[j]]
                u = [u[0]] + [(x + turn * round((u[0][0] - x) / turn), y) for x, y in u[1:]]
                P.face(q, u)
        prev = (cur, uu)

def build_boots(P):
    for side in ('L', 'R'):
        W = leg_w(side); sgn = 1 if side == 'L' else -1
        phis = [-math.pi + TAU * k / 12 for k in range(12)]
        prev = None
        for i, (t, extra) in enumerate([(0.10, 0.026), (0.14, 0.020), (0.27, 0.015), (0.46, 0.015), (0.68, 0.017), (0.87, 0.019), (1.04, 0.020)]):
            c, ax = leg_point(side, 1, t)
            rx, rf, rb = (spline(t, SHIN, j) for j in (1, 2, 3))
            pts = leg_ring_at(c, ax, phis, rx + extra, rf + extra, rb + extra, side)
            cur = P.ring(pts, [W(p, 1, t) for p in pts], 'boot')
            uv = [uv_cyl('lleg', ph * sgn, 1 - t) for ph in phis]
            if prev is not None: strip(P, prev[0], cur, prev[1], uv, 'lleg')
            prev = (cur, uv)

def build_cuffs(P):
    for side in ('L', 'R'):
        sh, el, wr, ua, fa = arm_axes(side)
        W = arm_w(side); prev = None
        for i, (t, extra) in enumerate([(0.46, 0.038), (0.55, 0.024), (0.75, 0.015), (0.92, 0.014), (0.99, 0.012)]):
            rx, rf = spline(t, FORE, 1), spline(t, FORE, 2)
            pts, angs = arm_ring(el + fa * t, fa, side, rx + extra, rf + extra)
            cur = P.ring(pts, [W(p, 1, t) for p in pts], 'cuff')
            uv = [uv_cyl('larm', a, 0.55 - 0.55 * i / 4) for a in angs]
            if prev is not None: strip(P, prev[0], cur, prev[1], uv, 'larm')
            prev = (cur, uv)

def build_bandana(P):
    """a neckerchief: a roll round the neck and the triangle lying on the chest"""
    n = 14
    prev = None
    angs = [-math.pi + TAU * k / n for k in range(n)]
    for i, (z, wk) in enumerate([(1.885, 1.38 if MALE else 1.52), (1.915, 1.40 if MALE else 1.5), (1.945, 1.10 if MALE else 1.2)]):
        r = NECK_R * wk + 0.010
        pts = [Vector((r * S(a), -0.004 - r * C(a) * (1.0 if C(a) < 0 else 1.06), Z(z) - 0.018 * max(C(a), 0))) for a in angs]
        cur = P.ring(pts, [{'neck': 0.5, 'chest': 0.5}] * n, 'neck2'); uv = [uv_rect('sw_neck', (a + math.pi) / TAU, 0.6 + i * 0.2) for a in angs]
        if prev is not None:
            for k in range(n):
                P.face([prev[0][k], prev[0][(k + 1) % n], cur[(k + 1) % n], cur[k]], [prev[1][k], prev[1][(k + 1) % n], uv[(k + 1) % n], uv[k]])
        prev = (cur, uv)
    prev = None
    tip = 1.71 if not CHILD else 1.66
    for i, z in enumerate([1.89, 1.86, 1.82, 1.77, tip]):
        t = i / 4
        hw = (NECK_R * 1.25 + 0.02) * (1 - t) + 0.004
        row, uv = [], []
        for j in range(5):
            x = hw * (j - 2) / 2
            y = torso_xy(math.asin(clamp(x / spline(z, TORSO, 1), -0.9, 0.9)), z)[1] - 0.026
            if i == 0: y = min(y, -0.004 - (NECK_R * 1.42 + 0.01) * math.sqrt(max(0.1, 1 - (x / (NECK_R * 1.6)) ** 2)))
            row.append(Vector((x, y, Z(z)))); uv.append(uv_rect('sw_neck', 0.5 + x * 2.4, 0.55 * (1 - t)))
        cur = P.ring(row, [torso_w(v) for v in row], 'neck2')
        if prev is not None:
            for k in range(4): P.face([prev[0][k], prev[0][k + 1], cur[k + 1], cur[k]], [prev[1][k], prev[1][k + 1], uv[k + 1], uv[k]])
        prev = (cur, uv)

def build_mask(P):
    """an outlaw's bandana pulled up over the nose"""
    n = 16
    prev = None
    nose_h = max(h for z, h, w in NOSE)
    for r, z in enumerate([1.925, 1.975, 2.02, 2.055, 2.085, 2.112]):
        row, uu = [], []
        for j in range(n + 1):
            a = -1.8 + 3.6 * j / n
            x, y = head_r(a, max(z, 1.962))
            nose = (nose_h + 0.008) * max(0, 1 - abs(a) / 0.45) * spline(z, [(1.92, 0.05), (2.02, 0.35), (2.055, 0.8), (2.085, 1.0), (2.112, 0.75)], 1)
            sc = 1 + 0.016 / 0.12
            zz = z + jaw_lift(a, z) * 0.5
            if r == 0: zz -= 0.025 * max(0, C(a)) ** 3
            row.append(Vector((x * sc, HEAD_CY + (y - HEAD_CY) * sc - nose, Z(zz)))); uu.append(uv_rect('sw_neck', j / n, 0.1 + r * 0.11))
        cur = P.ring(row, [{'head': 1.0} if z > 1.95 else {'head': 0.6, 'neck': 0.4}] * (n + 1), 'mask')
        if prev is not None:
            for k in range(n): P.face([prev[0][k], prev[0][k + 1], cur[k + 1], cur[k]], [prev[1][k], prev[1][k + 1], uu[k + 1], uu[k]])
        prev = (cur, uu)

def build_glints(P):
    """the glow in an undead's eyes: two small quads just in front of the face"""
    for sx in (1, -1):
        x = sx * 0.050; z = 2.131
        c = Vector((x, face_y(x, z) - 0.004, Z(z))); w, h = 0.0095, 0.0048
        ids = [P.add(c + Vector(d), {'head': 1.0}, 'glint') for d in ((-w, 0, 0), (0, 0, -h), (w, 0, 0), (0, 0, h))]   # a small diamond of light in each iris
        P.face(ids, [uv_rect('sw_misc', 0.1, 0.1), uv_rect('sw_misc', 0.2, 0.1), uv_rect('sw_misc', 0.2, 0.2), uv_rect('sw_misc', 0.1, 0.2)])

# ---------------- morphs: shape keys baked by the game, one deformation per key ----------------
def head_local(v): return v.x, v.y - HEAD_CY, v.z / FZ
def nose_part(v):
    """how much of the nose a face vertex is"""
    x, y, z = head_local(v)
    if y > -0.07 or z < 2.068 or z > 2.165: return 0.0
    return max(0.0, 1 - (abs(x) / 0.04) ** 2) * clamp((z - 2.068) / 0.012)
def m_nosew(v, k): return Vector((v.x * (1 + 0.34 * nose_part(v)), v.y, v.z)) if k == 'head' else v
def m_nosel(v, k):
    if k != 'head': return v
    x, y, z = head_local(v); f = nose_part(v) * clamp((2.16 - z) / 0.07)
    return Vector((v.x, v.y - 0.008 * f, v.z - 0.003 * f))
def m_lips(v, k):
    if k not in ('head', 'beard', 'mask'): return v
    x, y, z = head_local(v)
    if y > -0.06 or abs(x) > 0.05: return v
    f = max(0, 1 - abs(z - 2.043) / 0.024) * max(0, 1 - abs(x) / 0.05)
    return Vector((v.x * (1 + 0.14 * f), v.y - 0.007 * f, v.z))
def m_cheek(v, k):
    if k not in ('head', 'beard', 'mask', 'hair', 'ear', 'glint'): return v
    x, y, z = head_local(v)
    f = max(0, 1 - abs(z - 2.10) / 0.05) * clamp(abs(x) / 0.09) * (1 if y < 0.03 else 0.4)
    return Vector((v.x * (1 + 0.05 * f), v.y - 0.005 * f, v.z))
def m_jaw(v, k):
    if k not in ('head', 'beard', 'mask', 'neck'): return v
    x, y, z = head_local(v)
    f = max(0, 1 - abs(z - 2.0) / 0.06)
    return Vector((v.x * (1 + (0.07 if MALE else 0.06) * f), v.y - 0.006 * f * (1 if y < 0 else 0), v.z))
def m_brow(v, k):
    if k not in ('head', 'hair', 'mask'): return v
    x, y, z = head_local(v)
    if y > -0.05: return v
    f = max(0, 1 - abs(z - 2.17) / 0.025) * max(0, 1 - abs(x) / 0.09)
    return Vector((v.x, v.y - 0.007 * f, v.z))
def m_lid(v, k):
    """a fuller upper eyelid and a softer brow, the fold many East Asian and Indigenous faces have"""
    if k != 'head': return v
    x, y, z = head_local(v)
    if y > -0.05: return v
    f = max(0, 1 - abs(z - 2.138) / 0.018) * max(0, 1 - abs(abs(x) - 0.046) / 0.03)
    return Vector((v.x, v.y - 0.007 * f, v.z))
def radial(v, s, cx=0.0, cy=0.0):
    return Vector((cx + (v.x - cx) * s, cy + (v.y - cy) * s, v.z))
def m_heavy(v, k):
    z = v.z / FZ
    if k in ('torso', 'coat', 'robe', 'neck2'):
        f = max(0, 1 - abs(z - 1.40) / 0.45)
        out = radial(v, 1 + (0.16 if not FEM else 0.11) * f)
        if v.y < 0 and 1.2 < z < 1.6 and not CHILD: out.y -= 0.035 * max(0, 1 - abs(z - 1.36) / 0.2)
        return out
    if k in ('arm', 'leg', 'boot', 'cuff', 'hand', 'foot'):
        side = 'L' if v.x > 0 else 'R'
        chain = ('sh', 'el', 'wr', 'ht') if k in ('arm', 'cuff', 'hand') else ('hp', 'kn', 'an', 'toe')
        best = None
        for a, b in zip(chain, chain[1:]):
            A, B = Vector(JOINT[a + side]), Vector(JOINT[b + side]); d = B - A
            t = clamp((v - A).dot(d) / d.length_squared); c = A + d * t; dist = (v - c).length
            if best is None or dist < best[0]: best = (dist, c)
        s2 = 1.10 if k in ('arm', 'leg', 'boot', 'cuff') else 1.04
        return best[1] + (v - best[1]) * s2
    if k in ('head', 'beard', 'mask', 'nose', 'ear', 'glint') and z < 2.04: return radial(v, 1 + 0.06 * max(0, 1 - (z - 1.95) / 0.09), 0, HEAD_CY)
    if k == 'neck': return radial(v, 1.10, 0, -0.005)
    return v
def m_lean(v, k):
    z = v.z / FZ
    if k in ('torso', 'coat', 'robe', 'neck2'):
        f = max(0, 1 - abs(z - 1.40) / 0.35)
        return radial(v, 1 - 0.08 * f)
    if k == 'neck': return radial(v, 0.92, 0, -0.005)
    return v
# the man's seven faces also differ in the bone: jaw and chin width and length, the nose, the brow and the cheeks
#            jaw    chin w  chin drop  nose w  bridge  tip drop  brow    cheek
MEN_K = 0.85
MEN = [(  0.04,  0.00,   0.003,     0.00,   0.001,  0.000,   0.000,  0.000),    # the leading man
       (  0.08,  0.20,   0.004,     0.16,   0.002,  0.000,   0.007,  0.000),    # square
       (  0.07,  0.08,  -0.004,     0.30,  -0.001,  0.001,   0.001,  0.050),    # broad and warm
       ( -0.09, -0.18,   0.000,    -0.16,   0.000,  0.000,  -0.004,  0.035),    # lean and smooth
       ( -0.02, -0.04,   0.008,    -0.08,   0.011,  0.006,   0.005, -0.030),    # hawk
       ( -0.05, -0.08,  -0.007,    -0.12,  -0.002, -0.004,  -0.003,  0.015),    # young
       (  0.10,  0.16,   0.001,     0.24,   0.004,  0.003,   0.006, -0.015)]    # rugged
def man_face(jw, cw, cd, nw, br, tip, bw, ck):
    def fn(v, k):
        if k not in ('head', 'beard', 'mask', 'hair', 'ear'): return v
        x, y, z = head_local(v)
        out = v.copy()
        front = clamp((-0.02 - y) / 0.06)
        if k in ('head', 'beard', 'mask'):
            out.x *= 1 + jw * max(0.0, 1 - abs(z - 2.012) / 0.07) + cw * max(0.0, 1 - abs(z - 1.975) / 0.04) * front
            out.z -= cd * FZ * clamp((2.03 - z) / 0.06) * front
        if k == 'head':
            n = nose_part(v)
            if n:
                out.x *= 1 + nw * n
                out.y -= br * n * gauss(z - 2.118, 0.022)
                out.z -= tip * n * gauss(z - 2.085, 0.016)
        if z > 2.05:
            out.x *= 1 + ck * gauss(z - 2.092, 0.026) * clamp(abs(x) / 0.09)
            out.y -= bw * front * gauss(z - 2.168, 0.016) * max(0.0, 1 - (abs(x) / 0.1) ** 2)
        return out
    return fn
MORPHS = [('noseW', m_nosew), ('noseL', m_nosel), ('lips', m_lips), ('cheek', m_cheek), ('jaw', m_jaw), ('brow', m_brow), ('lid', m_lid), ('heavy', m_heavy), ('lean', m_lean)]
if MALE: MORPHS += [('man%d' % i, man_face(*[q * MEN_K for q in p])) for i, p in enumerate(MEN)]

# ---------------- to Blender objects ----------------
MAT = bpy.data.materials.new('Skin'); MAT.use_nodes = True
HEAD_SCALE = 1.05                      # js/human.js scales hats and the hair cut to match (HEAD_SCALE there)
HPIV = Vector((0, HEAD_CY, Z(1.97)))
def hscale(v, k): return HPIV + (v - HPIV) * HEAD_SCALE if k in HEAD_KINDS else v
def place(v, k): return cmap(hscale(v, k), k)
def orient_shells(me, kinds):
    """open shells (hair, coats, skirts, masks) have no inside: turn each piece to face away from the body's axis"""
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bm.verts.ensure_lookup_table()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    seen = set()
    for f0 in bm.faces:
        if f0.index in seen: continue
        isl, st = [], [f0]; seen.add(f0.index); opened = False
        while st:
            f = st.pop(); isl.append(f)
            for e in f.edges:
                if len(e.link_faces) < 2: opened = True
                for g in e.link_faces:
                    if g.index not in seen: seen.add(g.index); st.append(g)
        if not opened: continue
        score = 0.0
        for f in isl:
            c = f.calc_center_median(); f.normal_update()
            score += f.normal.dot(Vector((c.x, c.y - HEAD_CY, 0))) * f.calc_area()
        if score < 0:
            for f in isl: f.normal_flip()
    bm.to_mesh(me); bm.free()

def soften_normals(me, kinds, turns=3):
    """blend each face vertex's normal with its neighbours'"""
    me.update()
    nor = [Vector(n.vector) for n in me.vertex_normals]
    near = [[] for _ in nor]
    for e in me.edges:
        a, b = e.vertices; near[a].append(b); near[b].append(a)
    for _ in range(turns):
        nor = [(n + sum((nor[j] for j in near[i]), Vector()) / max(1, len(near[i]))).normalized() if kinds[i] in ('head', 'ear', 'hair') else n for i, n in enumerate(nor)]
    me.normals_split_custom_set_from_vertices([tuple(n) for n in nor])

def to_object(P):
    base = P.v
    verts = [place(v, k) for v, k in zip(base, P.k)]
    me = bpy.data.meshes.new(P.name)
    me.from_pydata([tuple(v) for v in verts], [], P.f)
    uvl = me.uv_layers.new(name='UV')
    for pi, poly in enumerate(me.polygons):
        for li, uv in zip(poly.loop_indices, P.uv[pi]): uvl.data[li].uv = uv
    me.update()
    obj = bpy.data.objects.new(P.name, me); scene.collection.objects.link(obj)
    orient_shells(me, P.k)
    for poly in me.polygons: poly.use_smooth = True
    if P.name == 'head' or P.name.startswith('hair_'): soften_normals(me, P.k, 3 if P.name == 'head' else 1)
    for vi, w in enumerate(P.w):
        for b, val in norm_w(w).items():
            vg = obj.vertex_groups.get(b) or obj.vertex_groups.new(name=b)
            vg.add([vi], val, 'REPLACE')
    obj.shape_key_add(name='Basis')
    for name, fn in MORPHS:
        sk = obj.shape_key_add(name=name)
        for i, (v, k) in enumerate(zip(base, P.k)):
            sk.data[i].co = place(fn(v.copy(), k), k)
    obj.parent = arm
    mod = obj.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
    obj.data.materials.append(MAT)
    return obj

OBJS = []
def emit(name, kind, fn, *a):
    P = Part(name, kind); fn(P, *a)
    if not P.f: return
    o = to_object(P); OBJS.append(o)
    print('%-16s %5d tris' % (name, sum(len(p.vertices) - 2 for p in o.data.polygons)))

def body_parts(P):
    build_torso(P); build_neck(P)
    for s in ('L', 'R'): build_arm(P, s); build_hand(P, s); build_foot(P, s)
emit('body', 'torso', body_parts)
emit('head', 'head', lambda P: (build_head(P), build_ears(P)))
for st in HAIR: emit('hair_' + st, 'hair', hair_style, st)
for st in BEARDS: emit('beard_' + st, 'beard', beard_style, st)
emit('geo_coat', 'coat', build_coat)
emit('geo_robe', 'robe', lambda P: build_skirt(P, 'robe', 1.34, 0.10))
emit('geo_boots', 'boot', build_boots)
emit('geo_cuffs', 'cuff', build_cuffs)
emit('geo_bandana', 'neck2', build_bandana)
emit('geo_mask', 'mask', build_mask)
emit('geo_glints', 'glint', build_glints)
if not CHILD:      # tier add-ons and armour pieces are for grown riders only
    for nm, kind, fn in (('coat_t2', 'coat', build_coat_t2), ('coat_t3', 'coat', build_coat_t3), ('coat_t4', 'coat', build_coat_t4),
                         ('plate', 'torso', build_plate), ('plate_t2', 'torso', build_plate_t2), ('plate_t3', 'leg', build_plate_t3), ('plate_t4', 'torso', build_plate_t4),
                         ('greaves', 'leg', build_greaves), ('greaves_t3', 'leg', build_greaves_t3), ('greaves_t4', 'leg', build_greaves_t4),
                         ('belt', 'torso', build_belt), ('belt_t2', 'torso', build_belt_t2), ('belt_t3', 'torso', build_belt_t3), ('belt_t4', 'torso', build_belt_t4),
                         ('pouch_t3', 'torso', build_pouch), ('vest_t3', 'torso', build_vest_t3), ('vest_t4', 'torso', build_vest_t4),
                         ('boots_t2', 'boot', build_boots_t2), ('boots_t3', 'boot', build_boots_t3), ('boots_t4', 'boot', build_boots_t4),
                         ('cuffs_t2', 'cuff', build_cuffs_t2), ('cuffs_t3', 'cuff', build_cuffs_t3), ('cuffs_t4', 'cuff', build_cuffs_t4)):
        emit('geo_' + nm, kind, fn)

# ---------------- animation ----------------
pbs = arm.pose.bones
REST = {b.name: b.matrix_local.to_3x3() for b in arm_data.bones}
for pb in pbs: pb.rotation_mode = 'QUATERNION'
def G(bone, rx=0.0, ry=0.0, rz=0.0):
    """rotation about the rest-frame global axes (X: + swings a limb back, Y: roll, Z: yaw/turn left), in bone space"""
    inv = REST[bone].inverted(); q = Quaternion()
    for ax, a in ((Vector((0, 0, 1)), rz), (Vector((0, 1, 0)), ry), (Vector((1, 0, 0)), rx)):
        if a: q = Quaternion(inv @ ax, a) @ q
    return q
LS = 0.65 if CHILD else 1.0            # the child's smaller steps
def Lc(bone, x=0.0, y=0.0, z=0.0): return REST[bone].inverted() @ (Vector((x, y, z)) * LS)
def clear_pose():
    for pb in pbs: pb.rotation_quaternion = Quaternion(); pb.location = Vector()
def setq(b, q): pbs[b].rotation_quaternion = q @ pbs[b].rotation_quaternion
def rot(b, rx=0, ry=0, rz=0): setq(b, G(b, rx, ry, rz))
def make_action(name, frames, pose_fn, loop=True):
    act = bpy.data.actions.new(name); act.use_fake_user = True
    arm.animation_data_create(); arm.animation_data.action = act
    for f in range(frames + 1):
        clear_pose()
        t = (f % frames) / frames if loop else f / frames
        pose_fn(t)
        for pb in pbs:
            pb.keyframe_insert('rotation_quaternion', frame=f + 1)
            if pb.name in ('root', 'hips'): pb.keyframe_insert('location', frame=f + 1)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name
    st = tr.strips.new(name, 1, act); st.name = name
    arm.animation_data.action = None
def ease(x): return smooth(x)
SWAY = 1.0 if FEM else 0.0

ARM_IN = {'m': 0.11, 'f': 0.055, 'c': 0.08}[SEX]
def arms_rest(k=1.0, side_in=ARM_IN):
    """bring the A-pose arms in to hang by the sides, elbows a little bent"""
    rot('upperarm.L', rz=0, ry=-side_in * k); rot('upperarm.R', ry=side_in * k)
    rot('forearm.L', rx=-0.12 * k); rot('forearm.R', rx=-0.12 * k)

def idle(t):
    b = S(TAU * t * 2)
    arms_rest()
    rot('chest', rx=-0.015 * b); rot('spine', rx=0.008 * b)
    rot('neck', rz=0.06 * S(TAU * t)); rot('head', rx=0.02 * S(TAU * t + 0.5), rz=0.05 * S(TAU * t + 0.9))
    rot('upperarm.L', rx=0.03 * b); rot('upperarm.R', rx=0.03 * b)
    rot('clav.L', rx=-0.02 * b); rot('clav.R', rx=-0.02 * b)
    if FEM: rot('hips', ry=0.03); rot('thigh.L', ry=-0.03)
    pbs['hips'].location = Lc('hips', z=-0.004 * b)

def legcycle(side, ph, swing, knee, lift):
    a = TAU * ph
    sw = C(a) * swing                       # + = leg back
    up = max(0.0, S(a)) * knee              # knee bends while the foot travels forward
    rot('thigh.' + side, rx=sw - up * 0.35)
    rot('shin.' + side, rx=up)
    rot('foot.' + side, rx=-up * 0.35 + max(0, sw) * 0.4 - lift * max(0, -C(a)) * 0.2)

def walk(t):
    a = TAU * t
    legcycle('L', t, 0.42, 0.85, 0.3); legcycle('R', t + 0.5, 0.42, 0.85, 0.3)
    arms_rest(0.8)
    rot('upperarm.L', rx=-0.30 * C(a)); rot('upperarm.R', rx=0.30 * C(a))
    rot('forearm.L', rx=-0.18 - 0.12 * max(0, -C(a))); rot('forearm.R', rx=-0.18 - 0.12 * max(0, C(a)))
    rot('hips', rz=0.07 * C(a), ry=0.03 * S(a) * (1 + SWAY)); rot('chest', rz=-0.09 * C(a), rx=-0.03)
    rot('head', rz=0.04 * C(a))
    pbs['hips'].location = Lc('hips', z=0.022 * abs(S(a)) - 0.015)

def run(t):
    a = TAU * t
    legcycle('L', t, 0.75, 1.7, 0.6); legcycle('R', t + 0.5, 0.75, 1.7, 0.6)
    rot('spine', rx=-0.12); rot('chest', rx=-0.06, rz=-0.14 * C(a)); rot('hips', rz=0.10 * C(a))
    for s, sg in (('L', -1), ('R', 1)):
        rot('upperarm.' + s, rx=sg * 0.7 * C(a), ry=(-0.15 if s == 'L' else 0.15))
        rot('forearm.' + s, rx=-1.25 + 0.15 * S(a))
    rot('head', rx=0.10)
    pbs['hips'].location = Lc('hips', z=0.05 * abs(S(a)) - 0.04)

def swing(t):
    up = ease(t / 0.35) * (1 - ease((t - 0.35) / 0.15)); hit = ease((t - 0.35) / 0.15) * (1 - ease((t - 0.7) / 0.3))
    arms_rest()
    rot('upperarm.R', rx=-2.0 * up - 0.9 * hit, rz=0.5 * up - 0.4 * hit); rot('forearm.R', rx=-1.1 * up - 0.2 * hit)
    rot('hand.R', rx=0.6 * up - 0.4 * hit)
    rot('chest', rz=0.35 * up - 0.45 * hit, rx=-0.05 * hit); rot('spine', rz=0.1 * up - 0.15 * hit)
    rot('upperarm.L', rx=-0.3 * hit, ry=-0.25 * up)

def aim_arm(s, k, inward=0.0):
    sg = 1 if s == 'L' else -1
    rot('upperarm.' + s, rx=-1.45 * k, rz=sg * inward * k, ry=-sg * 0.1 * k); rot('forearm.' + s, rx=-0.05 * k); rot('hand.' + s, rx=0.05 * k)

def shoot1(t):
    k = ease(t / 0.2); kick = max(0, S(math.pi * clamp((t - 0.25) / 0.2)))
    arms_rest(1 - k)
    aim_arm('R', k, 0.15); rot('hand.R', rx=-0.35 * kick); rot('forearm.R', rx=-0.12 * kick)
    rot('chest', rz=0.2 * k); rot('head', rz=-0.15 * k); rot('upperarm.L', ry=-0.1)

# the long-gun hold, fitted to each body just below: chest turn, right arm (pitch, turn, forearm), left arm (4)
HOLD = [0.0, -1.0, -0.3, -0.8, -1.3, -0.6, -0.55, -0.3]
def shoot2(t):
    k = ease(t / 0.22); kick = max(0, S(math.pi * clamp((t - 0.3) / 0.22)))
    turn, rp, rz, rf, a, b, c, d = HOLD
    arms_rest(1 - k)
    rot('upperarm.R', rx=rp * k, rz=rz * k); rot('forearm.R', rx=rf * k); rot('hand.R', rx=(-1.45 - rp - rf) * k)
    rot('upperarm.L', rx=a * k, rz=b * k); rot('forearm.L', rx=c * k, rz=d * k)
    rot('chest', rz=turn * k, rx=-0.05 * kick); rot('head', rz=-turn * k, rx=0.08 * k)
    rot('upperarm.R', rx=0.12 * kick); rot('clav.R', rx=0.08 * kick)
def solve_hold():
    start = list(HOLD)
    def miss(p):
        HOLD[:] = p; clear_pose(); shoot2(0.28); bpy.context.view_layer.update()
        hr, hl = pbs['hand.R'], pbs['hand.L']
        turnm = hr.matrix.to_3x3() @ REST['hand.R'].inverted()
        gun = (turnm @ Vector((0, 0, -1))).normalized()                 # the way the barrel points
        grip = hr.head.lerp(hr.tail, 0.5)
        want = grip + gun * (0.17 if CHILD else 0.24)
        sh = pbs['upperarm.R'].head
        stock = Vector((sh.x * 0.55, sh.y - (0.40 if FEM else 0.38), sh.z - 0.13)) if not CHILD else Vector((sh.x * 0.5, sh.y - 0.24, sh.z - 0.09))
        return ((hl.head.lerp(hl.tail, 0.5) - want).length + 0.8 * (gun - Vector((0, -1, 0))).length + 1.0 * (grip - stock).length
                + 0.01 * sum((x - y) ** 2 for x, y in zip(p, start)))
    best = list(start); score = miss(best); step = 0.4
    while step > 0.02:
        moved = False
        for i in range(8):
            for sg in (step, -step):
                p = list(best); p[i] += sg
                if abs(p[0]) > 0.7: continue
                v = miss(p)
                if v < score - 1e-5: best, score, moved = p, v, True
        if not moved: step *= 0.5
    HOLD[:] = best; clear_pose()
    print('HOLD', [round(x, 2) for x in best], 'miss', round(score, 3))
solve_hold()

def cast(t):
    b = S(TAU * t)
    for s, sg in (('L', 1), ('R', -1)):
        rot('upperarm.' + s, rx=-1.05 - 0.08 * b, rz=-sg * 0.35); rot('forearm.' + s, rx=-0.55, rz=-sg * 0.2); rot('hand.' + s, rx=-0.5)
    rot('chest', rx=0.06 + 0.03 * b); rot('head', rx=0.08)

def death(t):
    k1 = ease(t / 0.3); k2 = ease((t - 0.2) / 0.55); k3 = ease((t - 0.6) / 0.4)
    rot('thigh.L', rx=-0.9 * k1 * (1 - k2) - 0.2 * k2); rot('thigh.R', rx=-0.7 * k1 * (1 - k2) - 0.1 * k2)
    rot('shin.L', rx=1.3 * k1 * (1 - k2) + 0.2 * k2); rot('shin.R', rx=1.1 * k1 * (1 - k2) + 0.3 * k2)
    rot('hips', rx=0.25 * k1 - 1.55 * k2)
    rot('chest', rx=-0.3 * k1 + 0.25 * k2); rot('head', rx=-0.3 * k1 + 0.4 * k2, rz=0.4 * k3)
    for s, sg in (('L', 1), ('R', -1)):
        rot('upperarm.' + s, rx=-0.6 * k1 * (1 - k2) - 2.4 * k2, rz=-sg * 0.5 * k2); rot('forearm.' + s, rx=-0.4 * k2)
    pbs['hips'].location = Lc('hips', y=0.25 * k2, z=-0.45 * k1 * (1 - k2) - Z(0.88) * k2 + 0.0)

def ride(t):
    b = S(TAU * t * 2)
    for s, sg in (('L', 1), ('R', -1)):
        rot('thigh.' + s, rx=-1.25, ry=sg * 0.0, rz=0.0); rot('thigh.' + s, ry=-sg * 0.42)
        rot('shin.' + s, rx=1.45); rot('foot.' + s, rx=-0.35)
        rot('upperarm.' + s, rx=-0.55, rz=-sg * 0.15); rot('forearm.' + s, rx=-0.85)
    rot('spine', rx=-0.05 + 0.03 * b); rot('chest', rx=-0.02); rot('head', rx=0.04 * b)
    pbs['hips'].location = Lc('hips', z=0.015 * b)

make_action('idle', 72, idle)
make_action('walk', 26, walk)
make_action('run', 16, run)
make_action('swing', 14, swing, loop=False)
make_action('shoot1', 12, shoot1, loop=False)
make_action('shoot2', 14, shoot2, loop=False)
make_action('cast', 24, cast)
make_action('death', 30, death, loop=False)
make_action('ride', 24, ride)

# ---------------- export ----------------
bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True)
for o in OBJS: o.select_set(True)
tag = SEX
kw = dict(filepath=os.path.join(OUT, 'human_%s.glb' % tag), export_format='GLB', use_selection=True,
          export_animations=True, export_skins=True, export_animation_mode='NLA_TRACKS', export_yup=True, export_apply=False,
          export_force_sampling=True, export_optimize_animation_size=True, export_def_bones=False, export_morph=True,
          export_morph_normal=False, export_cameras=False, export_lights=False, export_texcoords=True, export_normals=True)
kw['export_try_sparse_sk'] = False   # pack_human.js reads dense shape keys only; sparse ones (the head's) came out empty
try: bpy.ops.export_scene.gltf(**kw, export_vertex_color='NONE')
except TypeError: bpy.ops.export_scene.gltf(**kw)
meta = {'joints': {k: list(cmap(v)) for k, v in JOINT.items()}, 'head': [0, HEAD_CY, cmap((0, 0, HZ0), 'head').z, cmap((0, 0, HZ1), 'head').z], 'height': cmap((0, 0, HZ1), 'head').z, 'reg': REG, 'wrap': WRAP}
json.dump(meta, open(os.path.join(OUT, 'human_%s.json' % tag), 'w'))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'human_%s.blend' % tag))
print('EXPORTED', tag)
