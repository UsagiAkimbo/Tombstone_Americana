# Sundown Reach 0.24: builds every walk-in town building (outside, inside and furniture) from shared/town.js's layout
# (dumped to town.json), as Blender meshes split by material, saves town.blend, and writes the packed game meshes
# (js/town-model.js). UVs are planar per face in world units, so the painted tiles repeat at a true scale.
# 0.59 heroic scale: rooms, doors and furniture come scaled from shared/town.js; the fixed sizes here (windows, false
# fronts, porches, awnings, balconies, towers, chairs and pews) grow by HS and HF to match.
HS, HF = 1.5, 1.25
import json, math, os, sys, base64, random
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SPEC = json.load(open(os.path.join(HERE, 'town.json')))
OUTJS = sys.argv[1] if len(sys.argv) > 1 else '/home/user/wwm/SundownReach/js/town-model.js'
WALL = 0.3
# world size of one texture tile, per material
TILE = {'siding': 3.0, 'boards': 3.0, 'adobe': 4.0, 'brick': 2.4, 'shingle': 3.0, 'tin': 3.0, 'stone': 3.0, 'floor': 3.0, 'wallpaper': 2.0,
        'wood': 1.6, 'cloth': 1.6, 'metal': 1.5, 'glass': 1.0, 'glow': 1.0, 'plaster': 4.0}
MATS = ['siding', 'boards', 'adobe', 'brick', 'shingle', 'tin', 'stone', 'floor', 'wallpaper', 'wood', 'cloth', 'metal', 'glass', 'glow', 'plaster']

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))

class Geo:
    def __init__(self): self.g = {}
    def buf(self, grp, mat):
        k = (grp, mat)
        if k not in self.g: self.g[k] = {'v': [], 'c': [], 'q': [], 'fit': []}
        return self.g[k]
    def quad(self, grp, mat, pts, col, fit=False):
        b = self.buf(grp, mat); i = len(b['v']); b['v'].extend(pts); b['c'].extend([col] * len(pts))
        b['q'].append(tuple(range(i, i + len(pts)))); b['fit'].append(fit)

G = Geo()

class Frame:
    """a building's frame: local (lx, y, lz) -> world. lx right as you walk in, lz inward from the front wall line."""
    def __init__(self, B):
        self.cx, self.zf, self.f = B['cx'], (B['cz'] + B['face'] * B['d'] / 2), B['face']
    def w(self, lx, y, lz): return (self.cx + self.f * lx, y, self.zf - self.f * lz)

def rot2(x, z, a): c, s = math.cos(a), math.sin(a); return (x * c + z * s, -x * s + z * c)

def box(F, grp, mat, c, s, col, ry=0.0, skip=(), mats=None):
    """box centred at local c=(lx,y,lz) with size s=(sw,sh,sd), turned ry about its centre (local frame).
    skip: faces to leave out ('top','bottom','l','r','front','back'); mats: per-face material overrides."""
    lx, y, lz = c; sw, sh, sd = s; hw, hh, hd = sw / 2, sh / 2, sd / 2
    def P(dx, dy, dz):
        rx, rz = rot2(dx, dz, ry); return F.w(lx + rx, y + dy, lz + rz)
    faces = {
        'top': [(-hw, hh, -hd), (hw, hh, -hd), (hw, hh, hd), (-hw, hh, hd)],
        'bottom': [(-hw, -hh, hd), (hw, -hh, hd), (hw, -hh, -hd), (-hw, -hh, -hd)],
        'front': [(-hw, -hh, -hd), (hw, -hh, -hd), (hw, hh, -hd), (-hw, hh, -hd)],   # faces -lz (towards the door)
        'back': [(hw, -hh, hd), (-hw, -hh, hd), (-hw, hh, hd), (hw, hh, hd)],
        'l': [(-hw, -hh, hd), (-hw, -hh, -hd), (-hw, hh, -hd), (-hw, hh, hd)],
        'r': [(hw, -hh, -hd), (hw, -hh, hd), (hw, hh, hd), (hw, hh, -hd)],
    }
    for k, pts in faces.items():
        if k in skip: continue
        m = (mats or {}).get(k, mat)
        G.quad(grp, m, [P(*p) for p in pts], col)

def cyl(F, grp, mat, c, r, h, col, seg=8, r2=None, cap=True):
    lx, y, lz = c; r2 = r if r2 is None else r2
    for i in range(seg):
        a0, a1 = 2 * math.pi * i / seg, 2 * math.pi * (i + 1) / seg
        p = [(math.cos(a0) * r, 0, math.sin(a0) * r), (math.cos(a1) * r, 0, math.sin(a1) * r), (math.cos(a1) * r2, h, math.sin(a1) * r2), (math.cos(a0) * r2, h, math.sin(a0) * r2)]
        G.quad(grp, mat, [F.w(lx + q[0], y + q[1], lz + q[2]) for q in reversed(p)], col)
    if cap:
        top = [F.w(lx + math.cos(2 * math.pi * i / seg) * r2, y + h, lz + math.sin(2 * math.pi * i / seg) * r2) for i in range(seg)]
        G.quad(grp, mat, top, col)

def tri(grp, mat, pts, col): G.quad(grp, mat, pts, col)

# ---------------- palettes ----------------
WHITE = (1, 1, 1)
def tint(h, k=1.0): c = hexc(h); return tuple(min(1, v * k) for v in c)

STYLE = {   # walls outside, walls inside, roof, trim colour, siding tint
    'zone': {
        'saloon': ('siding', 'wallpaper', 'tin', '#4a2e1c', '#c08a52'), 'sheriff': ('brick', 'boards', 'tin', '#3a3a3a', None), 'store': ('siding', 'boards', 'tin', '#5a4632', '#9eb2a6'),
        'office': ('brick', 'wallpaper', 'tin', '#2e3a44', None), 'church': ('siding', 'plaster', 'shingle', '#5a5a62', '#f6f2e8'), 'stable': ('boards', 'boards', 'shingle', '#e8e0d0', '#b05a44'),
        'hotel': ('siding', 'wallpaper', 'tin', '#3a4a5a', '#d6c49a'), 'bank': ('brick', 'wallpaper', 'tin', '#d8d0c0', None), 'station': ('siding', 'boards', 'tin', '#4a3a2a', '#c8984e'),
        'house': ('siding', 'wallpaper', 'shingle', '#ffffff', '#a8bcc8'), 'shack': ('boards', 'boards', 'tin', '#6a5a4a', None)},
    'basin': {
        'saloon': ('adobe', 'plaster', 'tin', '#4a2e1c', None), 'store': ('adobe', 'boards', 'tin', '#5a4632', None), 'office': ('boards', 'plaster', 'tin', '#3a3a30', None),
        'hotel': ('adobe', 'wallpaper', 'tin', '#3a2a22', None), 'station': ('boards', 'boards', 'tin', '#4a3a2a', None), 'house': ('adobe', 'plaster', 'tin', '#5a4030', None),
        'shack': ('boards', 'boards', 'tin', '#6a5a4a', None)},
}
HOUSE_TINTS = ['#a8bcc8', '#d8c8a0', '#c0a8a0', '#b8c8a0']

