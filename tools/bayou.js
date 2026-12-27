// 0.35 the Lawman homeland: Bayou Teche (St. Martinville, Breaux Bridge, Catahoula) and New Orleans (node)
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith','forge','drops','regions','phoenix','hudson','nyc','bayou','nola']) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty);
const goTo = (p, e, dz) => { p.map = e.map; p.inst = 0; p.x = e.x; p.z = e.z + (dz || 2); p.combat = 0; };
const mobsOn = (map) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.map === map);
const pos = (e) => e.ty + '@' + Math.round(e.x) + ',' + Math.round(e.z);

ok(D.REGIONS.bayou && D.REGIONS.nola, 'Bayou Teche and New Orleans are maps');
ok(W.BAY_BUILDINGS.length >= 20 && W.NOLA_BUILDINGS.length > 120, 'buildings: Bayou Teche ' + W.BAY_BUILDINGS.length + ', New Orleans ' + W.NOLA_BUILDINGS.length);
ok(D.HOMELANDS.lawman.start === 'bayou' && D.HOMELANDS.lawman.capital === 'nola', 'the Lawman homeland is built: St. Martinville to New Orleans');
for (const map of ['bayou', 'nola']) {
  const bad = [], wet = [];
  for (const n of W.NPCS.filter(n => n.map === map)) { if (!n.inside && W.blocked(n.x, n.z, 0.3, map)) bad.push(n.id); if (W.deepAt(map, n.x, n.z) || W.HEIGHT[map](n.x, n.z) < W[map === 'bayou' ? 'BAY_WATER' : 'NOLA_WATER'].y + 0.2) wet.push(n.id); }
  ok(!bad.length, 'nobody in ' + D.mapName(map) + ' stands inside a wall' + (bad.length ? ': ' + bad.join(', ') : ''));
  ok(!wet.length, 'nobody in ' + D.mapName(map) + ' stands in the water' + (wet.length ? ': ' + wet.join(', ') : ''));
  const R = D.REGIONS[map], spots = [R.start, R.grave, R.rail];
  ok(spots.every(s => !W.blocked(s.x, s.z, 0.6, map) && !W.deepAt(map, s.x, s.z)), D.mapName(map) + ': the start, the graveyard and the station are on open ground');
  const wetB = W.OBSTS[map].filter(o => W.HEIGHT[map]((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2) < W[map === 'bayou' ? 'BAY_WATER' : 'NOLA_WATER'].y);
  ok(wetB.length === 0, D.mapName(map) + ': no building stands in the water (' + wetB.length + ')');
}
let wall = 0; for (let x = -120; x <= 120; x += 2) if (W.blocked(x, 10, 0.5, 'nola')) wall++;
ok(wall === 0, 'the cross street in the Vieux Carré is clear (' + wall + ' blocked steps)');
wall = 0; for (let z = -150; z <= 120; z += 2) if (W.blocked(-150, z, 0.5, 'nola')) wall++;
ok(wall === 0, 'Canal Street is clear (' + wall + ' blocked steps)');
ok(W.areaName('bayou', 62, 150) === 'St. Martinville' && W.areaName('bayou', 8, -160) === 'Breaux Bridge' && W.areaName('bayou', -186, 8) === 'Catahoula' && W.areaName('bayou', 128, -112) === 'Lake Martin',
  'area names: St. Martinville, Breaux Bridge, Catahoula, Lake Martin');
ok(W.areaName('nola', 0, 70) === 'Jackson Square' && W.areaName('nola', -150, 0) === 'Canal Street' && W.areaName('nola', 0, 220) === 'Mississippi River', 'area names: Jackson Square, Canal Street, the Mississippi');
// water: the bayou is wadeable, Lake Martin's middle and the Mississippi are not
const pw = w.addPlayer(w.newChar('warden', 'Wader', 'lawman'), {});
pw.map = 'bayou'; const tx = W.BAY_TECHE(40); pw.x = tx - 14; pw.z = 40;
for (let i = 0; i < 30; i++) { const r = W.collide('bayou', pw.x, pw.z, pw.x + 1, pw.z, 0.6); pw.x = r[0]; pw.z = r[1]; }
ok(pw.x > tx + 10, 'you can wade across Bayou Teche (got from ' + (tx - 14).toFixed(0) + ' to ' + pw.x.toFixed(0) + ')');
ok(W.deepAt('bayou', 128, -112) && W.deepAt('nola', 0, 220), 'the middle of Lake Martin and the Mississippi are too deep to walk');
pw.map = 'nola'; pw.x = 0; pw.z = 100;
for (let i = 0; i < 120; i++) { const r = W.collide('nola', pw.x, pw.z, pw.x, pw.z + 1, 0.6); pw.x = r[0]; pw.z = r[1]; }
ok(pw.z < W.NOLA_RIVER(0) + 6 && pw.z > 120, 'the levee ends at the river (stopped at z=' + pw.z.toFixed(1) + ')');
// a new Lawman starts in St. Martinville
const ch = w.newChar('warden', 'Badge', 'lawman'); ok(ch.zone === 'bayou', 'a new Lawman starts on Bayou Teche');
const p = w.addPlayer(ch, {}); ok(p.map === 'bayou' && W.areaName('bayou', p.x, p.z) === 'St. Martinville', 'in St. Martinville, by the courthouse');
ok(!w.newChar('warden', 'X', 'settler').zone || w.newChar('warden', 'Y', 'settler').zone === 'zone', 'Settlers still start in Saltlick');
// quests
const all = D.BAY_QUESTS.concat(D.NOLA_QUESTS);
ok(all.length === 29 && all.every(id => D.QUESTS[id] && D.QUESTS[id].text.length <= 511), all.length + ' quests, all under the 511-character text limit');
const npcIds = new Set(W.NPCS.map(n => n.id).concat(D.CALLING_TRAINERS.map(t => t.id)));
const missing = []; for (const id of all) { const q = D.QUESTS[id]; if (!npcIds.has(q.giver)) missing.push(id + ':' + q.giver); for (const o of q.obj) { if (o.k === 'talk' && !npcIds.has(o.npc)) missing.push(id + '>' + o.npc); if ((o.k === 'kill' || o.k === 'drop') && o.mobs.some(m => !D.MOBS[m])) missing.push(id + '>' + o.mobs); } }
ok(!missing.length, 'every quest giver, person to talk to and creature exists' + (missing.length ? ': ' + missing.join(', ') : ''));
const kinds = new Set(); for (const id of all) for (const o of D.QUESTS[id].obj) kinds.add(o.k); ok(['kill', 'drop', 'pick', 'talk'].every(k => kinds.has(k)), 'quest types are mixed');
goTo(p, npc('smv_sheriff')); CMD.accept(w, p, { q: 'smv_nutria' }); CMD.accept(w, p, { q: 'smv_mentor' }); ok(ch.quests.smv_nutria && ch.quests.smv_mentor, 'the Sheriff hands out the first two quests');
goTo(p, npc('smv_mentor')); CMD.talk(w, p, { id: npc('smv_mentor').id }); ok(ch.qdone.smv_mentor, 'speaking with the Marshal finishes the trainer quest');
const nut = mobsOn('bayou').filter(e => e.ty === 'nutria'); let killed = 0; for (const r of nut.slice(0, 6)) { p.x = r.x + 1; p.z = r.z; w.damage(p, r, 99999, 'phys'); if (r.dead) killed++; }
ok(killed === 6 && ch.quests.smv_nutria[0] >= 6, 'six nutria complete the first quest');
goTo(p, npc('smv_fisher')); CMD.accept(w, p, { q: 'smv_traps' }); const trap = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'crawtrap'); p.x = trap.x + 1; p.z = trap.z; CMD.talk(w, p, { id: trap.id });
ok(ch.quests.smv_traps[0] === 1, 'picking up a crawfish trap counts');
ok(W.PICKUPS.filter(x => x[5] === 'bayou' || x[5] === 'nola').every(x => !W.deepAt(x[5], x[1], x[2])), 'no quest pickup lies in deep water');
ch.lvl = 5; ch.qdone.smv_capitaine = 1; goTo(p, npc('smv_sheriff')); CMD.accept(w, p, { q: 'smv_north' }); goTo(p, npc('brx_cafe')); CMD.talk(w, p, { id: npc('brx_cafe').id });
ok(ch.qdone.smv_north, 'Up the Teche finishes at Café Hébert in Breaux Bridge');
ch.money = 1e6; goTo(p, npc('brx_smith')); CMD.learn(w, p, { p: 'smithing' }); goTo(p, npc('brx_traiteur')); CMD.learn(w, p, { p: 'tonics' });
ok(ch.prof.smithing === 1 && ch.prof.tonics === 1, 'Breaux Bridge teaches Smithing and the traiteur teaches Tonic Brewing');
const horse = Object.keys(D.MOUNTS).find(k => D.MOUNTS[k].lvl <= 5); goTo(p, npc('brx_livery')); CMD.buyMount(w, p, { m: horse }); ok(ch.mounts.includes(horse), 'Jean-Baptiste sells a pony at level 5');
ok(D.STATIONS.some(s => s.map === 'bayou') && D.shopStock('gun_brx').length > 4, 'Breaux Bridge has a forge, a gunsmith and an outfitter');
// rail
ch.lvl = 9; goTo(p, npc('smv_station')); CMD.accept(w, p, { q: 'smv_city' }); CMD.rail(w, p, { to: 'nola' }); ok(p.map === 'nola', 'the train runs from St. Martinville to New Orleans at level 9');
goTo(p, npc('nola_mayor')); CMD.talk(w, p, { id: npc('nola_mayor').id }); ok(ch.qdone.smv_city, 'the Crescent City breadcrumb finishes with the Mayor at the Cabildo');
goTo(p, npc('nola_station')); CMD.rail(w, p, { to: 'nyc' }); ok(p.map === 'nola', 'the trunk lines need level 10');
ch.lvl = 10; CMD.rail(w, p, { to: 'nyc' }); ok(p.map === 'nyc', 'New Orleans to New York');
goTo(p, npc('nyc_station')); CMD.rail(w, p, { to: 'nola' }); ok(p.map === 'nola', 'New York to New Orleans');
goTo(p, npc('nola_station')); CMD.rail(w, p, { to: 'phoenix' }); ok(p.map === 'phoenix', 'New Orleans to Phoenix');
goTo(p, npc('phx_station')); CMD.rail(w, p, { to: 'nola' }); ok(p.map === 'nola', 'Phoenix to New Orleans');
goTo(p, npc('nola_station')); CMD.rail(w, p, { to: 'bayou' }); ok(p.map === 'bayou', 'and back to the Teche');
// city services
goTo(p, npc('nola_bank')); w.give(p, { k: 'junk', n: 'Bent Spur', v: 8, c: 1 }); CMD.deposit(w, p, { i: ch.bags.length - 1 }); ok(ch.bank && ch.bank.some(b => b.n === 'Bent Spur'), 'the New Orleans banker opens the same vault');
ch.prof.smithing = 90; goTo(p, npc('nola_xsmith')); CMD.expert(w, p, { p: 'smithing' }); ok(ch.expert && ch.expert.smithing, 'Master Fer makes you an Expert smith');
ok([...w.ents.values()].some(e => e.kind === 'obj' && e.ty === 'mailbox' && e.map === 'nola') && D.shopStock('gun_nola').every(e => e.it.l >= 10), 'mail and level 10+ shops in New Orleans');
// creatures
const wetMobs = mobsOn('bayou').concat(mobsOn('nola')).filter(e => W.deepAt(e.map, e.x, e.z) || W.blocked(e.x, e.z, 0.4, e.map)).map(pos);
ok(!wetMobs.length, 'no creature starts in deep water or inside a wall ' + wetMobs.join(' '));
const hm = {}; for (const e of mobsOn('bayou')) hm[e.ty] = (hm[e.ty] || 0) + 1; ok(Object.keys(D.REGIONS.bayou.mobs).every(k => hm[k] > 0), 'every bayou creature is out there: ' + JSON.stringify(hm));
const nm = {}; for (const e of mobsOn('nola')) nm[e.ty] = (nm[e.ty] || 0) + 1; ok(Object.keys(D.REGIONS.nola.mobs).every(k => nm[k] > 0), 'every New Orleans creature is out there: ' + JSON.stringify(nm));
const inTown = mobsOn('bayou').filter(e => Math.hypot(e.x - 62, e.z - 150) < 44 || Math.hypot(e.x - 8, e.z + 160) < 36 || Math.hypot(e.x + 186, e.z - 8) < 30).map(pos);
ok(!inTown.length, 'no creatures inside the three towns ' + inTown.join(' '));
ok(mobsOn('nola').every(e => !(e.x > -125 && e.x < 125 && e.z > -115 && e.z < 95)), 'none inside the Vieux Carré');
ok(D.NAMED.capnoir && D.NAMED.pepere && D.NAMED.rougarou && D.NAMED.masque, 'Le Capitaine Noir, Pépère, the Rougarou and the Faceless King have loot tables');
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with both new maps' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
