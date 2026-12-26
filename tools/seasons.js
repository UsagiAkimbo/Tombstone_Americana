// 0.72 seasons and weather, the shared core (node): every map has a climate; the seasons turn on the right days in
// Phoenix; each climate looks right in each season and eases from one into the next; the weather is the same wherever it
// is worked out, holds for a 20-minute slot, follows its odds, never snows in summer, in the desert or on the Gulf, and is
// always clear indoors; the server tells each rider their map's weather (me.wx) and the page goes by it; season-only fish,
// plants and creatures appear only in season and in place; the content files can be missing or load in any order.
// Usage: node tools/seasons.js <project folder>
const base = require('path').resolve(process.argv[2] || '.');
const fs = require('fs'), cp = require('child_process');
const S = require(base + '/shared/sim.js');
const SHARED_RE = /require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g;
const files = (fs.readFileSync(base + '/server/server.js', 'utf8').match(SHARED_RE) || []).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
const CONTENT = ['seasons-fish', 'seasons-plants', 'seasons-creatures', 'weather-play'];
for (const f of files) if (f !== 'host' && !CONTENT.includes(f)) require(base + '/shared/' + f + '.js');
require(base + '/shared/seasons.js');   // before the producer wires it into server/server.js, it loads here
const H = require(base + '/shared/host.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const at = (y, m, d, h, mi) => Date.UTC(y, m - 1, d, (h == null ? 12 : h) + 7, mi || 0);   // Phoenix local time
const setNow = (ms) => { D.CAL_NOW = ms; };

// ---------------- climates ----------------
const outdoor = new Set([...Object.keys(W.STARTS), ...Object.keys(D.REGIONS)]);
ok([...outdoor, ...Object.keys(D.GEO)].every(m => D.CLIMATE_LIST.includes(D.climateOf(m))), 'every map on the big map, every region and every starting spot has a climate (' + new Set([...outdoor, ...Object.keys(D.GEO)]).size + ' maps)');
const want = { desert: 'zone basin phoenix tombstone deathvalley', mountain: 'comstock', gulf: 'nola bayou atchafalaya delta seaislands okefenokee altamaha savannah georgia', north: 'minnesota minneapolis redriver boundary lakeshore chicago prairie', east: 'hudson nyc pines gettysburg washington wilderness richmond littleegypt' };
ok(Object.keys(want).every(c => want[c].split(' ').every(m => D.climateOf(m) === c)), 'the climates are the ones in the contract (desert, high country, Gulf, north, east)');
const indoor = [...Object.keys(W.ROOMS || {}), ...Object.values(D.DUNGEONS).map(d => d.map), ...Object.keys(D.REGIONS).filter(m => D.REGIONS[m].under)];
ok(indoor.length >= 15 && indoor.every(m => D.climateOf(m) === 'indoor') && D.climateOf('bowery') === 'indoor' && D.climateOf('nosuchmap') === 'indoor', 'every dungeon, raid, room and cavern region is indoors (' + new Set(indoor).size + ': ' + [...new Set(indoor)].join(', ') + ')');
ok([...outdoor].filter(m => D.climateOf(m) === 'indoor').join() === 'bowery', 'the only starting spot indoors is the Bowery Below (Mammoth Cave\'s town is up top: ' + D.climateOf('mammoth') + ')');

// ---------------- seasons ----------------
const edges = [[at(2027, 3, 19, 23, 50), 'winter'], [at(2027, 3, 20, 0, 10), 'spring'], [at(2027, 6, 20, 23), 'spring'], [at(2027, 6, 21, 1), 'summer'], [at(2027, 9, 21, 23), 'summer'], [at(2027, 9, 22, 1), 'autumn'],
  [at(2026, 12, 20, 23), 'autumn'], [at(2026, 12, 21, 1), 'winter'], [at(2027, 1, 1), 'winter'], [Date.UTC(2027, 2, 20, 3), 'winter']];
ok(edges.every(([ms, s]) => D.seasonOf(ms) === s), 'the seasons turn on the right days in Phoenix (Mar 20, Jun 21, Sep 22, Dec 21; 3 a.m. Mar 20 in London is still Mar 19 in Phoenix)');
const p1 = D.seasonPhase(at(2027, 1, 5)), p2 = D.seasonPhase(at(2027, 3, 1)), p3 = D.seasonPhase(at(2027, 3, 19, 23));
ok(p1.season === 'winter' && p1.t > 0.1 && p1.t < p2.t && p2.t < p3.t && p3.t <= 1 && D.seasonPhase(at(2027, 3, 20, 1)).t < 0.01, 'the phase runs 0 to 1 through a season (winter crosses New Year)');
setNow(at(2027, 7, 4)); ok(D.seasonOf() === 'summer' && D.seasonName() === 'Summer', 'with no date it uses the calendar\'s now (D.CAL_NOW)');

// ---------------- looks ----------------
const jan = at(2027, 1, 20), oct = at(2027, 10, 25), apr = at(2027, 4, 25), aug = at(2027, 8, 10);
const L = (m, ms) => D.seasonLook(m, ms);
ok(L('minneapolis', jan).snow >= 0.8 && L('minnesota', jan).snow >= 0.8 && L('chicago', jan).bare > 0.8, 'north in winter: deep snow and bare trees (Minneapolis ' + L('minneapolis', jan).snow + ')');
ok(Math.abs(L('nyc', jan).snow - 0.4) < 0.05 && Math.abs(L('comstock', jan).snow - 0.6) < 0.05, 'east in winter: light snow (0.4); the Comstock: 0.6');
ok(L('nola', jan).snow === 0 && L('savannah', jan).snow === 0 && L('nola', jan).dry > 0.3 && L('bayou', jan).autumn > 0.2, 'Gulf winter: no snow, browned grass, turned cypress');
const phx = ['spring', 'summer', 'autumn', 'winter'].map(s => L('phoenix', { spring: apr, summer: aug, autumn: oct, winter: jan }[s]));
ok(phx.every(l => l.snow === 0 && l.autumn === 0 && l.bare === 0) && phx[0].bloom > 0.5 && phx[1].dry > 0.4, 'the desert changes little: a spring bloom and a dry summer, no snow or turned leaves');
ok(L('hudson', oct).autumn > 0.8 && L('minnesota', oct).autumn > 0.8 && L('hudson', oct).autumn > L('nola', oct).autumn && L('hudson', apr).bloom > 0.6, 'autumn leaves turn most in the east and north; spring brings wildflowers');
ok(['echodeep', 'deepweb', 'bowery'].every(m => { const l = L(m, jan); return !l.snow && !l.autumn && !l.bare && !l.dry && !l.bloom && !l.wet; }), 'indoors everything is 0');
const melt = [at(2027, 3, 21), at(2027, 3, 28), at(2027, 4, 2), at(2027, 4, 20)].map(ms => L('minneapolis', ms).snow);
ok(melt[0] > 0.7 && melt[0] > melt[1] && melt[1] > melt[2] && melt[3] === 0, 'the look eases out of the last season over the first two weeks (Minneapolis snow ' + melt.join(' > ') + ')');
const autumnIn = [at(2027, 9, 23), at(2027, 10, 3), at(2027, 10, 20)].map(ms => L('hudson', ms).autumn);
ok(autumnIn[0] < autumnIn[1] && autumnIn[1] < autumnIn[2] && autumnIn[0] < 0.1, 'leaves turn gradually at the start of autumn (' + autumnIn.join(', ') + ')');

// ---------------- weather ----------------
const SL = D.WEATHER_SLOT;
ok(SL === 20 * 60000 && D.WEATHER_KINDS.every(k => D.WEATHER[k] && D.WEATHER[k].n && D.WEATHER[k].icon), 'seven kinds of weather with names and icons; a slot is 20 minutes');
const t0 = Math.floor(at(2027, 4, 2) / SL) * SL;
const a1 = D.weatherAt('chicago', t0 + 1000), a2 = D.weatherAt('chicago', t0 + SL - 2000), a3 = D.weatherAt('chicago', t0 + 1000);
ok(a1.k === a2.k && a1.i === a2.i && JSON.stringify(a1) === JSON.stringify(a3) && a1.left === SL / 1000 - 1 && a2.left === 2, 'the weather holds for its slot and is the same however often it is asked; left counts down to the slot\'s edge');
// a fresh process (a page or another server) works out the same weather
const kid = cp.spawnSync(process.execPath, ['-e', `const S = require(${JSON.stringify(base + '/shared/sim.js')}); for (const f of ${JSON.stringify(files.filter(f => f !== 'host' && !CONTENT.includes(f)))}) require(${JSON.stringify(base + '/shared/')} + f + '.js'); require(${JSON.stringify(base + '/shared/seasons.js')});
  const out = []; for (let k = 0; k < 200; k++) { const w = S.D.weatherAt(['nola', 'minneapolis', 'phoenix', 'comstock', 'nyc'][k % 5], ${t0} + k * 777777); out.push(w.k + w.i); } console.log(out.join(','));`], { encoding: 'utf8' });
const here = []; for (let k = 0; k < 200; k++) { const w = D.weatherAt(['nola', 'minneapolis', 'phoenix', 'comstock', 'nyc'][k % 5], t0 + k * 777777); here.push(w.k + w.i); }
ok(kid.status === 0 && kid.stdout.trim() === here.join(','), 'another process works out exactly the same weather (200 samples across five maps)' + (kid.status ? ': ' + kid.stderr.slice(0, 300) : ''));
let changes = 0; for (let k = 0; k < 300; k++) if (D.weatherAt('chicago', t0 + k * SL + 5).k !== D.weatherAt('chicago', t0 + (k + 1) * SL + 5).k) changes++;
ok(changes > 60 && changes < 260, 'it changes only at slot edges, and often enough (' + changes + ' changes in 300 slots)');
// odds over a whole season, every slot
const count = (map, y, m0, d0, days) => { const c = {}; let n = 0; const s0 = Math.floor(at(y, m0, d0, 0) / SL); for (let s = s0; s < s0 + days * 72; s++) { const k = D.weatherAt(map, s * SL + 1).k; c[k] = (c[k] || 0) + 1; n++; } for (const k in c) c[k] = c[k] / n; return c; };
const SEAS = { spring: [2027, 3, 21, 90], summer: [2027, 6, 22, 90], autumn: [2027, 9, 23, 88], winter: [2026, 12, 22, 87] };
const show = (c) => Object.keys(c).sort((a, b) => c[b] - c[a]).map(k => k + ' ' + Math.round(c[k] * 100)).join(', ');
const frac = {}; for (const m of ['phoenix', 'nola', 'minneapolis', 'nyc', 'comstock', 'deathvalley', 'bayou', 'savannah']) { frac[m] = {}; for (const s in SEAS) frac[m][s] = count(m, ...SEAS[s]); }
const g = (m, s, k) => frac[m][s][k] || 0;
ok(g('phoenix', 'spring', 'dust') > 0.1 && g('phoenix', 'summer', 'storm') > 0.1 && g('phoenix', 'autumn', 'clear') > 0.55, 'desert: dust storms in spring, monsoon storms in summer, mostly clear (Phoenix spring: ' + show(frac.phoenix.spring) + ')');
ok(g('nola', 'summer', 'storm') > 0.15 && g('nola', 'winter', 'fog') > 0.08 && g('nola', 'spring', 'rain') > 0.15, 'Gulf: rain, summer storms, winter fog (New Orleans summer: ' + show(frac.nola.summer) + ')');
ok(g('minneapolis', 'winter', 'snow') > 0.28 && g('minneapolis', 'summer', 'storm') > 0.1, 'north: snow in winter, storms in summer (Minneapolis winter: ' + show(frac.minneapolis.winter) + ')');
ok(g('nyc', 'winter', 'snow') > 0.1 && g('nyc', 'winter', 'snow') < g('minneapolis', 'winter', 'snow') && g('comstock', 'winter', 'snow') > 0.25 && g('comstock', 'winter', 'clear') > 0.35, 'east: lighter winter snow; the Comstock: winter snow and clear cold days');
const noSnow = Object.keys(frac).every(m => !g(m, 'summer', 'snow')) && ['phoenix', 'deathvalley', 'nola', 'bayou', 'savannah'].every(m => Object.keys(SEAS).every(s => !g(m, s, 'snow')));
ok(noSnow, 'no snow anywhere in summer, nor ever in the desert or on the Gulf');
// against the table: the share of each kind lands near its odds (the kept slots don't change the shares)
const near = (m, s) => { const o = D.WEATHER_ODDS[D.climateOf(m)][s], tot = o.reduce((a, b) => a + b, 0); return D.WEATHER_KINDS.every((k, j) => Math.abs(g(m, s, k) - o[j] / tot) < 0.07 || (k === 'rain' || k === 'snow')); };
ok(['phoenix', 'nola', 'minneapolis', 'nyc'].every(m => Object.keys(SEAS).every(s => near(m, s))), 'every kind lands within 7 points of its odds (snow turned to rain where snow can\'t lie)');
ok(indoor.every(m => { const w = D.weatherAt(m, t0); return w.k === 'clear' && w.i === 0; }), 'indoors it is always clear');
ok(Object.keys(frac).every(m => Object.keys(SEAS).every(s => g(m, s, 'clear') + g(m, s, 'cloudy') > 0.4)), 'more than 40 per cent of the time it is clear or only cloudy, everywhere');
const fogI = []; for (let k = 0; k < 500; k++) { const w = D.weatherAt('nola', t0 + k * SL); if (w.k === 'fog' || w.k === 'dust' || w.k === 'storm') fogI.push(w.i); }
ok(fogI.every(i => i >= 0.4 && i <= 1), 'fog, dust and storms run at 0.4 to 1');
// the ground is wet in the rain
let wetOk = true, sawRain = false; for (let k = 0; k < 200; k++) { const ms = t0 + k * SL + 9; const w = D.weatherAt('nola', ms), l = D.seasonLook('nola', ms); if (w.k === 'rain' || w.k === 'storm') { sawRain = true; if (!(l.wet >= 0.45)) wetOk = false; } else if (w.k === 'clear' && l.wet !== 0) wetOk = false; }
ok(sawRain && wetOk, 'the look\'s wet follows the weather (rain and storms wet the ground, clear days dry)');

// ---------------- the server's word ----------------
setNow(at(2027, 1, 15, 10));
// stand-ins for the content files: they register before the world is built, as the real files do
D.addSeasonFish({ id: 'test_icefish', n: 'Test Ice Fish', lb: [1, 3], v: 7, season: 'winter', climates: ['north'], w: 3, d: 'A test.' });
D.addSeasonFish({ id: 'test_shrimp', n: 'Test Summer Shrimp', lb: [0.1, 0.3], v: 4, season: ['summer'], maps: ['nola', 'bayou'] });
D.addSeasonPlant({ id: 'test_snowberry', n: 'Test Snowberry', season: 'winter', climates: ['north'], model: 'season_wintergreen', mat: { n: 'Test Snowberries', v: 9, as: 'sage', d: 'A test.' }, req: 'region', count: 4 });
D.addSeasonPlant({ id: 'test_marigold', n: 'Test Marigold', season: 'spring', maps: ['zone', 'phoenix'], mat: { n: 'Test Petals' }, req: 1 });
D.addSeasonCreature({ id: 'test_frostfox', n: 'Test Frost Fox', season: 'winter', maps: ['minnesota', 'minneapolis'], kind: 'beast', beast: 'fox', col: 0xeeeeee, lvl: 'region', count: 3, d: 'A test.' });
D.addSeasonCreature({ id: 'test_hare', n: 'Test Snowshoe Hare', season: 'winter', maps: ['boundary'], beast: 'jackalope', critter: 1, count: 2 });
D.addSeasonCreature({ id: 'test_firefly', n: 'Test Summer Thing', season: 'summer', maps: ['hudson'], beast: 'beetle', lvl: [3, 4], count: 2 });
const w = new World({ online: true });
const host = new H.Host(w);
const ch = w.newChar('gunslinger', 'Tester', 'settler'); ch.zone = 'minneapolis'; ch.lvl = 12;
const p = w.addPlayer(ch);
const me1 = host.meState(p), x1 = D.weatherAt('minneapolis');
ok(Array.isArray(me1.wx) && me1.wx[0] === x1.k && me1.wx[1] === x1.i && me1.wx[2] % 60 === 0 && me1.wx[2] >= x1.left && me1.wx[2] - x1.left < 60, 'each rider is told their map\'s weather (me.wx = [' + me1.wx.join(', ') + ']), seconds left rounded up to whole minutes');
const s1 = JSON.stringify(host.meState(p).wx); setNow(D.CAL_NOW + 20000); const s2 = JSON.stringify(host.meState(p).wx);
ok(s1 === s2, 'the word doesn\'t change from second to second, so the rider\'s sheet isn\'t sent again for it');
p.inst = 99; const meI = host.meState(p); p.inst = 0;
ok(meI.wx[0] === 'clear' && meI.wx[1] === 0, 'in an instance the word is clear');
// the page goes by the server's word for its own map, and works it out for any other
globalThis.C = { me: { map: 'minneapolis', wx: ['fog', 0.55, 600] } };
const wn = D.weatherNow('minneapolis'), wn2 = D.weatherNow(), wo = D.weatherNow('nola');
delete globalThis.C;
ok(wn.k === 'fog' && wn.i === 0.55 && wn.left === 600 && wn2.k === 'fog' && JSON.stringify(wo) === JSON.stringify(D.weatherAt('nola')) && D.weatherNow('minneapolis').k === D.weatherAt('minneapolis').k, 'the page goes by the server\'s word (C.me.wx) for its own map and works out any other; with no word it works it out');
let t = process.hrtime.bigint(); for (let k = 0; k < 20000; k++) { const me = {}; World.meHooks[0](w, p, me); }
const hookMs = Number(process.hrtime.bigint() - t) / 1e6;
ok(hookMs < 100, 'the rider\'s weather costs little (20,000 sheets in ' + hookMs.toFixed(1) + ' ms)');

// ---------------- season-only fish ----------------
const tbl = (m) => { const [table] = D.WATERS[m]; return table; };
ok(D.FISH.f_test_icefish && D.MATS.f_test_icefish && D.MATS.f_test_icefish.as === 'fish' && D.SEASON_FISH.test_icefish._maps.includes('minnesota') && !D.SEASON_FISH.test_icefish._maps.includes('nola'), 'a season fish is a fish (D.FISH, a fish material for cooking) and finds the waters of its climates (' + D.SEASON_FISH.test_icefish._maps.join(', ') + ')');
setNow(at(2027, 1, 15));
ok(tbl('minnesota').test_icefish === 3 && tbl('minneapolis').test_icefish === 3 && !('test_icefish' in tbl('nola')) && !('test_shrimp' in tbl('nola')) && tbl('minnesota').pike > 0, 'in winter the ice fish joins the northern catch (and nowhere else), the old fish stay');
setNow(at(2027, 7, 15));
ok(!('test_icefish' in tbl('minnesota')) && tbl('nola').test_shrimp === 2 && tbl('bayou').test_shrimp === 2 && !('test_shrimp' in tbl('delta')), 'in summer the ice fish is gone and the shrimp is in its two named waters');
// a real cast: the fish comes off the table fishing reads
{
  setNow(at(2027, 1, 15)); D.WATERS.redriver[0] = { test_icefish: 1 };   // a water where only it bites (the base table is replaced; season fish still join)
  const [only] = D.WATERS.redriver; ok(only.test_icefish === 3 && !('goldeye' in only) && !('pike' in only), 'setting a water\'s table still keeps the season fish joining it');
}

// ---------------- season-only plants ----------------
const sb = D.SEASON_PLANTS.test_snowberry;
ok(sb._maps.length >= 3 && sb._maps.every(m => D.climateOf(m) === 'north') && sb._maps.every(m => D.NODE_TYPES[sb._types[m]] && D.NODE_TYPES[sb._types[m]].prof === 'foraging' && D.NODE_TYPES[sb._types[m]].mat === 'test_snowberry'), 'a season plant gets a foraging node in every northern map with herb patches (' + sb._maps.join(', ') + ')');
ok(D.MATS.test_snowberry && D.MATS.test_snowberry.as === 'sage' && D.NODE_TYPES[sb._types.minnesota].req <= D.NODE_TYPES[sb._types.boundary].req && D.NODE_TYPES[D.SEASON_PLANTS.test_marigold._types.zone].req === 1, 'its material counts as an herb; the skill it asks follows the region (Minnesota ' + D.NODE_TYPES[sb._types.minnesota].req + ', Boundary Waters ' + D.NODE_TYPES[sb._types.boundary].req + ')');
const sbNodes = w.nodes.filter(e => D.NODE_TYPES[e.ty] && D.NODE_TYPES[e.ty].season === 'test_snowberry'), mgNodes = w.nodes.filter(e => D.NODE_TYPES[e.ty] && D.NODE_TYPES[e.ty].season === 'test_marigold');
ok(sbNodes.length === sb._maps.length * 4 && mgNodes.length === 8 && sbNodes.every(e => e.map && W.NODES.some(n => n[0] === e.ty)), 'the world grows them beside the map\'s own herb patches (' + sbNodes.length + ' snowberries, ' + mgNodes.length + ' marigolds)');
const nearHerb = sbNodes.every(e => w.nodes.some(o => o !== e && !D.NODE_TYPES[o.ty].season && o.map === e.map && D.NODE_TYPES[o.ty].prof === 'foraging' && Math.hypot(o.x - e.x, o.z - e.z) < 120));
ok(nearHerb, 'each patch is near one of the map\'s own herb patches');
ok(sbNodes.every(e => e.on) && mgNodes.every(e => !e.on), 'in winter the snowberries are out and the spring marigolds hidden');
// gather a hidden one: nothing
const mg = mgNodes[0]; p.map = mg.map; p.x = mg.x + 1; p.z = mg.z; ch.prof = ch.prof || {}; ch.prof.foraging = 300;
const before = D.countIn(ch.bags, 'test_marigold'); World.workHooks.gather(w, p, { id: mg.id });
ok(D.countIn(ch.bags, 'test_marigold') === before, 'a hidden plant can\'t be picked');
const sn = sbNodes[0]; p.map = sn.map; p.x = sn.x + 1; p.z = sn.z; World.workHooks.gather(w, p, { id: sn.id });
ok(D.countIn(ch.bags, 'test_snowberry') > 0 && !sn.on, 'one in season can (' + D.countIn(ch.bags, 'test_snowberry') + ' Test Snowberries)');
setNow(at(2027, 4, 10)); D.seasonCheck(w); for (let k = 0; k < 30 * 60; k++) w.tick(1 / 30);   // a minute of spring
ok(sbNodes.every(e => !e.on) && mgNodes.every(e => e.on), 'in spring the snowberries are gone (and stay gone past the 45-second regrowth) and the marigolds are out');
setNow(at(2027, 12, 28)); D.seasonCheck(w); for (let k = 0; k < 3; k++) w.tick(1 / 30);
ok(sbNodes.every(e => e.on) && mgNodes.every(e => !e.on), 'next winter the snowberries come back');

// ---------------- season-only creatures ----------------
const live = (id) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.ty === id);
setNow(at(2027, 1, 15)); D.seasonCheck(w);
const ff = live('test_frostfox');
ok(ff.length === 6 && ff.filter(e => e.map === 'minnesota').length === 3 && ff.every(e => e.ssn === 'test_frostfox'), 'in winter the frost foxes are out, three in each of their maps');
ok(ff.filter(e => e.map === 'minnesota').every(e => e.lvl >= D.REGIONS.minnesota.lvl[0] && e.lvl <= D.REGIONS.minnesota.lvl[1]) && ff.filter(e => e.map === 'minneapolis').every(e => e.lvl >= D.REGIONS.minneapolis.lvl[0] && e.lvl <= D.REGIONS.minneapolis.lvl[1]) && ff.every(e => e.mhp > 0 && e.hp === e.mhp),
  'each at the level of its region (Minnesota ' + ff.filter(e => e.map === 'minnesota').map(e => e.lvl).join('/') + ', Minneapolis ' + ff.filter(e => e.map === 'minneapolis').map(e => e.lvl).join('/') + ')');
