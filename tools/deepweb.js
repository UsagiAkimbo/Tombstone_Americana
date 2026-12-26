// 0.70 The Red Widow's Deep Web, Black Noon Rising's 40-rider raid (node): hired guns fill a raid to forty, a raid of forty
// is turned away at the twenty-rider Belle Noire, forty riders go in, every boss fight runs (the hourglass and the web
// coming down included), the daughters' shared strength, bosses drop five pieces (the Widow six), the lock, the quests.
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
const msgs = []; const om = w.msg.bind(w); w.msg = (id, t, k) => { msgs.push(t); return om(id, t, k); };
const M = 'deathvalley', RG = 'deepweb';
const d0 = D.DUNGEONS[RG];
ok(d0 && d0.raid === 40 && d0.zone === M && d0.lo === 60, 'the Deep Web is a raid for forty riders, level 60, under Death Valley');
ok(D.DW_BOSSES.length === 7 && D.DW_BOSSES.every(b => D.MOBS[b].boss && D.NAMED[b] && D.NAMED[b].drops >= 5 && D.NAMED[b].items.length >= 12 && D.RAID_BOSSES[b] === RG), 'seven raid bosses, each dropping five pieces or more from twelve or more');
ok(D.NAMED.dw_widow.items.filter(i => i.q === 4).length >= 2 && D.NAMED.dw_widow.drops === 6, 'the Red Widow drops six pieces, with two legendaries among them');
// rooms
const S0 = 2, seen = new Set(), key = (x, z) => x + ',' + z;
{ const st = [[W.DW_START.x, W.DW_START.z]]; seen.add(key(st[0][0], st[0][1]));
  while (st.length) { const [x, z] = st.pop(); for (const [dx, dz] of [[S0, 0], [-S0, 0], [0, S0], [0, -S0]]) { const nx = x + dx, nz = z + dz, k = key(nx, nz); if (!seen.has(k) && W.inRooms(RG, nx, nz, 0.8)) { seen.add(k); st.push([nx, nz]); } } } }
const reach = (x, z) => { for (let dx = -4; dx <= 4; dx += S0) for (let dz = -4; dz <= 4; dz += S0) if (seen.has(key(Math.round(x / S0) * S0 + dx, Math.round(z / S0) * S0 + dz))) return true; return false; };
const outside = W.DW_SPAWNS.filter(s => !W.inRooms(RG, s[1], s[2], 0.4)).map(s => s[0]);
ok(!outside.length, 'every creature starts inside a room ' + outside.join(' '));
const unreached = W.DW_SPAWNS.filter(s => !reach(s[1], s[2])).map(s => s[0] + '@' + s[1] + ',' + s[2]);
ok(!unreached.length, 'every room can be walked to from the Widow\'s Mouth down to the Deep Web ' + unreached.slice(0, 6).join(' '));
// a posse becomes a raid
const lead = (() => { const c = w.newChar('warden', 'Raidlead', 'settler'); c.lvl = 60; return w.addPlayer(c, {}); })();
lead.ch.side = 'union';
const door = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'door' && e.dun === RG);
ok(door && door.map === M && Math.hypot(door.x - W.DV_RAIDDOOR.x, door.z - W.DV_RAIDDOOR.z) < 4, 'the raid\'s door is the Widow\'s Mouth in the Black Mountains');
CMD.hire(w, lead); let party = w.partyOf(lead);
lead.map = M; lead.x = door.x; lead.z = door.z + 1; msgs.length = 0; CMD.talk(w, lead, { id: door.id, go: 1 });
ok(!lead.inst && msgs.some(t => /is a raid/.test(t)), 'a posse is turned away at the raid\'s door');
CMD.raid(w, lead, { on: 1 }); party = w.partyOf(lead);
ok(party.raid && D.partyCap(party) === 40, 'the leader makes the posse a raid of up to forty');
CMD.hire(w, lead, { n: 40 });
const roles = { tank: 0, healer: 0, dps: 0 }; for (const i of party.members) roles[D.CLASSES[w.ents.get(i).cls].role]++;
ok(party.members.length === 40 && roles.tank >= 3 && roles.healer >= 8 && roles.dps >= 20, 'hired guns fill the raid to forty: ' + JSON.stringify(roles));
ok(party.members.every(i => D.sideOk(w.ents.get(i).cls, 'union')), 'every hired gun rides for the leader\'s side');
const me = {}; for (const h of World.meHooks) h(w, lead, Object.assign(me, { party: { m: [] } }));
ok(me.party.r === 1, 'the page learns the posse is a raid, for the raid frames');
// a raid this size can't go into a five-rider dungeon
const pdoor = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'door' && e.dun === 'ubehebe');
lead.x = pdoor.x; lead.z = pdoor.z + 1; msgs.length = 0; CMD.talk(w, lead, { id: pdoor.id, go: 1 });
ok(!lead.inst && msgs.some(t => /posse of up to 6/.test(t)), 'a raid of forty is turned away at Ubehebe Crater');
{ const hdoor = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'door' && e.dun === 'bellenoire'); const keep = [lead.map, lead.x, lead.z]; lead.map = hdoor.map; lead.x = hdoor.x; lead.z = hdoor.z + 1; msgs.length = 0; CMD.talk(w, lead, { id: hdoor.id, go: 1 });
  ok(!lead.inst && msgs.length > 0, 'and at the twenty-rider Belle Noire: ' + msgs.slice(-1)[0]); [lead.map, lead.x, lead.z] = keep; }
