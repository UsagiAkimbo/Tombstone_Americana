// 0.44 the City Slicker's third zone: the Bowery Below (Grating Town, the Caisson Camp), contested ground and the world boss (node)
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith','forge','drops','thirdzones','regions','phoenix','hudson','nyc','bayou','nola','prairie','chicago','minnesota','minneapolis','georgia','savannah','pines','okefenokee','redriver','lakeshore','atchafalaya','bowery']) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty);
const goTo = (p, e, dz) => { p.map = e.map; p.inst = 0; p.x = e.x; p.z = e.z + (dz || 2); p.combat = 0; };
const mobsOn = (map) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.map === map);
const pos = (e) => e.ty + '@' + Math.round(e.x) + ',' + Math.round(e.z);
const map = 'bowery', R = D.REGIONS.bowery, WY = W.BW_WATER, H = W.HEIGHT[map];
ok(R && R.lvl[0] === 15 && R.lvl[1] === 20 && R.third && R.under, 'the Bowery Below is a level 15 to 20 third zone, underground');
const bad = [], wet = [];
for (const n of W.NPCS.filter(n => n.map === map)) { if (!n.inside && W.blocked(n.x, n.z, 0.3, map)) bad.push(n.id); if (W.deepAt(map, n.x, n.z) || H(n.x, n.z) < WY + 0.5) wet.push(n.id + '@' + H(n.x, n.z).toFixed(1)); }
ok(!bad.length, 'nobody stands inside a wall' + (bad.length ? ': ' + bad.join(', ') : ''));
ok(!wet.length, 'nobody stands in the water' + (wet.length ? ': ' + wet.join(', ') : ''));
ok([R.start, R.grave, R.rail].every(s => !W.blocked(s.x, s.z, 0.6, map) && !W.deepAt(map, s.x, s.z)), 'the start, the graveyard and the station are on open ground');
const wetB = W.OBSTS[map].filter(o => o.x1 - o.x0 < 100 && H((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2) < WY + 0.3).map(o => Math.round((o.x0 + o.x1) / 2) + ',' + Math.round((o.z0 + o.z1) / 2));
ok(!wetB.length, 'no building stands in the water ' + wetB.join(' '));
ok(R.buildings.every(b => H(b[0], b[1]) < W.BW_CEIL - b[4] - 2), 'every building fits under the cavern roof');
const pw = w.addPlayer(w.newChar('warden', 'Walker', 'cityslicker'), {});
const cross = (x0, z0, dx, dz, n) => { pw.map = map; pw.x = x0; pw.z = z0; for (let i = 0; i < n; i++) { const r = W.collide(map, pw.x, pw.z, pw.x + dx, pw.z + dz, 0.6); pw.x = r[0]; pw.z = r[1]; } return pw; };
let q = cross(W.BW_CANAL(-100) - 30, -100, 1, 0, 60); ok(q.x < W.BW_CANAL(-100), 'the Canal Street Sewer is too deep to wade (stopped at x=' + q.x.toFixed(1) + ')');
q = cross(W.BW_CANAL(-40) - 30, -40, 1, 0, 60); ok(q.x > W.BW_CANAL(-40) + 20, 'a brick bridge carries you over the sewer (got to x=' + q.x.toFixed(0) + ')');
q = cross(W.BW_COLLECT[0] + 90, W.BW_COLLECT[1], -1, 0, 90); ok(q.x > W.BW_COLLECT[0] + 20, 'the Collect is too deep to wade (stopped at x=' + q.x.toFixed(1) + ')');
q = cross(240, 180, 1, 0, 200); ok(q.x > W.BW_WALL - 20 && q.x < W.BW_WALL + 6, 'the cavern wall stops you (stopped at x=' + q.x.toFixed(0) + ')');
// every hub can be walked to from the station: a coarse flood fill over open, shallow ground
{ const S0 = 4, seen = new Set(), key = (x, z) => x + ',' + z, ok2 = (x, z) => Math.abs(x) < 330 && Math.abs(z) < 330 && !W.blocked(x, z, 0.8, map) && !W.deepAt(map, x, z);
  const st = [[Math.round(R.start.x / S0) * S0, Math.round(R.start.z / S0) * S0]]; seen.add(key(st[0][0], st[0][1]));
  while (st.length) { const [x, z] = st.pop(); for (const [dx, dz] of [[S0, 0], [-S0, 0], [0, S0], [0, -S0]]) { const nx = x + dx, nz = z + dz, k = key(nx, nz); if (!seen.has(k) && ok2(nx, nz)) { seen.add(k); st.push([nx, nz]); } } }
  const reach = (x, z) => { for (let dx = -8; dx <= 8; dx += S0) for (let dz = -8; dz <= 8; dz += S0) if (seen.has(key(Math.round(x / S0) * S0 + dx, Math.round(z / S0) * S0 + dz))) return true; return false; };
  const miss = W.NPCS.filter(n => n.map === map).filter(n => !reach(n.x, n.z)).map(n => n.id).concat(W.SPAWNS.filter(s => s[5] === map).filter(s => !reach(s[1], s[2])).map(s => s[0] + '@' + s[1] + ',' + s[2]));
  ok(!miss.length, 'every person and creature can be reached on foot from the station' + (miss.length ? ': ' + miss.join(', ') : '')); }
ok(W.areaName(map, -60, -235) === 'Grating Town' && W.areaName(map, 220, 110) === 'Caisson Camp' && W.areaName(map, W.BW_PIT[0], W.BW_PIT[1]) === 'The Rat Pit', 'area names: Grating Town, the Caisson Camp, the Rat Pit');
// getting there
const ch = w.newChar('lamplighter', 'Ada', 'cityslicker'), p = w.addPlayer(ch, {}); ch.lvl = 15; ch.money = 1e6;
goTo(p, npc('nyc_mayor')); CMD.accept(w, p, { q: 'nyc_bowery' }); ok(ch.quests.nyc_bowery, 'the Mayor of New York sends you below at level 15');
goTo(p, npc('nyc_station')); CMD.rail(w, p, { to: 'bowery' }); ok(p.map === 'bowery', 'Mr. Beach\'s pneumatic railway runs from New York to Grating Town');
goTo(p, npc('bw_inspector')); CMD.talk(w, p, { id: npc('bw_inspector').id }); ok(ch.qdone.nyc_bowery, 'the breadcrumb finishes with the inspector');
goTo(p, npc('bw_station')); CMD.rail(w, p, { to: 'nyc' }); ok(p.map === 'nyc', 'and back to New York');
{ const c2 = w.newChar('lamplighter', 'Low', 'cityslicker'), p2 = w.addPlayer(c2, {}); c2.lvl = 14; goTo(p2, npc('nyc_station')); CMD.rail(w, p2, { to: 'bowery' }); ok(p2.map !== 'bowery', 'the railway below waits for level 15'); }
// quests
const all = D.BW_QUESTS;
ok(all.length === 18 && all.every(id => D.QUESTS[id] && D.QUESTS[id].text.length <= 511), all.length + ' quests, all under the 511-character limit ' + all.filter(id => D.QUESTS[id].text.length > 511).join(' '));
const npcIds = new Set(W.NPCS.map(n => n.id).concat(D.CALLING_TRAINERS.map(t => t.id)));
const missing = []; for (const id of all) { const qq = D.QUESTS[id]; if (!npcIds.has(qq.giver)) missing.push(id + ':' + qq.giver); for (const o of qq.obj) { if (o.k === 'talk' && !npcIds.has(o.npc)) missing.push(id + '>' + o.npc); if ((o.k === 'kill' || o.k === 'drop') && o.mobs.some(m => !D.MOBS[m])) missing.push(id + '>' + o.mobs); } }
ok(!missing.length, 'every quest giver, person to talk to and creature exists' + (missing.length ? ': ' + missing.join(', ') : ''));
ok(all.every(id => D.QUESTS[id].lvl >= 15 && D.QUESTS[id].lvl <= 20), 'every quest is level 15 to 20');
goTo(p, npc('bw_reformer')); CMD.accept(w, p, { q: 'bw_ballots' }); const bb = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'ballotbox'); p.x = bb.x + 1; p.z = bb.z; CMD.talk(w, p, { id: bb.id });
ok(ch.quests.bw_ballots[0] === 1, 'picking up a ballot box counts');
ok(W.PICKUPS.filter(x => x[5] === map).every(x => !W.deepAt(map, x[1], x[2]) && !W.blocked(x[1], x[2], 0.4, map)), 'no quest pickup lies in deep water or a wall');
ok(D.REPAIRERS.includes('bw_smith') && D.REPAIRERS.includes('ss_smith') && [...w.ents.values()].filter(e => e.kind === 'obj' && e.ty === 'mailbox' && e.map === map).length === 2, 'both camps repair gear and have mail');
const rares = Object.keys(R.mobs).filter(k => R.mobs[k].rare);
ok(rares.length === 3 && rares.every(k => D.NAMED[k]), 'three rare creatures, each with its own loot');
// creatures
const badMobs = mobsOn(map).filter(e => W.deepAt(map, e.x, e.z) || W.blocked(e.x, e.z, 0.4, map)).map(pos);
ok(!badMobs.length, 'no creature starts in deep water or inside a wall ' + badMobs.join(' '));
const hm = {}; for (const e of mobsOn(map)) hm[e.ty] = (hm[e.ty] || 0) + 1; ok(Object.keys(R.mobs).every(k => hm[k] > 0), 'every creature is out there: ' + JSON.stringify(hm));
const inTown = mobsOn(map).filter(e => Math.hypot(e.x + 60, e.z + 235) < 60 || Math.hypot(e.x - 220, e.z - 110) < 46 || W.contestedAt(map, e.x, e.z)).map(pos);
ok(!inTown.length, 'no creatures in Grating Town, the Caisson Camp or the Rat Pit ' + inTown.join(' '));
ok(mobsOn(map).every(e => e.lvl >= 15 && e.lvl <= 20), 'every creature is level 15 to 20');
ok(mobsOn(map).filter(e => e.ty === 'whyo').every(e => e.def.elite), 'the Whyos are elites');
// contested ground
{ const mk = (n, cls) => { const c = w.newChar(cls, n, 'outlaw'); c.lvl = 18; const e = w.addPlayer(c, {}); e.map = map; e.inst = 0; e.x = W.BW_PIT[0]; e.z = W.BW_PIT[1]; return e; };
  const a = mk('Ames', 'gunslinger'), b = mk('Bodie', 'warden');
  ok(!w.hostile(a, b), 'riders who have not flagged cannot fight in the Rat Pit');
  CMD.warFlag(w, a, {}); ok(a.ch.flag && !w.hostile(a, b), 'one flagged rider still cannot hurt an unflagged one');
  CMD.warFlag(w, b, {}); ok(w.hostile(a, b) && w.hostile(b, a), 'two flagged riders in the Rat Pit can fight');
  b.x = -60; b.z = -235; ok(!w.hostile(a, b), 'off contested ground, flagged riders are safe');
  CMD.warFlag(w, b, {}); ok(!b.ch.flag, 'and can stop riding flagged there');
  CMD.warFlag(w, b, {}); b.x = W.BW_PIT[0]; b.z = W.BW_PIT[1]; const m0 = a.ch.honor | 0, d0 = JSON.stringify(Object.values(b.ch.eq).map(i => i && i.dur));
  w.kill(b, a); ok((a.ch.honor | 0) === m0 + D.WAR.marks, 'a win on contested ground pays ' + D.WAR.marks + ' bounty marks');
  ok(JSON.stringify(Object.values(b.ch.eq).map(i => i && i.dur)) === d0, 'and the loser\'s gear takes no wear');
  b.dead = false; b.hp = b.mhp; w.kill(b, a); ok((a.ch.honor | 0) === m0 + D.WAR.marks, 'the same rider pays no marks twice in five minutes');
  const c3 = w.newChar('drifter', 'Kid', 'outlaw'); c3.lvl = 9; const k3 = w.addPlayer(c3, {}); CMD.warFlag(w, k3, {}); ok(!c3.flag, 'riders below level 10 cannot flag');
  const me = {}; b.dead = false; b.hp = b.mhp; for (const h of World.meHooks) h(w, a, me); ok(me.war === 'The Rat Pit' && me.flag === 1 && me.foes && me.foes.includes(b.id), 'the page is told you are on contested ground, flagged, and who your foes are');
  for (const e of [a, b, k3]) w.ents.delete(e.id); }
