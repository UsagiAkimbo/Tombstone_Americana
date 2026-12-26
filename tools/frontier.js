// 0.58 the frontier's trades, Fishing and the Frontier Journal (node): every region gathers its own ore, herbs and
// cloth, and they stand in for the old materials in old recipes; skinning goes by family with trophies and ichor;
// meat by family; the regional, trophy and tonic recipes all ask for things the world gives; a regional piece, a folk
// tonic and a regional dish can be made; Fishing casts, bites, reels, spooks, loses fish, uses worms, depletes
// schools that move on, refuses the dry Reach, logs the biggest catch and lands a fish of legend in a school; fish
// cook; the journal finds keepsakes, pays out a full set with its keepsake box, hangs trophies and counts the
// bestiary; and the deeds are there.
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
const fs = require('fs');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const REGIONS = ['phoenix', 'hudson', 'pines', 'bayou', 'atchafalaya', 'prairie', 'lakeshore', 'minnesota', 'redriver', 'boundary', 'georgia', 'okefenokee', 'seaislands', 'bowery', 'littleegypt', 'delta', 'tombstone', 'comstock', 'altamaha', 'deathvalley'];
const OLD = new Set(['copper', 'silver', 'sage', 'ghost']);
const mkP = (cls, lvl, map) => { const ch = w.newChar(cls, 'T' + Math.floor(Math.random() * 1e6)); ch.lvl = lvl; ch.money = 1e6; ch.prof = ch.prof || { prospecting: 1, foraging: 1, skinning: 1, cooking: 1, fishing: 1 }; const p = w.addPlayer(ch, {}); if (map) p.map = map; return p; };
const bag = (p, id, c) => p.ch.bags.push({ k: 'mat', id, n: D.MATS[id].n, c, v: D.MATS[id].v });
// 0.59: clear the creatures round a test rider, so a wandering nutria or crow can't drag them into a fight
const calm = (p) => { for (const e of [...w.ents.values()]) if (e !== p && e.ty && D.MOBS[e.ty] && e.map === p.map && Math.hypot(e.x - p.x, e.z - p.z) < 45) w.remove(e); p.combat = 0; };
const run = (n, dt) => { for (let i = 0; i < n; i++) w.tick(dt || 0.1); };

