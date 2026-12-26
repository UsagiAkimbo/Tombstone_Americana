# 0.29: paints the new item icons (models from build_gear2.py) in the same style as paint_icons.py and appends them to
# the existing atlas, so the rest of the set is untouched. Usage: python3 append_icons.py <atlas icons.jpg> <js/icons.js> <out dir> [gear2|mats3|mats4|callings]
# 0.64: 'mats5' paints Charmwork's materials, raw stones, gems, a Charm and a companion's carrier.
# 0.58: 'mats4' paints fish, the new skins, worms, the Fishing pole and the Frontier Journal.
# 0.31: 'mats3' paints the crafting materials and Plans from build_mats3.py.
import sys, os, json, re, random, math
from PIL import Image, ImageFilter
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'paint_icons.py')).read()
cut = SRC.index('# ---------------- items ----------------')
ATLAS, ICONS_JS, OUTD = sys.argv[1], sys.argv[2], sys.argv[3]
SET = sys.argv[4] if len(sys.argv) > 4 else 'gear2'
sys.argv = [sys.argv[0], OUTD]
exec(SRC[:cut])                     # helpers: backdrop, obj, frame, PAL, make, item ...
PAL.update({'shoulders': PAL['chest'], 'wrist': PAL['hands'], 'waist': PAL['legs'], 'back': ('#4a5a4a', '#141c14'), 'neck': PAL['trinket'], 'finger': ('#5a4a6a', '#1a1422'), 'offhand': ('#5a5040', '#1c180e')})
NEW = [('tophat', 'head', 0.9), ('rangerhat', 'head', 0.9), ('mantle', 'shoulders', 0.9), ('shouldercape', 'shoulders', 0.9), ('spaulders', 'shoulders', 0.9), ('pauldrons', 'shoulders', 0.9),
       ('jerkin', 'chest', 0.86), ('cuffs', 'wrist', 0.88), ('bracers', 'wrist', 0.88), ('vambraces', 'wrist', 0.88), ('sash', 'waist', 0.88), ('gunbelt', 'waist', 0.88), ('cartbelt', 'waist', 0.88),
       ('girdle', 'waist', 0.88), ('greaves', 'legs', 0.86), ('sabatons', 'feet', 0.88), ('poncho', 'back', 0.86), ('serape', 'back', 0.86), ('cloak', 'back', 0.86), ('bolotie', 'neck', 0.84),
       ('medallion', 'neck', 0.84), ('clawneck', 'neck', 0.84), ('ring', 'finger', 0.8), ('signet', 'finger', 0.8), ('die', 'trinket', 0.78), ('bible', 'offhand', 0.84), ('flask', 'offhand', 0.84),
       ('spyglass', 'offhand', 0.9), ('cards', 'offhand', 0.86), ('shield', 'offhand', 0.86)]
PAL['plan'] = ('#6a5634', '#201608')
if SET == 'gear2':
    for n, cat, sc in NEW:
        item('i_' + n, 'gear_' + n, cat, scale=sc, rim='#9ab0d0' if cat in ('neck', 'finger', 'trinket') else None)
