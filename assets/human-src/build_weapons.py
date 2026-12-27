# Weapons and off-hand pieces (the Weaponsmith's file).
# Shared tools: gearlib.py. Build: build_gear.py (see its head). Convention: docs/GEAR_TIERS.md.
# Real arms of the period, without maker's marks; weird science and spirit pieces from things a tinsmith, a saddler or a
# root worker of the day had to hand. Tier parts: 2 sights and fittings, 3 engraved plates and charms, 4 scopes, extra
# coils and bigger glass, 5 (Legendary only) a lit stone or spark.
import math
from mathutils import Vector, Matrix
from gearlib import *

# ---------------- weapons, built in a weapon frame: grip at the origin, barrel/blade along +Y, top along +Z ----------------
# (+X is the weapon's right side, where a lock and its hammer sit)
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
ALONGY = R('X', -math.pi / 2)    # a piece made along +Z, laid along +Y
OCT = math.pi / 8
HEROIC_W = 1.35   # WoW draws weapons a third bigger than life, so they read from across a field
def wpn(name, frame=None, bone='hand.R', anchor='wrR'):
    return model('wpn_' + name, bone, anchor), (frame or HR) @ Sc(HEROIC_W)
def off(name, bone='hand.L', anchor='wrL'): return model('off_' + name, bone, anchor), HL @ Sc(1.25)
metal_top = lambda p, n: 0.72 + 0.28 * max(0, n.z) + 0.1 * abs(n.x)

# ---------------- small makers ----------------
def rod(m, F, y0, y1, r, z=0.0, x=0.0, q=0, seg=8, r2=None, caps=True, phase=OCT, **kw):
    """a round (or many-sided) bar along the weapon"""
    if seg == 8 and r < 0.02: seg = 5 if r < 0.01 else 6
    bm = lathe([(r, 0), (r2 if r2 is not None else r, y1 - y0)], seg, cap0=caps, cap1=caps, phase=phase)
    kw.setdefault('shade', metal_top)
    m.add(bm, q, F @ T(x, y0, z) @ ALONGY, 'cyl', **kw)
def turned(m, F, profile, z=0.0, x=0.0, q=2, seg=8, **kw):
    """a turned piece along the weapon: profile of (r, y). A plain ring round a barrel or haft has no ends to close"""
    ring = len(profile) == 2 and abs(profile[0][0] - profile[1][0]) < 0.003 and min(r for r, y in profile) > 0.014 and kw.pop('caps', None) is None
    if seg == 8 and max(r for r, y in profile) < 0.04: seg = 6
    m.add(lathe(profile, seg, cap0=not ring, cap1=not ring, phase=OCT if seg == 8 else 0), q, F @ T(x, 0, z) @ ALONGY, 'cyl', **kw)
def plate(m, F, pts, th, q=0, bev=0.0, x=0.0, **kw):
    """an outline in (y, z), th thick across"""
    m.add(slab(pts, th, bev, 'yz'), q, F @ T(x, 0, 0), 'box', **kw)
def wire(m, F, pts, r, q=2, sides=3, **kw):
    m.add(sweep(pts, r, sides, up=(1, 0, 0)), q, F, 'box', **kw)
def hoop(m, F, c, r, tube, axis='x', q=2, n=8, **kw):
    """a ring whose axis is x, y or z"""
    def P(a):
        u, v = r * C(a), r * S(a)
        return {'x': (c[0], c[1] + u, c[2] + v), 'y': (c[0] + u, c[1], c[2] + v), 'z': (c[0] + u, c[1] + v, c[2])}[axis]
    m.add(sweep([P(TAU * i / n) for i in range(n + 1)], tube, 3, up={'x': (1, 0, 0), 'y': (0, 1, 0), 'z': (0, 0, 1)}[axis], cap=False), q, F, 'box', **kw)
def box(m, F, p, size, q=2, **kw):
    ch = kw.pop('ch', 0.25)     # small fittings are plain bricks: twelve triangles
    m.add(cube(*size) if max(size) < 0.07 else block(size[0], size[1], size[2], ch), q, F @ T(*p), 'box', **kw)
def jewel(m, F, p, d, r=0.012, q=3, tier=5, emi=1.9):
    """the Legendary's lit stone: a stone in a four-ray glint"""
    Fd = F.to_3x3() @ V3(d)
    M = Aim(F @ V3(p), Fd) @ Sc(HEROIC_W)
    m.add(gem(r * 1.15, r * 1.3, 6), q, M, 'cyl', emi=emi, shade=1.0, sharp=20, cls='gem', tier=tier)
    ray = [2.9 * r if k % 2 == 0 else 0.6 * r for k in range(8)]
    m.add(loft([[(ray[k] * S(TAU * k / 8), ray[k] * C(TAU * k / 8), 0.004) for k in range(8)], [(0, 0, r * 0.6)]], cap0=False), q, M, 'box', emi=emi, shade=1.0, sharp=180, cls='gem', tier=tier)
def charm(m, F, p, drop=0.08, q_cord=1, side=1, kind='feather'):
    """a thong hung from p (falling toward -Z) with a bead and a feather, a tooth or a little bottle"""
    p = V3(p); e = p + V3((side * 0.012, -0.012, -drop))
    wire(m, F, [p, p.lerp(e, 0.5) + V3((side * 0.008, -0.004, 0)), e], 0.0028, q=q_cord, sides=3, cls='leather')
    m.add(ico(0.0085), 2, F @ T(*p.lerp(e, 0.72)), 'cyl')
    if kind == 'feather': feather(m, e, (side * 0.12, -0.3, -1), 0.075, 0.016, q=q_cord, curl=0.1, mat=F, side=(0, 1, 0))
    elif kind == 'tooth': m.add(sweep([e, e + V3((0, -0.006, -0.025)), e + V3((0, 0.004, -0.048))], [0.01, 0.007, 0.0], 4), 2, F, 'box')
    else: m.add(lathe([(0.008, 0.0), (0.014, 0.006), (0.014, 0.03), (0.006, 0.038), (0.007, 0.046)], 6, cap0=True, cap1=True), 3, F @ T(e.x, e.y, e.z - 0.046), 'cyl', emi=0.35, cls='glass')
def scope(m, F, y0, y1, z, x=0.0, r=0.015, q=2, mounts=True, zm=0.07):
    """a long brass sight on two posts, a lens at each end"""
    turned(m, F, [(r * 1.35, y0), (r * 1.3, y0 + 0.035), (r, y0 + 0.045), (r, y1 - 0.06), (r * 1.55, y1 - 0.04), (r * 1.6, y1)], z, x, q, seg=6)
    for y, d in ((y0, -1), (y1, 1)):
        m.add(gem(r * 1.2, 0.005, 6), 3, Aim(F @ V3((x, y + d * 0.001, z)), F.to_3x3() @ V3((0, d, 0))), 'cyl', emi=0.45, cls='glass')
    if mounts:
        for y in (y0 + 0.07, y1 - 0.09):
            wire(m, F, [(0, y, zm), (x * 0.5, y, (z + zm) / 2), (x, y, z)], 0.0055, q=q)

# ---------------- hand guns ----------------
def plough_grip(m, F, ivory=False):
    pts = [(0, -0.008, 0.024), (0, -0.024, -0.012), (0, -0.043, -0.052), (0, -0.054, -0.092)]
    m.add(sweep(pts, [0.019, 0.020, 0.025, 0.032], 6, 0.58, (1, 0, 0)), 1, F, 'box', shade=along(2, -0.1, 0.02, 1.0, 0.75), sharp=55)
    wire(m, F, [(0, -0.022, 0.034), (0, -0.042, -0.004), (0, -0.064, -0.048), (0, -0.078, -0.096), (0, -0.04, -0.102)], 0.0055, q=2)   # backstrap and heel
def revolver(name, barrel=0.19, navy=False, buntline=False):
    m, F = wpn(name)
    bz, cz = 0.063, 0.046; y1 = 0.092 + barrel
    plough_grip(m, F)
    # the frame, with or without a top strap over the cylinder
    top = [(0.008, 0.02), (0.008, 0.07)] if navy else [(0.092, 0.084), (0.004, 0.084)]
    if navy:
        plate(m, F, [(-0.032, 0.02), (-0.022, 0.002), (0.03, 0.002), (0.05, 0.012), (0.094, 0.016), (0.094, 0.032), (0.014, 0.03), (0.012, 0.072), (-0.018, 0.072), (-0.034, 0.042)], 0.026, shade=metal_top, sharp=35)
        plate(m, F, [(0.078, 0.028), (0.11, 0.042), (0.11, 0.08), (0.078, 0.074)], 0.022, shade=metal_top, sharp=35)
    else:
        plate(m, F, [(-0.032, 0.02), (-0.022, 0.002), (0.03, 0.002), (0.05, 0.012), (0.095, 0.018), (0.095, 0.083), (0.004, 0.083), (-0.018, 0.072), (-0.034, 0.044)], 0.022, shade=metal_top, sharp=35)
    # the fluted cylinder: six flutes down its front two thirds
    flute = lambda a, p: V3((p.x * 0.8, p.y * 0.8, p.z)) if int(round(a / (TAU / 12))) % 2 and 0.005 < p.z < 0.055 else p
    m.add(lathe([(0.029, 0.0), (0.032, 0.016), (0.032, 0.05), (0.028, 0.058)], 12, fn=flute, cap0=True, cap1=True), 0, F @ T(0, 0.015, cz) @ ALONGY, 'cyl', shade=metal_top, sharp=22, etch=False)
    if navy:       # an eight-sided barrel, the loading lever under it, cap nipples behind the cylinder
        rod(m, F, 0.108, y1, 0.0165, bz, sharp=20)
        wire(m, F, [(0, 0.098, 0.028), (0, y1 - 0.075, 0.036)], 0.0075, q=0)
        box(m, F, (0, y1 - 0.075, 0.042), (0.014, 0.014, 0.022), q=0)
    else:          # a round barrel, the ejector rod in its housing along the right side, the loading gate
        rod(m, F, 0.092, y1, 0.0145, bz)
        turned(m, F, [(0.0175, 0.095), (0.0145, 0.106)], bz, q=0)
        rod(m, F, 0.094, 0.094 + barrel * 0.68, 0.0085, 0.042, 0.0125, seg=6)
        m.add(ico(0.009), 2, F @ T(0.017, 0.094 + barrel * 0.68, 0.042), 'cyl')
        plate(m, F, [(-0.006, 0.028), (0.012, 0.032), (0.012, 0.062), (-0.006, 0.064)], 0.006, q=2, x=0.0135)
    turned(m, F, [(0.0172, y1 - 0.012), (0.0172, y1)], bz, q=0)                                   # muzzle crown
    plate(m, F, [(y1 - 0.026, bz + 0.012), (y1 - 0.004, bz + 0.012), (y1 - 0.008, bz + 0.03)], 0.005, q=2)   # front sight
    plate(m, F, [(-0.016, 0.07), (-0.004, 0.08), (-0.018, 0.094), (-0.036, 0.108), (-0.052, 0.107), (-0.052, 0.099), (-0.032, 0.088), (-0.03, 0.064)], 0.011, q=0, sharp=30)   # hammer
    wire(m, F, [(0, 0.042, 0.006), (0, 0.042, -0.02), (0, 0.022, -0.034), (0, -0.002, -0.03), (0, -0.016, -0.012), (0, -0.022, 0.008)], 0.0045, q=2)   # guard
    wire(m, F, [(0, 0.012, 0.006), (0, 0.007, -0.01), (0, 0.015, -0.022)], [0.0052, 0.0045, 0.002], q=0)   # trigger
    with m.tier(2):     # a barrel band with a bead on the front sight, a lanyard ring
        turned(m, F, [(0.0195, y1 - 0.052), (0.0195, y1 - 0.036)], bz)
        m.add(ico(0.0068), 2, F @ T(0, y1 - 0.008, bz + 0.032), 'cyl')
        box(m, F, (0, -0.058, -0.114), (0.012, 0.022, 0.016), q=2)     # the lanyard loop
    with m.tier(3):     # engraved side plates, grip medallions, a thong and feather from the ring
        plate(m, F, [(-0.026, 0.02), (0.012, 0.006), (0.04, 0.014), (0.012, 0.03), (0.01, 0.062), (-0.018, 0.064)], 0.031, q=2, etch=True)
        for sx in (-1, 1): stud(m, F @ V3((sx * 0.016, -0.038, -0.045)), F.to_3x3() @ V3((sx, 0, 0)), 0.013)
        charm(m, F, (0, -0.06, -0.13), 0.06)
    with m.tier(4):     # a raised vent rib with a ladder sight, an engraved weight under the muzzle
        plate(m, F, [(0.096, bz + 0.012), (y1 - 0.03, bz + 0.012), (y1 - 0.034, bz + 0.026), (0.1, bz + 0.026)], 0.008, q=2, etch=True)
        plate(m, F, [(0.1, bz + 0.024), (0.108, bz + 0.024), (0.108, bz + 0.058), (0.1, bz + 0.058)], 0.018, q=2)
        plate(m, F, [(y1 - 0.075, bz - 0.012), (y1 - 0.012, bz - 0.012), (y1 - 0.02, bz - 0.04), (y1 - 0.05, bz - 0.036)], 0.012, q=2, etch=True)
    jewel(m, F, (0.0165, -0.006, 0.046), (1, 0, 0), 0.014)
    if buntline:        # the long iron: a full-length sighting rib on three posts, a tall ladder sight; a long glass at tier 4
        box(m, F, (0, (0.1 + y1 - 0.04) / 2, bz + 0.032), (0.008, y1 - 0.14, 0.008), q=0)
        for y in (0.11, (0.1 + y1) / 2, y1 - 0.05): box(m, F, (0, y, bz + 0.022), (0.008, 0.012, 0.02), q=0)
        box(m, F, (0, 0.04, 0.104), (0.012, 0.012, 0.05), q=0)
        with m.tier(4): scope(m, F, 0.02, y1 - 0.09, bz + 0.07, 0.0, 0.0125, mounts=False)