def building(B, mapname, k):
    F = Frame(B); kind = B['kind']; w, d, h = B['w'], B['d'], B['h']; gy, fy, ceil = B['gy'], B['floorY'], B['ceil']
    ext, intg = mapname + '/ext', mapname + '/int/' + B['id'].split(':')[1]
    st = STYLE[mapname].get(kind, STYLE['zone'].get(kind))
    if B['cz'] < -100: st = STYLE['zone']['shack']
    wout, win, roof, trimh, tin = st
    if kind == 'house' and mapname == 'zone': tin = HOUSE_TINTS[k % len(HOUSE_TINTS)]
    wc = tint(tin) if tin else WHITE
    trim = tint(trimh)
    iw, idp = w - 2 * WALL, d - 2 * WALL
    dw, dlx = B['door']['w'], B['door']['lx']; dh = B['door'].get('h') or (3.2 if kind in ('stable', 'church') else 2.7)
    top = h  # wall height above the ground line
    # foundation and floor
    box(F, ext, 'stone', (0, gy - 0.15, d / 2), (w + 0.2, 0.7, d + 0.2), tint('#b0a898'), skip=('bottom',))
    box(F, intg, 'floor', (0, fy - 0.05, d / 2), (iw, 0.1, idp), WHITE, skip=('bottom', 'l', 'r', 'front', 'back'))
    # walls: outer skin and inner skin, the front one in pieces around the door
    y0 = gy + 0.2; wh = top - 0.2
    def wall_piece(lxa, lxb, lz0, lz1, ya, yb, side):
        cx_, cz_ = (lxa + lxb) / 2, (lz0 + lz1) / 2
        sw, sd = abs(lxb - lxa), abs(lz1 - lz0)
        # outer skin: the half towards the outside; inner skin: the half towards the room
        if side == 'front': o = (cx_, (ya + yb) / 2, lz0 + WALL * 0.25); i_ = (cx_, (ya + yb) / 2, lz0 + WALL * 0.75); so = (sw, yb - ya, WALL / 2); osk, isk = ('back',), ('front',)
        elif side == 'back': o = (cx_, (ya + yb) / 2, lz1 - WALL * 0.25); i_ = (cx_, (ya + yb) / 2, lz1 - WALL * 0.75); so = (sw, yb - ya, WALL / 2); osk, isk = ('front',), ('back',)
        elif side == 'l': o = (lxa + WALL * 0.25, (ya + yb) / 2, cz_); i_ = (lxa + WALL * 0.75, (ya + yb) / 2, cz_); so = (WALL / 2, yb - ya, sd); osk, isk = ('r',), ('l',)
        else: o = (lxb - WALL * 0.25, (ya + yb) / 2, cz_); i_ = (lxb - WALL * 0.75, (ya + yb) / 2, cz_); so = (WALL / 2, yb - ya, sd); osk, isk = ('l',), ('r',)
        box(F, ext, wout, o, so, wc, skip=osk + ('bottom',))
        if yb > fy:   # the inside face, only up to the ceiling
            iy1 = min(yb, fy + ceil); iy0 = max(ya, fy)
            if iy1 > iy0:
                ii = (i_[0], (iy0 + iy1) / 2, i_[2]); box(F, intg, win, ii, (so[0], iy1 - iy0, so[2]), tint('#f0ece0') if win == 'plaster' else WHITE, skip=isk + ('bottom', 'top'))
    L, R = -w / 2, w / 2
    wall_piece(L, R, d - WALL, d, y0, top, 'back')
    wall_piece(L, L + WALL, 0, d, y0, top, 'l'); wall_piece(R - WALL, R, 0, d, y0, top, 'r')
    dl, dr = dlx - dw / 2, dlx + dw / 2
    wall_piece(L + WALL, dl, 0, WALL, y0, top, 'front'); wall_piece(dr, R - WALL, 0, WALL, y0, top, 'front')
    wall_piece(dl, dr, 0, WALL, fy + dh, top, 'front')
    # door frame and an open door leaf
    for sx in (dl - 0.08, dr + 0.08): box(F, ext, 'wood', (sx, fy + dh / 2, -0.02), (0.16, dh, WALL + 0.12), trim)
    box(F, ext, 'wood', (dlx, fy + dh + 0.08, -0.02), (dw + 0.32, 0.16, WALL + 0.12), trim)
    if kind == 'saloon':   # swinging half doors, propped open
        for sgn in (-1, 1): box(F, ext, 'wood', (dlx + sgn * (dw / 2 - 0.05), fy + 1.35 * HS, 0.55 * HS), (0.06, 1.1 * HS, 0.9 * HS), tint('#8a5a34'))
    elif kind == 'stable':
        for sgn in (-1, 1): box(F, ext, 'boards', (dlx + sgn * (dw / 2 + dw / 4 + 0.1), fy + dh / 2, -0.12), (dw / 2, dh, 0.1), tint('#b05a44'))
    else:
        box(F, intg, 'wood', (dl + 0.05, fy + dh / 2 - 0.05, WALL + 0.5), (0.08, dh - 0.1, 1.0 if dw < 2.8 else dw / 2), trim)
    # floor threshold
    box(F, ext, 'wood', (dlx, fy - 0.02, WALL / 2), (dw, 0.08, WALL), tint('#7a5a3a'), skip=('bottom',))
    # ceiling
    box(F, intg, 'boards', (0, fy + ceil + 0.05, d / 2), (iw, 0.1, idp), tint('#d8c8b0'), skip=('top', 'l', 'r', 'front', 'back'))
    # windows (glass both sides, with frames), outside and in
    def window(lx, y, lz, side, ww=1.3, wh_=1.5):
        ww *= 1.4; wh_ *= HS
        if side == 'front': c_o, c_i, so = (lx, y, -0.03), (lx, y, WALL + 0.02), (ww, wh_, 0.04)
        elif side == 'l': c_o, c_i, so = (L - 0.03, y, lz), (L + WALL + 0.02, y, lz), (0.04, wh_, ww)
        elif side == 'r': c_o, c_i, so = (R + 0.03, y, lz), (R - WALL - 0.02, y, lz), (0.04, wh_, ww)
        else: c_o, c_i, so = (lx, y, d + 0.03), (lx, y, d - WALL - 0.02), (ww, wh_, 0.04)
        box(F, ext, 'glass', c_o, so, WHITE, skip=('bottom', 'top', 'l', 'r') if side in ('front', 'back') else ('bottom', 'top', 'front', 'back'))
        if y - wh_ / 2 > fy and y + wh_ / 2 < fy + ceil: box(F, intg, 'glass', c_i, so, tint('#c8c8c8'), skip=('bottom', 'top', 'l', 'r') if side in ('front', 'back') else ('bottom', 'top', 'front', 'back'))
        # sill and head
        if side == 'front': box(F, ext, 'wood', (lx, y - wh_ / 2 - 0.06, -0.08), (ww + 0.3, 0.12, 0.18), trim); box(F, ext, 'wood', (lx, y + wh_ / 2 + 0.06, -0.06), (ww + 0.3, 0.12, 0.14), trim)
    wy = fy + 1.7 * HS
    if kind not in ('stable',):
        for sx in (-1, 1):
            lx = sx * (w * 0.3) if kind != 'house' else (-B['face']) * 0 + (dlx - 2.6 * (1 if dlx > 0 else -1))
            if kind == 'house' and sx > 0: break
            if abs(lx - dlx) > dw / 2 + 1.6: window(lx, wy, 0, 'front', 1.5 if w > 12 else 1.2)
        if h > 8.5:
            for sx in (-1, 0, 1): window(sx * w * 0.3, fy + h * 0.68, 0, 'front', 1.2, 1.6)
    nside = max(1, int((d - 4) / 6.5))
    for i in range(nside):
        lz = d * (i + 1) / (nside + 1)
        if kind in ('church',): window(0, fy + 3.2 * HS, lz, 'l', 1.2, 3.2); window(0, fy + 3.2 * HS, lz, 'r', 1.2, 3.2)
        elif kind not in ('stable', 'shack') or i % 2 == 0: window(0, wy, lz, 'l'); window(0, wy, lz, 'r')
    # ---- roofs ----
    gable = kind in ('house', 'church', 'stable', 'shack')
    if gable:
        pitch = 0.55 if kind != 'shack' else 0.3; rh = (w / 2 + 0.5) * pitch; ov = 0.5
        rm = roof; rc = tint('#c8c0b0') if roof == 'tin' else WHITE
        for sgn in (-1, 1):   # two slopes along the depth (ridge runs front to back)
            a = (sgn * (w / 2 + ov), top - ov * pitch); b_ = (0, top + rh)
            pts = [F.w(a[0], a[1], -ov), F.w(a[0], a[1], d + ov), F.w(b_[0], b_[1], d + ov), F.w(b_[0], b_[1], -ov)]
            if sgn > 0: pts = [pts[1], pts[0], pts[3], pts[2]]
            G.quad(ext, rm, pts, rc)
            # underside
            G.quad(ext, 'boards', list(reversed(pts)), tint('#8a7a68'))
        for lz in (0, d):   # gable ends, in the wall material
            p = [F.w(-w / 2, top, lz), F.w(w / 2, top, lz), F.w(0, top + rh, lz)]
            G.quad(ext, wout, p if lz == d else list(reversed(p)), wc)
        box(F, ext, 'wood', (0, top + rh + 0.06, d / 2), (0.2, 0.12, d + 2 * ov), trim)
    else:
        box(F, ext, roof, (0, top + 0.1, d / 2), (w + 0.4, 0.2, d + 0.4), tint('#a8a49c'))
        # false front with a cornice and a sign board
        ff = (2.6 if kind in ('saloon', 'store', 'hotel', 'bank', 'office') else 1.0) * HS
        box(F, ext, wout, (0, top + ff / 2, -0.05), (w + 0.2, ff, 0.3), wc, skip=('bottom',))
        box(F, ext, 'wood', (0, top + ff + 0.12, -0.1), (w + 0.6, 0.24, 0.5), trim)
        if ff > 2 * HS: box(F, ext, 'wood', (0, top + ff * 0.45, -0.24), (w * 0.62, 1.1 * HS, 0.06), tint('#e8dcc0'))
        if kind == 'bank':
            for sx in (-1, 1): box(F, ext, 'stone', (sx * (w / 2 - 0.35), (gy + top) / 2, -0.25), (0.6, top - gy, 0.5), tint('#d8d0c4'))
    # ---- porch, awning, posts ----
    if kind not in ('shack',):
        pd = 4.0; pw = w + 0.4
        box(F, ext, 'floor', (0, gy + 0.15, -pd / 2), (pw, 0.3, pd), tint('#b09070'), skip=('bottom',))
        aw = roof if roof != 'shingle' else 'shingle'
        ay = min(top, gy + 3.9 * HS)
        pts = [F.w(-pw / 2 - 0.2, ay, 0), F.w(pw / 2 + 0.2, ay, 0), F.w(pw / 2 + 0.2, ay - 0.5, -pd - 0.3), F.w(-pw / 2 - 0.2, ay - 0.5, -pd - 0.3)]
        G.quad(ext, aw, pts, tint('#c8c0b0') if aw == 'tin' else WHITE); G.quad(ext, 'boards', list(reversed(pts)), tint('#8a7a68'))
        for i in range(4):
            px = -pw / 2 + 0.2 + i * (pw - 0.4) / 3
            if abs(px - dlx) < dw / 2 + 0.2: continue
            box(F, ext, 'wood', (px, (gy + ay) / 2, -pd + 0.15), (0.24, ay - gy, 0.24), trim)
        box(F, ext, 'wood', (0, ay - 0.62, -pd + 0.15), (pw, 0.18, 0.2), trim)
        if kind in ('saloon', 'hotel'):   # balcony on the upper floor
            by = gy + 4.4 * HS; box(F, ext, 'floor', (0, by, -1.6), (w - 0.6, 0.2, 3.2), tint('#a08060'))
            box(F, ext, 'wood', (0, by + 1.15, -3.15), (w - 0.6, 0.1, 0.1), trim)
            for i in range(int(w / 0.7)): box(F, ext, 'wood', (-w / 2 + 0.5 + i * 0.7, by + 0.6, -3.15), (0.08, 1.1, 0.08), trim)
    # ---- special shapes ----
    if kind == 'church':
        tw = 3.0 * 1.4; tz = 1.6 * HS; th = top + 4.5 * HS
        box(F, ext, wout, (0, (top + th) / 2, tz), (tw, th - top, tw), wc, skip=('bottom',))   # the bell tower stands on the roof over the doors
        box(F, ext, 'wood', (0, th - 1.8, tz), (tw + 0.1, 2.1, tw + 0.1), tint('#3a3a40'))
        # spire
        for i in range(4):
            a0, a1 = i * math.pi / 2 + math.pi / 4, (i + 1) * math.pi / 2 + math.pi / 4; r = tw * 0.72
            p = [F.w(math.cos(a1) * r, th, tz + math.sin(a1) * r), F.w(math.cos(a0) * r, th, tz + math.sin(a0) * r), F.w(0, th + 5.5 * HS, tz)]
            G.quad(ext, 'shingle', p, tint('#7a7a80'))
        box(F, ext, 'metal', (0, th + 8.9, tz), (0.16, 2.4, 0.16), WHITE); box(F, ext, 'metal', (0, th + 9.3, tz), (1.2, 0.16, 0.16), WHITE)
    if kind == 'stable':
        box(F, ext, 'boards', (0, top + 1.9, -0.08), (2.8, 2.6, 0.12), tint('#7a3a2c')); box(F, ext, 'wood', (0, top + 4.5, -1.6), (0.24, 0.24, 3.6), trim)
    if kind == 'house':
        box(F, ext, 'stone' if mapname == 'basin' else 'brick', (w / 2 - 1.2, (gy + top + 3) / 2, d * 0.7), (0.9, top + 3 - gy, 0.9), WHITE, skip=('bottom',))
    if kind == 'station':
        box(F, ext, 'wood', (0, gy + 4.6 * HS, -0.6), (2.4, 1.35, 0.08), tint('#e8dcc0'))
    # ---- furniture ----
    for it in B['items']: furniture(F, intg, it, B)
    return intg

