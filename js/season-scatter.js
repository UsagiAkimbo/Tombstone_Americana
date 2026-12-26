// TOMBSTONE: AMERICANA - 0.72 seasonal ground scatter (role 17). Snowdrifts, leaf piles, wildflowers, dead grass,
// tumbleweeds and rain puddles lie on the open ground in a ring of about 80 yards round the rider.
// - Placement is deterministic: the ground is cut into 5-yard cells and each cell's hash (map and cell, never the
//   rider's path) says whether something lies there, which kind, where in the cell, how big and which way it faces.
//   Each kind has its own chance from the season's look (snow, autumn, bloom, dry, wet; tumbleweeds in desert summer
//   and in dust storms), so as a look grows the pieces already lying stay put and new ones join them.
// - Never on roads or streets (the map's splat road weight, its street rectangles and road lines), buildings or
//   porches (W.blocked, W.insideOf, W.onPorch), water or the shore (W.deepAt, W.fishAt, D.WATER_Y), or steep ground;
//   puddles only on flat ground, wildflowers and leaves not on bare rock, leaf piles under and near trees.
// - Instanced: one InstancedMesh per mesh name from window.SEASON_MODELS (packed like the holiday models), at most 4
//   kinds drawn at once and at most 15,000 triangles (x G.preset.veg on medium; none on the low preset), nearest first.
// - Refreshed only when the rider has moved about 25 yards, the map, season, look, weather kind or preset changed, and
//   only from G.scatterUpdate (role 12 calls it every 0.5 s), never per frame. The only per-frame work is the
//   one-second fade-in of new pieces (they grow from nothing), and none at all once they are grown.
// - Indoors (climate 'indoor', a dungeon or raid instance C.me.inst) there is no scatter.
// G.scatterUpdate(map, season, look), G.scatterStats() -> { drawCalls, tris, count, builds, ms }, G.scatterClear().
(function () {
'use strict';
const D = WWD, U = UI, G = GFX, T = THREE, W = WWW;
if (!G || !T || G.scatterUpdate) return;   // loaded once (a second copy would wrap UI.frame twice)

// ---------------- tuning ----------------
const CELL = 5;              // yards per cell
const RING = 80;             // yards round the rider
const MOVE = 25;             // yards the rider moves before a refresh
const TRI_BUDGET = 15000;    // triangles on high
const MAX_CALLS = 4;         // kinds drawn at once
const FADE = 1.0;            // seconds to grow in
const ROAD_W = 0.3;          // splat road weight above which the ground counts as road
// kind: base chance per cell at full look, scale range, how far it sinks into the ground (x scale)
const KINDS = {
// (role 16's meshes are about 2 x 1 yards for drifts, leaves and puddles and under a yard for flowers, grass and
// tumbleweeds; scaled up a little so each triangle of the budget covers more ground)
  season_snowdrift:   { lie: 1, base: 0.40, s: [1.0, 1.8], sink: 0.08 },
  season_leafpile:    { lie: 1, base: 0.55, s: [0.9, 1.4], sink: 0.04 },
  season_wildflowers: { base: 0.36, s: [1.0, 1.6], sink: 0.02 },
  season_deadgrass:   { base: 0.30, s: [1.0, 1.6], sink: 0.03 },
  season_tumbleweed:  { base: 1.0, s: [0.9, 1.4], sink: 0.0 },
  season_puddle:      { lie: 1, base: 0.30, s: [1.0, 1.8], sink: -0.03 },   // lifted a hair over the ground
};
const NAMES = Object.keys(KINDS);
const NOTREE = /cact|saguaro|barrel|cholla|ocotillo|prickly|palm|yucca|joshua|agave|creosote|desertscrub|scrub/i;

// ---------------- meshes ----------------
const raw = (s) => { const bs = atob(s), u = new Uint8Array(bs.length); for (let i = 0; i < bs.length; i++) u[i] = bs.charCodeAt(i); return u.buffer; };
const geoCache = new Map();
function geo(name) {
  const M = window.SEASON_MODELS && SEASON_MODELS[name];
  const c = geoCache.get(name); if (c && c.M === M) return c.g;
  if (!M) return null;   // not cached: the model file may arrive later
  const q = new Uint16Array(raw(M.pos)), p = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) { const k = i % 3; p[i] = M.mn[k] + q[i] / 65535 * (M.mx[k] - M.mn[k]); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('color', new T.BufferAttribute(new Uint8Array(raw(M.col)), 3, true));
  const idx = new Uint16Array(raw(M.idx)); g.setIndex(new T.BufferAttribute(idx, 1));
  g.computeVertexNormals(); g.computeBoundingSphere();
  g.userData.tris = M.tris || idx.length / 3;
  geoCache.set(name, { M, g }); return g;
}
let solidMat = null, wetMat = null;
const matFor = (name) => {
  if (name === 'season_puddle') {   // blue-grey with a bright sun glint: reads as standing water without a reflection pass
    if (!wetMat) wetMat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x8899aa, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    return wetMat;
  }
  if (!solidMat) solidMat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  return solidMat;
};

// one slot per kind: the mesh, its triangle count and its pieces
const slots = {};   // name -> { mesh, tris, cap, list: [entry] }
function slotFor(name) {
  const g = geo(name); if (!g) return null;
  let S = slots[name];
  if (S && S.mesh.geometry === g) return S;
  if (S) { G.scene && G.scene.remove(S.mesh); S.mesh.dispose && S.mesh.dispose(); }
  const tris = Math.max(1, g.userData.tris | 0), cap = Math.max(1, Math.min(1200, Math.floor(TRI_BUDGET / tris)));
  const mesh = new T.InstancedMesh(g, matFor(name), cap);
  mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.name = 'scatter:' + name; mesh.userData.scatter = name;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.setColorAt(0, new T.Color(1, 1, 1));   // makes the instanceColor buffer once
  if (G.scene) G.scene.add(mesh);
  S = slots[name] = { name, mesh, tris, cap, list: [] };
  return S;
}

// ---------------- hashing ----------------
const strHash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
function seed(a, b, c) {   // a small integer hash of map and cell (murmur3 finaliser over three words)
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c + 0x27d4eb2f, 0x165667b1);
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h | 0;
}
let rs = 0;   // then mulberry32 steps from that seed: the cell's dice, in a fixed order
function roll() { rs = (rs + 0x6D2B79F5) | 0; let t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
// the cell's own dice, rolled once per map and kept (the ground under it too, once asked)
function cellRec(mh, ix, iz) {
  rs = seed(mh, ix, iz);
  const u = [roll(), roll(), roll(), roll(), roll(), roll()];
  return { u, x: (ix + 0.1 + roll() * 0.8) * CELL, z: (iz + 0.1 + roll() * 0.8) * CELL, leaf: roll(), sc: roll(), ry: roll() * 6.2832, b: 0.88 + roll() * 0.2, g: undefined, td: -1 };
}
const groundOf = (map, c, ctx) => { const g = ground(map, c.x, c.z, ctx); c.g = g ? { h: g.h, slope: g.slope, rock: g.rock, gx: g.gx, gz: g.gz } : null; };
// any kind wanted in this cell at these chances?
const wanted = (c, w) => { for (let k = 0; k < NAMES.length; k++) { const p = w[NAMES[k]]; if (p > 0 && c.u[k] < p) return true; } return false; };

// ---------------- where the ground is open ----------------
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
function segDist(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; const t = sat(((x - a[0]) * dx + (z - a[1]) * dz) / L); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }
let zoneRoads = null;
function zoneRoadLines() {   // the Reach's coach roads, drawn the same way js/gfx.js paints them
  if (zoneRoads) return zoneRoads; zoneRoads = [];
  if (D.COACH) { const H = D.COACH.saltlick || { x: 48, z: 110 }; for (const k in D.COACH) { if (k === 'saltlick') continue; const A = D.COACH[k]; const pts = [[A.x, A.z]].concat(A.road || [], [[H.x, H.z]]); for (let i = 1; i < pts.length; i++) zoneRoads.push([pts[i - 1], pts[i]]); } }
  return zoneRoads;
}
const o4 = [0, 0, 0, 0];
// the facts a cell needs: road, rock weight, slope; null when nothing may lie there
function ground(map, x, z, ctx) {
  if (W.blocked(x, z, 1.4, map)) return null;
  if (W.insideOf && W.insideOf(map, x, z)) return null;
  if (W.onPorch && W.onPorch(map, x, z)) return null;
  if (W.deepAt && W.deepAt(map, x, z)) return null;
  if (W.fishAt && W.fishAt(map, x, z)) return null;
  const h = W.heightAt(map, x, z);
  if (ctx.waterY != null && h < ctx.waterY + 0.35) return null;   // the shore and the shallows
  const hx = W.heightAt(map, x + 1, z), hz = W.heightAt(map, x, z + 1), slope = Math.hypot(hx - h, hz - h);
  if (slope > 0.75) return null;
  // roads and streets
  for (const s of ctx.streets) if (x > s.x0 - 1.5 && x < s.x1 + 1.5 && z > s.z0 - 1.5 && z < s.z1 + 1.5) return null;
  for (const s of ctx.roads) if (segDist(x, z, s[0], s[1]) < 4.5) return null;
  let rock = 0;
  if (ctx.splat) {
    o4[0] = o4[1] = o4[2] = o4[3] = 0;
    try { ctx.splat(x, z, h, slope, o4); } catch (e) { /* a painter's splat that needs its region: skip the test */ }
    if (o4[3] > ROAD_W) return null; rock = o4[0];
  } else if (map === 'zone') {
    if (Math.abs(z - 100) < 8 && Math.abs(x) < 66) return null;   // Saltlick's main street
    if (W.TOWN && Math.hypot(x - W.TOWN.x, z - W.TOWN.z - 5) < 48) return null;
    rock = sat(Math.max((h - 8) / 18, (slope - 0.7) * 2));
  } else if (map === 'basin') {
    if (Math.abs(z - 168) < 8 && Math.abs(x) < 62) return null;
    if (W.CINDER && Math.hypot(x - W.CINDER.x, z - W.CINDER.z) < 46) return null;
    rock = sat(Math.max((h - 7) / 16, (slope - 0.7) * 2));
  }
  ctx.g.h = h; ctx.g.slope = slope; ctx.g.rock = rock; ctx.g.gx = hx - h; ctx.g.gz = hz - h;
  return ctx.g;
}

// trees near the rider (for the leaf piles), read from the instanced trees of this map at refresh time
function treeGrid(map, cx, cz) {
  const grid = new Map(), R = RING + 16, R2 = R * R, grp = G.mapGroup ? G.mapGroup(map) : null;
  if (!grp) return grid;
  const add = (x, z) => { const k = Math.floor(x / 8) * 4096 + Math.floor(z / 8); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(x, z); };
  grp.traverse((o) => {
    if (!o.isInstancedMesh || !o.count) return;
    const ud = o.userData || {};
    const sp = typeof ud.tree === 'string' ? ud.tree : '';
    if (!(sp || ud.tall) || ud.scatter || (sp && NOTREE.test(sp))) return;
    const a = o.instanceMatrix.array;
    for (let i = 0; i < o.count; i++) { const x = a[i * 16 + 12], z = a[i * 16 + 14], dx = x - cx, dz = z - cz; if (dx * dx + dz * dz < R2) add(x, z); }
  });
  return grid;
}
function nearTree(grid, x, z) {   // distance to the nearest tree, capped at 16
  let best = 256; const gx = Math.floor(x / 8), gz = Math.floor(z / 8);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const a = grid.get((gx + i) * 4096 + gz + j); if (!a) continue;
    for (let k = 0; k < a.length; k += 2) { const dx = a[k] - x, dz = a[k + 1] - z, d = dx * dx + dz * dz; if (d < best) best = d; }
  }
  return Math.sqrt(best);
}

// ---------------- state ----------------
const st = { key: '', map: null, cx: 1e9, cz: 1e9, builds: 0, ms: 0, preset: '', cells: new Map(), fading: [], cache: new Map(), cacheMap: '', queue: [], order: [], qi: 0, w: null, mh: 0, args: null, ctx: null, fills: 0 };
const REFRESH_MS = 1;   // time a refresh may spend on new ground before handing the rest to the frame hook
const FRAME_MS = 1.0;   // time the frame hook may spend on that ground per frame
// seconds on the wall clock, so pieces finish growing even if no frame hook runs (tests may replace G._scatterClock)
let now = 0;
G._scatterClock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
const climateOf = (map) => (D.climateOf ? D.climateOf(map) : ((W.ROOMS && W.ROOMS[map]) || (D.REGIONS && D.REGIONS[map] && D.REGIONS[map].under) ? 'indoor' : 'desert'));
const riderPos = () => { const C = window.C; if (C && C.self) return C.self; if (C && C.me && C.me.x != null) return C.me; return G.cam ? G.cam.position : null; };

function clear() {
  for (const n in slots) { slots[n].mesh.count = 0; slots[n].mesh.visible = false; slots[n].list.length = 0; }
  st.cells.clear(); st.fading.length = 0; st.key = ''; st.map = null; st.cx = st.cz = 1e9; st.queue.length = 0; st.args = null;
}

// per-kind chance at this look (upper bound for leaf piles, which also want trees)
function chances(map, season, look, climate) {
  const L = look || {}, w = {};
  const dust = G.weatherQ === 'off' ? 0 : (() => { try { const x = D.weatherNow ? D.weatherNow(map) : null; return x && x.k === 'dust' ? (x.i == null ? 1 : x.i) : 0; } catch (e) { return 0; } })();
  w.season_snowdrift = sat(L.snow || 0) * KINDS.season_snowdrift.base;
  w.season_leafpile = sat((L.autumn || 0) + (L.bare || 0) * 0.25) * (1 - sat(L.snow || 0) * 0.8) * KINDS.season_leafpile.base;
  w.season_wildflowers = sat(L.bloom || 0) * (1 - sat(L.snow || 0)) * KINDS.season_wildflowers.base;
  w.season_deadgrass = sat(L.dry || 0) * (1 - sat(L.snow || 0) * 0.7) * KINDS.season_deadgrass.base;
  w.season_tumbleweed = ((climate === 'desert' && season === 'summer') ? 0.035 : 0) + dust * 0.08;
  w.season_puddle = (G.weatherQ === 'off' ? 0 : sat(L.wet || 0)) * (1 - sat(L.snow || 0) * 0.6) * KINDS.season_puddle.base;   // puddles are weather: none with Weather Off
  return { w, dust: dust > 0.05 ? 1 : 0 };
}

// ---------------- the refresh ----------------
const tmpO = new T.Object3D(), tmpC = new T.Color(), qYaw = new T.Quaternion(), qTilt = new T.Quaternion(), vUp = new T.Vector3(0, 1, 0), vN = new T.Vector3();
// the piece's turn: a yaw, and pieces that lie on the ground (drifts, leaves, puddles) tilted to the slope under them
function turnOf(E, ry, gx, gz) {
  qYaw.setFromAxisAngle(vUp, ry);
  if (gx || gz) { vN.set(-gx, 1, -gz).normalize(); qTilt.setFromUnitVectors(vUp, vN); qYaw.premultiply(qTilt); }
  E.qx = qYaw.x; E.qy = qYaw.y; E.qz = qYaw.z; E.qw = qYaw.w;
}
function writeInstance(S, i, E, k) {
  tmpO.position.set(E.x, E.y, E.z); tmpO.quaternion.set(E.qx, E.qy, E.qz, E.qw);
  const s = E.s * k; tmpO.scale.set(s, s, s); tmpO.updateMatrix();
  S.mesh.setMatrixAt(i, tmpO.matrix);
}
const wall = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
// the candidates of a refresh, pooled so a refresh makes no new arrays once warm: FOUND[0..nFound) are live
const FOUND = [], SORTED = [];
const byNear = (a, b) => a[0] - b[0] || a[7] - b[7];
function rebuild(map, season, look, climate, px, pz, veg, budgetMs) {
  const t0 = wall();
  st.queue.length = 0;
  const { w } = chances(map, season, look, climate);
  const R = D.REGIONS && D.REGIONS[map];
  const ctx = {
    splat: (G.SPLAT && G.SPLAT[map]) || null,
    streets: (G.STREETS && G.STREETS[map]) || (R && R.streets) || [],
    roads: map === 'zone' ? zoneRoadLines() : ((G.ROADS && G.ROADS[map]) || []),
    waterY: D.WATER_Y ? D.WATER_Y[map] : null, g: { h: 0, slope: 0, rock: 0, gx: 0, gz: 0 },
  };
  const mh = strHash(map);
  // the cache holds for a map, a preset (tree counts follow it) and whether the map's painted ground (its road weights) was there
  const ckey = map + '|' + (G.presetName || '') + '|' + (ctx.splat ? 1 : 0) + '|' + ctx.streets.length + '|' + ctx.roads.length;
  if (st.cacheMap !== ckey) { st.cache.clear(); st.cacheMap = ckey; }
  const cache = st.cache;
  let trees = null;
  let nFound = 0;   // FOUND entries: [d2, name, x, z, y, ry, s, key, bright, gx, gz]
  const c0x = Math.floor((px - RING) / CELL), c1x = Math.floor((px + RING) / CELL), c0z = Math.floor((pz - RING) / CELL), c1z = Math.floor((pz + RING) / CELL), R2 = RING * RING;
  let over = false, tick = 0;
  for (let ix = c0x; ix <= c1x; ix++) for (let iz = c0z; iz <= c1z; iz++) {
    const cxm = (ix + 0.5) * CELL - px, czm = (iz + 0.5) * CELL - pz, cd2 = cxm * cxm + czm * czm;
    if (cd2 > R2) continue;
    if (!over && (++tick & 7) === 0 && wall() - t0 > budgetMs) over = true;
    const ck = (ix + 32768) * 65536 + (iz + 32768);
    let c = cache.get(ck);
    if (!c) {
      // past the time budget, new cells wait for the frame hook (nearest first)
      if (over) { st.queue.push(cd2, ix, iz); continue; }
      c = cellRec(mh, ix, iz); cache.set(ck, c);
    }
    // which kind (cheap: the dice and the look only)
    let best = null, bestR = 2;
    for (let k = 0; k < NAMES.length; k++) {
      const p = w[NAMES[k]]; if (!(p > 0)) continue;
      const u = c.u[k];
      if (u < p && u / p < bestR) { bestR = u / p; best = NAMES[k]; }
    }
    if (!best) continue;
    const x = c.x, z = c.z;
    const dx = x - px, dz = z - pz, d2 = dx * dx + dz * dz; if (d2 > R2) continue;
    if (c.g === undefined) {
      // new ground costs height and splat lookups: past the time budget the cell waits for the frame hook
      if (over) { st.queue.push(cd2, ix, iz); continue; }
      groundOf(map, c, ctx);
    }
    const g = c.g; if (!g) continue;
    if (best === 'season_puddle' && g.slope > 0.2) continue;
    if ((best === 'season_wildflowers' || best === 'season_leafpile' || best === 'season_deadgrass') && g.rock > 0.55) continue;
    if (best === 'season_leafpile') {
      if (c.td < 0) { if (!trees) trees = treeGrid(map, px, pz); c.td = nearTree(trees, x, z); }
      const d = c.td, f = d < 6 ? 1 : d < 14 ? 0.35 : 0.06;
      if (c.leaf > f) continue;
    }
    const K = KINDS[best], sc = K.s[0] + c.sc * (K.s[1] - K.s[0]);
    let f = FOUND[nFound]; if (!f) FOUND[nFound] = f = new Array(11);
    f[0] = d2; f[1] = best; f[2] = x; f[3] = z; f[4] = g.h - K.sink * sc; f[5] = c.ry; f[6] = sc; f[7] = ix * 65536 + iz; f[8] = c.b;
    f[9] = K.lie ? g.gx : 0; f[10] = K.lie ? g.gz : 0; nFound++;
  }
  // at most MAX_CALLS kinds: the ones with the most pieces
  const tally = {}; for (let j = 0; j < nFound; j++) { const n = FOUND[j][1]; tally[n] = (tally[n] || 0) + 1; }
  const chosen = new Set(Object.keys(tally).sort((a, b) => tally[b] - tally[a] || (a < b ? -1 : 1)).slice(0, MAX_CALLS));
  const found = SORTED; found.length = nFound; for (let j = 0; j < nFound; j++) found[j] = FOUND[j];
  found.sort(byNear);
  const budget = Math.floor(TRI_BUDGET * veg);
  let tris = 0;
  const old = st.cells, next = new Map();
  for (const n in slots) { slots[n].list.length = 0; }
  st.fading.length = 0;
  for (const f of found) {
    if (!chosen.has(f[1])) continue;
    const S = slotFor(f[1]); if (!S) continue;
    if (tris + S.tris > budget || S.list.length >= S.cap) continue;
    tris += S.tris;
    const key = f[1] + ':' + f[7], was = old.get(key);
    const E = { x: f[2], y: f[4], z: f[3], s: f[6], b: f[8], t0: was ? was.t0 : now, key, qx: 0, qy: 0, qz: 0, qw: 1 };
    turnOf(E, f[5], f[9], f[10]);
    next.set(key, E);
    const i = S.list.length; S.list.push(E);
    const age = now - E.t0; writeInstance(S, i, E, age >= FADE ? 1 : ease(age / FADE));
    tmpC.setRGB(E.b, E.b, E.b); S.mesh.setColorAt(i, tmpC);
    if (age < FADE) st.fading.push(S, i, E);
  }
  for (const n in slots) {
    const S = slots[n]; S.mesh.count = S.list.length; S.mesh.visible = S.list.length > 0;
    S.mesh.instanceMatrix.needsUpdate = true; if (S.mesh.instanceColor) S.mesh.instanceColor.needsUpdate = true;
    S.mesh.receiveShadow = !!(G.preset && G.preset.shadows);
  }
  st.cells = next;
  st.ms = Math.round((wall() - t0) * 100) / 100;
  st.ctx = ctx; st.w = w; st.mh = mh; st.args = st.queue.length ? [map, season, look, climate, px, pz, veg] : null;
  if (st.queue.length) {   // nearest first
    const Q = st.queue, ord = []; for (let i = 0; i < Q.length; i += 3) ord.push(i);
    ord.sort((a, b) => Q[a] - Q[b]);
    st.order = ord; st.qi = 0;
  }
}
const ease = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };

