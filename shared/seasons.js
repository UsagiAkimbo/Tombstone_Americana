// TOMBSTONE: AMERICANA - 0.72: seasons and weather, the shared core (docs/SEASONS.md "The shared core").
// - Seasons by the real date in Phoenix: spring Mar 20 - Jun 20, summer Jun 21 - Sep 21, autumn Sep 22 - Dec 20, winter
//   Dec 21 - Mar 19. Every map has a climate (desert, gulf, east, north, mountain, or indoor for dungeons, raids, rooms and
//   the cavern regions) and every climate its own look by season: how much snow lies, how far the leaves have turned,
//   how bare the branches are, how brown the grass, how many wildflowers are out, how wet the ground is. The look eases
//   from one season into the next over the first days of a season.
// - Weather: clear, cloudy, rain, storm, snow, fog or dust, worked out from the map and a 20-minute slot of time, so the
//   server and every page agree without talking. The server still tells each rider the weather of their map (me.wx), and
//   the page goes by that word when it has it. Snow falls only where the season's look lets snow lie, never in summer.
// - Season-only content: fish that join the catch of their waters, plants that are gather nodes kept hidden out of
//   season, and creatures that the world adds in season and takes away again (a check every 30 seconds, like the
//   holiday hosts). The data come from shared/seasons-fish.js, seasons-plants.js and seasons-creatures.js; any of them
//   may be missing and they may load in any order.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
World.tickHooks = World.tickHooks || []; World.meHooks = World.meHooks || []; World.initHooks = World.initHooks || [];
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; };
const u01 = (s) => hash(s) / 4294967296;
const clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const now = () => (D.now ? D.now() : Date.now());
const localDate = (ms) => (D.localDate ? D.localDate(ms) : new Date((ms == null ? now() : ms) + (D.TZ != null ? D.TZ : -7) * 3600e3));
const dayNum = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 864e5);

// ================= the calendar's seasons =================
D.SEASON_LIST = ['spring', 'summer', 'autumn', 'winter'];
D.SEASONS = {
  spring: { n: 'Spring', icon: '❀', from: [3, 20] },
  summer: { n: 'Summer', icon: '☀', from: [6, 21] },
  autumn: { n: 'Autumn', icon: '❦', from: [9, 22] },
  winter: { n: 'Winter', icon: '❄', from: [12, 21] },
};
// the season a day falls in, and how far through it (t 0..1)
function phaseOf(ms) {
  const L = localDate(ms), y = L.getUTCFullYear(), n = dayNum(y, L.getUTCMonth() + 1, L.getUTCDate());
  const st = (yy, s) => dayNum(yy, D.SEASONS[s].from[0], D.SEASONS[s].from[1]);
  // the starts around this day, in order: last year's winter, this year's four, next spring
  const marks = [[st(y - 1, 'winter'), 'winter'], [st(y, 'spring'), 'spring'], [st(y, 'summer'), 'summer'], [st(y, 'autumn'), 'autumn'], [st(y, 'winter'), 'winter'], [st(y + 1, 'spring'), 'spring']];
  for (let i = marks.length - 2; i >= 0; i--) if (n >= marks[i][0]) {
    const a = marks[i][0], b = marks[i + 1][0];
    const frac = (L.getUTCHours() * 3600 + L.getUTCMinutes() * 60 + L.getUTCSeconds()) / 86400;
    return { season: marks[i][1], t: (n - a + frac) / (b - a), day: n - a, days: b - a };
  }
  return { season: 'winter', t: 0.5, day: 0, days: 89 };
}
// asked often by every rider's page and sheet, so the answer for "now" is kept for a minute
let phT = -1, phV = null;
D.seasonPhase = function (ms) {
  if (ms == null) { const k = Math.floor(now() / 60000); if (k !== phT) { phT = k; phV = phaseOf(now()); } return { season: phV.season, t: phV.t }; }
  const p = phaseOf(ms); return { season: p.season, t: p.t };
};
D.seasonOf = (ms) => D.seasonPhase(ms).season;
D.seasonName = (s) => (D.SEASONS[s || D.seasonOf()] || D.SEASONS.spring).n;

