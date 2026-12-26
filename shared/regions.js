// SUNDOWN REACH - 0.33: the region engine. Any number of maps on the map of America, each from one spec: its ground,
// town or city, people, monsters, quests, labels, exploration spots, mailboxes, rail station and graveyard. The page
// builds a region the first time a rider goes there (js/regions-gfx.js). Also: Personage homelands (where each
// Personage starts), the rail network between stations, and two quest additions: "talk to" objectives, and
// breadcrumb quests that finish when you reach the person they send you to.
// Runs inside the authoritative world (page for solo, server online). Loaded after drops.js.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const CMD = World.commands = World.commands || {};

// ---------------- America ----------------
// where each existing map sits on the map of America (longitude, latitude), for the world map
D.REGIONS = D.REGIONS || {};
D.GEO = { zone: { lon: -112.6, lat: 33.25, n: 'The Reach', state: 'Arizona Territory', personage: 'frontiersman' },
  basin: { lon: -111.2, lat: 34.3, n: 'Brimstone Basin', state: 'Arizona Territory', personage: 'frontiersman' } };
// Personage homelands: where a new character of each Personage starts, and its capital (built step by step)
D.HOMELANDS = {
  frontiersman: { start: 'zone', capital: 'phoenix', city: 'Phoenix', state: 'Arizona Territory', lon: -112.07, lat: 33.45, startName: 'Saltlick', col: '#d0874a' },
  cityslicker: { start: null, capital: null, city: 'New York City', state: 'New York', lon: -74.0, lat: 40.71, startName: 'Albany', slon: -73.76, slat: 42.65, col: '#6a8ad0' },
  administrator: { start: null, capital: null, city: 'Savannah', state: 'Georgia', lon: -81.1, lat: 32.08, startName: 'Georgia farm country', slon: -83.6, slat: 32.8, col: '#7ab06a' },
  settler: { start: null, capital: null, city: 'Minneapolis', state: 'Minnesota', lon: -93.27, lat: 44.98, startName: 'Minnesota homesteads', slon: -94.6, slat: 46.3, col: '#c8b050' },
  outlaw: { start: null, capital: null, city: 'Chicago', state: 'Illinois', lon: -87.63, lat: 41.88, startName: 'Illinois crossroads', slon: -89.4, slat: 40.6, col: '#b05050' },
  lawman: { start: null, capital: null, city: 'New Orleans', state: 'Louisiana', lon: -90.07, lat: 29.95, startName: 'Louisiana parish', slon: -91.8, slat: 30.6, col: '#a070c0' },
};
// a new character starts in their Personage's homeland once it is built, and in Saltlick until then
D.startMapFor = (race) => { const H = D.HOMELANDS[D.raceKey ? D.raceKey(race) : race]; return H && H.start && (H.start === 'zone' || D.REGIONS[H.start]) ? H.start : 'zone'; };
const baseNew = World.prototype.newChar;
World.prototype.newChar = function (cls, name, race) {
  const c = baseNew.call(this, cls, name, race);
  if (race !== undefined) { const m = D.startMapFor(c.race); if (m !== 'zone') c.zone = m; }
  return c;
};

