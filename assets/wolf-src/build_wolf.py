# Low-poly gray wolf for Sundown Reach, built procedurally in headless Blender.
# Proportions from gray wolf references: shoulder ~0.95 game units (game humans ~2.2 tall),
# head-body ~1.4, tail ~0.45, deep narrow chest, sloping back, long legs, big head, small
# triangular ears. Coat: dark grizzled saddle, ochre flanks, cream belly/throat/cheeks.
# Faces -Y in Blender (= +Z in glTF / the game).
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, Quaternion

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/wolf/out'
os.makedirs(OUT, exist_ok=True)
rng = random.Random(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24

# ---------------- skeleton ----------------
BONES = [  # name, parent, head, tail
    ('root', None, (0, 0.0, 0.0), (0, -0.3, 0.0)),
    ('hips', 'root', (0, 0.45, 0.84), (0, 0.12, 0.85)),
    ('spine', 'hips', (0, 0.12, 0.85), (0, -0.22, 0.87)),
    ('chest', 'spine', (0, -0.22, 0.87), (0, -0.52, 1.00)),
    ('neck', 'chest', (0, -0.52, 1.00), (0, -0.70, 1.09)),
    ('head', 'neck', (0, -0.70, 1.09), (0, -0.95, 1.06)),
    ('jaw', 'head', (0, -0.84, 0.985), (0, -1.07, 0.965)),
    ('tail1', 'hips', (0, 0.58, 0.83), (0, 0.70, 0.66)),
    ('tail2', 'tail1', (0, 0.70, 0.66), (0, 0.77, 0.48)),
    ('tail3', 'tail2', (0, 0.77, 0.48), (0, 0.79, 0.30)),
]
for s, sx in (('L', 1), ('R', -1)):
    BONES += [
        ('upperarm.' + s, 'chest', (0.11 * sx, -0.46, 0.80), (0.11 * sx, -0.41, 0.52)),
        ('forearm.' + s, 'upperarm.' + s, (0.11 * sx, -0.41, 0.52), (0.105 * sx, -0.43, 0.15)),
        ('fpaw.' + s, 'forearm.' + s, (0.105 * sx, -0.43, 0.15), (0.105 * sx, -0.50, 0.03)),
        ('thigh.' + s, 'hips', (0.12 * sx, 0.42, 0.80), (0.12 * sx, 0.30, 0.50)),
        ('shin.' + s, 'thigh.' + s, (0.12 * sx, 0.30, 0.50), (0.115 * sx, 0.50, 0.25)),
        ('foot.' + s, 'shin.' + s, (0.115 * sx, 0.50, 0.25), (0.11 * sx, 0.47, 0.06)),
        ('hpaw.' + s, 'foot.' + s, (0.11 * sx, 0.47, 0.06), (0.11 * sx, 0.39, 0.03)),
    ]
BINFO = {b[0]: b for b in BONES}

arm_data = bpy.data.armatures.new('WolfRig')
arm = bpy.data.objects.new('WolfRig', arm_data)
scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for name, parent, h, t in BONES:
    eb = arm_data.edit_bones.new(name)
    eb.head, eb.tail = Vector(h), Vector(t)
    eb.roll = 0
    if parent:
        eb.parent = arm_data.edit_bones[parent]
        eb.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------- mesh generation ----------------
class Part:
    def __init__(s):
        s.v, s.w, s.f, s.c = [], [], [], []  # verts, weights {bone:w}, faces (idx), face color tag
    def add(s, p, w):
        s.v.append(Vector(p)); s.w.append(w); return len(s.v) - 1
    def face(s, idx, tag):
        s.f.append(idx); s.c.append(tag)

def loft(P, rings, tag_fn, cap0=True, cap1=True):
    """rings: list of (list of points, weights). Quads between rings; fans for caps."""
    ids = [[P.add(p, w) for p in pts] for pts, w in rings]
    n = len(ids[0])
    for r in range(len(ids) - 1):
        a, b = ids[r], ids[r + 1]
        for k in range(n):
            k2 = (k + 1) % n
            q = [a[k], a[k2], b[k2], b[k]]
            P.face(q, tag_fn(r, k, n))
    if cap0:
        c = sum((P.v[i] for i in ids[0]), Vector()) / n
        ci = P.add(c, rings[0][1])
        for k in range(n):
            P.face([ci, ids[0][(k + 1) % n], ids[0][k]], tag_fn(-1, k, n))
    if cap1:
        c = sum((P.v[i] for i in ids[-1]), Vector()) / n
        ci = P.add(c, rings[-1][1])
        for k in range(n):
            P.face([ci, ids[-1][k], ids[-1][(k + 1) % n]], tag_fn(len(ids), k, n))
    return ids

def ring_yz(y, top, bot, hw, n, flat=0.0, xoff=0.0):
    """Cross-section in the XZ plane at depth y. top/bot z, half width. Angle 0 = top."""
    pts = []
    mid, hh = (top + bot) / 2, (top - bot) / 2
    for k in range(n):
        a = 2 * math.pi * k / n
        s, c = math.sin(a), math.cos(a)
        x = hw * s * (1 + flat * (1 - abs(c)))
        z = mid + hh * c
        pts.append((xoff + x, y, z))
    return pts

def ring_axis(center, axis, r, n, rx=None, up=Vector((0, 0, 1))):
    axis = Vector(axis).normalized()
    side = axis.cross(up)
    if side.length < 1e-4: side = axis.cross(Vector((0, 1, 0)))
    side.normalize(); fwd = side.cross(axis).normalized()
    rx = rx or r
    return [tuple(Vector(center) + side * (rx * math.cos(2 * math.pi * k / n)) + fwd * (r * math.sin(2 * math.pi * k / n))) for k in range(n)]

SPINE = [('hips', 0.45, 0.12), ('spine', 0.12, -0.22), ('chest', -0.22, -0.52), ('neck', -0.52, -0.70), ('head', -0.70, -1.3)]
def spine_w(y):
    centers = [(n, (a + b) / 2) for n, a, b in SPINE]
    if y >= centers[0][1]: return {'hips': 1.0}
    if y <= centers[-1][1]: return {'head': 1.0}
    for i in range(len(centers) - 1):
        (n0, c0), (n1, c1) = centers[i], centers[i + 1]
        if c1 <= y <= c0:
            t = (c0 - y) / (c0 - c1)
            # keep neck->head boundary sharp so the skull stays rigid
            if n1 == 'head': t = 0.0 if y > -0.71 else 1.0
            return {n0: 1 - t, n1: t} if 0 < t < 1 else {n1 if t >= 1 else n0: 1.0}
    return {'chest': 1.0}

def build(lod):
    P = Part()
    NB = {0: 12, 1: 8, 2: 6}[lod]       # body ring sides
    NL = {0: 6, 1: 4, 2: 3}[lod]        # leg ring sides
    # body: y, top z, bottom z, half width  (back to front)
    body = [
        (0.60, 0.86, 0.72, 0.10), (0.53, 0.91, 0.63, 0.145), (0.40, 0.93, 0.60, 0.17),
        (0.24, 0.92, 0.65, 0.16), (0.08, 0.92, 0.66, 0.155), (-0.08, 0.94, 0.58, 0.17),
        (-0.24, 0.97, 0.54, 0.185), (-0.38, 1.01, 0.54, 0.185), (-0.50, 1.06, 0.60, 0.178),
        (-0.60, 1.10, 0.68, 0.168), (-0.68, 1.15, 0.80, 0.155), (-0.74, 1.19, 0.89, 0.148),
        (-0.81, 1.21, 0.92, 0.152), (-0.88, 1.18, 0.93, 0.135), (-0.94, 1.13, 0.955, 0.095),
    ]
    if lod == 1: body = body[0:1] + body[1:14:2] + body[14:]
    if lod == 2: body = [body[i] for i in (0, 2, 5, 7, 9, 11, 13, 14)]
    rings = []
    for y, t, b, hw in body:
        rings.append((ring_yz(y, t, b, hw, NB, flat=0.15), spine_w(y)))
    def btag(r, k, n):
        return 'body'
    loft(P, rings, btag, cap0=True, cap1=False)
    last = rings[-1][0]
    # upper muzzle (head bone) and lower jaw (jaw bone)
    mz = [(-1.00, 1.105, 0.97, 0.075), (-1.06, 1.085, 0.975, 0.062), (-1.11, 1.07, 0.98, 0.05)]
    if lod == 2: mz = mz[1:2]
    mrings = [(last, {'head': 1.0})] + [(ring_yz(y, t, b, hw, NB, flat=0.1), {'head': 1.0}) for y, t, b, hw in mz]
    loft(P, mrings, lambda r, k, n: 'muzzle', cap0=False, cap1=True)
    jw = [(-0.86, 0.985, 0.92, 0.09), (-0.97, 0.98, 0.94, 0.06), (-1.07, 0.985, 0.96, 0.045)]
    if lod == 2: jw = [jw[0], jw[2]]
    loft(P, [(ring_yz(y, t, b, hw, max(4, NB - 4)), {'jaw': 1.0}) for y, t, b, hw in jw], lambda r, k, n: 'jaw')
    # ears: small triangular pyramids (wide base, rounded-ish tip)
    for sx in (1, -1):
        base = [Vector((sx * 0.045, -0.79, 1.198)), Vector((sx * 0.14, -0.80, 1.15)), Vector((sx * 0.095, -0.74, 1.175))]
        tip = Vector((sx * 0.11, -0.77, 1.28))
        ids = [P.add(p, {'head': 1.0}) for p in base]; ti = P.add(tip, {'head': 1.0})
        for k in range(3):
            a, b = ids[k], ids[(k + 1) % 3]
            P.face([a, b, ti] if sx > 0 else [b, a, ti], 'ear_in' if k == 0 else 'ear')
        # eyes: little amber diamonds on the brow
        if lod < 2:
            c = Vector((sx * 0.082, -0.895, 1.105)); n = Vector((sx * 0.6, -0.8, 0.15)).normalized()
            u = Vector((0, 0, 1)).cross(n).normalized() * 0.022; vv = n.cross(u).normalized() * 0.014
            e = [P.add(c + u, {'head': 1}), P.add(c + vv, {'head': 1}), P.add(c - u, {'head': 1}), P.add(c - vv, {'head': 1}), P.add(c + n * 0.006, {'head': 1})]
            for k in range(4):
                q = [e[k], e[(k + 1) % 4], e[4]]
                P.face(q if sx < 0 else q[::-1], 'eye')
    # tail: bushy, carried low
    tl = [((0, 0.60, 0.84), 0.050, {'hips': 0.5, 'tail1': 0.5}), ((0, 0.66, 0.74), 0.068, {'tail1': 1}),
          ((0, 0.71, 0.62), 0.085, {'tail1': 0.5, 'tail2': 0.5}), ((0, 0.75, 0.50), 0.088, {'tail2': 1}),
          ((0, 0.775, 0.40), 0.078, {'tail2': 0.5, 'tail3': 0.5}), ((0, 0.79, 0.30), 0.055, {'tail3': 1}),
          ((0, 0.795, 0.22), 0.02, {'tail3': 1})]
    if lod == 1: tl = tl[0::2] + [tl[-1]] if len(tl) % 2 == 0 else tl[0::2]
    if lod == 2: tl = [tl[0], tl[3], tl[6]]
    trs = []
    for i, (c, r, w) in enumerate(tl):
        nxt = tl[min(i + 1, len(tl) - 1)][0]; prv = tl[max(i - 1, 0)][0]
        ax = Vector(nxt) - Vector(prv)
        trs.append((ring_axis(c, ax, r, max(4, NB - 3), rx=r * 0.85), w))
    loft(P, trs, lambda r, k, n: 'tailtip' if r >= len(trs) - 2 else 'tail', cap0=False, cap1=True)
    # legs: list of joints (center, radius x, radius y, weights)
    for s, sx in (('L', 1), ('R', -1)):
        fl = [((0.105 * sx, -0.47, 0.84), 0.075, 0.10, {'chest': 1}),
              ((0.11 * sx, -0.44, 0.66), 0.068, 0.085, {'upperarm.' + s: 1}),
              ((0.11 * sx, -0.41, 0.52), 0.05, 0.06, {'upperarm.' + s: 0.5, 'forearm.' + s: 0.5}),
              ((0.108 * sx, -0.42, 0.34), 0.042, 0.05, {'forearm.' + s: 1}),
              ((0.105 * sx, -0.43, 0.16), 0.03, 0.034, {'forearm.' + s: 0.5, 'fpaw.' + s: 0.5}),
              ((0.105 * sx, -0.455, 0.07), 0.034, 0.04, {'fpaw.' + s: 1})]
        hl = [((0.115 * sx, 0.44, 0.86), 0.085, 0.13, {'hips': 1}),
              ((0.125 * sx, 0.38, 0.66), 0.08, 0.11, {'thigh.' + s: 1}),
              ((0.12 * sx, 0.31, 0.50), 0.055, 0.07, {'thigh.' + s: 0.5, 'shin.' + s: 0.5}),
              ((0.118 * sx, 0.41, 0.37), 0.042, 0.055, {'shin.' + s: 1}),
              ((0.115 * sx, 0.50, 0.25), 0.03, 0.04, {'shin.' + s: 0.5, 'foot.' + s: 0.5}),
              ((0.112 * sx, 0.48, 0.12), 0.028, 0.032, {'foot.' + s: 1}),
              ((0.11 * sx, 0.465, 0.06), 0.033, 0.04, {'foot.' + s: 0.5, 'hpaw.' + s: 0.5})]
        if lod == 2: fl = [fl[0], fl[2], fl[4], fl[5]]; hl = [hl[0], hl[2], hl[4], hl[6]]
        for leg, pawb, front in ((fl, 'fpaw.' + s, True), (hl, 'hpaw.' + s, False)):
            lr = []
            for i, (c, rx, ry, w) in enumerate(leg):
                nxt = leg[min(i + 1, len(leg) - 1)][0]; prv = leg[max(i - 1, 0)][0]
                lr.append((ring_axis(c, Vector(prv) - Vector(nxt), ry, NL, rx=rx, up=Vector((1, 0, 0))), w))
            loft(P, lr, lambda r, k, n: ('legtop' if r <= 1 else ('legin' if (r >= 2 and 0.45 < k / n < 0.85) else 'leg')), cap0=True, cap1=False)
            # paw: a low wedge
            py = leg[-1][0][1]; px = leg[-1][0][0]
            pw = {pawb: 1.0}
            bot = [(px - 0.042, py + 0.03, 0.0), (px + 0.042, py + 0.03, 0.0), (px + 0.04, py - 0.075, 0.0), (px - 0.04, py - 0.075, 0.0)]
            top = [(px - 0.035, py + 0.03, 0.07), (px + 0.035, py + 0.03, 0.07), (px + 0.03, py - 0.06, 0.035), (px - 0.03, py - 0.06, 0.035)]
            lid = loft(P, [(bot, pw), (top, pw)], lambda r, k, n: 'paw', cap0=True, cap1=True)
    return P

def tag_color(tag, center, normal):
    """Coat colors from the gray wolf references."""
    j = lambda c, a=0.03: tuple(max(0, min(1, v * (1 + rng.uniform(-a, a)))) for v in c)
    SADDLE = (0.20, 0.19, 0.18); GRIZZLE = (0.42, 0.40, 0.37); OCHRE = (0.60, 0.50, 0.38)
    CREAM = (0.86, 0.82, 0.74); MUZZLE = (0.70, 0.63, 0.53); CROWN = (0.50, 0.43, 0.37)
    y, z = center.y, center.z
    if tag == 'eye': return (0.95, 0.62, 0.12)
    if tag == 'ear_in': return j(CREAM, 0.03)
    if tag == 'ear': return j((0.30, 0.26, 0.23))
    if tag == 'paw': return j((0.36, 0.32, 0.28))
    if tag == 'tailtip': return j((0.10, 0.09, 0.09))
    if tag == 'tail':
        return j(SADDLE) if normal.y > 0.3 or normal.z > 0.3 else j(OCHRE if abs(normal.x) > 0.5 else GRIZZLE)
    if tag == 'jaw':
        return j(CREAM, 0.03)
    if tag == 'muzzle':
        if y < -1.09: return (0.06, 0.05, 0.05)            # nose leather
        return j(CREAM, 0.03) if normal.z < -0.2 or (abs(normal.x) > 0.7 and z < 1.02) else j(MUZZLE)
    if tag == 'legin': return j(CREAM, 0.04)
    if tag == 'legtop': return j(OCHRE) if normal.z < 0.4 else j(GRIZZLE)
    if tag == 'leg': return j((0.66, 0.56, 0.43))
    # body
    if y < -0.70:  # head
        if normal.z < -0.3 or (abs(normal.x) > 0.6 and z < 1.04 and y < -0.78): return j(CREAM, 0.03)  # cheeks, throat
        if y < -0.88 and normal.z > 0.4: return j(MUZZLE)
        return j(CROWN)
    if normal.z < -0.45: return j(CREAM, 0.04)  # belly, chest, throat
    if y < -0.52 and normal.z < 0.1: return j(CREAM if normal.z < -0.15 else OCHRE)  # neck front
    if normal.z > 0.55 and -0.62 < y < 0.50: return j(SADDLE, 0.05)  # saddle
    if normal.z > 0.2 and -0.62 < y < 0.50: return j(GRIZZLE, 0.04)
    return j(OCHRE, 0.035)

def to_object(P, name):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in P.v], [], P.f)
    me.validate(); me.update()
    obj = bpy.data.objects.new(name, me)
    scene.collection.objects.link(obj)
    # recalc outward normals
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    for poly in me.polygons: poly.use_smooth = False
    # vertex colors per face corner
    ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    for pi, poly in enumerate(me.polygons):
        col = tag_color(P.c[pi], poly.center, poly.normal)
        for li in poly.loop_indices: ca.data[li].color_srgb = (col[0], col[1], col[2], 1.0)
    me.color_attributes.active_color = ca
    # weights
    for vi, w in enumerate(P.w):
        for b, val in w.items():
            vg = obj.vertex_groups.get(b) or obj.vertex_groups.new(name=b)
            vg.add([vi], val, 'REPLACE')
    obj.parent = arm
    mod = obj.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
    obj.data.materials.append(MAT)
    return obj

