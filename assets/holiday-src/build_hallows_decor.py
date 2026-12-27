# Tombstone: Americana 0.71 - All Hallows' Eve decor, modelled in headless Blender.
# Same style as the Christmas set: low-poly, flat-shaded, vertex colours only, a little hand-made jitter, chunky
# readable shapes. Spooky-fun, never gory. Every asset is one mesh named hallows_*, base on the ground at z = 0, centred
# on x = y = 0, front facing -Y (the game turns each piece to face the holiday host). Carved faces, lantern glass, the
# brew, the fire and the cat's eyes are a second mesh with the same origin and the suffix _glow (drawn unlit in game).
# The game draws front faces only, so every face is wound outward: closed parts are re-oriented on finish, and open
# cards (pennants, paper bats, carved faces) are wound toward the side they face, with a back card where both show.
# Run: python3 assets/holiday-src/build_hallows_decor.py -- <outdir>
# Output: <outdir>/hallows_decor.blend, <outdir>/hallows_decor.glb, and the manifest assets/holiday-src/hallows_decor.json.
# Pack: node assets/holiday-src/pack_holiday.js <outdir>/hallows_decor.glb holidays/hallows/decor.js "// ..."
import bpy, bmesh, math, sys, os, json, random
HERE = os.path.dirname(os.path.abspath(globals().get('__file__', 'assets/holiday-src/build_hallows_decor.py')))
sys.path.insert(0, os.path.join(HERE, '..', 'food-src'))
from lib import Mesh, vcol_material, tris, shade, mix, lin, M4
sys.path.insert(0, HERE); import pulp
from mathutils import Vector, Matrix, Euler, geometry

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/wip/holiday/hallows_decor_out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('HallowsVCol', 0.9)
try: MAT.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value = 0.25   # previews: less sheen
except Exception: pass

def glow_material():
    # previews only (the game draws _glow meshes unlit): vertex colour as emission
    m = vcol_material('HallowsGlow', 0.4)
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    vc = [n for n in nt.nodes if n.bl_idname == 'ShaderNodeVertexColor'][0]
    ec = b.inputs.get('Emission Color') or b.inputs.get('Emission')
    nt.links.new(vc.outputs['Color'], ec)
    b.inputs['Emission Strength'].default_value = 4.0
    return m
GMAT = glow_material()
coll = bpy.context.scene.collection
pi = math.pi
ASSETS = {}      # name -> object (base meshes and glow meshes)

def finish(m, mat):
    """like Mesh.finish, but only closed parts get their normals recalculated (outward); open cards keep the winding
    they were built with, so a carved face or a pennant shows on the side it was made to face."""
    bm = m.bm
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.faces.ensure_lookup_table()
    seen = set()
    for f0 in bm.faces:
        if f0.index in seen: continue
        comp, stack = [], [f0]; seen.add(f0.index)
        while stack:
            f = stack.pop(); comp.append(f)
            for e in f.edges:
                for g in e.link_faces:
                    if g.index not in seen: seen.add(g.index); stack.append(g)
        closed = all(len(e.link_faces) == 2 for f in comp for e in f.edges)
        if closed: bmesh.ops.recalc_face_normals(bm, faces=comp)
    me = bpy.data.meshes.new(m.name)
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    if me.color_attributes:
        me.color_attributes.active_color = me.color_attributes[0]; me.color_attributes.render_color_index = 0
    ob = bpy.data.objects.new(m.name, me); coll.objects.link(ob); me.materials.append(mat)
    return ob

def done(m, glow=False):
    if not glow: pulp.dress(m)
    ob = finish(m, GMAT if glow else MAT); ASSETS[m.name] = ob
    for v in ob.data.vertices:                   # jitter must not push anything below the ground
        if v.co.z < 0: v.co.z = 0.0
    if not glow: pulp.paint(ob)
    return ob

# ---------------- palette ----------------
ORANGE, ORANGE_D, ORANGE_L = '#ea8420', '#d06a1c', '#f49c34'
PUMPKIN_Y = '#f0aa36'
GOURD_W, GOURD_G = '#e8e0c8', '#5e7a3a'
STEM, STEM_D = '#6a6a30', '#4e4426'
HAY, HAY_D, HAY_L = '#d4b058', '#a8843a', '#e8cc78'
TWINE = '#7a5a32'
WOOD, WOOD_D, WOOD_L = '#8a5a32', '#5e3a1e', '#b07a48'
GREY_W, GREY_WD = '#a89c88', '#7a705e'          # weathered boards
BARK, BARK_D, BARK_L = '#4a3e38', '#332a26', '#625650'
IRON = '#3e3c40'
TIN, TIN_L = '#9aa0a6', '#c4c9ce'
BLACK, BLACK_L = '#242028', '#3a3440'
BURLAP, BURLAP_D = '#c4a46a', '#9a7e4c'
DUSTER, DUSTER_D = '#7a6a4e', '#5a4c36'
HATC = '#4a3c2c'
EARTH, EARTH_D = '#6a4a30', '#523824'
STONE = '#7e786c'
CANDLE = '#ffb03a'          # the light inside a jack-o'-lantern
FLAME = '#ffcf6a'
BREW, BREW_L = '#5ee04a', '#a8ff6a'
CATEYE = '#ffd82a'

# ---------------- helpers (kept here; lib.py is shared and not edited) ----------------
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

def face_toward(m, verts, d):
    """a face wound so its normal points along d (for open cards)"""
    vs = [v.co for v in verts]
    n = geometry.normal(vs) if len(vs) > 3 else (vs[1] - vs[0]).cross(vs[2] - vs[0])
    if n.dot(Vector(d)) < 0: verts = list(reversed(verts))
    return m.bm.faces.new(verts)

def face_out(m, verts, center):
    """a face wound so its normal points away from center"""
    c = sum((v.co for v in verts), Vector()) / len(verts)
    return face_toward(m, verts, c - Vector(center))

def bicone(m, r, hu, hd, seg=4, loc=(0, 0, 0), rot=(0, 0, 0), col=TIN, scl=(1, 1, 1)):
    """a double cone (flame, bubble, beak, berry): 2*seg tris"""
    mt = M4(loc, rot, scl); bm = m.bm
    ring = [bm.verts.new(mt @ Vector((r * math.cos(2 * pi * i / seg), r * math.sin(2 * pi * i / seg), 0))) for i in range(seg)]
    t = bm.verts.new(mt @ Vector((0, 0, hu))); b = bm.verts.new(mt @ Vector((0, 0, -hd)))
    fs = []
    for i in range(seg):
        j = (i + 1) % seg
        fs.append(bm.faces.new((ring[i], ring[j], t))); fs.append(bm.faces.new((ring[j], ring[i], b)))
    paint(m, fs, col)
    return fs