// ================= climates =================
D.CLIMATE_LIST = ['desert', 'gulf', 'east', 'north', 'mountain', 'indoor'];
D.CLIMATE_NAMES = { desert: 'Desert', gulf: 'Gulf Coast', east: 'Eastern', north: 'Northern', mountain: 'High Country', indoor: 'Indoors' };
D.CLIMATES = {};
const CLIMATE_OF = {
  desert: ['zone', 'basin', 'phoenix', 'tombstone', 'deathvalley'],
  mountain: ['comstock'],
  gulf: ['nola', 'bayou', 'atchafalaya', 'delta', 'seaislands', 'okefenokee', 'altamaha', 'savannah', 'georgia'],
  north: ['minnesota', 'minneapolis', 'redriver', 'boundary', 'lakeshore', 'chicago', 'prairie'],
  // Mammoth Cave's town sits up top on the Kentucky sinkhole plain (its dungeon, the Echo Deep, is a room)
  east: ['hudson', 'nyc', 'pines', 'gettysburg', 'washington', 'wilderness', 'richmond', 'littleegypt', 'mammoth'],
};
for (const c in CLIMATE_OF) for (const m of CLIMATE_OF[c]) D.CLIMATES[m] = c;
// a map nobody named: rooms, dungeons, raids and cavern regions are indoors; any other map on the big map gets a climate
// from where it lies (it should be added to the table above)
const guessClimate = (m) => {
  const G = D.GEO && D.GEO[m]; if (!G || G.lat == null) return 'indoor';
  if (G.lon < -104) return G.lat > 38 ? 'mountain' : 'desert';
  if (G.lat < 33.5) return 'gulf';
  return G.lat > 42.5 ? 'north' : 'east';
};
D.climateOf = function (map) {
  if (typeof map !== 'string' || !map) return 'indoor';
  if (W.ROOMS && own(W.ROOMS, map)) return 'indoor';
  if (D.REGIONS && D.REGIONS[map] && D.REGIONS[map].under) return 'indoor';
  if (D.DUNGEONS) for (const k in D.DUNGEONS) if (D.DUNGEONS[k].map === map) return 'indoor';
  if (own(D.CLIMATES, map)) return D.CLIMATES[map];
  return (D.CLIMATES[map] = guessClimate(map));
};
D.isIndoor = (map, inst) => !!inst || D.climateOf(map) === 'indoor';