// ---------------- the rail network ----------------
// stations: the stationmaster on each map. Lines: [map, map, level needed]. Saltlick and the Basin keep their own line.
W.RAIL_STATIONS = Object.assign({ zone: 'marisol', basin: 'ike' }, W.RAIL_STATIONS || {});
D.RAIL_LINES = D.RAIL_LINES || [];
// a map may have more than one station (0.34): W.RAIL_STATIONS[map] is one stationmaster's id or a list of them
D.isStation = (map, ty) => { const s = W.RAIL_STATIONS[map]; return Array.isArray(s) ? s.includes(ty) : s === ty; };
W.RAIL_STOP_FROM = W.RAIL_STOP_FROM || {};
D.railFrom = (map) => D.RAIL_LINES.filter(L => L[0] === map || L[1] === map).map(L => ({ to: L[0] === map ? L[1] : L[0], lvl: L[2] }));
D.mapName = (map) => (D.REGIONS[map] && D.REGIONS[map].n) || (D.GEO[map] && D.GEO[map].n) || map;
const baseRail = CMD.rail;
CMD.rail = function (w, p, m) {
  if (!p.ch || p.dead || p.inst || p.bg || p.duel || typeof m.to !== 'string') return;
  const line = D.RAIL_LINES.find(L => (L[0] === p.map && L[1] === m.to) || (L[1] === p.map && L[0] === m.to));
  if (!line) return baseRail && baseRail(w, p, m);
  let near = false;
  for (const e of w.npcsAt(p)) if (e.kind === 'npc' && D.isStation(p.map, e.ty) && w.same(e, p) && d2(e, p) < 144) near = true;
  if (!near) return;
  if (p.ch.lvl < line[2]) return w.msg(p.id, 'The ' + D.mapName(m.to) + ' line takes riders level ' + line[2] + ' and up.', 'err');
  if (p.combat > 0) return w.msg(p.id, 'Finish your fight first.', 'err');
  const spot = (W.RAIL_STOP_FROM[m.to] && W.RAIL_STOP_FROM[m.to][p.map]) || W.RAIL_STOP[m.to]; if (!spot) return;
  const go = (e) => { e.ride = null; e.map = m.to; e.inst = 0; e.x = spot.x + (w.rand() - 0.5) * 3; e.z = spot.z + (w.rand() - 0.5) * 3; e.y = W.heightAt(e.map, e.x, e.z); e.tp++; e.target = 0; e.autoOn = false; e.moving = false; for (const a of e.auras) if (a.kind === 'mount') a.t = 0; };
  go(p); p.ch.zone = m.to;
  for (const e of w.ents.values()) if (e.bot && e.lead === p.id) go(e);
  w.msg(p.id, 'The train pulls into ' + D.mapName(m.to) + '.', 'sys');
  w.ev({ e: 'rail', to: p.id, map: m.to });
};

