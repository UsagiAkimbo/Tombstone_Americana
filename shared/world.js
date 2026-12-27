// SUNDOWN REACH - world layout shared by page and server: terrain height, buildings, spawns, NPCs, the Hollow Deep.
(function (root) {
'use strict';
const W = {};
W.BOUND = 300;
// ---- value noise ----
function hash(i, j) { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
W.noise = noise;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
W.ss = ss;
W.TOWN = { x: 0, z: 100 };
W.MESAS = [[-250, -140, 42, 28], [-150, -235, 30, 22], [-265, 205, 36, 26], [255, 235, 26, 20], [-95, 235, 18, 14], [120, -200, 22, 18]];
const FLAT = [[0, 102, 76, 104, 0.4], [10, -160, 34, 50, 1.5], [-190, 55, 26, 40, 0.8], [205, 0, 30, 46, 0.6]];
W.zoneHeight = function (x, z) {
  let h = 3.2 * noise(x / 70, z / 70) + 1.3 * noise(x / 22 + 7, z / 22 - 3) + 0.35 * noise(x / 6, z / 6);
  // the ridge to the north that holds the mine
  h += 64 * ss(-182, -222, z) + 18 * ss(-222, -300, z) * (1 + noise(x / 30, 3));
  // border hills
  h += 34 * ss(250, 300, Math.abs(x)) + 30 * ss(250, 300, z);
  for (const m of W.MESAS) { const d = Math.hypot(x - m[0], z - m[1]) + noise(x / 9, z / 9) * 4; h += m[3] * ss(m[2] + 5, m[2], d); }
  for (const f of FLAT) { const d = Math.hypot(x - f[0], z - f[1]); const t = ss(f[3], f[2], d); h += (f[4] - h) * t; }
  // the rail bed
  const rb = ss(9, 3, Math.abs(z - 140)); h += (0.6 + 0.4 * noise(x / 40, 1) - h) * rb * ss(320, 240, Math.abs(x));
  return h;
};
// maps: outdoor maps have a height function and obstacles; dungeon maps are flat rooms
W.HEIGHT = { zone: W.zoneHeight };
W.ROOMS = {};
W.heightAt = function (map, x, z) { return W.ROOMS[map] ? 0 : (W.HEIGHT[map] || W.zoneHeight)(x, z); };
// how haunted the ground is (east badlands), for colour and fog
W.scorch = function (x, z) { return ss(110, 180, x + noise(x / 50, z / 50) * 25); };

// ---- buildings: [x, z, w, d, h, kind, label] (axis-aligned) ----
W.BUILDINGS = [
  // town buildings grew in 0.24 (fronts stay on the street, the backs moved out) and can be walked into: see shared/town.js
  [-32, 74, 25.2, 24, 15, 'saloon', 'The Last Lantern'], [-8, 76.75, 15.4, 19.5, 9.75, 'sheriff', 'Sheriff'], [12, 76, 18.2, 21, 11.25, 'store', 'Pettigrew Mercantile'],
  [32, 77.5, 16.8, 18, 10.5, 'office', 'Coldvein Mining Co.'], [-35, 126, 16.8, 22, 13.5, 'church', ''], [-12, 125, 19.6, 18, 10.5, 'stable', 'Livery'],
  [10, 126, 19.6, 21, 15, 'hotel', 'Grand Hotel'], [26.2, 123, 11.9, 15, 10.5, 'bank', 'Saltlick Savings & Trust'], [46, 128.5, 25.2, 15, 9.75, 'station', 'Saltlick Station'], [62, 100, 5, 5, 12, 'tower', ''],
  [-55, 79.5, 14, 15, 8.25, 'house', ''], [53, 76.5, 14, 15, 8.25, 'house', ''], [-55, 121.25, 12.6, 13.5, 8.25, 'house', ''],
  // 0.59: every walk-in building above is at heroic scale (see shared/town.js); fronts stay on the street
  // mine yard
  [-18, -170, 14, 12, 7.5, 'shack', ''], [30, -163.5, 16.8, 15, 9, 'shack', 'Assay Office'], [24, -180, 8, 6, 14, 'headframe', ''],
  // bandit camp
  [-198, 46, 7, 5, 3, 'tent', ''], [-178, 66, 7, 5, 3, 'tent', ''], [-186, 40, 8, 4, 3, 'wagon', ''], [-205, 70, 8, 4, 3, 'wagon', ''],
  // the Scorch
  [232, -22, 12, 16, 8, 'chapel', ''], [170, 60, 8, 8, 4, 'ruin', ''], [180, -70, 9, 7, 4, 'ruin', ''],
];
W.obstOf = (list) => list.map(b => ({ x0: b[0] - b[2] / 2, x1: b[0] + b[2] / 2, z0: b[1] - b[3] / 2, z1: b[1] + b[3] / 2 }));
W.OBST = W.obstOf(W.BUILDINGS);
W.OBSTS = { zone: W.OBST };
W.MINE_DOOR = { x: 0, z: -190 };
W.GRAVEYARD = { x: -62, z: 104 };
W.START = { x: 0, z: 96 };
W.GRAVES = { zone: W.GRAVEYARD };
W.STARTS = { zone: W.START };

// ---- NPCs ----
W.NPCS = [
  { id: 'sheriff', sex: 'f', n: 'Sheriff Ada Holloway', t: 'Sheriff of Saltlick', x: -8, z: 90, ry: 0, col: 0x6b5a3a, hat: 0x3a2c1c, quest: true },
  { id: 'preacher', n: 'Preacher Ezekiel Thorn', t: 'Church of the Long Dawn', x: -35, z: 112, ry: Math.PI, col: 0x1e1e22, hat: 0x111114, quest: true },
  { id: 'cora', sex: 'f', n: 'Cora Vance', t: 'Coldvein Mining Co.', x: 32, z: 90, ry: 0, col: 0x5a2f3e, hat: 0x2a1a20, quest: true },
  { id: 'hob', n: 'Hob Pettigrew', t: 'Mercantile', x: 12, z: 90, ry: 0, col: 0x4a5a3a, hat: 0x6b5a3a, vendor: true },
  { id: 'marisol', sex: 'f', n: 'Marisol Reyes', t: 'Stationmaster', x: 36, z: 119, ry: Math.PI, col: 0x2d3e5a, hat: 0x1a2436, quest: true },
  { id: 'lou', sex: 'f', n: 'Lantern Lou', t: 'Barkeep', x: -30, z: 89, ry: 0, col: 0x7a6a4a, hat: 0x3a3226, talk: 'Whiskey\'s warm, beds are cold, and the dead don\'t pay their tab. Mind the badlands after sundown.' },
  { id: 'warden_tr', n: 'Old Kettle', t: 'Retired Marshal', x: -14, z: 112, ry: Math.PI, col: 0x5a4a3a, hat: 0x2b2018, talk: 'Need a posse? Talk to folks at the mine door: Find Group gathers riders for the Hollow Deep, and if nobody answers, hired guns ride along.' },
];

// ---- spawn areas: [mob, x, z, radius, count] ----
W.SPAWNS = [
  ['coyote', 40, 175, 45, 9], ['coyote', -40, 200, 40, 7], ['coyote', 90, 230, 30, 5],
  ['wolf', -130, -70, 30, 7],
  ['vulture', -90, 20, 60, 4], ['vulture', 100, 40, 60, 4],
  ['bandit', -185, 55, 28, 7], ['gunman', -190, 55, 30, 5], ['bandit', -150, 20, 25, 3], ['duggan', -200, 58, 2, 1],
  ['hollowed', 10, -140, 45, 9], ['hollowed', 170, -40, 40, 5],
  ['wailer', 205, 0, 28, 7], ['hollowed', 200, 30, 30, 4],
];
// ground pickups for quests: [item, x, z, r, count]
W.PICKUPS = [['spike', 120, 140, 70, 9], ['spike', -120, 140, 60, 5]];

// ---- the Hollow Deep: walkable rectangles [x0, z0, x1, z1] ----
W.DEEP = [
  [-12, -12, 12, 12], [-4, -52, 4, -12], [-24, -92, 24, -52], [24, -78, 62, -66], [62, -104, 112, -40],
  [82, -142, 92, -104], [52, -210, 118, -142],
];
W.DEEP_START = { x: 0, z: 4 };
W.DEEP_EXIT = { x: 0, z: 10 };
W.DEEP_SPAWNS = [
  ['thrall', -14, -66], ['thrall', -8, -70], ['thrall', 12, -80], ['thrall', 16, -76],
  ['spinner', 70, -55], ['spinner', 74, -50], ['spinner', 100, -95], ['spinner', 104, -90],
  ['mother', 92, -70],
  ['thrall', 70, -150], ['thrall', 104, -150],
  ['foreman', 85, -190],
];
W.ROOMS.deep = W.DEEP;
W.inRooms = function (map, x, z, r) {
  r = r || 0;
  for (const q of W.ROOMS[map] || []) if (x >= q[0] + r && x <= q[2] - r && z >= q[1] + r && z <= q[3] - r) return true;
  return false;
};
W.inDeep = function (x, z, r) { return W.inRooms('deep', x, z, r); };

// slide a move against buildings / dungeon walls. returns [x, z]
W.collide = function (map, ox, oz, nx, nz, r) {
  r = r || 0.6;
  if (W.ROOMS[map]) {
    if (W.inRooms(map, nx, nz, r)) return [nx, nz];
    if (W.inRooms(map, nx, oz, r)) return [nx, oz];
    if (W.inRooms(map, ox, nz, r)) return [ox, nz];
    return [ox, oz];
  }
  nx = Math.max(-W.BOUND, Math.min(W.BOUND, nx)); nz = Math.max(-W.BOUND, Math.min(W.BOUND, nz));
  // long moves (a server update, a charge) go in short steps so they can't jump through a thin wall
  const dd = Math.hypot(nx - ox, nz - oz);
  if (dd > 0.45 && dd < 60) {
    const n = Math.ceil(dd / 0.4), sx = (nx - ox) / n, sz = (nz - oz) / n; let x = ox, z = oz;
    for (let i = 0; i < n; i++) { const q = slide(map, x + sx, z + sz, r); x = q[0]; z = q[1]; }
    return shore(map, ox, oz, x, z);
  }
  const q = slide(map, nx, nz, r); return shore(map, ox, oz, q[0], q[1]);
};
// deep water (0.34): on maps with a W.NOSWIM depth you can wade into the shallows but not walk the river bottom
W.NOSWIM = W.NOSWIM || {};
function shore(map, ox, oz, x, z) {
  const lim = W.NOSWIM[map]; if (lim === undefined || !W.HEIGHT[map]) return [x, z];
  const hf = W.HEIGHT[map]; if (hf(x, z) >= lim) return [x, z];
  if (hf(x, oz) >= lim) return [x, oz]; if (hf(ox, z) >= lim) return [ox, z];
  return hf(ox, oz) >= lim ? [ox, oz] : [x, z];   // already in deep water (a teleport): let them walk out
}
W.deepAt = (map, x, z) => W.NOSWIM[map] !== undefined && W.HEIGHT[map] && W.HEIGHT[map](x, z) < W.NOSWIM[map];
function slide(map, nx, nz, r) {
  for (const o of W.OBSTS[map] || W.OBST) {
    if (nx > o.x0 - r && nx < o.x1 + r && nz > o.z0 - r && nz < o.z1 + r) {
      // push out on the shallowest axis
      const dl = nx - (o.x0 - r), dr = (o.x1 + r) - nx, dt = nz - (o.z0 - r), db = (o.z1 + r) - nz;
      const m = Math.min(dl, dr, dt, db);
      if (m === dl) nx = o.x0 - r; else if (m === dr) nx = o.x1 + r; else if (m === dt) nz = o.z0 - r; else nz = o.z1 + r;
    }
  }
  return [nx, nz];
}
W.blocked = function (x, z, r, map) { for (const o of W.OBSTS[map || 'zone'] || W.OBST) if (x > o.x0 - r && x < o.x1 + r && z > o.z0 - r && z < o.z1 + r) return true; return false; };

if (typeof module !== 'undefined' && module.exports) module.exports = W; else root.WWW = W;
})(typeof self !== 'undefined' ? self : this);