// ================= looks =================
// how each climate looks in each season: snow lying, leaves turned, branches bare, grass browned, wildflowers out
const Z = { snow: 0, autumn: 0, bare: 0, dry: 0, bloom: 0 };
const LOOKS = {
  north:    { spring: { bloom: 0.55, bare: 0.25, dry: 0.1 }, summer: { bloom: 0.3, dry: 0.15 }, autumn: { autumn: 0.9, bare: 0.3, dry: 0.35 }, winter: { snow: 0.85, bare: 0.9, dry: 0.5 } },
  east:     { spring: { bloom: 0.7, bare: 0.15 }, summer: { bloom: 0.25, dry: 0.1 }, autumn: { autumn: 0.85, bare: 0.2, dry: 0.3 }, winter: { snow: 0.4, bare: 0.85, dry: 0.45 } },
  mountain: { spring: { snow: 0.05, bloom: 0.4, bare: 0.1 }, summer: { bloom: 0.15, dry: 0.35 }, autumn: { autumn: 0.45, bare: 0.15, dry: 0.4 }, winter: { snow: 0.6, bare: 0.6, dry: 0.4 } },
  gulf:     { spring: { bloom: 0.6 }, summer: { bloom: 0.2, dry: 0.05 }, autumn: { autumn: 0.3, dry: 0.15 }, winter: { autumn: 0.35, bare: 0.3, dry: 0.45 } },   // mild: browned grass and turned cypress, no snow
  desert:   { spring: { bloom: 0.55 }, summer: { dry: 0.45 }, autumn: { dry: 0.25 }, winter: { dry: 0.15 } },
};
const BLEND = 0.15;   // the first 15 per cent of a season (about two weeks) eases out of the last one
const PREV = { spring: 'winter', summer: 'spring', autumn: 'summer', winter: 'autumn' };
function baseLook(map, ms) {
  const c = D.climateOf(map), out = { snow: 0, autumn: 0, bare: 0, dry: 0, bloom: 0, wet: 0 };
  if (c === 'indoor' || !LOOKS[c]) return out;
  const ph = D.seasonPhase(ms), cur = Object.assign({}, Z, LOOKS[c][ph.season]), prev = Object.assign({}, Z, LOOKS[c][PREV[ph.season]]);
  let f = ph.t >= BLEND ? 1 : ph.t / BLEND; f = f * f * (3 - 2 * f);
  for (const k in Z) out[k] = Math.round((prev[k] + (cur[k] - prev[k]) * f) * 1000) / 1000;
  return out;
}
D.seasonLook = function (map, ms) {
  const L = baseLook(map, ms); if (D.climateOf(map) === 'indoor') return L;
  // "now" (no time, or the calendar's now give or take a couple of seconds, as the page's glue passes D.now()) goes by
  // D.weatherNow, so online the ground is wet only when the server says it rains, whatever the page's own clock says
  const w = ms == null || Math.abs(ms - now()) < 2000 ? D.weatherNow(map) : D.weatherAt(map, ms);
  L.wet = w.k === 'rain' ? 0.45 + 0.5 * w.i : w.k === 'storm' ? 0.7 + 0.3 * w.i : w.k === 'fog' ? 0.2 : w.k === 'snow' ? 0.15 : 0;
  L.wet = Math.round(clamp01(L.wet) * 1000) / 1000;
  return L;
};