// ---------------- the API ----------------
G.scatterUpdate = function (map, season, look) {
  const C = window.C, me = C && C.me;
  const climate = map ? climateOf(map) : 'indoor';
  const pname = G.presetName || 'high', veg = G.preset && G.preset.veg != null ? G.preset.veg : 1;
  if (!map || climate === 'indoor' || (me && me.inst) || pname === 'low' || !window.SEASON_MODELS || !G.scene) { if (st.map || st.cells.size) clear(); return; }
  const pos = riderPos(); if (!pos) return;
  frame(0);   // finish any growing pieces even where no frame hook runs
  const L = look || {};
  const q = (v) => Math.round(sat(v || 0) * 20);   // a look change of 0.05 is worth a refresh
  const dust = chances(map, season, look, climate).dust;
  const key = [map, season, q(L.snow), q(L.autumn), q(L.bare), q(L.bloom), q(L.dry), q(L.wet), dust, pname, veg, G.weatherQ === 'off' ? 0 : 1, Object.keys(window.SEASON_MODELS).length].join('|');
  const moved = Math.hypot(pos.x - st.cx, pos.z - st.cz);
  if (key === st.key && moved < MOVE) return;
  if (map !== st.map) { st.cells.clear(); }
  st.key = key; st.map = map; st.cx = pos.x; st.cz = pos.z;
  now = G._scatterClock();
  st.builds++;
  rebuild(map, season, look, climate, pos.x, pos.z, veg, REFRESH_MS);
};
G.scatterStats = function () {
  let drawCalls = 0, tris = 0, count = 0;
  for (const n in slots) { const S = slots[n]; if (S.mesh.visible && S.mesh.count > 0 && S.mesh.parent) { drawCalls++; tris += S.mesh.count * S.tris; count += S.mesh.count; } }
  return { drawCalls, tris, count, builds: st.builds, ms: st.ms, fading: st.fading.length / 3, pending: st.args ? st.order.length - st.qi : 0, fills: st.fills };
};
G.scatterClear = clear;
G.scatterFlush = () => { let n = 0; while (st.args && n++ < 10000) fillGround(); };   // finish waiting ground now (tests, a loading screen)
G.scatterMeshes = () => NAMES.map(n => slots[n] && slots[n].mesh).filter(Boolean);

