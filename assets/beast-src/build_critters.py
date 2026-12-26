# The rest of Sundown Reach's creatures, built in headless Blender: arthropods (spider, tick, crab, crawfish, scorpion),
# birds (vulture, crow, pelican, the Jersey Devil) and long bodies (lake serpent, alligator gar, catfish). Each body plan
# has its own skeleton; every creature gets the same six clip names the game's beast player drives (idle, walk, run,
# attack, death, call), three levels of detail, flat-shaded coat colours and a tint mask for regional colours.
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
SP = SPECS[NAME]; PLAN = SP['plan']; SIZE = SP['size']; PAL = SP['pal']; PATTERN = SP.get('pattern', [])

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene; scene.render.fps = 24

# ---------------- mesh helpers ----------------
class Part:
    def __init__(s): s.v, s.w, s.f, s.c = [], [], [], []
    def add(s, p, w): s.v.append(Vector(p)); s.w.append(w); return len(s.v) - 1
    def face(s, idx, tag): s.f.append(idx); s.c.append(tag)
def loft(P, rings, tag_fn, cap0=True, cap1=True):
    ids = [[P.add(p, w) for p in pts] for pts, w in rings]; n = len(ids[0])
    for r in range(len(ids) - 1):
        a, b = ids[r], ids[r + 1]
        for k in range(n): k2 = (k + 1) % n; P.face([a[k], a[k2], b[k2], b[k]], tag_fn(r, k, n))
    if cap0:
        c = sum((P.v[i] for i in ids[0]), Vector()) / n; ci = P.add(c, rings[0][1])
        for k in range(n): P.face([ci, ids[0][(k + 1) % n], ids[0][k]], tag_fn(-1, k, n))
    if cap1:
        c = sum((P.v[i] for i in ids[-1]), Vector()) / n; ci = P.add(c, rings[-1][1])
        for k in range(n): P.face([ci, ids[-1][k], ids[-1][(k + 1) % n]], tag_fn(len(ids), k, n))
    return ids
def ring_axis(center, axis, r, n, rx=None, up=Vector((0, 0, 1)), phase=0.0):
    axis = Vector(axis).normalized(); side = axis.cross(up)
    if side.length < 1e-4: side = axis.cross(Vector((0, 1, 0)))
    side.normalize(); fwd = side.cross(axis).normalized(); rx = rx or r
    return [tuple(Vector(center) + side * (rx * math.cos(2 * math.pi * k / n + phase)) + fwd * (r * math.sin(2 * math.pi * k / n + phase))) for k in range(n)]
def ellipsoid(P, c, rx, ry, rz, nu, nv, w, tag_fn):
    """Ellipsoid along y as a loft of rings (tag_fn(ring, k, n, pos))."""
    rings = []
    for i in range(1, nv):
        t = i / nv; a = math.pi * t; y = c[1] - ry * math.cos(a); s = math.sin(a)
        rings.append(([(c[0] + rx * s * math.sin(2 * math.pi * k / nu), y, c[2] + rz * s * math.cos(2 * math.pi * k / nu)) for k in range(nu)], w if isinstance(w, dict) else w(y)))
    loft(P, rings, tag_fn, cap0=True, cap1=True)
def tube(P, pts, r0, r1, n, w, tag, cap=True, rads=None):
    rings = []
    for i, c in enumerate(pts):
        nxt = pts[min(i + 1, len(pts) - 1)]; prv = pts[max(i - 1, 0)]
        r = rads[i] if rads else r0 + (r1 - r0) * i / max(1, len(pts) - 1)
        rings.append((ring_axis(c, Vector(nxt) - Vector(prv), r, n), w[i] if isinstance(w, list) else w))
    loft(P, rings, lambda r, k, nn: tag if isinstance(tag, str) else tag(r, k, nn), cap0=False, cap1=cap)
def cone(P, base_c, tip, r, n, w, tag):
    ax = Vector(tip) - Vector(base_c); ids = [P.add(p, w) for p in ring_axis(base_c, ax, r, n)]; ti = P.add(tip, w)
    for k in range(n): P.face([ids[k], ids[(k + 1) % n], ti], tag)
    c = P.add(base_c, w)
    for k in range(n): P.face([c, ids[(k + 1) % n], ids[k]], tag)
def panel(P, pts, w, tag, thick=0.012):
    """A thin two-sided plate from a polygon (wings, fins, tail fans)."""
    n = len(pts); nrm = (Vector(pts[1]) - Vector(pts[0])).cross(Vector(pts[2]) - Vector(pts[0])).normalized() * thick
    a = [P.add(Vector(p) + nrm, w if isinstance(w, dict) else w[i]) for i, p in enumerate(pts)]
    b = [P.add(Vector(p) - nrm, w if isinstance(w, dict) else w[i]) for i, p in enumerate(pts)]
    for k in range(1, n - 1): P.face([a[0], a[k], a[k + 1]], tag); P.face([b[0], b[k + 1], b[k]], tag)
    for k in range(n): k2 = (k + 1) % n; P.face([a[k], b[k], b[k2], a[k2]], tag)
