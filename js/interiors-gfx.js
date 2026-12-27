// TOMBSTONE: AMERICANA - 0.73: the shared interior furnishing kit for the walk-in buildings behind the instance doors:
// Piper's Opera House, the Gilded Hourglass, Fort King George, Belle Noire and the five capital dungeons. (The Brimstone
// Works is already textured by its own builder and is left as it is.) It runs after a map is built: the floors, walls and ceiling take the town's painted textures and
// a colour of their own, ceiling beams and wainscot go in, and each room is furnished for its use with its region's
// flavour. Everything is merged into the meshes already there (a single texel of the wall texture keeps furniture plain
// painted colour), so only the pictures and rugs cost a draw call. Furniture stands against solid walls, clear of
// doorways, spawn points, exits and whatever the map already has there, and stops at the map's triangle budget.
// No collision changes: looks only.
'use strict';
(() => {
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.Builder || !G.Builder.Pen) return;
const T = THREE, D = WWD, W = WWW, Pen = G.Builder.Pen;

// ---------------- the buildings ----------------
// wall/floor/roof: [texture, colour] (wall colour is a function of the room). budget: triangles this may add.
// rooms: what stands in each room, in walking order: [furniture list, wall decor list]. null: open air, left alone.
const HOUSES = {
  piper: { budget: 21200, wall: ['wallpaper', (i) => i <= 3 ? 0xac4046 : i === 4 ? 0xc8a878 : i >= 8 ? 0x6a5a50 : 0xa89070], floor: ['floor', 0x74645a], roof: ['boards', 0x8a7264],
    wain: 0x4a2014, trim: 0xc8a040, hemi: 1.6, style: 'opera', rooms: [
      [['counter', 'bench', 'bench', 'plant', 'plant'], ['poster', 'picture', 'lamp']],
      [['drape', 'drape', 'drape', 'drape', 'drape', 'drape'], ['lamp', 'lamp', 'picture', 'balcony']],
      [['wardrobe', 'trunks', 'trunks', 'piano', 'drape', 'drape'], ['lamp']],
      [['rail', 'rail', 'rail', 'trunks', 'trunks', 'crates', 'crates'], ['lamp', 'poster']],
      [['vanity', 'vanity', 'vanity', 'wardrobe', 'wardrobe', 'trunks'], ['poster', 'lamp', 'picture']],
      [['crates', 'crates', 'barrels', 'barrels', 'rail', 'trunks'], ['lamp', 'poster']],
      [['shelf', 'shelf', 'wardrobe', 'trunks', 'trunks', 'crates'], ['lamp']],
      [['barrels', 'crates', 'trunks'], ['lamp']],
      [['barrels', 'barrels', 'crates', 'crates', 'crates', 'shelf', 'shelf'], ['lamp']],
      [['barrels', 'crates', 'barrels', 'crates'], ['lamp']],
      [['shelf', 'shelf', 'shelf', 'desk', 'stove', 'table', 'barrels'], ['lamp', 'map']],
    ] },
  hourglass: { budget: 25000, wall: ['wallpaper', (i) => i <= 4 || i === 8 ? 0x983444 : i >= 6 ? 0x4a5a58 : 0x8a7458], floor: ['floor', 0x6c5c52], roof: ['boards', 0x765a52],
    wain: 0x2e140c, trim: 0xd8b040, hemi: 1.65, style: 'casino', rooms: [
      [['bench', 'bench', 'plant', 'coats', 'plant'], ['poster', 'picture', 'lamp']],
      [['bar', 'piano', 'table', 'table', 'table', 'table', 'drape', 'drape'], ['lamp', 'picture', 'trophy', 'poster']],
      [['sideboard', 'armchairs', 'armchairs', 'bar', 'plant', 'plant', 'drape', 'drape'], ['picture', 'lamp', 'mirror']],
      [['bench', 'sideboard', 'plant', 'plant'], ['picture', 'lamp']],
      [['bar', 'table', 'table', 'sideboard', 'drape', 'drape', 'drape', 'drape'], ['lamp', 'picture', 'clock']],
      [['barrels'], ['lamp']],
      [['safe', 'safe', 'safe', 'safe', 'desk', 'desk', 'desk', 'shelf', 'shelf', 'shelf', 'bookcase', 'counter'], ['lamp', 'clock', 'map']],
      [['sideboard', 'bench'], ['picture', 'lamp']],
      [['fireplace', 'bookcase', 'bookcase', 'armchairs', 'armchairs', 'armchairs', 'sideboard', 'piano', 'drape', 'drape', 'drape', 'drape'], ['picture', 'trophy', 'lamp', 'mirror']],
    ] },
  kinggeorge: { budget: 18000, wall: ['boards', (i) => i <= 5 ? 0x8a6c48 : i === 7 ? 0x5a3c58 : 0xc0b498], floor: ['floor', 0x827464], roof: ['boards', 0x8a765e],
    wain: 0x3a2818, trim: 0x8a2020, hemi: 1.45, open: [1, 5], style: 'fort', rooms: [
      [['barrels', 'crates'], ['lamp']],
      [['barrels', 'barrels', 'crates', 'crates', 'guns', 'guns'], ['lamp']],
      [['guns', 'guns', 'bunk', 'barrels', 'table'], ['lamp']],
      [['trunks', 'trunks', 'stove', 'table', 'table', 'guns'], ['lamp', 'poster']],
      [['desk', 'bed', 'wardrobe', 'bookcase', 'armchairs', 'safe'], ['map', 'picture', 'lamp', 'clock']],
      null,
      [['powder', 'powder', 'powder', 'crates', 'barrels'], ['lamp']],
      [['bookcase', 'bookcase', 'sideboard', 'sideboard', 'armchairs', 'drape', 'drape', 'drape', 'drape'], ['picture', 'mirror', 'lamp', 'clock']],
      [['shelf', 'shelf', 'stove', 'screen', 'screen', 'table'], ['lamp']],
      [['barrels', 'barrels', 'crates'], ['lamp']],
      [['bookcase', 'bookcase', 'desk', 'desk', 'sideboard', 'table'], ['map', 'lamp', 'picture']],
    ] },
  bellenoire: { budget: 37800, wall: ['wallpaper', (i) => i <= 3 || i === 8 ? 0x55663e : i === 4 ? 0x5a463c : i >= 11 ? 0x6e6260 : i >= 9 ? 0x947a68 : 0x86607c], floor: ['floor', 0x645850], roof: ['boards', 0x6e625c],
    wain: 0x2a1a14, trim: 0xa08040, hemi: 1.6, open: [1, 2, 3, 8], style: 'gothic', rooms: [
      [['barrels', 'barrels', 'crates', 'crates'], ['lamp']],
      null, null, null,
      [['fallen', 'fallen', 'fallen', 'drape', 'drape', 'drape', 'piano', 'fireplace'], ['lamp', 'mirror']],
      [['bookcase', 'bookcase', 'bookcase', 'bookcase', 'bookcase', 'desk', 'desk', 'armchairs'], ['picture', 'lamp', 'clock']],
      [['desk', 'desk', 'safe', 'safe', 'shelf', 'shelf', 'counter', 'barrels'], ['map', 'clock', 'lamp']],
      [['sideboard', 'sideboard', 'bench', 'bench', 'plant', 'plant', 'drape', 'drape'], ['picture', 'picture', 'mirror', 'lamp']],
      null,
      [['trunks', 'trunks', 'crates'], ['lamp', 'picture']],
      [['trunks', 'wardrobe', 'wardrobe', 'armchairs', 'sideboard', 'shelf', 'table', 'drape', 'drape', 'drape', 'drape'], ['mirror', 'picture', 'lamp', 'clock']],
      [['barrels', 'barrels', 'shelf'], ['lamp']],
      [['candles', 'candles', 'candles', 'candles', 'shelf', 'bookcase', 'drape', 'drape', 'drape', 'drape', 'drape', 'drape'], ['lamp', 'trophy']],
    ] },
  // New York: whitewash, gas brass and the asylum's furniture
  octagon: { budget: 22500, wall: ['plaster', () => 0xb8c2b4], floor: ['floor', 0x9a9080], roof: ['plaster', 0x9a988c],
    wain: 0x3e5a50, trim: 0xb89040, hemi: 1.0, style: 'asylum', rooms: [
      [['bench', 'bench', 'desk'], ['clock', 'lamp', 'poster']],
      [['bench'], ['lamp', 'picture']],
      [['cot', 'cot', 'cot', 'cot', 'screen', 'screen', 'stove', 'shelf', 'table'], ['lamp', 'picture', 'clock']],
      [['bench'], ['lamp']],
      [['cot', 'cot', 'cot', 'screen', 'screen', 'shelf', 'shelf', 'stove', 'wardrobe', 'desk'], ['lamp', 'picture', 'clock']],
      [['barrels'], ['lamp']],
      [['cot', 'cot', 'shelf', 'shelf', 'desk', 'safe', 'crates', 'barrels'], ['lamp', 'picture', 'map']],
    ] },
  // New Orleans: ochre stucco, green shutters and wrought iron
  calaboose: { budget: 23000, wall: ['adobe', () => 0xaa9a80], floor: ['stone', 0x8a8274], roof: ['boards', 0x8a7660],
    wain: 0x2e5a4a, trim: 0x2a2a30, hemi: 0.95, style: 'nola', rooms: [
      [['desk', 'bench', 'barrels'], ['shutter', 'lamp', 'poster']],
      [['bench'], ['lamp', 'shutter']],
      [['desk', 'guns', 'bench', 'bench', 'table', 'barrels', 'shelf'], ['iron', 'shutter', 'lamp', 'poster']],
      [['barrels'], ['lamp']],
      [['table', 'bench', 'barrels', 'barrels', 'crates', 'bunk', 'bunk'], ['iron', 'shutter', 'lamp']],
      [['barrels'], ['lamp']],
      [['barrels', 'barrels', 'crates', 'crates', 'trunks', 'powder'], ['iron', 'lamp']],
    ] },
  // Chicago: red brick, brass pipes and the packing house's clerks
  killingfloor: { budget: 16500, wall: ['brick', () => 0x747884], floor: ['brick', 0x54565c], roof: ['boards', 0x74665a],
    wain: 0x3a2a20, trim: 0xc89a40, hemi: 1.0, style: 'brass', rooms: [
      [['counter', 'barrels'], ['pipes', 'lamp', 'clock']],
      [['barrels'], ['pipes', 'lamp']],
      [['block', 'block', 'barrels', 'barrels', 'crates', 'scale', 'desk'], ['pipes', 'lamp', 'poster']],
      [['crates'], ['pipes', 'lamp']],
      [['block', 'block', 'barrels', 'barrels', 'crates', 'crates', 'scale', 'stove'], ['pipes', 'lamp', 'poster']],
      [['barrels'], ['lamp']],
      [['block', 'barrels', 'barrels', 'crates', 'crates', 'desk', 'safe'], ['pipes', 'lamp', 'clock']],
    ] },
  // Minneapolis: limestone, great logs and iron stoves
  amill: { budget: 21000, wall: ['stone', () => 0xb0a488], floor: ['floor', 0xa09078], roof: ['boards', 0x8a6c48],
    wain: 0x6a4a2c, trim: 0x8a6a42, hemi: 1.0, style: 'log', rooms: [
      [['stove', 'bench', 'sacks'], ['logs', 'lamp', 'clock']],
      [['sacks'], ['logs', 'lamp']],
      [['stove', 'sacks', 'sacks', 'sacks', 'barrels', 'crates', 'desk', 'shelf'], ['logs', 'lamp', 'poster', 'trophy']],
      [['sacks'], ['logs', 'lamp']],
      [['stove', 'sacks', 'sacks', 'sacks', 'barrels', 'crates', 'table', 'scale'], ['logs', 'lamp', 'trophy']],
      [['sacks'], ['logs', 'lamp']],
      [['stove', 'sacks', 'sacks', 'sacks', 'sacks', 'barrels', 'crates', 'shelf'], ['logs', 'lamp']],
    ] },
  // Savannah: brick casemate arches, powder and the garrison's quarters
  pulaski: { budget: 20000, wall: ['brick', () => 0x7a7c84], floor: ['brick', 0x5c5c60], roof: ['brick', 0x5c5a5e],
    wain: 0x7a766a, trim: 0x8a867a, hemi: 1.0, style: 'casemate', rooms: [
      [['barrels', 'crates'], ['arch', 'lamp']],
      [['powder'], ['lamp']],
      [['bunk', 'bunk', 'bunk', 'guns', 'guns', 'table', 'stove', 'powder'], ['arch', 'lamp', 'poster']],
      [['powder'], ['lamp']],
      [['desk', 'bed', 'guns', 'powder', 'powder', 'barrels', 'trunks'], ['arch', 'lamp', 'map', 'picture']],
      [['barrels'], ['lamp']],
      [['powder', 'powder', 'barrels', 'barrels', 'crates', 'crates', 'guns'], ['arch', 'lamp']],
    ] },
};
G.HOUSES = HOUSES;
// the same kit furnishes the walk-in rooms of the regions (js/walkins-gfx.js)
G.interiorKit = () => ({ kit, frame, pictures, load, TEXEL, TILE });

// ---------------- painted textures ----------------
const TILE = { wallpaper: 3.2, boards: 4, plaster: 5, adobe: 5, brick: 3.6, stone: 4, floor: 4.5 };
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const TEXEL = [0.5, 0.5], texes = {};
// the texture, its brightness (so a tinted wall keeps its colour) and the value of the one texel plain parts point at
function load(name) {
  if (texes[name]) return texes[name];
  return (texes[name] = new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
      const px = x.getImageData(0, 0, c.width, c.height).data; let sum = 0, n = 0;
      for (let i = 0; i < px.length; i += 4 * 97) { sum += 0.2126 * lin(px[i]) + 0.7152 * lin(px[i + 1]) + 0.0722 * lin(px[i + 2]); n++; }
      const at = (Math.floor((1 - TEXEL[1]) * c.height) * c.width + Math.floor(TEXEL[0] * c.width)) * 4;
      const t = new T.Texture(img); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = G.presetName === 'low' ? 2 : 8; t.needsUpdate = true;
      done({ t, gain: Math.min(8, n / Math.max(sum, 1e-4)), texel: [lin(px[at]), lin(px[at + 1]), lin(px[at + 2])].map(v => Math.max(v, 0.01)) });
    };
    img.onerror = fail;
    img.src = window.TOWN_TEX[name];
  }));
}

