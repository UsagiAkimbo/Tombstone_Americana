# Sundown Reach (0.60): the player, a heroic-scale man and woman modelled, rigged, unwrapped and animated in Blender.
# Usage: python3 -c "import sys;sys.argv=['b','--',OUT,'m'];exec(open('build_human.py').read())"   (m or f)
#
# Heroic scale, the way World of Warcraft draws its people: a big head (6.8 heads tall), broad shoulders, thick
# forearms, big hands and feet, so a rider reads at a distance and gear reads on the body.
# Everything is lofted from rings along a 22-bone skeleton with explicit weights, and every face is unwrapped into
# one 512 px atlas laid out like WoW's character texture: head, torso, arms, hands, legs and feet each get a band,
# wrapped around the body with the front in the middle, so the game paints skin, faces and clothing straight into it.
# Hair styles, beards and clothing pieces (duster, robe, boot shafts, gauntlet cuffs, bandana, mask) are separate
# meshes on the same skeleton; the game picks which to show (WoW calls them geosets) and merges them into one mesh.
# Faces carry shape keys (nose, lips, cheekbones, jaw, brow, eyelids) and the body two builds (heavy, lean); the game
# bakes the chosen mix into the mesh once. Clips: idle, walk, run, swing, shoot1 (pistol), shoot2 (long gun), cast,
# death and ride. Faces -Y in Blender (= +Z in the game).
import bpy, bmesh, math, random, sys, os, json
from mathutils import Vector, Matrix, Quaternion

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['/tmp/human', 'm']
OUT, SEX = ARGS[0], ARGS[1]
LODQ = int(ARGS[2]) if len(ARGS) > 2 else 0
os.makedirs(OUT, exist_ok=True)
MALE = SEX == 'm'
rng = random.Random(11 if MALE else 12)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24
TAU = 2 * math.pi
S, C = math.sin, math.cos
clamp = lambda x, a=0.0, b=1.0: max(a, min(b, x))
smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(clamp(x))

# ---------------- proportions ----------------
FZ = 1.0 if MALE else 0.94          # height
SW = 1.0 if MALE else 0.84          # shoulder width
HW = 1.0 if MALE else 1.07          # hip width
LR = 1.0 if MALE else 0.80          # limb radius
Z = lambda z: z * FZ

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
JOINT = {}
for s, sx in (('L', 1), ('R', -1)):
    # 0.61 WoW's heroic build: the man's arms hang out from big lats and shoulders; the woman's stay close to her hips
    if MALE: sh = (sx * 0.315, 0.01, Z(1.79)); el = (sx * 0.41, 0.04, Z(1.43)); wr = (sx * 0.46, 0.0, Z(1.13)); ht = (sx * 0.49, -0.02, Z(0.91))
    else: sh = (sx * 0.265, 0.01, Z(1.79)); el = (sx * 0.325, 0.03, Z(1.43)); wr = (sx * 0.365, 0.0, Z(1.13)); ht = (sx * 0.385, -0.02, Z(0.92))
    hp = (sx * 0.11 * HW, 0, Z(1.08)); kn = (sx * (0.12 if MALE else 0.108), 0.0, Z(0.62)); an = (sx * (0.12 if MALE else 0.105), 0.02, Z(0.12))
    toe = (an[0], -0.16, Z(0.03))
    JOINT.update({'sh' + s: sh, 'el' + s: el, 'wr' + s: wr, 'ht' + s: ht, 'hp' + s: hp, 'kn' + s: kn, 'an' + s: an, 'toe' + s: toe})
    BONES += [('clav.' + s, 'chest', (sx * 0.05, 0, Z(1.80)), sh), ('upperarm.' + s, 'clav.' + s, sh, el), ('forearm.' + s, 'upperarm.' + s, el, wr),
              ('hand.' + s, 'forearm.' + s, wr, ht), ('thigh.' + s, 'hips', hp, kn), ('shin.' + s, 'thigh.' + s, kn, an), ('foot.' + s, 'shin.' + s, an, toe)]
BINFO = {b[0]: b for b in BONES}
arm_data = bpy.data.armatures.new('HumanRig')
arm = bpy.data.objects.new('HumanRig', arm_data)
scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for name, parent, h, t in BONES:
    eb = arm_data.edit_bones.new(name); eb.head, eb.tail = Vector(h), Vector(t); eb.roll = 0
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

def norm_w(w):
    t = sum(w.values()) or 1.0
    return {k: v / t for k, v in w.items() if v > 1e-4}

def grid(P, pts, uvs, wts, wrap=True, kinds=None, flip=False):
    """pts[r][k]: rows of points (r along the part, k around). Quads between rows; uvs[r][k] (u, v) with a seam
    handled by giving the closing column its own u."""
    rows = len(pts); n = len(pts[0])
    ids = [[P.add(pts[r][k], wts[r][k], kinds[r][k] if kinds else None) for k in range(n)] for r in range(rows)]
    for r in range(rows - 1):
        for k in range(n if wrap else n - 1):
            k2 = (k + 1) % n
            uk, uk2 = uvs[r][k], uvs[r][k2]
            q = [ids[r][k], ids[r][k2], ids[r + 1][k2], ids[r + 1][k]]
            u = [uvs[r][k], uvs[r][k2], uvs[r + 1][k2], uvs[r + 1][k]]
            if wrap and k2 == 0:   # the seam: push the wrapped corners past the end of the band
                du = uk[0] - uk2[0]
                u = [u[0], (u[1][0] + du + (uk[0] - uvs[r][k - 1][0] if k > 0 else 0), u[1][1]), (u[2][0] + du + (uk[0] - uvs[r][k - 1][0] if k > 0 else 0), u[2][1]), u[3]]
            if flip: q = q[::-1]; u = u[::-1]
            P.face(q, u)
    return ids

def cap(P, ring_ids, center, w, uv_c, uv_ring, flip=False):
    ci = P.add(center, w)
    n = len(ring_ids)
    for k in range(n):
        k2 = (k + 1) % n
        q = [ci, ring_ids[k2], ring_ids[k]]; u = [uv_c, uv_ring[k2], uv_ring[k]]
        if flip: q = q[::-1]; u = u[::-1]
        P.face(q, u)

def sel(a, p):
    """signed superellipse coordinate"""
    c = abs(a) ** (2.0 / p)
    return c if a >= 0 else -c

def ring_body(z, hw, df, db, n, p=2.6, cx=0.0, cy=0.0):
    pts, angs = [], []
    for k in range(n):
        a = -math.pi + TAU * (k + 0.5) / n
        sa, ca = S(a), C(a)
        x = cx + hw * sel(sa, p)
        d = df if ca > 0 else db
        y = cy - d * sel(ca, p if ca > 0 else 2.3)
        pts.append(Vector((x, y, z))); angs.append(a)
    return pts, angs

def frame(axis, side):
    """an orthonormal frame around a limb axis: e1 points to the body's outside, e2 to the front"""
    ax = Vector(axis).normalized()
    front = Vector((0, -1, 0)) if abs(ax.y) < 0.9 else Vector((0, 0, 1))
    e2 = (front - ax * front.dot(ax)).normalized()
    e1 = e2.cross(ax).normalized()
    if e1.x * side < 0: e1 = -e1
    return ax, e1, e2

def ring_limb(center, axis, side, rx, rf, n, rb=None):
    ax, e1, e2 = frame(axis, side)
    rb = rb if rb is not None else rf
    pts, angs = [], []
    for k in range(n):
        a = -math.pi + TAU * (k + 0.5) / n
        sa, ca = S(a), C(a)
        r2 = rf if ca > 0 else rb
        p = Vector(center) + e1 * (rx * sa) + e2 * (r2 * ca)
        pts.append(p); angs.append(a)
    return pts, angs

QUAL = {0: dict(nb=18, nl=12, nh=20, nf=10, nhand=10), 1: dict(nb=10, nl=6, nh=10, nf=6, nhand=6)}[LODQ]