MAT = bpy.data.materials.new('WolfCoat')
MAT.use_nodes = True
nt = MAT.node_tree
bsdf = nt.nodes.get('Principled BSDF')
attr = nt.nodes.new('ShaderNodeVertexColor'); attr.layer_name = 'Col'
nt.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.92
bsdf.inputs['Metallic'].default_value = 0.0

LODS = []
for lod in (0, 1, 2):
    rng.seed(7 + lod)
    o = to_object(build(lod), 'Wolf_LOD%d' % lod)
    tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    print('LOD%d tris %d verts %d' % (lod, tris, len(o.data.vertices)))
    LODS.append(o)

# ---------------- animation ----------------
pbs = arm.pose.bones
REST = {b.name: b.matrix_local.to_3x3() for b in arm_data.bones}
for pb in pbs: pb.rotation_mode = 'QUATERNION'

def G(bone, rx=0.0, ry=0.0, rz=0.0):
    """Quaternion for rotations about the rest-frame global axes (X pitch: + = leg swings back / nose down,
    Y roll, Z yaw), expressed in the bone's local space."""
    inv = REST[bone].inverted()
    q = Quaternion()
    for ax, a in ((Vector((0, 0, 1)), rz), (Vector((0, 1, 0)), ry), (Vector((1, 0, 0)), rx)):
        if a: q = Quaternion(inv @ ax, a) @ q
    return q

