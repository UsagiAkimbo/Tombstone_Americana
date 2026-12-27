// 0.34 the City Slicker homeland: the Hudson Valley (Albany, Catskill Landing, Sleepy Hollow) and New York City (node)
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith','forge','drops','regions','phoenix','hudson','nyc']) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty);
const goTo = (p, e, dz) => { p.map = e.map; p.inst = 0; p.x = e.x; p.z = e.z + (dz || 2); };
const mobsOn = (map) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.map === map).map(e => Object.assign(Object.create(e), { x: e.spawn.x, z: e.spawn.z }));   // 0.59: where each one was placed, not where a chase took it

// ---- the maps ----
ok(D.REGIONS.hudson && D.REGIONS.nyc && W.HEIGHT.hudson && W.HEIGHT.nyc, 'the Hudson Valley and New York City are maps');
ok(W.HUD_BUILDINGS.length > 40 && W.NYC_BUILDINGS.length > 150, 'buildings: Hudson Valley ' + W.HUD_BUILDINGS.length + ', New York ' + W.NYC_BUILDINGS.length);
ok(D.HOMELANDS.cityslicker.start === 'hudson' && D.HOMELANDS.cityslicker.capital === 'nyc', 'the City Slicker homeland is built: Albany to New York');
for (const map of ['hudson', 'nyc']) {
  const bad = [], wet = [];
  for (const n of W.NPCS.filter(n => n.map === map)) { if (!n.inside && W.blocked(n.x, n.z, 0.3, map)) bad.push(n.id); if (W.deepAt(map, n.x, n.z)) wet.push(n.id); }
  ok(!bad.length, 'nobody in ' + D.mapName(map) + ' stands inside a wall' + (bad.length ? ': ' + bad.join(', ') : ''));
  ok(!wet.length, 'nobody in ' + D.mapName(map) + ' stands in deep water' + (wet.length ? ': ' + wet.join(', ') : ''));
  const R = D.REGIONS[map], spots = [R.start, R.grave, R.rail].concat((R.stations || []).map(s => s));
  ok(spots.every(s => !W.blocked(s.x, s.z, 0.6, map) && !W.deepAt(map, s.x, s.z)), D.mapName(map) + ': the start, the graveyard and the stations are on open ground');
  // no building in deep water or hanging over the river
  const inWater = W.OBSTS[map].filter(o => W.deepAt(map, (o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2)).length;
  ok(inWater === 0, D.mapName(map) + ': no building stands in the water (' + inWater + ')');
}
// streets are open
let wall = 0; for (let x = -74; x <= 30; x += 2) if (W.blocked(x, -214, 0.5, 'hudson') && !(x > -5 && x < 5)) wall++;
ok(wall === 0, 'State Street in Albany is clear from the Capitol to the depot (' + wall + ' blocked steps)');
wall = 0; for (let z = -140; z <= 200; z += 2) if (W.blocked(0, z, 0.5, 'nyc') && !(z > 44 && z < 92)) wall++;
ok(wall === 0, 'Broadway is clear from Grand Central to the Battery, around City Hall Park (' + wall + ' blocked steps)');
wall = 0; for (let x = -120; x <= 120; x += 2) if (W.blocked(x, 140, 0.5, 'nyc')) wall++;
ok(wall === 0, 'Wall Street is clear (' + wall + ' blocked steps)');
ok(W.areaName('hudson', 0, -212) === 'Albany' && W.areaName('hudson', 30, 18) === 'Catskill Landing' && W.areaName('hudson', -12, 200) === 'Sleepy Hollow' && W.areaName('hudson', -205, -62) === 'The Thunder Green',
  'area names: Albany, Catskill Landing, Sleepy Hollow, the Thunder Green');
ok(W.areaName('nyc', 0, 60) === 'City Hall Park' && W.areaName('nyc', 107, 80) === 'Five Points' && W.areaName('nyc', 0, 225) === 'The Battery' && W.areaName('nyc', 200, 0) === 'East River',
  'area names: City Hall Park, Five Points, the Battery, the East River');

// ---- deep water ----
const pw = w.addPlayer(w.newChar('warden', 'Swimmer', 'cityslicker'), {});
pw.map = 'hudson'; const rx = W.HUD_RIVER(-100); pw.x = rx - 24; pw.z = -100;
for (let i = 0; i < 40; i++) { const r = W.collide('hudson', pw.x, pw.z, pw.x + 1, pw.z, 0.6); pw.x = r[0]; pw.z = r[1]; }
ok(pw.x < rx - 5 && W.HEIGHT.hudson(pw.x, pw.z) >= W.NOSWIM.hudson, 'you can wade into the Hudson but not walk across it (stopped ' + (rx - pw.x).toFixed(1) + ' yd from mid-river)');
pw.map = 'nyc'; pw.x = 120; pw.z = 20;
for (let i = 0; i < 80; i++) { const r = W.collide('nyc', pw.x, pw.z, pw.x + 1, pw.z, 0.6); pw.x = r[0]; pw.z = r[1]; }
ok(pw.x < 175 && pw.x > 140, 'Manhattan ends at the East River (stopped at x=' + pw.x.toFixed(1) + ')');

// ---- a new City Slicker starts in Albany ----
const ch = w.newChar('gunslinger', 'Slick', 'cityslicker');
ok(ch.zone === 'hudson', 'a new City Slicker starts in the Hudson Valley');
const p = w.addPlayer(ch, {});
ok(p.map === 'hudson' && Math.hypot(p.x - 2, p.z + 210) < 6 && W.areaName('hudson', p.x, p.z) === 'Albany', 'on State Street in Albany, next to Captain Doyle');
const fr = w.newChar('gunslinger', 'Trapper', 'frontiersman'); ok(!fr.zone || fr.zone === 'zone', 'a Frontiersman still starts in Saltlick');
const ol = w.newChar('gunslinger', 'Bandit', 'outlaw'); ok(!ol.zone || ol.zone === 'zone', 'Personages without a homeland yet start in Saltlick');

// ---- quests ----
const all = D.HUD_QUESTS.concat(D.NYC_QUESTS);
ok(all.length === 34 && all.every(id => D.QUESTS[id] && D.QUESTS[id].text.length <= 511), all.length + ' quests, all under the 511-character text limit');
const npcIds = new Set(W.NPCS.map(n => n.id).concat(D.CALLING_TRAINERS.map(t => t.id)));
const missing = []; for (const id of all) { const q = D.QUESTS[id]; if (!npcIds.has(q.giver)) missing.push(id + ':' + q.giver); for (const o of q.obj) { if (o.k === 'talk' && !npcIds.has(o.npc)) missing.push(id + '>' + o.npc); if ((o.k === 'kill' || o.k === 'drop') && o.mobs.some(m => !D.MOBS[m])) missing.push(id + '>' + o.mobs); } }
ok(!missing.length, 'every quest giver, person to talk to and creature exists' + (missing.length ? ': ' + missing.join(', ') : ''));
const lvls = D.HUD_QUESTS.map(id => D.QUESTS[id].lvl); ok(lvls[0] === 1 && Math.max(...lvls) === 10 && D.NYC_QUESTS.every(id => D.QUESTS[id].lvl >= 10), 'quests climb from level 1 in Albany to 10 in Sleepy Hollow, and 10 to 12 in New York');
const kinds = new Set(); for (const id of all) for (const o of D.QUESTS[id].obj) kinds.add(o.k); ok(['kill', 'drop', 'pick', 'talk'].every(k => kinds.has(k)), 'quest types are mixed: ' + [...kinds].join(', '));
// the first quest: rats on the basin
const doyle = npc('alb_doyle'); goTo(p, doyle); CMD.accept(w, p, { q: 'alb_rats' }); CMD.accept(w, p, { q: 'alb_mentor' });
ok(ch.quests.alb_rats && ch.quests.alb_mentor, 'Captain Doyle hands out the first two quests');
goTo(p, npc('alb_mentor')); CMD.talk(w, p, { id: npc('alb_mentor').id }); ok(ch.qdone.alb_mentor, 'speaking with Professor Ashgrove finishes the trainer quest');
ok(D.CALLING_TRAINER_BY.alb_mentor && D.CALLING_TRAINER_BY.alb_mentor.calling === '*' && D.CALLING_TRAINER_BY.nyc_mentor && D.CALLING_TRAINER_BY.cat_mentor && D.CALLING_TRAINER_BY.sh_mentor, 'every town has a mentor for every Calling');
const rats = mobsOn('hudson').filter(e => e.ty === 'dockrat'); ok(rats.length >= 12 && rats.every(e => e.lvl <= 2), rats.length + ' dock rats at levels 1 and 2');
const xp0 = ch.xp + ch.lvl * 1e6;
let killed = 0; for (const r of rats.slice(0, 6)) { p.x = r.x + 1; p.z = r.z; r.tags = r.tags || {}; w.damage(p, r, 99999, 'phys'); if (r.dead) killed++; }
ok(killed === 6 && ch.quests.alb_rats && ch.quests.alb_rats[0] >= 6, 'killing six dock rats completes Rats on the Basin (' + killed + ' killed, progress ' + (ch.quests.alb_rats || [0])[0] + ')');
goTo(p, doyle); CMD.turnin(w, p, { q: 'alb_rats' }); ok(ch.qdone.alb_rats && ch.xp + ch.lvl * 1e6 > xp0, 'Doyle pays out for it');
// pickups
ok([...w.ents.values()].filter(e => e.kind === 'obj' && e.ty === 'cargo').length === 8, 'eight crates of cargo along the wharf and towpath');
goTo(p, npc('alb_dock')); CMD.accept(w, p, { q: 'alb_crates' });
const crate = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'cargo'); p.x = crate.x + 1; p.z = crate.z; CMD.talk(w, p, { id: crate.id });
ok(ch.quests.alb_crates && ch.quests.alb_crates[0] === 1, 'picking up a crate counts');
ok(W.PICKUPS.filter(x => x[5] === 'hudson' || x[5] === 'nyc').every(x => !W.deepAt(x[5], x[1], x[2])), 'no quest pickup lies in deep water');
// the breadcrumb chain down the river
ch.lvl = 5; ch.qdone.alb_witch = 1; goTo(p, doyle); CMD.accept(w, p, { q: 'alb_down' });
goTo(p, npc('cat_inn')); CMD.talk(w, p, { id: npc('cat_inn').id }); ok(ch.qdone.alb_down, 'Down the River finishes at the Half Moon Inn in Catskill Landing');
// trades and a horse at Catskill Landing
ch.money = 1e6; goTo(p, npc('cat_smith')); CMD.learn(w, p, { p: 'smithing' }); ok(ch.prof && ch.prof.smithing === 1, 'Willem Dekker teaches Smithing in Catskill Landing');
goTo(p, npc('cat_tanner')); CMD.learn(w, p, { p: 'leather' }); ok(ch.prof.leather === 1, 'Anneke Hasbrouck teaches Leatherworking');
const horse = Object.keys(D.MOUNTS).find(k => D.MOUNTS[k].lvl <= 5);
goTo(p, npc('cat_livery')); CMD.buyMount(w, p, { m: horse }); ok(ch.mounts && ch.mounts.includes(horse), 'Jacob Hoes sells a horse at level 5');
ok(D.STATIONS.some(s => s.map === 'hudson' && D.stationNear('forge', 'hudson', 54, 38)), 'Catskill Landing has a forge');
ok(D.shopStock('gun_cat').every(e => e.it.l >= 5 && e.it.l <= 10) && D.shopStock('out_cat').length > 4, 'a gunsmith and an outfitter stock levels 5 to 10 in Catskill Landing');
// reputation
const rep0 = (ch.rep && ch.rep.hudson) || 0; ch.lvl = 5; goTo(p, npc('cat_farmer')); CMD.accept(w, p, { q: 'cat_crows' }); ch.quests.cat_crows = [10]; CMD.turnin(w, p, { q: 'cat_crows' });
ok(ch.qdone.cat_crows && ch.rep.hudson > rep0, 'Hudson Valley quests raise standing with the Hudson Valley Folk (' + ch.rep.hudson + ')');
ok(D.FACTIONS.hudson && D.FACTIONS.nyc && D.FACTIONS.rabbits && D.FACTION_GOODS.hudson && D.FACTION_GOODS.nyc, 'three new factions with quartermaster goods');
// rail
p.combat = 0; ch.lvl = 8; goTo(p, npc('alb_station')); CMD.rail(w, p, { to: 'nyc' }); ok(p.map === 'hudson', 'the New York line needs level 9');
ch.lvl = 9; goTo(p, npc('sh_station')); CMD.accept(w, p, { q: 'sh_city' }); CMD.rail(w, p, { to: 'nyc' });
ok(p.map === 'nyc' && Math.hypot(p.x, p.z + 146) < 4, 'from Tarrytown the train reaches Grand Central Depot');
goTo(p, npc('nyc_mayor')); CMD.talk(w, p, { id: npc('nyc_mayor').id }); ok(ch.qdone.sh_city, 'The Empire City breadcrumb finishes with the Mayor');
goTo(p, npc('nyc_station')); CMD.rail(w, p, { to: 'hudson' }); ok(p.map === 'hudson' && Math.hypot(p.x - 64, p.z - 212) < 4, 'the train from New York arrives at Tarrytown station');
goTo(p, npc('alb_station')); CMD.rail(w, p, { to: 'nyc' }); ok(p.map === 'nyc', 'Albany also sells tickets to New York');
goTo(p, npc('nyc_station')); CMD.rail(w, p, { to: 'phoenix' }); ok(p.map === 'nyc', 'the trunk line west needs level 10');
ch.lvl = 10; CMD.rail(w, p, { to: 'phoenix' }); ok(p.map === 'phoenix', 'at level 10 the trunk line runs from New York to Phoenix');
goTo(p, npc('phx_station')); CMD.rail(w, p, { to: 'nyc' }); ok(p.map === 'nyc', 'and from Phoenix back to New York');
// New York services
w.give(p, { k: 'junk', n: 'Bent Spur', v: 8, c: 1 }); goTo(p, npc('nyc_bank')); CMD.deposit(w, p, { i: ch.bags.length - 1 }); ok(ch.bank && ch.bank.some(b => b.n === 'Bent Spur'), 'the New York banker opens the same vault');
goTo(p, npc('nyc_auction')); const it = D.makeItem(D.rng(5), 10, 1, 'feet', 'gunslinger'); w.give(p, it); const nl = (w.shared.market ? w.shared.market.lots.length : 0);
CMD.mkList(w, p, { i: ch.bags.indexOf(it), start: 200, h: 2 }); ok(w.shared.market && w.shared.market.lots.length === nl + 1, 'the Merchants\' Exchange lists on the same board');
ok([...w.ents.values()].some(e => e.kind === 'obj' && e.ty === 'mailbox' && e.map === 'nyc') && [...w.ents.values()].some(e => e.kind === 'obj' && e.ty === 'mailbox' && e.map === 'hudson'), 'mailboxes in New York and the Valley');
ch.prof.smithing = 90; goTo(p, npc('nyc_xsmith')); CMD.expert(w, p, { p: 'smithing' }); ok(ch.expert && ch.expert.smithing, 'Master Ironwood makes you an Expert smith in New York');
ok(D.shopStock('gun_nyc').every(e => e.it.l >= 10 && e.it.l <= 15), 'New York stock covers levels 10 to 15');
// creatures in New York stay out of the parks and the main streets
const inTown = mobsOn('hudson').filter(e => !(Math.hypot(e.x + 20, e.z + 212) > 40 && Math.hypot(e.x - 32, e.z - 18) > 34 && Math.hypot(e.x + 12, e.z - 196) > 40)).map(e => e.ty + '@' + Math.round(e.x) + ',' + Math.round(e.z));
const wetMobs = mobsOn('nyc').concat(mobsOn('hudson')).filter(e => W.deepAt(e.map, e.x, e.z) || W.blocked(e.x, e.z, 0.4, e.map)).map(e => e.ty + '@' + Math.round(e.x) + ',' + Math.round(e.z));
const nm = {}; for (const e of mobsOn('nyc')) nm[e.ty] = (nm[e.ty] || 0) + 1;
ok(nm.drowned >= 12 && nm.footpad >= 10 && nm.rabbit >= 8 && nm.rabbitgun >= 4 && nm.ratking === 1, 'creatures in New York: ' + JSON.stringify(nm));
ok(mobsOn('nyc').every(e => !(Math.abs(e.x) <= 47 && e.z > 23 && e.z < 99) && Math.abs(e.x) > 10), 'none in City Hall Park or on Broadway');
ok(mobsOn('nyc').concat(mobsOn('hudson')).every(e => !W.deepAt(e.map, e.x, e.z) && !W.blocked(e.x, e.z, 0.4, e.map)), 'no creature starts in deep water or inside a wall ' + wetMobs.join(' '));
const hm = {}; for (const e of mobsOn('hudson')) hm[e.ty] = (hm[e.ty] || 0) + 1;
ok(Object.keys(D.REGIONS.hudson.mobs).every(k => hm[k] > 0), 'every Hudson Valley creature is out there: ' + JSON.stringify(hm));
ok(mobsOn('hudson').every(e => Math.hypot(e.x + 20, e.z + 212) > 40 && Math.hypot(e.x - 32, e.z - 18) > 34 && Math.hypot(e.x + 12, e.z - 196) > 40), 'no creatures inside the three towns ' + inTown.join(' '));
ok(D.MOBS.horseman.horse === 'nightmare' && D.MOBS.horseman.headless && D.NAMED.horseman.items.length === 5, 'the Headless Horseman rides a nightmare and has his own loot');
ok(D.NAMED.hemlock && D.NAMED.hendrick && D.NAMED.ratking, 'Granny Hemlock, Captain Hendrick and the Rat King have loot tables');
// exploring
const p3c = w.newChar('drifter', 'Walker', 'cityslicker'); p3c.lvl = 10; const p3 = w.addPlayer(p3c, {}); p3.map = 'nyc'; p3.x = 14; p3.z = -84; for (let i = 0; i < 40; i++) w.tick(0.05);
ok(p3c.ach && p3c.ach.ex && p3c.ach.ex['The Torch Arm'], 'finding the Torch Arm counts toward the New York deed');
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with both new maps' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
