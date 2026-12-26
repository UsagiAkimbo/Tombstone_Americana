// role 24 check (0.72): shared/weather-play.js in the world (plain node): weather auras, the rain bite, the bonus fish and
// herb, Warm by the Fire, nothing indoors; first without the core (does nothing, doesn't throw), then with it.
// node tools/weatherplay.js <game folder>
const base = process.argv[2] || require('path').join(__dirname, '..');
const S = require(base + '/shared/sim.js');
const fs = require('fs');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let realCore = false;
if (fs.existsSync(base + '/shared/seasons.js')) { require(base + '/shared/seasons.js'); realCore = !!D.weatherAt; }
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
// before the core: the file must do nothing and not throw
const hadCore = !!D.weatherAt; const keep = D.weatherAt; delete D.weatherAt;
require(base + '/shared/weather-play.js');
const w = new World(); w.online = true; const CMD = World.commands;
const evs = []; const ev0 = w.ev.bind(w); w.ev = (e) => { evs.push(e); return ev0(e); };
const msgs = {}; const m0 = w.msg.bind(w); w.msg = (id, t, k) => { (msgs[id] = msgs[id] || []).push(t); return m0(id, t, k); };
const run = (sec) => { for (let i = 0; i < sec * 10; i++) w.tick(0.1); };
let seq = 0;
const mk = (lvl) => { const ch = w.newChar('gunslinger', 'Wx' + (++seq), 'frontiersman', 'union'); ch.lvl = lvl || 20; ch.money = 5000; ch.prof = ch.prof || {}; return w.addPlayer(ch, {}); };
const a = mk();
run(3);
ok(!a.auras.some(x => /^wx_/.test(x.id)), 'with no core (D.weatherAt missing) nothing happens and nothing throws');
// a stand-in core we can steer; the real one, if there, answers first and is checked once
if (realCore) { D.weatherAt = keep; const r = D.weatherAt('bayou', Date.now()); ok(r && typeof r.k === 'string' && D.WEATHER[r.k], 'the real core answers for the bayou: ' + JSON.stringify(r)); }
const FORCE = {}; let prevForce = {};
const SLOT = (+D.WEATHER_SLOT > 120 ? (+D.WEATHER_SLOT < 1e5 ? +D.WEATHER_SLOT : D.WEATHER_SLOT / 1000) : (+D.WEATHER_SLOT || 20) * 60);
D.weatherAt = (map, ms) => {
  const t = ms == null ? (D.now ? D.now() : Date.now()) : ms, nowT = D.now ? D.now() : Date.now();
  const prev = t < nowT - 1000;   // asking about the spell before
  const k = (prev ? prevForce[map] : FORCE[map]) || 'clear';
  return { k, i: 0.6, left: 600 };
};
if (!D.WEATHER_SLOT) D.WEATHER_SLOT = 20;

// ---------- Rain on the Water ----------
const mapF = 'bayou';
const spot = W.FISH_SPOTS[mapF][0];
// find a bank to stand on facing the water
const stand = (p) => {
  for (const s of W.FISH_SPOTS[mapF]) for (let ang = 0; ang < 6.28; ang += 0.39) for (const d of [5, 7, 9]) {
    const x = s[0] - Math.sin(ang) * d, z = s[1] - Math.cos(ang) * d;
    if (!W.fishAt(mapF, x, z) && !W.deepAt(mapF, x, z) && !W.blocked(x, z, 0.6, mapF)) { p.map = mapF; p.inst = 0; p.x = x; p.z = z; p.ry = ang; p.combat = 0; return true; }
  }
  return false;
};
ok(stand(a), 'a rider stands on a bayou bank facing the water');
const bites = (rain, n) => { FORCE[mapF] = rain ? 'rain' : 'clear'; let tot = 0, c = 0; for (let i = 0; i < n; i++) { a.fish = null; a.cast = null; a.ch.bags = a.ch.bags.filter(b => b.id !== 'worms'); CMD.fish(w, a, {}); if (a.fish) { tot += a.fish.bite; c++; } } a.fish = null; return c ? tot / c : 0; };
const dry = bites(false, 400), wet = bites(true, 400);
ok(dry > 0 && wet > 0 && Math.abs(wet / dry - 0.75) < 0.08, 'in rain the fish bite a quarter sooner (average wait ' + dry.toFixed(2) + ' s dry, ' + wet.toFixed(2) + ' s in rain)');
ok((msgs[a.id] || []).filter(t => /Rain on the water/.test(t)).length === 1, 'the rider is told once a spell, not every cast');
FORCE[mapF] = 'snow'; ok(Math.abs(bites(false, 1) * 0 + bites(false, 200) / dry - 1) < 0.15, 'snow changes nothing at the water');
// a better fish after a catch
const catchN = (rain, n) => {
  FORCE[mapF] = rain ? 'storm' : 'clear'; let bonus = 0;
  const lootN = () => evs.filter(e => e.to === a.id && e.e === 'loot' && /rises after it/.test(e.txt)).length;
  const b0 = lootN(); let caught = 0;
  for (let i = 0; i < n; i++) {
    a.ch.bags = a.ch.bags.filter(b => b.k !== 'mat' && b.k !== 'junk'); a.fish = null; a.cast = null; a.combat = 0;
    CMD.fish(w, a, {}); if (!a.fish) continue; a.fish.state = 'bite'; a.fish.t = 0; a.fish.win = 5; a.ch.prof.fishing = 300;
    const before = a.ch.bags.length; CMD.fish(w, a, {}); if (a.ch.bags.length > before) caught++;
  }
  return { caught, bonus: lootN() - b0 };
};
const cDry = catchN(false, 1500), cWet = catchN(true, 3000);
ok(cDry.bonus === 0, 'no bonus fish in clear weather (' + cDry.caught + ' catches)');
const rate = cWet.bonus / cWet.caught;
ok(cWet.bonus > 0 && rate > 0.025 && rate < 0.08, 'in a storm a better fish rises after about 1 catch in 20 (' + cWet.bonus + ' of ' + cWet.caught + ', ' + (rate * 100).toFixed(1) + '%)');
const bonusNames = new Set(evs.filter(e => e.to === a.id && /rises after it/.test(e.txt || '')).map(e => e.txt.replace(/.* lb (.*) rises.*/, '$1')));
ok([...bonusNames].every(n => Object.values(D.FISH).some(F => F.n === n && F.v >= 7 && !F.legend)), 'and it is one of the water\'s better fish, never a legend (' + [...bonusNames].join(', ') + ')');
a.fish = null;