# ---------------- torso ----------------
if MALE:
    # 0.61 a deep chest, wide lats and a narrow waist (WoW's V), and trapezius sloping up into a thick neck
    TORSO = [(1.00, 0.13, 0.10, 0.13), (1.08, 0.21, 0.13, 0.16), (1.18, 0.215, 0.13, 0.175), (1.28, 0.19, 0.125, 0.14), (1.38, 0.205, 0.14, 0.13),
             (1.48, 0.245, 0.16, 0.14), (1.58, 0.295, 0.185, 0.165), (1.68, 0.31, 0.195, 0.18), (1.77, 0.29, 0.165, 0.17), (1.84, 0.205, 0.125, 0.14), (1.89, 0.125, 0.10, 0.11)]
else:
    # 0.61 an hourglass: full hips and seat, a small waist, the bust, narrower shoulders and a slim neck
    TORSO = [(1.00, 0.12, 0.10, 0.12), (1.08, 0.21, 0.13, 0.17), (1.18, 0.22, 0.135, 0.19), (1.28, 0.19, 0.12, 0.14), (1.38, 0.152, 0.105, 0.10),
             (1.48, 0.163, 0.115, 0.10), (1.58, 0.198, 0.172, 0.11), (1.66, 0.218, 0.165, 0.12), (1.75, 0.228, 0.125, 0.125), (1.84, 0.175, 0.09, 0.10), (1.89, 0.066, 0.062, 0.062)]

def torso_w(p):
    z = p.z / FZ
    if z < 1.16: w = {'hips': 1.0}
    elif z < 1.36: t = smooth((z - 1.16) / 0.20); w = {'hips': 1 - t, 'spine': t}
    elif z < 1.50: w = {'spine': 1.0}
    elif z < 1.64: t = smooth((z - 1.50) / 0.14); w = {'spine': 1 - t, 'chest': t}
    elif z < 1.83: w = {'chest': 1.0}
    else: w = {'chest': 0.5, 'neck': 0.5}
    ax = abs(p.x) / SW
    if z > 1.62 and ax > 0.18:   # the shoulders follow the arm a little
        side = 'L' if p.x > 0 else 'R'; k = clamp((ax - 0.18) / 0.12) * clamp((z - 1.62) / 0.12) * 0.55
        w = {b: v * (1 - k) for b, v in w.items()}; w['upperarm.' + side] = w.get('upperarm.' + side, 0) + k * 0.6; w['clav.' + side] = w.get('clav.' + side, 0) + k * 0.4
    if z < 1.14 and abs(p.x) > 0.06:   # the seat follows the thighs a little
        side = 'L' if p.x > 0 else 'R'; k = clamp((1.14 - z) / 0.12) * 0.45
        w = {b: v * (1 - k) for b, v in w.items()}; w['thigh.' + side] = k
    return norm_w(w)

def torso_rows(inflate=0.0, z0=None, z1=None, scale=1.0):
    rows, uvs, angs = [], [], []
    zs = [t[0] for t in TORSO]
    for (z, hw, df, db) in TORSO:
        if z0 is not None and z < z0: continue
        if z1 is not None and z > z1: continue
        pts, an = ring_body(Z(z), hw * HW ** (1 if z < 1.3 else 0) * (SW if z > 1.5 and MALE is False and False else 1) + inflate, df + inflate, db + inflate, QUAL['nb'])
        rows.append(pts); angs.append(an)
    return rows, angs

def build_torso(P):
    rows, angs = torso_rows()
    zb, zt = Z(TORSO[0][0]), Z(TORSO[-1][0])
    uvs = [[uv_cyl('torso', a, (r[0].z - zb) / (zt - zb)) for a in an] for r, an in zip(rows, angs)]
    wts = [[torso_w(p) for p in r] for r in rows]
    ids = grid(P, rows, uvs, wts)
    cap(P, ids[0], Vector((0, 0, zb - 0.02)), {'hips': 1.0}, uv_cyl('torso', 0, 0), uvs[0], flip=True)
    cap(P, ids[-1], Vector((0, 0, zt + 0.01)), {'neck': 1.0}, uv_cyl('torso', 0, 1), uvs[-1])

# ---------------- limbs ----------------
def lerp(a, b, t): return Vector(a).lerp(Vector(b), t)

def limb_tube(P, segs, side, reg_split, weight_fn, n, kind='arm', closed=(True, True)):
    """segs: list of (center, axis, rx, rf, rb, region, t_in_region)"""
    rows, uvs, wts, kinds = [], [], [], []
    for (c, ax, rx, rf, rb, reg, t) in segs:
        pts, an = ring_limb(c, ax, 1 if side == 'L' else -1, rx, rf, n, rb)
        rows.append(pts); uvs.append([uv_cyl(reg, a, t) for a in an]); wts.append([weight_fn(p, c) for p in pts]); kinds.append([kind] * n)
    ids = grid(P, rows, uvs, wts, kinds=kinds)
    if closed[0]: cap(P, ids[0], sum(rows[0], Vector()) / n, wts[0][0], uvs[0][0], uvs[0])
    if closed[1]: cap(P, ids[-1], sum(rows[-1], Vector()) / n, wts[-1][0], uvs[-1][0], uvs[-1], flip=True)
    return rows, ids

def arm_segs(side, inflate=0.0, start=-0.07, end=0.31, region=('uarm', 'larm'), cuff=0.0):
    sh, el, wr = Vector(JOINT['sh' + side]), Vector(JOINT['el' + side]), Vector(JOINT['wr' + side])
    ua, fa = (el - sh), (wr - el)
    lu, lf = ua.length, fa.length
    if MALE:   # 0.61 round deltoids, a big biceps, forearms thick below the elbow that taper to the wrist (WoW's heroic arm)
        UP = [(-0.07, 0.092, 0.095), (0.0, 0.132, 0.128), (0.07, 0.13, 0.12), (0.15, 0.102, 0.112), (0.25, 0.09, 0.098), (0.33, 0.076, 0.08)]
        LO = [(0.04, 0.086, 0.08), (0.09, 0.097, 0.087), (0.17, 0.082, 0.072), (0.26, 0.062, 0.05), (0.31, 0.055, 0.044)]
    else:      # slim and toned
        UP = [(-0.07, 0.058, 0.06), (0.0, 0.084, 0.082), (0.07, 0.08, 0.076), (0.15, 0.068, 0.068), (0.25, 0.063, 0.063), (0.33, 0.055, 0.057)]
        LO = [(0.04, 0.058, 0.056), (0.10, 0.062, 0.055), (0.20, 0.05, 0.044), (0.29, 0.042, 0.034), (0.31, 0.039, 0.031)]
    UP = [(d * lu / 0.37, rx, rf) for d, rx, rf in UP]; LO = [(d * lf / 0.30, rx, rf) for d, rx, rf in LO]
    segs = []
    for d, rx, rf in UP:
        if d < start * lu / 0.37 - 1e-6: continue
        c = sh + ua.normalized() * d if d >= 0 else sh + Vector((-0.08 * (1 if side == 'L' else -1) * SW, 0, 0.05)) * (-d / 0.07)
        segs.append((c, ua, rx + inflate, rf + inflate, rf + inflate, region[0], 1 - (d - UP[0][0]) / (UP[-1][0] - UP[0][0])))
    for i, (d, rx, rf) in enumerate(LO):
        if d > end * lf / 0.30 + 1e-6: continue
        fl = cuff * clamp((d - 0.15 * lf / 0.3) / (0.14 * lf / 0.3)) if cuff else 0
        segs.append((el + fa.normalized() * d, fa, rx + inflate + fl, rf + inflate + fl, rf + inflate + fl, region[1], 1 - (d - LO[0][0]) / (LO[-1][0] - LO[0][0])))
    return segs