def L(bone, x=0.0, y=0.0, z=0.0):
    return REST[bone].inverted() @ Vector((x, y, z))

def clear_pose():
    for pb in pbs:
        pb.rotation_quaternion = Quaternion(); pb.location = Vector()

def make_action(name, frames, pose_fn, loop=True):
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    arm.animation_data_create()
    arm.animation_data.action = act
    for f in range(frames + 1):
        clear_pose()
        t = (f % frames) / frames if loop else f / frames
        pose_fn(t, f)
        for pb in pbs:
            pb.keyframe_insert('rotation_quaternion', frame=f + 1)
            if pb.name in ('root', 'hips'): pb.keyframe_insert('location', frame=f + 1)
    # push to NLA so every action exports
    tr = arm.animation_data.nla_tracks.new(); tr.name = name
    st = tr.strips.new(name, 1, act); st.name = name
    arm.animation_data.action = None
    return act

S = math.sin; C = math.cos; TAU = 2 * math.pi
def setq(b, q):
    pbs[b].rotation_quaternion = q @ pbs[b].rotation_quaternion
def rot(b, rx=0, ry=0, rz=0): setq(b, G(b, rx, ry, rz))

def leg(side, front, phase, swing, lift):
    """One leg over a stride. phase 0..1, stance first half then swing."""
    a = TAU * phase
    sw = -C(a) * swing   # + = back (stance pushes back), - = forward
    up = max(0.0, S(a)) * lift  # flex during swing (second half when S>0?) choose half
    up = max(0.0, -S(a)) * lift
    if front:
        rot('upperarm.' + side, rx=sw * 0.8 - up * 0.25)
        rot('forearm.' + side, rx=up * 1.1)
        rot('fpaw.' + side, rx=up * 0.9 - 0.1 * max(0, sw))
    else:
        rot('thigh.' + side, rx=sw * 0.85 + up * 0.15)
        rot('shin.' + side, rx=-up * 0.9)
        rot('foot.' + side, rx=up * 0.7)
        rot('hpaw.' + side, rx=-up * 0.4)