// and it can't turn back into a posse while it's ten strong
msgs.length = 0; CMD.raid(w, lead, { on: 0 }); ok(party.raid && msgs.some(t => /six riders/.test(t)), 'a raid of forty can\'t turn back into a posse');
// quests, then in
lead.ch.qdone = Object.assign(lead.ch.qdone || {}, { ub_serpent: 1 }); goTo(lead, npc('dv_hale')); CMD.accept(w, lead, { q: 'dw_fates' }); goTo(lead, npc('dv_prof')); CMD.accept(w, lead, { q: 'dw_widow' });
ok(lead.ch.quests.dw_fates && lead.ch.quests.dw_widow, 'Agent Hale and Profesor Arriaga give the two raid quests');
lead.map = M; lead.x = door.x; lead.z = door.z + 1; CMD.talk(w, lead, { id: door.id, go: 1 });
const inst = lead.inst && w.insts.get(lead.inst);
const crew = party.members.map(i => w.ents.get(i));
ok(inst && inst.dun === RG && crew.every(e => e.map === RG && e.inst === inst.id), 'all forty ride in together and get their own copy');
const mobs = [...w.ents.values()].filter(e => e.kind === 'mob' && e.inst === (inst && inst.id));
ok(mobs.length >= W.DW_SPAWNS.length, 'the copy holds every creature (' + mobs.length + ')');
const boss = mobs.find(e => e.ty === 'dw_colossus'), tough = mobs.find(e => e.ty === 'dw_husk');
ok(boss.mhp > 25 * tough.mhp && D.MOBS.dw_colossus.hpMul > 1.3 * D.MOBS.bn_overseer.hpMul, 'raid bosses and raid trash are built for forty (boss ' + Math.round(boss.mhp) + ', husk ' + Math.round(tough.mhp) + ')');
// every boss fight runs
let fightErr = null, glassSeen = false, fallSeen = false; const drops = {};
for (const b of D.DW_BOSSES) {
  const m = mobs.find(e => e.ty === b); if (!m) { fightErr = 'no ' + b; break; }
  for (const e of mobs) if (e !== m && !e.def.boss) { e.dead = true; e.hp = 0; }
  for (const e of crew) { e.dead = false; e.hp = e.mhp; e.x = m.x + (Math.random() - 0.5) * 8; e.z = m.z + 7; e.target = m.id; }
  m.threat.set(lead.id, 100); m.inCombat = true;
  if (b === 'dw_widow') m.hp = m.mhp * 0.52;   // near the end of the fight, so the hourglass and the falling web come within the test's minute
  try { for (let i = 0; i < 900; i++) { w.tick(0.05); for (const e of crew) if (e.dead) { e.dead = false; e.hp = e.mhp; } if (b === 'dw_widow') { if (m.glass) glassSeen = true; if (m.collapse) fallSeen = true; if (i === 300 && !m.collapse) m.hp = Math.min(m.hp, m.mhp * 0.26); } if (m.dead) break; } } catch (x) { fightErr = b + ': ' + x.stack; break; }
  if (!m.dead) w.damage(lead, m, m.hp + 10, 'phys', 'test');
  try { for (let i = 0; i < 20; i++) w.tick(0.05); } catch (x) { fightErr = b + ' after: ' + x.stack; break; }
  const L = m.loot; drops[b] = L ? L.items.filter(it => it.k === 'gear' && it.named).length : 0;
}
ok(!fightErr, 'all seven raid fights run, mechanics and adds included, without an error ' + (fightErr || ''));
ok(D.DW_BOSSES.every(b => mobs.find(e => e.ty === b).dead), 'every raid boss can be killed');
ok(D.DW_BOSSES.every(b => drops[b] >= 5) && drops.dw_widow >= 6, 'each raid boss leaves five named pieces, the Red Widow six: ' + JSON.stringify(drops));
ok(glassSeen && fallSeen, 'at half her health the Widow\'s hourglass turns, and at a quarter the Deep Web comes down');
ok(D.DW_BOSSES.every(b => lead.ch.rlock && lead.ch.rlock[b] === D.raidWeek()), 'each kill sets the rider\'s weekly raid lock for that boss');
ok(lead.ch.quests.dw_fates[0] === 1 && lead.ch.quests.dw_widow[0] === 1, 'Shears and the Red Widow count for the raid quests');
ok(lead.ch.ach && lead.ch.ach.c && lead.ch.ach.c['kill:dw_widow'] >= 1, 'and toward the raid deeds');
// when one of the Widow's daughters falls, her sisters grow stronger
{ const sis = ['dw_spindle', 'dw_measure', 'dw_shears'].map(t => w.spawnMob(t, RG, inst.id, lead.x + 3, lead.z)); for (const e of sis) e.tag = 'x';
  w.damage(lead, sis[0], sis[0].mhp + 10, 'phys', 'test'); w.tick(0.05);
  ok(sis[1].dmgMul > 1.1 && sis[2].dmgMul > 1.1 && sis[1].enrage, 'when one of the Widow\'s daughters falls, her sisters take up her work and hit harder');
  for (const e of sis) { e.hp = 0; e.dead = true; } }
// a locked rider gets nothing from that boss again this week
{ const m2 = w.spawnMob('dw_colossus', RG, inst.id, lead.x + 2, lead.z); m2.threat.set(lead.id, 100); m2.tag = 'p' + party.id; msgs.length = 0; w.damage(lead, m2, m2.mhp + 10, 'phys', 'test'); for (let i = 0; i < 10; i++) w.tick(0.05);
  ok(msgs.some(t => /already this week/.test(t)) && !(m2.loot && m2.loot.items && m2.loot.items.some(it => it.k === 'gear')), 'killing a boss again the same week gives a locked rider no loot'); }
// out
const ex = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'exit' && e.inst === inst.id);
lead.dead = false; lead.x = ex.x; lead.z = ex.z + 1; CMD.talk(w, lead, { id: ex.id });
ok(lead.map === M, 'the way out leads back to the Widow\'s Mouth');
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with a raid of forty out in Death Valley' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
