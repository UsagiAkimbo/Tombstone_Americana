# Tombstone: Americana 0.71 - Independence Day decor, modelled in headless Blender.
# An 1880s frontier Fourth of July: red, white and blue bunting, a brass-band stand, the 38-star flag of 1877-1890,
# picnic tables and firework crates. Same style as the Christmas set: low-poly, flat-shaded, vertex colours only, a
# little hand-made jitter, chunky readable shapes. Every asset is one mesh named july4_*, base on the ground at z = 0,
# centred on x = y = 0, front facing -Y (the game turns each piece to face the host). Lights (the fuse spark, the
# paper lantern) are a second mesh with the same origin and the suffix _glow.
# Fabric (flags, bunting swags, the tablecloth) is built as explicit two-sided sheets, because the game draws
# front faces only.
# Run: python3 assets/holiday-src/build_july4_decor.py -- <outdir>
# Output: <outdir>/july4_decor.blend, <outdir>/july4_decor.glb, and the manifest assets/holiday-src/july4_decor.json.
# Pack: node assets/holiday-src/pack_holiday.js <outdir>/july4_decor.glb holidays/july4/decor.js "// ..."
import bpy, bmesh, math, sys, os, json, random
HERE = os.path.dirname(os.path.abspath(globals().get('__file__', 'assets/holiday-src/build_july4_decor.py')))
sys.path.insert(0, os.path.join(HERE, '..', 'food-src'))
from lib import Mesh, vcol_material, tris, shade, mix, lin, M4
sys.path.insert(0, HERE); import pulp
from mathutils import Vector, Matrix, Euler

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/home/user/wip/holiday/july4_decor_out'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT = vcol_material('July4VCol', 0.9)
try: MAT.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value = 0.25   # previews: less sheen
except Exception: pass

def glow_material():
    # previews only (the game draws _glow meshes unlit): vertex colour as emission
    m = vcol_material('July4Glow', 0.4)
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

def done(m, glow=False):
    if not glow: pulp.dress(m)
    """like lib.Mesh.finish, but faces tagged 'keep' (two-sided fabric, built with explicit winding) are left out of
    the normal recalculation, which can't tell the front of an open sheet from its back"""
    bm = m.bm
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    K = bm.faces.layers.int.get('keep')
    bmesh.ops.recalc_face_normals(bm, faces=[f for f in bm.faces if not (K and f[K])])
    if K: bm.faces.layers.int.remove(K)
    me = bpy.data.meshes.new(m.name)
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    if me.color_attributes:
        me.color_attributes.active_color = me.color_attributes[0]; me.color_attributes.render_color_index = 0
    ob = bpy.data.objects.new(m.name, me); coll.objects.link(ob)
    me.materials.append(GMAT if glow else MAT)
    for v in ob.data.vertices:                   # jitter must not push anything below the ground
        if v.co.z < 0: v.co.z = 0.0
    ASSETS[m.name] = ob
    if not glow: pulp.paint(ob)
    return ob

# ---------------- palette (kept a little dusty so it sits with the rest of the world) ----------------
RED, RED_D = '#b5382f', '#8e2a24'
WHITE, WHITE_D = '#ece6d8', '#cfc8b8'
BLUE, BLUE_D = '#2d4d8e', '#223a6c'
WOOD, WOOD_D, WOOD_L = '#8a5a32', '#5e3a1e', '#b07a48'
PAINT = '#e6dfcf'                     # white-painted woodwork
IRON = '#3e3c40'
STONE, STONE_D = '#9a9182', '#7a7264'
BRASS = '#cfa23e'
SLATE = '#5e6470'
ROOF = '#7a4236'                      # red-brown painted tin
CRATE = '#b48c5a'
FLAME, SPARK = '#ffd27a', '#fff2b0'

# ---------------- extra helpers (kept here; lib.py is shared and not edited) ----------------
def paint(m, faces, col, var=0.0):
    for f in faces:
        c = shade(col, 1 + (m.rng.random() - 0.5) * 2 * var) if var else col
        L = lin(c)
        for l in f.loops: l[m.col] = L

def MK(name, seed):
    """a Mesh with the 'keep' face layer made up front (adding a layer later would invalidate faces already held)"""
    m = Mesh(name, seed); m.bm.faces.layers.int.new('keep'); return m

def keep(m, faces):
    K = m.bm.faces.layers.int.get('keep')
    for f in faces: f[K] = 1

def face(m, vs, col, hint=None, var=0.0, tag=False):
    """a face from verts; with hint (a direction) the winding is chosen so the normal points that way"""
    if hint is not None:
        n = (vs[1].co - vs[0].co).cross(vs[2].co - vs[0].co)
        if len(vs) == 4: n += (vs[2].co - vs[0].co).cross(vs[3].co - vs[0].co)
        if n.dot(Vector(hint)) < 0: vs = list(reversed(vs))
    f = m.bm.faces.new(vs); paint(m, [f], col, var)
    if tag: keep(m, [f])
    return f

def R(*rots):
    """compose Euler rotations (applied right to left) into one Euler"""
    mt = Matrix.Identity(3)
    for r in rots: mt = mt @ Euler(r).to_matrix()
    return tuple(mt.to_euler())