def arm_w(side):
    def w(p, c):
        sh, el, wr = Vector(JOINT['sh' + side]), Vector(JOINT['el' + side]), Vector(JOINT['wr' + side])
        ua = el - sh; t = (p - sh).dot(ua.normalized()) / ua.length
        if t < 0.08: k = clamp(-t / 0.2 + 0.4); return norm_w({'upperarm.' + side: 1 - k, 'clav.' + side: k * 0.6, 'chest': k * 0.4})
        if t < 0.88: return {'upperarm.' + side: 1.0}
        fa = wr - el; s = (p - el).dot(fa.normalized()) / fa.length
        if s < 0.12: k = smooth((s + 0.12) / 0.24); return norm_w({'upperarm.' + side: 1 - k, 'forearm.' + side: k})
        if s < 0.92: return {'forearm.' + side: 1.0}
        k = smooth((s - 0.92) / 0.12); return norm_w({'forearm.' + side: 1 - k, 'hand.' + side: k})
    return w

def build_arm(P, side):
    limb_tube(P, arm_segs(side), side, None, arm_w(side), QUAL['nl'], 'arm')

def build_hand(P, side):
    sx = 1 if side == 'L' else -1
    wr, ht = Vector(JOINT['wr' + side]), Vector(JOINT['ht' + side])
    ax = (ht - wr).normalized()
    _, e1, e2 = frame(ax, sx)
    L = (ht - wr).length / 0.21
    # rings along the hand: (distance, half width across the palm (front/back), half thickness (out/in), curl toward the palm)
    # 0.61 the palm to the knuckles, then four fingers: WoW's hands are big, so a fist and a gun grip read from far off
    R = [(-0.01, 0.045, 0.034, 0), (0.04, 0.056, 0.032, 0), (0.09, 0.06, 0.031, 0), (0.12, 0.057, 0.029, 0.004)]
    k = 1.55 if MALE else 1.3
    rows, uvs, wts = [], [], []
    n = QUAL['nhand']
    for i, (d, wf, th, cu) in enumerate(R):
        c = wr + ax * d * L * k - e1 * cu * k
        pts = []; uu = []
        for j in range(n):
            a = -math.pi + TAU * (j + 0.5) / n
            pts.append(c + e2 * (wf * k * sel(C(a), 2.8)) + e1 * (th * k * sel(S(a), 2.4)))
            uu.append(uv_cyl('hand', a, 1 - i / (len(R) - 1)))
        rows.append(pts); uvs.append(uu)
        wts.append([norm_w({'hand.' + side: 1.0, 'forearm.' + side: 0.3}) if i == 0 else {'hand.' + side: 1.0}] * n)
    ids = grid(P, rows, uvs, wts, kinds=[['hand'] * n] * len(rows))
    cap(P, ids[-1], sum(rows[-1], Vector()) / n, {'hand.' + side: 1.0}, uvs[-1][0], uvs[-1], flip=True)
    # the fingers: index to little finger across the palm, each a little shorter, curled toward the palm
    kn = wr + ax * 0.12 * L * k - e1 * 0.004 * k
    nfs = 5 if LODQ == 0 else 4
    for fi, (off, ln, rr) in enumerate([(-0.038, 0.088, 0.0155), (-0.0125, 0.094, 0.0158), (0.0125, 0.088, 0.015), (0.036, 0.072, 0.0132)]):
        base = kn + e2 * off * k
        # 0.62 curled into a loose fist (riders nearly always hold something): each knuckle bends toward the palm
        pts = [base]
        for frac, th in ((0.45, 1.2), (0.31, 2.35), (0.24, 3.05)):
            pts.append(pts[-1] + (ax * math.cos(th) - e1 * math.sin(th)) * ln * k * frac)
        segs = []
        for j, pnt in enumerate(pts):
            d = (pts[min(j + 1, 3)] - pts[max(j - 1, 0)]).normalized()
            r = rr * k * (1 - 0.25 * j / 3)
            segs.append((pnt, d, r, r * 0.9, r * 0.9, 'hand', 0.2 - j * 0.05))
        limb_tube(P, segs, side, None, lambda p, c: {'hand.' + side: 1.0}, nfs, 'hand', (False, True))
    # the thumb, on the front of the hand, closing over the curled fingers
    t0 = wr + ax * 0.045 * L * k - e2 * 0.045 * k - e1 * 0.01 * k
    tdir = (ax * 0.62 - e2 * 0.25 - e1 * 0.74).normalized()
    segs = []
    for i, (d, r) in enumerate([(0.0, 0.022), (0.035, 0.02), (0.07, 0.017), (0.09, 0.012)]):
        segs.append((t0 + tdir * d * k, tdir, r * k, r * k, r * k, 'hand', 0.15 - i * 0.03))
    limb_tube(P, segs, side, None, lambda p, c: {'hand.' + side: 1.0}, 6, 'hand', (True, True))

def leg_segs(side, inflate=0.0, start=-0.11, end=1.0, region=('uleg', 'lleg'), flare=0.0):
    hp, kn, an = Vector(JOINT['hp' + side]), Vector(JOINT['kn' + side]), Vector(JOINT['an' + side])
    th, sh = kn - hp, an - kn
    lt, ls = th.length, sh.length
    if MALE:   # 0.61 heavy thighs with the quadriceps forward, a narrow knee, a big calf behind, a slim ankle
        UP = [(-0.11, 0.135, 0.14, 0.14), (0.0, 0.14, 0.145, 0.14), (0.12, 0.13, 0.137, 0.12), (0.25, 0.112, 0.124, 0.10), (0.38, 0.086, 0.094, 0.082), (0.46, 0.074, 0.08, 0.078)]
        LO = [(0.05, 0.076, 0.078, 0.08), (0.14, 0.092, 0.078, 0.125), (0.25, 0.077, 0.068, 0.094), (0.38, 0.056, 0.055, 0.056), (0.49, 0.05, 0.05, 0.05)]
    else:      # long legs, full at the top, a shapely calf and fine ankles
        UP = [(-0.11, 0.125, 0.13, 0.14), (0.0, 0.125, 0.125, 0.13), (0.12, 0.11, 0.11, 0.105), (0.25, 0.093, 0.093, 0.09), (0.38, 0.075, 0.077, 0.075), (0.46, 0.066, 0.07, 0.068)]
        LO = [(0.05, 0.064, 0.066, 0.068), (0.14, 0.068, 0.062, 0.088), (0.25, 0.058, 0.055, 0.068), (0.38, 0.045, 0.045, 0.046), (0.49, 0.041, 0.041, 0.041)]
    f = 1.0
    segs = []
    for d, rx, rf, rb in UP:
        dd = d * lt / 0.46
        if d < start - 1e-6: continue
        segs.append((hp + th.normalized() * dd, th, rx * f + inflate, rf * f + inflate, rb * f + inflate, region[0], 1 - (d - UP[0][0]) / (UP[-1][0] - UP[0][0])))
    for d, rx, rf, rb in LO:
        dd = d * ls / 0.50
        if d / 0.49 > end + 1e-6: continue
        fl = flare * clamp(1 - d / 0.2)
        segs.append((kn + sh.normalized() * dd, sh, rx * f + inflate + fl, rf * f + inflate + fl, rb * f + inflate + fl, region[1], 1 - (d - LO[0][0]) / (LO[-1][0] - LO[0][0])))
    return segs

def leg_w(side):
    def w(p, c):
        hp, kn, an = Vector(JOINT['hp' + side]), Vector(JOINT['kn' + side]), Vector(JOINT['an' + side])
        th = kn - hp; t = (p - hp).dot(th.normalized()) / th.length
        if t < 0.1: k = clamp(0.5 - t * 4); return norm_w({'thigh.' + side: 1 - k * 0.6, 'hips': k * 0.6})
        if t < 0.9: return {'thigh.' + side: 1.0}
        sh = an - kn; s = (p - kn).dot(sh.normalized()) / sh.length
        if s < 0.1: k = smooth((s + 0.1) / 0.2); return norm_w({'thigh.' + side: 1 - k, 'shin.' + side: k})
        if s < 0.92: return {'shin.' + side: 1.0}
        return norm_w({'shin.' + side: 0.5, 'foot.' + side: 0.5})
    return w