console.log('-- regional gathering');
{ const bad = [], seen = {};
  for (const n of w.nodes) { if (!REGIONS.includes(n.map)) continue; const N = D.NODE_TYPES[n.ty]; if (OLD.has(n.ty) || !N || N.reg !== n.map) bad.push(n.map + ':' + n.ty); (seen[n.map] = seen[n.map] || new Set()).add(n.ty); }
  ok(!bad.length, 'no region outside the Reach and the basin hands out the desert set any more ' + bad.slice(0, 5).join(' '));
  ok(REGIONS.every(m => seen[m] && seen[m].size >= 4), 'every one of the 18 regions has its own two ores and two herbs out in the world: ' + REGIONS.map(m => m + ' ' + (seen[m] ? seen[m].size : 0)).join(', '));
  ok(w.nodes.some(n => n.map === 'zone' && n.ty === 'copper') && w.nodes.some(n => n.map === 'basin' && n.ty === 'brimiron'), 'the Reach keeps its copper and sage, the basin its Brimstone Iron');
  const names = new Set(REGIONS.flatMap(m => ['o1', 'o2', 'h1', 'h2', 'cloth'].map(k => D.MATS[D.REGION_MATS[m][k]].n))); ok(names.size === 100, '100 regional materials, every one with its own name (' + names.size + ')');
  const t3 = D.REGION_MATS.boundary, t2 = D.REGION_MATS.pines, t1 = D.REGION_MATS.hudson;
  ok(D.MATS[t1.o1].as === 'copper' && D.MATS[t2.o2].as === 'brimiron' && D.MATS[t3.o2].as === 'brimiron' && D.NODE_TYPES[t3.o2].req > D.NODE_TYPES[t2.o2].req, 'homeland veins stand in for copper and silver, second and third zones for Expert ore, and the third zones are the hardest to mine'); }
{ const p = mkP('warden', 12, 'hudson'); p.ch.prof.prospecting = 60;
  const n = w.nodes.find(e => e.map === 'hudson' && e.ty === D.REGION_MATS.hudson.o1); p.x = n.x + 1; p.z = n.z;
  CMD.talk(w, p, { id: n.id }); run(30);
  ok(p.ch.bags.some(b => b.id === D.REGION_MATS.hudson.o1), 'mining a Hudson vein gives Highlands Magnetite');
  // it stands in for copper in an old recipe
  p.ch.prof.smithing = 30; const before = D.countIn(p.ch.bags, 'copper'); bag(p, D.REGION_MATS.hudson.o1, 4);
  ok(D.countIn(p.ch.bags, 'copper') >= 4 && D.countIn(p.ch.bags, 'copper') > before, 'Highlands Magnetite counts as copper for any recipe that asks for copper');
  const st = D.STATIONS.find(s => s.k === 'forge' && s.map === 'zone'); p.map = 'zone'; p.x = st.x + 1; p.z = st.z + 1;
  const g0 = p.ch.bags.filter(b => b.k === 'gear').length, o0 = D.countIn(p.ch.bags, D.REGION_MATS.hudson.o1); CMD.craft(w, p, { r: 's_bracers' }); run(30);
  ok(p.ch.bags.filter(b => b.k === 'gear').length === g0 + 1 && D.countIn(p.ch.bags, D.REGION_MATS.hudson.o1) === o0 - 3, 'Bess\'s old Copper Bracers recipe takes three of it at the forge');
  // a regional piece asks for its own materials by name
  const R = D.RECIPES.r_hudson_s; p.ch.prof.smithing = R.s; for (const k in R.m) bag(p, k, R.m[k]);
  const g1 = p.ch.bags.filter(b => b.k === 'gear').length; CMD.craft(w, p, { r: 'r_hudson_s' }); run(30);
  const made = p.ch.bags.filter(b => b.k === 'gear'); ok(made.length === g1 + 1 && made[made.length - 1].n === R.n, 'and the Hudson\'s own smithing piece comes off the anvil: ' + (made[made.length - 1] || {}).n); }

