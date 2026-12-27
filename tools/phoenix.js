// 0.33 regions and Phoenix: world-side checks (node)
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith','forge','drops','regions','phoenix']) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty);
const goTo = (p, e, dz) => { p.map = e.map; p.inst = 0; p.x = e.x; p.z = e.z + (dz || 2); };
ok(D.REGIONS.phoenix && W.HEIGHT.phoenix && W.OBSTS.phoenix.length > 80, 'Phoenix is a map with ' + W.PHX_BUILDINGS.length + ' buildings');
ok(D.HOMELANDS.frontiersman.capital === 'phoenix' && Object.keys(D.HOMELANDS).length === 6, 'six homelands; Phoenix is the Frontiersman capital');
// every NPC, spawn and the rail stop stand on open ground
let bad = []; for (const n of W.NPCS.filter(n => n.map === 'phoenix')) if (!n.inside && W.blocked(n.x, n.z, 0.3, 'phoenix')) bad.push(n.id);   // (people moved inside a building on purpose are checked in tools/indoors.js)
ok(!bad.length, 'nobody in Phoenix stands inside a wall' + (bad.length ? ': ' + bad.join(', ') : ''));
ok(!W.blocked(60, 146, 0.6, 'phoenix') && !W.blocked(-205, 60, 0.6, 'phoenix'), 'the station platform and the graveyard are open');
// streets are open: walk Washington Street and Central Avenue
let wall = 0; for (let x = -150; x <= 150; x += 2) if (W.blocked(x, 0, 0.5, 'phoenix')) wall++; for (let z = -54; z <= 140; z += 2) if (W.blocked(0, z, 0.5, 'phoenix') && !(z > -36 && z < -24)) wall++;
ok(wall === 0, 'Washington Street and Central Avenue (south of the Capitol) are clear (' + wall + ' blocked steps)');
ok(W.areaName('phoenix', 0, 0) === 'Phoenix' && W.areaName('phoenix', 205, -250) === 'Camelback Mountain' && W.areaName('phoenix', -60, -265) === 'Black Canyon Road', 'area names: Phoenix, Camelback Mountain, Black Canyon Road');
// rail
const ch = w.newChar('gunslinger', 'Rider', 'frontiersman'); ch.lvl = 7; const p = w.addPlayer(ch, {});
ok(!ch.zone || ch.zone === 'zone', 'a new Frontiersman starts in Saltlick');
goTo(p, npc('marisol')); CMD.rail(w, p, { to: 'phoenix' }); ok(p.map === 'zone', 'the Phoenix line needs level 8');
ch.lvl = 8; CMD.rail(w, p, { to: 'phoenix' }); ok(p.map === 'phoenix' && ch.zone === 'phoenix' && Math.hypot(p.x - 60, p.z - 146) < 4, 'at level 8 Marisol\'s train takes you to Phoenix Union Station');
goTo(p, npc('phx_station')); CMD.rail(w, p, { to: 'basin' }); ok(p.map === 'phoenix', 'the Basin line from Phoenix needs level 10');
ch.lvl = 10; CMD.rail(w, p, { to: 'basin' }); ok(p.map === 'basin', 'from level 10 it runs to the Basin');
goTo(p, npc('ike')); CMD.rail(w, p, { to: 'phoenix' }); ok(p.map === 'phoenix', 'and Ike sells the way back to Phoenix');
goTo(p, npc('phx_station')); CMD.rail(w, p, { to: 'zone' }); ok(p.map === 'zone', 'Phoenix to Saltlick');
const ch2 = w.newChar('warden', 'Saved', 'frontiersman'); ch2.zone = 'phoenix'; const p2 = w.addPlayer(ch2, {}); ok(p2.map === 'phoenix', 'a rider who logged out in Phoenix comes back in Phoenix');
// the breadcrumb and the tour
ch.lvl = 8; ch.quests = {}; ch.qdone = {};
goTo(p, npc('sheriff')); CMD.accept(w, p, { q: 'phx_arrive' }); ok(ch.quests.phx_arrive, 'the Sheriff in Saltlick sends you to the capital');
goTo(p, npc('marisol')); CMD.rail(w, p, { to: 'phoenix' });
const xp0 = ch.xp + ch.lvl * 1e6; goTo(p, npc('phx_gov')); CMD.talk(w, p, { id: npc('phx_gov').id });
ok(!ch.quests.phx_arrive && ch.qdone.phx_arrive && ch.xp + ch.lvl * 1e6 > xp0, 'talking to the Governor finishes it on the spot');
CMD.accept(w, p, { q: 'phx_tour' }); ok(ch.quests.phx_tour, 'the Governor\'s tour of the capital');
for (const t of ['phx_bank', 'phx_auction', 'phx_station', 'phx_inn']) { goTo(p, npc(t)); CMD.talk(w, p, { id: npc(t).id }); }
ok(ch.quests.phx_tour.every(v => v === 1), 'meeting the banker, the Trading Post, the stationmaster and the innkeeper completes it');
goTo(p, npc('phx_gov')); CMD.turnin(w, p, { q: 'phx_tour' }); ok(ch.qdone.phx_tour, 'and the Governor takes it back');
// services in Phoenix
ch.money = 100000; w.give(p, { k: 'junk', n: 'Bent Spur', v: 8, c: 1 }); goTo(p, npc('phx_bank'));
CMD.deposit(w, p, { i: ch.bags.length - 1 }); ok(ch.bank && ch.bank.some(b => b.n === 'Bent Spur'), 'the Phoenix banker opens the same vault');
goTo(p, npc('phx_auction')); const it = D.makeItem(D.rng(3), 8, 1, 'feet', 'gunslinger'); w.give(p, it); const nl = (w.shared.market ? w.shared.market.lots.length : 0);
CMD.mkList(w, p, { i: ch.bags.indexOf(it), start: 200, h: 2 }); ok(w.shared.market && w.shared.market.lots.length === nl + 1, 'the Phoenix Trading Post lists on the same board');
const box = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'mailbox' && e.map === 'phoenix'); ok(!!box, 'Phoenix has a mailbox');
p.x = box.x + 1; p.z = box.z; CMD.mailSend(w, p, { to: 'Saved', sub: 'hi', body: 'from Phoenix' }); ok((w.shared.mail.saved || []).length === 1, 'mail can be sent from the Phoenix post office');
ok(World.shopNear && (() => { const g = npc('phx_gun'); goTo(p, g, 2 * D.SHOPS.gun_p.face); return World.shopNear(w, p) && World.shopNear(w, p).id === 'gun_p'; })(), 'a gunsmith and an outfitter sell in the plaza');
ok(D.shopStock('gun_p').every(e => e.it.l >= 8 && e.it.l <= 14), 'Phoenix stock covers levels 8 to 14');
ok(D.STATIONS.some(s => s.map === 'phoenix'), 'Phoenix has a forge');
const mentor = npc('phx_mentor'); ok(mentor && D.CALLING_TRAINER_BY.phx_mentor && D.CALLING_TRAINER_BY.phx_mentor.calling === '*', 'Captain Byrd trains every Calling');
// quests around the city
const qs = D.PHX_QUESTS; ok(qs.length === 9 && qs.every(id => D.QUESTS[id] && D.QUESTS[id].text.length <= 511), 'nine Phoenix quests, all under the 511-character text limit');
const mobs = {}; for (const e of w.ents.values()) if (e.kind === 'mob' && e.map === 'phoenix') mobs[e.ty] = (mobs[e.ty] || 0) + 1;
ok(mobs.canalrat >= 12 && mobs.javelina >= 10 && mobs.roadagent >= 10 && mobs.canyonking === 1, 'creatures around the city: ' + JSON.stringify(mobs));
ok([...w.ents.values()].filter(e => e.kind === 'mob' && e.map === 'phoenix').every(e => !(Math.abs(e.x) < 168 && e.z > -112 && e.z < 140)), 'no creatures inside the city');
ok([...w.ents.values()].filter(e => e.kind === 'obj' && e.ty === 'potsherd').length === 9, 'nine potsherds on Pueblo Grande');
// pickups and kills progress
ch.lvl = 10; goTo(p, npc('phx_archivist')); CMD.accept(w, p, { q: 'phx_shards' });
const sh = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'potsherd'); p.x = sh.x + 1; p.z = sh.z; CMD.talk(w, p, { id: sh.id });
ok(ch.quests.phx_shards && ch.quests.phx_shards[0] === 1, 'picking up a potsherd counts');
// the breadcrumb to the Basin finishes at Ike
ch.lvl = 11; goTo(p, npc('phx_station')); CMD.accept(w, p, { q: 'phx_basin' }); CMD.rail(w, p, { to: 'basin' }); goTo(p, npc('ike')); CMD.talk(w, p, { id: npc('ike').id });
ok(ch.qdone.phx_basin, 'the Basin Line breadcrumb finishes when you speak with Ike');
// Coyote Jack has loot
ok(D.NAMED.canyonking && D.NAMED.canyonking.items.length === 4, 'Coyote Jack has his own loot table');
// exploration
const p3c = w.newChar('drifter', 'Walker', 'frontiersman'); p3c.lvl = 10; const p3 = w.addPlayer(p3c, {}); p3.map = 'phoenix'; p3.x = 205; p3.z = -252; for (let i = 0; i < 40; i++) w.tick(0.05);
ok(p3c.ach && p3c.ach.ex && p3c.ach.ex['Camelback Summit'], 'climbing Camelback counts toward the Valley of the Sun deed');
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with Phoenix' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