def lathe(m, prof, seg, a0=0.0, cols='#888888', cap0=None, cap1=None, loc=(0, 0, 0), rot=(0, 0, 0), scl=(1, 1, 1), var=0.0):
    """a solid of revolution around local Z with straight facets. prof: [(r, z), ...] bottom to top; r == 0 is a
    single apex vertex. cols: a colour or f(band, k) -> colour. cap0 / cap1: colours of the bottom / top caps (None:
    open). returns the rings."""
    mt = M4(loc, rot, scl); bm = m.bm; rings = []
    for (r, z) in prof:
        if r == 0: rings.append([bm.verts.new(mt @ Vector((0, 0, z)))])
        else: rings.append([bm.verts.new(mt @ Vector((r * math.cos(a0 + 2 * pi * k / seg), r * math.sin(a0 + 2 * pi * k / seg), z))) for k in range(seg)])
    cf = cols if callable(cols) else (lambda b, k: cols)
    for b in range(len(rings) - 1):
        A, B = rings[b], rings[b + 1]
        for k in range(seg):
            k1 = (k + 1) % seg
            if len(A) == 1: f = bm.faces.new((A[0], B[k1], B[k]))
            elif len(B) == 1: f = bm.faces.new((A[k], A[k1], B[0]))
            else: f = bm.faces.new((A[k], A[k1], B[k1], B[k]))
            paint(m, [f], cf(b, k), var)
    if cap0 and len(rings[0]) > 1: paint(m, [bm.faces.new(list(reversed(rings[0])))], cap0, var)
    if cap1 and len(rings[-1]) > 1: paint(m, [bm.faces.new(rings[-1])], cap1, var)
    return rings

def bicone(m, r, hu, hd, seg=4, loc=(0, 0, 0), rot=(0, 0, 0), col=WHITE, scl=(1, 1, 1)):
    """a double cone (spark, berry, drop): 2*seg tris"""
    mt = M4(loc, rot, scl); bm = m.bm
    ring = [bm.verts.new(mt @ Vector((r * math.cos(2 * pi * i / seg), r * math.sin(2 * pi * i / seg), 0))) for i in range(seg)]
    t = bm.verts.new(mt @ Vector((0, 0, hu))); b = bm.verts.new(mt @ Vector((0, 0, -hd)))
    fs = []
    for i in range(seg):
        j = (i + 1) % seg
        fs.append(bm.faces.new((ring[i], ring[j], t))); fs.append(bm.faces.new((ring[j], ring[i], b)))
    paint(m, fs, col)
    return fs

def star(m, r, ri, depth, loc=(0, 0, 0), rot=(0, 0, 0), col=BRASS, pts=5):
    """a faceted 5-point star in the local XZ plane (facing -Y), bulged front and back. 4*pts tris."""
    mt = M4(loc, rot); bm = m.bm; ring = []
    for i in range(pts * 2):
        a = pi / 2 + pi * i / pts; rr = r if i % 2 == 0 else ri
        ring.append(bm.verts.new(mt @ Vector((rr * math.cos(a), 0, rr * math.sin(a)))))
    f0 = bm.verts.new(mt @ Vector((0, -depth, 0))); b0 = bm.verts.new(mt @ Vector((0, depth, 0)))
    for i in range(pts * 2):
        j = (i + 1) % (pts * 2)
        paint(m, [bm.faces.new((ring[i], ring[j], f0))], shade(col, 1.1 if i % 2 else 0.9))
        paint(m, [bm.faces.new((ring[j], ring[i], b0))], shade(col, 0.85))

def rope(m, pts, r, sides=3, cols=(IRON,), cap=True):
    """a thin tube along a polyline, per-segment colours"""
    bm = m.bm; pts = [Vector(p) for p in pts]; n = len(pts); rings = []
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
        x = d.cross(up).normalized(); y = d.cross(x).normalized()
        rings.append([bm.verts.new(p + (x * math.cos(2 * pi * k / sides) + y * math.sin(2 * pi * k / sides)) * r) for k in range(sides)])
    for i in range(n - 1):
        a, b = rings[i], rings[i + 1]
        paint(m, [bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k])) for k in range(sides)], cols[i % len(cols)], 0.06)
    if cap:
        paint(m, [bm.faces.new(list(reversed(rings[0])))], cols[0]); paint(m, [bm.faces.new(rings[-1])], cols[(n - 2) % len(cols)])

def sheet(m, G, colf, hint, th=0.012, var=0.04):
    """two-sided fabric from a grid of points G[i][j] (i along, j across). colf(i, j) -> colour of quad (i, j).
    hint(point) -> the direction the front side faces. The back sheet sits th behind and faces the other way."""
    bm = m.bm
    F = [[bm.verts.new(Vector(p)) for p in row] for row in G]
    B = [[bm.verts.new(Vector(p) - Vector(hint(Vector(p))).normalized() * th) for p in row] for row in G]
    for i in range(len(G) - 1):
        for j in range(len(G[0]) - 1):
            c = colf(i, j)
            ctr = (Vector(G[i][j]) + Vector(G[i + 1][j + 1])) / 2; h = Vector(hint(ctr))
            face(m, [F[i][j], F[i + 1][j], F[i + 1][j + 1], F[i][j + 1]], c, h, var, tag=True)
            face(m, [B[i][j], B[i + 1][j], B[i + 1][j + 1], B[i][j + 1]], shade(c, 0.9), -h, var, tag=True)