console.log('-- skinning, trophies, meat, cloth');
{ const fam = (ty) => (D.mobFamily(ty) || {}).id;
  ok(fam('gator') === 'gator' && fam('wolf') === 'lobo' && fam('coyote') === 'coyote' && fam('maverick') === 'longhorn' && fam('spinner') === 'spider', 'the world knows each creature\'s family (gator, lobo, coyote, longhorn, spider)');
  const skin = (ty, lvl, map) => {
    const p = mkP('gunslinger', 20, map || 'bayou'); p.ch.prof.skinning = 200;
    const all = [...w.ents.values()].filter(e => e.kind === 'mob' && e.ty === ty && !e.dead && !e.inst), alone = (e) => ![...w.ents.values()].some(o => o !== e && o.kind === 'mob' && !o.dead && o.map === e.map && Math.hypot(o.x - e.x, o.z - e.z) < 25);
    const m = all.find(alone) || all[0]; if (!m) return null;
    p.map = m.map; p.x = m.x + 1; p.z = m.z; m.lvl = lvl || m.lvl; m.dead = true; m.lootedBy = [p.id]; m.skinned = false;
    const rr = w.rand; w.rand = () => 0.01; CMD.skin(w, p, { id: m.id }); for (let i = 0; i < 80 && (i < 25 || p.cast); i++) run(1); w.rand = rr;
    m.dead = false; return p.ch.bags.filter(b => b.k === 'mat').map(b => b.id);
  };
  const g = skin('gator', 5); ok(g && g.includes('scale1') && g.includes('tr_gator'), 'a skinned gator gives Scaly Hide and, this time, a Gator Tooth: ' + g);
  const e = skin('mn_elk', 12, 'minnesota'); ok(e && e.includes('hide2'), 'a level 12 elk gives Bull-Thick Hide, the prime grade that stands in for Ashback Hide: ' + e);
  const bl = Object.keys(D.CORRUPTED || {}).find(id => D.MOBS[id].kind === 'beast' && D.MOBS[id].blight === 'bayou'); const b = bl && skin(bl, 6, 'bayou');
  ok(b && b.includes('ichor_bayou') && D.MATS.ichor_bayou.n === 'Fifolet-Lit Ichor', 'a corrupted bayou beast leaves Fifolet-Lit Ichor');
  ok(D.FAMILIES.every(F => D.TROPHY[F.id] && D.MATS[D.TROPHY[F.id]]) && new Set(D.FAMILIES.map(F => D.MATS[D.TROPHY[F.id]].n)).size === 61, 'all 61 families have a trophy of their own');
  ok(D.meatFor({ ty: 'gator', def: D.MOBS.gator, lvl: 5 }) === 'gatortail' && D.meatFor({ ty: 'coyote', def: D.MOBS.coyote, lvl: 2 }) === 'coymeat' && D.meatFor({ ty: 'mn_elk', def: D.MOBS.mn_elk, lvl: 7 }) === 'venison', 'meat goes by family: gator tail, venison, and the coyote keeps its Stringy Haunch');
  ok(D.MATS.venison.as === 'lobomeat' && D.countIn([{ k: 'mat', id: 'venison', c: 1 }], 'lobomeat') === 1, 'venison stands in for Lobo Flank in the old steak recipe');
  // cloth
  const hum = Object.keys(D.MOBS).find(id => D.MOBS[id].kind === 'human' && W.SPAWNS.some(s => s[0] === id && s[5] === 'bayou'));
  const m = [...w.ents.values()].find(x => x.ty === hum && !x.inst); const L = { items: [], add(it) { this.items.push(it); } };
  for (const h of World.lootHooks) try { h(w, m, L, () => 0.01); } catch (x) { }
  ok(L.items.some(it => it.id === 'bayou_cloth' && it.n === 'Cottonade'), 'people on the Teche carry Cajun cottonade, not linen'); }