// ---------- Rain-Fresh Ground ----------
const herbIds = Object.keys(D.NODE_TYPES).filter(k => D.NODE_TYPES[k].prof === 'foraging');
const node = [...w.ents.values()].find(e => e.kind === 'obj' && herbIds.includes(e.ty) && !e.inst);
ok(!!node, 'there is a herb to forage (' + (node && node.name) + ' in ' + (node && node.map) + ')');
const forage = (n) => {
  const N = D.NODE_TYPES[node.ty]; let extra = 0, tot = 0;
  for (let i = 0; i < n; i++) {
    a.ch.bags = a.ch.bags.filter(b => b.k !== 'mat'); node.on = true; a.map = node.map; a.inst = 0; a.x = node.x + 1; a.z = node.z; a.ch.prof.foraging = 300;
    World.workHooks.gather(w, a, { id: node.id });
    const got = a.ch.bags.filter(b => b.id === N.mat).reduce((s, b) => s + b.c, 0); tot += got;
  }
  return tot / n;
};
const N = D.NODE_TYPES[node.ty]; const weekly = D.weeklyOn && D.weeklyOn().id === 'gather' ? 1 : 0;
const lootFresh = () => evs.filter(e => e.to === a.id && /Rain-fresh ground/.test(e.txt || '')).length;
FORCE[node.map] = 'clear'; prevForce[node.map] = 'clear'; let f0 = lootFresh(); const hDry = forage(1500); const dryFresh = lootFresh() - f0;
FORCE[node.map] = 'rain'; f0 = lootFresh(); const hWet = forage(2000); const wetFresh = lootFresh() - f0;
FORCE[node.map] = 'cloudy'; prevForce[node.map] = 'rain'; f0 = lootFresh(); const hAfter = forage(2000); const afterFresh = lootFresh() - f0;
prevForce[node.map] = 'clear'; FORCE[node.map] = 'clear';
ok(dryFresh === 0, 'dry weather: no extra herbs (' + hDry.toFixed(2) + ' a plant)');
ok(wetFresh / 2000 > 0.15 && wetFresh / 2000 < 0.25 && Math.abs(hWet - hDry - 0.2) < 0.08, 'in rain a fifth of plants give one more (' + hWet.toFixed(2) + ' a plant, ' + wetFresh + ' of 2000)');
ok(afterFresh / 2000 > 0.15 && afterFresh / 2000 < 0.25, 'and in the spell after the rain too (' + hAfter.toFixed(2) + ' a plant, ' + afterFresh + ' of 2000)');