revolver('revolver', 0.19)
revolver('longiron', 0.30, buntline=True)
revolver('navy', 0.205, navy=True)

# ---------------- long arms ----------------
def buttstock(m, F, S0, q=1):
    out = [(-0.004, 0.048), (-0.075, 0.02), (-0.14, 0.024), (-S0 + 0.012, 0.014), (-S0, -0.045), (-S0 + 0.01, -0.112), (-S0 * 0.68, -0.092), (-0.15, -0.056), (-0.085, -0.03), (-0.035, -0.022), (-0.004, 0.002)]
    plate(m, F, out, 0.048, q=q, bev=0.01, shade=along(2, -0.1, 0.04, 0.68, 1.0), sharp=40, etch=False)
    plate(m, F, [(-S0 - 0.012, 0.018), (-S0 + 0.012, 0.016), (-S0 - 0.001, -0.045), (-S0 + 0.012, -0.114), (-S0 - 0.012, -0.116), (-S0 - 0.022, -0.05)], 0.052, q=2, sharp=35)
def side_hammer(m, F, y, q=0, x=0.031, big=1.0):
    """the outside hammer on a lock: a swan neck with a thumb spur"""
    pts = [(y + 0.012, 0.018), (y - 0.008, 0.052), (y + 0.006, 0.078), (y + 0.028, 0.08), (y + 0.022, 0.092), (y - 0.004, 0.092), (y - 0.032 * big, 0.112 * big), (y - 0.044 * big, 0.1 * big), (y - 0.026, 0.074), (y - 0.03, 0.04), (y - 0.012, 0.012)]
    plate(m, F, pts, 0.011, q=q, x=x, sharp=30)
def lockplate(m, F, y0, y1, q=0, x=0.024, th=0.008):
    plate(m, F, [(y0, 0.026), (y0 + 0.03, 0.002), (y1 - 0.04, 0.0), (y1, 0.02), (y1 - 0.02, 0.046), (y0 + 0.022, 0.048)], th, q=q, x=x, etch=True, sharp=35)
def guard(m, F, q=2, long=True):
    wire(m, F, [(0, 0.09 if long else 0.07, -0.006), (0, 0.045, -0.042), (0, 0.012, -0.052), (0, -0.022, -0.038), (0, -0.04, -0.018)] + ([(0, -0.09, -0.032)] if long else []), 0.0055, q=q)
    wire(m, F, [(0, 0.018, -0.004), (0, 0.012, -0.024), (0, 0.022, -0.036)], [0.006, 0.0052, 0.002], q=0)
def band(m, F, y, z=0.04, q=2, w=0.052, h=0.066, d=0.018): box(m, F, (0, y, z), (w, d, h), q=q, ch=0.3, shade=metal_top)
def barrel_(m, F, y0, L, r=0.0155, z=0.058, x=0.0, seg=8, q=0, crown=True):
    rod(m, F, y0, L, r, z, x, q=q, seg=seg, sharp=20 if seg == 6 else 30)
    if crown: turned(m, F, [(r * 1.18, L - 0.018), (r * 1.18, L)], z, x, q=q)
def sights(m, F, L, z=0.058, rear=0.17):
    plate(m, F, [(L - 0.05, z + 0.013), (L - 0.02, z + 0.013), (L - 0.024, z + 0.03)], 0.005, q=2)
    plate(m, F, [(rear, z + 0.012), (rear + 0.035, z + 0.012), (rear + 0.012, z + 0.028), (rear, z + 0.028)], 0.016, q=0)
def stock_plates(m, F, S0):
    """tier 3: an engraved patch box on the butt, both sides"""
    plate(m, F, [(-S0 * 0.86, -0.022), (-S0 * 0.62, -0.012), (-S0 * 0.54, -0.04), (-S0 * 0.64, -0.066), (-S0 * 0.86, -0.07)], 0.054, q=2, etch=True)
def slings(m, F, S0, y1, z=0.0):
    """tier 2: sling swivels and a strap"""
    for y, zz in ((-S0 * 0.72, -0.102), (y1, z)): box(m, F, (0, y, zz), (0.012, 0.03, 0.02), q=2)

def musket(name, L, kind):
    """rifle-muskets: percussion lock, full forestock, barrel bands and a ramrod"""
    m, F = wpn(name)
    S0 = 0.42; z = 0.058; enf = kind == 'enfield'; whit = kind == 'whitworth'
    brass = 3 if enf else 2                               # the Enfield's brass furniture (its q3 is painted brass)
    buttstock(m, F, S0)
    fe = L * (0.66 if whit else 0.88)
    plate(m, F, [(-0.02, 0.0), (-0.004, 0.052), (0.09, 0.052), (fe, 0.052), (fe, 0.028), (fe * 0.6, 0.014), (0.16, -0.008), (0.06, -0.016)], 0.044, q=1, bev=0.009, shade=0.92, sharp=40, etch=False)
    barrel_(m, F, 0.0, L, 0.0165 if whit else 0.015, z, seg=6 if whit else 8)
    box(m, F, (0, 0.05, 0.062), (0.038, 0.11, 0.026), q=0, shade=metal_top)        # breech
    lockplate(m, F, -0.02, 0.13)
    side_hammer(m, F, 0.022)
    m.add(cone(0.011, 0.006, 0.022, 5), 0, Aim(F @ V3((0.02, 0.058, 0.064)), F.to_3x3() @ V3((0.6, -0.3, 1))), 'cyl')   # nipple and cap
    guard(m, F, q=brass if enf or whit else 0)
    bands = (L * 0.36, L * 0.63) if whit else (L * 0.37, L * 0.61, L * 0.85)
    for y in bands: band(m, F, y, 0.043, q=brass if enf else 0, h=0.062)
    if enf or whit: turned(m, F, [(0.026, fe - 0.03), (0.02, fe + 0.004)], 0.045, q=brass)    # nose cap
    rod(m, F, fe * 0.7, L - 0.012 if not whit else L - 0.05, 0.0062, 0.022, seg=6)           # ramrod
    turned(m, F, [(0.0095, L - 0.035 if not whit else L - 0.073), (0.0095, L - 0.008 if not whit else L - 0.046)], 0.022, q=brass, seg=6)
    sights(m, F, L, z, 0.15)
    if kind == 'rifle':   # the socket bayonet
        turned(m, F, [(0.0215, L - 0.07), (0.0215, L - 0.03)], z, q=0)
        m.add(loft([[(0.008, L - 0.04, 0.033), (0, L - 0.04, 0.044), (-0.008, L - 0.04, 0.033)], [(0.014, L + 0.06, 0.03), (0, L + 0.06, 0.044), (-0.014, L + 0.06, 0.03)], [(0, L + 0.3, 0.036)]]), 0, F, 'box', smooth=False, shade=along(1, L, L + 0.3, 0.8, 1.0))
    if whit:              # the long side telescope on the left of the breech
        scope(m, F, -0.11, 0.3, 0.102, -0.038, 0.0145, q=brass, zm=0.05)
    with m.tier(2):
        slings(m, F, S0, bands[1], -0.002)
        wire(m, F, [(0.0, -S0 * 0.72, -0.112), (0.0, -0.1, -0.11), (0.0, bands[1], -0.02)], 0.007, q=1, cls='leather')
    with m.tier(3):
        stock_plates(m, F, S0)
        charm(m, F, (0.026, bands[0], 0.012), 0.1)
        for y in bands: turned(m, F, [(0.0185, y + 0.014), (0.0185, y + 0.028)], z)
    with m.tier(4):
        if whit: turned(m, F, [(0.028, 0.3), (0.031, 0.37)], 0.102, -0.038, q=2)              # a long sun shade
        else:
            box(m, F, (0, 0.21, z + 0.05), (0.008, 0.012, 0.07), q=2)                          # flip-up ladder sight
            box(m, F, (0, 0.21, z + 0.082), (0.024, 0.01, 0.012), q=2)
            scope(m, F, -0.02, 0.19, 0.112, 0.0, 0.0125, mounts=False)
        plate(m, F, [(0.13, -0.008), (0.34, 0.006), (0.3, 0.028), (0.15, 0.02)], 0.052, q=2, etch=True)
    jewel(m, F, (0.03, 0.082, 0.022), (1, 0, 0), 0.015)
    jewel(m, F, (0.028, -S0 * 0.72, -0.042), (1, 0, 0), 0.02)
musket('rifle', 0.92, 'rifle'); musket('enfield', 0.9, 'enfield'); musket('whitworth', 0.94, 'whitworth')

def breech_arm(name, kind):
    """the carbines (Spencer: a deep round-bellied action; Sharps: a tall falling block) and the brass-framed repeater"""
    m, F = wpn(name)
    S0 = 0.4; z = 0.06
    rep, sharps = kind == 'repeater', kind == 'sharps'
    L = 0.8 if rep else 0.74 if sharps else 0.66
    buttstock(m, F, S0)
    if rep:
        plate(m, F, [(-0.04, 0.038), (-0.015, 0.07), (0.13, 0.072), (0.14, 0.06), (0.14, 0.012), (0.1, -0.012), (-0.008, -0.012)], 0.046, q=3, bev=0.006, shade=metal_top, etch=True, sharp=35)
        barrel_(m, F, 0.13, L, 0.015, z, seg=8)
        rod(m, F, 0.13, L - 0.015, 0.0115, 0.031)                                             # the tube magazine
        turned(m, F, [(0.0135, L - 0.015), (0.0135, L)], 0.031, q=3)
        band(m, F, L - 0.04, 0.045, q=0, w=0.034, h=0.052, d=0.012)
        side_hammer(m, F, -0.002, x=0.0, big=0.9)
        wire(m, F, [(0.03, 0.2, 0.022), (0.03, 0.2, 0.038)], 0.006, q=2)                       # the loading follower's thumb piece
    else:
        if sharps: plate(m, F, [(-0.03, 0.035), (-0.012, 0.07), (0.05, 0.072), (0.062, 0.088), (0.1, 0.088), (0.108, 0.058), (0.104, -0.012), (0.03, -0.018), (-0.008, -0.008)], 0.044, q=0, bev=0.005, shade=metal_top, etch=True, sharp=35)
        else: plate(m, F, [(-0.032, 0.035), (-0.012, 0.072), (0.11, 0.07), (0.12, 0.02), (0.096, -0.022), (0.05, -0.036), (0.004, -0.022)], 0.048, q=0, bev=0.007, shade=metal_top, etch=True, sharp=35)
        fe = 0.4 if sharps else 0.33
        plate(m, F, [(0.108, 0.052), (fe, 0.052), (fe, 0.026), (fe - 0.04, 0.012), (0.108, -0.004)], 0.044, q=1, bev=0.009, shade=0.92, sharp=40, etch=False)
        barrel_(m, F, 0.1, L, 0.0165 if sharps else 0.0155, z, seg=8)
        band(m, F, fe - 0.03, 0.04, q=0, h=0.058)
        lockplate(m, F, -0.03, 0.09)
        side_hammer(m, F, 0.006, big=1.2 if sharps else 1.0)
        hoop(m, F, (-0.03, 0.03, 0.02), 0.019, 0.004, q=0, n=7)                                # saddle ring on the left
        wire(m, F, [(-0.024, -0.02, 0.02), (-0.034, 0.08, 0.02)], 0.005, q=0)
    if rep or not sharps:       # a finger lever
        wire(m, F, [(0, 0.075, -0.012), (0, 0.04, -0.048), (0, -0.02, -0.082), (0, -0.09, -0.094), (0, -0.112, -0.064), (0, -0.075, -0.042), (0, -0.005, -0.032)], 0.0072, q=0, sides=5)
        wire(m, F, [(0, 0.018, -0.01), (0, 0.012, -0.03), (0, 0.022, -0.044)], [0.006, 0.0052, 0.002], q=0)
    else:                       # the Sharps' lever is its guard, hooked forward of the trigger
        wire(m, F, [(0, 0.104, -0.016), (0, 0.07, -0.056), (0, 0.02, -0.064), (0, -0.028, -0.042), (0, -0.07, -0.04), (0, -0.11, -0.05)], 0.0068, q=0, sides=5)
        wire(m, F, [(0, 0.02, -0.014), (0, 0.014, -0.032), (0, 0.024, -0.046)], [0.006, 0.0052, 0.002], q=0)
    sights(m, F, L, z, 0.18)
    with m.tier(2):
        slings(m, F, S0, 0.3 if rep else fe - 0.07, 0.008 if rep else 0.0)
        wire(m, F, [(0.0, -S0 * 0.72, -0.112), (0.0, -0.1, -0.11), (0.0, 0.3 if rep else fe - 0.07, -0.012)], 0.007, q=1, cls='leather')
    with m.tier(3):
        stock_plates(m, F, S0)
        plate(m, F, [(-0.01, 0.01), (0.09, 0.006), (0.1, 0.05), (0.0, 0.056)], 0.056, q=2, etch=True)
        charm(m, F, (0.03, 0.095, -0.006), 0.085)
    with m.tier(4):
        scope(m, F, -0.02, 0.33 if rep else 0.3, 0.122, 0.0, 0.0145, zm=0.072)
        turned(m, F, [(0.022, L - 0.065), (0.022, L - 0.03)], z)
    jewel(m, F, (0.03, 0.045, 0.028), (1, 0, 0), 0.016, q=2 if rep else 3)
    jewel(m, F, (0.028, -S0 * 0.72, -0.04), (1, 0, 0), 0.02, q=2 if rep else 3)