// ---------------- where things may stand ----------------
function survey(map, meshes) {
  const rooms = W.ROOMS[map], inR = (x, z, m) => W.inRooms(map, x, z, m || 0);
  // cells already taken by the map's own dressing: low (knee to head high) and high (above a man's head)
  const low = new Set(), high = new Set(), key = (x, z) => Math.floor(x * 2) * 100000 + Math.floor(z * 2);
  const mark = (set, x0, z0, x1, z1) => { for (let x = Math.floor(x0 * 2); x <= Math.floor((x1 - 1e-3) * 2); x++) for (let z = Math.floor(z0 * 2); z <= Math.floor((z1 - 1e-3) * 2); z++) set.add(x * 100000 + z); };
  const taken = (set, x0, z0, x1, z1) => { for (let x = x0 + 0.25; x < x1; x += 0.5) for (let z = z0 + 0.25; z < z1; z += 0.5) if (set.has(key(x, z))) return true; return false; };
  for (const m of meshes) {
    const p = m.geometry.attributes.position.array;
    for (let i = 0; i + 8 < p.length; i += 9) {
      const y0 = Math.min(p[i + 1], p[i + 4], p[i + 7]), y1 = Math.max(p[i + 1], p[i + 4], p[i + 7]);
      if (y1 < 0.25 || y0 > 7) continue;
      const x0 = Math.min(p[i], p[i + 3], p[i + 6]), x1 = Math.max(p[i], p[i + 3], p[i + 6]), z0 = Math.min(p[i + 2], p[i + 5], p[i + 8]), z1 = Math.max(p[i + 2], p[i + 5], p[i + 8]);
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (!inR(cx, cz, 0.2)) continue;   // (the capital dungeons' mouldings stand out 0.15)
      mark(y0 < 3 ? low : high, x0, z0, x1 + 0.01, z1 + 0.01); if (y1 > 3) mark(high, x0, z0, x1 + 0.01, z1 + 0.01);
    }
  }
  const keep = [];   // [x, z, radius] left clear: where creatures start, the way in and out
  for (const s of W.SPAWNS || []) if (s[5] === map) keep.push([s[1], s[2], 2]);
  for (const s of (W.DUN_SPAWNS && W.DUN_SPAWNS[map]) || []) keep.push([s[1], s[2], 2]);
  const d = D.DUNGEONS[map] || {};
  for (const s of d.spawns || []) keep.push([s[1], s[2], 2]);
  for (const p of [d.start, d.exit]) if (p) keep.push([p.x, p.z, 4.5]);
  // solid stretches of each room's four walls; (nx, nz) points into the room
  const runs = rooms.map((q) => {
    const out = [];
    for (const [x0, z0, x1, z1, nx, nz] of [[q[0], q[1], q[2], q[1], 0, 1], [q[0], q[3], q[2], q[3], 0, -1], [q[0], q[1], q[0], q[3], 1, 0], [q[2], q[1], q[2], q[3], -1, 0]]) {
      const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len; let from = null;
      for (let t = 0; t <= len + 0.001; t += 0.5) {
        const s = Math.min(t + 0.25, len - 0.05), solid = t < len - 0.01 && !inR(x0 + ux * s - nx * 0.5, z0 + uz * s - nz * 0.5);
        if (solid && from == null) from = t;
        if (!solid && from != null) { if (t - from >= 1) out.push({ x: x0 + ux * from, z: z0 + uz * from, ux, uz, nx, nz, len: Math.min(t, len) - from }); from = null; }
      }
    }
    return out;
  });
  // the openings: where one room runs into another, furniture stays a stride back
  const doors = [];
  rooms.forEach((a, i) => rooms.slice(i + 1).forEach((b) => { const x0 = Math.max(a[0], b[0]), z0 = Math.max(a[1], b[1]), x1 = Math.min(a[2], b[2]), z1 = Math.min(a[3], b[3]); if (x1 >= x0 && z1 >= z0) doors.push([x0 - 1.2, z0 - 1.2, x1 + 1.2, z1 + 1.2]); }));
  return { rooms, inR, low, high, mark, taken, keep, doors, runs };
}
// a spot on a wall: u along it, v out into the room, y up
// grow what a piece has just added, about its foot on the wall
function grow(lists, from, F, k) {
  lists.forEach((a, j) => { for (let i = from[j]; i < a.length; i += 3) { a[i] = F.ox + (a[i] - F.ox) * k; a[i + 1] *= k; a[i + 2] = F.oz + (a[i + 2] - F.oz) * k; } });
}
const SCALE = 1.25, HUNG = { picture: 1, poster: 1, map: 1, clock: 1, mirror: 1, trophy: 1, lamp: 1 };   // heroic scale, like the town's furniture
function frame(run, t) {
  const ox = run.x + run.ux * t, oz = run.z + run.uz * t, ax = Math.abs(run.ux) > 0.5;
  const P = (u, y, v) => [ox + run.ux * u + run.nx * v, y, oz + run.uz * u + run.nz * v];
  const rect = (u0, u1, v0, v1) => { const a = P(u0, 0, v0), b = P(u1, 0, v1); return [Math.min(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[2], b[2])]; };
  return { ox, oz, ax, run, P, rect };
}