console.log('-- recipes');
{ const source = new Set(); for (const k in D.NODE_TYPES) source.add(D.NODE_TYPES[k].mat);
  for (const m in D.REGION_MATS) source.add(D.REGION_MATS[m].cloth);
  for (const c of Object.values(D.SKIN_CLASS)) c.forEach(x => source.add(x)); for (const k in D.MATS) if (D.MATS[k].trophy || D.MATS[k].ichor || D.MATS[k].buy || D.MATS[k].fish || D.MATS[k].food || D.MATS[k].virtual || D.MATS[k].unmade || D.MATS[k].stone) source.add(k);   // 0.64 unmade gear and stones from veins
  ['hide', 'chitin', 'linen', 'ashweave', 'ashhide', 'haint', 'brimiron'].forEach(x => source.add(x));
  const reg = Object.keys(D.RECIPES).filter(id => D.RECIPES[id].reg), tro = Object.keys(D.RECIPES).filter(id => D.RECIPES[id].trophy);
  const badR = Object.keys(D.RECIPES).filter(id => Object.keys(D.RECIPES[id].m).some(k => !source.has(k)));
  const badC = Object.keys(D.COOK_RECIPES).filter(id => Object.keys(D.COOK_RECIPES[id].m).some(k => !source.has(k)));
  ok(reg.length === 80 && tro.length === 20, reg.length + ' regional recipes (20 regions x smithing, leatherwork, tailoring and a folk tonic) and ' + tro.length + ' trophy crafts');
  ok(!badR.length && !badC.length, 'every material every recipe and dish asks for is something the world gives ' + badR.concat(badC).join(' '));
  const dishes = Object.keys(D.COOK_RECIPES).filter(id => D.COOK_RECIPES[id].reg); const dr = new Set(dishes.map(id => D.COOK_RECIPES[id].reg));
  ok(dishes.length >= 35 && dr.size === 20, dishes.length + ' regional dishes, from every one of the 20 regions');
  // a folk tonic and a dish
  const p = mkP('hexer', 10, 'bayou'); p.ch.prof.tonics = 60; const R = D.RECIPES.rt_bayou; for (const k in R.m) bag(p, k, R.m[k]);
  CMD.craft(w, p, { r: 'rt_bayou' }); run(30); ok(p.ch.bags.some(b => b.k === 'con' && b.id === 'rt_bayou' && b.c === 2), 'a Tonic Brewer makes Traiteur\'s Mamou Tea from Spanish moss and the mamou bean');
  calm(p);   // 0.59: clear the levee nutria that wander by
  p.ch.prof.cooking = 60; bag(p, 'crawtails', 2); bag(p, 'rice', 1); CMD.campfire(w, p); run(30); CMD.cook(w, p, { r: 'c_etouffee' }); run(30);
  ok(p.ch.bags.some(b => b.k === 'con' && b.id === 'etouffee'), 'and cooks Crawfish Étouffée at her campfire');
  ok(D.MA_STOCK.includes('rice') && D.MA_STOCK.includes('flour') && D.MA_STOCK.includes('worms'), 'the chuckwagons sell rice, flour and worms');
  ok(D.profCap({ lvl: 20, prof: {} }, 'cooking') === 200, 'cooking climbs to 200 now that there are dishes to climb on'); }