// ================= weather =================
D.WEATHER = {
  clear: { n: 'Clear', icon: '☀' },
  cloudy: { n: 'Cloudy', icon: '☁' },
  rain: { n: 'Rain', icon: '☂' },
  storm: { n: 'Thunderstorm', icon: '⚡' },
  snow: { n: 'Snow', icon: '❄' },
  fog: { n: 'Fog', icon: '≋' },
  dust: { n: 'Dust Storm', icon: '≈' },
};
D.WEATHER_KINDS = ['clear', 'cloudy', 'rain', 'storm', 'snow', 'fog', 'dust'];
D.WEATHER_SLOT = 20 * 60000;   // milliseconds: the weather changes at the edge of each 20-minute slot
D.WEATHER_KEEP = 0.35;         // the chance a slot keeps the weather of the slot before it
// the odds of each kind, by climate and season: [clear, cloudy, rain, storm, snow, fog, dust]
D.WEATHER_ODDS = {
  desert:   { spring: [60, 15, 4, 2, 0, 0, 19], summer: [55, 15, 5, 17, 0, 0, 8], autumn: [70, 15, 7, 4, 0, 0, 4], winter: [62, 20, 12, 2, 0, 2, 2] },   // spring dust, the summer monsoon
  gulf:     { spring: [38, 20, 22, 8, 0, 12, 0], summer: [35, 18, 22, 25, 0, 0, 0], autumn: [50, 20, 18, 6, 0, 6, 0], winter: [35, 25, 22, 3, 0, 15, 0] },
  north:    { spring: [40, 25, 25, 5, 3, 2, 0], summer: [50, 20, 14, 16, 0, 0, 0], autumn: [40, 28, 22, 3, 4, 3, 0], winter: [30, 25, 2, 0, 38, 5, 0] },
  east:     { spring: [38, 25, 25, 6, 0, 6, 0], summer: [48, 20, 16, 16, 0, 0, 0], autumn: [45, 25, 22, 3, 0, 5, 0], winter: [35, 28, 10, 0, 18, 9, 0] },
  mountain: { spring: [50, 20, 12, 4, 8, 0, 6], summer: [60, 15, 8, 12, 0, 0, 5], autumn: [58, 20, 10, 3, 5, 0, 4], winter: [48, 15, 0, 0, 32, 5, 0] },   // clear cold days
};
// how strong each kind runs: [lowest, highest]
const STRENGTH = { clear: [0, 0], cloudy: [0.3, 0.9], rain: [0.3, 1], storm: [0.6, 1], snow: [0.3, 1], fog: [0.4, 1], dust: [0.4, 1] };
function rawSlot(map, slot, season, climate) {
  const odds = (D.WEATHER_ODDS[climate] || D.WEATHER_ODDS.east)[season];
  let tot = 0; for (const v of odds) tot += v;
  let r = u01(map + '|wx|' + slot) * tot, k = 'clear';
  for (let j = 0; j < odds.length; j++) { r -= odds[j]; if (r < 0) { k = D.WEATHER_KINDS[j]; break; } }
  const [lo, hi] = STRENGTH[k];
  return { k, i: Math.round((lo + (hi - lo) * u01(map + '|wi|' + slot)) * 100) / 100 };
}
// snow only where the season lets snow lie, and never in summer; where it can't, the cloud gives rain instead
const settle = (wx, map, ms, season) => {
  if (wx.k === 'snow' && (season === 'summer' || baseLook(map, ms).snow <= 0.05)) return { k: 'rain', i: Math.min(wx.i, 0.7) };
  return wx;
};
const CLEAR = { k: 'clear', i: 0 };
function slotWeather(map, slot) {
  const climate = D.climateOf(map); if (climate === 'indoor') return CLEAR;
  const ms = slot * D.WEATHER_SLOT + D.WEATHER_SLOT / 2, season = D.seasonOf(ms);
  // some slots keep the weather of the one before, so rain and fog hang about for a while
  const src = u01(map + '|keep|' + slot) < D.WEATHER_KEEP ? slot - 1 : slot;
  const srcSeason = src === slot ? season : D.seasonOf(src * D.WEATHER_SLOT + D.WEATHER_SLOT / 2);
  return settle(rawSlot(map, src, srcSeason, climate), map, ms, season);
}
const wxCache = new Map(); let wxCacheSlot = null;
D.weatherAt = function (map, ms) {
  if (ms == null) ms = now();
  const slot = Math.floor(ms / D.WEATHER_SLOT), left = Math.max(1, Math.ceil(((slot + 1) * D.WEATHER_SLOT - ms) / 1000));
  // only the slot of "now" is kept (every rider's sheet asks for it); any other time is worked out fresh
  const nowSlot = Math.floor(now() / D.WEATHER_SLOT); if (nowSlot !== wxCacheSlot) { wxCache.clear(); wxCacheSlot = nowSlot; }
  let w = slot === nowSlot ? wxCache.get(map) : null; if (!w) { w = slotWeather(map, slot); if (slot === nowSlot) wxCache.set(map, w); }
  return { k: w.k, i: w.i, left };
};
// in the page: the server's word when it has one (C.me.wx, for the rider's own map); otherwise worked out here
D.weatherNow = function (map) {
  const me = (typeof C !== 'undefined' && C && C.me) ? C.me : null;
  if (me && me.wx && (map == null || me.map === map) && own(D.WEATHER, me.wx[0])) return { k: me.wx[0], i: +me.wx[1] || 0, left: +me.wx[2] || 0 };
  return D.weatherAt(map == null ? (me && me.map) || 'zone' : map);
};
D.weatherName = (k) => (D.WEATHER[k] || D.WEATHER.clear).n;
// what each rider is told: the weather of their map, [kind, intensity, seconds left]. Seconds left is rounded up to whole
// minutes so the rider's sheet (sent again only when something in it changes) doesn't change every second; the page can
// work the exact seconds out with D.weatherAt. In a dungeon, raid, room or any instance: clear. (Put first in the list:
// it reads nothing the others write, and three older tests rebuild me.party between hooks and look at the last one's.)
World.meHooks.unshift(function (w, p, me) {
  if (p.inst || D.climateOf(p.map) === 'indoor') { me.wx = ['clear', 0, 0]; return; }
  const x = D.weatherAt(p.map); me.wx = [x.k, x.i, Math.ceil(x.left / 60) * 60];
});

