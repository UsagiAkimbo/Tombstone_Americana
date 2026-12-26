// SUNDOWN REACH - walk-in buildings. Town buildings have walls with a door on the street side, a raised plank floor,
// a ceiling and furniture laid out for what the building is (saloon, store, bank...). This file is the one source of
// truth for that layout: collision (walls and solid furniture), floor height, where the people who work inside stand,
// and the camera boxes all come from here, on the server and in the page alike; the Blender builder reads the same
// data (assets/town-src). Seamless: no loading screens, you just walk in.
(function (root) {
'use strict';
const W = (typeof require === 'function' && typeof module !== 'undefined') ? require('./world.js') : root.WWW;
const WALL = 0.3, STEP = 0.3;
const STREET = { zone: 100, basin: 168 };
// 0.59 heroic scale: like WoW's towns, buildings are drawn larger than life so a third-person camera, a mounted rider
// and a crowd all fit through the door and under the ceiling. Rooms are 1.4x wider and 1.5x deeper and taller than the
// 0.24 rooms, doors 1.5x (twice a rider's height), and furniture a chunky 1.25x. The layouts below are still written in
// the old room's units and scaled here, so every room keeps its arrangement.
const HW = 1.4, HD = 1.5, HF = 1.25;
W.HEROIC = { w: HW, d: HD, h: HD, f: HF };
const ENTERABLE = { saloon: 1, sheriff: 1, store: 1, office: 1, church: 1, stable: 1, hotel: 1, bank: 1, station: 1, house: 1, shack: 1 };
const CEIL = { saloon: 6.4, church: 7, stable: 5, hotel: 5, store: 4.8, station: 4.4, bank: 4.6, office: 4.4, sheriff: 4.2, house: 3.6, shack: 3.3 };
const DOOR = { stable: 4.2, church: 3, saloon: 2.8 };
const DOORH = { stable: 3.2, church: 3.2 };
for (const k in CEIL) CEIL[k] = +(CEIL[k] * HD).toFixed(2);
// spans that run the length or width of a room grow with the room; tall fixtures grow with the ceiling
const TALL = { backbar: 1, shelf: 1, stairs: 1, bars: 1, stall: 1, rack: 1, board: 1, safe: 1, vault: 1, organ: 1, wardrobe: 1, bookcase: 1, clock: 1 };
function heroic(lay) {
  for (const it of lay.items) {
    it.lx *= HW; it.lz *= HD;
    const turned = Math.abs(Math.sin(it.rot || 0)) > 0.7, ax = turned ? HD : HW, az = turned ? HW : HD;
    if (it.w != null) it.w *= it.w > 2.5 ? ax : HF;
    if (it.d != null) it.d *= it.d > 2.5 ? az : HF;
    if (it.h != null) it.h *= TALL[it.t] || it.t === 'stairs' ? HD : HF;
    if (it.y != null) it.y *= HD;
  }
  for (const k in lay.npcs) { lay.npcs[k][0] *= HW; lay.npcs[k][1] *= HD; }
  return lay;
}

// furniture, in a building's own frame: lx across (+ is your right as you walk in), lz from the front wall inward,
// w across, d deep, h tall, s: solid (blocks walking). iw, id: the inner width and depth.
const LAYOUT = {
  saloon(iw, id) {
    const L = [], l = -iw / 2;
    L.push({ t: 'backbar', lx: l + 0.35, lz: id * 0.5, w: 0.6, d: id * 0.6, h: 2.6, s: 1 }, { t: 'bar', lx: l + 2.3, lz: id * 0.5, w: 0.9, d: id * 0.55, h: 1.15, s: 1 });
    for (const [x, z] of [[0.5, 4], [4.6, 4], [0.5, 9], [4.6, 9]]) { L.push({ t: 'table', lx: x, lz: z, w: 1.3, d: 1.3, h: 0.8, s: 1 }); for (const a of [0, 2.1, 4.2]) L.push({ t: 'chair', lx: x + Math.cos(a) * 1.15, lz: z + Math.sin(a) * 1.15, w: 0.5, d: 0.5, h: 0.95, rot: a - Math.PI / 2 }); }
    L.push({ t: 'piano', lx: iw / 2 - 0.7, lz: id - 3, w: 1.2, d: 2.4, h: 1.6, s: 1, rot: -Math.PI / 2 });
    L.push({ t: 'stairs', lx: iw / 2 - 1.1, lz: id - 6.6, w: 1.8, d: 4.6, h: 4.4, s: 1 }, { t: 'balcony', lx: 0, lz: id - 1.1, w: iw, d: 2.2, h: 0.3, y: 4.3 });
    L.push({ t: 'lamp', lx: 0, lz: id * 0.35, y: 5.2 }, { t: 'lamp', lx: 2.5, lz: id * 0.7, y: 5.2 }, { t: 'spittoon', lx: l + 3.1, lz: id * 0.3, w: 0.4, d: 0.4, h: 0.4 });
    return { items: L, npcs: { lou: [l + 1.2, id * 0.5, 1], wick: [l + 1.2, id * 0.5, 1] } };
  },
  store(iw, id) {
    const L = [], l = -iw / 2;
    L.push({ t: 'counter', lx: -0.6, lz: id * 0.6, w: iw * 0.55, d: 1, h: 1.1, s: 1 });
    L.push({ t: 'shelf', lx: l + 0.4, lz: id * 0.42, w: 0.75, d: id * 0.7, h: 3, s: 1 }, { t: 'shelf', lx: iw / 2 - 0.4, lz: id * 0.42, w: 0.75, d: id * 0.7, h: 3, s: 1 });
    L.push({ t: 'shelf', lx: 0, lz: id - 0.4, w: iw - 2, d: 0.75, h: 3, s: 1, rot: 0 });
    L.push({ t: 'barrel', lx: l + 1.8, lz: 1.6, w: 0.9, d: 0.9, h: 1.2, s: 1 }, { t: 'barrel', lx: l + 2.9, lz: 1.4, w: 0.9, d: 0.9, h: 1.2, s: 1 }, { t: 'crates', lx: iw / 2 - 1.9, lz: 1.8, w: 1.4, d: 1.4, h: 1.4, s: 1 }, { t: 'sacks', lx: iw / 2 - 1.9, lz: 3.8, w: 1.2, d: 1.2, h: 0.8, s: 1 });
    L.push({ t: 'stove', lx: iw / 2 - 1.6, lz: id - 2.6, w: 0.9, d: 0.9, h: 1.1, s: 1 }, { t: 'lamp', lx: 0, lz: id * 0.4, y: 4.0 });
    return { items: L, npcs: { hob: [-0.6, id * 0.6 + 1.3, 2], tess: [-0.6, id * 0.6 + 1.3, 2] } };
  },
  sheriff(iw, id) {
    const L = [], l = -iw / 2, cz = id - 3.8;
    L.push({ t: 'desk', lx: -1.8, lz: 4, w: 2.4, d: 1.2, h: 0.85, s: 1 }, { t: 'chair', lx: -1.8, lz: 5.2, w: 0.5, d: 0.5, h: 0.95, rot: 0 });
    L.push({ t: 'rack', lx: l + 0.25, lz: 3, w: 0.35, d: 2.2, h: 2, s: 1 }, { t: 'board', lx: iw / 2 - 0.1, lz: 3.5, w: 0.1, d: 2.4, h: 1.6, y: 1 });
    L.push({ t: 'bars', lx: (l + -0.7) / 2, lz: cz, w: -0.7 - l, d: 0.15, h: 3.2, s: 1 }, { t: 'bars', lx: (iw / 2 + 0.7) / 2, lz: cz, w: iw / 2 - 0.7, d: 0.15, h: 3.2, s: 1 });
    L.push({ t: 'wall', lx: 0, lz: cz + 1.9, w: 0.2, d: 3.6, h: 3.2, s: 1 }, { t: 'bunk', lx: l + 1, lz: id - 1, w: 1.8, d: 0.9, h: 0.6, s: 1 }, { t: 'bunk', lx: iw / 2 - 1, lz: id - 1, w: 1.8, d: 0.9, h: 0.6, s: 1 });
    L.push({ t: 'stove', lx: iw / 2 - 1.2, lz: 1.6, w: 0.9, d: 0.9, h: 1.1, s: 1 }, { t: 'lamp', lx: 0, lz: 4, y: 3.5 });
    return { items: L, npcs: {} };
  },
  office(iw, id) {
    const L = [], l = -iw / 2;
    L.push({ t: 'desk', lx: 0.8, lz: id * 0.55, w: 3, d: 1.4, h: 0.85, s: 1 }, { t: 'maptable', lx: -2.8, lz: 3, w: 2.2, d: 1.4, h: 0.9, s: 1 });
    L.push({ t: 'safe', lx: iw / 2 - 0.8, lz: id - 0.8, w: 1.1, d: 1.1, h: 1.5, s: 1 }, { t: 'cabinet', lx: l + 0.5, lz: id - 1.5, w: 0.8, d: 2, h: 2, s: 1 }, { t: 'shelf', lx: l + 0.4, lz: 3.4, w: 0.7, d: 3, h: 2.4, s: 1 });
    L.push({ t: 'chair', lx: 0.8, lz: id * 0.55 + 1.2, w: 0.5, d: 0.5, h: 0.95, rot: 0 }, { t: 'lamp', lx: 0, lz: id * 0.5, y: 3.7 });
    return { items: L, npcs: { cora: [0.8, id * 0.55 + 1.3, 2], hollis: [0.8, id * 0.55 + 1.3, 2] } };
  },
  bank(iw, id) {
    const L = [];
    L.push({ t: 'teller', lx: 0, lz: id * 0.5, w: iw, d: 0.9, h: 2.4, s: 1 });
    L.push({ t: 'vault', lx: 0, lz: id - 0.25, w: 2.6, d: 0.4, h: 3, s: 1 }, { t: 'cabinet', lx: -iw / 2 + 0.5, lz: id - 1.2, w: 0.8, d: 1.6, h: 2, s: 1 }, { t: 'lamp', lx: 0, lz: 2.5, y: 3.9 });
    L.push({ t: 'bench', lx: -iw / 2 + 0.5, lz: 2.2, w: 0.7, d: 2.4, h: 0.5, s: 1 });
    return { items: L, npcs: { fenn: [0, id * 0.5 + 1.3, 2] } };
  },
  church(iw, id) {
    const L = [];
    for (let i = 0, n = Math.max(3, Math.min(6, Math.floor((id - 8) / 2) + 1)); i < n; i++) for (const sx of [-1, 1]) L.push({ t: 'pew', lx: sx * 3, lz: 2.8 + i * 2, w: 4.2, d: 0.6, h: 1, s: 1 });
    L.push({ t: 'altar', lx: 0, lz: id - 2, w: 3, d: 1.2, h: 1.1, s: 1 }, { t: 'lectern', lx: 2.6, lz: id - 4.2, w: 0.7, d: 0.7, h: 1.3, s: 1 });
    L.push({ t: 'candles', lx: -1, lz: id - 2, y: 1.1 }, { t: 'candles', lx: 1, lz: id - 2, y: 1.1 }, { t: 'lamp', lx: 0, lz: id * 0.3, y: 5.8 }, { t: 'lamp', lx: 0, lz: id * 0.65, y: 5.8 });
    return { items: L, npcs: { preacher: [0, id - 3.6, 2] } };
  },
  stable(iw, id) {
    const L = [];
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 4; i++) L.push({ t: 'stall', lx: sx * (iw / 2 - 1.4), lz: 1.2 + i * 2.8, w: 2.8, d: 0.2, h: 1.5, s: 1 });
      L.push({ t: 'hay', lx: sx * (iw / 2 - 0.8), lz: 2.6, w: 1.2, d: 1.6, h: 0.9 }, { t: 'trough', lx: sx * (iw / 2 - 0.5), lz: 5.4, w: 0.6, d: 1.8, h: 0.6, s: 1 }, { t: 'hay', lx: sx * (iw / 2 - 0.8), lz: 8.2, w: 1.2, d: 1.6, h: 0.9 });
    }
    L.push({ t: 'hay', lx: 0, lz: id - 1, w: 3, d: 1.6, h: 1.6, s: 1 }, { t: 'lamp', lx: 0, lz: id * 0.45, y: 4.4 });
    return { items: L, npcs: { juniper: [0, id - 2.8, 2] } };
  },
  hotel(iw, id) {
    const L = [], l = -iw / 2;
    L.push({ t: 'desk', lx: iw / 2 - 2.2, lz: id * 0.45, w: 3.4, d: 1.2, h: 1.1, s: 1 }, { t: 'pigeonholes', lx: iw / 2 - 0.2, lz: id * 0.45 + 1.5, w: 0.3, d: 2.6, h: 2.4, s: 1 });
    L.push({ t: 'stairs', lx: l + 1, lz: id - 4, w: 1.8, d: 6, h: 4.8, s: 1 });
    L.push({ t: 'rug', lx: -1.5, lz: 4, w: 4, d: 3, h: 0.02 }, { t: 'armchair', lx: -3, lz: 3.2, w: 1, d: 1, h: 1, s: 1, rot: Math.PI / 2 }, { t: 'armchair', lx: -0.2, lz: 3.2, w: 1, d: 1, h: 1, s: 1, rot: -Math.PI / 2 }, { t: 'table', lx: -1.6, lz: 3.2, w: 0.8, d: 0.8, h: 0.6, s: 1 });
    L.push({ t: 'clock', lx: l + 0.3, lz: 2, w: 0.5, d: 0.6, h: 2.2, s: 1 }, { t: 'lamp', lx: 0, lz: id * 0.5, y: 4.3 });
    return { items: L, npcs: {} };
  },
  station(iw, id) {
    const L = [];
    L.push({ t: 'ticket', lx: iw / 4 + 0.4, lz: id * 0.5, w: iw / 2 - 0.8, d: 0.8, h: 2.6, s: 1 });
    L.push({ t: 'bench', lx: -iw / 2 + 0.5, lz: id * 0.5, w: 0.7, d: 4, h: 0.5, s: 1 }, { t: 'bench', lx: -3, lz: id - 0.6, w: 4, d: 0.7, h: 0.5, s: 1 });
    L.push({ t: 'trunk', lx: -iw / 4, lz: 2, w: 1.2, d: 0.7, h: 0.7, s: 1 }, { t: 'trunk', lx: -iw / 4 + 1.4, lz: 2.3, w: 0.9, d: 0.6, h: 0.6, s: 1 }, { t: 'stove', lx: -1, lz: id - 1.4, w: 0.9, d: 0.9, h: 1.1, s: 1 }, { t: 'lamp', lx: 0, lz: id * 0.5, y: 3.8 });
    return { items: L, npcs: { marisol: [iw / 4 + 0.4, id * 0.5 + 1.2, 2], ike: [iw / 4 + 0.4, id * 0.5 + 1.2, 2] } };
  },
  house(iw, id) {
    const L = [], l = -iw / 2;
    L.push({ t: 'bed', lx: l + 1.1, lz: id - 1.6, w: 1.8, d: 2.6, h: 0.7, s: 1 }, { t: 'chest', lx: l + 1.1, lz: id - 3.4, w: 1.1, d: 0.6, h: 0.6, s: 1 });
    L.push({ t: 'table', lx: 0.8, lz: id * 0.45, w: 1.6, d: 1, h: 0.8, s: 1 }, { t: 'chair', lx: 0.8, lz: id * 0.45 - 0.9, w: 0.5, d: 0.5, h: 0.95, rot: Math.PI }, { t: 'chair', lx: 0.8, lz: id * 0.45 + 0.9, w: 0.5, d: 0.5, h: 0.95, rot: 0 });
    L.push({ t: 'stove', lx: iw / 2 - 0.8, lz: id - 0.8, w: 0.9, d: 0.9, h: 1.1, s: 1 }, { t: 'shelf', lx: iw / 2 - 0.3, lz: 2.5, w: 0.5, d: 2, h: 2, s: 1 }, { t: 'rug', lx: 0, lz: id * 0.45, w: 3, d: 2.2, h: 0.02 }, { t: 'lamp', lx: 0, lz: id * 0.5, y: 3 });
    return { items: L, npcs: {} };
  },
  shack(iw, id) {
    const L = [], l = -iw / 2;
    L.push({ t: 'table', lx: 1, lz: id * 0.5, w: 1.8, d: 1, h: 0.85, s: 1 }, { t: 'scale', lx: 1, lz: id * 0.5, y: 0.85 }, { t: 'crates', lx: l + 1, lz: id - 1, w: 1.4, d: 1.4, h: 1.4, s: 1 }, { t: 'crates', lx: l + 1, lz: id - 2.6, w: 1.2, d: 1.2, h: 1, s: 1 });
    L.push({ t: 'cot', lx: iw / 2 - 0.7, lz: id - 1.4, w: 0.9, d: 2.2, h: 0.5, s: 1 }, { t: 'lamp', lx: 0, lz: id * 0.5, y: 2.8 });
    return { items: L, npcs: {} };
  },
};

