# Software preview of Sundown Reach's ground shader (same maths as the GLSL in js/gfx.js groundMat), ray-marched over
# the game's own terrain mesh data (dumped from the page). No props or buildings: ground only.
import json, sys, numpy as np
from PIL import Image
D = json.load(open('/tmp/terr.json'))
TEX = '/home/user/blend/out/terrain/'
def lin(a): return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
def tex(n): return lin(np.asarray(Image.open(TEX + n + '.jpg').convert('RGB'), np.float32) / 255.0)
import re
_r = open('/home/user/src027/SundownReach/js/terrain-regions.js').read()
SETS = {m: [x.strip().strip("'") for x in v.split(',')] for m, v in re.findall(r"(\w+): \[([^\]]+)\]", _r.split('Object.assign(G.TEXSETS, {')[1])}
N = int(round(len(D[list(D)[0]]['pos']) / 3) ** 0.5); S = 680 / (N - 1)
def grid(m):
    d = D[m]; P = np.array(d['pos'], np.float32).reshape(N, N, 3)
    return P[:, :, 1], np.array(d['splat'], np.float32).reshape(N, N, 4), np.array(d['tint'], np.float32).reshape(N, N), np.array(d['col'], np.float32).reshape(N, N, 3)
def bil(A, x, z):
    fx = np.clip((x + 340) / S, 0, N - 1.001); fz = np.clip((z + 340) / S, 0, N - 1.001)
    i = fx.astype(int); j = fz.astype(int); u = fx - i; v = fz - j
    if A.ndim == 3: u = u[..., None]; v = v[..., None]
    return A[j, i] * (1 - u) * (1 - v) + A[j, i + 1] * u * (1 - v) + A[j + 1, i] * (1 - u) * v + A[j + 1, i + 1] * u * v
def samp(T, u, v):
    h, w = T.shape[:2]; x = (u % 1.0) * w; y = (v % 1.0) * h
    x0 = x.astype(int) % w; y0 = y.astype(int) % h; x1 = (x0 + 1) % w; y1 = (y0 + 1) % h; fx = (x - np.floor(x))[..., None]; fy = (y - np.floor(y))[..., None]
    return T[y0, x0] * (1 - fx) * (1 - fy) + T[y0, x1] * fx * (1 - fy) + T[y1, x0] * (1 - fx) * fy + T[y1, x1] * fx * fy
def aces(c):
    c = c * 1.05 / 0.6
    A = np.array([[0.59719, 0.07600, 0.02840], [0.35458, 0.90834, 0.13383], [0.04823, 0.01566, 0.83777]])
    B = np.array([[1.60475, -0.10208, -0.00327], [-0.53108, 1.10813, -0.07276], [-0.07367, -0.00605, 1.07602]])
    v = c @ A; a = v * (v + 0.0245786) - 0.000090537; b = v * (0.983729 * v + 0.4329510) + 0.238081
    return np.clip((a / b) @ B, 0, 1)
