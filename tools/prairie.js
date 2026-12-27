// 0.36 the Outlaw homeland: the Illinois Prairie (Ottawa, Utica, Joliet) and Chicago (node)
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith','forge','drops','regions','phoenix','hudson','nyc','bayou','nola','prairie','chicago']) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty);
const goTo = (p, e, dz) => { p.map = e.map; p.inst = 0; p.x = e.x; p.z = e.z + (dz || 2); p.combat = 0; };
const mobsOn = (map) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.map === map);
const pos = (e) => e.ty + '@' + Math.round(e.x) + ',' + Math.round(e.z);

const WY = { prairie: 0.5, chicago: -0.3 };
ok(D.REGIONS.prairie && D.REGIONS.chicago, 'the Illinois Prairie and Chicago are maps');
ok(W.PRA_BUILDINGS.length >= 30 && W.CHI_BUILDINGS.length > 150, 'buildings: Illinois Prairie ' + W.PRA_BUILDINGS.length + ', Chicago ' + W.CHI_BUILDINGS.length);
ok(D.HOMELANDS.outlaw.start === 'prairie' && D.HOMELANDS.outlaw.capital === 'chicago', 'the Outlaw homeland is built: Ottawa to Chicago');
for (const map of ['prairie', 'chicago']) {
  const bad = [], wet = [];
  for (const n of W.NPCS.filter(n => n.map === map)) { if (!n.inside && W.blocked(n.x, n.z, 0.3, map)) bad.push(n.id); if (W.deepAt(map, n.x, n.z) || W.HEIGHT[map](n.x, n.z) < WY[map] + 0.2) wet.push(n.id + '@' + W.HEIGHT[map](n.x, n.z).toFixed(1)); }
  ok(!bad.length, 'nobody in ' + D.mapName(map) + ' stands inside a wall' + (bad.length ? ': ' + bad.join(', ') : ''));
  ok(!wet.length, 'nobody in ' + D.mapName(map) + ' stands in the water' + (wet.length ? ': ' + wet.join(', ') : ''));
  const R = D.REGIONS[map], spots = [R.start, R.grave, R.rail];
  ok(spots.every(s => !W.blocked(s.x, s.z, 0.6, map) && !W.deepAt(map, s.x, s.z)), D.mapName(map) + ': the start, the graveyard and the station are on open ground');
  const wetB = W.OBSTS[map].filter(o => W.HEIGHT[map]((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2) < WY[map] + 0.3).map(o => Math.round((o.x0 + o.x1) / 2) + ',' + Math.round((o.z0 + o.z1) / 2));
  ok(wetB.length === 0, D.mapName(map) + ': no building stands in the water ' + wetB.join(' '));
}
let wall = 0; for (let x = -100; x <= 140; x += 2) if (W.blocked(x, 80, 0.5, 'chicago')) wall++;
ok(wall === 0, 'the street past the Court House is clear (' + wall + ' blocked steps)');
const pw = w.addPlayer(w.newChar('warden', 'Walker', 'outlaw'), {});
const cross = (map, x0, z0, dx, dz, n) => { pw.map = map; pw.x = x0; pw.z = z0; for (let i = 0; i < n; i++) { const r = W.collide(map, pw.x, pw.z, pw.x + dx, pw.z + dz, 0.6); pw.x = r[0]; pw.z = r[1]; } return pw; };
for (const bx of W.CHI_BRIDGES.main) { const q = cross('chicago', bx, -40, 0, -1, 40); ok(q.z < -78, 'the bridge at x=' + bx + ' crosses the Chicago River (got to z=' + q.z.toFixed(0) + ')'); }
for (const bz of W.CHI_BRIDGES.branch) { const q = cross('chicago', -100, bz, -1, 0, 40); ok(q.x < -136, 'the bridge at z=' + bz + ' crosses the branch (got to x=' + q.x.toFixed(0) + ')'); }
let q = cross('chicago', 0, -40, 0, -1, 40); ok(q.z > -53, 'away from the bridges the river is too deep to wade (stopped at z=' + q.z.toFixed(1) + ')');
q = cross('prairie', -60, 40, 0, 1, 200); ok(q.z > 160 && q.z < W.PRA_RIVER(0), 'you can wade the canal, and the Illinois River stops you (stopped at z=' + q.z.toFixed(1) + ')');
q = cross('prairie', 40, -20, 1, 0, 80); ok(q.x > W.PRA_FOX(-20) + 9, 'you can wade the Fox River (got to x=' + q.x.toFixed(0) + ')');
ok(W.deepAt('chicago', 260, 0) && W.deepAt('prairie', 0, W.PRA_RIVER(0)), 'Lake Michigan and the Illinois River are deep');
ok(W.areaName('prairie', 0, 64) === 'Ottawa' && W.areaName('prairie', -140, 80) === 'Utica' && W.areaName('prairie', 180, 70) === 'Joliet' && W.areaName('prairie', 90, -130) === 'The Quarry', 'area names: Ottawa, Utica, Joliet, the Quarry');
ok(W.areaName('chicago', 20, 100) === 'Downtown' && W.areaName('chicago', 0, -160) === 'The Burnt District' && W.areaName('chicago', 300, 0) === 'Lake Michigan', 'area names: Downtown, the Burnt District, Lake Michigan');
// a new Outlaw starts in Ottawa
const ch = w.newChar('drifter', 'Kid', 'outlaw'); ok(ch.zone === 'prairie', 'a new Outlaw starts on the Illinois Prairie');
const p = w.addPlayer(ch, {}); ok(p.map === 'prairie' && W.areaName('prairie', p.x, p.z) === 'Ottawa', 'in Ottawa, by the Canal Saloon');
ok(!w.newChar('warden', 'X', 'settler').zone || w.newChar('warden', 'Y', 'settler').zone === 'zone', 'Settlers still start in Saltlick');
// quests
const all = D.PRA_QUESTS.concat(D.CHI_QUESTS);
ok(all.length === 30 && all.every(id => D.QUESTS[id] && D.QUESTS[id].text.length <= 511), all.length + ' quests, all under the 511-character text limit' + all.filter(id => D.QUESTS[id].text.length > 511).join(' '));
const npcIds = new Set(W.NPCS.map(n => n.id).concat(D.CALLING_TRAINERS.map(t => t.id)));
const missing = []; for (const id of all) { const qq = D.QUESTS[id]; if (!npcIds.has(qq.giver)) missing.push(id + ':' + qq.giver); for (const o of qq.obj) { if (o.k === 'talk' && !npcIds.has(o.npc)) missing.push(id + '>' + o.npc); if ((o.k === 'kill' || o.k === 'drop') && o.mobs.some(m => !D.MOBS[m])) missing.push(id + '>' + o.mobs); } }
ok(!missing.length, 'every quest giver, person to talk to and creature exists' + (missing.length ? ': ' + missing.join(', ') : ''));
const kinds = new Set(); for (const id of all) for (const o of D.QUESTS[id].obj) kinds.add(o.k); ok(['kill', 'drop', 'pick', 'talk'].every(k => kinds.has(k)), 'quest types are mixed');
goTo(p, npc('ott_jim')); CMD.accept(w, p, { q: 'ott_rats' }); CMD.accept(w, p, { q: 'ott_mentor' }); ok(ch.quests.ott_rats && ch.quests.ott_mentor, 'Big Jim hands out the first two quests');
goTo(p, npc('ott_mentor')); CMD.talk(w, p, { id: npc('ott_mentor').id }); ok(ch.qdone.ott_mentor, 'speaking with Doc Pettibone finishes the trainer quest');
const rats = mobsOn('prairie').filter(e => e.ty === 'canalrat'); let killed = 0; for (const r of rats.slice(0, 6)) { p.x = r.x + 1; p.z = r.z; w.damage(p, r, 99999, 'phys'); if (r.dead) killed++; }
ok(killed === 6 && ch.quests.ott_rats[0] >= 6, 'six canal rats complete the first quest');
goTo(p, npc('ott_lock')); CMD.accept(w, p, { q: 'ott_mail' }); const bag = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'mailbag'); p.x = bag.x + 1; p.z = bag.z; CMD.talk(w, p, { id: bag.id });
ok(ch.quests.ott_mail[0] === 1, 'picking up a mail sack counts');
ok(W.PICKUPS.filter(x => x[5] === 'prairie' || x[5] === 'chicago').every(x => !W.deepAt(x[5], x[1], x[2]) && !W.blocked(x[1], x[2], 0.4, x[5])), 'no quest pickup lies in deep water or a wall');
ch.lvl = 5; ch.qdone.ott_vane = 1; goTo(p, npc('ott_jim')); CMD.accept(w, p, { q: 'ott_west' }); goTo(p, npc('utc_lodge')); CMD.talk(w, p, { id: npc('utc_lodge').id });
ok(ch.qdone.ott_west, 'West to Utica finishes at the Starved Rock Hotel');
ch.money = 1e6; goTo(p, npc('utc_smith')); CMD.learn(w, p, { p: 'smithing' }); goTo(p, npc('utc_apoth')); CMD.learn(w, p, { p: 'tonics' });
ok(ch.prof.smithing === 1 && ch.prof.tonics === 1, 'Utica teaches Smithing and Tonic Brewing');
const horse = Object.keys(D.MOUNTS).find(k => D.MOUNTS[k].lvl <= 5); goTo(p, npc('utc_livery')); CMD.buyMount(w, p, { m: horse }); ok(ch.mounts.includes(horse), 'Amos Pickett sells a horse at level 5');
ok(D.STATIONS.some(s => s.map === 'prairie') && D.shopStock('gun_utc').length > 4, 'Utica has a forge, a gunsmith and an outfitter');
// rail
ch.lvl = 9; goTo(p, npc('jol_station')); CMD.accept(w, p, { q: 'jol_city' }); CMD.rail(w, p, { to: 'chicago' }); ok(p.map === 'chicago', 'the train runs from Joliet to Chicago at level 9');
goTo(p, npc('chi_boss')); CMD.talk(w, p, { id: npc('chi_boss').id }); ok(ch.qdone.jol_city, 'the Windy City breadcrumb finishes with Alderman Cassidy at the Court House');
goTo(p, npc('chi_station')); CMD.rail(w, p, { to: 'nyc' }); ok(p.map === 'chicago', 'the trunk lines need level 10');
ch.lvl = 10;
for (const to of ['nyc', 'nola', 'phoenix']) { goTo(p, npc('chi_station')); CMD.rail(w, p, { to }); ok(p.map === to, 'Chicago to ' + D.mapName(to)); goTo(p, npc(to === 'nyc' ? 'nyc_station' : to === 'nola' ? 'nola_station' : 'phx_station')); CMD.rail(w, p, { to: 'chicago' }); ok(p.map === 'chicago', D.mapName(to) + ' to Chicago'); }
goTo(p, npc('chi_station')); CMD.rail(w, p, { to: 'prairie' }); ok(p.map === 'prairie', 'and back to Joliet');
// city services
goTo(p, npc('chi_bank')); w.give(p, { k: 'junk', n: 'Bent Spur', v: 8, c: 1 }); CMD.deposit(w, p, { i: ch.bags.length - 1 }); ok(ch.bank && ch.bank.some(b => b.n === 'Bent Spur'), 'the Chicago banker opens the same vault');
ch.prof.smithing = 90; goTo(p, npc('chi_xsmith')); CMD.expert(w, p, { p: 'smithing' }); ok(ch.expert && ch.expert.smithing, 'Master Kjeldsen makes you an Expert smith');
ok([...w.ents.values()].some(e => e.kind === 'obj' && e.ty === 'mailbox' && e.map === 'chicago') && D.shopStock('gun_chi').every(e => e.it.l >= 10), 'mail and level 10+ shops in Chicago');
// creatures
const badMobs = mobsOn('prairie').concat(mobsOn('chicago')).filter(e => W.deepAt(e.map, e.x, e.z) || W.blocked(e.x, e.z, 0.4, e.map)).map(pos);
ok(!badMobs.length, 'no creature starts in deep water or inside a wall ' + badMobs.join(' '));
const hm = {}; for (const e of mobsOn('prairie')) hm[e.ty] = (hm[e.ty] || 0) + 1; ok(Object.keys(D.REGIONS.prairie.mobs).every(k => hm[k] > 0), 'every prairie creature is out there: ' + JSON.stringify(hm));
const cm = {}; for (const e of mobsOn('chicago')) cm[e.ty] = (cm[e.ty] || 0) + 1; ok(Object.keys(D.REGIONS.chicago.mobs).every(k => cm[k] > 0), 'every Chicago creature is out there: ' + JSON.stringify(cm));
const inTown = mobsOn('prairie').filter(e => Math.hypot(e.x, e.z - 64) < 50 || Math.hypot(e.x + 140, e.z - 80) < 36 || Math.hypot(e.x - 180, e.z - 70) < 44).map(pos);
ok(!inTown.length, 'no creatures inside the three towns ' + inTown.join(' '));
ok(mobsOn('chicago').every(e => !(e.x > -105 && e.x < 145 && e.z > -45 && e.z < 165)), 'none downtown');
ok(D.NAMED.vane && D.NAMED.nell && D.NAMED.stonewarden && D.NAMED.ashking, 'Captain Vane, Nell Malone, the Stone Warden and the Ash King have loot tables');
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with both new maps' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