def furniture(F0, grp, it, B):
    # items carry world x,z and a world ry; place them through a frame centred on the item
    class IF: pass
    t = it['t']; fy = B['floorY']; ry = it.get('ry', 0)
    c = math.cos(ry); s = math.sin(ry)
    class Fr:
        def w(self, lx, y, lz):  # item-local: lx right, lz forward(-) / back(+); model front faces +z world at ry 0
            return (it['x'] + lx * c + lz * s, y, it['z'] - lx * s + lz * c)
    F = Fr()
    W_, D_, H_ = it.get('w', 1), it.get('d', 1), it.get('h', 1)
    wood, dark, metal = tint('#b08a60'), tint('#7a5a3a'), WHITE
    y0 = fy + it.get('y', 0)
    if t in ('bar', 'counter', 'teller', 'ticket'):
        box(F, grp, 'wood', (0, y0 + H_ / 2 if t != 'teller' and t != 'ticket' else y0 + 0.55, 0), (W_, H_ if t not in ('teller', 'ticket') else 1.1, D_), dark)
        box(F, grp, 'wood', (0, (y0 + (H_ if t not in ('teller', 'ticket') else 1.1)) + 0.04, 0), (W_ + 0.15, 0.08, D_ + 0.2), wood)
        if t in ('teller', 'ticket'):   # brass bars above the counter
            n = max(2, int(W_ / 0.25))
            for i in range(n): box(F, grp, 'metal', (-W_ / 2 + (i + 0.5) * W_ / n, y0 + 1.75, 0), (0.04, 1.2, 0.04), tint('#d8b060'))
            box(F, grp, 'wood', (0, y0 + 2.4, 0), (W_, 0.2, D_), dark)
        if t == 'bar':
            box(F, grp, 'metal', (-W_ / 2 - 0.12, y0 + 0.2, 0), (0.06, 0.06, D_), tint('#d8b060'))
    elif t == 'backbar':
        box(F, grp, 'wood', (0, y0 + 0.5, 0), (W_, 1.0, D_), dark)
        for k in range(3): box(F, grp, 'wood', (0, y0 + 1.3 + k * 0.5, 0), (W_ * 0.8, 0.06, D_), wood)
        rng = random.Random(int(it['x'] * 10))
        for k in range(3):
            for j in range(int(D_ / 0.25)):
                if rng.random() < 0.7: cyl(F, grp, 'glass', (0, y0 + 1.33 + k * 0.5, -D_ / 2 + 0.15 + j * 0.25), 0.05, 0.28, tint(rng.choice(['#6a8a50', '#a06030', '#506080', '#b0a060'])), seg=5, r2=0.03)
        box(F, grp, 'glass', (-W_ / 2 - 0.01, y0 + 2.2, 0), (0.02, 0.9, D_ * 0.6), tint('#d0d8e0'))
    elif t == 'table':
        if W_ > 1.2 and abs(W_ - D_) < 0.1: cyl(F, grp, 'wood', (0, y0 + H_ - 0.06, 0), W_ / 2, 0.06, wood, seg=10)
        else: box(F, grp, 'wood', (0, y0 + H_ - 0.03, 0), (W_, 0.06, D_), wood)
        box(F, grp, 'wood', (0, y0 + (H_ - 0.06) / 2, 0), (0.14, H_ - 0.06, 0.14), dark)
        box(F, grp, 'wood', (0, y0 + 0.03, 0), (W_ * 0.5, 0.06, D_ * 0.5), dark)
        if t == 'table' and W_ > 1.2: cyl(F, grp, 'glass', (0.2, y0 + H_, 0.1), 0.05, 0.22, tint('#a06030'), seg=5, r2=0.03)
    elif t == 'chair':
        k = HF
        box(F, grp, 'wood', (0, y0 + 0.45 * k, 0), (0.45 * k, 0.06 * k, 0.45 * k), wood)
        for sx in (-1, 1):
            for sz in (-1, 1): box(F, grp, 'wood', (sx * 0.19 * k, y0 + 0.22 * k, sz * 0.19 * k), (0.05 * k, 0.44 * k, 0.05 * k), dark)
        box(F, grp, 'wood', (0, y0 + 0.75 * k, 0.2 * k), (0.45 * k, 0.55 * k, 0.05 * k), dark)
    elif t == 'piano':
        box(F, grp, 'wood', (0, y0 + 0.8, 0.2), (W_, 1.6, D_ - 0.5), tint('#5a3a28')); box(F, grp, 'wood', (0, y0 + 0.75, -D_ / 2 + 0.3), (W_ * 0.95, 0.1, 0.4), tint('#5a3a28'))
        box(F, grp, 'plaster', (0, y0 + 0.82, -D_ / 2 + 0.25), (W_ * 0.9, 0.04, 0.2), WHITE)
    elif t == 'stairs':
        n = 12
        for i in range(n): box(F, grp, 'wood', (0, y0 + (i + 0.5) * H_ / n / 2 + i * 0 , -D_ / 2 + (i + 0.5) * D_ / n), (W_, (i + 1) * H_ / n, D_ / n), dark if i % 2 else wood)
        box(F, grp, 'wood', (-W_ / 2 - 0.05, y0 + H_ / 2 + 0.5, 0), (0.08, 0.1, D_), dark)
    elif t == 'balcony':
        box(F, grp, 'floor', (0, y0, 0), (W_, 0.25, D_), WHITE)
        box(F, grp, 'wood', (0, y0 + 0.95, -D_ / 2), (W_, 0.1, 0.1), dark)
        for i in range(int(W_ / 0.5)): box(F, grp, 'wood', (-W_ / 2 + 0.25 + i * 0.5, y0 + 0.5, -D_ / 2), (0.05, 0.9, 0.05), wood)
    elif t == 'lamp':
        box(F, grp, 'metal', (0, y0 + 0.5, 0), (0.03, 1.0, 0.03), WHITE)
        cyl(F, grp, 'glow', (0, y0 - 0.2, 0), 0.2, 0.3, tint('#ffd890'), seg=6, r2=0.12)
        cyl(F, grp, 'metal', (0, y0 + 0.1, 0), 0.24, 0.1, WHITE, seg=6, r2=0.05)
    elif t == 'candles':
        for i in range(3): cyl(F, grp, 'plaster', (i * 0.12 - 0.12, y0, 0), 0.03, 0.3 + i * 0.05, WHITE, seg=5); cyl(F, grp, 'glow', (i * 0.12 - 0.12, y0 + 0.3 + i * 0.05, 0), 0.02, 0.06, tint('#ffd070'), seg=4)
    elif t in ('shelf', 'pigeonholes', 'rack', 'cabinet'):
        if t == 'shelf':   # open case: back, ends, top and kick board, so the goods show
            th_ = 0.06
            if W_ >= D_:
                box(F, grp, 'wood', (0, y0 + H_ / 2, D_ / 2 - th_ / 2), (W_, H_, th_), dark, skip=())
                for sx in (-1, 1): box(F, grp, 'wood', (sx * (W_ / 2 - th_ / 2), y0 + H_ / 2, 0), (th_, H_, D_), dark, skip=())
            else:
                bx = (-1 if it.get('lx', 0) > 0 else 1) * (W_ / 2 - th_ / 2)   # back against the nearer side wall
                box(F, grp, 'wood', (bx, y0 + H_ / 2, 0), (th_, H_, D_), dark, skip=())
                for sz in (-1, 1): box(F, grp, 'wood', (0, y0 + H_ / 2, sz * (D_ / 2 - th_ / 2)), (W_, H_, th_), dark, skip=())
            box(F, grp, 'wood', (0, y0 + H_ - 0.04, 0), (W_, 0.08, D_), dark, skip=()); box(F, grp, 'wood', (0, y0 + 0.08, 0), (W_, 0.16, D_), dark, skip=())
        else:
            box(F, grp, 'wood', (0, y0 + H_ / 2, 0), (W_, H_, D_), dark, skip=())
        if t == 'shelf':
            rng = random.Random(int(it['x'] * 7 + it['z']))
            n = 4
            for k in range(1, n):
                yy = y0 + k * H_ / n
                box(F, grp, 'wood', (0, yy, 0), (W_ + 0.04, 0.05, D_ + 0.04), wood)
                # goods on the shelf: tins, jars, bolts of cloth
                along = max(W_, D_); m = int(along / 0.35)
                for j in range(m):
                    if rng.random() < 0.75:
                        off = -along / 2 + (j + 0.5) * along / m; px, pz = (off, 0) if W_ > D_ else (0, off)
                        kind = rng.random()
                        if kind < 0.5: cyl(F, grp, 'metal', (px, yy + 0.03, pz), 0.08, 0.2, tint(rng.choice(['#c0a060', '#a04030', '#5070a0', '#d8d0c0'])), seg=6)
                        elif kind < 0.8: box(F, grp, 'cloth', (px, yy + 0.13, pz), (0.25, 0.22, 0.25), WHITE)
                        else: cyl(F, grp, 'glass', (px, yy + 0.03, pz), 0.07, 0.25, tint('#80a070'), seg=5, r2=0.05)
        if t == 'rack':
            for j in range(4): box(F, grp, 'metal', (0.12, y0 + 1.0, -D_ / 2 + 0.3 + j * 0.5), (0.05, 1.4, 0.05), tint('#3a3a3a'))
        if t == 'pigeonholes':
            for k in range(4):
                for j in range(5): box(F, grp, 'wood', (-0.12, y0 + 1.1 + k * 0.3, -D_ / 2 + 0.25 + j * 0.5), (0.05, 0.22, 0.4), tint('#4a3020'))
    elif t in ('desk', 'maptable'):
        box(F, grp, 'wood', (0, y0 + H_ - 0.04, 0), (W_, 0.08, D_), wood)
        for sx in (-1, 1): box(F, grp, 'wood', (sx * (W_ / 2 - 0.3), y0 + (H_ - 0.08) / 2, 0), (0.5, H_ - 0.08, D_ - 0.1), dark)
        if t == 'maptable': box(F, grp, 'plaster', (0, y0 + H_ + 0.01, 0), (W_ * 0.8, 0.02, D_ * 0.7), tint('#e0d0a8'))
        else: box(F, grp, 'plaster', (0.3, y0 + H_ + 0.01, 0.1), (0.5, 0.02, 0.35), tint('#f0e8d8')); cyl(F, grp, 'glow', (-W_ / 2 + 0.4, y0 + H_, 0), 0.1, 0.3, tint('#ffd890'), seg=6, r2=0.07)
    elif t in ('safe', 'vault', 'stove'):
        box(F, grp, 'metal', (0, y0 + H_ / 2, 0), (W_, H_, D_), tint('#888888') if t != 'stove' else WHITE)
        if t == 'vault': cyl(F, grp, 'metal', (0, y0 + 1.5, -D_ / 2 - 0.05), 0.35, 0.08, tint('#d8b060'), seg=10); box(F, grp, 'metal', (0, y0 + 1.5, -D_ / 2 - 0.02), (2.2, 2.6, 0.04), tint('#a0a0a0'))
        if t == 'safe': box(F, grp, 'metal', (0.2, y0 + H_ * 0.6, -D_ / 2 - 0.02), (0.12, 0.12, 0.04), tint('#d8b060'))
        if t == 'stove': cyl(F, grp, 'metal', (0, y0 + H_, 0.2), 0.1, B['ceil'] - H_ - it.get('y', 0), WHITE, seg=6, cap=False); box(F, grp, 'glow', (0, y0 + 0.4, -D_ / 2 - 0.01), (0.3, 0.2, 0.02), tint('#ff8a40'))
    elif t == 'board':
        box(F, grp, 'wood', (0, y0 + H_ / 2, 0), (W_, H_, D_), dark)
        rng = random.Random(3)
        for j in range(5): box(F, grp, 'plaster', (-W_ / 2 - 0.01, y0 + 0.4 + (j % 2) * 0.6, -D_ / 2 + 0.4 + j * 0.42), (0.01, 0.45, 0.35), tint('#e8dcb8'))
    elif t == 'bars':
        n = max(2, int(W_ / 0.18))
        for i in range(n): box(F, grp, 'metal', (-W_ / 2 + (i + 0.5) * W_ / n, y0 + H_ / 2, 0), (0.05, H_, 0.05), WHITE)
        for yy in (0.1, H_ / 2, H_ - 0.1): box(F, grp, 'metal', (0, y0 + yy, 0), (W_, 0.08, 0.08), WHITE)
    elif t == 'wall':
        box(F, grp, 'boards', (0, y0 + H_ / 2, 0), (W_, H_, D_), WHITE)
    elif t in ('bunk', 'cot', 'bed'):
        box(F, grp, 'wood', (0, y0 + 0.3, 0), (W_, 0.2, D_), dark)
        for sx in (-1, 1):
            for sz in (-1, 1): box(F, grp, 'wood', (sx * (W_ / 2 - 0.06), y0 + 0.15, sz * (D_ / 2 - 0.06)), (0.08, 0.3, 0.08), dark)
        box(F, grp, 'cloth', (0, y0 + 0.47, 0.1), (W_ - 0.1, 0.16, D_ - 0.3), WHITE)
        box(F, grp, 'plaster', (0, y0 + 0.5, D_ / 2 - 0.3) if D_ > W_ else (-W_ / 2 + 0.3, y0 + 0.5, 0), (W_ * 0.6, 0.15, 0.4) if D_ > W_ else (0.4, 0.15, D_ * 0.6), tint('#f0ead8'))
        if t == 'bed': box(F, grp, 'wood', (0, y0 + 0.6, D_ / 2), (W_, 1.2, 0.08), dark)
    elif t == 'pew':
        k = HF
        box(F, grp, 'wood', (0, y0 + 0.45 * k, 0), (W_, 0.08 * k, 0.45 * k), wood); box(F, grp, 'wood', (0, y0 + 0.75 * k, 0.22 * k), (W_, 0.6 * k, 0.06 * k), dark)
        for sx in (-1, 1): box(F, grp, 'wood', (sx * (W_ / 2 - 0.04), y0 + 0.45 * k, 0), (0.08 * k, 0.9 * k, 0.5 * k), dark)
    elif t == 'altar':
        box(F, grp, 'wood', (0, y0 + H_ / 2, 0), (W_, H_, D_), dark); box(F, grp, 'cloth', (0, y0 + H_ + 0.01, 0), (W_ + 0.1, 0.02, D_ + 0.1), WHITE)
        box(F, grp, 'metal', (0, y0 + H_ + 0.5, 0.2), (0.06, 1.0, 0.06), tint('#d8b060')); box(F, grp, 'metal', (0, y0 + H_ + 0.75, 0.2), (0.5, 0.06, 0.06), tint('#d8b060'))
    elif t == 'lectern':
        box(F, grp, 'wood', (0, y0 + 0.55 * HF, 0), (0.3 * HF, 1.1 * HF, 0.3 * HF), dark); box(F, grp, 'wood', (0, y0 + 1.15 * HF, 0), (0.7 * HF, 0.08 * HF, 0.55 * HF), wood)
    elif t == 'stall':
        box(F, grp, 'boards', (0, y0 + H_ / 2, 0), (W_, H_, D_), WHITE)
        box(F, grp, 'wood', (W_ / 2 * (1 if it['x'] < 0 else -1) * 0, y0 + H_ + 0.05, 0), (W_, 0.1, D_ + 0.06), dark)
    elif t == 'hay':
        box(F, grp, 'cloth', (0, y0 + H_ / 2, 0), (W_, H_, D_), tint('#d8b860'))
    elif t == 'trough':
        box(F, grp, 'wood', (0, y0 + H_ / 2, 0), (W_, H_, D_), dark); box(F, grp, 'glass', (0, y0 + H_ - 0.06, 0), (W_ - 0.12, 0.02, D_ - 0.12), tint('#506878'))
    elif t == 'rug':
        box(F, grp, 'cloth', (0, y0 + 0.01, 0), (W_, 0.02, D_), WHITE, skip=('bottom',))
    elif t == 'armchair':
        k = HF
        box(F, grp, 'cloth', (0, y0 + 0.35 * k, 0), (W_, 0.3 * k, D_), tint('#a04030')); box(F, grp, 'cloth', (0, y0 + 0.7 * k, D_ / 2 - 0.1), (W_, 0.7 * k, 0.2 * k), tint('#a04030'))
        for sx in (-1, 1): box(F, grp, 'cloth', (sx * (W_ / 2 - 0.08), y0 + 0.55 * k, 0), (0.16 * k, 0.4 * k, D_), tint('#902a20'))
    elif t == 'clock':
        box(F, grp, 'wood', (0, y0 + H_ / 2, 0), (W_, H_, D_), dark); cyl(F, grp, 'plaster', (0, y0 + H_ - 0.4, -D_ / 2 - 0.01), 0.18, 0.02, WHITE, seg=10)
    elif t == 'bench':
        k = HF
        box(F, grp, 'wood', (0, y0 + 0.45 * k, 0), (W_, 0.08 * k, D_), wood)
        for sx in (-1, 1): box(F, grp, 'wood', (sx * (W_ / 2 - 0.1), y0 + 0.22 * k, 0), (0.08 * k, 0.44 * k, D_ * 0.8), dark) if W_ > D_ else box(F, grp, 'wood', (0, y0 + 0.22 * k, sx * (D_ / 2 - 0.1)), (W_ * 0.8, 0.44 * k, 0.08 * k), dark)
    elif t in ('trunk', 'chest', 'crates'):
        box(F, grp, 'wood', (0, y0 + H_ / 2, 0), (W_, H_, D_), dark if t != 'crates' else wood)
        if t != 'crates': box(F, grp, 'metal', (0, y0 + H_ * 0.6, -D_ / 2 - 0.01), (W_ + 0.02, 0.06, 0.02), tint('#6a6a6a'))
        else: box(F, grp, 'wood', (0.1, y0 + H_ + 0.3, 0.1), (W_ * 0.6, 0.6, D_ * 0.6), dark)
    elif t == 'barrel':
        cyl(F, grp, 'wood', (0, y0, 0), W_ / 2 - 0.05, H_ / 2, dark, seg=8, r2=W_ / 2, cap=False); cyl(F, grp, 'wood', (0, y0 + H_ / 2, 0), W_ / 2, H_ / 2, dark, seg=8, r2=W_ / 2 - 0.05)
        for yy in (0.15, H_ - 0.15): cyl(F, grp, 'metal', (0, y0 + yy - 0.03, 0), W_ / 2 + 0.01, 0.06, tint('#5a5a5a'), seg=8, cap=False)
    elif t == 'sacks':
        for i in range(3): box(F, grp, 'cloth', (i * 0.35 - 0.35, y0 + 0.35, (i % 2) * 0.2), (0.4, 0.7, 0.4), tint('#d8c8a0'))
    elif t == 'spittoon':
        cyl(F, grp, 'metal', (0, y0, 0), 0.15, 0.25, tint('#c8a050'), seg=8, r2=0.1)
    elif t == 'scale':
        box(F, grp, 'metal', (0, y0 + 0.2, 0), (0.06, 0.4, 0.06), tint('#c8a050')); box(F, grp, 'metal', (0, y0 + 0.42, 0), (0.6, 0.04, 0.04), tint('#c8a050'))
        for sx in (-1, 1): cyl(F, grp, 'metal', (sx * 0.28, y0 + 0.2, 0), 0.1, 0.03, tint('#c8a050'), seg=6)
    elif t == 'ore':
        box(F, grp, 'stone', (0, y0 + 0.2, 0), (0.6, 0.4, 0.5), WHITE)