breech_arm('carbine', 'spencer'); breech_arm('sharps', 'sharps'); breech_arm('repeater', 'repeater')

def scatter(name, L, S0, kind='double'):
    """shotguns: the hammer doubles (long and coach), the pump trench gun, the wide-bore breaching gun"""
    m, F = wpn(name)
    z = 0.052
    buttstock(m, F, S0)
    plate(m, F, [(-0.026, -0.008), (0.085, -0.014), (0.115, 0.008), (0.115, 0.064), (0.01, 0.07), (-0.024, 0.044)], 0.046, q=0, bev=0.006, shade=metal_top, etch=True, sharp=35)
    guard(m, F, q=0, long=False)
    if kind == 'double':
        for x in (-0.0172, 0.0172):
            barrel_(m, F, 0.1, L, 0.017, z, x, crown=True)
            side_hammer(m, F, 0.006, x=x * 1.75, big=0.92)
        box(m, F, (0, 0.1 + (L - 0.11) / 2, z + 0.014), (0.012, L - 0.11, 0.008), q=0, ch=0.1)      # the rib between
        wire(m, F, [(0, -0.008, -0.004), (0, -0.014, -0.02), (0, -0.004, -0.032)], [0.0055, 0.005, 0.002], q=0)   # second trigger
        fe = min(L * 0.55, 0.36)
        plate(m, F, [(0.1, 0.044), (fe, 0.042), (fe, 0.018), (fe - 0.035, 0.002), (0.11, -0.016)], 0.054, q=1, bev=0.012, shade=0.9, sharp=40, etch=False)
        lockplate(m, F, -0.03, 0.09)
        m.add(ico(0.008), 2, F @ T(0, L - 0.012, z + 0.024), 'cyl')                                  # bead
    elif kind == 'pump':
        barrel_(m, F, 0.1, L, 0.016, 0.062)
        rod(m, F, 0.1, L - 0.07, 0.014, 0.028)
        turned(m, F, [(0.03, 0.22), (0.033, 0.23), (0.028, 0.245), (0.033, 0.26), (0.028, 0.275), (0.033, 0.29), (0.028, 0.305), (0.033, 0.32), (0.03, 0.33)], 0.028, q=1, seg=8, sharp=25, cls='wood')
        plate(m, F, [(0.34, 0.066), (L - 0.1, 0.066), (L - 0.11, 0.094), (0.35, 0.094)], 0.036, q=0, bev=0.008)   # heat shield
        for i in range(4): box(m, F, (0, 0.38 + i * 0.062, 0.084), (0.04, 0.02, 0.012), q=2)
        box(m, F, (0, L - 0.07, 0.045), (0.03, 0.03, 0.062), q=0)                                    # bayonet lug
        side_hammer(m, F, -0.004, x=0.0, big=0.8)
    else:        # breaching gun: one huge barrel banded like a cannon, a flared muzzle, a fore grip and shells on the butt
        turned(m, F, [(0.033, 0.1), (0.031, 0.2), (0.027, L - 0.06), (0.036, L - 0.04), (0.047, L), (0.034, L + 0.004)], z, q=0, shade=metal_top)
        for y in (0.17, 0.3): turned(m, F, [(0.035, y), (0.035, y + 0.022)], z, q=2)
        plate(m, F, [(0.115, 0.03), (0.28, 0.03), (0.27, 0.002), (0.13, -0.016)], 0.058, q=1, bev=0.012, shade=0.9, etch=False)
        wire(m, F, [(0, 0.25, 0.01), (0, 0.262, -0.04), (0, 0.248, -0.085)], [0.018, 0.02, 0.022], q=1, sides=6, cls='wood')
        for i in range(4):
            y = -0.3 + i * 0.045
            rod(m, F @ T(0.029, y, -0.035) @ R('X', math.pi / 2), -0.028, 0.02, 0.012, q=2, seg=5)
        box(m, F, (0.028, -0.23, -0.04), (0.012, 0.2, 0.022), q=1, cls='leather')
        side_hammer(m, F, 0.006, x=0.033, big=1.1)
    with m.tier(2):
        slings(m, F, S0, L * 0.55, z - 0.04)
        if kind == 'breach':
            for k in (-1, 1): wire(m, F, [(k * 0.022, L - 0.09, z), (k * 0.04, L - 0.03, z), (k * 0.052, L + 0.03, z)], [0.008, 0.008, 0.003], q=0)   # prybar teeth
        else:
            turned(m, F, [(0.021 if kind == 'pump' else 0.02, L - 0.05), (0.021 if kind == 'pump' else 0.02, L - 0.032)], 0.062 if kind == 'pump' else z, 0.0 if kind == 'pump' else 0.0172, q=2)
            if kind == 'double': turned(m, F, [(0.02, L - 0.05), (0.02, L - 0.032)], z, -0.0172, q=2)
    with m.tier(3):
        stock_plates(m, F, S0)
        plate(m, F, [(-0.012, 0.012), (0.088, 0.006), (0.102, 0.052), (0.004, 0.056)], 0.058, q=2, etch=True)
        charm(m, F, (0.03, 0.1, -0.008), 0.085, kind='tooth')
    with m.tier(4):
        if kind == 'breach':       # a brass pressure gauge and a second banding
            turned(m, F, [(0.012, 0.21), (0.012, 0.24)], 0.098, q=2)
            m.add(lathe([(0.028, -0.008), (0.03, 0.008)], 8, cap0=True, cap1=True), 2, F @ T(0, 0.225, 0.122) @ R('Y', math.pi / 2), 'cyl')
            m.add(gem(0.022, 0.006, 8), 3, Aim(F @ V3((0.009, 0.225, 0.122)), F.to_3x3() @ V3((1, 0, 0))), 'cyl', emi=0.4)
            turned(m, F, [(0.052, L - 0.022), (0.052, L - 0.006)], z, q=2)
        else:
            box(m, F, (0, 0.2, z + 0.04), (0.008, 0.012, 0.05), q=2)
            hoop(m, F, (0, 0.2, z + 0.072), 0.014, 0.004, axis='y', n=7)
            plate(m, F, [(0.13, -0.018), (0.28, -0.004), (0.26, 0.018), (0.15, 0.012)], 0.058, q=2, etch=True)
            box(m, F, (0, L - 0.012, z + 0.036), (0.008, 0.016, 0.03), q=2)
    jewel(m, F, (0.033, 0.045, 0.03), (1, 0, 0), 0.016)
    jewel(m, F, (0.028, -S0 * 0.72, -0.042), (1, 0, 0), 0.02)
scatter('shotgun', 0.8, 0.41)
scatter('coachgun', 0.5, 0.34)
scatter('trenchgun', 0.66, 0.4, 'pump')
scatter('breachgun', 0.46, 0.36, 'breach')

# ---------------- blades ----------------
def edge_blade(m, F, q, stations, th):
    """a blade with a spine and a ground edge: stations of (y, z_edge, z_spine); ends in a point"""
    rows = []
    for i, (y, lo, hi) in enumerate(stations):
        if hi - lo < 1e-3: rows.append([(0, y, hi)]); continue
        mid = lo + (hi - lo) * 0.45
        rows.append([(0, y, hi + 0.002), (th / 2, y, mid + (hi - mid) * 0.55), (th * 0.36, y, mid), (0, y, lo), (-th * 0.36, y, mid), (-th / 2, y, mid + (hi - mid) * 0.55)])
    m.add(loft(rows), q, F, 'box', shade=lambda p, n: 1.0 if n.z < -0.25 else 0.78 + 0.2 * abs(n.x), sharp=18)

def grip(m, F, y0, y1, r, q=1):
    n = 6
    rad = [r * (1.12 if i % 2 else 0.9) for i in range(n + 1)]
    m.add(sweep([(0, y0 + (y1 - y0) * i / n, 0) for i in range(n + 1)], rad, 8, 0.8, (0, 0, 1), phase=OCT), q, F, 'cyl', shade=0.9, sharp=25)

def knife_tiers(m, F, butt, guard_y, blade_len, z=0.012):
    """what grows on any blade: wire turns, an engraved ricasso, a thong and feather, the lit stone"""
    with m.tier(2):
        for y in (guard_y - 0.012, butt + 0.012): turned(m, F, [(0.024, y - 0.006), (0.024, y + 0.006)], 0.0, q=2)
    with m.tier(3):
        plate(m, F, [(guard_y + 0.012, z - 0.022), (guard_y + 0.085, z - 0.014), (guard_y + 0.125, z + 0.004), (guard_y + 0.075, z + 0.018), (guard_y + 0.012, z + 0.022)], 0.028, q=2, etch=True)
        charm(m, F, (0, butt - 0.006, -0.012), 0.1)
    with m.tier(4):
        for k in (-1, 1): wire(m, F, [(0, guard_y, k * 0.05), (0, guard_y + 0.03, k * 0.085), (0, guard_y + 0.085, k * 0.09)], [0.011, 0.008, 0.0], q=2)
        m.add(ball(0.024, 6, 4), 2, F @ T(0, butt - 0.02, 0), 'cyl')
        plate(m, F, [(guard_y + 0.125, z + 0.01), (guard_y + blade_len * 0.72, z + 0.012), (guard_y + blade_len * 0.66, z + 0.022), (guard_y + 0.125, z + 0.022)], 0.028, q=2, etch=True)
    jewel(m, F, (0.016, guard_y, 0.0), (1, 0, 0), 0.016, q=2)
    jewel(m, F, (-0.016, guard_y, 0.0), (-1, 0, 0), 0.016, q=2)

def bowie(name, scale=1.0):
    m, F = wpn(name)
    F = F @ Sc(scale)
    grip(m, F, -0.085, 0.035, 0.019)
    turned(m, F, [(0.016, -0.12), (0.028, -0.108), (0.022, -0.085)], q=2)
    wire(m, F, [(0, 0.075, 0.07), (0, 0.048, 0.052), (0, 0.045, 0.0), (0, 0.048, -0.052), (0, 0.022, -0.07)], [0.008, 0.012, 0.017, 0.012, 0.008], q=2, sides=6)
    edge_blade(m, F, 0, [(0.055, -0.036, 0.034), (0.14, -0.033, 0.034), (0.26, -0.05, 0.034), (0.33, -0.042, 0.02), (0.375, -0.014, 0.026), (0.42, 0.036, 0.036)], 0.022)
    box(m, F, (0, 0.16, 0.035), (0.026, 0.19, 0.012), q=2)                          # the brass catch strip on the spine
    for sx in (-1, 1): stud(m, F @ V3((sx * 0.017, -0.025, 0)), F.to_3x3() @ V3((sx, 0, 0)), 0.01)
    knife_tiers(m, F, -0.11, 0.05, 0.36)
bowie('bowie')
# Twin Blades: a matched pair, the second knife in the other fist (worn when the left hand holds nothing: js/human.js)
bowie('twinblades', scale=0.88)