def swag(m, A, B, out, n=6, depth=(0.0, 0.16, 0.32, 0.48), sag=(0.04, 0.12, 0.2, 0.28), bulge=0.12,
         bands=(BLUE, WHITE, RED)):
    """a bunting swag pinned at A and B: bands run along it, gathered at the pins, drooping and billowing out in the
    middle. Front faces 'out'. 4*(n-1)*len(bands) tris."""
    A, B, out = Vector(A), Vector(B), Vector(out).normalized()
    J = len(depth); G = []
    for i in range(n):
        t = i / (n - 1); s = math.sin(pi * t); g = 0.22 + 0.78 * s
        p0 = A.lerp(B, t)
        G.append([p0 + Vector((0, 0, -depth[j] * g - sag[j] * s)) + out * (bulge * (j / (J - 1)) * s) for j in range(J)])
    sheet(m, G, lambda i, j: bands[j], lambda p: out)

def rosette(m, loc, R_, face_dir, N=8, cols=(RED, WHITE, BLUE), depth=0.07):
    """a pleated bunting rosette (a fan of cloth with a blue button) facing face_dir. Closed. 6N tris."""
    d = Vector(face_dir).normalized()
    rz = math.atan2(d.y, d.x) + pi / 2           # turns local -Y onto face_dir (horizontal part)
    rx = math.asin(max(-1, min(1, d.z)))         # tilt up/down
    mt = M4(loc, R((0, 0, rz), (-rx, 0, 0)))
    bm = m.bm; V = lambda x, y, z: bm.verts.new(mt @ Vector((x, y, z)))
    outer = [V(R_ * (1 if k % 2 == 0 else 0.84) * math.cos(2 * pi * k / N), -0.02 * (k % 2), R_ * (1 if k % 2 == 0 else 0.84) * math.sin(2 * pi * k / N)) for k in range(N)]
    mid = [V(0.6 * R_ * math.cos(2 * pi * (k + 0.5) / N), -depth * 0.55, 0.6 * R_ * math.sin(2 * pi * (k + 0.5) / N)) for k in range(N)]
    inn = [V(0.3 * R_ * math.cos(2 * pi * k / N), -depth * 0.85, 0.3 * R_ * math.sin(2 * pi * k / N)) for k in range(N)]
    c = V(0, -depth, 0); back = V(0, depth * 0.5, 0)
    for k in range(N):
        k1 = (k + 1) % N
        paint(m, [bm.faces.new((outer[k], outer[k1], mid[k]))], cols[0] if k % 2 == 0 else shade(cols[0], 0.88))
        paint(m, [bm.faces.new((outer[k1], mid[k1], mid[k]))], cols[1] if k % 2 else shade(cols[1], 0.92))
        paint(m, [bm.faces.new((mid[k], mid[k1], inn[k1], inn[k]))], cols[1])
        paint(m, [bm.faces.new((inn[k], inn[k1], c))], cols[2])
        paint(m, [bm.faces.new((outer[k1], outer[k], back))], shade(cols[0], 0.8))

def flag(m, top, L, H, ncol=3, amp=0.1, droop=0.08, rot_z=0.0, stars='diamond', th=0.012, star_s=None):
    """the 38-star flag of 1877-1890 mid-wave, two-sided: hoist edge hangs down from 'top', the fly runs along local +X,
    the front faces local -Y. 13 stripes (red top and bottom); a blue canton over the top 7 stripes, 0.4 of the length,
    with 38 stars in rows of 8-7-8-7-8 (diamonds, triangles or none)."""
    mt = M4(top, (0, 0, rot_z)); hint = (mt.to_3x3() @ Vector((0, -1, 0))).normalized()
    zdir = Vector((0, 0, 1))
    yw = lambda u: amp * math.sin(1.7 * pi * u) * (u ** 0.5)
    dz = lambda u: -droop * (u ** 1.5)
    P = lambda x, z: mt @ Vector((x, yw(x / L), z + dz(x / L)))
    Wc = 0.4 * L; Hc = 7 * H / 13
    xs = [0.0, Wc] + [Wc + (L - Wc) * i / ncol for i in range(1, ncol + 1)]
    zs = [-k * H / 13 for k in range(14)]
    bm = m.bm; Fv, Bv = {}, {}
    def v(xi, k, back=False):
        D = Bv if back else Fv
        if (xi, k) not in D:
            p = P(xs[xi], zs[k])
            D[(xi, k)] = bm.verts.new(p - hint * th if back else p)
        return D[(xi, k)]
    stripe = lambda k: RED if k % 2 == 0 else WHITE
    quads = [(0, 1, 0, 7, BLUE)] + [(0, 1, k, k + 1, stripe(k)) for k in range(7, 13)]
    for xi in range(1, ncol + 1):
        quads += [(xi, xi + 1, k, k + 1, stripe(k)) for k in range(13)]
    for (a, b, k0, k1, c) in quads:
        face(m, [v(a, k0), v(b, k0), v(b, k1), v(a, k1)], c, hint, 0.03, tag=True)
        face(m, [v(a, k0, 1), v(b, k0, 1), v(b, k1, 1), v(a, k1, 1)], shade(c, 0.9), -hint, 0.03, tag=True)
    if stars == 'none': return
    # canton plane (a flat quad, since the wave depends on x only)
    c0, c1, c2 = P(0, 0), P(Wc, 0), P(0, -Hc)
    u = (c1 - c0).normalized(); n = u.cross(zdir).normalized()
    if n.dot(hint) < 0: n = -n
    s = star_s or Hc / 6 * 0.36
    for r in range(5):
        cnt = 8 if r % 2 == 0 else 7
        z = -(r + 1) * Hc / 6
        for i in range(cnt):
            x = (i + 1) * Wc / 9 if cnt == 8 else (i + 1.5) * Wc / 9
            p = c0 + (c1 - c0) * (x / Wc) + zdir * z
            for side in (1, -1):
                cc = p + n * 0.007 if side == 1 else p - hint * th - n * 0.007
                nn = n * side
                if stars == 'diamond':
                    q = [bm.verts.new(cc + zdir * s), bm.verts.new(cc + u * s * 0.8), bm.verts.new(cc - zdir * s), bm.verts.new(cc - u * s * 0.8)]
                    face(m, [q[0], q[1], q[2]], WHITE, nn, tag=True); face(m, [q[0], q[2], q[3]], WHITE, nn, tag=True)
                else:
                    q = [bm.verts.new(cc + zdir * s), bm.verts.new(cc - zdir * s * 0.6 + u * s * 0.9), bm.verts.new(cc - zdir * s * 0.6 - u * s * 0.9)]
                    face(m, q, WHITE, nn, tag=True)