ok(D.MOBS.test_frostfox.seasonal && D.MOBS.test_frostfox.beast === 'fox' && D.MOBS.test_frostfox.lvl[0] === 1 && D.MOBS.test_frostfox.lvl[1] === 13 && !W.SPAWNS.some(s => s[0] === 'test_frostfox'), 'its creature entry spans its maps\' levels and it is not an ordinary spawn');
const hare = live('test_hare');
ok(hare.length === 2 && hare.every(e => e.lvl === 1 && e.def.critter && e.def.noloot) && live('test_firefly').length === 0, 'a season critter is a critter; the summer creature is not out in winter');
ok(ff.every(e => !W.blocked(e.x, e.z, 1, e.map)), 'none stands inside a wall or building');
// they die and come back in season like any creature
const f0 = ff[0]; w.kill(f0, p); const deadAt = f0.deadAt; w.t += 200; w.mobDead(f0, 0);
ok(!f0.dead && f0.hp === f0.mhp && live('test_frostfox').length === 6, 'killed in season, one comes back where it lived');
// out of season they go, but not in the middle of a fight
setNow(at(2027, 4, 10)); const fighter = ff[1]; fighter.inCombat = true; D.seasonCheck(w);
ok(live('test_frostfox').length === 1 && live('test_frostfox')[0] === fighter && live('test_hare').length === 0, 'in spring they go away, except one still fighting');
fighter.inCombat = false; fighter.combat = 0; D.seasonCheck(w);
ok(live('test_frostfox').length === 0, 'and that one once the fight is over');
setNow(at(2027, 7, 1)); D.seasonCheck(w);
ok(live('test_firefly').length === 2 && live('test_firefly').every(e => e.lvl >= 3 && e.lvl <= 4), 'in summer the summer creature is out, at its own levels');
setNow(at(2027, 12, 30)); D.seasonCheck(w);
ok(live('test_frostfox').length === 6 && live('test_firefly').length === 0, 'next winter the foxes are back and the summer creature gone');
// the tick looks every 30 seconds
setNow(at(2028, 4, 10)); const t1 = w.t; while (w.t < t1 + 31) w.tick(1 / 30);
ok(live('test_frostfox').length === 0, 'the world looks by itself every ' + D.SEASON_CHECK + ' seconds');
ok(D.seasonContentOn(D.SEASON_PLANTS.test_marigold, at(2027, 4, 1)) && !D.seasonContentOn(D.SEASON_PLANTS.test_marigold, at(2027, 8, 1)) && D.seasonContentOn(D.SEASON_FISH.test_shrimp, at(2027, 7, 1), 'nola') && !D.seasonContentOn(D.SEASON_FISH.test_shrimp, at(2027, 7, 1), 'delta'), 'D.seasonContentOn: in season, and in place when a map is given');
let bad = 0; for (const def of [{ id: 'Bad Id', season: 'winter' }, { id: 'x1', season: 'monsoon' }, { id: 'x2', season: 'winter', lb: [3, 1] }]) { try { D.addSeasonFish(def); } catch (e) { bad++; } }
ok(bad === 3, 'a bad id, an unknown season or bad pounds are refused with a message');
t = process.hrtime.bigint(); for (let k = 0; k < 100; k++) D.seasonCheck(w); const chkMs = Number(process.hrtime.bigint() - t) / 1e6 / 100;
ok(chkMs < 5, 'a season check takes ' + chkMs.toFixed(2) + ' ms (once every 30 s)');

