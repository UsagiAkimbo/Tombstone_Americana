// 0.72 seasons and weather, QA's extra world checks (role 25), the edges tools/seasons.js leaves alone:
// - the calendar: New Year inside winter, every season edge at Phoenix local midnight (UTC-7 all year, no daylight
//   saving), the leap day, and a brute-force check of the season of every few hours of seven years against a plain
//   month-and-day rule;
// - the weather: slot edges to the millisecond, the "now" cache against a fresh answer, me.wx at the edges and when the
//   calendar jumps, every map on the big map and every dungeon, raid and room with a climate, indoors always clear, and
//   every 20-minute slot of a year on every outdoor map: no snow in summer, none in the desert or on the Gulf, snow only
//   where it can lie;
// - the season content with the real content files: plants that can't be picked out of season by any route, creatures
//   kept through a real fight and taken after it, killed ones that don't come back once the season is over, the two
//   weather fish (storm only, fog only) in real casts, season materials and dishes through a save and a load in a fresh
//   process in every season, the 0.71 holidays beside the seasons, the weather perks (shared/weather-play.js) only in
//   their weather and never stacked, and a change of D.CAL_NOW picked up within one season check.
// Usage: node tools/seasons-qa.js <project folder>
const base = require('path').resolve(process.argv[2] || '.');
const fs = require('fs'), cp = require('child_process');
const S = require(base + '/shared/sim.js');
const SHARED_RE = /require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g;
const files = (fs.readFileSync(base + '/server/server.js', 'utf8').match(SHARED_RE) || []).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) if (f !== 'host') require(base + '/shared/' + f + '.js');
for (const f of ['seasons', 'seasons-fish', 'seasons-plants', 'seasons-creatures', 'weather-play']) if (!files.includes(f)) require(base + '/shared/' + f + '.js');
const H = require(base + '/shared/host.js');
const { World, D, W } = S;
const CMD = World.commands;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const at = (y, m, d, h, mi, s) => Date.UTC(y, m - 1, d, (h == null ? 12 : h) + 7, mi || 0, s || 0);   // Phoenix local time
const setNow = (ms) => { D.CAL_NOW = ms; };
const SL = D.WEATHER_SLOT;
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// ================= the calendar =================
// New Year: winter carries on, the phase keeps climbing, the look doesn't jump
{
  const ye = [at(2026, 12, 31, 23, 59, 59) + 999, at(2027, 1, 1, 0, 0), at(2027, 12, 31, 23, 59, 59) + 999, at(2028, 1, 1, 0, 0)];
  const ph = ye.map(ms => D.seasonPhase(ms));
  ok(ph.every(p => p.season === 'winter') && ph[1].t > ph[0].t && ph[1].t - ph[0].t < 1e-4 && ph[3].t > ph[2].t && ph[0].t > 0.1 && ph[0].t < 0.13,
    'Dec 31 23:59:59.999 to Jan 1 00:00 in Phoenix is winter both sides and the phase just keeps climbing (' + ph.map(p => p.t.toFixed(5)).join(', ') + ')');
  const l0 = D.seasonLook('minneapolis', ye[0]), l1 = D.seasonLook('minneapolis', ye[1]);
  ok(['snow', 'autumn', 'bare', 'dry', 'bloom'].every(k => Math.abs(l0[k] - l1[k]) < 0.002) && l0.snow >= 0.7, 'the look doesn\'t jump at New Year (Minneapolis snow ' + l0.snow + ' then ' + l1.snow + ')');
}
// every season edge at local midnight, 2026 to 2031: a millisecond before is the old season, midnight is the new one
{
  const E = [[3, 20, 'winter', 'spring'], [6, 21, 'spring', 'summer'], [9, 22, 'summer', 'autumn'], [12, 21, 'autumn', 'winter']];
  const bad = [];
  for (let y = 2026; y <= 2031; y++) for (const [m, d, a, b] of E) {
    const mid = at(y, m, d, 0, 0);
    if (D.seasonOf(mid - 1) !== a || D.seasonOf(mid) !== b) bad.push(y + '-' + m + '-' + d);
    const p = D.seasonPhase(mid); if (!(p.t >= 0 && p.t < 0.001)) bad.push(y + '-' + m + '-' + d + ' t' + p.t);
    const q = D.seasonPhase(mid - 1); if (!(q.t > 0.999 && q.t <= 1)) bad.push(y + '-' + m + '-' + d + ' t-1 ' + q.t);
  }
  ok(!bad.length, 'every season turns exactly at Phoenix midnight, 24 edges over six years (a millisecond before: the old season, phase near 1; midnight: the new one, phase 0)' + (bad.length ? ': ' + bad.join(' ') : ''));
  // no daylight saving: the summer and winter edges are both at 07:00 UTC; midnight UTC on Mar 20 is still Mar 19 in Phoenix
  ok(D.seasonOf(Date.UTC(2027, 5, 21, 6, 59, 59, 999)) === 'spring' && D.seasonOf(Date.UTC(2027, 5, 21, 7)) === 'summer' && D.seasonOf(Date.UTC(2027, 11, 21, 6, 59, 59, 999)) === 'autumn' && D.seasonOf(Date.UTC(2027, 11, 21, 7)) === 'winter' &&
    D.seasonOf(Date.UTC(2027, 2, 20, 0)) === 'winter' && D.seasonOf(Date.UTC(2027, 2, 20, 6, 59)) === 'winter' && D.TZ === -7, 'Phoenix keeps UTC-7 all year: the June and December edges are both at 07:00 UTC (no daylight saving shifts them)');
}
// the leap day
{
  const f28 = D.seasonPhase(at(2028, 2, 28, 12)), f29 = D.seasonPhase(at(2028, 2, 29, 12)), m1 = D.seasonPhase(at(2028, 3, 1, 12)), late = D.seasonPhase(at(2028, 2, 29, 23, 59, 59));
  const step1 = f29.t - f28.t, step2 = m1.t - f29.t;
  ok([f28, f29, m1, late].every(p => p.season === 'winter') && Math.abs(step1 - 1 / 90) < 1e-6 && Math.abs(step2 - 1 / 90) < 1e-6 && D.seasonOf(at(2028, 3, 20, 0, 0)) === 'spring' && D.seasonOf(at(2028, 3, 19, 23, 59)) === 'winter',
    'Feb 29, 2028 is an ordinary winter day: the 2027-28 winter is 90 days and the phase steps 1/90 a day across it; spring still starts Mar 20');
  const f29b = D.seasonPhase(at(2027, 3, 1, 12)).t - D.seasonPhase(at(2027, 2, 28, 12)).t;
  ok(Math.abs(f29b - 1 / 89) < 1e-6, 'in an ordinary year that winter is 89 days (Feb 28 to Mar 1 is one step of 1/89)');
}
// brute force: every 7 hours from 2026 to 2032 against a plain rule on the Phoenix month and day
{
  const rule = (ms) => { const L = new Date(ms - 7 * 3600e3), md = (L.getUTCMonth() + 1) * 100 + L.getUTCDate(); return md >= 1221 || md < 320 ? 'winter' : md < 621 ? 'spring' : md < 922 ? 'summer' : 'autumn'; };
  let n = 0, bad = 0, badT = 0, first = '';
  for (let ms = Date.UTC(2026, 0, 1); ms < Date.UTC(2033, 0, 1); ms += 7 * 3600e3 + 13 * 60e3) {
    n++; const p = D.seasonPhase(ms);
    if (p.season !== rule(ms)) { bad++; if (!first) first = new Date(ms).toISOString() + ' ' + p.season + ' vs ' + rule(ms); }
    if (!(p.t >= 0 && p.t < 1)) badT++;
  }
  ok(!bad && !badT, 'the season of ' + n + ' moments over seven years matches the month-and-day rule, phase always in [0, 1)' + (bad ? ': ' + bad + ' wrong, first ' + first : '') + (badT ? ', ' + badT + ' bad phases' : ''));
}