// ---------------- the kit ----------------
const GOODS = [0x8a2a20, 0x2a5a4a, 0xc89a40, 0xd8ccb0, 0x3a4a6a, 0x7a5a30], BOOKS = [0x6a2018, 0x223a2a, 0x2a2a4a, 0x8a6a30, 0x4a2a18];
const WOOD = 0x8a5a30, DARK = 0x4a2c18, BRASS = 0xc89a40, IRON = 0x33333a, FLAME = 0xffd080;
function kit(f, gl, pics, r, H, cfg) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  // boxes, legs and drums in a wall's own frame
  const box = (F, u, y, v, w, h, d, col, pen) => { const p = F.P(u, y, v); (pen || f).slab(p[0], p[1], p[2], F.ax ? w : d, h, F.ax ? d : w, col); };
  const block = (F, u, y, v, w, h, d, col) => { const p = F.P(u, y, v); f.box(p[0], p[1], p[2], F.ax ? w : d, h, F.ax ? d : w, col); };
  const tube = (F, a, b, r0, r1, col, seg, cap) => f.tube(F.P(...a), F.P(...b), r0, r1, col, seg || 6, cap);
  const barrel = (F, u, y, v, rad, h, col) => { const p = F.P(u, y + h / 2, v); f.barrel(p[0], p[1], p[2], rad, h, col || WOOD); };
  const flame = (F, u, y, v, s) => { const p = F.P(u, y, v); gl.lathe(p[0], p[1], p[2], [[0.06 * s, 0], [0.1 * s, 0.12 * s], [0.01, 0.34 * s]], 4, FLAME); };
  const candle = (F, u, y, v) => { tube(F, [u, y, v], [u, y + 0.3, v], 0.06, 0.05, 0xe8dcc0, 4); flame(F, u, y + 0.3, v, 0.8); };
  const oil = (F, u, y, v) => { tube(F, [u, y, v], [u, y + 0.2, v], 0.16, 0.1, BRASS, 6, true); flame(F, u, y + 0.22, v, 1.2); tube(F, [u, y + 0.55, v], [u, y + 0.62, v], 0.12, 0.05, IRON, 5); };
  const bottles = (F, u0, u1, y, v, step) => { for (let u = u0; u <= u1; u += step || 0.32) { const h = 0.28 + r() * 0.2; tube(F, [u, y, v], [u, y + h, v], 0.09, 0.07, pick([0x2a6a3a, 0x8a5a20, 0x6a2018, 0x8ab0b8]), 4); tube(F, [u, y + h, v], [u, y + h + 0.14, v], 0.035, 0.03, 0xd8c890, 3); } };
  const goods = (F, w, y, v) => { for (let u = -w / 2 + 0.35; u < w / 2 - 0.2; u += 0.5 + r() * 0.25) { if (r() < 0.45) { const h = 0.3 + r() * 0.3; box(F, u, y + h / 2, v, 0.36 + r() * 0.12, h, 0.42, pick(GOODS)); } else { const h = 0.3 + r() * 0.2; tube(F, [u, y, v], [u, y + h, v], 0.15, 0.13, pick(GOODS), 6, true); } } };
  const legs = (F, u, v, w, d, h, col) => { for (const s of [-1, 1]) for (const t of [-1, 1]) box(F, u + s * (w / 2 - 0.1), h / 2, v + t * (d / 2 - 0.1), 0.14, h, 0.14, col || DARK); };
  const chair = (F, u, v, fu, fv, col) => {   // (fu, fv): which way the sitter faces
    legs(F, u, v, 0.8, 0.8, 0.6); box(F, u, 0.66, v, 0.86, 0.14, 0.86, col || WOOD);
    const bu = u - fu * 0.38, bv = v - fv * 0.38; box(F, bu, 1.45, bv, fu ? 0.1 : 0.84, 0.5, fu ? 0.84 : 0.1, col || WOOD);
    for (const s of [-0.34, 0.34]) tube(F, [bu + (fu ? 0 : s), 0.7, bv + (fu ? s : 0)], [bu + (fu ? 0 : s), 1.3, bv + (fu ? s : 0)], 0.05, 0.05, DARK, 3);
  };
  const top = (F, u, v, w, d, y, col) => { box(F, u, y, v, w, 0.14, d, col || WOOD); legs(F, u, v, w, d, y - 0.07); };
  const pic = (F, name, y, w, h, v) => pics.wall(F, name, y, w, h, v);
  const frameAt = (F, y, w, h, col) => { block(F, 0, y, 0.09, w + 0.24, h + 0.24, 0.1, col || cfg.trim); };

  // each piece: [width, depth, tall?, build]
  const K = {
    bar: [8, 3.4, 1, (F) => {
      box(F, 0, 1.0, 0.35, 8, 2.0, 0.7, DARK); box(F, 0, 2.06, 0.45, 8.1, 0.12, 0.9, WOOD);
      block(F, 0, 3.3, 0.08, 5.4, 2.0, 0.08, 0x9ab4bc);   // the back-bar mirror in its frame
      for (const s of [-1, 1]) { box(F, s * 2.9, 3.35, 0.2, 0.34, 2.5, 0.34, WOOD); box(F, s * 3.5, 2.9, 0.3, 0.9, 0.08, 0.5, WOOD); bottles(F, s * 3.5 - 0.3, s * 3.5 + 0.3, 2.94, 0.3); }
      box(F, 0, 4.6, 0.25, 6.3, 0.34, 0.5, WOOD); box(F, 0, 4.82, 0.3, 6.6, 0.12, 0.62, cfg.trim);
      bottles(F, -3.6, 3.6, 2.12, 0.5, 0.5);
      box(F, 0, 0.8, 2.6, 7.2, 1.6, 0.8, WOOD); box(F, 0, 1.68, 2.65, 7.6, 0.16, 1.1, DARK);
      for (let u = -2.7; u <= 2.8; u += 1.8) block(F, u, 0.85, 3.02, 1.3, 1.0, 0.06, DARK);
      tube(F, [-3.6, 0.3, 3.2], [3.6, 0.3, 3.2], 0.07, 0.07, BRASS, 5);
      for (const u of [-2, 1.4]) tube(F, [u, 1.76, 2.7], [u, 2.0, 2.7], 0.12, 0.14, 0xb8d0d8, 5);
      oil(F, 3.2, 1.76, 2.6);
    }],
    counter: [4.6, 1.5, 0, (F) => {
      box(F, 0, 0.75, 0.75, 4.4, 1.5, 1.1, WOOD); box(F, 0, 1.57, 0.75, 4.6, 0.14, 1.35, DARK);
      for (let u = -1.4; u <= 1.5; u += 1.4) block(F, u, 0.75, 1.32, 1.0, 0.9, 0.06, DARK);
      for (let u = -2; u <= 2.01; u += 0.5) tube(F, [u, 1.64, 1.2], [u, 2.6, 1.2], 0.03, 0.03, cfg.trim, 3);
      box(F, 0, 2.66, 1.2, 4.4, 0.12, 0.14, cfg.trim);
      block(F, -1.2, 1.82, 0.7, 0.8, 0.36, 0.6, 0x3a2018); oil(F, 1.6, 1.64, 0.55);
    }],
    shelf: [4, 1, 1, (F) => {
      for (const s of [-1.95, 0, 1.95]) box(F, s, 1.9, 0.45, 0.14, 3.8, 0.9, DARK);
      for (let k = 0; k < 4; k++) { const y = 0.25 + k * 1.05; box(F, 0, y, 0.45, 4, 0.1, 0.9, WOOD); if (k < 3) goods(F, 3.8, y + 0.05, 0.5); }
    }],
    bookcase: [4, 0.9, 1, (F) => {
      box(F, 0, 2.2, 0.06, 4, 4.4, 0.1, DARK); for (const s of [-1.95, 1.95]) box(F, s, 2.2, 0.4, 0.16, 4.4, 0.75, DARK);
      for (let k = 0; k < 5; k++) { const y = 0.2 + k * 1.02; box(F, 0, y, 0.42, 3.9, 0.1, 0.72, WOOD);
        if (k < 4) for (let u = -1.85; u < 1.75;) { const w = 0.14 + r() * 0.22, h = 0.55 + r() * 0.3; if (r() < 0.9) block(F, u + w / 2, y + 0.05 + h / 2, 0.45, w * 0.92, h, 0.5, pick(BOOKS)); u += w; } }
      box(F, 0, 4.48, 0.45, 4.25, 0.2, 0.9, cfg.trim);
    }],
    desk: [3.4, 3, 0, (F) => {
      box(F, 0, 1.34, 1.9, 3.2, 0.16, 1.5, DARK); for (const s of [-1.15, 1.15]) box(F, s, 0.64, 1.9, 0.8, 1.26, 1.3, WOOD);
      block(F, -0.3, 1.47, 1.8, 0.9, 0.08, 0.66, 0xe8dcc0); block(F, 0.5, 1.49, 2.1, 0.5, 0.12, 0.36, 0x6a2018); tube(F, [0.2, 1.42, 1.5], [0.2, 1.62, 1.5], 0.08, 0.06, IRON, 5, true);
      oil(F, 1.2, 1.42, 1.6); chair(F, 0, 0.7, 0, 1, 0x6a2a1a);
      block(F, -1.1, 1.66, 2.1, 0.5, 0.44, 0.4, 0x7a5a38);
    }],
    safe: [1.8, 1.5, 0, (F) => {
      box(F, 0, 1.05, 0.7, 1.5, 2.0, 1.2, 0x3a4440); box(F, 0, 2.1, 0.7, 1.62, 0.12, 1.32, IRON);
      block(F, 0, 1.1, 1.32, 1.15, 1.55, 0.08, 0x2a302e); tube(F, [-0.2, 1.3, 1.36], [-0.2, 1.3, 1.46], 0.2, 0.2, BRASS, 8, true);
      for (let a = 0; a < 3; a++) { const c = Math.cos(a * 1.05) * 0.26, s = Math.sin(a * 1.05) * 0.26; tube(F, [0.3 - c, 1.0 - s, 1.42], [0.3 + c, 1.0 + s, 1.42], 0.03, 0.03, BRASS, 3); }
      for (const u of [-0.5, 0.5]) block(F, u, 0.1, 0.7, 0.3, 0.2, 1.1, IRON);
    }],
    stove: [1.8, 1.8, 1, (F) => {
      box(F, 0, 0.05, 0.9, 1.8, 0.1, 1.8, 0x6a6660);
      for (const [u, v] of [[-0.35, 0.55], [0.35, 0.55], [-0.35, 1.25], [0.35, 1.25]]) tube(F, [u, 0.1, v], [u * 0.8, 0.5, v], 0.07, 0.1, IRON, 4);
      const p = F.P(0, 0.45, 0.9); f.lathe(p[0], p[1], p[2], [[0.4, 0], [0.66, 0.4], [0.62, 0.95], [0.38, 1.3], [0.44, 1.4]], 9, IRON);
      tube(F, [0, 1.85, 0.9], [0, H - 0.4, 0.9], 0.16, 0.16, 0x262628, 7); block(F, 0, 0.95, 1.54, 0.42, 0.34, 0.06, 0x1a1210);
      const q = F.P(0, 0.86, 1.57); gl.box(q[0], q[1], q[2], F.ax ? 0.28 : 0.04, 0.12, F.ax ? 0.04 : 0.28, 0xff8030);
      tube(F, [0.3, 1.86, 1.0], [0.3, 2.15, 1.0], 0.14, 0.1, 0x3a5a6a, 6, true);
    }],
    fireplace: [5, 1.6, 1, (F) => {
      for (const s of [-1.7, 1.7]) box(F, s, 1.5, 0.55, 1.0, 3.0, 1.1, 0x9a9088);
      box(F, 0, 2.65, 0.55, 2.4, 0.7, 1.1, 0x9a9088); box(F, 0, 3.1, 0.65, 4.8, 0.2, 1.4, DARK); box(F, 0, 1.2, 0.08, 2.4, 2.3, 0.1, 0x181010); box(F, 0, 0.08, 1.1, 3.6, 0.16, 0.9, 0x6a6660);
      for (const s of [-0.4, 0.2, 0.6]) tube(F, [s - 0.5, 0.3, 0.5], [s + 0.4, 0.42, 0.7], 0.12, 0.12, 0x3a2010, 5, true);
      for (const s of [-0.6, -0.1, 0.4]) flame(F, s, 0.36, 0.6, 2.6);
      for (const u of [-1.6, 1.6]) { tube(F, [u, 3.2, 0.7], [u, 3.6, 0.7], 0.14, 0.08, BRASS); candle(F, u, 3.6, 0.7); }
      frameAt(F, 4.6, 1.9, 1.3); pic(F, 'paint_noon', 4.6, 1.9, 1.3, 0.16);
    }],
    table: [4.6, 4.6, 0, (F) => {
      const p = F.P(0, 0, 2.6); tube(F, [0, 0, 2.6], [0, 1.15, 2.6], 0.2, 0.14, DARK, 6); f.lathe(p[0], 0, p[2], [[0.7, 0], [0.16, 0.16]], 7, DARK);
      f.lathe(p[0], 1.15, p[2], [[1.2, 0], [1.25, 0.14]], 12, WOOD); if (cfg.style === 'opera' || cfg.style === 'casino') f.lathe(p[0], 1.29, p[2], [[1.0, 0], [1.0, 0.02]], 12, 0x1a6a38);
      chair(F, -1.65, 2.6, 1, 0); chair(F, 1.65, 2.6, -1, 0); chair(F, 0, 0.9, 0, 1);
      for (let k = 0; k < 5; k++) block(F, (r() - 0.5) * 1.3, 1.33, 2.6 + (r() - 0.5) * 1.3, 0.2, 0.02, 0.28, 0xf0e8d8);
      bottles(F, -0.3, -0.29, 1.3, 2.4); tube(F, [0.4, 1.3, 2.8], [0.4, 1.52, 2.8], 0.08, 0.1, 0xb8d0d8, 5); oil(F, 0.1, 1.3, 2.9);
    }],
    bench: [4, 1.1, 0, (F) => {
      box(F, 0, 0.62, 0.6, 3.8, 0.16, 0.9, WOOD); box(F, 0, 1.4, 0.14, 3.8, 0.5, 0.12, WOOD); for (const s of [-1.8, 0, 1.8]) { box(F, s, 0.32, 0.6, 0.16, 0.62, 0.8, DARK); box(F, s, 1.0, 0.16, 0.14, 1.2, 0.14, DARK); }
    }],
    piano: [3.6, 2.6, 0, (F) => {
      box(F, 0, 1.25, 0.5, 3.4, 2.5, 0.9, 0x3a1a10); box(F, 0, 2.56, 0.55, 3.6, 0.12, 1.05, DARK); box(F, 0, 1.25, 1.2, 3.2, 0.2, 0.55, 0x2a120a);
      block(F, 0, 1.38, 1.24, 2.9, 0.06, 0.4, 0xece4d0); for (let u = -1.3; u <= 1.35; u += 0.29) block(F, u, 1.43, 1.14, 0.1, 0.05, 0.22, 0x101010);
      for (const s of [-1.55, 1.55]) box(F, s, 0.58, 1.2, 0.2, 1.16, 0.5, DARK);
      block(F, 0, 1.95, 1.0, 1.1, 0.7, 0.06, 0xe8dcc0); candle(F, -1.3, 2.62, 0.6); candle(F, 1.3, 2.62, 0.6); chair(F, 0, 1.9, 0, -1, 0x6a2a1a);
    }],
    sideboard: [3.6, 1.1, 0, (F) => {
      box(F, 0, 0.8, 0.55, 3.4, 1.4, 0.9, 0x5a2c18); box(F, 0, 1.55, 0.55, 3.6, 0.12, 1.05, DARK); for (const s of [-1.55, 1.55]) box(F, s, 0.05, 0.55, 0.2, 0.1, 0.8, cfg.trim);
      for (const u of [-1.1, 0, 1.1]) { block(F, u, 0.8, 1.02, 0.9, 1.0, 0.05, DARK); block(F, u + 0.3, 0.85, 1.07, 0.08, 0.18, 0.05, cfg.trim); }
      for (const u of [-1.35, 1.35]) { tube(F, [u, 1.6, 0.55], [u, 2.1, 0.55], 0.14, 0.05, BRASS); candle(F, u, 2.1, 0.55); }
      bottles(F, -0.5, 0.1, 1.62, 0.5); const p = F.P(0.6, 1.62, 0.55); f.lathe(p[0], p[1], p[2], [[0.12, 0], [0.26, 0.25], [0.1, 0.55], [0.16, 0.65]], 8, 0x3a6a8a);
    }],
    armchairs: [4.6, 2.4, 0, (F) => {
      const col = pick([0x8a1a22, 0x2a5a48, 0x6a3a6a]);
      for (const s of [-1, 1]) { const u = s * 1.6; box(F, u, 0.55, 1.2, 1.2, 0.5, 1.2, col); box(F, u, 1.35, 0.72, 1.3, 1.3, 0.3, col); for (const t of [-0.66, 0.66]) { box(F, u + t, 0.95, 1.2, 0.24, 0.44, 1.3, col); } legs(F, u, 1.2, 1.3, 1.2, 0.3); box(F, u, 2.05, 0.72, 1.4, 0.14, 0.36, cfg.trim); }
      top(F, 0, 1.5, 1.0, 1.0, 1.0); oil(F, 0, 1.07, 1.5); block(F, 0.25, 1.1, 1.8, 0.4, 0.08, 0.3, 0x223a2a);
    }],
    barrels: [3, 1.8, 0, (F) => {
      barrel(F, -0.85, 0, 0.7, 0.58, 1.5); barrel(F, 0.4, 0, 0.65, 0.55, 1.45, 0x7a4c28); if (r() < 0.7) barrel(F, -0.2, 1.5, 0.65, 0.48, 1.1, 0x946034); barrel(F, 1.15, 0, 1.3, 0.36, 0.95);
    }],
    crates: [3.2, 1.9, 0, (F) => {
      const crate = (u, y, v, s) => { box(F, u, y + s / 2, v, s, s, s, 0xa87c48); for (const t of [-1, 1]) { block(F, u + t * s * 0.42, y + s / 2, v + s / 2, s * 0.14, s, 0.05, 0x6a4628); } block(F, u, y + s * 0.92, v + s / 2 + 0.005, s, s * 0.14, 0.04, 0x6a4628); block(F, u, y + s * 0.08, v + s / 2 + 0.005, s, s * 0.14, 0.04, 0x6a4628); };
      crate(-0.8, 0, 0.75, 1.35); crate(0.65, 0, 0.7, 1.15); crate(-0.55, 1.35, 0.7, 0.9);
    }],
    powder: [3, 1.7, 0, (F) => {
      for (const u of [-1, 0, 1]) { barrel(F, u, 0, 0.65, 0.46, 1.1, 0x6a4a30); block(F, u, 0.58, 1.14, 0.3, 0.26, 0.04, 0xb02818); }
      for (const u of [-0.5, 0.5]) barrel(F, u, 1.1, 0.65, 0.4, 0.9, 0x6a4a30);
      for (const [u, v] of [[-0.5, 1.45], [-0.1, 1.45], [-0.3, 1.45]]) { const p = F.P(u, u === -0.3 ? 0.42 : 0.14, v); f.lathe(p[0], p[1] - 0.14, p[2], [[0.08, 0], [0.19, 0.14], [0.08, 0.28]], 6, IRON); }
    }],
    sacks: [3, 2, 0, (F) => {
      for (const [u, y, v, s] of [[-0.85, 0, 0.75, 1], [0.35, 0, 0.7, 1.1], [-0.3, 0.8, 0.7, 0.9], [1.1, 0, 1.35, 0.8]]) { const p = F.P(u, y, v); f.lathe(p[0], p[1], p[2], [[0.45 * s, 0], [0.62 * s, 0.35 * s], [0.45 * s, 0.85 * s], [0.14 * s, 1.0 * s], [0.24 * s, 1.18 * s]], 7, r() < 0.5 ? 0xd8ccac : 0xc0ac84, { jag: 0.1, rot: r() * 6 }); }
    }],
    trunks: [3.2, 1.5, 0, (F) => {
      const trunk = (u, y, v, w, h, col) => { box(F, u, y + h / 2, v, w, h, 0.9, col); box(F, u, y + h + 0.1, v, w * 1.02, 0.2, 0.95, DARK); for (const s of [-0.3, 0.3]) block(F, u + s * w, y + h / 2 + 0.05, v + 0.47, 0.12, h + 0.14, 0.05, BRASS); block(F, u, y + h - 0.1, v + 0.48, 0.18, 0.22, 0.06, BRASS); };
      trunk(-0.6, 0, 0.65, 1.7, 0.85, pick([0x6a2a1a, 0x2a4a3a, 0x3a2a4a])); trunk(1.05, 0, 0.7, 1.1, 0.65, 0x7a5030); trunk(-0.6, 1.05, 0.65, 1.2, 0.55, 0x8a6a40);
    }],
    wardrobe: [2.8, 1.2, 1, (F) => {
      box(F, 0, 2.1, 0.55, 2.6, 4.0, 1.0, 0x6a3a20); box(F, 0, 4.2, 0.6, 2.85, 0.22, 1.15, cfg.trim); box(F, 0, 0.1, 0.55, 2.7, 0.2, 1.05, DARK);
      for (const s of [-0.62, 0.62]) { block(F, s, 2.15, 1.07, 1.05, 3.3, 0.05, DARK); block(F, s, 2.15, 1.11, 0.8, 3.0, 0.04, 0x7a4828); block(F, s * 0.18, 2.1, 1.16, 0.08, 0.26, 0.06, BRASS); }
    }],
    vanity: [3, 2.2, 1, (F) => {
      top(F, 0, 0.6, 2.6, 0.9, 1.3); block(F, 0, 2.55, 0.1, 1.7, 2.2, 0.1, cfg.trim); block(F, 0, 2.55, 0.17, 1.45, 1.95, 0.06, 0xa8c0c8);
      for (const s of [-0.98, 0.98]) for (const y of [1.9, 2.55, 3.2]) { const p = F.P(s, y, 0.2); gl.box(p[0], p[1], p[2], 0.14, 0.14, 0.14, FLAME); }
      bottles(F, -1.0, -0.4, 1.37, 0.6, 0.3); tube(F, [0.7, 1.37, 0.6], [0.7, 1.52, 0.6], 0.2, 0.14, 0xd86a70, 7, true); chair(F, 0, 1.6, 0, -1, 0x8a1a3a);
    }],
    rail: [3.8, 1.3, 0, (F) => {   // the costume rail
      for (const s of [-1.75, 1.75]) { tube(F, [s, 0, 0.65], [s, 2.9, 0.65], 0.07, 0.07, IRON, 4); box(F, s, 0.06, 0.65, 0.12, 0.12, 1.0, IRON); }
      tube(F, [-1.8, 2.9, 0.65], [1.8, 2.9, 0.65], 0.06, 0.06, BRASS, 4);
      for (let u = -1.45; u < 1.5; u += 0.42) { const col = pick([0x9a1a2a, 0x2a4a7a, 0xc89a40, 0x2a6a4a, 0x6a3a7a, 0xd8d0c0, 0x1a1a20]), y = 0.7 + r() * 0.5; tube(F, [u, y, 0.65], [u, 2.55, 0.65], 0.42, 0.2, col, 4); tube(F, [u, 2.55, 0.65], [u, 2.9, 0.65], 0.04, 0.03, IRON, 3); }
    }],
    plant: [1.4, 1.4, 0, (F) => {
      const p = F.P(0, 0, 0.7); f.lathe(p[0], 0, p[2], [[0.34, 0], [0.56, 0.7], [0.62, 0.82]], 8, cfg.trim);
      for (let k = 0; k < 9; k++) { const a = k * 2.4, l = 0.55 + r() * 0.3, y = 1.9 + r() * 0.9; tube(F, [0, 0.8, 0.7], [Math.cos(a) * l * 0.5, y, 0.7 + Math.sin(a) * l * 0.5], 0.04, 0.03, 0x3a5a24, 3); tube(F, [Math.cos(a) * l * 0.5, y, 0.7 + Math.sin(a) * l * 0.5], [Math.cos(a) * l, y - 0.35, 0.7 + Math.sin(a) * l], 0.16, 0.01, k % 2 ? 0x4a7a30 : 0x3a6a2a, 4); }
    }],
    coats: [2, 1.2, 0, (F) => {
      tube(F, [0, 0, 0.6], [0, 3.1, 0.6], 0.09, 0.07, DARK, 5); box(F, 0, 0.08, 0.6, 1.0, 0.16, 1.0, DARK);
      for (const s of [-1, 1]) { tube(F, [0, 2.8, 0.6], [s * 0.5, 3.05, 0.6], 0.04, 0.03, BRASS, 3); tube(F, [s * 0.46, 1.2, 0.6], [s * 0.46, 2.85, 0.6], 0.34, 0.14, s < 0 ? 0x5a4a38 : 0x2a2a30, 5); const p = F.P(s * 0.48, 3.0, 0.6); f.lathe(p[0], p[1], p[2], [[0.3, 0], [0.16, 0.04], [0.13, 0.26]], 7, 0x3a2a1c); }
    }],
    drape: [2.6, 0.6, 1, (F) => {   // velvet, hanging in folds from a brass pole
      const col = cfg.style === 'gothic' ? pick([0x4a1a3a, 0x3a1014]) : cfg.style === 'fort' ? 0x3a1a44 : 0x8a1020, hi = Math.min(H - 1.1, 6.4);
      for (let k = 0; k < 6; k++) { const u = -1 + k * 0.4; tube(F, [u, 0.25 + (cfg.style === 'gothic' ? r() * 0.8 : 0), 0.22 + (k % 2) * 0.12], [u * 0.9, hi, 0.22 + (k % 2) * 0.08], 0.26, 0.17, col, 5); }
      tube(F, [-1.4, hi + 0.12, 0.3], [1.4, hi + 0.12, 0.3], 0.07, 0.07, BRASS, 4); for (const s of [-1.45, 1.45]) block(F, s, hi + 0.12, 0.3, 0.18, 0.18, 0.18, BRASS);
      block(F, -0.55, 2.0, 0.55, 1.1, 0.16, 0.08, cfg.trim); block(F, 0.55, 2.0, 0.55, 1.1, 0.16, 0.08, cfg.trim);
    }],
    bed: [2.6, 4, 0, (F) => {
      box(F, 0, 0.55, 2.0, 2.3, 0.4, 3.6, DARK); box(F, 0, 0.95, 2.0, 2.15, 0.42, 3.45, 0xe0d8c4); box(F, 0, 1.2, 2.55, 2.22, 0.12, 2.3, pick([0x8a2a2a, 0x2a4a6a, 0x4a6a3a])); box(F, 0, 1.28, 0.75, 1.5, 0.26, 0.7, 0xf0ece0);
      for (const [v, h] of [[0.14, 2.3], [3.85, 1.5]]) { box(F, 0, h - 0.2, v, 2.2, 0.3, 0.12, WOOD); for (const s of [-1.12, 1.12]) box(F, s, h / 2, v, 0.18, h, 0.18, DARK); }
    }],
    cot: [2.2, 3.8, 0, (F) => {
      box(F, 0, 0.6, 1.95, 1.7, 0.14, 3.4, IRON); box(F, 0, 0.8, 1.95, 1.6, 0.26, 3.3, 0xc8c0a4); box(F, 0, 0.98, 2.4, 1.66, 0.1, 2.0, 0x7a7468); box(F, 0, 1.03, 0.65, 1.1, 0.2, 0.6, 0xe8e4d4);
      for (const [v, h] of [[0.2, 1.7], [3.7, 1.25]]) { for (const s of [-0.85, 0, 0.85]) tube(F, [s, 0, v], [s, h, v], 0.06, 0.06, IRON, 4); tube(F, [-0.85, h, v], [0.85, h, v], 0.06, 0.06, IRON, 4); }
    }],
    bunk: [2.4, 4, 1, (F) => {
      for (const y of [0.6, 2.4]) { box(F, 0, y, 2.0, 2.0, 0.18, 3.6, WOOD); box(F, 0, y + 0.24, 2.0, 1.85, 0.3, 3.4, 0xb8ac88); box(F, 0, y + 0.42, 2.5, 1.9, 0.1, 2.0, 0x5a4a5a); box(F, 0, y + 0.48, 0.6, 1.2, 0.2, 0.55, 0xd8d0b8); }
      for (const s of [-1.02, 1.02]) for (const v of [0.22, 3.78]) box(F, s, 1.6, v, 0.18, 3.2, 0.18, DARK);
      for (const u of [-0.9, -0.55]) box(F, u, 1.5, 3.9, 0.08, 2.6, 0.06, DARK); for (let y = 0.6; y < 2.6; y += 0.5) box(F, -0.72, y, 3.9, 0.4, 0.07, 0.06, WOOD);
    }],
    screen: [3.2, 2.2, 0, (F) => {
      for (let k = 0; k < 3; k++) { const u = -1 + k, v = 1.4 + (k % 2) * 0.5; box(F, u, 1.6, v, 0.96, 2.4, 0.08, 0xd8d0b8); for (const s of [-0.5, 0.5]) tube(F, [u + s, 0, v], [u + s, 2.95, v], 0.05, 0.05, DARK, 4); box(F, u, 2.85, v, 1.0, 0.1, 0.12, DARK); }
    }],
    guns: [3.4, 0.8, 1, (F) => {
      box(F, 0, 0.5, 0.4, 3.2, 0.2, 0.7, DARK); box(F, 0, 2.3, 0.2, 3.2, 0.2, 0.4, DARK); box(F, 0, 1.5, 0.08, 3.3, 2.4, 0.08, 0x5a3a22);
      for (let u = -1.3; u <= 1.35; u += 0.44) { tube(F, [u, 0.6, 0.45], [u, 1.45, 0.35], 0.11, 0.07, WOOD, 4); tube(F, [u, 1.45, 0.35], [u, 2.9, 0.22], 0.04, 0.035, IRON, 4); }
    }],
    candles: [2.4, 1.2, 0, (F) => {
      top(F, 0, 0.6, 2.2, 0.9, 1.2, 0x2a1a14); box(F, 0, 1.3, 0.6, 2.3, 0.06, 0.95, 0x6a1018);
      for (let k = 0; k < 7; k++) { const u = -0.95 + k * 0.32, h = 0.2 + r() * 0.5; tube(F, [u, 1.33, 0.45], [u, 1.33 + h, 0.45], 0.07, 0.06, k % 3 ? 0x1a1418 : 0xd8c8a8, 4); flame(F, u, 1.33 + h, 0.45, 0.8); }
      const p = F.P(0.2, 1.33, 0.8); f.skull(p[0], p[1] + 0.2, p[2], 0.45, Math.atan2(F.run.nx, F.run.nz));
    }],
    block: [2.4, 2.4, 0, (F) => {
      const p = F.P(0, 0, 1.2); for (const [u, v] of [[-0.5, 0.8], [0.5, 0.8], [-0.5, 1.6], [0.5, 1.6]]) tube(F, [u, 0, v], [u * 0.8, 0.5, v], 0.1, 0.14, DARK, 4);
      f.lathe(p[0], 0.45, p[2], [[0.8, 0], [0.84, 0.85]], 9, 0x9a6a42); f.lathe(p[0], 1.3, p[2], [[0.72, 0], [0.7, 0.03]], 9, 0x7a3a28);
      tube(F, [0.2, 1.34, 1.2], [0.75, 2.0, 1.4], 0.05, 0.04, WOOD, 4); block(F, 0.16, 1.45, 1.18, 0.5, 0.3, 0.08, 0x9a9aa2);
    }],
    scale: [2.4, 1.8, 0, (F) => {
      box(F, 0, 0.25, 0.9, 1.9, 0.14, 1.4, IRON); tube(F, [0, 0.3, 0.35], [0, 2.9, 0.35], 0.09, 0.07, IRON, 5); tube(F, [-0.9, 2.8, 0.45], [0.9, 2.8, 0.45], 0.05, 0.05, BRASS, 4);
      tube(F, [0, 2.3, 0.4], [0, 2.3, 0.52], 0.36, 0.36, BRASS, 10, true); block(F, 0.35, 2.86, 0.45, 0.14, 0.24, 0.14, IRON);
      for (const u of [-0.3, 0.3]) box(F, u, 0.62, 1.0, 0.55, 0.6, 0.7, 0xa87c48);
    }],
    fallen: [4.4, 3, 0, (F) => {
      tube(F, [-2, 0.15, 0.6], [1.7, 1.5, 0.3], 0.22, 0.18, 0x1e1612, 5, true); tube(F, [-0.5, 0.12, 2.4], [1.9, 0.2, 1.0], 0.16, 0.14, 0x2a1c14, 5, true);
      top(F, -1.1, 1.6, 1.4, 1.0, 0.8, 0x3a2418); box(F, 1.0, 0.4, 2.2, 0.8, 0.12, 0.8, 0x4a2c18); box(F, 1.0, 0.85, 2.58, 0.8, 0.8, 0.1, 0x4a2c18);
      for (let k = 0; k < 8; k++) block(F, (r() - 0.5) * 4, 0.05, 0.4 + r() * 2.4, 0.3 + r() * 0.4, 0.08, 0.2 + r() * 0.3, pick([0x1e1612, 0x5a4a3a, 0x8a7a68]));
    }],
  };
  // things on the wall, above the furniture: [width, height it reaches from, to, build]
  const V = {
    picture: [3, 2.6, 4.8, (F) => { const n = pick(['paint_land', 'paint_noon', 'paint_land']); frameAt(F, 3.7, 2.1, 1.45); pic(F, n, 3.7, 2.1, 1.45, 0.16); }],
    poster: [2, 2.3, 4.3, (F) => { const n = pick(['wanted', 'widow', 'noon']); pic(F, n, 3.3, 1.35, 1.8, 0.09); }],
    map: [3.4, 2.4, 4.8, (F) => { frameAt(F, 3.6, 2.5, 2.0, DARK); pic(F, 'map', 3.6, 2.5, 2.0, 0.16); }],
    clock: [1.6, 3, 4.6, (F) => { box(F, 0, 3.75, 0.1, 1.2, 1.5, 0.2, DARK); pic(F, 'clock', 3.9, 1.05, 1.05, 0.22); block(F, 0, 3.12, 0.22, 0.1, 0.5, 0.05, BRASS); }],
    mirror: [2.4, 2, 5.2, (F) => { frameAt(F, 3.6, 1.5, 2.6); block(F, 0, 3.6, 0.15, 1.5, 2.6, 0.04, 0xa8c4cc); block(F, -0.3, 4.1, 0.18, 0.14, 1.0, 0.02, 0xe0f0f4); }],
    trophy: [2.6, 3.4, 5, (F) => { box(F, 0, 4.1, 0.08, 1.2, 1.2, 0.14, DARK); const p = F.P(0, 4.2, 0.3); f.skull(p[0], p[1], p[2], 1.1, Math.atan2(F.run.nx, F.run.nz)); }],
    lamp: [1.4, 3, 4.4, (F) => { box(F, 0, 3.4, 0.07, 0.4, 0.8, 0.12, cfg.trim); tube(F, [0, 3.2, 0.1], [0, 3.45, 0.6], 0.05, 0.05, cfg.trim, 4); tube(F, [0, 3.45, 0.6], [0, 3.62, 0.6], 0.2, 0.12, BRASS, 6, true); flame(F, 0, 3.64, 0.6, 1.5); const p = F.P(0, 4.05, 0.6); f.lathe(p[0], p[1], p[2], [[0.22, 0], [0.08, 0.16]], 6, IRON, { open: true }); }],
    shutter: [3.6, 1.8, 5.2, (F) => {   // French shutters in green, a barred window between them
      block(F, 0, 3.5, 0.05, 1.7, 2.6, 0.06, 0x141c28); for (const u of [-0.5, 0, 0.5]) tube(F, [u, 2.2, 0.14], [u, 4.8, 0.14], 0.035, 0.035, IRON, 3);
      for (const s of [-1.3, 1.3]) { block(F, s, 3.5, 0.1, 0.85, 2.7, 0.12, 0x3a6a54); for (let y = 2.5; y < 4.6; y += 0.42) block(F, s, y, 0.18, 0.66, 0.14, 0.05, 0x2a5240); }
      box(F, 0, 2.1, 0.18, 2.0, 0.18, 0.36, 0x8a8274); box(F, 0, 4.92, 0.14, 2.0, 0.2, 0.26, 0x8a8274);
    }],
    iron: [4, 5.4, 7.6, (F) => {   // a wrought-iron gallery along the wall
      box(F, 0, 5.55, 0.55, 4, 0.18, 1.1, 0x5a4a3a); box(F, 0, 6.85, 1.05, 4, 0.09, 0.09, IRON); box(F, 0, 5.9, 1.05, 4, 0.06, 0.06, IRON);
      for (let u = -1.9; u <= 1.95; u += 0.38) tube(F, [u, 5.64, 1.05], [u, 6.85, 1.05], 0.03, 0.03, IRON, 3);
      for (let u = -1.5; u <= 1.55; u += 0.75) { const p = F.P(u, 6.35, 1.08); f.add(new T.TorusGeometry(0.2, 0.035, 3, 8), new T.Matrix4().makeRotationY(F.ax ? 0 : Math.PI / 2).setPosition(p[0], p[1], p[2]), IRON); }
      for (const s of [-1.85, 1.85]) { tube(F, [s, 4.5, 0.05], [s, 5.5, 0.95], 0.05, 0.05, IRON, 3); tube(F, [s, 4.5, 0.05], [s, 5.5, 0.05], 0.05, 0.05, IRON, 3); }
    }],
    balcony: [7, 4.6, 7.4, (F) => {   // the gilt boxes of the house
      box(F, 0, 4.9, 0.8, 6.4, 0.25, 1.6, cfg.trim); box(F, 0, 5.5, 1.55, 6.4, 1.0, 0.14, 0x8a1020); box(F, 0, 6.08, 1.55, 6.6, 0.14, 0.24, cfg.trim);
      for (let u = -2.4; u <= 2.5; u += 1.2) block(F, u, 5.5, 1.66, 0.5, 0.6, 0.06, cfg.trim);
      for (const s of [-3.2, 3.2]) { tube(F, [s, 4.9, 1.55], [s, Math.min(H - 0.4, 8.6), 1.55], 0.12, 0.12, cfg.trim, 6); tube(F, [s * 0.9, 7.5, 1.4], [s * 0.6, 6.1, 1.3], 0.5, 0.2, 0x7a0c1c, 5); }
      box(F, 0, 7.7, 1.3, 6.6, 0.4, 0.3, 0x8a1020);
    }],
    pipes: [6, 5.6, 7.4, (F) => {
      tube(F, [-3, 6.0, 0.35], [3, 6.0, 0.35], 0.18, 0.18, BRASS, 6); tube(F, [-3, 6.6, 0.3], [3, 6.6, 0.3], 0.12, 0.12, 0x8a4a30, 6);
      for (const u of [-2.4, 0, 2.4]) tube(F, [u - 0.1, 6.0, 0.35], [u + 0.1, 6.0, 0.35], 0.27, 0.27, IRON, 6, true);
      tube(F, [1.2, 6.0, 0.35], [1.2, 4.2, 0.35], 0.09, 0.09, BRASS, 5); const p = F.P(1.2, 4.6, 0.55); f.wheel(p[0], p[1], p[2], 0.3, 0xa02818, F.ax ? 0 : Math.PI / 2, 3, 0xa02818);
      tube(F, [-1.4, 5.1, 0.2], [-1.4, 5.1, 0.34], 0.34, 0.34, BRASS, 10, true); tube(F, [-1.4, 5.3, 0.3], [-1.4, 6.0, 0.35], 0.06, 0.06, BRASS, 4);
    }],
    logs: [3.2, 0, 9, (F) => {   // great log posts and their braces
      const p = F.P(0, 0, 0.42); f.lathe(p[0], 0, p[2], [[0.46, 0], [0.4, H - 0.5]], 7, 0x8a5c34, { open: true });
      f.lathe(p[0], 0, p[2], [[0.58, 0], [0.5, 0.4]], 7, 0x8a8274);
      for (const s of [-1, 1]) tube(F, [0, H - 2.6, 0.42], [s * 1.8, H - 0.65, 0.42], 0.2, 0.2, 0x7a5030, 5);
      box(F, 0, H - 0.55, 0.42, 3.8, 0.5, 0.6, 0x6a4428);
    }],
    arch: [7, 4.2, 8.4, (F) => {   // a casemate's brick arch standing out of the wall
      const R = 3.1, y = 4.4;
      for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI, c = Math.cos(a) * R, s = Math.sin(a) * R; const p = F.P(c, y + s, 0.25);
        f.box(p[0], p[1], p[2], F.ax ? 0.6 : 0.5, 0.95, F.ax ? 0.5 : 0.6, i === 5 ? 0xa8a498 : i % 2 ? 0xa04a30 : 0x8a3a28, 0, F.ax ? 0 : (a - Math.PI / 2) * F.run.uz, F.ax ? (a - Math.PI / 2) * F.run.ux : 0); }
      for (const s of [-R, R]) { box(F, s, y / 2, 0.22, 0.7, y, 0.44, 0x8a3a28); box(F, s, y, 0.3, 0.95, 0.3, 0.6, 0x9a968a); }
    }],
  };
  return { K, V, box, tube };
}