def build_leg(P, side):
    limb_tube(P, leg_segs(side), side, None, leg_w(side), QUAL['nl'], 'leg', (False, False))

FOOT = [(0.075, 0.045, 0.14, 0.0), (0.045, 0.052, 0.155, 0.0), (0.0, 0.056, 0.145, 0.0), (-0.06, 0.06, 0.11, 0.0), (-0.12, 0.06, 0.08, 0.0), (-0.17, 0.054, 0.066, 0.002), (-0.205, 0.04, 0.05, 0.008)]
def build_foot(P, side, inflate=0.0, reg='foot', kind='foot', top=1.0):
    an = Vector(JOINT['an' + side]); k = 1.30 if MALE else 1.04   # 0.61 big feet, as WoW's
    n = QUAL['nf'] + 2
    rows, uvs, wts = [], [], []
    for i, (y, hw, zt, zb) in enumerate(FOOT):
        cz = Z((zt + zb) / 2) * (1 if MALE else 0.96); hz = Z((zt - zb) / 2) * k + inflate; hx = hw * k + inflate
        pts = []; uu = []
        for j in range(n):
            a = -math.pi + TAU * (j + 0.5) / n
            pts.append(Vector((an.x + hx * sel(S(a), 2.4), an.y + y * k, cz + hz * sel(C(a), 2.4) + (inflate * 0.3 if C(a) < 0 else 0))))
            uu.append(uv_cyl(reg, a, 1 - i / (len(FOOT) - 1)))
        rows.append(pts); uvs.append(uu)
        wts.append([norm_w({'foot.' + side: 1.0, 'shin.' + side: 0.25}) if i <= 1 else {'foot.' + side: 1.0}] * n)
    ids = grid(P, rows, uvs, wts, kinds=[[kind] * n] * len(rows), flip=True)
    cap(P, ids[0], sum(rows[0], Vector()) / n, wts[0][0], uvs[0][0], uvs[0])
    cap(P, ids[-1], sum(rows[-1], Vector()) / n, wts[-1][0], uvs[-1][0], uvs[-1], flip=True)

# ---------------- neck and head ----------------
NECK_R = 0.104 if MALE else 0.06   # 0.61 a bull neck for him, a slender one for her

def build_neck(P):
    r = NECK_R
    rows, uvs, wts = [], [], []
    n = QUAL['nl']
    for i, z in enumerate([1.80, 1.87, 1.93, 2.00]):
        pts, an = ring_body(Z(z), r * (1.08 if i == 0 else 1), r * 0.95, r, n, 2.2, 0, -0.005)
        rows.append(pts); uvs.append([uv_cyl('head', a, -0.08 + i * 0.04) for a in an])
        w = {'chest': 0.6, 'neck': 0.4} if i == 0 else {'neck': 1.0} if i < 3 else {'neck': 0.4, 'head': 0.6}
        wts.append([w] * n)
    grid(P, rows, uvs, wts, kinds=[['neck'] * n] * 4)

if MALE:
    # 0.61 a square jaw and a heavy brow, as WoW's human man
    HEAD = [(1.95, 0.07, 0.07, 0.07), (1.97, 0.102, 0.12, 0.078), (2.01, 0.116, 0.123, 0.105), (2.05, 0.118, 0.124, 0.118), (2.09, 0.118, 0.122, 0.124),
            (2.13, 0.121, 0.118, 0.128), (2.17, 0.122, 0.127, 0.13), (2.21, 0.115, 0.107, 0.128), (2.25, 0.10, 0.088, 0.113), (2.28, 0.076, 0.062, 0.085), (2.297, 0.04, 0.03, 0.045)]
else:
    HEAD = [(1.95, 0.055, 0.058, 0.058), (1.97, 0.068, 0.10, 0.068), (2.01, 0.092, 0.108, 0.098), (2.05, 0.102, 0.114, 0.112), (2.09, 0.109, 0.114, 0.118),
            (2.13, 0.112, 0.11, 0.122), (2.17, 0.112, 0.11, 0.124), (2.21, 0.107, 0.10, 0.122), (2.25, 0.094, 0.082, 0.107), (2.28, 0.07, 0.058, 0.078), (2.297, 0.037, 0.028, 0.042)]
HZ0, HZ1 = Z(HEAD[0][0]), Z(2.30)
HEAD_CY = -0.01

def head_r(a, z):
    """the head's surface at angle a and height z (game height before Z()): returns (x, y)"""
    zz = [h[0] for h in HEAD]
    if z <= zz[0]: i, t = 0, 0.0
    elif z >= zz[-1]: i, t = len(HEAD) - 2, 1.0
    else:
        i = max(j for j in range(len(zz) - 1) if zz[j] <= z); t = (z - zz[i]) / (zz[i + 1] - zz[i])
    h = [HEAD[i][j] * (1 - t) + HEAD[i + 1][j] * t for j in (1, 2, 3)]
    sa, ca = S(a), C(a)
    pf = 2.7 if ca > 0 else 2.2
    x = h[0] * sel(sa, pf if ca > 0 else 2.4)
    y = HEAD_CY - (h[1] if ca > 0 else h[2]) * sel(ca, pf)
    # brow ridge, eye sockets, lips
    if ca > 0.6:
        fx = abs(x)
        if 2.155 < z < 2.19 and fx < 0.085: y -= 0.008 * S(math.pi * (z - 2.155) / 0.035) * (1 - fx / 0.085)
        if 2.115 < z < 2.15 and 0.018 < fx < 0.075: y += 0.009 * S(math.pi * (z - 2.115) / 0.035) * S(math.pi * (fx - 0.018) / 0.057)
        if 2.03 < z < 2.06 and fx < 0.04: y -= 0.005 * S(math.pi * (z - 2.03) / 0.03) * (1 - fx / 0.04)
    return x, y

HC = Vector((0, HEAD_CY, Z(2.13)))
def head_t(z): return (z - HZ0 / FZ) / (2.30 - HZ0 / FZ)

def build_head(P, inflate=0.0):
    n = QUAL['nh']
    zs = [h[0] for h in HEAD]
    if LODQ == 0: zs = sorted(set(zs + [1.99, 2.03, 2.07, 2.11, 2.15, 2.19, 2.23]))
    rows, uvs, wts = [], [], []
    for z in zs:
        pts, uu = [], []
        for j in range(n):
            a = -math.pi + TAU * (j + 0.5) / n
            x, y = head_r(a, z)
            pts.append(Vector((x, y, Z(z)))); uu.append(uv_cyl('head', a, head_t(z)))
        rows.append(pts); uvs.append(uu)
        wts.append([{'head': 1.0} if z > 1.96 else {'head': 0.6, 'neck': 0.4}] * n)
    ids = grid(P, rows, uvs, wts, kinds=[['head'] * n] * len(rows))
    cap(P, ids[-1], Vector((0, HEAD_CY + 0.005, Z(2.30))), {'head': 1.0}, uv_cyl('head', 0, 1.0), uvs[-1])
    cap(P, ids[0], Vector((0, HEAD_CY, Z(1.95) - 0.01)), {'head': 1.0}, uv_cyl('head', 0, 0.0), uvs[0], flip=True)

def head_uv(p):
    a = math.atan2(p.x, -(p.y - HEAD_CY)); return uv_cyl('head', a, head_t(p.z / FZ))