// ================= weather slots =================
const OUTDOOR = [...new Set([...Object.keys(D.GEO), ...Object.keys(W.STARTS)])].filter(m => D.climateOf(m) !== 'indoor');
{
  // a season edge never splits a slot (Phoenix midnight is 07:00 UTC, and 20 minutes divides the hour)
  ok([at(2027, 3, 20, 0), at(2027, 6, 21, 0), at(2027, 9, 22, 0), at(2027, 12, 21, 0), at(2028, 1, 1, 0)].every(ms => ms % SL === 0), 'Phoenix midnight always falls on a slot edge, so no slot straddles two seasons or two days');
  setNow(at(2025, 5, 5));   // far from the slots below, so these are worked out fresh
  const s0 = Math.floor(at(2027, 2, 3, 9) / SL); let edgeOk = true, leftOk = true;
  for (const m of OUTDOOR) for (let s = s0; s < s0 + 30; s++) {
    const a = D.weatherAt(m, s * SL), b = D.weatherAt(m, s * SL + SL - 1), c = D.weatherAt(m, s * SL - 1), pv = D.weatherAt(m, (s - 1) * SL + 5);
    if (a.k !== b.k || a.i !== b.i || c.k !== pv.k || c.i !== pv.i) edgeOk = false;
    if (a.left !== SL / 1000 || b.left !== 1 || c.left !== 1) leftOk = false;
  }
  ok(edgeOk, 'the first and last millisecond of a slot give the same weather, and the millisecond before belongs to the slot before (' + OUTDOOR.length + ' maps, 30 slots)');
  ok(leftOk, 'left is ' + SL / 1000 + ' seconds exactly at a slot\'s first millisecond and 1 (never 0) at its last');
  // the answer kept for "now" is the same as the one worked out fresh
  const fresh = {}; for (const m of OUTDOOR) fresh[m] = D.weatherAt(m, s0 * SL + 777);
  setNow(s0 * SL + 777); const cached = OUTDOOR.every(m => { const x = D.weatherAt(m), y = D.weatherAt(m); return x.k === fresh[m].k && x.i === fresh[m].i && y.k === x.k; });
  setNow(s0 * SL + SL - 1); const cached2 = OUTDOOR.every(m => D.weatherAt(m).k === fresh[m].k && D.weatherAt(m).left === 1);
  setNow((s0 + 1) * SL); const moved = OUTDOOR.every(m => { const x = D.weatherAt(m), y = D.weatherAt(m, (s0 + 1) * SL + 3); return x.k === y.k && x.i === y.i && x.left === SL / 1000; });
  ok(cached && cached2 && moved, 'the weather kept for "now" matches the fresh answer through the slot, and moves to the next slot the moment the calendar does');
  // me.wx at the edges
  const w0 = new World({ online: true }), h0 = new H.Host(w0);
  const ch = w0.newChar('gunslinger', 'Edgy', 'settler'); ch.zone = 'chicago'; const p = w0.addPlayer(ch);
  setNow(s0 * SL); const e1 = h0.meState(p).wx.slice(); setNow(s0 * SL + SL - 1); const e2 = h0.meState(p).wx.slice(); setNow((s0 + 1) * SL); const e3 = h0.meState(p).wx.slice();
  const x3 = D.weatherAt('chicago', (s0 + 1) * SL);
  ok(e1[2] === SL / 1000 && e2[2] === 60 && e1[0] === e2[0] && e3[0] === x3.k && e3[1] === x3.i && e3[2] === SL / 1000, 'me.wx says ' + e1[2] + ' s at a slot\'s first millisecond, 60 s at its last, and the next slot\'s weather the moment it starts ([' + e1 + '] [' + e2 + '] [' + e3 + '])');
  // a calendar jump of months: the word follows at once
  setNow(at(2027, 7, 10, 15)); const j = h0.meState(p).wx, xj = D.weatherAt('chicago');
  ok(j[0] === xj.k && j[1] === xj.i, 'a jump of the calendar by months changes the rider\'s word on the next sheet');
}