// pictures and rugs: quads cut from the town's atlas of signs
const ATLAS = { wanted: [0.0015, 0.0015, 0.0894, 0.1235], widow: [0.0952, 0.0015, 0.1831, 0.1235], noon: [0.189, 0.0015, 0.2769, 0.1235], map: [0.2827, 0.0034, 0.3774, 0.0747],
  clock: [0.5327, 0.0483, 0.6079, 0.1235], paint_land: [0.6187, 0.0327, 0.7407, 0.1235], paint_noon: [0.7437, 0.0327, 0.8657, 0.1235], rug: [0.8726, 0.0327, 0.9946, 0.1235] };
function pictures() {
  const pos = [], nor = [], uv = [];
  const quad = (c, n, a) => { for (const [k, u, v] of [[0, 0, 1], [1, 2, 1], [2, 2, 3], [0, 0, 1], [2, 2, 3], [3, 0, 3]]) { pos.push(...c[k]); nor.push(...n); uv.push(a[u], a[v]); } };
  return {
    pos,
    wall(F, name, y, w, h, v) {   // corners run left to right as seen from the room
      const s = (F.run.ux * F.run.nz - F.run.uz * F.run.nx) > 0 ? 1 : -1, n = [F.run.nx, 0, F.run.nz];
      quad([F.P(-s * w / 2, y - h / 2, v), F.P(s * w / 2, y - h / 2, v), F.P(s * w / 2, y + h / 2, v), F.P(-s * w / 2, y + h / 2, v)], n, ATLAS[name]);
    },
    rug(x, z, w, d) { quad([[x - w / 2, 0.03, z + d / 2], [x + w / 2, 0.03, z + d / 2], [x + w / 2, 0.03, z - d / 2], [x - w / 2, 0.03, z - d / 2]], [0, 1, 0], ATLAS.rug); },
    mesh(tex) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeBoundingSphere();
      const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.12 })); m.name = 'interior:pictures'; m.receiveShadow = true; return m;
    },
  };
}