def rope(m, pts, r, sides=4, cols=(WOOD,), closed=False, twist=0.0, cap=True, var=0.06):
    """a tube along a polyline with per-segment colours; r a number or a list per point"""
    bm = m.bm; pts = [Vector(p) for p in pts]; n = len(pts); rings = []
    for i, p in enumerate(pts):
        if closed: d = (pts[(i + 1) % n] - pts[(i - 1) % n]).normalized()
        else: d = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
        x = d.cross(up).normalized(); y = d.cross(x).normalized()
        rr = r[i] if isinstance(r, (list, tuple)) else r
        rings.append([bm.verts.new(p + (x * math.cos(2 * pi * k / sides + twist * i) + y * math.sin(2 * pi * k / sides + twist * i)) * rr) for k in range(sides)])
    segs = n if closed else n - 1
    for i in range(segs):
        a, b = rings[i], rings[(i + 1) % n]; fs = []
        for k in range(sides):
            fs.append(bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k])))
        paint(m, fs, cols[i % len(cols)], var)
    if cap and not closed:
        f1 = bm.faces.new(list(reversed(rings[0]))); f2 = bm.faces.new(rings[-1])
        paint(m, [f1], cols[0]); paint(m, [f2], cols[(segs - 1) % len(cols)])

def leaf(m, base, direction, length, width, col, lift=0.04, up=(0, 0, 1)):
    """a flat diamond leaf with a raised midrib: 6 tris (closed)"""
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
    for k, f in enumerate(top): paint(m, [f], shade(col, 1.08 if k % 2 else 0.94))
    paint(m, bot, shade(col, 0.8))

def extrude(m, pts, t, loc=(0, 0, 0), rot=(0, 0, 0), col=GREY_W, col_side=None, var=0.0):
    """a board cut to a convex outline drawn in the local XZ plane (front -Y), t thick: 2(n-2) + 2n tris"""
    mt = M4(loc, rot); bm = m.bm
    fr = [bm.verts.new(mt @ Vector((x, -t / 2, z))) for x, z in pts]
    bk = [bm.verts.new(mt @ Vector((x, t / 2, z))) for x, z in pts]
    c = mt @ Vector((sum(p[0] for p in pts) / len(pts), 0, sum(p[1] for p in pts) / len(pts)))
    f1 = face_out(m, fr, c); f2 = face_out(m, bk, c)
    paint(m, [f1], col, var); paint(m, [f2], shade(col, 0.92), var)
    sides = []
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        sides.append(face_out(m, [fr[i], fr[j], bk[j], bk[i]], c))
    paint(m, sides, col_side or shade(col, 0.82), var)
    return fr

def card(m, pts3, front, col, back_col=None, gap=0.006):
    """a flat cut-out (paper bat, pennant) from 3D outline points: a front face wound toward `front` and, if back_col,
    a back face a hair behind wound the other way. Outline may be concave: it is fanned from point 0 only if convex,
    so callers pass convex pieces or use cards_tris."""
    f = Vector(front).normalized()
    a = [m.bm.verts.new(Vector(p) - f * 0.0) for p in pts3]
    fa = face_toward(m, a, f); paint(m, [fa], col)
    if back_col:
        b = [m.bm.verts.new(Vector(p) + f * -gap) for p in pts3]
        fb = face_toward(m, b, -f); paint(m, [fb], back_col)

def swag(p0, p1, sag, n):
    """n points along a hanging string from p0 to p1 (parabola, sagging by `sag` in the middle)"""
    p0, p1 = Vector(p0), Vector(p1)
    return [p0.lerp(p1, k / (n - 1)) - Vector((0, 0, sag * 4 * (k / (n - 1)) * (1 - k / (n - 1)))) for k in range(n)]

def hit(faces, o, d):
    """nearest point where the ray o + s*d meets one of faces, or None"""
    best, bd = None, 1e9
    for f in faces:
        vs = [v.co for v in f.verts]
        for k in range(1, len(vs) - 1):
            p = geometry.intersect_ray_tri(vs[0], vs[k], vs[k + 1], d, o, True)
            if p is not None and (p - o).length < bd: best, bd = p, (p - o).length
    return best

def decal(g, faces, center, right, up, fwd, su, sv, polys, col, off=0.02):
    """shapes drawn on a surface: each polygon's (u, v) points (u right, v up, scaled by su, sv from center) are shot
    onto `faces` along -fwd and lifted off by `off`. Convex polygons; each face wound toward fwd."""
    center, right, up, fwd = Vector(center), Vector(right), Vector(up), Vector(fwd)
    out = []
    for poly in polys:
        vs = []
        for (u, v) in poly:
            o = center + right * (u * su) + up * (v * sv) + fwd * 3.0
            p = hit(faces, o, -fwd)
            if p is None: p = center + right * (u * su) + up * (v * sv)
            vs.append(g.bm.verts.new(p + fwd * off))
        f = face_toward(g, vs, fwd); paint(g, [f], col); out.append(f)
    return out

def pumpkin(m, base, rad, hgt, seg=12, col=ORANGE, lobe=0.86, rot=0.0, stem=True, stem_tilt=(0.25, 0.1), var=0.07, tall=0.0):
    """a ribbed pumpkin sitting on `base`: alternating rib radii, an oblate body and a dimple round the stem.
    seg*6 tris (+12 for the stem). Returns (faces, centre)."""
    bm = m.bm; base = Vector(base)
    c = base + Vector((0, 0, hgt * 0.92))
    lats = [(-0.84, 0.66), (-0.05, 1.0), (0.62, 0.82)]   # (z as a fraction of hgt, radius as a fraction of rad)
    rings = []
    for (zf, rf) in lats:
        ring = []
        for i in range(seg):
            a = rot + 2 * pi * i / seg
            rr = rad * rf * (1 if i % 2 == 0 else lobe)
            ring.append(bm.verts.new(c + Vector((rr * math.cos(a), rr * math.sin(a), zf * hgt * (1 + tall)))))
        rings.append(ring)
    bot = bm.verts.new(c + Vector((0, 0, -hgt * 0.92))); top = bm.verts.new(c + Vector((0, 0, hgt * (0.55 + tall * 0.6))))
    fs, topf = [], []
    for i in range(seg):
        j = (i + 1) % seg
        fs.append(face_out(m, [bot, rings[0][j], rings[0][i]], c))
        for k in range(len(rings) - 1):
            fs.append(face_out(m, [rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]], c))
        topf.append(face_out(m, [rings[-1][i], rings[-1][j], top], c + Vector((0, 0, -hgt))))
    paint(m, fs, col, var); paint(m, topf, shade(col, 0.82), var)
    if stem:
        st = top.co + Vector((0, 0, -0.02))
        m.cyl(rad * 0.1, hgt * 0.42, r2=rad * 0.065, loc=tuple(st), rot=(stem_tilt[0], stem_tilt[1], rot), col=STEM, seg=4, var=0.08)
    return fs + topf, c

FACE_STYLES = {
    # classic: pointed eyes, a little nose, a grin with two teeth
    0: dict(eyes=[[(-0.44, 0.1), (-0.12, 0.1), (-0.3, 0.42)]], nose=[(-0.08, -0.06), (0.08, -0.06), (0.0, 0.1)],
            mouth=dict(w=0.56, y=-0.34, curve=0.2, h=(0.0, 0.16, 0.07, 0.16, 0.16, 0.07, 0.16, 0.0))),
    # sly: slanted eyes, no nose, a wide one-tooth grin
    1: dict(eyes=[[(-0.46, 0.24), (-0.1, 0.12), (-0.16, 0.34)]], nose=None,
            mouth=dict(w=0.62, y=-0.3, curve=0.26, h=(0.0, 0.12, 0.17, 0.17, 0.06, 0.17, 0.12, 0.0))),
    # surprised: square eyes, round-ish open mouth
    2: dict(eyes=[[(-0.4, 0.12), (-0.14, 0.12), (-0.14, 0.38), (-0.4, 0.38)]], nose=[(-0.06, -0.04), (0.06, -0.04), (0.0, 0.08)],
            mouth=dict(w=0.2, y=-0.4, curve=-0.06, h=(0.0, 0.2, 0.26, 0.2, 0.0))),
}

