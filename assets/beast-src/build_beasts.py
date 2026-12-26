# The beasts of Sundown Reach: one Blender-built, rigged and animated low-poly quadruped per species.
# Usage: python3 -c "import sys;sys.argv=['b','--',OUT,'bear'];exec(open('build_beasts.py').read())"
#
# Every species starts from the gray wolf of assets/wolf-src/build_wolf.py (the same 25 bones, so the game drives them
# all with one animation player) and is reshaped in the rest pose. Each bone gets a scale, an optional rotation and the
# translation it inherits from its parent; the mesh is skinned through those bones, so a longer torso, shorter legs or
# a raised neck stay joined and keep their weights. Legs are then solved so the feet stand on the ground. Ears, tails,
# hooves, claws, antlers, horns, tusks, crests and scutes are built per species. Each species gets its own coat colours
# (with a mask that says which faces the game may tint for regional variants) and its own six clips: idle, walk, run,
# attack, death and a call (the howl, the bear's roar on its hind legs, the deer's alert, the hog's rooting, the rat
# sitting up to sniff, the gator's bellow). Faces -Y in Blender (= +Z in the game).
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, Quaternion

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
class Part:
    def __init__(s):
        s.v, s.w, s.f, s.c = [], [], [], []
    def add(s, p, w):
        s.v.append(Vector(p)); s.w.append(w); return len(s.v) - 1
    def face(s, idx, tag):
        s.f.append(idx); s.c.append(tag)

def loft(P, rings, tag_fn, cap0=True, cap1=True):
    ids = [[P.add(p, w) for p in pts] for pts, w in rings]
    n = len(ids[0])
    for r in range(len(ids) - 1):
        a, b = ids[r], ids[r + 1]
        for k in range(n):
            k2 = (k + 1) % n
            P.face([a[k], a[k2], b[k2], b[k]], tag_fn(r, k, n))
    if cap0:
        c = sum((P.v[i] for i in ids[0]), Vector()) / n
        ci = P.add(c, rings[0][1])
        for k in range(n): P.face([ci, ids[0][(k + 1) % n], ids[0][k]], tag_fn(-1, k, n))
    if cap1:
        c = sum((P.v[i] for i in ids[-1]), Vector()) / n
        ci = P.add(c, rings[-1][1])
        for k in range(n): P.face([ci, ids[-1][k], ids[-1][(k + 1) % n]], tag_fn(len(ids), k, n))
    return ids

def ring_yz(y, top, bot, hw, n, flat=0.0, xoff=0.0):
    pts = []; mid, hh = (top + bot) / 2, (top - bot) / 2
    for k in range(n):
        a = 2 * math.pi * k / n; s, c = math.sin(a), math.cos(a)
        pts.append((xoff + hw * s * (1 + flat * (1 - abs(c))), y, mid + hh * c))
    return pts

def ring_axis(center, axis, r, n, rx=None, up=Vector((0, 0, 1))):
    axis = Vector(axis).normalized(); side = axis.cross(up)
    if side.length < 1e-4: side = axis.cross(Vector((0, 1, 0)))
    side.normalize(); fwd = side.cross(axis).normalized(); rx = rx or r
    return [tuple(Vector(center) + side * (rx * math.cos(2 * math.pi * k / n)) + fwd * (r * math.sin(2 * math.pi * k / n))) for k in range(n)]

def tube(P, pts, r0, r1, n, w, tag, cap=True):
    """A tapering tube along a polyline (horns, antler tines, tusks)."""
    rings = []
    for i, c in enumerate(pts):
        nxt = pts[min(i + 1, len(pts) - 1)]; prv = pts[max(i - 1, 0)]
        r = r0 + (r1 - r0) * i / max(1, len(pts) - 1)
        rings.append((ring_axis(c, Vector(nxt) - Vector(prv), r, n), w if isinstance(w, dict) else w(i)))
    loft(P, rings, lambda r, k, nn: tag, cap0=False, cap1=cap)

def cone(P, base_c, tip, r, n, w, tag):
    ax = Vector(tip) - Vector(base_c)
    ids = [P.add(p, w) for p in ring_axis(base_c, ax, r, n)]; ti = P.add(tip, w)
    for k in range(n): P.face([ids[k], ids[(k + 1) % n], ti], tag)
    c = P.add(base_c, w)
    for k in range(n): P.face([c, ids[(k + 1) % n], ids[k]], tag)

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
    (0.60, 0.86, 0.72, 0.10), (0.53, 0.91, 0.63, 0.145), (0.40, 0.93, 0.60, 0.17),
    (0.24, 0.92, 0.65, 0.16), (0.08, 0.92, 0.66, 0.155), (-0.08, 0.94, 0.58, 0.17),
    (-0.24, 0.97, 0.54, 0.185), (-0.38, 1.01, 0.54, 0.185), (-0.50, 1.06, 0.60, 0.178),
    (-0.60, 1.10, 0.68, 0.168), (-0.68, 1.15, 0.80, 0.155), (-0.74, 1.19, 0.89, 0.148),
    (-0.81, 1.21, 0.92, 0.152), (-0.88, 1.18, 0.93, 0.135), (-0.94, 1.13, 0.955, 0.095),
]
def body_profile():
    out = []
    for y, t, b, hw in BODY:
        if y > -0.62:
            t += HUMP * g(y, -0.40, 0.17) + RUMP * g(y, 0.38, 0.14)
            b -= BELLY * g(y, 0.0, 0.28)
            b += TUCK * g(y, 0.30, 0.16)
            hw *= 1 + BELLY * 1.2 * g(y, 0.0, 0.3)
        if TAIL['prof'] == 'flat' and y > 0.2:   # reptiles: the hips run straight into a thick tail
            tr = PROF[0][1] * TAIL['r']; k = min(1.0, (y - 0.2) / 0.3)
            hw = max(hw, hw + (tr * 1.05 - hw) * k); mid = (t + b) / 2
            t = max(t, mid + tr * 0.62 * k); b = min(b, mid - tr * 0.62 * k)
        out.append((y, t, b, hw))
    return out