def flatstar(m, c, n, up, r, ri, col=WHITE):
    """a flat 5-point star at c facing n (one-sided, sits on a surface): 10 tris"""
    n = Vector(n).normalized(); up = Vector(up); up = (up - n * up.dot(n)).normalized(); rt = up.cross(n)
    bm = m.bm; ctr = bm.verts.new(c)
    ring = [bm.verts.new(c + (up * math.cos(pi * i / 5) + rt * math.sin(pi * i / 5)) * (r if i % 2 == 0 else ri)) for i in range(10)]
    for i in range(10): face(m, [ring[i], ring[(i + 1) % 10], ctr], col, n, tag=True)

def drop_bottom(m, verts):
    """delete the downward-facing flat bottom of a primitive that sits on something (never seen)"""
    zb = min(v.co.z for v in verts if v.is_valid)
    fs = {f for v in verts if v.is_valid for f in v.link_faces if all(abs(w.co.z - zb) < 1e-5 for w in f.verts)}
    bmesh.ops.delete(m.bm, geom=list(fs), context='FACES_ONLY')

def oct_corner(R_, k, a0=pi / 8):
    a = a0 + k * pi / 4
    return Vector((R_ * math.cos(a), R_ * math.sin(a), 0))

# ---------------- the bandstand (centerpiece) ----------------
def bandstand():
    m = MK('july4_bandstand', 401)
    A0 = pi / 8                                       # octagon corners at 22.5 + k*45 deg: a flat side faces -Y
    lathe(m, [(2.25, 0.0), (2.25, 0.55)], 8, A0, cols=lambda b, k: STONE if k % 2 else STONE_D, var=0.05)   # stone footing
    lathe(m, [(2.42, 0.55), (2.42, 0.7)], 8, A0, cols=WOOD_D, cap0=WOOD_D, cap1=WOOD_L, var=0.05)            # plank deck
    ap = 2.42 * math.cos(pi / 8)
    for i in range(3):                                # three front steps
        d = (3 - i) * 0.26; h = 0.175 * (i + 1)
        m.box((1.5, d, h), loc=(0, -ap - d / 2 + 0.02, h / 2), col=WOOD_L if i % 2 else WOOD, var=0.05)
    RP = 2.2
    for k in range(8):                                # turned posts, painted white
        c = oct_corner(RP, k)
        m.box((0.17, 0.17, 2.55), loc=(c.x, c.y, 0.7 + 1.275), rot=(0, 0, A0 + k * pi / 4), col=PAINT, var=0.04)
    for k in range(8):                                # railing on seven sides; the front side is the way in
        a = (k + 1) * pi / 4
        if abs(math.sin(a) + 1) < 1e-3: continue
        c = (oct_corner(RP, k) + oct_corner(RP, k + 1)) / 2
        L = (oct_corner(RP, k) - oct_corner(RP, k + 1)).length - 0.17
        rz = a + pi / 2
        m.box((L, 0.06, 0.62), loc=(c.x, c.y, 1.16), rot=(0, 0, rz), col=PAINT, var=0.04)     # panel
        m.box((L + 0.04, 0.13, 0.08), loc=(c.x, c.y, 1.5), rot=(0, 0, rz), col=WOOD_D)        # hand rail
    # roof: fascia band with a ceiling, then a shingled octagonal cone, a little cupola and the flag
    lathe(m, [(2.72, 3.22), (2.72, 3.46)], 8, A0, cols=PAINT, cap0=WOOD_L, var=0.03)
    lathe(m, [(2.84, 3.46), (0, 4.85)], 8, A0, cols=lambda b, k: ROOF if k % 2 else shade(ROOF, 1.12), cap0=WOOD_D)
    lathe(m, [(0.3, 4.5), (0.3, 4.92)], 8, A0, cols=PAINT)
    lathe(m, [(0.42, 4.92), (0, 5.28)], 8, A0, cols=lambda b, k: ROOF if k % 2 else shade(ROOF, 1.12), cap0=PAINT)
    lathe(m, [(0.045, 5.2), (0.03, 6.62)], 4, pi / 4, cols=PAINT)                                # flagstaff
    m.ico(0.075, loc=(0, 0, 6.66), col=BRASS, sub=0)
    flag(m, (0.04, 0, 6.55), 1.25, 0.66, ncol=2, amp=0.07, droop=0.05, stars='tri', th=0.01)
    # bunting all round the eaves: a swag on every side, a rosette at every corner
    RF = 2.72
    for k in range(8):
        a = (k + 1) * pi / 4; out = Vector((math.cos(a), math.sin(a), 0))
        A = oct_corner(RF, k) + out * 0.03 + Vector((0, 0, 3.24)); B = oct_corner(RF, k + 1) + out * 0.03 + Vector((0, 0, 3.24))
        swag(m, A, B, out)
    for k in range(8):
        c = oct_corner(RF + 0.04, k); d = c.normalized()
        rosette(m, (c.x, c.y, 3.3), 0.27, d, N=6)
    # the band's things on the deck: a bass drum and two music stands
    lathe(m, [(0.34, -0.17), (0.34, -0.12), (0.34, 0.12), (0.34, 0.17)], 8, 0.0,
          cols=lambda b, k: BLUE if b != 1 else RED, cap0=WHITE, cap1=WHITE, loc=(0.75, 0.55, 0.7 + 0.34), rot=(0, pi / 2, 0.3))
    for sx, rz in ((-0.8, 0.5), (-0.1, -0.2)):
        m.box((0.04, 0.04, 1.0), loc=(sx, 0.9, 0.7 + 0.5), col=IRON)
        m.box((0.42, 0.03, 0.3), loc=(sx, 0.88, 0.7 + 1.08), rot=(-0.35, 0, rz), col=IRON)
    done(m)