def carve(g, faces, c, rad, hgt, rot, style=0, col=CANDLE):
    """a jack-o'-lantern face on a pumpkin built by pumpkin(..., rot) facing direction rot - pi/2 (front -Y at rot 0)"""
    fwd = Vector((math.sin(rot), -math.cos(rot), 0)); right = Vector((math.cos(rot), math.sin(rot), 0)); up = Vector((0, 0, 1))
    S = FACE_STYLES[style]; polys = []; rad, hgt = rad * 1.12, hgt * 1.25
    for e in S['eyes']:
        polys.append(e); polys.append([(-u, v) for (u, v) in reversed(e)])
    if S['nose']: polys.append(S['nose'])
    mo = S['mouth']; hs = mo['h']; n = len(hs)
    col_pts = []
    for k in range(n):
        u = -mo['w'] + 2 * mo['w'] * k / (n - 1)
        vb = mo['y'] + mo['curve'] * (u / mo['w']) ** 2 - (0.05 if mo['curve'] < 0 and 0 < k < n - 1 else 0)
        col_pts.append((u, vb, vb + hs[k]))
    for k in range(n - 1):
        (u0, b0, t0), (u1, b1, t1) = col_pts[k], col_pts[k + 1]
        if t0 - b0 < 1e-4: polys.append([(u0, b0), (u1, b1), (u1, t1)])
        elif t1 - b1 < 1e-4: polys.append([(u0, b0), (u1, b1), (u0, t0)])
        else: polys.append([(u0, b0), (u1, b1), (u1, t1), (u0, t0)])
    return decal(g, faces, c, right, up, fwd, rad, hgt, polys, col, off=0.022)

def straw(m, base, direction, length, width=0.05, col=HAY_L):
    """a little straw tuft: a 3-sided spike, 4 tris"""
    d = Vector(direction).normalized()
    rot = d.to_track_quat('Z', 'Y').to_euler()
    m.cyl(width, length, r2=0.0, loc=tuple(base), rot=tuple(rot), col=col, seg=3, var=0.08)

def bale(m, size, loc, rz, col=HAY):
    """a hay bale: a jittered box and two twine bands (open 4-sided rings)"""
    w, d, h = size; x, y, z = loc
    m.box((w, d, h), loc=(x, y, z + h / 2), rot=(0, 0, rz), col=col, var=0.06, jit=0.025)
    mt = M4((x, y, z + h / 2), (0, 0, rz)); ctr = mt @ Vector((0, 0, 0))
    for s in (-0.27, 0.27):                                       # open bands: 4 quads round the bale, 8 tris each
        q = []
        for (cy, cz) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            q.append([m.bm.verts.new(mt @ Vector((s * w + e * 0.03, cy * d * 0.53, cz * h * 0.53))) for e in (-1, 1)])
        fs = [face_out(m, [q[i][0], q[i][1], q[(i + 1) % 4][1], q[(i + 1) % 4][0]], ctr) for i in range(4)]
        paint(m, fs, TWINE, 0.05)

def tin_lantern(m, g, top, drop, s=1.35):
    """a punched-tin lantern hanging from `top` on a short chain: 38 tris + 12 glow"""
    x, y, z = top
    zc = z - drop
    m.box((0.03, 0.03, drop - 0.2 * s), loc=(x, y, z - (drop - 0.2 * s) / 2), col=IRON)               # chain
    m.cyl(0.19 * s, 0.17 * s, r2=0.0, loc=(x, y, zc + 0.16 * s), rot=(0, 0, pi / 4), col=TIN, seg=4)    # roof
    m.box((0.27 * s, 0.27 * s, 0.06 * s), loc=(x, y, zc - 0.2 * s), col=TIN_L)                          # base
    m.cyl(0.168 * s, 0.06 * s, loc=(x, y, zc - 0.02 * s), rot=(0, 0, pi / 4), col=IRON, seg=4, cap=False)   # middle band
    g.box((0.2 * s, 0.2 * s, 0.32 * s), loc=(x, y, zc - 0.01 * s), col=FLAME)                           # the lit glass

# ---------------- the centerpiece: a heap of pumpkins on hay ----------------
def pumpkins():
    m = Mesh('hallows_pumpkins', 801); g = Mesh('hallows_pumpkins_glow', 802)
    rng = random.Random(801)
    # a low mound of loose hay with straw poking out round the rim
    m.cyl(1.78, 0.36, r2=1.3, col=HAY, seg=10, var=0.07, jit=0.05)
    for i in range(11):
        a = 2 * pi * i / 11 + 0.2
        straw(m, (1.62 * math.cos(a), 1.62 * math.sin(a), 0.12), (math.cos(a), math.sin(a), 0.35), 0.34, 0.06, (HAY_L, HAY, HAY_D)[i % 3])
    Z1 = 0.3
    # bottom ring (rot = the way a carved face looks; front is rot 0)
    ring1 = [  # (angle round the heap, ring radius, rad, hgt, colour, carved style or None, face turn)
        (-pi / 2 - 0.42, 1.12, 0.54, 0.38, ORANGE, 0, -0.32),
        (-pi / 2 + 0.45, 1.12, 0.5, 0.4, ORANGE_L, 1, 0.3),
        (-pi / 2 + 1.25, 1.18, 0.46, 0.38, PUMPKIN_Y, None, 0),
        (0.35, 1.15, 0.5, 0.4, ORANGE, 2, 2.3),
        (1.2, 1.12, 0.48, 0.38, ORANGE_D, None, 0),
        (2.05, 1.15, 0.52, 0.42, ORANGE, None, 0),
        (2.9, 1.12, 0.44, 0.36, GOURD_W, None, 0),
        (-pi / 2 - 1.25, 1.16, 0.47, 0.38, ORANGE_L, None, 0),
    ]
    for (a, rr, rad, h, col, sty, turn) in ring1:
        h *= 0.85
        base = (rr * math.cos(a), rr * math.sin(a), Z1 - 0.06)
        rot = turn if sty is not None else rng.uniform(0, pi)
        fs, c = pumpkin(m, base, rad, h, seg=12 if sty is not None else 10, col=col, rot=rot)
        if sty is not None: carve(g, fs, c, rad, h, rot, sty)
    # middle ring, resting on the bottom ones
    m.box((1.15, 1.15, 0.75), loc=(0, 0.05, 0.66), rot=(0, 0, 0.4), col=HAY_D, var=0.06, jit=0.03)   # a bale inside holds the pile up
    Z2 = 1.04
    ring2 = [(-pi / 2, 0.52, 0.5, 0.44, ORANGE, 1, 0.0), (pi / 6, 0.55, 0.48, 0.42, ORANGE_L, None, 0),
             (5 * pi / 6, 0.55, 0.48, 0.42, PUMPKIN_Y, None, 0), (pi / 2, 0.5, 0.46, 0.4, ORANGE_D, None, 0)]
    for (a, rr, rad, h, col, sty, turn) in ring2:
        h *= 0.88
        base = (rr * math.cos(a), rr * math.sin(a), Z2 - 0.08)
        rot = turn if sty is not None else rng.uniform(0, pi)
        fs, c = pumpkin(m, base, rad, h, seg=12 if sty is not None else 10, col=col, rot=rot)
        if sty is not None: carve(g, fs, c, rad, h, rot, 0 if sty == 1 else sty)
    # the king of the heap: a big jack-o'-lantern on top, grinning
    KR, KH = 0.72, 0.66
    fs, c = pumpkin(m, (0, -0.05, 1.6), KR, KH, seg=12, col=ORANGE, rot=0.0, stem_tilt=(0.35, -0.2))
    carve(g, fs, c, KR, KH, 0.0, 0)
    # a curl of vine and two leaves from the top stem
    zt = c.z + 0.6 * KH; y0 = -0.05
    rope(m, [(0.02, y0, zt), (0.2, y0 + 0.08, zt + 0.08), (0.34, y0 - 0.02, zt + 0.03), (0.3, y0 - 0.14, zt - 0.06)], 0.025, sides=3, cols=(GOURD_G,))
    leaf(m, (0.05, y0 + 0.03, zt), (-0.8, 0.5, 0.25), 0.38, 0.25, '#4e6e2e', lift=0.04)
    leaf(m, (0.05, y0 + 0.03, zt), (0.5, 0.8, 0.2), 0.34, 0.23, '#5a7a34', lift=0.04)
    # little gourds and an ear of Indian corn tucked in at the front
    pumpkin(m, (-0.42, -1.72, 0.0), 0.2, 0.18, seg=8, col=GOURD_G, rot=0.3, stem=True, var=0.1)
    pumpkin(m, (0.5, -1.74, 0.0), 0.18, 0.2, seg=8, col=GOURD_W, rot=0.0, stem=True, tall=0.4)
    m.cyl(0.09, 0.46, r2=0.05, loc=(0.06, -1.72, 0.08), rot=(pi / 2 - 0.25, 0, 0.9), col='#c8762a', seg=5, var=0.25)
    leaf(m, (0.14, -1.62, 0.08), (0.6, 0.7, 0.12), 0.32, 0.12, '#d8c088', lift=0.02)
    done(m); done(g, True)