# ---------------- build all ----------------
for mapname in ('zone', 'basin'):
    for k, B in enumerate(SPEC[mapname]): building(B, mapname, k)

# ---------------- ray-traced ambient occlusion for the rooms (0.26) ----------------
# Big floor, wall and ceiling quads are split into a grid about a metre across, then every vertex in a room casts
# hemisphere rays against that room's own geometry: corners, the floor under counters and tables, the wall behind a
# shelf and the ceiling over the bar fall darker. The result is baked into the vertex colours, so it costs nothing to draw.
AO_CELL = float(os.environ.get('AO_CELL', '1.5'))
def subdivide(b, cell):
    V, Cc, Q, Fi = [], [], [], []
    for qi, q in enumerate(b['q']):
        pts = [b['v'][i] for i in q]; c = b['c'][q[0]]
        if len(q) == 4 and not b['fit'][qi]:
            P = np.array(pts, float); e1 = P[1] - P[0]; e2 = P[3] - P[0]
            if np.allclose(P[0] + e1 + e2, P[2], atol=2e-3):
                nu = max(1, int(math.ceil(np.linalg.norm(e1) / cell - 0.15))); nv = max(1, int(math.ceil(np.linalg.norm(e2) / cell - 0.15)))
                if nu * nv > 1:
                    for a_ in range(nu):
                        for b_ in range(nv):
                            cs_ = [(a_, b_), (a_ + 1, b_), (a_ + 1, b_ + 1), (a_, b_ + 1)]
                            i0 = len(V)
                            for (u, v) in cs_: V.append(tuple(P[0] + e1 * u / nu + e2 * v / nv)); Cc.append(c)
                            Q.append((i0, i0 + 1, i0 + 2, i0 + 3)); Fi.append(False)
                    continue
        i0 = len(V); V.extend(pts); Cc.extend([b['c'][i] for i in q]); Q.append(tuple(range(i0, i0 + len(q)))); Fi.append(b['fit'][qi])
    b['v'], b['c'], b['q'], b['fit'] = V, Cc, Q, Fi