def build_nose(P):
    k = 1.22 if MALE else 1.0
    V = [(0, -0.112, 2.165), (0, -0.128, 2.13), (0, -0.152, 2.088), (0.024, -0.124, 2.078), (-0.024, -0.124, 2.078), (0, -0.124, 2.074), (0.016, -0.112, 2.13), (-0.016, -0.112, 2.13)]
    V = [Vector((x * k, HEAD_CY + 0.01 + (y + 0.01) * (1.0 if MALE else 0.94), Z(2.12 + (z - 2.12) * k))) for x, y, z in V]
    ids = [P.add(v, {'head': 1.0}, 'nose') for v in V]
    F = [(0, 1, 6), (0, 7, 1), (1, 2, 3), (1, 3, 6), (1, 4, 2), (1, 7, 4), (2, 5, 3), (2, 4, 5)]
    for f in F: P.face([ids[i] for i in f], [head_uv(V[i]) for i in f])

def build_ears(P):
    for sx in (1, -1):
        c = Vector((sx * (abs(head_r(math.pi / 2, 2.12)[0]) - 0.004), HEAD_CY + 0.014, Z(2.12)))
        rows, uvs, wts = [], [], []
        n = 6
        for i, (dx, s) in enumerate([(-0.004, 0.9), (0.012, 1.0), (0.016, 0.65)]):
            pts = []
            for j in range(n):
                a = TAU * j / n
                pts.append(c + Vector((sx * dx, 0.022 * s * C(a), 0.038 * s * S(a) * (1 if MALE else 0.9))))
            rows.append(pts); uvs.append([head_uv(p) for p in pts]); wts.append([{'head': 1.0}] * n)
        ids = grid(P, rows, uvs, wts, kinds=[['ear'] * n] * 3, flip=sx < 0)
        cap(P, ids[-1], sum(rows[-1], Vector()) / n, {'head': 1.0}, uvs[-1][0], uvs[-1], flip=sx > 0)

# ---------------- hair (each style is a shell over the scalp plus its own locks, braids or bun) ----------------
def hairline(a, front=2.205, side=2.11, back=2.03):
    ca = C(a)
    if ca > 0: return side + (front - side) * ca ** 1.5
    return side + (back - side) * (-ca) ** 1.2

def scalp(P, infl=0.03, front=2.205, side=2.11, back=2.03, bump=0.0, seed=0, rows=7, top_infl=None, uvreg='hair', wfn=None, jag=0.0):
    n = QUAL['nh']; rr = random.Random(seed)
    top_infl = infl if top_infl is None else top_infl
    pts, uvs, wts = [], [], []
    noise = [rr.uniform(-1, 1) for _ in range(n)]
    for r in range(rows + 1):
        t = r / rows
        row, uu, ww = [], [], []
        for j in range(n):
            a = -math.pi + TAU * (j + 0.5) / n
            hl = hairline(a, front, side, back) - (jag * (0.5 + 0.5 * noise[j]) if C(a) > 0.2 else 0)
            z = hl + (2.30 - hl) * (1 - (1 - t) ** 1.6)
            x, y = head_r(a, min(z, 2.296))
            inf = infl + (top_infl - infl) * t + bump * noise[(j + r) % n] * t * (1 - t) * 4
            p = Vector((x, y, Z(z))); d = (p - HC).normalized()
            v = p + d * inf
            row.append(v); uu.append(uv_cyl(uvreg, a, t)); ww.append(wfn(v) if wfn else {'head': 1.0})
        pts.append(row); uvs.append(uu); wts.append(ww)
    ids = grid(P, pts, uvs, wts, kinds=[['hair'] * n] * len(pts))
    cap(P, ids[-1], Vector((0, HEAD_CY + 0.005, Z(2.30) + top_infl)), {'head': 1.0}, uv_cyl(uvreg, 0, 1), uvs[-1])
    return pts

def hair_w(v):
    z = v.z / FZ
    if z > 2.0: return {'head': 1.0}
    if z > 1.9: t = (2.0 - z) / 0.1; return norm_w({'head': 1 - t * 0.6, 'neck': t * 0.6})
    t = clamp((1.9 - z) / 0.15); return norm_w({'neck': 0.4 * (1 - t) + 0.1, 'chest': 0.6 * t + 0.3, 'head': 0.4 * (1 - t)})