# ---------------- the scarecrow ----------------
def scarecrow():
    m = Mesh('hallows_scarecrow', 811)
    m.box((0.16, 0.16, 2.36), loc=(0, 0.04, 1.18), col=WOOD_D, var=0.05, jit=0.01)                 # post
    m.box((1.96, 0.13, 0.13), loc=(0, 0.04, 1.94), rot=(0, 0.03, 0), col=WOOD, var=0.05)              # crossbar
    # the patched duster, hanging from the shoulders past the knees
    m.cyl(0.42, 1.22, loc=(0, 0, 0.78), r2=0.3, col=DUSTER, seg=7, scl=(1, 0.72, 1), var=0.06, jit=0.02)
    m.box((0.05, 0.03, 1.0), loc=(0, -0.27, 1.22), rot=(0.1, 0, 0), col=DUSTER_D)                     # front opening
    m.box((0.24, 0.04, 0.22), loc=(-0.2, -0.27, 1.2), rot=(0.14, 0.2, 0.2), col='#a83a2a')            # red plaid patch
    m.box((0.2, 0.04, 0.2), loc=(0.22, -0.24, 0.98), rot=(0.12, -0.1, -0.3), col='#4a6a8a')           # blue patch
    m.cyl(0.36, 0.08, loc=(0, 0, 1.3), r2=0.35, col=TWINE, seg=7, scl=(1, 0.74, 1), cap=False)        # rope belt
    # sleeves along the crossbar, straw out of the cuffs
    for s in (-1, 1):
        m.cyl(0.17, 0.62, r2=0.13, loc=(s * 0.26, 0.04, 1.94), rot=(0, s * pi / 2, 0), col=DUSTER, seg=5, var=0.07, jit=0.015)
        for k in range(3):
            straw(m, (s * 0.86, 0.04, 1.94), (s, 0.4 * (k - 1), -0.25 - 0.3 * k), 0.26, 0.05, (HAY_L, HAY, HAY_L)[k])
    m.box((0.18, 0.04, 0.16), loc=(-0.6, -0.11, 1.95), rot=(0, 0, 0.12), col='#b89a50')               # elbow patch
    for k in range(5):                                                                              # straw below the hem
        a = -pi / 2 + (k - 2) * 0.55
        straw(m, (0.3 * math.cos(a), 0.22 * math.sin(a), 0.62), (0.3 * math.cos(a), 0.3 * math.sin(a), -1), 0.32, 0.06, (HAY_L, HAY, HAY_D)[k % 3])
    for k in range(3):                                                                              # straw at the collar
        straw(m, (0.08 * (k - 1), -0.12, 2.06), (0.5 * (k - 1), -0.5, 0.8), 0.2, 0.045, HAY_L)
    # a burlap sack head, tied off, with button eyes and a stitched grin
    hv = m.sphere(0.31, loc=(0, 0.0, 2.32), scl=(1, 0.95, 1.05), col=BURLAP, seg=6, rings=4, var=0.06, jit=0.02)
    head = list({f for v in hv for f in v.link_faces})
    m.cyl(0.14, 0.08, loc=(0, 0, 2.03), r2=0.17, col=TWINE, seg=6, cap=False)
    fwd = Vector((0, -1, 0)); right = Vector((1, 0, 0)); up = Vector((0, 0, 1)); c = Vector((0, 0, 2.3))
    decal(m, head, c, right, up, fwd, 0.31, 0.32,
          [[(-0.46, 0.0), (-0.18, 0.0), (-0.18, 0.26), (-0.46, 0.26)], [(0.18, 0.0), (0.46, 0.0), (0.46, 0.26), (0.18, 0.26)],
           [(-0.07, -0.14), (0.07, -0.14), (0.0, -0.02)],
           [(-0.44, -0.28), (-0.15, -0.42), (-0.12, -0.36), (-0.42, -0.22)], [(-0.15, -0.42), (0.15, -0.42), (0.12, -0.36), (-0.12, -0.36)],
           [(0.15, -0.42), (0.44, -0.28), (0.42, -0.22), (0.12, -0.36)]], '#2a2420', off=0.012)
    # a floppy hat, crown crumpled, brim drooping at the front and one side
    hr = (0.12, -0.15, 0.2)
    bv = m.cyl(0.5, 0.04, loc=(0.02, 0.02, 2.6), rot=hr, col=HATC, seg=8, var=0.06)
    for v in bv:
        d = Vector((v.co.x - 0.02, v.co.y, 0)); a = math.atan2(d.y, d.x)
        v.co.z -= 0.12 * (d.length / 0.5) ** 2 * (0.4 + 0.6 * math.cos(a - 0.4))
    m.cyl(0.26, 0.27, loc=(0.03, 0.05, 2.6), r2=0.18, rot=hr, col=shade(HATC, 1.12), seg=6, jit=0.03)
    m.cyl(0.265, 0.06, loc=(0.03, 0.05, 2.62), r2=0.255, rot=hr, col='#2a2018', seg=6, cap=False)       # hat band
    # a crow perched on the right arm, looking out
    cx, cz = 0.66, 2.02
    m.sphere(0.11, loc=(cx, 0.04, cz + 0.12), scl=(1.0, 1.45, 0.95), rot=(0.3, 0, 0.0), col=BLACK, seg=5, rings=3)
    m.sphere(0.075, loc=(cx, -0.1, cz + 0.25), col=BLACK_L, seg=5, rings=3)
    m.cyl(0.03, 0.1, r2=0.0, loc=(cx, -0.16, cz + 0.24), rot=(pi / 2 + 0.2, 0, 0), col='#c89a3a', seg=3)    # beak
    m.box((0.12, 0.2, 0.025), loc=(cx, 0.2, cz + 0.06), rot=(0.4, 0, 0), col=BLACK)                      # tail
    done(m)