elif SET == 'callings':
    # 0.59: the Union Soldier, the Confederate Soldier and the Mad Scientist; the two sides' flags; their weapons
    C = S / 2
    PAL.update({'shock': ('#2a6a8a', '#08182a'), 'union': ('#2e3e86', '#0a1030'), 'confed': ('#6e6858', '#1e1c16')})
    def bolt(im, pts, w=6):
        line(im, pts, '#a0f0ff', w + 6, 0.5, 3, 'screen'); line(im, pts, '#e8ffff', w, 1.0, 0.6, 'screen')
    def flag_union(im):
        for i in range(7): poly(im, [(18, 34 + i * 14), (142, 34 + i * 14), (142, 41 + i * 14), (18, 41 + i * 14)], '#c8302a')
        for i in range(6): poly(im, [(18, 41 + i * 14), (142, 41 + i * 14), (142, 48 + i * 14), (18, 48 + i * 14)], '#f4efe2')
        poly(im, [(18, 34), (78, 34), (78, 83), (18, 83)], '#24346e')
        for r in range(4):
            for c in range(5): star(im, 26 + c * 12 + (6 if r % 2 else 0), 41 + r * 12, 1.5, 4, 5, '#ffffff', -1.57, 1.0, 0.3, 'normal')
        line(im, [(14, 30), (14, 150)], '#8a6a3a', 5)
    def flag_confed(im):   # the first national flag, the Stars and Bars: red, white, red, a blue canton with a ring of stars
        for i, col in enumerate(('#b8302a', '#f4efe2', '#b8302a')): poly(im, [(18, 34 + i * 30), (142, 34 + i * 30), (142, 64 + i * 30), (18, 64 + i * 30)], col)
        poly(im, [(18, 34), (74, 34), (74, 94), (18, 94)], '#2a3a7a')
        for k in range(7): a = -1.57 + k * 2 * math.pi / 7; star(im, 46 + math.cos(a) * 18, 64 + math.sin(a) * 18, 2, 5, 5, '#ffffff', -1.57, 1.0, 0.3, 'normal')
        line(im, [(14, 30), (14, 150)], '#8a6a3a', 5)
    make('f_union', 'union', flag_union); make('f_confed', 'confed', flag_confed)
    item('i_springfield', 'wpn_springfield', 'weapon', scale=0.95); item('i_enfield', 'wpn_enfield', 'weapon', scale=0.95)
    item('i_spencer', 'wpn_spencer', 'weapon', scale=0.92); item('i_galvrod', 'wpn_galvrod', 'weapon', scale=0.95, rim='#80e8ff')
    make('c_usoldier', 'union', lambda im: (obj(im, 'wpn_springfield', 0.98, 0.5, 0.58), obj(im, 'prop_kepi', 0.48, 0.36, 0.34)))
    make('c_csoldier', 'confed', lambda im: (obj(im, 'wpn_enfield', 0.98, 0.5, 0.58), obj(im, 'prop_slouchgray', 0.5, 0.36, 0.32)))
    make('c_madsci', 'shock', lambda im: (glow(im, C, C, 64, '#70e0ff', 0.8), obj(im, 'prop_coil', 0.62, 0.62, 0.5, rim='#80e8ff'), obj(im, 'wpn_galvrod', 0.8, 0.42, 0.62)))
    def A(key, bg, fn): make('a_' + key, bg, fn)
    flash = lambda im, x, y: (star(im, x, y, 6, 26, 9, '#ffd060', 0.3), glow(im, x, y, 30, '#fff0c0', 1.0))
    for pre, bg, gun in (('us', 'union', 'wpn_springfield'), ('cs', 'confed', 'wpn_enfield')):
        A(pre + '_volley', bg, lambda im, gun=gun: (obj(im, gun, 0.96, 0.46, 0.6), flash(im, 132, 40), puffs(im, [(140, 30, 12), (150, 44, 10)], '#e8e0d0', '#9a9488', 0.7)))
        A(pre + '_bayonet', bg, lambda im, gun=gun: (obj(im, gun, 1.0, 0.5, 0.5, rot=-25), swoosh(im, 96, 64, 50, 220, 330, 16, '#ffffff', 0.8)))
        A(pre + '_charge', bg, lambda im, gun=gun: (streaks(im, 14, math.pi, '#ffe0b0', 3, 0.8, (30, 70), (2, 5), (20, 30, 150, 150)), obj(im, gun, 0.98, 0.55, 0.52, rot=-8)))
        A(pre + ('_minie' if pre == 'us' else '_whitworth'), bg, lambda im, gun=gun: (obj(im, gun, 0.98, 0.42, 0.62, alpha=0.9), ring(im, 112, 50, 26, 5, '#ff3020', 0.95, 0.6, 'normal'), line(im, [(112, 14), (112, 36)], '#ff3020', 4), line(im, [(112, 64), (112, 86)], '#ff3020', 4), line(im, [(76, 50), (98, 50)], '#ff3020', 4), line(im, [(126, 50), (148, 50)], '#ff3020', 4)))
    A('us_canister', 'union', lambda im: (streaks(im, 18, -0.6, '#ffe8c0', 5, 0.8, (30, 60), (2, 4), (70, 10, 160, 90)), obj(im, 'prop_canister', 0.78, 0.42, 0.58)))
    A('cs_grape', 'confed', lambda im: (streaks(im, 18, -0.6, '#ffd8a0', 6, 0.8, (30, 60), (2, 4), (70, 10, 160, 90)), obj(im, 'prop_canister', 0.78, 0.42, 0.58, tint='#8a6a40')))
    A('us_entrench', 'union', lambda im: (puffs(im, [(40, 132, 26), (80, 140, 30), (122, 130, 26)], '#8a7a58', '#4a3e28', 0.95), obj(im, 'prop_spade', 0.86, 0.52, 0.44)))
    def wall(im):
        for r in range(5):
            for c in range(5):
                x = 14 + c * 28 + (14 if r % 2 else 0); y = 136 - r * 22
                if x < 146: poly(im, [(x, y), (x + 26, y), (x + 26, y - 20), (x, y - 20)], ['#8a8478', '#9a9488', '#7a7468'][(r + c) % 3], 1.0, 0.4, 'normal', '#3a362e', 2)
        glow(im, C, 40, 50, '#ffe8a0', 0.5)
    A('cs_stonewall', 'confed', wall)
    A('us_hymn', 'union', lambda im: (rays(im, C, C, 14, 20, 78, '#a0b8ff', 0.25, 0.1, 0.7), obj(im, 'prop_bugle', 0.8, 0.5, 0.55), [circle(im, x, y, 7, '#ffffff', 0.95) for (x, y) in ((40, 40), (64, 28), (120, 34))]))
    A('cs_yell', 'confed', lambda im: ([ring(im, 40, C, r, 6, '#ffb060', 0.85, 1.0, 'screen', -50, 50) for r in (30, 52, 74, 96)], obj(im, 'prop_slouchgray', 0.5, 0.26, 0.5)))
    A('ms_arc', 'shock', lambda im: (bolt(im, [(20, 140), (56, 96), (44, 84), (96, 46), (84, 36), (142, 18)]), glow(im, 142, 18, 30, '#a0f0ff', 1.0)))
    A('ms_tonic', 'shock', lambda im: (glow(im, C, C, 66, '#60e0a0', 0.6), obj(im, 'prop_tonic', 0.78, 0.4, 0.55), poly(im, [(104, 40), (120, 40), (120, 58), (138, 58), (138, 74), (120, 74), (120, 92), (104, 92), (104, 74), (86, 74), (86, 58), (104, 58)], '#80ffb0', 0.95, outline='#1a5a30')))
    A('ms_galvanize', 'shock', lambda im: (obj(im, 'prop_coil', 0.7), [ring(im, C, C, r, 3, '#a0f0ff', 0.6) for r in (50, 64)]))
    A('ms_leyden', 'shock', lambda im: (obj(im, 'prop_leyden', 0.7), circle(im, C, C, 66, None, 0.95, 1.5, 'screen', '#a0e8ff', 6)))
    A('ms_coil', 'shock', lambda im: (obj(im, 'prop_coil', 0.66, 0.5, 0.58), [bolt(im, [(C, 34), (C + math.cos(a) * 30, 34 + math.sin(a) * 20), (C + math.cos(a) * 66, 34 + math.sin(a) * 50)], 3) for a in (0.3, 1.2, 2.0, 2.8)]))
    A('ms_jolt', 'shock', lambda im: (glow(im, C, C, 72, '#a0f0ff', 0.9), poly(im, [(92, 12), (48, 86), (78, 86), (62, 150), (114, 64), (84, 64), (104, 12)], '#e8ffff', 1.0, 0.6, 'normal', '#3ab0d8', 3)))
    A('ms_field', 'shock', lambda im: ([ring(im, C, C, r, 4, '#80ffe0', 0.8) for r in (24, 42, 60, 74)], glow(im, C, C, 40, '#c0fff0', 0.8)))