def blend(*pairs):
    d = {}
    for b, w in pairs: d[b] = d.get(b, 0) + w
    return d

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
def build_arthro(lod):
    P = Part(); nu = {0: 10, 1: 7, 2: 5}[lod]; nv = {0: 8, 1: 6, 2: 4}[lod]; nl = {0: 5, 1: 4, 2: 3}[lod]
    bx, by, bz = SP['body']; H = BI['body'][2][2]; ax, ay, az = SP['abdr']
    ellipsoid(P, (0, -by * 0.2, H), bx, by * 0.85, bz, nu, nv, {'body': 1.0}, lambda r, k, n: 'body')
    ay0 = BI['abdomen'][2][1]
    if SP['abd'] == 'bulb':
        ellipsoid(P, (0, ay0 + ay * 0.95, H + az * 0.55), ax, ay, az, nu, nv, {'abdomen': 1.0}, lambda r, k, n: 'abd:%d:%d:%d' % (r, k, n))
    elif SP['abd'] == 'flat':
        ellipsoid(P, (0, ay0 + ay * 0.85, H + 0.02), ax, ay, az, nu, nv, {'abdomen': 1.0}, lambda r, k, n: 'abd:%d:%d:%d' % (r, k, n))
    elif SP['abd'] == 'tuck':
        ellipsoid(P, (0, ay0 - 0.02, H - bz * 0.7), ax, ay, az, max(5, nu - 3), max(4, nv - 2), {'abdomen': 1.0}, lambda r, k, n: 'abd:0:0:1')
    else:   # a segmented tail: crawfish fan, scorpion sting
        pts = TAILPTS; segs = ['abdomen', 'tail1', 'tail2', 'tail3']
        rings = []; m = {0: 9, 1: 6, 2: 3}[lod]
        start = Vector((0, ay0 - 0.02, H))
        all_pts = [start] + pts
        for i in range(len(all_pts)):
            c = all_pts[i]; nxt = all_pts[min(i + 1, len(all_pts) - 1)]; prv = all_pts[max(i - 1, 0)]
            r = ax * (1.0 - 0.55 * i / (len(all_pts) - 1)); w = {segs[max(0, min(3, i - 1))]: 1.0}
            rings.append((ring_axis(c, nxt - prv, r * 0.75, max(5, nu - 2), rx=r), w))
        loft(P, rings, lambda r, k, n: 'abd:%d:%d:%d' % (r, k, n), cap0=True, cap1=True)
        end = all_pts[-1]; dirv = (all_pts[-1] - all_pts[-2]).normalized()
        if SP['tail'] == 'fan':
            for sx in (-1, 0, 1):
                panel(P, [end, end + Vector((sx * 0.09 - 0.05, 0.02, 0)), end + dirv * 0.16 + Vector((sx * 0.1, 0, 0)), end + Vector((sx * 0.09 + 0.05, 0.02, 0))], {'tail3': 1.0}, 'tip', 0.008)
        else:
            bulb = end + dirv * 0.05
            ellipsoid(P, tuple(bulb), 0.05, 0.06, 0.05, 6, 4, {'tail3': 1.0}, lambda r, k, n: 'abd:0:0:1')
            cone(P, bulb + dirv * 0.04, bulb + dirv * 0.06 + Vector((0, -0.12, -0.06)), 0.018, 4, {'tail3': 1.0}, 'tip')
    # eyes and fangs
    if lod < 2:
        for sx in (-1, 1):
            for e in ((0.05, 0.0), (0.09, 0.03)) if NAME == 'spider' else ((0.07, 0.02),):
                c = Vector((sx * e[0] * (bx / 0.22), -by * 0.95, H + bz * 0.55 + e[1]))
                if SP['claws']: c = Vector((sx * bx * 0.35, -by * 1.0, H + bz * 0.9)); cone(P, c - Vector((0, 0, 0.04)), c, 0.012, 3, {'body': 1.0}, 'leg')
                ellipsoid(P, tuple(c), 0.022, 0.022, 0.022, 5, 3, {'body': 1.0}, lambda r, k, n: 'eye')
    for sx in (-1, 1):
        c = Vector((sx * 0.04, -by * 1.0, H - bz * 0.3)); cone(P, c, c + Vector((sx * 0.01, -0.05, -0.12)) * (0.7 if SP['claws'] else 1.0), 0.03, 4, {'jaw': 1.0}, 'fang')
    if SP.get('horn'):   # 0.57: a rhinoceros beetle's horn
        c = Vector((0, -by * 0.95, H + bz * 0.5)); tube(P, [c, c + Vector((0, -0.12, 0.08)), c + Vector((0, -0.18, 0.22)), c + Vector((0, -0.14, 0.3))], 0.045, 0.01, 4, {'body': 1.0}, 'horn')
    # legs
    for nm, sx, i, claw, (b, k, wr, tp) in LEGS:
        if claw:
            tube(P, [b, k, wr], 0.035, 0.05, nl, [{nm + '.a': 1}, blend((nm + '.a', 0.5), (nm + '.b', 0.5)), {nm + '.b': 1}], 'leg', cap=False)
            d = (tp - wr).normalized()
            ellipsoid(P, tuple(wr + d * 0.07), 0.075, 0.1, 0.05, max(5, nu - 3), max(4, nv - 2), {nm + '.c': 1.0}, lambda r, kk, n: 'claw')
            for side in (-1, 1):
                b0 = wr + d * 0.15 + Vector((side * 0.035 * sx, 0, 0)); cone(P, b0, b0 + d * 0.14 + Vector((side * 0.02 * sx, 0, 0)), 0.03, 4, {nm + '.c': 1.0}, 'tip')
        else:
            r0 = SP.get('legr') or (0.025 if NAME == 'tick' else 0.05 if SP['claws'] else 0.04)
            tube(P, [b, k, wr, tp], r0, r0 * 0.4, nl, [{nm + '.a': 1}, blend((nm + '.a', 0.5), (nm + '.b', 0.5)), blend((nm + '.b', 0.5), (nm + '.c', 0.5)), {nm + '.c': 1}],
                 lambda r, kk, n: 'joint' if r == 1 else 'leg', cap=True)
    return P