# ---------------- hay bales with two small pumpkins ----------------
def haybales():
    m = Mesh('hallows_haybales', 821)
    bale(m, (1.0, 0.58, 0.5), (-0.52, 0.02, 0), 0.04)
    bale(m, (1.0, 0.58, 0.5), (0.52, 0.0, 0), -0.05)
    bale(m, (1.0, 0.58, 0.5), (0.05, 0.08, 0.5), 0.12)
    for k, (x, y, z, a) in enumerate(((-1.0, -0.2, 0.1, 0), (0.95, -0.26, 0.15, 0), (-0.4, -0.29, 1.0, 1.0), (0.5, 0.33, 1.0, 1.4))):
        straw(m, (x, y, z), (math.copysign(1, x) * 0.6, -0.4, a), 0.2, 0.045, (HAY_L, HAY_D)[k % 2])
    pumpkin(m, (0.22, 0.02, 1.0), 0.32, 0.22, seg=8, col=ORANGE, rot=0.4, stem_tilt=(0.3, 0.2))
    pumpkin(m, (0.62, -0.62, 0.0), 0.28, 0.2, seg=8, col=ORANGE_L, rot=0.1, stem_tilt=(-0.2, 0.3))
    done(m)

# ---------------- the dead tree with two tin lanterns ----------------
def deadtree():
    m = Mesh('hallows_deadtree', 831); g = Mesh('hallows_deadtree_glow', 832)
    T = [(0, 0, 0.0), (0.1, 0.04, 1.1), (-0.12, 0.0, 2.2), (0.06, -0.05, 3.1), (0.28, 0.02, 3.9), (0.2, 0.08, 4.6)]
    rope(m, T, [0.44, 0.34, 0.28, 0.22, 0.15, 0.08], sides=6, cols=(BARK, BARK_L, BARK), twist=0.25, var=0.08)
    for k in range(4):                                                                              # roots
        a = 2 * pi * k / 4 + 0.5
        rope(m, [(0.25 * math.cos(a), 0.25 * math.sin(a), 0.42), (0.6 * math.cos(a + 0.2), 0.6 * math.sin(a + 0.2), 0.12),
                 (0.95 * math.cos(a + 0.1), 0.95 * math.sin(a + 0.1), -0.02)], [0.2, 0.11, 0.04], sides=3, cols=(BARK_D, BARK))
    # crooked branches: (start, points...) with radii; lanterns hang from two of them
    B = [
        ([(-0.1, 0.0, 2.1), (-0.7, -0.1, 2.75), (-1.15, 0.05, 2.95), (-1.75, -0.05, 3.5)], [0.17, 0.11, 0.08, 0.03]),
        ([(0.06, -0.03, 2.95), (0.75, -0.18, 3.35), (1.25, -0.1, 3.3), (1.75, -0.2, 3.75)], [0.15, 0.1, 0.07, 0.03]),
        ([(0.25, 0.02, 3.8), (-0.3, 0.2, 4.55), (-0.55, 0.15, 5.3), (-0.95, 0.3, 5.75)], [0.12, 0.08, 0.05, 0.02]),
        ([(0.22, 0.06, 4.4), (0.75, 0.25, 5.0), (0.85, 0.2, 5.6), (1.2, 0.35, 5.95)], [0.09, 0.06, 0.04, 0.02]),
        ([(0.0, 0.03, 1.6), (0.55, 0.4, 2.0), (0.9, 0.55, 2.5)], [0.11, 0.06, 0.02]),
    ]
    for pts, rr in B: rope(m, pts, rr, sides=4, cols=(BARK, BARK_L), var=0.08)
    twigs = [[(-1.15, 0.05, 2.95), (-0.95, -0.2, 3.35)], [(1.25, -0.1, 3.3), (1.1, 0.12, 2.95)],
             [(-0.55, 0.15, 5.3), (-0.2, 0.1, 5.7)], [(0.85, 0.2, 5.6), (0.6, 0.1, 5.95)], [(0.2, 0.08, 4.6), (0.1, 0.0, 5.2), (0.2, -0.1, 5.5)],
             [(-0.7, -0.1, 2.75), (-0.75, -0.35, 3.25)]]
    for pts in twigs: rope(m, pts, [0.04] + [0.015] * (len(pts) - 1), sides=3, cols=(BARK_L,), var=0.08)
    # a knothole face in the trunk, more silly than scary
    trunk = []
    fwd = Vector((0, -1, 0)); right = Vector((1, 0, 0)); up = Vector((0, 0, 1))
    tm = Mesh('_tmp', 1); rope(tm, T, [0.44, 0.34, 0.28, 0.22, 0.15, 0.08], sides=6, cols=(BARK,), twist=0.25, var=0.0)
    decal(m, list(tm.bm.faces), (0.02, 0, 1.55), right, up, fwd, 0.38, 0.4,
          [[(-0.5, 0.2), (-0.15, 0.14), (-0.2, 0.45)], [(0.15, 0.14), (0.5, 0.2), (0.2, 0.45)],
           [(-0.3, -0.35), (0.3, -0.35), (0.18, -0.12), (-0.18, -0.12)]], '#1c1614', off=0.015)
    tm.bm.free()
    # a weathered warning board nailed on
    m.box((0.62, 0.05, 0.22), loc=(0.05, -0.33, 0.95), rot=(0.08, 0.12, 0), col=GREY_W, var=0.05)
    m.box((0.36, 0.03, 0.035), loc=(0.02, -0.37, 0.98), rot=(0.08, 0.12, 0), col='#5a1e1a')
    tin_lantern(m, g, (-1.4, 0.01, 3.13), 0.85)
    tin_lantern(m, g, (1.45, -0.14, 3.42), 0.75)
    done(m); done(g, True)