// the world boss
{ const boss = mobsOn(map).find(e => e.ty === 'thecollect');
  ok(boss && boss.def.wboss && boss.def.boss && boss.mhp > 20000, 'the Collect is a world boss with ' + (boss && boss.mhp) + ' health');
  const mk = (n) => { const c = w.newChar('gunslinger', n, 'cityslicker'); c.lvl = 20; const e = w.addPlayer(c, {}); e.map = map; e.inst = 0; e.x = boss.x + 6; e.z = boss.z; c.quests.bw_collect = [0]; c.qdone.bw_mudlings = 1; return e; };
  const a = mk('Ann'), b = mk('Ben'); boss.threat.set(a.id, 100); boss.threat.set(b.id, 50); boss.tag = 'e' + a.id; boss.inCombat = true;
  const bags = b.ch.bags.length, money = b.ch.money; w.kill(boss, a);
  ok(boss.lootedBy.includes(b.id) && b.ch.money > money, 'a rider outside the tagging posse shares the kill and the bounty');
  ok(a.ch.quests.bw_collect[0] === 1 && b.ch.quests.bw_collect[0] === 1, 'both riders get the quest credit');
  ok(a.ch.ach.c['wboss:thecollect'] === 1 && b.ch.ach.c['wboss:thecollect'] === 1, 'both earn the world boss deed');
  const t0 = w.t; w.t += 400; w.mobDead(boss, 0.05); ok(boss.dead, 'the Collect stays down far longer than any other foe');
  const seen = []; w.ev = ((f) => function (ev) { if (ev.e === 'wboss') seen.push(ev); return f.call(this, ev); })(w.ev); const c9 = w.newChar('warden', 'Watcher', 'cityslicker'); const p9 = w.addPlayer(c9, {}); p9.map = map; p9.inst = 0; p9.x = -60; p9.z = -235;
  w.t = t0 + D.WBOSS_RESPAWN + 200; w.mobDead(boss, 0.05); ok(!boss.dead && seen.some(e => e.to === p9.id), 'when it rises again everyone on the map is warned');
  for (const e of [a, b, p9]) w.ents.delete(e.id); w.t = t0; }
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with the Bowery Below' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