// ---------------- dressing a map ----------------
function furnish(map, cfg, parts) {
  const f = new Pen(), gl = new Pen(), pics = pictures(), r = D.rng(map.length * 131 + 7);
  const S = survey(map, parts.solid);
  const heights = parts.heights, used = () => (f.pos.length + gl.pos.length + pics.pos.length) / 9, left = () => cfg.budget - used();
  const placed = {}, boxes = [], later = [[], []];
  // the shell of every room first, then every room's furniture, then what hangs on the walls: no room goes without
  cfg.rooms.forEach((room, qi) => {
    if (!room) return;
    const q = S.rooms[qi], H = heights(qi), KT = kit(f, gl, pics, r, H, cfg);
    const w = q[2] - q[0], d = q[3] - q[1], runs = S.runs[qi], open = (cfg.open || []).includes(qi);
    // beams across the ceiling, corbelled into the walls
    const gap = Math.max(7, Math.max(w, d) / 9), alongX = w <= d, beamCol = cfg.style === 'asylum' || cfg.style === 'casemate' ? 0x6a5a48 : cfg.style === 'log' ? 0x9a6c40 : 0x6a4a32;
    for (let t = (alongX ? q[1] : q[0]) + gap * 0.6; t < (alongX ? q[3] : q[2]) - 2 && !open; t += gap) {
      if (alongX) f.box((q[0] + q[2]) / 2, H - 0.55, t, w, 0.5, 0.55, beamCol); else f.box(t, H - 0.55, (q[1] + q[3]) / 2, 0.55, 0.5, d, beamCol);
    }
    // wainscot, its rail and the cornice, along every solid stretch of wall
    for (const run of open ? [] : runs) {
      const F = frame(run, run.len / 2), L = run.len;
      KT.box(F, 0, 0.65, 0.09, L, 1.3, 0.04, cfg.wain);
      KT.box(F, 0, 1.36, 0.13, L, 0.14, 0.16, cfg.trim);
      KT.box(F, 0, 0.13, 0.13, L, 0.26, 0.12, 0x241610);
      KT.box(F, 0, H - 0.3, 0.14, L, 0.34, 0.24, beamCol);
      for (let u = -L / 2 + 1.2; u < L / 2 - 0.9; u += 2.6) KT.box(F, u, 0.68, 0.125, 0.16, 1.15, 0.04, 0x241610);
    }
    // a rug and a chandelier in the middle of the finer rooms
    const fine = room[0].some(n => ['armchairs', 'sideboard', 'desk', 'bar', 'counter', 'vanity', 'bookcase'].includes(n));
    const cx = (q[0] + q[2]) / 2, cz = (q[1] + q[3]) / 2;
    if (fine && !open && ['opera', 'casino', 'gothic', 'fort'].includes(cfg.style) && Math.min(w, d) > 9) pics.rug(cx, cz, Math.min(10, w * 0.4), Math.min(7.5, d * 0.4));
    if (!open && Math.min(w, d) > 15 && left() > 800) {
      const y = H - 2.1, n = 8, iron = cfg.style === 'log' || cfg.style === 'fort' || cfg.style === 'casemate' ? 0x3a302a : BRASS;
      f.tube([cx, y + 0.4, cz], [cx, H - 0.3, cz], 0.06, 0.06, IRON, 4);
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, x = cx + Math.cos(a) * 1.7, z = cz + Math.sin(a) * 1.7;
        f.beam([x, y, z], [cx + Math.cos(b) * 1.7, y, cz + Math.sin(b) * 1.7], 0.14, iron);
        if (i % 2 === 0) f.beam([x, y, z], [cx, y + 0.9, cz], 0.07, iron);
        f.tube([x, y, z], [x, y + 0.36, z], 0.08, 0.06, 0xe8dcc0, 4);
        gl.lathe(x, y + 0.36, z, [[0.07, 0], [0.12, 0.14], [0.01, 0.4]], 4, FLAME);
      }
      placed.chandelier = (placed.chandelier || 0) + 1;
    }
    const mine = [];
    later[0].push((share) => {
    const start = used();
    // furniture, biggest first, against the walls (tried at many spots; skipped if there is no room for it)
    const spots = [];
    for (const run of runs) for (let t = 0.5; t < run.len - 0.4; t += 0.75) spots.push([run, t, r()]);
    spots.sort((a, b) => a[2] - b[2]);
    const fits = (F, W_, dep, tall) => {
      if (F.t - W_ / 2 < 0.15 || F.t + W_ / 2 > F.run.len - 0.15) return false;
      const rc = F.rect(-W_ / 2, W_ / 2, 0.15, dep);
      for (const [cx, cz] of [[rc[0], rc[1]], [rc[2], rc[3]], [rc[0], rc[3]], [rc[2], rc[1]], [(rc[0] + rc[2]) / 2, (rc[1] + rc[3]) / 2]]) if (!S.inR(cx, cz, 0.05)) return false;
      if (S.taken(S.low, ...rc) || tall && S.taken(S.high, ...rc)) return false;
      for (const [x, z, rad] of S.keep) { const dx = Math.max(rc[0] - x, 0, x - rc[2]), dz = Math.max(rc[1] - z, 0, z - rc[3]); if (dx * dx + dz * dz < rad * rad) return false; }
      for (const o of S.doors) if (rc[0] < o[2] && rc[2] > o[0] && rc[1] < o[3] && rc[3] > o[1]) return false;
      // never narrow a passage: there must be floor to walk on past it
      const far = F.P(0, 0, dep + 2.6); return S.inR(far[0], far[2], 0.2);
    };
    const list = room[0].slice().sort((a, b) => KT.K[b][0] * KT.K[b][1] - KT.K[a][0] * KT.K[a][1]);
    for (const name of list) {
      if (left() < 500 || used() - start > share) break;
      const [w0, d0, tall, build] = KT.K[name], W_ = w0 * SCALE, dep = d0 * SCALE;
      // spread them out: take the free spot farthest from what is already in the room
      let best = null, bd = -1, seen = 0;
      for (const [run, t] of spots) {
        const F = frame(run, t); F.t = t; if (!fits(F, W_ + 0.2, dep, tall)) continue;
        let near = 1e9; for (const [x, z] of mine) near = Math.min(near, Math.hypot(F.ox - x, F.oz - z));
        if (near > bd) { bd = near; best = F; } if (++seen > 60) break;
      }
      if (!best) continue;
      const rc = best.rect(-W_ / 2, W_ / 2, 0, dep); S.mark(S.low, ...rc); if (tall) S.mark(S.high, ...rc);
      const from = [f.pos.length, gl.pos.length, pics.pos.length];
      build(best); grow([f.pos, gl.pos, pics.pos], from, best, SCALE); mine.push([best.ox, best.oz]); placed[name] = (placed[name] || 0) + 1; boxes.push([name, qi].concat(rc.map(v => +v.toFixed(2))));
    }
    });
    later[1].push((share) => {
    const start = used();
    // the walls above: pictures, posters, lamps and each region's own work, turn and turn about
    const decor = room[1], once = {}; let k = 0;
    for (const run of runs) for (let t = Math.min(run.len / 2, 3.5); t < run.len - 0.8; t += 9) {
      if (left() < 300 || used() - start > share) break;
      const name = decor[k % decor.length];
      if (once[name]) { k++; continue; }
      if (name === 'clock' || name === 'map' || name === 'mirror') once[name] = true;
      const [w0, y0, h1, build] = KT.V[name], F = frame(run, t), sc = HUNG[name] ? SCALE : 1, W_ = w0 * sc, y1 = h1 * sc;
      k++;
      if (t - W_ / 2 < 0.1 || t + W_ / 2 > run.len - 0.1 || y1 > H + 0.5) continue;
      const rc = F.rect(-W_ / 2, W_ / 2, 0.15, 0.7);
      if (S.taken(S.high, ...rc) || y0 < 3 && S.taken(S.low, ...rc)) continue;
      S.mark(S.high, ...rc); const from = [f.pos.length, gl.pos.length, pics.pos.length]; build(F); grow([f.pos, gl.pos, pics.pos], from, F, sc); placed[name] = (placed[name] || 0) + 1;
    }
    });
  });
  // furniture may spend three quarters of what is left; each room gets an even part of its pass, plus what others did not use
  later.forEach((list, pass) => {
    const pool = pass ? left() : left() * 0.75, from = used();
    list.forEach((fn, i) => fn(Math.max(0, pool - (used() - from)) / (list.length - i) * (pass ? 1.15 : 1.3)));
  });
  return { f, gl, pics, placed, boxes };
}

