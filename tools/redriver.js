// 0.41 the Settler's second zone: the Red River Valley (Fargo, Pembina) (node)
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith','forge','drops','regions','phoenix','hudson','nyc','bayou','nola','prairie','chicago','minnesota','minneapolis','georgia','savannah','pines','okefenokee','redriver']) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty);
const goTo = (p, e, dz) => { p.map = e.map; p.inst = 0; p.x = e.x; p.z = e.z + (dz || 2); p.combat = 0; };
const mobsOn = (map) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.map === map);
const pos = (e) => e.ty + '@' + Math.round(e.x) + ',' + Math.round(e.z);
const map = 'redriver', R = D.REGIONS.redriver, WY = W.RR_WATER;
ok(R && R.lvl[0] === 10 && R.lvl[1] === 15 && !R.capital, 'the Red River Valley is a level 10 to 15 zone');
const bad = [], wet = [];
for (const n of W.NPCS.filter(n => n.map === map)) { if (!n.inside && W.blocked(n.x, n.z, 0.3, map)) bad.push(n.id); if (W.deepAt(map, n.x, n.z) || W.HEIGHT[map](n.x, n.z) < WY + 0.2) wet.push(n.id + '@' + W.HEIGHT[map](n.x, n.z).toFixed(1)); }
ok(!bad.length, 'nobody stands inside a wall' + (bad.length ? ': ' + bad.join(', ') : ''));
ok(!wet.length, 'nobody stands in the water' + (wet.length ? ': ' + wet.join(', ') : ''));
ok([R.start, R.grave, R.rail].every(s => !W.blocked(s.x, s.z, 0.6, map) && !W.deepAt(map, s.x, s.z)), 'the start, the graveyard and the station are on open ground');
const wetB = W.OBSTS[map].filter(o => W.HEIGHT[map]((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2) < WY + 0.3).map(o => Math.round((o.x0 + o.x1) / 2) + ',' + Math.round((o.z0 + o.z1) / 2));
ok(!wetB.length, 'no building stands in the water ' + wetB.join(' '));
const pw = w.addPlayer(w.newChar('warden', 'Walker', 'settler'), {});
const cross = (x0, z0, dx, dz, n) => { pw.map = map; pw.x = x0; pw.z = z0; for (let i = 0; i < n; i++) { const r = W.collide(map, pw.x, pw.z, pw.x + dx, pw.z + dz, 0.6); pw.x = r[0]; pw.z = r[1]; } return pw; };
let q = cross(W.RR_RIVER(60) - 20, 60, 1, 0, 60); ok(q.x < W.RR_RIVER(60), 'the Red River is too deep to wade (stopped at x=' + q.x.toFixed(1) + ')');
q = cross(W.RR_RIVER(W.RR_RAIL_Z) - 30, W.RR_RAIL_Z, 1, 0, 60); ok(q.x > W.RR_RIVER(W.RR_RAIL_Z) + 14, 'the Northern Pacific bridge carries you over (got to x=' + q.x.toFixed(0) + ')');
ok(W.deepAt(map, W.RR_RIVER(0), 0) && !W.deepAt(map, W.RR_RIVER(W.RR_RAIL_Z), W.RR_RAIL_Z), 'the river is deep except at the bridge');
ok(W.areaName(map, -30, 150) === 'Fargo' && W.areaName(map, -50, -228) === 'Pembina' && W.areaName(map, W.RR_RIVER(W.RR_RAIL_Z), W.RR_RAIL_Z) === 'Northern Pacific Bridge', 'area names: Fargo, Pembina, the bridge');
// getting there
const ch = w.newChar('lamplighter', 'Ada', 'settler'), p = w.addPlayer(ch, {}); ch.lvl = 10; ch.money = 1e6;
goTo(p, npc('mpls_boss')); CMD.accept(w, p, { q: 'mpls_red' }); ok(ch.quests.mpls_red, 'the Mayor of Minneapolis sends you to the Red River at level 10');
goTo(p, npc('mpls_station')); CMD.rail(w, p, { to: 'redriver' }); ok(p.map === 'redriver', 'the train runs from Minneapolis to Fargo');
goTo(p, npc('rr_master')); CMD.talk(w, p, { id: npc('rr_master').id }); ok(ch.qdone.mpls_red, 'the breadcrumb finishes with Mr. Ryland at the land office');
goTo(p, npc('rr_station')); CMD.rail(w, p, { to: 'minneapolis' }); ok(p.map === 'minneapolis', 'and back to Minneapolis');
// quests
const all = D.RR_QUESTS;
ok(all.length === 14 && all.every(id => D.QUESTS[id] && D.QUESTS[id].text.length <= 511), all.length + ' quests, all under the 511-character limit ' + all.filter(id => D.QUESTS[id].text.length > 511).join(' '));
const npcIds = new Set(W.NPCS.map(n => n.id).concat(D.CALLING_TRAINERS.map(t => t.id)));
const missing = []; for (const id of all) { const qq = D.QUESTS[id]; if (!npcIds.has(qq.giver)) missing.push(id + ':' + qq.giver); for (const o of qq.obj) { if (o.k === 'talk' && !npcIds.has(o.npc)) missing.push(id + '>' + o.npc); if ((o.k === 'kill' || o.k === 'drop') && o.mobs.some(m => !D.MOBS[m])) missing.push(id + '>' + o.mobs); } }
ok(!missing.length, 'every quest giver, person to talk to and creature exists' + (missing.length ? ': ' + missing.join(', ') : ''));
ok(all.every(id => D.QUESTS[id].lvl >= 10 && D.QUESTS[id].lvl <= 15), 'every quest is level 10 to 15');
goTo(p, npc('rr_farmer')); CMD.accept(w, p, { q: 'rr_eggs' }); const egg = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'eggpod'); p.x = egg.x + 1; p.z = egg.z; CMD.talk(w, p, { id: egg.id });
ok(ch.quests.rr_eggs[0] === 1, 'digging up an egg pod counts');
ok(W.PICKUPS.filter(x => x[5] === map).every(x => !W.deepAt(map, x[1], x[2]) && !W.blocked(x[1], x[2], 0.4, map)), 'no quest pickup lies in deep water or a wall');
goTo(p, npc('rr_inn')); CMD.accept(w, p, { q: 'rr_ridge' }); goTo(p, npc('rr_prof')); CMD.talk(w, p, { id: npc('rr_prof').id }); ok(ch.qdone.rr_ridge, 'the professor on the beach ridge');
ok(D.REPAIRERS.includes('rr_smith') && D.REPAIRERS.includes('pem_smith') && [...w.ents.values()].some(e => e.kind === 'obj' && e.ty === 'mailbox' && e.map === map), 'both towns repair gear and have mail');
const rares = Object.keys(R.mobs).filter(k => R.mobs[k].rare);
ok(rares.length === 3 && rares.every(k => D.NAMED[k]), 'three rare creatures, each with its own loot');
// creatures
const badMobs = mobsOn(map).filter(e => W.deepAt(map, e.x, e.z) || W.blocked(e.x, e.z, 0.4, map)).map(pos);
ok(!badMobs.length, 'no creature starts in deep water or inside a wall ' + badMobs.join(' '));
const hm = {}; for (const e of mobsOn(map)) hm[e.ty] = (hm[e.ty] || 0) + 1; ok(Object.keys(R.mobs).every(k => hm[k] > 0), 'every creature is out there: ' + JSON.stringify(hm));
const inTown = mobsOn(map).filter(e => Math.hypot(e.x + 30, e.z - 150) < 50 || Math.hypot(e.x + 50, e.z + 228) < 42).map(pos);
ok(!inTown.length, 'no creatures inside Fargo or Pembina ' + inTown.join(' '));
ok(mobsOn(map).every(e => e.lvl >= 10 && e.lvl <= 15), 'every creature is level 10 to 15');
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with the Red River Valley' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