def bake_ao():
    import bpy  # loads mathutils
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    rng = random.Random(7); N_RAYS = int(os.environ.get('AO_RAYS', '20')); MAXD = 1.8
    dirs = []
    for i in range(N_RAYS):   # stratified cosine-weighted hemisphere, z up
        u1 = (i + rng.random()) / N_RAYS; u2 = rng.random(); r = math.sqrt(u1); a = 2 * math.pi * u2
        dirs.append((r * math.cos(a), r * math.sin(a), math.sqrt(max(0.0, 1 - u1))))
    rooms = {}
    for (grp, mat), b in G.g.items():
        if '/int/' in grp: rooms.setdefault(grp, []).append((mat, b))
    t0 = time.time(); nv = 0
    for grp, lst in rooms.items():
        for mat, b in lst:
            if mat in ('floor', 'wallpaper', 'plaster', 'boards', 'adobe', 'brick', 'stone', 'siding', 'wood', 'tin'): subdivide(b, AO_CELL)
        verts, polys = [], []
        for mat, b in lst:
            if mat == 'glow': continue
            o = len(verts); verts.extend(Vector(v) for v in b['v']); polys.extend([tuple(o + i for i in q) for q in b['q']])
        bvh = BVHTree.FromPolygons(verts, polys, epsilon=0.0)
        for mat, b in lst:
            aoL = [1.0] * len(b['v'])
            if mat in ('glow', 'glass'): b['ao'] = aoL; continue
            for q in b['q']:
                P = [np.array(b['v'][i]) for i in q]
                n = np.cross(P[1] - P[0], P[2] - P[0]); ln = np.linalg.norm(n)
                if ln < 1e-9: continue
                n = n / ln
                t = np.cross([0, 1.0, 0], n) if abs(n[1]) < 0.9 else np.cross([1.0, 0, 0], n); t /= np.linalg.norm(t); bt = np.cross(n, t)
                W_ = [Vector(tuple(t * d[0] + bt * d[1] + n * d[2])) for d in dirs]
                for i in q:
                    o = Vector(tuple(np.array(b['v'][i]) + n * 0.03)); occ = 0.0
                    for d in W_:
                        hit = bvh.ray_cast(o, d, MAXD)
                        if hit[0] is not None: occ += 1.0 - hit[3] / MAXD
                    aoL[i] = 1.0 - occ / N_RAYS; nv += 1
            b['ao'] = aoL
    print('baked AO for %d room vertices in %.1f s' % (nv, time.time() - t0), flush=True)