def build_bird(lod):
    P = Part(); nu = {0: 9, 1: 7, 2: 5}[lod]; nv = {0: 7, 1: 5, 2: 4}[lod]
    BH = BI['body'][2][2]; wk = SP['wing']
    def bw(y): return {'body': 1.0} if y > -0.12 else blend(('body', 0.6), ('neck', 0.4))
    ellipsoid(P, (0, 0.03, BH), 0.15, 0.3, 0.14, nu, nv, bw, lambda r, k, n: 'body:%d' % r)
    n0, n1 = Vector(BI['neck'][2]), Vector(BI['neck'][3])
    tube(P, [n0, (n0 + n1) / 2, n1], 0.07, 0.05, max(4, nu - 3), [{'neck': 1}, {'neck': 1}, {'head': 1}], 'neck' if SP['head'] != 'bare' else 'headbare', cap=False)
    HK = SP['head']
    hc = n1 + Vector((0, -0.04, 0.02)); hs = {'devil': 1.15, 'snally': 1.2, 'owl': 1.55, 'bat': 1.05}.get(HK, 1.0)
    if HK == 'owl':   # a big round head with a flat, pale face disc
        ellipsoid(P, tuple(hc), 0.07 * hs, 0.065 * hs, 0.07 * hs, max(5, nu - 2), max(4, nv - 2), {'head': 1.0}, lambda r, k, n: 'head')
        ellipsoid(P, tuple(hc + Vector((0, -0.06 * hs, 0.0))), 0.068 * hs, 0.022 * hs, 0.074 * hs, max(5, nu - 2), max(4, nv - 2), {'head': 1.0}, lambda r, k, n: 'face')
    else:
        ellipsoid(P, tuple(hc), 0.065 * hs, 0.08 * hs, 0.065 * hs, max(5, nu - 2), max(4, nv - 2), {'head': 1.0}, lambda r, k, n: 'headbare' if HK == 'bare' else 'head')
    if 'ruff' in PATTERN:
        tube(P, [n0 + Vector((0, 0.02, -0.02)), n0 + Vector((0, -0.04, 0.04))], 0.11, 0.08, max(5, nu - 2), {'body': 1.0}, 'ruff', cap=False)
    bk = SP['beak']; b0 = hc + Vector((0, -0.06 * hs, 0.0))
    if HK == 'bat':   # a pug snout, fangs and great ears
        tube(P, [b0, b0 + Vector((0, -0.05, -0.01))], 0.04, 0.03, max(4, nu - 4), {'head': 1.0}, 'head')
        for sx in (-1, 1):
            cone(P, hc + Vector((sx * 0.035, -0.01, 0.04)), hc + Vector((sx * 0.08, 0.03, 0.15)), 0.03, 4, {'head': 1.0}, 'ear')
            cone(P, b0 + Vector((sx * 0.015, -0.04, -0.02)), b0 + Vector((sx * 0.014, -0.045, -0.06)), 0.007, 3, {'head': 1.0}, 'fang')
        j0 = b0 + Vector((0, 0, -0.03)); cone(P, j0, j0 + Vector((0, -0.05, -0.01)), 0.025, 4, {'jaw': 1.0}, 'head')
    elif HK == 'snally':   # a long steel beak lined with teeth, tentacles hanging from under it, swept-back horns
        cone(P, b0, b0 + Vector((0, -0.16 * bk, -0.03 - 0.02 * bk)), 0.04, 5, {'head': 1.0}, 'beak')
        j0 = b0 + Vector((0, 0, -0.03)); cone(P, j0, j0 + Vector((0, -0.14 * bk, -0.04)), 0.03, 5, {'jaw': 1.0}, 'beak')
        if lod < 2:
            for k in range(5):
                tt = 0.15 + k * 0.15; c = b0 + Vector((0, -0.16 * bk * tt, -0.02 - 0.02 * bk * tt))
                for sx in (-1, 1): cone(P, c + Vector((sx * 0.02 * (1 - tt), 0, 0)), c + Vector((sx * 0.02 * (1 - tt), 0, -0.025)), 0.006, 3, {'head': 1.0}, 'teeth')
        nt_ = 6 if lod == 0 else 4 if lod == 1 else 2
        for k in range(nt_):
            a = math.pi * (0.15 + 0.7 * k / max(1, nt_ - 1)); sx = math.cos(a)
            t0 = b0 + Vector((sx * 0.035, -0.04, -0.035)); w_ = {'head': 0.4, 'jaw': 0.6}
            tube(P, [t0, t0 + Vector((sx * 0.03, -0.02, -0.12)), t0 + Vector((sx * 0.05, 0.02, -0.24))], 0.012, 0.004, 3, w_, 'tent', cap=True)
        for sx in (-1, 1): cone(P, hc + Vector((sx * 0.04, 0.03, 0.04)), hc + Vector((sx * 0.06, 0.2, 0.1)), 0.016, 4, {'head': 1.0}, 'horn')
    elif HK == 'raptor':   # a heavy hooked bill
        cone(P, b0, b0 + Vector((0, -0.13 * bk, -0.06)), 0.032, 5, {'head': 1.0}, 'beak')
        j0 = b0 + Vector((0, 0, -0.025)); cone(P, j0, j0 + Vector((0, -0.09 * bk, -0.03)), 0.022, 4, {'jaw': 1.0}, 'beak')
    elif HK == 'owl':   # a short hooked bill set in the face disc
        bb = hc + Vector((0, -0.1 * hs * 0.75, -0.01)); cone(P, bb, bb + Vector((0, -0.03, -0.04)), 0.014, 4, {'head': 1.0}, 'beak')
    elif HK == 'devil':   # a horse's muzzle
        tube(P, [b0, b0 + Vector((0, -0.12, -0.03))], 0.05, 0.035, max(4, nu - 4), {'head': 1.0}, 'head')
        for sx in (-1, 1): cone(P, hc + Vector((sx * 0.04, 0.02, 0.05)), hc + Vector((sx * 0.07, 0.1, 0.16)), 0.018, 4, {'head': 1.0}, 'horn')
    else:
        cone(P, b0, b0 + Vector((0, -0.16 * bk, -0.02 - 0.02 * bk)), 0.03, 4, {'head': 1.0}, 'beak')
        j0 = b0 + Vector((0, 0, -0.025)); cone(P, j0, j0 + Vector((0, -0.14 * bk, -0.03)), 0.024, 4, {'jaw': 1.0}, 'pouch' if 'pouch' in PATTERN else 'beak')
    if lod < 2:
        if HK == 'owl':   # big dark eyes forward in the disc
            for sx in (-1, 1): ellipsoid(P, tuple(hc + Vector((sx * 0.03 * hs, -0.085 * hs, 0.012 * hs))), 0.02 * hs * 0.7, 0.01, 0.02 * hs * 0.7, 5, 3, {'head': 1.0}, lambda r, k, n: 'eye')
        else:
            for sx in (-1, 1): ellipsoid(P, tuple(hc + Vector((sx * 0.055 * hs, -0.03, 0.02))), 0.015, 0.015, 0.015, 5, 3, {'head': 1.0}, lambda r, k, n: 'eye')
    # wings: three panels per side on the arm bones, the hand panel fingered into primaries
    for s, sx in (('L', 1), ('R', -1)):
        a, b = Vector(BI['upperarm.' + s][2]), Vector(BI['upperarm.' + s][3]); c, d = Vector(BI['forearm.' + s][3]), Vector(BI['fpaw.' + s][3])
        chord = 0.26 * wk
        panel(P, [a + Vector((0, -0.03, 0)), b + Vector((0, -0.04, 0)), b + Vector((0, chord, -0.01)), a + Vector((0, chord * 0.9, -0.01))],
              [{'upperarm.' + s: 1}, {'upperarm.' + s: 0.5, 'forearm.' + s: 0.5}, {'upperarm.' + s: 0.5, 'forearm.' + s: 0.5}, {'upperarm.' + s: 1}], 'wing:%d' % 0)
        panel(P, [b + Vector((0, -0.04, 0)), c + Vector((0, -0.04, 0)), c + Vector((0, chord * 0.95, -0.01)), b + Vector((0, chord, -0.01))],
              [{'upperarm.' + s: 0.5, 'forearm.' + s: 0.5}, {'forearm.' + s: 0.5, 'fpaw.' + s: 0.5}, {'forearm.' + s: 0.5, 'fpaw.' + s: 0.5}, {'upperarm.' + s: 0.5, 'forearm.' + s: 0.5}], 'wing:1')
        if 'membrane' in PATTERN or lod == 2:
            panel(P, [c + Vector((0, -0.04, 0)), d, c + Vector((0, chord * 0.95, -0.01))], [{'forearm.' + s: 0.5, 'fpaw.' + s: 0.5}, {'fpaw.' + s: 1}, {'forearm.' + s: 0.5, 'fpaw.' + s: 0.5}], 'wing:2')
        else:
            nf = 5 if lod == 0 else 3
            for f in range(nf):
                t = f / (nf - 1); root_ = c.lerp(d, t * 0.85) + Vector((0, chord * 0.25 * (1 - t), -0.01))
                tip = root_ + Vector((sx * (0.12 + 0.08 * t) * wk, 0.16 * wk * (1 - t) + 0.06, -0.01))
                wv = {'fpaw.' + s: 1.0} if t > 0.3 else {'forearm.' + s: 0.4, 'fpaw.' + s: 0.6}
                panel(P, [root_ + Vector((0, -0.03, 0)), tip, root_ + Vector((0, 0.05, 0))], wv, 'wing:3')
    # tail
    t0, t1 = Vector(BI['tail1'][2]), Vector(BI['tail1'][3])
    if SP['head'] in ('devil', 'snally'):
        t2 = Vector(BI['tail2'][3]); tube(P, [t0, t1, t2], 0.04, 0.012, 4, [{'tail1': 1}, blend(('tail1', 0.5), ('tail2', 0.5)), {'tail2': 1}], 'body:0')
        cone(P, t2, t2 + Vector((0, 0.08, -0.04)), 0.04, 3, {'tail2': 1.0}, 'horn')
    else:
        w_ = 0.14 * SP['tailk']
        panel(P, [t0 + Vector((-0.05, 0, 0)), t0 + Vector((0.05, 0, 0)), t1 + Vector((w_, 0.04, 0)), t1 + Vector((-w_, 0.04, 0))], {'tail1': 1.0}, 'wing:3')
    # legs and feet
    for s, sx in (('L', 1), ('R', -1)):
        p0, p1, p2, p3 = [Vector(BI[b][2]) for b in ('thigh.' + s, 'shin.' + s, 'foot.' + s)] + [Vector(BI['foot.' + s][3])]
        tube(P, [p0, p1, p2], 0.035, 0.015, 4, [{'thigh.' + s: 1}, blend(('thigh.' + s, 0.5), ('shin.' + s, 0.5)), {'shin.' + s: 1}], 'leg')
        for d in ((-0.05, -0.08), (0.0, -0.1), (0.05, -0.08), (0.0, 0.06)):
            cone(P, p2 + Vector((0, 0, 0.01)), Vector((p2.x + d[0], p2.y + d[1], 0.0)), 0.012, 3, {'foot.' + s: 1.0}, 'leg')
    return P