def tomahawk(name):
    m, F = wpn(name)
    m.add(sweep([(0, -0.11, -0.012), (0, -0.05, 0.0), (0, 0.12, 0.004), (0, 0.27, -0.002), (0, 0.40, 0.006)], [0.022, 0.018, 0.016, 0.019, 0.017], 7, 1.2), 1, F, 'cyl', shade=along(1, -0.1, 0.4, 0.7, 1.0))
    grip(m, F, -0.075, 0.05, 0.022, q=3)
    head = [(0.288, 0.024), (0.30, -0.035), (0.245, -0.082), (0.232, -0.135), (0.29, -0.16), (0.37, -0.152), (0.42, -0.12), (0.385, -0.085), (0.375, -0.035), (0.385, 0.024)]
    m.add(slab(head, 0.03, 0.015, 'yz'), 0, F, 'box', shade=lambda p, n: 1.0 if p.z < -0.11 else 0.75, sharp=25)
    m.add(cone(0.022, 0.0, 0.095, 5), 0, F @ T(0, 0.335, 0.018), 'cyl', sharp=30)          # the back spike
    box(m, F, (0, 0.335, 0.0), (0.044, 0.105, 0.048), q=2, ch=0.3)
    for i, (dy, l) in enumerate([(-0.02, 0.14), (0.02, 0.11)]):
        feather(m, (0.022, 0.28 + dy, -0.02), (0.25, -0.35 + i * 0.3, -1), l, 0.022, q=3, curl=0.12, mat=F, side=(0, 1, 0))
    with m.tier(2):
        for y in (0.245, 0.40): turned(m, F, [(0.024, y - 0.008), (0.024, y + 0.008)], 0.002, q=2)
        for sx in (-1, 1): stud(m, F @ V3((sx * 0.024, 0.335, 0.0)), F.to_3x3() @ V3((sx, 0, 0)), 0.016)
    with m.tier(3):
        m.add(slab([(0.31, -0.06), (0.31, -0.135), (0.37, -0.13), (0.355, -0.06)], 0.036, 0.0, 'yz'), 2, F, 'box', etch=True)
        charm(m, F, (0.0, -0.11, -0.03), 0.11, kind='tooth')
        charm(m, F, (0.0, 0.25, -0.02), 0.09, side=-1)
    with m.tier(4):
        turned(m, F, [(0.022, 0.40), (0.03, 0.43), (0.0, 0.51)], 0.004, q=2, seg=6)           # a langet spike
        for k, l in ((-0.5, 0.13), (0.0, 0.16), (0.5, 0.12)):
            feather(m, (0, 0.39, 0.02), (k * 0.6, -0.5 + abs(k) * 0.3, 1), l, 0.024, q=3, curl=0.2, mat=F, side=(0, 1, 0))
    jewel(m, F, (0.024, 0.335, 0.0), (1, 0, 0), 0.02, q=2); jewel(m, F, (-0.024, 0.335, 0.0), (-1, 0, 0), 0.02, q=2)
tomahawk('tomahawk')

def saber(name):
    m, F = wpn(name)
    grip(m, F, -0.085, 0.04, 0.018)
    m.add(ball(0.026, 8, 4, (1, 1.2, 1)), 2, F @ T(0, -0.11, -0.006), 'cyl')
    wire(m, F, [(0, -0.115, -0.022), (0, -0.075, -0.082), (0, 0.0, -0.095), (0, 0.055, -0.065), (0, 0.062, -0.01), (0, 0.062, 0.045), (0, 0.085, 0.072)], [0.009, 0.01, 0.012, 0.016, 0.02, 0.012, 0.007], q=2, sides=6)
    st = []
    for i in range(9):
        t = i / 8; y = 0.065 + 0.78 * t; bow = 0.11 * t * t
        w = 0.028 * (1 - 0.15 * t)
        if i == 7: st.append((y, bow - w * 0.8, bow + w * 1.15))
        elif i == 8: st.append((y, bow + 0.02, bow + 0.02))
        else: st.append((y, bow - w, bow + w * 0.8))
    edge_blade(m, F, 0, st, 0.018)
    wire(m, F, [(0, 0.0, -0.095), (0.012, -0.02, -0.14), (0.016, -0.03, -0.175)], [0.005, 0.008, 0.0], q=2)
    with m.tier(2):
        wire(m, F, [(0, -0.09, -0.06), (0, -0.02, -0.055), (0, 0.055, -0.03)], 0.006, q=2)
    with m.tier(3):
        plate(m, F, [(0.07, -0.02), (0.17, -0.016), (0.22, 0.01), (0.14, 0.022), (0.07, 0.02)], 0.026, q=2, etch=True)
        charm(m, F, (0.01, -0.03, -0.17), 0.07)
    with m.tier(4):
        wire(m, F, [(0, 0.062, 0.02), (0.045, 0.02, -0.05), (0.02, -0.08, -0.075), (0, -0.11, -0.03)], 0.007, q=2)
        wire(m, F, [(0, 0.062, -0.02), (-0.045, 0.02, -0.06), (-0.02, -0.08, -0.08), (0, -0.11, -0.03)], 0.007, q=2)
    jewel(m, F, (0.02, -0.11, -0.006), (1, 0, 0), 0.015, q=2); jewel(m, F, (0.022, 0.062, 0.0), (1, 0, 0), 0.015, q=2)
saber('saber')

def caneknife(name):
    """the lowcountry cane knife: a broad, square-ended blade with the stripping hook on its back"""
    m, F = wpn(name)
    grip(m, F, -0.09, 0.05, 0.02)
    box(m, F, (0, 0.062, 0.0), (0.028, 0.026, 0.11), q=2, ch=0.2)
    blade = [(0.07, 0.022), (0.36, 0.034), (0.42, 0.044), (0.455, 0.085), (0.49, 0.066), (0.47, 0.035), (0.485, -0.075), (0.45, -0.092), (0.24, -0.058), (0.07, -0.022)]
    m.add(slab(blade, 0.016, 0.008, 'yz'), 0, F, 'box', shade=lambda p, n: 1.0 if p.z < -0.04 else 0.78, sharp=25)
    for sx in (-1, 1): stud(m, F @ V3((sx * 0.017, -0.02, 0)), F.to_3x3() @ V3((sx, 0, 0)), 0.01)
    knife_tiers(m, F, -0.095, 0.062, 0.4, z=0.0)
caneknife('caneknife')
MODELS['wpn_tomahawk'].mats[3] = 'leather'      # the grip wrap and feathers
for _n in ('bowie', 'saber', 'caneknife', 'twinblades'): MODELS['wpn_' + _n].mats[3] = 'leather'

# ---------------- lamps and censers: tinsmith's and silversmith's work, hung just below the fist ----------------
def bail(m, F): rod(m, F @ R('Z', math.pi / 2), -0.045, 0.045, 0.011, q=1, seg=6, cls='wood')
def ringz(m, B, r, z, tube=0.006, n=8, q=2): hoop(m, B, (0, 0, z), r, tube, axis='z', q=q, n=n)
def lamp_tiers(m, F, B, r, top, mid):
    """B: +Z back up toward the fist. Guard wires, a pierced crown with finials, hanging prisms, the lit stone"""
    with m.tier(2):
        ringz(m, B, r * 1.16, mid - 0.028); ringz(m, B, r * 1.16, mid + 0.028)
    with m.tier(3):
        for k in range(4):
            a = TAU * k / 4 + 0.2
            m.add(cone(0.014, 0.0, 0.045, 4), 2, B @ T(r * S(a), r * C(a), top - 0.012), 'cyl', smooth=False)
        charm(m, F, (0.0, 0.02, -0.006), 0.09, kind='bottle')
    with m.tier(4):
        for k in range(3):
            a = TAU * k / 3 + 0.5; p = B @ V3((r * 1.3 * S(a), r * 1.3 * C(a), mid - 0.075))
            q_ = B @ V3((r * 1.14 * S(a), r * 1.14 * C(a), mid - 0.028))
            wire(m, Matrix(), [q_, p], 0.0028, q=2, sides=3)
            m.add(lathe([(0.0, -0.038), (0.012, -0.012), (0.0, 0.006)], 4), 3, T(*p), 'cyl', emi=0.7, cls='gem', smooth=False)
    for k in range(3):
        a = TAU * k / 3 + 1.0; d = (S(a), C(a), 0)
        m.add(gem(0.018, 0.022, 6), 3, Aim(B @ V3((r * 1.18 * S(a), r * 1.18 * C(a), mid)), B.to_3x3() @ V3(d)), 'cyl', emi=1.8, cls='gem', tier=5)
def lamp(name, kind):
    m, F = wpn(name)
    bail(m, F)
    B = F @ T(0, 0.33, 0) @ R('X', math.pi / 2)      # +Z of B points back up to the fist
    if kind == 'censer':
        for k in range(3):     # three chains down to the lid
            a = TAU * k / 3; end = B @ V3((0.062 * S(a), 0.062 * C(a), 0.11))
            top = F @ V3((0, 0.012, 0))
            pts = [top.lerp(end, i / 6) for i in range(7)]
            m.add(sweep(pts, [0.006 if i % 2 == 0 else 0.0105 for i in range(7)], 4), 2, Matrix(), 'box', smooth=False)
        m.add(lathe([(0.0, -0.015), (0.035, -0.012), (0.022, 0.012), (0.07, 0.04), (0.088, 0.078), (0.08, 0.095)], 8), 2, B, 'cyl', shade=grad(0, 0.095, 0.6, 1), sharp=40, etch=True)
        m.add(lathe([(0.072, 0.09), (0.066, 0.122)], 8), 3, B, 'cyl', emi=1.3)                  # the coals
        for k in range(5):
            a = TAU * k / 5; box(m, B @ R('Z', a), (0, 0.072, 0.108), (0.012, 0.01, 0.042), q=2)
        m.add(lathe([(0.082, 0.118), (0.075, 0.14), (0.045, 0.17), (0.016, 0.182), (0.014, 0.205), (0.0, 0.215)], 8), 2, B, 'cyl', sharp=35, etch=True)
        lamp_tiers(m, F, B, 0.078, 0.14, 0.085)
    elif kind == 'lantern':   # the barn lantern: a tin oil fount, a tall globe in wire guards, a crimped vented cap
        for sx in (-1, 1): wire(m, F, [(sx * 0.036, 0.002, 0), (sx * 0.085, 0.085, 0), (sx * 0.075, 0.135, 0)], 0.0055)
        m.add(lathe([(0.0, -0.028), (0.074, -0.024), (0.08, 0.008), (0.062, 0.022), (0.062, 0.034)], 8), 2, B, 'cyl', shade=grad(-0.03, 0.03, 0.65, 1), sharp=35, etch=True)
        m.add(lathe([(0.048, 0.034), (0.064, 0.085), (0.048, 0.152)], 8), 3, B, 'cyl', emi=1.4, shade=1.0)   # the globe
        for k in range(4):
            a = TAU * k / 4 + 0.4; wire(m, B, [(0.064 * S(a), 0.064 * C(a), 0.03), (0.078 * S(a), 0.078 * C(a), 0.088), (0.06 * S(a), 0.06 * C(a), 0.158)], 0.0065)
        m.add(lathe([(0.064, 0.15), (0.082, 0.162), (0.046, 0.192), (0.03, 0.198), (0.038, 0.222), (0.014, 0.238), (0.0, 0.238)], 8), 2, B, 'cyl', shade=grad(0.15, 0.24, 0.75, 1), sharp=30, etch=True)
        hoop(m, B, (0, 0, 0.254), 0.028, 0.0055, axis='y')
        stud(m, B @ V3((0, -0.08, -0.008)), B.to_3x3() @ V3((0, -1, 0)), 0.016)          # the wick wheel
        lamp_tiers(m, F, B, 0.07, 0.185, 0.092)
    elif kind == 'signal':    # a box signal lamp: a hooded bull's-eye, side vents and a chimney
        for sx in (-1, 1): wire(m, F, [(sx * 0.036, 0.002, 0), (sx * 0.07, 0.07, 0), (sx * 0.062, 0.15, 0)], 0.0055)
        box(m, B, (0, 0, 0.075), (0.125, 0.11, 0.15), q=2, ch=0.18, etch=True, shade=grad(0, 0.15, 0.65, 1))
        box(m, B, (0, 0, -0.012), (0.14, 0.125, 0.026), q=2); box(m, B, (0, 0, 0.162), (0.14, 0.125, 0.024), q=2)
        m.add(lathe([(0.052, 0.0), (0.052, 0.026), (0.044, 0.03)], 8, cap1=False), 2, B @ T(0, -0.055, 0.075) @ R('X', math.pi / 2), 'cyl')
        m.add(lathe([(0.044, 0.0), (0.032, 0.022), (0.0, 0.032)], 8), 3, B @ T(0, -0.072, 0.075) @ R('X', math.pi / 2), 'cyl', emi=1.5)   # bull's-eye
        for sx in (-1, 1): m.add(gem(0.032, 0.012, 6), 3, Aim(B @ V3((sx * 0.063, 0, 0.08)), B.to_3x3() @ V3((sx, 0, 0))), 'cyl', emi=0.9)
        wire(m, B, [(-0.06, -0.06, 0.112), (-0.03, -0.108, 0.132), (0.03, -0.108, 0.132), (0.06, -0.06, 0.112)], 0.011, q=2)   # hood
        m.add(lathe([(0.04, 0.17), (0.03, 0.2), (0.046, 0.21), (0.02, 0.232), (0.0, 0.235)], 8), 2, B, 'cyl', sharp=30)
        hoop(m, B, (0, 0, 0.25), 0.026, 0.0055, axis='y')
        lamp_tiers(m, F, B, 0.075, 0.176, 0.075)
    else:                     # a ship's lamp: a ribbed lens drum in a brass cage
        for sx in (-1, 1): wire(m, F, [(sx * 0.036, 0.002, 0), (sx * 0.09, 0.085, 0), (sx * 0.082, 0.14, 0)], 0.0055)
        m.add(lathe([(0.0, -0.02), (0.09, -0.015), (0.092, 0.012), (0.07, 0.022)], 8), 2, B, 'cyl', sharp=35, etch=True)
        m.add(lathe([(0.062, 0.022), (0.082, 0.04), (0.07, 0.055), (0.084, 0.072), (0.07, 0.09), (0.082, 0.107), (0.062, 0.125)], 8), 3, B, 'cyl', emi=1.3, sharp=25)
        for k in range(4):
            a = TAU * k / 4 + 0.4; wire(m, B, [(0.092 * S(a), 0.092 * C(a), 0.012), (0.092 * S(a), 0.092 * C(a), 0.135)], 0.006)
        m.add(lathe([(0.095, 0.126), (0.092, 0.142), (0.05, 0.175), (0.052, 0.19), (0.02, 0.212), (0.0, 0.214)], 8), 2, B, 'cyl', shade=grad(0.12, 0.22, 0.75, 1), sharp=30, etch=True)
        hoop(m, B, (0, 0, 0.236), 0.03, 0.006, axis='y')
        lamp_tiers(m, F, B, 0.082, 0.165, 0.074)