elif SET == 'mats4':
    C = S / 2
    for n, cat, rim in (('ing_fish', 'ing', None), ('ing_legendfish', 'ing', '#a0f0ff'), ('mat_pelt', 'mat', None), ('mat_scale', 'mat', None), ('mat_slick', 'mat', '#9ad8d8'),
                        ('mat_feather', 'mat', None), ('mat_carapace', 'mat', None), ('ing_worms', 'ing', None)):
        item('i_' + n, n, cat, scale=0.86, rim=rim)
    make('p_fishing', 'teal', lambda im: (glow(im, C, 118, 56, '#7ad0f0', 0.7), obj(im, 'prop_canepole', 0.92, 0.5, 0.5)))
    make('m_journal', 'gold', lambda im: (glow(im, C, 118, 56, '#f0c870', 0.6), obj(im, 'prop_journal', 0.86, 0.5, 0.52)))
elif SET == 'events6':
    # 0.65: the Brood-Mother's Hourglass, the holiday bonuses, a Hero's Welcome and a fortune
    C = S / 2
    PAL.update({'red': ('#7a1a1a', '#200606'), 'xmas': ('#1e4a26', '#081408'), 'july': ('#2a3a7a', '#0a0e24'), 'hallow': ('#4a2a10', '#140a02'), 'muertos': ('#6a1a4a', '#1a0612'),
                'harvest': ('#7a5a20', '#221808'), 'mardi': ('#4a1a6a', '#14061e'), 'jubilee': ('#7a5a1a', '#241a06'), 'hero': ('#8a6a20', '#2a1a04'), 'fortune': ('#3a1a4a', '#100614')})
    item('i_hourglass', 'item_hourglass', 'red', scale=0.86, rim='#ff5050')
    def tree(im):
        for (w, y0, h) in ((66, 150, 50), (52, 112, 44), (36, 80, 38)): poly(im, [(C - w, y0), (C + w, y0), (C, y0 - h)], '#2a7a3a', 1.0, 0.6, 'normal', '#143a1a', 3)
        for (x, y, c) in ((60, 136, '#d02020'), (100, 128, '#e0c040'), (72, 100, '#3060d0'), (96, 94, '#d02020'), (82, 70, '#e0c040')): circle(im, x, y, 6, c)
        star(im, C, 38, 6, 16, 5, '#ffe070', -1.57, 1.0, 0.5, 'normal'); glow(im, C, 38, 24, '#fff0a0', 0.7)
    def burst(im, x, y, r, c):
        rays(im, x, y, 14, 4, r, c, 0.12, 0.0, 0.95, 0.8); glow(im, x, y, r * 0.6, c, 0.7)
    def lantern(im):
        circle(im, C, 92, 50, '#e06a10', 1.0, 0.6, 'normal', '#7a3006', 3)
        for x in (60, 100): poly(im, [(x - 10, 78), (x + 10, 78), (x, 64)], '#ffd040')
        poly(im, [(56, 106), (104, 106), (96, 118), (88, 108), (80, 118), (72, 108), (64, 118)], '#ffd040'); line(im, [(C, 42), (C - 4, 30)], '#4a6a20', 7); glow(im, C, 96, 34, '#ffb020', 0.6)
    def marigold(im):
        for i in range(9): a = i * 0.7; circle(im, C + math.cos(a) * 34, 70 + math.sin(a) * 30, 16, '#ff9a10', 1.0, 0.6, 'normal', '#c05a00', 2)
        circle(im, C, 70, 14, '#e06a00'); line(im, [(C, 104), (C, 150)], '#f0e8d0', 14); circle(im, C, 98, 6, '#ffc040'); glow(im, C, 96, 16, '#ffd060', 0.9)
    def corn(im):
        circle(im, 56, 124, 28, '#e06a10', 1.0, 0.6, 'normal', '#7a3006', 3); circle(im, 108, 128, 22, '#d86010', 1.0, 0.6, 'normal', '#7a3006', 3)
        poly(im, [(84, 30), (100, 30), (106, 108), (78, 108)], '#e8c040', 1.0, 0.6, 'normal', '#8a6a10', 3); poly(im, [(78, 108), (62, 60), (84, 90)], '#8aa040'); poly(im, [(106, 108), (122, 56), (100, 88)], '#8aa040')
    def mask(im):
        poly(im, [(28, 70), (60, 56), (C, 66), (100, 56), (132, 70), (120, 100), (96, 104), (C, 92), (64, 104), (40, 100)], '#8a2ac0', 1.0, 0.6, 'normal', '#e0b020', 4)
        for x in (58, 102): circle(im, x, 80, 10, '#140818')
        for i, c in enumerate(('#20a040', '#e0b020', '#8a2ac0')): ring(im, C, 128, 18 + i * 8, 4, c, 0.95, 0.6, 'normal', 20, 160)
    def jub(im):
        rays(im, C, 120, 18, 30, 110, '#ffd060', 0.12, 0.0, 0.8, 1.2); circle(im, C, 120, 30, '#ffc040'); glow(im, C, 120, 50, '#fff0a0', 0.8)
        for x in (40, 80, 120): star(im, x, 40, 4, 10, 5, '#ffffff', -1.57, 1.0, 0.4, 'normal')
    make('au_hol_xmas', 'xmas', tree)
    make('au_hol_july4', 'july', lambda im: (burst(im, 56, 60, 44, '#ff5050'), burst(im, 108, 82, 40, '#f0f0ff'), burst(im, 70, 118, 30, '#6080ff')))
    make('au_hol_hallows', 'hallow', lantern)
    make('au_hol_muertos', 'muertos', marigold)
    make('au_hol_harvest', 'harvest', corn)
    make('au_hol_mardigras', 'mardi', mask)
    make('au_hol_juneteenth', 'jubilee', jub)
    make('au_hero', 'hero', lambda im: (rays(im, C, C, 16, 20, 80, '#ffe080', 0.16, 0.0, 0.8), obj(im, 'item_hourglass', 0.62, 0.5, 0.52), ring(im, C, C, 66, 5, '#ffd040', 0.9)))
    make('au_fortune', 'fortune', lambda im: (poly(im, [(46, 22), (114, 22), (114, 138), (46, 138)], '#f0e8d0', 1.0, 0.6, 'normal', '#8a6a20', 4), star(im, C, 70, 10, 26, 8, '#c08a20', -1.57, 1.0, 0.4, 'normal'), circle(im, C, 112, 12, '#3a1a4a'), glow(im, C, 70, 30, '#ffe0a0', 0.6)))