def idle(t, f):
    b = S(TAU * t * 2)  # two breaths per loop
    rot('chest', rx=0.015 * b); rot('spine', rx=-0.01 * b)
    rot('neck', rx=-0.06 + 0.02 * S(TAU * t), rz=0.25 * S(TAU * t))
    rot('head', rx=0.05, rz=0.12 * S(TAU * t + 0.6))
    rot('tail1', rz=0.10 * S(TAU * t * 2)); rot('tail2', rz=0.12 * S(TAU * t * 2 - 0.6))
    pbs['hips'].location = L('hips', z=-0.004 * b)

def walk(t, f):
    # lateral sequence walk: LH, LF, RH, RF
    for side, front, off in (('L', False, 0.0), ('L', True, 0.25), ('R', False, 0.5), ('R', True, 0.75)):
        leg(side, front, (t + off) % 1, 0.32, 0.55)
    a = TAU * t
    rot('hips', rz=0.05 * S(a), ry=0.03 * S(a)); rot('chest', rz=-0.05 * S(a), ry=-0.03 * S(a))
    rot('neck', rx=-0.12 + 0.04 * S(2 * a)); rot('head', rx=0.10 - 0.03 * S(2 * a))
    rot('tail1', rx=-0.05, rz=0.12 * S(a)); rot('tail2', rz=0.15 * S(a - 0.7)); rot('tail3', rz=0.15 * S(a - 1.4))
    pbs['hips'].location = L('hips', z=0.012 * S(2 * a))