if os.environ.get('TOWN_AO', '1') == '1':
    import time
    bake_ao()

# ---------------- pack for the game ----------------
def face_uv(pts, mat, fit):
    P_ = np.array(pts, float)
    n = np.cross(P_[1] - P_[0], P_[2] - P_[0]); nl = np.linalg.norm(n)
    n = n / nl if nl > 1e-9 else np.array([0, 1.0, 0])
    if fit and len(pts) == 4: return n, [(0, 0), (1, 0), (1, 1), (0, 1)]
    if abs(n[1]) > 0.95: t = np.array([1.0, 0, 0]); b = np.array([0, 0, -1.0]) if n[1] > 0 else np.array([0, 0, 1.0])
    else: t = np.cross([0, 1.0, 0], n); t /= np.linalg.norm(t); b = np.cross(n, t)
    s = TILE.get(mat, 2.0)
    return n, [(float(p @ t) / s, float(p @ b) / s) for p in P_]

def vertex_ao(a, y, floor):   # baked room AO, with a touch of the old floor darkening
    return (0.92 + 0.08 * min(1.0, max(0.0, (y - floor) / 1.6))) * (0.42 + 0.58 * a ** 1.2)
def ao(y, floor):  # darker near the floor and the ground
    return 0.72 + 0.28 * min(1.0, max(0.0, (y - floor) / 1.6))