elif SET == 'cap66':
    # 0.66: three new abilities for each Calling (levels 26, 40 and 54) and the Swift Mustang and the Hellfire Charger
    C = S / 2
    PAL.update({'shock': ('#2a6a8a', '#08182a'), 'union': ('#2e3e86', '#0a1030'), 'confed': ('#6e6858', '#1e1c16')})
    def A(key, bg, fn): make('a_' + key, bg, fn)
    def bolt(im, pts, w=6):
        line(im, pts, '#a0f0ff', w + 6, 0.5, 3, 'screen'); line(im, pts, '#e8ffff', w, 1.0, 0.6, 'screen')
    def flash(im, x, y, r=26): star(im, x, y, r * 0.25, r, 9, '#ffd060', 0.3); glow(im, x, y, r * 1.15, '#fff0c0', 1.0)
    def boulder(im, cx, cy, r, col, seed):
        rnd = random.Random(seed); pts = [(cx + math.cos(a) * r * (0.75 + rnd.random() * 0.3), cy + math.sin(a) * r * (0.75 + rnd.random() * 0.3)) for a in [i * 0.7854 for i in range(8)]]
        poly(im, pts, col, 1.0, 0.5, 'normal', '#2a241c', 3); circle(im, cx - r * 0.3, cy - r * 0.3, r * 0.22, '#ffffff', 0.18)
    def card(im, x, y, rot, pips, red=False):
        ca, sa = math.cos(rot), math.sin(rot); P = lambda u, v: (x + u * ca - v * sa, y + u * sa + v * ca)
        poly(im, [P(-20, -30), P(20, -30), P(20, 30), P(-20, 30)], '#f4efe2', 1.0, 0.5, 'normal', '#3a3026', 2)
        for (u, v) in pips:
            px, py = P(u, v); col = '#b01818' if red else '#141018'
            circle(im, px - 3, py - 1, 4, col); circle(im, px + 3, py - 1, 4, col); poly(im, [(px - 7, py), (px + 7, py), (px, py - 9)], col); line(im, [(px, py), (px, py + 6)], col, 2)
    def gatling(im, n, col='#3a3a40'):
        for i in range(n): y = 64 + (i - (n - 1) / 2) * 7; line(im, [(26, y + 18), (118, y - 8)], '#0a0a0c', 10 if n == 1 else 8); line(im, [(26, y + 18), (118, y - 8)], '#c89a48' if n > 1 else '#8a8a94', 7 if n == 1 else 5); line(im, [(26, y + 16), (118, y - 10)], '#fff0c0', 1.5, 0.6)
        if n > 1: poly(im, [(30, 50), (52, 44), (58, 96), (36, 100)], '#c89a48', 1.0, 0.4, 'normal', '#0a0a0c', 3)
        else: poly(im, [(22, 70), (60, 60), (64, 92), (26, 100)], '#5a5048', 1.0, 0.4, 'normal', '#0a0a0c', 3); line(im, [(40, 60), (40, 36), (56, 30)], '#2a2420', 5)
        ring(im, 44, 104, 22, 6, '#6a4a2a', 1.0, 0.6, 'normal'); line(im, [(44, 82), (44, 126)], '#6a4a2a', 4); line(im, [(22, 104), (66, 104)], '#6a4a2a', 4)
        for i in range(4): flash(im, 126 + i * 6, 40 - i * 7, 14 - i * 2)
    def flag_union(im, x0, y0, sc):
        for i in range(7): poly(im, [(x0, y0 + i * 10 * sc), (x0 + 90 * sc, y0 + i * 10 * sc), (x0 + 90 * sc, y0 + (i * 10 + 5) * sc), (x0, y0 + (i * 10 + 5) * sc)], '#c8302a')
        for i in range(7): poly(im, [(x0, y0 + (i * 10 + 5) * sc), (x0 + 90 * sc, y0 + (i * 10 + 5) * sc), (x0 + 90 * sc, y0 + (i * 10 + 10) * sc), (x0, y0 + (i * 10 + 10) * sc)], '#f4efe2')
        poly(im, [(x0, y0), (x0 + 40 * sc, y0), (x0 + 40 * sc, y0 + 35 * sc), (x0, y0 + 35 * sc)], '#24346e')
        for r in range(3):
            for c in range(4): star(im, x0 + (6 + c * 9) * sc, y0 + (7 + r * 10) * sc, 1.2, 3.2, 5, '#ffffff', -1.57, 1.0, 0.3, 'normal')
    def flag_confed(im, x0, y0, sc):
        for i, col in enumerate(('#b8302a', '#f4efe2', '#b8302a')): poly(im, [(x0, y0 + i * 23 * sc), (x0 + 90 * sc, y0 + i * 23 * sc), (x0 + 90 * sc, y0 + (i + 1) * 23 * sc), (x0, y0 + (i + 1) * 23 * sc)], col)
        poly(im, [(x0, y0), (x0 + 40 * sc, y0), (x0 + 40 * sc, y0 + 46 * sc), (x0, y0 + 46 * sc)], '#2a3a7a')
        for k in range(7): a = -1.57 + k * 2 * math.pi / 7; star(im, x0 + 20 * sc + math.cos(a) * 13 * sc, y0 + 23 * sc + math.sin(a) * 13 * sc, 1.5, 4, 5, '#ffffff', -1.57, 1.0, 0.3, 'normal')
    # the Warden
    A('w_anvil', 'phys', lambda im: (obj(im, 'prop_shield', 0.74, 0.42, 0.56, rot=-18), star(im, 112, 52, 8, 40, 10, '#ffd060', 0.2), glow(im, 112, 52, 36, '#fff0c0', 0.9),
                                      line(im, [(112, 52), (96, 74), (104, 88), (90, 110)], '#1a1410', 4), line(im, [(112, 52), (130, 78), (124, 96)], '#1a1410', 3)))
    A('w_bulwark', 'steel', lambda im: (rays(im, C, C, 16, 30, 80, '#c0a0ff', 0.2, 0.0, 0.6), glow(im, C, C, 70, '#8a60d0', 0.7), obj(im, 'prop_shield', 0.92, 0.5, 0.52), obj(im, 'prop_skull', 0.3, 0.5, 0.5, alpha=0.85)))
    def rockslide(im):
        puffs(im, [(40, 138, 24), (84, 146, 28), (128, 136, 24)], '#a08a68', '#5a4a34', 0.9)
        for (x, y, r, sd) in ((52, 46, 22, 1), (104, 30, 16, 2), (118, 80, 24, 3), (66, 96, 18, 4), (30, 84, 12, 5)): boulder(im, x, y, r, '#8a8070', sd)
        streaks(im, 12, math.pi / 2, '#e8dcc0', 3, 0.5, (20, 40), (2, 3), (20, 0, 140, 80))
    A('w_rockslide', 'earth', rockslide)
    # the Gunslinger
    A('g_silver', 'gun', lambda im: (obj(im, 'wpn_revolver', 0.84, 0.4, 0.58), rays(im, 118, 42, 12, 10, 40, '#ffffff', 0.18, 0.0, 0.8), circle(im, 118, 42, 11, '#e8eef4', 1.0, 0.5, 'normal', '#8a9aaa', 2), glow(im, 118, 42, 22, '#ffffff', 0.9)))
    A('g_storm', 'gun', lambda im: (streaks(im, 26, 0.35, '#ffe0a0', 7, 0.85, (24, 56), (2, 4), (40, 0, 160, 160)), obj(im, 'wpn_revolver', 0.6, 0.28, 0.4), obj(im, 'wpn_revolver', 0.6, 0.32, 0.72, rot=12), flash(im, 66, 46, 18), flash(im, 72, 104, 18)))
    A('g_highnoon', 'holy', lambda im: (rays(im, C, 40, 18, 20, 90, '#fff0a0', 0.14, 0.0, 0.8), circle(im, C, 40, 24, '#fff4c0'), glow(im, C, 40, 40, '#ffffff', 1.0), obj(im, 'wpn_revolver', 0.7, 0.5, 0.7)))
    # the Lamplighter
    A('l_vigil', 'holy', lambda im: ([(glow(im, x, y, 26, '#ffd080', 0.9), obj(im, 'wpn_lantern', 0.42, x / S, y / S)) for (x, y) in ((40, 96), (C, 62), (120, 96))], ring(im, C, 92, 66, 3, '#ffe0a0', 0.6)))
    A('l_purge', 'blood', lambda im: (glow(im, C, 96, 64, '#ff8020', 0.6), [flame(im, C + math.cos(a) * 54, 100 + math.sin(a) * 26, 40, 13) for a in [k * 0.785 + 0.4 for k in range(8)]], obj(im, 'wpn_lantern', 0.62, 0.5, 0.48), glow(im, C, 76, 28, '#fff0b0', 0.9)))
    A('l_rekindle', 'holy', lambda im: (rays(im, C, 112, 16, 30, 96, '#fff0b0', 0.16, 0.0, 0.85), circle(im, C, 112, 34, '#ffe6a0'), poly(im, [(0, 112), (S, 112), (S, S), (0, S)], '#5a3a10', 0.9), circle(im, C, C, 70, None, 0.9, 1.5, 'screen', '#fff0c0', 5)))
    # the Hexer
    def nightshade(im):
        glow(im, C, 70, 52, '#9a50ff', 0.7)
        for k in range(5): a = -1.57 + k * 1.2566; poly(im, [(C, 70), (C + math.cos(a - 0.35) * 40, 70 + math.sin(a - 0.35) * 40), (C + math.cos(a) * 52, 70 + math.sin(a) * 52), (C + math.cos(a + 0.35) * 40, 70 + math.sin(a + 0.35) * 40)], '#6a2a9a', 1.0, 0.5, 'normal', '#2a0a3a', 2)
        poly(im, [(C - 8, 70), (C + 8, 70), (C, 44)], '#f0e040'); line(im, [(C, 96), (70, 150)], '#3a5a20', 6)
        for (x, y) in ((104, 120), (118, 112), (112, 132)): circle(im, x, y, 9, '#141018', 1.0, 0.4, 'normal', '#4a2a5a', 2); circle(im, x - 3, y - 3, 2.5, '#ffffff', 0.5)
    A('h_nightshade', 'shadow', nightshade)
    A('h_ledger', 'shadow', lambda im: (glow(im, C, 90, 60, '#7a3ad0', 0.7), obj(im, 'prop_book', 0.82, 0.5, 0.6), obj(im, 'prop_skull', 0.36, 0.5, 0.26), [circle(im, x, y, 4, '#d0a0ff', 0.8, 1.0, 'screen') for (x, y) in ((40, 40), (120, 46), (132, 90), (28, 96))]))
    A('h_deadhand', 'shadow', lambda im: (glow(im, C, C, 66, '#5a2a8a', 0.8), card(im, 50, 90, -0.45, [(0, 0)]), card(im, 72, 80, -0.15, [(0, 0)]), card(im, 94, 78, 0.15, [(-8, -16), (8, -16), (-8, 0), (8, 0), (-8, 16), (8, 16), (0, -8), (0, 8)]), card(im, 116, 86, 0.45, [(-8, -16), (8, -16), (-8, 0), (8, 0), (-8, 16), (8, 16), (0, -8), (0, 8)])))
    # the Drifter
    def rattler(im):
        obj(im, 'wpn_bowie', 0.86, 0.5, 0.5, rot=-30)
        pts = [(24 + i * 4, 120 + math.sin(i * 0.5) * 14) for i in range(30)]; line(im, pts, '#8a7a3a', 9); line(im, pts, '#c8b060', 3, 0.7)
        for (x, y) in ((118, 40), (128, 58), (110, 62)): drop(im, x, y, 8, '#60e040')
    A('d_rattler', 'earth', rattler)
    A('d_howl', 'shadow', lambda im: (circle(im, 112, 46, 26, '#e8e4d0'), glow(im, 112, 46, 40, '#ffffff', 0.7), [ring(im, 44, 112, r, 5, '#d0d8ff', 0.75, 1.0, 'screen', -70, 20) for r in (24, 42, 60)]))
    def devil(im):
        for i in range(9):
            y = 30 + i * 13; w = 60 - i * 6
            ring(im, C + math.sin(i * 0.9) * 8, y, w, 6, '#f0dcb0', 0.75, 1.2, 'screen', 0, 360)
        puffs(im, [(50, 140, 16), (110, 140, 16), (80, 146, 14)], '#e0c898', '#8a6a40', 0.8)
        obj(im, 'wpn_bowie', 0.42, 0.24, 0.36, rot=40); obj(im, 'wpn_bowie', 0.42, 0.76, 0.62, rot=-140)
    A('d_devil', 'dust', devil)
    # the Union and Confederate Soldiers
    A('us_skirmish', 'union', lambda im: ([(flash(im, 30 + i * 30, 118 - i * 18, 16), puffs(im, [(30 + i * 30, 126 - i * 18, 10)], '#e8e0d0', '#9a9488', 0.6)) for i in range(5)], obj(im, 'wpn_springfield', 0.7, 0.42, 0.32, alpha=0.9)))
    A('us_gatling', 'union', lambda im: gatling(im, 6))
    A('us_review', 'union', lambda im: (rays(im, C, C, 14, 20, 80, '#a0b8ff', 0.2, 0.1, 0.7), flag_union(im, 34, 30, 1.0), line(im, [(32, 26), (32, 150)], '#8a6a3a', 5), obj(im, 'prop_bugle', 0.5, 0.66, 0.78)))
    A('cs_bushwhack', 'confed', lambda im: (puffs(im, [(40, 120, 30), (78, 128, 34), (118, 118, 28), (60, 96, 24), (100, 98, 22)], '#3a6a2a', '#1a3a12', 1.0), line(im, [(90, 92), (132, 56)], '#2a2420', 6), flash(im, 134, 52, 22)))
    A('cs_williams', 'confed', lambda im: gatling(im, 1, '#4a4038'))
    A('cs_hope', 'confed', lambda im: (streaks(im, 16, math.pi, '#ffe0b0', 3, 0.7, (30, 70), (2, 5), (20, 60, 150, 150)), rays(im, 110, 40, 12, 14, 60, '#ffd080', 0.2, 0.0, 0.6), flag_confed(im, 40, 28, 0.9), line(im, [(38, 24), (60, 150)], '#8a6a3a', 5)))
    # the Mad Scientist
    A('ms_chain', 'shock', lambda im: (bolt(im, [(26, 120), (52, 96), (44, 84), (72, 70)]), bolt(im, [(72, 70), (96, 84), (104, 62), (132, 44)]), bolt(im, [(72, 70), (88, 104), (120, 118)], 4),
                                        [(circle(im, x, y, 10, '#e8ffff'), glow(im, x, y, 22, '#a0f0ff', 1.0)) for (x, y) in ((26, 120), (72, 70), (132, 44), (120, 118))]))
    A('ms_mist', 'shock', lambda im: (puffs(im, [(44, 100, 26), (84, 90, 32), (122, 104, 26), (66, 120, 24), (106, 124, 22)], '#60d0c0', '#206a60', 0.75), glow(im, C, 96, 50, '#a0fff0', 0.6),
                                       poly(im, [(72, 28), (88, 28), (88, 44), (104, 44), (104, 60), (88, 60), (88, 76), (72, 76), (72, 60), (56, 60), (56, 44), (72, 44)], '#e8fff8', 1.0, 0.5, 'normal', '#2a9a8a', 2)))
    A('ms_lazarus', 'shock', lambda im: (glow(im, C, C, 70, '#a0f0ff', 0.8), obj(im, 'prop_heart', 0.7, 0.5, 0.56), bolt(im, [(30, 30), (60, 64), (48, 72), (84, 98)], 4), bolt(im, [(132, 34), (106, 62), (118, 70), (90, 96)], 4)))
    # the mounts
    item('i_mustang', 'misc_horse', 'dust', scale=0.9, tint='#d8a868')
    make('i_charger', 'fire', lambda im: (glow(im, C, C, 66, '#ff6010', 0.7), obj(im, 'misc_horse', 0.9, tint='#1e0e0a', rim='#ff7020'), circle(im, 92, 60, 4, '#ffb020', 1.0, 0.5, 'screen'), glow(im, 92, 60, 12, '#ff9020', 1.0)))