lamp('lantern', 'lantern'); lamp('censer', 'censer'); lamp('signallamp', 'signal'); lamp('shiplamp', 'ship')

# ---------------- staves and rods ----------------
def shaft(m, F, y0, y1, r, q=1, seg=7, gnarl=0.006, n=9):
    pts = [(gnarl * S(i * 2.3), y0 + (y1 - y0) * i / n, gnarl * C(i * 1.7)) for i in range(n + 1)]
    m.add(sweep(pts, [r * (1.0 + 0.16 * (i % 2)) for i in range(n + 1)], seg), q, F, 'cyl', shade=along(1, y1, y0, 0.66, 1.0))
def vtube(m, F, p, d, h=0.09, r=0.022):
    """a blown-glass vacuum tube in a brass socket, its filament lit"""
    p, d = V3(p), V3(d).normalized(); Fd = F.to_3x3() @ d
    M = Aim(F @ p, Fd) @ Sc(HEROIC_W)
    m.add(lathe([(r * 1.05, 0.0), (r * 1.05, 0.022)], 5), 2, M, 'cyl')
    m.add(lathe([(r * 0.8, 0.022), (r, h * 0.7), (0.0, h)], 5), 3, M, 'cyl', emi=0.9, cls='glass')
    m.add(cone(r * 0.22, 0.0, h * 0.6, 4), 2, M @ T(0, 0, 0.022), 'cyl', emi=1.6)
def coil(m, F, y0, y1, r, turns=4, tube=0.0085, q=0, x=0.0, z=0.0, n=5):
    n = turns * n
    wire(m, F, [(x + r * S(TAU * turns * i / n), y0 + (y1 - y0) * i / n, z + r * C(TAU * turns * i / n)) for i in range(n + 1)], tube, q=q, shade=1.0, sharp=60)
def gauge(m, F, p, r=0.028, d=(1, 0, 0)):
    M = Aim(F @ V3(p), F.to_3x3() @ V3(d)) @ Sc(HEROIC_W)
    m.add(lathe([(r, -0.012), (r * 1.08, 0.006), (r * 0.82, 0.01)], 6), 2, M, 'cyl', sharp=30)
    m.add(gem(r * 0.84, 0.004, 6), 3, M @ T(0, 0, 0.009), 'cyl', emi=0.55)
    m.add(block(r * 0.14, r * 1.2, 0.003), 0, M @ T(0, r * 0.2, 0.015) @ R('Z', 0.6), 'box', shade=0.35)

def raven(name):
    m, F = wpn(name)    # a crook of blackthorn: a carved raven, spread wings, hanging bones and feathers
    shaft(m, F, -1.04, 0.44, 0.022, gnarl=0.012, n=11)
    turned(m, F, [(0.012, 0.44), (0.03, 0.46), (0.0, 0.53)], q=2, seg=6)
    m.add(sweep([(0, -0.98, 0), (0, -1.08, 0.0), (0, -1.16, 0.012), (0, -1.2, 0.028)], [0.03, 0.06, 0.05, 0.028], 8), 0, F, 'cyl', shade=along(1, -0.98, -1.2, 0.7, 1.0))
    m.add(ball(0.048, 8, 5, (0.95, 1.05, 1.0)), 0, F @ T(0, -1.215, 0.045), 'cyl')
    m.add(loft([[(0.028, -1.24, 0.06), (-0.028, -1.24, 0.06), (0, -1.24, 0.022)], [(0.016, -1.31, 0.05), (-0.016, -1.31, 0.05), (0, -1.30, 0.028)], [(0, -1.355, 0.012)]]), 2, F, 'box', sharp=30)
    for sx in (-1, 1):
        stud(m, F @ V3((sx * 0.042, -1.228, 0.058)), F.to_3x3() @ V3((sx, -0.3, 0.3)), 0.014, q=3, emi=1.2)
        for i, (dy, l) in enumerate([(-0.55, 0.30), (-0.2, 0.27), (0.15, 0.22)]):
            feather(m, (sx * 0.035, -1.085 + i * 0.03, 0.0), (sx * 0.85, dy, -0.12 + i * 0.05), l, 0.033, q=0, curl=sx * 0.14, mat=F, side=(0, 1, 0))
    turned(m, F, [(0.028, -0.985), (0.036, -0.955), (0.026, -0.93)], q=2)
    for i, (x, z, l) in enumerate([(0.028, -0.03, 0.2), (-0.026, -0.028, 0.15), (0.0, -0.035, 0.25)]):
        y = -0.95 + i * 0.012
        wire(m, F, [(x * 0.5, y, -0.015), (x, y + 0.04, z), (x * 1.4, y + l * 0.55, z - 0.02)], 0.004, q=1, sides=3)
        feather(m, (x * 1.4, y + l * 0.55, z - 0.02), (x, 1, -0.15), 0.12, 0.022, q=3, curl=0.05, mat=F, emi=0.2)
    bone(m, (0.05, -0.93, -0.03), (0.07, -0.82, -0.045), 0.009, mat=F)
    with m.tier(2):
        for y in (-0.6, -0.3, 0.2): turned(m, F, [(0.031, y), (0.031, y + 0.028)], q=2)
        grip(m, F, -0.08, 0.09, 0.028, q=3)
    with m.tier(3):     # curled horns behind the head and a blue bottle
        for sx in (-1, 1): wire(m, F, [(sx * 0.04, -1.13, 0.0), (sx * 0.15, -1.17, 0.0), (sx * 0.19, -1.27, 0.0), (sx * 0.13, -1.32, 0.0)], [0.022, 0.017, 0.011, 0.0], q=2, sides=5)
        charm(m, F, (-0.03, -0.9, -0.02), 0.14, kind='bottle')
    with m.tier(4):     # a silver moon over the raven, a clear stone held in it
        wire(m, F, [(0.12 * S(a), -1.37 - 0.12 * C(a), 0.0) for a in (-2.2, -1.5, -0.75, 0.0, 0.75, 1.5, 2.2)], [0.0, 0.012, 0.018, 0.02, 0.018, 0.012, 0.0], q=2, sides=5)
        m.add(lathe([(0.0, -0.05), (0.032, -0.018), (0.032, 0.012), (0.0, 0.045)], 6), 3, F @ T(0, -1.42, 0.0) @ ALONGY, 'cyl', emi=0.9, cls='gem', smooth=False)
    for sx in (-1, 1): jewel(m, F, (sx * 0.09, -1.37, 0.0), (0, -1, 0), 0.024)
raven('ravenstaff')
MODELS['wpn_ravenstaff'].mats[0] = 'wood'       # the raven is carved

def galv(name):
    m, F = wpn(name)    # a galvanic rod: brass pommel, saddle-leather grip, a true copper winding, prongs round a crystal
    rod(m, F, -0.25, 0.5, 0.018, q=1, shade=0.9)
    grip(m, F, -0.075, 0.085, 0.025)
    coil(m, F, 0.24, 0.46, 0.04, 4, 0.0112)
    for y in (0.21, 0.47): turned(m, F, [(0.028, y), (0.05, y + 0.008), (0.05, y + 0.022), (0.028, y + 0.03)], q=2, sharp=30)
    turned(m, F, [(0.012, -0.29), (0.036, -0.275), (0.024, -0.24)], q=2)
    for k in range(3):
        a = TAU * k / 3
        wire(m, F, [(0.03 * S(a), 0.5, 0.03 * C(a)), (0.085 * S(a), 0.56, 0.085 * C(a)), (0.045 * S(a), 0.65, 0.045 * C(a))], [0.012, 0.01, 0.0], q=2, sides=5)
    m.add(loft([[(0, 0.515, 0)], [(0.04 * S(TAU * k / 6), 0.55, 0.04 * C(TAU * k / 6)) for k in range(6)], [(0.03 * S(TAU * k / 6), 0.595, 0.03 * C(TAU * k / 6)) for k in range(6)], [(0, 0.635, 0)]]), 3, F, 'cyl', emi=1.7, smooth=False)
    wire(m, F, [(0.02, -0.2, 0.0), (0.05, 0.02, -0.02), (0.035, 0.2, -0.02)], 0.006, q=0)           # the lead to the coil
    with m.tier(2): gauge(m, F, (0.025, 0.17, 0.03))
    with m.tier(3):     # a Leyden cell clipped under the rod
        turned(m, F, [(0.03, -0.2), (0.033, -0.19), (0.033, -0.11)], -0.06, q=3, cls='glass', emi=0.6)
        turned(m, F, [(0.036, -0.21), (0.036, -0.185)], -0.06, q=0); turned(m, F, [(0.036, -0.115), (0.01, -0.095)], -0.06, q=2)
        wire(m, F, [(0, -0.1, -0.06), (0.02, -0.04, -0.06), (0.04, 0.0, -0.022)], 0.006, q=0)
    with m.tier(4):
        coil(m, F, 0.5, 0.58, 0.075, 2, 0.008, n=6)
        vtube(m, F, (0, 0.14, 0.012), (0.1, -0.1, 1), 0.095, 0.024)
        vtube(m, F, (0, 0.11, -0.01), (1, -0.25, 0.2), 0.08, 0.02)
    for k in range(3):
        a = TAU * k / 3 + 1.05
        wire(m, F, [(0.0, 0.64, 0.0), (0.05 * S(a), 0.66, 0.05 * C(a)), (0.035 * S(a), 0.7, 0.035 * C(a)), (0.1 * S(a), 0.73, 0.1 * C(a))], [0.006, 0.006, 0.005, 0.0], q=3, sides=3, emi=2.0, cls='gem', tier=5)
galv('galvrod')