def build_serpent(lod):
    P = Part(); n = {0: 9, 1: 7, 2: 5}[lod]; R0 = SP['r']; cl = CL; NSEG = len(cl) - 2
    step = 1 if lod == 0 else 2
    rings = []
    hk = SP['headk']
    for i in range(1, len(cl), step if lod else 1):
        if i == len(cl) - 1 or i % step == 1 or lod == 0:
            t = (i - 1) / (len(cl) - 2)
            r = R0 * (1.0 if t < 0.12 else max(0.12, 1.0 - (t - 0.12) * 1.0))
            if hk in ('gar', 'catfish'): r = R0 * (0.9 if t < 0.2 else max(0.15, 1.0 - (t - 0.2) * 1.05))
            c = cl[i]; nxt = cl[min(i + 1, len(cl) - 1)]; prv = cl[max(i - 1, 1)]
            if i == 1: w = blend(('head', 0.5), ('seg1', 0.5))
            else: w = blend(('seg%d' % max(1, i - 1), 0.5), ('seg%d' % min(NSEG, i), 0.5)) if i <= NSEG else {'seg%d' % NSEG: 1.0}
            rings.append((ring_axis(c, nxt - prv, r * (0.85 if hk == 'catfish' else 1.0), n, rx=r * (1.15 if hk == 'catfish' else 1.0)), w))
    loft(P, rings, lambda r, k, nn: 'body:%d:%d:%d' % (r, k, nn), cap0=False, cap1=True)
    # head
    h0, h1 = cl[1], cl[0]; d = (h1 - h0).normalized()
    if hk == 'horse':
        pts = [h0, h0 + d * R0 * 0.9 + Vector((0, 0, R0 * 0.15)), h0 + d * R0 * 2.0, h0 + d * R0 * 2.8 + Vector((0, 0, -R0 * 0.15))]
        rads = [R0, R0 * 0.9, R0 * 0.62, R0 * 0.4]
    elif hk == 'gar':
        pts = [h0, h0 + d * R0 * 1.2, h0 + d * R0 * 3.0, h0 + d * R0 * 5.0]; rads = [R0, R0 * 0.7, R0 * 0.35, R0 * 0.18]
    elif hk == 'snake':
        pts = [h0, h0 + d * R0 * 1.3, h0 + d * R0 * 2.6, h0 + d * R0 * 3.3]; rads = [R0 * 0.95, R0 * 1.3, R0 * 1.0, R0 * 0.5]
    elif hk == 'maw':   # a flared, open ring of a mouth
        pts = [h0, h0 + d * R0 * 0.6, h0 + d * R0 * 1.1]; rads = [R0 * 1.0, R0 * 1.2, R0 * 1.45]
    else:
        pts = [h0, h0 + d * R0 * 0.8, h0 + d * R0 * 1.5]; rads = [R0 * 1.05, R0 * 1.0, R0 * 0.75]
    fl = {'catfish': (0.7, 1.3), 'snake': (0.62, 1.25)}.get(hk, (0.85, 1.0))
    rings = [(ring_axis(p, d, rads[i] * fl[0], n, rx=rads[i] * fl[1]), {'head': 1.0}) for i, p in enumerate(pts)]
    loft(P, rings, lambda r, k, nn: 'head', cap0=False, cap1=hk != 'maw')
    if hk == 'maw':   # the throat set back inside the ring, and rings of hooked teeth pointing in
        th = h0 + d * R0 * 0.35; ids = [P.add(q, {'head': 1.0}) for q in ring_axis(th, d, R0 * 0.8, n)]; ci = P.add(th, {'head': 1.0})
        for k in range(n): P.face([ci, ids[k], ids[(k + 1) % n]], 'mouth')
        lip = [(ring_axis(pts[-1], d, rads[-1] * 0.98, n), {'head': 1.0}), (ring_axis(th, d, R0 * 0.8, n), {'head': 1.0})]
        loft(P, lip, lambda r, k, nn: 'mouth', cap0=False, cap1=False)
        nt_ = 10 if lod == 0 else 7 if lod == 1 else 0
        for ring_, rr, ln in ((pts[-1], rads[-1] * 0.92, 0.45), (h0 + d * R0 * 0.75, R0 * 1.05, 0.35)):
            for q in ring_axis(ring_, d, rr, nt_) if nt_ else []:
                q = Vector(q); cone(P, q, q + (ring_ - q) * ln + d * R0 * 0.12, R0 * 0.07, 3, {'head': 1.0}, 'teeth')
    tip = pts[-1]
    if hk != 'maw':
        jw = [h0 + Vector((0, 0, -R0 * (0.3 if hk == 'snake' else 0.45))), tip + Vector((0, 0, -rads[-1] * (0.4 if hk == 'snake' else 0.9)))]
        tube(P, jw, R0 * (0.35 if hk == 'snake' else 0.45), rads[-1] * 0.5, max(4, n - 3), {'jaw': 1.0}, 'mouth')
    if hk == 'snake' and lod < 2:   # a forked tongue
        for sx in (-1, 1): cone(P, tip + Vector((0, 0, -R0 * 0.1)), tip + d * R0 * 1.2 + Vector((sx * R0 * 0.25, 0, -R0 * 0.1)), R0 * 0.06, 3, {'jaw': 1.0}, 'mouth')
    if lod < 2 and hk != 'maw':
        for sx in (-1, 1):
            e = h0 + d * R0 * (0.9 if hk != 'gar' else 0.7) + Vector((sx * R0 * {'catfish': 1.1, 'snake': 1.0}.get(hk, 0.75), 0, R0 * (0.3 if hk == 'snake' else 0.45)))
            ellipsoid(P, tuple(e), R0 * 0.16, R0 * 0.16, R0 * 0.16, 5, 3, {'head': 1.0}, lambda r, k, nn: 'eye')
        if hk == 'catfish':
            for sx in (-1, 1):
                for zz, ln in ((0.1, 0.9), (-0.25, 0.5)):
                    b0 = tip + Vector((sx * R0 * 0.8, 0, R0 * zz)); tube(P, [b0, b0 + Vector((sx * R0 * ln, -R0 * 0.5, -R0 * 0.4)), b0 + Vector((sx * R0 * ln * 1.6, -R0 * 0.3, -R0 * 0.9))], R0 * 0.07, R0 * 0.02, 3, {'head': 1.0}, 'fin')
        if hk in ('horse', 'gar'):
            for sx in (-1, 1):
                for t in (0.3, 0.6, 0.85):
                    b0 = h0.lerp(tip, t) + Vector((sx * rads[1] * 0.7, 0, -R0 * 0.25)); cone(P, b0, b0 + Vector((0, 0, -R0 * 0.25)), R0 * 0.06, 3, {'head': 1.0}, 'teeth')
    # fins and ridges
    fins = SP['fins']
    for i in range(2, NSEG + 1, 1 if lod == 0 else 2):
        c = cl[i]; t = (i - 1) / NSEG; r = R0 * max(0.15, 1.0 - max(0, t - 0.12))
        wseg = {'seg%d' % (i - 1): 1.0}
        if fins == 'ridge' and t < 0.9:
            panel(P, [c + Vector((0, -0.15, r * 0.9)), c + Vector((0, 0.18, r * 0.9)), c + Vector((0, 0.1, r * 0.9 + R0 * 0.7 * (1 - t)))], wseg, 'fin', 0.01)
    if fins == 'spikes':
        for i in range(2, NSEG + 1, 1 if lod < 2 else 2):
            c = cl[i]; t = (i - 1) / NSEG; r = R0 * max(0.15, 1.0 - max(0, t - 0.12))
            cone(P, c + Vector((0, 0, r * 0.85)), c + Vector((0, 0.12, r * 0.85 + R0 * 0.45 * (1 - t * 0.7))), R0 * 0.16, 3, {'seg%d' % (i - 1): 1.0}, 'fin')
    if SP.get('rattle'):   # 0.57: the rattle, a stack of horny buttons at the tail tip
        e_ = cl[-1]; dv = (cl[-1] - cl[-2]).normalized()
        for k in range(4 if lod < 2 else 2): ellipsoid(P, tuple(e_ + dv * R0 * (0.5 + k * 0.7)), R0 * (0.55 - k * 0.07), R0 * 0.4, R0 * (0.45 - k * 0.05), 5, 3, {'seg%d' % NSEG: 1.0}, lambda r, kk, nn: 'horn')
    if SP.get('sting'):
        e_ = cl[-1]; cone(P, e_, e_ + (cl[-1] - cl[-2]).normalized() * R0 * 2.4, R0 * 0.35, 4, {'seg%d' % NSEG: 1.0}, 'horn')
    if fins == 'fish':
        # dorsal and anal fins far back, pectorals behind the head, a forked tail
        for t, side in ((0.62, 1), (0.66, -1)):
            i = int(1 + t * NSEG); c = cl[i]; r = R0 * 0.7; w = {'seg%d' % (i - 1): 1.0}
            panel(P, [c + Vector((0, -0.2, side * r)), c + Vector((0, 0.15, side * r)), c + Vector((0, 0.1, side * (r + R0 * 0.8)))], w, 'fin', 0.008)
        c = cl[2]
        for sx in (-1, 1): panel(P, [c + Vector((sx * R0 * 0.8, -0.05, -R0 * 0.4)), c + Vector((sx * R0 * 0.8, 0.12, -R0 * 0.4)), c + Vector((sx * R0 * 1.9, 0.2, -R0 * 0.8))], {'seg1': 1.0}, 'fin', 0.008)
    e = cl[-1]; wl = {'seg%d' % NSEG: 1.0}
    if fins == 'fish':
        for side in (-1, 1): panel(P, [e + Vector((0, -0.05, 0)), e + Vector((0, R0 * 1.8, side * R0 * 1.4)), e + Vector((0, R0 * 1.1, 0))], wl, 'fin', 0.008)
    return P