elif SET == 'pets5':
    # 0.64: Tame Beast (a lasso dropping over a paw), Call Beast (a whistle and a paw print), Bind Familiar (a bat in violet smoke)
    C = S / 2
    def paw(im, cx, cy, r, col, op=1.0):
        circle(im, cx, cy + r * 0.35, r * 0.62, col, op)
        for dx, dy in ((-0.62, -0.38), (-0.22, -0.72), (0.22, -0.72), (0.62, -0.38)): circle(im, cx + dx * r, cy + dy * r, r * 0.26, col, op)
    def bat(im, cx, cy, w, col):
        pts = [(cx, cy - 0.12 * w), (cx + 0.08 * w, cy - 0.22 * w), (cx + 0.12 * w, cy - 0.1 * w), (cx + 0.5 * w, cy - 0.3 * w), (cx + 0.42 * w, cy - 0.05 * w), (cx + 0.34 * w, cy + 0.02 * w),
               (cx + 0.24 * w, cy - 0.02 * w), (cx + 0.16 * w, cy + 0.12 * w), (cx, cy + 0.18 * w)]
        poly(im, pts + [(2 * cx - x, y) for (x, y) in reversed(pts)][1:], col, 1.0, 0.6, 'normal')
        circle(im, cx - 0.04 * w, cy - 0.08 * w, 0.018 * w, '#ffd040'); circle(im, cx + 0.04 * w, cy - 0.08 * w, 0.018 * w, '#ffd040')
    make('a_tame', 'earth', lambda im: (paw(im, C, C + 18, 34, '#2a1e12', 0.95), ring(im, C, 56, 44, 6, '#e0c080', 0.95, 0.8, 'normal', 200, 520), line(im, [(C + 40, 70), (150, 150)], '#e0c080', 6), glow(im, C, C, 30, '#fff0c0', 0.4)))
    make('a_callpet', 'dust', lambda im: (rays(im, 52, 58, 10, 18, 70, '#fff0c0', 0.2, 0.2, 0.6), line(im, [(30, 96), (70, 66)], '#c8ccd2', 14), circle(im, 74, 62, 12, '#c8ccd2'), paw(im, 112, 112, 26, '#2a1e12', 0.9)))
    make('a_familiar', 'shadow', lambda im: (glow(im, C, C, 66, '#9a50ff', 0.9), puffs(im, [(50, 130, 22), (110, 128, 24), (80, 140, 26)], '#6a3aa0', '#2a1040', 0.6), bat(im, C, C, 140, '#141018')))