// ---------------- the fade-in (the only per-frame work, and none once every piece is grown) ----------------
function frame() {
  if (st.args) fillGround();
  const F = st.fading; if (!F.length) return;
  now = G._scatterClock();
  let k = 0;
  for (let j = 0; j < F.length; j += 3) {
    const S = F[j], i = F[j + 1], E = F[j + 2];
    if (S.list[i] !== E) continue;   // replaced by a refresh
    const age = now - E.t0, done = age >= FADE;
    writeInstance(S, i, E, done ? 1 : ease(age / FADE)); S.mesh.instanceMatrix.needsUpdate = true;
    if (!done) { F[k++] = S; F[k++] = i; F[k++] = E; }
  }
  F.length = k;
}
// ground a refresh had no time for, a little each frame, nearest first; then the pieces are placed again (all cached)
function fillGround() {
  const t0 = wall(), Q = st.queue, O = st.order, A = st.args;
  let n = 0;
  while (st.qi < O.length) {
    const j = O[st.qi++], ix = Q[j + 1], iz = Q[j + 2], ck = (ix + 32768) * 65536 + (iz + 32768);
    let c = st.cache.get(ck); if (!c) { c = cellRec(st.mh, ix, iz); st.cache.set(ck, c); }
    if (c.g === undefined && wanted(c, st.w)) groundOf(A[0], c, st.ctx);
    if ((++n & 3) === 0 && wall() - t0 > FRAME_MS) return;
  }
  if (n) return;   // the placing itself waits for the next frame, so no frame pays for both
  st.args = null; st.fills++;
  now = G._scatterClock();
  rebuild(A[0], A[1], A[2], A[3], A[4], A[5], A[6], Infinity);
}
if (U && typeof U.frame === 'function') { const prev = U.frame; U.frame = function (dt) { prev.apply(this, arguments); frame(); }; }
else if (G.weatherFrames) G.weatherFrames.push(frame);
G._scatterFrame = frame;
})();