# ---------------- the flagpole ----------------
def flagpole():
    m = MK('july4_flagpole', 411)
    m.box((0.95, 0.95, 0.3), loc=(0, 0, 0.15), col=STONE_D, var=0.06, jit=0.02)                # dressed-stone base
    m.box((0.62, 0.62, 0.36), loc=(0, 0, 0.48), col=STONE, var=0.06, jit=0.015)
    lathe(m, [(0.15, 0.66), (0.075, 8.0)], 6, 0.0, cols=PAINT)                                    # tapered white pole
    m.ico(0.13, loc=(0, 0, 8.1), col=BRASS, sub=0)                                              # gilt ball
    flag(m, (0.06, 0, 7.82), 2.5, 1.32, ncol=3, amp=0.14, droop=0.1, stars='diamond')
    done(m)

# ---------------- the fireworks ----------------
def fireworks():
    m = MK('july4_fireworks', 421); g = MK('july4_fireworks_glow', 422)
    def crate(size, loc, rz, label=True):
        w, d, h = size; x, y, z = loc
        m.box((w, d, h), loc=(x, y, z + h / 2), rot=(0, 0, rz), col=CRATE, var=0.05)
        if label:   # a red paper label with a white band, pasted on the front (two quads)
            mt = M4((x, y, z + h / 2), (0, 0, rz)); fn = mt.to_3x3() @ Vector((0, -1, 0))
            def quad(x0, x1, z0, z1, off, c):
                face(m, [m.bm.verts.new(mt @ Vector((xx, -d / 2 - off, zz))) for xx, zz in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))], c, fn, tag=True)
            quad(-w * 0.35, w * 0.35, -h * 0.28, h * 0.28, 0.006, RED)
            quad(-w * 0.35, w * 0.35, -h * 0.06, h * 0.06, 0.012, WHITE)
    crate((1.0, 0.62, 0.5), (0.0, 0.05, 0), 0.06)
    crate((0.62, 0.5, 0.42), (0.85, -0.08, 0), -0.25)
    crate((0.7, 0.46, 0.36), (0.05, 0.08, 0.5), -0.12)
    # skyrockets on their guide sticks, leaning out of the top crate
    for i, (x, lean, col) in enumerate(((-0.18, -0.25, RED), (0.05, -0.05, BLUE), (0.26, 0.22, WHITE))):
        base = Vector((x, 0.1, 0.86)); d = Vector((math.sin(lean), 0.06, math.cos(lean))).normalized()
        rz = math.atan2(d.x, d.z)
        lathe(m, [(0.075, 0.0), (0.075, 0.36), (0, 0.52)], 5, 0.0, cols=lambda b, k, c=col: c if b == 0 else (RED if c != RED else WHITE),
              cap0=WOOD_D, loc=tuple(base + d * 0.5), rot=(0, rz, 0))
        rope(m, [base, base + d * 0.55], 0.018, sides=3, cols=(WOOD_D,), cap=False)
    # a bundle of Roman candles lashed together, leaning on the side crate
    for k in range(3):
        lathe(m, [(0.05, 0.0), (0.05, 0.62)], 5, 0.0, cols=(BLUE, WHITE, RED)[k], cap0=WOOD_D, cap1=IRON,
              loc=(0.66 + 0.1 * k, -0.42, 0.0), rot=(0.22, -0.12 + 0.05 * k, 0))
    # the lit fuse snaking from the big crate across the ground, and its spark
    pts = [(-0.5, -0.2, 0.25), (-0.62, -0.34, 0.08), (-0.72, -0.55, 0.03), (-0.62, -0.78, 0.03), (-0.78, -0.92, 0.04)]
    rope(m, pts, 0.022, sides=3, cols=('#4a3a2a',))
    sp = Vector((-0.8, -0.95, 0.07))
    star(g, 0.13, 0.05, 0.03, loc=tuple(sp + Vector((0, 0, 0.06))), rot=(0, 0, 0.3), col=SPARK)
    bicone(g, 0.05, 0.12, 0.05, seg=4, loc=tuple(sp + Vector((0, 0, 0.04))), col=FLAME)
    done(m); done(g, True)