// ================= climates =================
{
  const geo = Object.keys(D.GEO), bad = geo.filter(m => !D.CLIMATE_LIST.includes(D.climateOf(m)));
  ok(!bad.length, 'every one of the ' + geo.length + ' maps in D.GEO has a climate' + (bad.length ? ' (not: ' + bad.join(', ') + ')' : ''));
  const guessed = geo.concat(Object.keys(W.STARTS), Object.keys(D.REGIONS || {})).filter(m => D.climateOf(m) !== 'indoor' && !(CLIMATE_TABLE_HAS(m)));
  function CLIMATE_TABLE_HAS(m) { return own(D.CLIMATES, m) && [].concat(...Object.values({ desert: 'zone basin phoenix tombstone deathvalley', mountain: 'comstock', gulf: 'nola bayou atchafalaya delta seaislands okefenokee altamaha savannah georgia', north: 'minnesota minneapolis redriver boundary lakeshore chicago prairie', east: 'hudson nyc pines gettysburg washington wilderness richmond littleegypt mammoth' }).map(s => s.split(' '))).includes(m); }
  ok(!guessed.length, 'no outdoor map gets its climate by guessing from lat/lon: all are in the contract\'s table' + (guessed.length ? ' (guessed: ' + [...new Set(guessed)].map(m => m + '=' + D.climateOf(m)).join(', ') + ')' : ''));
  const indoor = [...new Set([...Object.keys(W.ROOMS || {}), ...Object.values(D.DUNGEONS).map(d => d.map), ...Object.keys(D.REGIONS).filter(m => D.REGIONS[m].under), ...geo.filter(m => !OUTDOOR.includes(m))])];
  ok(indoor.every(m => D.climateOf(m) === 'indoor' && D.isIndoor(m, 0)) && OUTDOOR.every(m => D.isIndoor(m, 7)), 'every dungeon, raid, room and cavern (' + indoor.length + ') is indoors, and any instance of an outdoor map counts as indoors');
  let clear = true, flat = true; const s0 = Math.floor(at(2027, 1, 1, 0) / SL);
  for (const m of indoor) for (let s = s0; s < s0 + 26280; s += 37) {
    const x = D.weatherAt(m, s * SL + 9); if (x.k !== 'clear' || x.i !== 0) clear = false;
    if (s % 370 === 0) { const L = D.seasonLook(m, s * SL + 9); if (L.snow || L.autumn || L.bare || L.dry || L.bloom || L.wet) flat = false; }
  }
  ok(clear && flat, 'indoors it is clear in every slot sampled through a whole year, and the look is all zero');
  // a rider in a dungeon, or in an instance of a rainy map, is told clear
  const w1 = new World({ online: true }), h1 = new H.Host(w1);
  const ch = w1.newChar('gunslinger', 'Roofed', 'settler'); ch.zone = 'nola'; const p = w1.addPlayer(ch);
  let rs = s0; while (!['rain', 'storm'].includes(D.weatherAt('nola', rs * SL + 5).k)) rs++;
  setNow(rs * SL + 5);
  const out = h1.meState(p).wx.slice(); p.inst = 4; const inI = h1.meState(p).wx.slice(); p.inst = 0; p.map = 'echodeep'; const inD = h1.meState(p).wx.slice(); p.map = 'nola';
  ok(['rain', 'storm'].includes(out[0]) && inI[0] === 'clear' && inI[1] === 0 && inD[0] === 'clear' && inD[1] === 0, 'while it rains on New Orleans (' + out[0] + '), a rider in an instance or in a dungeon is told clear');
}

// ================= a year of weather on every outdoor map =================
{
  const s0 = Math.floor(at(2027, 1, 1, 0) / SL), s1 = Math.floor(at(2028, 4, 1, 0) / SL);   // 15 months, the leap winter included
  const edgeLie = []; let summerSnow = 0, warmSnow = 0, noLie = 0, badI = 0, badK = 0, n = 0; const ex = [];
  const R = { clear: [0, 0], cloudy: [0.3, 0.9], rain: [0.3, 1], storm: [0.6, 1], snow: [0.3, 1], fog: [0.4, 1], dust: [0.4, 1] };
  for (const m of OUTDOOR) {
    const c = D.climateOf(m);
    for (let s = s0; s < s1; s++) {
      const ms = s * SL + 1, x = D.weatherAt(m, ms); n++;
      if (!D.WEATHER_KINDS.includes(x.k)) { badK++; continue; }
      if (!(x.i >= R[x.k][0] - 1e-9 && x.i <= R[x.k][1] + 1e-9)) badI++;
      if (x.k !== 'snow') continue;
      const sea = D.seasonOf(ms);
      if (sea === 'summer') { summerSnow++; if (ex.length < 3) ex.push(m + ' ' + new Date(ms).toISOString()); }
      if (c === 'desert' || c === 'gulf') { warmSnow++; if (ex.length < 3) ex.push(m + ' ' + new Date(ms).toISOString()); }
      if (!(D.seasonLook(m, s * SL + SL / 2).snow > 0.05)) noLie++;   // the core judges a slot at its middle
      else if (!(D.seasonLook(m, ms).snow > 0.05)) edgeLie.push(m + ' ' + new Date(ms).toISOString().slice(0, 16));
    }
  }
  ok(!summerSnow && !warmSnow, 'no snow in any summer slot, and never in the desert or on the Gulf (' + n + ' slots: every 20 minutes for 15 months on ' + OUTDOOR.length + ' maps)' + (ex.length ? ': ' + ex.join('; ') : ''));
  ok(!noLie, 'snow falls only where the season lets it lie (look snow > 0.05 at the slot\'s middle, where the core judges it)' + (noLie ? ': ' + noLie + ' slots break it' : ''));
  console.log('NOTE ' + edgeLie.length + ' snow slot(s) start a few minutes before the look passes 0.05 (look 0.050 at the first minute, 0.051 by the middle): ' + edgeLie.join(', ') + ' (harmless)');
  ok(!badK && !badI, 'every slot is one of the seven kinds at its contract strength' + (badK + badI ? ' (' + badK + ' bad kinds, ' + badI + ' bad strengths)' : ''));
}

// ================= the season content, with the real content files =================
setNow(at(2027, 1, 15));
const w = new World({ online: true }); const host = new H.Host(w);
const evs = []; const ev0 = w.ev.bind(w); w.ev = (e) => { evs.push(e); return ev0(e); };
const msgs = {}; const m0 = w.msg.bind(w); w.msg = (id, t, k) => { (msgs[id] = msgs[id] || []).push(t); return m0(id, t, k); };
let seq = 0;
const mk = (zone, lvl, cls) => { const ch = w.newChar(cls || 'gunslinger', 'Qa' + String.fromCharCode(97 + (seq % 26)) + String.fromCharCode(97 + ((seq++ / 26) | 0)), 'settler'); ch.zone = zone; ch.lvl = lvl || 30; ch.money = 50000; ch.prof = ch.prof || { prospecting: 1, foraging: 1, skinning: 1 }; const p = w.addPlayer(ch, {}); p.hp = p.mhp; return p; };
const run = (sec, dt) => { dt = dt || 0.1; for (let i = 0; i < Math.round(sec / dt); i++) w.tick(dt); };
const live = (id) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.ty === id);
const liveSsn = () => [...w.ents.values()].filter(e => e.kind === 'mob' && e.ssn);
const MID = { spring: at(2027, 5, 1), summer: at(2027, 8, 1), autumn: at(2027, 11, 1), winter: at(2027, 1, 20) };
const seasonsOf = (def) => def.season === 'all' ? D.SEASON_LIST.slice() : [].concat(def.season);

