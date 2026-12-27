# The beasts of Sundown Reach: one Blender-built, rigged and animated low-poly quadruped per species.
# Usage: python3 -c "import sys;sys.argv=['b','--',OUT,'bear'];exec(open('build_beasts.py').read())"
#
# 0.73: rebuilt heavier and far more detailed; colour is painted per vertex with baked occlusion. Triangle budgets come
# from beast_budget.json (the old animals' counts).
# Every species starts from the gray wolf of assets/wolf-src/build_wolf.py (the same 25 bones, so the game drives them
# all with one animation player) and is reshaped in the rest pose. Each bone gets a scale, an optional rotation and the
# translation it inherits from its parent; the mesh is skinned through those bones, so a longer torso, shorter legs or
# a raised neck stay joined and keep their weights. Legs are then solved so the feet stand on the ground. Ears, tails,
# hooves, claws, antlers, horns, tusks, crests and scutes are built per species. Each species gets its own coat colours
# (with a mask that says which faces the game may tint for regional variants) and its own six clips: idle, walk, run,
# attack, death and a call (the howl, the bear's roar on its hind legs, the deer's alert, the hog's rooting, the rat
# sitting up to sniff, the gator's bellow). Faces -Y in Blender (= +Z in the game).
import bpy, bmesh, math, random, sys, os, json
from mathutils import Vector, Matrix, Quaternion, noise
from mathutils.bvhtree import BVHTree

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['/tmp/beasts', 'wolf']
OUT, NAME = ARGS[0], ARGS[1]
os.makedirs(OUT, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else os.getcwd()
_ns = {}
exec(open(os.path.join(HERE, 'species.py')).read(), _ns)
SP = dict(_ns['SPECIES'][NAME])
D = lambda k, v: SP.get(k, v)
LEN, GX, GZ, LEG, LEGW = D('len', 1.0), D('gx', 1.0), D('gz', 1.0), D('leg', 1.0), D('legw', 1.0)
SPREAD, SPRAWL = D('spread', 1.0), D('sprawl', 0.0)
NECKL, NECKR = D('neck', (1.0, 0.0))
HX, HY, HZ = D('head', (1.0, 1.0, 1.0))
HPITCH, MUZ, MUZW, MUZZ = D('hpitch', 0.0), D('muzzle', 1.0), D('muzw', 1.0), D('muzz', 1.0)
# 0.73: bigger heads and heavier legs than life, for a chunkier read
_st = D('style', 'canid')
_hk = {'deer': 1.10, 'gator': 1.08, 'bear': 1.10, 'boar': 1.08, 'cat': 1.14, 'canid': 1.16, 'rodent': 1.14}[_st]
HX, HY, HZ = HX * _hk, HY * (1 + (_hk - 1) * 0.6), HZ * _hk
LEGW *= {'deer': 1.14, 'gator': 1.05, 'bear': 1.04, 'boar': 1.08, 'cat': 1.08, 'canid': 1.14, 'rodent': 1.08}[_st]
EARS = dict(dict(kind='tri', w=1.0, h=1.0, out=1.0, back=1.0, tuft=0), **D('ears', {}))
TAIL = dict(dict(len=1.0, r=1.0, a=(55, 69, 84), prof='bushy'), **D('tail', {}))
HUMP, BELLY, RUMP, TUCK = D('hump', 0.0), D('belly', 0.0), D('rump', 0.0), D('tuck', 0.0)
FEET, SIZE, EXTRAS, STYLE = D('feet', 'paw'), D('size', 1.0), D('extras', []), D('style', 'canid')
SHANK, HOCK = D('shank', 1.0), D('hock', 1.0)
ANTK = D('antk', 1.3)   # antler size (0.54: the jackalope's are small, the Hollow Stag's huge)   # lower-leg thickness; how far the hind legs zig-zag
PAL, PATTERN = SP['pal'], D('pattern', [])
rng = random.Random(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24

# ---------------- the wolf's skeleton, with this species' stance and tail ----------------
LX = 0.11 * SPREAD    # leg spacing from the spine
T0 = Vector((0, 0.58, 0.83))
BONES = [  # name, parent, head, tail (wolf coordinates)
    ('root', None, (0, 0.0, 0.0), (0, -0.3, 0.0)),
    ('hips', 'root', (0, 0.45, 0.84), (0, 0.12, 0.85)),
    ('spine', 'hips', (0, 0.12, 0.85), (0, -0.22, 0.87)),
    ('chest', 'spine', (0, -0.22, 0.87), (0, -0.52, 1.00)),
    ('neck', 'chest', (0, -0.52, 1.00), (0, -0.70, 1.09)),
    ('head', 'neck', (0, -0.70, 1.09), (0, -0.95, 1.06)),
    ('jaw', 'head', (0, -0.84, 0.985), (0, -1.07, 0.965)),
]
hk = lambda y: 0.42 + (y - 0.42) * HOCK
for s, sx in (('L', 1), ('R', -1)):
    x = LX * sx
    BONES += [
        ('upperarm.' + s, 'chest', (x, -0.46, 0.80), (x, -0.41, 0.52)),
        ('forearm.' + s, 'upperarm.' + s, (x, -0.41, 0.52), (x * 0.955, -0.43, 0.15)),
        ('fpaw.' + s, 'forearm.' + s, (x * 0.955, -0.43, 0.15), (x * 0.955, -0.50, 0.03)),
        ('thigh.' + s, 'hips', (x * 1.09, 0.42, 0.80), (x * 1.09, hk(0.30), 0.50)),
        ('shin.' + s, 'thigh.' + s, (x * 1.09, hk(0.30), 0.50), (x * 1.045, hk(0.50), 0.25)),
        ('foot.' + s, 'shin.' + s, (x * 1.045, hk(0.50), 0.25), (x, hk(0.47), 0.06)),
        ('hpaw.' + s, 'foot.' + s, (x, hk(0.47), 0.06), (x, hk(0.47) - 0.08, 0.03)),
    ]

def Mtrs(t, R, S, h):
    """T(t) * R * S * T(-h) as a 4x4."""
    return Matrix.Translation(Vector(t)) @ R.to_4x4() @ Matrix.Diagonal(Vector((S[0], S[1], S[2], 1.0))) @ Matrix.Translation(-Vector(h))

ROT = {'neck': Matrix.Rotation(-NECKR, 3, 'X'), 'head': Matrix.Rotation(HPITCH, 3, 'X'), 'jaw': Matrix.Rotation(HPITCH, 3, 'X')}
for s, sx in (('L', 1), ('R', -1)):
    if SPRAWL:
        ROT['upperarm.' + s] = Matrix.Rotation(sx * SPRAWL, 3, 'Y'); ROT['thigh.' + s] = Matrix.Rotation(sx * SPRAWL, 3, 'Y')
LEGY = 1 + (LEGW - 1) * 0.5
def scl(name, kz):
    if name in ('hips', 'spine', 'chest'): return (GX, LEN, GZ)
    if name == 'neck': return ((GX + HX) / 2, NECKL, (GZ + HZ) / 2)
    if name in ('head', 'jaw'): return (HX, HY, HZ)
    if name.split('.')[0] in ('upperarm', 'forearm', 'fpaw'): return (LEGW, LEGY, kz[0])
    if name.split('.')[0] in ('thigh', 'shin', 'foot', 'hpaw'): return (LEGW, LEGY, kz[1])
    return (1, 1, 1)

def warp_mats(bones, kz, shift):
    BI = {b[0]: b for b in bones}; M = {}
    for name, parent, h, t in bones:
        if parent is None: M[name] = Matrix.Identity(4); continue
        hp = M[parent] @ Vector(h)
        if name == 'hips': hp = Vector(h) + Vector((0, shift, (LEG - 1) * 0.80))
        M[name] = Mtrs(hp, ROT.get(name, Matrix.Identity(3)), scl(name, kz), h)
    return M

def paw_bottom(bones, kz, front, shift):
    M = warp_mats(bones, kz, shift)
    b = 'fpaw.L' if front else 'hpaw.L'
    BI = {x[0]: x for x in bones}
    h = Vector(BI[b][2]); p = Vector((h.x, h.y, 0.0))
    return (M[b] @ p).z

def solve_legs(bones, shift):
    kz = [1.0, 1.0]
    for it in range(3):
        for i, front in ((0, True), (1, False)):
            a = list(kz); a[i] = 1.0; za = paw_bottom(bones, a, front, shift)
            b = list(kz); b[i] = 2.0; zb = paw_bottom(bones, b, front, shift)
            kz[i] = 1.0 + (0 - za) / (zb - za)
    return kz

KZ = solve_legs(BONES, 0.0)
_M = warp_mats(BONES, KZ, 0.0)
# centre the animal over its root between the shoulders and the hips
_fy = (_M['upperarm.L'] @ Vector(BONES[7][2])).y; _hy = (_M['thigh.L'] @ Vector(BONES[10][2])).y
SHIFT = 0.02 - (_fy + _hy) / 2
KZ = solve_legs(BONES, SHIFT)
M0 = warp_mats(BONES, KZ, SHIFT)

# the tail rides on the hips: it only translates, so clamp it above the ground in warped space
TD = (M0['hips'] @ T0) - T0
SEG = 0.193 * TAIL['len']
PROF = {
    'bushy': [(0, .050), (.17, .068), (.33, .085), (.5, .088), (.67, .078), (.83, .055), (.97, .02)],
    'thin': [(0, .045), (.15, .036), (.33, .028), (.5, .022), (.67, .017), (.83, .012), (.97, .006)],
    'flat': [(0, .085), (.17, .075), (.33, .064), (.5, .052), (.67, .040), (.83, .026), (.97, .010)],
    'bob': [(0, .05), (.33, .06), (.67, .05), (.97, .02)],
    'tuft': [(0, .03), (.3, .022), (.6, .018), (.8, .03), (.93, .035), (.99, .01)],
    'ringed': [(0, .050), (.17, .062), (.33, .068), (.5, .068), (.67, .064), (.83, .055), (.97, .03)],
    'paddle': [(0, .045), (.17, .05), (.33, .085), (.5, .1), (.67, .1), (.83, .085), (.97, .04)],   # 0.57: a beaver's flat paddle
}[TAIL['prof']]
TAILPTS = [T0.copy()]
for a in TAIL['a']:
    ar = math.radians(a)
    TAILPTS.append(TAILPTS[-1] + Vector((0, math.cos(ar), -math.sin(ar))) * SEG)
def tail_at(s):
    s3 = min(2.999, s * 3); i = int(s3); f = s3 - i
    return TAILPTS[i].lerp(TAILPTS[i + 1], f)
def tail_r(s):
    for (s0, r0), (s1, r1) in zip(PROF, PROF[1:]):
        if s <= s1: return r0 + (r1 - r0) * (s - s0) / max(1e-6, s1 - s0)
    return PROF[-1][1]
def clamp_tail(p, r):
    lo = -TD.z + r * 0.9 + 0.015 / max(SIZE, 0.3)
    if p.z < lo: p = Vector((p.x, p.y, lo))
    return p
for i in range(1, 4):
    TAILPTS[i] = clamp_tail(TAILPTS[i], tail_r(i / 3) * TAIL['r'])
BONES += [('tail1', 'hips', tuple(TAILPTS[0]), tuple(TAILPTS[1])), ('tail2', 'tail1', tuple(TAILPTS[1]), tuple(TAILPTS[2])),
          ('tail3', 'tail2', tuple(TAILPTS[2]), tuple(TAILPTS[3]))]
M0 = warp_mats(BONES, KZ, SHIFT)
SZ = Matrix.Diagonal(Vector((SIZE, SIZE, SIZE, 1.0)))
for k in M0: M0[k] = SZ @ M0[k]

arm_data = bpy.data.armatures.new(NAME + 'Rig')
arm = bpy.data.objects.new(NAME + 'Rig', arm_data)
scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for name, parent, h, t in BONES:
    eb = arm_data.edit_bones.new(name)
    eb.head, eb.tail = M0[name] @ Vector(h), M0[name] @ Vector(t)
    if name == 'root': eb.head, eb.tail = Vector((0, 0, 0)), Vector((0, -0.3 * SIZE, 0))
    eb.roll = 0
    if parent:
        eb.parent = arm_data.edit_bones[parent]
        eb.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------- mesh generation (wolf coordinates) ----------------
# 0.73 "the model rework": chunky WoW-like silhouettes (deep chests, heavy shoulders and haunches, big heads and paws),
# fur tufts and manes, built eyes, fangs and claws, and painted vertex colour with baked occlusion.
class Part:
    def __init__(s):
        s.v, s.w, s.f, s.c, s.h = [], [], [], [], []
        s.nr, s.k = {}, {}   # per vertex: a painting normal override, and a 0..1 "along the piece" value for gradients
    def add(s, p, w, nr=None, k=None):
        s.v.append(Vector(p)); s.w.append(w); i = len(s.v) - 1
        if nr is not None: s.nr[i] = Vector(nr)
        if k is not None: s.k[i] = k
        return i
    def face(s, idx, tag, hint=None):
        s.f.append(idx); s.c.append(tag); s.h.append(hint)
    def tris(s): return sum(len(f) - 2 for f in s.f)

def loft(P, rings, tag_fn, cap0=True, cap1=True, ks=None, hint=None):
    ids = [[P.add(p, w, k=(ks[i] if ks else None)) for p in pts] for i, (pts, w) in enumerate(rings)]
    n = len(ids[0])
    cen = [sum((P.v[i] for i in r), Vector()) / n for r in ids]
    for r in range(len(ids) - 1):
        a, b = ids[r], ids[r + 1]
        for k in range(n):
            k2 = (k + 1) % n
            h = None
            if hint: h = (P.v[a[k]] + P.v[a[k2]] + P.v[b[k2]] + P.v[b[k]]) / 4 - (cen[r] + cen[r + 1]) / 2
            P.face([a[k], a[k2], b[k2], b[k]], tag_fn(r, k, n), h)
    for end, on in ((0, cap0), (-1, cap1)):
        if not on: continue
        c = cen[end]; other = cen[1 if end == 0 else -2]
        ci = P.add(c, rings[end][1], k=(ks[end] if ks else None))
        for k in range(n):
            q = [ci, ids[end][(k + 1) % n], ids[end][k]] if end == 0 else [ci, ids[end][k], ids[end][(k + 1) % n]]
            P.face(q, tag_fn(-1 if end == 0 else len(ids), k, n), (c - other) if hint else None)
    return ids

def ring_axis(center, axis, r, n, rx=None, up=Vector((0, 0, 1))):
    axis = Vector(axis).normalized(); side = axis.cross(up)
    if side.length < 1e-4: side = axis.cross(Vector((0, 1, 0)))
    side.normalize(); fwd = side.cross(axis).normalized(); rx = rx or r
    return [tuple(Vector(center) + side * (rx * math.cos(2 * math.pi * k / n)) + fwd * (r * math.sin(2 * math.pi * k / n))) for k in range(n)]

def catmull(pts, m):
    """m points evenly spread (in index) along a Catmull-Rom curve through pts (tuples or Vectors)."""
    V = [Vector(p) for p in pts]; n = len(V); out = []
    for i in range(m):
        u = i / (m - 1) * (n - 1); j = min(n - 2, int(u)); t = u - j
        p0, p1, p2, p3 = V[max(0, j - 1)], V[j], V[j + 1], V[min(n - 1, j + 2)]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t))
    return out