// ---------------- build every town building's walls, floor and furniture ----------------
W.HALLS = {}; W.FLOORS = {}; W.CAMBOX = {};
const npcAt = {};
function setup(map, list) {
  const T = []; W.FLOORS[map] = []; W.CAMBOX[map] = [];
  const hf = W.HEIGHT[map] || W.zoneHeight;
  list.forEach((b, i) => {
    const [cx, cz, w, d, h, kind, label] = b;
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    if (!ENTERABLE[kind]) return;
    const face = cz < STREET[map] ? 1 : -1;              // +1: front wall on the +z side
    const zf = face > 0 ? z1 : z0;                       // front wall line
    const iw = w - WALL * 2, id = d - WALL * 2;
    const gy = hf(cx, cz), floorY = gy + STEP, ceil = CEIL[kind] || 4;
    const dw = (DOOR[kind] || 2.6) * HD, dh = (DOORH[kind] || 2.7) * HD, dlx = kind === 'house' ? (face > 0 ? 1.6 * HW : -1.6 * HW) : 0;
    // local (lx, lz) -> world: right is +x when facing -z (north row), -x for the south row
    const toW = (lx, lz) => [cx + face * lx, zf - face * (WALL + lz)];
    const B = { id: map + ':' + i, map, idx: i, kind, label, cx, cz, w, d, h, face, x0, x1, z0, z1, gy, floorY, ceil, iw, idp: id, door: { lx: dlx, w: dw, h: dh },
      inner: { x0: x0 + WALL, x1: x1 - WALL, z0: z0 + WALL, z1: z1 - WALL }, items: [], solid: [], walls: [] };
    Object.defineProperty(B, 'lw', { value: toW, enumerable: false });   // building-local (lx, lz) to world [x, z]
    // walls: back, two sides, and the front in two pieces either side of the door
    const wb = (ax0, az0, ax1, az1) => B.walls.push({ x0: Math.min(ax0, ax1), x1: Math.max(ax0, ax1), z0: Math.min(az0, az1), z1: Math.max(az0, az1) });
    const zb = face > 0 ? z0 : z1;
    wb(x0, zb, x1, zb + face * WALL); wb(x0, z0, x0 + WALL, z1); wb(x1 - WALL, z0, x1, z1);
    const dc = cx + face * dlx, dL = dc - dw / 2, dR = dc + dw / 2;
    wb(x0, zf, dL, zf - face * WALL); wb(dR, zf, x1, zf - face * WALL);
    // furniture
    const lay = LAYOUT[kind] ? heroic(LAYOUT[kind](iw / HW, id / HD)) : { items: [], npcs: {} };
    for (const it of lay.items) {
      const [wx, wz] = toW(it.lx, it.lz);
      const q = Object.assign({}, it, { x: wx, z: wz, ry: (it.rot || 0) + (face > 0 ? Math.PI : 0) });
      B.items.push(q);
      if (it.s) {
        const turned = Math.abs(Math.sin(it.rot || 0)) > 0.7, hw = (turned ? it.d : it.w) / 2, hd = (turned ? it.w : it.d) / 2;
        B.solid.push({ x0: wx - hw, x1: wx + hw, z0: wz - hd, z1: wz + hd });
      }
    }
    // where the people who work here stand: [lx, lz, facing 1 = across the room (+lx), 2 = towards the door]
    for (const id2 in lay.npcs) { const [lx, lz, f] = lay.npcs[id2]; const [wx, wz] = toW(lx, lz); npcAt[id2] = npcAt[id2] || []; npcAt[id2].push({ map, x: wx, z: wz, ry: f === 2 ? (face > 0 ? 0 : Math.PI) : (face > 0 ? Math.PI / 2 : -Math.PI / 2) }); }
    // the porch (or, for a shack, a stoop in the doorway) is at floor height so you step straight in
    const pd = kind === 'shack' ? 1.2 : 4, pw = kind === 'shack' ? dw + 0.8 : w + 0.4, pcx = kind === 'shack' ? dc : cx;
    const pz0 = zf - face * WALL, pz1 = zf + face * pd;
    B.porch = { x0: pcx - pw / 2, x1: pcx + pw / 2, z0: Math.min(pz0, pz1), z1: Math.max(pz0, pz1) };
    T.push(B); W.FLOORS[map].push(B);
    W.CAMBOX[map].push({ x0, x1, z0, z1, y1: gy + h + 2, B });
  });
  W.HALLS[map] = T;
  // collision: whole boxes for everything you can't walk into, walls and solid furniture for the rest
  const obst = [];
  list.forEach((b) => { if (!ENTERABLE[b[5]]) obst.push({ x0: b[0] - b[2] / 2, x1: b[0] + b[2] / 2, z0: b[1] - b[3] / 2, z1: b[1] + b[3] / 2 }); });
  for (const B of T) obst.push(...B.walls, ...B.solid);
  W.OBSTS[map] = obst; if (map === 'zone') W.OBST = obst;
}
setup('zone', W.BUILDINGS);
if (W.BASIN_BUILDINGS) setup('basin', W.BASIN_BUILDINGS);