BODYP = body_profile()
def top_at(y):
    y = max(BODYP[-1][0], min(BODYP[0][0], y))
    for (y0, t0, b0, w0), (y1, t1, b1, w1) in zip(BODYP, BODYP[1:]):
        if y1 <= y <= y0: f = (y0 - y) / (y0 - y1); return t0 + (t1 - t0) * f, w0 + (w1 - w0) * f
    return BODYP[-1][1], BODYP[-1][3]

def build(lod):
    P = Part()
    NB = {0: 12, 1: 8, 2: 6}[lod]; NL = {0: 6, 1: 4, 2: 3}[lod]
    body = list(BODYP)
    if lod == 1: body = body[0:1] + body[1:14:2] + body[14:]
    if lod == 2: body = [body[i] for i in (0, 2, 5, 7, 9, 11, 13, 14)]
    rings = [(ring_yz(y, t, b, hw, NB, flat=0.15), spine_w(y)) for y, t, b, hw in body]
    loft(P, rings, lambda r, k, n: 'body:%d:%d:%d' % (r, k, n), cap0=True, cap1=False)
    last = rings[-1][0]
    mz = [(-1.00, 1.105, 0.97, 0.075), (-1.06, 1.085, 0.975, 0.062), (-1.11, 1.07, 0.98, 0.05)]
    if lod == 2: mz = mz[1:2]
    mrings = [(last, {'head': 1.0})] + [(ring_yz(y, t, b, hw, NB, flat=0.1), {'head': 1.0}) for y, t, b, hw in mz]
    loft(P, mrings, lambda r, k, n: 'muzzle', cap0=False, cap1=True)
    jw = [(-0.86, 0.985, 0.92, 0.09), (-0.97, 0.98, 0.94, 0.06), (-1.07, 0.985, 0.96, 0.045)]
    if lod == 2: jw = [jw[0], jw[2]]
    loft(P, [(ring_yz(y, t, b, hw, max(4, NB - 4)), {'jaw': 1.0}) for y, t, b, hw in jw], lambda r, k, n: 'jaw')
    hw_ = {'head': 1.0}
    for sx in (1, -1):
        # ears
        e = EARS
        if e['kind'] == 'tri':
            bc = Vector((sx * 0.093, -0.777, 1.175))
            base = [Vector((sx * 0.045, -0.79, 1.198)), Vector((sx * 0.14, -0.80, 1.15)), Vector((sx * 0.095, -0.74, 1.175))]
            base = [bc + (p - bc) * e['w'] for p in base]
            tip = bc + Vector((sx * 0.017 * e['out'] + sx * 0.03 * (e['out'] - 1), 0.007 * e['back'] + 0.03 * (e['back'] - 1), 0.105 * e['h']))
            ids = [P.add(p, hw_) for p in base]; ti = P.add(tip, hw_)
            for k in range(3):
                a, b = ids[k], ids[(k + 1) % 3]
                P.face([a, b, ti] if sx > 0 else [b, a, ti], 'ear_in' if k == 0 else 'ear')
            if e.get('tuft') and lod < 2:
                cone(P, tip - Vector((0, 0, 0.012)), tip + Vector((sx * 0.005, 0.0, 0.06 * e['h'])), 0.008, 3, hw_, 'tailtip')
        elif e['kind'] == 'stub':
            c = Vector((sx * 0.10, -0.78, 1.17)); up = Vector((sx * 0.35 * e.get('out', 1.0), 0.15, 1.0)).normalized()
            n = 5 if lod < 2 else 4
            r0 = ring_axis(c, up, 0.035 * e['w'], n, rx=0.022 * e['w'])
            r1 = ring_axis(c + up * 0.06 * e['h'], up, 0.030 * e['w'], n, rx=0.012 * e['w'])
            loft(P, [(r0, hw_), (r1, hw_)], lambda r, k, nn: 'ear_in' if (k in (0, 1) and sx < 0) or (k in (2, 3) and sx > 0) else 'ear', cap0=False, cap1=True)
        # eyes
        if lod < 2:
            if STYLE == 'gator': c = Vector((sx * 0.075, -0.86, 1.14)); n = Vector((sx * 0.5, -0.4, 0.75)).normalized()
            else: c = Vector((sx * 0.082, -0.895, 1.105)); n = Vector((sx * 0.6, -0.8, 0.15)).normalized()
            u = Vector((0, 0, 1)).cross(n).normalized() * 0.022; vv = n.cross(u).normalized() * 0.014
            ev = [P.add(c + u, hw_), P.add(c + vv, hw_), P.add(c - u, hw_), P.add(c - vv, hw_), P.add(c + n * 0.006, hw_)]
            for k in range(4):
                q = [ev[k], ev[(k + 1) % 4], ev[4]]
                P.face(q if sx < 0 else q[::-1], 'eye')
    # tail
    nseg = {0: len(PROF), 1: max(3, (len(PROF) + 1) // 2), 2: 3}[lod]
    ss = [PROF[i][0] for i in range(len(PROF))]
    if lod: ss = [ss[round(i * (len(ss) - 1) / (nseg - 1))] for i in range(nseg)]
    def tw(s):
        if s < 0.04: return {'hips': 0.5, 'tail1': 0.5}
        x = s * 3 - 0.5
        if x <= 0: return {'tail1': 1.0}
        if x >= 2: return {'tail3': 1.0}
        i = int(x); f = x - i
        return {('tail1', 'tail2', 'tail3')[i]: 1 - f, ('tail1', 'tail2', 'tail3')[i + 1]: f}
    trs = []
    nt = max(4, NB - 3) if TAIL['prof'] not in ('thin',) else max(3, NB - 6)
    flat = TAIL['prof'] == 'flat'
    for i, s in enumerate(ss):
        c = tail_at(s); r = tail_r(s) * TAIL['r']
        c = clamp_tail(c, r * (0.6 if flat else 1.0))
        ax = tail_at(min(1, s + 0.05)) - tail_at(max(0, s - 0.05))
        if TAIL['prof'] == 'paddle': trs.append((ring_axis(c, ax, r * (0.8 if s < 0.25 else 0.22), nt, rx=r * (1.0 if s < 0.25 else 1.9)), tw(s))); continue
        trs.append((ring_axis(c, ax, r * (0.6 if flat else 1.0), nt, rx=r * (1.0 if flat else 0.85)), tw(s)))
    def ttag(r, k, n):
        if TAIL['prof'] == 'ringed': return 'tailtip' if r >= len(trs) - 2 or r % 2 == 1 else 'tail'
        if TAIL['prof'] == 'tuft': return 'tailtip' if r >= len(trs) - 3 else 'tail'
        if TAIL['prof'] == 'paddle': return 'tailtip' if r >= 2 else 'tail'
        return 'tailtip' if r >= len(trs) - 2 else 'tail'
    loft(P, trs, ttag, cap0=True, cap1=True)
    # legs
    lw = LEGW / LEGY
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
        if lod == 2: fl = [fl[0], fl[2], fl[4], fl[5]]; hl = [hl[0], hl[2], hl[4], hl[6]]
        for leg, pawb in ((fl, 'fpaw.' + s), (hl, 'hpaw.' + s)):
            lr = []
            for i, (c, rx, ry, w) in enumerate(leg):
                nxt = leg[min(i + 1, len(leg) - 1)][0]; prv = leg[max(i - 1, 0)][0]
                k = 1.0 + (SHANK - 1.0) * min(1.0, max(0.0, (i - 1) / 2.0))   # thicker shanks for heavy animals
                lr.append((ring_axis(c, Vector(prv) - Vector(nxt), ry * lw * k, NL, rx=rx * k, up=Vector((1, 0, 0))), w))
            loft(P, lr, lambda r, k, n: ('legtop' if r <= 1 else ('legin' if (r >= 2 and 0.45 < k / n < 0.85) else 'leg')), cap0=True, cap1=False)
            py = leg[-1][0][1]; px = leg[-1][0][0]; pw = {pawb: 1.0}
            if FEET == 'hoof':
                bot = [(px - 0.03, py + 0.02, 0.0), (px + 0.03, py + 0.02, 0.0), (px + 0.026, py - 0.055, 0.0), (px - 0.026, py - 0.055, 0.0)]
                top = [(px - 0.028, py + 0.025, 0.06), (px + 0.028, py + 0.025, 0.06), (px + 0.022, py - 0.03, 0.05), (px - 0.022, py - 0.03, 0.05)]
                loft(P, [(bot, pw), (top, pw)], lambda r, k, n: 'hoof', cap0=True, cap1=True)
            else:
                wd = 0.05 if FEET == 'claw' else 0.042; ln = 0.085 if FEET == 'claw' else 0.075
                bot = [(px - wd, py + 0.03, 0.0), (px + wd, py + 0.03, 0.0), (px + wd * 0.95, py - ln, 0.0), (px - wd * 0.95, py - ln, 0.0)]
                top = [(px - wd * 0.83, py + 0.03, 0.07), (px + wd * 0.83, py + 0.03, 0.07), (px + wd * 0.71, py - ln * 0.8, 0.035), (px - wd * 0.71, py - ln * 0.8, 0.035)]
                loft(P, [(bot, pw), (top, pw)], lambda r, k, n: 'paw', cap0=True, cap1=True)
                if FEET == 'claw' and lod < 2:
                    for cx in (-0.6, 0, 0.6):
                        b0 = Vector((px + cx * wd * 0.8, py - ln * 0.95, 0.015))
                        cone(P, b0, b0 + Vector((0, -0.035, -0.012)), 0.008, 3, pw, 'claw')
    extras(P, lod)
    return P

def extras(P, lod):
    hw_ = {'head': 1.0}; n = 4 if lod < 2 else 3
    for sx in (1, -1):
        if 'antlers' in EXTRAS:
            k = ANTK
            beam = [Vector((sx * 0.05, -0.78, 1.19)), Vector((sx * 0.12, -0.72, 1.32)), Vector((sx * 0.21, -0.73, 1.43)),
                    Vector((sx * 0.25, -0.83, 1.52)), Vector((sx * 0.22, -0.97, 1.56))]
            b0 = beam[0]; beam = [b0 + (p - b0) * k for p in beam]
            tube(P, beam if lod < 2 else [beam[0], beam[2], beam[4]], 0.020, 0.007, n, hw_, 'antler')
            if lod < 2:
                for i, d in ((1, Vector((sx * 0.0, -0.06, 0.12))), (2, Vector((sx * 0.01, -0.02, 0.16))), (3, Vector((sx * -0.01, -0.01, 0.15)))):
                    cone(P, beam[i], beam[i] + d * k, 0.011, 3, hw_, 'antler')
        if 'palms' in EXTRAS:
            b0 = Vector((sx * 0.06, -0.78, 1.20)); b1 = Vector((sx * 0.20, -0.76, 1.24))
            tube(P, [b0, b1], 0.03, 0.026, n, hw_, 'antler', cap=False)
            # the palm: a broad flat blade, cupped forward, tines along its rim
            pr = [b1, b1 + Vector((sx * 0.14, 0.02, 0.10)), b1 + Vector((sx * 0.26, 0.0, 0.22))]
            rings = []
            for i, c in enumerate(pr):
                wdt = (0.05, 0.13, 0.16)[i]
                rings.append(([tuple(c + Vector((0, -wdt, 0.0))), tuple(c + Vector((0, 0, 0.012))), tuple(c + Vector((0, wdt * 0.6, 0.0))), tuple(c + Vector((0, 0, -0.012)))], hw_))
            loft(P, rings, lambda r, k, nn: 'antler', cap0=False, cap1=True)
            if lod < 2:
                tip0 = pr[2]
                for j in range(5):
                    yy = -0.15 + j * 0.065
                    b = tip0 + Vector((sx * -0.03 * abs(j - 2), yy, 0.0))
                    cone(P, b, b + Vector((sx * 0.05, yy * 0.3, 0.10)), 0.014, 3, hw_, 'antler')
        if 'bisonhorns' in EXTRAS:
            tube(P, [Vector((sx * 0.12, -0.80, 1.16)), Vector((sx * 0.20, -0.81, 1.18)), Vector((sx * 0.25, -0.83, 1.25)), Vector((sx * 0.24, -0.86, 1.31))], 0.032, 0.006, n, hw_, 'horn')
        if 'hodaghorns' in EXTRAS:
            tube(P, [Vector((sx * 0.07, -0.83, 1.19)), Vector((sx * 0.13, -0.90, 1.30)), Vector((sx * 0.14, -1.00, 1.38)), Vector((sx * 0.10, -1.09, 1.40))], 0.04, 0.006, n, hw_, 'horn')
        if 'prongs' in EXTRAS:   # 0.57: a pronghorn's black horns, each with its forward prong
            b0 = Vector((sx * 0.06, -0.79, 1.19)); tube(P, [b0, b0 + Vector((sx * 0.01, 0.0, 0.1)), b0 + Vector((sx * 0.0, 0.03, 0.2)), b0 + Vector((-sx * 0.02, 0.06, 0.24))], 0.022, 0.006, n, hw_, 'horn')
            cone(P, b0 + Vector((sx * 0.01, -0.005, 0.1)), b0 + Vector((sx * 0.01, -0.06, 0.13)), 0.012, 3, hw_, 'horn')
        if 'curlhorns' in EXTRAS:   # 0.57: a bighorn ram's horns, curling back, down and forward round the ears
            pts = []
            for k in range(7 if lod < 2 else 4):
                a = k / (6 if lod < 2 else 3) * math.pi * 1.45
                pts.append(Vector((sx * (0.07 + 0.05 * a / 4.5), -0.79 + 0.1 * math.sin(a) + 0.02, 1.2 + 0.1 * math.cos(a) - 0.08 + 0.08 * (1 - a / 4.5))))
            tube(P, pts, 0.05, 0.015, n, hw_, 'horn')
        if 'longhorns' in EXTRAS:   # 0.57: a Texas longhorn's spread, out to the sides and up at the tips
            b0 = Vector((sx * 0.07, -0.80, 1.17))
            tube(P, [b0, b0 + Vector((sx * 0.18, 0.02, 0.0)), b0 + Vector((sx * 0.38, 0.03, 0.03)), b0 + Vector((sx * 0.55, 0.0, 0.12)), b0 + Vector((sx * 0.6, -0.04, 0.22))], 0.03, 0.006, n, hw_, 'horn')
        if 'crown' in EXTRAS and lod < 2:   # 0.57: a horned toad's crown of spikes
            for a in (-0.5, 0.0, 0.5, 1.0):
                c = Vector((sx * (0.06 + 0.03 * a), -0.76 + 0.03 * a, 1.13)); cone(P, c, c + Vector((sx * 0.03, 0.06, 0.05)), 0.014, 3, hw_, 'horn')
        if 'tusks' in EXTRAS:
            tube(P, [Vector((sx * 0.055, -1.01, 0.975)), Vector((sx * 0.08, -1.00, 1.03)), Vector((sx * 0.09, -0.975, 1.075))], 0.014, 0.003, 3, hw_, 'tusk')
        if 'ruff' in EXTRAS and lod < 2:
            for dz in (0.0, -0.04):
                c = Vector((sx * 0.13, -0.84, 1.02 + dz)); cone(P, c, c + Vector((sx * 0.07, 0.02, -0.03)), 0.022, 3, hw_, 'cheek')
        if 'teeth' in EXTRAS and lod < 2:
            c = Vector((sx * 0.012, -1.10, 0.95)); cone(P, c + Vector((0, 0, 0.02)), c + Vector((0, -0.004, -0.04)), 0.01, 3, hw_, 'tusk')
    if 'beard' in EXTRAS:
        c = Vector((0, -0.80, 0.93)); bw = {'head': 1.0}
        tube(P, [c, c + Vector((0, 0.02, -0.08)), c + Vector((0, 0.05, -0.16))], 0.035, 0.012, n, bw, 'beard')
    if 'crest' in EXTRAS or 'spines' in EXTRAS or 'mane' in EXTRAS:
        big = 'spines' in EXTRAS; mane = 'mane' in EXTRAS
        ys = [-0.62 + i * 0.12 for i in range(11)] if lod < 2 else [-0.56 + i * 0.24 for i in range(5)]
        for y in ys:
            if y > 0.55: continue
            top, hw = top_at(y)
            if mane and y > -0.1: continue
            h = (0.10 if big else 0.05) * (1.0 - 0.5 * max(0, y) / 0.6)
            if mane: h = 0.06
            c = Vector((0, y, top - 0.01))
            cone(P, c, c + Vector((0, 0.05 if big else 0.03, h)), 0.035 if big else 0.02, 3, spine_w(y), 'spine' if big else ('mane' if mane else 'crest'))
        if big:   # down the tail too
            for s in (0.15, 0.4, 0.65):
                c = tail_at(s); r = tail_r(s) * TAIL['r'] * 0.6
                c = clamp_tail(c, r)
                c = Vector((c.x, c.y, c.z + r * 0.9))
                w = {'tail1': 1.0} if s < 0.33 else ({'tail2': 1.0} if s < 0.66 else {'tail3': 1.0})
                cone(P, c, c + Vector((0, 0.04, 0.07 * (1 - s * 0.6))), 0.03, 3, w, 'spine')
    if 'quills' in EXTRAS:   # 0.57: a porcupine's coat of quills over the back, rump and tail
        ys = [-0.55 + i * 0.09 for i in range(13)] if lod == 0 else [-0.55 + i * 0.14 for i in range(9)] if lod == 1 else [-0.5 + i * 0.25 for i in range(5)]
        for y in ys:
            top, hw = top_at(y)
            for a in ((-0.9, -0.45, 0.0, 0.45, 0.9) if lod < 2 else (-0.6, 0.0, 0.6)):
                c = Vector((math.sin(a) * hw * 0.9, y, top - 0.02 - (1 - math.cos(a)) * 0.12)); d = Vector((math.sin(a) * 0.6, 0.6, math.cos(a))).normalized()
                cone(P, c, c + d * 0.13, 0.018, 3, spine_w(y), 'spine')
    if 'ribs' in EXTRAS:   # 0.54: a ribcage showing through the flanks (the Hollow Stag, the Gaunt)
        ys = [-0.46 + i * 0.075 for i in range(7)] if lod < 2 else [-0.42 + i * 0.15 for i in range(4)]
        for y in ys:
            top, hw = top_at(y)
            for sx in (1, -1):
                pts = [Vector((sx * hw * 0.35, y, top + 0.006)), Vector((sx * hw * 1.04, y + 0.01, top - 0.09)), Vector((sx * hw * 1.1, y + 0.03, top - 0.2)), Vector((sx * hw * 0.85, y + 0.05, top - 0.32))]
                tube(P, pts if lod == 0 else [pts[0], pts[2], pts[3]], 0.014, 0.01, 3, spine_w(y), 'bone', cap=False)
        if lod < 2:   # the spine ridge
            for y in [-0.5 + i * 0.1 for i in range(9)]:
                top, hw = top_at(y); c = Vector((0, y, top - 0.005)); cone(P, c, c + Vector((0, 0.02, 0.035)), 0.02, 3, spine_w(y), 'bone')
    if 'ram' in EXTRAS:   # 0.55: a splintercat's battering-ram brow, a flat bony plate over the forehead and snout
        rings = []
        for yy, ww, zz in ((-0.80, 0.11, 1.20), (-0.92, 0.13, 1.17), (-1.04, 0.12, 1.11), (-1.12, 0.08, 1.04)):
            rings.append(([(-ww, yy, zz), (0, yy, zz + 0.035), (ww, yy, zz), (0, yy, zz - 0.015)], {'head': 1.0}))
        loft(P, rings, lambda r, k, nn: 'horn', cap0=True, cap1=True)
    if 'scutes' in EXTRAS and lod < 2:
        for y in [-0.6 + i * 0.1 for i in range(12)]:
            top, hw = top_at(y)
            for sx in (1, -1):
                c = Vector((sx * hw * 0.35, y, top - 0.005)); cone(P, c, c + Vector((0, 0.02, 0.03)), 0.022, 3, spine_w(y), 'scute')
        for s in (0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8):
            c = tail_at(s); r = tail_r(s) * TAIL['r'] * 0.6; c = clamp_tail(c, r); c = Vector((c.x, c.y, c.z + r))
            w = {'tail1': 1.0} if s < 0.33 else ({'tail2': 1.0} if s < 0.66 else {'tail3': 1.0})
            for sx in ((1, -1) if s < 0.4 else (0,)):
                cc = c + Vector((sx * r * 0.5, 0, 0)); cone(P, cc, cc + Vector((0, 0.02, 0.035)), 0.018, 3, w, 'scute')
    if 'shell' in EXTRAS:   # a snapping turtle's carapace: three keels of plates over the back
        ys = [0.62, 0.5, 0.36, 0.2, 0.04, -0.12, -0.28, -0.42, -0.54] if lod < 2 else [0.62, 0.36, 0.04, -0.28, -0.54]
        nsh = 10 if lod == 0 else 8 if lod == 1 else 6
        rings = []
        for y in ys:
            top, hw = top_at(y); f = 1.0 - ((y - 0.04) / 0.62) ** 2
            mid = top - 0.1
            pts = []
            for k in range(nsh):
                a = math.pi * k / (nsh - 1)   # half ring: over the back from side to side
                pts.append((math.cos(a) * hw * (1.25 + 0.25 * f), y, mid + math.sin(a) * (0.08 + 0.12 * f) + (0.025 if k in (nsh // 2 - 1, nsh // 2) else 0)))
            rings.append((pts, spine_w(y)))
        ids = [[P.add(p_, w) for p_ in pts] for pts, w in rings]
        for r in range(len(ids) - 1):
            for k in range(nsh - 1):
                P.face([ids[r][k], ids[r + 1][k], ids[r + 1][k + 1], ids[r][k + 1]], 'shell:%d:%d' % (r, k))
                P.face([ids[r][k], ids[r][k + 1], ids[r + 1][k + 1], ids[r + 1][k]], 'shell:%d:%d' % (r, k))   # the underside, so the rim reads from below
    if STYLE == 'gator' and lod < 2:   # teeth along the jaw line
        for sx in (1, -1):
            for y in (-0.92, -0.97, -1.02, -1.07):
                c = Vector((sx * (0.07 - (y + 0.92) * 0.25), y, 0.975)); cone(P, c + Vector((0, 0, 0.01)), c + Vector((sx * 0.004, 0, -0.025)), 0.008, 3, {'head': 1.0}, 'teeth')

# ---------------- coat colours and the tint mask ----------------
def mix(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
def jit(c, a=0.03): return tuple(max(0, min(1, v * (1 + rng.uniform(-a, a)))) for v in c)
EYE_MASK = 3 / 255   # 0.54: a mask of exactly 3/255 marks the eyes (too small to tint), so the corrupted shader can light them
MASK = {'eye': 0.0, 'nose': 0.0, 'claw': 0.0, 'tusk': 0.0, 'antler': 0.0, 'horn': 0.0, 'teeth': 0.0, 'hoof': 0.15, 'spine': 0.0,
        'ear_in': 0.35, 'belly': 0.55, 'cheek': 0.55, 'legin': 0.55, 'scute': 0.6, 'tailtip': 0.5, 'mark': 0.2, 'stripe': 0.25, 'paw': 0.7}
def tag_color(tag, c, nrm):
    """Returns (rgb, mask). c, nrm are the face centre and normal in wolf coordinates (before reshaping)."""
    p = PAL; y, z = c.y, c.z; x = c.x
    ring = -1
    if tag.startswith('body:'):
        _, ring, kk, nn = tag.split(':'); ring = int(ring); tag = 'body'
    if tag == 'eye': return p['eye'], EYE_MASK
    if tag == 'bone': return jit(p.get('bone', (0.86, 0.82, 0.72)), 0.05), 0
    if tag in ('claw', 'tusk', 'antler', 'horn', 'teeth', 'spine'):
        key = {'claw': 'claw', 'tusk': 'tusk', 'antler': 'antler', 'horn': 'horn', 'teeth': 'teeth', 'spine': 'spine'}[tag]
        base = p.get(key, p.get('tusk', (0.9, 0.86, 0.76)))
        return jit(mix(base, (0.25, 0.2, 0.15), 0.25 * max(0, -nrm.z)) if tag in ('antler', 'horn') else base, 0.04), 0
    if tag == 'scute': return jit(p.get('scute', p['back'])), MASK['scute']
    if tag.startswith('shell:'):
        _, r_, k_ = tag.split(':'); r_, k_ = int(r_), int(k_)
        return (jit(p['shell'], 0.06) if (r_ + k_ // 2) % 2 else jit(p.get('shell2', p['shell']), 0.06)), 0.8
    if tag == 'crest': return jit(p['back'], 0.05), 1
    if tag == 'mane': return jit(p.get('mane', p['back']), 0.06), 1
    if tag == 'beard': return jit(p.get('mane', p['head']), 0.05), 1
    if tag == 'ear_in': return jit(p['ear_in']), MASK['ear_in']
    if tag == 'ear': return jit(p['ear']), 1
    if tag == 'hoof': return jit(p['paw'], 0.05), MASK['hoof']
    if tag == 'paw': return jit(p['paw']), MASK['paw']
    if tag == 'tailtip': return jit(p['tailtip']), MASK['tailtip']
    if tag == 'tail':
        if 'whiterump' in PATTERN and nrm.z < -0.2: return jit(p['belly']), MASK['belly']
        if 'skunk' in PATTERN and nrm.z > 0.0: return jit(p['stripe']), 0.1
        if 'bands' in PATTERN and int((y + 3) * 9) % 3 == 0: return jit(p['back'], 0.04), 1
        if 'beads' in PATTERN and int((y + 3) * 12) % 2 == 0: return jit(p['bead']), 0.3
        return (jit(p['back']) if nrm.y > 0.3 or nrm.z > 0.3 else jit(p['side'] if abs(nrm.x) > 0.5 else p['side2'])), 1
    if tag == 'jaw':
        if STYLE == 'gator': return jit(p['belly']), MASK['belly']
        return jit(p['cheek'], 0.03), MASK['cheek']
    if tag == 'cheek': return jit(p['cheek']), MASK['cheek']
    if tag == 'muzzle':
        if 'skull' in PATTERN: return (p['nose'], 0) if y < -1.09 else (jit(p['bone'], 0.05), 0.15)
        if y < -1.09:
            if STYLE == 'boar': return jit(p['nose']), 0.3
            return p['nose'], 0
        if 'mask' in PATTERN and y > -0.99 and nrm.z > -0.2: return jit(p['mask']), 0.1
        if 'badgerhead' in PATTERN and abs(x) < 0.03 and nrm.z > 0.3: return jit(p['stripe']), 0.1
        if 'muzzleband' in PATTERN and y < -1.03 and nrm.z > 0.2: return jit(p['nose'], 0.1), 0.3
        if 'muzzleband' in PATTERN and y < -1.0: return jit(p['belly']), MASK['belly']
        if 'muzzlemark' in PATTERN and abs(nrm.x) > 0.6 and y < -1.04: return jit(p['ear']), 0.3
        return (jit(p['cheek'], 0.03) if nrm.z < -0.2 or (abs(nrm.x) > 0.7 and z < 1.02) else jit(p['muzzle'])), 0.8
    if tag == 'legin': return jit(p['legin'], 0.04), MASK['legin']
    if tag == 'legtop': return (jit(p['side']) if nrm.z < 0.4 else jit(p['side2'])), 1
    if tag == 'leg':
        if 'mane' in PATTERN and y < -0.3 and z > 0.4: return jit(p['mane'], 0.05), 1
        return jit(p['leg']), 1
    # body
    if 'beads' in PATTERN and nrm.z > -0.4 and ring >= 0 and (ring + int(kk) // 2) % 3 == 0: return jit(p['bead']), 0.3
    if 'skunk' in PATTERN and nrm.z > 0.3 and 0.03 < abs(x) < 0.12 and y < 0.5: return jit(p['stripe']), 0.1
    if 'sideband' in PATTERN and abs(nrm.x) > 0.4 and -0.45 < y < 0.45 and top_at(y)[0] - 0.16 < z < top_at(y)[0] - 0.07: return jit(p['stripe']), 0.3
    if 'tigerstripes' in PATTERN and ring >= 0 and ring % 2 == 1 and nrm.z > -0.35 and -0.70 < y < 0.58:
        return jit(p['stripe']), MASK['stripe']
    if 'spots' in PATTERN and abs(nrm.x) > 0.3 and nrm.z > -0.35 and -0.62 < y < 0.5 and rng.random() < 0.13: return jit(p['spot']), MASK['mark']
    if 'collar' in PATTERN and -0.62 < y < -0.48 and nrm.z < 0.6: return jit(p['collar']), 0.35
    if 'chestblaze' in PATTERN and -0.62 < y < -0.45 and nrm.z < -0.3: return jit((0.75, 0.68, 0.55)), 0.3
    if y < -0.70:  # head
        if 'skull' in PATTERN:
            if -0.93 < y < -0.84 and z > 1.04 and abs(x) > 0.045: return jit(p.get('socket', (0.05, 0.04, 0.04)), 0.05), 0
            return jit(p['bone'], 0.05), 0.15
        if 'mask' in PATTERN and y < -0.84 and z > 1.03 and abs(nrm.x) > 0.25: return jit(p['mask']), 0.1
        if 'badgerhead' in PATTERN:
            if abs(x) < 0.035 and nrm.z > 0.2: return jit(p['stripe']), 0.1
            if abs(nrm.x) > 0.6 and z < 1.09: return jit(p['stripe']), 0.1
            return jit(p['head']), 0.4
        if 'throatpatch' in PATTERN and nrm.z < -0.3 and y > -0.8: return jit(p['belly']), MASK['belly']
        if nrm.z < -0.3 or (abs(nrm.x) > 0.6 and z < 1.04 and y < -0.78): return jit(p['cheek'], 0.03), MASK['cheek']
        if y < -0.88 and nrm.z > 0.4: return jit(p['muzzle']), 0.9
        return jit(p['head']), 1
    if 'mane' in PATTERN and y < -0.15 and nrm.z > -0.6: return jit(mix(p['mane'], p['back'], 0.2 * rng.random()), 0.06), 1
    if 'whiterump' in PATTERN and y > 0.52 and nrm.y > 0.4: return jit(p['belly']), MASK['belly']
    if nrm.z < -0.45: return jit(p['belly'], 0.04), MASK['belly']
    if y < -0.52 and nrm.z < 0.1: return (jit(p['belly']) if nrm.z < -0.15 else jit(p['side'])), (MASK['belly'] if nrm.z < -0.15 else 1)
    if 'bands' in PATTERN and nrm.z > 0.2 and int((y + 3) * 9) % 3 == 0: return jit(p['back'], 0.04), 1
    gz_ = 0.08 if 'grizzled' in PATTERN else 0.04
    if nrm.z > 0.55 and -0.62 < y < 0.50: return jit(p['back'], gz_ + 0.01), 1
    if nrm.z > 0.2 and -0.62 < y < 0.50: return jit(p['side2'], gz_), 1
    return jit(p['side'], gz_ - 0.005), 1

MAT = bpy.data.materials.new(NAME + 'Coat')
MAT.use_nodes = True
nt = MAT.node_tree
bsdf = nt.nodes.get('Principled BSDF')
attr = nt.nodes.new('ShaderNodeVertexColor'); attr.layer_name = 'Col'
nt.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.92
bsdf.inputs['Metallic'].default_value = 0.0

def muzzle_prewarp(P):
    """Lengthen, widen and deepen the muzzle (everything on the head forward of the eyes)."""
    for i, v in enumerate(P.v):
        w = P.w[i]
        if ('head' in w or 'jaw' in w) and v.y < -0.90 and not any(k.startswith('tail') for k in w):
            P.v[i] = Vector((v.x * MUZW, -0.90 + (v.y + 0.90) * MUZ, 0.985 + (v.z - 0.985) * MUZZ + (0.02 * (MUZZ - 1) if v.z > 0.985 else 0)))

def to_object(P, name):
    muzzle_prewarp(P)
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in P.v], [], P.f)
    me.validate(); me.update()
    obj = bpy.data.objects.new(name, me)
    scene.collection.objects.link(obj)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    for poly in me.polygons: poly.use_smooth = False
    ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    tags = P.c
    for pi, poly in enumerate(me.polygons):
        col, mask = tag_color(tags[pi], poly.center, poly.normal)
        for li in poly.loop_indices: ca.data[li].color_srgb = (col[0], col[1], col[2], mask)
    me.color_attributes.active_color = ca
    # reshape through the warped bones (linear blend of each vertex's bone matrices)
    for vi, v in enumerate(me.vertices):
        w = P.w[vi]; tot = sum(w.values()); acc = Vector((0, 0, 0))
        for b, val in w.items(): acc += (M0[b] @ Vector(P.v[vi])) * (val / tot)
        v.co = acc
    me.update()
    for vi, w in enumerate(P.w):
        for b, val in w.items():
            vg = obj.vertex_groups.get(b) or obj.vertex_groups.new(name=b)
            vg.add([vi], val, 'REPLACE')
    obj.parent = arm
    mod = obj.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
    obj.data.materials.append(MAT)
    return obj

LODS = []
for lod in (0, 1, 2):
    rng.seed(7 + lod)
    o = to_object(build(lod), '%s_LOD%d' % (NAME, lod))
    tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    print('LOD%d tris %d verts %d' % (lod, tris, len(o.data.vertices)))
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
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, NAME + '.blend'))
import json
json.dump(dict(height=HEIGHT, length=LENGTH, stride=SP.get('stride', 1.0), ref=SP.get('ref', 0x808080), style=STYLE),
          open(os.path.join(OUT, NAME + '_meta.json'), 'w'))
print('EXPORTED', NAME)