// ---------------- defining a region ----------------
// spec: { id, n, state, personage, lvl: [a, b], capital, lon, lat, height(x, z), buildings: [[x, z, w, d, h, kind, label]],
//   obst: [extra boxes], streets: [{x0, x1, z0, z1}], start, grave, rail: {x, z, npc}, labels: [[text, x, z]],
//   area(x, z) -> name, npcs, mobs, spawns: [[mob, x, z, r, n]], pickups: [[id, x, z, r, n, name, hint]], quests, order,
//   explore: [[name, x, z, r]], mailboxes: [{x, z}], forge: {x, z}, shops, style (page only) }
W.defineRegion = function (R) {
  const id = R.id; D.REGIONS[id] = R;
  D.GEO[id] = { lon: R.lon, lat: R.lat, n: R.n, state: R.state, personage: R.personage, capital: !!R.capital, side: R.side || null };
  if (R.side) { D.SIDE_GROUND = D.SIDE_GROUND || {}; D.SIDE_GROUND[id] = R.side; }   // 0.59: the Union's and the Confederacy's own ground
  W.HEIGHT[id] = R.height;
  W.OBSTS[id] = W.obstOf(R.buildings || []).concat(R.obst || []);
  W.STARTS[id] = R.start; W.GRAVES[id] = R.grave || R.start;
  W.LABELS = W.LABELS || {}; W.LABELS[id] = R.labels || [];
  if (R.rail) { W.RAIL_STOP[id] = { x: R.rail.x, z: R.rail.z, map: id }; W.RAIL_STATIONS[id] = R.rail.npc; }
  // more stations on the same map: [{ npc, x, z, from: [maps whose trains arrive here] }]
  for (const s of R.stations || []) {
    const cur = W.RAIL_STATIONS[id]; W.RAIL_STATIONS[id] = [].concat(cur || [], s.npc);
    for (const f of s.from || []) { W.RAIL_STOP_FROM[id] = W.RAIL_STOP_FROM[id] || {}; W.RAIL_STOP_FROM[id][f] = { x: s.x, z: s.z, map: id }; }
  }
  if (R.acts) Object.assign(D.ACTS, R.acts);
  if (R.svc) D.NPC_SVC = Object.assign(D.NPC_SVC || {}, R.svc);
  if (R.notes) D.NPC_NOTE = Object.assign(D.NPC_NOTE || {}, R.notes);
  if (R.trainers) for (const T0 of R.trainers) { const T1 = Object.assign({ map: id, calling: '*' }, T0); D.CALLING_TRAINERS.push(T1); D.CALLING_TRAINER_BY[T1.id] = T1; W.NPCS.push(Object.assign({}, T1)); }
  if (R.nodes) for (const n of R.nodes) W.NODES.push([n[0], n[1], n[2], n[3], n[4], id]);
  if (R.factions && D.FACTIONS) for (const k in R.factions) { D.FACTIONS[k] = R.factions[k]; }
  if (R.giverFaction && D.GIVER_FACTION) Object.assign(D.GIVER_FACTION, R.giverFaction);
  if (R.killRep && D.KILL_REP) Object.assign(D.KILL_REP, R.killRep);
  if (R.factionGoods && D.FACTION_GOODS) Object.assign(D.FACTION_GOODS, R.factionGoods);
  if (R.named && D.NAMED) Object.assign(D.NAMED, R.named);
  if (R.questRep && D.QUEST_REP_BIG) Object.assign(D.QUEST_REP_BIG, R.questRep);
  for (const n of R.npcs || []) W.NPCS.push(Object.assign({ map: id }, n));
  Object.assign(D.MOBS, R.mobs || {});
  for (const s of R.spawns || []) W.SPAWNS.push([s[0], s[1], s[2], s[3], s[4], id]);
  if (R.picks) Object.assign(D.PICKS, R.picks);
  for (const p of R.pickups || []) W.PICKUPS.push([p[0], p[1], p[2], p[3], p[4], id, p[5]]);
  for (const qid in R.quests || {}) { const q = R.quests[qid]; if (q.at && !q.at.map) q.at.map = id; D.QUESTS[qid] = q; }
  if (R.order) D.QUEST_ORDER.push(...R.order);
  if (D.EXPLORE) for (const e of R.explore || []) D.EXPLORE.push([e[0], e[1], e[2], e[3], id]);
  for (const b of R.mailboxes || []) W.MAILBOXES.push({ x: b.x, z: b.z, map: id });
  if (R.forge && D.STATIONS) { D.STATIONS.push({ k: 'forge', map: id, x: R.forge.x, z: R.forge.z, n: R.forge.n || (R.n + ' forge') }); }
  for (const l of R.rails || []) D.RAIL_LINES.push(l);
  if (R.bankers) D.BANKERS.push(...R.bankers);
  if (R.auctioneers) D.AUCTIONEERS.push(...R.auctioneers);
  if (R.repairers && D.REPAIRERS) D.REPAIRERS.push(...R.repairers);
  return R;
};
// a grid city: blocks between streets filled with buildings that face the streets. Returns [x, z, w, d, h, kind, label, face].
// o: { xs, zs: street centre lines; wide: { 'x0': 12 } half-widths x2 for named streets; sw: street width; skip: [{x0,x1,z0,z1}];
//   seed; h: [min, max]; kinds: [[kind, weight]]; dep: [min, max] }
W.cityGrid = function (o) {
  const r = D.rng(o.seed || 1), out = [], sw = o.sw || 8;
  const half = (axis, v) => ((o.wide && o.wide[axis + v]) || sw) / 2;
  const hit = (x0, x1, z0, z1) => (o.skip || []).some(s => x0 < s.x1 && x1 > s.x0 && z0 < s.z1 && z1 > s.z0);
  const kind = () => { let t = r() * o.kinds.reduce((a, k) => a + k[1], 0); for (const k of o.kinds) { t -= k[1]; if (t <= 0) return k[0]; } return o.kinds[0][0]; };
  for (let i = 0; i + 1 < o.xs.length; i++) for (let j = 0; j + 1 < o.zs.length; j++) {
    const bx0 = o.xs[i] + half('x', o.xs[i]) + 0.6, bx1 = o.xs[i + 1] - half('x', o.xs[i + 1]) - 0.6;
    const bz0 = o.zs[j] + half('z', o.zs[j]) + 0.6, bz1 = o.zs[j + 1] - half('z', o.zs[j + 1]) - 0.6;
    const dep = Math.min(o.dep ? o.dep[1] : 16, (bz1 - bz0) / 2 - 1);
    for (const side of ['n', 's']) {
      let x = bx0;
      while (x < bx1 - 6) {
        const w = Math.min(bx1 - x, 9 + Math.floor(r() * 9)); if (w < 6) break;
        const d = Math.max(o.dep ? o.dep[0] : 10, dep - r() * 4), z = side === 'n' ? bz0 + d / 2 : bz1 - d / 2;
        const bb = { x0: x, x1: x + w, z0: z - d / 2, z1: z + d / 2 };
        if (!hit(bb.x0, bb.x1, bb.z0, bb.z1)) out.push([x + w / 2, z, w, d, Math.round((o.h[0] + r() * (o.h[1] - o.h[0])) * 2) / 2, kind(), '', side]);
        x += w + (r() < 0.25 ? 2 + r() * 3 : 0.4);
      }
    }
  }
  return out;
};
const baseArea = W.areaName;
W.areaName = function (map, x, z) { const R = D.REGIONS[map]; if (R) return (R.area && R.area(x, z)) || R.n; return baseArea ? baseArea(map, x, z) : null; };