def voltaic(name):
    m, F = wpn(name)    # a voltaic pile: plates and wet felt stacked in glass rails, a knife switch at the grip
    rod(m, F, -0.22, 0.2, 0.019, q=1, shade=0.9)
    grip(m, F, -0.075, 0.085, 0.026)
    turned(m, F, [(0.012, -0.28), (0.034, -0.26), (0.022, -0.22)], q=2)
    turned(m, F, [(0.03, 0.18), (0.062, 0.2), (0.062, 0.22)], q=2, sharp=30)
    prof = []
    for i in range(5):
        y = 0.222 + i * 0.054
        prof += [(0.052, y), (0.052, y + 0.03), (0.034, y + 0.042)]
    m.add(lathe(prof, 6, cap0=True, cap1=True), 0, F @ ALONGY, 'cyl', sharp=20, shade=metal_top)
    for k in range(3):
        a = TAU * k / 3 + 0.5; wire(m, F, [(0.062 * S(a), 0.21, 0.062 * C(a)), (0.062 * S(a), 0.5, 0.062 * C(a))], 0.0062, q=2)
    turned(m, F, [(0.064, 0.49), (0.064, 0.51), (0.03, 0.535)], q=2, sharp=30)
    for sx in (-1, 1):
        wire(m, F, [(sx * 0.02, 0.53, 0), (sx * 0.065, 0.58, 0), (sx * 0.028, 0.66, 0)], [0.011, 0.009, 0.004], q=2)
        m.add(ball(0.016, 6, 4), 2, F @ T(sx * 0.028, 0.66, 0), 'cyl')
    m.add(gem(0.02, 0.05, 6), 3, Aim(F @ V3((0, 0.535, 0)), F.to_3x3() @ V3((0, 1, 0))), 'cyl', emi=1.7)
    box(m, F, (0.028, 0.14, 0.0), (0.016, 0.085, 0.04), q=1)                                          # knife switch
    wire(m, F, [(0.042, 0.11, 0.0), (0.068, 0.175, 0.0)], 0.006, q=2); m.add(ico(0.014), 1, F @ T(0.072, 0.186, 0.0), 'cyl')
    with m.tier(2): gauge(m, F, (0.0, 0.14, 0.035), 0.027, (0, 0, 1))
    with m.tier(3):
        coil(m, F, -0.2, -0.1, 0.028, 3, 0.0065)
        wire(m, F, [(0.04, 0.12, 0.01), (0.09, 0.28, 0.05), (0.064, 0.5, 0.02)], 0.0062, q=0)
        wire(m, F, [(0.028, -0.15, 0.0), (0.075, 0.0, -0.05), (0.03, 0.2, -0.05)], 0.0062, q=0)
    with m.tier(4):
        for sx in (-1, 1): vtube(m, F, (sx * 0.035, 0.2, 0.02), (sx * 0.8, -0.5, 0.35), 0.11, 0.028)
        hoop(m, F, (0, 0.6, 0), 0.085, 0.008, axis='x', q=0, n=10)
    for sx in (-1, 1): wire(m, F, [(sx * 0.028, 0.66, 0), (sx * 0.012, 0.68, 0.03), (sx * -0.004, 0.66, -0.02), (-sx * 0.028, 0.66, 0)], 0.0055, q=3, sides=3, emi=2.0, cls='gem', tier=5)
voltaic('voltaicrod')

def leyden(name):
    m, F = wpn(name)    # a Leyden jar held high on its own shaft: foil jar, brass caps, spark gap and ball
    shaft(m, F, -1.04, 0.45, 0.021, gnarl=0.0, n=6)
    grip(m, F, -0.08, 0.09, 0.027)
    turned(m, F, [(0.012, 0.45), (0.032, 0.47), (0.0, 0.53)], q=2, sharp=30)
    turned(m, F, [(0.078, -1.085), (0.078, -1.055), (0.052, -1.04), (0.028, -1.0)], q=2, sharp=35)
    turned(m, F, [(0.064, -1.23), (0.076, -1.19), (0.07, -1.085)], q=3, emi=1.0, shade=0.95)
    turned(m, F, [(0.081, -1.14), (0.079, -1.11)], q=0)                                     # the foil band
    turned(m, F, [(0.02, -1.268), (0.07, -1.252), (0.07, -1.228)], q=2, sharp=35)
    for k in range(3):
        a = TAU * k / 3 + 0.5; wire(m, F, [(0.078 * S(a), -1.07, 0.078 * C(a)), (0.086 * S(a), -1.155, 0.086 * C(a)), (0.072 * S(a), -1.24, 0.072 * C(a))], 0.008)
    rod(m, F, -1.34, -1.26, 0.009, q=2, seg=6)
    m.add(ball(0.03, 8, 5), 2, F @ T(0, -1.355, 0), 'cyl')
    for sx in (-1, 1):
        wire(m, F, [(sx * 0.02, -1.26, 0), (sx * 0.12, -1.29, 0), (sx * 0.085, -1.365, 0)], [0.008, 0.007, 0.005])
        stud(m, F @ V3((sx * 0.085, -1.365, 0)), F.to_3x3() @ V3((-sx, 0, 0)), 0.014, 0.022, q=3, emi=1.8)
    wire(m, F, [(0, -0.99, 0.03), (0.055, -0.75, 0.0), (-0.035, -0.5, -0.02), (0.024, -0.2, 0.012), (0.0, -0.09, 0.03)], 0.0065, q=0)
    with m.tier(2):
        for y in (-0.62, -0.3): turned(m, F, [(0.03, y), (0.03, y + 0.03)], q=2)
        gauge(m, F, (0.028, -0.93, 0.0), 0.034)
    with m.tier(3):
        coil(m, F, -0.92, -0.74, 0.038, 4, 0.0085)
        wire(m, F, [(0, -0.965, 0), (0.0, -0.97, 0.15)], 0.009, q=1)
        turned(m, F, [(0.034, -1.09), (0.034, -1.0)], 0.15, q=3, cls='glass', emi=0.8); turned(m, F, [(0.038, -1.0), (0.012, -0.975)], 0.15, q=2); turned(m, F, [(0.012, -1.115), (0.038, -1.09)], 0.15, q=2)
    with m.tier(4):
        wire(m, F, [(0, -0.965, 0), (0.0, -0.97, -0.15)], 0.009, q=1)
        turned(m, F, [(0.034, -1.09), (0.034, -1.0)], -0.15, q=3, cls='glass', emi=0.8); turned(m, F, [(0.038, -1.0), (0.012, -0.975)], -0.15, q=2); turned(m, F, [(0.012, -1.115), (0.038, -1.09)], -0.15, q=2)
        hoop(m, F, (0, -1.355, 0), 0.075, 0.008, axis='y', q=0, n=10)
        vtube(m, F, (0.02, -0.66, 0.0), (1, -0.6, 0), 0.1, 0.024)
    for k in range(4):
        a = TAU * k / 4 + 0.3
        wire(m, F, [(0, -1.385, 0), (0.06 * S(a), -1.42, 0.06 * C(a)), (0.045 * S(a), -1.46, 0.045 * C(a)), (0.12 * S(a), -1.5, 0.12 * C(a))], [0.007, 0.007, 0.006, 0.0], q=3, sides=3, emi=2.0, cls='gem', tier=5)
leyden('leydenstaff')

# ---------------- conjure work: cloth, twine, bone, horn, feathers and bottles ----------------
def fetish_doll(name):
    m, F = wpn(name)     # a stitched sack doll held by the legs: button eyes aglow, twine, black pins with glass heads
    m.add(lathe([(0.02, -0.01), (0.052, 0.025), (0.043, 0.075), (0.052, 0.11), (0.018, 0.13)], 8, lambda a: (1.0, 0.75)), 0, F @ T(0, 0.02, 0.0), 'cyl', shade=grad(0, 0.13, 0.65, 1), sharp=40)
    m.add(ball(0.058, 8, 5, (1.0, 0.82, 0.95)), 0, F @ T(0, 0.02, 0.18), 'cyl')
    m.add(lathe([(0.025, 0.12), (0.031, 0.128), (0.025, 0.137)], 8), 1, F @ T(0, 0.02, 0), 'cyl')
    for sx, r in ((-1, 0.019), (1, 0.014)): stud(m, F @ V3((sx * 0.022, -0.026, 0.19)), F.to_3x3() @ V3((sx * 0.2, -1, 0)), r, 0.01, q=3, emi=1.1, seg=8)
    for k in range(3): m.add(block(0.004, 0.004, 0.022), 1, F @ T(-0.018 + k * 0.018, -0.03, 0.16) @ R('Y', 0.5), 'box')
    for sx in (-1, 1):
        wire(m, F, [(sx * 0.035, 0.02, 0.105), (sx * 0.09, 0.015, 0.09), (sx * 0.115, 0.0, 0.05)], [0.02, 0.017, 0.022], q=0, sides=5, shade=0.9)
        wire(m, F, [(sx * 0.018, 0.02, 0.005), (sx * 0.032, 0.02, -0.055), (sx * 0.038, 0.015, -0.105)], [0.022, 0.018, 0.025], q=0, sides=5, shade=0.82)
    for i, a in enumerate((-0.8, 0.0, 0.7)): m.add(cone(0.008, 0.0, 0.055, 4), 1, F @ T(a * 0.025, 0.02, 0.228) @ R('Y', a), 'cyl', smooth=False)
    for p, d in [((0.02, -0.01, 0.06), (0.7, -0.6, 0.4)), ((-0.03, 0.0, 0.2), (-0.9, -0.3, 0.6))]:
        d = V3(d).normalized(); e = V3(p) + d * 0.09
        wire(m, F, [p, e], 0.004, q=2, sides=3)
        m.add(ico(0.014, 1), 3, F @ T(*e), 'cyl', emi=0.7)
    with m.tier(2):      # a string of trade beads and a bone at the hip
        hoop(m, F, (0, 0.02, 0.112), 0.05, 0.006, axis='z', q=2, n=8)
        bone(m, (0.055, -0.01, 0.02), (0.075, -0.015, -0.07), 0.008, mat=F)
    with m.tier(3):
        charm(m, F, (-0.05, -0.005, 0.05), 0.1, side=-1, kind='bottle')
        for sx in (-1, 1): feather(m, (sx * 0.035, 0.035, 0.205), (sx * 0.5, 0.2, 1), 0.12, 0.022, q=1, curl=0.2, mat=F)
    with m.tier(4):      # a crown of little horns, a red-thread halo and a stoppered phial on the chest
        for sx in (-1, 1): wire(m, F, [(sx * 0.04, 0.02, 0.215), (sx * 0.095, 0.02, 0.245), (sx * 0.085, 0.02, 0.31)], [0.018, 0.012, 0.0], q=2, sides=5)
        hoop(m, F, (0, 0.06, 0.19), 0.125, 0.0075, axis='y', q=1, n=8)
        for k in range(4):
            a = TAU * k / 4 + 0.8
            m.add(ico(0.016), 3, F @ T(0.125 * S(a), 0.06, 0.19 + 0.125 * C(a)), 'cyl', emi=0.6, cls='glass')
    jewel(m, F, (0.0, -0.018, 0.075), (0, -1, 0), 0.026)
    jewel(m, F, (0.0, 0.06, 0.318), (0, 0, 1), 0.02)
def bonefetish(name):
    m, F = wpn(name)    # a long-horned skull on a bound stick: twine, feathers and a rattle of bones
    rod(m, F, -0.13, 0.13, 0.017, q=1, seg=6, cls='wood', shade=0.9)
    grip(m, F, -0.07, 0.06, 0.023, q=1)
    m.add(loft([[(-0.052, 0.14, 0.02), (-0.038, 0.14, 0.055), (0.038, 0.14, 0.055), (0.052, 0.14, 0.02), (0.03, 0.14, -0.02), (-0.03, 0.14, -0.02)],
                [(-0.042, 0.19, 0.012), (-0.03, 0.19, 0.04), (0.03, 0.19, 0.04), (0.042, 0.19, 0.012), (0.02, 0.19, -0.014), (-0.02, 0.19, -0.014)],
                [(-0.016, 0.29, -0.004), (-0.012, 0.29, 0.012), (0.012, 0.29, 0.012), (0.016, 0.29, -0.004), (0.008, 0.29, -0.018), (-0.008, 0.29, -0.018)]]), 0, F, 'box', smooth=False, shade=1.0)
    for sx in (-1, 1):
        wire(m, F, [(sx * 0.035, 0.155, 0.045), (sx * 0.12, 0.15, 0.06), (sx * 0.15, 0.19, 0.1), (sx * 0.12, 0.23, 0.13)], [0.022, 0.016, 0.01, 0.0], q=0, sides=5)
        stud(m, F @ V3((sx * 0.03, 0.175, 0.045)), F.to_3x3() @ V3((sx * 0.4, 0.2, 1)), 0.014, q=3, emi=1.2)
        feather(m, (sx * 0.03, 0.13, 0.0), (sx * 0.7, -0.3, -0.6), 0.13, 0.024, q=1, curl=0.1, mat=F, side=(0, 1, 0))
    hoop(m, F, (0, 0.135, 0.012), 0.026, 0.008, axis='y', q=1, n=6)
    with m.tier(2):
        for x, z in ((0.0, -0.02), (0.03, 0.0)):
            wire(m, F, [(x * 0.3, 0.125, z), (x, 0.11, z - 0.06)], 0.003, q=1, sides=3)
            bone(m, (x, 0.11, z - 0.06), (x * 1.2, 0.1, z - 0.12), 0.0075, mat=F)
    with m.tier(3):
        charm(m, F, (0.0, -0.13, -0.008), 0.1, kind='bottle')
        charm(m, F, (-0.11, 0.155, 0.055), 0.11, side=-1, kind='tooth')
        turned(m, F, [(0.026, -0.14), (0.026, -0.115)], q=2); turned(m, F, [(0.016, -0.18), (0.0, -0.135)], q=2, seg=6)
    with m.tier(4):
        for k, l in ((-0.7, 0.14), (0.0, 0.18), (0.7, 0.13)):
            feather(m, (0, 0.14, 0.05), (k, -0.25, 1), l, 0.028, q=1, curl=0.15, mat=F)
        hoop(m, F, (0, 0.15, 0.15), 0.06, 0.0065, axis='y', q=1, n=8)
        for a in (-0.8, 0.0, 0.8): wire(m, F, [(0.06 * S(a), 0.15, 0.15 + 0.06 * C(a)), (0.0, 0.15, 0.15)], 0.0028, q=2, sides=3)
        m.add(ico(0.02), 3, F @ T(0, 0.15, 0.15), 'cyl', emi=1.0, cls='gem')
    jewel(m, F, (0.0, 0.2, 0.042), (0, 0, 1), 0.02); jewel(m, F, (0.0, 0.15, 0.225), (0, 0, 1), 0.018)
