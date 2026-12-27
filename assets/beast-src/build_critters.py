# The rest of Sundown Reach's creatures, built in headless Blender: arthropods (spider, tick, crab, crawfish, scorpion),
# birds (vulture, crow, pelican, the Jersey Devil) and long bodies (lake serpent, alligator gar, catfish). Each body plan
# has its own skeleton; every creature gets the same six clip names the game's beast player drives (idle, walk, run,
# attack, death, call), three levels of detail, painted vertex-colour coats and a tint mask for regional colours.
# Usage: python3 -c "import sys;sys.argv=['b','--',OUT,'spider'];exec(open('build_critters.py').read())"
import bpy, bmesh, math, random, sys, os, json
from mathutils import Vector, Matrix, Quaternion

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['/tmp/critters', 'spider']
OUT, NAME = ARGS[0], ARGS[1]
os.makedirs(OUT, exist_ok=True)
rng = random.Random(11)
def C(h): return (((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255)

# ---------------- the sheet ----------------
SPECS = {
    # arthropods: legs, body radii, abdomen kind, claws, tail
    'spider': dict(plan='arthro', size=1.0, body=(0.22, 0.2, 0.17), abd='bulb', abdr=(0.30, 0.34, 0.27), knee=0.36, reach=1.0, claws=0, tail=None,
                   pal=dict(body=C(0x2a2420), abd=C(0x3a302a), mark=C(0x8a2a1a), leg=C(0x221c18), joint=C(0x4a3a2e), eye=C(0xff3020), fang=C(0x1a1410)),
                   pattern=['hourglass', 'bands'], ref=0x3a3330, stride=0.9),
    'tick': dict(plan='arthro', size=0.8, body=(0.14, 0.12, 0.1), abd='flat', abdr=(0.36, 0.42, 0.18), knee=0.14, reach=0.45, claws=0, tail=None,
                 pal=dict(body=C(0x3a1a12), abd=C(0x5a2a1a), mark=C(0x8a6a4a), leg=C(0x2a140e), joint=C(0x4a2a1a), eye=C(0x1a0a08), fang=C(0x2a140e)),
                 pattern=['shield'], ref=0x5a2a1a, stride=0.6),
    'crab': dict(plan='arthro', size=0.9, body=(0.42, 0.3, 0.13), abd='tuck', abdr=(0.2, 0.15, 0.06), knee=0.2, reach=0.6, claws=1, tail=None,
                 pal=dict(body=C(0x8a3a2a), abd=C(0xc8a080), mark=C(0x6a2a1a), leg=C(0x9a4a30), joint=C(0xd0a070), eye=C(0x101010), fang=C(0x5a2a1a), claw=C(0xa84a30), tip=C(0x2a1a14)),
                 pattern=['speckle'], ref=0x8a3a2a, stride=0.6),
    'crawfish': dict(plan='arthro', size=0.9, body=(0.17, 0.3, 0.14), abd='tail', abdr=(0.15, 0.6, 0.11), knee=0.14, reach=0.52, claws=1, tail='fan',
                     pal=dict(body=C(0x9a2a1a), abd=C(0xa8321e), mark=C(0x6a1a10), leg=C(0xa83a24), joint=C(0xd88060), eye=C(0x101010), fang=C(0x6a1a10), claw=C(0xa02a1a), tip=C(0xe8c0a0)),
                     pattern=['bands'], ref=0x9a2a1a, stride=0.55),
    'scorpion': dict(plan='arthro', size=1.0, body=(0.18, 0.3, 0.12), abd='tail', abdr=(0.13, 0.55, 0.1), knee=0.2, reach=0.62, claws=1, tail='sting',
                     pal=dict(body=C(0xb08a50), abd=C(0xa07a44), mark=C(0x5a4020), leg=C(0xc09a60), joint=C(0x8a6a3a), eye=C(0x101010), fang=C(0x5a4020), claw=C(0xb08a50), tip=C(0x2a1a10)),
                     pattern=['bands'], ref=0xb08a50, stride=0.75),
    # birds
    'vulture': dict(plan='bird', size=1.0, wing=1.3, neck=0.9, beak=0.9, head='bare', tailk=1.0, legs=0.7,
                    pal=dict(body=C(0x2a221e), wing=C(0x342a24), under=C(0x9a948a), head=C(0xb8483a), beak=C(0xe0d8c0), leg=C(0xc8b8a0), eye=C(0x3a1a10), ruff=C(0x4a4038)),
                    pattern=['ruff', 'paleflight'], ref=0x3c2e2a, stride=1.0),
    'crow': dict(plan='bird', size=0.7, wing=1.05, neck=0.6, beak=1.0, head='feather', tailk=0.9, legs=0.6,
                 pal=dict(body=C(0x121216), wing=C(0x16161c), under=C(0x1a1a22), head=C(0x141418), beak=C(0x101012), leg=C(0x1a1a1a), eye=C(0x3a2a10), ruff=C(0x141418)),
                 pattern=[], ref=0x1a1a1e, stride=1.0),
    'pelican': dict(plan='bird', size=1.2, wing=1.4, neck=1.1, beak=2.6, head='feather', tailk=0.6, legs=0.55,
                    pal=dict(body=C(0xe8e4da), wing=C(0xe0dcd0), under=C(0x2a2622), head=C(0xf0ecd8), beak=C(0xe8b840), leg=C(0x6a6a6a), eye=C(0xd8d040), ruff=C(0xe8d8a0), pouch=C(0xd08a50)),
                    pattern=['blacktips', 'pouch'], ref=0xe8e4da, stride=1.0),
    'devil': dict(plan='bird', size=1.0, wing=1.2, neck=1.2, beak=0.5, head='devil', tailk=1.6, legs=0.9,
                  pal=dict(body=C(0x3a1812), wing=C(0x2a100c), under=C(0x5a2a1a), head=C(0x3a1812), beak=C(0x1a0a08), leg=C(0x2a1410), eye=C(0xff4020), ruff=C(0x2a100c), horn=C(0xd8c8a8)),
                  pattern=['membrane'], ref=0x3a1410, stride=1.0),
    # long bodies
    'serpent': dict(plan='serpent', size=1.0, length=6.2, r=0.36, headk='horse', fins='ridge', rise=1.1,
                    pal=dict(back=C(0x3a4a48), side=C(0x5a6a66), belly=C(0xc8c4a8), head=C(0x3a4a48), mouth=C(0x8a3a30), eye=C(0xf0e060), fin=C(0x2a3a3a), teeth=C(0xf0ece0)),
                    pattern=['saddles'], ref=0x5a6a6a, stride=1.2),
    'gar': dict(plan='serpent', size=1.0, length=2.6, r=0.17, headk='gar', fins='fish', rise=0.0,
                pal=dict(back=C(0x4a5040), side=C(0x7a7a60), belly=C(0xd0ccb0), head=C(0x4a5040), mouth=C(0x8a6a5a), eye=C(0xd0b040), fin=C(0x6a5a40), teeth=C(0xe8e4d8)),
                pattern=['spots'], ref=0x6a7060, stride=0.9),
    'catfish': dict(plan='serpent', size=1.0, length=2.4, r=0.24, headk='catfish', fins='fish', rise=0.0,
                    pal=dict(back=C(0x3a3a34), side=C(0x5a5a50), belly=C(0xd8d4c8), head=C(0x3a3a34), mouth=C(0x9a8a7a), eye=C(0xc0a040), fin=C(0x2a2a26), teeth=C(0xd8d0c0)),
                    pattern=[], ref=0x4a4a40, stride=0.9),
    # ---------------- 0.55: the weird west's own creatures ----------------
    # A cave bat grown to a hound's size, the kind the old people said nested under graveyards.
    'gravebat': dict(plan='bird', size=0.8, wing=1.25, neck=0.3, beak=0.3, head='bat', tailk=0.35, legs=0.4,
                     pal=dict(body=C(0x2a201c), wing=C(0x1e1614), under=C(0x3a2e28), head=C(0x2e2420), beak=C(0x1a1210), leg=C(0x1a1210), eye=C(0xe03018), ruff=C(0x2a201c), fang=C(0xe8e0d0), ear=C(0x4a3028)),
                     pattern=['membrane'], ref=0x2a201c, stride=1.0),
    # The snallygaster of the Pennsylvania Dutch (schneller Geist): a reptile-winged hunter with a steel beak, teeth and tentacles.
    'snallygaster': dict(plan='bird', size=1.5, wing=1.5, neck=1.1, beak=1.9, head='snally', tailk=1.5, legs=0.85,
                         pal=dict(body=C(0x2e3428), wing=C(0x262a20), under=C(0x6a6a50), head=C(0x343a2c), beak=C(0x8a9098), leg=C(0x3a3a2e), eye=C(0xe8c020), ruff=C(0x2e3428),
                                  horn=C(0x8a9098), teeth=C(0xe8e4d8), tent=C(0x5a3a40)),
                         pattern=['membrane'], ref=0x2e3428, stride=1.0),
    # La lechuza of the border country: a barn owl too big and too pale, with a face that looks almost like a woman's.
    'lechuza': dict(plan='bird', size=0.95, wing=1.2, neck=0.3, beak=0.35, head='owl', tailk=0.7, legs=0.55,
                    pal=dict(body=C(0xb08a58), wing=C(0xa07e50), under=C(0xece2cc), head=C(0xb08a58), beak=C(0xd8c8a8), leg=C(0xe0d8c8), eye=C(0x100808), ruff=C(0xd8c8b0), face=C(0xf4ecdc)),
                    pattern=['paleflight'], ref=0xb08a58, stride=1.0),
    # The hoop snake of the tall tales: bites its own tail and rolls after you like a wagon hoop, a stinger in its tail.
    'hoopsnake': dict(plan='serpent', size=1.0, length=2.8, r=0.11, headk='snake', fins='none', rise=0.0, ground=1, sting=1,
                      pal=dict(back=C(0x2a2018), side=C(0x6a3a20), belly=C(0xd8c090), head=C(0x2a2018), mouth=C(0x8a2a2a), eye=C(0xd8a020), fin=C(0xc8a040), teeth=C(0xe8e0d0), horn=C(0x1a1410)),
                      pattern=['bands'], ref=0x6a3a20, stride=1.0, hoop=1),
    # The Dust Maw: a burrowing worm as long as a freight car, a ring of hooked teeth for a mouth, that the Reach's prospectors swore to.
    'dustmaw': dict(plan='serpent', size=1.0, length=8.5, r=0.62, headk='maw', fins='spikes', rise=2.4,
                    pal=dict(back=C(0x8a7458), side=C(0xa88a6a), belly=C(0xc8a890), head=C(0x9a7e60), mouth=C(0x3a1414), eye=C(0x101010), fin=C(0x5a4a3a), teeth=C(0xe0d4b8)),
                    pattern=['rings'], ref=0xa88a6a, stride=1.4),
    # ---------------- 0.57: the rest of the families ----------------
    # a bald eagle, the bird of prey
    'eagle': dict(plan='bird', size=1.0, wing=1.35, neck=0.55, beak=0.75, head='raptor', tailk=0.9, legs=0.65,
                  pal=dict(body=C(0x3a2a1c), wing=C(0x32241a), under=C(0x4a3a2a), head=C(0xf4f0e8), beak=C(0xe8b830), leg=C(0xe8c040), eye=C(0xe8d040), ruff=C(0xf4f0e8)),
                  pattern=['whitetail'], ref=0x3a2a1c, stride=1.0),
    # a great blue heron, the wader: it walks the shallows instead of flying overhead
    'heron': dict(plan='bird', size=1.0, wing=1.3, neck=2.1, beak=1.7, head='feather', tailk=0.6, legs=2.2, wade=1,
                  pal=dict(body=C(0x6a7a8a), wing=C(0x5a6a7a), under=C(0x8a96a2), head=C(0xe8e8e8), beak=C(0xd8b040), leg=C(0x4a4a40), eye=C(0xe8d040), ruff=C(0x9aa6b2)),
                  pattern=[], ref=0x6a7a8a, stride=1.0),
    # a western diamondback rattlesnake, with its rattle
    'rattlesnake': dict(plan='serpent', size=1.0, length=2.4, r=0.1, headk='snake', fins='none', rise=0.0, ground=1, rattle=1,
                        pal=dict(back=C(0x8a7a5a), side=C(0x9a8a68), belly=C(0xe0d8c0), head=C(0x7a6a4a), mouth=C(0xc06a6a), eye=C(0x2a2018), fin=C(0x4a3a28), teeth=C(0xf0e8d8), horn=C(0xc8b890)),
                        pattern=['diamonds'], ref=0x9a8a68, stride=0.9),
    # a cottonmouth, the water moccasin: heavy, dark, no rattle, a white mouth
    'cottonmouth': dict(plan='serpent', size=1.0, length=2.3, r=0.12, headk='snake', fins='none', rise=0.0, ground=1,
                        pal=dict(back=C(0x2a2a22), side=C(0x3a3a2e), belly=C(0x8a826a), head=C(0x2a2a22), mouth=C(0xf0ece0), eye=C(0x2a2018), fin=C(0x1a1a14), teeth=C(0xf0e8d8)),
                        pattern=['bands'], ref=0x3a3a2e, stride=0.9),
    # a horned beetle grown to a dog's size, the kind that boils out of the deep places
    'beetle': dict(plan='arthro', size=1.0, body=(0.26, 0.2, 0.14), abd='bulb', abdr=(0.36, 0.44, 0.22), knee=0.1, reach=0.55, lift=0.1, legr=0.06, claws=0, tail=None, pairs=3, horn=1,
                   pal=dict(body=C(0x1e2a22), abd=C(0x24362a), mark=C(0x0e1410), leg=C(0x141a16), joint=C(0x2a3a2e), eye=C(0xd0e040), fang=C(0x1a201c), horn=C(0x2a3a2e)),
                   pattern=['seam'], ref=0x24362a, stride=0.7),
}
for _n, _h in dict(tick=0xd8c020, crab=0xffb020, crawfish=0xffa018, scorpion=0x40ff50, vulture=0xf09018, crow=0xffa010, rattlesnake=0xe8b820, cottonmouth=0xd87818, gravebat=0xff3018, catfish=0xe0b030).items(): SPECS[_n]['pal']['eye'] = C(_h)
SP = SPECS[NAME]; PLAN = SP['plan']; SIZE = SP['size']; PAL = SP['pal']; PATTERN = SP.get('pattern', [])

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene; scene.render.fps = 24

# ---------------- mesh helpers ----------------
# Every primitive is a closed shell (so normals come out right), painted per vertex: each vertex remembers its material
# and how far along its piece it sits; the colour is worked out afterwards from those, its normal and baked occlusion.
class Part:
    def __init__(s): s.v, s.w, s.m, s.u, s.f, s.fm = [], [], [], [], [], []; s.body = set()   # body: verts never thinned
    def add(s, p, w, m, u=0.0):
        s.v.append(Vector(p)); s.w.append(w); s.m.append(m); s.u.append(u); return len(s.v) - 1
    def face(s, idx, mat=None): s.f.append(idx); s.fm.append(mat)
V = Vector
def blend(*pairs):
    d = {}
    for b, w in pairs: d[b] = d.get(b, 0) + w
    return d
def wmix(a, b, t):
    d = {}
    for k, v in a.items(): d[k] = d.get(k, 0) + v * (1 - t)
    for k, v in b.items(): d[k] = d.get(k, 0) + v * t
    return d
def frame_of(axis, up=V((0, 0, 1))):
    axis = V(axis).normalized(); side = axis.cross(up)
    if side.length < 1e-3: side = axis.cross(V((0, -1, 0)) if abs(axis.y) < 0.9 else V((1, 0, 0)))
    side.normalize(); return side, side.cross(axis).normalized()

def spine(P, st, n, mat, up=V((0, 0, 1)), phase=0.0, fm=None, ends=(True, True), tips=(None, None), alt=0.0):
    """A closed loft along stations (centre, half-width, half-height up, half-height down, weight[, material]).
    fm(i, k) may repaint one face; tips pull the end caps out to a point; alt turns every other ring half a side."""
    rings = []; N = len(st)
    for i, s in enumerate(st):
        c, rx, rt, rb, w = s[:5]; m = s[5] if len(s) > 5 else mat; c = V(c)
        d = V(st[min(i + 1, N - 1)][0]) - V(st[max(i - 1, 0)][0])
        if d.length < 1e-6: d = V((0, -1, 0))
        side, top = frame_of(d, up)
        ids = []
        for k in range(n):
            a = 2 * math.pi * k / n + phase + (i % 2) * alt * math.pi / n
            sn = math.sin(a); ids.append(P.add(c + side * (rx * math.cos(a)) + top * ((rt if sn >= 0 else rb) * sn), w, m, i / max(1, N - 1)))
        rings.append(ids)
    for i in range(N - 1):
        a, b = rings[i], rings[i + 1]
        for k in range(n):
            k2 = (k + 1) % n; P.face([a[k], b[k], b[k2], a[k2]], fm(i, k) if fm else None)
    for e, idx in ((0, 0), (1, N - 1)):
        s = st[idx]; m = s[5] if len(s) > 5 else mat
        if not ends[e]: continue
        ci = P.add(tips[e] if tips[e] is not None else V(s[0]), s[4], m, float(e)); r = rings[idx]
        for k in range(n):
            k2 = (k + 1) % n
            P.face([ci, r[k], r[k2]] if e == 0 else [ci, r[k2], r[k]], fm(-1 if e == 0 else N - 1, k) if fm else None)
    return rings

def tube(P, pts, rads, n, w, mat, tip=True, up=V((0, 0, 1)), flat=1.0, fm=None):
    """A round limb through pts; with tip=True it ends in a point at the last one."""
    ws = w if isinstance(w, list) else [w] * len(pts)
    N = len(pts) - (1 if tip else 0)
    st = [(pts[i], rads[i], rads[i] * flat, rads[i] * flat, ws[i]) for i in range(N)]
    return spine(P, st, n, mat, up=up, tips=(None, V(pts[-1]) if tip else None), fm=fm)

def spike(P, base, tip, r, w, mat, n=3):
    base, tip = V(base), V(tip); side, top = frame_of(tip - base)
    ids = [P.add(base + side * (r * math.cos(2 * math.pi * k / n)) + top * (r * math.sin(2 * math.pi * k / n)), w, mat, 0.0) for k in range(n)]
    ti = P.add(tip, w, mat, 1.0)
    for k in range(n): P.face([ids[k], ti, ids[(k + 1) % n]])
    for k in range(1, n - 1): P.face([ids[0], ids[k], ids[k + 1]])

def ball(P, c, rx, ry, rz, nu, nv, w, mat, fm=None):
    """An ellipsoid, rings running nose (-y) to tail (+y)."""
    c = V(c); st = []
    for i in range(1, nv):
        a = math.pi * i / nv; s = math.sin(a)
        st.append((c + V((0, -ry * math.cos(a), 0)), rx * s, rz * s, rz * s, w))
    spine(P, st, nu, mat, tips=(c + V((0, -ry, 0)), c + V((0, ry, 0))), fm=fm)

def blade(P, root, tip, wid, nrm, w, mat, lift=0.25, mid=0.42, w2=None):
    """A feather, scale, leaf-ear or fin: four triangles, closed."""
    root, tip, nrm = V(root), V(tip), V(nrm).normalized(); d = tip - root
    side = d.cross(nrm)
    if side.length < 1e-6: side = d.cross(V((1, 0, 0)))
    side.normalize(); m = root + d * mid; h = nrm * (wid * lift)
    a = P.add(root + h, w, mat, 0.0); b = P.add(tip, w2 or w, mat, 1.0)
    l = P.add(m - side * wid * 0.5 - h * 0.5, w, mat, mid); r = P.add(m + side * wid * 0.5 - h * 0.5, w, mat, mid)
    P.face([a, l, b]); P.face([a, b, r]); P.face([a, r, l]); P.face([b, l, r])

def web(P, pts, ws, mat, thick=0.008, fm=None):
    """A thin closed membrane over an outline (wings, sails, frills, tail fans)."""
    pts = [V(p) for p in pts]; n = len(pts)
    if not isinstance(ws, list): ws = [ws] * n
    nr = V((0, 0, 0)); c = sum(pts, V((0, 0, 0))) / n
    for k in range(n): nr += (pts[k] - c).cross(pts[(k + 1) % n] - c)
    nr = nr.normalized() * thick
    cw = {}
    for w in ws:
        for b, v in w.items(): cw[b] = cw.get(b, 0) + v / n
    if mat == 'membrane': P.body |= set(range(len(P.v), len(P.v) + n + 2))
    ids = [P.add(p, ws[i], mat, 1.0) for i, p in enumerate(pts)]
    f = P.add(c + nr, cw, mat, 0.3); b = P.add(c - nr, cw, mat, 0.3)
    for k in range(n):
        k2 = (k + 1) % n; P.face([f, ids[k], ids[k2]], fm); P.face([b, ids[k2], ids[k]], fm)

def eye(P, c, r, look, w, lod, mat='eye', slit=False, nu=6, nv=4):
    """An eye with a pupil: both carry the eye marker the corrupted shader lights."""
    c, look = V(c), V(look).normalized()
    if lod:
        blade(P, c - V((0, 0, r)), c + V((0, 0, r)), r * 2.2, look, w, mat, lift=0.6, mid=0.5); return
    ball(P, c, r, r, r, nu, nv, w, mat)
    side, top = frame_of(look)
    pw, ph = (0.28, 0.85) if slit else (0.55, 0.55)
    f = c + look * (r * 1.02)
    blade(P, f - top * (r * ph), f + top * (r * ph), r * pw * 1.6, look, w, 'pupil', lift=0.55, mid=0.5)

def bez(a, b, c, t): return V(a) * (1 - t) * (1 - t) + V(b) * 2 * t * (1 - t) + V(c) * t * t

# ---------------- skeletons ----------------
BONES = []
def bone(name, parent, h, t): BONES.append((name, parent, tuple(h), tuple(t)))
bone('root', None, (0, 0, 0), (0, -0.3, 0))
LEGS = []
if PLAN == 'arthro':
    bx, by, bz = SP['body']; H = SP['knee'] * 0.9 + SP.get('lift', 0.22)   # lift: how high the body rides (0.57: the beetle sits low)
    if SP['abd'] == 'flat': H = 0.2
    CY = 0.0
    bone('body', 'root', (0, by * 0.6, H), (0, -by, H))
    bone('jaw', 'body', (0, -by * 0.9, H - bz * 0.3), (0, -by * 1.4, H - bz * 0.8))
    ay0 = by * 0.6
    if SP['abd'] in ('tail',):
        L = SP['abdr'][1]
        bone('abdomen', 'body', (0, ay0, H), (0, ay0 + L * 0.3, H - 0.02))
        sting = SP['tail'] == 'sting'
        pts = [Vector((0, ay0 + L * 0.3, H - 0.02))]
        for i in range(3):
            if sting: d = Vector((0, math.cos(0.5 + i * 0.75), math.sin(0.5 + i * 0.75))) * L * 0.3
            else: d = Vector((0, 1, -0.12)) * L * 0.28
            pts.append(pts[-1] + d)
        for i in range(3): bone('tail%d' % (i + 1), 'abdomen' if i == 0 else 'tail%d' % i, pts[i], pts[i + 1])
        TAILPTS = pts
    else:
        bone('abdomen', 'body', (0, ay0, H + 0.02), (0, ay0 + SP['abdr'][1] * 1.6, H + 0.06))
    npairs = SP.get('pairs', 4)
    for i in range(npairs):
        y = -by * 0.55 + i * by * (0.42 if npairs == 4 else 0.6)
        th = ([-0.75, -0.25, 0.25, 0.7] if npairs == 4 else [-0.6, 0.05, 0.7])[i]
        claw = SP['claws'] and i == 0
        for s, sx in (('L', 1), ('R', -1)):
            if claw:
                d = Vector((sx * 0.55, -0.85, 0)).normalized()
                base = Vector((sx * bx * 0.6, -by * 0.8, H - 0.02)); k = base + d * 0.22 * SP['reach'] + Vector((0, 0, 0.06))
                wr = k + Vector((sx * 0.02, -0.25 * SP['reach'], -0.04)); tp = wr + Vector((0, -0.16 * SP['reach'], -0.02))
            else:
                d = Vector((sx * math.cos(th), math.sin(th), 0))
                base = Vector((sx * bx * 0.75, y, H - 0.02)); k = base + d * 0.36 * SP['reach'] + Vector((0, 0, SP['knee'] * 0.8))
                wr = k + d * 0.34 * SP['reach'] + Vector((0, 0, -(k.z) * 0.62)); tp = Vector((wr.x + d.x * 0.14 * SP['reach'], wr.y + d.y * 0.14 * SP['reach'], 0.0))
            nm = 'leg%d%s' % (i, s)
            bone(nm + '.a', 'body', base, k); bone(nm + '.b', nm + '.a', k, wr); bone(nm + '.c', nm + '.b', wr, tp)
            LEGS.append((nm, sx, i, claw, (base, k, wr, tp)))
elif PLAN == 'bird':
    wk, nk, bk = SP['wing'], SP['neck'], SP['beak']; lg = SP['legs']
    BH = 0.55 * lg + 0.35
    bone('body', 'root', (0, 0.22, BH), (0, -0.2, BH + 0.05))
    n0 = Vector((0, -0.2, BH + 0.06)); n1 = n0 + Vector((0, -0.13, 0.17)) * nk
    bone('neck', 'body', n0, n1); h1 = n1 + Vector((0, -0.14, 0.0))
    bone('head', 'neck', n1, h1)
    bone('jaw', 'head', n1 + Vector((0, -0.08, -0.03)), n1 + Vector((0, -0.08 - 0.16 * bk, -0.05)))
    bone('tail1', 'body', (0, 0.22, BH), (0, 0.22 + 0.25 * SP['tailk'], BH - 0.04))
    if SP['head'] in ('devil', 'snally'):
        bone('tail2', 'tail1', (0, 0.22 + 0.25 * SP['tailk'], BH - 0.04), (0, 0.22 + 0.5 * SP['tailk'], BH - 0.12))
    for s, sx in (('L', 1), ('R', -1)):
        a = Vector((sx * 0.1, -0.08, BH + 0.06)); b = a + Vector((sx * 0.38 * wk, 0.04, 0.02)); c = b + Vector((sx * 0.38 * wk, 0.08, -0.01)); d = c + Vector((sx * 0.34 * wk, 0.14, -0.02))
        bone('upperarm.' + s, 'body', a, b); bone('forearm.' + s, 'upperarm.' + s, b, c); bone('fpaw.' + s, 'forearm.' + s, c, d)
        t0 = Vector((sx * 0.07, 0.1, BH - 0.08)); t1 = Vector((sx * 0.08, 0.06, BH - 0.08 - 0.3 * lg)); t2 = Vector((sx * 0.08, 0.1, 0.06)); t3 = Vector((sx * 0.08, 0.0, 0.0))
        bone('thigh.' + s, 'body', t0, t1); bone('shin.' + s, 'thigh.' + s, t1, t2); bone('foot.' + s, 'shin.' + s, t2, t3)
else:   # serpent / fish
    Ln, R0 = SP['length'], SP['r']; NSEG = 10
    rise = SP['rise']
    # centreline: the head end raised in a swan neck for serpents, level for fish
    cl = []
    for i in range(NSEG + 2):
        t = i / (NSEG + 1); y = -Ln * 0.35 + t * Ln
        z = R0 * 1.0 + (rise * max(0, 0.3 - t) / 0.3) ** 1.2 * 1.0 if rise else R0 + 0.15
        if not rise: z = R0 * 1.1 + 0.1
        if SP.get('ground'): z = R0 * 1.02
        cl.append(Vector((0, y, z)))
    if rise: cl[0] = cl[1] + Vector((0, -0.25 * Ln / NSEG, 0.15))
    bone('head', 'root', cl[1], cl[0])
    bone('jaw', 'head', cl[1] + Vector((0, -0.05, -R0 * 0.35)), cl[0] + Vector((0, -0.2, -R0 * 0.5)))
    prev = 'head'
    for i in range(1, NSEG + 1):
        nm = 'seg%d' % i; bone(nm, 'root' if i == 1 else prev, cl[i], cl[i + 1]); prev = nm
    CL = cl
BI = {b[0]: b for b in BONES}

S_ = Matrix.Diagonal(Vector((SIZE, SIZE, SIZE, 1.0)))
arm_data = bpy.data.armatures.new(NAME + 'Rig'); arm = bpy.data.objects.new(NAME + 'Rig', arm_data)
scene.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for name, parent, h, t in BONES:
    eb = arm_data.edit_bones.new(name); eb.head, eb.tail = S_ @ Vector(h), S_ @ Vector(t); eb.roll = 0
    if (eb.tail - eb.head).length < 1e-4: eb.tail = eb.head + Vector((0, -0.05, 0))
    if parent: eb.parent = arm_data.edit_bones[parent]; eb.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------- bodies ----------------
# ---------------- eight-legged and hard-shelled ----------------
def arthro_leg(P, nm, sx, i, pts, lod, r0):
    b, k, wr, tp = [V(p) for p in pts]; A, B, C_ = {nm + '.a': 1}, {nm + '.b': 1}, {nm + '.c': 1}
    AB, BC = blend((nm + '.a', 0.5), (nm + '.b', 0.5)), blend((nm + '.b', 0.5), (nm + '.c', 0.5))
    mA = b.lerp(k, 0.55); mB = k.lerp(wr, 0.5); mC = wr.lerp(tp, 0.45)
    if lod == 0:
        st = [(b, r0 * 0.9, A, 'leg'), (mA, r0 * 1.35, A, 'leg'), (k, r0 * 1.12, AB, 'joint'), (mB, r0 * 0.72, B, 'leg'), (wr, r0 * 0.9, BC, 'joint'), (mC, r0 * 0.52, C_, 'leg')]
    elif lod == 1: st = [(b, r0, A, 'leg'), (k, r0 * 1.15, AB, 'joint'), (wr, r0 * 0.8, BC, 'leg')]
    else: st = [(b, r0, A, 'leg'), (k, r0, AB, 'joint'), (wr, r0 * 0.7, BC, 'leg')]
    spine(P, [(c, r, r, r, w, m) for c, r, w, m in st], 4 if lod == 0 else 3, 'leg', tips=(None, tp), ends=(False, True))
    if lod == 0 and NAME != 'tick':   # spurs and bristles
        for base, out, L_, w in ((mA, V((sx * 0.3, 0.2, 1)), 1.0, A), (mB, V((sx * 1, 0, 0.45)), 0.8, B), (k, V((sx * 0.2, 0, 1)), 1.2, AB)):
            o = out.normalized(); spike(P, base + o * r0 * 0.4, base + o * (r0 * 1.0 + 0.055 * L_) + (tp - b).normalized() * 0.02, r0 * 0.34, w, 'barb')

def pincer(P, nm, sx, wr, tp, size, lod):
    d = (V(tp) - V(wr)).normalized(); w = {nm + '.c': 1.0}; side = d.cross(V((0, 0, 1))).normalized() * -1
    if side.x * sx < 0: side = -side
    wr = V(wr); r = 0.075 * size
    n = {0: 7, 1: 5, 2: 4}[lod]
    palm = [(wr, r * 0.55, r * 0.45, r * 0.4, w), (wr + d * 0.07 * size, r * 1.3, r * 0.95, r * 0.7, w), (wr + d * 0.15 * size, r * 1.15, r * 0.75, r * 0.55, w)]
    if lod == 2: palm = palm[::2]
    spine(P, palm, n, 'claw')
    end = wr + d * 0.14 * size
    for s_, L_, rr in ((1, 0.2, 0.55), (-1, 0.17, 0.42)):   # the fixed finger and the thumb, hooked toward each other
        a = end + side * (s_ * r * 0.7); m = a + d * L_ * 0.55 * size + side * (s_ * r * 0.55); t = a + d * L_ * size - side * (s_ * r * 0.55)
        tube(P, [a, m, t], [r * rr, r * rr * 0.68, 0], 4 if lod < 2 else 3, w, 'claw' if lod < 2 else 'tip')
        if lod < 2: spike(P, a.lerp(m, 0.85), m.lerp(t, 0.55) + d * 0.01, r * 0.2, w, 'tip')
        if lod == 0:
            for q in (0.35, 0.65):
                p = bez(a, m, t, q); spike(P, p, p - side * (s_ * r * 0.5) + d * 0.02, r * 0.13, w, 'tip')
    if lod == 0:
        for q in (0.4, 0.8):
            p = wr + d * 0.15 * size * q + side * (r * 1.1); spike(P, p, p + side * r * 0.8 + d * 0.02, r * 0.2, w, 'barb')

def dome_strip(P, centre, radii, stations, mat, w, lift=0.006):
    """A painted badge lying on top of an ellipsoid (the widow's hourglass): stations of (y fraction, half width)."""
    cx, cy, cz = centre; rx, ry, rz = radii; rows = []
    for fy, hw in stations:
        y = cy + fy * ry; row = []
        for fx in (-hw, 0, hw):
            q = max(0.05, 1 - fy * fy - fx * fx); row.append(V((cx + fx * rx, y, cz + rz * math.sqrt(q) + lift)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for j in (0, 1):
            pts = [a[j], a[j + 1], b[j + 1], b[j]]
            top = [P.add(p + V((0, 0, 0.012)), w, mat, 0.5) for p in pts]; bot = [P.add(p - V((0, 0, 0.012)), w, mat, 0.5) for p in pts]
            P.face(top); P.face(bot[::-1])
            for k in range(4): k2 = (k + 1) % 4; P.face([top[k], bot[k], bot[k2], top[k2]])

def build_arthro(lod):
    P = Part()
    bx, by, bz = SP['body']; H = BI['body'][2][2]; ax, ay, az = SP['abdr']; B = {'body': 1.0}; AB = {'abdomen': 1.0}
    ay0 = BI['abdomen'][2][1]
    n = {0: 12, 1: 8, 2: 6}[lod]
    # ---- the fore body: a domed, ridged carapace
    if NAME == 'crab':
        def rim(sc): return sc
        st = [(V((0, -by * 0.88, H)), bx * 0.55, bz * 0.6, bz * 0.45, B), (V((0, -by * 0.55, H)), bx * 0.92, bz * 1.05, bz * 0.6, B),
              (V((0, -by * 0.12, H)), bx * 1.08, bz * 1.25, bz * 0.65, B), (V((0, by * 0.28, H)), bx * 0.86, bz * 1.05, bz * 0.6, B), (V((0, by * 0.6, H)), bx * 0.45, bz * 0.6, bz * 0.45, B)]
        rings = spine(P, st, {0: 14, 1: 10, 2: 7}[lod], 'body')
        if lod < 2:   # a crown of spines round the shell's rim and knobs on its back
            for sx in (-1, 1):
                for y, x, L_ in ((-0.72, 0.72, 0.09), (-0.35, 1.0, 0.11), (0.05, 1.08, 0.13), (0.38, 0.8, 0.08)):
                    p = V((sx * bx * x * 0.95, y * by, H + 0.01)); spike(P, p, p + V((sx * L_, -0.03, 0.035)), 0.03, B, 'barb')
            for p, h_ in (((0, -by * 0.25, H + bz * 1.15), 0.07), ((-bx * 0.42, -by * 0.1, H + bz * 0.98), 0.05), ((bx * 0.42, -by * 0.1, H + bz * 0.98), 0.05), ((0, by * 0.2, H + bz * 0.98), 0.05)):
                spike(P, V(p) - V((0, 0, 0.03)), V(p) + V((0, 0.02, h_)), 0.04, B, 'barb', 4)
    else:
        flat = 0.8 if NAME in ('scorpion', 'tick') else 1.0
        st = [(V((0, -by * 1.04, H - bz * 0.1)), bx * 0.45, bz * 0.45 * flat, bz * 0.45, B), (V((0, -by * 0.72, H)), bx * 0.82, bz * 1.12 * flat, bz * 0.7, B),
              (V((0, -by * 0.3, H)), bx * 1.0, bz * 1.3 * flat, bz * 0.75, B), (V((0, by * 0.15, H)), bx * 0.94, bz * 1.0 * flat, bz * 0.75, B), (V((0, by * 0.62, H)), bx * 0.5, bz * 0.65 * flat, bz * 0.5, B)]
        if lod == 2: st = [st[0], st[2], st[4]]
        if NAME == 'crawfish': st.insert(0, (V((0, -by * 1.22, H - bz * 0.05)), bx * 0.2, bz * 0.2, bz * 0.2, B))
        spine(P, st, n, 'body')
    if NAME == 'crawfish':   # the saw-backed rostrum
        tube(P, [V((0, -by * 0.95, H + bz * 0.55)), V((0, -by * 1.35, H + bz * 0.5)), V((0, -by * 1.62, H + bz * 0.8))], [0.045, 0.022, 0], 4, B, 'barb')
        if lod == 0:
            for q in (-0.8, -0.55, -0.3, -0.05): spike(P, V((0, by * q, H + bz * 1.0)), V((0, by * (q - 0.1), H + bz * 1.55)), 0.025, B, 'barb')
    if NAME == 'spider' and lod < 2:
        for sx in (-1, 1):
            for y in (-0.45, -0.05, 0.3):
                p = V((sx * bx * 0.6, by * y, H + bz * 0.75)); spike(P, p, p + V((sx * 0.05, 0.045, 0.085)), 0.022, B, 'barb')
    # ---- the hind body
    if SP['abd'] in ('bulb', 'flat') and NAME != 'beetle':
        c = V((0, ay0 + ay * (0.95 if SP['abd'] == 'bulb' else 0.85), H + (az * 0.55 if SP['abd'] == 'bulb' else 0.02)))
        nv = {0: 11, 1: 8, 2: 5}[lod]; nu = {0: 14, 1: 10, 2: 7}[lod]; st = []
        for i in range(1, nv):
            a = math.pi * i / nv; s = math.sin(a); r = s
            if NAME == 'tick': r = s ** 0.7 * (1.06 if i % 2 else 0.93)
            st.append((c + V((0, -ay * math.cos(a), (0.035 * math.sin(a) if NAME == 'spider' else 0))), ax * r, az * r * (1.05 if NAME == 'spider' else 1.1), az * r * (1.0 if NAME == 'spider' else 0.75), AB))
        spine(P, st, nu, 'abd', tips=(c + V((0, -ay, 0)), c + V((0, ay * 1.04, 0))))
        if NAME == 'spider':
            top = (c.x, c.y, c.z + 0.035)
            dome_strip(P, top, (ax, ay, az * 1.05), [(-0.66, 0.3), (-0.4, 0.36), (-0.1, 0.06), (0.2, 0.34), (0.55, 0.4), (0.72, 0.1)], 'mark', AB, 0.004)
            if lod < 2:
                for k in range(9 if lod == 0 else 5):   # bristles
                    a = -1.25 + 2.5 * ((k * 0.381) % 1); fy = -0.2 + 1.0 * ((k * 0.618) % 1); q = math.sqrt(1 - fy * fy)
                    nr = V((math.sin(a) * q, fy, math.cos(a) * q)); p = c + V((nr.x * ax, nr.y * ay, nr.z * az + 0.02))
                    spike(P, p - nr * 0.02, p + nr * 0.11 + V((0, 0.06, 0)), 0.022, AB, 'barb')
                for sx in (-1, 0, 1): spike(P, c + V((sx * 0.04, ay * 0.93, -az * 0.3)), c + V((sx * 0.09, ay * 1.22, -az * 0.55)), 0.035, AB, 'joint', 4)
        if NAME == 'tick':
            if lod < 2:
                dome_strip(P, (c.x, c.y, c.z), (ax, ay, az * 1.1), [(-0.9, 0.2), (-0.7, 0.5), (-0.4, 0.46), (-0.1, 0.12)], 'mark', AB, 0.012)
                for sx in (-1, 1):   # swollen veins
                    tube(P, [c + V((sx * ax * 0.12, -ay * 0.05, az * 1.09)), c + V((sx * ax * 0.5, ay * 0.35, az * 0.93)), c + V((sx * ax * 0.55, ay * 0.72, az * 0.66))], [0.024, 0.02, 0], 3, AB, 'vein')
    elif NAME == 'beetle':   # two hard wing cases, ridged, with a seam down the back
        spine(P, [(V((0, ay0 - 0.02, H)), ax * 0.6, az * 0.4, bz * 0.6, AB), (V((0, ay0 + ay * 0.9, H)), ax * 0.86, az * 0.5, bz * 0.8, AB), (V((0, ay0 + ay * 1.75, H)), ax * 0.4, az * 0.3, bz * 0.4, AB)], n, 'belly')
        for sx in (-1, 1):
            st = []; prof = [(0.02, 0.62, 0.62), (0.3, 0.98, 1.0), (0.85, 1.03, 1.18), (1.4, 0.86, 1.0), (1.82, 0.45, 0.55)]
            if lod == 2: prof = [prof[0], prof[2], prof[4]]
            m_ = {0: 6, 1: 4, 2: 3}[lod]; rings = []
            for i, (fy, wx, hz) in enumerate(prof):
                y = ay0 + ay * fy - 0.03; ring = []
                for k in range(m_ + 1):
                    a = math.pi * 0.5 * k / m_; ridge = 1.0 + (0.07 if (k % 2 == 1 and lod == 0) else 0)
                    ring.append(P.add((sx * (0.012 + ax * wx * math.sin(a) * ridge), y, H + az * hz * math.cos(a) * ridge), AB, 'elytra', i / (len(prof) - 1)))
                ring.append(P.add((sx * 0.012, y, H - 0.01), AB, 'belly', i / (len(prof) - 1)))
                rings.append(ring)
            L_ = len(rings[0])
            for a, b in zip(rings, rings[1:]):
                for k in range(L_): k2 = (k + 1) % L_; P.face([a[k], b[k], b[k2], a[k2]] if sx > 0 else [a[k], a[k2], b[k2], b[k]])
            P.face(rings[0] if sx > 0 else rings[0][::-1]); P.face(rings[-1][::-1] if sx > 0 else rings[-1])
    elif SP['abd'] == 'tuck':   # the crab's apron folded under the shell
        spine(P, [(V((0, ay0 - ay * 0.9, H - bz * 0.55)), ax * 0.4, az * 0.5, az * 0.7, AB), (V((0, ay0, H - bz * 0.6)), ax, az, az * 1.3, AB), (V((0, ay0 + ay * 0.85, H - bz * 0.35)), ax * 0.5, az * 0.6, az * 0.6, AB)], max(5, n - 4), 'belly')
    else:   # a plated tail: crawfish fan, scorpion sting
        pts = TAILPTS; segs = ['abdomen', 'tail1', 'tail2', 'tail3']
        start = V((0, ay0 - 0.02, H)); allp = [start] + [V(p) for p in pts]
        m = {0: 10, 1: 7, 2: 5}[lod]
        sting = SP['tail'] == 'sting'
        for i in range(len(allp) - 1):   # one swollen plate to a segment, each lapping the next
            a, b = allp[i], allp[i + 1]; d = b - a; r = ax * (1.02 - 0.5 * i / (len(allp) - 1)) * (0.92 if sting else 1.0)
            w = {segs[max(0, min(3, i))]: 1.0}; wa = {segs[max(0, min(3, i - 1))]: 1.0}
            flat = 0.85 if sting else 0.75
            st = [(a - d * 0.06, r * 0.62, r * flat * 0.62, r * flat * 0.5, wa), (a + d * 0.42, r * 1.0, r * flat * 1.1, r * flat * 0.7, w), (a + d * 0.92, r * 0.94, r * flat * 0.88, r * flat * 0.6, w)]
            if lod == 2: st = [st[0], st[2]]
            spine(P, st, m, 'abd')
            if lod == 0:
                top = a + d * 0.55; up = frame_of(d)[1]
                if up.z < 0: up = -up
                spike(P, top + up * r * flat * 0.9, top + up * (r * flat * 0.9 + 0.07) + d.normalized() * 0.05, r * 0.2, w, 'barb')
                if not sting:
                    for sx in (-1, 1):
                        p = a + d * 0.6 + V((sx * r * 0.9, 0, -0.01)); spike(P, p, p + V((sx * 0.07, 0.06, -0.03)), 0.028, w, 'barb')
        end = allp[-1]; dirv = (allp[-1] - allp[-2]).normalized()
        if SP['tail'] == 'fan':
            fan = (-2, -1, 0, 1, 2) if lod < 2 else (-1, 0, 1)
            for k in fan:
                tip = end + dirv * (0.2 - 0.02 * abs(k)) + V((k * 0.09, 0, -0.01))
                blade(P, end + V((k * 0.02, -0.03, 0)), tip, 0.11, (0, 0, 1), {'tail3': 1.0}, 'tipfan', lift=0.12, mid=0.7)
        else:
            T3 = {'tail3': 1.0}; up = frame_of(dirv)[1]
            if up.z < 0: up = -up
            bulb = end + dirv * 0.06
            spine(P, [(bulb - dirv * 0.06, 0.035, 0.035, 0.035, T3), (bulb, 0.085, 0.08, 0.08, T3), (bulb + dirv * 0.06, 0.045, 0.045, 0.045, T3)], {0: 9, 1: 6, 2: 4}[lod], 'venom')
            h0 = bulb + dirv * 0.06
            tube(P, [h0, h0 + V((0, -0.09, 0.015)), h0 + V((0, -0.17, -0.09))], [0.035, 0.022, 0], 5 if lod < 2 else 3, T3, 'tip')
            if lod == 0: spike(P, h0 + V((0, -0.05, 0.01)), h0 + V((0, -0.08, 0.07)), 0.013, T3, 'tip')
    # ---- eyes
    J = {'jaw': 1.0}
    if NAME == 'spider':
        for sx in (-1, 1):
            eye(P, (sx * 0.052, -by * 0.99, H + bz * 0.66), 0.036, (sx * 0.2, -1, 0.3), B, lod, nu=7, nv=4)
            if lod < 2:
                for ex, ez, r in ((0.11, 0.62, 0.022), (0.037, 1.0, 0.017), (0.105, 0.94, 0.015)):
                    ball(P, (sx * ex, -by * (0.93 if ex > 0.05 else 0.86), H + bz * ez), r, r, r, 5, 3, B, 'eye')
    else:
        ex, ez, r = {'tick': (0.055, 0.8, 0.022), 'beetle': (0.13, 0.55, 0.04), 'scorpion': (0.06, 1.0, 0.028), 'crab': (0.11, 1.0, 0.045), 'crawfish': (0.085, 0.75, 0.038)}[NAME]
        for sx in (-1, 1):
            if NAME in ('crab', 'crawfish'):   # eyes on stalks
                base = V((sx * ex * 0.8, -by * 0.84, H + bz * 0.5)); c = base + V((sx * 0.05, -0.08, 0.13 if NAME == 'crab' else 0.07))
                tube(P, [base, c], [0.022, 0.018], 4, B, 'joint', tip=False)
            else: c = V((sx * ex, -by * (0.93 if NAME != 'beetle' else 0.92), H + bz * ez))
            eye(P, c, r, (sx * 0.45, -1, 0.25), B, lod)
            if lod == 0 and NAME in ('beetle', 'scorpion', 'tick'):
                blade(P, c + V((-sx * r * 1.5, -r * 0.3, r * 0.5)), c + V((sx * r * 1.8, r * 0.4, r * 1.5)), r * 1.3, (0, -0.5, 1), B, 'brow', lift=0.5)
            if lod == 0 and NAME == 'scorpion':
                for k in (1, 2): ball(P, (sx * (ex + 0.055 + 0.015 * k), -by * (0.95 - 0.14 * k), H + bz * 0.8), 0.013, 0.013, 0.013, 4, 3, B, 'eye')
    # ---- mouthparts and fangs
    for sx in (-1, 1):
        base = V((sx * 0.05, -by * 0.98, H - bz * 0.15))
        if NAME == 'spider':
            mid = base + V((sx * 0.014, -0.075, -0.035))
            spine(P, [(base, 0.042, 0.045, 0.045, J), (mid, 0.052, 0.055, 0.055, J), (mid + V((0, -0.022, -0.065)), 0.026, 0.026, 0.026, J)], {0: 6, 1: 4, 2: 3}[lod], 'jawm')
            f0 = mid + V((0, -0.022, -0.055))
            tube(P, [f0, f0 + V((sx * 0.02, -0.03, -0.085)), f0 + V((-sx * 0.03, 0.005, -0.145))], [0.024, 0.014, 0], 4 if lod < 2 else 3, J, 'fang')
            if lod < 2:   # palps
                p0 = V((sx * bx * 0.6, -by * 0.88, H - bz * 0.1))
                tube(P, [p0, p0 + V((sx * 0.09, -0.11, 0.04)), p0 + V((sx * 0.08, -0.18, -0.11))], [0.032, 0.03, 0.012], 4, B, 'leg', tip=False)
        elif NAME == 'beetle':   # pincer mandibles and feelers
            tube(P, [base, base + V((sx * 0.11, -0.11, -0.02)), base + V((sx * 0.01, -0.2, -0.03))], [0.038, 0.024, 0], 5 if lod < 2 else 3, J, 'fang')
            if lod == 0:
                spike(P, base + V((sx * 0.085, -0.1, -0.015)), base + V((sx * 0.02, -0.12, -0.02)), 0.014, J, 'fang')
                p0 = V((sx * 0.07, -by * 0.98, H + bz * 0.55))
                tube(P, [p0, p0 + V((sx * 0.13, -0.1, 0.14)), p0 + V((sx * 0.21, -0.17, 0.1))], [0.011, 0.009, 0.022], 3, B, 'feeler', tip=False)
        elif NAME == 'tick':
            tube(P, [base + V((-sx * 0.025, 0, 0)), base + V((-sx * 0.022, -0.09, -0.04)), base + V((-sx * 0.022, -0.15, -0.085))], [0.024, 0.018, 0], 4 if lod < 2 else 3, J, 'fang')
            if lod < 2:
                tube(P, [base + V((sx * 0.02, 0, 0)), base + V((sx * 0.075, -0.09, -0.01)), base + V((sx * 0.055, -0.14, -0.05))], [0.024, 0.02, 0.012], 4, B, 'leg', tip=False)
            if lod == 0:
                for k in (1, 2, 3):
                    p = base + V((-sx * 0.035, -0.04 * k, -0.02 * k)); spike(P, p, p + V((sx * 0.035, 0.015, -0.005)), 0.008, J, 'barb')
        else:
            c = base + V((0, -0.01, -0.01))
            tube(P, [c, c + V((sx * 0.02, -0.06, -0.05)), c + V((-sx * 0.012, -0.075, -0.1))], [0.028, 0.017, 0], 4 if lod < 2 else 3, J, 'fang')
            if NAME == 'crawfish' and lod < 2:   # long whips
                p0 = V((sx * 0.06, -by * 1.08, H + bz * 0.15))
                tube(P, [p0, p0 + V((sx * 0.2, -0.22, 0.2)), p0 + V((sx * 0.36, -0.05, 0.34)), p0 + V((sx * 0.45, 0.24, 0.36))], [0.014, 0.01, 0.007, 0], 3, B, 'feeler')
    if SP.get('horn'):   # the great forked horn
        c = V((0, -by * 0.95, H + bz * 0.7)); m_ = {0: 6, 1: 4, 2: 3}[lod]
        tube(P, [c, c + V((0, -0.14, 0.08)), c + V((0, -0.2, 0.22)), c + V((0, -0.17, 0.32))], [0.065, 0.045, 0.03, 0.02], m_, B, 'horn', tip=False)
        for sx in (-1, 1): spike(P, c + V((0, -0.175, 0.3)), c + V((sx * 0.08, -0.2, 0.41)), 0.026, B, 'horn', 4)
        if lod < 2:
            spike(P, c + V((0, -0.16, 0.11)), c + V((0, -0.27, 0.13)), 0.03, B, 'horn')
            tube(P, [V((0, -by * 0.3, H + bz * 1.1)), V((0, -by * 0.45, H + bz * 1.8)), V((0, -by * 0.8, H + bz * 2.05))], [0.055, 0.03, 0], 4, B, 'horn')
    # ---- legs
    for nm, sx, i, claw, (b, k, wr, tp) in LEGS:
        r0 = SP.get('legr') or (0.024 if NAME == 'tick' else 0.042 if SP['claws'] else 0.042)
        if claw:
            tube(P, [b, k, wr], [r0 * 0.95, r0 * 1.45, r0 * 0.95], {0: 5, 1: 4, 2: 3}[lod], [{nm + '.a': 1}, blend((nm + '.a', 0.5), (nm + '.b', 0.5)), {nm + '.b': 1}], 'leg', tip=False)
            size = {'crab': 1.35 if sx < 0 else 1.08, 'crawfish': 1.2, 'scorpion': 1.12}[NAME]
            pincer(P, nm, sx, wr, tp, size, lod)
        else:
            arthro_leg(P, nm, sx, i, (b, k, wr, tp), lod, r0)
    return P

# ---------------- everything that flies or wades ----------------
def build_bird(lod):
    P = Part(); BH = BI['body'][2][2]; wk = SP['wing']; HK = SP['head']; lg = SP['legs']
    mem = 'membrane' in PATTERN
    n0, n1 = V(BI['neck'][2]), V(BI['neck'][3]); BODY, NECK, HEAD, JAW = {'body': 1.0}, {'neck': 1.0}, {'head': 1.0}, {'jaw': 1.0}
    n = {0: 10, 1: 8, 2: 6}[lod]
    fat = {'devil': 0.82, 'snally': 0.95, 'owl': 1.12, 'bat': 0.95, 'raptor': 1.08}.get(HK, 1.0)
    if SP.get('wade'): fat = 0.8
    # ---- body: a deep chest that tapers to the rump
    st = [(V((0, 0.33, BH - 0.01)), 0.05, 0.045, 0.04, BODY), (V((0, 0.2, BH - 0.005)), 0.11 * fat, 0.1 * fat, 0.09 * fat, BODY), (V((0, 0.05, BH)), 0.158 * fat, 0.135 * fat, 0.14 * fat, BODY),
          (V((0, -0.1, BH + 0.01)), 0.17 * fat, 0.14 * fat, 0.165 * fat, BODY), (V((0, -0.2, BH + 0.045)), 0.11 * fat, 0.1 * fat, 0.115 * fat, blend(('body', 0.6), ('neck', 0.4)))]
    if lod == 2: st = [st[0], st[2], st[4]]
    spine(P, st, n, 'body')
    if HK in ('devil', 'snally') and lod == 0:   # a ridge of spines from skull to tail
        for k, y in enumerate((-0.14, -0.04, 0.06, 0.16, 0.26)):
            h = BH + 0.13 * fat * (1 - max(0, y - 0.05) * 2.2); spike(P, (0, y, h - 0.02), (0, y + 0.07, h + 0.085 - k * 0.008), 0.028, BODY, 'barb')
    # ---- neck: an S, thick at the shoulders
    sbend = V((0, 0.045, 0.012)) * SP['neck']
    mid = n0.lerp(n1, 0.45) + sbend
    bare = HK == 'bare'
    nm = 'headbare' if bare else 'neck'
    nst = [(n0 + V((0, 0.05, -0.03)), 0.095, 0.095, 0.095, blend(('body', 0.5), ('neck', 0.5))), (mid, 0.056, 0.056, 0.056, NECK), (n1 + V((0, 0.015, -0.01)), 0.046, 0.05, 0.05, blend(('neck', 0.5), ('head', 0.5)))]
    if SP['neck'] > 1.5:   # the heron's long S
        nst = [nst[0], (n0.lerp(n1, 0.3) + V((0, 0.09, 0)), 0.04, 0.04, 0.04, NECK), (n0.lerp(n1, 0.62) + V((0, -0.03, 0)), 0.035, 0.035, 0.035, NECK), nst[2]]
        nst[0] = (nst[0][0], 0.08, 0.08, 0.08, nst[0][4])
    spine(P, nst, {0: 8, 1: 6, 2: 4}[lod], nm, ends=(False, False) if lod == 2 else (True, True))
    # ---- head
    hs = {'devil': 1.2, 'snally': 1.25, 'owl': 1.65, 'bat': 1.15, 'raptor': 1.1, 'bare': 1.05}.get(HK, 1.05)
    hc = n1 + V((0, -0.04, 0.025))
    hm = 'headbare' if bare else 'head'
    hn = {0: 8, 1: 7, 2: 5}[lod]
    if HK == 'owl':
        ball(P, hc + V((0, 0.012, 0)), 0.078 * hs, 0.065 * hs, 0.078 * hs, hn, {0: 6, 1: 5, 2: 4}[lod], HEAD, 'head')
        # the pale face: a heart-shaped dish with a dark rim and a brow that comes down to the beak
        fc = hc + V((0, -0.05 * hs, 0.0)); r = 0.07 * hs
        outline = [(0, 0.55), (0.45, 0.95), (0.9, 0.65), (0.98, 0.05), (0.65, -0.65), (0, -1.12), (-0.65, -0.65), (-0.98, 0.05), (-0.9, 0.65), (-0.45, 0.95)]
        if lod == 2: outline = outline[::2]
        web(P, [fc + V((x * r, 0.006, z * r)) for x, z in outline], HEAD, 'rim', 0.012)
        web(P, [fc + V((x * r * 0.84, -0.01, z * r * 0.84)) for x, z in outline], HEAD, 'face', 0.012)
        if lod < 2: tube(P, [fc + V((0, -0.022, r * 0.5)), fc + V((0, -0.035, r * 0.05)), fc + V((0, -0.028, -r * 0.3))], [0.008, 0.012, 0], 3, HEAD, 'rim')
    else:
        st = [(hc + V((0, 0.07 * hs, -0.008)), 0.035 * hs, 0.035 * hs, 0.035 * hs, HEAD), (hc + V((0, 0.02 * hs, 0.004)), 0.068 * hs, 0.068 * hs, 0.055 * hs, HEAD),
              (hc + V((0, -0.035 * hs, 0.004)), 0.064 * hs, 0.06 * hs, 0.05 * hs, HEAD), (hc + V((0, -0.075 * hs, -0.008)), 0.032 * hs, 0.03 * hs, 0.028 * hs, HEAD)]
        spine(P, st, hn, hm)
    bk = SP['beak']; b0 = hc + V((0, -0.065 * hs, -0.004)); bn = {0: 6, 1: 4, 2: 3}[lod]
    def mandible(pts, rads, w, mat, flat=1.0): tube(P, pts if lod < 2 else [pts[0], pts[-1]], rads if lod < 2 else [rads[0], 0], bn, w, mat, flat=flat)
    if HK == 'bat':   # a leaf nose, needle fangs, great ragged ears
        spine(P, [(b0 + V((0, 0.02, 0)), 0.045, 0.04, 0.035, HEAD), (b0 + V((0, -0.04, -0.004)), 0.032, 0.028, 0.022, HEAD)], bn, 'snout')
        if lod < 2: blade(P, b0 + V((0, -0.045, 0.0)), b0 + V((0, -0.052, 0.072)), 0.045, (0, -1, 0), HEAD, 'ear', lift=0.2, mid=0.35)
        for sx in (-1, 1):
            r_ = hc + V((sx * 0.04, 0.0, 0.035)); tp = hc + V((sx * 0.14, 0.035, 0.23))
            web(P, [r_ + V((-sx * 0.03, 0, 0.005)), r_ + V((-sx * 0.015, 0.0, 0.11)), tp, r_ + V((sx * 0.085, 0.015, 0.09)), r_ + V((sx * 0.055, 0.01, 0.045)), r_ + V((sx * 0.045, 0, -0.01))], HEAD, 'earskin', 0.012)
            if lod < 2: blade(P, r_ + V((0, -0.012, 0.01)), tp.lerp(r_, 0.3) + V((0, -0.012, 0)), 0.05, (0, -1, 0), HEAD, 'ear', lift=0.15)
            spike(P, b0 + V((sx * 0.022, -0.035, -0.012)), b0 + V((sx * 0.02, -0.042, -0.085)), 0.011, HEAD, 'fang', 4 if lod == 0 else 3)
        j0 = b0 + V((0, 0.015, -0.045))
        tube(P, [j0, j0 + V((0, -0.05, -0.022))], [0.03, 0.016], bn, JAW, 'mouth', tip=False)
        if lod < 2:
            for sx in (-1, 1): spike(P, j0 + V((sx * 0.012, -0.045, -0.02)), j0 + V((sx * 0.012, -0.05, 0.02)), 0.006, JAW, 'teeth')
    elif HK == 'snally':   # a long steel beak lined with teeth, a beard of tentacles, swept-back horns
        mandible([b0, b0 + V((0, -0.08 * bk, -0.0)), b0 + V((0, -0.145 * bk, -0.02)), b0 + V((0, -0.165 * bk, -0.09))], [0.052, 0.034, 0.02, 0], HEAD, 'steel', 0.85)
        j0 = b0 + V((0, 0, -0.045)); mandible([j0, j0 + V((0, -0.07 * bk, -0.035)), j0 + V((0, -0.135 * bk, -0.06))], [0.036, 0.024, 0], JAW, 'steel', 0.6)
        if lod < 2:
            for k in range(5 if lod == 0 else 3):
                tt = 0.12 + k * (0.16 if lod == 0 else 0.27); c = b0 + V((0, -0.16 * bk * tt, -0.022 - 0.008 * bk * tt))
                for sx in (-1, 1):
                    x = V((sx * 0.032 * (1 - tt * 0.6), 0, 0)); spike(P, c + x, c + x * 1.25 + V((0, 0.008, -0.04)), 0.008, HEAD, 'teeth')
        nt_ = 7 if lod == 0 else 4 if lod == 1 else 2
        for k in range(nt_):
            a = math.pi * (0.12 + 0.76 * k / max(1, nt_ - 1)); sx = math.cos(a)
            t0 = b0 + V((sx * 0.04, -0.005, -0.055)); w_ = {'head': 0.4, 'jaw': 0.6}; L_ = 1.0 + 0.25 * math.sin(k * 2.3)
            pts = [t0, t0 + V((sx * 0.045, -0.035, -0.1 * L_)), t0 + V((sx * 0.06, 0.02, -0.19 * L_)), t0 + V((sx * 0.1, -0.015, -0.26 * L_))]
            if lod == 2: pts = [pts[0], pts[2], pts[3]]
            tube(P, pts, [0.017, 0.012, 0.008, 0][:len(pts) - 1] + [0], 4 if lod == 0 else 3, w_, 'tent')
        for sx in (-1, 1):
            h0 = hc + V((sx * 0.048, 0.02, 0.05)); tube(P, [h0, h0 + V((sx * 0.045, 0.09, 0.07)), h0 + V((sx * 0.05, 0.21, 0.06))], [0.026, 0.017, 0], 5 if lod == 0 else 3, HEAD, 'horn')
    elif HK == 'raptor':
        mandible([b0, b0 + V((0, -0.06 * bk, 0.004)), b0 + V((0, -0.125 * bk, -0.018)), b0 + V((0, -0.128 * bk, -0.08))], [0.044, 0.035, 0.022, 0], HEAD, 'beak', 1.05)
        j0 = b0 + V((0, 0, -0.038)); mandible([j0, j0 + V((0, -0.05 * bk, -0.018)), j0 + V((0, -0.092 * bk, -0.03))], [0.028, 0.02, 0], JAW, 'beak', 0.6)
    elif HK == 'owl':
        bb = hc + V((0, -0.082 * hs, -0.02 * hs)); tube(P, [bb, bb + V((0, -0.035, -0.02)), bb + V((0, -0.03, -0.062))], [0.022, 0.015, 0], bn, HEAD, 'beak')
        spike(P, bb + V((0, 0.0, -0.035)), bb + V((0, -0.022, -0.055)), 0.012, JAW, 'beak')
    elif HK == 'devil':   # a long horse's face, a goat's beard, ram's horns
        spine(P, [(b0 + V((0, 0.03, 0.01)), 0.05, 0.048, 0.036, HEAD), (b0 + V((0, -0.06, -0.012)), 0.036, 0.034, 0.026, HEAD), (b0 + V((0, -0.135, -0.036)), 0.044, 0.038, 0.022, HEAD),
                  (b0 + V((0, -0.17, -0.048)), 0.028, 0.02, 0.014, HEAD)], {0: 8, 1: 6, 2: 4}[lod], 'muzzle')
        j0 = b0 + V((0, 0.01, -0.05)); tube(P, [j0, j0 + V((0, -0.07, -0.035)), j0 + V((0, -0.14, -0.055))], [0.034, 0.024, 0.016], bn, JAW, 'mouth', tip=False, flat=0.7)
        if lod < 2:
            for sx in (-1, 1):
                for y_ in (-0.14, -0.11): spike(P, b0 + V((sx * 0.026, y_, -0.052)), b0 + V((sx * 0.028, y_ - 0.004, -0.098)), 0.008, HEAD, 'teeth')
                ball(P, b0 + V((sx * 0.026, -0.172, -0.035)), 0.009, 0.006, 0.009, 4, 3, HEAD, 'mouth')
            for dx, L_ in ((-0.02, 0.08), (0.0, 0.13), (0.02, 0.09)): spike(P, j0 + V((dx, -0.09, -0.06)), j0 + V((dx * 1.6, -0.075, -0.06 - L_)), 0.017, JAW, 'mane')
        for sx in (-1, 1):
            h0 = hc + V((sx * 0.042, 0.005, 0.058)); pts = [h0, h0 + V((sx * 0.055, 0.055, 0.085)), h0 + V((sx * 0.095, 0.15, 0.055)), h0 + V((sx * 0.12, 0.13, -0.035)), h0 + V((sx * 0.14, 0.05, -0.02))]
            if lod == 2: pts = [pts[0], pts[1], pts[3]]
            tube(P, pts, [0.032, 0.027, 0.019, 0.011, 0][:len(pts) - 1] + [0], {0: 6, 1: 4, 2: 3}[lod], HEAD, 'horn')
            blade(P, hc + V((sx * 0.055, 0.03, 0.02)), hc + V((sx * 0.17, 0.06, 0.04)), 0.05, (0, -1, 0.3), HEAD, 'earskin', lift=0.2)
    elif 'pouch' in PATTERN:   # the pelican's bill and its hanging sack
        mandible([b0 + V((0, 0, 0.004)), b0 + V((0, -0.09 * bk, -0.022)), b0 + V((0, -0.16 * bk, -0.045)), b0 + V((0, -0.165 * bk, -0.092))], [0.04, 0.028, 0.02, 0], HEAD, 'beak', 0.6)
        j0 = b0 + V((0, 0, -0.03))
        spine(P, [(j0, 0.03, 0.012, 0.035, JAW), (j0 + V((0, -0.05 * bk, -0.02)), 0.038, 0.012, 0.11, JAW), (j0 + V((0, -0.1 * bk, -0.035)), 0.028, 0.01, 0.06, JAW), (j0 + V((0, -0.15 * bk, -0.052)), 0.012, 0.008, 0.012, JAW)], bn, 'pouch')
    else:   # a plain bill, hooked for carrion birds, a dagger for the heron
        hook = HK == 'bare' or NAME == 'crow'
        r_ = 0.034 if SP['neck'] < 1.5 else 0.03
        mandible([b0, b0 + V((0, -0.075 * bk, -0.008)), b0 + V((0, -0.14 * bk, -0.014 - 0.012 * bk)), b0 + V((0, -0.155 * bk, -0.02 - 0.02 * bk - (0.04 if hook else 0.0)))], [r_ * 1.2, r_ * 0.8, r_ * 0.5, 0], HEAD, 'beak', 1.0 if NAME == 'crow' else 0.85)
        j0 = b0 + V((0, 0, -0.028)); mandible([j0, j0 + V((0, -0.065 * bk, -0.012)), j0 + V((0, -0.13 * bk, -0.028))], [r_ * 0.8, r_ * 0.55, 0], JAW, 'beak', 0.65)
    # ---- eyes under a scowling brow
    for sx in (-1, 1):
        if HK == 'owl':
            c = hc + V((sx * 0.031 * hs, -0.066 * hs, 0.014 * hs)); eye(P, c, 0.019 * hs, (sx * 0.15, -1, 0), HEAD, lod, nu=8, nv=4)
            if lod == 0:
                ball(P, c + V((sx * 0.006, -0.02 * hs, 0.008 * hs)), 0.0045, 0.003, 0.0045, 4, 3, HEAD, 'glint')
                blade(P, c + V((-sx * 0.022 * hs, -0.01, 0.016 * hs)), c + V((sx * 0.032 * hs, 0.0, 0.031 * hs)), 0.02, (0, -1, 0.5), HEAD, 'rim', lift=0.5)
        else:
            r = {'bat': 0.022, 'devil': 0.022, 'snally': 0.024, 'raptor': 0.022}.get(HK, 0.019)
            c = hc + V((sx * 0.054 * hs, -0.038 * hs, 0.016 * hs))
            eye(P, c, r, (sx, -0.75, 0.1), HEAD, lod, slit=HK in ('devil', 'snally'), nu=5, nv=3 if HK != 'bat' else 4)
            if lod < 2:
                blade(P, c + V((-sx * 0.012, -r * 1.5, r * 0.55)), c + V((sx * 0.022, r * 1.6, r * 2.0)), r * 1.5, (sx * 0.5, -0.3, 1), HEAD, 'brow', lift=0.45)
    # ---- what makes each one itself
    if 'ruff' in PATTERN:   # the buzzard's collar
        k_ = {0: 12, 1: 7, 2: 5}[lod]
        for k in range(k_):
            a = 2 * math.pi * (k + 0.5) / k_; o = V((math.cos(a), 0, math.sin(a))); base = n0 + V((0, -0.02, 0.025)) + o * 0.06
            blade(P, base, base + o * 0.075 + V((0, 0.1, -0.012)), 0.07, o, BODY, 'ruff', lift=0.3)
    if NAME in ('crow', 'eagle') and lod < 2:   # shaggy throat and hackles
        m_ = 'ruff'; k_ = 7 if lod == 0 else 5
        for k in range(k_):
            a = math.pi * (0.1 + 1.8 * k / (k_ - 1)) + math.pi / 2; o = V((math.cos(a), 0, math.sin(a))); base = mid + V((0, -0.01, 0)) + o * 0.045
            blade(P, base, base + o * 0.04 + V((0, 0.085, -0.075)), 0.05, o, NECK, m_, lift=0.3)
    if HK == 'owl' and lod < 2:   # long witch hair hanging round the face
        k_ = 8 if lod == 0 else 4
        for k in range(k_):
            sx = 1 if k % 2 else -1; j = k // 2
            base = hc + V((sx * (0.07 + 0.008 * j) * hs, -0.02 + 0.025 * j, (0.04 - 0.03 * j) * hs))
            blade(P, base, base + V((sx * 0.055, 0.1 + 0.02 * j, -0.13 - 0.015 * j)), 0.038, (sx, -0.4, 0.2), HEAD, 'hair', lift=0.3, mid=0.3)
    if NAME == 'heron' and lod < 2:
        for dx in (-0.014, 0.014): tube(P, [hc + V((dx, 0.0, 0.055)), hc + V((dx * 2, 0.1, 0.08)), hc + V((dx * 4, 0.23, 0.05))], [0.012, 0.01, 0], 3, HEAD, 'plume')
        for dx in (-0.03, 0, 0.03): blade(P, n0 + V((dx, -0.02, -0.03)), n0 + V((dx * 1.6, -0.04, -0.2)), 0.035, (0, -1, 0), BODY, 'ruff')
    if HK == 'bat' and lod < 2:   # a mangy ruff
        for k in range(9 if lod == 0 else 5):
            a = 2 * math.pi * k / (9 if lod == 0 else 5) + 0.3; o = V((math.cos(a), 0, math.sin(a))); base = n0 + V((0, -0.02, 0.02)) + o * 0.07
            spike(P, base, base + o * 0.075 + V((0, 0.07, -0.01)), 0.032, BODY, 'mane')
    # ---- wings
    chord = 0.27 * wk
    for s, sx in (('L', 1), ('R', -1)):
        a, b = V(BI['upperarm.' + s][2]), V(BI['upperarm.' + s][3]); c, d = V(BI['forearm.' + s][3]), V(BI['fpaw.' + s][3])
        U, F, Pw = 'upperarm.' + s, 'forearm.' + s, 'fpaw.' + s
        WA, WB, WC, WD = {U: 1.0}, {U: 0.5, F: 0.5}, {F: 0.5, Pw: 0.5}, {Pw: 1.0}
        def lead(u):   # point and weight along the arm, u 0..1 shoulder to wrist
            if u < 0.5: q = u * 2; return a.lerp(b, q), wmix(WA, WB, q)
            q = u * 2 - 1; return b.lerp(c, q), wmix(WB, WC, q)
        if mem:
            f1 = d + V((sx * 0.15 * wk, 0.07, 0)); f2 = c + V((sx * 0.2 * wk, chord * 1.75, -0.02)); f3 = b + V((sx * 0.07 * wk, chord * 1.9, -0.02)); anc = a + V((0, chord * 1.35, -0.03))
            def sc(p, q, toward, k=0.3): m_ = p.lerp(q, 0.5); return m_.lerp(toward, k)
            z = V((0, 0, -0.008))
            web(P, [c + z, d + z, f1 + z, sc(f1, f2, c) + z, f2 + z], [WC, WD, WD, WD, WD], 'membrane', 0.006)
            web(P, [c + z, f2 + z, sc(f2, f3, c, 0.25) + z, f3 + z], [WC, WD, WC, WB], 'membrane', 0.006)
            web(P, [b + z, c + z, f3 + z], [WB, WC, WB], 'membrane', 0.006)
            web(P, [a + z, b + z, f3 + z, sc(f3, anc, b, 0.2) + z, anc + z], [WA, WB, WB, WA, WA], 'membrane', 0.006)
            if lod < 2:
                nn = 5 if lod == 0 else 3
                tube(P, [a, b, c], [0.045, 0.034, 0.028], nn, [WA, WB, WC], 'arm', tip=False)
                for tip_, mid_ in ((f1, d), (f2, c.lerp(f2, 0.5) + V((sx * 0.06 * wk, 0, 0.015))), (f3, c.lerp(f3, 0.5) + V((-sx * 0.02, 0, 0.015)))):
                    tube(P, [c, mid_, tip_], [0.02, 0.014, 0], 4 if lod == 0 else 3, [WC, WD if tip_ is not f3 else WC, WD if tip_ is not f3 else WB], 'arm')
                tube(P, [c, c + V((sx * 0.03, -0.06, 0.035)), c + V((sx * 0.025, -0.11, -0.01))], [0.022, 0.015, 0], 3, WC, 'tip')
            else: tube(P, [a, c, d], [0.04, 0.025, 0], 3, [WA, WC, WD], 'arm')
        elif lod == 2:
            web(P, [a + V((0, -0.03, 0)), b + V((0, -0.04, 0)), b + V((0, chord, -0.01)), a + V((0, chord * 0.9, -0.01))], [WA, WB, WB, WA], 'wing0', 0.012)
            web(P, [b + V((0, -0.04, 0)), c + V((0, -0.04, 0)), c + V((0, chord * 1.02, -0.01)), b + V((0, chord, -0.01))], [WB, WC, WC, WB], 'wing1', 0.012)
            web(P, [c + V((0, -0.04, 0)), d, d + V((sx * 0.15 * wk, 0.1, 0)), c + V((sx * 0.1, chord * 1.05, -0.01))], [WC, WD, WD, WC], 'prim', 0.01)
        else:
            tube(P, [a + V((0, 0, 0)), b, c, d], [0.042, 0.03, 0.024, 0.012], 5 if lod == 0 else 3, [WA, WB, WC, WD], 'wingbone', tip=False, flat=0.7)
            ns = 9 if lod == 0 else 4; span = (c.x - a.x) * sx
            for k in range(ns):   # secondaries
                u = (k + 0.5) / ns; p, w = lead(u); r_ = p + V((0, 0.005, -0.008 - 0.0015 * k))
                L_ = chord * (0.93 + 0.14 * math.sin(math.pi * u * 0.9) + 0.05 * (k % 2))
                blade(P, r_, r_ + V((sx * 0.025 * u, L_, -0.012)), span / ns * (1.55 if lod == 0 else 1.45), (0, 0, 1), w, 'sec%d' % (k % 2), lift=0.1, mid=0.72)
            np_ = 7 if lod == 0 else 4
            for f in range(np_):   # primaries, spread like fingers
                t = f / (np_ - 1); r_ = c.lerp(d, t * 0.9) + V((0, 0.02, -0.022 + 0.002 * f))
                tip = V((d.x + sx * 0.15 * wk, d.y + 0.07, d.z)) if f == np_ - 1 else r_ + V((sx * (0.06 + 0.3 * t * t) * wk, chord * (1.12 - 0.62 * t * t), -0.006))
                wv = WD if t > 0.3 else {F: 0.4, Pw: 0.6}
                blade(P, r_, tip, (0.085 if lod == 0 else 0.14) * wk, (0, 0, 1), wv, 'prim%d' % (f % 2), lift=0.08, mid=0.68)
            if lod == 0:
                for k in range(5):   # coverts
                    u = (k + 0.5) / 5; p, w = lead(u); r_ = p + V((0, -0.028, 0.02))
                    blade(P, r_, r_ + V((sx * 0.02, chord * 0.56, -0.004)), span / 5 * 1.45, (0, 0, 1), w, 'covert%d' % (k % 2), lift=0.14, mid=0.65)
                blade(P, c + V((0, -0.02, 0.02)), c.lerp(d, 0.9) + V((sx * 0.06, 0.07, 0.01)), 0.1 * wk, (0, 0, 1), WC, 'covert0', lift=0.1)
    # ---- tail
    t0, t1 = V(BI['tail1'][2]), V(BI['tail1'][3]); T1 = {'tail1': 1.0}
    if HK in ('devil', 'snally'):
        T2 = {'tail2': 1.0}; t2 = V(BI['tail2'][3])
        tube(P, [t0 + V((0, 0.04, 0)), t1, t1.lerp(t2, 0.6), t2], [0.055, 0.034, 0.022, 0.012], {0: 7, 1: 5, 2: 4}[lod], [T1, blend(('tail1', 0.5), ('tail2', 0.5)), T2, T2], 'body', tip=False)
        web(P, [t2 + V((0, -0.05, 0)), t2 + V((0.085, 0.02, 0)), t2 + V((0.018, 0.02, -0.012)), t2 + V((0, 0.15, -0.045)), t2 + V((-0.018, 0.02, -0.012)), t2 + V((-0.085, 0.02, 0))], T2, 'horn', 0.014)
        if lod == 0:
            for q in (0.25, 0.55, 0.85):
                p = t0.lerp(t1, q); spike(P, p + V((0, 0, 0.022)), p + V((0, 0.055, 0.085)), 0.018, T1, 'barb')
    elif HK == 'bat':
        web(P, [t0 + V((-0.07, -0.03, 0)), t0 + V((0.07, -0.03, 0)), t1 + V((0.07, 0.05, 0)), t1 + V((0, 0.0, 0)), t1 + V((-0.07, 0.05, 0))], [BODY, BODY, T1, T1, T1], 'membrane', 0.006)
    else:
        w_ = 0.14 * SP['tailk']; nt_ = {0: 8, 1: 5, 2: 3}[lod]
        for k in range(nt_):
            q = k / (nt_ - 1) * 2 - 1
            tip = t1 + V((q * w_ * 1.05, 0.07 - 0.075 * q * q * (1 if NAME != 'crow' else 0.5), -0.004 * abs(q)))
            blade(P, t0 + V((q * 0.04, 0.02, 0.012 - 0.012 * abs(q))), tip, w_ * 2.6 / nt_, (0, 0, 1), T1, 'tailf%d' % (k % 2), lift=0.09, mid=0.75)
        if lod == 0:
            for q in (-0.7, 0, 0.7): blade(P, t0 + V((q * 0.06, -0.05, 0.05)), t0 + V((q * 0.09, 0.16, 0.035)), 0.085, (0, 0, 1), T1, 'covert0', lift=0.15)
    # ---- legs and talons
    for s, sx in (('L', 1), ('R', -1)):
        p0, p1, p2 = [V(BI[b_][2]) for b_ in ('thigh.' + s, 'shin.' + s, 'foot.' + s)]
        TH, SH, FT = {'thigh.' + s: 1.0}, {'shin.' + s: 1.0}, {'foot.' + s: 1.0}
        wade = SP.get('wade')
        spine(P, [(p0 + V((0, -0.01, 0.03)), 0.06 if not wade else 0.045, 0.06, 0.06, TH), (p0.lerp(p1, 0.55), 0.042 if not wade else 0.02, 0.042, 0.042, TH), (p1, 0.022 if not wade else 0.014, 0.022, 0.022, blend(('thigh.' + s, 0.5), ('shin.' + s, 0.5)))], {0: 5, 1: 4, 2: 3}[lod], 'thigh', up=V((0, -1, 0)))
        r_ = 0.018 if not wade else 0.014
        tube(P, [p1, p1.lerp(p2, 0.5), p2] if lod < 2 else [p1, p2], [r_, r_ * 0.9, r_ * 1.15][:3 if lod < 2 else 2], {0: 5, 1: 4, 2: 3}[lod], [SH, SH, {'shin.' + s: 0.5, 'foot.' + s: 0.5}] if lod < 2 else [SH, SH], 'leg', tip=False, up=V((0, -1, 0)))
        if HK == 'devil':   # cloven hooves
            for dx in (-0.022, 0.022):
                spine(P, [(p2 + V((dx * 0.5, 0, 0)), 0.02, 0.02, 0.02, FT), (V((p2.x + dx, p2.y - 0.035, 0.0)), 0.026, 0.026, 0.026, FT)], 6 if lod == 0 else 3, 'hoof', up=V((0, -1, 0)))
        else:
            toes = ((-0.065, -0.085), (0.0, -0.115), (0.065, -0.085), (0.0, 0.08))
            if lod == 2: toes = toes[1::2] + toes[:1]
            for dx, dy in toes:
                e = V((p2.x + dx, p2.y + dy, 0.0)); k_ = p2.lerp(e, 0.55) + V((0, 0, 0.022))
                if lod == 0:
                    tube(P, [p2 + V((0, 0, 0.008)), k_, e.lerp(k_, 0.3)], [0.017, 0.012, 0], 3, FT, 'leg')
                    spike(P, e.lerp(k_, 0.45), e + V((dx * 0.42, dy * 0.42, -0.012)), 0.012, FT, 'tip')
                else: spike(P, p2 + V((0, 0, 0.01)), e, 0.014, FT, 'leg')
    return P

# ---------------- long bodies: snakes, fish, the lake serpent and the worm ----------------
def build_serpent(lod):
    P = Part(); R0 = SP['r']; cl = CL; NSEG = len(cl) - 2; hk = SP['headk']; fins = SP['fins']
    fish = fins == 'fish'; maw = hk == 'maw'; snake = hk == 'snake'
    n = {0: 8, 1: 7, 2: 5}[lod]
    HEAD, JAW = {'head': 1.0}, {'jaw': 1.0}
    def segw(x):
        i = int(math.floor(x + 1e-6)); f = x - i
        def at(j):
            if j <= 1: return blend(('head', 0.5), ('seg1', 0.5))
            if j <= NSEG: return blend(('seg%d' % (j - 1), 0.5), ('seg%d' % j, 0.5))
            return {'seg%d' % NSEG: 1.0}
        return wmix(at(i), at(i + 1), f) if f > 1e-3 else at(i)
    def pos(x):
        i = min(len(cl) - 2, int(math.floor(x + 1e-6))); f = x - i
        p0, p1, p2, p3 = cl[max(1, i - 1)], cl[i], cl[i + 1], cl[min(len(cl) - 1, i + 2)]
        return 0.5 * ((2 * p1) + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f)
    def rad(x):
        t = (x - 1) / NSEG
        if fish: r = R0 * (0.95 + 0.25 * math.sin(math.pi * min(1, t / 0.45)) if t < 0.22 else max(0.17, 1.17 - (t - 0.22) * 1.35))
        elif snake: r = R0 * (0.8 + 2.0 * t if t < 0.15 else 1.1 if t < 0.5 else max(0.16, 1.1 - (t - 0.5) * 1.9))
        else: r = R0 * (1.0 if t < 0.12 else max(0.12, 1.0 - (t - 0.12) * 1.0))
        return r
    # ---- the body
    if maw:
        offs = {0: (0.0, 0.55), 1: (0.0,), 2: (0.0,)}[lod]
        xs = [i + o for i in range(1, len(cl) - 1, 2 if lod == 2 else 1) for o in offs] + [float(len(cl) - 1)]
    else:
        step = {0: 0.5, 1: 1.0, 2: 2.0}[lod]; xs = []; x = 1.0
        while x < len(cl) - 1 - 1e-3: xs.append(x); x += step
        xs.append(float(len(cl) - 1))
    sx_, up_, dn_ = (1.2, 0.88, 0.8) if hk == 'catfish' else (0.82, 1.15, 1.1) if hk == 'gar' else (1.08, 0.95, 0.72)
    if snake: sx_, up_, dn_ = 1.12, 0.95, 0.66
    st = []
    for x in xs:
        r = rad(x); k = 1.0
        if maw:
            f = x - math.floor(x + 1e-6); k = 1.14 if f < 0.05 else 0.9
            if lod == 2: k = 1.1 if int(x) % 2 else 0.92
        st.append((pos(x), r * sx_ * k, r * up_ * k, r * dn_ * k, segw(x)))
    ph = math.pi / n
    def paint(i, k):
        if i < 0 or i >= len(st) - 1: return None
        a = 2 * math.pi * (k + 0.5) / n + ph; sn = math.sin(a); x = (xs[i] + xs[i + 1]) / 2
        r = i * {0: 1, 1: 2, 2: 4}[lod]     # half-segment rows
        if maw:
            f = xs[i] - math.floor(xs[i] + 1e-6)
            if sn < -0.55: return 'belly'
            return 'plate%d' % (int(xs[i]) % 2)
        if sn < -0.5: return 'belly%d' % (r % 2 if lod == 0 else 0)
        pat = PATTERN
        if 'diamonds' in pat:   # dark lozenges down the spine, each with a pale border
            q = r % 5
            if q == 1 and sn > 0.35: return 'mark'
            if q == 1 and sn > -0.1: return 'edge'
            if q in (0, 2) and sn > 0.8: return 'mark'
            if q in (0, 2) and sn > 0.35: return 'edge'
            if q == 3 and sn > 0.8: return 'edge'
        if 'bands' in pat and r % 5 < 2 and sn > -0.3: return 'mark' if r % 5 == 0 else 'edge'
        if 'saddles' in pat and r % 5 < 2 and sn > 0.1: return 'mark'
        if 'spots' in pat and (r * 7 + k * 5) % 9 == 0 and sn > -0.2: return 'mark'
        if lod == 0 and r > 17 and SP.get('rattle'): return 'mark' if r % 2 else 'edge'
        base = 'back' if sn > 0.45 else 'side'
        return base + ('2' if (r + k) % 2 and lod == 0 else '')
    body0 = len(P.v)
    spine(P, st, n, 'side', phase=ph, fm=paint, ends=(False, True), tips=(None, cl[-1] + (cl[-1] - cl[-2]).normalized() * R0 * (0.1 if fish else 0.5)))
    P.body |= set(range(body0, len(P.v)))   # its painted pattern lives on these rings: never thinned
    # ---- the head
    h0, h1 = cl[1], cl[0]; d = (h1 - h0).normalized(); side, up = frame_of(d)
    if up.z < 0: up = -up
    R = R0 * (0.85 if snake else 1.0)
    def at(f, z=0.0, x=0.0): return h0 + d * (R0 * f) + up * (R0 * z) + V((R0 * x, 0, 0))
    hn = {0: 8, 1: 7, 2: 5}[lod]
    def skull(rows, w, mat, mouth_up=False, mouth_dn=False):
        s_ = [(at(f, z), R0 * rx, R0 * rt, R0 * rb, w) for f, z, rx, rt, rb in rows]
        def fm(i, k):
            a = 2 * math.pi * (k + 0.5) / hn + math.pi / hn; sn = math.sin(a)
            if mouth_up and sn > 0.35: return 'mouth'
            if mouth_dn and sn < -0.35: return 'mouth'
            if not mouth_up and sn < -0.35: return 'belly0'
            return None
        if lod == 2 and len(s_) > 3: s_ = [s_[0], s_[1], s_[-1]]
        spine(P, s_, hn, mat, phase=math.pi / hn, fm=fm)
    def fang(f, z, x, ln, r, w=HEAD, down=True):
        for sx in (-1, 1):
            a = at(f, z, sx * x); m = -up if down else up
            if lod < 2: tube(P, [a, a + m * R0 * ln * 0.55 + d * R0 * ln * 0.22 + V((sx * R0 * 0.1, 0, 0)), a + m * R0 * ln - d * R0 * ln * 0.05], [R0 * r, R0 * r * 0.6, 0], 4 if lod == 0 else 3, w, 'fang')
            else: spike(P, a, a + m * R0 * ln, R0 * r, w, 'fang')
    def row(f0, f1, z, x0, x1, ln, r, cnt, w=HEAD, down=True):
        for k in range(cnt):
            q = k / max(1, cnt - 1); f = f0 + (f1 - f0) * q; x = x0 + (x1 - x0) * q
            for sx in (-1, 1):
                a = at(f, z, sx * x); spike(P, a, a + (-up if down else up) * R0 * ln + V((sx * R0 * 0.07, 0, 0)) + d * R0 * 0.05, R0 * r, w, 'teeth')
    def eyes(f, z, x, r, brow=1.0, slit=True):
        for sx in (-1, 1):
            c = at(f, z, sx * x); eye(P, c, R0 * r, V((sx, 0, 0)) + d * 0.55 + up * 0.15, HEAD, lod, slit=slit, nu=5, nv=4)
            if lod < 2: blade(P, c + d * R0 * r * 1.8 + up * R0 * r * 0.55 - V((sx * R0 * r * 0.2, 0, 0)), c - d * R0 * r * 2.0 + up * R0 * r * 2.1 + V((sx * R0 * r * 0.5, 0, 0)), R0 * r * 1.9, up + V((sx * 0.55, 0, 0)), HEAD, 'brow', lift=0.45)
    if snake:
        skull([(-0.3, 0.05, 0.85, 0.75, 0.6), (0.9, 0.2, 1.75, 0.95, 0.35), (2.1, 0.2, 1.3, 0.8, 0.28), (3.0, 0.12, 0.75, 0.52, 0.25), (3.45, 0.1, 0.34, 0.25, 0.16)], HEAD, 'head', mouth_dn=True)
        skull([(0.0, -0.4, 0.7, 0.2, 0.3), (1.0, -0.55, 1.4, 0.18, 0.5), (2.2, -0.6, 0.85, 0.14, 0.32), (3.05, -0.55, 0.32, 0.1, 0.15)], JAW, 'head', mouth_up=True)
        eyes(1.95, 0.72, 1.22, 0.36)
        fang(2.85, -0.05, 0.55, 1.65, 0.2)
        if lod == 0: row(1.2, 2.3, -0.12, 0.95, 0.7, 0.34, 0.09, 3)
        if lod < 2:
            t0 = at(2.9, -0.3); t1 = at(4.3, -0.55)
            tube(P, [t0, at(3.8, -0.3), t1], [R0 * 0.16, R0 * 0.14, R0 * 0.1], 3, JAW, 'tongue', tip=False)
            for sx in (-1, 1): spike(P, t1, at(5.2, -0.4, sx * 0.5), R0 * 0.11, JAW, 'tongue')
            for sx in (-1, 1):
                spike(P, at(3.3, 0.25, sx * 0.3), at(3.55, 0.3, sx * 0.34), R0 * 0.11, HEAD, 'mouth')
                if SP.get('rattle') or SP.get('sting'): spike(P, at(1.4, 0.95, sx * 0.9), at(0.55, 1.75, sx * 1.35), R0 * 0.28, HEAD, 'horn', 4)
                for k, (f, z, x) in enumerate(((0.6, 0.75, 1.0), (-0.1, 0.8, 0.45))): blade(P, at(f, z - 0.1, sx * x), at(f - 1.1, z + 0.08, sx * (x + 0.3)), R0 * 0.7, up, HEAD, 'mark', lift=0.2)
    elif hk == 'horse':   # the lake serpent: a long horse head, crown of horns, frill and whiskers
        skull([(-0.4, 0.0, 0.95, 0.9, 0.9), (0.6, 0.25, 1.15, 0.95, 0.55), (1.5, 0.15, 0.78, 0.66, 0.32), (2.4, 0.0, 0.62, 0.5, 0.25), (3.0, 0.02, 0.6, 0.46, 0.22), (3.3, -0.02, 0.32, 0.26, 0.12)], HEAD, 'head', mouth_dn=True)
        skull([(0.0, -0.55, 0.8, 0.25, 0.45), (1.2, -0.62, 0.68, 0.18, 0.38), (2.3, -0.52, 0.46, 0.14, 0.26), (2.95, -0.45, 0.26, 0.1, 0.15)], JAW, 'head', mouth_up=True)
        eyes(1.05, 0.78, 0.82, 0.25)
        row(1.3, 2.9, -0.18, 0.66, 0.34, 0.42, 0.085, {0: 6, 1: 4, 2: 0}[lod])
        row(1.2, 2.6, -0.45, 0.6, 0.34, 0.36, 0.075, {0: 5, 1: 3, 2: 0}[lod], JAW, False)
        fang(2.85, -0.12, 0.4, 1.0, 0.14)
        for sx in (-1, 1):
            tube(P, [at(0.55, 0.95, sx * 0.55), at(-0.35, 1.75, sx * 0.85), at(-1.35, 2.05, sx * 1.05), at(-2.2, 2.6, sx * 1.0)], [R0 * 0.27, R0 * 0.2, R0 * 0.12, 0], {0: 6, 1: 4, 2: 3}[lod], HEAD, 'horn')
            if lod < 2:
                spike(P, at(-0.35, 1.7, sx * 0.85), at(-0.3, 2.45, sx * 1.35), R0 * 0.14, HEAD, 'horn')
                ball(P, at(3.1, 0.38, sx * 0.3), R0 * 0.14, R0 * 0.14, R0 * 0.11, 5, 3, HEAD, 'mouth')
                web(P, [at(0.4, 0.35, sx * 0.95), at(-0.5, 1.25, sx * 2.05), at(-0.75, 0.55, sx * 1.6), at(-1.3, 0.35, sx * 2.2), at(-0.9, -0.15, sx * 1.5), at(-1.0, -0.8, sx * 1.7), at(0.1, -0.45, sx * 0.85)], HEAD, 'frill', 0.012)
                for a_, b_ in (((0.4, 0.35, 0.95), (-0.5, 1.25, 2.05)), ((0.3, 0.1, 0.95), (-1.3, 0.35, 2.2)), ((0.2, -0.2, 0.9), (-1.0, -0.8, 1.7))):
                    tube(P, [at(a_[0], a_[1], sx * a_[2]), at(b_[0], b_[1], sx * b_[2])], [R0 * 0.09, 0], 3, HEAD, 'finray')
                tube(P, [at(3.0, 0.1, sx * 0.5), at(3.7, -0.4, sx * 1.3), at(2.9, -1.2, sx * 2.0), at(1.8, -1.35, sx * 2.3)], [R0 * 0.09, R0 * 0.065, R0 * 0.04, 0], 3, HEAD, 'barbel')
    elif hk == 'gar':
        skull([(-0.3, 0.0, 0.85, 0.95, 0.9), (0.9, 0.1, 0.78, 0.72, 0.35), (1.8, 0.02, 0.45, 0.4, 0.2), (3.4, 0.0, 0.27, 0.24, 0.13), (5.2, 0.02, 0.24, 0.2, 0.12)], HEAD, 'head', mouth_dn=True)
        skull([(0.1, -0.55, 0.66, 0.2, 0.34), (1.5, -0.45, 0.4, 0.13, 0.24), (3.2, -0.36, 0.22, 0.09, 0.14), (4.9, -0.3, 0.16, 0.08, 0.1)], JAW, 'head', mouth_up=True)
        eyes(1.05, 0.5, 0.66, 0.24, slit=False)
        row(1.9, 4.9, -0.1, 0.38, 0.2, 0.42, 0.07, {0: 9, 1: 5, 2: 0}[lod])
        row(2.1, 4.6, -0.27, 0.3, 0.14, 0.34, 0.06, {0: 7, 1: 4, 2: 0}[lod], JAW, False)
        fang(5.1, -0.06, 0.16, 0.65, 0.09)
    elif hk == 'catfish':
        skull([(-0.3, -0.05, 1.15, 0.92, 0.82), (0.5, -0.02, 1.55, 0.82, 0.4), (1.3, -0.08, 1.45, 0.55, 0.22), (1.85, -0.14, 1.05, 0.28, 0.14)], HEAD, 'head', mouth_dn=True)
        skull([(0.0, -0.55, 1.0, 0.2, 0.42), (0.9, -0.55, 1.35, 0.17, 0.34), (1.75, -0.45, 0.95, 0.14, 0.2)], JAW, 'head', mouth_up=True)
        if lod < 2:
            tube(P, [at(1.1, -0.18, -1.35), at(1.82, -0.15, -0.75), at(2.0, -0.15, 0), at(1.82, -0.15, 0.75), at(1.1, -0.18, 1.35)], [R0 * 0.15] * 5, 4, HEAD, 'lip', tip=False)
        eyes(1.1, 0.55, 1.02, 0.24, slit=False)
        for sx in (-1, 1):
            for z, f, ln, r in ((0.1, 1.6, 1.0, 0.15), (-0.4, 1.5, 0.62, 0.1), (-0.65, 1.0, 0.5, 0.09)):
                if lod == 2 and z < 0: continue
                b0 = at(f, z, sx * 1.05); tube(P, [b0, b0 + V((sx * R0 * ln * 1.3, -R0 * 0.55, -R0 * 0.25)), b0 + V((sx * R0 * ln * 2.3, -R0 * 0.2, -R0 * 0.75)), b0 + V((sx * R0 * ln * 2.8, R0 * 0.8, -R0 * 1.0))], [R0 * r, R0 * r * 0.65, R0 * r * 0.4, 0], 4 if lod == 0 else 3, HEAD, 'barbel')
        if lod < 2: row(1.35, 1.75, -0.2, 1.1, 0.4, 0.2, 0.06, 3)
    else:   # the maw: a flared gullet ringed with hooks, and four great mandibles
        pts = [(-0.2, 1.0), (0.55, 1.2), (1.05, 1.42)]
        mn = {0: 9, 1: 7, 2: 5}[lod]; head0 = len(P.v)
        spine(P, [(at(f), R0 * r, R0 * r, R0 * r, HEAD) for f, r in pts], mn, 'head', ends=(False, False), fm=lambda i, k: 'lip' if i == 1 else 'plate%d' % (i % 2))
        spine(P, [(at(1.05), R0 * 1.42, R0 * 1.42, R0 * 1.42, HEAD), (at(0.72), R0 * 0.95, R0 * 0.95, R0 * 0.95, HEAD), (at(0.15), R0 * 0.5, R0 * 0.5, R0 * 0.5, HEAD)], mn, 'mouth', ends=(False, True), tips=(None, at(-0.1)))
        P.body |= set(range(head0, len(P.v)))   # the gullet itself must survive the thinning
        for ring_f, rr, ln, cnt in ((1.05, 1.36, 0.6, {0: 12, 1: 8, 2: 6}[lod]), (0.74, 0.96, 0.45, {0: 8, 1: 5, 2: 0}[lod]), (0.42, 0.66, 0.3, {0: 6, 1: 0, 2: 0}[lod])):
            for k in range(cnt):
                a = 2 * math.pi * (k + 0.5) / cnt; o = side * math.cos(a) + up * math.sin(a); q = at(ring_f) + o * R0 * rr
                spike(P, q, q - o * R0 * ln + d * R0 * ln * 0.55, R0 * 0.1, HEAD, 'teeth')
        for k in range(4):
            a = math.pi / 4 + k * math.pi / 2; o = side * math.cos(a) + up * math.sin(a); w_ = JAW if math.sin(a) < 0 else HEAD
            q = at(0.6) + o * R0 * 1.22
            tube(P, [q, q + d * R0 * 0.75 + o * R0 * 0.5, q + d * R0 * 1.55 + o * R0 * 0.28, q + d * R0 * 1.85 - o * R0 * 0.32], [R0 * 0.3, R0 * 0.22, R0 * 0.13, 0], {0: 5, 1: 3, 2: 3}[lod], w_, 'horn')
            if lod == 0: spike(P, q + d * R0 * 1.0 + o * R0 * 0.35, q + d * R0 * 1.15 - o * R0 * 0.1, R0 * 0.11, w_, 'horn')
        for sx in (-1, 1):
            for k, (f, a) in enumerate(((0.35, 0.55), (-0.05, 0.85), (0.1, 0.25))):
                if lod == 2 and k: continue
                o = V((sx * math.cos(a), 0, 0)) + up * math.sin(a); eye(P, at(f) + o * R0 * 1.2, R0 * (0.13 - 0.02 * k), o, HEAD, 1)
    # ---- fins, sails, spines
    def top_of(x): return pos(x) + V((0, 0, rad(x) * up_ * 0.9))
    if fins == 'ridge':   # a tall ragged sail with a spine to each sweep
        step = {0: 1, 1: 1, 2: 3}[lod]
        for i in range(1, NSEG, step):
            t = (i - 1) / NSEG; hgt = R0 * 1.35 * (1 - 0.65 * t); a = top_of(i); b = top_of(min(NSEG, i + step)); m_ = a.lerp(b, 0.75) + V((0, 0, hgt))
            web(P, [a, a.lerp(m_, 0.55) + V((0, -0.04, 0.02)), m_, b.lerp(m_, 0.35) + V((0, -0.08, -0.04)), b], [segw(i), segw(i), segw(i), segw(i + step), segw(i + step)], 'fin', 0.012)
            if lod < 2: tube(P, [a + V((0, 0, -R0 * 0.1)), a.lerp(m_, 0.55) + V((0, -0.04, 0.03)), m_ + V((0, 0.05, hgt * 0.15))], [R0 * 0.11, R0 * 0.07, 0], 3, segw(i), 'horn')
        for sx in (-1, 1):   # flippers behind the neck
            c = pos(2.2); r = rad(2.2)
            web(P, [c + V((sx * r * 0.8, -0.12, -r * 0.2)), c + V((sx * r * 2.3, 0.1, -r * 0.55)), c + V((sx * r * 2.6, 0.45, -r * 0.75)), c + V((sx * r * 1.8, 0.4, -r * 0.7)), c + V((sx * r * 0.8, 0.3, -r * 0.3))], segw(2.2), 'fin', 0.015)
    if fins == 'spikes':
        for i in range(1, NSEG + 1, 1 if lod < 2 else 2):
            c = pos(i); r = rad(i)
            angs = ((90, 40, 140) if i % 2 else (90,)) if lod == 0 else (90,)
            for ang in angs:
                a = math.radians(ang); o = V((math.cos(a), 0, math.sin(a))); base = c + V((o.x * r * 1.0, 0, o.z * r * up_))
                L_ = R0 * (0.62 if ang == 90 else 0.42) * (1 - 0.55 * (i - 1) / NSEG)
                spike(P, base, base + o * L_ + V((0, L_ * 0.8, 0)), R0 * 0.17 * (1 - 0.5 * (i - 1) / NSEG), segw(i), 'fin', 4 if lod == 0 else 3)
    if fish:
        rays = lod == 0
        def fin(outline, x, mat='fin'):
            web(P, outline, segw(x), mat, 0.008)
        # dorsal and anal far back
        for x, sd, h_ in ((6.9, 1, 1.5), (7.4, -1, 1.2)):
            c = pos(x); r = rad(x) * (up_ if sd > 0 else dn_) * 0.85
            pts = [c + V((0, -0.2, sd * r)), c + V((0, 0.02, sd * (r + R0 * h_))), c + V((0, 0.12, sd * (r + R0 * h_ * 0.65))), c + V((0, 0.26, sd * (r + R0 * h_ * 0.75))), c + V((0, 0.22, sd * r * 0.9))]
            fin(pts, x)
            if rays:
                for j in (1, 3): tube(P, [c + V((0, -0.1 + 0.08 * j, sd * r)), pts[j]], [R0 * 0.07, 0], 3, segw(x), 'finray')
        if hk == 'catfish':   # the tall spined back fin
            c = pos(3.3); r = rad(3.3) * up_ * 0.9
            fin([c + V((0, -0.18, r)), c + V((0, 0.0, r + R0 * 1.6)), c + V((0, 0.18, r + R0 * 0.8)), c + V((0, 0.24, r))], 3.3)
            tube(P, [c + V((0, -0.18, r * 0.9)), c + V((0, -0.02, r + R0 * 1.95))], [R0 * 0.1, 0], 4, segw(3.3), 'horn')
        for sx in (-1, 1):
            for x, sc_ in ((2.1, 1.0), (5.3, 0.65)):
                if lod == 2 and x > 3: continue
                c = pos(x); r = rad(x)
                o = [c + V((sx * r * sx_ * 0.75, -0.08, -r * 0.45)), c + V((sx * (r * 1.3 + R0 * 1.3 * sc_), 0.06, -r * 0.8)), c + V((sx * (r + R0 * 1.0 * sc_), 0.22, -r * 0.85)), c + V((sx * r * sx_ * 0.75, 0.13, -r * 0.45))]
                fin(o, x)
                if rays and x < 3: tube(P, [o[0], o[1]], [R0 * 0.085, 0], 3, segw(x), 'horn' if hk == 'catfish' else 'finray')
        e = cl[-1]; wl = {'seg%d' % NSEG: 1.0}
        tail = [e + V((0, -0.14, R0 * 0.2)), e + V((0, R0 * 1.0, R0 * 1.15)), e + V((0, R0 * 2.0, R0 * 1.7)), e + V((0, R0 * 1.45, R0 * 0.55)), e + V((0, R0 * 1.15, 0)), e + V((0, R0 * 1.45, -R0 * 0.55)), e + V((0, R0 * 2.0, -R0 * 1.6)), e + V((0, R0 * 1.0, -R0 * 1.05)), e + V((0, -0.14, -R0 * 0.2))]
        web(P, tail, wl, 'fin', 0.008)
        if rays:
            for j in (2, 6, 4): tube(P, [e + V((0, -0.08, 0)), tail[j]], [R0 * 0.07, 0], 3, wl, 'finray')
        if hk == 'gar' and lod == 0:   # armoured ridge scales
            for k in range(10):
                x = 1.4 + k * 0.6; c = top_of(x); blade(P, c + V((0, -0.08, -0.012)), c + V((0, 0.13, 0.04)), R0 * 0.6, (0, 0, 1), segw(x), 'mark', lift=0.3)
    wl = {'seg%d' % NSEG: 1.0}; e_ = cl[-1]; dv = (cl[-1] - cl[-2]).normalized()
    if SP.get('rattle'):
        cnt = {0: 5, 1: 4, 2: 2}[lod]; zz = V((0, 0, R0 * 0.2))
        for k in range(cnt):
            sc_ = 1 - k * 0.11; c = e_ + dv * R0 * (0.55 + k * 0.72 * (1 if lod < 2 else 2)) + zz * (1 + k * 0.5)
            ball(P, c, R0 * 0.58 * sc_, R0 * 0.48, R0 * 0.68 * sc_, {0: 6, 1: 5, 2: 4}[lod], 3, wl, 'rattle%d' % (k % 2))
    if SP.get('sting'):
        c = e_ + dv * R0 * 0.3
        if lod < 2: ball(P, c, R0 * 0.6, R0 * 0.8, R0 * 0.55, 6, 4, wl, 'venom')
        tube(P, [c + dv * R0 * 0.4, c + dv * R0 * 1.7 + V((0, 0, R0 * 0.35)), c + dv * R0 * 2.6 + V((0, 0, R0 * 1.3))], [R0 * 0.38, R0 * 0.22, 0], 5 if lod == 0 else 3, wl, 'horn')
    return P

BUILD = {'arthro': build_arthro, 'bird': build_bird, 'serpent': build_serpent}[PLAN]

# ---------------- painted coats ----------------
# Hand-painted vertex colour: each material has a colour and a tint-mask value; on top of that go a top-light / cool
# shadow gradient, occlusion baked from the mesh itself, and a mottle. The eye marker (3/255) is never touched.
from mathutils.bvhtree import BVHTree
from mathutils import noise as MN
def mix(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
def mul(a, k): return tuple(v * k for v in a)
def lighten(a, t): return mix(a, (1.0, 0.94, 0.82), t)
def darken(a, t): return mix(a, (0.05, 0.02, 0.06), t)
EYE = 3 / 255

def material(mat, u, p, n):
    """(colour, mask) of a material at a point. u runs 0..1 along its piece, p and n are in unscaled model space."""
    P_ = PAL; g = lambda k, d=None: P_.get(k, d if d is not None else P_.get('body', (0.3, 0.2, 0.15)))
    if mat == 'eye':
        c = P_['eye']; return (c if max(c) > 0.3 else mix(c, (0.3, 0.14, 0.08), 0.5)), EYE
    if mat == 'pupil': return (0.03, 0.0, 0.0), EYE
    if mat == 'glint': return (1.0, 0.97, 0.9), 0.0
    if mat == 'teeth': return mix((0.55, 0.42, 0.25), (0.98, 0.95, 0.86), min(1, u * 1.6)), 0.0
    if mat == 'fang':
        if PLAN == 'arthro': return mix(darken(g('fang'), 0.2), (0.93, 0.85, 0.66), u ** 1.6), 0.0
        return mix((0.62, 0.5, 0.3), (0.98, 0.95, 0.85), min(1, u * 1.5)), 0.0
    if mat == 'horn':
        h = g('horn', (0.45, 0.36, 0.24)); h = lighten(h, 0.08)
        if PLAN == 'arthro': return mix(h, lighten(h, 0.45), u), 0.0
        return mix(darken(h, 0.35), lighten(h, 0.35), u) if int(u * 8) % 2 == 0 else mix(darken(h, 0.5), lighten(h, 0.15), u), 0.0
    if mat == 'tip': return mix(g('tip', (0.16, 0.1, 0.08)), darken(g('tip', (0.16, 0.1, 0.08)), 0.5), u), 0.15
    if mat == 'barb': return mix(g('leg'), lighten(g('joint', g('body')), 0.28), u), 0.5
    if mat == 'beak':
        b = g('beak'); c = mix(darken(b, 0.18), lighten(b, 0.15), 0.5 + 0.5 * n.z)
        return (mix(c, darken(b, 0.7), max(0, u - 0.55) * 1.9) if NAME != 'crow' else mix(c, (0.3, 0.3, 0.36), max(0, n.z) * 0.5)), 0.0
    if mat == 'steel': return mix((0.22, 0.25, 0.3), (0.82, 0.86, 0.9), max(0, min(1, 0.45 + 0.55 * n.z + (u - 0.5) * 0.5))), 0.0
    if PLAN == 'arthro':
        body, abd, leg, joint, mark = P_['body'], P_['abd'], P_['leg'], P_['joint'], P_['mark']
        if mat == 'mark':
            if NAME == 'spider': return mix((0.62, 0.03, 0.02), (0.98, 0.24, 0.1), max(0, n.z)), 0.15
            return lighten(mark, 0.12), 0.3
        if mat == 'body':
            c = mix(darken(body, 0.25), lighten(body, 0.16), max(0, n.z))
            if NAME in ('crab', 'crawfish', 'scorpion') and MN.noise(p * 18) > 0.22: c = mix(c, mark, 0.6)
            if NAME in ('spider', 'beetle') and abs(p.x) < 0.035 and n.z > 0.5: c = lighten(c, 0.1)
            return c, 1.0
        if mat == 'abd':
            c = mix(darken(abd, 0.2), lighten(abd, 0.14), max(0, n.z))
            if NAME == 'tick':
                m_ = MN.noise(p * 11)
                if m_ > 0.15: c = mix(c, mark, min(1, m_ * 1.6))
                if n.z < -0.2: c = mix(c, (0.62, 0.45, 0.34), 0.5)
            elif NAME in ('crawfish', 'scorpion'):
                if u > 0.75: c = mix(c, joint, 0.55)
            elif NAME == 'crab': c = mix(c, abd, 0.7)
            return c, (0.5 if n.z < -0.4 else 1.0)
        if mat == 'vein': return mix((0.45, 0.05, 0.08), (0.7, 0.3, 0.22), u), 0.3
        if mat == 'tipfan': return mix(abd, P_.get('tip', joint), u ** 1.5), 0.5
        if mat == 'venom': return mix(darken(abd, 0.3), (0.95, 0.5, 0.08), max(0, min(1, 0.5 + n.z * 0.4 + MN.noise(p * 25) * 0.4))), 0.3
        if mat in ('elytra', 'belly'):
            if mat == 'belly': return (mix(abd, joint, 0.4) if NAME == 'crab' else darken(joint, 0.35)), 0.5
            # an oil-on-brass sheen across the wing cases
            h = max(0, min(1, abs(n.x) * 1.1 + u * 0.35))
            c = mix((0.16, 0.46, 0.26), (0.07, 0.2, 0.34), min(1, h * 1.6)) if h < 0.62 else mix((0.07, 0.2, 0.34), (0.3, 0.1, 0.3), (h - 0.62) * 2.6)
            return mix(c, (0.75, 0.8, 0.5), max(0, n.z - 0.86) * 2.0), 1.0
        if mat == 'claw':
            cl_ = P_['claw']; c = mix(darken(cl_, 0.2), lighten(cl_, 0.2), max(0, n.z))
            if MN.noise(p * 22) > 0.3: c = mix(c, mark, 0.6)
            if n.z < -0.3: c = mix(c, joint, 0.7)
            return mix(c, P_.get('tip', c), max(0, u - 0.6) * 1.5 if u > 0.6 else 0), 1.0
        if mat == 'joint': return (mix(joint, (0.55, 0.1, 0.05), 0.5) if NAME == 'spider' else joint), 0.6
        if mat == 'leg': return mix(darken(leg, 0.15), lighten(leg, 0.14), max(0, n.z)), 1.0
        if mat == 'jawm': return mix(body, joint, 0.6 * u), 0.8
        if mat == 'brow': return darken(body, 0.45), 0.8
        if mat == 'feeler': return mix(leg, lighten(joint, 0.2), u), 0.7
        return body, 1.0
    if PLAN == 'bird':
        body, wing, under, head, beak, leg, ruff = (P_[k] for k in ('body', 'wing', 'under', 'head', 'beak', 'leg', 'ruff'))
        sheen = (0.09, 0.12, 0.26) if NAME == 'crow' else None
        if mat == 'body':
            belly = max(0, min(1, -n.z * 0.9 + max(0, -n.y) * 0.35))
            c = mix(body, under, belly * (0.85 if NAME in ('lechuza', 'heron') else 0.5))
            c = mix(c, lighten(body, 0.16), max(0, n.z) * 0.6)
            if HK in ('devil', 'snally'):
                if n.z < -0.25: c = mix(under, lighten(under, 0.2), 1.0 if int((p.y + 2) * 22) % 2 else 0.0)
                elif MN.noise(p * 26) > 0.18: c = darken(c, 0.3)
            else:
                k = MN.noise(Vector((p.x * 22, p.y * 9 - p.z * 14, p.z * 22)))
                c = lighten(c, 0.14) if k > 0.25 else darken(c, 0.22) if k < -0.2 else c
                if NAME in ('lechuza', 'eagle') and MN.noise(p * 34) > 0.42: c = darken(c, 0.55) if NAME == 'lechuza' else lighten(c, 0.2)
            if sheen: c = mix(c, sheen, max(0, n.z) * 0.6)
            return c, 1.0 if n.z > -0.3 else 0.6
        if mat in ('head', 'neck'):
            c = mix(darken(head, 0.12), lighten(head, 0.14), max(0, n.z))
            if HK in ('devil', 'snally') and MN.noise(p * 40) > 0.2: c = darken(c, 0.25)
            if NAME == 'heron' and abs(p.x) > 0.02 and n.z > 0.35: c = (0.07, 0.09, 0.14)
            if sheen: c = mix(c, sheen, max(0, n.z) * 0.6)
            return c, 0.8
        if mat == 'headbare':
            w = MN.noise(p * 38); c = mix(head, darken(head, 0.45), max(0, w) * 1.5); return mix(c, lighten(head, 0.2), max(0, -w)), 0.2
        if mat == 'brow': return darken(head if NAME not in ('eagle',) else (0.7, 0.66, 0.56), 0.4 if NAME != 'lechuza' else 0.6), 0.5
        if mat in ('ruff', 'mane'):
            r = ruff if mat == 'ruff' else darken(ruff, 0.1)
            return mix(darken(r, 0.3), lighten(r, 0.22), u), 0.8
        if mat == 'plume': return (0.07, 0.09, 0.14), 0.4
        if mat == 'hair': return mix(lighten(ruff, 0.1), darken(ruff, 0.5), u), 0.5
        if mat == 'rim': return darken(mix(body, ruff, 0.3), 0.4), 0.6
        if mat == 'face': return mix(P_['face'], mix(P_['face'], body, 0.45), max(0, min(1, math.hypot(p.x * 14, 0.0) - 0.35))), 0.3
        if mat in ('snout', 'muzzle'):
            c = head if mat == 'muzzle' else P_.get('ear', head)
            return mix(c, lighten(c, 0.22), max(0, u - 0.45)), 0.6
        if mat == 'ear': return mix((0.55, 0.22, 0.2), (0.34, 0.13, 0.14), u), 0.4
        if mat == 'earskin': return mix(darken(head, 0.2), lighten(head, 0.1), u), 0.8
        if mat == 'mouth': return (0.45, 0.07, 0.07), 0.2
        if mat == 'tent': return mix(P_['tent'], (0.85, 0.42, 0.48), u ** 1.3), 0.4
        if mat == 'pouch': return mix(P_['pouch'], lighten(P_['pouch'], 0.25), max(0, -n.z) + 0.2 * MN.noise(p * 30)), 0.1
        if mat == 'arm': return mix(mix(wing, under, 0.55), lighten(under, 0.12), max(0, n.z)), 0.9
        if mat == 'membrane':
            far = min(1, abs(p.x) / (1.3 * SP['wing']))
            c = mix(mix(under, (0.5, 0.14, 0.1) if HK != 'snally' else (0.45, 0.42, 0.2), 0.3), darken(wing, 0.1), far * 0.8)
            if u < 0.5: c = lighten(c, 0.08)
            if MN.noise(p * 7) > 0.2: c = darken(c, 0.2)
            return c, 0.8
        if mat == 'wingbone': return lighten(wing, 0.14), 1.0
        # feathers: dark at the root, edged light, and each row its own shade
        kind, odd = mat[:-1], mat[-1] == '1'
        if mat in ('wing0', 'wing1'): kind, odd = 'sec', mat == 'wing1'
        if kind == 'prim':
            c = wing
            if 'blacktips' in PATTERN: c = under
            c = mix(darken(c, 0.05), darken(c, 0.55), u)
            if 'whitetail' in PATTERN: c = mix(wing, darken(wing, 0.45), u)
            if 'paleflight' in PATTERN: c = mix(wing, lighten(under, 0.05), u * 0.6) if odd else mix(wing, darken(wing, 0.45), u)
            if NAME == 'vulture': c = mix((0.42, 0.38, 0.34), darken(wing, 0.4), u * 1.3 if u < 0.7 else 1.0)
            if sheen: c = mix(c, sheen, 0.55 * (1 - u) + (0.25 if odd else 0))
            return (lighten(c, 0.09) if odd else c), 0.6
        if kind == 'sec':
            c = mix(lighten(wing, 0.05), lighten(wing, 0.2), u)
            if NAME == 'vulture': c = mix(wing, (0.62, 0.58, 0.5), u ** 1.4)
            if 'blacktips' in PATTERN: c = mix(wing, under, max(0, u - 0.7) * 3)
            if 'paleflight' in PATTERN: c = mix(wing, lighten(wing, 0.4), u ** 2)
            if NAME == 'lechuza' and u > 0.4 and int(u * 7) % 2: c = darken(c, 0.35)
            if sheen: c = mix(c, sheen, 0.5 * u)
            if n.z < -0.3: c = mix(c, under, 0.35)
            return (darken(c, 0.2) if odd else c), 1.0
        if kind == 'covert':
            c = mix(lighten(wing, 0.02), lighten(wing, 0.3), u ** 1.5)
            if sheen: c = mix(c, sheen, 0.5)
            return (darken(c, 0.16) if odd else c), 1.0
        if kind == 'tailf':
            if 'whitetail' in PATTERN: return mix(head, lighten(head, 0.1), u) if not odd else mul(head, 0.86), 0.2
            c = mix(lighten(wing, 0.08), darken(wing, 0.4), max(0, u - 0.55) * 2.2)
            if NAME == 'lechuza' and int(u * 6) % 2: c = lighten(c, 0.3)
            return (darken(c, 0.18) if odd else c), 0.8
        if mat == 'thigh': return mix(body, under, 0.3), 0.9
        if mat == 'leg': return mix(darken(leg, 0.2), lighten(leg, 0.12), 0.5 + 0.5 * n.z if int(p.z * 45) % 2 else 0.3), 0.2
        if mat == 'hoof': return mix((0.3, 0.24, 0.18), (0.06, 0.04, 0.03), u), 0.0
        return body, 1.0
    # long bodies
    back, side, belly, head, fin, mouth = (P_[k] for k in ('back', 'side', 'belly', 'head', 'fin', 'mouth'))
    pale = lighten(side, 0.45)
    if mat in ('back', 'back2', 'side', 'side2'):
        c = back if mat.startswith('back') else side
        c = mix(c, lighten(c, 0.18), max(0, n.z) * 0.5)
        if mat.endswith('2') and NAME != 'catfish': c = darken(c, 0.085)
        return c, 1.0
    if mat in ('belly0', 'belly1'): return (belly if mat == 'belly0' else darken(belly, 0.17)), 0.5
    if mat == 'belly': return belly, 0.5
    if mat == 'mark':
        c = darken(fin, 0.25) if NAME in ('rattlesnake', 'cottonmouth') else fin
        if NAME == 'hoopsnake': c = (0.11, 0.06, 0.04)
        if NAME == 'serpent': c = darken(back, 0.45)
        return c, 0.7
    if mat == 'edge':
        c = pale if NAME != 'cottonmouth' else mix(side, (0.6, 0.48, 0.24), 0.45)
        if NAME == 'hoopsnake': c = (0.9, 0.62, 0.18)
        return c, 0.6
    if mat == 'head':
        c = mix(head, lighten(head, 0.2), max(0, n.z) * 0.6)
        if MN.noise(p / max(0.05, SP['r']) * 1.4) > 0.25: c = darken(c, 0.25)
        return c, 1.0
    if mat == 'brow': return darken(head, 0.4), 0.9
    if mat in ('mouth', 'tongue'):
        if mat == 'tongue': return (0.62, 0.06, 0.14), 0.2
        if SP['headk'] == 'maw': return mix(mouth, (0.7, 0.16, 0.1), max(0, 1 - u * 1.4)), 0.3
        return mouth, 0.3
    if mat == 'lip':
        if SP['headk'] == 'maw': return mix((0.75, 0.38, 0.3), head, 0.25), 0.4
        return mix(head, belly, 0.45), 0.6
    if mat in ('plate0', 'plate1'):
        c = mix(side, back, 0.65) if mat == 'plate1' else side
        c = mix(darken(c, 0.2), lighten(c, 0.2), max(0, n.z))
        if MN.noise(p * 4.5) > 0.2: c = darken(c, 0.22)
        return c, 1.0
    if mat == 'fin':
        if SP['headk'] == 'maw': return mix(fin, (0.9, 0.82, 0.62), u), 0.3
        c = mix(darken(fin, 0.15), lighten(fin, 0.3), u)
        if NAME == 'serpent': c = mix((0.12, 0.2, 0.2), (0.62, 0.2, 0.14), u)
        if NAME in ('gar',) and MN.noise(p * 14) > 0.2: c = darken(c, 0.5)
        return c, 0.7
    if mat == 'finray': return lighten(fin, 0.22), 0.7
    if mat == 'frill': return mix((0.5, 0.14, 0.1), (0.85, 0.55, 0.2), u ** 2), 0.3
    if mat == 'barbel': return mix(head, lighten(side, 0.35), u), 0.8
    if mat in ('rattle0', 'rattle1'): return ((0.82, 0.7, 0.46) if mat == 'rattle0' else (0.56, 0.42, 0.24)), 0.0
    if mat == 'venom': return mix(side, (0.95, 0.55, 0.1), max(0, min(1, 0.5 + n.z * 0.5))), 0.3
    return side, 1.0

def occlusion(me, reach):
    """How boxed in each vertex is, by rays against the creature's own body."""
    verts = [v.co.copy() for v in me.vertices]; bvh = BVHTree.FromPolygons(verts, [list(p.vertices) for p in me.polygons])
    dirs = []
    for i in range(26):
        z = 1 - 2 * (i + 0.5) / 26; r = math.sqrt(1 - z * z); a = i * 2.39996
        dirs.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    out = []
    for v in me.vertices:
        nr = v.normal; o = v.co + nr * 0.006; hit = tot = 0.0
        for d in dirs:
            c = d.dot(nr)
            if c < 0.2: continue
            tot += c; h = bvh.ray_cast(o, d, reach)
            if h[0] is not None: hit += c * (1 - 0.6 * h[3] / reach)
        a = hit / tot if tot else 0.0
        if o.z < reach: a = a + (1 - a) * 0.3 * (1 - max(0, o.z) / reach)   # the ground shades the underside
        out.append(a)
    return out

MAT = bpy.data.materials.new(NAME + 'Coat'); MAT.use_nodes = True
nt = MAT.node_tree; bsdf = nt.nodes.get('Principled BSDF')
attr = nt.nodes.new('ShaderNodeVertexColor'); attr.layer_name = 'Col'
nt.links.new(attr.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = 0.85
HK = SP.get('head')
REACH = {'arthro': 0.16, 'bird': 0.14, 'serpent': max(0.12, SP.get('r', 0.2) * 1.3)}[PLAN]

def to_object(P, name):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in P.v], [], P.f); me.update()
    assert len(me.polygons) == len(P.f) and not me.validate(), 'bad mesh'
    obj = bpy.data.objects.new(name, me); scene.collection.objects.link(obj)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for poly in me.polygons: poly.use_smooth = True      # shared vertices keep the file small; the game shades flat anyway
    ao = occlusion(me, REACH); nrm = [v.normal.copy() for v in me.vertices]; co = [v.co.copy() for v in me.vertices]
    ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); cache = {}
    for pi, poly in enumerate(me.polygons):
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index; mat = P.fm[pi] or P.m[vi]; key = (vi, mat)
            if key not in cache:
                col, mask = material(mat, P.u[vi], co[vi], nrm[vi])
                if mask != EYE and mat != 'glint':
                    up = nrm[vi].z
                    light = 1.0 + 0.14 * max(0, up) - 0.16 * max(0, -up)
                    light *= 1.0 + 0.07 * MN.noise(co[vi] * 13.0)
                    a = min(1.0, ao[vi]) * (0.4 if mat in ('teeth', 'fang', 'steel') else 0.62)
                    col = (col[0] * light * (1.0 + 0.04 * max(0, up)), col[1] * light, col[2] * light * (1.0 - 0.03 * max(0, up)))
                    col = mix(col, (col[0] * 0.22, col[1] * 0.14, col[2] * 0.3 + 0.015), a)
                    col = tuple(max(0.035, min(1.0, x + 0.018)) for x in col)
                cache[key] = (col, mask)
            col, mask = cache[key]
            ca.data[li].color_srgb = (col[0], col[1], col[2], mask)
    me.color_attributes.active_color = ca
    for v in me.vertices: v.co = S_ @ v.co
    me.update()
    for vi, w in enumerate(P.w):
        tot = sum(w.values())
        for b, val in w.items():
            vg = obj.vertex_groups.get(b) or obj.vertex_groups.new(name=b); vg.add([vi], val / tot, 'REPLACE')
    obj.parent = arm; mod = obj.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
    obj.data.materials.append(MAT)
    return obj

# ---------------- keeping to the budget ----------------
# today's triangle counts (LOD0, 1, 2): the near model may spend up to twice as many, the far ones about the same
TODAY = dict(spider=(656, 460, 244), tick=(616, 420, 244), crab=(700, 460, 318), crawfish=(746, 516, 374), scorpion=(754, 524, 382), beetle=(574, 392, 230),
             vulture=(486, 364, 266), crow=(472, 354, 256), pelican=(472, 354, 256), eagle=(474, 356, 258), heron=(472, 354, 256), lechuza=(520, 376, 278),
             devil=(437, 348, 282), gravebat=(443, 354, 288), snallygaster=(592, 476, 320), serpent=(410, 246, 134), gar=(394, 262, 150), catfish=(400, 272, 140),
             hoopsnake=(330, 198, 110), dustmaw=(426, 264, 120), rattlesnake=(402, 270, 142), cottonmouth=(322, 190, 102))
def shells(me):
    up = list(range(len(me.vertices)))
    def find(i):
        while up[i] != i: up[i] = up[up[i]]; i = up[i]
        return i
    for e in me.edges: up[find(e.vertices[0])] = find(e.vertices[1])
    out = {}
    for p in me.polygons:
        c = out.setdefault(find(p.vertices[0]), dict(tris=0, verts=set())); c['tris'] += len(p.vertices) - 2; c['verts'].update(p.vertices)
    for c in out.values():
        co = [me.vertices[i].co for i in c['verts']]
        c['diag'] = (Vector([max(v[a] for v in co) for a in range(3)]) - Vector([min(v[a] for v in co) for a in range(3)])).length
    return list(out.values())
def count(me): return sum(len(p.vertices) - 2 for p in me.polygons)
def slim(obj, target, lod, eyes, body):
    me = obj.data
    if count(me) <= target: return
    if lod:   # far off, the smallest fittings go first (both of a pair together)
        all_ = shells(me); big = max(c['diag'] for c in all_); n = count(me); drop = set(); sizes = {}
        for c in all_:
            if not (c['verts'] & (eyes | body)): sizes.setdefault(round(c['diag'], 2), []).append(c)
        for d in sorted(sizes):
            if n <= target or d > big * (0.09 if lod == 1 else 0.14): break
            for c in sizes[d]: drop |= c['verts']; n -= c['tris']
        if drop:
            body = {j for j, i in enumerate(i for i in range(len(me.vertices)) if i not in drop) if i in body}   # indices after the cull
            bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
            bmesh.ops.delete(bm, geom=[bm.verts[i] for i in drop], context='VERTS'); bm.to_mesh(me); bm.free(); me.update()
    for attempt in range(3):
        n = count(me)
        if n <= target: break
        eyeset = set()
        ca = me.color_attributes['Col']
        for p in me.polygons:
            for li in p.loop_indices:
                if abs(ca.data[li].color_srgb[3] - EYE) < 0.002: eyeset.add(me.loops[li].vertex_index)
        free = set(); fixed = 0
        for c in shells(me):
            if c['tris'] > (8 if lod == 0 else 4) and not (c['verts'] & (eyeset | body)): free |= c['verts']
            else: fixed += c['tris']
        vg = obj.vertex_groups.new(name='_slim'); vg.add(list(free), 1.0, 'REPLACE')
        mod = obj.modifiers.new('slim', 'DECIMATE'); mod.ratio = max(0.1, (target - 4) / n - 0.03 * attempt); mod.vertex_group = '_slim'; mod.use_symmetry = True; mod.symmetry_axis = 'X'
        mod.use_collapse_triangulate = True
        obj.modifiers.move(len(obj.modifiers) - 1, 0)
        bpy.context.view_layer.objects.active = obj; bpy.ops.object.modifier_apply(modifier=mod.name)
        obj.vertex_groups.remove(obj.vertex_groups['_slim']); me = obj.data

LODS = []; MEASURE = []
for lod in (0, 1, 2):
    rng.seed(11 + lod); part = BUILD(lod)
    if lod == 0: MEASURE = [v * SIZE for v, m in zip(part.v, part.m) if m not in ('feeler', 'plume')]   # whiskers don't count toward size
    o = to_object(part, '%s_LOD%d' % (NAME, lod))
    eyes = {i for i, m in enumerate(part.m) if m in ('eye', 'pupil')}
    slim(o, int(TODAY[NAME][lod] * (1.98 if lod == 0 else 1.15)), lod, eyes, part.body)
    for p in o.data.polygons: p.use_smooth = True
    print('LOD%d tris %d verts %d' % (lod, sum(len(p.vertices) - 2 for p in o.data.polygons), len(o.data.vertices))); LODS.append(o)
zs = [v.z for v in MEASURE]; ys = [v.y for v in MEASURE]; xs = [v.x for v in MEASURE]
HEIGHT = max(zs); LENGTH = max(ys) - min(ys); WIDTH = max(xs) - min(xs)
print('height %.2f length %.2f width %.2f minz %.3f' % (HEIGHT, LENGTH, WIDTH, min(zs)))
# the game scales a creature by its stated length: the bodies hang on the same bones as before, so each keeps the measure it
# has always had (new horns, frills and feather tips must not shrink it)
KEEP = dict(spider=1.455, tick=0.92, crab=1.208, crawfish=1.595, scorpion=1.393, beetle=1.338, vulture=3.448, crow=1.977, pelican=4.438, eagle=3.573, heron=3.448,
            lechuza=3.039, devil=2.841, gravebat=2.361, snallygaster=5.251, serpent=6.445, gar=3.52, catfish=3.104, hoopsnake=3.304, dustmaw=8.785, rattlesnake=2.912, cottonmouth=2.631)

# ---------------- animation ----------------
pbs = arm.pose.bones
REST = {b.name: b.matrix_local.to_3x3() for b in arm_data.bones}
for pb in pbs: pb.rotation_mode = 'QUATERNION'
def G(bone, rx=0.0, ry=0.0, rz=0.0):
    inv = REST[bone].inverted(); q = Quaternion()
    for ax, a in ((Vector((0, 0, 1)), rz), (Vector((0, 1, 0)), ry), (Vector((1, 0, 0)), rx)):
        if a: q = Quaternion(inv @ ax, a) @ q
    return q
def L(bone, x=0.0, y=0.0, z=0.0): return REST[bone].inverted() @ (Vector((x, y, z)) * SIZE)
def rot(b, rx=0, ry=0, rz=0):
    if b in pbs: pbs[b].rotation_quaternion = G(b, rx, ry, rz) @ pbs[b].rotation_quaternion
def loc(b, **k):
    if b in pbs: pbs[b].location = L(b, **k)
def clear_pose():
    for pb in pbs: pb.rotation_quaternion = Quaternion(); pb.location = Vector()
def make_action(name, frames, fn, loop=True):
    act = bpy.data.actions.new(name); act.use_fake_user = True
    arm.animation_data_create(); arm.animation_data.action = act
    for f in range(frames + 1):
        clear_pose(); t = (f % frames) / frames if loop else f / frames; fn(t, f)
        for pb in pbs:
            pb.keyframe_insert('rotation_quaternion', frame=f + 1)
            if pb.name in ('root', 'body'): pb.keyframe_insert('location', frame=f + 1)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name; st = tr.strips.new(name, 1, act); st.name = name
    arm.animation_data.action = None
S = math.sin; Cc = math.cos; TAU = 2 * math.pi
def ease(x): x = max(0, min(1, x)); return x * x * (3 - 2 * x)

# --- arthropods ---
def a_leg(nm, sx, i, phase, swing, lift):
    a = TAU * phase; sw = -Cc(a) * swing; up = max(0.0, -S(a)) * lift
    rot(nm + '.a', rz=sx * sw * 0.8, ry=-sx * up)
    rot(nm + '.b', ry=sx * up * 0.4)
def a_gait(t, swing, lift):
    for nm, sx, i, claw, _ in LEGS:
        if claw: continue
        grp = (i + (0 if sx > 0 else 1)) % 2
        a_leg(nm, sx, i, (t + 0.5 * grp) % 1, swing, lift)
def claws(open_=0.0, raise_=0.0, pinch=0.0):
    for nm, sx, i, claw, _ in LEGS:
        if not claw: continue
        rot(nm + '.a', rx=-raise_, rz=sx * 0.3 * open_); rot(nm + '.b', rx=-raise_ * 0.6); rot(nm + '.c', rz=-sx * (0.4 * open_ - 0.5 * pinch))
def tail_curl(k):
    for i, b in enumerate(('abdomen', 'tail1', 'tail2', 'tail3')): rot(b, rx=-k * (0.25 + 0.1 * i) if SP['tail'] == 'sting' else k * 0.15)
def ar_idle(t, f):
    b = S(TAU * t * 2); rot('abdomen', rx=0.03 * b); rot('jaw', rx=0.1 * max(0, S(TAU * t * 3)))
    for nm, sx, i, claw, _ in LEGS:
        if not claw: rot(nm + '.a', ry=-sx * 0.05 * max(0, S(TAU * t + i)))
    claws(0.3 * max(0, S(TAU * t)), 0.1)
    loc('body', z=0.005 * b)
def ar_walk(t, f): a_gait(t, 0.3, 0.35); claws(0.2, 0.15); loc('body', z=0.01 * S(4 * TAU * t)); rot('body', rz=0.04 * S(TAU * t * 2))
def ar_run(t, f): a_gait(t, 0.45, 0.5); claws(0.1, 0.25); loc('body', z=0.015 * S(4 * TAU * t)); tail_curl(0.1)
def ar_attack(t, f):
    rear = ease(t / 0.3) * (1 - ease((t - 0.7) / 0.3)); strike = ease((t - 0.35) / 0.1) * (1 - ease((t - 0.6) / 0.25))
    rot('body', rx=-0.35 * rear + 0.25 * strike)
    for nm, sx, i, claw, _ in LEGS:
        if not claw and i == 0: rot(nm + '.a', ry=-sx * (0.9 * rear - 0.5 * strike))
        if not claw and i == 3: rot(nm + '.a', ry=sx * 0.2 * rear)
    claws(0.9 * rear * (1 - strike), 0.5 * rear, strike)
    rot('jaw', rx=0.5 * rear - 0.6 * strike)
    if SP['tail'] == 'sting':
        for i, b in enumerate(('tail1', 'tail2', 'tail3')): rot(b, rx=-0.35 * strike)
    loc('root', y=-0.15 * strike)
def ar_death(t, f):
    k = ease(t / 0.5); k2 = ease((t - 0.3) / 0.5)
    for nm, sx, i, claw, _ in LEGS:
        rot(nm + '.a', ry=-sx * 0.9 * k); rot(nm + '.b', ry=-sx * 1.1 * k); rot(nm + '.c', ry=-sx * 0.6 * k)
    rot('root', ry=3.0 * k2 if NAME in ('spider', 'tick', 'crab') else 1.4 * k2)
    loc('root', z=(0.25 if NAME != 'tick' else 0.12) * k2 * 0.8)
    tail_curl(-0.6 * k)
def ar_call(t, f):
    k = ease(t / 0.25) * (1 - ease((t - 0.8) / 0.2)); w = S(TAU * t * 3)
    rot('body', rx=-0.3 * k)
    for nm, sx, i, claw, _ in LEGS:
        if not claw and i <= 1: rot(nm + '.a', ry=-sx * (0.8 - 0.3 * i) * k, rz=sx * 0.2 * k * w)
    claws(1.0 * k, 0.8 * k + 0.2 * k * w)
    rot('jaw', rx=0.4 * k); tail_curl(0.5 * k)

# --- birds: soaring, flapping, a talon dive, a tumble, a call ---
def flap(t, amp, speed=1, glide=0.0):
    a = TAU * t * speed; f_ = S(a) * amp
    for s, sx in (('L', 1), ('R', -1)):
        rot('upperarm.' + s, ry=-sx * (f_ + glide)); rot('forearm.' + s, ry=-sx * (f_ * 0.5 - 0.05)); rot('fpaw.' + s, ry=-sx * f_ * 0.35)
    loc('body', z=-0.05 * S(a) * amp)
def legs_tucked(k=1.0):
    for s in ('L', 'R'): rot('thigh.' + s, rx=1.1 * k); rot('shin.' + s, rx=0.9 * k); rot('foot.' + s, rx=0.6 * k)
def fold():
    roll, tight = (-0.6, 1.16) if SP.get('wade') else (0.15, 1.0)      # the wader tucks its wings down against its flanks
    for s, sx in (('L', 1), ('R', -1)): rot('upperarm.' + s, rz=sx * 1.25 * tight, ry=-sx * roll); rot('forearm.' + s, rz=-sx * 2.5 * tight); rot('fpaw.' + s, rz=sx * 2.2 * tight * tight)
def w_idle(t, f): fold(); rot('neck', rx=0.15 * S(TAU * t), rz=0.1 * S(TAU * t * 0.5)); rot('head', rx=0.1 * S(TAU * t * 2))
def w_walk(t, f, k=1.0):
    fold(); a = TAU * t
    for s, ph in (('L', 0), ('R', math.pi)):
        rot('thigh.' + s, rx=-0.45 * k * S(a + ph)); rot('shin.' + s, rx=0.5 * k * max(0, S(a + ph + 0.8)))
    rot('neck', rx=0.12 * S(2 * a)); loc('body', z=0.015 * S(2 * a))
def w_attack(t, f):
    fold(); k = ease(t / 0.3) * (1 - ease((t - 0.5) / 0.4)); rot('neck', rx=0.9 * k); rot('head', rx=0.4 * k); rot('jaw', rx=0.4 * k)
def w_death(t, f):
    k = ease(t / 0.6); fold(); rot('root', ry=1.5 * k); rot('neck', rx=0.9 * k); loc('root', z=0.05 * k)
def w_call(t, f):
    k = ease(t / 0.2) * (1 - ease((t - 0.85) / 0.15)); flap(t, 0.25 * k, 2, -0.3 * k); rot('neck', rx=-0.5 * k); rot('jaw', rx=0.5 * k)
def b_idle(t, f): flap(t, 0.08, 1, 0.05); legs_tucked(); rot('body', ry=0.12 * S(TAU * t)); rot('neck', rz=0.2 * S(TAU * t)); rot('tail1', rz=0.08 * S(TAU * t))
def b_walk(t, f): flap(t, 0.55, 1); legs_tucked(); rot('neck', rx=0.08 * S(TAU * t * 2))
def b_run(t, f): flap(t, 0.75, 1); legs_tucked(); rot('body', rx=0.12); rot('neck', rx=0.15)
def b_attack(t, f):
    dive = ease(t / 0.35) * (1 - ease((t - 0.75) / 0.25)); grab = ease((t - 0.4) / 0.1) * (1 - ease((t - 0.7) / 0.2))
    for s, sx in (('L', 1), ('R', -1)):
        rot('upperarm.' + s, ry=-sx * (-0.7 * dive + 0.9 * grab), rz=sx * 0.5 * dive); rot('forearm.' + s, ry=sx * 0.5 * dive)
        rot('thigh.' + s, rx=1.1 * (1 - dive) - 0.7 * grab); rot('shin.' + s, rx=0.9 * (1 - dive) - 0.3 * grab)
    rot('body', rx=0.5 * dive - 0.6 * grab); rot('neck', rx=-0.3 * dive); rot('jaw', rx=0.5 * grab)
    loc('root', y=-0.4 * dive, z=-0.5 * dive)
def b_death(t, f):
    k = ease(t / 0.6)
    for s, sx in (('L', 1), ('R', -1)): rot('upperarm.' + s, ry=sx * 0.9 * k, rz=sx * 0.6 * k); rot('forearm.' + s, ry=sx * 1.2 * k)
    legs_tucked(1 - k); rot('root', ry=1.5 * k); rot('neck', rx=0.7 * k); rot('jaw', rx=0.3 * k)
    loc('root', z=0.1 * k)
def b_call(t, f):
    k = ease(t / 0.2) * (1 - ease((t - 0.85) / 0.15))
    flap(t, 0.15 * k, 3, -0.5 * k); legs_tucked(1 - 0.5 * k); rot('neck', rx=-0.6 * k); rot('head', rx=-0.3 * k); rot('jaw', rx=0.6 * k * (0.7 + 0.3 * S(TAU * t * 6)))

# --- serpents and fish: travelling waves ---
SEGS = [b for b in ('seg1', 'seg2', 'seg3', 'seg4', 'seg5', 'seg6', 'seg7', 'seg8', 'seg9', 'seg10') if b in BI]
FISH = SP.get('fins') == 'fish'
def wave(t, amp, speed=1, k=0.9):
    for i, b in enumerate(SEGS):
        g = (i + 1) / len(SEGS)
        rot(b, rz=amp * (0.3 + g) * S(TAU * t * speed - i * k) / (2.0 if i == 0 else 1.0))
    rot('head', rz=-amp * 0.5 * S(TAU * t * speed + 0.6))
def s_idle(t, f):
    wave(t, 0.08, 1, 0.7); rot('head', rx=0.06 * S(TAU * t * 2)); rot('jaw', rx=0.1 * max(0, S(TAU * t * 2)))
    if FISH: loc('root', z=0.03 * S(TAU * t * 2))
def s_walk(t, f): wave(t, 0.22, 1); rot('head', rz=0.0)
def s_run(t, f):
    if SP.get('hoop'): return hoop_roll(t)
    wave(t, 0.32, 1); rot('jaw', rx=0.1)
def hoop_roll(t):
    """The hoop snake takes its tail in its mouth and rolls: every joint curls the body up into a ring standing on
    its edge, and the whole ring turns about its own centre once a cycle, so it rolls forward without sliding."""
    th = TAU / len(SEGS)
    for i, b in enumerate(SEGS): rot(b, rx=th * (0.5 if i == 0 else 1.0))
    rot('head', rx=th * 0.9); rot('jaw', rx=0.5)
    lb = sum((Vector(BI[b][3]) - Vector(BI[b][2])).length for b in SEGS); Rr = lb / TAU
    p0 = Vector(BI['seg1'][2]); C = p0 + Vector((0, 0, Rr)); ph = TAU * t
    R = Matrix.Rotation(ph, 3, 'X'); off = C - R @ C
    pbs['root'].rotation_quaternion = G('root', rx=ph) @ pbs['root'].rotation_quaternion
    loc('root', x=off.x, y=off.y, z=off.z)
def s_attack(t, f):
    coil = ease(t / 0.35) * (1 - ease((t - 0.42) / 0.06)); strike = ease((t - 0.38) / 0.08) * (1 - ease((t - 0.7) / 0.3))
    rot('seg1', rx=0.5 * coil - 0.3 * strike); rot('seg2', rx=-0.3 * coil + 0.2 * strike); rot('head', rx=0.35 * coil - 0.3 * strike)
    rot('jaw', rx=0.9 * ease((t - 0.25) / 0.15) * (1 - ease((t - 0.5) / 0.1)))
    loc('root', y=0.2 * coil - 0.6 * strike)
def s_death(t, f):
    k = ease(t / 0.6); w = (1 - k) * S(TAU * t * 3)
    wave(t, 0.3 * w, 2); rot('root', ry=2.8 * ease((t - 0.2) / 0.6)); rot('jaw', rx=0.4 * k)
    for b in SEGS[:3]: rot(b, rx=-0.15 * k)
    loc('root', z=SP['r'] * 0.6 * k)
def s_call(t, f):
    k = ease(t / 0.25) * (1 - ease((t - 0.85) / 0.15))
    if FISH:
        wave(t, 0.15 * k, 3); rot('head', rx=-0.2 * k); rot('jaw', rx=0.6 * k); loc('root', z=0.2 * k)
    else:
        rot('seg1', rx=-0.35 * k); rot('seg2', rx=-0.2 * k); rot('head', rx=0.35 * k, rz=0.15 * k * S(TAU * t * 4)); rot('jaw', rx=0.8 * k)
        wave(t, 0.06, 2)

CL_ = {'arthro': (ar_idle, ar_walk, ar_run, ar_attack, ar_death, ar_call), 'bird': ((w_idle, w_walk, lambda t, f: w_walk(t, f, 1.5), w_attack, w_death, w_call) if SP.get('wade') else (b_idle, b_walk, b_run, b_attack, b_death, b_call)),
       'serpent': (s_idle, s_walk, s_run, s_attack, s_death, s_call)}[PLAN]
FR = {'arthro': (48, 16, 10, 18, 26, 48), 'bird': (72, 18, 12, 20, 30, 48), 'serpent': (60, 28, 18, 20, 32, 60)}[PLAN]
for nm, fn, fr in zip(('idle', 'walk', 'run', 'attack', 'death', 'howl'), CL_, FR):
    make_action(nm, fr, fn, loop=nm in ('idle', 'walk', 'run'))

# Blender 5.1 only writes the colour's alpha (our tint mask) if the material reads it: wire it up for the export alone
alink = MAT.node_tree.links.new(attr.outputs['Alpha'], bsdf.inputs['Alpha'])
bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True)
for o in LODS: o.select_set(True)
kw = dict(filepath=os.path.join(OUT, NAME + '_raw.glb'), export_format='GLB', use_selection=True, export_animations=True, export_skins=True,
          export_animation_mode='NLA_TRACKS', export_yup=True, export_apply=False, export_force_sampling=True, export_optimize_animation_size=True,
          export_def_bones=False, export_morph=False, export_cameras=False, export_lights=False)
try: bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
except TypeError: bpy.ops.export_scene.gltf(**kw)
MAT.node_tree.links.remove(alink)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, NAME + '.blend'))
json.dump(dict(height=HEIGHT, length=KEEP.get(NAME, max(LENGTH, WIDTH if PLAN == 'bird' else 0)), stride=SP.get('stride', 1.0), ref=SP.get('ref', 0x808080), style=PLAN, fly=1 if PLAN == 'bird' and not SP.get('wade') else 0),
          open(os.path.join(OUT, NAME + '_meta.json'), 'w'))
print('EXPORTED', NAME)