packed = {}; stats = {}
FLOORS = {}
for mapname in ('zone', 'basin'):
    for B in SPEC[mapname]: FLOORS[(mapname, B['id'].split(':')[1])] = B['floorY']
for (grp, mat), b in G.g.items():
    pos, nrm, uv, col, idx = [], [], [], [], []
    parts = grp.split('/'); fl = FLOORS.get((parts[0], parts[2]), 0.4) if parts[1] == 'int' else 0.2
    for qi, q in enumerate(b['q']):
        pts = [b['v'][i] for i in q]; cs = [b['c'][i] for i in q]
        n, uvs = face_uv(pts, mat, b['fit'][qi] or mat == 'glass')
        base = len(pos)
        for j, (p, c_, u) in enumerate(zip(pts, cs, uvs)):
            pos.append(p); nrm.append(n); uv.append(u)
            k = ao(p[1], fl) if mat not in ('glow', 'glass') else 1.0
            if 'ao' in b and mat not in ('glow', 'glass'): k = vertex_ao(b['ao'][q[j]], p[1], fl)
            col.append((c_[0] * k, c_[1] * k, c_[2] * k))
        for j in range(1, len(pts) - 1): idx.extend([base, base + j, base + j + 1])
    pos = np.array(pos, np.float32); nrm = np.array(nrm, np.float32); uv = np.array(uv, np.float32); col = np.array(col, np.float32); idx = np.array(idx, np.uint32)
    mn = pos.min(0); mx = pos.max(0); sc = np.maximum(mx - mn, 1e-6)
    q = np.round((pos - mn) / sc * 65535).astype(np.uint16)
    uo = np.floor(uv.min(0)); ur = np.maximum(uv.max(0) - uo, 1e-6); us = ur / 65535
    uq = np.round((uv - uo) / us).astype(np.uint16)
    nq = np.round(nrm * 127).astype(np.int8)
    cq = np.round(np.clip(col, 0, 1) * 255).astype(np.uint8)
    big = len(pos) > 65535
    iq = idx.astype(np.uint32 if big else np.uint16)
    e = lambda a: base64.b64encode(a.tobytes()).decode()
    packed.setdefault(grp, {})[mat] = {'q': [round(float(v), 5) for v in list(mn) + list(sc)], 'uo': [float(uo[0]), float(uo[1]), float(us[0]), float(us[1])],
        'p': e(q), 'n': e(nq), 'u': e(uq), 'c': e(cq), 'i': e(iq), 'i32': 1 if big else 0}
    stats[grp] = stats.get(grp, 0) + len(idx) // 3
