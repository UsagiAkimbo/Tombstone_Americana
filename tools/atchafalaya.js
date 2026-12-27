// 0.43 the Lawman's second zone: the Atchafalaya Basin (Morgan City, Bayou Chene) (node)
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith','forge','drops','regions','phoenix','hudson','nyc','bayou','nola','prairie','chicago','minnesota','minneapolis','georgia','savannah','pines','okefenokee','redriver','lakeshore','atchafalaya']) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty);
const goTo = (p, e, dz) => { p.map = e.map; p.inst = 0; p.x = e.x; p.z = e.z + (dz || 2); p.combat = 0; };
const mobsOn = (map) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.map === map);
const pos = (e) => e.ty + '@' + Math.round(e.x) + ',' + Math.round(e.z);
const map = 'atchafalaya', R = D.REGIONS.atchafalaya, WY = W.AC_WATER, H = W.HEIGHT[map];
ok(R && R.lvl[0] === 10 && R.lvl[1] === 15 && !R.capital, 'the Atchafalaya Basin is a level 10 to 15 zone');
const bad = [], wet = [];
for (const n of W.NPCS.filter(n => n.map === map)) { if (!n.inside && W.blocked(n.x, n.z, 0.3, map)) bad.push(n.id); if (W.deepAt(map, n.x, n.z) || H(n.x, n.z) < WY + 0.2) wet.push(n.id + '@' + H(n.x, n.z).toFixed(1)); }
ok(!bad.length, 'nobody stands inside a wall' + (bad.length ? ': ' + bad.join(', ') : ''));
ok(!wet.length, 'nobody stands in the water' + (wet.length ? ': ' + wet.join(', ') : ''));
ok([R.start, R.grave, R.rail].every(s => !W.blocked(s.x, s.z, 0.6, map) && !W.deepAt(map, s.x, s.z)), 'the start, the graveyard and the station are on open ground');
const wetB = W.OBSTS[map].filter(o => H((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2) < WY + 0.3).map(o => Math.round((o.x0 + o.x1) / 2) + ',' + Math.round((o.z0 + o.z1) / 2));
ok(!wetB.length, 'no building stands in the water ' + wetB.join(' '));
const pw = w.addPlayer(w.newChar('warden', 'Walker', 'lawman'), {});
const cross = (x0, z0, dx, dz, n) => { pw.map = map; pw.x = x0; pw.z = z0; for (let i = 0; i < n; i++) { const r = W.collide(map, pw.x, pw.z, pw.x + dx, pw.z + dz, 0.6); pw.x = r[0]; pw.z = r[1]; } return pw; };
let q = cross(W.AC_RIVER(100) + 30, 100, -1, 0, 60); ok(q.x > W.AC_RIVER(100), 'the Atchafalaya River is too deep to wade (stopped at x=' + q.x.toFixed(1) + ')');
q = cross(W.AC_RIVER(W.AC_RAIL_Z) + 34, W.AC_RAIL_Z, -1, 0, 70); ok(q.x < W.AC_RIVER(W.AC_RAIL_Z) - 26, 'the railroad bridge carries you over Berwick Bay (got to x=' + q.x.toFixed(0) + ')');
q = cross(W.AC_LAKE[0] + 60, W.AC_LAKE[1], -1, 0, 60); ok(q.x > W.AC_LAKE[0] + 10, 'Grand Lake is too deep to wade (stopped at x=' + q.x.toFixed(1) + ')');
ok(!W.deepAt(map, 150, 60) && H(150, 60) < WY && H(60, 20) > WY + 0.6, 'the swamp is shallow water you can wade, and the levee is dry ground');
q = cross(-40, 190, 0, -1, 1); let path = true; for (let i = 1; i < W.AC_LEVEE.length; i++) { const [ax, az] = W.AC_LEVEE[i - 1], [bx, bz] = W.AC_LEVEE[i]; for (let t = 0; t <= 1; t += 0.05) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (W.deepAt(map, x, z) || H(x, z) < WY + 0.5) path = false; } } ok(path, 'the levee runs dry from Morgan City to Bayou Chene');
ok(W.areaName(map, -40, 225) === 'Morgan City' && W.areaName(map, 140, -200) === 'Bayou Chene' && W.areaName(map, 150, 60) === 'The Basin', 'area names: Morgan City, Bayou Chene, the Basin');
// getting there
const ch = w.newChar('lamplighter', 'Ada', 'lawman'), p = w.addPlayer(ch, {}); ch.lvl = 10; ch.money = 1e6;
goTo(p, npc('nola_police')); CMD.accept(w, p, { q: 'nola_basin' }); ok(ch.quests.nola_basin, 'the New Orleans police captain sends you into the basin at level 10');
goTo(p, npc('nola_station')); CMD.rail(w, p, { to: 'atchafalaya' }); ok(p.map === 'atchafalaya', 'the train runs from New Orleans to Morgan City');
goTo(p, npc('ac_sheriff')); CMD.talk(w, p, { id: npc('ac_sheriff').id }); ok(ch.qdone.nola_basin, 'the breadcrumb finishes with the sheriff');
goTo(p, npc('ac_station')); CMD.rail(w, p, { to: 'nola' }); ok(p.map === 'nola', 'and back to New Orleans');
// quests
const all = D.AC_QUESTS;
ok(all.length === 14 && all.every(id => D.QUESTS[id] && D.QUESTS[id].text.length <= 511), all.length + ' quests, all under the 511-character limit ' + all.filter(id => D.QUESTS[id].text.length > 511).join(' '));
const npcIds = new Set(W.NPCS.map(n => n.id).concat(D.CALLING_TRAINERS.map(t => t.id)));
const missing = []; for (const id of all) { const qq = D.QUESTS[id]; if (!npcIds.has(qq.giver)) missing.push(id + ':' + qq.giver); for (const o of qq.obj) { if (o.k === 'talk' && !npcIds.has(o.npc)) missing.push(id + '>' + o.npc); if ((o.k === 'kill' || o.k === 'drop') && o.mobs.some(m => !D.MOBS[m])) missing.push(id + '>' + o.mobs); } }
ok(!missing.length, 'every quest giver, person to talk to and creature exists' + (missing.length ? ': ' + missing.join(', ') : ''));
ok(all.every(id => D.QUESTS[id].lvl >= 10 && D.QUESTS[id].lvl <= 15), 'every quest is level 10 to 15');
goTo(p, npc('ac_fisher')); CMD.accept(w, p, { q: 'ac_lines' }); const tl = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'trotline'); p.x = tl.x + 1; p.z = tl.z; CMD.talk(w, p, { id: tl.id });
ok(ch.quests.ac_lines[0] === 1, 'picking up a trotline counts');
ok(W.PICKUPS.filter(x => x[5] === map).every(x => !W.deepAt(map, x[1], x[2]) && !W.blocked(x[1], x[2], 0.4, map)), 'no quest pickup lies in deep water or a wall');
goTo(p, npc('ac_priest')); CMD.accept(w, p, { q: 'ac_treat' }); goTo(p, npc('ac_traiteur')); CMD.talk(w, p, { id: npc('ac_traiteur').id }); ok(ch.qdone.ac_treat, 'the traiteuse on her chenier by Grand Lake');
ok(D.REPAIRERS.includes('ac_smith') && D.REPAIRERS.includes('ch_smith') && [...w.ents.values()].filter(e => e.kind === 'obj' && e.ty === 'mailbox' && e.map === map).length === 2, 'both towns repair gear and have mail');
const rares = Object.keys(R.mobs).filter(k => R.mobs[k].rare);
ok(rares.length === 3 && rares.every(k => D.NAMED[k]), 'three rare creatures, each with its own loot');
// creatures
const badMobs = mobsOn(map).filter(e => W.deepAt(map, e.x, e.z) || W.blocked(e.x, e.z, 0.4, map)).map(pos);
ok(!badMobs.length, 'no creature starts in deep water or inside a wall ' + badMobs.join(' '));
const hm = {}; for (const e of mobsOn(map)) hm[e.ty] = (hm[e.ty] || 0) + 1; ok(Object.keys(R.mobs).every(k => hm[k] > 0), 'every creature is out there: ' + JSON.stringify(hm));
const inTown = mobsOn(map).filter(e => Math.hypot(e.x + 40, e.z - 225) < 56 || Math.hypot(e.x - 140, e.z + 200) < 46).map(pos);
ok(!inTown.length, 'no creatures inside Morgan City or Bayou Chene ' + inTown.join(' '));
ok(mobsOn(map).every(e => e.lvl >= 10 && e.lvl <= 15), 'every creature is level 10 to 15');
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with the Atchafalaya Basin' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