# ---------------- the picnic table ----------------
def picnic():
    m = MK('july4_picnic', 431)
    L, W, Z = 2.3, 0.95, 0.82
    bm = m.bm                                                                         # table top: only its underside shows
    face(m, [bm.verts.new(p) for p in ((-L / 2, -W / 2, Z - 0.05), (L / 2, -W / 2, Z - 0.05), (L / 2, W / 2, Z - 0.05), (-L / 2, W / 2, Z - 0.05))], WOOD, (0, 0, -1), tag=True)
    for s in (-1, 1):                                                                # trestle ends: splayed boards
        for t in (-1, 1):
            m.box((0.08, 0.12, 0.86), loc=(s * 0.85, t * 0.2, Z / 2 - 0.02), rot=(t * 0.42, 0, 0), col=WOOD_D, var=0.05)
    m.box((1.8, 0.08, 0.1), loc=(0, 0, 0.32), col=WOOD_D)                            # stretcher
    for t in (-1, 1):                                                                # benches
        m.box((2.1, 0.32, 0.06), loc=(0, t * 0.86, 0.45), col=WOOD_L, var=0.05)
        for s in (-1, 1):
            m.box((0.06, 0.28, 0.42), loc=(s * 0.85, t * 0.86, 0.21), col=WOOD_D)
    # red and white checked cloth: a 6 x 3 check on top, hanging over each side
    NX, NY, HANG = 6, 3, 0.17; cw, cd = (L + 0.08) / NX, (W + 0.08) / NY; zt = Z + 0.005
    chk = lambda a, b: RED if (a + b) % 2 == 0 else WHITE
    bm = m.bm
    top = [[bm.verts.new((-L / 2 - 0.04 + i * cw, -W / 2 - 0.04 + j * cd, zt)) for j in range(NY + 1)] for i in range(NX + 1)]
    for i in range(NX):
        for j in range(NY):
            face(m, [top[i][j], top[i + 1][j], top[i + 1][j + 1], top[i][j + 1]], chk(i, j), (0, 0, 1), 0.04, tag=True)
    def drape(edge, outv, colf):   # edge: list of top verts along a side; a row of checks hanging from it, two-sided
        o = Vector(outv); lo = [bm.verts.new(v.co + o * 0.04 + Vector((0, 0, -HANG))) for v in edge]
        bi = [bm.verts.new(v.co - o * 0.01) for v in edge]; bl = [bm.verts.new(v.co - o * 0.01) for v in lo]
        for k in range(len(edge) - 1):
            face(m, [edge[k], edge[k + 1], lo[k + 1], lo[k]], colf(k), o, 0.04, tag=True)
            face(m, [bi[k], bi[k + 1], bl[k + 1], bl[k]], shade(colf(k), 0.8), -o, 0.0, tag=True)
    drape([top[i][0] for i in range(NX + 1)], (0, -1, 0), lambda k: chk(k, 1))
    drape([top[i][NY] for i in range(NX + 1)], (0, 1, 0), lambda k: chk(k, NY + 1))
    drape([top[0][j] for j in range(NY + 1)], (-1, 0, 0), lambda k: chk(1, k))
    drape([top[NX][j] for j in range(NY + 1)], (1, 0, 0), lambda k: chk(NX + 1, k))
    zc = zt + 0.002
    # a cherry pie with a slice gone, on a tin plate
    lathe(m, [(0.27, 0.0), (0.3, 0.025)], 8, 0.0, cols='#a8aeb4', cap1='#c0c6cc', loc=(-0.6, -0.1, zc))
    pv = m.sector(0.24, 0.08, 0.5, 0.5 + 2 * pi - 1.0, loc=(-0.6, -0.1, zc + 0.025), col='#d49a52', seg=6, col_cut='#9a2a36')
    drop_bottom(m, pv)                                                               # it sits on the plate
    # half a watermelon, cut side up, and a slice standing in front of it
    lathe(m, [(0.14, 0.0), (0.28, 0.16), (0.255, 0.18)], 6, 0.0,
          cols=lambda b, k: ('#2c5e2c' if k % 2 else '#4e8e44') if b < 1 else '#e8e4c0', cap1='#d8484a',
          loc=(0.48, 0.14, zc), scl=(1.3, 1, 1))
    sl = [Vector(p) for p in ((0.3, -0.24, zc), (0.62, -0.24, zc), (0.46, -0.24, zc + 0.2))]
    a, b, c = [bm.verts.new(p) for p in sl]; a2, b2, c2 = [bm.verts.new(p + Vector((0, 0.06, 0))) for p in sl]
    ar, br = bm.verts.new(sl[0] + Vector((0.02, 0, 0.035))), bm.verts.new(sl[1] + Vector((-0.02, 0, 0.035)))
    face(m, [a, b, br, ar], '#3f7a3a', (0, -1, 0)); face(m, [ar, br, c], '#d8484a', (0, -1, 0))   # green rind, red flesh
    face(m, [a2, b2, c2], '#c83c40', (0, 1, 0))
    face(m, [a, b, b2, a2], '#3f7a3a', (0, 0, -1)); face(m, [b, c, c2, b2], '#d8484a', (1, 0, 1)); face(m, [c, a, a2, c2], '#d8484a', (-1, 0, 1))
    # a lemonade jug and two glasses
    lathe(m, [(0.12, 0.0), (0.14, 0.16), (0.09, 0.32)], 6, 0.0, cols=lambda b, k: '#e9dc8e' if b == 0 else '#dfe6d8',
          cap1='#f2e27a', loc=(0.0, 0.22, zc))
    rope(m, [(0.11, 0.22, zc + 0.28), (0.23, 0.22, zc + 0.19), (0.12, 0.22, zc + 0.05)], 0.022, sides=3, cols=('#dfe6d8',), cap=False)
    for gx, gy in ((-0.18, -0.2), (0.12, -0.05)):
        lathe(m, [(0.05, 0.0), (0.06, 0.15)], 5, 0.0, cols='#e6e2b0', cap1='#f2e27a', loc=(gx, gy, zc))
    done(m)