BUILD = {'arthro': build_arthro, 'bird': build_bird, 'serpent': build_serpent}[PLAN]

# ---------------- coat colours ----------------
def jit(c, a=0.04): return tuple(max(0, min(1, v * (1 + rng.uniform(-a, a)))) for v in c)
def mix(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
def tag_color(tag, c, nrm):
    p = PAL; parts = tag.split(':'); base = parts[0]
    if base in ('eye',): return p['eye'], 3 / 255   # 0.54: the eye marker the corrupted shader lights
    if base in ('fang', 'tip', 'beak', 'teeth', 'horn'):
        return jit(p.get(base, p.get('fang', (0.2, 0.15, 0.1)))), 0.15 if base == 'tip' else 0
    if base == 'pouch': return jit(p['pouch']), 0.1
    if base == 'tent': return jit(p['tent'], 0.06), 0.5
    if base == 'face': return jit(p['face'], 0.03), 0.3
    if base == 'ear': return jit(p.get('ear', p['body'])), 0.8
    if PLAN == 'arthro':
        if base == 'body': return jit(p['body']), 1
        if base == 'abd':
            r = int(parts[1]) if len(parts) > 1 else 0; k = int(parts[2]) if len(parts) > 2 else 0; n = int(parts[3]) if len(parts) > 3 else 1
            if 'hourglass' in PATTERN and nrm.z < -0.5 and abs(c.x) < 0.08: return jit(p['mark']), 0.15
            if 'bands' in PATTERN and r % 2 == 1 and nrm.z > -0.2: return jit(p['mark']), 0.4
            if 'shield' in PATTERN and nrm.z > 0.5 and c.y < BI['abdomen'][2][1] + SP['abdr'][1] * 0.6: return jit(p['mark']), 0.3
            if 'speckle' in PATTERN and rng.random() < 0.2: return jit(p['mark']), 0.4
            if 'seam' in PATTERN and abs(c.x) < 0.02 and nrm.z > 0.3: return jit(p['mark']), 0.3
            if nrm.z < -0.4 and SP['abd'] in ('tail', 'tuck'): return jit(p['joint']), 0.5
            return jit(p['abd']), 1
        if base == 'claw': return (jit(p['claw']) if nrm.z > -0.3 else jit(p['joint'])), 1
        if base == 'joint': return jit(p['joint']), 0.6
        if base == 'leg':
            if 'speckle' in PATTERN and rng.random() < 0.15: return jit(p['mark']), 0.4
            return jit(p['leg']), 1
        return jit(p['body']), 1
    if PLAN == 'bird':
        if base == 'headbare': return jit(p['head']), 0.2
        if base == 'head' or base == 'neck': return jit(p['head']), 0.8
        if base == 'ruff': return jit(p['ruff'], 0.08), 0.8
        if base == 'leg': return jit(p['leg']), 0.2
        if base == 'wing':
            seg = int(parts[1])
            if 'blacktips' in PATTERN and seg >= 2: return jit(p['under']), 0.3
            if 'whitetail' in PATTERN and seg == 3 and c.y > 0.15: return jit(p['head']), 0.2
            if 'paleflight' in PATTERN and seg >= 1 and nrm.z < -0.3: return jit(p['under']), 0.5
            if nrm.z < -0.3: return jit(mix(p['wing'], p['under'], 0.35)), 1
            return jit(p['wing'], 0.06), 1
        if base == 'body': return (jit(p['body']) if nrm.z > -0.3 else jit(mix(p['body'], p['under'], 0.3))), 1
        return jit(p['body']), 1
    # serpent
    if base == 'mouth': return jit(p['mouth']), 0.3
    if base == 'fin': return jit(p['fin']), 0.7
    if base == 'head': return (jit(p['belly']) if nrm.z < -0.4 else jit(p['head'])), (0.5 if nrm.z < -0.4 else 1)
    if base == 'body':
        r = int(parts[1])
        if nrm.z < -0.45: return jit(p['belly']), 0.5
        if 'saddles' in PATTERN and r % 3 == 0 and nrm.z > 0.2: return jit(p['fin']), 0.8
        if 'spots' in PATTERN and rng.random() < 0.25: return jit(p['fin']), 0.8
        if 'bands' in PATTERN and r % 4 < 1 and nrm.z > -0.3: return jit(p['fin']), 0.6
        if 'rings' in PATTERN and r % 2 == 1: return jit(mix(p['side'], p['back'], 0.6)), 1
        if 'diamonds' in PATTERN and nrm.z > 0.25 and ((r + int(parts[2]) if len(parts) > 2 else r) % 3 == 0): return jit(p['fin']), 0.7
        return (jit(p['back']) if nrm.z > 0.35 else jit(p['side'])), 1
    return jit(p['side']), 1

MAT = bpy.data.materials.new(NAME + 'Coat'); MAT.use_nodes = True
nt = MAT.node_tree; bsdf = nt.nodes.get('Principled BSDF')
attr = nt.nodes.new('ShaderNodeVertexColor'); attr.layer_name = 'Col'
nt.links.new(attr.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = 0.85

def to_object(P, name):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in P.v], [], P.f); me.validate(); me.update()
    obj = bpy.data.objects.new(name, me); scene.collection.objects.link(obj)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for poly in me.polygons: poly.use_smooth = False
    ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    for pi, poly in enumerate(me.polygons):
        col, mask = tag_color(P.c[pi], poly.center, poly.normal)
        for li in poly.loop_indices: ca.data[li].color_srgb = (col[0], col[1], col[2], mask)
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