// ---------- plants ----------
{
  const nodesOf = (pid) => w.nodes.filter(e => D.NODE_TYPES[e.ty] && D.NODE_TYPES[e.ty].season === pid);
  let right = true; const tally = [];
  for (const s of D.SEASON_LIST) {
    setNow(MID[s]); D.seasonCheck(w); run(1);
    for (const pid in D.SEASON_PLANTS) { const on = seasonsOf(D.SEASON_PLANTS[pid]).includes(s), ns = nodesOf(pid); if (!ns.length || !ns.every(e => e.on === on)) right = false; }
    tally.push(s + ' ' + w._ssNodes.filter(e => e.on).length);
  }
  ok(right && Object.keys(D.SEASON_PLANTS).length >= 8, 'each of the ' + Object.keys(D.SEASON_PLANTS).length + ' season plants is out in its own season and hidden in the other three (nodes out: ' + tally.join(', ') + ')');
  // out of season: no route picks one
  setNow(MID.summer); D.seasonCheck(w);
  const wg = nodesOf('sp_wintergreen'), node = wg[0], p = mk(node.map, 40); p.map = node.map; p.x = node.x + 1; p.z = node.z; p.ch.prof.foraging = 300;
  run(60);   // past the 45-second regrowth
  const still = wg.every(e => !e.on);
  const had = D.countIn(p.ch.bags, 'sp_wintergreen');
  World.workHooks.gather(w, p, { id: node.id }); CMD.talk(w, p, { id: node.id }); const castAfterTalk = !!p.cast;
  p.cast = { ab: 'Foraging', t: 0, dur: 2.5, work: { k: 'gather', id: node.id } }; run(3);   // a gather cast forced through anyway
  ok(still && !castAfterTalk && D.countIn(p.ch.bags, 'sp_wintergreen') === had && !node.on, 'in summer wintergreen stays hidden past the regrowth, and neither the gather work, a talk to the node nor a forced gather cast picks one');
  // a gather started in season that finishes after the season has turned gets nothing
  setNow(MID.winter); D.seasonCheck(w); run(0.2);
  const n2 = wg.find(e => e.on && e.map === node.map) || wg.find(e => e.on); p.map = n2.map; p.x = n2.x + 1; p.z = n2.z; p.cast = null;
  CMD.talk(w, p, { id: n2.id }); const started = !!(p.cast && p.cast.work && p.cast.work.k === 'gather');
  setNow(MID.spring); D.seasonCheck(w); run(3);
  ok(started && D.countIn(p.ch.bags, 'sp_wintergreen') === had && !n2.on, 'a gather begun on the last evening of winter and finished after spring arrives yields nothing');
  // and one in season works by the ordinary route (the talk command), for every plant in its season
  let picked = 0, tried = 0;
  for (const pid in D.SEASON_PLANTS) {
    setNow(MID[seasonsOf(D.SEASON_PLANTS[pid])[0]]); D.seasonCheck(w); run(0.2);
    const e = nodesOf(pid).find(x => x.on); if (!e) continue; tried++;
    p.map = e.map; p.inst = 0; p.x = e.x + 1; p.z = e.z; p.cast = null; p.combat = 0; const b0 = D.countIn(p.ch.bags, pid);
    for (let k = 0; k < 4 && D.countIn(p.ch.bags, pid) === b0; k++) {   // the region's wildlife may jump the rider: clear them off and try again
      for (const m of w.ents.values()) if (m.kind === 'mob' && !m.dead && m.threat && m.threat.has(p.id)) w.kill(m, p);
      p.combat = 0; p.cast = null; p.hp = p.mhp; CMD.talk(w, p, { id: e.id }); run(3);
    }
    if (D.countIn(p.ch.bags, pid) > b0) picked++; else console.log('NOTE not picked: ' + pid + ' in ' + e.map + ' (needs ' + D.NODE_TYPES[e.ty].req + ')');
  }
  ok(tried === Object.keys(D.SEASON_PLANTS).length && picked === tried, 'in its season every plant can be picked by the ordinary route (' + picked + ' of ' + tried + ')');
  w.remove(p);
}