console.log('-- fishing');
{ const p = mkP('drifter', 20, 'bayou'); p.ch.prof.fishing = 1;
  const pool = w.fishPools.find(e => e.map === 'bayou');
  let bank = null; for (let a = 0; a < 16 && !bank; a++) for (const d of [6, 8, 10, 12]) { const x = pool.x + Math.cos(a * 0.39) * d, z = pool.z + Math.sin(a * 0.39) * d; if (!W.deepAt('bayou', x, z) && !W.blocked(x, z, 0.6, 'bayou') && !W.fishAt('bayou', x, z)) { bank = [x, z]; break; } }
  ok(!!bank, 'every school of fish has a bank to cast from');
  p.x = bank[0]; p.z = bank[1]; p.ry = Math.atan2(pool.x - p.x, pool.z - p.z);
  const evs = []; const e0 = w.ev.bind(w); w.ev = (e) => { if (e.e === 'fish') evs.push(e); return e0(e); };
  CMD.fish(w, p, {}); ok(p.fish && p.fish.pool === pool.id, 'facing a school and pressing R casts into it');
  CMD.fish(w, p, {}); ok(!p.fish && evs.some(e => e.k === 'spook'), 'reeling in before the bite spooks the fish');
  CMD.fish(w, p, {}); let g = 0; while (p.fish && p.fish.state !== 'bite' && g++ < 400) run(1, 0.05);
  ok(evs.some(e => e.k === 'bite'), 'a fish bites within a few seconds'); run(60, 0.05);
  ok(!p.fish && evs.some(e => e.k === 'miss'), 'wait too long and it gets away');
  let caught = 0; bag(p, 'worms', 3);
  for (let k = 0; k < 14; k++) { calm(p); CMD.fish(w, p, {}); let g2 = 0; while (p.fish && p.fish.state !== 'bite' && g2++ < 400) run(1, 0.05); if (p.fish) CMD.fish(w, p, {}); run(1, 0.05); }
  caught = evs.filter(e => e.k === 'catch').length;
  ok(caught >= 10, 'reeling in on the bite lands the fish (' + caught + ' of 14)');
  ok(!p.ch.bags.some(b => b.id === 'worms'), 'each cast uses up a worm while you have them');
  ok(Object.keys(p.ch.catch || {}).length >= 3 && Object.values(p.ch.catch).every(v => v > 0), 'the catch log keeps the biggest of each kind: ' + JSON.stringify(p.ch.catch));
  ok(p.ch.prof.fishing > 1, 'Fishing skill rises (' + p.ch.prof.fishing + ')');
  ok(!w.ents.has(pool.id) || pool.left < 5, 'a school thins out as you fish it');
  // a school that is fished out moves on
  run(500, 0.1);   // let any school fished out above gather again first
  const bankOf = (pl) => { for (let a = 0; a < 16; a++) for (const d of [6, 8, 10, 12]) { const x = pl.x + Math.cos(a * 0.39) * d, z = pl.z + Math.sin(a * 0.39) * d; if (!W.deepAt(pl.map, x, z) && !W.blocked(x, z, 0.6, pl.map) && !W.fishAt(pl.map, x, z)) return [x, z]; } return null; };
  const n0 = w.fishPools.filter(e => e.map === 'bayou').length, pool2 = w.fishPools.find(e => e.map === 'bayou'); pool2.left = 1;
  const pb = mkP('drifter', 20, 'bayou'); pb.ch.prof.fishing = 200; const bb = bankOf(pool2); pb.x = bb[0]; pb.z = bb[1];
  for (let k = 0; k < 8 && w.ents.has(pool2.id); k++) { CMD.talk(w, pb, { id: pool2.id }); let g3 = 0; while (pb.fish && pb.fish.state !== 'bite' && g3++ < 400) run(1, 0.05); if (pb.fish) CMD.fish(w, pb, {}); run(1, 0.05); }
  ok(!w.ents.has(pool2.id) && w.fishPools.filter(e => e.map === 'bayou').length === n0 - 1, 'a fished-out school breaks up');
  run(500, 0.1); ok(w.fishPools.filter(e => e.map === 'bayou').length === n0, 'and a new one gathers somewhere else a little later');
  // a fish of legend: only in a school, only for a good hand
  const p2 = mkP('drifter', 20, 'bayou'); p2.ch.prof.fishing = 200; const pl = w.fishPools.find(e => e.map === 'bayou');
  let b2 = null; for (let a = 0; a < 16 && !b2; a++) for (const d of [6, 8, 10, 12]) { const x = pl.x + Math.cos(a * 0.39) * d, z = pl.z + Math.sin(a * 0.39) * d; if (!W.deepAt('bayou', x, z) && !W.blocked(x, z, 0.6, 'bayou') && !W.fishAt('bayou', x, z)) { b2 = [x, z]; break; } }
  p2.x = b2[0]; p2.z = b2[1]; CMD.talk(w, p2, { id: pl.id }); let g4 = 0; while (p2.fish && p2.fish.state !== 'bite' && g4++ < 400) run(1, 0.05);
  const rr = w.rand, q = [0.5, 0.5, 0.01]; w.rand = () => q.length ? q.shift() : 0.5; CMD.fish(w, p2, {}); w.rand = rr;   // holds on, isn't junk, and is the one
  ok(p2.ch.catch && p2.ch.catch.lg_bayou > 0 && p2.ch.bags.some(b => b.id === 'lg_bayou'), 'a skilled angler in a school can land The Fifolet Choupique (' + (p2.ch.catch && p2.ch.catch.lg_bayou) + ' lb)');
  ok(Object.keys(D.FISH).filter(k => D.FISH[k].legend).length === 20, '20 fish of legend, one for every region');
  // dry country
  const p3 = mkP('warden', 5, 'zone'); const msgs = []; const m0 = w.msg.bind(w); w.msg = (id, t) => { if (id === p3.id) msgs.push(t); return m0(id, t); };
  CMD.fish(w, p3, {}); ok(!p3.fish && msgs.some(t => /Salt River/.test(t)), 'in the dry Reach the game points you to the Salt River at Phoenix');
  ok(Object.keys(D.WATERS).length === 29 && Object.keys(D.WATERS).every(m => (W.FISH_SPOTS[m] || []).length >= 5), 'fish in all 20 regions, the 5 cities and the 4 maps of the two sides (0.59), with room for five schools in each water');
  // fish on the fire
  const p4 = mkP('hexer', 10, 'bayou'); p4.ch.prof.cooking = 10; bag(p4, 'f_bowfin', 1); bag(p4, 'cornmeal', 1); CMD.campfire(w, p4); run(30); CMD.cook(w, p4, { r: 'c_panfish' }); run(30);
  ok(p4.ch.bags.some(b => b.k === 'con' && b.id === 'panfish'), 'any fish makes Pan-Fried Fish');
  w.ev = e0; w.msg = m0; }