# ---------------- the painted barrel ----------------
def barrel():
    m = MK('july4_barrel', 441)
    A0 = pi / 8
    def col(b, k):
        if b in (0, 3): return IRON
        if b == 1: return RED if k % 2 == 0 else WHITE
        return BLUE
    rings = lathe(m, [(0.37, 0.0), (0.41, 0.09), (0.46, 0.46), (0.41, 0.84), (0.38, 0.92)], 8, A0, cols=col, cap0=WOOD_D, cap1=WOOD_L, var=0.04)
    # three white stars on the blue band, on the front staves (10 tris each)
    bm = m.bm
    for k in range(8):
        a = A0 + (k + 0.5) * 2 * pi / 8
        if math.sin(a) > -0.5: continue
        # on the flat stave face: the band runs from r 0.46 at z 0.46 to r 0.41 at z 0.84 (corner radii)
        z = 0.65; t = (z - 0.46) / 0.38; ap = (0.46 + (0.41 - 0.46) * t) * math.cos(pi / 8)
        dr = (0.41 - 0.46) * math.cos(pi / 8)
        n = Vector((math.cos(a) * 0.38, math.sin(a) * 0.38, -dr)).normalized()
        up = Vector((math.cos(a) * dr, math.sin(a) * dr, 0.38)).normalized()
        cc = Vector((ap * math.cos(a), ap * math.sin(a), z)) + n * 0.006
        flatstar(m, cc, n, up, 0.085, 0.036)
    # a small flag on a stick, stuck in the barrel at a jaunty angle
    base = Vector((0.12, 0.08, 0.72)); d = Vector((0.12, 0.0, 1.0)).normalized()
    rope(m, [base, base + d * 0.95], 0.018, sides=3, cols=(WOOD_D,), cap=False)
    tp = base + d * 0.92
    flag(m, (tp.x + 0.015, tp.y, tp.z), 0.56, 0.3, ncol=1, amp=0.04, droop=0.03, stars='none', th=0.008)
    done(m)

# ---------------- the street arch ----------------
def shield(m, cx, cz_bot, W, H, y_front, th=0.07, bulge=0.05):
    """the shield of the Union: a blue chief over 13 red and white pales, gilt edge. Closed, front faces -Y."""
    bm = m.bm; n = 13; hw = W / 2; zc = cz_bot + H * 0.7
    xs = [-hw + i * W / n for i in range(n + 1)]
    zb = lambda x: cz_bot + 0.45 * H * (abs(x) / hw) ** 0.62
    yf = lambda x: y_front - bulge * (1 - (x / hw) ** 2)
    top = [bm.verts.new((x, yf(x), cz_bot + H)) for x in xs]
    mid = [bm.verts.new((x, yf(x), zc)) for x in xs]
    bot = [bm.verts.new((x, yf(x), zb(x))) for x in xs]
    for i in range(n):
        face(m, [top[i], top[i + 1], mid[i + 1], mid[i]], BLUE, (0, -1, 0), 0.03)
        face(m, [mid[i], mid[i + 1], bot[i + 1], bot[i]], RED if i % 2 else WHITE, (0, -1, 0), 0.02)
    # back and gilt edge
    ring_f = top + bot[::-1]
    ring_b = [bm.verts.new((v.co.x, y_front + th, v.co.z)) for v in ring_f]
    face(m, ring_b[::-1], shade(BRASS, 0.8))
    N = len(ring_f)
    for i in range(N):
        j = (i + 1) % N
        f = bm.faces.new((ring_f[i], ring_f[j], ring_b[j], ring_b[i])); paint(m, [f], BRASS, 0.05)

def arch():
    m = MK('july4_arch', 451)
    X = 3.85
    for s in (-1, 1):
        m.box((0.56, 0.56, 0.38), loc=(s * X, 0, 0.19), col=STONE, var=0.06, jit=0.02)       # fieldstone footing
        m.box((0.44, 0.44, 4.4), loc=(s * X, 0, 0.38 + 2.2), col=PAINT, var=0.04)            # white post
        m.cyl(0.3, 0.3, r2=0.0, loc=(s * X, 0, 4.78), rot=(0, 0, pi / 4), col=WOOD_D, seg=4)  # cap
    # the crossbeam, wrapped in a band of blue, white and red bunting
    for z, c in ((4.66, BLUE), (4.52, WHITE), (4.38, RED)):
        m.box((8.2, 0.26, 0.14), loc=(0, 0, z), col=c, var=0.03)
    # the shield on top, centred over the road
    shield(m, 0.0, 4.15, 1.2, 1.35, -0.2)
    # two big swags from the posts to the shield, a rosette at each pin, streamers down the posts
    for s in (-1, 1):
        A = (s * 3.66, -0.2, 4.6); B = (s * 0.66, -0.2, 4.6)
        swag(m, A, B, (0, -1, 0), n=7, depth=(0.0, 0.18, 0.36, 0.54), sag=(0.05, 0.2, 0.33, 0.45), bulge=0.14)
        rosette(m, (s * X, -0.24, 4.5), 0.4, (0, -1, 0), N=8)
        rosette(m, (s * 0.68, -0.3, 4.58), 0.26, (0, -1, 0), N=6)
        G = []
        for i in range(4):
            z = 4.3 - i * 0.5; w = 0.02 * math.sin(i * 1.3)
            G.append([(s * X - 0.18 + j * 0.12, -0.2 - 0.03 * i - w, z) for j in range(4)])
        sheet(m, G, lambda i, j: (BLUE, WHITE, RED)[j], lambda p: Vector((0, -1, 0)))
    done(m)