// ================= season-only content =================
D.SEASON_FISH = {}; D.SEASON_PLANTS = {}; D.SEASON_CREATURES = {};
const seasonsOf = (def) => def.season === 'all' ? D.SEASON_LIST.slice() : [].concat(def.season || []).filter(s => D.SEASON_LIST.includes(s));
// the maps a def names, or the maps of the climates it names (only those where `keep` says it can live)
function placesOf(def, keep) {
  let maps = [];
  if (Array.isArray(def.maps) && def.maps.length) maps = def.maps.filter(m => typeof m === 'string');
  else if (Array.isArray(def.climates) && def.climates.length) {
    const seen = new Set(Object.keys(D.CLIMATES).concat(Object.keys(D.GEO || {})));
    for (const m of seen) if (def.climates.includes(D.climateOf(m))) maps.push(m);
  }
  return maps.filter((m, i) => maps.indexOf(m) === i && D.climateOf(m) !== 'indoor' && (!keep || keep(m))).sort();
}
const checkDef = (def, what) => {
  if (!def || typeof def.id !== 'string' || !/^[a-z0-9_]+$/.test(def.id)) throw new Error(what + ' needs a lowercase id: ' + (def && def.id));
  if (!seasonsOf(def).length) throw new Error(what + ' ' + def.id + ': season must be spring, summer, autumn, winter, a list of them, or all');
};
// in season (and, given a map, in place)
D.seasonContentOn = function (def, ms, map) {
  if (!def) return false;
  if (!seasonsOf(def).includes(D.seasonOf(ms))) return false;
  if (map != null) return (def._maps || placesOf(def)).includes(map);
  return true;
};
const inSeasonNow = (def) => D.seasonContentOn(def);

// ---------- fish: they join the catch table of their waters while in season ----------
// D.WATERS[map] is [table, tier]; the table entry becomes a getter that adds the fish in season (fishing reads it each cast)
const hooked = {};
function hookWater(map) {
  const A = D.WATERS && D.WATERS[map]; if (!A || hooked[map] === A) return;
  let base = A[0], key = '', merged = base;
  Object.defineProperty(A, 0, {
    configurable: true, enumerable: true,
    get() {
      const on = [];
      // in season, in these waters, and (for a fish that names one) in its weather: the weather of this map right now,
      // the same word the rider is told (me.wx), worked out where the cast is (the server, or the page's own solo world)
      let wk = null;
      for (const id in D.SEASON_FISH) {
        const F = D.SEASON_FISH[id]; if (!F._maps.includes(map) || !inSeasonNow(F)) continue;
        if (F._wx) { if (wk == null) wk = D.weatherAt(map).k; if (!F._wx.includes(wk)) continue; }
        on.push(id);
      }
      const k = on.join(','); if (k !== key) { key = k; merged = Object.assign({}, base); for (const id of on) merged[id] = D.SEASON_FISH[id].w; }
      return k ? merged : base;
    },
    set(v) { base = v; key = '\u0000'; },
  });
  hooked[map] = A;
}
D.addSeasonFish = function (def) {
  checkDef(def, 'season fish');
  const id = def.id.replace(/^f_/, '');
  if (!Array.isArray(def.lb) || def.lb.length !== 2 || !(def.lb[0] > 0) || !(def.lb[1] >= def.lb[0])) throw new Error('season fish ' + id + ': lb is [low, high] pounds');
  const F = Object.assign({}, def, { id, w: def.w > 0 ? def.w : 2, v: def.v > 0 ? def.v : 5 });
  // weather: optional, a kind or a list of kinds; the fish bites only while its map has that weather
  F._wx = null;
  if (def.weather != null) {
    const wx = [].concat(def.weather);
    if (!wx.length || !wx.every(k => own(D.WEATHER, k))) throw new Error('season fish ' + id + ': weather must be one of ' + D.WEATHER_KINDS.join(', ') + ' (or a list of them)');
    F._wx = wx;
  }
  F._maps = placesOf(F, (m) => !!(D.WATERS && D.WATERS[m]));
  D.FISH['f_' + id] = { n: F.n, lb: [F.lb[0], F.lb[1]], v: F.v, season: seasonsOf(F), d: F.d || '' };
  if (F._wx) D.FISH['f_' + id].weather = F._wx.slice();
  D.MATS['f_' + id] = { n: F.n, v: F.v, icon: '🐟', col: F.col || '#8ab0c0', food: 1, as: 'fish', fish: 1, season: seasonsOf(F), d: F.d || '' };
  D.SEASON_FISH[id] = F;
  for (const m of F._maps) hookWater(m);
  return F;
};