js = '// Sundown Reach walk-in buildings, built in Blender by assets/town-src/build_town.py from shared/town.js. Do not edit.\nwindow.TOWN_MODEL = ' + json.dumps({'mats': MATS, 'g': packed}, separators=(',', ':')) + ';\n'
open(OUTJS, 'w').write(js)
tot = sum(stats.values())
print('wrote', OUTJS, len(js), 'bytes;', 'triangles', tot, ' ext zone', stats.get('zone/ext'), ' ext basin', stats.get('basin/ext'), ' interiors max', max(v for k, v in stats.items() if '/int/' in k))
json.dump({'stats': stats}, open(os.path.join(HERE, 'out', 'town', 'stats.json'), 'w'))

# ---------------- Blender scene (for the .blend and the preview renders) ----------------
if os.environ.get('TOWN_BLEND', '1') == '1':
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    TEXDIR = os.path.join(HERE, 'out', 'town')
    mats = {}
    for m in MATS:
        mt = bpy.data.materials.new('M_' + m); mt.use_nodes = True; nt = mt.node_tree; bs = nt.nodes['Principled BSDF']
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
        mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1.0
        if m in ('glow',):
            nt.links.new(vc.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Emission Color'].default_value = (1.0, 0.75, 0.4, 1); bs.inputs['Emission Strength'].default_value = 6.0
        else:
            tex = nt.nodes.new('ShaderNodeTexImage'); fn = os.path.join(TEXDIR, (m if m != 'plaster' else 'adobe') + '.jpg')
            tex.image = bpy.data.images.load(fn)
            uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = 'UV'; nt.links.new(uvn.outputs['UV'], tex.inputs['Vector'])
            nt.links.new(tex.outputs['Color'], mul.inputs['A']); nt.links.new(vc.outputs['Color'], mul.inputs['B']); nt.links.new(mul.outputs['Result'], bs.inputs['Base Color'])
            bs.inputs['Roughness'].default_value = 0.85 if m != 'glass' else 0.15
            if m == 'metal': bs.inputs['Metallic'].default_value = 0.5
        mats[m] = mt
    for (grp, mat), b in G.g.items():
        verts, faces, uvs, cols = [], [], [], []
        parts = grp.split('/'); fl = FLOORS.get((parts[0], parts[2]), 0.4) if parts[1] == 'int' else 0.2
        for qi, q in enumerate(b['q']):
            pts = [b['v'][i] for i in q]; n, uu = face_uv(pts, mat, b['fit'][qi] or mat == 'glass')
            base = len(verts)
            for p, c_ in zip(pts, [b['c'][i] for i in q]):
                verts.append((p[0], -p[2], p[1]))   # game y-up -> Blender z-up
                k = ao(p[1], fl) if mat not in ('glow', 'glass') else 1.0
                if 'ao' in b and mat not in ('glow', 'glass'): k = vertex_ao(b['ao'][q[len(verts) - 1 - base]], p[1], fl)   # the same baked AO the game draws
                cols.append((c_[0] * k, c_[1] * k, c_[2] * k, 1))
            faces.append(tuple(range(base, base + len(pts)))); uvs.extend(uu)
        me = bpy.data.meshes.new(grp + ':' + mat); me.from_pydata(verts, [], faces)
        ul = me.uv_layers.new(name='UV'); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        li = 0
        for poly in me.polygons:
            for l in poly.loop_indices: ul.data[l].uv = uvs[me.loops[l].vertex_index]; ca.data[l].color = cols[me.loops[l].vertex_index]
        me.materials.append(mats[mat])
        ob = bpy.data.objects.new(grp + ':' + mat, me); bpy.context.scene.collection.objects.link(ob)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'out', 'town', 'town.blend'))
    print('saved town.blend')