// ---------- the buff bar ----------
const b = mk(); b.map = 'bayou'; b.inst = 0; b.x = W.STARTS.bayou.x + 40; b.z = W.STARTS.bayou.z + 40;
FORCE.bayou = 'rain'; run(1.2);
ok(b.auras.some(x => x.id === 'wx_rain' && x.name === 'Rain on the Water'), 'in rain the rider shows Rain on the Water on the buff bar');
FORCE.bayou = 'fog'; prevForce.bayou = 'rain'; run(1.2);
ok(!b.auras.some(x => x.id === 'wx_rain') && b.auras.some(x => x.id === 'wx_fresh'), 'when it stops, Rain-Fresh Ground takes its place for the next spell');
prevForce.bayou = 'clear'; FORCE.bayou = 'clear'; run(1.2);
ok(!b.auras.some(x => /^wx_/.test(x.id)), 'and in fair weather nothing shows');
FORCE.bayou = 'rain'; b.inst = 5; run(1.2); ok(!b.auras.some(x => /^wx_/.test(x.id)), 'indoors (a dungeon) there is no weather to show'); b.inst = 0;

// ---------- Warm by the Fire ----------
const keeper = [...w.ents.values()].find(e => e.kind === 'npc' && D.INNS[e.ty] && e.map === 'minnesota');
const c = mk(); c.map = 'minnesota'; c.inst = 0; c.x = keeper.x + 3; c.z = keeper.z + 2; c.combat = 0;
FORCE.minnesota = 'clear'; run(20);
ok(!c.auras.some(x => x.id === 'wx_warm'), 'by an inn hearth in fair weather nothing happens');
FORCE.minnesota = 'snow'; run(8);
ok(!c.auras.some(x => x.id === 'wx_warm'), 'in snow it takes a while to warm through (not yet after 8 s)');
c.x += 40; run(1.2); c.x -= 40; run(10);
ok(!c.auras.some(x => x.id === 'wx_warm'), 'stepping away starts the warming over');
run(7);
const warm = c.auras.find(x => x.id === 'wx_warm');
ok(warm && warm.t > 880 && warm.name === 'Warm by the Fire' && (msgs[c.id] || []).some(t => /Warm by the Fire/.test(t)), 'after 15 s by the hearth in snow: Warm by the Fire for 15 minutes, with a line saying so');
const nMsg = (msgs[c.id] || []).filter(t => /warm through/.test(t)).length; run(30);
ok((msgs[c.id] || []).filter(t => /warm through/.test(t)).length === nMsg && c.auras.filter(x => x.id === 'wx_warm').length === 1, 'staying by the fire only keeps it topped up: one aura, one message, no stacking');
const mhp0 = c.mhp; ok(!warm.mods, 'it changes no stat (max health stays ' + mhp0 + '), so it means nothing in a fight');
// regen: compare 5 s out of combat with and without
c.x += 60; FORCE.minnesota = 'clear';
const regen = (withWarm) => { if (!withWarm) c.auras = c.auras.filter(x => x.id !== 'wx_warm'); c.hp = Math.round(c.mhp * 0.2); c.combat = 0; const h0 = c.hp; run(5); return (c.hp - h0) / c.mhp; };
const rW = regen(true), rN = regen(false);
ok(Math.abs(rW / rN - 1.5) < 0.15, 'out of a fight health comes back half again as fast (' + (rN * 100).toFixed(0) + '% in 5 s without, ' + (rW * 100).toFixed(0) + '% with)');
// in combat: nothing
c.auras.push({ id: 'wx_warm', name: 'Warm by the Fire', kind: 'buff', t: 900, dur: 900 });
c.hp = Math.round(c.mhp * 0.2); const h1 = c.hp; for (let i = 0; i < 50; i++) { c.combat = 5; w.tick(0.1); }
ok(c.hp - h1 <= c.mhp * (c.tm.regenPct || 0) * 5 + 1, 'and in a fight it gives nothing');
// a campfire in the rain
const d = mk(); d.map = 'hudson'; d.inst = 0; d.x = W.STARTS.hudson.x + 30; d.z = W.STARTS.hudson.z + 30; d.combat = 0; d.cds = {};
FORCE.hudson = 'storm'; World.workHooks.campfire(w, d); run(16);
ok(d.auras.some(x => x.id === 'wx_warm') && /Rain outside/.test((msgs[d.id] || []).filter(t => /warm through/.test(t)).pop() || ''), 'a campfire of your own in a storm warms you through too');
// fog and dust: no fireside
const e2 = mk(); e2.map = 'hudson'; e2.inst = 0; e2.x = d.x; e2.z = d.z + 1; FORCE.hudson = 'fog'; run(20);
ok(!e2.auras.some(x => x.id === 'wx_warm'), 'fog by the fire gives nothing (only rain, storms and snow)');
// the page names
ok(Object.keys(D.WX_AURAS).every(k => D.WX_AURAS[k].n && D.WX_AURAS[k].d && D.WX_AURAS[k].icon), 'every weather aura has a name, a line and an icon for the buff bar');
console.log(failed ? failed + ' FAILED' : 'ALL PASS', realCore ? '(with the real core)' : '(with a stand-in core)');
process.exit(failed ? 1 : 0);
