# Sundown Reach (0.60): the gear a rider wears and carries, modelled in Blender from its own mesh primitives.
# Usage: python3 build_gear.py OUT.json   (with the bpy module)
#
# Hats sit on the head bone, shoulder pieces on the upper arm, weapons in the right fist, off-hand pieces in the left
# (shields on the left forearm), holsters on the hips, spurs on the heels, bolos and medallions on the chest. Each model
# is built in the man's rest pose (Blender, -Y front); the game moves it to the woman's joints and scales it there.
# Every part is unwrapped into one quarter of a 64 px swatch the game paints per item: q0 the main material (felt,
# leather, steel, walnut), q1 the trim (hat band, stock, wrapping), q2 metal fittings (brass, silver or iron by the
# item's quality), q3 glass and glow (lamp glass, galvanic coils, crystals). Glowing parts carry an emissive value.
import bpy, bmesh, math, json, sys
from mathutils import Vector, Matrix, Quaternion

OUT = sys.argv[-1] if sys.argv[-1].endswith('.json') else '/tmp/gear.json'
TAU = 2 * math.pi
S, C = math.sin, math.cos

# the man's joints (build_human.py, male)
J = dict(head=Vector((0, -0.01, 1.97)), shL=Vector((0.30, 0.01, 1.79)), elL=Vector((0.37, 0.03, 1.43)), wrL=Vector((0.41, 0.0, 1.13)), htL=Vector((0.43, -0.02, 0.92)),
         wrR=Vector((-0.41, 0.0, 1.13)), htR=Vector((-0.43, -0.02, 0.92)), hips=Vector((0, 0, 1.10)), anL=Vector((0.12, 0.02, 0.12)), anR=Vector((-0.12, 0.02, 0.12)), chest=Vector((0, 0, 1.80)))
HAT_Z = 2.195            # where a hat's band sits on the man's head
HEAD_CY = -0.01

class Model:
    def __init__(s, name, bone, anchor):
        s.name, s.bone, s.anchor = name, bone, anchor
        s.V, s.N, s.UV, s.CO, s.E, s.F = [], [], [], [], [], []
    def add(s, bm, q=0, mat=Matrix(), proj='cyl', shade=1.0, emi=0.0, smooth=True, flip=False, uvscale=1.0):
        """add a bmesh made at the origin: q is the swatch quarter, proj how it is unwrapped (in its own frame)"""
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        bm.normal_update()
        loc = [v.co.copy() for v in bm.verts]
        mn = Vector((min(p.x for p in loc), min(p.y for p in loc), min(p.z for p in loc))); mx = Vector((max(p.x for p in loc), max(p.y for p in loc), max(p.z for p in loc)))
        ext = mx - mn; ext = Vector((max(ext.x, 1e-4), max(ext.y, 1e-4), max(ext.z, 1e-4)))
        qx, qy = (q % 2) * 0.5, (q // 2) * 0.5
        rot = mat.to_3x3().normalized()
        for f in bm.faces:
            fn = f.normal
            idx = []
            for v in f.verts:
                p = v.co
                if proj == 'cyl':
                    u = math.atan2(p.x - (mn.x + mx.x) / 2, p.y - (mn.y + mx.y) / 2) / TAU + 0.5; t = (p.z - mn.z) / ext.z
                else:   # box: project along the face's main axis
                    a = max(range(3), key=lambda i: abs(fn[i])); o = [i for i in range(3) if i != a]
                    u = (p[o[0]] - mn[o[0]]) / ext[o[0]]; t = (p[o[1]] - mn[o[1]]) / ext[o[1]]
                u = (u * uvscale) % 1.0 if uvscale != 1 else u
                n = (rot @ (v.normal if smooth else fn)).normalized()
                s.V.append(tuple(mat @ p)); s.N.append(tuple(n)); s.UV.append((qx + 0.03 + 0.44 * min(1, max(0, u)), qy + 0.03 + 0.44 * min(1, max(0, t))))
                s.CO.append(shade); s.E.append(emi); idx.append(len(s.V) - 1)
            s.F.append(idx[::-1] if flip else idx)
        bm.free()
    def data(s):
        # Blender (x, y, z) -> game (x, z, -y)
        g = lambda v: (round(v[0], 5), round(v[2], 5), round(-v[1], 5))
        return {'bone': s.bone, 'anchor': s.anchor, 'v': [g(v) for v in s.V], 'n': [g(v) for v in s.N], 'uv': [(round(u, 4), round(t, 4)) for u, t in s.UV],
                'c': [round(c, 3) for c in s.CO], 'e': [round(e, 3) for e in s.E], 'f': s.F}

# ---------------- primitives (Blender's own) ----------------
def cone(r1, r2, h, seg=12, caps=True):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=h)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, h / 2)); return bm
def cube(x, y, z):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, verts=bm.verts, vec=(x, y, z)); return bm
def ico(r, sub=1, s=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); bmesh.ops.scale(bm, verts=bm.verts, vec=s); return bm
def uvsphere(r, seg=12, ring=8, s=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=r); bmesh.ops.scale(bm, verts=bm.verts, vec=s); return bm
def lathe(profile, seg=16, shape=None):
    """revolve a profile of (r, z) around Z; shape(a) -> (sx, sy) squashes the ring (an oval hat)"""
    bm = bmesh.new(); rows = []
    for (r, z) in profile:
        row = []
        for k in range(seg):
            a = TAU * k / seg; sx, sy = shape(a) if shape else (1, 1)
            row.append(bm.verts.new((r * S(a) * sx, -r * C(a) * sy, z)))
        rows.append(row)
    for i in range(len(rows) - 1):
        for k in range(seg):
            k2 = (k + 1) % seg
            bm.faces.new((rows[i][k], rows[i][k2], rows[i + 1][k2], rows[i + 1][k]))
    if profile[-1][0] < 1e-4 or True:
        pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm
def brim(r_in, r_out, z, curl=0.0, droop=0.0, seg=20, shape=None, th=0.012, front_dip=0.0):
    """a hat brim: a flat ring with its sides curled up (curl) or its edge turned down (droop), two-sided with a rim"""
    bm = bmesh.new(); top, bot, rows = [], [], []
    for i, rr in enumerate([r_in, (r_in + r_out) / 2, r_out]):
        rt, rb = [], []
        for k in range(seg):
            a = TAU * k / seg; sx, sy = shape(a) if shape else (1, 1)
            side = abs(S(a)); t = i / 2
            zz = z + curl * side ** 2 * t * t - droop * t * t - front_dip * max(0, C(a)) * t * t
            p = Vector((rr * S(a) * sx, -rr * C(a) * sy, zz))
            rt.append(bm.verts.new(p + Vector((0, 0, th / 2)))); rb.append(bm.verts.new(p - Vector((0, 0, th / 2))))
        top.append(rt); bot.append(rb)
    for i in range(2):
        for k in range(seg):
            k2 = (k + 1) % seg
            bm.faces.new((top[i][k], top[i][k2], top[i + 1][k2], top[i + 1][k]))
            bm.faces.new((bot[i][k2], bot[i][k], bot[i + 1][k], bot[i + 1][k2]))
    for k in range(seg):
        k2 = (k + 1) % seg
        bm.faces.new((top[2][k], top[2][k2], bot[2][k2], bot[2][k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm
def prism(pts2d, depth):
    """extrude a flat outline (x, z) along Y: blades, axe heads, fringe, plates"""
    bm = bmesh.new()
    f = [bm.verts.new((x, -depth / 2, z)) for x, z in pts2d]; b = [bm.verts.new((x, depth / 2, z)) for x, z in pts2d]
    bm.faces.new(f[::-1]); bm.faces.new(b)
    n = len(pts2d)
    for k in range(n): bm.faces.new((f[k], f[(k + 1) % n], b[(k + 1) % n], b[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return bm

def T(x=0, y=0, z=0): return Matrix.Translation((x, y, z))
def R(ax, ang): return Matrix.Rotation(ang, 4, ax)
def Sc(x, y=None, z=None): return Matrix.Diagonal((x, y if y is not None else x, z if z is not None else x, 1))

MODELS = {}
def model(name, bone, anchor):
    m = Model(name, bone, anchor); MODELS[name] = m; return m

# ---------------- hats ----------------
OVAL = lambda a: (0.93, 1.06)     # hats are longer front to back than side to side
HB = T(0, HEAD_CY, HAT_Z)
def crown(m, prof, q=0, crease=0.0, pinch=0.0, shape=OVAL):
    def sh(a):
        sx, sy = shape(a)
        return sx * (1 - pinch * max(0, C(a)) ** 4), sy
    bm = lathe(prof, 20, sh)
    if crease:   # the cattleman's crease: the top pressed down along the middle
        top = max(v.co.z for v in bm.verts)
        for v in bm.verts:
            if v.co.z > top - 0.03: v.co.z -= crease * max(0, 1 - abs(v.co.x) / 0.05)
    m.add(bm, q, HB, 'cyl')
def band(m, r, h, q=1, z=0.005, shape=OVAL):
    m.add(lathe([(r, z), (r, z + h)], 20, shape), q, HB, 'cyl')

def hat(name, kind):
    m = model('hat_' + name, 'head', 'head')
    if kind == 'stetson':
        crown(m, [(0.128, 0), (0.125, 0.06), (0.118, 0.11), (0.10, 0.135), (0.0, 0.14)], crease=0.03, pinch=0.25)
        m.add(brim(0.125, 0.25, 0.0, curl=0.06, droop=0.0, shape=OVAL), 0, HB, 'cyl'); band(m, 0.129, 0.028)
    elif kind == 'highcrown':
        crown(m, [(0.128, 0), (0.124, 0.1), (0.115, 0.17), (0.09, 0.195), (0.0, 0.2)], crease=0.025, pinch=0.2)
        m.add(brim(0.125, 0.27, 0.0, curl=0.03, droop=0.01, shape=OVAL), 0, HB, 'cyl'); band(m, 0.129, 0.03)
    elif kind == 'flatbrim':
        crown(m, [(0.128, 0), (0.126, 0.11), (0.12, 0.127), (0.0, 0.13)])
        m.add(brim(0.125, 0.26, 0.0, shape=OVAL), 0, HB, 'cyl'); band(m, 0.129, 0.03)
    elif kind == 'bowler':
        crown(m, [(0.125, 0), (0.13, 0.04), (0.125, 0.085), (0.1, 0.115), (0.06, 0.13), (0.0, 0.133)])
        m.add(brim(0.124, 0.17, 0.0, curl=0.025, shape=OVAL), 0, HB, 'cyl'); band(m, 0.131, 0.022)
    elif kind == 'tophat':
        crown(m, [(0.122, 0), (0.12, 0.08), (0.124, 0.2), (0.128, 0.245), (0.0, 0.248)])
        m.add(brim(0.12, 0.18, 0.0, curl=0.03, shape=OVAL), 0, HB, 'cyl'); band(m, 0.123, 0.04)
    elif kind == 'slouch':
        crown(m, [(0.13, 0), (0.13, 0.07), (0.115, 0.11), (0.0, 0.118)], crease=0.012)
        m.add(brim(0.128, 0.28, 0.0, droop=0.06, front_dip=0.02, shape=OVAL), 0, HB, 'cyl'); band(m, 0.131, 0.025)
    elif kind == 'kepi':
        bm = lathe([(0.124, -0.01), (0.128, 0.06), (0.125, 0.125), (0.11, 0.15), (0.0, 0.153)], 16, lambda a: (0.97, 1.05)); m.add(bm, 0, HB @ T(0, 0.01, 0.005) @ R('X', -0.1), 'cyl')
        m.add(brim(0.06, 0.10, 0.0, shape=lambda a: (1.0, 1.0) if C(a) > 0.2 else (0.4, 0.4)), 1, HB @ T(0, -0.09, -0.005) @ Sc(1.2, 1.0, 1.0), 'cyl')
        m.add(cube(0.04, 0.008, 0.022), 2, HB @ T(0, -0.13, 0.04), 'box', emi=0.1)
        band(m, 0.126, 0.02, 1, z=-0.005)
    elif kind == 'hardee':
        crown(m, [(0.128, 0), (0.126, 0.1), (0.118, 0.14), (0.0, 0.145)], crease=0.02)
        bm = brim(0.125, 0.25, 0.0, shape=OVAL)
        for v in bm.verts:   # the right side of the brim pinned up against the crown
            if v.co.x < -0.12: v.co.z += (-0.12 - v.co.x) * 1.6
        m.add(bm, 0, HB, 'cyl'); band(m, 0.129, 0.02)
        m.add(ico(0.02, 1), 2, HB @ T(-0.14, -0.02, 0.07), 'cyl', emi=0.1)
        m.add(cone(0.008, 0.002, 0.12, 6), 3, HB @ T(-0.13, 0.03, 0.08) @ R('X', 0.6), 'cyl')   # a plume
    elif kind == 'sombrero':
        crown(m, [(0.128, 0), (0.12, 0.1), (0.09, 0.17), (0.0, 0.19)], shape=lambda a: (1, 1))
        m.add(brim(0.125, 0.40, 0.0, curl=0.08, shape=lambda a: (1, 1), seg=24), 0, HB, 'cyl'); band(m, 0.125, 0.03, shape=lambda a: (1, 1))
    elif kind == 'flatcap':
        m.add(lathe([(0.128, 0), (0.136, 0.05), (0.13, 0.11), (0.1, 0.138), (0.0, 0.146)], 16, lambda a: (1.0, 1.08 + 0.12 * max(0, C(a)))), 0, HB @ R('X', -0.15), 'cyl')
        m.add(brim(0.07, 0.11, 0.0, shape=lambda a: (1.0, 1.0) if C(a) > 0.3 else (0.3, 0.3)), 0, HB @ T(0, -0.085, -0.005) @ Sc(1.3, 0.9, 1), 'cyl')
    elif kind == 'straw':
        crown(m, [(0.128, 0), (0.128, 0.122), (0.0, 0.125)], shape=lambda a: (0.96, 1.04))
        m.add(brim(0.125, 0.22, 0.0, shape=lambda a: (0.96, 1.04)), 0, HB, 'cyl', uvscale=3); band(m, 0.13, 0.03)
    elif kind == 'bonnet':
        bm = lathe([(0.0, -0.13), (0.11, -0.12), (0.138, -0.04), (0.143, 0.04), (0.134, 0.1), (0.1, 0.142), (0.0, 0.155)], 16)
        m.add(bm, 0, HB @ T(0, 0.02, -0.02), 'cyl')
        m.add(brim(0.1, 0.2, 0.0, shape=lambda a: (1, 1) if C(a) > 0 else (0.5, 0.5)), 0, HB @ T(0, -0.03, -0.03) @ R('X', 1.25), 'cyl')
        m.add(cube(0.012, 0.02, 0.16), 1, HB @ T(0.08, -0.05, -0.18), 'box'); m.add(cube(0.012, 0.02, 0.16), 1, HB @ T(-0.08, -0.05, -0.18), 'box')
    elif kind == 'fur':
        m.add(lathe([(0.132, -0.01), (0.136, 0.06), (0.126, 0.12), (0.08, 0.15), (0.0, 0.156)], 16, lambda a: (0.96, 1.04)), 0, HB, 'cyl')
        pts = [Vector((0, 0.12, 0.04)), Vector((0, 0.2, -0.05)), Vector((0.02, 0.24, -0.18)), Vector((0.03, 0.25, -0.3))]
        for i in range(3):
            a, b = pts[i], pts[i + 1]; d = b - a
            bm = cone(0.035 - i * 0.006, 0.03 - i * 0.006, d.length, 8); q = Vector((0, 0, 1)).rotation_difference(d.normalized())
            m.add(bm, 1 if i % 2 else 0, HB @ T(*a) @ q.to_matrix().to_4x4(), 'cyl')
    elif kind == 'ironhelm':
        m.add(lathe([(0.138, -0.06), (0.142, 0.0), (0.14, 0.06), (0.12, 0.11), (0.07, 0.14), (0.0, 0.15)], 16, OVAL), 0, HB, 'cyl')
        m.add(brim(0.136, 0.2, -0.02, droop=0.03, shape=OVAL), 0, HB, 'cyl')
        m.add(cube(0.02, 0.02, 0.1), 2, HB @ T(0, -0.15, 0.0), 'box')
        for x in (-0.1, -0.05, 0.05, 0.1): m.add(ico(0.008, 0), 2, HB @ T(x, -0.135, 0.01), 'cyl')
    elif kind == 'rebozo':
        m.add(lathe([(0.0, -0.06), (0.14, -0.05), (0.146, 0.04), (0.136, 0.1), (0.1, 0.142), (0.0, 0.155)], 16, lambda a: (1, 1.06)), 0, HB @ T(0, 0.015, -0.02), 'cyl')
        bm = cube(0.36, 0.06, 0.22)
        for v in bm.verts: v.co.y += 0.02 * abs(v.co.x) / 0.18
        m.add(bm, 0, HB @ T(0, 0.12, -0.29), 'box')
    return m

for nm, k in [('stetson', 'stetson'), ('highcrown', 'highcrown'), ('flatbrim', 'flatbrim'), ('bowler', 'bowler'), ('tophat', 'tophat'), ('slouch', 'slouch'), ('kepi', 'kepi'),
              ('hardee', 'hardee'), ('sombrero', 'sombrero'), ('flatcap', 'flatcap'), ('straw', 'straw'), ('bonnet', 'bonnet'), ('fur', 'fur'), ('ironhelm', 'ironhelm'), ('rebozo', 'rebozo')]:
    hat(nm, k)

# ---------------- shoulders (the left one; the game mirrors it for the right) ----------------
SB = T(*J['shL'])
def shoulder(name, kind):
    m = model('sho_' + name, 'upperarm.L', 'shL')
    if kind == 'pads':
        m.add(uvsphere(0.13, 14, 7, (1.0, 1.15, 0.55)), 0, SB @ T(0.0, 0, 0.04) @ R('Y', -0.35), 'cyl')
        m.add(cube(0.17, 0.2, 0.02), 1, SB @ T(-0.04, 0, 0.09) @ R('Y', -0.3), 'box')
    elif kind == 'fringe':
        m.add(uvsphere(0.125, 14, 7, (1.0, 1.15, 0.5)), 0, SB @ T(0, 0, 0.035) @ R('Y', -0.35), 'cyl')
        for i in range(9):
            a = -0.9 + 1.8 * i / 8
            bm = cube(0.012, 0.03, 0.11); m.add(bm, 1, SB @ T(0.08 + 0.02 * C(a), -0.13 * S(a), -0.04) @ R('Z', a) @ R('Y', -0.4), 'box')
    elif kind == 'studded':
        for k, (dz, s) in enumerate([(0.06, 1.0), (0.0, 1.05), (-0.055, 1.08)]):
            m.add(uvsphere(0.13 * s, 14, 6, (1.0, 1.1, 0.42)), 0 if k % 2 == 0 else 1, SB @ T(0.03 * k, 0, dz) @ R('Y', -0.45), 'cyl')
        for i in range(6):
            a = -1.0 + 2.0 * i / 5; m.add(ico(0.014, 0), 2, SB @ T(0.09, -0.11 * S(a), 0.05 + 0.02 * C(a)), 'cyl')
    elif kind == 'pauldron':
        for k, (dz, s) in enumerate([(0.07, 1.0), (0.01, 1.08), (-0.05, 1.14)]):
            m.add(uvsphere(0.15 * s, 16, 6, (1.0, 1.12, 0.45)), 0, SB @ T(0.035 * k, 0, dz) @ R('Y', -0.5), 'cyl')
        m.add(cube(0.03, 0.26, 0.06), 2, SB @ T(-0.02, 0, 0.12) @ R('Y', -0.3), 'box')
        for i in range(5):
            a = -0.9 + 1.8 * i / 4; m.add(ico(0.012, 0), 2, SB @ T(0.13, -0.12 * S(a), -0.03), 'cyl')
    elif kind == 'epaulet':
        m.add(cube(0.16, 0.12, 0.02), 0, SB @ T(-0.03, 0, 0.085) @ R('Y', -0.25), 'box')
        m.add(cone(0.06, 0.065, 0.02, 12), 2, SB @ T(0.05, 0, 0.07) @ R('Y', -0.25), 'cyl', emi=0.1)
        for i in range(10):
            a = TAU * i / 10
            if C(a) < -0.6: continue
            m.add(cone(0.007, 0.006, 0.08, 4), 2, SB @ T(0.05 + 0.06 * C(a), 0.06 * S(a), 0.0), 'cyl', emi=0.05)
    elif kind == 'mantle':
        m.add(uvsphere(0.16, 14, 7, (1.0, 1.25, 0.5)), 0, SB @ T(-0.05, 0.02, 0.05) @ R('Y', -0.25), 'cyl')
        m.add(ico(0.06, 1, (1.2, 1.4, 0.6)), 1, SB @ T(0.07, 0.0, 0.02), 'cyl')
    return m
for nm in ('pads', 'fringe', 'studded', 'pauldron', 'epaulet', 'mantle'): shoulder(nm, nm)

# ---------------- weapons, built in a weapon frame: grip at the origin, barrel/blade along +Y, top along +Z ----------------
def hand_frame(side):
    """the weapon frame in the man's rest pose: the barrel points down the arm (so it points ahead when he aims), the
    top of the gun faces the front, and the grip sits in the middle of the fist"""
    wr, ht = J['wr' + side], J['ht' + side]
    fwd = (ht - wr).normalized()
    up = Vector((0, -1, 0)); up = (up - fwd * up.dot(fwd)).normalized()
    right = fwd.cross(up).normalized()
    # 0.62: the grip sits in the middle of the man's new, bigger fist (build_human.py curls the fingers round it),
    # a little toward the palm
    palm = Vector((-1 if side == 'L' else 1, 0, 0)); palm = (palm - fwd * palm.dot(fwd)).normalized()
    origin = wr + fwd * 0.168 + palm * 0.028
    M = Matrix(((right.x, fwd.x, up.x, origin.x), (right.y, fwd.y, up.y, origin.y), (right.z, fwd.z, up.z, origin.z), (0, 0, 0, 1)))
    return M
HR, HL = hand_frame('R'), hand_frame('L')
def tubeY(r, y0, y1, seg=8, r2=None):   # a cylinder along +Y
    bm = cone(r, r2 if r2 is not None else r, y1 - y0, seg); bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(-math.pi / 2, 3, 'X'))
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, y0, 0)); return bm
HEROIC_W = 1.35   # WoW draws weapons a third bigger than life, so they read from across a field
def wpn(name, frame=None, bone='hand.R', anchor='wrR'):
    return model('wpn_' + name, bone, anchor), (frame or HR) @ Sc(HEROIC_W)

def revolver(name, barrel=0.17):
    m, F = wpn(name)
    m.add(cube(0.03, 0.055, 0.1), 1, F @ T(0, -0.01, -0.04) @ R('X', 0.35), 'box')            # walnut grip
    m.add(tubeY(0.026, 0.0, 0.05, 6), 0, F @ T(0, 0.015, 0.035), 'cyl')                     # the cylinder
    m.add(tubeY(0.011, 0.04, 0.04 + barrel, 8), 0, F @ T(0, 0.015, 0.045), 'cyl')            # barrel
    m.add(cube(0.024, 0.06, 0.03), 0, F @ T(0, 0.01, 0.06), 'box')                           # frame
    m.add(cube(0.008, 0.03, 0.03), 2, F @ T(0, -0.025, 0.07) @ R('X', -0.5), 'box')          # hammer
    m.add(cube(0.004, 0.04, 0.02), 2, F @ T(0, 0.015, 0.0), 'box')                            # trigger guard
revolver('revolver'); revolver('longiron', 0.27)

def longgun(name, length=0.95, stock=0.42, bayonet=False, lever=False, double=False, sawed=False, bands=2):
    m, F = wpn(name)
    L = length * (0.55 if sawed else 1.0)
    m.add(cube(0.045, stock, 0.08), 1, F @ T(0, -stock / 2 - 0.02, -0.01) @ R('X', 0.12), 'box')    # stock
    m.add(cube(0.04, 0.14, 0.05), 1, F @ T(0, 0.07, 0.02), 'box')                                    # wrist and fore-end
    if double:
        for x in (-0.012, 0.012): m.add(tubeY(0.012, 0.0, L, 8), 0, F @ T(x, 0, 0.05), 'cyl')
    else:
        m.add(tubeY(0.012, 0.0, L, 8), 0, F @ T(0, 0, 0.05), 'cyl')
        m.add(cube(0.03, L * 0.6, 0.03), 1, F @ T(0, L * 0.3 + 0.1, 0.03), 'box')                    # the long fore-stock
    for i in range(bands): m.add(tubeY(0.02, 0.0, 0.015, 8), 2, F @ T(0, L * (0.35 + 0.3 * i), 0.045), 'cyl')
    m.add(cube(0.03, 0.06, 0.035), 2, F @ T(0, 0.0, 0.055), 'box')                                    # the lock
    m.add(cube(0.006, 0.04, 0.025), 2, F @ T(0, -0.01, 0.0), 'box')
    if lever: m.add(cube(0.008, 0.09, 0.012), 2, F @ T(0, -0.02, -0.04) @ R('X', -0.2), 'box')
    if bayonet:
        m.add(tubeY(0.006, 0.0, 0.32, 4, 0.001), 3, F @ T(0, L, 0.035), 'cyl')
revolver('_x')
del MODELS['wpn__x']
longgun('rifle', bayonet=True, bands=3); longgun('carbine', length=0.7, bands=1); longgun('repeater', length=0.8, lever=True, bands=1)
longgun('shotgun', length=0.8, double=True, bands=1); longgun('coachgun', length=0.8, double=True, sawed=True, bands=0)

def blade(name, kind):
    m, F = wpn(name)
    m.add(cube(0.03, 0.11, 0.035), 1, F @ T(0, -0.02, 0), 'box')                    # wrapped grip
    if kind == 'bowie':
        m.add(cube(0.012, 0.02, 0.09), 2, F @ T(0, 0.04, 0), 'box')                  # guard
        m.add(prism([(0.0, 0.0), (0.27, 0.0), (0.3, 0.025), (0.22, 0.04), (0.0, 0.035)], 0.008), 0, F @ T(0, 0.05, -0.015) @ R('Z', math.pi / 2) @ R('X', math.pi / 2), 'box')
    elif kind == 'tomahawk':
        m.add(cube(0.022, 0.42, 0.022), 1, F @ T(0, 0.15, 0), 'box')
        m.add(prism([(-0.04, 0.0), (0.03, 0.0), (0.1, -0.05), (0.1, 0.05), (0.03, 0.02), (-0.04, 0.02)], 0.012), 0, F @ T(0, 0.33, 0.0) @ R('X', math.pi / 2) @ R('Z', 0), 'box')
    elif kind == 'saber':
        m.add(cube(0.008, 0.03, 0.1), 2, F @ T(0, 0.05, 0.02), 'box')
        bm = prism([(0.0, -0.012), (0.75, -0.01), (0.8, 0.012), (0.0, 0.012)], 0.006)
        for v in bm.verts: v.co.z += 0.06 * (v.co.x / 0.8) ** 2
        m.add(bm, 0, F @ T(0, 0.06, 0) @ R('Z', math.pi / 2), 'box')
for nm in ('bowie', 'tomahawk', 'saber'): blade(nm, nm)

def lamp(name, censer=False):
    m, F = wpn(name)
    # 0.62 the lantern hangs right side up just below the fist, from a wire bail the fist closes round
    m.add(cube(0.014, 0.014, 0.08), 2, F @ T(0, 0.0, 0), 'box')                                  # the bail's grip in the fist
    for sx in (-1, 1): m.add(cube(0.006, 0.09, 0.006), 2, F @ T(sx * 0.04, 0.045, 0) @ R('Z', sx * 0.35), 'box')   # the wire down to the hood
    base = F @ T(0, 0.33, 0) @ R('X', math.pi / 2)
    if censer:
        m.add(cone(0.004, 0.004, 0.16, 4), 2, F @ T(0, 0.04, 0) @ R('X', -math.pi / 2), 'cyl')
        m.add(uvsphere(0.07, 10, 6), 2, F @ T(0, 0.24, 0), 'cyl')
        m.add(uvsphere(0.05, 8, 5), 3, F @ T(0, 0.24, 0), 'cyl', emi=1.2)
        m.add(cone(0.06, 0.0, 0.07, 10), 2, F @ T(0, 0.2, 0) @ R('X', math.pi / 2), 'cyl')
    else:
        m.add(cone(0.065, 0.06, 0.03, 10), 2, base @ T(0, 0, 0.0), 'cyl')                         # the base
        m.add(cone(0.05, 0.05, 0.13, 10), 3, base @ T(0, 0, 0.03), 'cyl', emi=1.4)               # the glass
        for k in range(4):
            a = TAU * k / 4; m.add(cube(0.008, 0.008, 0.13), 2, base @ T(0.055 * S(a), 0.055 * C(a), 0.095), 'box')
        m.add(cone(0.065, 0.02, 0.06, 10), 2, base @ T(0, 0, 0.16), 'cyl')                        # the hood
        m.add(cone(0.012, 0.012, 0.05, 6), 2, base @ T(0, 0, 0.22), 'cyl')
lamp('lantern'); lamp('censer', True)

def staff(name, kind):
    m, F = wpn(name)
    if kind == 'raven':
        m.add(cube(0.03, 1.55, 0.03), 1, F @ T(0, -0.35, 0), 'box')
        m.add(ico(0.05, 1, (1.0, 1.8, 0.9)), 0, F @ T(0, -1.15, 0.02), 'cyl')                     # a carved raven head
        m.add(cone(0.02, 0.0, 0.08, 6), 2, F @ T(0, -1.24, 0.03) @ R('X', math.pi / 2), 'cyl')
        for i in range(3): m.add(cube(0.004, 0.02, 0.14), 3, F @ T(0.03, -1.05 + i * 0.05, -0.08), 'box', emi=0.2)
    elif kind == 'galv':
        m.add(tubeY(0.016, -0.25, 0.5, 8), 1, F, 'cyl')
        m.add(tubeY(0.035, 0.25, 0.5, 10), 2, F, 'cyl', uvscale=6)                                  # wound copper coil
        m.add(ico(0.035, 1), 2, F @ T(0, -0.27, 0), 'cyl')
        m.add(ico(0.045, 1), 3, F @ T(0, 0.56, 0), 'cyl', emi=1.6)
        m.add(ico(0.025, 1), 2, F @ T(0, 0.2, 0.04), 'cyl')
    elif kind == 'leyden':
        m.add(cube(0.03, 1.5, 0.03), 1, F @ T(0, -0.3, 0), 'box')
        m.add(cone(0.06, 0.06, 0.14, 10), 3, F @ T(0, -1.12, 0) @ R('X', math.pi / 2), 'cyl', emi=1.2)
        m.add(cone(0.065, 0.065, 0.03, 10), 2, F @ T(0, -1.1, 0) @ R('X', math.pi / 2), 'cyl')
staff('ravenstaff', 'raven'); staff('galvrod', 'galv'); staff('leydenstaff', 'leyden')

def fetish(name):
    m, F = wpn(name)
    m.add(ico(0.045, 1, (0.9, 0.8, 1.3)), 0, F @ T(0, 0.02, 0.06), 'cyl')                      # a stitched doll
    m.add(ico(0.035, 1), 0, F @ T(0, 0.02, 0.15), 'cyl')
    for x in (-0.014, 0.014): m.add(ico(0.008, 0), 3, F @ T(x, -0.012, 0.16), 'cyl', emi=1.0)
    for sx in (-1, 1): m.add(cube(0.08, 0.016, 0.016), 0, F @ T(sx * 0.05, 0.02, 0.08) @ R('Y', sx * 0.5), 'box')
    m.add(cube(0.004, 0.004, 0.2), 2, F @ T(0.03, 0.0, 0.08) @ R('Y', 0.5), 'box')              # the pin through it
fetish('hexdoll')

def gauntlet(name):
    m, F = wpn(name)
    m.add(uvsphere(0.07, 10, 6, (1.0, 1.5, 0.9)), 0, F @ T(0, -0.02, 0.0), 'cyl')
    for i in range(4): m.add(tubeY(0.025, 0.0, 0.025, 8), 2, F @ T(0.0, -0.1 + i * 0.04, 0.06), 'cyl')
    m.add(ico(0.03, 1), 3, F @ T(0, 0.08, 0.02), 'cyl', emi=1.5)
gauntlet('teslagauntlet')

# ---------------- off hand (left fist), shields on the left forearm ----------------
def off(name, bone='hand.L', anchor='wrL'): return model('off_' + name, bone, anchor), HL @ Sc(1.25)
m, F = off('shield', 'forearm.L', 'elL')
SF = T(*((J['elL'] + J['wrL']) / 2 + Vector((0.075, -0.01, 0)))) @ R('Y', math.pi / 2)
m.add(cone(0.24, 0.22, 0.025, 20), 0, SF, 'cyl'); m.add(cone(0.055, 0.03, 0.04, 12), 2, SF @ T(0, 0, 0.025), 'cyl')
m.add(lathe([(0.24, 0.0), (0.245, 0.03), (0.225, 0.032)], 20), 2, SF, 'cyl')
m, F = off('riot', 'forearm.L', 'elL')
m.add(cube(0.025, 0.42, 0.7), 0, T(*((J['elL'] + J['wrL']) / 2 + Vector((0.09, -0.03, -0.05)))), 'box')
m.add(cube(0.03, 0.2, 0.05), 3, T(*((J['elL'] + J['wrL']) / 2 + Vector((0.095, -0.03, 0.18)))), 'box', emi=0.3)
m, F = off('bible'); m.add(cube(0.05, 0.16, 0.2), 0, F @ T(0, 0.02, 0.0), 'box'); m.add(cube(0.042, 0.15, 0.19), 3, F @ T(0.006, 0.02, 0.0), 'box', shade=1.0)
m.add(cube(0.052, 0.012, 0.06), 2, F @ T(0, 0.02, 0.05), 'box')
m, F = off('flask'); m.add(uvsphere(0.065, 12, 6, (1.0, 0.35, 1.25)), 0, F @ T(0, 0.04, 0.0), 'cyl'); m.add(cone(0.015, 0.014, 0.05, 8), 2, F @ T(0, 0.04, 0.07), 'cyl')
m, F = off('spyglass'); m.add(tubeY(0.022, -0.05, 0.22, 10, 0.03), 2, F, 'cyl'); m.add(tubeY(0.032, 0.2, 0.27, 10), 0, F, 'cyl'); m.add(tubeY(0.026, 0.27, 0.28, 10), 3, F, 'cyl', emi=0.2)
m, F = off('cards')
for i in range(5): m.add(cube(0.004, 0.06, 0.09), 0 if i % 2 else 3, F @ T(0.004 * i, 0.03, 0.03) @ R('X', -0.35 + 0.17 * i), 'box')
m, F = off('pistol', 'hand.L', 'wrL')
for nm in ('revolver',):
    for k in ('V', 'N'):
        pass
src = MODELS['wpn_revolver']
mirror = Matrix.Diagonal((-1, 1, 1, 1))
for (x, y, z), (nx, ny, nz), uv, c, e in zip(src.V, src.N, src.UV, src.CO, src.E):
    m.V.append((-x, y, z)); m.N.append((-nx, ny, nz)); m.UV.append(uv); m.CO.append(c); m.E.append(e)
m.F = [f[::-1] for f in src.F]

# ---------------- belt, boots and jewellery ----------------
m = model('belt_holster', 'thigh.R', 'hips')
hp = Vector((-0.235, 0.0, 1.02))
m.add(cube(0.05, 0.11, 0.2), 0, T(*hp) @ R('Y', -0.12), 'box'); m.add(cube(0.035, 0.04, 0.08), 1, T(*(hp + Vector((-0.01, -0.03, 0.13)))), 'box')
m = model('belt_sheath', 'thigh.L', 'hips')
hp = Vector((0.235, 0.02, 1.0)); m.add(cube(0.035, 0.06, 0.24), 0, T(*hp) @ R('Y', 0.1), 'box'); m.add(cube(0.03, 0.035, 0.09), 1, T(*(hp + Vector((0, 0, 0.16)))), 'box')
for side in ('L', 'R'):
    m = model('spur_' + side, 'foot.' + side, 'an' + side)
    a = J['an' + side]; sx = 1 if side == 'L' else -1
    m.add(lathe([(0.075, 0.0), (0.075, 0.012)], 12, lambda q: (0.85, 1.0)), 2, T(a.x, a.y + 0.03, 0.065), 'cyl')
    for k in range(6):
        ang = TAU * k / 6; m.add(cube(0.003, 0.003, 0.03), 2, T(a.x, a.y + 0.13, 0.065) @ R('X', ang) @ T(0, 0, 0.015), 'box')
    m.add(cube(0.01, 0.05, 0.01), 2, T(a.x, a.y + 0.1, 0.065), 'box')
m = model('neck_bolo', 'chest', 'chest')
m.add(cone(0.022, 0.022, 0.008, 10), 2, T(0, -0.135, 1.80) @ R('X', math.pi / 2), 'cyl', emi=0.1)
for sx in (-1, 1): m.add(cube(0.005, 0.005, 0.16), 1, T(sx * 0.01, -0.133, 1.71), 'box'); m.add(cone(0.008, 0.004, 0.025, 6), 2, T(sx * 0.01, -0.133, 1.61), 'cyl')
m = model('neck_medallion', 'chest', 'chest')
m.add(cone(0.035, 0.035, 0.008, 14), 2, T(0, -0.155, 1.67) @ R('X', math.pi / 2), 'cyl', emi=0.15)
for i in range(9):
    a = -1.2 + 2.4 * i / 8; m.add(ico(0.006, 0), 2, T(0.09 * S(a), -0.1 - 0.05 * C(a), 1.86 - 0.18 * C(a) ** 4), 'cyl')
m = model('neck_claws', 'chest', 'chest')
for i in range(7):
    a = -0.7 + 1.4 * i / 6; m.add(cone(0.012, 0.0, 0.05, 5), 0, T(0.1 * S(a), -0.12 - 0.03 * C(a), 1.8 - 0.05 * C(a)) @ R('X', math.pi), 'cyl')

out = {k: v.data() for k, v in MODELS.items()}
json.dump(out, open(OUT, 'w'))
print('wrote', OUT, len(out), 'models,', sum(len(v['f']) for v in out.values()), 'tris')
for k, v in out.items(): print('  %-18s %4d tris  %s' % (k, len(v['f']), v['bone']))