# ---------------- Boot Hill grave markers ----------------
def tombstones():
    m = Mesh('hallows_tombstones', 841)
    # a round-topped board, leaning back
    INK = '#2e2622'
    def letters(loc, rot, t, rows):                               # painted lettering on a board's front face
        mt = M4(loc, rot)
        f = mt.to_3x3() @ Vector((0, -1, 0))
        for (x, z, w) in rows:                                    # one flat card per line of lettering: 2 tris
            card(m, [mt @ Vector((x + sx * w / 2, -t / 2 - 0.006, z + sz * 0.025)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))], f, INK)
    # a round-topped board, leaning back
    arc = [(0.3 * math.cos(pi * k / 6), 0.72 + 0.3 * math.sin(pi * k / 6)) for k in range(7)]
    L1, R1 = (-0.15, 0.1, 0), (-0.14, 0, 0.06)
    extrude(m, [(0.3, -0.1)] + arc + [(-0.3, -0.1)], 0.07, loc=L1, rot=R1, col=GREY_W, col_side=GREY_WD, var=0.04)
    letters(L1, R1, 0.07, ((0.0, 0.8, 0.34), (0.0, 0.62, 0.24), (0.0, 0.48, 0.3)))
    # a crooked cross
    L2, R2 = (0.62, 0.05, 0.55), (0, 0.2, -0.1)
    m.box((0.1, 0.07, 1.25), loc=L2, rot=R2, col=WOOD, var=0.05)
    m.box((0.6, 0.075, 0.1), loc=tuple(M4(L2, R2) @ Vector((0, -0.002, 0.3))), rot=R(R2, (0, 0.12, 0)), col=WOOD_L, var=0.05)
    # a pointed board, tipped sideways
    L3, R3 = (-0.88, -0.05, 0), (0.05, -0.28, -0.25)
    extrude(m, [(0.2, -0.1), (0.2, 0.6), (0.0, 0.8), (-0.2, 0.6), (-0.2, -0.1)], 0.06, loc=L3, rot=R3, col='#b8ac94', col_side=GREY_WD, var=0.04)
    letters(L3, R3, 0.06, ((0.0, 0.55, 0.22), (0.0, 0.42, 0.16)))
    # a plain plank, sinking
    m.box((0.24, 0.06, 0.72), loc=(1.15, 0.15, 0.3), rot=(-0.12, -0.3, 0.15), col=GREY_WD, var=0.05)
    # mounds of earth, and a boot on top of one
    for (x, y, rr) in ((-0.15, -0.4, 0.42), (-0.9, -0.55, 0.36), (0.66, -0.4, 0.4)):
        m.cyl(rr, 0.16, loc=(x, y, 0), r2=rr * 0.55, col=EARTH, seg=5, scl=(1, 1.35, 1), var=0.08, jit=0.02)
    m.box((0.12, 0.13, 0.26), loc=(0.6, -0.46, 0.27), rot=(0.1, 0, 0.3), col='#5a3a22')                 # boot leg
    m.box((0.1, 0.26, 0.09), loc=(0.62, -0.55, 0.19), rot=(0.1, 0, 0.3), col='#4a2e1a')                  # boot foot
    # a little picket fence behind
    for s in (-1, 1):
        m.box((1.95, 0.05, 0.07), loc=(0.05, 0.62, 0.32 + s * 0.17), rot=(0, 0.02 * s, 0), col='#d8d2c2', var=0.04)
    for k, x in enumerate((-0.85, -0.42, 0.05, 0.52, 0.95)):
        tilt = (0.0, 0.08, -0.05, 0.12, -0.18)[k]
        extrude(m, [(0.07, 0.0), (0.07, 0.62), (0.0, 0.74), (-0.07, 0.62), (-0.07, 0.0)], 0.04, loc=(x, 0.58, 0), rot=(0, tilt, 0),
                col='#e8e2d2', col_side='#bdb6a4', var=0.05)
    done(m)

# ---------------- the witch's cauldron ----------------
def cauldron():
    m = Mesh('hallows_cauldron', 851); g = Mesh('hallows_cauldron_glow', 852)
    seg = 8; bm = m.bm
    prof = [(0.34, 0.58), (0.55, 0.8), (0.46, 1.08), (0.52, 1.15), (0.42, 1.15), (0.42, 1.04)]     # outside up to the lip, then in
    rings = [[bm.verts.new((r * math.cos(2 * pi * i / seg), r * math.sin(2 * pi * i / seg), z)) for i in range(seg)] for r, z in prof]
    b0 = bm.verts.new((0, 0, 0.5)); t0 = bm.verts.new((0, 0, 1.04))
    fs = []
    for i in range(seg):
        j = (i + 1) % seg
        fs.append(bm.faces.new((b0, rings[0][j], rings[0][i])))
        for k in range(len(prof) - 1):
            fs.append(bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i])))
        fs.append(bm.faces.new((rings[-1][i], rings[-1][j], t0)))
    paint(m, fs, IRON, 0.08)
    paint(m, [f for f in fs if all(v.co.z > 1.0 for v in f.verts) and len(f.verts) == 3], '#2e5a28')     # brew under the glow
    rope(m, [(-0.5, 0, 1.12), (0, 0, 1.56), (0.5, 0, 1.12)], 0.022, sides=3, cols=(IRON,))                     # bail
    m.box((0.03, 0.03, 0.5), loc=(0, 0, 1.8), col=IRON)                                               # chain
    for k in range(3):                                                                              # the tripod
        a = pi / 2 + 2 * pi * k / 3
        rope(m, [(1.0 * math.cos(a), 1.0 * math.sin(a), 0.0), (-0.1 * math.cos(a), -0.1 * math.sin(a), 2.32)], 0.05, sides=3, cols=(WOOD_D,), var=0.05)
    m.cyl(0.11, 0.14, loc=(0, 0, 2.02), col=TWINE, seg=5, cap=False)                                 # lashing
    for k in range(3):                                                                              # logs
        a = 2 * pi * k / 3 + 0.3
        m.cyl(0.07, 0.75, loc=(0.32 * math.cos(a), 0.32 * math.sin(a), 0.07), rot=(0, pi / 2 - 0.25, a + pi), col=WOOD_D, seg=4, var=0.08)
    for k in range(4):                                                                              # ring of stones
        a = 2 * pi * k / 4 + pi / 4
        m.cyl(0.17, 0.14, r2=0.1, loc=(0.55 * math.cos(a), 0.55 * math.sin(a), 0), rot=(0, 0, a), col=STONE, seg=3, var=0.08, jit=0.02)
    # glow: the bubbling brew, three bubbles, a slop over the lip, the fire
    bm2 = g.bm; ring = [bm2.verts.new((0.43 * math.cos(2 * pi * i / seg), 0.43 * math.sin(2 * pi * i / seg), 1.08)) for i in range(seg)]
    cc = bm2.verts.new((0, 0, 1.1))
    paint(g, [face_toward(g, [ring[i], ring[(i + 1) % seg], cc], (0, 0, 1)) for i in range(seg)], BREW)
    for (x, y, r) in ((0.12, -0.1, 0.1), (-0.15, 0.08, 0.08), (0.06, 0.2, 0.06)):
        bicone(g, r, r * 0.9, r * 0.2, seg=4, loc=(x, y, 1.1), rot=(0, 0, x * 7), col=BREW_L)
    bicone(g, 0.07, 0.06, 0.26, seg=3, loc=(0.0, -0.52, 1.06), col=BREW)                             # slop down the front
    for (x, y, h) in ((0.0, 0.0, 0.42), (0.14, -0.1, 0.3), (-0.13, 0.08, 0.32)):
        bicone(g, 0.11, h, 0.05, seg=4, loc=(x, y, 0.12), rot=(0, 0, x * 9), col=FLAME)
    done(m); done(g, True)