def tube(P, pts, r0, r1, n, w, tag, m=None, ridge=0.0, cap=True):
    """A smooth, tapering, ridged tube along a curve (horns, antler tines, tusks)."""
    C_ = catmull(pts, m) if m and len(pts) > 2 else [Vector(p) for p in pts]
    rings, ks = [], []
    for i, c in enumerate(C_):
        nxt = C_[min(i + 1, len(C_) - 1)]; prv = C_[max(i - 1, 0)]; k = i / max(1, len(C_) - 1)
        r = (r0 + (r1 - r0) * k) * (1 + (ridge if i % 2 else -ridge))
        rings.append((ring_axis(c, nxt - prv, r, n), w if isinstance(w, dict) else w(i))); ks.append(k)
    loft(P, rings, lambda r, k, nn: tag, cap0=False, cap1=cap, ks=ks, hint=True)

def spike(P, base, tip, r, n, w, tag, nr=None, flat=1.0, tip_w=None):
    """An open cone: claws, teeth, quills and tufts of fur."""
    base, tip = Vector(base), Vector(tip); ax = tip - base
    ids = [P.add(p, w, nr, 0.0) for p in ring_axis(base, ax, r * flat, n, rx=r)]; ti = P.add(tip, tip_w or w, nr, 1.0)
    for k in range(n):
        a, b = ids[k], ids[(k + 1) % n]
        P.face([a, b, ti], tag, (P.v[a] + P.v[b]) / 2 - base)

SPINE = [('hips', 0.45, 0.12), ('spine', 0.12, -0.22), ('chest', -0.22, -0.52), ('neck', -0.52, -0.70), ('head', -0.70, -1.3)]
def spine_w(y):
    centers = [(n, (a + b) / 2) for n, a, b in SPINE]
    if y >= centers[0][1]: return {'hips': 1.0}
    if y <= centers[-1][1]: return {'head': 1.0}
    for i in range(len(centers) - 1):
        (n0, c0), (n1, c1) = centers[i], centers[i + 1]
        if c1 <= y <= c0:
            t = (c0 - y) / (c0 - c1)
            if n1 == 'head': t = 0.0 if y > -0.71 else 1.0
            return {n0: 1 - t, n1: t} if 0 < t < 1 else {n1 if t >= 1 else n0: 1.0}
    return {'chest': 1.0}

g = lambda y, c, s: math.exp(-((y - c) / s) ** 2)
BODY = [
    (0.62, 0.84, 0.72, 0.075), (0.56, 0.91, 0.64, 0.14), (0.42, 0.95, 0.59, 0.178),
    (0.24, 0.935, 0.645, 0.165), (0.08, 0.925, 0.655, 0.158), (-0.08, 0.945, 0.585, 0.175),
    (-0.24, 0.98, 0.525, 0.195), (-0.38, 1.03, 0.515, 0.202), (-0.50, 1.08, 0.585, 0.19),
    (-0.60, 1.12, 0.67, 0.175), (-0.68, 1.16, 0.79, 0.158), (-0.74, 1.20, 0.88, 0.152),
    (-0.81, 1.225, 0.91, 0.16), (-0.88, 1.19, 0.925, 0.14), (-0.95, 1.13, 0.955, 0.092),
]
# how much extra muscle each way of life carries: shoulders, chest depth, haunches, waist pinch, neck
BULK = dict(canid=(0.20, 0.065, 0.14, 0.10, 0.14), bear=(0.14, 0.035, 0.12, 0.02, 0.12), cat=(0.19, 0.05, 0.16, 0.12, 0.12),
            boar=(0.14, 0.03, 0.08, 0.02, 0.10), deer=(0.13, 0.05, 0.14, 0.08, 0.10), rodent=(0.08, 0.02, 0.14, 0.02, 0.08),
            gator=(0.08, 0.01, 0.06, 0.02, 0.06))[STYLE]
def body_profile():
    out = []
    sh, ch, ha, waist, nk = BULK
    for y, t, b, hw in BODY:
        if y > -0.62:
            t += HUMP * g(y, -0.40, 0.17) + RUMP * g(y, 0.38, 0.14) + ch * 0.45 * g(y, -0.40, 0.13)
            b -= BELLY * g(y, 0.0, 0.28) + ch * g(y, -0.36, 0.17)
            b += TUCK * g(y, 0.30, 0.16) + waist * 0.3 * g(y, 0.12, 0.15)
            hw *= 1 + BELLY * 1.2 * g(y, 0.0, 0.3) + sh * g(y, -0.38, 0.17) + ha * g(y, 0.38, 0.14) - waist * g(y, 0.08, 0.13)
        if -0.76 < y <= -0.5:
            hw *= 1 + nk * g(y, -0.62, 0.13); b -= nk * 0.3 * g(y, -0.6, 0.12)
        if TAIL['prof'] == 'flat' and y > 0.2:   # reptiles: the hips run straight into a thick tail
            tr = PROF[0][1] * TAIL['r']; k = min(1.0, (y - 0.2) / 0.3)
            hw = max(hw, hw + (tr * 1.05 - hw) * k); mid = (t + b) / 2
            t = max(t, mid + tr * 0.62 * k); b = min(b, mid - tr * 0.62 * k)
        out.append((y, t, b, hw))
    return out
BODYP = body_profile()
def prof_at(y):
    y = max(BODYP[-1][0], min(BODYP[0][0], y))
    for i in range(len(BODYP) - 1):
        a, b = BODYP[i], BODYP[i + 1]
        if b[0] <= y <= a[0]:
            f = (a[0] - y) / (a[0] - b[0]); return tuple(a[j] + (b[j] - a[j]) * f for j in (1, 2, 3))
    return BODYP[-1][1:]
def top_at(y):
    t, b, hw = prof_at(y); return t, hw

SMOOTH_HIDE = NAME in ('gator', 'hellbender', 'bloattoad', 'gumberoo', 'hornedtoad', 'gila', 'snapper', 'armadillo', 'squonk', 'hodag')
FUR = 0.0 if SMOOTH_HIDE else 0.45 if (FEET == 'hoof' and STYLE == 'deer') else 1.0
PREDATOR = STYLE in ('canid', 'bear', 'cat', 'gator') or NAME in ('rat', 'coon', 'badger', 'opossum', 'skunk')

def surf(y, a, grow=0.0):
    """A point on the body and its outward direction, at depth y and angle a from the top."""
    t, b, hw = prof_at(y); mid, hh = (t + b) / 2, (t - b) / 2
    s, c = math.sin(a), math.cos(a)
    sx = math.copysign(abs(s) ** 0.86, s); cz = math.copysign(abs(c) ** 0.92, c)
    sh, ha = g(y, -0.40, 0.11), g(y, 0.37, 0.11)
    side = max(0.0, abs(s) - 0.55) / 0.45
    bulge = 1 + side * (0.09 * sh + 0.08 * ha) * (1.0 if not SMOOTH_HIDE else 0.4) + grow
    if y < -0.70:   # the face: a heavy brow and wide cheekbones
        aa = abs(math.atan2(s, c))
        bulge += 0.12 * g(y, -0.875, 0.035) * math.exp(-((aa - 0.8) / 0.42) ** 2) + 0.11 * g(y, -0.81, 0.06) * math.exp(-((aa - 1.95) / 0.5) ** 2)
    p = Vector((hw * sx * bulge, y, mid + hh * cz * (1 + (bulge - 1) * 0.6)))
    n = Vector((s / max(hw, 0.03), 0, c / max(hh, 0.03))).normalized()
    return p, n

def body_ys(m):
    base = [p[0] for p in BODY]
    if m >= 18:   # every profile station, plus the face's brow and the shoulders
        ys = sorted(set(base + [-0.31, -0.44, 0.33, -0.845])); ys.reverse(); return ys
    idx = [0, 1, 2, 4, 6, 7, 9, 11, 12, 13, 14] if m >= 10 else [0, 2, 5, 7, 9, 11, 13, 14]
    return [base[i] for i in idx]

def build(lod, q):
    P = Part()
    NB, NL, NT, NR = q
    NS = {0: NB, 1: 8, 2: 6}[lod]
    ys = body_ys(NR if lod == 0 else 8)
    rings = []
    for r, y in enumerate(ys):
        pts = []
        for k in range(NS):
            a = 2 * math.pi * k / NS
            ragged = 0.0
            if lod == 0 and FUR >= 1 and -0.72 < y < -0.2 and (r + k) % 2 == 0: ragged = 0.055 * (0.6 + 0.4 * g(y, -0.55, 0.12))
            pts.append(tuple(surf(y, a, ragged)[0]))
        rings.append((pts, spine_w(y)))
    loft(P, rings, lambda r, k, n: 'body', cap0=True, cap1=False)
    bodyf = len(P.f)
    bvh = BVHTree.FromPolygons([tuple(v) for v in P.v], P.f[:bodyf])
    def onface(origin, n, lift=0.004):
        """Where a ray from outside (origin + n) meets the head."""
        n = Vector(n).normalized(); hit = bvh.ray_cast(Vector(origin) + n * 0.6, -n)
        return (hit[0] if hit[0] else Vector(origin)) + n * lift
    hw_ = {'head': 1.0}
    # muzzle: a squared-off snout off the front of the skull
    last = rings[-1][0]
    mz = [(-1.00, 1.11, 0.968, 0.076), (-1.055, 1.092, 0.97, 0.068), (-1.10, 1.078, 0.975, 0.056), (-1.125, 1.055, 0.99, 0.034)]
    if lod == 1: mz = [mz[0], mz[2], mz[3]]
    if lod == 2: mz = [mz[1], mz[3]]
    def sq(y, t, b, hw, n, e=0.72):
        mid, hh = (t + b) / 2, (t - b) / 2
        return [(hw * math.copysign(abs(math.sin(2 * math.pi * k / n)) ** e, math.sin(2 * math.pi * k / n)), y,
                 mid + hh * math.copysign(abs(math.cos(2 * math.pi * k / n)) ** e, math.cos(2 * math.pi * k / n))) for k in range(n)]
    loft(P, [(last, hw_)] + [(sq(y, t, b, hw, NS), hw_) for y, t, b, hw in mz], lambda r, k, n: 'muzzle', cap0=False, cap1=True)
    # the lower jaw, with a dark red mouth on top of it
    jw = [(-0.84, 0.985, 0.90, 0.092), (-0.93, 0.982, 0.915, 0.068), (-1.01, 0.982, 0.93, 0.054), (-1.07, 0.984, 0.945, 0.045), (-1.10, 0.982, 0.962, 0.024)]
    if lod == 1: jw = [jw[0], jw[2], jw[4]]
    if lod == 2: jw = [jw[0], jw[3]]
    nj = 8 if lod == 0 else 4 if lod == 2 else 6
    loft(P, [(sq(y, t, b, hw, nj, 0.8), {'jaw': 1.0}) for y, t, b, hw in jw],
         lambda r, k, n: 'mouth' if 0 <= r < len(jw) and (k == 0 or k == n - 1) else 'jaw')
    # nose leather: a broad wedge on the end of the muzzle
    if lod < 2 and 'skull' not in PATTERN:
        wide = 1.35 if FEET == 'hoof' else 1.0
        nr_ = [(-1.10, 1.088, 1.035, 0.036 * wide), (-1.132, 1.078, 1.028, 0.032 * wide), (-1.145, 1.062, 1.035, 0.014 * wide)]
        loft(P, [(sq(y, t, b, hw, 6, 0.8), hw_) for y, t, b, hw in nr_], lambda r, k, n: 'nose', cap0=False, cap1=True, hint=True)
    # fangs and a row of teeth, upper and lower (the lower ones show when it bites)
    if lod == 0 and (PREDATOR or 'tusks' in EXTRAS) and STYLE != 'gator':
        for sx in (1, -1):
            spike(P, (sx * 0.048, -1.072, 0.99), (sx * 0.056, -1.082, 0.925), 0.015, 3, hw_, 'teeth')
            spike(P, (sx * 0.036, -1.085, 0.966), (sx * 0.040, -1.092, 1.012), 0.011, 3, {'jaw': 1.0}, 'teeth')
            for y in (-0.995, -1.035):
                spike(P, (sx * 0.056, y, 0.982), (sx * 0.061, y, 0.952), 0.011, 3, hw_, 'teeth')
    for sx in (1, -1):
        ears(P, lod, sx)
        if lod < 2: eye(P, lod, sx, onface)
    tail(P, lod, NT)
    legs(P, lod, NL)
    extras(P, lod)
    return P

