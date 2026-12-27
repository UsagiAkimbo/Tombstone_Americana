# Armor and dress pieces (the Outfitter's file): hats, shoulders, holster and sheath, spurs, neckwear.
# Shared tools: gearlib.py. Build: build_gear.py (see its head). Convention: docs/GEAR_TIERS.md.
import math
from mathutils import Vector, Matrix
from gearlib import *

OVAL = lambda a: (0.93, 1.06)     # hats are longer front to back than side to side
ROUND = lambda a: (1.0, 1.0)

def crown(m, prof, q=0, seg=12, crease=0.0, pinch=0.0, shape=OVAL, mat=HB, lean=0.0):
    """prof: (r, z) from the band up, ending in (0, z); crease presses the top along the middle, pinch narrows the front"""
    top = max(z for r, z in prof)
    def fn(a, p):
        h = min(1, max(0, p.z / top))
        f = max(0, C(a)) ** 3
        p.x *= 1 - pinch * f * h
        if crease and p.z > top * 0.8: p.z -= crease * max(0, 1 - abs(p.x) / 0.07)
        p.y += lean * h
        return p
    m.add(lathe(prof, seg, shape, fn), q, mat, 'cyl', shade=lambda p, n: 0.72 + 0.28 * min(1, max(0, p.z / top)) * (1 if p.z > -0.001 else 0.9))

def brim(m, r_in, r_out, q=0, curl=0.0, front=0.0, back=0.0, wave=0.0, seg=20, shape=OVAL, th=0.018, mat=HB, out=None, edge=1, lift=0.0, uvscale=1.0, pin=0.0):
    """a felt brim with thickness and a bound edge. curl lifts the sides, front/back lift (or drop) the front and back,
    out(a) stretches the outline, pin folds the wearer's right side up against the crown, edge the swatch of the binding"""
    def pt(k, t, off):
        a = TAU * k / seg; sx, sy = shape(a)
        r = r_in + (r_out * (out(a) if out else 1) - r_in) * t
        side = abs(S(a)); f = max(0, C(a)); b = max(0, -C(a))
        z = lift * t + curl * side ** 3 * t ** 2 + front * f ** 2 * t ** 2 + back * b ** 2 * t ** 2 + wave * S(3 * a) * t ** 2
        x = r * S(a) * sx * (1 - 0.14 * (curl / 0.08 if curl > 0 else 0) * side ** 3 * t ** 2)
        y = -r * C(a) * sy
        if pin and S(a) < -0.45:
            w = min(1, (-S(a) - 0.45) / 0.4) * t
            z += pin * w; x += 0.09 * w * t
        return (x, y, z + off)
    ts = [0.0, 0.62, 1.0]
    top = [[pt(k, t, th / 2 * (1 - 0.35 * t)) for k in range(seg)] for t in ts]
    bot = [[pt(k, t, -th / 2 * (1 - 0.35 * t)) for k in range(seg)] for t in ts]
    rad = lambda p: math.hypot(p.x, p.y)
    hl = lambda p, n: (0.72 + 0.28 * min(1, max(0, (rad(p) - r_in) / (r_out - r_in + 1e-6))))
    m.add(loft(top, False, False, out=lambda c: (0, 0, 1)), q, mat, 'cyl', shade=hl, uvscale=uvscale, sharp=75)
    m.add(loft(bot, False, False, out=lambda c: (0, 0, -1)), q, mat, 'cyl', shade=lambda p, n: 0.55 + 0.3 * min(1, max(0, (rad(p) - r_in) / (r_out - r_in + 1e-6))), uvscale=uvscale, sharp=75)
    lip = [[pt(k, 1.035, 0) for k in range(seg)]]
    m.add(loft([top[-1], lip[0], bot[-1]], False, False, out=lambda c: (c.x, c.y, 0)), edge, mat, 'cyl', shade=0.95, uvscale=uvscale, sharp=80)