// ---------- creatures ----------
{
  // in each season exactly the right creatures are out
  let right = true; const tally = [];
  for (const s of D.SEASON_LIST) {
    setNow(MID[s]); D.seasonCheck(w);
    const ids = new Set(liveSsn().filter(e => !e.dead).map(e => e.ssn)), want = Object.keys(D.SEASON_CREATURES).filter(id => seasonsOf(D.SEASON_CREATURES[id]).includes(s));
    if (want.some(id => !ids.has(id)) || [...ids].some(id => !want.includes(id))) right = false;
    if (want.some(id => live(id).length !== D.SEASON_CREATURES[id].count * D.SEASON_CREATURES[id]._maps.length)) right = false;
    tally.push(s + ' ' + liveSsn().length);
  }
  ok(right, 'in each season exactly its own creatures are out, the full count in every map (' + tally.join(', ') + ')');
  // a real fight: the lobo stays while it fights, and goes once it's dead; it does not come back
  setNow(MID.winter); D.seasonCheck(w); run(0.5);
  const lobo = live('sn_lobo').find(e => e.map === 'redriver' && !e.dead) || live('sn_lobo')[0];
  const p = mk(lobo.map, 60, 'warden'); p.map = lobo.map; p.x = lobo.x + 2; p.z = lobo.z; p.hp = p.mhp = 99999;
  w.engage(p, lobo, 50); run(2);
  setNow(MID.spring); D.seasonCheck(w); run(5); D.seasonCheck(w);
  const fighting = live('sn_lobo'), total = D.SEASON_CREATURES.sn_lobo.count * D.SEASON_CREATURES.sn_lobo._maps.length;
  const kept = w.ents.get(lobo.id) === lobo && lobo.inCombat && fighting.length >= 1 && fighting.length < total && fighting.every(e => e.inCombat && e.map === lobo.map);
  ok(kept, 'come spring the lobos go, but the one in a real fight (and the pack mates it called in) stay while they fight (' + fighting.length + ' of ' + total + ' left, all fighting the rider)');
  for (const e of fighting) { e.tag = 'e' + p.id; w.kill(e, p); } D.seasonCheck(w);
  ok(!w.ents.has(lobo.id) && !live('sn_lobo').length, 'killed after the season, they are gone at the next check (corpses and all)');
  run(70);
  ok(!live('sn_lobo').length, 'and they do not respawn: no lobo a minute later');
  // one that runs off back to its spot (evades) out of season is taken once it stops fighting
  setNow(MID.winter); D.seasonCheck(w); run(0.5);
  const lb2 = live('sn_lobo').find(e => !e.dead); p.map = lb2.map; p.x = lb2.x + 2; p.z = lb2.z; w.engage(p, lb2, 50); run(1);
  setNow(MID.spring); D.seasonCheck(w);
  const keptB = w.ents.has(lb2.id);
  p.x += 400; run(12); D.seasonCheck(w);
  ok(keptB && !w.ents.has(lb2.id), 'one whose rider rides off: kept while it chases, taken once it gives up the fight');
  // the respawn window: killed just after a check, season over a second later. Does it come back before the next check?
  setNow(MID.winter); D.seasonCheck(w); run(0.5);
  w._ssT = w.t; run(0.1);   // a check runs now; the next is 30 s away
  const lb3 = live('sn_lobo').find(e => !e.dead && e.map === p.map) || live('sn_lobo').find(e => !e.dead); p.map = lb3.map; p.x = lb3.x + 2; p.z = lb3.z;
  lb3.tag = 'e' + p.id; w.kill(lb3, p); run(1); setNow(MID.spring);
  let backAlive = 0; const tEnd = w._ssT - 0.15; while (w.t < tEnd) { w.tick(0.1); if (w.ents.get(lb3.id) === lb3 && !lb3.dead) backAlive++; }
  run(1);
  ok(!backAlive && !w.ents.has(lb3.id), 'one killed a second before the season ends never stands up again, even though its 28-second respawn comes before the next 30-second check' + (backAlive ? ' (it stood alive for ' + (backAlive / 10).toFixed(1) + ' s out of season before the check took it)' : ''));
  w.remove(p);
  // season creatures wear Christmas costumes like the rest; critters never do
  setNow(at(2026, 12, 23));
  let dressed = 0; for (let i = 0; i < 400; i++) if (D.costumeOf && D.costumeOf({ id: 70000 + i, ty: 'sn_lobo' })) dressed++;
  const critterDressed = D.costumeOf ? [...Array(100)].some((_, i) => D.costumeOf({ id: 80000 + i, ty: 'c_sn_ermine' })) : false;
  ok(dressed > 40 && dressed < 160 && !critterDressed, 'at Christmas about a quarter of the Snowcoat Lobos wear a costume piece (' + dressed + ' of 400 tried) and the Winter Ermine (a critter) never does');
}

// ---------- the weather fish ----------
{
  const findSlot = (map, from, pred, max) => { let s = Math.floor(from / SL); for (let k = 0; k < (max || 20000); k++, s++) { const x = D.weatherAt(map, s * SL + 5); if (pred(x)) return s * SL + 5; } return null; };
  const inTable = (map, id) => { const [t] = D.WATERS[map]; return own(t, id); };
  const tStorm = findSlot('prairie', at(2027, 7, 1), x => x.k === 'storm'), tClear = findSlot('prairie', at(2027, 7, 1), x => x.k === 'clear'), tRain = findSlot('prairie', at(2027, 7, 1), x => x.k === 'rain');
  setNow(tStorm); const inStorm = inTable('prairie', 'stormflathead'); setNow(tClear); const inClear = inTable('prairie', 'stormflathead'); setNow(tRain); const inRain = inTable('prairie', 'stormflathead');
  const tWinterStorm = findSlot('bayou', at(2027, 4, 1), x => x.k === 'storm'); setNow(tWinterStorm); const offSeason = inTable('bayou', 'stormflathead');
  ok(inStorm && !inClear && !inRain && !offSeason, 'Thunderhead Flathead joins the Illinois Prairie catch only in a summer thunderstorm (storm ' + inStorm + ', clear ' + inClear + ', plain rain ' + inRain + ', a spring storm on the Bayou ' + offSeason + ')');
  const fFog = findSlot('okefenokee', at(2027, 1, 5), x => x.k === 'fog'), fClear = findSlot('okefenokee', at(2027, 1, 5), x => x.k === 'clear'), fSummerFog = findSlot('altamaha', at(2027, 9, 23), x => x.k === 'fog', 8000);
  setNow(fFog); const pf1 = inTable('okefenokee', 'foglightpickerel'); setNow(fClear); const pf2 = inTable('okefenokee', 'foglightpickerel');
  let pf3 = false; if (fSummerFog) { setNow(fSummerFog); pf3 = inTable('altamaha', 'foglightpickerel'); }
  ok(pf1 && !pf2 && !pf3, 'Foglight Pickerel joins the Okefenokee catch only in winter or spring fog (fog ' + pf1 + ', clear ' + pf2 + ', autumn fog on the Altamaha ' + pf3 + ')');
  // every other season fish: in its waters and its season, at mid-season, whatever the weather
  let fr = true; const offs = [];
  for (const id in D.SEASON_FISH) {
    const F = D.SEASON_FISH[id]; if (F.weather) continue;
    for (const s of D.SEASON_LIST) { setNow(MID[s]); for (const m in D.WATERS) { const want = seasonsOf(F).includes(s) && F._maps.includes(m), got = inTable(m, id); if (want !== got) { fr = false; if (offs.length < 4) offs.push(id + '@' + m + ' ' + s); } } }
  }
  ok(fr, 'every other season fish is in exactly its own waters in its own season' + (offs.length ? ' (wrong: ' + offs.join(', ') + ')' : ''));
  // real casts: fishing in the storm lands the flathead now and then; in clear weather never
  const p = mk('prairie', 60); p.map = 'prairie'; p.inst = 0; p.ch.prof.fishing = 300;
  const casts = (ms, k) => { setNow(ms); let got = 0, any = 0; for (let i = 0; i < k; i++) { p.ch.bags.length = 0; p.fish = { x: p.x, z: p.z, pool: 0, t: 0, bite: 1, state: 'bite', px: p.x, pz: p.z, win: 9 }; p.cast = null; p.combat = 0; CMD.fish(w, p, {}); if (p.ch.bags.some(b => b.id === 'f_stormflathead')) got++; if (p.ch.bags.some(b => b.k === 'mat')) any++; } return [got, any]; };
  const [g1, a1] = casts(tStorm, 400), [g2, a2] = casts(tClear, 400);
  ok(g1 > 0 && g2 === 0 && a1 > 300 && a2 > 300, 'real casts: ' + g1 + ' flatheads in 400 casts in the storm, ' + g2 + ' in 400 in clear weather (' + a1 + ' and ' + a2 + ' fish landed)');
  w.remove(p);
}