def grisgris(name):
    m, F = wpn(name)    # a fat conjure bag hung by its thong below the fist: stitched hide, roots and charms
    hoop(m, F, (0, 0, 0), 0.03, 0.006, axis='x', q=1, n=8)
    B = F @ T(0, 0.22, 0) @ R('X', math.pi / 2)      # +Z of B points back up to the fist
    for sx in (-1, 1): wire(m, F, [(sx * 0.008, 0.02, 0.0), (sx * 0.028, 0.09, 0), (sx * 0.02, 0.14, 0)], 0.0055, q=1)
    m.add(lathe([(0.0, -0.085), (0.05, -0.078), (0.078, -0.04), (0.07, 0.0), (0.04, 0.035), (0.022, 0.052), (0.046, 0.082), (0.028, 0.078)], 8, lambda a: (1.0, 0.78), cap1=True), 0, B, 'cyl', shade=grad(-0.085, 0.08, 0.62, 1), sharp=45)
    m.add(lathe([(0.027, 0.04), (0.033, 0.05), (0.027, 0.062)], 8), 1, B, 'cyl')
    for sx in (-1, 1): charm(m, F, (sx * 0.05, 0.2, 0.0), 0.02, side=sx, kind='tooth')
    wire(m, B, [(0, -0.062, -0.05), (0, -0.066, -0.008)], 0.004, q=1, sides=3); wire(m, B, [(-0.022, -0.064, -0.03), (0.022, -0.064, -0.03)], 0.004, q=1, sides=3)
    with m.tier(2):
        hoop(m, B, (0, 0, 0.028), 0.056, 0.0065, axis='z', q=2, n=8)
        stud(m, B @ V3((0, -0.062, -0.028)), B.to_3x3() @ V3((0, -1, 0)), 0.022)
    with m.tier(3):
        for sx in (-1, 1): feather(m, B @ V3((sx * 0.03, 0, 0.055)), B.to_3x3() @ V3((sx * 0.9, 0, 0.55)), 0.15, 0.026, q=1, curl=0.2, mat=Matrix(), side=F.to_3x3() @ V3((0, 1, 0)))
        charm(m, F, (0.0, 0.31, -0.02), 0.09, kind='bottle')
    with m.tier(4):
        bone(m, B @ V3((-0.1, -0.05, 0.02)), B @ V3((0.1, -0.05, -0.06)), 0.011)
        for sx in (-1, 1):
            wire(m, B, [(sx * 0.06, 0, -0.02), (sx * 0.12, 0, 0.0), (sx * 0.14, 0, 0.07)], [0.016, 0.011, 0.0], q=2, sides=5)
            charm(m, F, (sx * 0.085, 0.23, 0.0), 0.05, side=sx, kind='bottle')
    jewel(m, B, (0.0, -0.07, -0.03), (0, -1, 0), 0.03)
fetish_doll('hexdoll'); bonefetish('bonefetish'); grisgris('grisgris')
MODELS['wpn_hexdoll'].mats[0] = 'cloth'; MODELS['wpn_hexdoll'].mats[1] = 'leather'
MODELS['wpn_bonefetish'].mats[0] = 'none'; MODELS['wpn_bonefetish'].mats[1] = 'leather'
MODELS['wpn_grisgris'].mats[0] = 'leather'; MODELS['wpn_grisgris'].mats[1] = 'leather'

def gauntlet(name):
    m, F = wpn(name)     # a saddler's gauntlet on a brass frame: windings on the cuff, horned electrodes, a spark core
    turned(m, F, [(0.052, -0.155), (0.074, -0.14), (0.058, -0.075)], q=2, sharp=35)
    m.add(lathe([(0.066, -0.08), (0.084, -0.02), (0.08, 0.045), (0.062, 0.085), (0.0, 0.092)], 8, lambda a: (0.92, 1.0)), 1, F @ ALONGY, 'cyl', shade=grad(-0.08, 0.09, 0.72, 1), sharp=45)
    for i in range(3): turned(m, F, [(0.066, -0.142 + i * 0.026), (0.08, -0.134 + i * 0.026), (0.066, -0.126 + i * 0.026)], q=0)   # copper windings
    box(m, F, (0, 0.0, 0.075), (0.105, 0.11, 0.035), q=2, ch=0.3, etch=True)
    for i in range(3): m.add(cone(0.018, 0.0, 0.05, 5), 2, F @ Aim((-0.042 + 0.042 * i, 0.07, 0.072), (0, 0.8, 0.6)), 'cyl', sharp=30)
    for sx in (-1, 1):
        wire(m, F, [(sx * 0.038, -0.04, 0.085), (sx * 0.055, 0.0, 0.155), (sx * 0.03, 0.055, 0.175)], [0.014, 0.011, 0.006], q=2, sides=5)
        m.add(ball(0.017, 6, 4), 3, F @ T(sx * 0.03, 0.055, 0.175), 'cyl', emi=1.7)
        stud(m, F @ V3((sx * 0.077, 0.02, 0.0)), F.to_3x3() @ V3((sx, 0, 0)), 0.02, q=2)
    m.add(ball(0.03, 8, 4), 3, F @ T(0, -0.012, 0.102), 'cyl', emi=1.5)
    wire(m, F, [(-0.075, -0.12, 0.02), (-0.1, -0.06, 0.06), (-0.06, -0.03, 0.09)], 0.011, q=0)
    with m.tier(2):
        gauge(m, F, (0.082, -0.05, 0.02), 0.026)
        hoop(m, F, (0, -0.165, 0), 0.066, 0.01, axis='y', q=1, n=8)         # the harness strap
    with m.tier(3):
        wire(m, F, [(0.075, -0.12, 0.02), (0.11, -0.05, 0.07), (0.055, 0.02, 0.1)], 0.01, q=0)
        for sx in (-1, 1): vtube(m, F, (sx * 0.05, -0.09, 0.055), (sx * 0.55, -0.6, 0.6), 0.085, 0.022)
    with m.tier(4):
        coil(m, F, -0.135, -0.075, 0.1, 2, 0.009, n=6)
        hoop(m, F, (0, 0.06, 0.19), 0.055, 0.008, axis='y', q=0, n=8)
        vtube(m, F, (0, -0.05, 0.09), (0, -0.5, 1), 0.11, 0.028)
    for sx in (-1, 1): wire(m, F, [(sx * 0.03, 0.055, 0.175), (sx * 0.01, 0.1, 0.2), (sx * 0.025, 0.11, 0.155), (0, 0.15, 0.175)], [0.007, 0.007, 0.006, 0.0], q=3, sides=3, emi=2.0, cls='gem', tier=5)
gauntlet('teslagauntlet')

# ---------------- off hand (left fist), shields on the left forearm ----------------
m, F = off('shield', 'forearm.L', 'elL')     # an iron-bound buckler: planked face, heavy rim, rivets, a star boss and spike
SF = T(*((J['elL'] + J['wrL']) / 2 + Vector((0.075, -0.01, 0)))) @ R('Y', math.pi / 2)
m.add(lathe([(0.0, -0.012), (0.25, -0.012), (0.255, 0.008), (0.14, 0.038), (0.0, 0.048)], 16), 0, SF, 'box', shade=lambda p, n: 0.72 + 0.28 * min(1, math.hypot(p.x, p.y) / 0.25) if int((p.x + 1) / 0.085) % 2 else 0.9, sharp=45)
m.add(lathe([(0.238, 0.004), (0.252, 0.038), (0.285, 0.032), (0.285, -0.008), (0.246, -0.016)], 16), 2, SF, 'cyl', sharp=40)
star = [((0.15 if i % 2 == 0 else 0.066) * S(TAU * i / 10), (0.15 if i % 2 == 0 else 0.066) * C(TAU * i / 10)) for i in range(10)]
m.add(slab([(-b, a) for a, b in star], 0.02, 0.012, 'xy'), 1, SF @ T(0, 0, 0.04), 'box', sharp=30, cls='metal', etch=True)
m.add(lathe([(0.072, 0.045), (0.06, 0.075), (0.022, 0.095), (0.0, 0.15)], 8), 2, SF, 'cyl', sharp=30)
for k in range(5):
    a = TAU * (k + 0.5) / 5; stud(m, SF @ V3((0.262 * S(a), 0.262 * C(a), 0.035)), SF.to_3x3() @ V3((0, 0, 1)), 0.019)
with m.tier(2):
    for k in range(5):
        a = TAU * k / 5; stud(m, SF @ V3((0.262 * S(a), 0.262 * C(a), 0.035)), SF.to_3x3() @ V3((0, 0, 1)), 0.019)
with m.tier(3):      # an inner ring and iron straps to the rim
    hoop(m, SF, (0, 0, 0.032), 0.185, 0.011, axis='z', q=2, n=16)
    for k in range(4):
        a = TAU * k / 4 + 0.79; wire(m, SF, [(0.15 * S(a), 0.15 * C(a), 0.04), (0.25 * S(a), 0.25 * C(a), 0.036)], 0.012, q=2)
with m.tier(4):      # horn points round the rim
    for k in range(8):
        a = TAU * k / 8
        m.add(cone(0.026, 0.0, 0.085, 5), 2, SF @ Aim((0.278 * S(a), 0.278 * C(a), 0.012), (S(a), C(a), 0.15)), 'cyl', sharp=30)
for k in range(5):
    a = TAU * (k + 0.5) / 5; jewel(m, SF, (0.105 * S(a), 0.105 * C(a), 0.055), (0, 0, 1), 0.024)

m, F = off('riot', 'forearm.L', 'elL')       # a tall boiler-plate pavise: curved iron, riveted frame, a lamp-lit slit, a skull
c = (J['elL'] + J['wrL']) / 2 + Vector((0.09, -0.03, -0.05))
RT = T(*c)
def curve_x(y): return 0.03 - 1.1 * y * y
zs = [(-0.36, 0.14), (-0.29, 0.205), (0.0, 0.215), (0.28, 0.21), (0.36, 0.12)]
front = [[(curve_x(w * f) + 0.012, w * f, z) for f in (-1, -0.5, 0, 0.5, 1)] for z, w in zs]
back = [[(x - 0.024, y, z) for x, y, z in r] for r in front]
m.add(strip(front + back[::-1]), 0, RT, 'box', shade=lambda p, n: 0.6 if n.x < -0.5 else 0.68 + 0.32 * min(1, max(0, (p.z + 0.36) / 0.72)), sharp=40)
edge = [r[0] for r in front] + front[-1][1:] + [r[-1] for r in front[::-1]][1:] + front[0][::-1][1:]
m.add(sweep([V3(p) + V3((-0.008, 0, 0)) for p in edge], 0.022, 5, cap=False), 2, RT, 'box', sharp=40)
for z in (-0.19, 0.11):
    bar = [(curve_x(y) + 0.022, y, z) for y in (-0.2, -0.1, 0, 0.1, 0.2)]
    m.add(sweep(bar, 0.024, 4, 1.0, (0, 0, 1), phase=math.pi / 4), 2, RT, 'box', sharp=30)
    for y in (-0.165, -0.085, 0.085, 0.165): stud(m, RT @ V3((curve_x(y) + 0.04, y, z)), (1, y * 2, 0), 0.018)
box(m, RT, (0.05, 0, 0.215), (0.02, 0.17, 0.062), q=2, ch=0.3)
box(m, RT, (0.062, 0, 0.215), (0.012, 0.135, 0.028), q=3, ch=0.3, emi=0.5)
sk = RT @ T(0.05, 0, -0.04) @ R('Z', math.pi / 2)
with m.tier(2):
    for z in (-0.3, 0.3):
        for y in (-0.11, 0.0, 0.11): stud(m, RT @ V3((curve_x(y) + 0.02, y, z)), (1, y * 2, 0), 0.02)
with m.tier(3):
    m.add(loft([[(-0.05, 0, 0.035), (-0.03, 0, 0.07), (0.03, 0, 0.07), (0.05, 0, 0.035), (0.025, 0, -0.01), (0.014, 0, -0.065), (-0.014, 0, -0.065), (-0.025, 0, -0.01)],
                [(-0.032, -0.03, 0.033), (-0.02, -0.03, 0.052), (0.02, -0.03, 0.052), (0.032, -0.03, 0.033), (0.015, -0.028, 0.0), (0.008, -0.026, -0.05), (-0.008, -0.026, -0.05), (-0.015, -0.028, 0.0)]], True, True), 2, sk, 'box', sharp=30)
    for sx in (-1, 1):
        m.add(sweep([(sx * 0.035, -0.012, 0.055), (sx * 0.10, -0.012, 0.075), (sx * 0.14, -0.012, 0.145)], [0.02, 0.014, 0.0], 5), 2, sk, 'cyl')
        stud(m, sk @ V3((sx * 0.02, -0.031, 0.026)), sk.to_3x3() @ V3((0, -1, 0)), 0.012, 0.004, q=1)