def eye(P, lod, sx, onface):
    hw_ = {'head': 1.0}
    if STYLE == 'gator': c0 = Vector((sx * 0.072, -0.875, 1.12)); n = Vector((sx * 0.55, -0.45, 0.70)).normalized()
    else: c0 = Vector((sx * 0.070, -0.905, 1.098)); n = Vector((sx * 0.56, -0.81, 0.17)).normalized()
    c = onface(c0, n, 0.006)
    u = Vector((0, 0, 1)).cross(n).normalized(); vv = n.cross(u).normalized()
    if vv.z < 0: vv = -vv
    if u.x * sx < 0: u = -u   # +u points to the outer corner
    big = 1.25 if STYLE == 'rodent' else 1.12 if STYLE == 'gator' else 1.0
    W_, H_ = 0.034 * big, 0.022 * big
    def poly(m, a, b, out, dome, tag, tilt=0.25):
        ids = [P.add(c + n * out + u * (a * math.cos(2 * math.pi * k / m)) + vv * (b * math.sin(2 * math.pi * k / m) + tilt * a * math.cos(2 * math.pi * k / m)), hw_, n) for k in range(m)]
        ci = P.add(c + n * (out + dome), hw_, n)
        for k in range(m): P.face([ids[k], ids[(k + 1) % m], ci], tag, n)
    if lod == 1: poly(4, W_ * 0.9, H_, 0.004, 0.006, 'eye'); return
    poly(8, W_ * 1.28, H_ * 1.35, -0.002, 0.003, 'socket')
    poly(6, W_, H_, 0.006, 0.008, 'eye')
    pa, pb = (0.0055, H_ * 0.85) if STYLE in ('cat', 'gator') else (W_ * 0.5, H_ * 0.32) if STYLE in ('deer',) else (W_ * 0.34, H_ * 0.55)
    poly(4, pa, pb, 0.0155, 0.001, 'pupil', 0.0)
    gl = c + n * 0.019 - u * (W_ * 0.30) + vv * (H_ * 0.36)
    ids = [P.add(gl + u * 0.007, hw_, n), P.add(gl + vv * 0.007, hw_, n), P.add(gl - u * 0.005 - vv * 0.003, hw_, n)]
    P.face(ids, 'glint', n)
    # the brow: a heavy lid, low on the inner corner so the beast glowers
    low = 0.0 if STYLE in ('deer', 'rodent') else 0.012
    pts = [c + u * (-W_ * 1.35) + vv * (H_ * 1.05 - low) + n * 0.004, c + vv * (H_ * 1.45) + n * 0.016, c + u * (W_ * 1.4) + vv * (H_ * 1.35 + low * 0.6) - n * 0.006]
    tube(P, pts, 0.011, 0.008, 4, hw_, 'brow')

def ears(P, lod, sx):
    hw_ = {'head': 1.0}; e = EARS
    if e['kind'] == 'none': return
    tri = e['kind'] == 'tri'
    if tri:
        bc = Vector((sx * 0.092, -0.772, 1.165))
        tip = bc + Vector((sx * 0.02 * e['out'] + sx * 0.032 * (e['out'] - 1), 0.012 * e['back'] + 0.03 * (e['back'] - 1), 0.135 * e['h']))
        wdt = 0.058 * e['w']; dep = 0.03 * e['w']
        prof = [(0.0, 1.0), (0.42, 0.86), (0.76, 0.52), (1.0, 0.04)]
    else:
        bc = Vector((sx * 0.102, -0.775, 1.165))
        up = Vector((sx * 0.35 * e.get('out', 1.0), 0.12, 1.0)).normalized()
        tip = bc + up * 0.095 * e['h']
        wdt = 0.05 * e['w']; dep = 0.026 * e['w']
        prof = [(0.0, 0.9), (0.45, 1.05), (0.82, 0.82), (1.0, 0.40)]
    n = 7 if lod == 0 else 4
    if lod > 0: prof = [prof[0], prof[2 if not tri else 1], prof[3]]
    face = Vector((sx * 0.35, -1.0, 0.0)).normalized()   # the ear opens forward and a little out
    side = Vector((-face.y, face.x, 0)).normalized()
    ids = []
    for t, k_ in prof:
        cen = bc.lerp(tip, t)
        ring = []
        for k in range(n):
            a = 2 * math.pi * k / n + math.pi / 2   # k = 0 is the front, the cupped part
            ca, sa = math.cos(a), math.sin(a)
            d = dep * k_ * (-0.35 if (k == 0 and lod == 0 and t < 0.9) else 1.0)
            ring.append(P.add(cen + side * (wdt * k_ * ca) + face * (d * sa), hw_, k=t))
        ids.append(ring)
    for r in range(len(ids) - 1):
        cen = bc.lerp(tip, (prof[r][0] + prof[r + 1][0]) / 2)
        for k in range(n):
            q = [ids[r][k], ids[r][(k + 1) % n], ids[r + 1][(k + 1) % n], ids[r + 1][k]]
            inner = (k == 0 or k == n - 1) and r < len(ids) - (2 if lod == 0 else 1)
            hint = face if inner else sum((P.v[i] for i in q), Vector()) / 4 - cen
            P.face(q, 'ear_in' if inner else ('eartip' if r == len(ids) - 2 else 'ear'), hint)
    top = P.add(tip + (tip - bc).normalized() * 0.008, hw_, k=1.0)
    for k in range(n): P.face([ids[-1][k], ids[-1][(k + 1) % n], top], 'eartip', (tip - bc))
    if lod < 2 and e.get('tuft'):
        spike(P, tip - Vector((0, 0, 0.02)), tip + Vector((sx * 0.012, 0.0, 0.085 * e['h'])), 0.012, 3, hw_, 'tailtip')