def curtain(P, a0, a1, z_end, infl=0.035, flare=0.03, z_top=None, n=None, rows=5, wave=0.0):
    """a sheet of long hair falling from the hairline over the angles a0..a1 (back = +-pi) down to z_end"""
    n = n or max(6, QUAL['nh'] // 2)
    pts, uvs, wts = [], [], []
    for r in range(rows + 1):
        t = r / rows
        row, uu, ww = [], [], []
        for j in range(n + 1):
            a = a0 + (a1 - a0) * j / n
            ztop = z_top if z_top is not None else hairline(a) + 0.02
            z = ztop + (z_end - ztop) * t
            x, y = head_r(a, max(z, 1.97))
            sc = 1 + (infl + flare * t * t) / 0.11
            v = Vector((x * sc, HEAD_CY + (y - HEAD_CY) * sc + (0.035 * t * t if C(a) < 0 else 0), Z(z)))
            if wave: v.x += wave * S(t * 9 + j)
            # clear the shoulders: long hair rides over the trapezius
            if z < 1.92: v = v + Vector((0, 0.03 * t if C(a) < 0 else 0, 0))
            row.append(v); uu.append(uv_cyl('hair', a, 0.3 * (1 - t))); ww.append(hair_w(v))
        pts.append(row); uvs.append(uu); wts.append(ww)
    grid(P, pts, uvs, wts, wrap=False, kinds=[['hair'] * (n + 1)] * len(pts))

def tube(P, path, radii, reg='hair', n=6, wfn=hair_w, kind='hair', twist=0.0):
    rows, uvs, wts = [], [], []
    for i, (c, r) in enumerate(zip(path, radii)):
        ax = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        pts, an = ring_limb(c, ax, 1, r, r, n)
        rows.append(pts); uvs.append([uv_cyl(reg, a + twist * i, 1 - i / (len(path) - 1)) for a in an]); wts.append([wfn(p) for p in pts])
    ids = grid(P, rows, uvs, wts, kinds=[[kind] * n] * len(rows))
    cap(P, ids[0], path[0], wts[0][0], uvs[0][0], uvs[0]); cap(P, ids[-1], path[-1], wts[-1][0], uvs[-1][0], uvs[-1], flip=True)

def braid(P, start, end, r=0.026, links=7, bend=Vector((0, 0.03, 0))):
    start, end = Vector(start), Vector(end)
    for i in range(links):
        t0, t1 = i / links, (i + 1) / links
        a = start.lerp(end, t0) + bend * S(math.pi * t0); b = start.lerp(end, t1) + bend * S(math.pi * t1)
        m = (a + b) / 2 + Vector((0.008 * (1 if i % 2 else -1), 0, 0))
        tube(P, [a, m, b], [r * 0.55, r * (1 - 0.25 * t0), r * 0.55], n=6)
    tube(P, [end, end + Vector((0, 0.01, -0.05))], [r * 0.5, r * 0.9], n=6)   # the tied end

BACK_Y = lambda z: HEAD_CY + head_r(math.pi, z)[1]

def hair_style(P, st):
    hz = lambda z: Vector((0, 0, Z(z)))
    if st == 'crop': scalp(P, 0.018, 2.215, 2.13, 2.05)
    elif st == 'part': scalp(P, 0.032, 2.215, 2.12, 2.04, bump=0.006, seed=2, top_infl=0.045)
    elif st == 'slick': scalp(P, 0.022, 2.225, 2.125, 2.03, top_infl=0.03)
    elif st == 'shag': scalp(P, 0.05, 2.2, 2.09, 1.99, bump=0.012, seed=5, top_infl=0.06, jag=0.03)
    elif st == 'long':
        scalp(P, 0.03, 2.21, 2.11, 2.03, top_infl=0.04); curtain(P, 1.05, TAU - 1.05, 1.78)
    elif st == 'braid':
        scalp(P, 0.022, 2.215, 2.12, 2.04); braid(P, (0, BACK_Y(2.07) + 0.03, Z(2.07)), (0, BACK_Y(2.0) + 0.09, Z(1.66)))
    elif st == 'braids2':
        scalp(P, 0.022, 2.21, 2.11, 2.04)
        for sx in (1, -1):
            braid(P, (sx * 0.09, HEAD_CY + 0.04, Z(2.06)), (sx * 0.12, HEAD_CY - 0.05, Z(1.66)), bend=Vector((sx * 0.05, -0.02, 0)))
    elif st == 'afro': scalp(P, 0.07, 2.215, 2.1, 2.03, bump=0.02, seed=8, top_infl=0.12)
    elif st == 'locs':
        scalp(P, 0.04, 2.21, 2.1, 2.02, top_infl=0.05, bump=0.01, seed=4)
        for i in range(9):
            a = math.pi + (i - 4) * 0.28; x, y = head_r(a, 2.08)
            s = 1.3; top = Vector((x * s, HEAD_CY + (y - HEAD_CY) * s, Z(2.08)))
            end = top + Vector((x * 0.6, 0.06, -Z(0.26) - 0.03 * (i % 3)))
            tube(P, [top, top.lerp(end, 0.5) + Vector((0, 0.02, 0)), end], [0.02, 0.019, 0.016], n=5)
    elif st == 'tail':
        scalp(P, 0.022, 2.215, 2.12, 2.05)
        b = Vector((0, BACK_Y(2.12) + 0.025, Z(2.12)))
        tube(P, [b, b + Vector((0, 0.06, -0.04)), b + Vector((0, 0.08, -0.14)), b + Vector((0, 0.07, -0.26))], [0.035, 0.04, 0.034, 0.018], n=7)
    elif st == 'bun':
        scalp(P, 0.025, 2.215, 2.12, 2.06, top_infl=0.035)
        c = Vector((0, BACK_Y(2.15) + 0.05, Z(2.15)))
        tube(P, [c + Vector((0, -0.03, 0)), c, c + Vector((0, 0.035, 0))], [0.03, 0.055, 0.03], n=8)
    elif st == 'gibson':
        scalp(P, 0.05, 2.215, 2.12, 2.07, top_infl=0.09, bump=0.006, seed=3)
        c = Vector((0, BACK_Y(2.22) + 0.02, Z(2.26)))
        tube(P, [c + Vector((0, -0.03, -0.01)), c, c + Vector((0, 0.03, 0.01))], [0.03, 0.05, 0.03], n=8)
    elif st == 'bob':
        scalp(P, 0.035, 2.2, 2.1, 2.03, top_infl=0.045); curtain(P, 0.75, TAU - 0.75, 1.99, infl=0.04, flare=0.015)
    elif st == 'sidebraid':
        scalp(P, 0.025, 2.21, 2.11, 2.04)
        braid(P, (-0.1, HEAD_CY + 0.06, Z(2.06)), (-0.13, HEAD_CY - 0.07, Z(1.62)), bend=Vector((-0.06, -0.02, 0)))
    elif st == 'longwave':
        scalp(P, 0.035, 2.21, 2.11, 2.03, top_infl=0.045, bump=0.006, seed=9); curtain(P, 0.95, TAU - 0.95, 1.72, infl=0.045, flare=0.04, wave=0.006)

HAIR = {'m': ['crop', 'part', 'slick', 'shag', 'long', 'braid', 'braids2', 'afro', 'locs', 'tail'],
        'f': ['bun', 'longwave', 'braids2', 'braid', 'afro', 'gibson', 'tail', 'bob', 'locs', 'sidebraid']}[SEX]

# ---------------- beards ----------------
def beard_shell(P, a_max, z_lo, z_hi, infl=0.016, chin=0.0, hole=True, rows=5, n=14, taper=0.0, front_gap=0.0):
    a0, a1 = (a_max if isinstance(a_max, tuple) else (-a_max, a_max))
    pts, uvs, wts = [], [], []
    for r in range(rows + 1):
        t = r / rows
        row, uu, ww = [], [], []
        for j in range(n + 1):
            a = a0 + (a1 - a0) * j / n
            if front_gap and abs(a) < front_gap: a = front_gap * (1 if a >= 0 else -1)
            top = z_hi(a) if callable(z_hi) else z_hi
            lo = z_lo + (chin * (C(a) ** 2) if chin < 0 else 0)
            z = lo + (top - lo) * t
            zc = max(z, 1.965)
            x, y = head_r(a, zc)
            p = Vector((x, y, Z(zc))); d = (p - Vector((0, HEAD_CY, Z(2.05)))).normalized()
            v = p + d * (infl * (1 - 0.35 * t))
            if z < 1.965:   # below the jaw the beard hangs forward and narrows
                k = (1.965 - z) / 0.17
                v = Vector((v.x * (1 - taper * k), v.y - 0.03 * k * C(a), Z(z)))
            row.append(v); uu.append(uv_cyl('beard', a * 1.2, t)); ww.append({'head': 1.0} if z > 1.94 else norm_w({'head': 0.6, 'neck': 0.2, 'chest': 0.2}))
        pts.append(row); uvs.append(uu); wts.append(ww)
    grid(P, pts, uvs, wts, wrap=False, kinds=[['beard'] * (n + 1)] * len(pts))

def mustache(P, droop=0.012, curl=0.0, w=0.05):
    pts = []
    for j in range(9):
        s = (j - 4) / 4
        x = s * w; z = 2.067 - droop * abs(s) ** 2 + curl * max(0, abs(s) - 0.7) * 3
        hx, hy = head_r(math.atan2(x, 0.12), 2.06)
        pts.append(Vector((x * (1 + curl * 2 * max(0, abs(s) - 0.6)), hy - 0.012, Z(z))))
    rows = [[p + Vector((0, 0, 0.008)) for p in pts], [p + Vector((0, -0.008, 0)) for p in pts], [p + Vector((0, 0, -0.009)) for p in pts], [p + Vector((0, 0.006, 0)) for p in pts]]
    uvs = [[uv_rect('beard', j / 8, 0.9 - r * 0.1) for j in range(9)] for r in range(4)]
    wts = [[{'head': 1.0}] * 9] * 4
    grid(P, rows, uvs, wts, wrap=False, kinds=[['beard'] * 9] * 4)

def beard_style(P, st):
    cheek = lambda a: 2.078 + 0.02 * clamp(abs(a) - 0.9)
    def jaw(lo=1.935, infl=0.022, chin=-0.02, a_max=1.7, rows=4, taper=0.0):
        beard_shell(P, a_max, lo, 2.032, infl=infl, chin=chin, rows=rows, n=16, taper=taper)
    def cheeks(a0=0.42, a1=1.7, top=None, infl=0.016):
        for sg in (1, -1):
            beard_shell(P, (a0, a1) if sg > 0 else (-a1, -a0), 2.025, top or cheek, infl=infl, rows=3, n=6)
    if st == 'mustache': mustache(P)
    elif st == 'handlebar': mustache(P, droop=-0.004, curl=0.01, w=0.07)
    elif st == 'chops': mustache(P); cheeks(0.6, 1.75, lambda a: 2.115 if abs(a) > 1.0 else 2.06, infl=0.014); beard_shell(P, 1.75, 1.99, 2.032, infl=0.012, rows=2, n=16, front_gap=0.6)
    elif st == 'full': mustache(P); jaw(); cheeks()
    elif st == 'goatee': mustache(P, w=0.04); beard_shell(P, 0.48, 1.94, 2.032, infl=0.016, n=6, rows=3, chin=-0.01)
    elif st == 'horseshoe': mustache(P, droop=0.03, w=0.055)
    elif st == 'long': mustache(P); jaw(lo=1.80, infl=0.03, chin=-0.06, rows=7, taper=0.55); cheeks()
BEARDS = ['mustache', 'handlebar', 'chops', 'full', 'goatee', 'horseshoe', 'long'] if MALE else []

# ---------------- clothing geosets ----------------
def build_coat(P):
    """the duster: a shell over the torso and arms, open at the front, a collar, and a long split skirt"""
    n = QUAL['nb']; gap = 0.30
    zs = [z for z, *_ in TORSO if 1.26 <= z <= 1.84]
    rows, uvs, wts = [], [], []
    zb, zt = Z(zs[0]), Z(zs[-1])
    for (z, hw, df, db) in TORSO:
        if z < 1.26 or z > 1.84: continue
        row, uu, ww = [], [], []
        for j in range(n + 1):
            a = gap + (TAU - 2 * gap) * j / n
            aa = a if a <= math.pi else a - TAU
            sa, ca = S(aa), C(aa)
            inf = 0.03 + (0.012 if z > 1.7 else 0)
            x = (hw + inf) * sel(sa, 2.6); d = (df if ca > 0 else db) + inf
            y = -d * sel(ca, 2.6 if ca > 0 else 2.3)
            v = Vector((x, y, Z(z))); row.append(v); uu.append(uv_cyl('coat', aa, (v.z - zb) / (zt - zb))); ww.append(torso_w(v))
        rows.append(row); uvs.append(uu); wts.append(ww)
    # the collar: two rings above the shoulders, standing up and rolled out
    top = rows[-1]
    for k, (dz, out) in enumerate([(0.04, -0.07), (0.09, -0.04)]):
        row = [Vector((v.x * (0.55 + out), v.y * (0.85 + out), v.z + Z(dz))) for v in top]
        rows.append(row); uvs.append([(u[0], u[1] + 0.02 * (k + 1)) for u in uvs[-1]]); wts.append([{'chest': 0.4, 'neck': 0.6}] * len(row))
    grid(P, rows, uvs, wts, wrap=False, kinds=[['coat'] * (n + 1)] * len(rows))
    # sleeves
    for side in ('L', 'R'):
        segs = arm_segs(side, inflate=0.02, start=-0.07, end=0.27, region=('sleeve1', 'sleeve2'), cuff=0.018)
        limb_tube(P, segs, side, None, arm_w(side), QUAL['nl'], 'coat', (False, False))
    build_skirt(P, 'skirt', Z(1.34), Z(0.44), gap0=0.3, gap1=0.62, kind='coat')

def skirt_w(v, z0, z1):
    t = clamp((z0 - v.z) / (z0 - z1))
    k = 0.55 * smooth(t * 1.4)
    xl = clamp(0.5 + v.x / 0.22)
    return norm_w({'hips': 1 - k + 0.001, 'thigh.L': k * xl, 'thigh.R': k * (1 - xl)})

def build_skirt(P, reg, z0, z1, gap0=0.0, gap1=0.0, kind='robe', hem=None):
    n = QUAL['nb'] + (0 if gap0 else 0)
    rows_n = 7
    w0 = (0.235 if MALE else 0.21) * HW; d0f, d0b = 0.165, 0.15
    w1 = hem or (0.33 if MALE else 0.34); d1f, d1b = 0.24, 0.27
    rows, uvs, wts = [], [], []
    for r in range(rows_n + 1):
        t = r / rows_n
        z = z0 + (z1 - z0) * t
        e = t ** 0.8
        hw = w0 + (w1 - w0) * e; df = d0f + (d1f - d0f) * e; db = d0b + (d1b - d0b) * e
        g = gap0 + (gap1 - gap0) * t
        row, uu, ww = [], [], []
        for j in range(n + 1):
            a = g + (TAU - 2 * g) * j / n if (gap0 or gap1) else -math.pi + TAU * j / n
            aa = a if a <= math.pi else a - TAU
            sa, ca = S(aa), C(aa)
            v = Vector((hw * sel(sa, 2.4), -(df if ca > 0 else db) * sel(ca, 2.4), z))
            row.append(v); uu.append(uv_cyl(reg, aa, 1 - t)); ww.append(skirt_w(v, z0, z1))
        rows.append(row); uvs.append(uu); wts.append(ww)
    grid(P, rows, uvs, wts, wrap=False, kinds=[[kind] * (n + 1)] * len(rows))

def build_boots(P):
    for side in ('L', 'R'):
        segs = leg_segs(side, inflate=0.016, start=9, end=0.92, region=('uleg', 'lleg'), flare=0.012)
        # start=9 drops every thigh ring; keep the shin rings from just under the knee
        segs = [s for s in segs if s[5] == 'lleg']
        limb_tube(P, segs, side, None, leg_w(side), QUAL['nl'], 'boot', (False, False))

def build_cuffs(P):
    for side in ('L', 'R'):
        el, wr = Vector(JOINT['el' + side]), Vector(JOINT['wr' + side]); fa = wr - el
        segs = []
        for i, (d, r) in enumerate([(0.17, 0.10), (0.21, 0.085), (0.26, 0.068), (0.29, 0.06)]):
            rr = r * (1 if MALE else 0.82)
            segs.append((el + fa.normalized() * d * fa.length / 0.30, fa, rr, rr * 0.92, rr * 0.92, 'larm', 0.55 - i * 0.17))
        limb_tube(P, segs, side, None, arm_w(side), QUAL['nl'], 'cuff', (False, False))

def build_bandana(P):
    r = NECK_R + 0.024
    n = QUAL['nl']
    rows, uvs, wts = [], [], []
    for i, z in enumerate([1.84, 1.885, 1.92]):
        pts, an = ring_body(Z(z), r * (1.15 - i * 0.07), r * (1.15 - i * 0.07), r * (1.1 - i * 0.07), n, 2.2, 0, -0.005)
        rows.append(pts); uvs.append([uv_rect('sw_neck', (a + math.pi) / TAU, 0.6 + i * 0.2) for a in an]); wts.append([{'neck': 0.5, 'chest': 0.5}] * n)
    ids = grid(P, rows, uvs, wts, kinds=[['neck2'] * n] * 3)
    # the knot's triangle hanging down the front
    fr = [j for j in range(n) if C(-math.pi + TAU * (j + 0.5) / n) > 0.55]
    tip = P.add(Vector((0, -(0.19 if MALE else 0.155), Z(1.72))), {'chest': 1.0})   # 0.61 clear of the deeper chest
    for a, b in zip(fr, fr[1:]):
        P.face([ids[0][a], ids[0][b], tip], [uvs[0][a], uvs[0][b], uv_rect('sw_neck', 0.5, 0.0)])

def build_mask(P):
    """an outlaw's bandana pulled up over the nose"""
    pts, uvs, wts = [], [], []
    n = 12
    for r, z in enumerate([1.93, 1.98, 2.03, 2.08, 2.11]):
        row, uu, ww = [], [], []
        for j in range(n + 1):
            a = -1.75 + 3.5 * j / n
            x, y = head_r(a, max(z, 1.965))
            nose = 0.045 * max(0, 1 - abs(a) / 0.5) * (1 if z > 2.06 else 0.4)
            sc = 1 + 0.022 / 0.11
            row.append(Vector((x * sc, HEAD_CY + (y - HEAD_CY) * sc - nose, Z(z)))); uu.append(uv_rect('sw_neck', j / n, 0.1 + r * 0.12)); ww.append({'head': 1.0} if z > 1.95 else {'head': 0.6, 'neck': 0.4})
        pts.append(row); uvs.append(uu); wts.append(ww)
    grid(P, pts, uvs, wts, wrap=False, kinds=[['mask'] * (n + 1)] * len(pts))

def build_glints(P):
    """the glow in an undead's eyes: two small quads just in front of the face"""
    for sx in (1, -1):
        x = sx * (0.045 if MALE else 0.042); z = Z(2.132); hx, hy = head_r(math.atan2(x, 0.11), 2.132)
        c = Vector((x, hy - 0.004, z)); w, h = 0.018, 0.009
        ids = [P.add(c + Vector(d), {'head': 1.0}, 'glint') for d in ((-w, 0, -h), (w, 0, -h), (w, 0, h), (-w, 0, h))]
        P.face(ids, [uv_rect('sw_misc', 0.1, 0.1), uv_rect('sw_misc', 0.2, 0.1), uv_rect('sw_misc', 0.2, 0.2), uv_rect('sw_misc', 0.1, 0.2)])

# ---------------- morphs: shape keys baked by the game, one deformation per key ----------------
def head_local(v): return v.x, v.y - HEAD_CY, v.z / FZ
def m_nosew(v, k): return Vector((v.x * 1.35, v.y, v.z)) if k == 'nose' else v
def m_nosel(v, k):
    if k != 'nose': return v
    x, y, z = head_local(v); f = clamp((2.16 - z) / 0.08)
    return Vector((v.x, v.y - 0.016 * f, v.z + 0.004 * f))
def m_lips(v, k):
    if k not in ('head', 'beard', 'mask'): return v
    x, y, z = head_local(v)
    if y > -0.06 or abs(x) > 0.05: return v
    f = max(0, 1 - abs(z - 2.045) / 0.022) * max(0, 1 - abs(x) / 0.05)
    return Vector((v.x * (1 + 0.15 * f), v.y - 0.009 * f, v.z))
def m_cheek(v, k):
    if k not in ('head', 'beard', 'mask', 'hair', 'ear', 'glint'): return v
    x, y, z = head_local(v)
    f = max(0, 1 - abs(z - 2.10) / 0.05) * clamp(abs(x) / 0.09) * (1 if y < 0.03 else 0.4)
    return Vector((v.x * (1 + 0.07 * f), v.y - 0.005 * f, v.z))
def m_jaw(v, k):
    if k not in ('head', 'beard', 'mask', 'neck'): return v
    x, y, z = head_local(v)
    f = max(0, 1 - abs(z - 2.0) / 0.06)
    return Vector((v.x * (1 + 0.12 * f), v.y - 0.006 * f * (1 if y < 0 else 0), v.z))
def m_brow(v, k):
    if k not in ('head', 'hair', 'mask'): return v
    x, y, z = head_local(v)
    if y > -0.05: return v
    f = max(0, 1 - abs(z - 2.17) / 0.025) * max(0, 1 - abs(x) / 0.09)
    return Vector((v.x, v.y - 0.009 * f, v.z))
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
        f = max(0, 1 - abs(z - 1.42) / 0.45)
        out = radial(v, 1 + 0.16 * f)
        if v.y < 0 and 1.2 < z < 1.6: out.y -= 0.04 * max(0, 1 - abs(z - 1.4) / 0.2)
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
    if k == 'neck': return radial(v, 1.12, 0, -0.005)
    return v
def m_lean(v, k):
    z = v.z / FZ
    if k in ('torso', 'coat', 'robe', 'neck2'):
        f = max(0, 1 - abs(z - 1.40) / 0.35)
        return radial(v, 1 - 0.09 * f)
    if k == 'neck': return radial(v, 0.92, 0, -0.005)
    return v
MORPHS = [('noseW', m_nosew), ('noseL', m_nosel), ('lips', m_lips), ('cheek', m_cheek), ('jaw', m_jaw), ('brow', m_brow), ('lid', m_lid), ('heavy', m_heavy), ('lean', m_lean)]

# ---------------- to Blender objects ----------------
MAT = bpy.data.materials.new('Skin'); MAT.use_nodes = True
HEAD_SCALE = 1.05                      # 0.61: js/human.js scales hats and the hair cut to match (HEAD_SCALE there)
HEAD_KINDS = ('head', 'nose', 'ear', 'hair', 'beard', 'mask', 'glint')
HPIV = Vector((0, HEAD_CY, Z(1.97)))
def hscale(v, k): return HPIV + (v - HPIV) * HEAD_SCALE if k in HEAD_KINDS else v
def to_object(P):
    base = P.v
    P.v = [hscale(v, k) for v, k in zip(base, P.k)]
    me = bpy.data.meshes.new(P.name)
    me.from_pydata([tuple(v) for v in P.v], [], P.f)
    me.update()
    obj = bpy.data.objects.new(P.name, me); scene.collection.objects.link(obj)
    uvl = me.uv_layers.new(name='UV')
    for pi, poly in enumerate(me.polygons):
        for li, uv in zip(poly.loop_indices, P.uv[pi]): uvl.data[li].uv = uv
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for poly in me.polygons: poly.use_smooth = True
    for vi, w in enumerate(P.w):
        for b, val in norm_w(w).items():
            vg = obj.vertex_groups.get(b) or obj.vertex_groups.new(name=b)
            vg.add([vi], val, 'REPLACE')
    obj.shape_key_add(name='Basis')
    for name, fn in MORPHS:
        sk = obj.shape_key_add(name=name)
        for i, (v, k) in enumerate(zip(P.v, P.k)):
            sk.data[i].co = hscale(fn(base[i].copy(), k), k)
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
    for s in ('L', 'R'): build_arm(P, s); build_hand(P, s); build_leg(P, s); build_foot(P, s)
emit('body', 'torso', body_parts)
emit('head', 'head', lambda P: (build_head(P), build_nose(P), build_ears(P)))
if LODQ == 0:
    for st in HAIR: emit('hair_' + st, 'hair', hair_style, st)
    for st in BEARDS: emit('beard_' + st, 'beard', beard_style, st)
    emit('geo_coat', 'coat', build_coat)
    emit('geo_robe', 'robe', lambda P: build_skirt(P, 'robe', Z(1.36), Z(0.08)))
    emit('geo_boots', 'boot', build_boots)
    emit('geo_cuffs', 'cuff', build_cuffs)
    emit('geo_bandana', 'neck2', build_bandana)
    emit('geo_mask', 'mask', build_mask)
    emit('geo_glints', 'glint', build_glints)
else:
    for st in HAIR: emit('hair_' + st, 'hair', hair_style, st)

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
def Lc(bone, x=0.0, y=0.0, z=0.0): return REST[bone].inverted() @ Vector((x, y, z))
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
FEM = 0.0 if MALE else 1.0

def arms_rest(k=1.0, side_in=0.12):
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
    if not MALE: rot('hips', ry=0.03); rot('thigh.L', ry=-0.03)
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
    rot('hips', rz=0.07 * C(a), ry=0.03 * S(a) * (1 + FEM)); rot('chest', rz=-0.09 * C(a), rx=-0.03)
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

def shoot2(t):
    k = ease(t / 0.22); kick = max(0, S(math.pi * clamp((t - 0.3) / 0.22)))
    arms_rest(1 - k)
    aim_arm('R', k, 0.45); rot('upperarm.R', rx=0.12 * k)
    rot('upperarm.L', rx=-1.3 * k, rz=-0.55 * k); rot('forearm.L', rx=-0.55 * k, rz=-0.3 * k)
    rot('chest', rz=0.32 * k, rx=-0.05 * kick); rot('head', rz=-0.28 * k, rx=0.08 * k)
    rot('upperarm.R', rx=0.12 * kick); rot('clav.R', rx=0.08 * kick)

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
tag = SEX + ('' if LODQ == 0 else '_lod1')
kw = dict(filepath=os.path.join(OUT, 'human_%s.glb' % tag), export_format='GLB', use_selection=True,
          export_animations=LODQ == 0, export_skins=True, export_animation_mode='NLA_TRACKS', export_yup=True, export_apply=False,
          export_force_sampling=True, export_optimize_animation_size=True, export_def_bones=False, export_morph=True,
          export_morph_normal=False, export_cameras=False, export_lights=False, export_texcoords=True, export_normals=True)
try: bpy.ops.export_scene.gltf(**kw, export_vertex_color='NONE')
except TypeError: bpy.ops.export_scene.gltf(**kw)
meta = {'joints': {k: list(v) for k, v in JOINT.items()}, 'head': [0, HEAD_CY, HZ0, Z(2.30)], 'height': Z(2.30), 'reg': REG, 'wrap': WRAP}
json.dump(meta, open(os.path.join(OUT, 'human_%s.json' % tag), 'w'))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'human_%s.blend' % tag))
print('EXPORTED', tag)