// ---------------- paint the shell, merge the furniture ----------------
const attr = (g, n) => g.attributes[n].array;
function paintShell(map, cfg, mesh, info, part, extra) {
  const g = mesh.geometry, P = attr(g, 'position'), N = attr(g, 'normal'), C = Float32Array.from(attr(g, 'color'));
  const n = P.length / 3, uv = new Float32Array(n * 2), rooms = W.ROOMS[map], tile = TILE[part[0]] || 4;
  const want = typeof part[1] === 'function' ? part[1] : () => part[1];
  const tmp = new T.Color(), kind = info.kind;
  const roomAt = (x, z) => { let best = 0, bd = 1e9; for (let i = 0; i < rooms.length; i++) { const q = rooms[i], dx = Math.max(q[0] - x, 0, x - q[2]), dz = Math.max(q[1] - z, 0, z - q[3]), d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; if (!d) break; } } return best; };
  // ground under the sky and nowhere also under a roof
  const openOnly = (x, z) => { const open = cfg.open || []; let out = false; for (let i = 0; i < rooms.length; i++) { const q = rooms[i]; if (x > q[0] && x < q[2] && z > q[1] && z < q[3]) { if (!open.includes(i)) return false; out = true; } } return out; };
  for (let i = 0; i < n; i += 3) {
    const ax = Math.abs(N[i * 3]), ay = Math.abs(N[i * 3 + 1]), az = Math.abs(N[i * 3 + 2]);
    // on the walls mesh, anything standing inside a room is dressing: it keeps its own plain colour
    let plain = false;
    if (kind === 'wall') for (let k = 0; k < 3 && !plain; k++) plain = W.inRooms(map, P[(i + k) * 3], P[(i + k) * 3 + 2], 0.12);
    for (let k = 0; k < 3; k++) {
      const v = i + k, x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
      if (plain) { uv[v * 2] = TEXEL[0]; uv[v * 2 + 1] = TEXEL[1]; for (let c = 0; c < 3; c++) C[v * 3 + c] /= info.texel[c] * info.gain; continue; }
      uv[v * 2] = (ay > 0.6 ? x : ax > az ? z : x) / tile; uv[v * 2 + 1] = (ay > 0.6 ? z : y) / tile;
    }
    // open ground under the sky (a flooded field, an avenue of oaks) keeps its own colour and takes no planks or paper
    // (both halves of a floor tile answer alike: a floor is built of 36-corner boxes, so ask at the tile's middle)
    const box = kind === 'floor' && n % 36 === 0 ? Math.floor(i / 36) * 36 : -1;
    const mid = (j) => { if (box < 0) return (P[i * 3 + j] + P[i * 3 + 3 + j] + P[i * 3 + 6 + j]) / 3; let lo = 1e9, hi = -1e9; for (let v = box; v < box + 36; v++) { lo = Math.min(lo, P[v * 3 + j]); hi = Math.max(hi, P[v * 3 + j]); } return (lo + hi) / 2; };
    if (!plain && openOnly(mid(0) + N[i * 3] * 0.3, mid(2) + N[i * 3 + 2] * 0.3)) {
      for (let k = 0; k < 3; k++) { const v = i + k; uv[v * 2] = TEXEL[0]; uv[v * 2 + 1] = TEXEL[1]; for (let c = 0; c < 3; c++) C[v * 3 + c] *= [0.34, 0.27, 0.2][c] / (info.texel[c] * info.gain); }
      continue;
    }
    if (plain) continue;
    // the big faces of floor, wall and ceiling take the building's colour
    const e1x = P[i * 3 + 3] - P[i * 3], e1y = P[i * 3 + 4] - P[i * 3 + 1], e1z = P[i * 3 + 5] - P[i * 3 + 2], e2x = P[i * 3 + 6] - P[i * 3], e2y = P[i * 3 + 7] - P[i * 3 + 1], e2z = P[i * 3 + 8] - P[i * 3 + 2];
    const area = Math.hypot(e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x) / 2;
    if (kind === 'wall' && area < 1.6) continue;
    const cx = (P[i * 3] + P[i * 3 + 3] + P[i * 3 + 6]) / 3, cz = (P[i * 3 + 2] + P[i * 3 + 5] + P[i * 3 + 8]) / 3;
    const qi = roomAt(cx - N[i * 3] * -0.3, cz - N[i * 3 + 2] * -0.3);
    tmp.setHex(want(qi));
    for (let k = 0; k < 3; k++) {
      const v = i + k, y = P[v * 3 + 1];
      let s = 1;
      if (kind === 'wall') s = 0.72 + 0.34 * Math.min(1, Math.max(0, y / 4.5));
      else if (kind === 'floor') s = 0.88 + 0.24 * Math.abs(Math.sin(Math.floor(cx / 4) * 12.9 + Math.floor(cz / 4) * 78.2));
      C[v * 3] = tmp.r * s; C[v * 3 + 1] = tmp.g * s; C[v * 3 + 2] = tmp.b * s;
    }
  }
  const pos = Array.from(P), nor = Array.from(N), col = Array.from(C), uvs = Array.from(uv);
  if (extra) for (let i = 0; i < extra.pos.length / 3; i++) {
    for (let c = 0; c < 3; c++) { pos.push(extra.pos[i * 3 + c]); nor.push(extra.nor[i * 3 + c]); col.push(extra.col[i * 3 + c] / (info.texel[c] * info.gain)); }
    uvs.push(TEXEL[0], TEXEL[1]);
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new T.Float32BufferAttribute(col, 3)); out.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); out.computeBoundingSphere();
  const m = new T.MeshLambertMaterial({ vertexColors: true, map: info.t }); m.color.setScalar(info.gain);
  mesh.geometry.dispose(); mesh.geometry = out; mesh.material = m;
}

