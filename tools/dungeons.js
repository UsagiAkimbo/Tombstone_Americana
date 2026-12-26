// 0.53 the capital dungeons (node): a door and a keeper in each capital, the keeper's quest, a posse of four going in
// together into its own copy, every creature inside the rooms, all fifteen boss fights running (blasts, burns, stuns,
// charges and adds) without an error, every boss killable, the kills counting for the quest and the deeds, named loot
// for every Calling, and the way back up.
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
const fs = require('fs');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const C = require(base + '/shared/content.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty);
const goTo = (p, e, dz) => { p.map = e.map; p.inst = 0; p.x = e.x; p.z = e.z + (dz || 2); p.combat = 0; };
const DUN = D.CAPITAL_DUNGEONS || [];
ok(DUN.length === 5 && ['nyc', 'nola', 'chicago', 'minneapolis', 'savannah'].every(c => DUN.some(k => D.DUNGEONS[k].zone === c)), 'a dungeon under every capital outside the Reach: ' + DUN.join(', '));
const cls = Object.keys(D.CLASSES);
for (const k of DUN) {
  const d = D.DUNGEONS[k], bosses = D.CAPITAL_BOSSES[k], q = 'dn_' + k, Q = D.QUESTS[q], keeper = npc(Q.giver);
  console.log('-- ' + d.n);
  ok(d.lo === 12 && d.hi === 13 && bosses.length === 3 && d.last === bosses[2], 'levels 12 to 13, three bosses, the last one clears it');
  const door = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'door' && e.dun === k);
  ok(door && door.map === d.zone && !W.blocked(door.x, door.z, 0.6, d.zone), 'its door stands on open ground in ' + D.mapName(d.zone));
  ok(keeper && keeper.map === d.zone && !W.blocked(keeper.x, keeper.z, 0.3, d.zone) && Math.hypot(keeper.x - door.x, keeper.z - door.z) < 12, 'the keeper stands by the door, clear of the walls');
  ok(d.spawns.every(s => W.inRooms(k, s[1], s[2], 0.5)), 'every creature stands inside the rooms');
  ok(bosses.every(b => D.NAMED[b] && cls.every(c => D.NAMED[b].items.some(it => it.cls === c))), 'each boss has named loot for every Calling');
  ok(bosses.every(b => D.MOBS[b].mech && Object.keys(D.MOBS[b].mech).length >= 2), 'each boss has a fight of its own');
  // a posse goes in
  const mk = (c, n) => { const ch = w.newChar(c, n + k, 'cityslicker'); ch.lvl = 13; return w.addPlayer(ch, {}); };
  const lead = mk('warden', 'Lead'), heal = mk('lamplighter', 'Heal'), d1 = mk('gunslinger', 'Gun'), d2 = mk('hexer', 'Hex');
  const party = C.makeParty(w, lead); for (const e of [heal, d1, d2]) { party.members.includes(e.id) || party.members.push(e.id); e.party = party.id; }
  goTo(lead, keeper); CMD.accept(w, lead, { q }); ok(lead.ch.quests[q], 'the keeper gives the quest');
  for (const e of [lead, heal, d1, d2]) { e.map = d.zone; e.inst = 0; e.x = door.x; e.z = door.z + 1; }
  CMD.talk(w, lead, { id: door.id, go: 1 });   // 0.63 go: 1 skips the normal-or-Heroic question
  const inst = lead.inst && w.insts.get(lead.inst);
  ok(inst && inst.dun === k && [lead, heal, d1, d2].every(e => e.map === k && e.inst === inst.id), 'a posse of four goes in together and gets its own copy');
  const mobs = [...w.ents.values()].filter(e => e.kind === 'mob' && e.inst === (inst && inst.id));
  const sure = d.spawns.filter(s => s[3] == null).length; ok(mobs.filter(e => !e.def.rare).length === sure && mobs.length <= d.spawns.length, 'its copy holds all ' + sure + ' creatures (and its rare elite, in some runs)');
  let fightErr = null; const said = [];
  const ev0 = w.ev.bind(w); w.ev = (e) => { if (e.e === 'tg' || e.e === 'say') said.push(e.e); return ev0(e); };
  for (const b of bosses) {
    const m = mobs.find(e => e.ty === b); if (!m) { fightErr = 'no ' + b; break; }
    for (const e of mobs) if (e !== m && !e.def.boss) { e.dead = true; e.hp = 0; }
    for (const e of [lead, heal, d1, d2]) { e.dead = false; e.hp = e.mhp; e.x = m.x + (Math.random() - 0.5) * 6; e.z = m.z + 6; e.target = m.id; }
    m.threat.set(lead.id, 100); m.inCombat = true;
    try { for (let i = 0; i < 800; i++) { w.tick(0.05); for (const e of [lead, heal, d1, d2]) if (e.dead) { e.dead = false; e.hp = e.mhp; } if (m.dead) break; if (i === 400 && !m.dead) m.hp = m.mhp * 0.15; } } catch (x) { fightErr = b + ': ' + x.stack; break; }
    if (!m.dead) w.damage(lead, m, m.hp + 10, 'phys', 'test');
    try { for (let i = 0; i < 20; i++) w.tick(0.05); } catch (x) { fightErr = b + ' after: ' + x.stack; break; }
  }
  w.ev = ev0;
  for (let i = 0; i < 60; i++) w.tick(0.05);   // deeds are checked every two seconds
  ok(!fightErr, 'all three boss fights run without an error ' + (fightErr || ''));
  ok(said.includes('tg') && said.includes('say'), 'the bosses telegraph their blows and speak');
  ok(bosses.every(b => { const m = mobs.find(e => e.ty === b); return m.dead || m.hp <= 0; }), 'every boss can be killed');
  ok(lead.ch.quests[q] && lead.ch.quests[q].every(v => v >= 1), 'the kills count for the keeper\'s quest');
  ok(lead.ch.ach && lead.ch.ach.done && lead.ch.ach.done['dn_' + k], 'and for the deed');
  const ex = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'exit' && e.inst === (inst && inst.id));
  lead.dead = false; lead.x = ex.x; lead.z = ex.z + 1; CMD.talk(w, lead, { id: ex.id });
  ok(lead.map === d.zone, 'the stair leads back up to ' + D.mapName(d.zone));
}
ok(D.ACH_BY.dn_all, 'a deed for clearing all five');
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with the capital dungeons' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