console.log('-- the Frontier Journal');
{ const p = mkP('lamplighter', 10, 'hudson'); p.ch.prof.foraging = 100; const set = D.CURIO_SETS.hudson;
  ok(Object.keys(D.CURIO).length === 88 && Object.keys(D.CURIO_SETS).length === 22, '88 keepsakes in 22 regional sets');
  const rr = w.rand; let g = 0;
  while (set.ids.some(id => !(p.ch.jr && p.ch.jr.cu[id])) && g++ < 12) { const n = w.nodes.find(e => e.map === 'hudson' && e.on && /herb/.test(e.ty)); p.x = n.x + 1; p.z = n.z; calm(p); w.rand = () => 0.001; CMD.talk(w, p, { id: n.id }); run(30); w.rand = rr; }
  const J = p.ch.jr; ok(set.ids.every(id => J.cu[id]), 'foraging in the Hudson Valley turns up all four of its keepsakes (the Kaatskill Ninepin, the Horseman\'s spur...)');
  ok(J.box.hudson && p.ch.bags.some(b => b.k === 'gear' && b.n === 'Hudson Valley Keepsake Box'), 'a full set pays out and gives the Hudson Valley Keepsake Box');
  ok(p.ch.ach && p.ch.ach.done && p.ch.ach.done.curioset1, 'and earns the Folklorist deed');
  // the bestiary
  const m = [...w.ents.values()].find(e => e.ty === 'hv_fox' && !e.inst); m.lootedBy = [p.id]; for (const h of World.killHooks) try { h(w, m, p); } catch (x) { }
  ok(J.k.fox === 1 && J.t.varmint >= 1, 'putting down a red fox enters the Fox family and the Varmint type in the bestiary');
  // the trophy wall
  const p2 = mkP('gunslinger', 20, 'bayou'); p2.ch.prof.skinning = 200; const gm = [...w.ents.values()].find(e => e.ty === 'gator' && !e.inst);
  p2.x = gm.x + 1; p2.z = gm.z; gm.dead = true; gm.lootedBy = [p2.id]; gm.skinned = false; w.rand = () => 0.01; CMD.skin(w, p2, { id: gm.id }); run(25); w.rand = rr; gm.dead = false;
  ok(p2.ch.jr && p2.ch.jr.tr.gator, 'the first Gator Tooth goes up on the trophy wall');
  const me = {}; for (const h of World.meHooks) try { h(w, p, me); } catch (x) { } ok(me.jr && me.jr.cu && me.catch !== undefined && me.prof && 'fishing' in me.prof, 'the journal, the catch log and Fishing go to the player\'s screen');
  const need = ['curio10', 'curioall', 'curioset6', 'trwall61', 'fam61', 'fish1', 'fishkinds', 'legend1', 'legend8', 'trophy10', 'regcook', 'reggather']; ok(need.every(id => D.ACH_BY[id]), 'deeds for keepsakes, the trophy wall, the bestiary, fishing, trophies, regional dishes and gathering'); }
{ let err = null; try { run(300, 0.1); } catch (e) { err = e; } ok(!err, 'the world runs on with everything going' + (err ? ': ' + err.message : '')); }
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