// ---------- plants: gather nodes beside each map's own herb patches, hidden out of season ----------
// one node type per plant and map (so the foraging skill it asks follows the region); the material is one for all maps
const herbAreas = (map) => W.NODES.filter(n => (n[5] || 'zone') === map && !String(n[0]).startsWith('ss_') && D.NODE_TYPES[n[0]] && D.NODE_TYPES[n[0]].prof === 'foraging');
function regionReq(map) {
  const reqs = herbAreas(map).map(n => D.NODE_TYPES[n[0]].req || 1);
  if (reqs.length) return Math.max(1, Math.round((Math.min(...reqs) + Math.max(...reqs)) / 2 / 5) * 5);
  const R = D.REGIONS && D.REGIONS[map]; return R && R.lvl ? Math.max(1, R.lvl[0] * 5) : 1;
}
D.addSeasonPlant = function (def) {
  checkDef(def, 'season plant');
  if (D.SEASON_PLANTS[def.id]) return D.SEASON_PLANTS[def.id];
  const Mt = def.mat || {};
  const P = Object.assign({}, def, { count: def.count > 0 ? def.count | 0 : 4 });
  // a map with no herb patches of its own (the Brimstone Basin) can still have the plant at spots the def gives:
  // at: { map: [[x, z, r], ...] }, with the foraging skill it asks in reqAt: { map: n } (otherwise the region's)
  const spotsAt = (m) => (P.at && Array.isArray(P.at[m]) ? P.at[m].filter(s => Array.isArray(s) && isFinite(s[0]) && isFinite(s[1])) : []);
  P._maps = placesOf(P, (m) => herbAreas(m).length > 0 || spotsAt(m).length > 0);
  D.MATS[P.id] = { n: Mt.n || P.n, v: Mt.v > 0 ? Mt.v : 8, icon: Mt.icon || '❦', col: Mt.col || P.col || '#a8c070', as: Mt.as || 'sage', d: Mt.d || P.d || '', season: seasonsOf(P) };
  P._types = {};
  for (const map of P._maps) {
    const ty = 'ss_' + P.id + '_' + map, req = typeof P.req === 'number' ? P.req : P.reqAt && P.reqAt[map] > 0 ? P.reqAt[map] | 0 : regionReq(map);
    D.NODE_TYPES[ty] = { n: P.n, prof: 'foraging', req, mat: P.id, amt: P.amt || [1, 2], reg: map, model: P.model || null, season: P.id };
    P._types[map] = ty;
    // the def's own spots on this map, if it gives any
    const spots = spotsAt(map);
    if (spots.length) {
      let left = P.count;
      spots.forEach((s, j) => { const n = j === spots.length - 1 ? left : Math.ceil(P.count / spots.length); left -= n; if (n > 0) W.NODES.push([ty, s[0], s[1], Math.max(6, s[2] || 12), n, map]); });
      continue;
    }
    // a patch or two beside the map's own herb patches, a little way off so the bushes don't overlap
    const areas = herbAreas(map).slice().sort((a, b) => hash(P.id + a.join()) - hash(P.id + b.join())).slice(0, 2);
    let left = P.count;
    areas.forEach((a, j) => {
      const n = j === areas.length - 1 ? left : Math.ceil(P.count / areas.length); left -= n; if (n <= 0) return;
      const ang = u01(P.id + '|' + map + '|' + j) * 6.283, d = a[3] * 0.5 + 6;
      W.NODES.push([ty, Math.round((a[1] + Math.cos(ang) * d) * 10) / 10, Math.round((a[2] + Math.sin(ang) * d) * 10) / 10, Math.max(10, Math.round(a[3] * 0.5)), n, map]);
    });
  }
  D.SEASON_PLANTS[P.id] = P;
  return P;
};