const groupOf = (map) => G.regionGroups && G.regionGroups[map];
function shellOf(group) {
  const out = { floor: null, wall: null, roof: null, glow: null, solid: [] };
  for (const m of group.children) {
    if (!m.isMesh || !m.geometry.attributes.color) continue;
    if (m.material === G.glowMat) { out.glow = m; continue; }
    if (m.userData.roof) { out.roof = m; continue; }
    if (m.material.map) continue;
    m.geometry.computeBoundingBox();
    if (!out.floor && !out.wall && m.geometry.boundingBox.max.y <= 0.1) { out.floor = m; continue; }
    if (!out.wall) out.wall = m;
    out.solid.push(m);
  }
  return out;
}
const done = {};
function dress(map) {
  const cfg = HOUSES[map], group = groupOf(map);
  if (!cfg || done[map] || !group || !group.children.length || !window.TOWN_TEX || typeof Image === 'undefined') return;
  const S = shellOf(group);
  if (!S.wall) return;
  done[map] = true;
  const parts = [['wall', S.wall], ['floor', cfg.floor && S.floor], ['roof', cfg.roof && S.roof]].filter(p => p[1]);
  const tex = parts.map(([k]) => load(cfg[k][0]));
  tex.push(load('signs'));
  Promise.all(tex).then((info) => {
    try {
      let extra = null;
      {
        // ceiling heights, read off the roof the map built
        const heights = (qi) => { const q = W.ROOMS[map][qi], P = attr(S.roof.geometry, 'position'), mx = (q[0] + q[2]) / 2, mz = (q[1] + q[3]) / 2; let h = 99;
          for (let i = 0; i < P.length; i += 9) { const x0 = Math.min(P[i], P[i + 3], P[i + 6]), x1 = Math.max(P[i], P[i + 3], P[i + 6]), z0 = Math.min(P[i + 2], P[i + 5], P[i + 8]), z1 = Math.max(P[i + 2], P[i + 5], P[i + 8]), y = P[i + 1];
            if (x0 <= mx && x1 >= mx && z0 <= mz && z1 >= mz && y === P[i + 4] && y === P[i + 7] && y > 4) h = Math.min(h, y); }
          return h < 99 ? h : 10; };
        const F = furnish(map, cfg, { solid: S.solid, heights });
        extra = F.f; G.interiorStats = G.interiorStats || {}; G.interiorStats[map] = { added: (F.f.pos.length + F.gl.pos.length + F.pics.pos.length) / 9, placed: F.placed, boxes: F.boxes };
        if (S.glow && F.gl.pos.length) {
          const g = S.glow.geometry, both = new T.BufferGeometry();
          for (const [n, more] of [['position', F.gl.pos], ['normal', F.gl.nor], ['color', F.gl.col]]) both.setAttribute(n, new T.Float32BufferAttribute(Array.from(attr(g, n)).concat(more), 3));
          both.computeBoundingSphere(); g.dispose(); S.glow.geometry = both;
        }
        if (F.pics.pos.length) group.add(F.pics.mesh(info[info.length - 1].t));
      }
      parts.forEach(([k, mesh], i) => paintShell(map, cfg, mesh, { kind: k, t: info[i].t, gain: info[i].gain, texel: info[i].texel }, cfg[k], k === 'wall' ? extra : null));
    } catch (e) { console.error('interior ' + map, e); }
  }, (e) => console.error('interior textures ' + map, e));
}
G.dressInterior = dress;
const baseEnsure = G.ensureRegion;
G.ensureRegion = function (map) { const out = baseEnsure ? baseEnsure(map) : undefined; dress(map); return out; };
// a lit house, not a cave: inside these buildings the lamps fill the room with a warm ambient (no new lights)
const baseSky = G.updateSky;
let lampWas = null;
G.updateSky = function (dt, focus, map, haunt) {
  const lamp = G.lamp && G.lamp.color;
  if (lamp && lampWas != null) { lamp.setHex(lampWas); lampWas = null; }
  const out = baseSky.call(G, dt, focus, map, haunt), cfg = HOUSES[map];
  if (cfg && lamp && G.hemi && G.scene && G.scene.fog) {
    G.hemi.intensity = cfg.hemi; G.hemi.color.setHex(0xc4c0bc); G.hemi.groundColor.setHex(0x847264);
    G.scene.fog.near = 22; G.scene.fog.far = 110; G.lamp.intensity = 16; lampWas = lamp.getHex(); lamp.setHex(0xffd8a8);
  }
  return out;
};
})();