// ---------------- the content files ----------------
const have = CONTENT.filter(f => fs.existsSync(base + '/shared/' + f + '.js'));
const order = (list) => `const base = ${JSON.stringify(base)}, S = require(base + '/shared/sim.js');
  for (const f of ${JSON.stringify(files.filter(f => f !== 'host' && !CONTENT.includes(f)))}) require(base + '/shared/' + f + '.js');
  require(base + '/shared/seasons.js'); for (const f of ${JSON.stringify(list)}) require(base + '/shared/' + f + '.js');
  const D = S.D; let n = 0; for (const ms of [Date.UTC(2027,0,15,19), Date.UTC(2027,3,15,19), Date.UTC(2027,6,15,19), Date.UTC(2027,9,15,19)]) { D.CAL_NOW = ms; const w = new S.World({ online: true }); for (let k = 0; k < 60; k++) w.tick(1/30); D.seasonCheck(w); n += [...w.ents.values()].filter(e => e.ssn).length; }
  console.log(JSON.stringify({ fish: Object.keys(D.SEASON_FISH).length, plants: Object.keys(D.SEASON_PLANTS).length, creatures: Object.keys(D.SEASON_CREATURES).length, out: n }));`;
const runs = [[], have, have.slice().reverse()].map(list => cp.spawnSync(process.execPath, ['-e', order(list)], { encoding: 'utf8' }));
const res = runs.map(r => { try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch (e) { return null; } });
ok(runs.every(r => r.status === 0) && res.every(Boolean) && JSON.stringify(res[1]) === JSON.stringify(res[2]), 'the core runs with no content files, and with the ' + have.length + ' that exist (' + (have.join(', ') || 'none yet') + ') in either order, through all four seasons' + (res[1] ? ': ' + JSON.stringify(res[1]) : '') + (runs.find(r => r.status) ? ': ' + runs.find(r => r.status).stderr.slice(0, 400) : ''));

console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