# ---------------- a corn shock ----------------
def cornshock():
    m = Mesh('hallows_cornshock', 861); bm = m.bm; n = 10; rng = random.Random(861)
    def ring(z, r_hi, r_lo, tw=0.0, zj=0.0):
        out = []
        for i in range(n):
            rr = r_hi if i % 2 == 0 else r_lo; a = 2 * pi * i / n + tw
            out.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a), z + rng.uniform(-zj, zj))))
        return out
    # a teepee of stalks, ridged, tied high up, the tops fanning out ragged above the tie
    rs = [ring(0.0, 0.8, 0.68), ring(0.85, 0.56, 0.47, 0.05), ring(1.55, 0.33, 0.28, 0.1), ring(2.2, 0.45, 0.34, 0.2, 0.08)]
    bands = []
    for k in range(3):
        for i in range(n):
            j = (i + 1) % n
            f = face_out(m, [rs[k][i], rs[k][j], rs[k + 1][j], rs[k + 1][i]], (0, 0, (rs[k][i].co.z + rs[k + 1][i].co.z) / 2))
            paint(m, [f], (HAY_L, HAY, '#e2c470')[(i + k) % 3] if k < 2 else (HAY_L, '#e8d48a')[i % 2], 0.06); bands.append(f)
    tc = bm.verts.new((0, 0, 2.05))
    paint(m, [face_toward(m, [rs[3][i], rs[3][(i + 1) % n], tc], (0, 0, 1)) for i in range(n)], HAY_D, 0.08)
    for i in range(0, n, 2):                                                                        # tassels and torn tops
        a = 2 * pi * i / n + 0.2
        straw(m, (0.38 * math.cos(a), 0.38 * math.sin(a), 2.15), (math.cos(a) * 0.45, math.sin(a) * 0.45, 1), 0.36, 0.06, (HAY_L, '#e8d890', HAY)[i % 3])
    for k in range(4):                                                                              # dry leaves hanging off the stalks
        a = 2 * pi * k / 4 + 0.6; z = 0.55 + 0.22 * k; rr = 0.8 - 0.28 * z / 0.85 if z < 0.85 else 0.56 - 0.23 * (z - 0.85) / 0.7
        leaf(m, (rr * 0.95 * math.cos(a), rr * 0.95 * math.sin(a), z), (math.cos(a), math.sin(a), -0.6), 0.5, 0.12, ('#c8aa62', '#b89a52')[k % 2], lift=0.02)
    m.cyl(0.365, 0.1, loc=(0, 0, 1.45), r2=0.35, col=TWINE, seg=8, cap=False)                         # tied with twine
    m.box((0.11, 0.08, 0.13), loc=(0.02, -0.36, 1.5), rot=(0, 0.4, 0), col=TWINE)                    # the knot
    KERNELS = ['#c8762a', '#e0b040', '#9a3a4a', '#6a3a6a', '#d89a3a', '#b84a2a']
    for k, x in enumerate((-0.26, 0.22)):                                                            # ears of Indian corn leaning on it
        vs = m.cyl(0.11, 0.58, r2=0.075, loc=(x, -0.96, 0.02), rot=(-0.42, x * 0.5, 0.3), col=KERNELS[0], seg=5)
        for f in {f for v in vs for f in v.link_faces}: paint(m, [f], KERNELS[rng.randrange(len(KERNELS))])
        leaf(m, (x, -0.95, 0.07), (x * 1.4, -0.7, -0.1), 0.36, 0.15, '#d8c088', lift=0.02)
    done(m)

# ---------------- the street arch ----------------
PAPER = '#26222a'
BAT = [(0.0, 0.09), (0.04, 0.17), (0.06, 0.1), (0.2, 0.15), (0.42, 0.22), (0.36, 0.06), (0.28, 0.1), (0.2, -0.01),
       (0.12, 0.05), (0.04, -0.08), (-0.04, -0.08), (-0.12, 0.05), (-0.2, -0.01), (-0.28, 0.1), (-0.36, 0.06),
       (-0.42, 0.22), (-0.2, 0.15), (-0.06, 0.1), (-0.04, 0.17)]
def paper_bat(m, loc, s=1.0, rot=(0, 0, 0)):
    """a paper bat cut-out in the local XZ plane, black both sides: front and back n-gons, 2(n-2) tris"""
    mt = M4(loc, rot, s)
    pts = [mt @ Vector((x, 0, z)) for x, z in BAT]
    f = (mt.to_3x3() @ Vector((0, -1, 0))).normalized()
    card(m, pts, f, PAPER, back_col='#1a171e', gap=0.008)

def pennant(m, a, b, length, col, front=(0, -1, 0)):
    """a triangular pennant hanging from a and b on the string: front and back cards, 2 tris"""
    a, b = Vector(a), Vector(b); tip = (a + b) / 2 + Vector((0, 0, -length))
    card(m, [a, b, tip], front, col, back_col=shade(col, 0.85), gap=0.008)

def arch():
    m = Mesh('hallows_arch', 871); g = Mesh('hallows_arch_glow', 872)
    X, ZB = 3.85, 4.58
    for s in (-1, 1):
        m.box((0.55, 0.55, 0.36), loc=(s * X, 0, 0.18), col=STONE, var=0.06, jit=0.02)             # fieldstone footing
        m.box((0.46, 0.46, ZB - 0.2), loc=(s * X, 0, 0.36 + (ZB - 0.2) / 2 - 0.02), col=WOOD, var=0.05)   # post
        m.cyl(0.3, 0.32, r2=0.0, loc=(s * X, 0, ZB + 0.12), rot=(0, 0, pi / 4), col=BLACK_L, seg=4)    # cap
        # an orange-and-black ribbon wound up the post
        pts = []
        for i in range(15):
            t = i / 14; a = t * 2.0 * 2 * pi - pi / 2
            pts.append((s * X + 0.22 * math.cos(a), 0.22 * math.sin(a), 0.55 + t * 3.6))
        rope(m, pts, 0.075, sides=3, cols=(ORANGE, BLACK), var=0.03)
        # a pumpkin at the foot of each post
        pumpkin(m, (s * (X - 0.6), -0.42, 0), 0.32, 0.27, seg=8, col=ORANGE if s < 0 else ORANGE_L, rot=0.3 * s)
    m.box((8.3, 0.4, 0.38), loc=(0, 0, ZB), col=WOOD, var=0.05)                                       # crossbeam
    m.box((8.0, 0.22, 0.12), loc=(0, 0, ZB - 0.2), col=WOOD_D)
    # the jack-o'-lantern on top, centre
    fs, c = pumpkin(m, (0, 0, ZB + 0.15), 0.56, 0.42, seg=12, col=ORANGE, rot=0.0, stem_tilt=(0.3, 0.25))
    carve(g, fs, c, 0.56, 0.42, 0.0, 0)
    # bunting: a string swagged post to post, orange and black pennants
    S = swag((-X + 0.1, -0.25, ZB - 0.05), (X - 0.1, -0.25, ZB - 0.05), 0.8, 11)
    rope(m, S, 0.022, sides=3, cols=('#3a2e24',), var=0.0)
    for k in range(10):
        a, b = S[k].lerp(S[k + 1], 0.08), S[k].lerp(S[k + 1], 0.92)
        if k in (2, 7):                                           # a paper bat pinned to the string here
            p = S[k].lerp(S[k + 1], 0.5)
            paper_bat(m, (p.x, p.y - 0.02, p.z - 0.3), 1.35, (0, 0.15 if k == 2 else -0.15, 0))
            continue
        pennant(m, a, b, 0.6, ORANGE if k % 2 == 0 else BLACK)
    # paper bats: on the beam, on the posts, and swinging from the string
    paper_bat(m, (-1.9, -0.17, ZB - 0.03), 1.4, (0, 0, 0)); paper_bat(m, (1.95, -0.17, ZB - 0.05), 1.3, (0, 0.2, 0))
    paper_bat(m, (-X, -0.32, 3.75), 1.4, (0, 0.25, 0)); paper_bat(m, (X, -0.32, 3.3), 1.4, (0, -0.3, 0))
    paper_bat(m, (-X + 0.05, -0.32, 2.2), 1.1, (0, -0.2, 0)); paper_bat(m, (X - 0.05, -0.32, 1.9), 1.15, (0, 0.25, 0))
    done(m); done(g, True)