// ---------------- services that used to live only in Saltlick ----------------
D.BANKERS = D.BANKERS || ['fenn'];
D.AUCTIONEERS = D.AUCTIONEERS || ['auctioneer'];
D.isBanker = (ty) => D.BANKERS.includes(ty);
D.isAuctioneer = (ty) => D.AUCTIONEERS.includes(ty);

// ---------------- quests: "talk to" objectives and breadcrumbs ----------------
// objective { k: 'talk', npc: 'phx_gov', n: 1, d: 'Speak with the Governor' }. A quest with fin: true finishes and pays
// out the moment its last objective is done (a breadcrumb that ends where it sends you).
function finish(w, p, qid) {
  const q = D.QUESTS[qid];
  if (q.gear !== undefined && p.ch.bags.length >= w.cap(p)) { w.msg(p.id, 'Make room in your bags, then talk to them again to finish ' + q.n + '.', 'err'); return false; }
  delete p.ch.quests[qid]; p.ch.qdone[qid] = 1;
  w.giveXp(p, q.xp); p.ch.money += q.money; if (q.money) w.ev({ e: 'loot', to: p.id, txt: 'You receive ' + D.money(q.money) + '.', q: -1 });
  if (q.gear !== undefined) { const it = D.makeItem(w.rand, Math.max(q.lvl + 1, p.ch.lvl), q.gq || 1, q.gear || null, p.cls, null, { bind: 'bop' }); w.give(p, Object.assign({ k: 'gear' }, it)); }
  w.msg(p.id, 'Quest complete: ' + q.n + '.', 'quest');
  w.ev({ e: 'qdone', to: p.id, q: qid });
  return true;
}
function talkProgress(w, p, ty) {
  for (const qid of Object.keys(p.ch.quests || {})) {
    const q = D.QUESTS[qid]; if (!q) continue; const st = p.ch.quests[qid];
    q.obj.forEach((o, i) => {
      if (o.k !== 'talk' || o.npc !== ty || (st[i] || 0) >= o.n) return;
      st[i] = o.n; w.ev({ e: 'qp', to: p.id, txt: o.d + ': done', q: qid });
    });
    const done = q.obj.every((o, i) => (st[i] || 0) >= o.n);
    if (done && q.fin && q.obj.some(o => o.k === 'talk' && o.npc === ty)) finish(w, p, qid);
  }
}
const baseTalk = CMD.talk;
CMD.talk = function (w, p, m) {
  baseTalk(w, p, m);
  const t = w.ents.get(m.id);
  if (t && t.kind === 'npc' && p.ch && !p.dead && w.same(t, p) && d2(t, p) <= 100) talkProgress(w, p, t.ty);
};
World.talkProgress = talkProgress;

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