# ---------------- the lantern post ----------------
def lantern_post():
    m = MK('july4_lantern_post', 461); g = MK('july4_lantern_post_glow', 462)
    m.box((0.34, 0.34, 0.24), loc=(0, 0, 0.12), col=STONE, var=0.06, jit=0.02)
    m.box((0.25, 0.25, 2.7), loc=(0, 0, 1.35), col=PAINT, var=0.04)
    m.box((0.85, 0.1, 0.1), loc=(0.42, 0, 2.55), col=WOOD_D)                                 # arm
    m.box((0.07, 0.07, 0.5), loc=(0.22, 0, 2.32), rot=(0, -0.8, 0), col=WOOD_D)              # brace
    LX = 0.74
    m.box((0.02, 0.02, 0.24), loc=(LX, 0, 2.38), col=IRON)                                   # cord
    # a red paper lantern (glow) between a black top and bottom rim
    lathe(g, [(0.1, 1.82), (0.2, 1.9), (0.24, 2.02), (0.2, 2.14), (0.1, 2.22)], 6, 0.0,
          cols=lambda b, k: '#f2603e' if k % 2 else '#e04a32', cap0='#d8442e', cap1='#d8442e', loc=(LX, 0, 0))
    lathe(m, [(0.11, 2.21), (0.11, 2.27)], 6, 0.0, cols=IRON, loc=(LX, 0, 0))
    lathe(m, [(0.11, 1.77), (0.11, 1.83)], 6, 0.0, cols=IRON, loc=(LX, 0, 0))
    m.box((0.02, 0.02, 0.12), loc=(LX, 0, 1.71), col=RED_D)                                  # tassel
    # a bunting rosette on the post with two ribbon tails
    rosette(m, (0, -0.1, 2.2), 0.24, (0, -1, 0), N=8)
    for sx, c in ((-0.05, BLUE), (0.05, RED)):
        G = [[(sx - 0.035 + 0.07 * j, -0.11 - 0.015 * i, 2.08 - 0.22 * i) for j in range(2)] for i in range(3)]
        sheet(m, G, lambda i, j, c=c: c, lambda p: Vector((0, -1, 0)), th=0.008)
    done(m); done(g, True)

bandstand(); flagpole(); fireworks(); picnic(); barrel(); arch(); lantern_post()

# ---------------- stats, budgets and the manifest ----------------
BUDGET = {'july4_bandstand': 2880, 'july4_flagpole': 640, 'july4_fireworks': 480, 'july4_picnic': 640,
          'july4_barrel': 320, 'july4_arch': 1440, 'july4_lantern_post': 400}
PLACE = {  # kind, n per capital, n per small town (matches holidays/july4/pack.js)
    'july4_bandstand': ('centerpiece', 1, 0), 'july4_flagpole': ('street', 3, 1), 'july4_fireworks': ('scatter', 3, 0),
    'july4_picnic': ('scatter', 3, 1), 'july4_barrel': ('porch', 5, 2), 'july4_arch': ('arch', 2, 0),
    'july4_lantern_post': ('street', 6, 2)}
man = []; total = 0; ok = True
print('%-26s %6s %6s %6s' % ('asset', 'tris', 'glow', 'budget'))
for name in BUDGET:
    ob = ASSETS[name]; gl = ASSETS.get(name + '_glow')
    t = tris(ob) + (tris(gl) if gl else 0); total += t
    vs = [v.co for v in ob.data.vertices] + ([v.co for v in gl.data.vertices] if gl else [])
    r = max(math.hypot(v.x, v.y) for v in vs); h = max(v.z for v in vs); zmin = min(v.z for v in vs)
    kind, n, nt = PLACE[name]
    man.append({'name': name, 'kind': kind, 'r': round(r, 2), 'h': round(h, 2), 'tris': t, 'glow': bool(gl), 'n': n, 'nTown': nt})
    flag_ = '' if t <= BUDGET[name] else '  OVER BUDGET'
    if t > BUDGET[name]: ok = False
    print('%-26s %6d %6s %6d  r=%.2f h=%.2f zmin=%.3f%s' % (name, t, tris(gl) if gl else '-', BUDGET[name], r, h, zmin, flag_))
    ob['yaw'] = -35.0; ob['pitch'] = 24.0
print('PACK TOTAL', total, '(budget 14400)', 'OK' if ok and total <= 14400 else 'OVER')
json.dump(man, open(os.path.join(HERE, 'july4_decor.json'), 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'july4_decor.blend'))
kw = dict(filepath=os.path.join(OUT, 'july4_decor.glb'), export_format='GLB', use_selection=False, export_apply=True, export_normals=False, export_texcoords=False, export_yup=True)
try:
    bpy.ops.export_scene.gltf(**kw, export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False)
except TypeError:
    bpy.ops.export_scene.gltf(**kw)
print('wrote', OUT)
