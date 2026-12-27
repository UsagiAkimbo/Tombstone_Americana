// 0.37 the Settler homeland: the Minnesota frontier (St. Cloud, Anoka, Camp Seven) and Minneapolis (node)
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith','forge','drops','regions','phoenix','hudson','nyc','bayou','nola','prairie','chicago','minnesota','minneapolis']) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty);
const goTo = (p, e, dz) => { p.map = e.map; p.inst = 0; p.x = e.x; p.z = e.z + (dz || 2); p.combat = 0; };
const mobsOn = (map) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.map === map);
const pos = (e) => e.ty + '@' + Math.round(e.x) + ',' + Math.round(e.z);

const WY = { minnesota: 0.6, minneapolis: 0.6 };
ok(D.REGIONS.minnesota && D.REGIONS.minneapolis, 'the Minnesota frontier and Minneapolis are maps');
ok(W.MN_BUILDINGS.length >= 25 && W.MP_BUILDINGS.length > 120, 'buildings: Minnesota ' + W.MN_BUILDINGS.length + ', Minneapolis ' + W.MP_BUILDINGS.length);
ok(D.HOMELANDS.settler.start === 'minnesota' && D.HOMELANDS.settler.capital === 'minneapolis', 'the Settler homeland is built: St. Cloud to Minneapolis');
for (const map of ['minnesota', 'minneapolis']) {
  const bad = [], wet = [];
  for (const n of W.NPCS.filter(n => n.map === map)) { if (!n.inside && W.blocked(n.x, n.z, 0.3, map)) bad.push(n.id); if (W.deepAt(map, n.x, n.z) || W.HEIGHT[map](n.x, n.z) < WY[map] + 0.2) wet.push(n.id + '@' + W.HEIGHT[map](n.x, n.z).toFixed(1)); }
  ok(!bad.length, 'nobody in ' + D.mapName(map) + ' stands inside a wall' + (bad.length ? ': ' + bad.join(', ') : ''));
  ok(!wet.length, 'nobody in ' + D.mapName(map) + ' stands in the water' + (wet.length ? ': ' + wet.join(', ') : ''));
  const R = D.REGIONS[map], spots = [R.start, R.grave, R.rail];
  ok(spots.every(s => !W.blocked(s.x, s.z, 0.6, map) && !W.deepAt(map, s.x, s.z)), D.mapName(map) + ': the start, the graveyard and the station are on open ground');
  const wetB = W.OBSTS[map].filter(o => W.HEIGHT[map]((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2) < WY[map] + 0.3).map(o => Math.round((o.x0 + o.x1) / 2) + ',' + Math.round((o.z0 + o.z1) / 2));
  ok(wetB.length === 0, D.mapName(map) + ': no building stands in the water ' + wetB.join(' '));
}
let wall = 0; for (let x = -160; x <= 160; x += 2) if (W.blocked(x, 80, 0.5, 'minneapolis')) wall++;
ok(wall === 0, 'Washington Avenue is clear (' + wall + ' blocked steps)');
const pw = w.addPlayer(w.newChar('warden', 'Walker', 'settler'), {});
const cross = (map, x0, z0, dx, dz, n) => { pw.map = map; pw.x = x0; pw.z = z0; for (let i = 0; i < n; i++) { const r = W.collide(map, pw.x, pw.z, pw.x + dx, pw.z + dz, 0.6); pw.x = r[0]; pw.z = r[1]; } return pw; };
for (const bx of W.MP_BRIDGES) { const q = cross('minneapolis', bx, 60, 0, -1, 90); ok(q.z < -24, 'the bridge at x=' + bx + ' crosses the Mississippi (got to z=' + q.z.toFixed(0) + ')'); }
let q = cross('minneapolis', 100, 70, 0, -1, 60); ok(q.z > W.MP_RIVER(100) + 8, 'away from the bridges the river is too deep to wade (stopped at z=' + q.z.toFixed(1) + ')');
q = cross('minnesota', -140, 120, 0, -1, 90); ok(q.z < W.MN_RUM(-140) - 9, 'you can wade the Rum River (got to z=' + q.z.toFixed(0) + ')');
q = cross('minnesota', 10, -40, 1, 0, 120); ok(q.x < W.MN_MISS(-40), 'the Mississippi stops you (stopped at x=' + q.x.toFixed(1) + ')');
ok(W.deepAt('minnesota', W.MN_LAKE[0], W.MN_LAKE[1]) && W.deepAt('minneapolis', 100, W.MP_RIVER(100)), 'the middle of Big Pine Lake and the river at Minneapolis are deep');
ok(W.areaName('minnesota', -30, -150) === 'St. Cloud' && W.areaName('minnesota', -30, 130) === 'Anoka' && W.areaName('minnesota', -210, 0) === 'Camp Seven', 'area names: St. Cloud, Anoka, Camp Seven');
ok(W.areaName('minneapolis', -80, W.MP_RIVER(-80)) === 'Nicollet Island' && W.areaName('minneapolis', 0, W.MP_RIVER(0)) === 'St. Anthony Falls' && W.areaName('minneapolis', 0, -100) === 'St. Anthony', 'area names: Nicollet Island, St. Anthony Falls, St. Anthony');
// a new Settler starts in St. Cloud
const ch = w.newChar('lamplighter', 'Sigrid', 'settler'); ok(ch.zone === 'minnesota', 'a new Settler starts on the Minnesota frontier');
const p = w.addPlayer(ch, {}); ok(p.map === 'minnesota' && W.areaName('minnesota', p.x, p.z) === 'St. Cloud', 'in St. Cloud, by the Land Office');
ok(w.newChar('warden', 'Y', 'frontiersman').zone !== 'minnesota', 'other Personages keep their own starts');
// quests
const all = D.MN_QUESTS.concat(D.MP_QUESTS);
ok(all.length === 28 && all.every(id => D.QUESTS[id] && D.QUESTS[id].text.length <= 511), all.length + ' quests, all under the 511-character text limit ' + all.filter(id => D.QUESTS[id].text.length > 511).join(' '));
const npcIds = new Set(W.NPCS.map(n => n.id).concat(D.CALLING_TRAINERS.map(t => t.id)));
const missing = []; for (const id of all) { const qq = D.QUESTS[id]; if (!npcIds.has(qq.giver)) missing.push(id + ':' + qq.giver); for (const o of qq.obj) { if (o.k === 'talk' && !npcIds.has(o.npc)) missing.push(id + '>' + o.npc); if ((o.k === 'kill' || o.k === 'drop') && o.mobs.some(m => !D.MOBS[m])) missing.push(id + '>' + o.mobs); } }
ok(!missing.length, 'every quest giver, person to talk to and creature exists' + (missing.length ? ': ' + missing.join(', ') : ''));
const kinds = new Set(); for (const id of all) for (const o of D.QUESTS[id].obj) kinds.add(o.k); ok(['kill', 'drop', 'pick', 'talk'].every(k => kinds.has(k)), 'quest types are mixed');
goTo(p, npc('stc_agent')); CMD.accept(w, p, { q: 'stc_gophers' }); CMD.accept(w, p, { q: 'stc_mentor' }); ok(ch.quests.stc_gophers && ch.quests.stc_mentor, 'the land agent hands out the first two quests');
goTo(p, npc('stc_mentor')); CMD.talk(w, p, { id: npc('stc_mentor').id }); ok(ch.qdone.stc_mentor, 'speaking with Mother Aas finishes the trainer quest');
const gph = mobsOn('minnesota').filter(e => e.ty === 'gopher'); let killed = 0; for (const r of gph.slice(0, 6)) { p.x = r.x + 1; p.z = r.z; w.damage(p, r, 99999, 'phys'); if (r.dead) killed++; }
ok(killed === 6 && ch.quests.stc_gophers[0] >= 6, 'six gophers complete the first quest');
goTo(p, npc('stc_widow')); CMD.accept(w, p, { q: 'stc_seed' }); const sack = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'seedsack'); p.x = sack.x + 1; p.z = sack.z; CMD.talk(w, p, { id: sack.id });
ok(ch.quests.stc_seed[0] === 1, 'picking up a seed sack counts');
ok(W.PICKUPS.filter(x => x[5] === 'minnesota' || x[5] === 'minneapolis').every(x => !W.deepAt(x[5], x[1], x[2]) && !W.blocked(x[1], x[2], 0.4, x[5])), 'no quest pickup lies in deep water or a wall');
ch.lvl = 5; ch.qdone.stc_ole = 1; goTo(p, npc('stc_agent')); CMD.accept(w, p, { q: 'stc_south' }); goTo(p, npc('ano_hotel')); CMD.talk(w, p, { id: npc('ano_hotel').id });
ok(ch.qdone.stc_south, 'Down the River finishes at the Jackson Hotel in Anoka');
ch.money = 1e6; goTo(p, npc('ano_smith')); CMD.learn(w, p, { p: 'smithing' }); goTo(p, npc('ano_apoth')); CMD.learn(w, p, { p: 'tonics' });
ok(ch.prof.smithing === 1 && ch.prof.tonics === 1, 'Anoka teaches Smithing and Tonic Brewing');
const horse = Object.keys(D.MOUNTS).find(k => D.MOUNTS[k].lvl <= 5); goTo(p, npc('ano_livery')); CMD.buyMount(w, p, { m: horse }); ok(ch.mounts.includes(horse), 'Peder Holm sells a horse at level 5');
ok(D.STATIONS.some(s => s.map === 'minnesota') && D.shopStock('gun_ano').length > 4, 'Anoka has a forge, a gunsmith and an outfitter');
// rail
ch.lvl = 9; goTo(p, npc('ano_station')); CMD.accept(w, p, { q: 'ano_city' }); CMD.rail(w, p, { to: 'minneapolis' }); ok(p.map === 'minneapolis', 'the train runs from Anoka to Minneapolis at level 9');
goTo(p, npc('mpls_boss')); CMD.talk(w, p, { id: npc('mpls_boss').id }); ok(ch.qdone.ano_city, 'the Mill City breadcrumb finishes with the Mayor at Bridge Square');
goTo(p, npc('mpls_station')); CMD.rail(w, p, { to: 'nyc' }); ok(p.map === 'minneapolis', 'the trunk lines need level 10');
ch.lvl = 10;
const ST = { nyc: 'nyc_station', nola: 'nola_station', phoenix: 'phx_station', chicago: 'chi_station' };
for (const to of ['nyc', 'chicago', 'nola', 'phoenix']) { goTo(p, npc('mpls_station')); CMD.rail(w, p, { to }); ok(p.map === to, 'Minneapolis to ' + D.mapName(to)); goTo(p, npc(ST[to])); CMD.rail(w, p, { to: 'minneapolis' }); ok(p.map === 'minneapolis', D.mapName(to) + ' to Minneapolis'); }
goTo(p, npc('mpls_station')); CMD.rail(w, p, { to: 'minnesota' }); ok(p.map === 'minnesota', 'and back to Anoka');
// city services
goTo(p, npc('mpls_bank')); w.give(p, { k: 'junk', n: 'Bent Spur', v: 8, c: 1 }); CMD.deposit(w, p, { i: ch.bags.length - 1 }); ok(ch.bank && ch.bank.some(b => b.n === 'Bent Spur'), 'the Minneapolis banker opens the same vault');
ch.prof.smithing = 90; goTo(p, npc('mpls_xsmith')); CMD.expert(w, p, { p: 'smithing' }); ok(ch.expert && ch.expert.smithing, 'Master Nesheim makes you an Expert smith');
ok([...w.ents.values()].some(e => e.kind === 'obj' && e.ty === 'mailbox' && e.map === 'minneapolis') && D.shopStock('gun_mpls').every(e => e.it.l >= 10), 'mail and level 10+ shops in Minneapolis');
// creatures
const badMobs = mobsOn('minnesota').concat(mobsOn('minneapolis')).filter(e => W.deepAt(e.map, e.x, e.z) || W.blocked(e.x, e.z, 0.4, e.map)).map(pos);
ok(!badMobs.length, 'no creature starts in deep water or inside a wall ' + badMobs.join(' '));
const hm = {}; for (const e of mobsOn('minnesota')) hm[e.ty] = (hm[e.ty] || 0) + 1; ok(Object.keys(D.REGIONS.minnesota.mobs).every(k => hm[k] > 0), 'every Minnesota creature is out there: ' + JSON.stringify(hm));
const cm = {}; for (const e of mobsOn('minneapolis')) cm[e.ty] = (cm[e.ty] || 0) + 1; ok(Object.keys(D.REGIONS.minneapolis.mobs).every(k => cm[k] > 0), 'every Minneapolis creature is out there: ' + JSON.stringify(cm));
const inTown = mobsOn('minnesota').filter(e => Math.hypot(e.x + 30, e.z + 150) < 44 || Math.hypot(e.x + 30, e.z - 130) < 42 || Math.hypot(e.x + 210, e.z) < 30).map(pos);
ok(!inTown.length, 'no creatures inside the three towns ' + inTown.join(' '));
ok(mobsOn('minneapolis').every(e => !(e.x > -165 && e.x < 165 && e.z > 76 && e.z < 245)), 'none downtown');
ok(D.NAMED.ole && D.NAMED.hodag && D.NAMED.hidebehind && D.NAMED.tunnelhorror, 'Ole Haugen, the Hodag, the Hidebehind and the Thing from the Tunnel have loot tables');
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with both new maps' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