def band(m, r, h, q=1, z=0.008, shape=OVAL, seg=12, conchos=0, stitched=True, mat=HB, grow=0.004):
    m.add(lathe([(r + grow * 0.4, z), (r + grow, z + h * 0.5), (r + grow * 0.2, z + h)], seg, shape), q, mat, 'cyl', shade=0.95)
    for i in range(conchos):
        a = (i - (conchos - 1) / 2) * 0.62
        sx, sy = shape(a); rr = r + grow
        p = (rr * S(a) * sx, -rr * C(a) * sy, z + h * 0.5)
        stud_at(m, mat, p, (S(a) / sx, -C(a) / sy, 0.1), h * (0.62 if i == conchos // 2 else 0.46))

def hat(name, kind):
    m = model('hat_' + name, 'head', 'head')
    if kind == 'stetson':      # the gunslinger: a cattleman crease, sides rolled hard, a concho band and a hawk feather
        crown(m, [(0.130, -0.004), (0.133, 0.05), (0.124, 0.115), (0.106, 0.158), (0.06, 0.168), (0.0, 0.162)], crease=0.042, pinch=0.28)
        brim(m, 0.128, 0.285, curl=0.115, front=-0.012, back=0.012, lift=0.006)
        band(m, 0.133, 0.036, conchos=3)
        # tier add-ons (docs/GEAR_TIERS.md): 3 two more conchos, 4 a ring of them round the back
        for n, angles in ((3, (-1.25, 1.25)), (4, (-2.1, 2.1, math.pi))):
            with m.tier(n):
                for a in angles: stud_at(m, HB, (0.137 * S(a) * 0.93, -0.137 * C(a) * 1.06, 0.026), (S(a), -C(a), 0.1), 0.017)
        feather(m, (-0.128, 0.02, 0.035), (-0.25, 0.55, 0.8), 0.17, 0.024, curl=-0.2, side=(0, 1, -0.6))
    elif kind == 'highcrown':  # ten gallons of swagger
        crown(m, [(0.130, -0.004), (0.132, 0.07), (0.122, 0.17), (0.108, 0.228), (0.06, 0.248), (0.0, 0.232)], crease=0.04, pinch=0.3, lean=0.012)
        brim(m, 0.128, 0.30, curl=0.075, front=0.022, back=0.02)
        band(m, 0.133, 0.042, conchos=5)
    elif kind == 'flatbrim':   # the duellist's gambler: a hard flat brim and a low drum crown
        crown(m, [(0.130, -0.004), (0.131, 0.098), (0.122, 0.13), (0.098, 0.128), (0.0, 0.142)])
        brim(m, 0.128, 0.295, curl=0.008, th=0.022)
        band(m, 0.132, 0.034, conchos=7)
    elif kind == 'bowler':     # round, hard and tall, a brass pin and a playing card stuck in the band
        crown(m, [(0.130, -0.004), (0.142, 0.045), (0.137, 0.102), (0.108, 0.143), (0.06, 0.165), (0.0, 0.17)], seg=18)
        brim(m, 0.128, 0.19, curl=0.045, front=0.004, th=0.024, seg=20)
        band(m, 0.135, 0.032, conchos=1)
        m.add(slab([(-0.028, 0), (0.028, 0), (0.028, 0.085), (-0.028, 0.085)], 0.004), 3, HB @ T(-0.135, -0.03, 0.03) @ R('Z', -1.35) @ R('Y', 0.22), 'box', smooth=False)
    elif kind == 'tophat':     # a stovepipe with a flare, goggles strapped round it
        crown(m, [(0.126, -0.004), (0.120, 0.08), (0.126, 0.19), (0.146, 0.272), (0.13, 0.285), (0.0, 0.278)])
        brim(m, 0.124, 0.205, curl=0.055, front=-0.006, back=-0.006, th=0.022)
        band(m, 0.126, 0.052, shape=OVAL)
        for sx in (-1, 1):
            c = V3((sx * 0.048, -0.137, 0.04))
            m.add(lathe([(0.04, 0), (0.042, 0.022), (0.03, 0.028)], 10), 2, HB @ Aim(c, (sx * 0.3, -1, 0.15)), 'cyl', sharp=35)
            m.add(gem(0.03, 0.012, 10), 3, HB @ Aim(c + V3((sx * 0.009, -0.028, 0.004)), (sx * 0.3, -1, 0.15)), 'cyl', emi=0.55)
    elif kind == 'slouch':     # a drifter's battered slouch: a wavy floppy brim, one side turned up, a shell casing band
        crown(m, [(0.132, -0.004), (0.138, 0.06), (0.118, 0.13), (0.07, 0.142), (0.0, 0.118)], crease=0.022, pinch=0.2, lean=0.018)
        brim(m, 0.13, 0.29, curl=0.03, front=0.026, back=-0.07, wave=0.022)
        band(m, 0.136, 0.028, stitched=False)
        for i in range(5):
            a = 0.75 + i * 0.2; p = V3((0.14 * S(a) * 0.93, -0.14 * C(a) * 1.06, 0.01))
            m.add(cone(0.009, 0.006, 0.048, 5), 2, HB @ Aim(p, (S(a) * 0.1, -C(a) * 0.1, 1)), 'cyl', sharp=30)
    elif kind == 'kepi':       # a tall forage cap leaning forward, a lacquered peak, crossed-arms badge
        k = HB @ T(0, 0.006, -0.002)
        m.add(lathe([(0.128, -0.012), (0.131, 0.045), (0.122, 0.11), (0.112, 0.146), (0.0, 0.138)], 16, lambda a: (0.97, 1.06),
                    lambda a, p: p + V3((0, -0.035 * max(0, p.z) / 0.14, -0.042 * max(0, C(a)) * max(0, p.z) / 0.14))), 0, k, 'cyl', shade=grad(-0.01, 0.14, 0.72, 1), sharp=38)
        arc = [(-1.15 + 2.3 * i / 8) for i in range(9)]
        inner = [(0.128 * S(a) * 0.97, -0.128 * C(a) * 1.06, 0.004) for a in arc]
        outer = [(0.182 * S(a * 0.82) * 0.97, -0.205 * C(a * 0.9) * 1.0, -0.014) for a in arc]
        dz = V3((0, 0, 0.012))
        m.add(strip([[V3(p) + dz for p in inner], [V3(p) + dz * 0.6 for p in outer], [V3(p) - dz * 0.2 for p in outer], [V3(p) - dz * 0.1 for p in inner]]), 1, k, 'box', sharp=40, shade=0.95)
        band(m, 0.130, 0.03, 1, z=-0.006, shape=lambda a: (0.97, 1.06))
        for s in (-1, 1): m.add(block(0.012, 0.012, 0.085), 2, k @ T(0, -0.168, 0.058) @ R('Y', s * 0.8), 'box', emi=0.08)
        stud_at(m, k, (0, -0.172, 0.058), (0, -1, 0.1), 0.018)
        for sx in (-1, 1): stud_at(m, k, (sx * 0.126, -0.035, 0.012), (sx, -0.2, 0), 0.015)
    elif kind == 'hardee':     # the officer's Hardee: one side pinned up with a brass eagle star, a great plume, a tassel cord
        crown(m, [(0.130, -0.004), (0.132, 0.08), (0.12, 0.15), (0.072, 0.17), (0.0, 0.15)], crease=0.028, pinch=0.15)
        brim(m, 0.128, 0.27, curl=0.015, front=0.012, pin=0.11)
        band(m, 0.133, 0.028, stitched=False)
        star = [((0.04 if i % 2 == 0 else 0.017) * S(TAU * i / 10), (0.04 if i % 2 == 0 else 0.017) * C(TAU * i / 10)) for i in range(10)]
        m.add(slab(star, 0.012, 0.006, 'yz'), 2, HB @ T(-0.192, -0.02, 0.085) @ R('Y', -0.45), 'box', emi=0.12)
        for i, (dy, dz, l) in enumerate([(0.45, 0.9, 0.24), (0.75, 0.66, 0.22), (1.0, 0.36, 0.18)]):
            feather(m, (-0.162 + i * 0.008, 0.005, 0.09), (-0.22, dy, dz), l, 0.032, curl=0.3, side=(0, -dz, dy))
        m.add(sweep([(-0.08, -0.12, 0.022), (0.0, -0.152, 0.012), (0.08, -0.12, 0.022)], 0.007, 4), 2, HB, 'box')
        for sx in (-1, 1): m.add(cone(0.014, 0.008, 0.04, 6), 2, HB @ T(sx * 0.08, -0.127, -0.02), 'cyl')
    elif kind == 'sombrero':   # enormous, the rim rolled up all round, silver conchos and a chin cord
        crown(m, [(0.132, -0.004), (0.128, 0.07), (0.094, 0.19), (0.062, 0.225), (0.0, 0.228)], shape=ROUND, pinch=0.1)
        brim(m, 0.128, 0.40, curl=0.02, front=0.02, seg=20, shape=ROUND, lift=0.09, th=0.024)
        band(m, 0.129, 0.046, shape=ROUND, conchos=5)
        for i in range(12):
            a = TAU * (i + 0.5) / 12; r = 0.335
            stud_at(m, HB, (r * S(a), -r * C(a), 0.066 + 0.02 * abs(S(a)) ** 3), (-S(a) * 0.4, C(a) * 0.4, 1), 0.017)
        m.add(sweep([(0.124, 0.012, 0.0), (0.124, 0.016, -0.12), (0.10, -0.012, -0.24), (0.045, -0.10, -0.30), (0, -0.128, -0.33), (-0.045, -0.10, -0.30), (-0.10, -0.012, -0.24), (-0.124, 0.016, -0.12), (-0.124, 0.012, 0.0)], 0.0055, 4), 1, HB, 'box', shade=0.85)
        m.add(ball(0.012, 6, 4), 2, HB @ T(0, -0.132, -0.33), 'cyl')
    elif kind == 'flatcap':    # a newsboy's puffed eight-panel cap, slouched, with a button
        cap = HB @ T(0, -0.004, -0.004) @ R('X', -0.1)
        def puff(a, p):
            w = min(1, max(0, (p.z - 0.02) / 0.07))
            p.x *= 1 + 0.04 * C(8 * a) * w; p.y = p.y * (1 + 0.04 * C(8 * a) * w) - 0.035 * w
            p.z += 0.016 * w * (p.x / 0.16); p.z -= 0.03 * max(0, C(a)) * w
            return p
        m.add(lathe([(0.129, -0.004), (0.138, 0.028), (0.176, 0.075), (0.146, 0.122), (0.075, 0.148), (0.0, 0.146)], 24, lambda a: (1.0, 1.08), puff), 0, cap, 'cyl', shade=grad(0.0, 0.14, 0.68, 1), sharp=55)
        m.add(ball(0.022, 8, 4, (1, 1, 0.6)), 1, cap @ T(0, -0.035, 0.15), 'cyl')
        arc = [(-1.0 + 2.0 * i / 8) for i in range(9)]
        inner = [(0.13 * S(a), -0.14 * C(a), 0.008) for a in arc]
        outer = [(0.155 * S(a * 0.85), -0.222 * C(a * 0.8), -0.004 - 0.012 * C(a)) for a in arc]
        dz = V3((0, 0, 0.011))
        m.add(strip([[V3(p) + dz for p in inner], [V3(p) + dz * 0.5 for p in outer], [V3(p) - dz * 0.4 for p in outer], [V3(p) - dz for p in inner]]), 0, cap, 'box', sharp=40, shade=0.82)
        band(m, 0.131, 0.02, 1, z=-0.004, shape=lambda a: (1.0, 1.08), mat=cap)
    elif kind == 'straw':      # a sun-split straw boater gone ragged at the edge
        crown(m, [(0.130, -0.004), (0.134, 0.105), (0.12, 0.13), (0.06, 0.138), (0.0, 0.134)], shape=lambda a: (0.96, 1.04))
        brim(m, 0.128, 0.27, curl=0.035, front=0.02, back=-0.02, shape=lambda a: (0.96, 1.04), out=lambda a: 1.0 + (0.075 if int(round(a / (TAU / 20))) % 2 else -0.035), edge=0, uvscale=3)
        band(m, 0.134, 0.04, shape=lambda a: (0.96, 1.04), conchos=1)
        for a, l in [(1.9, 0.14), (2.35, 0.1)]:
            m.add(sweep([(0.13 * S(a), -0.135 * C(a), 0.02), (0.19 * S(a), -0.19 * C(a), 0.04), (0.19 * S(a) + l * 0.6, -0.19 * C(a) + l * 0.4, 0.06)], [0.006, 0.005, 0.0], 4), 0, HB, 'box')
    elif kind == 'bonnet':     # a prairie poke bonnet: a deep scalloped brim, a gathered back, a great bow
        prof = [(0.0, -0.11), (0.09, -0.10), (0.134, -0.045), (0.148, 0.04), (0.138, 0.11), (0.095, 0.155), (0.0, 0.17)]
        seg = 16; V, F, ids = [], [], []
        for r, z in prof:
            rg = [V3((0, 0, z))] if r == 0 else [V3((r * S(TAU * k / seg), -r * C(TAU * k / seg), z)) for k in range(seg)]
            ids.append(list(range(len(V), len(V) + len(rg)))); V += rg
        for i, (a, b) in enumerate(zip(ids, ids[1:])):
            for k in range(seg):
                k2 = (k + 1) % seg
                if i < 4 and C(TAU * (k + 0.5) / seg) > 0.35: continue   # the face looks out here
                if len(a) == 1: F.append((a[0], b[k2], b[k]))
                elif len(b) == 1: F.append((a[k], a[k2], b[0]))
                else: F.append((a[k], a[k2], b[k2], b[k]))
        m.add(mesh(V, F, lambda c: (c.x, c.y, c.z)), 0, HB @ T(0, 0.02, -0.022), 'cyl', shade=grad(-0.11, 0.15, 0.66, 1), sharp=60)
        arc = [-2.25 + 4.5 * i / 16 for i in range(17)]
        def arcp(a, r, y, z0, k=0.0): return (r * S(a), y, r * C(a) * 1.0 + z0 + k)
        i0 = [arcp(a, 0.143, -0.07, -0.01) for a in arc]
        o0 = [arcp(a, 0.205 + (0.012 if i % 2 else -0.004), -0.165, -0.008) for i, a in enumerate(arc)]
        o1 = [arcp(a, 0.19 + (0.012 if i % 2 else -0.004), -0.168, -0.008) for i, a in enumerate(arc)]
        i1 = [arcp(a, 0.130, -0.07, -0.01) for a in arc]
        m.add(strip([i0, o0, o1, i1]), 0, HB, 'box', shade=lambda p, n: 0.62 if n.y > 0.3 else 0.92, sharp=60)
        m.add(sweep([V3(p) + V3((0, -0.003, 0)) for p in o0], 0.008, 3), 1, HB, 'box')
        m.add(sweep([arcp(a, 0.15, -0.066, -0.01) for a in arc[::2]], 0.013, 4), 1, HB, 'box')
        chin = (0.0, -0.085, -0.19)
        for sx in (-1, 1):
            m.add(sweep([(sx * 0.108, -0.04, -0.075), (sx * 0.07, -0.082, -0.16), chin], 0.011, 4, 0.35, (0, -1, 0)), 1, HB, 'box')
            m.add(sweep([chin, (sx * 0.055, -0.105, -0.165), (sx * 0.062, -0.102, -0.21), (chin[0], chin[1] - 0.01, chin[2])], [0.008, 0.014, 0.014, 0.006], 4, 0.45, (0, -1, 0)), 1, HB, 'box')
            m.add(sweep([chin, (sx * 0.03, -0.125, -0.25), (sx * 0.05, -0.14, -0.31)], [0.008, 0.015, 0.02], 4, 0.3, (0, -1, 0)), 1, HB, 'box', shade=0.85)
    elif kind == 'fur':        # a trapper's fur cap: shaggy rim, the animal's head on the front, a ringed tail down the back
        shag = lambda a, p: p * (1 + (0.075 if int(round(a / (TAU / 16))) % 2 else -0.02)) if -0.02 < p.z < 0.07 else p
        m.add(lathe([(0.129, -0.018), (0.15, 0.002), (0.152, 0.048), (0.128, 0.064)], 16, lambda a: (0.97, 1.05), lambda a, p: V3((p.x * (1 + (0.05 if int(round(a / (TAU / 16))) % 2 else -0.02)), p.y * (1 + (0.05 if int(round(a / (TAU / 16))) % 2 else -0.02)), p.z))), 1, HB, 'cyl', shade=grad(-0.02, 0.05, 0.6, 1), sharp=35)
        m.add(lathe([(0.134, 0.052), (0.13, 0.115), (0.092, 0.165), (0.0, 0.18)], 16, lambda a: (0.97, 1.05)), 0, HB, 'cyl', shade=grad(0.05, 0.18, 0.72, 1))
        m.add(loft([[(-0.06, -0.135, 0.065), (0.06, -0.135, 0.065), (0.05, -0.12, 0.135), (-0.05, -0.12, 0.135)], [(-0.03, -0.195, 0.062), (0.03, -0.195, 0.062), (0.022, -0.19, 0.092), (-0.022, -0.19, 0.092)], [(0, -0.222, 0.066)]]), 0, HB, 'box', sharp=30)
        for sx in (-1, 1):
            m.add(cone(0.027, 0.0, 0.066, 4), 0, HB @ Aim((sx * 0.055, -0.115, 0.12), (sx * 0.45, -0.1, 1)), 'cyl', smooth=False)
            stud_at(m, HB, (sx * 0.028, -0.172, 0.10), (sx * 0.3, -0.6, 0.8), 0.011, q=3, emi=0.4)
        stud_at(m, HB, (0, -0.214, 0.072), (0, -1, 0.4), 0.014, q=2, emi=0)
        pts = [V3((0.02, 0.13, 0.075)), V3((0.035, 0.205, 0.02)), V3((0.055, 0.245, -0.06)), V3((0.07, 0.25, -0.145)), V3((0.085, 0.235, -0.23)), V3((0.10, 0.22, -0.30)), V3((0.11, 0.205, -0.35))]
        rad = [0.024, 0.048, 0.055, 0.054, 0.046, 0.032, 0.0]
        for i in range(6):
            m.add(sweep([pts[i], pts[i + 1]], [rad[i], rad[i + 1]], 7, cap=False), 1 if i % 2 else 0, HB, 'cyl', shade=0.92)
    elif kind == 'ironhelm':   # a riveted iron pot: a ridge comb, a nasal bar, cheek plates, two brass lamps and horns of pipe
        m.add(lathe([(0.142, -0.055), (0.152, 0.0), (0.15, 0.062), (0.128, 0.12), (0.075, 0.158), (0.0, 0.17)], 16, OVAL, lambda a, p: V3((p.x, p.y, p.z + (0.04 if p.z < -0.01 and C(a) > 0.55 else 0)))), 0, HB, 'cyl', shade=grad(-0.05, 0.17, 0.66, 1), sharp=28)
        brim(m, 0.148, 0.212, curl=-0.012, front=0.03, back=-0.04, seg=20, th=0.014, edge=2, lift=-0.008)
        comb = [(-0.165, 0.035), (-0.17, 0.10), (-0.11, 0.17), (0.0, 0.215), (0.1, 0.19), (0.165, 0.10), (0.175, 0.0), (0.13, 0.06), (0.09, 0.13), (0.0, 0.158), (-0.09, 0.128), (-0.14, 0.07)]
        m.add(slab(comb, 0.024, 0.0, 'yz'), 2, HB, 'box', sharp=35)
        m.add(slab([(-0.014, -0.016), (0.014, -0.016), (0.028, 0.045), (-0.028, 0.045)], 0.018, 0.006), 2, HB @ T(0, -0.162, -0.005), 'box')
        for i in range(8):
            a = TAU * (i + 0.5) / 8
            stud_at(m, HB, (0.142 * S(a), -0.16 * C(a), 0.035), (S(a), -C(a), 0.15), 0.014)
        for sx in (-1, 1):
            m.add(sweep([(sx * 0.125, 0.0, 0.055), (sx * 0.205, 0.005, 0.085), (sx * 0.24, -0.01, 0.15), (sx * 0.232, -0.035, 0.215)], [0.036, 0.029, 0.018, 0.0], 6), 2, HB, 'cyl', shade=grad(0.05, 0.2, 0.6, 1))
    elif kind == 'rebozo':     # a shawl drawn over the head, crossed on the breast, falling down the back with a knotted fringe
        def open_face(a, p):
            f = max(0, C(a))
            if p.z > -0.1 and p.z < 0.1: p.y += 0.035 * f ** 2
            if p.z > 0.1: p.y += 0.012 * f
            p.x *= 1 + 0.035 * S(5 * a) * (1 if p.z < 0 else 0.2)
            return p
        hood = [(0.19, -0.18), (0.158, -0.10), (0.152, 0.0), (0.156, 0.075), (0.132, 0.138), (0.075, 0.17), (0.0, 0.178)]
        seg = 20; rings = []
        for r, z in hood:
            if r == 0: rings.append([V3((0, 0.012, z))]); continue
            rings.append([open_face(TAU * k / seg, V3((r * S(TAU * k / seg), -r * C(TAU * k / seg) * 1.08 + 0.012, z))) for k in range(seg)])
        # leave the face open: skip the front quads below the hairline
        V, F, ids = [], [], []
        for rg in rings:
            ids.append(list(range(len(V), len(V) + len(rg)))); V += rg
        for i, (a, b) in enumerate(zip(ids, ids[1:])):
            for k in range(seg):
                k2 = (k + 1) % seg; ang = TAU * (k + 0.5) / seg
                if i < 3 and math.cos(ang) > (0.62 if i else 0.3): continue
                F.append((a[k], a[k2], b[k2], b[k]) if len(b) > 1 else (a[k], a[k2], b[0]))
        m.add(mesh(V, F, lambda c: (c.x, c.y - 0.012, c.z)), 0, HB, 'cyl', shade=grad(-0.18, 0.16, 0.7, 1), sharp=60)
        edge = [rings[i][k] for i, k in [(0, 4), (1, 4), (2, 4), (3, 3)]] + [rings[3][k % seg] for k in (2, 0, 18, 17)] + [rings[i][k] for i, k in [(3, 16), (2, 16), (1, 16), (0, 16)]]
        m.add(sweep([p + V3((0, -0.006, 0)) for p in edge], 0.012, 4), 1, HB, 'box')
        drape = [[(-0.2, 0.16, -0.17), (-0.07, 0.2, -0.17), (0.07, 0.2, -0.17), (0.2, 0.16, -0.17)],
                 [(-0.19, 0.19, -0.30), (-0.07, 0.225, -0.34), (0.07, 0.225, -0.34), (0.19, 0.19, -0.30)],
                 [(-0.12, 0.2, -0.40), (-0.05, 0.23, -0.50), (0.05, 0.23, -0.50), (0.12, 0.2, -0.40)]]
        cloth = [[V3(p) for p in r] for r in drape] + [[V3(p) + V3((0, -0.016, 0)) for p in r] for r in drape[::-1]]
        m.add(strip(cloth), 0, HB, 'box', shade=lambda p, n: 0.55 if n.y < -0.3 else 1.0 - 0.25 * min(1, max(0, (-p.z - 0.17) / 0.33)), sharp=60)
        hem = [drape[1][0]] + drape[2] + [drape[1][3]]
        m.add(sweep([V3(p) for p in hem], 0.011, 4), 1, HB, 'box')
        for i in range(9):
            t = i / 8 * (len(hem) - 1); j = min(int(t), len(hem) - 2); p = V3(hem[j]).lerp(V3(hem[j + 1]), t - j)
            m.add(cone(0.011, 0.0, 0.085, 4), 1, HB @ Aim(p, (p.x * 0.3, 0.1, -1)), 'cyl', smooth=False)
        for sx in (-1, 1):   # the two ends, falling in front of the shoulders
            m.add(sweep([(sx * 0.135, -0.03, -0.14), (sx * 0.095, -0.135, -0.27), (-sx * 0.025, -0.175 - sx * 0.008, -0.36)], [0.05, 0.058, 0.03], 4, 0.3, (0, -1, 0)), 0, HB, 'box', shade=0.9)
    return m

for nm in ('stetson', 'highcrown', 'flatbrim', 'bowler', 'tophat', 'slouch', 'kepi', 'hardee', 'sombrero', 'flatcap', 'straw', 'bonnet', 'fur', 'ironhelm', 'rebozo'):
    hat(nm, nm)

# ---------------- shoulders (the left one; the game mirrors it for the right) ----------------
# +X is outward, -Y the front. The plates tilt down the arm from a raised inner lip.
SB = T(*J['shL'])
def plate(m, rx, ry, rz, mat, q=0, rim=1, seg=12, rings=(0.0, 0.42, 0.74, 1.0), rimw=0.016, flare=0.0, drop=1.45, scallop=0.0):
    """a domed shoulder plate: a cap of an ellipsoid with a raised, contrasting lip round it"""
    def pt(k, t, grow=0.0, dz=0.0):
        a = TAU * k / seg; th = t * drop
        r = S(th) * (1 + grow)
        fl = flare * max(0, t - 0.6) / 0.4
        sc = 1 + (scallop if k % 2 else -scallop) * (1 if t > 0.9 else 0)
        return (rx * r * S(a) * sc * (1 + fl), -ry * r * C(a) * sc, rz * (C(th) * (1 + grow) - 0.25) + rz * fl * 0.6 + dz)
    rows = [[(0, 0, rz * 0.75)]] + [[pt(k, t) for k in range(seg)] for t in rings[1:]]
    m.add(loft(rows, False, False, out=lambda c: (c.x / rx, c.y / ry, (c.z + rz * 0.25) / rz)), q, mat, 'cyl', shade=grad(-rz * 0.25, rz * 0.75, 0.62, 1.0))
    edge = [pt(k, 1.0) for k in range(seg)]
    out = [pt(k, 1.0, 0.07, -rimw * 0.2) for k in range(seg)]
    top = [pt(k, 0.9, 0.06, rimw * 0.45) for k in range(seg)]
    under = [pt(k, 0.93, -0.12, -rimw * 0.5) for k in range(seg)]
    m.add(loft([top, out, under], False, False, out=lambda c: (c.x, c.y, 0)), rim, mat, 'cyl', shade=1.0, sharp=55)
    inner = [under, [pt(k, 0.55, -0.16) for k in range(seg)]]
    m.add(loft(inner, False, False, out=lambda c: (-c.x, -c.y, -rz)), q, mat, 'cyl', shade=0.42)

def fringe(m, pts, dirs, length, w=0.012, q=1):
    for i, (p, d) in enumerate(zip(pts, dirs)):
        p, d = V3(p), V3(d).normalized()
        l = length * (1.0 if i % 2 else 0.82)
        m.add(sweep([p, p + d * l * 0.55, p + d * l + V3((0, 0, -l * 0.18))], [w, w * 0.85, 0.0], 3, cap=False), q, SB, 'box', shade=(lambda p0: lambda pp, n: 0.65 + 0.35 * min(1, (V3(pp) - p0).length / length))(p))

def shoulder(name, kind):
    m = model('sho_' + name, 'upperarm.L', 'shL')
    if kind == 'pads':          # stitched leather cap over a second lame, a strap and two conchos
        plate(m, 0.158, 0.155, 0.105, SB @ T(0.008, 0, 0.038) @ R('Y', 0.42), 0, 1)
        plate(m, 0.142, 0.14, 0.07, SB @ T(0.052, 0, -0.018) @ R('Y', 0.72), 0, 1, seg=10, rings=(0.0, 0.6, 1.0))
        m.add(sweep([(-0.085, 0, 0.102), (-0.01, 0, 0.125), (0.08, 0, 0.094), (0.14, 0, 0.042)], [0.028, 0.03, 0.028, 0.018], 4, 0.35), 1, SB, 'box')
        for p, d in [((-0.035, 0, 0.133), (-0.1, 0, 1)), ((0.085, 0, 0.106), (0.5, 0, 1))]: stud(m, SB @ V3(p), d, 0.022, seg=8)
    elif kind == 'fringe':      # a yoke cap with a long buckskin fringe and silver conchos
        M = SB @ T(0.004, 0, 0.04) @ R('Y', 0.42)
        plate(m, 0.15, 0.158, 0.09, M, 0, 1, scallop=0.04)
        pts, ds = [], []
        for i in range(17):
            a = -0.45 + (math.pi + 0.9) * i / 16      # round the outside, front to back
            p = (R('Y', 0.42) @ V3((0.148 * S(a), -0.156 * C(a), -0.012))) + V3((0.004, 0, 0.04))
            pts.append(p); ds.append((0.45 * S(a), -0.25 * C(a), -1))
        fringe(m, pts, ds, 0.17, 0.014)
        for a in (0.5, math.pi / 2, math.pi - 0.5):
            p = (R('Y', 0.42) @ V3((0.125 * S(a), -0.135 * C(a), 0.04))) + V3((0.004, 0, 0.04))
            stud(m, SB @ p, (S(a) * 0.6 + 0.3, -C(a) * 0.6, 0.75), 0.026, seg=8)
    elif kind == 'studded':     # three overlapping lames, each ringed with brass spikes
        for i, (dx, dz, tilt, s) in enumerate([(0.085, -0.075, 0.95, 0.94), (0.045, -0.015, 0.68, 1.0), (0.0, 0.05, 0.38, 1.02)]):
            plate(m, 0.158 * s, 0.158 * s, 0.09, SB @ T(dx, 0, dz) @ R('Y', tilt), 0, 1, seg=12, rings=(0.0, 0.55, 1.0))
        for i in range(5):
            a = 0.25 + (math.pi - 0.5) * i / 4
            p = (R('Y', 0.38) @ V3((0.13 * S(a), -0.13 * C(a), 0.045))) + V3((0.0, 0, 0.05))
            d = R('Y', 0.38) @ V3((0.6 * S(a), -0.6 * C(a), 0.8))
            m.add(cone(0.019, 0.0, 0.06 if i == 2 else 0.048, 5), 2, Aim(SB @ p, d), 'cyl', sharp=30)
            p2 = (R('Y', 0.95) @ V3((0.15 * S(a), -0.15 * C(a), -0.004))) + V3((0.085, 0, -0.075))
            stud(m, SB @ p2, R('Y', 0.95) @ V3((S(a), -C(a), 0.35)), 0.014)
    elif kind == 'pauldron':    # the great iron pauldron: a tall ridged dome, two lames, a horn, a standing collar guard
        plate(m, 0.155, 0.168, 0.085, SB @ T(0.09, 0, -0.072) @ R('Y', 0.95), 0, 2, seg=12, rings=(0.0, 0.6, 1.0))
        M = SB @ T(0.012, 0, 0.038) @ R('Y', 0.4)
        plate(m, 0.182, 0.188, 0.15, M, 0, 2, seg=14, flare=0.14)
        m.add(sweep([(-0.15, 0, 0.08), (-0.07, 0, 0.145), (0.05, 0, 0.162), (0.13, 0, 0.11), (0.17, 0, 0.03)], [0.012, 0.03, 0.032, 0.025, 0.008], 4, 0.55), 2, M, 'box', sharp=30)
        m.add(sweep([(0.085, -0.01, 0.12), (0.17, -0.015, 0.18), (0.215, -0.02, 0.255), (0.215, -0.025, 0.325)], [0.045, 0.036, 0.02, 0.0], 6), 1, M, 'cyl', shade=grad(0.1, 0.32, 0.6, 1))
        col = [(-0.085, -0.12, 0.055), (-0.1, -0.06, 0.082), (-0.108, 0.0, 0.092), (-0.1, 0.06, 0.082), (-0.085, 0.12, 0.055)]
        hi = [(x - 0.028, y, z + h) for (x, y, z), h in zip(col, (0.035, 0.07, 0.085, 0.07, 0.035))]
        m.add(strip([col, hi, [(x + 0.022, y, z - 0.012) for x, y, z in hi], [(x + 0.026, y, z) for x, y, z in col]]), 2, SB, 'box', sharp=45, shade=grad(0.05, 0.18, 0.7, 1))
        for i in range(5):
            a = 0.3 + (math.pi - 0.6) * i / 4
            stud(m, M @ V3((0.172 * S(a), -0.176 * C(a), 0.026)), R('Y', 0.4) @ V3((S(a), -C(a), 0.45)), 0.018)
    elif kind == 'epaulet':     # a cavalry officer's bullion epaulet: strap, great crescent and heavy twisted fringe
        M = SB @ T(0.0, 0, 0.088) @ R('Y', 0.3)
        out = [(-0.11, -0.04), (0.0, -0.045)] + [(0.055 + 0.085 * S(TAU * 0 + math.pi * i / 8), -0.09 * C(math.pi * i / 8)) for i in range(9)] + [(0.0, 0.045), (-0.11, 0.04)]
        m.add(slab(out, 0.034, 0.012, 'xy'), 0, M, 'box', shade=0.95)
        cres = [(0.055 + 0.092 * S(math.pi * i / 8), -0.095 * C(math.pi * i / 8), 0.012) for i in range(9)]
        m.add(sweep(cres, [0.011, 0.018, 0.022, 0.024, 0.025, 0.024, 0.022, 0.018, 0.011], 6), 2, M, 'cyl')
        m.add(lathe([(0.042, 0), (0.038, 0.018), (0.022, 0.02), (0.0, 0.036)], 10), 2, M @ T(0.052, 0, 0.012), 'cyl', emi=0.1, sharp=30)
        stud_at(m, M, (-0.085, 0, 0.018), (0, 0, 1), 0.022, seg=8)
        for i in range(13):
            a = math.pi * i / 12
            p = M @ V3((0.055 + 0.096 * S(a), -0.098 * C(a), 0.0))
            d = V3((0.3 * S(a), -0.22 * C(a), -1)).normalized(); l = 0.11 if i % 2 else 0.095
            m.add(sweep([p, p + d * l * 0.8, p + d * l], [0.011, 0.012, 0.0], 4, cap=False), 2, Matrix(), 'box', shade=(lambda z0: lambda pp, n: 0.6 + 0.4 * min(1, (z0 - pp.z) / 0.1))(p.z))
    elif kind == 'mantle':      # a hunter's pelt: a shaggy fur ruff over a hide cape, a small beast skull at the point
        M = SB @ T(-0.022, 0.004, 0.038) @ R('Y', 0.34)
        def pelt(k, r, z, n=14, sh=0.0):
            a = TAU * k / n; s = 1 + (sh if k % 2 else -sh)
            return (r * 1.0 * S(a) * s, -r * 1.12 * C(a) * s, z - (0.02 if (k % 2 and sh) else 0))
        n = 14
        m.add(loft([[(0, 0, 0.095)], [pelt(k, 0.09, 0.08) for k in range(n)], [pelt(k, 0.16, 0.032) for k in range(n)], [pelt(k, 0.202, -0.052, sh=0.085) for k in range(n)], [pelt(k, 0.11, 0.0) for k in range(n)]], False, True), 0, M, 'cyl', shade=lambda p, nn: 0.45 if nn.z < -0.2 else 0.62 + 0.38 * min(1, max(0, (p.z + 0.06) / 0.15)), sharp=42)
        m.add(loft([[pelt(k, 0.10, 0.055, sh=0.1) for k in range(n)], [pelt(k, 0.128, 0.095, sh=0.12) for k in range(n)], [pelt(k, 0.078, 0.128, sh=0.1) for k in range(n)], [(-0.02, 0, 0.12)]], True, False), 3, M, 'cyl', shade=grad(0.03, 0.13, 0.6, 1), sharp=35)
        skull = M @ T(0.155, -0.02, 0.055) @ R('Y', 0.75)
        m.add(loft([[(-0.04, -0.042, 0), (-0.04, 0.042, 0), (-0.035, 0.03, 0.045), (-0.035, -0.03, 0.045)], [(0.015, -0.048, 0), (0.015, 0.048, 0), (0.01, 0.028, 0.048), (0.01, -0.028, 0.048)], [(0.08, -0.018, -0.008), (0.08, 0.018, -0.008), (0.075, 0.012, 0.018), (0.075, -0.012, 0.018)]]), 2, skull, 'box', sharp=30)
        for sy in (-1, 1):
            m.add(sweep([(-0.015, sy * 0.035, 0.03), (-0.035, sy * 0.095, 0.055), (0.0, sy * 0.13, 0.095)], [0.017, 0.012, 0.0], 5), 2, skull, 'cyl', shade=0.85)
            stud_at(m, skull, (0.022, sy * 0.028, 0.034), (0.2, sy * 0.6, 0.8), 0.013, q=1, emi=0.0)
    return m
for nm in ('pads', 'fringe', 'studded', 'pauldron', 'epaulet', 'mantle'): shoulder(nm, nm)

# ---------------- belt, boots and jewellery ----------------
m = model('belt_holster', 'thigh.R', 'hips')     # a slung Buscadero holster: tooled pouch, flared mouth, iron in it, cartridges
hp = Vector((-0.235, 0.0, 1.02))
H = T(*hp) @ R('Y', -0.12)
def ring4(x, y0, y1, z): return [(-x, y0, z), (x, y0, z), (x, y1, z), (-x, y1, z)]
m.add(loft([ring4(0.016, 0.0, 0.034, -0.15), ring4(0.026, -0.03, 0.044, -0.10), ring4(0.032, -0.052, 0.052, 0.03), ring4(0.036, -0.066, 0.056, 0.09)]), 0, H, 'box', shade=grad(-0.15, 0.09, 0.66, 1), sharp=30)
m.add(block(0.062, 0.125, 0.026, 0.2), 1, H @ T(-0.004, -0.004, 0.058), 'box')
m.add(block(0.035, 0.06, 0.085, 0.3), 1, H @ T(0.006, 0.01, 0.125), 'box')      # the drop strap
m.add(sweep([(-0.006, -0.045, 0.085), (-0.012, -0.062, 0.135), (-0.014, -0.095, 0.158), (-0.014, -0.125, 0.155)], [0.018, 0.022, 0.026, 0.028], 6, 0.62, (1, 0, 0)), 1, H, 'box', sharp=30)   # the grip
m.add(block(0.03, 0.04, 0.04, 0.3), 2, H @ T(-0.008, -0.022, 0.104), 'box')       # hammer and frame
stud(m, H @ V3((-0.034, -0.002, 0.03)), H.to_3x3() @ V3((-1, 0, 0)), 0.026, 0.012, seg=8)
m.add(cone(0.02, 0.0, 0.05, 4), 2, H @ T(-0.004, 0.017, -0.15) @ R('X', math.pi), 'cyl', smooth=False)
for i in range(4): m.add(cone(0.009, 0.006, 0.052, 5), 2, H @ T(-0.038, 0.04 - i * 0.028 + 0.008, -0.06), 'cyl', sharp=30)
m.add(block(0.012, 0.125, 0.022, 0.2), 1, H @ T(-0.031, 0.008, -0.045), 'box')

m = model('belt_sheath', 'thigh.L', 'hips')     # a fringed knife sheath with the hilt standing out of it
hp = Vector((0.235, 0.02, 1.0))
H = T(*hp) @ R('Y', 0.1)
m.add(loft([[(0, 0.004, -0.17)], ring4(0.014, -0.022, 0.026, -0.11), ring4(0.019, -0.034, 0.034, 0.08), ring4(0.022, -0.04, 0.04, 0.115)]), 0, H, 'box', shade=grad(-0.17, 0.11, 0.66, 1), sharp=35)
m.add(block(0.05, 0.088, 0.024, 0.2), 1, H @ T(0, 0, 0.09), 'box')
m.add(sweep([(0, 0, 0.115), (0, 0, 0.205)], [0.018, 0.022], 6), 1, H, 'cyl')
m.add(block(0.03, 0.085, 0.016, 0.3), 2, H @ T(0, 0, 0.122), 'box')
m.add(ball(0.027, 6, 4), 2, H @ T(0, 0, 0.222), 'cyl')
for i in range(5):
    y = -0.028 + 0.014 * i
    m.add(sweep([(0.015, y, -0.06), (0.03, y * 1.3, -0.12), (0.034, y * 1.5, -0.17 - 0.02 * (i % 2))], [0.008, 0.006, 0.0], 3, cap=False), 1, H, 'box')
stud(m, H @ V3((0.022, 0.0, 0.03)), H.to_3x3() @ V3((1, 0, 0)), 0.018, 0.01, seg=8)

for side in ('L', 'R'):
    m = model('spur_' + side, 'foot.' + side, 'an' + side)      # a big Mexican spur: tooled heel band, hooked shank, star rowel, jinglebobs
    a = J['an' + side]; sx = 1 if side == 'L' else -1
    O = V3((a.x, a.y + 0.03, 0.068))
    arc = [(0.072 * S(t) , 0.086 * C(t), 0) for t in [-2.05 + 4.1 * i / 8 for i in range(9)]]
    m.add(sweep(arc, 0.015, 4, 0.55, phase=math.pi / 4), 2, T(*O), 'box', sharp=30)
    m.add(sweep([(0, 0.082, 0.0), (0, 0.118, 0.008), (0, 0.142, -0.004)], [0.014, 0.011, 0.009], 5), 2, T(*O), 'box')
    st = [((0.05 if i % 2 == 0 else 0.017) * S(TAU * i / 16), (0.05 if i % 2 == 0 else 0.017) * C(TAU * i / 16)) for i in range(16)]
    m.add(slab(st, 0.009, 0.0, 'yz'), 2, T(*(O + V3((0, 0.172, -0.006)))), 'box', smooth=False, emi=0.08)
    for x in (-0.008, 0.008): stud(m, O + V3((x, 0.172, -0.006)), (x, 0, 0), 0.014, 0.008)
    for x in (-0.011, 0.011):
        m.add(cone(0.01, 0.003, 0.034, 5), 2, T(*(O + V3((x, 0.145, -0.048)))), 'cyl', sharp=30)
    stud(m, O + V3((sx * 0.076, 0.005, 0)), (sx, 0, 0), 0.024, 0.012, seg=8)
    m.add(sweep([(0.07, -0.028, 0.0), (0.05, -0.05, 0.042), (0.0, -0.062, 0.056), (-0.05, -0.05, 0.042), (-0.07, -0.028, 0.0)], 0.009, 4, up=(0, 1, 0)), 1, T(*O), 'box')

def cord(m, pts, r=0.006, q=1): m.add(sweep(pts, r, 4), q, Matrix(), 'box', shade=0.9)

m = model('neck_bolo', 'chest', 'chest')       # a great oval concho bolo with a longhorn skull and silver aglets
c = V3((0, -0.142, 1.775))
m.add(lathe([(0.046, -0.004), (0.043, 0.008), (0.03, 0.01), (0.0, 0.012)], 12, lambda a: (0.85, 1.1)), 2, T(*c) @ R('X', math.pi / 2), 'cyl', emi=0.1, sharp=25)
m.add(loft([[(-0.022, 0, 0.012), (-0.01, -0.006, 0.02), (0.01, -0.006, 0.02), (0.022, 0, 0.012), (0.007, -0.004, -0.028), (-0.007, -0.004, -0.028)], [(0, -0.018, 0.0)]]), 3, T(*(c + V3((0, -0.01, 0)))), 'box', smooth=False)
for sx in (-1, 1):
    m.add(sweep([(sx * 0.012, -0.022, 0.006), (sx * 0.044, -0.014, 0.012), (sx * 0.058, -0.012, 0.042)], [0.008, 0.006, 0.0], 4), 3, T(*c), 'box')
    cord(m, [(sx * 0.07, -0.095, 1.875), (sx * 0.035, -0.128, 1.835), (sx * 0.012, -0.14, 1.79), (sx * 0.02, -0.142, 1.72), (sx * 0.032, -0.14, 1.655)])
    m.add(lathe([(0.0, 0), (0.014, 0.008), (0.007, 0.05), (0.009, 0.056)], 6, cap1=True), 2, T(sx * 0.033, -0.14, 1.60), 'cyl', sharp=30)

m = model('neck_medallion', 'chest', 'chest')  # the Black Noon medal: a brass sunburst round a dark stone, on a bead chain
c = V3((0, -0.158, 1.685))
sun = [((0.064 if i % 2 == 0 else 0.04) * S(TAU * i / 20), (0.064 if i % 2 == 0 else 0.04) * C(TAU * i / 20)) for i in range(20)]
m.add(slab(sun, 0.009, 0.004), 2, T(*c), 'box', emi=0.15, sharp=30)
m.add(lathe([(0.035, 0), (0.033, 0.012), (0.025, 0.012)], 8), 2, T(*(c + V3((0, -0.003, 0)))) @ R('X', math.pi / 2), 'cyl', sharp=30)
m.add(gem(0.025, 0.016, 10), 3, T(*(c + V3((0, -0.013, 0)))) @ R('X', math.pi / 2), 'cyl', emi=0.35, sharp=25)
for i in range(11):
    a = -1.35 + 2.7 * i / 10
    p = V3((0.095 * S(a), -0.098 - 0.052 * C(a), 1.875 - 0.14 * max(0, C(a)) ** 2.5))
    if abs(a) > 0.05: m.add(ico(0.009, 1, (1, 1, 1.25)), 2, T(*p), 'cyl')
m.add(sweep([(0, -0.155, 1.735), (0, -0.158, 1.75)], 0.012, 6), 2, Matrix(), 'cyl')

m = model('neck_claws', 'chest', 'chest')      # a hunter's necklace: seven hooked claws capped in brass, bone beads between
path = [V3((0.108 * S(a), -0.105 - 0.052 * C(a), 1.815 - 0.062 * C(a))) for a in [-1.45 + 2.9 * i / 10 for i in range(11)]]
m.add(sweep(path, 0.0065, 4), 1, Matrix(), 'box')
for i in range(7):
    a = -0.96 + 1.92 * i / 6; k = 1.0 - 0.28 * abs(a)
    p = V3((0.108 * S(a), -0.109 - 0.052 * C(a), 1.812 - 0.062 * C(a)))
    d = V3((0.55 * S(a), -0.1, -1)).normalized(); n = V3((-0.25 * S(a), -1, 0))
    m.add(sweep([p, p + d * 0.038 * k + n * 0.014, p + d * 0.078 * k + n * 0.012, p + d * 0.105 * k - n * 0.004], [0.017 * k, 0.015 * k, 0.009 * k, 0.0], 5), 0, Matrix(), 'cyl', shade=(lambda z0: lambda pp, nn: 0.75 + 0.25 * min(1, (z0 - pp.z) / 0.09))(p.z))
    m.add(sweep([p + d * -0.004, p + d * 0.022 * k + n * 0.008], [0.017 * k, 0.019 * k], 6), 2, Matrix(), 'cyl')
for i in range(6):
    a = -0.8 + 1.6 * i / 5
    m.add(ico(0.011, 1, (1.3, 1, 1)), 3, T(0.108 * S(a), -0.109 - 0.052 * C(a), 1.814 - 0.062 * C(a)), 'cyl')

# ---------------- tier add-ons: every piece grows as it gets better (docs/GEAR_TIERS.md) ----------------
# 2 a buckle and rivets, 3 conchos and straps, 4 wards in silver or gold, fur and crests. Cheap on purpose.
def buckle(m, mat, p, d, w, h, q=2):
    m.add(block(w, 0.012, h, 0.3), q, mat @ T(*p) @ V3((0, -1, 0)).rotation_difference(V3((d[0], d[1], 0)).normalized()).to_matrix().to_4x4(), 'box', sharp=25, etch=False)
def sunburst(m, mat, p, d, r, q=2, emi=0.06):
    st = [((r if i % 2 == 0 else r * 0.45) * S(TAU * i / 12), 0.0, (r if i % 2 == 0 else r * 0.45) * C(TAU * i / 12)) for i in range(12)]
    F = mat @ T(*p) @ V3((0, -1, 0)).rotation_difference(V3((d[0], d[1], 0)).normalized()).to_matrix().to_4x4()
    m.add(loft([st, [(0.0, -0.008, 0.0)]], cap0=False, out=lambda c: (0, -1, 0)), q, F, 'box', smooth=False, emi=emi, etch=False)   # a shallow star, twelve faces
    m.add(gem(r * 0.3, r * 0.26, 6), 3, F @ Aim((0, -0.004, 0), (0, -1, 0)), 'cyl', emi=0.25, cls='gem')

# hats: (band radius, band middle height, squash)
BANDS = {'stetson': (0.138, 0.026, OVAL), 'highcrown': (0.138, 0.029, OVAL), 'flatbrim': (0.137, 0.025, OVAL), 'bowler': (0.142, 0.024, OVAL), 'tophat': (0.131, 0.034, OVAL),
         'slouch': (0.141, 0.022, OVAL), 'kepi': (0.134, 0.009, lambda a: (0.97, 1.06)), 'hardee': (0.138, 0.022, OVAL), 'sombrero': (0.134, 0.031, ROUND), 'flatcap': (0.138, 0.008, lambda a: (1.0, 1.08)),
         'straw': (0.139, 0.028, lambda a: (0.96, 1.04)), 'bonnet': (0.150, 0.03, ROUND), 'fur': (0.154, 0.024, lambda a: (0.97, 1.05)), 'ironhelm': (0.152, 0.03, OVAL), 'rebozo': (0.157, 0.06, lambda a: (1.0, 1.08))}
def on_band(kind, a, out=0.0, dz=0.0):
    r, z, sh = BANDS[kind]; sx, sy = sh(a)
    return ((r + out) * S(a) * sx, -(r + out) * C(a) * sy, z + dz), (S(a) / sx, -C(a) / sy, 0.0)
for kind in BANDS:
    m = MODELS['hat_' + kind]
    with m.tier(2):
        p, d = on_band(kind, 0.72, 0.002); buckle(m, HB, p, d, 0.034, 0.032)
    with m.tier(3):
        for a in (-0.72, 1.5, -1.5):
            p, d = on_band(kind, a); stud_at(m, HB, p, d, 0.017, seg=4)
    with m.tier(4):
        p, d = on_band(kind, -0.34 if kind not in ('kepi', 'tophat') else 0.0, 0.010, 0.008); sunburst(m, HB, p, d, 0.033)
        if kind not in ('bonnet', 'rebozo', 'hardee', 'ironhelm', 'kepi'):
            p, d = on_band(kind, 1.9, 0.004)
            feather(m, p, (S(1.9) * 0.35, 0.55, 0.75), 0.15, 0.022, curl=-0.2, side=(0, 1, -0.7))
        elif kind == 'ironhelm':
            for a in (-0.5, 0.0, 0.5):
                m.add(cone(0.017, 0.0, 0.055 if a == 0 else 0.042, 3), 2, HB @ Aim((0.075 * S(a * 2), -0.085 * C(a), 0.15), (0.5 * S(a * 2), -0.35, 1)), 'cyl', smooth=False)

# shoulders: the top of each piece's dome, in the upper arm's frame
for kind, (dx, dz, tilt, r) in {'pads': (0.008, 0.038, 0.42, 0.158), 'fringe': (0.004, 0.04, 0.42, 0.15), 'studded': (0.0, 0.05, 0.38, 0.161), 'pauldron': (0.012, 0.038, 0.4, 0.182), 'epaulet': (0.0, 0.08, 0.3, 0.13), 'mantle': (-0.022, 0.038, 0.34, 0.19)}.items():
    m = MODELS['sho_' + kind]; M = SB @ T(dx, 0, dz) @ R('Y', tilt); zk = r / 0.16
    with m.tier(2):     # rivets round the outer edge
        for a in (0.5, 1.57, 2.64):
            stud(m, M @ V3((r * 0.90 * S(a), -r * 0.93 * C(a), 0.022 * zk)), M.to_3x3() @ V3((S(a), -C(a), 0.6)), 0.015, seg=5)
    with m.tier(3):     # a great concho on the crown of it, and a buckled strap under the arm's edge
        stud(m, M @ V3((r * 0.55, 0, r * 0.58)), M.to_3x3() @ V3((0.6, 0, 0.8)), 0.033, 0.018, seg=6)
        for sy in (-1, 1):
            m.add(block(0.028, 0.008, 0.09, 0.3), 1, M @ T(r * 0.52, sy * r * 0.90, -0.035), 'box', cls='leather')
            stud(m, M @ V3((r * 0.52, sy * (r * 0.90 + 0.008), -0.05)), M.to_3x3() @ V3((0, sy, 0)), 0.014, seg=4)
    with m.tier(4):     # an upswept crest of three points, and fur under the inner edge
        for a, h in ((-0.55, 0.07), (0.0, 0.105), (0.55, 0.07)):
            m.add(cone(0.022, 0.0, h, 4), 2, Aim(M @ V3((r * 0.80, r * 0.6 * S(a), r * 0.36)), M.to_3x3() @ V3((0.75, 0.3 * S(a), 0.75))), 'cyl', smooth=False)
        if kind != 'mantle':
            pts = [V3((r * 1.0 * S(a), -r * 1.06 * C(a), -0.032 - 0.012 * (i % 2))) for i, a in enumerate([0.25 + 2.64 * i / 5 for i in range(6)])]
            m.add(sweep(pts, [0.012, 0.035, 0.024, 0.037, 0.028, 0.012], 3, cap=False), 3, M, 'box', cls='fur', sharp=30)

for name, pts in (('belt_holster', [((-0.272, -0.004, 1.06), (-1, 0, 0)), ((-0.262, -0.02, 0.965), (-1, -0.2, 0))]), ('belt_sheath', [((0.262, 0.02, 1.06), (1, 0, 0)), ((0.255, 0.02, 0.95), (1, 0, 0))])):
    m = MODELS[name]
    for n, (p, d) in zip((2, 3), pts):
        with m.tier(n): stud(m, p, d, 0.017, seg=5)
    with m.tier(4):
        p, d = pts[0]
        for k in (-1, 0, 1): m.add(sweep([(p[0], p[1] + k * 0.02, p[2] - 0.16), (p[0] + d[0] * 0.012, p[1] + k * 0.03, p[2] - 0.27 + 0.02 * abs(k))], [0.009, 0.0], 3, cap=False), 1, Matrix(), 'box')
for side in ('L', 'R'):
    m = MODELS['spur_' + side]; a = J['an' + side]; O = V3((a.x, a.y + 0.03, 0.068))
    with m.tier(3):
        for x in (-0.085, 0.085): stud(m, O + V3((x, -0.02, 0.004)), (x, 0, 0), 0.016, seg=4)
    with m.tier(4):
        m.add(cone(0.012, 0.0, 0.05, 4), 2, T(*(O + V3((0, 0.085, 0.02)))) @ R('X', -0.5), 'cyl', smooth=False)

for nm, c, r in (('neck_bolo', (0, -0.152, 1.775), 0.078), ('neck_medallion', (0, -0.162, 1.685), 0.09)):
    m = MODELS[nm]
    with m.tier(3):
        for sx in (-1, 1): stud(m, (sx * r * 0.75, c[1] + 0.012, c[2] + r * 0.6), (sx * 0.3, -1, 0.2), 0.014, seg=5)
    with m.tier(4):
        for k in range(5):
            a = -1.0 + 0.5 * k
            m.add(cone(0.011, 0.0, 0.036, 4), 2, Aim((r * 0.8 * S(a), c[1] + 0.012, c[2] - r * 0.8 * C(a)), (S(a), -0.15, -C(a))), 'cyl', smooth=False)
m = MODELS['neck_claws']
with m.tier(3):
    for sx in (-1, 1): stud(m, (sx * 0.075, -0.155, 1.785), (sx * 0.4, -1, 0), 0.015, seg=5)
with m.tier(4): sunburst(m, Matrix(), (0, -0.172, 1.752), (0, -1), 0.03)

# what the four swatch quarters are, where the category's default (gearlib.CAT_MATS) is wrong
MODELS['hat_ironhelm'].mats[:2] = ['metal', 'metal']
MODELS['sho_mantle'].mats = ['fur', 'leather', 'metal', 'fur']
MODELS['neck_bolo'].mats[3] = 'none'                                            # the little skull is bone
MODELS['neck_claws'].mats = ['none', 'leather', 'metal', 'none']