// people who work indoors stand at their counters (each id appears in one town only)
for (const n of W.NPCS) {
  const at = (npcAt[n.id] || []).find(p => p.map === (n.map || 'zone'));
  if (at) { n.x = at.x; n.z = at.z; n.ry = at.ry; n.indoors = true; }
}

// which building (if any) a point is inside
W.insideOf = function (map, x, z) {
  for (const B of W.FLOORS[map] || []) { const q = B.inner; if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) return B; }
  return null;
};
// floors inside buildings are a step up from the street
const baseHeight = W.heightAt;
W.onPorch = function (map, x, z) {
  for (const B of W.FLOORS[map] || []) { const q = B.porch; if (q && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) return B; }
  return null;
};
W.heightAt = function (map, x, z) {
  if (!W.FLOORS[map]) return baseHeight(map, x, z);
  const B = W.insideOf(map, x, z) || W.onPorch(map, x, z);
  return B ? Math.max(B.floorY, baseHeight(map, x, z)) : baseHeight(map, x, z);
};

// anything that ends up inside a wall or a counter (a position from an older save, a teleport) steps out of it
W.freeSpot = function (map, x, z, r) {
  r = r || 0.6; if (!W.blocked(x, z, r, map)) return [x, z];
  for (let rad = 1; rad < 12; rad += 0.75) for (let a = 0; a < 6.283; a += 0.5) { const nx = x + Math.cos(a) * rad, nz = z + Math.sin(a) * rad; if (!W.blocked(nx, nz, r, map)) return [nx, nz]; }
  return [x, z];
};

if (typeof module !== 'undefined' && module.exports) module.exports = W;
})(typeof self !== 'undefined' ? self : this);
