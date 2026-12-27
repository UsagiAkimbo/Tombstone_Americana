// 0.39 the City Slicker's second zone: the Pine Barrens (Batsto, Leeds Point), rare creatures, and the named-kill deeds (node)
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith','forge','drops','regions','phoenix','hudson','nyc','bayou','nola','prairie','chicago','minnesota','minneapolis','georgia','savannah','pines']) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty);
const goTo = (p, e, dz) => { p.map = e.map; p.inst = 0; p.x = e.x; p.z = e.z + (dz || 2); p.combat = 0; };
const mobsOn = (map) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.map === map);
const pos = (e) => e.ty + '@' + Math.round(e.x) + ',' + Math.round(e.z);
const map = 'pines', R = D.REGIONS.pines, WY = W.PB_WATER.sea;
ok(R && R.lvl[0] === 10 && R.lvl[1] === 15 && !R.capital, 'the Pine Barrens is a level 10 to 15 zone');
const bad = [], wet = [];
for (const n of W.NPCS.filter(n => n.map === map)) { if (!n.inside && W.blocked(n.x, n.z, 0.3, map)) bad.push(n.id); if (W.deepAt(map, n.x, n.z) || W.HEIGHT[map](n.x, n.z) < WY + 0.2) wet.push(n.id + '@' + W.HEIGHT[map](n.x, n.z).toFixed(1)); }
ok(!bad.length, 'nobody stands inside a wall' + (bad.length ? ': ' + bad.join(', ') : ''));
ok(!wet.length, 'nobody stands in the water' + (wet.length ? ': ' + wet.join(', ') : ''));
ok([R.start, R.grave, R.rail].every(s => !W.blocked(s.x, s.z, 0.6, map) && !W.deepAt(map, s.x, s.z)), 'the start, the graveyard and the station are on open ground');
const wetB = W.OBSTS[map].filter(o => W.HEIGHT[map]((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2) < WY + 0.3).map(o => Math.round((o.x0 + o.x1) / 2) + ',' + Math.round((o.z0 + o.z1) / 2));
ok(!wetB.length, 'no building stands in the water ' + wetB.join(' '));
const pw = w.addPlayer(w.newChar('warden', 'Walker', 'cityslicker'), {});
const cross = (x0, z0, dx, dz, n) => { pw.map = map; pw.x = x0; pw.z = z0; for (let i = 0; i < n; i++) { const r = W.collide(map, pw.x, pw.z, pw.x + dx, pw.z + dz, 0.6); pw.x = r[0]; pw.z = r[1]; } return pw; };
let q = cross(-120, W.PB_MULLICA(-120) - 20, 0, 1, 50); ok(q.z > W.PB_MULLICA(-120) + 9, 'the upper Mullica can be waded (got to z=' + q.z.toFixed(0) + ')');
q = cross(140, W.PB_MULLICA(140) - 30, 0, 1, 60); ok(q.z < W.PB_MULLICA(140), 'below Chestnut Neck the Mullica stops you (stopped at z=' + q.z.toFixed(1) + ')');
ok(W.deepAt(map, W.PB_BLUEHOLE[0], W.PB_BLUEHOLE[1]) && W.deepAt(map, 320, 300) && !W.deepAt(map, W.PB_SWAMPS[0][0], W.PB_SWAMPS[0][1]) && !W.deepAt(map, 0, -40), 'the Blue Hole and the bay are deep; the cedar swamp and the bogs are not');
ok(W.areaName(map, -110, -60) === 'Batsto' && W.areaName(map, 220, 40) === 'Leeds Point' && W.areaName(map, W.PB_HILL[0], W.PB_HILL[1]) === 'Apple Pie Hill', 'area names: Batsto, Leeds Point, Apple Pie Hill');
// getting there
const ch = w.newChar('lamplighter', 'Ada', 'cityslicker'), p = w.addPlayer(ch, {}); ch.lvl = 10; ch.money = 1e6;
goTo(p, npc('nyc_mayor')); CMD.accept(w, p, { q: 'nyc_pines' }); ok(ch.quests.nyc_pines, 'the Mayor of New York sends you to the Pine Barrens at level 10');
const nst = [...w.ents.values()].find(e => e.kind === 'npc' && e.map === 'nyc' && /station/.test(e.ty)); goTo(p, nst); CMD.rail(w, p, { to: 'pines' }); ok(p.map === 'pines', 'the train runs from New York to Pleasant Mills');
goTo(p, npc('pin_master')); CMD.talk(w, p, { id: npc('pin_master').id }); ok(ch.qdone.nyc_pines, 'the breadcrumb finishes with the ironmaster at Batsto');
goTo(p, npc('pin_station')); CMD.rail(w, p, { to: 'nyc' }); ok(p.map === 'nyc', 'and back to New York');
// quests
const all = D.PB_QUESTS;
ok(all.length === 15 && all.every(id => D.QUESTS[id] && D.QUESTS[id].text.length <= 511), all.length + ' quests, all under the 511-character limit ' + all.filter(id => D.QUESTS[id].text.length > 511).join(' '));
const npcIds = new Set(W.NPCS.map(n => n.id).concat(D.CALLING_TRAINERS.map(t => t.id)));
const missing = []; for (const id of all) { const qq = D.QUESTS[id]; if (!npcIds.has(qq.giver)) missing.push(id + ':' + qq.giver); for (const o of qq.obj) { if (o.k === 'talk' && !npcIds.has(o.npc)) missing.push(id + '>' + o.npc); if ((o.k === 'kill' || o.k === 'drop') && o.mobs.some(m => !D.MOBS[m])) missing.push(id + '>' + o.mobs); } }
ok(!missing.length, 'every quest giver, person to talk to and creature exists' + (missing.length ? ': ' + missing.join(', ') : ''));
ok(all.every(id => D.QUESTS[id].lvl >= 10 && D.QUESTS[id].lvl <= 15), 'every quest is level 10 to 15');
goTo(p, npc('pin_smith')); CMD.accept(w, p, { q: 'pin_ore' }); const ore = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'bogore'); p.x = ore.x + 1; p.z = ore.z; CMD.talk(w, p, { id: ore.id });
ok(ch.quests.pin_ore[0] === 1, 'picking up bog ore counts');
ok(W.PICKUPS.filter(x => x[5] === map).every(x => !W.deepAt(map, x[1], x[2]) && !W.blocked(x[1], x[2], 0.4, map)), 'no quest pickup lies in deep water or a wall');
goTo(p, npc('pin_store')); CMD.accept(w, p, { q: 'pin_tower' }); goTo(p, npc('pin_warden')); CMD.talk(w, p, { id: npc('pin_warden').id }); ok(ch.qdone.pin_tower, 'the fire warden on Apple Pie Hill takes the supplies');
ok(D.REPAIRERS.includes('pin_smith') && D.REPAIRERS.includes('lee_smith') && [...w.ents.values()].some(e => e.kind === 'obj' && e.ty === 'mailbox' && e.map === map), 'both hamlets repair gear, and Batsto has mail');
// rares
const rares = Object.keys(R.mobs).filter(k => R.mobs[k].rare);
ok(rares.length === 3 && rares.every(k => D.NAMED[k]), 'three rare creatures, each with its own loot');
const gb = mobsOn(map).find(e => e.ty === 'ghostbuck'); p.map = map; p.x = gb.x + 1; p.z = gb.z; w.damage(p, gb, 99999, 'phys');
ok(gb.dead, 'the Ghost Buck can be killed');
for (let i = 0; i < 40 * 20; i++) w.tick(0.05);
ok(gb.dead, 'and it is not back 40 seconds later, when a plain creature would be');
gb.deadAt = w.t - (28 + 60 + D.RARE_RESPAWN + 1); w.tick(0.05); ok(!gb.dead, 'it comes back after its long wait');
ok(ch.ach && ch.ach.c && ch.ach.c['kill:ghostbuck'] === 1, 'killing a rare counts toward the rare-hunter deed');
const hd = mobsOn('minnesota').find(e => e.ty === 'hodag'); p.map = 'minnesota'; p.x = hd.x + 1; p.z = hd.z; w.damage(p, hd, 99999, 'phys');
ok(ch.ach.c['kill:hodag'] === 1 && ch.ach.done && ch.ach.done.hodag, 'named kills now earn their deeds (the Hodag)');
// creatures
const badMobs = mobsOn(map).filter(e => W.deepAt(map, e.x, e.z) || W.blocked(e.x, e.z, 0.4, map)).map(pos);
ok(!badMobs.length, 'no creature starts in deep water or inside a wall ' + badMobs.join(' '));
const hm = {}; for (const e of mobsOn(map)) hm[e.ty] = (hm[e.ty] || 0) + 1; ok(Object.keys(R.mobs).every(k => hm[k] > 0), 'every creature is out there: ' + JSON.stringify(hm));
const inTown = mobsOn(map).filter(e => Math.hypot(e.x + 110, e.z + 60) < 50 || Math.hypot(e.x - 220, e.z - 40) < 40).map(pos);
ok(!inTown.length, 'no creatures inside the two hamlets ' + inTown.join(' '));
ok(mobsOn(map).every(e => e.lvl >= 10 && e.lvl <= 15), 'every creature is level 10 to 15');
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with the Pine Barrens' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