// ---------- season materials and dishes through a save and a load, in every season ----------
{
  const p = mk('nola', 40); p.ch.prof.cooking = 200;
  const mats = Object.keys(D.SEASON_PLANTS).concat(Object.keys(D.SEASON_FISH).map(id => 'f_' + id));
  p.ch.bags.length = 0;
  for (const id of mats) p.ch.bags.push({ k: 'mat', id, n: D.MATS[id].n, c: 3, v: D.MATS[id].v });
  for (const id of ['sp_pawpawbread', 'sp_wintertea']) p.ch.bags.push({ k: 'con', id, n: D.FOODS[id].n, c: 2, v: 6 });
  p.ch.bags.push({ k: 'mat', id: 'flour', n: (D.MATS.flour || { n: 'Flour' }).n, c: 4, v: 1 });
  p.ch.bank = p.ch.bank || []; p.ch.bank.push({ k: 'mat', id: 'sp_yaupon', n: D.MATS.sp_yaupon.n, c: 7, v: D.MATS.sp_yaupon.v });
  const saved = JSON.stringify(JSON.parse(JSON.stringify(p.ch)));   // what server/server.js persist() writes
  const kid = (ms) => cp.spawnSync(process.execPath, ['-e', `
    const base = ${JSON.stringify(base)}, fs = require('fs'), S = require(base + '/shared/sim.js');
    for (const f of ${JSON.stringify(files.filter(f => f !== 'host'))}) require(base + '/shared/' + f + '.js');
    for (const f of ['seasons', 'seasons-fish', 'seasons-plants', 'seasons-creatures', 'weather-play']) require(base + '/shared/' + f + '.js');
    const H = require(base + '/shared/host.js'), { World, D } = S; D.CAL_NOW = ${ms};
    const w = new World({ online: true }), host = new H.Host(w); for (let k = 0; k < 20; k++) w.tick(0.1);
    const ch = JSON.parse(process.env.QA_CH), p = w.addPlayer(ch, {}); host.meState(p); D.seasonCheck(w); for (let k = 0; k < 40; k++) w.tick(0.1); host.meState(p);
    const bags = p.ch.bags.filter(b => /^(sp_|f_)/.test(b.id)).map(b => b.id + ':' + b.c).sort().join(','), bank = (p.ch.bank || []).filter(b => b.id === 'sp_yaupon').map(b => b.c).join();
    const known = p.ch.bags.filter(b => /^(sp_|f_)/.test(b.id)).every(b => b.k === 'mat' ? !!D.MATS[b.id] : !!D.FOODS[b.id] && !!D.ABILITIES[b.id]);
    // cook Pawpaw Bread from the saved pawpaws at a campfire, out of the pawpaw's season too, and sit down to the tea
    const sage = D.countIn(p.ch.bags, 'sage'), ghost = D.countIn(p.ch.bags, 'ghost'), fish = D.countIn(p.ch.bags, 'fish');
    p.ch.prof.cooking = 200; World.workHooks.campfire(w, p); const b0 = D.countIn(p.ch.bags, 'sp_pawpaw');
    World.commands.cook(w, p, { r: 'c_sp_pawpawbread', n: 1 }); for (let k = 0; k < 30; k++) w.tick(0.1);
    const cooked = D.countIn(p.ch.bags, 'sp_pawpaw') === b0 - 2 && p.ch.bags.some(b => b.id === 'sp_pawpawbread' && b.c === 4);
    p.combat = 0; p.cast = null; const canTea = w.canUse(p, 'sp_wintertea', 0, true);
    console.log(JSON.stringify({ season: D.seasonOf(), bags, bank, known, cooked, canTea, sage, ghost, fish }));`],
    { encoding: 'utf8', env: Object.assign({}, process.env, { QA_CH: saved }) });
  const want = JSON.parse(saved).bags.filter(b => /^(sp_|f_)/.test(b.id)).map(b => b.id + ':' + b.c).sort().join(',');
  const res = D.SEASON_LIST.map(s => { const r = kid(MID[s]); try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch (e) { return { err: (r.stderr || r.stdout).slice(0, 300) }; } });
  ok(res.every(r => r.bags === want && r.bank === '7' && r.known), 'a rider carrying all ' + mats.length + ' season materials and both dishes (and yaupon in the bank) is saved and loaded in a fresh process in each season with every stack intact' + (res.find(r => r.err) ? ': ' + res.find(r => r.err).err : ''));
  ok(res.every(r => r.cooked && r.canTea), 'after the load, Pawpaw Bread cooks from the saved pawpaws and Wintergreen Tea can be drunk, in every season (' + res.map(r => r.season + (r.cooked && r.canTea ? ' yes' : ' NO')).join(', ') + ')');
  const wantAs = (as) => mats.filter(id => D.MATS[id].as === as).length * 3;
  ok(res.every(r => r.sage === wantAs('sage') && r.ghost === wantAs('ghost') && r.fish >= wantAs('fish') && wantAs('fish') === Object.keys(D.SEASON_FISH).length * 3), 'the saved plants still count as Desert Sage and Ghostbloom and the saved fish as fish for the old recipes (sage ' + (res[0] && res[0].sage) + ', ghostbloom ' + (res[0] && res[0].ghost) + ', fish ' + (res[0] && res[0].fish) + ')');
  w.remove(p);
}