def run(t, f):
    # rotary gallop: hinds nearly together, then fronts
    for side, front, off in (('L', False, 0.0), ('R', False, 0.08), ('L', True, 0.5), ('R', True, 0.58)):
        leg(side, front, (t + off) % 1, 0.62, 0.95)
    a = TAU * t
    flex = S(a + 0.4)  # spine gathers and stretches
    rot('hips', rx=0.12 * flex); rot('spine', rx=-0.10 * flex); rot('chest', rx=-0.08 * flex)
    rot('neck', rx=0.05 + 0.10 * S(a + 1.6)); rot('head', rx=0.18)
    rot('tail1', rx=-0.75 - 0.1 * flex); rot('tail2', rx=-0.15 + 0.1 * S(a)); rot('tail3', rx=0.08 * S(a - 1))
    rot('jaw', rx=-0.12)
    pbs['hips'].location = L('hips', z=0.05 * S(2 * a + 0.5))
    pbs['root'].location = L('root', z=0.035 * max(0, S(a + 0.3)))

def ease(x): x = max(0, min(1, x)); return x * x * (3 - 2 * x)
def attack(t, f):
    # crouch (0-.3), lunge+bite (.3-.55), recover
    crouch = ease(t / 0.3) * (1 - ease((t - 0.3) / 0.12))
    lunge = ease((t - 0.3) / 0.15) * (1 - ease((t - 0.6) / 0.4))
    bite = max(0, S(math.pi * min(1, max(0, (t - 0.25) / 0.35))))
    snap = ease((t - 0.47) / 0.06) * (1 - ease((t - 0.7) / 0.2))
    rot('thigh.L', rx=-0.35 * crouch + 0.35 * lunge); rot('thigh.R', rx=-0.35 * crouch + 0.35 * lunge)
    rot('shin.L', rx=0.45 * crouch - 0.2 * lunge); rot('shin.R', rx=0.45 * crouch - 0.2 * lunge)
    rot('foot.L', rx=-0.3 * crouch); rot('foot.R', rx=-0.3 * crouch)
    rot('upperarm.L', rx=0.25 * crouch - 0.6 * lunge); rot('upperarm.R', rx=0.25 * crouch - 0.6 * lunge)
    rot('forearm.L', rx=0.4 * crouch + 0.5 * lunge); rot('forearm.R', rx=0.4 * crouch + 0.5 * lunge)
    rot('chest', rx=0.10 * crouch - 0.22 * lunge); rot('hips', rx=0.06 * crouch)
    rot('neck', rx=0.25 * crouch - 0.15 * lunge); rot('head', rx=-0.15 * bite + 0.25 * snap)
    rot('jaw', rx=0.75 * bite * (1 - snap))
    rot('tail1', rx=-0.35 * (crouch + lunge))
    pbs['root'].location = L('root', y=0.10 * crouch - 0.40 * lunge, z=-0.08 * crouch + 0.06 * lunge)