def tail(P, lod, NT):
    prof = TAIL['prof']; flat = prof == 'flat'; bushy = prof in ('bushy', 'ringed')
    nseg = {0: 10, 1: 4, 2: 3}[lod]
    if prof == 'ringed' and lod == 0: nseg = 11
    if prof == 'bob': nseg = {0: 5, 1: 3, 2: 3}[lod]
    ss = [PROF[-1][0] * i / (nseg - 1) for i in range(nseg)]
    def tw(s):
        if s < 0.04: return {'hips': 0.5, 'tail1': 0.5}
        x = s * 3 - 0.5
        if x <= 0: return {'tail1': 1.0}
        if x >= 2: return {'tail3': 1.0}
        i = int(x); f = x - i
        return {('tail1', 'tail2', 'tail3')[i]: 1 - f, ('tail1', 'tail2', 'tail3')[i + 1]: f}
    nt = {0: NT, 1: 4, 2: 4}[lod]
    if prof == 'thin' and lod: nt = 3
    trs, ks = [], []
    for i, s in enumerate(ss):
        c = tail_at(s); r = tail_r(s) * TAIL['r']
        r *= 1.12 if prof == 'bushy' else 1.2 if prof in ('thin', 'tuft') else 1.0
        c = clamp_tail(c, r * (0.6 if flat else 1.0))
        ax = tail_at(min(1, s + 0.05)) - tail_at(max(0, s - 0.05))
        if prof == 'paddle': ring = ring_axis(c, ax, r * (0.8 if s < 0.25 else 0.22), nt, rx=r * (1.0 if s < 0.25 else 1.9))
        else: ring = ring_axis(c, ax, r * (0.6 if flat else 1.0), nt, rx=r * (1.0 if flat else 0.88))
        if bushy and FUR >= 1 and lod == 0 and 0 < i < nseg - 1:
            cv = Vector(c); ring = [tuple(cv + (Vector(p) - cv) * (1.22 if (i + k) % 2 == 0 else 0.9)) for k, p in enumerate(ring)]
        trs.append((ring, tw(s))); ks.append(s)
    def ttag(r, k, n):
        if prof == 'ringed': return 'tailtip' if r >= len(trs) - 3 or (r // (2 if lod == 0 else 1)) % 2 == 1 else 'tail'
        if prof == 'tuft': return 'tailtip' if r >= len(trs) - 4 else 'tail'
        if prof == 'paddle': return 'tailtip' if r >= 2 else 'tail'
        return 'tailtip' if r >= len(trs) - (3 if lod == 0 else 2) else 'tail'
    loft(P, trs, ttag, cap0=True, cap1=True, ks=ks)

def legs(P, lod, NL):
    lw = LEGW / LEGY
    pred = STYLE in ('canid', 'bear', 'cat')
    fk = [1.35, 1.45, 1.22, 1.20, 1.15, 1.22]; hk_ = [1.22, 1.36, 1.24, 1.14, 1.10, 1.08, 1.15]
    if STYLE == 'deer': fk = [1.3, 1.38, 1.14, 1.0, 1.08, 1.12]; hk_ = [1.18, 1.34, 1.18, 1.04, 1.04, 0.98, 1.08]
    if STYLE == 'gator': fk = [1.15, 1.25, 1.2, 1.15, 1.15, 1.15]; hk_ = [1.1, 1.2, 1.2, 1.15, 1.1, 1.1, 1.1]
    for s, sx in (('L', 1), ('R', -1)):
        x = LX * sx
        fl = [((x * 0.955, -0.47, 0.84), 0.075, 0.10, {'chest': 1}),
              ((x, -0.44, 0.66), 0.068, 0.085, {'upperarm.' + s: 1}),
              ((x, -0.41, 0.52), 0.05, 0.06, {'upperarm.' + s: 0.5, 'forearm.' + s: 0.5}),
              ((x * 0.98, -0.42, 0.34), 0.042, 0.05, {'forearm.' + s: 1}),
              ((x * 0.955, -0.43, 0.16), 0.03, 0.034, {'forearm.' + s: 0.5, 'fpaw.' + s: 0.5}),
              ((x * 0.955, -0.455, 0.07), 0.034, 0.04, {'fpaw.' + s: 1})]
        hl = [((x * 1.045, 0.44, 0.86), 0.085, 0.13, {'hips': 1}),
              ((x * 1.135, hk(0.38), 0.66), 0.08, 0.11, {'thigh.' + s: 1}),
              ((x * 1.09, hk(0.31), 0.50), 0.055, 0.07, {'thigh.' + s: 0.5, 'shin.' + s: 0.5}),
              ((x * 1.07, hk(0.41), 0.37), 0.042, 0.055, {'shin.' + s: 1}),
              ((x * 1.045, hk(0.50), 0.25), 0.03, 0.04, {'shin.' + s: 0.5, 'foot.' + s: 0.5}),
              ((x * 1.02, hk(0.48), 0.12), 0.028, 0.032, {'foot.' + s: 1}),
              ((x, hk(0.465), 0.06), 0.033, 0.04, {'foot.' + s: 0.5, 'hpaw.' + s: 0.5})]
        fl = [(c, rx * fk[i], ry * fk[i], w) for i, (c, rx, ry, w) in enumerate(fl)]
        hl = [(c, rx * hk_[i], ry * hk_[i], w) for i, (c, rx, ry, w) in enumerate(hl)]
        if lod == 2: fl = [fl[0], fl[2], fl[4], fl[5]]; hl = [hl[0], hl[2], hl[4], hl[6]]
        for front, leg, pawb in ((True, fl, 'fpaw.' + s), (False, hl, 'hpaw.' + s)):
            if lod == 0:   # muscle bellies between the joints of the upper leg
                full = []
                for i, st in enumerate(leg):
                    full.append(st)
                    if i in ((0, 1, 2) if front else (0, 1, 2)):
                        c0, rx0, ry0, w0 = st; c1, rx1, ry1, w1 = leg[i + 1]
                        w = {}
                        for d in (w0, w1):
                            for b, val in d.items(): w[b] = w.get(b, 0) + val * 0.5
                        k_ = (1.12, 1.16, 1.08)[i]
                        full.append((tuple((c0[j] + c1[j]) / 2 for j in range(3)), (rx0 + rx1) / 2 * k_, (ry0 + ry1) / 2 * k_, w))
                leg = full
            lr = []
            NLs = {0: NL, 1: 4, 2: 3}[lod]
            for i, (c, rx, ry, w) in enumerate(leg):
                nxt = leg[min(i + 1, len(leg) - 1)][0]; prv = leg[max(i - 1, 0)][0]
                k = 1.0 + (SHANK - 1.0) * min(1.0, max(0.0, (0.55 - c[2]) / 0.3))   # thicker shanks for heavy animals
                lr.append((ring_axis(c, Vector(prv) - Vector(nxt), ry * lw * k, NLs, rx=rx * k, up=Vector((1, 0, 0))), w))
            loft(P, lr, lambda r, k, n: 'leg', cap0=True, cap1=False)
            paw(P, lod, leg[-1][0], {pawb: 1.0}, leg[-1][1], front, s)

def paw(P, lod, end, pw, ankle_r, front, s):
    px, py = end[0], end[1]
    k = 1.0 + (SHANK - 1.0) * 0.8
    def oval(z, a, fwd, back, n):
        return [(px + a * math.sin(2 * math.pi * i / n), py - (fwd if math.cos(2 * math.pi * i / n) > 0 else back) * math.cos(2 * math.pi * i / n), z) for i in range(n)]
    if FEET == 'hoof':
        a = 0.041 * max(1.0, k * 0.85)
        if lod == 0:
            for half in (1, -1):   # cloven: two claws of horn with a seam between
                cx = px + half * a * 0.52
                def h_(z, w, f, b): return [(cx - w, py + b, z), (cx + w, py + b, z), (cx + w * 0.9, py - f * 0.6, z), (cx + w * 0.3 * half, py - f, z), (cx - w * 0.9, py - f * 0.6, z)]
                loft(P, [(h_(0.0, a * 0.56, 0.082, 0.028), pw), (h_(0.052, a * 0.46, 0.048, 0.028), pw)], lambda r, k_, n: 'hoof', cap0=True, cap1=True)
        else:
            loft(P, [(oval(0.0, a, 0.075, 0.025, 4), pw), (oval(0.055, a * 0.8, 0.045, 0.025, 4), pw)], lambda r, k_, n: 'hoof')
        if lod == 0:   # the fetlock
            loft(P, [(oval(0.05, a * 0.98, 0.045, 0.038, 6), pw), (oval(0.10, ankle_r * 1.05, ankle_r * 1.2, ankle_r * 1.2, 6), pw)], lambda r, k_, n: 'fetlock', cap0=False, cap1=False, hint=True)
        return
    big = {'bear': 1.22, 'cat': 1.18, 'canid': 1.12, 'gator': 1.25, 'rodent': 1.05, 'boar': 1.0, 'deer': 1.0}[STYLE]
    wd = (0.054 if FEET == 'claw' else 0.050) * big * max(1.0, k * 0.8)
    ln = (0.085 if FEET == 'claw' else 0.076) * big
    n = 8 if lod == 0 else 4
    rg = [(oval(0.0, wd * 0.95, ln * 0.82, 0.04, n), pw), (oval(0.036, wd, ln * 0.85, 0.045, n), pw), (oval(0.085, max(wd * 0.6, ankle_r * 0.9), ln * 0.3, 0.038, n), pw)]
    if lod: rg = [rg[0], rg[2]]
    loft(P, rg, lambda r, k_, n_: 'paw', cap0=True, cap1=True)
    if lod == 0:
        toes = (-0.66, 0.0, 0.66)
        for i, t in enumerate(toes):
            bx = px + t * wd * 0.95; by = py - ln * (0.80 + (0.14 if t == 0 else 0))
            tw_ = wd * 0.38
            tip = Vector((bx, by - tw_ * 1.25, 0.0))
            base = [P.add((bx - tw_, by + 0.01, 0.0), pw), P.add((bx, by + 0.012, 0.052), pw), P.add((bx + tw_, by + 0.01, 0.0), pw)]
            top = P.add((bx, by - tw_ * 0.75, 0.034), pw); tp = P.add(tip, pw)
            cen = Vector((bx, by, 0.018))
            for f in ([base[0], base[1], top], [base[1], base[2], top], [base[0], top, tp], [top, base[2], tp]):
                P.face(f, 'toe', sum((P.v[j] for j in f), Vector()) / 3 - cen)
            if PREDATOR or FEET == 'claw':
                cl = 0.052 if (FEET == 'claw' or STYLE == 'bear') else 0.03
                b0 = Vector((bx, by - tw_ * 0.95, 0.022))
                spike(P, b0, b0 + Vector((0, -cl, -0.018)), 0.010, 3, pw, 'claw')
    elif lod == 1 and FEET == 'claw':
        for cx in (-0.6, 0.6):
            b0 = Vector((px + cx * wd * 0.8, py - ln * 0.8, 0.02)); spike(P, b0, b0 + Vector((0, -0.045, -0.015)), 0.012, 3, pw, 'claw')

def extras(P, lod):
    hw_ = {'head': 1.0}; n = 6 if lod == 0 else 4 if lod == 1 else 3
    V = Vector
    def M(k): return k if lod == 0 else None
    for sx in (1, -1):
        if 'antlers' in EXTRAS:
            k = ANTK
            beam = [V((sx * 0.05, -0.77, 1.185)), V((sx * 0.13, -0.71, 1.32)), V((sx * 0.22, -0.73, 1.44)), V((sx * 0.265, -0.84, 1.53)), V((sx * 0.22, -0.98, 1.565))]
            b0 = beam[0]; beam = [b0 + (p - b0) * k for p in beam]
            tube(P, beam if lod < 2 else [beam[0], beam[2], beam[4]], 0.030, 0.008, 5 if lod == 0 else 3, hw_, 'antler', m=M(8), ridge=0.05)
            if lod < 2:
                for i, d, r in ((0, V((sx * 0.02, -0.11, 0.07)), 0.016), (1, V((sx * 0.0, -0.06, 0.135)), 0.017), (2, V((sx * 0.012, -0.015, 0.18)), 0.016), (3, V((sx * -0.012, 0.0, 0.16)), 0.014)):
                    if i == 0 and lod: continue
                    b = beam[i] if i else beam[0].lerp(beam[1], 0.4)
                    if lod == 0: tube(P, [b, b + V((d.x, d.y * 1.1, d.z * 0.45)) * k, b + d * k], r * min(1.2, k), 0.003, 4, hw_, 'antler', m=4)
                    else: spike(P, b, b + d * k, r, 3, hw_, 'antler')
        if 'palms' in EXTRAS:
            b0 = V((sx * 0.06, -0.77, 1.19)); b1 = V((sx * 0.20, -0.76, 1.245))
            tube(P, [b0, b1], 0.038, 0.034, n, hw_, 'antler', cap=False)
            pr = [b1, b1 + V((sx * 0.14, 0.02, 0.10)), b1 + V((sx * 0.27, 0.0, 0.23))]
            rings = []
            for i, c in enumerate(pr):
                wdt = (0.055, 0.14, 0.17)[i]
                rings.append(([tuple(c + V((0, -wdt, 0.0))), tuple(c + V((-sx * 0.012, 0, 0.022))), tuple(c + V((0, wdt * 0.65, 0.0))), tuple(c + V((sx * 0.012, 0, -0.022)))], hw_))
            loft(P, rings, lambda r, k, nn: 'antler', cap0=False, cap1=True, ks=[0.1, 0.4, 0.6], hint=True)
            if lod < 2:
                tip0 = pr[2]
                for j in range(6 if lod == 0 else 3):
                    yy = -0.16 + j * (0.056 if lod == 0 else 0.12)
                    b = tip0 + V((sx * -0.03 * abs(yy) * 8, yy, -0.01))
                    spike(P, b, b + V((sx * 0.07, yy * 0.35, 0.13)), 0.022, 4 if lod == 0 else 3, hw_, 'antler')
        if 'bisonhorns' in EXTRAS:
            tube(P, [V((sx * 0.11, -0.80, 1.155)), V((sx * 0.21, -0.81, 1.165)), V((sx * 0.28, -0.83, 1.25)), V((sx * 0.25, -0.875, 1.345))], 0.048, 0.005, n, hw_, 'horn', m=M(8), ridge=0.05)
        if 'hodaghorns' in EXTRAS:
            tube(P, [V((sx * 0.07, -0.83, 1.18)), V((sx * 0.14, -0.89, 1.31)), V((sx * 0.155, -1.00, 1.40)), V((sx * 0.10, -1.11, 1.41))], 0.052, 0.005, n, hw_, 'horn', m=M(8), ridge=0.07)
        if 'prongs' in EXTRAS:
            b0 = V((sx * 0.06, -0.79, 1.18))
            tube(P, [b0, b0 + V((sx * 0.012, 0.0, 0.11)), b0 + V((sx * 0.0, 0.035, 0.22)), b0 + V((-sx * 0.035, 0.07, 0.255))], 0.032, 0.005, n, hw_, 'horn', m=M(7), ridge=0.04)
            spike(P, b0 + V((sx * 0.01, -0.005, 0.105)), b0 + V((sx * 0.012, -0.075, 0.145)), 0.018, 4 if lod == 0 else 3, hw_, 'horn')
        if 'curlhorns' in EXTRAS:
            pts = []
            for k in range(8 if lod < 2 else 4):
                a = k / (7 if lod < 2 else 3) * math.pi * 1.55
                pts.append(V((sx * (0.07 + 0.11 * a / 4.9), -0.79 + 0.115 * math.sin(a) + 0.02, 1.2 + 0.115 * math.cos(a) - 0.085 + 0.085 * (1 - a / 4.9))))
            tube(P, pts, 0.064, 0.012, n, hw_, 'horn', m=M(15), ridge=0.09)
        if 'longhorns' in EXTRAS:
            b0 = V((sx * 0.07, -0.80, 1.17))
            tube(P, [b0, b0 + V((sx * 0.19, 0.025, -0.005)), b0 + V((sx * 0.40, 0.035, 0.025)), b0 + V((sx * 0.57, 0.0, 0.125)), b0 + V((sx * 0.62, -0.045, 0.24))], 0.046, 0.005, n, hw_, 'horn', m=M(10), ridge=0.02)
        if 'crown' in EXTRAS and lod < 2:
            for a in (-0.5, 0.0, 0.5, 1.0):
                c = V((sx * (0.06 + 0.035 * a), -0.76 + 0.03 * a, 1.14)); spike(P, c, c + V((sx * 0.045, 0.085, 0.075)), 0.024, 4, hw_, 'horn')
        if 'tusks' in EXTRAS:
            tube(P, [V((sx * 0.055, -1.01, 0.97)), V((sx * 0.092, -1.025, 1.00)), V((sx * 0.108, -1.01, 1.06)), V((sx * 0.10, -0.975, 1.10))], 0.022, 0.003, 5 if lod == 0 else 3, hw_, 'tusk', m=M(6))
        if 'ruff' in EXTRAS and lod < 2:
            for dz, dy in ((0.02, 0.0), (-0.03, 0.01), (-0.075, 0.03)):
                c = V((sx * 0.12, -0.84 + dy, 1.02 + dz)); spike(P, c, c + V((sx * 0.105, 0.04, -0.045)), 0.034, 3, hw_, 'cheek', flat=0.5)
        if 'whiskers' in EXTRAS and lod == 0:
            for i in range(3):
                c = V((sx * 0.055, -1.075 + i * 0.012, 1.02 - i * 0.012)); spike(P, c, c + V((sx * 0.12, -0.01 + i * 0.02, 0.012 - i * 0.02)), 0.004, 3, hw_, 'whisker')
        if 'teeth' in EXTRAS and lod < 2:
            c = V((sx * 0.015, -1.115, 0.985)); spike(P, c, c + V((0, -0.006, -0.065)), 0.018, 4, hw_, 'tusk', flat=0.5)
    if 'beard' in EXTRAS:
        for dx, L_ in ((0.0, 0.20), (0.045, 0.13), (-0.045, 0.13)) if lod < 2 else ((0.0, 0.17),):
            c = V((dx, -0.81, 0.935)); spike(P, c, c + V((dx * 0.3, 0.05, -L_)), 0.04, 4 if lod == 0 else 3, hw_, 'beard', flat=0.6)
    if 'crest' in EXTRAS or 'spines' in EXTRAS or 'mane' in EXTRAS:
        big = 'spines' in EXTRAS; mane = 'mane' in EXTRAS
        m = 17 if lod == 0 else 6 if lod == 1 else 4
        for i in range(m):
            y = -0.74 + i * 1.2 / (m - 1)
            if mane and y > -0.12: continue
            top, hw = top_at(y)
            if big:
                h = 0.14 * (1.0 - 0.5 * max(0, y) / 0.6) * (1.0 if i % 2 == 0 else 0.72)
                spike(P, (0, y, top - 0.015), (0, y + 0.085, top + h), 0.038, 4 if lod == 0 else 3, spine_w(y), 'spine', flat=1.6)
            elif mane:
                for j, dx in enumerate((0.0, 0.05, -0.05) if lod == 0 else (0.0,)):
                    if NAME == 'mustang':
                        hang = -0.30 if j == 1 else -0.22 if j == 2 else 0.07
                        base = V((dx * 0.4, y, top - 0.008))
                        tip = V((-0.19 - 0.03 * (i % 3), y + 0.07, top - 0.17 - 0.04 * (i % 2))) if j else V((-0.085, y + 0.16, top - 0.005))
                        if y > -0.2: continue
                        spike(P, base, tip, 0.03, 3, spine_w(y), 'mane', nr=(0, 0, 1), flat=2.6)
                    else:
                        base = V((dx * 1.5, y, top - 0.052 - abs(dx) * 0.4))
                        spike(P, base, base + V((dx * 1.3, 0.145, 0.022 if j == 0 else -0.006)), 0.075, 3, spine_w(y), 'mane', nr=(dx * 6, 0, 1), flat=0.8)
            else:
                h = 0.095 * (1.0 - 0.5 * max(0, y) / 0.6) * (1.0 if i % 2 == 0 else 0.7)
                spike(P, (0, y, top - 0.015), (0, y + 0.075, top + h), 0.026, 3, spine_w(y), 'crest', nr=(0, 0, 1), flat=1.5)
        if mane and lod == 0:
            if NAME == 'mustang':
                for dx in (-0.05, 0.0, 0.045):   # the forelock
                    c = V((dx, -0.80, 1.215)); spike(P, c, c + V((dx * 1.2, -0.13, -0.03 - abs(dx) * 0.4)), 0.035, 3, hw_, 'mane', nr=(0, -1, 0), flat=0.45)
            else:   # shag down the throat, shoulders and forelegs of a bison or a bull elk
                for y, a in ((-0.66, 2.5), (-0.6, 3.14), (-0.52, 2.7), (-0.45, 3.14), (-0.62, 1.7), (-0.46, 1.4), (-0.34, 0.9), (-0.55, 0.8)):
                    for sx in ((1, -1) if abs(a - 3.14) > 0.01 else (1,)):
                        p, nn = surf(y, a * sx, -0.04)
                        spike(P, p, p + nn * 0.028 + V((0, 0.045, -0.11)), 0.07, 3, spine_w(y), 'mane', nr=nn, flat=0.45)
                if NAME == 'bison':
                    for dx, dz in ((0, 0.05), (0.07, 0.02), (-0.07, 0.02), (0.035, 0.0), (-0.035, 0.0)):   # the woolly topknot
                        c = V((dx, -0.80, 1.20)); spike(P, c, c + V((dx * 0.8, -0.06, 0.07 + dz)), 0.045, 3, hw_, 'mane', nr=(0, -0.5, 1))
        if big:
            for s in (0.12, 0.3, 0.48, 0.66):
                c = tail_at(s); r = tail_r(s) * TAIL['r'] * 0.6
                c = clamp_tail(c, r); c = V((c.x, c.y, c.z + r * 0.85))
                w = {'tail1': 1.0} if s < 0.33 else ({'tail2': 1.0} if s < 0.66 else {'tail3': 1.0})
                spike(P, c, c + V((0, 0.07, 0.11 * (1 - s * 0.6))), 0.036, 4 if lod == 0 else 3, w, 'spine', flat=1.5)
    if 'quills' in EXTRAS:
        ys = [-0.58 + i * 0.085 for i in range(14)] if lod == 0 else [-0.55 + i * 0.14 for i in range(9)] if lod == 1 else [-0.5 + i * 0.25 for i in range(5)]
        for j, y in enumerate(ys):
            top, hw = top_at(y)
            angs = ((-1.15, -0.7, -0.25, 0.2, 0.65, 1.1) if j % 2 else (-0.92, -0.47, 0.0, 0.47, 0.92)) if lod == 0 else ((-0.9, -0.45, 0.0, 0.45, 0.9) if lod == 1 else (-0.6, 0.0, 0.6))
            for i, a in enumerate(angs):
                p, nn = surf(y, a, -0.03); d = (nn * 0.8 + V((0, 0.85, 0.15))).normalized()
                L_ = 0.20 * (0.8 + 0.35 * ((i * 7 + j * 3) % 5) / 4)
                spike(P, p, p + d * L_, 0.02, 3, spine_w(y), 'quill')
    if 'ribs' in EXTRAS:
        ys = [-0.46 + i * 0.075 for i in range(7)] if lod < 2 else [-0.42 + i * 0.15 for i in range(4)]
        for y in ys:
            for sx in (1, -1):
                pts = [surf(y + dy, sx * a, 0.05)[0] for a, dy in ((0.35, 0.0), (1.0, 0.012), (1.6, 0.032), (2.2, 0.055))]
                tube(P, pts if lod == 0 else [pts[0], pts[2], pts[3]], 0.019, 0.010, 4 if lod == 0 else 3, spine_w(y), 'bone', cap=False)
        if lod < 2:
            for y in [-0.55 + i * 0.1 for i in range(11)]:
                top, hw = top_at(y); spike(P, (0, y, top - 0.008), (0, y + 0.04, top + 0.065), 0.028, 4 if lod == 0 else 3, spine_w(y), 'bone')
    if 'ram' in EXTRAS:
        rings = []
        for yy, ww, zz in ((-0.79, 0.12, 1.205), (-0.91, 0.16, 1.185), (-1.03, 0.14, 1.125), (-1.14, 0.095, 1.06)):
            rings.append(([(-ww, yy, zz - 0.02), (-ww * 0.55, yy, zz + 0.04), (0, yy, zz + 0.03), (ww * 0.55, yy, zz + 0.04), (ww, yy, zz - 0.02), (0, yy, zz - 0.04)], {'head': 1.0}))
        loft(P, rings, lambda r, k, nn: 'horn', cap0=True, cap1=True, hint=True)
        if lod < 2:
            for sx in (1, -1):
                for yy, ww, zz in ((-0.91, 0.15, 1.18), (-1.04, 0.13, 1.12)):
                    spike(P, (sx * ww * 0.8, yy, zz + 0.01), (sx * ww * 1.25, yy - 0.03, zz + 0.07), 0.028, 4, {'head': 1.0}, 'horn')
    if 'scutes' in EXTRAS and lod < 2:
        for i, y in enumerate([-0.6 + i * 0.095 for i in range(13 if lod == 0 else 7)]):
            if lod: y = -0.6 + i * 0.19
            top, hw = top_at(y)
            for sx in (1, -1):
                p, nn = surf(y, sx * 0.55, -0.03); spike(P, p, p + nn * 0.055 + V((0, 0.045, 0)), 0.032, 4 if lod == 0 else 3, spine_w(y), 'scute', flat=1.5)
        for s in ((0.05, 0.14, 0.23, 0.32, 0.41, 0.5, 0.59, 0.68, 0.77, 0.86) if lod == 0 else (0.1, 0.35, 0.6, 0.8)):
            c = tail_at(s); r = tail_r(s) * TAIL['r'] * 0.6; c = clamp_tail(c, r); c = V((c.x, c.y, c.z + r * 0.9))
            w = {'tail1': 1.0} if s < 0.33 else ({'tail2': 1.0} if s < 0.66 else {'tail3': 1.0})
            for sx in ((1, -1) if s < 0.4 else (0,)):
                cc = c + V((sx * r * 0.55, 0, 0)); spike(P, cc, cc + V((sx * 0.01, 0.045, 0.06)), 0.024, 4 if lod == 0 else 3, w, 'scute', flat=1.5)
    if 'shell' in EXTRAS:   # a carapace of ridged plates: a closed dome with a scalloped rim
        ys = [0.64, 0.56, 0.48, 0.38, 0.28, 0.16, 0.04, -0.08, -0.20, -0.32, -0.42, -0.50, -0.56] if lod == 0 else [0.62, 0.5, 0.36, 0.2, 0.04, -0.12, -0.28, -0.42, -0.54] if lod == 1 else [0.62, 0.36, 0.04, -0.28, -0.54]
        nsh = 11 if lod == 0 else 8 if lod == 1 else 6
        ids = []
        for j, y in enumerate(ys):
            top, hw = top_at(y); f = max(0.0, 1.0 - ((y - 0.04) / 0.62) ** 2); mid = top - 0.11; row = []
            for k in range(nsh):
                a = math.pi * k / (nsh - 1)
                keel = 0.04 if (lod == 0 and k in (2, 5, 8) and j % 2 == 0) else (0.02 if k in (nsh // 2 - 1, nsh // 2) else 0)
                rim = 1.07 if (k in (0, nsh - 1) and j % 2 == 0) else 1.0
                row.append(P.add((math.cos(a) * hw * (1.28 + 0.25 * f) * rim, y, mid + math.sin(a) * (0.09 + 0.14 * f) + keel * math.sin(a)), spine_w(y)))
            ids.append(row)
        for r in range(len(ids) - 1):
            y = (ys[r] + ys[r + 1]) / 2; top, hw = top_at(y); cen = V((0, y, top - 0.14))
            for k in range(nsh - 1):
                q = [ids[r][k], ids[r + 1][k], ids[r + 1][k + 1], ids[r][k + 1]]
                P.face(q, 'shell:%d:%d' % (r // 2 if lod == 0 else r, k), sum((P.v[i] for i in q), V()) / 4 - cen)
            for k0, k1 in ((0, nsh - 1),):   # the underside of the rim, so it reads from below
                P.face([ids[r][k0], ids[r + 1][k0], ids[r + 1][k1], ids[r][k1]], 'belly', V((0, 0, -1)))
    if STYLE == 'gator' and lod < 2:
        for sx in (1, -1):
            for i, y in enumerate((-0.90, -0.94, -0.98, -1.02, -1.06, -1.095) if lod == 0 else (-0.93, -1.04)):
                x = sx * max(0.03, 0.078 - (-y - 0.90) * 0.2)
                spike(P, (x, y, 0.99), (x + sx * 0.012, y, 0.945 - 0.012 * (i % 2)), 0.012, 3, {'head': 1.0}, 'teeth')
                if lod == 0: spike(P, (x * 0.9, y - 0.018, 0.97), (x * 1.05, y - 0.018, 1.012), 0.009, 3, {'jaw': 1.0}, 'teeth')

# ---------------- fur ----------------
def fur_sites():
    """Places for tufts, most telling first: (base, tip offset, width, weights, painting normal)."""
    V = Vector; out = []
    def body(y, a, lift, back, w=0.038, sink=-0.085):
        for sx in ((1,) if abs(a - math.pi) < 0.01 or abs(a) < 0.01 else (1, -1)):
            p, n = surf(y, a * sx, sink)
            out.append((p, n * (lift * 0.62) + V((0, back * 1.05, -0.028 if a > 1.6 else 0.0)), w * 1.55, spine_w(y), n))
    ruffk = 1.25 if NAME in ('wolf', 'gaunt', 'wolverine', 'fox', 'cat', 'bear', 'grizzly', 'bobcat') else 1.0
    for y, a, lift, back in ((-0.62, 2.3, 0.075, 0.09), (-0.57, 1.55, 0.07, 0.10), (-0.66, 3.14, 0.07, 0.07), (-0.53, 2.75, 0.07, 0.08), (-0.70, 1.9, 0.065, 0.08),
                             (-0.46, 3.14, 0.06, 0.08), (-0.66, 0.0, 0.045, 0.10), (-0.58, 0.75, 0.05, 0.10)):
        body(y, a, lift * ruffk, back * ruffk)
    elbows = []
    for sx in (1, -1):
        x = LX * sx
        elbows += [(V((x * 1.05, -0.38, 0.55)), V((sx * 0.015, 0.11, -0.045)), 0.034, {'upperarm.' + ('L' if sx > 0 else 'R'): 1.0}, V((sx, 0.3, 0))),
                   (V((x * 1.2, hk(0.43), 0.68)), V((sx * 0.02, 0.12, -0.08)), 0.045, {'thigh.' + ('L' if sx > 0 else 'R'): 1.0}, V((sx, 0.3, 0))),
                   (V((x * 1.1, hk(0.39), 0.57)), V((sx * 0.02, 0.10, -0.07)), 0.035, {'thigh.' + ('L' if sx > 0 else 'R'): 1.0}, V((sx, 0.3, 0)))]
    out += elbows
    for y, a, lift, back in ((-0.38, 3.14, 0.05, 0.08), (-0.50, 2.2, 0.05, 0.10), (-0.26, 2.8, 0.04, 0.08), (-0.45, 0.3, 0.04, 0.11), (-0.75, 2.2, 0.05, 0.08),
                             (-0.28, 0.0, 0.035, 0.11), (-0.55, 1.15, 0.045, 0.11), (0.50, 0.7, 0.04, 0.10), (-0.12, 2.85, 0.035, 0.09), (-0.40, 1.9, 0.035, 0.11),
                             (-0.10, 0.0, 0.03, 0.11), (0.40, 2.2, 0.035, 0.10)):
        body(y, a, lift, back, 0.034)
    return out

def add_fur(P, room):
    for base, off, w, wt, n in fur_sites():
        if P.tris() + 3 > room: break
        k = 0.7 + 0.3 * FUR
        spike(P, base, base + off * k, w * k, 3, wt, 'fur', nr=n, flat=0.38)

# ---------------- coat colours and the tint mask ----------------
def mix(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
def sm(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
EYE_MASK = 3 / 255   # 0.54: a mask of exactly 3/255 marks the eyes (too small to tint), so the corrupted shader can light them
MASK = {'eye': 0.0, 'nose': 0.0, 'claw': 0.0, 'tusk': 0.0, 'antler': 0.0, 'horn': 0.0, 'teeth': 0.0, 'hoof': 0.15, 'spine': 0.0,
        'ear_in': 0.35, 'belly': 0.55, 'cheek': 0.55, 'legin': 0.55, 'scute': 0.6, 'tailtip': 0.5, 'mark': 0.2, 'stripe': 0.25, 'paw': 0.7}
def paint(tag, v, n, c, fn, k):
    """(rgb, mask) of one corner. v, n: the vertex and its smooth normal (crisp markings use c, fn: the face's),
    all in wolf coordinates (before reshaping). k: how far along a horn, tail or tuft."""
    p = PAL
    if tag == 'eye': return tuple(min(1, q * 1.2 + 0.03) for q in p['eye']), EYE_MASK
    if tag == 'pupil': return (0.02, 0.012, 0.01), 0.0
    if tag == 'glint': return (1.0, 0.96, 0.86), 0.0
    if tag == 'socket':
        base, m = paint('body', v, n, c, fn, k)
        if 'skull' in PATTERN: return (0.04, 0.03, 0.03), 0.0
        lum = sum(base) / 3
        return (mix(base, (0.9, 0.82, 0.66), 0.35), m * 0.5) if lum < 0.13 else (mix(base, (0.06, 0.035, 0.03), 0.72), m * 0.3)
    if tag == 'brow':
        base, m = paint('body', v, n, c, fn, k)
        return mix(base, p['back'], 0.5) if sum(base) > 0.35 else mix(base, (0.62, 0.5, 0.38), 0.16), m
    if tag == 'nose': return (mix(p['nose'], (1, 0.9, 0.8), 0.18) if n.z > 0.45 else p['nose']), 0.0
    if tag == 'whisker': return (0.88, 0.85, 0.76), 0.0
    if tag == 'mouth': return (0.36, 0.07, 0.07), 0.0
    if tag == 'bone':
        b = p.get('bone', (0.86, 0.82, 0.72)); return mix(mix(b, (0.4, 0.3, 0.22), 0.3), b, sm(-0.3, 0.5, n.z)), 0
    if tag == 'quill':
        b = p.get('spine', (0.85, 0.82, 0.7)); return mix(mix(p['back'], (0.12, 0.09, 0.07), 0.3), b, sm(0.35, 0.95, k)), 0
    if tag in ('claw', 'tusk', 'antler', 'horn', 'teeth', 'spine'):
        base = p.get(tag, p.get('tusk', (0.9, 0.86, 0.76)))
        if tag in ('antler', 'horn'):
            root = mix(base, (0.14, 0.09, 0.06), 0.55); tip = mix(base, (1.0, 0.95, 0.82), 0.45)
            return (mix(root, base, sm(0.0, 0.5, k)) if k < 0.62 else mix(base, tip, sm(0.62, 1.0, k))), 0
        if tag in ('spine', 'teeth', 'tusk'): return mix(mix(base, (0.35, 0.24, 0.15), 0.5), base, sm(0.0, 0.7, k)), 0
        return base, 0
    if tag == 'scute': return mix(p.get('scute', p['back']), mix(p.get('scute', p['back']), (0.8, 0.75, 0.5), 0.3), k), MASK['scute']
    if tag.startswith('shell:'):
        _, r_, k_ = tag.split(':'); r_, k_ = int(r_), int(k_)
        col = p['shell'] if r_ % 2 else p.get('shell2', p['shell'])
        col = mix(col, (0.1, 0.07, 0.04), 0.14 * (k_ % 2))
        return col, 0.8
    if tag == 'belly': return p['belly'], MASK['belly']
    if tag == 'crest': return mix(p['back'], (0.55, 0.42, 0.3), 0.4 * sm(0.4, 1.0, k)), 1
    if tag in ('mane', 'beard'):
        base = p.get('mane', p['back'] if tag == 'mane' else p['head'])
        return mix(mix(base, (0.05, 0.03, 0.02), 0.25), mix(base, (0.75, 0.6, 0.42), 0.22), sm(0.0, 1.0, k)), 1
    if tag == 'ear_in':
        return mix(mix(p['ear_in'], (0.1, 0.05, 0.05), 0.5), p['ear_in'], sm(0.0, 0.55, k)), MASK['ear_in']
    if tag == 'ear': return mix(p['head'], p['ear'], sm(0.0, 0.5, k)), 1
    if tag == 'eartip': return mix(p['ear'], (0.04, 0.025, 0.02), 0.45), 0.6
    if tag == 'hoof': return mix(p['paw'], (0.75, 0.65, 0.48), 0.18 if v.z > 0.03 else 0.0), MASK['hoof']
    if tag == 'fetlock': return mix(p['leg'], p['paw'], 0.45 if v.z < 0.07 else 0.15), 0.8
    if tag == 'paw':
        t = sm(0.04, 0.09, v.z); return mix(p['paw'], p['leg'], t), MASK['paw'] + 0.3 * t
    if tag == 'toe': return mix(p['paw'], (0.9, 0.82, 0.7), 0.08), MASK['paw']
    if tag == 'tailtip':
        if 'skunk' in PATTERN: return p['tailtip'], MASK['tailtip']
        return p['tailtip'], MASK['tailtip']
    if tag == 'tail':
        if 'whiterump' in PATTERN and n.z < -0.2: return p['belly'], MASK['belly']
        if 'skunk' in PATTERN and fn.z > 0.0: return p['stripe'], 0.1
        if 'bands' in PATTERN and int((c.y + 3) * 9) % 3 == 0: return p['back'], 1
        if 'beads' in PATTERN and int((c.y + 3) * 12) % 2 == 0: return p['bead'], 0.3
        col = mix(mix(p['side2'], p['side'], sm(0.2, 0.7, abs(n.x))), p['back'], sm(0.15, 0.7, max(n.z, n.y * 0.7)))
        return mix(col, p['belly'], 0.45 * sm(-0.35, -0.8, n.z)), 1
    if tag == 'jaw':
        if STYLE == 'gator': return p['belly'], MASK['belly']
        return mix(p['cheek'], (0.08, 0.05, 0.05), 0.3 if v.y < -1.05 and n.z > 0 else 0.0), MASK['cheek']
    if tag == 'cheek': return mix(p['head'], p['cheek'], 0.3 + 0.7 * k), MASK['cheek']
    if tag == 'muzzle':
        if 'skull' in PATTERN: return (p['nose'], 0) if c.y < -1.10 else (p['bone'], 0.15)
        if c.y < -1.115 and STYLE == 'boar': return p['nose'], 0.3
        if 'mask' in PATTERN and c.y > -0.99 and fn.z > -0.2: return p['mask'], 0.1
        if 'badgerhead' in PATTERN and abs(c.x) < 0.035 and fn.z > 0.3: return p['stripe'], 0.1
        if 'muzzleband' in PATTERN and c.y < -1.05: return p['nose'], 0.3
        if 'muzzleband' in PATTERN and c.y < -0.99: return p['belly'], MASK['belly']
        if 'muzzlemark' in PATTERN and abs(fn.x) > 0.6 and c.y < -1.04: return p['ear'], 0.3
        low = max(sm(0.0, -0.45, n.z), sm(0.55, 0.85, abs(n.x)) * sm(1.05, 1.0, v.z))
        col = mix(p['muzzle'], p['cheek'], low)
        top = sm(0.5, 0.95, n.z) * sm(-1.11, -0.98, v.y)
        return mix(col, p['head'], top * 0.6), 0.8 - 0.25 * low
    if tag == 'leg':
        inner = sm(0.35, 0.8, -n.x * math.copysign(1.0, v.x)) * sm(0.2, 0.32, v.z) * sm(0.78, 0.66, v.z)
        col = mix(p['leg'], p['side'], sm(0.45, 0.7, v.z))
        col = mix(col, p['back'], sm(0.78, 0.92, v.z) * sm(0.2, 0.7, n.z))
        col = mix(col, p['paw'], sm(0.17, 0.05, v.z) * 0.7)
        if 'mane' in PATTERN and v.y < -0.3 and v.z > 0.42: col = mix(col, p['mane'], sm(0.42, 0.56, v.z))
        if 'tigerstripes' in PATTERN and 0.2 < c.z < 0.78 and math.sin(c.z * 46 + abs(c.x) * 9) > 0.55: return p['stripe'], MASK['stripe']
        if 'spots' in PATTERN and c.z > 0.35 and (noise.noise(c * 7.5) > 0.22 if NAME == 'longhorn' else hsh(c) < 0.10): return mix(p['leg'], p['spot'], 0.75), MASK['mark']
        return mix(col, p['legin'], inner), 1 - (1 - MASK['legin']) * inner
    # body, head and fur
    y, z, x = c.y, c.z, c.x
    if 'beads' in PATTERN and fn.z > -0.4 and tag == 'body' and (int((y + 3) * 14) + int(math.atan2(x, z - 0.75) * 2.3 + 9) // 1) % 3 == 0 and hsh(c) < 0.8: return (p['bead'] if NAME == 'gila' else mix(p['side'], p['bead'], 0.35)), 0.3
    if 'skunk' in PATTERN and fn.z > 0.3 and 0.025 < abs(x) < 0.115 and y < 0.55: return p['stripe'], 0.1
    if 'sideband' in PATTERN and abs(fn.x) > 0.4 and -0.45 < y < 0.45 and top_at(y)[0] - 0.19 < z < top_at(y)[0] - 0.07: return p['stripe'], 0.3
    if 'tigerstripes' in PATTERN and fn.z > -0.45 and -0.80 < y < 0.58 and math.sin(y * 44 + abs(z - 0.8) * 10 + (1.5 if x > 0 else 0)) > 0.62: return p['stripe'], MASK['stripe']
    if 'spots' in PATTERN and abs(fn.x) > 0.25 and fn.z > -0.5 and -0.66 < y < 0.60 and (noise.noise(c * 7.5) > 0.22 if NAME == 'longhorn' else hsh(c) < 0.16):
        if NAME == 'longhorn': return p['spot'], MASK['mark']
        return mix(p['side'], p['spot'], 0.55), MASK['mark']
    if 'collar' in PATTERN and -0.63 < y < -0.49 and fn.z < 0.6: return p['collar'], 0.35
    if 'chestblaze' in PATTERN and -0.66 < y < -0.45 and fn.z < -0.3 and abs(x) < 0.09: return (0.75, 0.68, 0.55), 0.3
    y, z = v.y, v.z
    if y < -0.705:   # head
        if 'skull' in PATTERN:
            if -0.95 < c.y < -0.84 and c.z > 1.04 and abs(c.x) > 0.04: return p.get('socket', (0.05, 0.04, 0.04)), 0
            return mix(mix(p['bone'], (0.35, 0.27, 0.2), 0.35), p['bone'], sm(-0.4, 0.5, n.z)), 0.15
        if 'mask' in PATTERN and -0.97 < c.y < -0.83 and c.z > 1.035 and abs(fn.x) > 0.2: return p['mask'], 0.1
        if 'badgerhead' in PATTERN:
            if abs(c.x) < 0.04 and fn.z > 0.2: return p['stripe'], 0.1
            if abs(fn.x) > 0.6 and c.z < 1.09: return p['stripe'], 0.1
            return p['head'], 0.4
        if 'throatpatch' in PATTERN and n.z < -0.3 and y > -0.8: return p['belly'], MASK['belly']
        low = max(sm(-0.05, -0.45, n.z), sm(0.4, 0.75, abs(n.x)) * sm(1.075, 1.01, z) * sm(-0.74, -0.8, y))
        col = mix(p['head'], p['muzzle'], sm(-0.86, -0.93, y) * sm(0.2, 0.7, n.z))
        col = mix(col, p['back'], sm(0.6, 0.95, n.z) * sm(-0.90, -0.78, y) * 0.7)
        return mix(col, p['cheek'], low), 1 - (1 - MASK['cheek']) * low
    if 'mane' in PATTERN and y < -0.13 and n.z > -0.65:
        t = sm(-0.13, -0.3, y); col = mix(p['back'], p['mane'], t)
        return mix(col, (0.05, 0.03, 0.02), 0.2 * sm(0.0, -0.6, n.z)), 1
    if 'whiterump' in PATTERN and y > 0.50 and n.y > 0.35: return p['belly'], MASK['belly']
    if 'bands' in PATTERN and fn.z > 0.2 and int((c.y + 3) * 9) % 3 == 0: return p['back'], 1
    mid = sm(-0.70, -0.52, y) * sm(0.62, 0.44, y)
    col = p['side']
    col = mix(col, p['side2'], sm(0.05, 0.4, n.z))
    col = mix(col, p['back'], sm(0.42, 0.8, n.z) * (0.35 + 0.65 * mid))
    b = sm(-0.22, -0.62, n.z)
    b = max(b, sm(-0.50, -0.6, y) * sm(0.15, -0.3, n.z))
    if 'grizzled' in PATTERN:
        h = hsh(v) - 0.5; col = mix(col, (0.85, 0.76, 0.6) if h > 0 else (0.02, 0.015, 0.01), abs(h) * 0.26)
    return mix(col, p['belly'], b), 1 - (1 - MASK['belly']) * b

def hsh(v):
    s = math.sin(v.x * 127.1 + v.y * 311.7 + v.z * 74.7) * 43758.5453
    return s - math.floor(s)

MAT = bpy.data.materials.new(NAME + 'Coat')
MAT.use_nodes = True
nt = MAT.node_tree
bsdf = nt.nodes.get('Principled BSDF')
attr = nt.nodes.new('ShaderNodeVertexColor'); attr.layer_name = 'Col'
nt.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.92
bsdf.inputs['Metallic'].default_value = 0.0

def warp_muzzle(i, v, w):
    if ('head' in w or 'jaw' in w) and v.y < -0.90 and not any(k.startswith('tail') for k in w):
        return Vector((v.x * MUZW, -0.90 + (v.y + 0.90) * MUZ, 0.985 + (v.z - 0.985) * MUZZ + (0.02 * (MUZZ - 1) if v.z > 0.985 else 0)))
    return v

def hemi(n):
    out = []
    for i in range(n):
        t = (i + 0.5) / n; r = math.sqrt(t); a = i * 2.399963
        out.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - t)))
    return out
HEMI = hemi(28)
UNSHADED = ('eye', 'pupil', 'glint')

def to_object(P, name):
    wolfco = [warp_muzzle(i, v, P.w[i]) for i, v in enumerate(P.v)]
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in wolfco], [], P.f)
    obj = bpy.data.objects.new(name, me)
    scene.collection.objects.link(obj)
    bm = bmesh.new(); bm.from_mesh(me)
    assert len(bm.faces) == len(P.f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.faces.ensure_lookup_table(); bm.normal_update()
    for i, h in enumerate(P.h):
        if h is not None and bm.faces[i].normal.dot(h) < 0: bm.faces[i].normal_flip()
    bm.to_mesh(me); bm.free()
    for poly in me.polygons: poly.use_smooth = True   # (normals go unused: the game shades flat) so vertices are shared
    me.update()
    nrm = [Vector((0, 0, 0)) for _ in wolfco]
    for poly in me.polygons:
        for vi in poly.vertices: nrm[vi] += poly.normal * poly.area
    for i in range(len(nrm)):
        nrm[i] = P.nr[i].normalized() if i in P.nr else nrm[i].normalized()
    faces = [(poly.center.copy(), poly.normal.copy(), list(poly.vertices)) for poly in me.polygons]
    # reshape through the warped bones (linear blend of each vertex's bone matrices)
    final = []
    for vi in range(len(wolfco)):
        w = P.w[vi]; tot = sum(w.values()); acc = Vector((0, 0, 0))
        for b, val in w.items(): acc += (M0[b] @ wolfco[vi]) * (val / tot)
        final.append(acc)
    # painted occlusion: rays from each vertex against the finished animal and the ground under it
    bvh = BVHTree.FromPolygons([tuple(v) for v in final], [f[2] for f in faces])
    wn = [Vector((0, 0, 0)) for _ in final]
    for _, _, vs in faces:
        a, b, c_ = final[vs[0]], final[vs[1]], final[vs[2]]
        fnw = (b - a).cross(c_ - a)
        for vi in vs: wn[vi] += fnw
    reach = 0.30 * SIZE
    ao = []
    for vi, co in enumerate(final):
        n = wn[vi].normalized() if wn[vi].length > 0 else Vector((0, 0, 1))
        t = n.orthogonal().normalized(); s = n.cross(t)
        o = co + n * (0.006 * SIZE); hit = 0.0
        for hx, hy, hz in HEMI:
            d = t * hx + s * hy + n * hz
            r = bvh.ray_cast(o, d, reach)
            if r[0] is not None: hit += 1.0 - 0.5 * r[3] / reach
            elif d.z < -0.05 and -o.z / d.z < reach * 1.5: hit += 0.55
        ao.append(1.0 - hit / len(HEMI))
    zmax = max(v.z for v in final)
    ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    tags = P.c
    violet = (0.25, 0.155, 0.22)
    for pi, poly in enumerate(me.polygons):
        tag = tags[pi]; fc, fnn, _ = faces[pi]
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            col, mask = paint(tag, wolfco[vi], nrm[vi], fc, fnn, P.k.get(vi, 0.5))
            if tag not in UNSHADED:
                n = nrm[vi]; v = final[vi]
                occ = max(0.0, min(1.0, (0.93 - ao[vi]) / 0.55))
                if tag in ('mouth', 'socket', 'whisker'): occ *= 0.3
                if tag in ('teeth', 'tusk', 'claw'): occ *= 0.4
                col = mix(col, tuple(col[j] * violet[j] * 2.3 for j in range(3)), 0.66 * occ)
                col = tuple(q * (0.91 + 0.16 * sm(-0.6, 0.9, n.z)) * (0.90 + 0.12 * sm(0.0, 0.75, v.z / zmax)) for q in col)
                top = sm(0.35, 1.0, n.z) * (1 - occ)
                lum = 0.3 * col[0] + 0.59 * col[1] + 0.11 * col[2]
                dk = sm(0.30, 0.06, lum) if tag not in ('mouth', 'socket', 'nose', 'brow') else 0.0   # black coats still need form
                col = (col[0] * (1 + 0.35 * dk) + (0.050 + 0.055 * dk) * top + 0.018 * dk, col[1] * (1 + 0.32 * dk) + (0.036 + 0.038 * dk) * top + 0.012 * dk, col[2] * (1 + 0.32 * dk) + (0.020 + 0.034 * dk) * top + 0.012 * dk)   # sun on the ridge of the back
                if tag in ('body', 'leg', 'tail', 'fur', 'paw'):
                    wc = wolfco[vi]
                    streak = noise.noise(Vector((wc.x * 34, wc.y * 11, wc.z * 34))) * (0.20 if FUR >= 1 else 0.10 if FUR else 0.22)
                    col = tuple(q * (1 + streak) for q in col)
                if tag == 'fur': col = tuple(q * (0.97 + 0.18 * P.k.get(vi, 0.5)) for q in col)
            col = tuple(max(0.0, min(1.0, q)) for q in col)
            ca.data[li].color_srgb = (col[0], col[1], col[2], mask)
    me.color_attributes.active_color = ca
    for vi, v in enumerate(me.vertices): v.co = final[vi]
    me.update()
    for vi, w in enumerate(P.w):
        for b, val in w.items():
            vg = obj.vertex_groups.get(b) or obj.vertex_groups.new(name=b)
            vg.add([vi], val, 'REPLACE')
    obj.parent = arm
    mod = obj.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
    obj.data.materials.append(MAT)
    return obj

# the art bible's budget: LOD0 up to twice the old animal's triangles, the distant levels about as they were
OLD_TRIS = json.load(open(os.path.join(HERE, 'beast_budget.json')))[NAME]
def build_within(lod):
    if lod:
        return build(lod, (12, 7, 7, 18))
    room = int(OLD_TRIS[0] * 2.0) - 4
    want_fur = 3 * 20 if FUR >= 1 else 3 * 8 if FUR else 0
    for q in ((14, 8, 8, 18), (14, 7, 8, 18), (12, 8, 7, 18), (12, 7, 7, 18), (12, 6, 7, 18), (10, 6, 6, 18), (10, 6, 6, 10), (10, 5, 5, 10)):
        P = build(0, q)
        if P.tris() + want_fur <= room: break
    if FUR: add_fur(P, room)
    return P

LODS = []
for lod in (0, 1, 2):
    o = to_object(build_within(lod), '%s_LOD%d' % (NAME, lod))
    tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    print('LOD%d tris %d verts %d (old %d)' % (lod, tris, len(o.data.vertices), OLD_TRIS[lod]))
    LODS.append(o)
zs = [v.co.z for v in LODS[0].data.vertices]; ys = [v.co.y for v in LODS[0].data.vertices]
HEIGHT = max(zs); LENGTH = max(ys) - min(ys)
print('height %.2f length %.2f minz %.3f' % (HEIGHT, LENGTH, min(zs)))

# ---------------- animation ----------------
pbs = arm.pose.bones
REST = {b.name: b.matrix_local.to_3x3() for b in arm_data.bones}
for pb in pbs: pb.rotation_mode = 'QUATERNION'

def G(bone, rx=0.0, ry=0.0, rz=0.0):
    inv = REST[bone].inverted(); q = Quaternion()
    for ax, a in ((Vector((0, 0, 1)), rz), (Vector((0, 1, 0)), ry), (Vector((1, 0, 0)), rx)):
        if a: q = Quaternion(inv @ ax, a) @ q
    return q
def L(bone, x=0.0, y=0.0, z=0.0):
    return REST[bone].inverted() @ (Vector((x, y, z)) * SIZE)
def clear_pose():
    for pb in pbs: pb.rotation_quaternion = Quaternion(); pb.location = Vector()
def make_action(name, frames, pose_fn, loop=True):
    act = bpy.data.actions.new(name); act.use_fake_user = True
    arm.animation_data_create(); arm.animation_data.action = act
    for f in range(frames + 1):
        clear_pose()
        t = (f % frames) / frames if loop else f / frames
        pose_fn(t, f)
        for pb in pbs:
            pb.keyframe_insert('rotation_quaternion', frame=f + 1)
            if pb.name in ('root', 'hips'): pb.keyframe_insert('location', frame=f + 1)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name
    st = tr.strips.new(name, 1, act); st.name = name
    arm.animation_data.action = None
    return act

S = math.sin; Cc = math.cos; TAU = 2 * math.pi
def setq(b, q): pbs[b].rotation_quaternion = q @ pbs[b].rotation_quaternion
def rot(b, rx=0, ry=0, rz=0): setq(b, G(b, rx, ry, rz))
def ease(x): x = max(0, min(1, x)); return x * x * (3 - 2 * x)
SIDES = ('L', 'R')

def leg(side, front, phase, swing, lift):
    a = TAU * phase
    sw = -Cc(a) * swing
    up = max(0.0, -S(a)) * lift
    if front:
        rot('upperarm.' + side, rx=sw * 0.8 - up * 0.25); rot('forearm.' + side, rx=up * 1.1); rot('fpaw.' + side, rx=up * 0.9 - 0.1 * max(0, sw))
    else:
        rot('thigh.' + side, rx=sw * 0.85 + up * 0.15); rot('shin.' + side, rx=-up * 0.9); rot('foot.' + side, rx=up * 0.7); rot('hpaw.' + side, rx=-up * 0.4)

def tail_wag(t, amp=0.12, base=0.0, speed=2):
    rot('tail1', rx=base, rz=amp * 0.8 * S(TAU * t * speed)); rot('tail2', rz=amp * S(TAU * t * speed - 0.6)); rot('tail3', rz=amp * S(TAU * t * speed - 1.2))

# --- canids (the wolf's own clips) ---
def c_idle(t, f):
    b = S(TAU * t * 2)
    rot('chest', rx=0.015 * b); rot('spine', rx=-0.01 * b)
    rot('neck', rx=-0.06 + 0.02 * S(TAU * t), rz=0.25 * S(TAU * t)); rot('head', rx=0.05, rz=0.12 * S(TAU * t + 0.6))
    rot('tail1', rz=0.10 * S(TAU * t * 2)); rot('tail2', rz=0.12 * S(TAU * t * 2 - 0.6))
    pbs['hips'].location = L('hips', z=-0.004 * b)
def c_walk(t, f, sw=0.32, lift=0.55):
    for side, front, off in (('L', False, 0.0), ('L', True, 0.25), ('R', False, 0.5), ('R', True, 0.75)): leg(side, front, (t + off) % 1, sw, lift)
    a = TAU * t
    rot('hips', rz=0.05 * S(a), ry=0.03 * S(a)); rot('chest', rz=-0.05 * S(a), ry=-0.03 * S(a))
    rot('neck', rx=-0.12 + 0.04 * S(2 * a)); rot('head', rx=0.10 - 0.03 * S(2 * a))
    rot('tail1', rx=-0.05, rz=0.12 * S(a)); rot('tail2', rz=0.15 * S(a - 0.7)); rot('tail3', rz=0.15 * S(a - 1.4))
    pbs['hips'].location = L('hips', z=0.012 * S(2 * a))
def c_run(t, f, sw=0.62, lift=0.95, flexk=1.0, tailup=-0.75):
    for side, front, off in (('L', False, 0.0), ('R', False, 0.08), ('L', True, 0.5), ('R', True, 0.58)): leg(side, front, (t + off) % 1, sw, lift)
    a = TAU * t; flex = S(a + 0.4) * flexk
    rot('hips', rx=0.12 * flex); rot('spine', rx=-0.10 * flex); rot('chest', rx=-0.08 * flex)
    rot('neck', rx=0.05 + 0.10 * S(a + 1.6)); rot('head', rx=0.18)
    rot('tail1', rx=tailup - 0.1 * flex); rot('tail2', rx=-0.15 + 0.1 * S(a)); rot('tail3', rx=0.08 * S(a - 1))
    rot('jaw', rx=-0.12)
    pbs['hips'].location = L('hips', z=0.05 * S(2 * a + 0.5)); pbs['root'].location = L('root', z=0.035 * max(0, S(a + 0.3)))
def c_attack(t, f):
    crouch = ease(t / 0.3) * (1 - ease((t - 0.3) / 0.12)); lunge = ease((t - 0.3) / 0.15) * (1 - ease((t - 0.6) / 0.4))
    bite = max(0, S(math.pi * min(1, max(0, (t - 0.25) / 0.35)))); snap = ease((t - 0.47) / 0.06) * (1 - ease((t - 0.7) / 0.2))
    for s in SIDES:
        rot('thigh.' + s, rx=-0.35 * crouch + 0.35 * lunge); rot('shin.' + s, rx=0.45 * crouch - 0.2 * lunge); rot('foot.' + s, rx=-0.3 * crouch)
        rot('upperarm.' + s, rx=0.25 * crouch - 0.6 * lunge); rot('forearm.' + s, rx=0.4 * crouch + 0.5 * lunge)
    rot('chest', rx=0.10 * crouch - 0.22 * lunge); rot('hips', rx=0.06 * crouch)
    rot('neck', rx=0.25 * crouch - 0.15 * lunge); rot('head', rx=-0.15 * bite + 0.25 * snap); rot('jaw', rx=0.75 * bite * (1 - snap))
    rot('tail1', rx=-0.35 * (crouch + lunge))
    pbs['root'].location = L('root', y=0.10 * crouch - 0.40 * lunge, z=-0.08 * crouch + 0.06 * lunge)
def c_death(t, f, roll=-1.42):
    k1 = ease(t / 0.35); k2 = ease((t - 0.25) / 0.55); k3 = ease((t - 0.6) / 0.4)
    rot('root', ry=roll * k2)
    pbs['root'].location = L('root', x=-0.10 * k2 * (1 if roll < 0 else -1), z=0.06 * k2 * HEIGHT / 1.2 - 0.10 * S(math.pi * k1) * (1 - k2))
    for s in SIDES:
        rot('upperarm.' + s, rx=-0.3 * k2 + 0.25 * k1 * (1 - k2)); rot('forearm.' + s, rx=0.9 * k1 * (1 - k2) + 0.3 * k2)
        rot('thigh.' + s, rx=-0.5 * k1 * (1 - k2) - 0.25 * k2); rot('shin.' + s, rx=0.3 * k2)
    rot('neck', rx=0.3 * k1 - 0.5 * k2, rz=-0.3 * k3); rot('head', rx=-0.2 * k2); rot('jaw', rx=0.25 * k3)
    rot('tail1', rx=-0.4 * k2, rz=0.4 * k3); rot('hips', rx=0.1 * k1)
def c_howl(t, f):
    up = ease(t / 0.25) * (1 - ease((t - 0.82) / 0.18))
    rot('neck', rx=-0.95 * up); rot('head', rx=-0.45 * up); rot('jaw', rx=0.35 * up * (0.85 + 0.15 * S(TAU * t * 3)))
    rot('chest', rx=-0.06 * up); rot('hips', rx=0.05 * up)
    for s in SIDES: rot('thigh.' + s, rx=-0.10 * up); rot('shin.' + s, rx=0.12 * up)
    rot('tail1', rx=-0.05, rz=0.05 * S(TAU * t))

# --- bears: rolling amble, rearing swipe, a roar on the hind legs ---
def rear(k, front_up=0.9):
    rot('hips', rx=-1.05 * k)
    for s in SIDES:
        rot('thigh.' + s, rx=1.05 * k - 0.15 * k); rot('shin.' + s, rx=0.25 * k); rot('foot.' + s, rx=-0.1 * k)
        rot('upperarm.' + s, rx=-front_up * k); rot('forearm.' + s, rx=0.7 * k)
    rot('neck', rx=0.55 * k); rot('head', rx=0.35 * k)
    pbs['hips'].location = L('hips', z=-0.04 * k)
def b_idle(t, f):
    b = S(TAU * t * 2)
    rot('chest', rx=0.02 * b); rot('neck', rx=0.05 + 0.08 * S(TAU * t), rz=0.18 * S(TAU * t)); rot('head', rx=-0.05 * max(0, S(TAU * t * 3)), rz=0.1 * S(TAU * t + 0.6))
    rot('jaw', rx=0.05 * max(0, S(TAU * t * 6)))
    pbs['hips'].location = L('hips', z=-0.006 * b)
def b_walk(t, f):
    for side, front, off in (('L', False, 0.0), ('L', True, 0.22), ('R', False, 0.5), ('R', True, 0.72)): leg(side, front, (t + off) % 1, 0.28, 0.6)
    a = TAU * t
    rot('hips', rz=0.08 * S(a), ry=0.06 * S(a)); rot('chest', rz=-0.08 * S(a), ry=-0.07 * S(a))
    rot('neck', rx=0.05 + 0.05 * S(2 * a), rz=0.05 * S(a)); rot('head', rx=0.05 - 0.04 * S(2 * a))
    pbs['hips'].location = L('hips', z=0.012 * S(2 * a))
def b_run(t, f): c_run(t, f, sw=0.5, lift=0.8, flexk=1.2, tailup=0.0)
def b_attack(t, f):
    up = ease(t / 0.3) * (1 - ease((t - 0.75) / 0.25)); sw = ease((t - 0.35) / 0.15) * (1 - ease((t - 0.62) / 0.3))
    rear(up * 0.55, front_up=0.5)
    rot('upperarm.R', rx=-1.0 * up + 1.3 * sw, rz=0.35 * sw); rot('forearm.R', rx=0.4 * up - 0.4 * sw)
    rot('jaw', rx=0.5 * up); rot('head', rx=-0.2 * up + 0.3 * sw)
    pbs['root'].location = L('root', y=-0.25 * sw)
def b_howl(t, f):
    up = ease(t / 0.3) * (1 - ease((t - 0.8) / 0.2)); roar = ease((t - 0.35) / 0.08) * (1 - ease((t - 0.7) / 0.1))
    rear(up)
    rot('head', rx=-0.35 * roar, rz=0.1 * roar * S(TAU * t * 6)); rot('jaw', rx=0.75 * roar)
    for s in SIDES: rot('upperarm.' + s, rx=-0.3 * roar, ry=(0.3 if s == 'L' else -0.3) * roar)

# --- cats: low prowl, bounding run, a pounce, a hiss ---
def k_idle(t, f):
    b = S(TAU * t * 2)
    rot('chest', rx=0.012 * b); rot('neck', rx=0.02 * S(TAU * t), rz=0.2 * S(TAU * t)); rot('head', rz=0.14 * S(TAU * t + 0.6))
    rot('tail1', rx=0.1, rz=0.15 * S(TAU * t)); rot('tail2', rz=0.25 * S(TAU * t - 0.6)); rot('tail3', rx=-0.3, rz=0.35 * S(TAU * t - 1.2))
    pbs['hips'].location = L('hips', z=-0.003 * b)
def k_walk(t, f):
    for side, front, off in (('L', False, 0.0), ('L', True, 0.25), ('R', False, 0.5), ('R', True, 0.75)): leg(side, front, (t + off) % 1, 0.36, 0.6)
    a = TAU * t
    rot('hips', rz=0.06 * S(a), ry=0.04 * S(a)); rot('chest', rz=-0.06 * S(a), ry=-0.05 * S(a))
    rot('neck', rx=0.10, rz=-0.04 * S(a)); rot('head', rx=-0.05)
    rot('tail1', rx=0.15, rz=0.1 * S(a)); rot('tail2', rz=0.2 * S(a - 0.7)); rot('tail3', rx=-0.35, rz=0.25 * S(a - 1.4))
    pbs['hips'].location = L('hips', z=-0.02 + 0.008 * S(2 * a))
def k_run(t, f): c_run(t, f, sw=0.75, lift=1.0, flexk=1.8, tailup=0.05)
def k_attack(t, f):
    crouch = ease(t / 0.3) * (1 - ease((t - 0.32) / 0.08)); leap = ease((t - 0.3) / 0.12) * (1 - ease((t - 0.62) / 0.35))
    swipe = ease((t - 0.42) / 0.08) * (1 - ease((t - 0.62) / 0.15))
    for s in SIDES:
        rot('thigh.' + s, rx=-0.5 * crouch + 0.5 * leap); rot('shin.' + s, rx=0.6 * crouch - 0.3 * leap); rot('foot.' + s, rx=-0.4 * crouch)
        rot('upperarm.' + s, rx=0.4 * crouch - 1.2 * leap + 0.6 * swipe); rot('forearm.' + s, rx=0.5 * crouch - 0.3 * leap)
    rot('hips', rx=0.1 * crouch - 0.25 * leap); rot('chest', rx=0.12 * crouch - 0.2 * leap)
    rot('neck', rx=0.25 * crouch - 0.1 * leap); rot('jaw', rx=0.7 * leap)
    rot('tail1', rx=0.2 * crouch - 0.3 * leap, rz=0.3 * crouch * S(TAU * t * 4))
    pbs['root'].location = L('root', y=0.06 * crouch - 0.6 * leap, z=-0.10 * crouch + 0.22 * leap * (1 - ease((t - 0.45) / 0.2)))
def k_howl(t, f):
    k = ease(t / 0.2) * (1 - ease((t - 0.82) / 0.18)); hiss = ease((t - 0.25) / 0.06) * (1 - ease((t - 0.7) / 0.1))
    for s in SIDES: rot('upperarm.' + s, rx=0.3 * k); rot('forearm.' + s, rx=0.45 * k); rot('thigh.' + s, rx=-0.15 * k); rot('shin.' + s, rx=0.2 * k)
    rot('chest', rx=0.15 * k); rot('neck', rx=0.25 * k); rot('head', rx=-0.3 * hiss, rz=0.1 * hiss * S(TAU * t * 5)); rot('jaw', rx=0.9 * hiss)
    rot('tail1', rx=-0.2 * k, rz=0.4 * k * S(TAU * t * 3)); rot('tail2', rz=0.5 * k * S(TAU * t * 3 - 0.8))
    pbs['hips'].location = L('hips', z=-0.05 * k)

# --- hogs: quick trot, a head-down charge and tusk toss, rooting ---
def h_idle(t, f):
    b = S(TAU * t * 2)
    rot('neck', rx=0.15 + 0.12 * max(0, S(TAU * t * 2)), rz=0.15 * S(TAU * t)); rot('head', rx=0.08 * S(TAU * t * 8) * max(0, S(TAU * t * 2)))
    rot('tail1', rz=0.4 * S(TAU * t * 6)); pbs['hips'].location = L('hips', z=-0.004 * b)
def h_walk(t, f):
    for side, front, off in (('L', False, 0.0), ('R', True, 0.0), ('R', False, 0.5), ('L', True, 0.5)): leg(side, front, (t + off) % 1, 0.32, 0.5)
    a = TAU * t
    rot('hips', rz=0.05 * S(a)); rot('chest', rz=-0.05 * S(a)); rot('neck', rx=0.08 + 0.05 * S(2 * a)); rot('tail1', rz=0.3 * S(2 * a))
    pbs['hips'].location = L('hips', z=0.01 * S(2 * a))
def h_run(t, f): c_run(t, f, sw=0.55, lift=0.8, flexk=0.8, tailup=-0.5)
def h_attack(t, f):
    low = ease(t / 0.25) * (1 - ease((t - 0.45) / 0.1)); charge = ease((t - 0.2) / 0.2) * (1 - ease((t - 0.6) / 0.35))
    toss = ease((t - 0.42) / 0.08) * (1 - ease((t - 0.65) / 0.25))
    rot('neck', rx=0.45 * low - 0.5 * toss); rot('head', rx=0.25 * low - 0.45 * toss); rot('chest', rx=0.1 * low)
    for s in SIDES: rot('thigh.' + s, rx=-0.3 * low + 0.3 * charge); rot('upperarm.' + s, rx=0.2 * low - 0.4 * charge)
    pbs['root'].location = L('root', y=0.05 * low - 0.45 * charge, z=0.04 * toss)
def h_howl(t, f):
    k = ease(t / 0.2) * (1 - ease((t - 0.85) / 0.15)); dig = S(TAU * t * 9)
    rot('neck', rx=0.6 * k); rot('head', rx=0.35 * k + 0.12 * k * dig, rz=0.08 * k * S(TAU * t * 4))
    for s in SIDES: rot('upperarm.' + s, rx=0.2 * k); rot('forearm.' + s, rx=0.25 * k)
    rot('tail1', rz=0.4 * S(TAU * t * 7)); pbs['hips'].location = L('hips', z=-0.02 * k)

# --- deer, moose and bison: long careful walk, a bounding run, a horned charge, an alert stance ---
def d_idle(t, f):
    b = S(TAU * t * 2); graze = ease((S(TAU * t) - 0.2) / 0.5)
    rot('neck', rx=0.9 * graze if STYLE == 'deer' else 0.3 * graze, rz=0.1 * S(TAU * t)); rot('head', rx=0.3 * graze); rot('jaw', rx=0.06 * graze * max(0, S(TAU * t * 8)))
    rot('tail1', rz=0.2 * S(TAU * t * 5)); pbs['hips'].location = L('hips', z=-0.004 * b)
def d_walk(t, f):
    for side, front, off in (('L', False, 0.0), ('L', True, 0.25), ('R', False, 0.5), ('R', True, 0.75)): leg(side, front, (t + off) % 1, 0.3, 0.75)
    a = TAU * t
    rot('hips', rz=0.04 * S(a)); rot('chest', rz=-0.04 * S(a)); rot('neck', rx=0.06 * S(2 * a)); rot('head', rx=-0.04 * S(2 * a))
    rot('tail1', rz=0.1 * S(a)); pbs['hips'].location = L('hips', z=0.01 * S(2 * a))
def d_run(t, f):
    for side, front, off in (('L', False, 0.0), ('R', False, 0.04), ('L', True, 0.45), ('R', True, 0.49)): leg(side, front, (t + off) % 1, 0.6, 1.1)
    a = TAU * t; flex = S(a + 0.4)
    rot('hips', rx=0.1 * flex); rot('spine', rx=-0.08 * flex); rot('chest', rx=-0.06 * flex)
    rot('neck', rx=0.12 * S(a + 1.6)); rot('head', rx=-0.1); rot('tail1', rx=-0.6)
    pbs['hips'].location = L('hips', z=0.04 * S(2 * a + 0.5)); pbs['root'].location = L('root', z=0.06 * max(0, S(a + 0.3)))
def d_attack(t, f):
    low = ease(t / 0.3) * (1 - ease((t - 0.7) / 0.3)); charge = ease((t - 0.3) / 0.15) * (1 - ease((t - 0.6) / 0.4))
    hook = ease((t - 0.45) / 0.08) * (1 - ease((t - 0.7) / 0.2))
    rot('neck', rx=0.55 * low - 0.2 * hook); rot('head', rx=0.6 * low - 0.4 * hook, rz=0.2 * hook)
    for s in SIDES:
        rot('thigh.' + s, rx=-0.25 * low + 0.35 * charge); rot('shin.' + s, rx=0.3 * low)
        rot('upperarm.' + s, rx=0.2 * low - 0.35 * charge); rot('forearm.' + s, rx=0.25 * low)
    rot('chest', rx=0.1 * low)
    pbs['root'].location = L('root', y=0.06 * low - 0.4 * charge, z=-0.04 * low)
def d_howl(t, f):
    k = ease(t / 0.2) * (1 - ease((t - 0.85) / 0.15)); stamp = max(0, S(TAU * (t - 0.3) * 3)) if 0.3 < t < 0.65 else 0
    rot('neck', rx=-0.35 * k, rz=0.25 * k * S(TAU * t * 1.5)); rot('head', rx=-0.15 * k)
    rot('upperarm.L', rx=-0.4 * stamp); rot('forearm.L', rx=0.8 * stamp)
    rot('tail1', rx=-0.9 * k, rz=0.1 * S(TAU * t * 6))
    if STYLE == 'deer' and NAME == 'bison':
        rot('jaw', rx=0.4 * k)

# --- rodents: scurry, quick bite, sitting up to sniff ---
def r_idle(t, f):
    sn = S(TAU * t * 9) * max(0, S(TAU * t * 2))
    rot('neck', rx=0.05 * sn, rz=0.25 * S(TAU * t)); rot('head', rx=-0.06 * sn)
    tail_wag(t, 0.15, 0.05, 1); pbs['hips'].location = L('hips', z=-0.004 * S(TAU * t * 3))
def r_walk(t, f):
    for side, front, off in (('L', False, 0.0), ('R', True, 0.0), ('R', False, 0.5), ('L', True, 0.5)): leg(side, front, (t + off) % 1, 0.42, 0.6)
    a = TAU * t
    rot('hips', rz=0.06 * S(a)); rot('chest', rz=-0.06 * S(a)); rot('neck', rx=0.05 * S(2 * a), rz=0.1 * S(a)); tail_wag(t, 0.2, 0.0, 1)
    pbs['hips'].location = L('hips', z=0.01 * S(2 * a))
def r_run(t, f):
    for side, front, off in (('L', False, 0.0), ('R', False, 0.05), ('L', True, 0.5), ('R', True, 0.55)): leg(side, front, (t + off) % 1, 0.7, 1.0)
    a = TAU * t; flex = S(a + 0.4) * 1.8
    rot('hips', rx=0.12 * flex); rot('spine', rx=-0.12 * flex); rot('chest', rx=-0.08 * flex); rot('tail1', rx=-0.1, rz=0.15 * S(a)); rot('tail2', rz=0.2 * S(a - 0.7))
    pbs['hips'].location = L('hips', z=0.03 * S(2 * a + 0.5))
def r_attack(t, f):
    c_attack(t, f)
def r_howl(t, f):
    k = ease(t / 0.2) * (1 - ease((t - 0.85) / 0.15)); sn = S(TAU * t * 10)
    rot('hips', rx=-0.95 * k)
    for s in SIDES:
        rot('thigh.' + s, rx=0.85 * k); rot('shin.' + s, rx=0.35 * k); rot('foot.' + s, rx=-0.3 * k)
        rot('upperarm.' + s, rx=-0.5 * k); rot('forearm.' + s, rx=1.2 * k); rot('fpaw.' + s, rx=0.4 * k)
    rot('neck', rx=0.6 * k); rot('head', rx=0.35 * k - 0.06 * k * sn, rz=0.2 * k * S(TAU * t * 1.5))
    rot('tail1', rx=0.95 * k)

# --- gators: sprawling high walk, body waves, a twisting lunge, a bellow ---
def g_leg(side, front, phase, swing, lift):
    a = TAU * phase; sw = -Cc(a) * swing; up = max(0.0, -S(a)) * lift; sx = 1 if side == 'L' else -1
    if front:
        rot('upperarm.' + side, rx=sw * 0.9, ry=-sx * up * 0.5); rot('forearm.' + side, rx=up * 0.6)
    else:
        rot('thigh.' + side, rx=sw, ry=-sx * up * 0.5); rot('shin.' + side, rx=-up * 0.5)
def g_wave(a, amp):
    rot('hips', rz=amp * S(a)); rot('spine', rz=-amp * 0.6 * S(a)); rot('chest', rz=-amp * S(a)); rot('neck', rz=amp * 0.5 * S(a))
    rot('tail1', rz=-amp * 1.3 * S(a - 0.6)); rot('tail2', rz=-amp * 1.6 * S(a - 1.2)); rot('tail3', rz=-amp * 1.8 * S(a - 1.8))
def g_idle(t, f):
    b = S(TAU * t * 2)
    rot('neck', rx=-0.02 * S(TAU * t)); rot('jaw', rx=0.18 * ease((S(TAU * t) - 0.3) / 0.5))
    tail_wag(t, 0.05, 0.0, 1); pbs['hips'].location = L('hips', z=-0.003 * b)
def g_walk(t, f):
    for side, front, off in (('L', False, 0.0), ('R', True, 0.0), ('R', False, 0.5), ('L', True, 0.5)): g_leg(side, front, (t + off) % 1, 0.45, 0.6)
    g_wave(TAU * t, 0.14)
def g_run(t, f):
    for side, front, off in (('L', False, 0.0), ('R', True, 0.0), ('R', False, 0.5), ('L', True, 0.5)): g_leg(side, front, (t + off) % 1, 0.65, 0.8)
    g_wave(TAU * t, 0.2); pbs['hips'].location = L('hips', z=0.02 + 0.01 * S(2 * TAU * t))
def g_attack(t, f):
    coil = ease(t / 0.3) * (1 - ease((t - 0.35) / 0.08)); lunge = ease((t - 0.3) / 0.1) * (1 - ease((t - 0.6) / 0.4))
    open_ = ease((t - 0.15) / 0.2) * (1 - ease((t - 0.45) / 0.05)); twist = ease((t - 0.48) / 0.1) * (1 - ease((t - 0.8) / 0.2))
    rot('chest', rz=0.25 * coil); rot('neck', rx=-0.2 * open_, rz=0.2 * coil - 0.1 * lunge); rot('head', rx=-0.15 * open_, ry=0.6 * twist)
    rot('jaw', rx=1.0 * open_); rot('tail1', rz=-0.4 * coil + 0.5 * lunge); rot('tail2', rz=-0.3 * coil + 0.3 * lunge)
    pbs['root'].location = L('root', y=0.1 * coil - 0.55 * lunge)
def g_death(t, f): c_death(t, f, roll=-2.9)
def g_howl(t, f):
    k = ease(t / 0.25) * (1 - ease((t - 0.85) / 0.15)); v = S(TAU * t * 14) * k
    rot('neck', rx=-0.3 * k); rot('head', rx=-0.2 * k + 0.02 * v); rot('jaw', rx=0.15 * k)
    rot('tail1', rx=-0.35 * k); rot('tail2', rx=-0.1 * k + 0.02 * v); rot('chest', rx=0.01 * v)
    pbs['hips'].location = L('hips', z=0.01 * v)

CLIPS = {
    'canid': (c_idle, c_walk, c_run, c_attack, c_death, c_howl),
    'bear': (b_idle, b_walk, b_run, b_attack, c_death, b_howl),
    'cat': (k_idle, k_walk, k_run, k_attack, c_death, k_howl),
    'boar': (h_idle, h_walk, h_run, h_attack, c_death, h_howl),
    'deer': (d_idle, d_walk, d_run, d_attack, c_death, d_howl),
    'rodent': (r_idle, r_walk, r_run, r_attack, c_death, r_howl),
    'gator': (g_idle, g_walk, g_run, g_attack, g_death, g_howl),
}[STYLE]
FR = {'canid': (72, 24, 14, 19, 29, 72), 'bear': (72, 30, 16, 22, 32, 72), 'cat': (72, 26, 13, 20, 29, 60), 'boar': (60, 18, 12, 18, 26, 60),
      'deer': (72, 28, 15, 20, 30, 60), 'rodent': (48, 14, 9, 14, 24, 60), 'gator': (60, 32, 20, 18, 30, 60)}[STYLE]
for nm, fn, fr in zip(('idle', 'walk', 'run', 'attack', 'death', 'howl'), CLIPS, FR):
    make_action(nm, fr, fn, loop=nm in ('idle', 'walk', 'run'))

# ---------------- export ----------------
# Blender 5.1 only writes the colour's alpha (our tint mask) if the material reads it: wire it up for the export alone
alink = MAT.node_tree.links.new(attr.outputs['Alpha'], bsdf.inputs['Alpha'])
bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True)
for o in LODS: o.select_set(True)
kw = dict(filepath=os.path.join(OUT, NAME + '_raw.glb'), export_format='GLB', use_selection=True,
          export_animations=True, export_skins=True, export_animation_mode='NLA_TRACKS',
          export_yup=True, export_apply=False, export_force_sampling=True, export_optimize_animation_size=True,
          export_def_bones=False, export_morph=False, export_cameras=False, export_lights=False)
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
MAT.node_tree.links.remove(alink)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, NAME + '.blend'))
import json
json.dump(dict(height=HEIGHT, length=LENGTH, stride=SP.get('stride', 1.0), ref=SP.get('ref', 0x808080), style=STYLE),
          open(os.path.join(OUT, NAME + '_meta.json'), 'w'))
print('EXPORTED', NAME)
