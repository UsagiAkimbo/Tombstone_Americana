// 0.72 seasons and weather: the server's word and what it costs (role 13, docs/SEASONS.md).
// - The server works out each rider's weather for their map (me.wx) and sends it in the rider's sheet through the snapshot
//   (shared/host.js); two riders on one map hear the same; a train ride changes it in the same snapshot as the map; any
//   instance, dungeon, raid or room is clear; at a slot's edge the new weather reaches the rider within half a second.
// - The page (the shared files loaded the way index.html loads them, in a separate script context with its own clock)
//   works out the same weather as the server for the same moment (solo play), and online goes by the server's me.wx even
//   when its own clock is wrong; the ground's wetness follows the server's word too. Page modules ask D.weatherNow.
// - Season fish that name a weather bite only in it.
// - Cost: bytes me.wx adds to each rider's traffic a minute, the me.wx hook's time, the season check at a season's edge
//   (every season creature taken away and the next season's added at once), and a whole tick with riders in weather.
// Usage: node tools/seasonsnet.js <project folder>
const base = require('path').resolve(process.argv[2] || '.');
const fs = require('fs'), vm = require('vm');
const S = require(base + '/shared/sim.js');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const H = require(base + '/shared/host.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const note = (m) => console.log('NOTE ' + m);
const at = (y, m, d, h, mi, s) => Date.UTC(y, m - 1, d, (h == null ? 12 : h) + 7, mi || 0, s || 0);   // Phoenix local time
const SLOT = D.WEATHER_SLOT;
const hr = () => process.hrtime.bigint(), msSince = (t) => Number(process.hrtime.bigint() - t) / 1e6;
const wxOf = (map, ms) => { const x = D.weatherAt(map, ms); return [x.k, x.i, Math.ceil(x.left / 60) * 60]; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------------- a world and a host, stepped like server/server.js: 30 Hz, a snapshot every third tick ----------------
let T0 = at(2027, 1, 12, 9);
D.CAL_NOW = T0;
const w = new World({ seed: 1, online: true }); const host = new H.Host(w);
let tickN = 0;
const snaps = new Map();   // pid -> list of { t, m }
function step(sec, onSnap) {
  const n = Math.round(sec * 30);
  for (let i = 0; i < n; i++) {
    host.step(1 / 30); tickN++; D.CAL_NOW = T0 + Math.round(w.t * 1000);
    if (tickN % 3 === 0) for (const pid of host.clients.keys()) { const m = host.build(pid); if (m) { if (onSnap) onSnap(pid, m); (snaps.get(pid) || snaps.set(pid, []).get(pid)).push({ t: D.CAL_NOW, m }); } }
  }
}
// jump the calendar so that "now" is ms (the world's clock keeps running; the calendar follows it from there)
const jump = (ms) => { T0 = ms - Math.round(w.t * 1000); D.CAL_NOW = ms; };
const lastMe = (pid) => { const L = snaps.get(pid) || []; for (let i = L.length - 1; i >= 0; i--) if (L[i].m.me) return L[i].m.me; return null; };
let seq = 0;
const rider = (map, x, z, lvl) => {
  const ch = w.newChar('gunslinger', 'Net' + (++seq), 'frontiersman', 'union'); ch.lvl = lvl || 30; ch.money = 1e5;
  const pid = host.join(ch); const p = w.ents.get(pid);
  p.map = map; p.inst = 0; p.x = x; p.z = z; p.y = W.heightAt(map, x, z); p.tp++;
  return p;
};
// a slot where the weather on a map changes from one kind to another, at a time of year
function findEdge(map, from, kinds) {
  for (let s = Math.floor(from / SLOT) + 1, n = 0; n < 5000; s++, n++) {
    const a = D.weatherAt(map, s * SLOT - 1), b = D.weatherAt(map, s * SLOT + 1);
    if (a.k !== b.k && (!kinds || kinds(a.k, b.k))) return s * SLOT;
  }
  return null;
}
function findSlot(map, from, k) { for (let s = Math.floor(from / SLOT), n = 0; n < 20000; s++, n++) if (D.weatherAt(map, s * SLOT + 1000).k === k) return s * SLOT + 1000; return null; }
const OUT = [...new Set([...Object.keys(D.CLIMATES), ...Object.keys(D.GEO)])].filter(m => D.climateOf(m) !== 'indoor').sort();

// ================= 1. the server's word =================
const wet = findSlot('bayou', at(2027, 1, 12, 9), 'rain') || findSlot('bayou', at(2027, 1, 12, 9), 'fog');
jump(wet + 5 * 60000);
const st = W.STARTS.bayou || { x: 0, z: 0 };
const a = rider('bayou', st.x + 5, st.z + 5), b = rider('bayou', st.x - 40, st.z + 30);
step(1);
const ma = lastMe(a.id), mb = lastMe(b.id), want = wxOf('bayou');
ok(ma && Array.isArray(ma.wx) && same(ma.wx, want), 'the server tells the rider the weather of their map in their sheet (me.wx ' + JSON.stringify(ma && ma.wx) + ' on the Bayou Teche)');
ok(mb && same(ma.wx, mb.wx), 'two riders on one map, apart, hear the same weather at the same moment');
ok(ma.wx[2] % 60 === 0 && ma.wx[2] >= D.weatherAt('bayou').left && ma.wx[2] - D.weatherAt('bayou').left < 60, 'seconds left go in whole minutes (' + ma.wx[2] + ' s for ' + D.weatherAt('bayou').left + ')');

// a train ride: me.wx follows the map in the same snapshot
const zs = [...w.ents.values()].find(e => e.kind === 'npc' && e.map === 'zone' && D.isStation('zone', e.ty));
const c = rider('zone', zs.x + 1.5, zs.z + 1, 60); step(0.5);
const dest = D.railFrom('zone')[0].to; let movedAt = null;
host.command(c.id, { c: 'rail', to: dest }, 0.1);
step(0.2, (pid, m) => { if (pid === c.id && m.me && m.me.map === dest && movedAt == null) movedAt = m.me; });
ok(c.map === dest && movedAt && same(movedAt.wx, wxOf(dest)), 'a train ride from the Reach to ' + D.mapName(dest) + ': the first sheet on the new map carries that map\'s weather (' + JSON.stringify(movedAt && movedAt.wx) + ')');

// instances, dungeons, raids and rooms are clear
const dmap = Object.values(D.DUNGEONS)[0].map;
const dIn = rider(dmap, 0, 0); const instd = rider('zone', 10, 120); instd.inst = 7777;
const rooms = Object.keys(W.ROOMS || {}), room = rooms.find(r => r !== dmap && !Object.values(D.DUNGEONS).some(d => d.map === r)) || rooms.find(r => r !== dmap) || rooms[0], rIn = room ? rider(room, 0, 0) : null;
step(0.5);
ok(same(lastMe(dIn.id).wx, ['clear', 0, 0]) && same(lastMe(instd.id).wx, ['clear', 0, 0]) && (!rIn || same(lastMe(rIn.id).wx, ['clear', 0, 0])), 'in a dungeon (' + dmap + '), an instance of an outdoor map and a room (' + room + ') the sheet says clear');
for (const p of [dIn, instd, rIn, c]) if (p) host.leave(p.id);

// ================= 2. a slot's edge =================
const edge = findEdge('bayou', D.now(), (x, y) => x !== y);
jump(edge - 1500); snaps.clear();
step(3);
const ch = (snaps.get(a.id) || []).find(s => s.m.me && s.m.me.wx && s.m.me.wx[0] === D.weatherAt('bayou', edge + 1).k);
const lag = ch ? (ch.t - edge) / 1000 : Infinity;
ok(ch && lag >= 0 && lag <= 0.5, 'at a slot\'s edge (' + D.weatherAt('bayou', edge - 1).k + ' to ' + D.weatherAt('bayou', edge + 1).k + ') the new weather reaches the rider ' + lag.toFixed(2) + ' s after the edge (the sheet is looked at every 0.3 s, snapshots go at 10 Hz)');
const before = (snaps.get(a.id) || []).filter(s => s.t < edge && s.m.me).map(s => s.m.me.wx[0]);
ok(before.length && before.every(k => k === D.weatherAt('bayou', edge - 1).k), 'and not before it');

// ================= 3. the page: the same weather, and the server's word online =================
const pageList = fs.readFileSync(base + '/index.html', 'utf8').match(/src="shared\/[a-z0-9-]+\.js"/g).map(s => s.slice(5, -1));
function pageCtx() {
  const ctx = { console, setTimeout, clearTimeout, __now: Date.now() }; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
  vm.runInContext('Date.now = function () { return globalThis.__now; };', ctx);
  for (const f of pageList) vm.runInContext(fs.readFileSync(base + '/' + f, 'utf8'), ctx, { filename: f });
  return ctx;
}
const P = pageCtx(), PD = P.WWD;
ok(typeof PD.weatherAt === 'function' && typeof PD.weatherNow === 'function' && PD.CAL_NOW == null, 'the page\'s shared files load in the order index.html gives (' + pageList.length + ' files, its own clock)');
// solo: the page works the weather out itself; it must match the server for every outdoor map, at many moments
let mism = 0, tried = 0; const year = at(2027, 1, 1, 0);
for (let k = 0; k < 120; k++) {
  const ms = year + Math.floor(((k * 2654435761) >>> 0) / 4294967296 * 365 * 864e5);
  P.__now = ms; D.CAL_NOW = ms;
  for (const m of OUT) { tried++; const x = D.weatherAt(m, ms), y = PD.weatherAt(m, ms); if (x.k !== y.k || x.i !== y.i || x.left !== y.left) mism++; }
}
ok(!mism, 'the page and the server work out the same weather for every outdoor map at the same moment (' + tried + ' map-moments through a year, ' + OUT.length + ' maps)');
// the page's own solo world (a host in the page) tells its rider what the page itself works out
jump(wet + 6 * 60000); P.__now = D.now();
const pw = new P.WWS.World({ seed: 3 }); const ph = new P.WWH.Host(pw);
const pid = ph.join(pw.newChar('warden', 'Solo', 'frontiersman', 'union')); const pp = pw.ents.get(pid); pp.map = 'bayou'; pp.x = st.x; pp.z = st.z;
ph.step(1 / 30); const sm = ph.build(pid);
ok(sm && sm.me && same(sm.me.wx, wxOf('bayou')), 'solo: the page\'s own world tells its rider the same weather the server would (' + JSON.stringify(sm && sm.me && sm.me.wx) + ')');
// online with a wrong clock: the page goes by me.wx
P.C = { me: { map: 'bayou', inst: 0, wx: wxOf('bayou') } };
const serverK = D.weatherAt('bayou').k;
let worst = 0;
for (const skew of [-3600e3, -300e3, 300e3, 3600e3, 864e5 * 3]) {
  P.__now = D.now() + skew; const pn = PD.weatherNow('bayou'), pnn = PD.weatherNow();
  if (pn.k !== serverK || pnn.k !== serverK) worst++;
}
ok(!worst, 'online the page\'s D.weatherNow gives the server\'s word whatever its own clock says (clock off by -1 h to +3 days)');
// the ground's wetness: the page's glue asks D.seasonLook(map, D.now()); it must follow me.wx, not the page's clock
P.__now = D.now(); const dry = findSlot('bayou', D.now(), 'clear'); P.__now = dry;
P.C = { me: { map: 'bayou', inst: 0, wx: ['storm', 1, 600] } };
const lk = PD.seasonLook('bayou', PD.now());
P.C = { me: { map: 'bayou', inst: 0, wx: ['clear', 0, 600] } };
P.__now = findSlot('bayou', dry, 'rain'); const lk2 = PD.seasonLook('bayou', PD.now());
ok(lk.wet >= 0.99 && lk2.wet === 0, 'the ground\'s wetness follows the server\'s word (storm said, page\'s clock clear: wet ' + lk.wet + '; clear said, page\'s clock raining: wet ' + lk2.wet + ')');
const far = findSlot('bayou', P.__now - 30 * SLOT, 'rain'), lkF = PD.seasonLook('bayou', far);
ok(far && far < P.__now - SLOT && lkF.wet >= 0.45, 'a look asked for another time still works that time\'s weather out (rain ' + Math.round((P.__now - far) / 60000) + ' minutes earlier: wet ' + lkF.wet + ')');
delete P.C;
// how far a page's own clock could put its own weather off (it is used only offline, or for a map other than the rider's)
const skewRows = [];
for (const skew of [5e3, 60e3, 300e3, 3600e3]) {
  let diff = 0, n = 0;
  for (let k = 0; k < 400; k++) { const ms = year + k * 7919e3; for (let j = 0; j < OUT.length; j += 3) { n++; if (D.weatherAt(OUT[j], ms).k !== D.weatherAt(OUT[j], ms + skew).k) diff++; } }
  skewRows.push((skew >= 3600e3 ? skew / 3600e3 + ' h' : skew >= 60e3 ? skew / 60e3 + ' min' : skew / 1000 + ' s') + ': ' + (100 * diff / n).toFixed(1) + '%');
}
note('the page does not set its clock by the server\'s. A page clock off by ... names a different weather than the server this share of the time, if it worked the weather out itself: ' + skewRows.join(', ') + '. Online it never does (it goes by me.wx); the season colours and the sky\'s season tint still follow the page\'s own date');
// page modules ask for the server's word, not their own sums
const offenders = [];
for (const f of fs.readdirSync(base + '/js').filter(f => f.endsWith('.js'))) {
  fs.readFileSync(base + '/js/' + f, 'utf8').split('\n').forEach((line, i) => { if (/D\.weatherAt\s*\(|D\.weatherAt\s*,/.test(line) && !/weatherNow/.test(line) && !/^\s*\/\//.test(line)) offenders.push(f + ':' + (i + 1)); });
}
ok(!offenders.length, 'page modules ask D.weatherNow (the server\'s word), not D.weatherAt' + (offenders.length ? ': ' + offenders.join(', ') : ''));

// ================= 4. season fish that name a weather =================
const wf = Object.values(D.SEASON_FISH).filter(F => F._wx);
let fishOk = wf.length > 0, fishWhy = [];
for (const F of wf) {
  for (const map of F._maps.slice(0, 3)) {
    const season = [].concat(F.season)[0], startS = { spring: [4, 10], summer: [7, 10], autumn: [10, 10], winter: [1, 10] }[season === 'all' ? 'summer' : season];
    const from = at(2027, startS[0], startS[1], 12);
    const yes = findSlot(map, from, F._wx[0]), no = findSlot(map, from, 'clear');
    if (!yes || !no) continue;
    D.CAL_NOW = yes; const inT = !!D.WATERS[map][0][F.id];
    D.CAL_NOW = no; const outT = !!D.WATERS[map][0][F.id];
    if (!inT || outT) { fishOk = false; fishWhy.push(F.id + '@' + map + ' in:' + inT + ' clear:' + outT); }
  }
}
ok(fishOk, 'season fish that name a weather bite only in it (' + wf.map(F => F.n + ': ' + F._wx.join('/')).join(', ') + ')' + (fishWhy.length ? ' ' + fishWhy.join('; ') : ''));
let bad = null; try { D.addSeasonFish({ id: 'nettest_bad', n: 'x', lb: [1, 2], season: 'summer', maps: ['bayou'], weather: 'hail' }); } catch (e) { bad = e.message; }
ok(bad && /weather/.test(bad), 'a fish with an unknown weather is refused with a message');
jump(at(2027, 1, 12, 9));

// ================= 5. bytes =================
// one rider standing still for two minutes on a map, the sheet with and without me.wx (same world, same seed)
function sheetBytes(withWx, secs, startMs) {
  const wx0 = World.meHooks[0], hookAt = World.meHooks.findIndex(h => String(h).includes('me.wx'));
  const saved = World.meHooks.slice(); if (!withWx && hookAt >= 0) World.meHooks.splice(hookAt, 1);
  D.CAL_NOW = startMs; const w2 = new World({ seed: 5, online: true }); const h2 = new H.Host(w2); const t0 = startMs;
  const ch2 = w2.newChar('warden', 'Byte', 'frontiersman', 'union'); ch2.lvl = 30; const id2 = h2.join(ch2); const p2 = w2.ents.get(id2);
  p2.map = 'bayou'; p2.x = st.x; p2.z = st.z; p2.y = W.heightAt('bayou', st.x, st.z);
  let n = 0, meN = 0, meB = 0, all = 0, wxB = 0, wxChanges = 0, lastWx = null;
  for (let i = 0; i < secs * 30; i++) { h2.step(1 / 30); D.CAL_NOW = t0 + Math.round(w2.t * 1000);
    if (++n % 3) continue; const m = h2.build(id2); const s = JSON.stringify(m); all += s.length;
    if (m.me) { meN++; meB += JSON.stringify(m.me).length; if (m.me.wx) { wxB += (',"wx":' + JSON.stringify(m.me.wx)).length; if (!same(m.me.wx, lastWx)) { wxChanges++; lastWx = m.me.wx; } } } }
  World.meHooks.splice(0, World.meHooks.length, ...saved); void wx0;
  return { meN, meB, all, wxB, wxChanges };
}
const SECS = 120, t5 = findEdge('bayou', at(2027, 1, 14, 9)) - 50e3;   // two minutes across a slot's edge
const A1 = sheetBytes(true, SECS, t5), B1 = sheetBytes(false, SECS, t5);
const perMin = (v) => (v / SECS * 60);
ok(A1.wxChanges <= Math.ceil(SECS / 60) + 2, 'me.wx changes only when the weather or the minutes left change (' + A1.wxChanges + ' different values in ' + SECS + ' s across a slot\'s edge)');
ok(A1.meN - B1.meN <= Math.ceil(SECS / 60) + 1, 'me.wx adds at most about one sheet a minute (' + A1.meN + ' sheets with it, ' + B1.meN + ' without, in ' + SECS + ' s; the sheet goes every 5 s anyway)');
const addMin = perMin(A1.all - B1.all), perSheet = A1.wxB / Math.max(1, A1.meN);
ok(perSheet <= 26 && addMin <= perMin(A1.wxB) + 30, 'me.wx costs ' + perSheet.toFixed(1) + ' bytes in each sheet: ' + Math.round(addMin) + ' bytes a minute for a standing rider before compression (' + A1.meN + ' sheets in ' + SECS + ' s; the whole snapshots came to ' + Math.round(perMin(A1.all) / 1024) + ' KB a minute)');
// a busy rider: the sheet goes every 0.3 s while something in it changes (experience, money, quests); the field rides along
const busyMax = Math.round(200 * 27);
note('worst case, a rider whose sheet changes at every look (every 0.3 s, 200 a minute): about ' + busyMax + ' bytes a minute for me.wx before compression');

// weather auras (shared/weather-play.js): a rider standing in rain carries Rain on the Water, and an aura's time counts down
// every tick, so the host sends that rider to everyone who sees them in every snapshot, moving or not
function idleResend(rainy) {
  let day = at(2027, 8, 3, 9); while (D.holidaysOn(day).length) day += 864e5;   // a day with no holiday cheer on everyone
  const ms = findSlot('bayou', day, rainy ? 'rain' : 'clear');
  D.CAL_NOW = ms; const w3 = new World({ seed: 9, online: true }); const h3 = new H.Host(w3); const t0 = ms;
  const mk = (n, dx) => { const c3 = w3.newChar('warden', n, 'frontiersman', 'union'); c3.lvl = 30; const id = h3.join(c3); const p3 = w3.ents.get(id); p3.map = 'bayou'; p3.x = st.x + dx; p3.z = st.z; p3.y = W.heightAt('bayou', p3.x, p3.z); return p3; };
  const idle = mk('Idle', 0), watch = mk('Watch', 6);
  let k = 0, sent = 0, bytes = 0;
  for (let i = 0; i < 20 * 30; i++) { h3.step(1 / 30); D.CAL_NOW = t0 + Math.round(w3.t * 1000); if (++k % 3) continue; h3.build(idle.id); const m = h3.build(watch.id);
    if (i > 5 * 30) for (const e of m.ents) if (e.i === idle.id) { sent++; bytes += JSON.stringify(e).length + 1; } }
  return { sent, bytes, auras: idle.auras.map(x => x.id).join(',') };
}
const rainR = idleResend(true), clearR = idleResend(false);
note('a rider standing still, as seen by one neighbour over 15 s: in clear weather sent ' + clearR.sent + ' times (' + Math.round(clearR.bytes / 15 * 60) + ' bytes a minute' + (clearR.auras ? ', auras ' + clearR.auras : '') + '); in rain ' + rainR.sent + ' times (' + Math.round(rainR.bytes / 15 * 60) + ' bytes a minute, auras ' + rainR.auras + '), for each rider who can see them. Any long aura does the same (the holiday cheer too): sending an aura\'s time in whole seconds when it has more than ten left would cut it to one a second');

// ================= 6. server cost =================
// the me.wx hook
const hook = World.meHooks.find(h => String(h).includes('me.wx'));
const q = w.ents.get(a.id); let t = hr(); const N = 20000; const me0 = {};
for (let i = 0; i < N; i++) hook(w, q, me0);
const hookUs = msSince(t) * 1000 / N;
ok(hookUs < 5, 'the me.wx hook takes ' + hookUs.toFixed(2) + ' µs a rider (asked at most 3.3 times a second each: ' + (hookUs * 3.3 * 250 / 1000).toFixed(2) + ' ms a second for 250 riders)');
// the season check, steady and at a season's edge (winter's creatures all taken away and spring's put out at once)
const sc = (ms) => { D.CAL_NOW = ms; const t1 = hr(); D.seasonCheck(w); return msSince(t1); };
sc(at(2027, 3, 19, 23, 50)); sc(at(2027, 3, 19, 23, 50));
const countS = (s) => [...w.ents.values()].filter(e => e.ssn && D.SEASON_CREATURES[e.ssn] && [].concat(D.SEASON_CREATURES[e.ssn].season).includes(s)).length;
const winterN = countS('winter');
const steady = sc(at(2027, 3, 19, 23, 55));
const edgeMs = sc(at(2027, 3, 20, 0, 5));
const springN = countS('spring'), winterLeft = countS('winter');
ok(winterN > 0 && springN > 0 && winterLeft === 0, 'at the spring edge the check takes away ' + winterN + ' winter creatures and puts out ' + springN + ' spring ones');
ok(steady < 2 && edgeMs < 15, 'the season check takes ' + steady.toFixed(2) + ' ms in the middle of a season and ' + edgeMs.toFixed(2) + ' ms at its edge (once in 30 s; a tick has 33 ms)');
// ten times as many season creatures: does the edge still fit in a tick?
const saveCounts = {}; for (const id in D.SEASON_CREATURES) { saveCounts[id] = D.SEASON_CREATURES[id].count; D.SEASON_CREATURES[id].count *= 10; }
sc(at(2027, 6, 20, 22)); sc(at(2027, 6, 20, 22));
const big0 = countS('spring'), bigEdge = sc(at(2027, 6, 21, 1)), big1 = countS('summer');
for (const id in saveCounts) D.SEASON_CREATURES[id].count = saveCounts[id];
ok(bigEdge < 30, 'with ten times the season creatures, the summer edge (' + big0 + ' spring away, ' + big1 + ' summer out) takes ' + bigEdge.toFixed(2) + ' ms');
// plants: their nodes are only switched at the check (nothing per tick)
D.CAL_NOW = at(2027, 3, 19, 23); D.seasonCheck(w);
const nodes = w._ssNodes || []; const offW = nodes.filter(e => e.ssOff).length;
D.CAL_NOW = at(2027, 3, 20, 1); const tp = hr(); D.seasonCheck(w); const plantMs = msSince(tp);
ok(nodes.length > 0 && offW > 0 && nodes.filter(e => e.ssOff).length !== offW, 'season plant nodes are switched at the check (' + nodes.length + ' nodes; ' + offW + ' hidden in late winter, ' + nodes.filter(e => e.ssOff).length + ' in spring), ' + plantMs.toFixed(2) + ' ms with the creatures');
// a whole tick with 120 riders crowded in weather, and the world tick's share of the season and weather hooks
jump(findSlot('bayou', at(2027, 1, 20, 9), 'rain') + 60e3); snaps.clear();
for (const id of [...host.clients.keys()]) host.leave(id);
for (let i = 0; i < 120; i++) rider('bayou', st.x + (i % 12) * 4 - 24, st.z + Math.floor(i / 12) * 4 - 20);
step(2);
const hooks = World.tickHooks; const ht = new Map();
const wrapped = hooks.map(h => { const f = function (ww, dt) { const t2 = hr(); h(ww, dt); ht.set(h, (ht.get(h) || 0) + msSince(t2)); }; return f; });
const orig = hooks.slice(); hooks.splice(0, hooks.length, ...wrapped);
let stepMs = 0, buildMs = 0, bytesOut = 0; const TT = 150;
for (let i = 0; i < TT; i++) {
  let t3 = hr(); host.step(1 / 30); stepMs += msSince(t3); tickN++; D.CAL_NOW = T0 + Math.round(w.t * 1000);
  if (tickN % 3 === 0) { t3 = hr(); for (const id of host.clients.keys()) { const m = host.build(id); bytesOut += JSON.stringify(m).length; } buildMs += msSince(t3); }
}
hooks.splice(0, hooks.length, ...orig);
const ours = orig.filter(h => /seasonCheck|_ssT|wxOf|_wxT/.test(String(h)));
const oursMs = ours.reduce((s, h) => s + (ht.get(h) || 0), 0) / TT;
ok(oursMs < 1, 'with 120 riders crowded in rain on the Bayou Teche the season and weather tick hooks take ' + oursMs.toFixed(3) + ' ms a tick (world tick ' + (stepMs / TT).toFixed(2) + ' ms, snapshots ' + (buildMs / (TT / 3)).toFixed(2) + ' ms each round, ' + Math.round(bytesOut / (TT / 30) / 120 / 1024 * 10) / 10 + ' KB/s a rider before compression)');

console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