# ---------------- the black cat on a fence post ----------------
def blackcat():
    m = Mesh('hallows_blackcat', 881); g = Mesh('hallows_blackcat_glow', 882)
    m.box((0.36, 0.36, 1.28), loc=(0, 0, 0.64), col=WOOD, var=0.05, jit=0.01)                          # post
    m.box((0.72, 0.38, 0.07), loc=(0, 0, 1.31), col=WOOD_L, var=0.04)                                 # cap board
    m.box((0.5, 0.07, 0.14), loc=(-0.38, 0.04, 0.95), rot=(0, 0.12, 0), col=WOOD_D, var=0.04)        # a broken rail
    Z = 1.345
    # body: a high arched back, feet bunched together
    rope(m, [(-0.3, 0, Z + 0.24), (-0.2, 0, Z + 0.46), (0.0, 0, Z + 0.56), (0.17, 0, Z + 0.47), (0.27, 0, Z + 0.31)],
         [0.1, 0.13, 0.14, 0.13, 0.11], sides=5, cols=(BLACK, BLACK_L), var=0.05)
    for sx, x0, x1 in ((1, 0.25, 0.09), (-1, -0.28, -0.1)):
        for sy in (-1, 1):
            rope(m, [(x0, sy * 0.055, Z + 0.27), (x1, sy * 0.06, Z)], [0.06, 0.042], sides=3, cols=(BLACK,), var=0.0)
    # tail up in a question mark
    rope(m, [(-0.33, 0, Z + 0.3), (-0.45, 0, Z + 0.5), (-0.42, 0, Z + 0.76), (-0.32, 0, Z + 0.84)], [0.045, 0.04, 0.035, 0.03], sides=3, cols=(BLACK,), var=0.05)
    for k, x in enumerate((-0.12, 0.0, 0.12)):                                                      # bristling fur
        m.cyl(0.04, 0.12, r2=0.0, loc=(x, 0, Z + 0.62 - abs(x) * 0.5), rot=(0, x * 2.2, 0), col=BLACK_L, seg=3)
    # head, turned to look at you
    hc = Vector((0.33, -0.06, Z + 0.46))
    hv = m.ico(0.14, loc=tuple(hc), scl=(1.0, 0.95, 0.88), col=BLACK, sub=0, var=0.05)
    head = list({f for v in hv for f in v.link_faces})
    for sx in (-1, 1):
        m.cyl(0.055, 0.12, r2=0.0, loc=(hc.x + sx * 0.075, hc.y + 0.01, hc.z + 0.07), rot=(0.1, sx * 0.25, 0), col=BLACK, seg=3)   # ears
    fwd = Vector((0, -1, 0)); right = Vector((1, 0, 0)); up = Vector((0, 0, 1))
    decal(g, head, hc, right, up, fwd, 0.14, 0.13, [[(-0.62, 0.15), (-0.38, 0.0), (-0.14, 0.15), (-0.38, 0.34)],
                                                  [(0.14, 0.15), (0.38, 0.0), (0.62, 0.15), (0.38, 0.34)]], CATEYE, off=0.012)
    decal(m, head, hc, right, up, fwd, 0.14, 0.13, [[(-0.41, 0.02), (-0.35, 0.02), (-0.35, 0.32), (-0.41, 0.32)],
                                                  [(0.35, 0.02), (0.41, 0.02), (0.41, 0.32), (0.35, 0.32)],
                                                  [(-0.1, -0.12), (0.1, -0.12), (0.0, -0.24)]], '#141016', off=0.022)
    done(m); done(g, True)

pumpkins(); scarecrow(); haybales(); deadtree(); tombstones(); cauldron(); cornshock(); arch(); blackcat()

# ---------------- stats, budgets and the manifest ----------------
BUDGET = {'hallows_pumpkins': 2400, 'hallows_scarecrow': 640, 'hallows_haybales': 400, 'hallows_deadtree': 960,
          'hallows_tombstones': 480, 'hallows_cauldron': 480, 'hallows_cornshock': 320, 'hallows_arch': 1440, 'hallows_blackcat': 320}
PLACE = {  # kind, n per capital, n per small town (the counts holidays/hallows/pack.js lays out)
    'hallows_pumpkins': ('centerpiece', 1, 1), 'hallows_scarecrow': ('street', 2, 1), 'hallows_haybales': ('scatter', 4, 1),
    'hallows_deadtree': ('street', 2, 0), 'hallows_tombstones': ('scatter', 3, 0), 'hallows_cauldron': ('street', 1, 0),
    'hallows_cornshock': ('porch', 4, 1), 'hallows_arch': ('arch', 2, 0), 'hallows_blackcat': ('porch', 3, 0)}
man = []; total = 0; ok = True
print('%-26s %6s %6s %6s' % ('asset', 'tris', 'glow', 'budget'))
for name in BUDGET:
    ob = ASSETS[name]; gl = ASSETS.get(name + '_glow')
    t = tris(ob) + (tris(gl) if gl else 0); total += t
    vs = [v.co for v in ob.data.vertices] + ([v.co for v in gl.data.vertices] if gl else [])
    r = max(math.hypot(v.x, v.y) for v in vs); h = max(v.z for v in vs); zmin = min(v.z for v in vs)
    kind, n, nt = PLACE[name]
    man.append({'name': name, 'kind': kind, 'r': round(r, 2), 'h': round(h, 2), 'tris': t, 'glow': bool(gl), 'n': n, 'nTown': nt})
    flag = '' if t <= BUDGET[name] else '  OVER BUDGET'
    if t > BUDGET[name]: ok = False
    print('%-26s %6d %6s %6d  r=%.2f h=%.2f zmin=%.3f%s' % (name, t, tris(gl) if gl else '-', BUDGET[name], r, h, zmin, flag))
    ob['yaw'] = -35.0; ob['pitch'] = 24.0
print('PACK TOTAL', total, '(budget 14400)', 'OK' if ok and total <= 14400 else 'OVER')
json.dump(man, open(os.path.join(HERE, 'hallows_decor.json'), 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'hallows_decor.blend'))
kw = dict(filepath=os.path.join(OUT, 'hallows_decor.glb'), export_format='GLB', use_selection=False, export_apply=True, export_normals=False, export_texcoords=False, export_yup=True)
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
print('wrote', OUT)