// ---------- creatures: added in season, taken away out of it ----------
// a map's level range: its region's, or, for the Reach and the basin, what lives there
function mapLevels(map) {
  const R = D.REGIONS && D.REGIONS[map]; if (R && R.lvl) return [R.lvl[0], R.lvl[1]];
  let lo = Infinity, hi = -Infinity;
  for (const s of W.SPAWNS) { if ((s[5] || 'zone') !== map) continue; const M = D.MOBS[s[0]]; if (!M || !M.lvl || M.boss || M.elite || M.rare || M.critter || M.named) continue; lo = Math.min(lo, M.lvl[0]); hi = Math.max(hi, M.lvl[1]); }
  return lo <= hi ? [lo, hi] : [1, 10];
}
D.addSeasonCreature = function (def) {
  checkDef(def, 'season creature');
  if (D.MOBS[def.id] && !D.MOBS[def.id].seasonal) throw new Error('season creature ' + def.id + ': that id is taken');
  const K = Object.assign({}, def, { count: def.count > 0 ? def.count | 0 : 4 });
  K._maps = placesOf(K, (m) => !!(W.STARTS && W.STARTS[m]) || W.SPAWNS.some(s => (s[5] || 'zone') === m));
  K._lv = {};
  let lo = Infinity, hi = -Infinity;
  for (const m of K._maps) {
    const L = K.critter ? [1, 1] : Array.isArray(K.lvl) ? [K.lvl[0], K.lvl[1]] : mapLevels(m);
    K._lv[m] = L; lo = Math.min(lo, L[0]); hi = Math.max(hi, L[1]);
  }
  if (!(lo <= hi)) { lo = 1; hi = 1; }
  const skip = { id: 1, season: 1, maps: 1, climates: 1, count: 1, lvl: 1, at: 1, _maps: 1, _lv: 1 };
  const M = { n: K.n, kind: K.kind || 'beast', lvl: [lo, hi], model: K.model || 'wolf', col: K.col != null ? K.col : 0x8a7a6a, speed: 1.1, atk: 2.0, social: K.critter ? 0 : 10, aggro: 0 };
  for (const k in K) if (!skip[k] && K[k] !== undefined) M[k] = K[k];
  if (M.beast && !M.beastLen) M.beastLen = K.len || 2;
  if (K.critter) Object.assign(M, { critter: 1, hpMul: 0.08, dmgMul: 0.05, noloot: true, social: 0 }, K.hpMul ? { hpMul: K.hpMul } : {});
  M.seasonal = 1; M.season = seasonsOf(K);
  D.MOBS[K.id] = M;
  if (D.MEAT && M.kind === 'beast' && !M.critter && !D.MEAT[K.id]) D.MEAT[K.id] = lo >= 10 ? 'houndrib' : 'coymeat';
  D.SEASON_CREATURES[K.id] = K;
  return K;
};
// where a creature lives on a map: the def's own spot, or near a spawn of ordinary wildlife of the map's level
function spotsFor(K, map) {
  if (K.at && Array.isArray(K.at[map])) return [K.at[map]];
  const L = K._lv[map];
  const ok = W.SPAWNS.filter(s => (s[5] || 'zone') === map && D.MOBS[s[0]] && !D.MOBS[s[0]].boss && !D.MOBS[s[0]].elite && !D.MOBS[s[0]].rare && !D.MOBS[s[0]].named && !D.MOBS[s[0]].seasonal &&
    (K.critter ? D.MOBS[s[0]].critter : !D.MOBS[s[0]].critter && D.MOBS[s[0]].lvl && D.MOBS[s[0]].lvl[1] >= L[0] && D.MOBS[s[0]].lvl[0] <= L[1]));
  const pool = ok.length ? ok : W.SPAWNS.filter(s => (s[5] || 'zone') === map);
  if (!pool.length) { const s = W.STARTS && W.STARTS[map]; return s ? [[s.x + 60, s.z + 60, 30]] : []; }
  return pool.slice().sort((a, b) => hash(K.id + a.join()) - hash(K.id + b.join())).slice(0, 2).map(s => {
    const ang = u01(K.id + '|' + map + '|' + s.join()) * 6.283, d = s[3] * 0.4 + 8;
    return [s[1] + Math.cos(ang) * d, s[2] + Math.sin(ang) * d, Math.max(10, s[3] * 0.6)];
  });
}
function spawnCreature(w, K, map, k) {
  const spots = w._ssSpots[K.id + '|' + map] || (w._ssSpots[K.id + '|' + map] = spotsFor(K, map)); if (!spots.length) return null;
  const sp = spots[k % spots.length], r = D.rng(hash(K.id + '|' + map + '|' + k + '|' + Math.floor(w.t)) || 1);
  let x, z, tries = 0;
  do { const a = r() * 6.283, d = Math.sqrt(r()) * sp[2]; x = sp[0] + Math.cos(a) * d; z = sp[1] + Math.sin(a) * d; } while ((W.blocked(x, z, 2, map) || (W.deepAt && W.deepAt(map, x, z))) && ++tries < 20);
  const e = w.spawnMob(K.id, map, 0, x, z, r), L = K._lv[map];
  e.lvl = L[0] + Math.floor(r() * (L[1] - L[0] + 1)); w.mobStats(e); e.hp = e.mhp; e.ssn = K.id;
  return e;
}
// a season creature that dies near the end of its season doesn't stand up again once the season is over (its 28-second
// respawn can come before the next check); the next check takes the body away
const baseMobDead = World.prototype.mobDead;
World.prototype.mobDead = function (e, dt) { if (e.ssn && D.SEASON_CREATURES[e.ssn] && !inSeasonNow(D.SEASON_CREATURES[e.ssn])) return; return baseMobDead.call(this, e, dt); };
D.SEASON_CHECK = 30;   // seconds between the world's looks at what is in season
function seasonCheck(w) {
  w._ss = w._ss || new Map(); w._ssSpots = w._ssSpots || {};
  // creatures: top up those in season, take away those out of it (not while they're fighting)
  for (const id in D.SEASON_CREATURES) {
    const K = D.SEASON_CREATURES[id], on = inSeasonNow(K);
    for (const map of K._maps) {
      const key = id + '|' + map; let list = (w._ss.get(key) || []).filter(e => w.ents.get(e.id) === e);
      if (on) { for (let k = 0; list.length < K.count && k < K.count * 2; k++) { const e = spawnCreature(w, K, map, list.length + k * 7); if (!e) break; list.push(e); } }
      else list = list.filter(e => { if (!e.dead && (e.inCombat || e.combat > 0)) return true; w.remove(e); return false; });
      w._ss.set(key, list);
    }
  }
  // plants: the nodes of a plant out of season stay picked (the node respawn in shared/prof.js waits 45 s after offAt)
  for (const e of w._ssNodes || []) {
    const N = D.NODE_TYPES[e.ty], P = N && D.SEASON_PLANTS[N.season]; if (!P) continue;
    if (inSeasonNow(P)) { if (e.ssOff) { e.ssOff = false; e.offAt = w.t - 46; } }
    else if (!e.ssOff) { e.ssOff = true; e.on = false; e.offAt = Infinity; }
  }
}
D.seasonCheck = seasonCheck;
World.initHooks.push(function (w) {
  w._ssNodes = (w.nodes || []).filter(e => D.NODE_TYPES[e.ty] && D.NODE_TYPES[e.ty].season);
  w._ssT = w.t + D.SEASON_CHECK; seasonCheck(w);
});
World.tickHooks.push(function (w) { if (!(w.t < w._ssT)) { w._ssT = w.t + D.SEASON_CHECK; seasonCheck(w); } });

if (typeof module !== 'undefined') module.exports = { D };
})(typeof window !== 'undefined' ? window : globalThis);