// ---------- holidays and seasons together ----------
{
  setNow(at(2026, 12, 23)); w._calT = 0; run(0.3); D.seasonCheck(w);
  const hostP = [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === 'hol_xmas_phoenix');
  const hosts0 = [...w.ents.values()].filter(e => e.kind === 'npc' && e.npc && e.npc.hol === 'xmas').length;
  ok(D.seasonOf() === 'winter' && D.holidayPacksOn().includes('xmas') && hostP && hosts0 === D.CAPITAL_MAPS.length && live('sn_lobo').length > 0, 'Dec 23 is winter and Christmas at once: ' + hosts0 + ' Christmas hosts in the capitals and the winter creatures out');
  const p = mk('phoenix', 30); p.map = hostP.map; p.inst = 0; p.x = hostP.x + 1.2; p.z = hostP.z + 1;
  const q = 'xmas_carols_phoenix', Q = D.Q;
  const can = Q.canTake(p.ch, q); CMD.accept(w, p, { q });
  w.t += 2; CMD.emote(w, p, { k: 'clap', t: hostP.id }); w.t += 2; CMD.emote(w, p, { k: 'dance', t: hostP.id });
  const done = Q.complete(p.ch, q); const xp0 = p.ch.xp, lv0 = p.ch.lvl; CMD.turnin(w, p, { q });
  ok(can && done && (p.ch.qdone[q] || D.DAILY[q]) && (p.ch.xp > xp0 || p.ch.lvl > lv0), 'in winter a Christmas quest (Carols, in Phoenix) can still be taken, done with the emotes and turned in');
  for (let k = 0; k < 3; k++) { w._ssT = w.t; run(0.2); }
  const hosts1 = [...w.ents.values()].filter(e => e.kind === 'npc' && e.npc && e.npc.hol === 'xmas').length;
  ok(hosts1 === hosts0 && w.ents.has(hostP.id), 'the season checks leave the holiday hosts alone');
  const pairs = [[at(2026, 10, 31), 'hallows', 'autumn'], [at(2027, 7, 4), 'july4', 'summer'], [at(2027, 2, 14), 'valentine', 'winter'], [at(2027, 1, 1), 'xmas', 'winter']];
  ok(pairs.every(([ms, h, s]) => D.holidayPacksOn(ms).includes(h) && D.seasonOf(ms) === s), 'Hallows in autumn, the Fourth in summer, Sweethearts\' Day in winter, New Year\'s Day both Christmas and winter: the two calendars agree');
  w.remove(p);
}