elif SET == 'mats5':
    # 0.64: Charmwork's dust, essence, shards and crystal, the raw stones, the cut gems, a Charm and a companion's carrier
    C = S / 2
    PAL.update({'arcane': ('#4a3a6a', '#140c22'), 'gem': ('#3a4a5a', '#0c121c'), 'pet': ('#5a6a3a', '#161e0c')})
    for n, rim in (('gravedust', None), ('spiritess', '#9ae0ff'), ('witchbone', '#c890ff'), ('nooncrystal', '#ff9a40')):
        item('i_mat_' + n, 'mat_' + n, 'arcane', scale=0.86, rim=rim)
    for n in ('turq', 'garnet', 'moon', 'jet', 'opal', 'blood'): item('i_mat_r_' + n, 'mat_r_' + n, 'mat', scale=0.82)
    for n, rim in (('turq', '#7af0e0'), ('garnet', '#ff7070'), ('moon', '#ffffff'), ('jet', '#a0a0c0'), ('opal', '#ffb060'), ('bgun', '#ff6050'), ('blamp', '#80c0ff')):
        item('i_gem_g_' + n, 'gem_' + n, 'gem', scale=0.78, rim=rim)
    item('i_charmitem', 'item_charm', 'arcane', scale=0.86, rim='#a0f0a0')
    item('i_petcrate', 'item_petcrate', 'pet', scale=0.86)
