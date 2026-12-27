// 0.38 the Administrator homeland: Ogeechee Country (Milledgeville, Louisville, Millen) and Savannah (node)
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith','forge','drops','regions','phoenix','hudson','nyc','bayou','nola','prairie','chicago','minnesota','minneapolis','georgia','savannah']) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty);
const goTo = (p, e, dz) => { p.map = e.map; p.inst = 0; p.x = e.x; p.z = e.z + (dz || 2); p.combat = 0; };
const mobsOn = (map) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.map === map);
const pos = (e) => e.ty + '@' + Math.round(e.x) + ',' + Math.round(e.z);

const WY = { georgia: 0.9, savannah: 0.75 };
ok(D.REGIONS.georgia && D.REGIONS.savannah, 'Ogeechee Country and Savannah are maps');
ok(W.GA_BUILDINGS.length >= 30 && W.SV_BUILDINGS.length > 120, 'buildings: Georgia ' + W.GA_BUILDINGS.length + ', Savannah ' + W.SV_BUILDINGS.length);
ok(D.HOMELANDS.administrator.start === 'georgia' && D.HOMELANDS.administrator.capital === 'savannah', 'the Administrator homeland is built: Milledgeville to Savannah');
for (const map of ['georgia', 'savannah']) {
  const bad = [], wet = [];
  for (const n of W.NPCS.filter(n => n.map === map)) { if (!n.inside && W.blocked(n.x, n.z, 0.3, map)) bad.push(n.id); if (W.deepAt(map, n.x, n.z) || W.HEIGHT[map](n.x, n.z) < WY[map] + 0.2) wet.push(n.id + '@' + W.HEIGHT[map](n.x, n.z).toFixed(1)); }
  ok(!bad.length, 'nobody in ' + D.mapName(map) + ' stands inside a wall' + (bad.length ? ': ' + bad.join(', ') : ''));
  ok(!wet.length, 'nobody in ' + D.mapName(map) + ' stands in the water' + (wet.length ? ': ' + wet.join(', ') : ''));
  const R = D.REGIONS[map], spots = [R.start, R.grave, R.rail];
  ok(spots.every(s => !W.blocked(s.x, s.z, 0.6, map) && !W.deepAt(map, s.x, s.z)), D.mapName(map) + ': the start, the graveyard and the station are on open ground');
  const wetB = W.OBSTS[map].filter(o => W.HEIGHT[map]((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2) < WY[map] + 0.3).map(o => Math.round((o.x0 + o.x1) / 2) + ',' + Math.round((o.z0 + o.z1) / 2));
  ok(wetB.length === 0, D.mapName(map) + ': no building stands in the water ' + wetB.join(' '));
}
let wall = 0; for (let x = -160; x <= 160; x += 2) if (W.blocked(x, -112, 0.5, 'savannah')) wall++;
ok(wall === 0, 'Bay Street is clear (' + wall + ' blocked steps)');
let rs = 0; for (let x = -160; x <= 160; x += 2) if (W.blocked(x, -155, 0.5, 'savannah') && !(Math.abs(x - 60) < 3 || Math.abs(x - 74) < 3)) rs++;
ok(rs === 0, 'River Street is clear apart from the two market stalls (' + rs + ')');
ok(W.SV_SQUARES.length === 12 && W.SV_SQUARES.every(q => !W.blocked((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, 4, 'savannah')), 'twelve open squares in the wards');
const pw = w.addPlayer(w.newChar('warden', 'Walker', 'administrator'), {});
const cross = (map, x0, z0, dx, dz, n) => { pw.map = map; pw.x = x0; pw.z = z0; for (let i = 0; i < n; i++) { const r = W.collide(map, pw.x, pw.z, pw.x + dx, pw.z + dz, 0.6); pw.x = r[0]; pw.z = r[1]; } return pw; };
let q = cross('savannah', 0, -150, 0, -1, 60); ok(q.z > W.SV_RIVER(0) + 8, 'the Savannah River is too deep to wade (stopped at z=' + q.z.toFixed(1) + ')');
q = cross('savannah', 120, -105, 0, -1, 50); ok(q.z < -150, 'the east ramp takes you down to River Street (got to z=' + q.z.toFixed(0) + ', height ' + W.HEIGHT.savannah(q.x, q.z).toFixed(1) + ')');
q = cross('georgia', -20, 0, 1, 0, 120); ok(q.x > W.GA_OGEECHEE(0) + 9, 'you can wade the Ogeechee (got to x=' + q.x.toFixed(0) + ')');
q = cross('georgia', -200, 0, -1, 0, 120); ok(q.x > W.GA_OCONEE(0), 'the Oconee stops you (stopped at x=' + q.x.toFixed(1) + ')');
ok(W.deepAt('georgia', W.GA_OCONEE(-100), -100) && W.deepAt('savannah', 0, W.SV_RIVER(0)) && !W.deepAt('georgia', W.GA_OGEECHEE(50), 50) && !W.deepAt('georgia', W.GA_SPRING[0], W.GA_SPRING[1]) && !W.deepAt('savannah', 260, -80), 'the Oconee and the Savannah are deep; the Ogeechee, Magnolia Springs and the marsh are not');
ok(W.areaName('georgia', -170, -165) === 'Milledgeville' && W.areaName('georgia', 110, -45) === 'Louisville' && W.areaName('georgia', 155, 185) === 'Millen' && W.areaName('georgia', 240, 252) === 'Camp Lawton', 'area names: Milledgeville, Louisville, Millen, Camp Lawton');
ok(W.areaName('savannah', -20, -110) === 'Bay Street' && W.areaName('savannah', 0, -155) === 'River Street' && W.areaName('savannah', 0, 215) === 'Forsyth Park' && W.areaName('savannah', 250, 170) === 'Bonaventure Cemetery', 'area names: Bay Street, River Street, Forsyth Park, Bonaventure');
// a new Administrator starts in Milledgeville
const ch = w.newChar('lamplighter', 'Cornelia', 'administrator'); ok(ch.zone === 'georgia', 'a new Administrator starts in Ogeechee Country');
const p = w.addPlayer(ch, {}); ok(p.map === 'georgia' && W.areaName('georgia', p.x, p.z) === 'Milledgeville', 'in Milledgeville, by the courthouse');
ok(w.newChar('warden', 'Y', 'settler').zone === 'minnesota' && (w.newChar('warden', 'Z', 'frontiersman').zone || 'zone') === 'zone', 'Settlers still start in St. Cloud, Frontiersmen in Saltlick');
// quests
const all = D.GA_QUESTS.concat(D.SV_QUESTS);
ok(all.length === 29 && all.every(id => D.QUESTS[id] && D.QUESTS[id].text.length <= 511), all.length + ' quests, all under the 511-character text limit ' + all.filter(id => D.QUESTS[id].text.length > 511).join(' '));
const npcIds = new Set(W.NPCS.map(n => n.id).concat(D.CALLING_TRAINERS.map(t => t.id)));
const missing = []; for (const id of all) { const qq = D.QUESTS[id]; if (!npcIds.has(qq.giver)) missing.push(id + ':' + qq.giver); for (const o of qq.obj) { if (o.k === 'talk' && !npcIds.has(o.npc)) missing.push(id + '>' + o.npc); if ((o.k === 'kill' || o.k === 'drop') && o.mobs.some(m => !D.MOBS[m])) missing.push(id + '>' + o.mobs); } }
ok(!missing.length, 'every quest giver, person to talk to and creature exists' + (missing.length ? ': ' + missing.join(', ') : ''));
const kinds = new Set(); for (const id of all) for (const o of D.QUESTS[id].obj) kinds.add(o.k); ok(['kill', 'drop', 'pick', 'talk'].every(k => kinds.has(k)), 'quest types are mixed');
goTo(p, npc('mil_clerk')); CMD.accept(w, p, { q: 'mil_hogs' }); CMD.accept(w, p, { q: 'mil_mentor' }); ok(ch.quests.mil_hogs && ch.quests.mil_mentor, 'the county clerk hands out the first two quests');
goTo(p, npc('mil_mentor')); CMD.talk(w, p, { id: npc('mil_mentor').id }); ok(ch.qdone.mil_mentor, 'speaking with Judge Vance finishes the trainer quest');
const hog = mobsOn('georgia').filter(e => e.ty === 'razorback'); let killed = 0; for (const r of hog.slice(0, 6)) { p.x = r.x + 1; p.z = r.z; w.damage(p, r, 99999, 'phys'); if (r.dead) killed++; }
ok(killed === 6 && ch.quests.mil_hogs[0] >= 6, 'six razorbacks complete the first quest');
goTo(p, npc('mil_archivist')); CMD.accept(w, p, { q: 'mil_ledgers' }); const led = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'ledger'); p.x = led.x + 1; p.z = led.z; CMD.talk(w, p, { id: led.id });
ok(ch.quests.mil_ledgers[0] === 1, 'picking up a tax ledger counts');
ok(W.PICKUPS.filter(x => x[5] === 'georgia' || x[5] === 'savannah').every(x => !W.deepAt(x[5], x[1], x[2]) && !W.blocked(x[1], x[2], 0.4, x[5])), 'no quest pickup lies in deep water or a wall');
ch.lvl = 5; ch.qdone.mil_creed = 1; goTo(p, npc('mil_clerk')); CMD.accept(w, p, { q: 'mil_east' }); goTo(p, npc('lou_inn')); CMD.talk(w, p, { id: npc('lou_inn').id });
ok(ch.qdone.mil_east, 'the Post Road East finishes at the Jefferson House in Louisville');
ch.money = 1e6; goTo(p, npc('lou_smith')); CMD.learn(w, p, { p: 'smithing' }); goTo(p, npc('lou_apoth')); CMD.learn(w, p, { p: 'tonics' });
ok(ch.prof.smithing === 1 && ch.prof.tonics === 1, 'Louisville teaches Smithing and Tonic Brewing');
const horse = Object.keys(D.MOUNTS).find(k => D.MOUNTS[k].lvl <= 5); goTo(p, npc('lou_livery')); CMD.buyMount(w, p, { m: horse }); ok(ch.mounts.includes(horse), 'Henry Gaines sells a horse at level 5');
ok(D.STATIONS.some(s => s.map === 'georgia') && D.shopStock('gun_lou').length > 4, 'Louisville has a forge, a gunsmith and an outfitter');
// rail
ch.lvl = 9; goTo(p, npc('mln_station')); CMD.accept(w, p, { q: 'mln_city' }); CMD.rail(w, p, { to: 'savannah' }); ok(p.map === 'savannah', 'the train runs from Millen to Savannah at level 9');
goTo(p, npc('sav_boss')); CMD.talk(w, p, { id: npc('sav_boss').id }); ok(ch.qdone.mln_city, 'the Forest City breadcrumb finishes with the Mayor at the City Exchange');
goTo(p, npc('sav_station')); CMD.rail(w, p, { to: 'nyc' }); ok(p.map === 'savannah', 'the trunk lines need level 10');
ch.lvl = 10;
const ST = { nyc: 'nyc_station', nola: 'nola_station', phoenix: 'phx_station', chicago: 'chi_station', minneapolis: 'mpls_station' };
for (const to of ['nyc', 'chicago', 'nola', 'phoenix', 'minneapolis']) { goTo(p, npc('sav_station')); CMD.rail(w, p, { to }); ok(p.map === to, 'Savannah to ' + D.mapName(to)); goTo(p, npc(ST[to])); CMD.rail(w, p, { to: 'savannah' }); ok(p.map === 'savannah', D.mapName(to) + ' to Savannah'); }
goTo(p, npc('sav_station')); CMD.rail(w, p, { to: 'georgia' }); ok(p.map === 'georgia', 'and back to Millen');
// city services
goTo(p, npc('sav_bank')); w.give(p, { k: 'junk', n: 'Bent Spur', v: 8, c: 1 }); CMD.deposit(w, p, { i: ch.bags.length - 1 }); ok(ch.bank && ch.bank.some(b => b.n === 'Bent Spur'), 'the Savannah banker opens the same vault');
ch.prof.smithing = 90; goTo(p, npc('sav_xsmith')); CMD.expert(w, p, { p: 'smithing' }); ok(ch.expert && ch.expert.smithing, 'Master Vogel makes you an Expert smith');
ok([...w.ents.values()].some(e => e.kind === 'obj' && e.ty === 'mailbox' && e.map === 'savannah') && D.shopStock('gun_sav').every(e => e.it.l >= 10), 'mail and level 10+ shops in Savannah');
// creatures
const badMobs = mobsOn('georgia').concat(mobsOn('savannah')).filter(e => W.deepAt(e.map, e.x, e.z) || W.blocked(e.x, e.z, 0.4, e.map)).map(pos);
ok(!badMobs.length, 'no creature starts in deep water or inside a wall ' + badMobs.join(' '));
const hm = {}; for (const e of mobsOn('georgia')) hm[e.ty] = (hm[e.ty] || 0) + 1; ok(Object.keys(D.REGIONS.georgia.mobs).every(k => hm[k] > 0), 'every Georgia creature is out there: ' + JSON.stringify(hm));
const cm = {}; for (const e of mobsOn('savannah')) cm[e.ty] = (cm[e.ty] || 0) + 1; ok(Object.keys(D.REGIONS.savannah.mobs).every(k => cm[k] > 0), 'every Savannah creature is out there: ' + JSON.stringify(cm));
const inTown = mobsOn('georgia').filter(e => Math.hypot(e.x + 170, e.z + 170) < 48 || Math.hypot(e.x - 110, e.z + 50) < 46 || Math.hypot(e.x - 155, e.z - 185) < 40).map(pos);
ok(!inTown.length, 'no creatures inside the three towns ' + inTown.join(' '));
ok(mobsOn('savannah').every(e => !(e.x > -165 && e.x < 165 && e.z > -116 && e.z < 172)), 'none in the wards');
ok(D.NAMED.creed && D.NAMED.wampus && D.NAMED.keeper && D.NAMED.altamaha, 'Captain Creed, the Wampus Cat, the Stockade Keeper and the Altamaha-ha have loot tables');
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with both new maps' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