def death(t, f):
    k1 = ease(t / 0.35); k2 = ease((t - 0.25) / 0.55); k3 = ease((t - 0.6) / 0.4)
    # hit, legs buckle, roll onto the left side
    rot('root', ry=-1.42 * k2)
    pbs['root'].location = L('root', x=-0.10 * k2, z=0.06 * k2 - 0.10 * S(math.pi * k1) * (1 - k2))
    for s in ('L', 'R'):
        rot('upperarm.' + s, rx=-0.3 * k2 + 0.25 * k1 * (1 - k2)); rot('forearm.' + s, rx=0.9 * k1 * (1 - k2) + 0.3 * k2)
        rot('thigh.' + s, rx=-0.5 * k1 * (1 - k2) - 0.25 * k2); rot('shin.' + s, rx=0.3 * k2)
    rot('neck', rx=0.3 * k1 - 0.5 * k2, rz=-0.3 * k3); rot('head', rx=-0.2 * k2)
    rot('jaw', rx=0.25 * k3)
    rot('tail1', rx=-0.4 * k2, rz=0.4 * k3)
    rot('hips', rx=0.1 * k1)

def howl(t, f):
    up = ease(t / 0.25) * (1 - ease((t - 0.82) / 0.18))
    rot('neck', rx=-0.95 * up); rot('head', rx=-0.45 * up)
    rot('jaw', rx=0.35 * up * (0.85 + 0.15 * S(TAU * t * 3)))
    rot('chest', rx=-0.06 * up); rot('hips', rx=0.05 * up)
    for s in ('L', 'R'):
        rot('thigh.' + s, rx=-0.10 * up); rot('shin.' + s, rx=0.12 * up)
    rot('tail1', rx=-0.05, rz=0.05 * S(TAU * t))

make_action('idle', 72, idle)
make_action('walk', 24, walk)
make_action('run', 14, run)
make_action('attack', 19, attack, loop=False)
make_action('death', 29, death, loop=False)
make_action('howl', 72, howl, loop=False)

# ---------------- export ----------------
bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True)
for o in LODS: o.select_set(True)
kw = dict(filepath=os.path.join(OUT, 'wolf_raw.glb'), export_format='GLB', use_selection=True,
          export_animations=True, export_skins=True, export_animation_mode='NLA_TRACKS',
          export_yup=True, export_apply=False, export_force_sampling=True, export_optimize_animation_size=True,
          export_def_bones=False, export_morph=False, export_cameras=False, export_lights=False)
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'wolf.blend'))
print('EXPORTED')