else:
    for n, rim in (('linen', None), ('ashweave', '#ff8a40'), ('brimiron', '#ff7040'), ('ashhide', None), ('haint', '#8ae8ff')):
        item('i_mat_' + n, 'mat_' + n, 'mat', scale=0.86, rim=rim)
    item('i_plan', 'item_plan', 'plan', scale=0.88, rim='#e8c878')
# append to the atlas
js = open(ICONS_JS).read()
m = re.search(r'const I = \{ cols: (\d+), rows: (\d+), map: (\{.*?\}) \};', js, re.S)
cols, rows, imap = int(m.group(1)), int(m.group(2)), json.loads(m.group(3))
old = Image.open(ATLAS).convert('RGB'); cell = old.width // cols
n0 = max(imap.values()) + 1
keys = [k for k in ICONS if k not in imap]
total = n0 + len(keys); rows2 = (total + cols - 1) // cols
atlas = Image.new('RGB', (cols * cell, rows2 * cell), (20, 14, 10)); atlas.paste(old, (0, 0))
for i, k in enumerate(keys):
    j = n0 + i
    im = ICONS[k].convert('RGB').resize((cell, cell), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.0, 40, 2))
    atlas.paste(im, ((j % cols) * cell, (j // cols) * cell)); imap[k] = j
os.makedirs(OUTD, exist_ok=True)
atlas.save(os.path.join(OUTD, 'icons.jpg'), quality=90, optimize=True, progressive=True)
json.dump({'cols': cols, 'rows': rows2, 'cell': cell, 'map': imap}, open(os.path.join(OUTD, 'icons.json'), 'w'))
prev = Image.new('RGB', (len(keys) * 84, 84), (24, 18, 12))
for i, k in enumerate(keys): prev.paste(ICONS[k].convert('RGB').resize((80, 80), Image.LANCZOS), (i * 84 + 2, 2))
prev.save(os.path.join(OUTD, 'new_icons.jpg'), quality=88)
print('appended', len(keys), 'icons; atlas', atlas.size, 'rows', rows2)