LODS = []
for lod in (0, 1, 2):
    rng.seed(11 + lod); o = to_object(BUILD(lod), '%s_LOD%d' % (NAME, lod))
    print('LOD%d tris %d verts %d' % (lod, sum(len(p.vertices) - 2 for p in o.data.polygons), len(o.data.vertices))); LODS.append(o)
zs = [v.co.z for v in LODS[0].data.vertices]; ys = [v.co.y for v in LODS[0].data.vertices]; xs = [v.co.x for v in LODS[0].data.vertices]
HEIGHT = max(zs); LENGTH = max(ys) - min(ys); WIDTH = max(xs) - min(xs)
print('height %.2f length %.2f width %.2f minz %.3f' % (HEIGHT, LENGTH, WIDTH, min(zs)))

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
    for s, sx in (('L', 1), ('R', -1)): rot('upperarm.' + s, rz=sx * 1.25, ry=-sx * 0.15); rot('forearm.' + s, rz=-sx * 2.5); rot('fpaw.' + s, rz=sx * 2.2)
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

bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True)
for o in LODS: o.select_set(True)
kw = dict(filepath=os.path.join(OUT, NAME + '_raw.glb'), export_format='GLB', use_selection=True, export_animations=True, export_skins=True,
          export_animation_mode='NLA_TRACKS', export_yup=True, export_apply=False, export_force_sampling=True, export_optimize_animation_size=True,
          export_def_bones=False, export_morph=False, export_cameras=False, export_lights=False)
try: bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
except TypeError: bpy.ops.export_scene.gltf(**kw)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, NAME + '.blend'))
json.dump(dict(height=HEIGHT, length=max(LENGTH, WIDTH if PLAN == 'bird' else 0), stride=SP.get('stride', 1.0), ref=SP.get('ref', 0x808080), style=PLAN, fly=1 if PLAN == 'bird' and not SP.get('wade') else 0),
          open(os.path.join(OUT, NAME + '_meta.json'), 'w'))
print('EXPORTED', NAME)
