// shared checks for the third zones (0.45+): run(cfg) loads the world and checks the zone the way tools/bowery.js does.
// cfg: { base, file, map, quests (D key), lvl: [lo, hi], water, capital: map, breadcrumb: [giverNpc, questId], station, hubs: [[x, z, r]], first: [npc, questId, pickupId],
//   repairers: [a, b], elite: mobId, wboss: mobId, wbossQuest, wbossReq, extra(ctx) }
module.exports = function run(cfg) {
  const base = cfg.base;
  const S = require(base + '/shared/sim.js');
  const files = cfg.files || ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith','forge','drops','thirdzones','regions','phoenix','hudson','nyc','bayou','nola','prairie','chicago','minnesota','minneapolis','georgia','savannah','pines','okefenokee','redriver','lakeshore','atchafalaya','bowery','seaislands','boundary','littleegypt','delta','fauna','monsters','blight','folk','dungeons','elites','bestiary','frontier','fishspots','fishing','journal','sides','union','confed','look','catalog'];
  const fs = require('fs'); for (const f of files) if (fs.existsSync(base + '/shared/' + f + '.js')) require(base + '/shared/' + f + '.js');
  const { World, D, W } = S;
  let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
  const w = new World(); const CMD = World.commands;
  const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty);
  const goTo = (p, e, dz) => { p.map = e.map; p.inst = 0; p.x = e.x; p.z = e.z + (dz || 2); p.combat = 0; };
  const mobsOn = (map) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.map === map);
  const pos = (e) => e.ty + '@' + Math.round(e.x) + ',' + Math.round(e.z);
  const map = cfg.map, R = D.REGIONS[map], WY = cfg.water, H = W.HEIGHT[map], [LO, HI] = cfg.lvl;
  ok(R && R.lvl[0] === LO && R.lvl[1] === HI && R.third, R.n + ' is a level ' + LO + ' to ' + HI + ' third zone');
  const bad = [], wet = [];
  for (const n of W.NPCS.filter(n => n.map === map)) { if (!n.inside && W.blocked(n.x, n.z, 0.3, map)) bad.push(n.id); if (W.deepAt(map, n.x, n.z) || H(n.x, n.z) < WY + 0.3) wet.push(n.id + '@' + H(n.x, n.z).toFixed(1)); }
  ok(!bad.length, 'nobody stands inside a wall' + (bad.length ? ': ' + bad.join(', ') : ''));
  ok(!wet.length, 'nobody stands in the water' + (wet.length ? ': ' + wet.join(', ') : ''));
  ok([R.start, R.grave, R.rail].every(s => !W.blocked(s.x, s.z, 0.6, map) && !W.deepAt(map, s.x, s.z)), 'the start, the graveyard and the station are on open ground');
  const wetB = W.OBSTS[map].filter(o => o.x1 - o.x0 < 100 && H((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2) < WY + 0.3).map(o => Math.round((o.x0 + o.x1) / 2) + ',' + Math.round((o.z0 + o.z1) / 2));
  ok(!wetB.length, 'no building stands in the water ' + wetB.join(' '));
  const pw = w.addPlayer(w.newChar('warden', 'Walker', 'settler'), {});
  const cross = (x0, z0, dx, dz, n) => { pw.map = map; pw.x = x0; pw.z = z0; for (let i = 0; i < n; i++) { const r = W.collide(map, pw.x, pw.z, pw.x + dx, pw.z + dz, 0.6); pw.x = r[0]; pw.z = r[1]; } return pw; };
  // every person, creature and pickup can be reached on foot from the station
  { const S0 = 4, seen = new Set(), key = (x, z) => x + ',' + z, ok2 = (x, z) => Math.abs(x) < 336 && Math.abs(z) < 336 && !W.blocked(x, z, 0.8, map) && !W.deepAt(map, x, z);
    const st = [[Math.round(R.start.x / S0) * S0, Math.round(R.start.z / S0) * S0]]; seen.add(key(st[0][0], st[0][1]));
    while (st.length) { const [x, z] = st.pop(); for (const [dx, dz] of [[S0, 0], [-S0, 0], [0, S0], [0, -S0]]) { const nx = x + dx, nz = z + dz, k = key(nx, nz); if (!seen.has(k) && ok2(nx, nz)) { seen.add(k); st.push([nx, nz]); } } }
    const reach = (x, z) => { for (let dx = -8; dx <= 8; dx += S0) for (let dz = -8; dz <= 8; dz += S0) if (seen.has(key(Math.round(x / S0) * S0 + dx, Math.round(z / S0) * S0 + dz))) return true; return false; };
    const miss = W.NPCS.filter(n => n.map === map).filter(n => !reach(n.x, n.z)).map(n => n.id).concat(W.SPAWNS.filter(s => s[5] === map).filter(s => !reach(s[1], s[2])).map(s => s[0] + '@' + s[1] + ',' + s[2]))
      .concat(W.PICKUPS.filter(p => p[5] === map).filter(p => !reach(p[1], p[2])).map(p => p[0]));
    ok(!miss.length, 'every person, creature and pickup can be reached on foot from the station' + (miss.length ? ': ' + miss.join(', ') : '')); }
  // getting there
  const ch = w.newChar('lamplighter', 'Ada', R.personage), p = w.addPlayer(ch, {}); ch.lvl = LO; ch.money = 1e6;
  const [bg, bq] = cfg.breadcrumb;
  goTo(p, npc(bg)); CMD.accept(w, p, { q: bq }); ok(ch.quests[bq], 'the breadcrumb is given at level ' + LO);
  const capSt = W.RAIL_STATIONS && W.RAIL_STATIONS[cfg.capital] ? [].concat(W.RAIL_STATIONS[cfg.capital])[0] : cfg.capitalStation;
  goTo(p, npc(cfg.capitalStation || capSt)); CMD.rail(w, p, { to: map }); ok(p.map === map, 'the line runs from ' + cfg.capital + ' to ' + R.home);
  const fin = D.QUESTS[bq].obj[0].npc; goTo(p, npc(fin)); CMD.talk(w, p, { id: npc(fin).id }); ok(ch.qdone[bq], 'the breadcrumb finishes with ' + fin);
  goTo(p, npc(R.rail.npc)); CMD.rail(w, p, { to: cfg.capital }); ok(p.map === cfg.capital, 'and back to ' + cfg.capital);
  { const c2 = w.newChar('lamplighter', 'Low', R.personage), p2 = w.addPlayer(c2, {}); c2.lvl = LO - 1; goTo(p2, npc(cfg.capitalStation || capSt)); CMD.rail(w, p2, { to: map }); ok(p2.map !== map, 'the line waits for level ' + LO); w.ents.delete(p2.id); }
  // quests
  const all = D[cfg.quests];
  ok(all.length >= 14 && all.every(id => D.QUESTS[id] && D.QUESTS[id].text.length <= 511), all.length + ' quests, all under the 511-character limit ' + all.filter(id => D.QUESTS[id].text.length > 511).join(' '));
  const npcIds = new Set(W.NPCS.map(n => n.id).concat(D.CALLING_TRAINERS.map(t => t.id)));
  const missing = []; for (const id of all) { const qq = D.QUESTS[id]; if (!npcIds.has(qq.giver)) missing.push(id + ':' + qq.giver); for (const o of qq.obj) { if (o.k === 'talk' && !npcIds.has(o.npc)) missing.push(id + '>' + o.npc); if ((o.k === 'kill' || o.k === 'drop') && o.mobs.some(m => !D.MOBS[m])) missing.push(id + '>' + o.mobs); if (o.k === 'pick' && !D.PICKS[o.item]) missing.push(id + '>' + o.item); } for (const r of qq.req) if (!D.QUESTS[r]) missing.push(id + '<' + r); }
  ok(!missing.length, 'every quest giver, person to talk to, creature, pickup and earlier quest exists' + (missing.length ? ': ' + missing.join(', ') : ''));
  ok(all.every(id => D.QUESTS[id].lvl >= LO && D.QUESTS[id].lvl <= HI), 'every quest is level ' + LO + ' to ' + HI);
  const [fn, fq, fp] = cfg.first; goTo(p, npc(fn)); ch.lvl = HI; CMD.accept(w, p, { q: fq }); const ob = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === fp && e.map === map); p.x = ob.x + 1; p.z = ob.z; CMD.talk(w, p, { id: ob.id });
  ok(ch.quests[fq] && ch.quests[fq][0] === 1, 'picking up a ' + fp + ' counts');
  ok(W.PICKUPS.filter(x => x[5] === map).every(x => !W.deepAt(map, x[1], x[2]) && !W.blocked(x[1], x[2], 0.4, map)), 'no quest pickup lies in deep water or a wall');
  ok(cfg.repairers.every(r => D.REPAIRERS.includes(r)) && [...w.ents.values()].filter(e => e.kind === 'obj' && e.ty === 'mailbox' && e.map === map).length >= 2, 'both hubs repair gear and have mail');
  const rares = Object.keys(R.mobs).filter(k => R.mobs[k].rare); ok(rares.length === 3 && rares.every(k => D.NAMED[k]), 'three rare creatures, each with its own loot');
  // creatures
  const badMobs = mobsOn(map).filter(e => W.deepAt(map, e.x, e.z) || W.blocked(e.x, e.z, 0.4, map)).map(pos);
  ok(!badMobs.length, 'no creature starts in deep water or inside a wall ' + badMobs.join(' '));
  const hm = {}; for (const e of mobsOn(map)) hm[e.ty] = (hm[e.ty] || 0) + 1; ok(Object.keys(R.mobs).every(k => hm[k] > 0), 'every creature is out there: ' + JSON.stringify(hm));
  const inTown = mobsOn(map).filter(e => cfg.hubs.some(h => Math.hypot(e.x - h[0], e.z - h[1]) < h[2]) || W.contestedAt(map, e.x, e.z)).map(pos);
  ok(!inTown.length, 'no creatures in the hubs or on contested ground ' + inTown.join(' '));
  ok(mobsOn(map).every(e => e.def.critter || (e.lvl >= LO && e.lvl <= HI)), 'every creature is level ' + LO + ' to ' + HI + ' (critters are level 1, as in WoW)');
  ok(mobsOn(map).filter(e => e.ty === cfg.elite).length >= 4 && mobsOn(map).filter(e => e.ty === cfg.elite).every(e => e.def.elite), 'the ' + D.MOBS[cfg.elite].n + 's are elites');
  // contested ground
  const C0 = (W.CONTESTED[map] || [])[0]; ok(!!C0, 'the zone has contested ground: ' + (C0 && C0.n));
  if (C0) { const mk = (n) => { const c = w.newChar('gunslinger', n, 'outlaw'); c.lvl = HI; const e = w.addPlayer(c, {}); e.map = map; e.inst = 0; e.x = C0.x; e.z = C0.z; return e; };
    const a = mk('Ames'), b = mk('Bodie'), c2 = mk('Cobb'); a.ch.side = 'union'; b.ch.side = 'confed'; c2.ch.side = 'union'; ok(!w.hostile(a, b), 'unflagged riders cannot fight there'); CMD.warFlag(w, a, {}); CMD.warFlag(w, b, {}); CMD.warFlag(w, c2, {}); ok(w.hostile(a, b), 'flagged riders of the two sides can');
    ok(!w.hostile(a, c2), 'but two flagged riders of the same side cannot (0.59)');
    ok(!W.deepAt(map, C0.x, C0.z) && !W.blocked(C0.x, C0.z, 1, map), 'its middle is open ground'); for (const e of [a, b, c2]) w.ents.delete(e.id); }
  // the world boss
  { const boss = mobsOn(map).find(e => e.ty === cfg.wboss);
    ok(boss && boss.def.wboss && boss.def.boss && boss.mhp > 20000, D.MOBS[cfg.wboss].n + ' is a world boss with ' + (boss && boss.mhp) + ' health');
    const mk = (n) => { const c = w.newChar('gunslinger', n, R.personage); c.lvl = HI; const e = w.addPlayer(c, {}); e.map = map; e.inst = 0; e.x = boss.x + 6; e.z = boss.z; c.quests[cfg.wbossQuest] = [0]; return e; };
    const a = mk('Ann'), b = mk('Ben'); boss.threat.set(a.id, 100); boss.threat.set(b.id, 50); boss.tag = 'e' + a.id; boss.inCombat = true; w.kill(boss, a);
    ok(boss.lootedBy.includes(b.id) && a.ch.quests[cfg.wbossQuest][0] === 1 && b.ch.quests[cfg.wbossQuest][0] === 1 && b.ch.ach.c['wboss:' + cfg.wboss] === 1, 'everyone who fought it shares the kill, the quest and the deed');
    for (const e of [a, b]) w.ents.delete(e.id); }
  if (cfg.extra) cfg.extra({ w, W, D, ok, cross, map, H, R, npc, goTo, mobsOn });
  let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with ' + R.n + (err ? ': ' + err.stack : ''));
  console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
};