// ---------- the weather perks ----------
{
  const findSlot = (map, from, pred, max) => { let s = Math.floor(from / SL); for (let k = 0; k < (max || 30000); k++, s++) { const x = D.weatherAt(map, s * SL + 5), pv = D.weatherAt(map, (s - 1) * SL + 5); if (pred(x, pv)) return s * SL + 5; } return null; };
  const RAIN = (k) => k === 'rain' || k === 'storm';
  const p = mk('nola', 40); p.map = 'nola'; p.inst = 0; p.combat = 0;
  const auras = () => p.auras.filter(a => /^wx_/.test(a.id)).map(a => a.id).sort().join(',');
  const slots = {
    rain: findSlot('nola', at(2027, 4, 1), x => x.k === 'rain'), storm: findSlot('nola', at(2027, 7, 1), x => x.k === 'storm'),
    fresh: findSlot('nola', at(2027, 4, 1), (x, pv) => !RAIN(x.k) && RAIN(pv.k)),
    clear: findSlot('nola', at(2027, 4, 1), (x, pv) => x.k === 'clear' && !RAIN(pv.k)), cloudy: findSlot('nola', at(2027, 4, 1), (x, pv) => x.k === 'cloudy' && !RAIN(pv.k)),
    fog: findSlot('nola', at(2027, 1, 5), (x, pv) => x.k === 'fog' && !RAIN(pv.k)),
  };
  const seen = {};
  for (const k in slots) { setNow(slots[k]); run(1.5); seen[k] = auras(); }
  // dust and snow happen elsewhere
  const pd = mk('phoenix', 40); pd.map = 'phoenix'; pd.inst = 0; const tDust = findSlot('phoenix', at(2027, 4, 1), (x, pv) => x.k === 'dust' && !RAIN(pv.k)); setNow(tDust); run(1.5);
  seen.dust = pd.auras.filter(a => /^wx_/.test(a.id)).map(a => a.id).join(',');
  ok(seen.rain === 'wx_rain' && seen.storm === 'wx_rain' && seen.fresh === 'wx_fresh' && !seen.clear && !seen.cloudy && !seen.fog && !seen.dust,
    'Rain on the Water only in rain and storms, Rain-Fresh Ground only in the spell after rain, nothing in clear, cloudy, fog or dust (' + Object.keys(seen).map(k => k + ': ' + (seen[k] || 'none')).join('; ') + ')');
  setNow(slots.rain); run(5); const one = p.auras.filter(a => a.id === 'wx_rain').length;
  p.inst = 3; run(1.5); const inInst = auras(); p.inst = 0;
  ok(one === 1 && !inInst, 'five seconds of rain leave one Rain on the Water, never two; in an instance there is none');
  // the bite: a quarter sooner only in the rain, once
  const pool = (w.fishPools || []).find(e => e.map === 'nola' && w.ents.has(e.id));
  const bites = (ms) => { setNow(ms); const out = []; for (let i = 0; i < 40; i++) { p.fish = null; p.cast = null; p.combat = 0; p.x = pool.x + 3; p.z = pool.z; CMD.talk(w, p, { id: pool.id }); if (p.fish) { out.push([p.fish.bite, p.fish.wx || 0]); CMD.talk(w, p, { id: -1 }); out[out.length - 1].push(p.fish ? p.fish.bite : -1); } } p.fish = null; return out; };
  if (pool) {
    const br = bites(slots.rain), bc = bites(slots.clear);
    ok(br.length > 30 && br.every(b => b[1] === 1 && b[0] <= 12 * 0.75 + 1e-9 && b[2] === b[0]) && bc.length > 30 && bc.every(b => !b[1]) && Math.max(...bc.map(b => b[0])) > 9,
      'in the rain every cast waits three quarters as long (longest ' + Math.max(...br.map(b => b[0])).toFixed(2) + ' s of 9) and another command mid-cast doesn\'t shorten it again; in clear weather the bite is untouched (longest ' + Math.max(...bc.map(b => b[0])).toFixed(2) + ' s)');
  } else ok(false, 'a school of fish in New Orleans to cast into');
  // the better fish after a catch, and the extra herb: only in their weather
  const fh = World.fishHooks.find(h => /Rain on the water: a/.test(String(h))), gh = World.gatherHooks.find(h => /Rain-fresh ground/.test(String(h)));
  const fishBonus = (ms) => { setNow(ms); let n = 0; for (let i = 0; i < 600; i++) { p.ch.bags.length = 0; fh(w, p, { id: 'f_catfish', n: 'x' }, 'nola'); if (p.ch.bags.length) n++; } return n; };
  const herbBonus = (ms) => { setNow(ms); const N = { prof: 'foraging', mat: 'sage' }, node = { map: 'nola', inst: 0 }; let n = 0; for (let i = 0; i < 600; i++) { p.ch.bags.length = 0; gh(w, p, node, N); if (p.ch.bags.length) n++; } return n; };
  if (fh && gh) {
    const fr = fishBonus(slots.rain), fc = fishBonus(slots.clear), ff = fishBonus(slots.fog), hr = herbBonus(slots.rain), hf = herbBonus(slots.fresh), hc = herbBonus(slots.clear), hd = herbBonus(slots.fog);
    ok(fr > 10 && fr < 60 && fc === 0 && ff === 0, 'a better fish rises after about 5% of catches in the rain (' + fr + ' of 600) and never in clear weather or fog (' + fc + ', ' + ff + ')');
    ok(hr > 80 && hr < 160 && hf > 80 && hf < 160 && hc === 0 && hd === 0, 'an extra herb about one gather in five in the rain (' + hr + ' of 600) and the spell after it (' + hf + '), never in clear weather or fog (' + hc + ', ' + hd + ')');
  } else ok(false, 'weather-play\'s fish and gather hooks are registered');
  p.ch.bags.length = 0;
  // Warm by the Fire: snow, rain or storm only; one aura; the regen is added once
  const north = 'minneapolis';
  const tSnow = findSlot(north, at(2027, 1, 5), x => x.k === 'snow'), tNClear = findSlot(north, at(2027, 1, 5), (x, pv) => x.k === 'clear'), tNFog = findSlot(north, at(2027, 1, 5), x => x.k === 'fog');
  const warmer = mk(north, 40), cold = mk(north, 40); cold.x = W.STARTS[north].x + 80 + 60; cold.z = W.STARTS[north].z + 80;   // away from the inn's hearth
  const place = (q, dx) => { q.map = north; q.inst = 0; q.x = W.STARTS[north].x + 80 + dx; q.z = W.STARTS[north].z + 80; q.combat = 0; q.cast = null; q.cds.campfire = 0; };
  const warmAfter = (ms, sec) => { setNow(ms); place(warmer, 0); warmer.auras = warmer.auras.filter(a => a.id !== 'wx_warm'); warmer._wxWarm = 0; World.workHooks.campfire(w, warmer); run(sec); return warmer.auras.filter(a => a.id === 'wx_warm').length; };
  const inClear = warmAfter(tNClear, 20), inFog = warmAfter(tNFog, 20), inSnow = warmAfter(tSnow, 20);
  run(30); const stillOne = warmer.auras.filter(a => a.id === 'wx_warm').length;
  ok(inClear === 0 && inFog === 0 && inSnow === 1 && stillOne === 1, 'Warm by the Fire comes by a campfire in snow (after 15 s) but not in clear weather or fog, and stays one aura however long you stand there');
  // regen: the warm rider heals 1% of max health a second more than one beside them without it
  place(cold, 60); place(warmer, 0); cold.auras = cold.auras.filter(a => a.id !== 'wx_warm'); cold._wxWarm = 0;   // both out of a fight; the cold one far from any fire
  warmer.hp = Math.round(warmer.mhp * 0.2); cold.hp = Math.round(cold.mhp * 0.2); const hw0 = warmer.hp, hc0 = cold.hp;
  run(5);
  const extra = ((warmer.hp - hw0) - (cold.hp - hc0)) / warmer.mhp;
  ok(Math.abs(extra - 0.05) < 0.012 && warmer.mhp === cold.mhp, 'over 5 seconds the warm rider gets back ' + (extra * 100).toFixed(1) + '% of max health more than one without it (1% a second, added once)');
  w.remove(warmer); w.remove(cold); w.remove(p); w.remove(pd);
}

// ---------- a change of D.CAL_NOW is picked up within one season check ----------
{
  setNow(MID.winter); D.seasonCheck(w); run(0.5);
  const p = mk('minneapolis', 30); const me = () => host.meState(p).wx.slice();
  const tbl = () => Object.keys(D.WATERS.minneapolis[0]);
  setNow(MID.summer);
  const wSummer = me(), xs = D.weatherAt('minneapolis');
  const fishNow = tbl().includes('fwdrum') && !tbl().includes('burbot');
  const lookNow = D.seasonLook('minneapolis').snow === 0 && D.seasonOf() === 'summer';
  const before = live('sn_lobo').length, nodesBefore = w._ssNodes.filter(e => e.on && D.NODE_TYPES[e.ty].season === 'sp_wintergreen').length;
  let t = 0, gone = -1; while (t < 31.5) { w.tick(0.1); t += 0.1; if (gone < 0 && !live('sn_lobo').length) gone = t; }
  const bugs = live('c_sn_lightningbug').length, wgOn = w._ssNodes.filter(e => e.on && D.NODE_TYPES[e.ty].season === 'sp_wintergreen').length, bbOn = w._ssNodes.filter(e => e.on && D.NODE_TYPES[e.ty].season === 'sp_blackberry').length;
  ok(wSummer[0] === xs.k && fishNow && lookNow, 'the moment D.CAL_NOW moves from January to August the rider\'s weather, the catch tables and the look follow (no wait for a check)');
  ok(before > 0 && nodesBefore > 0 && gone >= 0 && gone <= 30.1 && !live('sn_lobo').length && bugs > 0 && wgOn === 0 && bbOn > 0, 'and within one ' + D.SEASON_CHECK + '-second check the winter creatures and plants are gone and the summer ones are out (lobos gone after ' + gone.toFixed(1) + ' s; ' + bugs + ' lightning bug swarms, ' + bbOn + ' blackberry brambles)');
  w.remove(p);
}

console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