def srgb(c): return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 0), 1 / 2.4) - 0.055)
def hexl(h): return lin(np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], np.float32) / 255)
def render(m, eye, target, out, W=1280, H=720, fov=50, mode='tex'):
    Hh, SP, TI, CO = grid(m); T = [tex(n) for n in SETS[m]]
    eye = np.array(eye, np.float32); tg = np.array(target, np.float32)
    f = tg - eye; f /= np.linalg.norm(f); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    t = np.tan(np.radians(fov) / 2); xs = (np.arange(W) + 0.5) / W * 2 - 1; ys = 1 - (np.arange(H) + 0.5) / H * 2
    X, Y = np.meshgrid(xs * t * W / H, ys * t)
    dirs = f[None, None] + X[..., None] * r + Y[..., None] * u; dirs /= np.linalg.norm(dirs, axis=2, keepdims=True)
    d = dirs.reshape(-1, 3); n = len(d); dist = np.full(n, 0.5, np.float32); hit = np.zeros(n, bool); alive = np.ones(n, bool)
    for k in range(900):
        idx = np.nonzero(alive)[0]
        if not len(idx): break
        p = eye + d[idx] * dist[idx, None]
        below = p[:, 1] < bil(Hh, p[:, 0], p[:, 2])
        hi = idx[below]
        # refine by bisection
        lo_d = dist[hi] - np.maximum(0.15, dist[hi] * 0.006); hi_d = dist[hi].copy()
        for _ in range(8):
            mid = (lo_d + hi_d) / 2; q = eye + d[hi] * mid[:, None]; b = q[:, 1] < bil(Hh, q[:, 0], q[:, 2])
            hi_d = np.where(b, mid, hi_d); lo_d = np.where(b, lo_d, mid)
        dist[hi] = hi_d; hit[hi] = True; alive[hi] = False
        go = idx[~below]; dist[go] += np.maximum(0.15, dist[go] * 0.006)
        far = go[dist[go] > 420]; alive[far] = False
    mixh = lambda a, b, f: hexl(a) * (1 - f) + hexl(b) * f
    hor = mixh(0xe9c9a0, 0xff9a52, 0.5); top = mixh(0x3d7fd0, 0x45508a, 0.5); sunc = mixh(0xffe6c0, 0xff8c40, 0.5)
    if m == 'basin': hor = hor * 0.55 + hexl(0xc0703a) * 0.45; top = top * 0.65 + hexl(0x5a4a5a) * 0.35; sunc = sunc * 0.7 + hexl(0xff9a50) * 0.3
    sky = hor; skyc = top * 0.55 + 0.45
    img = np.tile(sky, (n, 1)).astype(np.float32)
    hi = np.nonzero(hit)[0]; p = eye + d[hi] * dist[hi, None]; x, z = p[:, 0], p[:, 2]
    e = 0.6; nx = bil(Hh, x - e, z) - bil(Hh, x + e, z); nz = bil(Hh, x, z - e) - bil(Hh, x, z + e)
    nor = np.stack([nx, np.full_like(nx, 2 * e), nz], 1); nor /= np.linalg.norm(nor, axis=1, keepdims=True)
    if mode == 'tex':
        uv = np.stack([x, z], 1) / 6.5; uv2 = np.stack([x * 0.8 - z * 0.6, x * 0.6 + z * 0.8], 1) / 41.0
        def gS(Tx, s=1.0):
            a = samp(Tx, uv[:, 0] * s, uv[:, 1] * s); b = samp(Tx, uv2[:, 0], uv2[:, 1]); return a * (1 - 0.32) + a * b * 2.2 * 0.32
        c2, c3, c4 = gS(T[2], 1.1), gS(T[3]), gS(T[4], 0.9)
        ti = bil(TI, x, z); k = np.clip((ti - 0.93) / 0.14, 0, 1); k = (k * k * (3 - 2 * k))[:, None]
        c0 = samp(T[0], uv[:, 0], uv[:, 1]); cb = samp(T[0], uv[:, 1] * 0.73 + 0.37, -uv[:, 0] * 0.73 + 0.37)
        c0 = c0 * (1 - k) + cb * k; c0 = c0 * 0.68 + c0 * samp(T[0], uv2[:, 0], uv2[:, 1]) * 2.2 * 0.32
        w3 = np.abs(nor) ** 4; w3 /= w3.sum(1, keepdims=True)
        y = p[:, 1]
        c1 = samp(T[1], z / 9, y / 9) * w3[:, :1] + samp(T[1], x / 9, z / 9) * w3[:, 1:2] + samp(T[1], x / 9, y / 9) * w3[:, 2:]
        w = np.clip(bil(SP, x, z), 0, 1); w0 = np.maximum(0, 1 - w.sum(1))
        L = np.array([0.3, 0.55, 0.15])
        cs = [c0, c1, c2, c3, c4]; ws = [w0, w[:, 0], w[:, 1], w[:, 2], w[:, 3]]
        a = [wi * (0.6 + c @ L) for c, wi in zip(cs, ws)]; mx = np.max(a, 0) - 0.18
        b = [np.maximum(ai - mx, 0) for ai in a]; bs = np.maximum(sum(b), 1e-4)
        alb = sum(c * bi[:, None] for c, bi in zip(cs, b)) / bs[:, None] * bil(TI, x, z)[:, None]
    elif mode == 'splat':
        w = np.clip(bil(SP, x, z), 0, 1); alb = 0.1 + w[:, :3] * 0.8 + w[:, 3:4] * np.array([0.8, 0.0, 0.8])
    else:
        alb = bil(CO, x, z)
    sd = np.array([-0.508, 0.535, -0.677]); sd /= np.linalg.norm(sd)
    # terrain self-shadow toward the sun
    sh = np.ones(len(hi), np.float32); q = p + nor * 0.3
    for s in np.geomspace(0.8, 120, 36):
        qq = q + sd * s; sh = np.minimum(sh, np.clip((qq[:, 1] - bil(Hh, qq[:, 0], qq[:, 2])) / (0.08 * s) + 1, 0, 1))
    ndl = np.clip(nor @ sd, 0, 1) * sh
    hemi = hexl(0x6a4a2a)[None] * (1 - (0.5 + 0.5 * nor[:, 1:2])) + skyc[None] * (0.5 + 0.5 * nor[:, 1:2])
    col = alb * (sunc[None] * 2.2 * ndl[:, None] + hemi * 0.825)
    fog = np.clip((dist[hi] - 40) / (340 - 40), 0, 1)[:, None]
    img[hi] = col * (1 - fog) + sky * fog
    img = srgb(aces(img.reshape(H, W, 3)))
    Image.fromarray((img * 255 + 0.5).astype(np.uint8)).save(out, quality=90); print('saved', out)
if __name__ == '__main__':
    import ast
    a = sys.argv; render(a[1], ast.literal_eval(a[2]), ast.literal_eval(a[3]), a[4], mode=a[5] if len(a) > 5 else 'tex', W=int(a[6]) if len(a) > 6 else 1280, H=int(a[7]) if len(a) > 7 else 720)