with m.tier(4):
    for y in (-0.16, 0.0, 0.16):
        m.add(cone(0.03, 0.0, 0.1, 5), 2, RT @ Aim((curve_x(y) - 0.004, y, 0.355 if y == 0 else 0.34), (0, y, 1)), 'cyl', sharp=30)
    for y in (-0.125, 0.125): m.add(slab([(y - 0.04, 0.06), (y + 0.04, 0.06), (y + 0.03, -0.12), (y, -0.15), (y - 0.03, -0.12)], 0.01, 0.0, 'yz'), 2, RT @ T(curve_x(y) + 0.02, 0, 0), 'box', etch=True)
for y in (-0.135, 0.135): jewel(m, RT, (curve_x(y) + 0.026, y, 0.215), (1, 0, 0), 0.028)
jewel(m, RT, (curve_x(0) + 0.06, 0, -0.14), (1, 0, 0), 0.032)

m, F = off('bible')       # a fat clasped bible: raised spine ribs, brass corners and a cross
B = F @ T(0, 0.025, 0.0)
box(m, B, (0.0, 0.006, 0), (0.052, 0.15, 0.20), q=3, ch=0.08, shade=0.9)     # the pages
for sx in (-1, 1): box(m, B, (sx * 0.031, 0, 0), (0.013, 0.172, 0.222), q=0, ch=0.2)
m.add(sweep([(0, -0.085, -0.108), (0, -0.085, 0.108)], 0.036, 8, 0.6, (0, 1, 0), phase=OCT), 0, B, 'box', sharp=30)
for z in (-0.07, 0.0, 0.07): rod(m, B @ T(0, 0, z), -0.115, -0.095, 0.009, q=2, seg=5)
for sx in (-1, 1):
    box(m, B, (sx * 0.04, 0.006, 0.012), (0.01, 0.022, 0.11), q=2, ch=0.2, emi=0.08)
    box(m, B, (sx * 0.0405, 0.006, 0.034), (0.01, 0.075, 0.022), q=2, ch=0.2, emi=0.08)
box(m, B, (0.0, 0.089, 0.0), (0.078, 0.018, 0.034), q=2, ch=0.2)
m.add(slab([(-0.008, 0), (0.008, 0), (0.01, -0.065), (0, -0.052), (-0.01, -0.065)], 0.004, 0, 'yz'), 1, B @ T(0.012, 0.035, -0.106), 'box')
with m.tier(2):
    for sx in (-1, 1):
        for y in (-0.064, 0.064):
            for z in (-0.088, 0.088): stud(m, B @ V3((sx * 0.037, y, z)), B.to_3x3() @ V3((sx, 0, 0)), 0.022, 0.009, seg=4)
with m.tier(3):
    box(m, B, (0.0, 0.089, -0.065), (0.082, 0.016, 0.026), q=2); box(m, B, (0.0, 0.089, 0.065), (0.082, 0.016, 0.026), q=2)
    charm(m, B, (0.0, 0.04, -0.112), 0.09)
with m.tier(4):
    for sx in (-1, 1):
        hoop(m, B, (sx * 0.042, 0.006, 0.034), 0.052, 0.007, axis='x', q=2, n=8)
    for z in (-0.108, 0.108): box(m, B, (0, -0.092, z), (0.075, 0.03, 0.022), q=2)
for sx in (-1, 1): jewel(m, B, (sx * 0.046, 0.006, 0.034), (sx, 0, 0), 0.022, q=2)

m, F = off('flask')        # a dented hip flask: brass bands, a stopper on a chain
B = F @ T(0, 0.042, 0.0)
m.add(lathe([(0.04, -0.092), (0.07, -0.075), (0.074, 0.03), (0.062, 0.062), (0.02, 0.078)], 10, lambda a: (1.0, 0.42), cap0=True, cap1=True), 0, B, 'cyl', shade=grad(-0.09, 0.08, 0.66, 1), sharp=40, etch=True)
m.add(lathe([(0.019, 0.076), (0.017, 0.098), (0.027, 0.103), (0.027, 0.128), (0.012, 0.138)], 8, cap1=True), 2, B, 'cyl', sharp=30)
m.add(sweep([(0.022, 0, 0.11), (0.062, 0, 0.098), (0.064, 0, 0.055)], 0.004, 3), 2, B, 'box')
with m.tier(2):
    for z in (-0.064, 0.022): m.add(lathe([(0.075, z), (0.079, z + 0.009), (0.075, z + 0.018)], 10, lambda a: (1.0, 0.46)), 2, B, 'cyl')
with m.tier(3):
    for sy in (-1, 1): stud(m, B @ V3((0, sy * 0.033, -0.02)), B.to_3x3() @ V3((0, sy, 0)), 0.028, 0.012, seg=8)
    m.add(lathe([(0.046, -0.108), (0.074, -0.08), (0.076, -0.052)], 10, lambda a: (1.0, 0.48), cap0=True), 1, B, 'cyl', cls='leather')
with m.tier(4):
    m.add(lathe([(0.03, 0.135), (0.036, 0.148), (0.018, 0.165), (0.0, 0.185)], 6), 2, B, 'cyl', sharp=30)
    charm(m, B, (0.064, 0.0, 0.055), 0.11)
for sy in (-1, 1): jewel(m, B, (0.0, sy * 0.044, -0.02), (0, sy, 0), 0.018)

m, F = off('spyglass')     # a three-draw brass glass with a leather barrel and a lens
turned(m, F, [(0.017, -0.085), (0.026, -0.078), (0.022, -0.06), (0.022, 0.035), (0.028, 0.04), (0.028, 0.052), (0.027, 0.055), (0.027, 0.13), (0.033, 0.136), (0.033, 0.148)], q=2, shade=1.0, sharp=30)
turned(m, F, [(0.035, 0.148), (0.038, 0.28)], q=0, shade=0.95)
turned(m, F, [(0.038, 0.275), (0.05, 0.29), (0.05, 0.318), (0.042, 0.322)], q=2, sharp=30)
turned(m, F, [(0.04, 0.314), (0.02, 0.326), (0.0, 0.329)], q=3, emi=0.35)
with m.tier(2):
    for y in (0.165, 0.255): turned(m, F, [(0.04, y), (0.043, y + 0.008), (0.04, y + 0.016)], q=1)
with m.tier(3):
    turned(m, F, [(0.039, 0.19), (0.041, 0.235)], q=2, etch=True)
    wire(m, F, [(0.0, 0.16, -0.036), (0.0, 0.2, -0.09), (0.0, 0.26, -0.04)], 0.0065, q=1)
with m.tier(4):
    turned(m, F, [(0.052, 0.3), (0.062, 0.365), (0.05, 0.362)], q=2)
    for y in (0.15, 0.27): turned(m, F, [(0.047, y), (0.047, y + 0.012)], q=2)
jewel(m, F, (0.042, 0.212, 0.0), (1, 0, 0), 0.015); jewel(m, F, (0.0, -0.088, 0.0), (0, -1, 0), 0.017)

m, F = off('cards')        # a fanned dead man's hand
for i in range(5):
    a = -0.52 + 0.26 * i
    C0 = F @ T(0.004 * i - 0.008, 0.02, -0.02) @ R('X', a)
    card = [(-0.03, 0.0), (0.03, 0.0), (0.037, 0.008), (0.037, 0.122), (0.03, 0.13), (-0.03, 0.13), (-0.037, 0.122), (-0.037, 0.008)]
    m.add(slab(card, 0.0036, 0, 'yz'), 3, C0, 'box', smooth=False, shade=1.0 - 0.04 * (4 - i))
    for sx in (-1, 1):
        x = sx * 0.0024
        m.add(mesh([(x, -0.024, 0.104), (x, -0.016, 0.116), (x, -0.008, 0.104), (x, -0.016, 0.092)], [(0, 1, 2, 3) if sx < 0 else (3, 2, 1, 0)]), 1 if i % 2 else 0, C0, 'box', smooth=False)
        if i == 4: m.add(mesh([(x, -0.018, 0.062), (x, 0.0, 0.095), (x, 0.018, 0.062), (x, 0.0, 0.035)], [(0, 1, 2, 3) if sx < 0 else (3, 2, 1, 0)]), 1, C0, 'box', smooth=False)
    with m.tier(4):      # gilt edges
        wire(m, C0, [(0, -0.03, 0.131), (0, 0.03, 0.131)], 0.0036, q=2, sides=3)
with m.tier(2):          # a gold coin under the thumb
    m.add(lathe([(0.022, -0.012), (0.022, 0.012)], 8, cap0=True, cap1=True), 2, F @ T(0, 0.02, -0.02) @ R('Y', math.pi / 2), 'cyl')
with m.tier(3): charm(m, F, (0.0, 0.0, -0.035), 0.09, kind='tooth')
jewel(m, F, (0.013, 0.02, -0.02), (1, 0, 0), 0.018, q=2); jewel(m, F, (-0.013, 0.02, -0.02), (-1, 0, 0), 0.018, q=2)

m, F = off('pistol')       # a derringer: two short barrels one over the other, a bird's-head grip
m.add(sweep([(0, -0.004, 0.022), (0, -0.022, -0.012), (0, -0.04, -0.042), (0, -0.04, -0.066)], [0.019, 0.022, 0.025, 0.017], 6, 0.6, (1, 0, 0)), 1, F, 'box', shade=along(2, -0.07, 0.02, 1.0, 0.75), sharp=55)
plate(m, F, [(-0.024, 0.024), (-0.008, 0.004), (0.036, 0.008), (0.042, 0.06), (0.01, 0.074), (-0.018, 0.064)], 0.026, q=0, bev=0.004, shade=metal_top, etch=True, sharp=35)
for z in (0.062, 0.035): rod(m, F, 0.038, 0.13, 0.0135, z, sharp=20)
box(m, F, (0, 0.082, 0.049), (0.014, 0.09, 0.016), q=0)
plate(m, F, [(-0.014, 0.064), (0.0, 0.074), (-0.012, 0.086), (-0.03, 0.098), (-0.044, 0.095), (-0.026, 0.078), (-0.026, 0.056)], 0.011, q=0, sharp=30)
wire(m, F, [(0, 0.02, 0.006), (0, 0.016, -0.014), (0, 0.026, -0.026)], [0.0055, 0.005, 0.002], q=0)
plate(m, F, [(0.11, 0.072), (0.126, 0.072), (0.122, 0.086)], 0.005, q=2)
with m.tier(2):
    for z in (0.062, 0.035): turned(m, F, [(0.0165, 0.116), (0.0165, 0.13)], z)
with m.tier(3):
    for sx in (-1, 1): stud(m, F @ V3((sx * 0.015, -0.026, -0.024)), F.to_3x3() @ V3((sx, 0, 0)), 0.013)
    plate(m, F, [(-0.016, 0.024), (0.028, 0.02), (0.03, 0.054), (-0.004, 0.062)], 0.033, q=2, etch=True)
    charm(m, F, (0, -0.042, -0.072), 0.06)
with m.tier(4):
    plate(m, F, [(0.04, 0.072), (0.108, 0.072), (0.104, 0.086), (0.046, 0.086)], 0.008, q=2)
    wire(m, F, [(0, 0.036, 0.004), (0, 0.04, -0.028), (0, 0.012, -0.034), (0, -0.012, -0.02)], 0.0045, q=2)
jewel(m, F, (0.018, 0.006, 0.042), (1, 0, 0), 0.012)

# what the four swatch quarters are, where the category's default is wrong
for nm, mats in (('off_shield', ('wood', 'metal', 'metal', 'gem')), ('off_riot', ('metal', 'metal', 'metal', 'glass')), ('off_flask', ('metal', 'leather', 'metal', 'gem')),
                 ('off_spyglass', ('leather', 'leather', 'metal', 'glass')), ('off_pistol', ('metal', 'wood', 'metal', 'gem'))):
    MODELS[nm].mats = list(mats)
# the quarters painted as a metal of their own: brass for the brass-framed arms, copper for the galvanic work
for nm in ('wpn_repeater', 'wpn_enfield'): MODELS[nm].mats[3] = 'metal'
for nm in ('wpn_galvrod', 'wpn_voltaicrod', 'wpn_leydenstaff', 'wpn_teslagauntlet'): MODELS[nm].mats[0] = 'metal'; MODELS[nm].mats[1] = 'leather' if nm != 'wpn_leydenstaff' else 'wood'
